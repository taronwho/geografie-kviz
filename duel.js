// Karetní duel: engine hry (docs/sovicka/85-karetni-duel.md, pravidla 85.0 a 85.2, API a stav 85.27). Čistá logika bez DOMu
// a bez sítě: UI i budoucí hra proti lidem staví nad stejnými funkcemi.
// - Stav je čisté JSON (žádné třídy, množiny ani funkce). Všechna náhoda je ze semínka a počítadla ve stavu (seed, rn), takže stejná
//   partie a stejné tahy dají vždy totéž a stav jde poslat po síti. Stav nese verzi katalogu (kv).
// - Každý krok je funkce stav → nový stav: apply(state, action) vrátí { state, events, error }. Neplatná akce vrátí chybu a stav
//   beze změny. Simulace a boti používají applyMut (mění stav na místě, bez kopie, kvůli rychlosti).
// - Správnost odpovědi engine nepočítá, věří tomu, kdo apply volá (proti lidem ji musí ověřit server, 85.6).
// - Přehrání pro UI (duel-kroky.js): apply(stav, akce, { trace: true }) vrátí i frames, stav hry hned po každé události (stejné
//   pořadí jako events). Události nesou příčinu: by = tvor, jehož schopnost to udělala, why = čím (vlastnost, aura, vedeni, end, umi-l …).
// - Vejce (85.34) leží na poli mezi tvory, ale tvor to není: útočit se na něj smí, žádná karta ani schopnost na něj nepůsobí. Kdo se
//   vylíhne, se losuje až ve chvíli líhnutí, takže to ve stavu předem není. Vylíhlý tvor má na poli příznak ht.
// - Odkrytí (85.44): tvor, který zaútočí na hrdinu, má do začátku dalšího tahu svého hráče příznak op (nebrání se a smí na něj i čerstvý
//   tvor). Pravidlo si nese stav hry (st.od z RULES.ODKRYTI), takže hra rozehraná bez něj se dohraje bez něj, i v nové verzi aplikace.
//   Na prázdném poli soupeře se neodkryje (st.od.clear, 85.46).
// - Co smí strana vidět: view(state, side) a eventsFor(events, side). Boti rozhodují jen podle toho (duel-boti.js).
// Fáze stavu: mulligan (obě strany jednou vrátí karty) → topic (výběr ze tří okruhů) → question (rada parťáka, odpověď) → main
// (hraní karet a útoky v libovolném pořadí, Konec tahu) → topic soupeře… → over.
// Katalog karet a čísla pravidel: duel-katalog.js. Okruhy otázek: duel-okruhy.js. Testy: tests/duel*.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./quiz-core.js') : root.MudrlantCore,
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-okruhy.js') : root.MudrlantDuelOkruhy
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuel = api;
})(typeof self !== 'undefined' ? self : this, (core, K, Okruhy) => {
    'use strict';
    const { createSeededRandom } = core;
    const R = K.RULES;
    // Verze tvaru stavu (při změně tvaru se stará rozehraná hra zahodí)
    const VERSION = 1;

    // --- Náhoda ze semínka: číslo z (semínko, klíč); ve stavu počítadlo rn, takže stav zůstává čisté JSON ---
    const rndKey = (seed, key) => createSeededRandom(`${seed}|${key}`)();
    const rnd = (st) => rndKey(st.seed, `r${st.rn++}`);
    const shuffleBy = (list, next) => {
        const a = [...list];
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        return a;
    };
    const clone = (x) => JSON.parse(JSON.stringify(x));

    // --- Karty ---
    const def = (id) => K.SPECIES[id] || K.TOKENS[id] || K.OTHERS[id] || K.EGGS[id] || null;
    const isCreatureId = (id) => Boolean(K.SPECIES[id] || K.TOKENS[id]);
    const isEgg = (c) => Boolean(c && K.EGGS[c.id]);
    const kindOf = (id) => (isCreatureId(id) ? 'tvor' : (K.OTHERS[id] || K.EGGS[id] || { k: '' }).k);
    const EGG_POOL = Object.fromEntries(K.EGG_IDS.map(id => [id, K.eggPool(id)]));
    // --- Výchova z Hnízda (oddíl 136): tělo (vy) a naučená schopnost (sk) vlastního tvora. Karta, která nese aspoň jedno, hvězdičky
    // talentu nepoužívá. Karta bez výchovy platí postaru (OWN_HP a STARS), takže hra rozehraná před výchovou se dohraje beze změny ---
    // Karta s jedním bodem z jídla (RULES.BODY_OLD) je ze hry rozehrané před 29. 12. 2026 a platí s ním dál
    const BODIES = { ...R.BODY_OLD, ...R.BODY };
    const BODY_IDS = Object.keys(BODIES);
    const SKILL_IDS = Object.keys(R.SKILLS);
    const raisable = (card) => Boolean(card && card.own && K.SPECIES[card.id]);
    const bodyOf = (card) => (raisable(card) && BODY_IDS.includes(card.vy) ? BODIES[card.vy] : null);
    const skillOf = (card) => (raisable(card) && SKILL_IDS.includes(card.sk) ? R.SKILLS[card.sk] : null);
    // Náhrada za schopnost, kterou druh umí sám ({ kw, vedeni } z RULES.SKILL_SWAP), jinak null
    const swapOf = (card) => {
        const swap = skillOf(card) && R.SKILL_SWAP[card.sk];
        return swap && K.SPECIES[card.id].kw.includes(swap.kw) ? swap : null;
    };
    // Síla z Hnízda podle dřívějších pravidel: hvězdičky, nebo jeden bod z jídla (odveta vezme dnešní, Hnizdo.renewDeck)
    const isDated = (card) => !isRaised(card) || Boolean(bodyOf(card) && !R.BODY[card.vy]);
    const isRaised = (card) => Boolean(bodyOf(card) || skillOf(card));
    const starsOf = (card) => ([1, 2, 3].includes(card && card.st) && !isRaised(card) ? card.st : 1);
    // Útok, výdrž a cena karty tvora v balíčku: základ druhu a tělo vlastního dospívajícího či dospělého tvora (card.own). Půjčená karta,
    // karta ze Sbírky a mládě mají own false a základní sílu.
    const creatureStats = (card) => {
        const d = K.SPECIES[card.id] || K.TOKENS[card.id];
        if (isEgg(card)) return { c: K.EGGS[card.id].c, a: K.EGGS[card.id].a, h: K.EGGS[card.id].h };
        if (!d) return null;
        const bonus = bodyOf(card) || starBonus(card);
        return { c: d.c, a: d.a + (bonus.a || 0), h: d.h + (bonus.h || 0) + (card.own && !bodyOf(card) ? R.OWN_HP : 0) };
    };
    // Bonus hvězdiček karty bez výchovy: { a, h, vedeni } z RULES.STARS nebo z vlastní tabulky druhu
    const starBonus = (card) => {
        const d = K.SPECIES[card.id];
        const st = starsOf(card);
        return (d && d.stars && d.stars[st]) || R.STARS[st] || {};
    };
    // Vědění karty tvora: schopnost druhu a k ní číselné bonusy těla, náhrady za naučenou schopnost, nebo hvězdiček staré karty (sečte se
    // útok, výdrž, dobrání a výdrž hrdiny). Naučená schopnost, která není číslo, tu není (skillOf)
    const vedeniOf = (card) => {
        const own = (K.SPECIES[card.id] && K.SPECIES[card.id].ab.vedeni) || null;
        const more = [own, (bodyOf(card) || starBonus(card)).vedeni, (swapOf(card) || {}).vedeni].filter(Boolean);
        if (!more.length) return null;
        const out = {};
        for (const v of more) for (const [k, n] of Object.entries(v)) out[k] = (out[k] || 0) + n;
        return out;
    };
    // Karta do hry: jen platné údaje o síle (výchovu má jen vlastní tvor)
    const cardIn = (card, u) => {
        const own = raisable(card);
        const out = { ...card, u, st: starsOf(card), own };
        if (!bodyOf(card)) delete out.vy;
        if (!skillOf(card)) delete out.sk;
        return out;
    };
    const costOf = (card) => (def(card.id) ? def(card.id).c : 99);
    const abOf = (c) => (def(c.id) && def(c.id).ab) || {};
    const has = (c, k) => Boolean(c && c.kw && c.kw.includes(k));
    const dropKw = (c, k) => { if (c.kw.includes(k)) c.kw = c.kw.filter(x => x !== k); };
    const addKw = (c, k) => { if (!c.kw.includes(k)) c.kw = [...c.kw, k]; };
    const visible = (c) => !has(c, 'skryty');

    // Platný balíček: RULES.DECK karet, CREATURES tvorů různých druhů a OTHERS dalších karet (každá jiná, z nich nejvýš jedno vejce).
    // Vrací '' nebo důvod.
    const validateDeck = (deck) => {
        if (!Array.isArray(deck) || deck.length !== R.DECK) return `Balíček musí mít ${R.DECK} karet.`;
        const creatures = deck.filter(card => card && K.SPECIES[card.id]);
        const others = deck.filter(card => card && (K.OTHERS[card.id] || K.EGGS[card.id]));
        if (creatures.length !== R.CREATURES || others.length !== R.OTHERS) return `Balíček má mít ${R.CREATURES} tvorů a ${R.OTHERS} dalších karet.`;
        if (new Set(creatures.map(card => card.id)).size !== creatures.length) return 'Každý druh smí být v balíčku jen jednou.';
        if (others.filter(isEgg).length > R.EGG_MAX) return 'V balíčku smí být jen jedno vejce.';
        if (new Set(others.map(card => card.id)).size !== others.length) return 'Každá další karta smí být v balíčku jen jednou.';
        return '';
    };

    // --- Okruhy otázek (85.20): jen s aspoň OKRUH_MIN známými položkami ---
    const OKRUHY = Okruhy.OKRUHY.filter(row => row[3] >= R.OKRUH_MIN).map(([t, k, n, known]) => ({ t, k, n, known, key: `${t}:${k}` }));
    const OKRUH_TOPICS = [...new Set(OKRUHY.map(o => o.t))];

    // --- Hrdina a strana ---
    // hero = { name, hp (start), m (Moudrost parťáka, 0 = Mudrlant bez parťáka, má jednu radu), ob: [{ t: téma, s: hvězdičky oboru }], fem, sp, look… }
    const heroHpOf = (pouto) => R.HERO_HP + Math.floor(Math.max(0, Math.min(5, pouto || 0)) / 2);
    const adviceOf = (m) => (m >= 1 ? R.ADVICE[Math.min(5, m)] || 0 : R.ADVICE_NO_PARTNER);
    const makeSide = (input, st) => {
        const hero = { name: '', hp: R.HERO_HP, m: 0, ob: [], ...(input.hero || {}) };
        hero.hp = Math.max(1, Math.round(hero.hp));
        const deck = input.deck.map(card => cardIn(card, ++st.uid));
        return {
            name: input.name || hero.name || '', hero, hp: hero.hp, max0: hero.hp,
            deck, hand: [], board: [], secrets: [], mana: 0, cap: 0, manaNext: 0, clover: false, fat: 0, mul: false,
            correct: false, adv: Number.isInteger(input.advice) ? input.advice : adviceOf(hero.m), used: {}, last: '',
            topics: Array.isArray(input.topics) ? input.topics.filter(t => OKRUH_TOPICS.includes(t)) : [],
            bot: input.bot || null, bs: input.bs || ''
        };
    };

    // Nová hra: { seed, sides: [A, B] } nebo { seed, me: A, opponent: B } (A, B = { name, hero, deck (RULES.DECK karet), bot?, topics?
    // (oblíbená témata pro okruhy, když chybí obory), advice? (počet rad, jinak podle Moudrosti hrdiny), bs? (semínko bota) }), first = kdo začíná
    // (jinak podle semínka). Vrací stav ve fázi mulligan s rozdanými kartami (začínající 3, druhý 4 a Čtyřlístek).
    const newGame = ({ seed, sides: list, me, opponent, first } = {}) => {
        const sides = list || (me && opponent ? [me, opponent] : null);
        if (!seed || !Array.isArray(sides) || sides.length !== 2) throw new Error('Nová hra potřebuje semínko a dvě strany.');
        for (const side of sides) { const why = validateDeck(side && side.deck); if (why) throw new Error(why); }
        const st = { v: VERSION, kv: K.VERSION, seed: String(seed), rn: 0, uid: 0, phase: 'mulligan', cur: 0, first: 0, turn: 0, n: [0, 0], ac: 0, p: [], env: null, q: null, win: null };
        if (R.ODKRYTI) st.od = { ...R.ODKRYTI };
        st.p = sides.map(side => makeSide(side, st));
        st.first = first === 0 || first === 1 ? first : (rnd(st) < 0.5 ? 0 : 1);
        st.cur = st.first;
        st.p[st.first].hp += R.FIRST_HP;
        st.p[st.first].max0 += R.FIRST_HP;
        const ev = [];
        st.p.forEach((side, i) => {
            side.deck = shuffleBy(side.deck, () => rnd(st));
            const count = i === st.first ? R.START_HAND[0] : R.START_HAND[1];
            for (let k = 0; k < count; k++) draw(st, i, ev);
        });
        st.p[1 - st.first].clover = true;
        return st;
    };

    // --- Lízání, únava ---
    const draw = (st, s, ev, by) => {
        const side = st.p[s];
        if (!side.deck.length) {
            side.fat += 1;
            side.hp -= side.fat;
            ev.push({ type: 'fatigue', side: s, n: side.fat });
            return;
        }
        const card = side.deck.shift();
        if (side.hand.length >= R.HAND_MAX) { ev.push({ type: 'burn', side: s, by, card: { u: card.u, id: card.id } }); return; }
        side.hand.push(card);
        ev.push({ type: 'draw', side: s, by, card: { u: card.u, id: card.id } });
    };

    // --- Prostředí: útok a výdrž podle společné karty uprostřed ---
    const envDef = (st) => (st.env ? K.OTHERS[st.env.id].env : null);
    const envAtk = (st, c) => {
        const e = envDef(st);
        if (!e) return 0;
        if (e.atkIds && e.atkIds.includes(c.id)) return e.atk;
        if (e.atkKw && (def(c.id).kw || []).includes(e.atkKw)) return e.atk;
        if (e.atkG && c.g === e.atkG) return e.atk;
        if (e.atkAll && !(e.except || []).includes(c.id)) return e.atkAll;
        return 0;
    };
    const envHpFor = (e, c) => (!e || isEgg(c) ? 0 : (e.hpG && c.g === e.hpG ? e.hp : 0) + (e.hpAll || 0));
    // Útok tvora teď: základ (s trvalými posilami), dočasná posila do konce tahu a Prostředí. Vejce nemá útok nikdy
    const atkOf = (st, c) => (isEgg(c) ? 0 : Math.max(0, c.a + (c.tmp || 0) + envAtk(st, c)));
    const setEnv = (st, id, side, ev) => {
        const old = envDef(st);
        const next = id ? K.OTHERS[id].env : null;
        for (const p of st.p) for (const c of p.board) {
            const before = envHpFor(old, c);
            const after = envHpFor(next, c);
            if (before) { c.m -= before; c.h = Math.min(c.h, c.m); }
            if (after) { c.m += after; c.h += after; }
        }
        const gone = st.env;
        st.env = id ? { id, side } : null;
        if (gone) ev.push({ type: 'env-off', id: gone.id });
        if (id) ev.push({ type: 'env', id, side });
    };

    // --- Kdo na koho má: +1 útok, když útočník loví skupinu obránce (skupina, lov druhu, pověst bájných) ---
    const lovOf = (a, d) => {
        if (isEgg(a) || isEgg(d)) return 0;
        const ab = abOf(a);
        const dab = abOf(d);
        return K.GROUPS[a.g].prey.includes(d.g) || (ab.hunt || []).includes(d.g) || (dab.preyTo || []).includes(a.g) ? 1 : 0;
    };

    // --- Tvorové na poli ---
    const sideOf = (st, u) => (st.p[0].board.some(c => c.u === u) ? 0 : st.p[1].board.some(c => c.u === u) ? 1 : -1);
    const findOnBoard = (st, u) => { const s = sideOf(st, u); return s < 0 ? null : st.p[s].board.find(c => c.u === u); };
    const unitOf = (card, u) => {
        const d = def(card.id);
        const stats = creatureStats(card);
        return {
            u, id: card.id, g: d.g || '', a: stats.a, h: stats.h, m: stats.h, kw: [...(d.kw || [])], fr: true, at: 0, frz: 0, na: false, tmp: 0, rt: false,
            enr: false, rb: Boolean(d.ab && d.ab.rebirth), tn: 0, ch: 0, hn: false, kd: false, au: [], card: stripCard(card)
        };
    };
    // Tvor přichází na místo i (nové, nebo místo vejce, ze kterého se vylíhl) a ohlásí ho událost say
    const enter = (st, s, c, i, say, ev) => {
        const side = st.p[s];
        // Aura (kalous, husa): ostatní tví tvorové skupiny +1 výdrž
        for (const o of side.board) {
            const oa = abOf(o).aura;
            if (oa && oa.g === c.g) { c.h += oa.hp; c.m += oa.hp; c.au.push([o.u, oa.hp]); }
        }
        const eh = envHpFor(envDef(st), c);
        if (eh) { c.h += eh; c.m += eh; }
        side.board[i] = c;
        ev.push(say);
        const aura = abOf(c).aura;
        if (aura) for (const o of side.board) if (o !== c && o.g === aura.g) { o.h += aura.hp; o.m += aura.hp; o.au.push([c.u, aura.hp]); ev.push({ type: 'buff', side: s, u: o.u, h: aura.hp, why: 'aura', by: c.u }); }
        return c;
    };
    const summon = (st, s, card, ev, token = false, by = undefined) => {
        const side = st.p[s];
        if (side.board.length >= R.BOARD_MAX) return null;
        const c = unitOf(card, card.u || ++st.uid);
        if (token) { c.card = null; c.tok = true; }
        if (isEgg(c)) c.eg = 0;
        return enter(st, s, c, side.board.length, { type: 'summon', side: s, u: c.u, id: c.id, token: token || undefined, by }, ev);
    };
    // Líhnutí (85.34): na začátku tahu po odpovědi, když jsou známé lucerny. Po správné odpovědi hned, jinak nejpozději v EGG_WAIT. tahu
    // po zahrání. Druh se losuje až teď, takže ho předem neprozradí stav ani view. Vylíhlý tvor má základní sílu a smí hned útočit
    // (na poli leží od minulého tahu). Nikdo ho nezahrál z ruky, takže účinky „když ho zahraješ“ ani Vědění nenastanou.
    const hatchEggs = (st, s, ev) => {
        const side = st.p[s];
        for (const egg of side.board.filter(isEgg)) {
            egg.eg += 1;
            if (!side.correct && egg.eg < R.EGG_WAIT) continue;
            const pool = EGG_POOL[egg.id];
            const id = pool[Math.floor(rnd(st) * pool.length)];
            const c = unitOf({ id, src: 'vejce', st: 1, own: false }, egg.u);
            c.fr = false;
            c.ht = true;
            enter(st, s, c, side.board.indexOf(egg), { type: 'hatch', side: s, u: c.u, id, egg: egg.id }, ev);
        }
    };
    // Karta tvora bez stavu na poli (pro návrat do ruky): jen údaje z balíčku
    const stripCard = (card) => { const out = { ...card }; delete out.u; return out; };

    // Zranění tvora. kind: 'boj' (útok tvora), 'schopnost' (schopnost tvora), 'pomucka', 'prostredi', 'lest'. why = kterou naučenou
    // schopností (jen Lov). Vrací udělené zranění.
    const hurt = (st, s, t, n, src, kind, ev, why = '') => {
        if (n <= 0 || t.h <= 0) return 0;
        // Vejce není tvor: rozbít ho jde jen útokem
        if (isEgg(t) && kind !== 'boj') return 0;
        if (has(t, 'nospell') && (kind === 'pomucka' || kind === 'prostredi')) return 0;
        const ignore = kind === 'boj' && src && abOf(src).ignoreArmor;
        const info = { type: 'hit', side: s, u: t.u, n: 0, base: n, kind, by: src ? src.u : undefined };
        if (why) info.why = why;
        // Ochrana (136.2): jen v tahu soupeře. Co zachytí celé, k tomu Ocas nemusí, větší ztrátu zastaví on a štít zůstane
        const shield = t.sh && s !== st.cur && !ignore ? t.sh : 0;
        if (has(t, 'ocas') && !ignore && n > shield) { dropKw(t, 'ocas'); ev.push({ ...info, ocas: true }); return 0; }
        let dmg = n;
        if (has(t, 'pancir') && !ignore) { dmg -= 1; info.pancir = 1; }
        if (has(t, 'svine') && !ignore) { dmg -= 2; info.svine = 2; }
        const e = envDef(st);
        if (e && e.guardShield && has(t, 'hlidka') && !ignore) { dmg -= e.guardShield; info.skala = e.guardShield; }
        if (dmg <= 0) { ev.push(info); return 0; }
        // Až po Pancíři: útok, který zastavil celý on, štít nespotřebuje. Štít zachytí až svůj počet výdrží a zmizí, zbytek (i s jedem) platí
        if (shield) {
            delete t.sh;
            info.ochrana = Math.min(shield, dmg);
            dmg -= info.ochrana;
            if (!dmg) { ev.push(info); return 0; }
        }
        const poison = kind === 'boj' && src && !isEgg(t) && (has(src, 'jed') || (has(src, 'jedptaci') && t.g === 'ptak'));
        // Jed rozhodl, jen když by tvorovi po ztrátě v boji ještě něco zbylo: left = kolik výdrže vzal navíc, ptaci = beruška a pták
        if (poison && t.h > dmg) { info.left = t.h - dmg; if (!has(src, 'jed')) info.ptaci = true; }
        t.h = poison ? 0 : t.h - dmg;
        info.n = dmg;
        if (poison) info.jed = true;
        ev.push(info);
        if (t.h <= 0) saveFromDeath(st, s, t, ev);
        // Až po záchraně: kdo díky Lsti zůstal s 1 výdrží, taky poprvé ztratil výdrž
        const enrage = abOf(t).enrage;
        if (enrage && !t.enr && t.h > 0) { t.enr = true; t.a += enrage; ev.push({ type: 'buff', side: s, u: t.u, a: enrage, why: 'enrage', by: t.u }); }
        // Škrcení (užovka): tvor, kterého zraní v boji, příští tah neútočí
        if (kind === 'boj' && src && has(src, 'skrceni') && t.h > 0 && !isEgg(t)) { t.frz = 1; ev.push({ type: 'freeze', side: s, u: t.u, by: src.u, why: 'skrceni' }); }
        return dmg;
    };
    // Hraje mrtvého (vlastnost) a Lest Dělá mrtvého (jen v tahu soupeře): tvor zůstane s 1 výdrží
    const saveFromDeath = (st, s, t, ev) => {
        if (isEgg(t)) return false;
        if (has(t, 'feign')) { dropKw(t, 'feign'); t.h = 1; ev.push({ type: 'feign', side: s, u: t.u }); return true; }
        // Fénix se poprvé vrátí sám a s plnou výdrží, Lest by mu jen uškodila, proto počká
        if (s !== st.cur && !t.rb && takeSecret(st, s, 'mrtvy-brouk', ev, { u: t.u })) { t.h = 1; ev.push({ type: 'feign', side: s, u: t.u }); return true; }
        return false;
    };
    const healCreature = (s, c, n, ev, by, kind = '') => {
        if (isEgg(c)) return;
        const before = c.h;
        c.h = Math.min(c.m, c.h + n);
        if (c.h > before) ev.push({ type: 'heal', side: s, u: c.u, n: c.h - before, by, ...(kind ? { kind } : {}) });
    };
    const healHero = (st, s, n, ev, by, why = '') => {
        const side = st.p[s];
        const next = Math.max(side.hp, Math.min(side.max0, side.hp + n));
        if (next > side.hp) { const more = next - side.hp; side.hp = next; ev.push({ type: 'heal', side: s, hero: true, n: more, by, ...(why ? { why } : {}) }); }
    };
    const heroHit = (st, s, n, ev, why, by) => {
        if (n <= 0) return;
        st.p[s].hp -= n;
        ev.push({ type: 'hit', side: s, hero: true, n, why, by });
    };
    // Lsti: takeSecret spustí a odstraní Lest strany s (jen v tahu soupeře), vrací true, když tam byla
    const takeSecret = (st, s, id, ev, extra = {}) => {
        if (s === st.cur) return false;
        const side = st.p[s];
        const i = side.secrets.findIndex(x => x.id === id);
        if (i < 0) return false;
        side.secrets.splice(i, 1);
        ev.push({ type: 'secret', side: s, id, ...extra });
        return true;
    };
    const hasSecret = (st, s, id) => s !== st.cur && st.p[s].secrets.some(x => x.id === id);

    // Za koho hrdina ztratí výdrž: za každého tvora kromě kuřátka a vrabce z hejna. Ti se nepočítají nikdy, ani když je někdo zahrál
    // z ruky (Lest Kukaččí vejce, návrat do ruky), aby stejná karta na poli neznamenala pokaždé něco jiného (85.46). Vejce tvor není
    const countsLoss = (c) => !isEgg(c) && !c.tok && !K.TOKENS[c.id];
    // Úklid po zásazích: tvorové s výdrží 0 se vracejí domů (fénix se jednou vrátí s plnou výdrží), konec hry podle hrdinů
    const cleanup = (st, ev) => {
        const lost = [0, 0];
        // Vždy nejdřív strana na tahu: telefon hráče na druhé straně počítá hru zrcadlově a pořadí událostí musí mít stejné jako server
        const order = [st.cur, 1 - st.cur];
        for (const s of order) {
            const side = st.p[s];
            const gone = [];
            for (const c of [...side.board]) {
                if (c.h > 0) continue;
                if (c.rb) { c.rb = false; c.h = c.m; c.fr = true; c.frz = 0; c.na = false; delete c.op; delete c.sh; ev.push({ type: 'rebirth', side: s, u: c.u }); continue; }
                side.board = side.board.filter(x => x !== c);
                gone.push(c.u);
                ev.push({ type: 'death', side: s, u: c.u, id: c.id });
                if (countsLoss(c)) lost[s] += 1;
            }
            if (gone.length && !R.AURA_STAYS) for (const c of side.board) {
                const less = c.au.filter(([u]) => gone.includes(u)).reduce((sum, [, hp]) => sum + hp, 0);
                if (less) { c.au = c.au.filter(([u]) => !gone.includes(u)); c.m -= less; c.h = Math.min(c.h, c.m); }
            }
        }
        // Za poražené tvory ztratí výdrž jejich hrdina: jeden zásah za všechny najednou (n = tvorů)
        if (st.od && st.od.loss) for (const s of order) heroHit(st, s, lost[s] * st.od.loss, ev, 'ztrata');
        checkWin(st, ev);
    };
    const checkWin = (st, ev) => {
        if (st.win) return;
        const dead = st.p.map(side => side.hp <= 0);
        if (!dead[0] && !dead[1]) return;
        finish(st, dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0, 'hero', ev);
    };
    const finish = (st, winner, why, ev) => {
        st.win = { side: winner, why };
        st.phase = 'over';
        st.q = null;
        ev.push({ type: 'win', side: winner, why });
    };

    // --- Okruhy v tahu: tři konkrétní okruhy (obor parťáka, obor tvorů v balíčku, náhodný), 85.20 ---
    const okruhOk = (side, o) => (side.used[o.key] || 0) < R.OKRUH_USES && side.last !== o.key;
    const pickOkruh = (st, side, topics, taken, avoidTopics = []) => {
        let pool = OKRUHY.filter(o => topics.includes(o.t) && okruhOk(side, o) && !taken.has(o.key));
        const fresh = pool.filter(o => !avoidTopics.includes(o.t));
        if (fresh.length) pool = fresh;
        if (!pool.length) return null;
        const ts = [...new Set(pool.map(o => o.t))];
        const t = ts[Math.floor(rnd(st) * ts.length)];
        const inTopic = pool.filter(o => o.t === t);
        return inTopic[Math.floor(rnd(st) * inTopic.length)];
    };
    // Obory tvorů v balíčku strany: { téma: [jména tvorů] } (vlastní tvorové s obory, karta nese ob a name)
    const deckObory = (side) => {
        const out = {};
        for (const card of [...side.deck, ...side.hand, ...side.board.map(c => c.card).filter(Boolean)]) {
            for (const t of (card && card.ob) || []) (out[t] = out[t] || []).push(card.name || (K.SPECIES[card.id] ? card.id : ''));
        }
        return out;
    };
    const questionOptions = (st, seen = []) => {
        const side = st.p[st.cur];
        const taken = new Set(seen);
        const opts = [];
        const add = (o, extra) => { if (!o) return; taken.add(o.key); opts.push({ t: o.t, k: o.k, n: o.n, key: o.key, ...extra }); };
        const heroTopics = side.hero.ob.map(o => o.t).filter(t => OKRUH_TOPICS.includes(t));
        const fallback = (src) => {
            const pref = pickOkruh(st, side, side.topics, taken, opts.map(o => o.t));
            if (pref) return add(pref, { src: 'oblibene' });
            add(pickOkruh(st, side, OKRUH_TOPICS, taken, opts.map(o => o.t)), { src });
        };
        const o1 = pickOkruh(st, side, heroTopics, taken);
        if (o1) add(o1, { src: 'partak', stars: (side.hero.ob.find(o => o.t === o1.t) || {}).s || 1 });
        else fallback('nahoda');
        const obory = deckObory(side);
        const o2 = pickOkruh(st, side, Object.keys(obory), taken, opts.map(o => o.t));
        if (o2) { const names = obory[o2.t]; add(o2, { src: 'tvor', who: names[Math.floor(rnd(st) * names.length)] }); }
        else fallback('nahoda');
        add(pickOkruh(st, side, OKRUH_TOPICS, taken, opts.map(o => o.t)), { src: 'nahoda' });
        // Pojistka: kdyby všechny okruhy došly (nemůže se stát, okruhů je přes sto), nabídne se cokoli
        while (opts.length < 3) { const o = OKRUHY.find(x => !taken.has(x.key)); add(o, { src: 'nahoda' }); }
        return opts;
    };
    const questionChoices = (state) => (state.phase === 'topic' && state.q ? state.q.opts.map(o => ({ ...o })) : []);
    // Jiné tři okruhy v tomtéž tahu: po pauze proti člověku (duel-server.js), ať si k nim hráč během ní nemůže hledat odpovědi
    const redrawTopics = (state) => {
        if (state.phase !== 'topic' || !state.q) return state;
        const st = clone(state);
        st.q = { ...st.q, opts: questionOptions(st, state.q.opts.map(o => o.key)) };
        return st;
    };
    // Téma vybraného okruhu pro generátor otázek v UI: { topic, categories, tier, key } (85.6)
    const questionTopic = (state) => {
        if (!state.q || state.q.pick < 0) return null;
        const o = state.q.opts[state.q.pick];
        return { topic: o.t, categories: [o.k], tier: 'known', key: o.key, name: o.n, src: o.src };
    };

    // --- Průběh tahu ---
    const beginTurn = (st, ev) => {
        st.n[st.cur] += 1;
        st.turn += 1;
        st.ac = 0;
        st.phase = 'topic';
        st.q = { opts: questionOptions(st), pick: -1, adv: false };
        ev.push({ type: 'turn', side: st.cur, n: st.n[st.cur] });
        ev.push({ type: 'question', side: st.cur, opts: st.q.opts.map(o => ({ ...o })) });
    };
    // Po odpovědi: lucerny, začátek tahu tvorů (Rychlý, uspání, ještěrka, světluška, chameleon, krtník), dobrání karty
    const startOfTurn = (st, ev) => {
        const s = st.cur;
        const side = st.p[s];
        side.cap = Math.min(R.MANA_MAX, st.n[s]);
        side.mana = side.cap + (side.correct ? 1 : 0) + side.manaNext;
        side.manaNext = 0;
        for (const c of side.board) {
            const ab = abOf(c);
            c.fr = false; c.at = 0; c.tn += 1;
            delete c.op;
            delete c.sh;
            c.na = c.frz > 0;
            if (c.frz > 0) c.frz -= 1;
            if (ab.start && ab.start.atkUp && c.a < ab.start.max) { c.a += ab.start.atkUp; ev.push({ type: 'buff', side: s, u: c.u, a: ab.start.atkUp, why: 'start', by: c.u }); }
            if (ab.start && ab.start.mana) { side.mana += ab.start.mana; ev.push({ type: 'mana-bonus', side: s, u: c.u, n: ab.start.mana, by: c.u }); }
            if (has(c, 'restealth') && !has(c, 'skryty')) { addKw(c, 'skryty'); ev.push({ type: 'stealth', side: s, u: c.u, by: c.u, why: 'restealth' }); }
            if (c.hn) { c.hn = false; addKw(c, 'skryty'); ev.push({ type: 'stealth', side: s, u: c.u, by: c.u, why: 'restealthOnce' }); }
            if (ab.krtnik && !c.kd && c.tn >= ab.krtnik.turn) {
                c.kd = true;
                dropKw(c, 'skryty');
                ev.push({ type: 'stealth-off', side: s, u: c.u, by: c.u });
                heroHit(st, 1 - s, ab.krtnik.dmg, ev, 'krtnik', c.u);
            }
        }
        ev.push({ type: 'mana', side: s, n: side.mana, cap: side.cap, bonus: side.correct ? 1 : 0 });
        cleanup(st, ev);
        if (st.win) return;
        hatchEggs(st, s, ev);
        // Správná odpověď posílí do konce tahu všechny tvory, kteří teď na poli jsou (i právě vylíhlé)
        if (side.correct && st.od && st.od.atk) for (const c of side.board) if (!isEgg(c)) { c.tmp += st.od.atk; ev.push({ type: 'buff', side: s, u: c.u, a: st.od.atk, temp: true, why: 'odpoved' }); }
        draw(st, s, ev);
        // První svítání: správná odpověď přidá kartu navíc. S prázdným balíčkem nic, ať za ni nikdo neztratí výdrž
        const env = envDef(st);
        if (side.correct && env && env.drawCorrect) for (let i = 0; i < env.drawCorrect && side.deck.length; i++) draw(st, s, ev);
        cleanup(st, ev);
        if (st.win) return;
        st.phase = 'main';
    };
    const endOfTurn = (st, ev) => {
        const s = st.cur;
        const side = st.p[s];
        const foe = st.p[1 - s];
        // Dočasné posily končí všem naráz a jako první, až potom schopnosti na konci tahu
        for (const c of side.board) if (c.tmp) { const more = c.tmp; c.tmp = 0; ev.push({ type: 'buff', side: s, u: c.u, a: -more, why: 'temp-end' }); }
        for (const c of [...side.board]) {
            if (c.h <= 0) continue;
            c.rt = false;
            const e = abOf(c).end;
            if (!e) continue;
            if (e.healOther) {
                const o = side.board.filter(x => x !== c && !isEgg(x) && x.h > 0 && x.h < x.m).sort((x, y) => (y.m - y.h) - (x.m - x.h) || x.u - y.u)[0];
                if (o) healCreature(s, o, e.healOther, ev, c.u);
            }
            if (e.grow) { c.h += e.grow; c.m += e.grow; ev.push({ type: 'buff', side: s, u: c.u, h: e.grow, why: 'end', by: c.u }); }
            if (e.healFull) healCreature(s, c, c.m, ev, c.u);
            if (e.pingAll) for (const t of [...foe.board]) hurt(st, 1 - s, t, e.pingAll, c, 'schopnost', ev);
            if (e.pingHero) heroHit(st, 1 - s, e.pingHero, ev, c.id, c.u);
            if (e.healHero) healHero(st, s, e.healHero, ev, c.u);
            if (e.chick && c.ch < e.chick && side.board.length < R.BOARD_MAX) { c.ch += 1; summon(st, s, { id: 'kure' }, ev, true, c.u); }
        }
        for (const c of side.board) { c.na = false; c.tmp = 0; c.rt = false; }
        cleanup(st, ev);
        const env = envDef(st);
        if (!st.win && env && env.endDmgAll) {
            for (let k = 0; k < 2; k++) for (const t of [...st.p[k].board]) hurt(st, k, t, env.endDmgAll, null, 'prostredi', ev);
            cleanup(st, ev);
        }
        // Cesta slunce: uzdraví zraněné tvory hráče, kterému tah právě končí
        if (!st.win && env && env.endHeal) for (const c of side.board) healCreature(s, c, env.endHeal, ev, undefined, 'prostredi');
    };
    const nextTurn = (st, ev) => {
        if (st.win) return;
        if (st.n[0] >= R.TURN_CAP && st.n[1] >= R.TURN_CAP) {
            const [a, b] = [st.p[0].hp, st.p[1].hp];
            finish(st, a === b ? -1 : a > b ? 0 : 1, 'cap', ev);
            return;
        }
        st.cur = 1 - st.cur;
        st.p[st.cur].correct = false;
        beginTurn(st, ev);
    };

    // --- Cíle ---
    // Na koho jde zaútočit (bez Hlídky): viditelní tvorové soupeře a jeho vejce. Karty vejce vybrat nesmí (playTargets)
    const enemyTargets = (st, s) => st.p[1 - s].board.filter(visible);
    // Druh cíle pro zahrání karty: 'enemy', 'bounce' (tvor soupeře do ceny N), 'own', 'ownOther' (jiný tvůj tvor) nebo ''
    const playTargetKind = (card) => {
        const d = def(card.id);
        if (!d) return '';
        if (isCreatureId(card.id)) {
            const p = d.ab.play || {};
            if (p.dmg || p.entangle) return 'enemy';
            if (p.bounce) return 'bounce';
            if (p.buffOther) return 'ownOther';
            return '';
        }
        return d.k === 'pomucka' ? d.target || '' : '';
    };
    const playTargets = (st, s, card) => {
        const kind = playTargetKind(card);
        if (kind === 'enemy') return enemyTargets(st, s).filter(c => !isEgg(c) && !(K.OTHERS[card.id] && has(c, 'nospell') && K.OTHERS[card.id].eff.dmg));
        if (kind === 'bounce') return enemyTargets(st, s).filter(c => !isEgg(c) && costOf(c.card || { id: c.id }) <= def(card.id).ab.play.bounce);
        if (kind === 'own' || kind === 'ownOther') return st.p[s].board.filter(c => !isEgg(c));
        return [];
    };
    const guardsOf = (st, s) => st.p[s].board.filter(c => has(c, 'hlidka') && visible(c));
    const maxAttacks = (c) => (has(c, 'dvojity') ? 2 : 1);
    // Koho na poli soupeře tvor dosáhne: Hlídka chrání ostatní před každým, jen Přelet ji obletí
    const inReach = (st, s, c) => { const guards = guardsOf(st, 1 - s); return guards.length && !has(c, 'prelet') ? guards : enemyTargets(st, s); };
    // Čerstvě zahraný tvor bez Rychlého a Výpadu smí v tomhle tahu jen na odkryté tvory
    const onlyOpen = (c) => c.fr && !has(c, 'rychly') && !c.rt && !has(c, 'vypad');
    const isOpen = (c) => Boolean(c && c.op);
    // Smí tvor teď útočit? (strana na tahu, fáze main, nezahraný v tomto tahu nebo Rychlý / Výpad nebo má před sebou odkrytého,
    // neuspaný, s útokem nad 0)
    const canAttack = (st, s, c) => st.phase === 'main' && s === st.cur && c.h > 0 && !c.na && c.at < maxAttacks(c) && atkOf(st, c) > 0
        && (!onlyOpen(c) || inReach(st, s, c).some(isOpen));
    const heroAttackable = (st, s, c) => !has(c, 'noface') && !(c.fr && !has(c, 'rychly') && !c.rt) && (!guardsOf(st, 1 - s).length || has(c, 'prelet'));
    const attackTargets = (st, s, c) => {
        if (!canAttack(st, s, c)) return [];
        const list = inReach(st, s, c);
        const out = (onlyOpen(c) ? list.filter(isOpen) : list).map(t => t.u);
        if (heroAttackable(st, s, c)) out.push('hero');
        return out;
    };

    // --- Zahrání karty ---
    const playCard = (st, s, action, ev) => {
        const side = st.p[s];
        const i = side.hand.findIndex(card => card.u === action.u);
        if (i < 0) return 'Tahle karta v ruce není.';
        const card = side.hand[i];
        const d = def(card.id);
        const kind = kindOf(card.id);
        if (d.c > side.mana) return 'Na tuhle kartu nemáš dost luceren.';
        if ((kind === 'tvor' || kind === 'vejce') && side.board.length >= R.BOARD_MAX) return 'Pole je plné.';
        if (kind === 'lest' && (side.secrets.length >= R.SECRETS_MAX || side.secrets.some(x => x.id === card.id))) return 'Víc Lstí teď nastražit nejde.';
        const targets = playTargets(st, s, card);
        let target = null;
        if (action.target !== undefined && action.target !== null) {
            target = targets.find(c => c.u === action.target);
            if (!target) return 'Na tohle mířit nejde.';
        } else if (targets.length) return 'Vyber cíl.';
        else if (kind === 'pomucka' && K.OTHERS[card.id].target) return 'Tahle Pomůcka teď nemá na koho působit.';
        side.mana -= d.c;
        side.hand.splice(i, 1);
        ev.push({ type: 'play', side: s, u: card.u, id: card.id, kind, target: target ? target.u : undefined });
        if (kind === 'tvor') playCreature(st, s, card, target, ev);
        else if (kind === 'vejce') summon(st, s, card, ev);
        else if (kind === 'pomucka') playPomucka(st, s, card, target, ev);
        else if (kind === 'prostredi') setEnv(st, card.id, s, ev);
        else if (kind === 'lest') { side.secrets.push({ u: card.u, id: card.id, open: false }); ev.push({ type: 'secret-set', side: s, u: card.u, id: card.id }); }
        cleanup(st, ev);
        return '';
    };
    const playCreature = (st, s, card, target, ev) => {
        const side = st.p[s];
        const c = summon(st, s, card, ev);
        const p = abOf(c).play || {};
        const foe = 1 - s;
        if (p.dmg && target) hurt(st, foe, target, p.dmg + (p.dmgVs && target.g === p.dmgVs ? 1 : 0), c, 'schopnost', ev);
        if (p.dmgAll) for (const t of [...st.p[foe].board]) hurt(st, foe, t, p.dmgAll, c, 'schopnost', ev);
        if (p.teamAtk) for (const o of side.board) if (o !== c && !isEgg(o) && (!p.teamG || o.g === p.teamG)) { o.tmp += p.teamAtk; ev.push({ type: 'buff', side: s, u: o.u, a: p.teamAtk, temp: true, by: c.u }); }
        if (p.reveal) reveal(st, foe, ev, true, c.u);
        if (p.token && side.board.length < R.BOARD_MAX) summon(st, s, { id: 'vrabcik' }, ev, true, c.u);
        if (p.buffOther && target) { target.h += p.buffOther; target.m += p.buffOther; ev.push({ type: 'buff', side: s, u: target.u, h: p.buffOther, by: c.u }); }
        if (p.healTeam) for (const o of side.board) healCreature(s, o, p.healTeam, ev, c.u);
        if (p.manaNow) { side.mana += p.manaNow; ev.push({ type: 'mana-bonus', side: s, u: c.u, n: p.manaNow, by: c.u }); }
        if (p.entangle && target) { target.frz = 1; ev.push({ type: 'freeze', side: foe, u: target.u, by: c.u }); }
        if (p.bounce && target) bounce(st, foe, target, ev, c.u);
        // Vědění: karta zahraná v tahu se správnou odpovědí
        const v = vedeniOf(c.card || { id: c.id });
        const skill = skillOf(c.card);
        if (v || skill) c.vd = side.correct ? 1 : 0; // bonus nastal / nenastal, řekne to detail karty na poli (duel-texty.js)
        if (v && side.correct) {
            ev.push({ type: 'knowledge', side: s, u: c.u, id: c.id });
            if (v.atk) c.a += v.atk;
            if (v.hp) { c.h += v.hp; c.m += v.hp; }
            if (v.atk || v.hp) ev.push({ type: 'buff', side: s, u: c.u, a: v.atk || 0, h: v.hp || 0, why: 'vedeni' });
            for (let k = 0; k < (v.draw || 0); k++) draw(st, s, ev);
            if (v.heroHp) { side.hp += v.heroHp; ev.push({ type: 'heal', side: s, hero: true, n: v.heroHp, over: true }); }
        }
        if (skill && side.correct && !swapOf(c.card)) useSkill(st, s, c, skill, ev);
        cleanup(st, ev);
        if (st.win || !side.board.includes(c)) return;
        // Lsti soupeře, které čekají na zahrání tvora
        if (takeSecret(st, foe, 'kukacci-vejce', ev)) {
            const fside = st.p[foe];
            const chick = { id: 'kure', src: 'lest', st: 1, own: false, u: ++st.uid };
            if (fside.hand.length < R.HAND_MAX) { fside.hand.push(chick); ev.push({ type: 'draw', side: foe, card: { u: chick.u, id: chick.id } }); }
            else ev.push({ type: 'burn', side: foe, card: { u: chick.u, id: chick.id } });
        }
        if (takeSecret(st, foe, 'mlha', ev, { u: c.u })) { c.frz = 1; ev.push({ type: 'freeze', side: s, u: c.u }); }
    };
    // Naučená schopnost z Hnízda (oddíl 136), jen při zahrání v tahu se správnou odpovědí. Události nesou by = kdo a why = 'umi-' a schopnost
    const useSkill = (st, s, c, skill, ev) => {
        const foe = 1 - s;
        // Kdo nemá komu pomoct, koho uspat ani komu vrátit výdrž, je sám o něco odolnější
        const helpSelf = (why) => { c.h += skill.alone; c.m += skill.alone; ev.push({ type: 'buff', side: s, u: c.u, h: skill.alone, by: c.u, why }); };
        if (skill.rush) { c.rt = true; ev.push({ type: 'rush', side: s, u: c.u, by: c.u, why: 'umi-r' }); }
        if (skill.hit) { const t = strongest(st, foe); if (t) hurt(st, foe, t, skill.hit, c, 'schopnost', ev, 'umi-l'); }
        if (skill.freeze) {
            const t = strongest(st, foe, true);
            if (t) { t.frz = 1; ev.push({ type: 'freeze', side: foe, u: t.u, by: c.u, why: 'umi-s' }); }
            else helpSelf('umi-s');
        }
        if (skill.team) {
            const others = st.p[s].board.filter(o => o !== c && !isEgg(o));
            for (const o of others) { o.h += skill.team; o.m += skill.team; ev.push({ type: 'buff', side: s, u: o.u, h: skill.team, by: c.u, why: 'umi-p' }); }
            if (!others.length) helpSelf('umi-p');
        }
        if (skill.shield) { c.sh = skill.shield; ev.push({ type: 'shield', side: s, u: c.u, by: c.u, why: 'umi-b' }); }
        // Hrdina, kterého právě porazila únava, už zachránit nejde
        if (skill.heal && st.p[s].hp > 0) {
            if (st.p[s].hp < st.p[s].max0) healHero(st, s, skill.heal, ev, c.u, 'umi-c');
            else helpSelf('umi-c');
        }
    };
    // Koho najde Lov a Uspávání mezi tvory strany s: nejvyšší útok, jak ho ukazuje karta, při shodě nižší výdrž, pak ten, kdo je na poli
    // nejdéle. Skrytého tvora ani vejce nenajdou. awake = jen ti, kdo ještě nespí (Uspávání neuspí dvakrát téhož)
    const strongest = (st, s, awake = false) => st.p[s].board.filter(c => visible(c) && !isEgg(c) && c.h > 0 && !(awake && c.frz))
        .reduce((best, c) => { const more = best ? atkOf(st, c) - atkOf(st, best) : 1; return more > 0 || (more === 0 && c.h < best.h) ? c : best; }, null);
    // Odhalení (puštík bradatý: Lsti i skryté tvory, Lupa: jen Lsti). Odhalená Lest zůstává a dál čeká na svou podmínku (rozhodnuto v 85.0)
    const reveal = (st, s, ev, creatures = true, by = undefined) => {
        const side = st.p[s];
        for (const x of side.secrets) if (!x.open) { x.open = true; ev.push({ type: 'secret-open', side: s, u: x.u, id: x.id, by }); }
        if (creatures) for (const c of side.board) if (has(c, 'skryty')) { dropKw(c, 'skryty'); ev.push({ type: 'stealth-off', side: s, u: c.u, by }); }
    };
    const bounce = (st, s, target, ev, by) => {
        const side = st.p[s];
        side.board = side.board.filter(c => c !== target);
        const card = target.card ? { ...target.card, u: target.u } : { id: target.id, src: 'token', st: 1, own: false, u: target.u };
        const room = side.hand.length < R.HAND_MAX;
        if (room) side.hand.push(card);
        ev.push({ type: 'return', side: s, u: target.u, id: target.id, by });
        if (!room) ev.push({ type: 'burn', side: s, by, card: { u: card.u, id: card.id } });
    };
    const playPomucka = (st, s, card, target, ev) => {
        const side = st.p[s];
        const foe = 1 - s;
        if (takeSecret(st, foe, 'ozvena', ev, { id2: card.id })) return;
        const d = K.OTHERS[card.id];
        const e = side.correct && d.ved ? d.ved : d.eff;
        if (side.correct && d.ved) ev.push({ type: 'knowledge', side: s, u: card.u, id: card.id });
        if (e.buff && target) {
            const buffOne = (c) => { c.a += e.buff.a || 0; c.h += e.buff.h || 0; c.m += e.buff.h || 0; ev.push({ type: 'buff', side: s, u: c.u, a: e.buff.a || 0, h: e.buff.h || 0 }); };
            buffOne(target);
            if (e.second) { const o = side.board.filter(c => c !== target && !isEgg(c)).sort((x, y) => (y.a + y.h) - (x.a + x.h) || x.u - y.u)[0]; if (o) buffOne(o); }
        }
        if (e.temp && target) { target.tmp += e.temp; ev.push({ type: 'buff', side: s, u: target.u, a: e.temp, temp: true }); }
        if (e.rush && target) target.rt = true;
        if (e.healHero) healHero(st, s, e.healHero, ev);
        if (e.healTeam) for (const c of side.board) healCreature(s, c, e.healTeam, ev);
        if (e.freeze && target) { target.frz = 1; ev.push({ type: 'freeze', side: foe, u: target.u }); }
        if (e.dmg && target) hurt(st, foe, target, e.dmg, null, 'pomucka', ev);
        if (e.dmgAll) for (const t of [...st.p[foe].board]) hurt(st, foe, t, e.dmgAll, null, 'pomucka', ev);
        if (e.revealSecrets) reveal(st, foe, ev, false);
        for (let k = 0; k < (e.draw || 0); k++) draw(st, s, ev);
        if (e.manaNext) { side.manaNext += e.manaNext; ev.push({ type: 'mana-next', side: s, n: e.manaNext }); }
    };

    // --- Útok ---
    const attack = (st, s, action, ev) => {
        const side = st.p[s];
        const foe = 1 - s;
        const a = side.board.find(c => c.u === action.u);
        if (!a) return 'Tenhle tvor na poli není.';
        if (isEgg(a)) return 'Vejce neútočí.';
        const targets = attackTargets(st, s, a);
        const want = action.target === 'hero' ? 'hero' : action.target;
        if (!targets.includes(want)) return canAttack(st, s, a) ? 'Na tohle teď útočit nejde.' : 'Tenhle tvor teď útočit nemůže.';
        let d = want === 'hero' ? null : st.p[foe].board.find(c => c.u === want);
        ev.push({ type: 'attack', side: s, u: a.u, target: want });
        a.at += 1;
        // Kdo zaútočí na hrdinu, odkryje se (platí, i když ho Lest pošle jinam). Na prázdném poli soupeře ne (st.od.clear), vejce tvor není
        if (!d && st.od && !(st.od.clear && st.p[foe].board.every(isEgg))) a.op = 1;
        // Útočník se tím odhalí (Skrytý), sovice sněžná se příští tah jednou znovu skryje
        if (has(a, 'skryty')) {
            dropKw(a, 'skryty');
            ev.push({ type: 'stealth-off', side: s, u: a.u });
        }
        // Rozhoduje první útok, i když ji předtím odhalil soupeř
        if (has(a, 'restealthOnce')) { dropKw(a, 'restealthOnce'); a.hn = true; }
        // Ježura se útokem rozvine a zásahy ji už zraňují naplno
        if (has(a, 'svine')) dropKw(a, 'svine');
        // Lsti soupeře na útok
        if (takeSecret(st, foe, 'ostruzini', ev, { u: a.u })) {
            const life = a.rb;
            hurt(st, s, a, 3, null, 'lest', ev);
            cleanup(st, ev);
            // Koho to porazilo, ten už nezaútočí, ani Fénix, který se hned vrátil
            if (st.win || !side.board.includes(a) || a.h <= 0 || life !== a.rb) return '';
        }
        if (d && !isEgg(d) && takeSecret(st, foe, 'ukryt', ev, { u: d.u })) { ev.push({ type: 'miss', side: s, u: a.u }); return ''; }
        if (!d && st.p[foe].board.length < R.BOARD_MAX && takeSecret(st, foe, 'hejno', ev)) {
            const first = summon(st, foe, { id: 'vrabcik' }, ev, true);
            summon(st, foe, { id: 'vrabcik' }, ev, true);
            d = first;
            ev.push({ type: 'redirect', side: s, u: a.u, target: first.u });
        }
        if (!d) {
            heroHit(st, foe, atkOf(st, a), ev, 'attack');
        } else {
            const lov = lovOf(a, d);
            const kick = isEgg(d) ? 0 : abOf(a).kick || 0;
            let out = atkOf(st, a) + lov + kick;
            const fan = has(d, 'vejir') && out > 0;
            if (fan) out = Math.max(0, out - 2);
            if (lov) ev.push({ type: 'lov', side: s, u: a.u, target: d.u, n: lov });
            const dealt = hurt(st, foe, d, out, a, 'boj', ev);
            // Vějíř vzal celý útok: ať je vidět, že páv výdrž neztratil
            if (fan && !out) ev.push({ type: 'hit', side: foe, u: d.u, n: 0, kind: 'boj', by: a.u, vejir: true });
            const dDown = d.h <= 0;
            let back = 0;
            // Odkrytý tvor se nebrání: útočníkovi se od něj nic nestane
            const calm = isOpen(d);
            if (!(has(a, 'first') && dDown) && !calm) {
                back = hurt(st, s, a, atkOf(st, d), d, 'boj', ev);
                const thorns = abOf(d).thorns;
                if (thorns) hurt(st, s, a, thorns, d, 'schopnost', ev);
            }
            // Hořká kapka: pták, který berušku zraní, se vrací domů
            if (!calm && has(d, 'jedptaci') && a.g === 'ptak' && dealt > 0 && a.h > 0) { a.h = 0; ev.push({ type: 'hit', side: s, u: a.u, n: 0, jed: true, kind: 'boj', why: 'jedptaci', by: d.u }); saveFromDeath(st, s, a, ev); }
            // Koho beruška sama zranila, toho už porazil její zásah. Kdo díky Lsti zůstal s 1 výdrží, tomu podruhé neublíží
            if (has(a, 'jedptaci') && d.g === 'ptak' && back > 0 && dealt <= 0 && d.h > 0) { d.h = 0; ev.push({ type: 'hit', side: foe, u: d.u, n: 0, jed: true, kind: 'boj', why: 'jedptaci', by: a.u }); saveFromDeath(st, foe, d, ev); }
            if (!calm && abOf(d).freezeAttacker && a.h > 0) { a.frz = 1; ev.push({ type: 'freeze', side: s, u: a.u, by: d.u }); }
            const killed = d.h <= 0 && !isEgg(d);
            // Útočník, který padl už v boji, po útoku nic ztratit nemůže, Lest proto počká na dalšího
            if (a.h > 0 && takeSecret(st, foe, 'varovne-barvy', ev, { u: a.u })) hurt(st, s, a, 2, null, 'lest', ev);
            cleanup(st, ev);
            if (killed && !st.win && side.board.includes(a) && a.h > 0) {
                const k = abOf(a).onKill;
                if (k && k.draw) draw(st, s, ev, a.u);
                if (k && k.heal) healCreature(s, a, k.heal, ev, a.u);
                if (k && k.again) { a.at -= 1; ev.push({ type: 'again', side: s, u: a.u, by: a.u }); }
                cleanup(st, ev);
            }
            return '';
        }
        // Hra končí ve chvíli, kdy hrdina přijde o poslední výdrž. Lest poraženého hrdiny už z výhry remízu neudělá
        checkWin(st, ev);
        if (st.win) return '';
        if (takeSecret(st, foe, 'varovne-barvy', ev, { u: a.u })) hurt(st, s, a, 2, null, 'lest', ev);
        cleanup(st, ev);
        return '';
    };

    // --- Akce: apply / applyMut ---
    // Akce: { type: 'mulligan', side, cards: [u] } | { type: 'topic', i } | { type: 'advice' } | { type: 'answer', correct }
    // | { type: 'play', u, target? } | { type: 'attack', u, target: u | 'hero' } | { type: 'clover' } | { type: 'end' }
    // | { type: 'concede', side }. Kromě mulliganu a vzdání hraje vždy strana na tahu (state.cur).
    const applyMut = (st, action, ev = []) => {
        if (!action || typeof action.type !== 'string') return 'Neznámá akce.';
        if (st.v !== VERSION || st.kv !== K.VERSION) return 'Tahle hra je ze starší verze, začni novou.';
        if (st.phase === 'over') return 'Hra už skončila.';
        const s = st.cur;
        const side = st.p[s];
        if (action.type === 'concede') {
            const who = action.side === 0 || action.side === 1 ? action.side : s;
            finish(st, 1 - who, 'concede', ev);
            return '';
        }
        if (st.phase === 'mulligan') {
            if (action.type !== 'mulligan' || (action.side !== 0 && action.side !== 1)) return 'Teď se vyměňují karty.';
            const me = st.p[action.side];
            if (me.mul) return 'Karty už jsou vyměněné.';
            const back = (Array.isArray(action.cards) ? action.cards : []).filter(u => me.hand.some(card => card.u === u));
            if (new Set(back).size !== back.length) return 'Každou kartu jde vrátit jen jednou.';
            const returned = me.hand.filter(card => back.includes(card.u));
            me.hand = me.hand.filter(card => !back.includes(card.u));
            me.deck = shuffleBy([...me.deck, ...returned], () => rnd(st));
            for (let k = 0; k < returned.length; k++) draw(st, action.side, ev);
            me.mul = true;
            ev.push({ type: 'mulligan', side: action.side, n: returned.length });
            if (st.p[0].mul && st.p[1].mul) beginTurn(st, ev);
            return '';
        }
        st.ac += 1;
        const error = applyTurn(st, action, ev, s, side);
        if (error) st.ac -= 1;
        return error;
    };
    // Akce ve fázích topic, question a main (chyba vrací se před jakoukoli změnou stavu)
    const applyTurn = (st, action, ev, s, side) => {
        if (st.phase === 'topic') {
            if (action.type !== 'topic') return 'Nejdřív vyber okruh.';
            const i = Number.isInteger(action.i) && action.i >= 0 && action.i < st.q.opts.length ? action.i : -1;
            if (i < 0) return 'Takový okruh v nabídce není.';
            st.q.pick = i;
            st.phase = 'question';
            ev.push({ type: 'topic', side: s, i, okruh: { ...st.q.opts[i] } });
            return '';
        }
        if (st.phase === 'question') {
            if (action.type === 'advice') {
                if (side.adv <= 0 || st.q.adv) return 'Hrdina teď poradit nemůže.';
                side.adv -= 1;
                st.q.adv = true;
                const o = st.q.opts[st.q.pick];
                ev.push({ type: 'advice', side: s, left: side.adv, inObor: side.hero.ob.some(x => x.t === o.t) });
                return '';
            }
            if (action.type !== 'answer') return 'Nejdřív odpověz.';
            const o = st.q.opts[st.q.pick];
            side.correct = action.correct === true;
            side.used[o.key] = (side.used[o.key] || 0) + 1;
            side.last = o.key;
            ev.push({ type: 'answer', side: s, correct: side.correct, key: o.key });
            startOfTurn(st, ev);
            return '';
        }
        // fáze main
        if (action.type === 'play') return playCard(st, s, action, ev);
        if (action.type === 'attack') return attack(st, s, action, ev);
        if (action.type === 'clover') {
            if (!side.clover) return 'Čtyřlístek už nemáš.';
            side.clover = false;
            side.mana += 1;
            ev.push({ type: 'clover', side: s });
            return '';
        }
        if (action.type === 'end') {
            ev.push({ type: 'end', side: s });
            endOfTurn(st, ev);
            nextTurn(st, ev);
            return '';
        }
        return 'Tohle teď nejde.';
    };
    const apply = (state, action, { trace = false } = {}) => {
        const st = clone(state);
        const events = [];
        const frames = [];
        // Snímek hned po každé události, ať UI umí akci přehrát po krocích a nemusí si pravidla počítat znovu
        const ev = trace ? { push: (e) => { events.push(e); frames.push(clone(st)); } } : events;
        const error = applyMut(st, action, ev);
        if (error) return { state, events: [], error, ...(trace ? { frames: [] } : {}) };
        return { state: st, events, error: '', ...(trace ? { frames } : {}) };
    };

    // --- Co jde teď udělat (pro UI, boty a testy) ---
    const legalActions = (st, side) => {
        if (st.phase === 'over') return [];
        const out = [{ type: 'concede', side }];
        if (st.phase === 'mulligan') return st.p[side].mul ? out : [{ type: 'mulligan', side, cards: [] }, ...out];
        if (side !== st.cur) return out;
        const me = st.p[side];
        if (st.phase === 'topic') return [...st.q.opts.map((o, i) => ({ type: 'topic', i })), ...out];
        if (st.phase === 'question') return [{ type: 'answer', correct: true }, { type: 'answer', correct: false }, ...(me.adv > 0 && !st.q.adv ? [{ type: 'advice' }] : []), ...out];
        for (const card of me.hand) {
            const d = def(card.id);
            const kind = kindOf(card.id);
            if (d.c > me.mana) continue;
            if ((kind === 'tvor' || kind === 'vejce') && me.board.length >= R.BOARD_MAX) continue;
            if (kind === 'lest' && (me.secrets.length >= R.SECRETS_MAX || me.secrets.some(x => x.id === card.id))) continue;
            const targets = playTargets(st, side, card);
            if (targets.length) for (const t of targets) out.push({ type: 'play', u: card.u, target: t.u });
            else if (!(kind === 'pomucka' && K.OTHERS[card.id].target)) out.push({ type: 'play', u: card.u });
        }
        for (const c of me.board) for (const t of attackTargets(st, side, c)) out.push({ type: 'attack', u: c.u, target: t });
        if (me.clover) out.push({ type: 'clover' });
        out.push({ type: 'end' });
        return out;
    };

    // --- Co smí strana vidět (skrytá informace, 85.14): ruku, balíček a Lsti soupeře ne, vlastní balíček jen počet ---
    const HIDDEN = { hidden: true };
    const view = (st, side) => {
        const v = clone(st);
        v.seed = '';
        v.p.forEach((p, i) => {
            p.deck = p.deck.map(() => ({ ...HIDDEN }));
            if (i !== side) {
                p.hand = p.hand.map(() => ({ ...HIDDEN }));
                p.secrets = p.secrets.map(x => (x.open ? x : { ...HIDDEN }));
                p.bs = '';
            }
        });
        return v;
    };
    // Události pro jednu stranu: líznutá karta soupeře bez karty, zahraná a nastražená Lest soupeře bez názvu
    const eventsFor = (events, side) => events.map(e => {
        if (e.side === side) return e;
        if (e.type === 'draw') return { type: e.type, side: e.side, by: e.by };
        if (e.type === 'play' && e.kind === 'lest') return { type: e.type, side: e.side, u: e.u, kind: e.kind };
        if (e.type === 'secret-set') return { type: e.type, side: e.side };
        return e;
    });

    // Zkratky akcí podle návrhu API (85.12), každá vrací { state, events, error } jako apply
    const mulligan = (state, side, cards) => apply(state, { type: 'mulligan', side, cards });
    const chooseTopic = (state, i) => apply(state, { type: 'topic', i });
    const advice = (state) => apply(state, { type: 'advice' });
    const answer = (state, correct) => apply(state, { type: 'answer', correct });

    // Postavení pozice (návod s řízenou hrou a testy): place dá tvora z karty rovnou na pole bez účinků při příchodu, ready = smí hned
    // útočit; giveCard dá kartu do ruky. Obojí vrací { state, u } a původní stav nemění.
    const place = (state, side, card, { ready = true } = {}) => {
        const st = clone(state);
        const c = summon(st, side, cardIn(card, ++st.uid), []);
        if (!c) return { state, u: 0 };
        if (ready) c.fr = false;
        return { state: st, u: c.u };
    };
    const giveCard = (state, side, card) => {
        const st = clone(state);
        const u = ++st.uid;
        st.p[side].hand.push(cardIn(card, u));
        return { state: st, u };
    };

    // Výsledek hry pro stranu: 'win', 'loss', 'draw' nebo '' (hra běží)
    const resultFor = (st, side) => (!st.win ? '' : st.win.side === -1 ? 'draw' : st.win.side === side ? 'win' : 'loss');

    // Pomocné výpočty pro boty a UI (nic nemění)
    const rules = { def, kindOf, isCreatureId, isEgg, creatureStats, costOf, abOf, has, visible, atkOf, envAtk, lovOf, guardsOf, canAttack, attackTargets, heroAttackable, playTargets, playTargetKind, enemyTargets, maxAttacks, hasSecret, isOpen, onlyOpen, countsLoss, strongest };

    return {
        VERSION, OKRUHY, OKRUH_TOPICS, rndKey, shuffleBy, clone, validateDeck, heroHpOf, adviceOf, creatureStats, vedeniOf, bodyOf, skillOf, swapOf, isRaised, isDated, newGame, apply, applyMut, legalActions,
        questionChoices, questionTopic, redrawTopics, view, eventsFor, resultFor, mulligan, chooseTopic, advice, answer, place, giveCard, rules
    };
});
