// Hnízdo: karty a role po sloučení dvou zařízení, část logiky nest.js (docs/sovicka/109-karty-a-ochrana-serie.md). Co se dřív rozhodlo jen
// na jednom zařízení, a po sloučení proto chybělo nebo se lišilo podle toho, kdo slučoval:
// - karta fáze, jejíž hranici tvor přeskočil až sloučeným růstem (settlePhaseCards),
// - luxusní karta za album, kterou tvor nese od jiného hráče (vlastní klíč, renameLux),
// - balíček otevřený na dvou zařízeních s jinou volbou (settlePick: druh i vzhled vejce podle vítězné volby, i po vylíhnutí),
// - obory tvora (mergeObory: pořadí nezávislé na straně),
// - parťák a strážce mimo les (settleRoles) a ode kdy role platí (mergeRoles).
// nest.js volá create(ctx); výstupy jsou jen pro logiku Hnízda. Čistá logika bez DOMu a bez sítě.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestSpojeni = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        addDays, AUTO_PHASE_FROM, Cards, colorsFor, growOf, growth, isDay, maxDay, nameFor, packEgg, packEggs, packId, packTier, PHASE_KINDS, phaseOf,
        realAttach, rollExtraCard, SPECIES, validHelper
    } = ctx;

    // --- Karta fáze ---
    // Karta fáze se ukládá sama poslední den fáze (autoPhaseCard). Když hranici přeskočí až růst sloučený ze dvou zařízení, doplní se tady:
    // z dnů péče a posilovačů se pozná den, kdy tvor do další fáze dorostl, takže všechna zařízení doplní stejnou kartu. Před
    // AUTO_PHASE_FROM si ji hráč ukládal sám a růst uložený jen jako číslo (c.gn: u jiného hráče, dospělý) dny nemá, tam se nic nedoplní.
    // Jedna čerstvá karta (dnešní nebo včerejší) čeká na odhalení jako každá nová. Starší, nebo když jich je víc najednou, se doplní potichu
    // jako viděné a řekne to jedna věta (událost phase-cards), ať se po vstupu do Hnízda neotevírá řada oken
    const settlePhaseCards = (state, today, events) => {
        const added = [];
        for (const id of Object.keys(state.c).sort()) {
            const c = state.c[id];
            if (!c.hatched || !c.sp || c.w === 'memory') continue;
            const days = [...c.grown, ...c.boost].sort();
            const grow = growOf(c.sp);
            PHASE_KINDS.forEach((kind, k) => {
                const day = days[grow[k + 2] - c.gn - 1];
                if (day && day >= AUTO_PHASE_FROM && day <= today && !(c.ke && c.ke[kind])) { rollExtraCard(state, id, kind, day); added.push({ id, kind, day }); }
            });
        }
        if (!added.length || (added.length === 1 && added[0].day >= addDays(today, -1))) return;
        for (const { id, kind } of added) state.c[id].ke[kind].v = 1;
        events.push({ kind: 'phase-cards', id: added[0].id, n: added.length });
    };
    // Věta pro hráče: name = jméno tvora (u jediné karty)
    const phaseCardsText = (name, n) => (n > 1 ? `Doplnily se ti chybějící karty fází (${n}). Najdeš je v Albu sbírky.` : `${name} má doplněnou kartu fáze, která chyběla. Najdeš ji v Albu sbírky.`);

    // --- Luxusní karta za album u tvora od jiného hráče ---
    // Milník alba má u každého hráče stejný klíč (lux|album50). Karta, kterou tvor dostal u předchozího hráče, proto dostane klíč podle dne
    // a stylu (lux|od|…), jinak by ji ta hráčova vytlačila. own(e) = tuhle kartu dal tvorovi hráč sám
    const ALBUM_KEY = /^lux\|album\d{1,4}$/;
    const LUX_FROM = 'lux|od|';
    const renameLux = (c, own = () => false) => {
        const x = (c.kr && c.kr.x) || [];
        if (!x.some(e => ALBUM_KEY.test(e.k) && !own(e))) return;
        c.kr = Cards.clean({ ...c.kr, x: x.map(e => (ALBUM_KEY.test(e.k) && !own(e) ? { ...e, k: `${LUX_FROM}${e.d}-${e.s}` } : e)) });
    };
    const settleForeignLux = (state) => {
        for (const [id, c] of Object.entries(state.c)) {
            if (!c.dr) continue;
            renameLux(c, (e) => { const rec = state.lx && state.lx[e.k]; return Boolean(rec && rec.u && rec.id === id && rec.s === e.s); });
        }
    };

    // --- Balíček otevřený na dvou zařízeních ---
    // packs = sloučené balíčky (mergePacks vybral vítěznou volbu). Vejce i tvor z poražené volby se před sloučením převedou na vítězný druh:
    // vzhled vejce s ním (stejná vzácnost si nechá nátěr), jméno, které dal hráč, růst a karty zůstanou, dospělý zůstane dospělý
    const settlePick = (state, packs, seed) => {
        for (const [key, p] of Object.entries(packs)) {
            const id = p.o && packEggs(key) ? packId(seed, key) : '';
            const c = id && state.c[id];
            const sp = p.c[p.p];
            if (!c || !p.c.includes(c.sp) || (c.sp === sp && (!c.re || c.re.s === sp))) continue;
            const from = c.sp;
            const phase = phaseOf(c);
            c.sp = sp;
            const tier = packTier(sp, p);
            if (c.re && c.re.t === tier) c.re = { ...c.re, s: sp };
            else {
                c.eg = packEgg(seed, id, sp, p);
                delete c.re;
                const look = { ...c, hatched: '' };
                realAttach(state, id, look);
                if (look.re) c.re = c.hatched ? { ...look.re, v: 1 } : look.re;
            }
            if (from === sp) continue;
            if (c.name && c.name === nameFor(from, id)) c.name = nameFor(sp, id);
            if (c.col && !colorsFor(sp).includes(c.col)) delete c.col;
            delete c.fv;
            if (c.hatched) c.gn += Math.max(0, growOf(sp)[phase] - growth(c));
        }
    };

    // --- Obory ---
    // Obory, na kterých se obě zařízení shodnou od začátku, zůstanou. Další jdou podle kapek (sloučených, kp) a při shodě podle pořadí
    // témat, nejvýš tři. Když jedno zařízení jen neví o posledním oboru, zůstane pořadí, jak obory vznikly.
    const mergeObory = (a = [], b = [], kp = {}) => {
        let same = 0;
        while (same < a.length && same < b.length && a[same] === b[same]) same++;
        if (same === a.length) return [...b];
        if (same === b.length) return [...a];
        const rest = [...new Set([...a.slice(same), ...b.slice(same)])].filter(t => !a.slice(0, same).includes(t));
        rest.sort((x, y) => (kp[y] || 0) - (kp[x] || 0) || ctx.TOPIC_IDS.indexOf(x) - ctx.TOPIC_IDS.indexOf(y));
        return [...a.slice(0, same), ...rest].slice(0, 3);
    };

    // --- Parťák a strážce (state.pt a gd, ptAt a gdAt = kdy se zvolil, ptd a gdd = ode kdy se počítají jiskry a hlídání) ---
    const ROLES = ['pt', 'gd'];
    // Dokud je zvolený tvor mimo les, začátek se posouvá na zítřek: za dny, kdy nepomáhal, nic nedostane. Začátek v budoucnosti
    // (telefon se špatným datem) se srovná
    const settleRoles = (state, today) => {
        for (const role of ROLES) {
            const key = `${role}d`;
            if (!state[role] || !isDay(state[key])) continue;
            const away = !validHelper(state, state[role]);
            if ((away && state[key] <= today) || state[key] > addDays(today, 2)) state[key] = away ? addDays(today, 1) : today;
        }
    };
    // Platí novější volba (ve stejný čas větší id, ať je výsledek na obou zařízeních stejný), u téže volby pozdější začátek
    const mergeRoles = (a, b, out) => {
        for (const role of ROLES) {
            const at = (s) => s[`${role}At`] || 0;
            const newer = at(a) !== at(b) ? at(b) > at(a) : (b[role] || '') > (a[role] || '');
            const from = newer ? b : a;
            const day = at(a) === at(b) && a[role] === b[role] ? maxDay(a[`${role}d`], b[`${role}d`]) : from[`${role}d`];
            if (from[role] !== undefined) out[role] = from[role];
            if (from[`${role}At`]) out[`${role}At`] = from[`${role}At`];
            if (day) out[`${role}d`] = day;
        }
    };

    return { mergeObory, mergeRoles, phaseCardsText, renameLux, settleForeignLux, settlePhaseCards, settlePick, settleRoles };
});
