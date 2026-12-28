// Karetní duel proti lidem: rozhodčí hry na serveru (docs/sovicka/98-duel-proti-lidem.md, oddíly 98.1, 98.3, 98.6, 98.15 a pauza 98.32).
// Čistá logika bez sítě, bez databáze a bez vlastního času: dovnitř jde hra, strana, akce a čas, ven nová hra a zpráva pro každého
// hráče. Edge Function kolem ní (supabase/functions/duel) jen načte a uloží řádek hry. Na server jde v balíku duel-motor-<otisk>.js
// (scripts/duel-motor.js, 98.20), v aplikaci zatím není (index.html ani sw.js ho neznají).
// - Pravidla karet počítá jen duel.js (Duel.apply). Tady jsou hodiny, prázdné tahy, otázka, co kdo smí vidět, a konec hry.
// - Hra: { sv, ver, kind, pamet (co si radící tvorové pamatují), st (celý tajný stav enginu), q (otázka se správnou možností), cl (hodiny), acted, idle, t, t0, over,
//   hv (verze, ve které se naposledy změnila hra, ne jen návrh pauzy), pz (pauza) }.
//   Je to čisté JSON a nikdy nesmí odejít do telefonu. Do telefonu jdou jen zprávy z pack().
// - Zpráva: { ver, hv, view, steps: [{ events, frames }], q, clock, ceka, pz, over }. Hráč je v ní vždy strana 0 a soupeř strana 1, druhému
//   hráči se proto všechno převrací na jediném místě (flipState, flipEvent). frames jsou rozdíly proti view, rozbalí je unpack().
// - Kdo zrovna neodpovídá, dostane q.ceka = true, jen text možností a správnou možnost až po odpovědi soupeře (98.8).
// - Náhoda: createSeededRandom má uvnitř jen 32 bitů, takže by šla ze semínka uhodnout podle vlastních karet. Server proto do každého
//   volání dává nové semínko (opts.seed z crypto) a karty před hrou zamíchá silnou náhodou (opts.random), viz 98.4.
// - Čas je v milisekundách a posílá ho volající. Zpráva nese jen zbývající čas, ať nezáleží na hodinách v telefonu.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./nest-partak.js') : root.MudrlantNestPartak
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelServer = api;
})(typeof self !== 'undefined' ? self : this, (Duel, K, Partak) => {
    'use strict';
    const R = K.RULES;
    // Verze tvaru uložené hry
    const VERSION = 1;
    const T = {
        MULLIGAN: 30000, // výměna karet, oba naráz
        TOPIC: R.TOPIC_SECONDS * 1000, // výběr okruhu
        LOAD: 8000, // než telefon pošle otázku k vybranému okruhu
        ANSWER: R.ANSWER_SECONDS * 1000,
        ADVICE: R.ADVICE_SECONDS * 1000, // do kdy jde požádat o radu
        ADVICE_PAUSE: 1500, // o kolik rada posune hodiny otázky
        MAIN: 60000, // karty a útoky (rozhodnuto 23. 12. 2026)
        MAIN_IDLE: 30000, // totéž, když se hráč v tomhle tahu ještě neozval
        WATCH: 8000, // nejdéle tak dlouho čekají hodiny na přehrání soupeřova tahu
        BACK: 15000, // výběr okruhu po prázdném tahu: do té doby se hráč musí ozvat
        NET: 3000, // rezerva na síť u každého termínu
        AWAY: 20000, // když se tak dlouho neozval nikdo, hodiny začnou znovu (výpadek serveru nebo oba pryč)
        DEAD: 600000, // když se tak dlouho neozval nikdo, hra se zruší
        // Pauza, na které se shodnou oba (98.32)
        PAUSE: 300000, // jak dlouho hra stojí
        PAUSE_ASK: 15000, // na odpověď od chvíle, kdy soupeř návrh uvidí
        PAUSE_SEE: 4000, // než návrh dorazí k soupeři, který čeká a ptá se po 3 s
        PAUSE_SEE_TURN: 16000, // totéž k soupeři na tahu, ten se ptá jednou za 15 s
        PAUSE_AGAIN: 60000, // za jak dlouho po odmítnutí nebo propadnutí smí tentýž hráč navrhnout znovu
        PAUSE_GO: 3000, // odpočet, když chtějí pokračovat oba
        PAUSE_MIN: 20000 // nejmíň tolik času má po pauze hráč na tahu, nikdy ale víc než plný čas téhle části tahu
    };
    const PAUSES = 2; // pauzy za hru dohromady
    const PAUSE_ASKS = 3; // návrhy za hru na hráče
    const IDLE_MAX = 2; // druhý prázdný tah za sebou je prohra
    const MIN_TURNS = 4; // kratší hra se nepočítá a nedá odměnu
    const XP = { win: 100, draw: 50, loss: 10 };
    const PLAY_TYPES = ['play', 'attack', 'clover', 'end'];
    const ACTS_MAX = 12; // nejvíc akcí v jednom volání
    const clone = (x) => JSON.parse(JSON.stringify(x));

    // --- Jména a otázka: co přišlo z telefonu, se ověří, než to uvidí soupeř ---
    // Jméno tvora stejně jako při přenosu na Burze (nest_carry_name ve schema.sql): nejvýš 16 znaků, bez <>&"`\{} a řídicích znaků
    const cleanName = (name) => {
        const text = typeof name === 'string' ? name.trim() : '';
        return text && [...text].length <= 16 && !/[<>&"`\\{}\u0000-\u001f\u007f-\u009f]/.test(text) ? text : '';
    };
    const cleanText = (text, max) => (typeof text === 'string' || typeof text === 'number' ? [...String(text).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim()].slice(0, max).join('') : '');
    const cleanFacts = (list) => (Array.isArray(list) ? list : []).slice(0, 6).map(f => ({ label: cleanText(f && f.label, 60), value: cleanText(f && f.value, 240) })).filter(f => f.label && f.value);
    // Obrázek jen z Wikimedia Commons nebo z naší aplikace, ať cizí telefon nemůže poslat odkaz jinam
    const IMAGE = /^(https:\/\/upload\.wikimedia\.org\/[^\s"'()<>\\]+|(?:data|icons|topics)\/(?!.*\.\.)[\w\-./%]+)$/;
    // Otázka z telefonu hráče: { topic, id, title, text, facts, clue, image, choices: [text nebo { label }] } a zvlášť číslo správné možnosti.
    // Vrací { data, ok } nebo null
    const cleanQuestion = (raw, correct, okruh) => {
        if (!raw || typeof raw !== 'object' || raw.topic !== okruh.t || !Array.isArray(raw.choices)) return null;
        const choices = raw.choices.map(c => cleanText(c && typeof c === 'object' ? c.label : c, 160));
        if (choices.length < 2 || choices.length > 6 || choices.some(c => !c) || new Set(choices).size !== choices.length) return null;
        if (!Number.isInteger(correct) || correct < 0 || correct >= choices.length) return null;
        const id = cleanText(raw.id, 80);
        const title = cleanText(raw.title, 240);
        if (!id || !title) return null;
        const url = raw.image && typeof raw.image.url === 'string' ? raw.image.url : '';
        if (url && (url.length > 600 || !IMAGE.test(url))) return null;
        return {
            ok: correct,
            data: {
                topic: okruh.t, id, title, text: cleanText(raw.text, 1200), image: url ? { url, label: cleanText(raw.image.label, 120) } : null,
                facts: cleanFacts(raw.facts), clue: cleanFacts(raw.clue), choices: choices.map(label => ({ label }))
            }
        };
    };

    // --- Rozdíly mezi snímky: celý snímek po každé události má asi 3 kB, změna mezi dvěma jen pár desítek bajtů ---
    // Uzel: undefined = beze změny, { r } = nová hodnota, { k: { klíč: uzel }, d: [smazané klíče] }
    const isObj = (x) => x !== null && typeof x === 'object';
    const diff = (a, b) => {
        if (a === b) return undefined;
        if (!isObj(a) || !isObj(b) || Array.isArray(a) !== Array.isArray(b) || (Array.isArray(a) && a.length !== b.length)) return { r: b };
        const k = {};
        for (const key of Object.keys(b)) {
            const node = key in a ? diff(a[key], b[key]) : { r: b[key] };
            if (node) k[key] = node;
        }
        const d = Object.keys(a).filter(key => !(key in b));
        if (!Object.keys(k).length && !d.length) return undefined;
        return { k, ...(d.length ? { d } : {}) };
    };
    const patch = (a, node) => {
        if (!node) return a;
        if ('r' in node) return node.r;
        const out = Array.isArray(a) ? [...a] : { ...a };
        for (const key of node.d || []) delete out[key];
        for (const key of Object.keys(node.k)) out[key] = patch(a ? a[key] : undefined, node.k[key]);
        return out;
    };
    // Snímky kroku jako rozdíly: první proti view zprávy, každý další proti předchozímu
    const packFrames = (view, frames) => { let prev = view; return frames.map(f => { const node = diff(prev, f) || 0; prev = f; return node; }); };
    // Pro aplikaci: zpráva zpátky s celými snímky
    const unpack = (msg) => ({ ...msg, steps: (msg.steps || []).map(s => { let prev = msg.view; return { events: s.events, frames: s.frames.map(n => { prev = patch(prev, n); return prev; }) }; }) });

    // --- Co smí strana vidět ---
    // Okruh pro soupeře: bez důvodu nabídky, jinak by jméno tvora (who) prozradilo kartu v balíčku
    const plainOpt = (o) => ({ t: o.t, k: o.k, n: o.n, key: o.key });
    const flipSide = (side) => (side === 0 || side === 1 ? 1 - side : side);
    // Karta soupeře na poli: bez odkazu do jeho Hnízda a bez oborů
    const foeCard = (card) => { if (!card) return card; const out = { ...card }; delete out.ref; delete out.ob; return out; };
    const foeHero = (hero) => { const out = { name: hero.name, hp: hero.hp }; for (const key of ['sp', 'look', 'phase', 'fem']) if (hero[key] !== undefined) out[key] = hero[key]; return out; };
    const hideFor = (st, side) => {
        const v = Duel.view(st, side);
        const foe = v.p[1 - side];
        v.rn = 0;
        foe.topics = [];
        foe.hero = foeHero(foe.hero);
        foe.board = foe.board.map(c => (c.card ? { ...c, card: foeCard(c.card) } : c));
        if (v.q && v.cur !== side) v.q = { ...v.q, opts: v.q.opts.map(plainOpt) };
        return v;
    };
    // Strana 1 vidí hru zrcadlově: sama je vždy strana 0
    const flipState = (v) => ({
        ...v, p: [v.p[1], v.p[0]], cur: 1 - v.cur, first: 1 - v.first, n: [v.n[1], v.n[0]],
        env: v.env ? { ...v.env, side: flipSide(v.env.side) } : v.env, win: v.win ? { ...v.win, side: flipSide(v.win.side) } : v.win
    });
    const flipEvent = (e) => ('side' in e ? { ...e, side: flipSide(e.side) } : e);
    const viewFor = (st, side) => { const v = hideFor(st, side); return side === 1 ? flipState(v) : v; };
    const eventsFor = (events, side) => {
        const list = Duel.eventsFor(events, side).map(e => (e.side === side ? e : e.type === 'question' ? { ...e, opts: e.opts.map(plainOpt) }
            : e.type === 'topic' ? { ...e, okruh: plainOpt(e.okruh) } : e));
        return side === 1 ? list.map(flipEvent) : list;
    };
    // Otázka v tahu pro jednu stranu. ceka = tenhle hráč jen čeká, odpovídá ten druhý (kdo). Správná možnost odejde až po odpovědi, a to
    // oběma stejně: i po návratu na jiném telefonu ji hráč na tahu nesmí najít ve zprávě
    const questionFor = (g, side) => {
        if (g.over || !['topic', 'question', 'main'].includes(g.st.phase)) return null;
        const who = g.st.cur;
        const out = { ceka: side !== who, kdo: g.st.p[who].name };
        if (g.st.phase === 'topic') return { ...out, stav: 'vybira' };
        const okruh = g.st.q && g.st.q.pick >= 0 ? plainOpt(g.st.q.opts[g.st.q.pick]) : null;
        const q = g.q;
        if (!q) return g.st.phase === 'question' ? { ...out, stav: 'nacita', okruh } : null;
        const done = q.pick !== null;
        return {
            ...out, stav: done ? 'hotovo' : 'odpovida', okruh, data: q.data,
            rada: q.adv ? (side === who ? { type: q.adv.type, text: q.adv.text, picks: q.adv.picks, out: q.adv.out, mark: q.adv.mark } : true) : null,
            ...(done ? { pick: q.pick, spravna: q.ok, ok: q.pick === q.ok } : {})
        };
    };
    const clockFor = (g, side, now) => {
        if (g.over || g.cl.phase === 'pauza') return null; // v pauze nikomu nic neběží, její čas nese pz
        const c = g.cl;
        const mine = c.phase === 'mulligan' ? !g.st.p[side].mul : g.st.cur === side;
        return { faze: c.phase, moje: mine, zbyva: Math.max(0, c.end - now), celkem: c.end - c.from, prehrava: c.watch === true };
    };
    const overFor = (g, side) => (!g.over ? null : {
        vysledek: g.over.side === null ? 'zrusena' : g.over.side === -1 ? 'draw' : g.over.side === side ? 'win' : 'loss',
        proc: g.over.why, pocita: g.over.rated, xp: g.over.xp[side], ...(g.over.poPauze ? { poPauze: true } : {})
    });
    // Pauza očima jedné strany. faze: '' (nic), navrh, ano (soupeř souhlasí, začne po odpovědi na otázku), pauza. moje = navrhl ji tenhle hráč.
    // Návrh, který počká, až soupeř odpoví na otázku, má u navrhovatele zbyva null a soupeř o něm zatím neví. odp = jak dopadl můj poslední
    // návrh ('ne', 'cas'), znovu = za kolik ms smím navrhnout, start = za kolik ms se po pauze hraje
    const pauseFor = (g, side, now) => {
        const { pz } = g;
        if (!pz || g.over) return null;
        const s = pz.stav;
        const out = { faze: '', pauz: PAUSES - pz.n, navrhu: PAUSE_ASKS - pz.navrhy[side], znovu: Math.max(0, pz.znovu[side] - now), odp: pz.odp[side], start: Math.max(0, pz.start - now) };
        if (!s || (s.faze === 'navrh' && s.kdo !== side && s.end === null)) return out;
        const more = s.faze === 'navrh' ? { zbyva: s.end === null ? null : Math.max(0, s.end - now) } : s.faze === 'pauza' ? { zbyva: Math.max(0, g.cl.end - now), celkem: T.PAUSE, chci: s.chce[side], souper: s.chce[1 - side] } : {};
        return { ...out, faze: s.faze, moje: s.kdo === side, ...more };
    };
    const pack = (g, side, now, steps = []) => {
        const view = viewFor(g.st, side);
        const c = clockFor(g, side, now);
        return {
            ver: g.ver, ...(g.hv === undefined ? {} : { hv: g.hv }), view, steps: steps.map(s => ({ events: eventsFor(s.events, side), frames: packFrames(view, s.frames.map(f => viewFor(f, side))) })),
            q: questionFor(g, side), clock: c, ceka: Boolean(c && !c.moje), ...(g.pz ? { pz: pauseFor(g, side, now) } : {}), over: overFor(g, side)
        };
    };

    // --- Rada parťáka: losuje server, trefu telefon nedostane ---
    // Stejná rada jako v tréninku a proti botům (Nest.advise v nest-partak.js, duel-otazka-ui.js adviceFor), jen bez celého Hnízda: co radící
    // tvor umí, nese hrdina (m, ob, fem) a otázky, ve kterých se dřív spletl, seznam pamet (klíče c.pz z Hnízda). rand = stejná náhoda jako
    // v nest.js. Shodu s Nest.advise a s oknem otázky hlídá tests/duel-server.test.js
    const hash = (text) => {
        let h = 2166136261;
        for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
        h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
        return h >>> 0;
    };
    const Rada = Partak.create({ rand: (seed, key) => hash(`${seed}|${key}`) / 4294967296, SPECIES: {} });
    const MEMORY_KEY = /^[a-z]{3,14}:[A-Za-z0-9_.|-]{1,80}$/;
    const cleanMemory = (list) => (Array.isArray(list) ? list : []).filter(key => typeof key === 'string' && MEMORY_KEY.test(key)).slice(0, Rada.PARTAK_MEMORY_MAX);
    // Bez parťáka radí Mudrlant jako parťák s Moudrostí ADVICE_NO_PARTNER_M (85.22)
    const adviserOf = (hero, topic, key, pamet) => {
        const m = hero.m >= 1 ? hero.m : R.ADVICE_NO_PARTNER_M;
        const remembered = pamet.includes(key);
        return { name: hero.name, fem: hero.fem === true, m, remembered, accuracy: remembered ? 1 : Rada.partakAccuracy(m, (hero.ob || []).some(o => o.t === topic)) };
    };
    const defaultAdvise = ({ hero, topic, question, ok, seed, pamet }) => {
        const key = `${topic}:${question.id}`;
        const rada = Rada.advise(adviserOf(hero, topic, key, pamet), question.choices.map((c, i) => ({ label: c.label, correct: i === ok })), { seed, key });
        return rada ? { type: rada.type, text: rada.text, picks: rada.picks, out: rada.out, mark: rada.mark, hit: rada.hit } : { type: 'N', text: 'Tohle nevím. Zkus si tipnout.', picks: [], out: -1, mark: '', hit: false };
    };

    const create = ({ advise = defaultAdvise } = {}) => {
        // --- Nová hra ---
        // { seed, random (silná náhoda 0 až 1), kind ('pritel' nebo 'nahodny'), sides: [{ name, hero, deck, topics, advice, pamet }], first, now }
        const newGame = ({ seed, random, kind = 'pritel', sides, first, now }) => {
            let i = 0;
            const next = random || (() => Duel.rndKey(seed, `poradi${i++}`));
            const ready = sides.map(side => ({
                name: cleanText(side.name, 40), topics: side.topics, ...(Number.isInteger(side.advice) ? { advice: side.advice } : {}),
                hero: { ...side.hero, name: cleanName(side.hero && side.hero.name) || 'Mudrlant' },
                // Pořadí karet určuje jejich čísla u. Bez zamíchání by z čísla nastražené Lsti šlo poznat, co to je
                deck: Duel.shuffleBy(side.deck, next).map(card => ({ ...card, ...(card.name !== undefined ? { name: cleanName(card.name) } : {}) }))
            }));
            const g = { sv: VERSION, ver: 1, hv: 1, kind, pamet: sides.map(side => cleanMemory(side.pamet)), st: Duel.newGame({ seed, sides: ready, first }), q: null, cl: null, acted: false, idle: [0, 0], t: now, t0: now, over: null };
            // n = kolik pauz už bylo, stav = návrh nebo pauza, která běží, prazdny = prázdný tah má hráč za to, že se z pauzy nevrátil
            g.pz = { n: 0, navrhy: [0, 0], znovu: [0, 0], odp: ['', ''], prazdny: [false, false], start: 0, stav: null };
            g.cl = { phase: 'mulligan', from: now, end: now + T.MULLIGAN };
            return { game: g, out: [pack(g, 0, now), pack(g, 1, now)] };
        };

        // --- Průběh hry (mění g na místě, steps sbírá kroky pro animace) ---
        const step = (g, steps, action, why) => {
            const r = Duel.apply(g.st, action, { trace: true });
            if (r.error) return r.error;
            g.st = r.state;
            let { events } = r;
            if (why && g.st.win) { g.st.win = { ...g.st.win, why }; events = events.map(e => (e.type === 'win' ? { ...e, why } : e)); for (const f of r.frames) if (f.win) f.win = { ...f.win, why }; }
            steps.push({ events, frames: r.frames });
            return '';
        };
        const changed = (g) => { if (g.hv !== undefined) g.hv = g.ver + 1; }; // změnila se hra, ne jen návrh pauzy (ver se zvedne na konci volání)
        const finish = (g) => {
            const { side, why } = g.st.win;
            const rated = g.st.n[0] >= MIN_TURNS && g.st.n[1] >= MIN_TURNS;
            const quit = why === 'concede' || why === 'idle';
            const xp = [0, 1].map(s => (!rated ? 0 : side === -1 ? XP.draw : side === s ? XP.win : quit ? 0 : XP.loss));
            g.over = { side, why, rated, xp, ...(why === 'idle' && g.pz && g.pz.prazdny[1 - side] ? { poPauze: true } : {}) };
            g.cl = null;
            g.q = null;
            if (g.pz) g.pz.stav = null;
        };
        const cancel = (g) => { g.over = { side: null, why: 'zrusena', rated: false, xp: [0, 0] }; g.cl = null; g.q = null; if (g.pz) g.pz.stav = null; };
        const lose = (g, steps, side, why) => { step(g, steps, { type: 'concede', side }, why); finish(g); };
        // Začátek tahu: hodiny výběru okruhu čekají na přehrání soupeřova tahu (watch), nejdéle WATCH
        const startTopic = (g, at) => {
            const ms = g.idle[g.st.cur] ? T.BACK : T.TOPIC;
            g.q = null;
            g.acted = false;
            g.cl = { phase: 'topic', from: at, end: at + ms + T.WATCH, watch: true, ms };
            checkPause(g, at);
        };
        const startMain = (g, at) => {
            if (g.st.win) { finish(g); return; }
            g.cl = { phase: 'main', from: at, end: at + (g.acted ? T.MAIN : T.MAIN_IDLE) };
            checkPause(g, at);
        };
        const openQuestion = (g, at) => { g.cl = { phase: 'question', from: at, end: at + T.LOAD, load: true }; };
        const setQuestion = (g, action, now) => {
            const q = cleanQuestion(action.data, action.correct, g.st.q.opts[g.st.q.pick]);
            if (!q) return 'Tuhle otázku nejde použít.';
            g.q = { side: g.st.cur, data: q.data, ok: q.ok, at: now, adv: null, pick: null };
            g.cl = { phase: 'question', from: now, end: now + T.ANSWER };
            return '';
        };
        // steps.answers = zodpovězené otázky pro záznam na serveru (duel_answers), do telefonu nejdou
        const giveAnswer = (g, steps, pick, at) => {
            const error = step(g, steps, { type: 'answer', correct: Boolean(g.q && pick === g.q.ok) });
            if (error) return error;
            if (g.q) {
                g.q.pick = pick;
                steps.answers.push({ side: g.q.side, tah: g.st.turn, data: g.q.data, pick, ok: g.q.ok, ms: Math.max(0, Math.min(at, g.cl.end) - g.q.at), rada: Boolean(g.q.adv) });
            }
            startMain(g, at);
            return '';
        };
        const endTurn = (g, steps, at) => {
            const side = g.st.cur;
            const error = step(g, steps, { type: 'end' });
            if (error) return error;
            g.idle[side] = g.acted ? 0 : g.idle[side] + 1;
            if (g.acted && g.pz) g.pz.prazdny[side] = false;
            if (g.st.win) finish(g);
            else startTopic(g, at);
            return '';
        };

        // --- Pauza (98.32) ---
        // Tah i jeho část zůstávají, jen hodiny místo tahu počítají pauzu (cl.phase pauza). Databáze tak má správný termín sama od sebe
        const startPause = (g, at) => {
            const c = g.cl;
            const full = c.phase === 'topic' ? c.ms : c.end - c.from; // výběr okruhu bez času na přehrání soupeřova tahu, ten už doběhl
            g.pz.n += 1;
            g.pz.stav = { faze: 'pauza', kdo: g.pz.stav.kdo, full, left: Math.min(full, Math.max(T.PAUSE_MIN, c.end - at)), chce: [false, false] };
            g.cl = { phase: 'pauza', from: at, end: at + T.PAUSE };
            changed(g);
        };
        // Hra jede dál. late = pauza doběhla sama: kdo na Chci pokračovat neklepl, je na tom jako po prázdném tahu, i když se v rozehraném tahu ozval
        const endPause = (g, at, late) => {
            const { left, full, chce } = g.pz.stav;
            const cur = g.st.cur;
            for (const side of late ? [0, 1] : []) {
                if (chce[side]) continue;
                if (g.idle[side] < IDLE_MAX - 1) { g.idle[side] = IDLE_MAX - 1; g.pz.prazdny[side] = true; }
                if (side === cur) g.acted = false;
            }
            g.pz.stav = null;
            if (g.st.phase === 'topic') {
                // Okruhy, které hráč před pauzou viděl, se vymění, jinak by si k nim mohl pět minut hledat odpovědi
                g.st = Duel.redrawTopics(g.st);
                const ms = g.idle[cur] ? T.BACK : T.TOPIC;
                g.cl = { phase: 'topic', from: at, end: at + ms, ms };
            } else g.cl = { phase: 'main', from: at + left - full, end: at + left };
            changed(g);
        };
        const refusePause = (g, at, why) => { const { kdo } = g.pz.stav; g.pz.stav = null; g.pz.odp[kdo] = why; g.pz.znovu[kdo] = at + T.PAUSE_AGAIN; };
        // Co se s návrhem stane po každé změně části tahu: soupeř, který vybírá okruh nebo odpovídá, ho uvidí až po odpovědi (lhůta začne potom),
        // a domluvená pauza nezačne uprostřed otázky
        const checkPause = (g, at) => {
            const s = g.pz && g.pz.stav;
            if (!s || g.over) return;
            if (s.faze === 'ano' && g.st.phase !== 'question') startPause(g, at);
            if (s.faze !== 'navrh') return;
            const foeTurn = g.st.cur !== s.kdo;
            if (foeTurn && g.st.phase !== 'main') s.end = null;
            else if (s.end === null) s.end = at + T.PAUSE_ASK + (foeTurn ? T.PAUSE_SEE_TURN : T.PAUSE_SEE);
        };
        const askPause = (g, side, now) => {
            const { pz } = g;
            if (pz.n >= PAUSES) return 'Obě pauzy už v téhle hře byly.';
            if (pz.navrhy[side] >= PAUSE_ASKS) return `Pauzu jde za hru navrhnout nejvýš ${PAUSE_ASKS}×.`;
            if (now < pz.znovu[side]) return `Pauzu můžeš znovu navrhnout za ${Math.ceil((pz.znovu[side] - now) / 1000)} s.`;
            pz.navrhy[side] += 1;
            pz.odp[side] = '';
            pz.stav = { faze: 'navrh', kdo: side, end: null };
            checkPause(g, now);
            return '';
        };
        // { type: 'pauza', co: 'navrh' | 'ano' | 'ne' | 'dal' }. ne s cas: true = soupeř návrh viděl a neodpověděl. Jako ozvání v tahu se nepočítá
        const pauseAct = (g, side, a, now) => {
            const s = g.pz && g.pz.stav;
            if (!g.pz) return 'Neznámá akce.';
            if (a.co === 'dal') {
                if (!s || s.faze !== 'pauza') return 'Hra už běží.';
                s.chce[side] = true;
                if (s.chce[1 - side]) { g.pz.start = now + T.PAUSE_GO; endPause(g, g.pz.start, false); }
                return '';
            }
            const his = Boolean(s && s.faze === 'navrh' && s.kdo !== side);
            if (a.co === 'navrh' && !his) return !s ? askPause(g, side, now) : s.faze === 'pauza' ? 'Hra už je pozastavená.' : s.faze === 'ano' ? 'Pauza začne hned po odpovědi na otázku.' : 'Návrh pauzy už čeká na odpověď.';
            if (!['navrh', 'ano', 'ne'].includes(a.co)) return 'Neznámá akce.';
            if (!his) return 'Návrh pauzy už neplatí.';
            // Navrhnou-li pauzu oba naráz, shodli se
            if (a.co === 'ne') refusePause(g, now, a.cas === true ? 'cas' : 'ne');
            else { s.faze = 'ano'; checkPause(g, now); }
            return '';
        };

        // --- Vypršelé termíny ---
        // heard = kdy se který hráč naposledy ozval před tímhle voláním (dotazy na databázi, duel_players). Dokud se aspoň jeden ptá, hodiny
        // platí. Když se neozval nikdo, byl to výpadek nebo odešli oba: hodiny začnou znovu, po DEAD se hra zruší.
        const expire = (g, steps, now, heard) => {
            const last = Math.max(g.t, ...heard.filter(Number.isFinite));
            const paused = () => g.cl.phase === 'pauza';
            // Konec pauzy dořeší do pár sekund každý telefon, který je u toho. Když se tak nestalo, nikdo tu nebyl, i kdyby se telefon po návratu
            // stihl databáze zeptat dřív, než zavolal sem (heard je pak čerstvé)
            if (now - last > T.DEAD || (paused() && now - g.cl.end > T.DEAD)) { changed(g); cancel(g); return true; }
            let any = false;
            const offer = () => { const s = g.pz && g.pz.stav; return s && s.faze === 'navrh' && s.end !== null ? s.end : Infinity; };
            while (!g.over && now > Math.min(g.cl.end, offer()) + T.NET) {
                if (offer() <= g.cl.end) { refusePause(g, offer() + T.NET, 'cas'); any = true; continue; }
                if (paused()) { const end = g.cl.end + T.NET; endPause(g, now - end > T.AWAY ? now : end, true); any = true; continue; }
                changed(g);
                if (now - last > T.AWAY) { g.cl.end = now + (g.cl.end - g.cl.from); g.cl.from = now; return true; }
                const at = g.cl.end + T.NET;
                any = true;
                const cur = g.st.cur;
                if (g.cl.phase === 'mulligan') {
                    for (const side of [0, 1]) if (!g.st.p[side].mul) step(g, steps, { type: 'mulligan', side, cards: [] });
                    startTopic(g, at);
                } else if (g.cl.phase === 'topic') {
                    if (g.idle[cur] >= IDLE_MAX - 1) { lose(g, steps, cur, 'idle'); break; }
                    step(g, steps, { type: 'topic', i: 0 });
                    openQuestion(g, at);
                } else if (g.cl.phase === 'question') giveAnswer(g, steps, -1, at);
                else endTurn(g, steps, at);
            }
            return any;
        };

        // --- Jedna akce hráče ---
        const one = (g, steps, side, a, now) => {
            if (!a || typeof a !== 'object' || typeof a.type !== 'string') return 'Neznámá akce.';
            if (a.type === 'concede') { lose(g, steps, side, 'concede'); return ''; }
            if (g.st.phase === 'mulligan') {
                if (a.type !== 'mulligan') return 'Teď se vyměňují karty.';
                const cards = Array.isArray(a.cards) ? a.cards.filter(Number.isInteger).slice(0, R.HAND_MAX) : [];
                const error = step(g, steps, { type: 'mulligan', side, cards });
                if (!error && g.st.phase === 'topic') startTopic(g, now);
                return error;
            }
            if (a.type === 'pauza') return pauseAct(g, side, a, now);
            if (g.cl.phase === 'pauza') return 'Hra je pozastavená.';
            if (side !== g.st.cur) return 'Teď hraje soupeř.';
            // Přehráno: soupeřův tah doběhl, hodiny se rozběhnou. Posílá ho aplikace sama, takže se nepočítá jako ozvání hráče
            if (a.type === 'ready') {
                if (!g.cl.watch) return 'Hodiny už běží.';
                g.cl = { phase: 'topic', from: now, end: Math.min(g.cl.end, now + g.cl.ms), ms: g.cl.ms };
                return '';
            }
            let error = '';
            if (a.type === 'topic') {
                error = step(g, steps, { type: 'topic', i: a.i });
                if (!error) { openQuestion(g, now); if (a.data) error = setQuestion(g, a, now); }
            } else if (a.type === 'question') error = g.st.phase === 'topic' ? 'Nejdřív vyber okruh.' : g.st.phase !== 'question' ? 'Čas na otázku už vypršel.' : g.q ? 'Otázka už běží.' : setQuestion(g, a, now);
            else if (a.type === 'advice') {
                if (!g.q || g.q.pick !== null) return 'Teď není na co radit.';
                if (now - g.q.at > T.ADVICE + T.NET) return 'Na radu už není čas.';
                const opt = g.st.q.opts[g.st.q.pick];
                error = step(g, steps, { type: 'advice' });
                if (!error) {
                    g.q.adv = advise({ hero: g.st.p[side].hero, topic: opt.t, question: g.q.data, ok: g.q.ok, seed: `${g.st.seed}|${g.st.turn}`, pamet: g.pamet[side] });
                    g.cl.end += T.ADVICE_PAUSE;
                }
            } else if (a.type === 'answer') {
                if (!g.q || g.q.pick !== null) return 'Teď není na co odpovídat.';
                if (!Number.isInteger(a.i) || a.i < 0 || a.i >= g.q.data.choices.length) return 'Taková možnost v otázce není.';
                g.acted = true;
                error = giveAnswer(g, steps, a.i, now);
            } else if (PLAY_TYPES.includes(a.type)) {
                if (g.st.phase !== 'main') return 'Nejdřív odpověz.';
                if (a.type === 'end') { g.acted = true; return endTurn(g, steps, now); }
                error = step(g, steps, { type: a.type, u: a.u, ...(a.target !== undefined ? { target: a.target } : {}) });
                if (!error && g.st.win) finish(g);
                // Kdo se ozval až při hraní karet, má zase celých 60 sekund
                else if (!error && !g.acted) g.cl.end = g.cl.from + T.MAIN;
            } else return 'Neznámá akce.';
            // Otázku posílá telefon sám, i když hráč odešel a nechal aplikaci otevřenou. Tah jí tedy prázdný být nepřestane (98.6)
            if (!error && a.type !== 'question') g.acted = true;
            return error;
        };

        // Volání od hráče. actions = jedna akce nebo seznam (provedou se popořadě, první chyba zbytek zastaví).
        // opts: heard = [ms, ms], seed = nové semínko z crypto. Vrací { game, changed, error, out: [zpráva pro stranu 0, pro stranu 1] }.
        // answers = otázky zodpovězené v tomhle volání. Bez změny vrací původní hru a zprávy null. Volající uloží game jen tehdy, když se ver v databázi mezitím nezměnila.
        const act = (game, side, actions, now, { heard = [], seed = '' } = {}) => {
            const list = Array.isArray(actions) ? actions : [actions];
            if (game.sv !== VERSION || game.st.kv !== K.VERSION) return { game, changed: false, error: 'Tahle hra je ze starší verze.', out: [null, null] };
            if (game.over) return { game, changed: false, error: list.length ? 'Hra už skončila.' : '', out: [null, null] };
            if ((side !== 0 && side !== 1) || list.length > ACTS_MAX) return { game, changed: false, error: 'Neznámá akce.', out: [null, null] };
            const g = clone(game);
            const steps = [];
            steps.answers = [];
            if (seed) { g.st.seed = String(seed); g.st.rn = 0; }
            let any = expire(g, steps, now, heard);
            let error = '';
            for (const a of list) {
                error = g.over ? 'Hra už skončila.' : one(g, steps, side, a, now);
                if (error) break;
                any = true;
                if (a.type !== 'pauza') changed(g);
            }
            if (!any) return { game, changed: false, error, out: [null, null] };
            g.t = now;
            g.ver = game.ver + 1;
            return { game: g, changed: true, error, out: [pack(g, 0, now, steps), pack(g, 1, now, steps)], answers: steps.answers };
        };
        // Jen dořešení vypršelých termínů (soupeř se ptá a na tahu nikdo není)
        const tick = (game, now, opts) => act(game, 0, [], now, opts);
        // Návrat do hry: hotový stav bez animací
        const look = (game, side, now) => pack(game, side, now);
        return { newGame, act, tick, look, advise };
    };

    return { VERSION, T, XP, MIN_TURNS, PAUSES, PAUSE_ASKS, ACTS_MAX, create, unpack, cleanName, cleanQuestion, diff, patch };
});
