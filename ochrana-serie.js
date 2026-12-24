// Ochrana série se dvěma zařízeními a s víc účty na jednom telefonu (docs/sovicka/109-karty-a-ochrana-serie.md). Část rewards.js (počet
// ochran při sloučení, count) a app.js (kdy se ochrana smí použít a čí je, create). Pravidla ochrany jsou v rewards.js.
// - Sloučení nebere počet z novější změny naslepo. Každé použití je zachráněný den (frozenQuiz, frozenTopics) a každá získaná ochrana má
//   klíč (gained), takže jde poznat, o čem druhá strana nevěděla, a dopočítat to. Dvě záchrany bez spojení stojí dvě ochrany, tentýž den
//   zachráněný na obou zařízeních jednu.
// - Přihlášenému hráči se ochrana použije, až zařízení zná dny Kvízu dne i odměny z účtu. Do té doby se jen zapíše, že rozhodnutí čeká
//   (ceka), nejvýš LATE_DAYS dní. Hra běží dál a po připojení se zachrání i starší den. Bez účtu se rozhodne hned.
// - Ochrany patří účtu: než ho vystřídá jiný, odloží se (PARKED) a po návratu zase vezmou. Bez účtu ('') je dostane, kdo se přihlásí první.
// Načítá se v index.html před rewards.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantOchranaSerie = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const LATE_DAYS = 7; // jak dlouho čeká rozhodnutí na připojení
    const FRESH_MS = 10 * 60000; // jak dlouho platí stav z účtu, než se před rozhodnutím načte znovu
    const RETRY_MS = 60000; // bez spojení se nezkouší při každém překreslení
    const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

    // --- Počet ochran při sloučení ---
    // Dny z list, které v known chybí. Plný seznam (limit) už nejstarší dny zapomněl, takže o starších se nedá nic říct
    const unknownDays = (list, known, limit) => { const floor = known.length >= limit ? known[0] : ''; return list.filter(day => !known.includes(day) && day > floor).length; };
    // Co o ochranách ví strana a a strana b ne: used = použité, got = získané
    const news = (a, b, limits) => {
        const floor = b.earned.length >= limits.earned ? b.earned.map(key => key.slice(2)).sort()[0] : '';
        return {
            used: unknownDays(a.frozenQuiz, b.frozenQuiz, limits.frozen)
                + Object.entries(a.frozenTopics).reduce((sum, [topic, days]) => sum + unknownDays(days, b.frozenTopics[topic] || [], limits.frozenTopic), 0),
            got: a.gained.filter(key => !b.earned.includes(key) && key.slice(2) > floor).length
        };
    };
    // { freezes, freezesAt, dar }: vychází se ze strany, která ví víc (chybí jí méně změn), a dopočítají se jen změny, o kterých neví. Když
    // vědí totéž, platí novější změna, při stejném čase menší počet (bez času, tedy bez jediné změny, větší: prázdný účet nic neubere).
    // Ochrany z dárků od Mudrlanta (dar, blok 105) se dopočítají jako dosud.
    // Nezáleží na pořadí stran a další sloučení s kteroukoli z nich už nic nezmění
    const count = (a, b, max, limits) => {
        const dar = Math.max(a.dar, b.dar);
        const from = (base, extra) => Math.max(0, Math.min(max, base.freezes + dar - base.dar + extra.got - extra.used));
        const [toA, toB] = [news(b, a, limits), news(a, b, limits)];
        const [missA, missB] = [toA.used + toA.got, toB.used + toB.got];
        const at = Math.max(a.freezesAt, b.freezesAt);
        const freezes = missA !== missB ? (missA < missB ? from(a, toA) : from(b, toB))
            : a.freezesAt !== b.freezesAt ? (a.freezesAt > b.freezesAt ? from(a, toA) : from(b, toB))
                : Math[at ? 'min' : 'max'](from(a, toA), from(b, toB));
        // Dopočítaný počet je novější změna, ať ho zařízení se starší verzí aplikace nepřepíše
        const counted = missA + missB > 0 && [a, b].some(side => side.freezesAt === at && side.freezes + dar - side.dar !== freezes);
        return { freezes, freezesAt: at + (counted ? 1 : 0), dar };
    };

    // --- Kdy se rozhoduje a čí ochrany to jsou ---
    const PARKED = 'mudrlant.ochranaUcty'; // { účet: ochrany účtu, který teď není na řadě }
    const PART = ['freezes', 'freezesAt', 'dar', 'frozen', 'frozenQuiz', 'frozenTopics', 'earned', 'gained', 'checked', 'ceka'];
    const partOf = (state) => Object.fromEntries(PART.map(key => [key, state[key]]));
    // rewards = rewards.js, load() a save(stav) = odměny v zařízení (save vrací false, když se zápis nepovedl), read a write(klíč, hodnota nebo
    // null) = úložiště, account() = přihlášený účet ('' = nikdo), known() = účet, který v zařízení hrál naposledy (než se začal pamatovat
    // majitel), off() = běží zkouška ve vývojáři, wrongDay() = telefon má špatné datum (cas-serveru.js), day() = pražský den, played() →
    // ok(den) ze zařízení i z účtu, ready() = dny Kvízu dne z účtu jsou načtené, fetchDays(hned) a sync(ručně) = načtou dny a sloučí odměny s
    // účtem (sync vrací false, když to teď nejde, ručně = hráč na výsledek čeká), used(výsledek, stav před) = ochrana zabrala, now kvůli testům
    const create = ({ rewards, load, save, read, write, account, known = () => '', off = () => false, wrongDay = () => false, day, played, ready, fetchDays, sync, used = () => {}, now = () => Date.now() }) => {
        let merged = { key: '', at: 0 }; // účet a den, pro který jsou odměny v zařízení sloučené s účtem
        let asked = 0;
        const parked = () => { const all = read(PARKED); return isObject(all) ? all : {}; };
        const park = (all) => write(PARKED, Object.keys(all).length ? all : null);
        const without = (all, id) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id));
        const ownerOf = (state) => state.ucet || String(known() || '');
        const fresh = (id) => merged.key === `${id}|${day()}` && now() - merged.at >= 0 && now() - merged.at < FRESH_MS;
        // Ochrany přihlášeného účtu na řadu. Vrací false, když teď v zařízení nejsou jeho
        const use = () => {
            const id = account();
            if (!id || off()) return true;
            const state = load();
            const owner = ownerOf(state);
            if (state.ucet === id) return true;
            const all = parked();
            // Bez účtu není co přebírat, majitel se zapíše až s rozhodnutím (check)
            if (!id && !owner) return true;
            // Uložení starší verze (bez majitele): co dnes rozhodla, platí, ať se ochrana za tentýž den nepoužije podruhé
            const decided = owner || state.ucet === null ? state.checked : '';
            if (owner && owner !== id) {
                // Nejdřív odložit, pak vyměnit: kdyby se aplikace zavřela uprostřed, zopakuje se to
                if (!write(PARKED, { ...all, [owner]: partOf(state) })) return false;
                if (save({ ...state, ...partOf(rewards.parse(all[id])), ucet: id }) === false) return false;
            // Ochrany bez účtu přejdou do účtu. Co hráč rozhodl bez přihlášení, za účet rozhodnuté není (checked)
            } else if (save({ ...(all[id] ? rewards.merge(state, all[id]) : state), checked: decided, ucet: id }) === false) return false;
            if (all[id]) park(without(parked(), id));
            return true;
        };
        const wait = (state) => { if (!state.ceka.includes(day())) save({ ...state, ceka: [...state.ceka, day()] }); };
        const ask = (force) => {
            const id = account();
            if (!ready()) Promise.resolve(fetchDays(force)).then(ok => { if (ok && account() === id) check(); }).catch(() => {});
            const again = force || now() < asked || now() - asked >= RETRY_MS;
            if (!fresh(id) && again && sync() !== false) asked = now();
        };
        // Jednou denně: včerejší Kvíz dne nevyšel → ochrana. force = spojení se právě obnovilo. Když se rozhodnout nedá, protože hráč žádnou
        // ochranu nemá, den se neuzavře: ochrana z truhly nebo z jiného zařízení ho ještě týž den zachrání
        const check = (force = false) => {
            if (off() || wrongDay() || !use()) return;
            const id = account();
            const today = day();
            let state = load();
            if (state.checked === today) return;
            const late = state.ceka.filter(entry => entry < today && entry >= rewards.addDays(today, -LATE_DAYS));
            const ok = played();
            if (id && !(ready() && fresh(id)) && (late.length || !ok(rewards.addDays(today, -1)))) { wait(state); ask(force); return; }
            const before = JSON.stringify(state);
            state = { ...state, ceka: [], ucet: id };
            const hits = [];
            for (const entry of [...late, today]) {
                const result = rewards.checkFreeze(state, entry, [{ id: 'kviz-dne', ok }], now());
                if (result.used) hits.push([result, state]);
                state = result.state;
            }
            if (JSON.stringify(state) === before) return;
            save(state);
            for (const [result, was] of hits) used(result, was);
            if (hits.length && id) sync();
        };
        return {
            use, check,
            // Odměny v zařízení jsou sloučené s účtem id (nebo je účet neumí ukládat)
            synced: (id) => { if (id !== account()) return; merged = { key: `${id}|${day()}`, at: now() }; check(); },
            // Před ruční záchranou: počká na odměny z účtu, nejvýš ms. Bez účtu a bez spojení hned
            fresh: async (ms, online = true, later = (fn, time) => setTimeout(fn, time)) => {
                const id = account();
                use();
                if (!id || !online || fresh(id)) return;
                await Promise.race([Promise.resolve(sync(true)).catch(() => {}), new Promise(done => later(done, ms))]);
            },
            // Ochrany ostatních účtů (smazání účtu id je nechá) a jejich vrácení po vymazání zařízení
            others: (id) => { const state = load(); const owner = ownerOf(state); return { ...without(parked(), id), ...(owner && owner !== id ? { [owner]: partOf(state) } : {}) }; },
            restore: (all) => { if (Object.keys(all).length) park(all); }
        };
    };
    return { LATE_DAYS, FRESH_MS, PARKED, count, create };
});
