// Karetní duel: odměny za hru proti botům (docs/sovicka/85-karetni-duel.md, oddíl 85.35) i proti člověku (98.9). Čistá logika bez DOMu.
// - Výhra dá XP podle soupeře (xp v duel-katalog.js), remíza polovinu, dohraná prohra LOSS_XP. Vzdaná hra a lekce nic.
// - Hra proti člověku má soupeře HUMAN a pevné XP. Jestli se počítá, řekne server (duel_claim), strop dne je společný s boty.
// - Nejvýš DAILY_CAP XP z duelů za den. Odvahu dá každá dohraná hra, i po stropu (Nest.note 'duel').
// - Každá hra má číslo (semínko) a vyplatí se jen jednou. Výsledek se zapíše jako nevyplacená odměna (due) ve chvíli, kdy hra skončí,
//   takže nepropadne, ani když hráč aplikaci zavře během poslední animace. duel-ui.js ji vyplatí v okně výsledku, nebo příště.
// - Do Hnízda (oddíl 114) jdou peříčka, věci a milníky za výhry. Počítá je Nest.duelReward podle čísla hry, tady je jen pořadí zápisů a
//   hry, které na Hnízdo teprve čekají (deps.waiting): v novém zařízení se neví, jestli účet Hnízdo má, dokud ho nestáhne.
// - Dokud je duel zavřený (OPEN v duel-nacteni.js), nic se nečte ani nezapisuje a spočítá se jen náhled (trial).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./nest.js') : root.MudrlantNest
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelOdmeny = api;
})(typeof self !== 'undefined' ? self : this, (K, Nest) => {
    'use strict';
    const DAILY_CAP = 150;
    const LOSS_XP = 10;
    const HUMAN = 'clovek';
    const HUMAN_XP = 100; // stejné číslo jako XP.win v duel-server.js (hlídá test)
    const PAID_MAX = 40; // kolik čísel vyplacených her se pamatuje
    const RESULTS = ['win', 'draw', 'loss'];
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const isDay = (value) => typeof value === 'string' && DAY.test(value);
    const count = (value, max) => (Number.isFinite(value) && value > 0 ? Math.min(max, Math.floor(value)) : 0);

    // Stav v zařízení: { day, xp = XP z duelů v tom dni, paid = čísla vyplacených her, wins = výhry { soupeř: počet } }
    const parse = (raw) => {
        const v = raw && typeof raw === 'object' ? raw : {};
        const day = isDay(v.day) ? v.day : '';
        const wins = v.wins && typeof v.wins === 'object' ? v.wins : {};
        return {
            day, xp: day ? count(v.xp, DAILY_CAP) : 0,
            paid: Array.isArray(v.paid) ? v.paid.filter(id => typeof id === 'string' && id).slice(-PAID_MAX) : [],
            wins: Object.fromEntries(K.BOT_IDS.filter(id => count(wins[id], 1e6)).map(id => [id, count(wins[id], 1e6)]))
        };
    };
    const xpOn = (state, day) => (state.day === day ? state.xp : 0);
    const known = (foe) => foe === HUMAN || Boolean(K.BOTS[foe]);
    const xpFor = (foe, result) => { const win = foe === HUMAN ? HUMAN_XP : K.BOTS[foe].xp; return result === 'win' ? win : result === 'draw' ? Math.floor(win / 2) : LOSS_XP; };

    // Síla soupeře pro odměny do Hnízda, člověk platí jako těžký soupeř
    const levelOf = (foe) => (foe === HUMAN ? 'hard' : K.BOTS[foe].level);

    // Nevyplacená odměna za skončenou hru, null = vzdaná hra (nebo cizí data). at = kdy hra skončila (den a pořadí odměn do Hnízda)
    const dueOf = ({ id, foe, result, why, day, at }) => (why !== 'concede' && typeof id === 'string' && id && known(foe) && RESULTS.includes(result) && isDay(day) ? { id, foe, result, day, ...(Number.isFinite(at) && at > 0 ? { at: Math.floor(at) } : {}) } : null);
    // Hry, které čekají na Hnízdo účtu. Bez sítě to může být i pár dní, denní strop spočítá až Hnízdo
    const WAIT_MAX = 60;
    const waitOf = (raw) => (Array.isArray(raw) ? raw : []).map(due => due && dueOf(due)).filter(Boolean).slice(-WAIT_MAX);

    // Vyplacení. Platí strop dne, kdy hra skončila. Přijde-li odměna později a mezitím se hrálo i jiný den (třeba na druhém zařízení),
    // platí strop toho pozdějšího dne, ať se dva dny nesečtou do jednoho. null = tahle hra už vyplacená je
    const pay = (raw, due, today) => {
        const state = parse(raw);
        if (state.paid.includes(due.id)) return null;
        const ended = due.day < today ? due.day : today;
        const day = ended < today && state.day > ended ? (state.day < today ? state.day : today) : ended;
        const had = xpOn(state, day);
        const xp = Math.min(xpFor(due.foe, due.result), DAILY_CAP - had);
        const wins = due.result === 'win' && due.foe !== HUMAN ? { ...state.wins, [due.foe]: (state.wins[due.foe] || 0) + 1 } : state.wins;
        return {
            state: { day, xp: had + xp, paid: [...state.paid, due.id].slice(-PAID_MAX), wins },
            prize: { result: due.result, xp, had, now: had + xp, cap: DAILY_CAP, ...(day < today ? { past: true } : {}) } // past = patří do dřívějšího dne
        };
    };

    // Komu a jaká jiskra dnes z her poroste: mladý tvor doma, který ještě může růst. Přednost má ten, komu roste Odvaha.
    // Vychází z Nest.todaySpark jako okno Odvaha v profilu, takže si neodporují. { id, name, trait, grown = péče je hotová }, nebo null
    const sparkOf = (state, today) => {
        const list = Nest.HOMES.map(place => Nest.homeId(state, place)).filter(Boolean).map(id => {
            const c = state.c[id];
            const trait = Nest.todaySpark(state, c, id, today).replace('p', '');
            if (!trait || Nest.traitProgress(state, c, id, today)[trait] === null) return null;
            return { id, name: c.name || Nest.SPECIES[c.sp].short, trait, grown: (c.grown || []).includes(today) };
        }).filter(Boolean);
        return list.find(x => x.trait === 'o') || list[0] || null;
    };

    // deps: { open, today(), now(), nestState(), read(), write(stav), courage() = zápis dohraného duelu do Hnízda, award(xp) = XP do postupu,
    //   answer(data, správně) = odpověď do zbytku hry, nest(hra, síla) = odměna do Hnízda (nest-duel-odmeny-ui.js reward, { wait: true } =
    //   teď zapsat nejde, zkusí se příště), nestDay() = den Hnízda, waiting(...seznam) = hry čekající na Hnízdo: bez parametru přečíst, s ním
    //   uložit }. Bez deps (testy obrazovek) jen náhled
    const create = (deps = {}) => {
        const open = deps.open === true;
        const today = () => (deps.today ? deps.today() : '');
        const state = () => parse(open ? deps.read() : null);
        const left = () => DAILY_CAP - xpOn(state(), today());
        const nest = () => (deps.nestState ? deps.nestState() : null);
        const spark = (s) => { try { return s && s.c ? sparkOf(s, today()) : null; } catch (error) { return null; } };
        const now = () => (deps.now ? deps.now() : Date.now());
        const nestView = () => {
            const s = open && deps.nest ? nest() : null;
            if (!s || !Nest.started(s)) return null;
            const day = deps.nestDay ? deps.nestDay() : today();
            return { offers: Object.fromEntries(Object.keys(Nest.DUEL_FEATHERS).map(level => [level, Nest.duelOffer(s, level, day)])), ...Nest.duelView(s, day) };
        };
        // Odměna do Hnízda. Stejné číslo hry podruhé nic nepřidá, proto se zapisuje dřív než to, že je hra vyplacená
        const toNest = (due) => {
            if (!deps.nest) return null;
            // Proti jednomu soupeři se za 7 dní počítají nejvýš tři hry (řekne to server)
            if (due.limit) return { limit: true };
            const got = deps.nest(due, levelOf(due.foe));
            if (got && got.wait) { if (deps.waiting) deps.waiting(waitOf([...deps.waiting().filter(x => x.id !== due.id), due])); return { waits: true }; }
            return got || null;
        };
        return {
            open, left,
            // Zkusí zapsat hry, které čekaly na Hnízdo účtu. Vrací jejich odměny, co nejde ani teď, čeká dál
            nestLate: () => {
                const list = open && deps.waiting ? deps.waiting() : [];
                if (!list.length) return [];
                const rest = [];
                const got = list.map(due => { const x = deps.nest(due, levelOf(due.foe)); if (x && x.wait) rest.push(due); return x && !x.wait && !x.none ? { ...x, result: due.result } : null; }).filter(Boolean);
                if (rest.length < list.length) deps.waiting(rest);
                return got;
            },
            // Co dá výhra do Hnízda podle síly soupeře a jak jsou na tom milníky. null = bez Hnízda (nebo zavřený duel)
            nestView,
            nestOffer: (foe) => { const view = nestView(); return view && view.offers[levelOf(foe)]; },
            // Kolik XP by teď dala výhra (blízko stropu jen zbytek)
            winXp: (foe) => Math.min(xpFor(foe, 'win'), left()),
            due: (game) => dueOf({ at: now(), ...game, day: today() }),
            // Vyplatí odměnu, nebo ji v zavřeném duelu jen spočítá. null = není co, nebo už je vyplacená
            settle: (due) => {
                if (!due) return null;
                const paid = pay(open ? deps.read() : null, due, today());
                if (!paid) return null;
                if (!open) { const s = nest(); return { ...paid.prize, trial: true, spark: s ? spark(Nest.note(s, 'duel', { today: today() }).state) : null }; }
                // Hnízdo pozná hru podle čísla, proto jde první. Pak zápis, že je vyplaceno: kdyby se aplikace zavřela uprostřed, do Hnízda se
                // odměna příště nepřidá znovu a XP se nikdy nepřičtou dvakrát
                const got = toNest(due);
                deps.write(paid.state);
                deps.courage();
                deps.award(paid.prize.xp);
                return { ...paid.prize, trial: false, spark: spark(nest()), ...(got ? { nest: got } : {}) };
            },
            answer: (data, correct) => { if (open) deps.answer(data, correct); }
        };
    };

    // Odměny za hry proti lidem (98.9). Server je potvrdí jen jednou (duel_claim, claimed_now), a tak si telefon nevyplacenou odměnu zapíše
    // dřív, než si o ni řekne. Když odpověď nedojde nebo hráč aplikaci zavře během poslední animace, vyplatí se podle zápisu příště.
    // Dvakrát ne: číslo vyplacené hry si pamatuje pay. deps: { rpc(číslo hry), read(), write({ číslo hry: due }), odmeny = create(…), late(odměna) }
    const OWED_MAX = 20;
    const owedOf = (raw) => Object.fromEntries(Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(([id, due]) => due && due.id === id && dueOf(due)).slice(-OWED_MAX).map(([id, due]) => [id, dueOf(due)]));
    const createClaims = ({ rpc, read, write, odmeny, late = () => {} }) => {
        const asked = new Map(); // hry, na které se telefon od spuštění už zeptal
        const limited = new Set(); // hry nad počet se stejným soupeřem: do Hnízda nic nedají
        const owed = () => owedOf(read());
        const forget = (id) => { const { [id]: gone, ...rest } = owed(); if (gone) write(rest); };
        // result = výsledek hry, za kterou odměna je. Bez něj jen potvrzení (a změna v lize)
        const claim = (id, result = '', at) => {
            if (!asked.has(id)) {
                const due = result ? odmeny.due({ id, foe: HUMAN, result, why: '', ...(at ? { at } : {}) }) : null;
                if (due && !owed()[id]) write(owedOf({ ...owed(), [id]: due }));
                const job = rpc(id).then(r => { if (r && r.liga && r.liga.nad_limit) limited.add(id); return r && owed()[id] ? { ...r, claimed_now: true } : r; });
                asked.set(id, job);
                // Hru, kterou server nezná nebo nepatří tomuhle účtu, už nikdo nepotvrdí
                job.catch(error => { asked.delete(id); if (error && error.status === 403) forget(id); });
            }
            return asked.get(id);
        };
        const reward = (id, result) => {
            const due = owed()[id] || odmeny.due({ id, foe: HUMAN, result, why: '' });
            const prize = odmeny.settle(due && limited.has(id) ? { ...due, limit: true } : due);
            forget(id);
            return prize;
        };
        // list = nevyzvednuté odměny ze serveru: hry, u kterých hráč okno výsledku neviděl
        const payLate = (list = []) => {
            for (const x of list || []) if (!asked.has(x.hra) && x.pocita && x.xp > 0) claim(x.hra, x.vysledek, Date.parse(x.kdy) || 0);
            for (const id of Object.keys(owed())) claim(id).then(r => { const due = owed()[id]; if (r && due) { const prize = reward(id, due.result); if (prize) late(prize); } }).catch(() => {});
        };
        return { claim, reward, payLate, owed };
    };

    return { DAILY_CAP, LOSS_XP, HUMAN, HUMAN_XP, PAID_MAX, parse, xpFor, levelOf, dueOf, owedOf, waitOf, pay, sparkOf, create, createClaims };
});
