// Hnízdo podle účtu (docs/sovicka/108-dva-ucty-a-do-hnizda.md), část app.js: na zařízení, kde se střídá víc účtů, má každý jen svoje Hnízdo.
// Pod Nest.KEY leží vždy Hnízdo toho, kdo je na řadě, a čtou ho všechny části aplikace beze změny. Čí je, říká OWNER. Než ho jiný účet
// vystřídá, odloží se pod PARKED a po návratu svého účtu se zase vezme, i se změnami, které se ještě neodeslaly.
// - Hnízdo založené bez přihlášení nemá majitele ('') a dostane ho účet, který se přihlásí jako první.
// - Po odhlášení (i když přihlášení vyprší) zůstane na obrazovce Hnízdo posledního účtu a dál patří jemu.
// - Spojení Hnízda hosta s Hnízdem, které už v účtu je (separate): každý tvor zůstane zvlášť, i když mají oba první vejce se stejným id.
// Načítá se v index.html před app.js.
(function (root, factory) {
    const api = factory(typeof module === 'object' && module.exports ? require('./nest.js') : root.MudrlantNest || null);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestUcty = api;
})(typeof self !== 'undefined' ? self : this, (Nest) => {
    'use strict';
    const OWNER = 'mudrlant.hnizdoUcet'; // { v, uid, met: [účty, kterých se zařízení už zeptalo], one: [účty, jejichž Hnízdo tady a v účtu je totéž], to: rozdělané střídání }
    const PARKED = 'mudrlant.hnizdoUcty'; // { účet: stav Hnízda }
    const SWITCHED = 'Mezitím se přihlásil jiný účet.';
    const GUEST = 'host'; // hra bez účtu začatá tlačítkem Hraje tu někdo jiný (postup-ucty.js) má Hnízdo jako každý jiný hráč
    const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const own = (object, key) => (isObject(object) && Object.prototype.hasOwnProperty.call(object, key) ? object[key] : undefined);
    const omit = (object, key) => { const { [key]: gone, ...rest } = object; return rest; };
    // Je v Hnízdě něco, o co by se dalo přijít? (samotná odmítnutá nabídka vejce a přečtené nápovědy ne)
    const used = (state) => ['c', 'x', 'g', 'bal', 'sb'].some(key => isObject(state && state[key]) && Object.keys(state[key]).length > 0);

    // --- Hnízdo hosta před spojením s Hnízdem účtu ---
    // Obě vznikla zvlášť, takže stejné id neznamená stejného tvora: první vejce má id e-prvni u každého hráče a Nest.merge by z obou
    // udělal jednoho. Tvorové hosta proto dostanou nové id (všude, kde na ně stav odkazuje). Peříčka a věci, které by zahodila hranice
    // sečtených odměn účtu (nest-odmeny.js), přejdou do jedné odměny host|. Semínko a značku obnovy (rs) převezme host od účtu:
    // semínko drží rodokmeny a balíčky účtu, bez stejné značky by stav účtu vyhrál celý. Stejné semínko = už spojená Hnízda, nic se nemění
    const rename = (value, ids, name = '') => {
        const swap = (text) => text.replace(/[a-z0-9-]+/g, word => ids.get(word) || word);
        if (typeof value === 'string') return name === 'name' ? value : swap(value);
        if (Array.isArray(value)) return value.map(item => rename(item, ids));
        if (!isObject(value)) return value;
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [swap(key), rename(item, ids, key)]));
    };
    const separate = (guest, account, today = '') => {
        let g = Nest.parse(guest);
        const a = Nest.parse(account);
        if (!used(g) || !used(a) || (g.seed && g.seed === a.seed)) return g;
        const mark = Nest.hash(`host|${g.seed}`).toString(36);
        const taken = new Set([a.c, a.x, g.c, g.x].flatMap(Object.keys));
        const ids = new Map();
        const give = (id, wish) => {
            let to = wish;
            for (let n = 2; taken.has(to); n++) to = `${wish.slice(0, 36)}-${n}`;
            taken.add(to);
            ids.set(id, to);
        };
        // Balíček karet: vejce z něj se hledá podle semínka. Tentýž balíček otevřený na obou stranách platí z účtu
        for (const [key, pack] of Object.entries(g.bal || {})) {
            const mine = own(a.bal, key);
            const id = Nest.packId(g.seed, key);
            if (mine && mine.o) delete g.bal[key];
            else if (pack.o && a.seed && g.c[id] && !taken.has(Nest.packId(a.seed, key))) give(id, Nest.packId(a.seed, key));
        }
        for (const id of [...Object.keys(g.c), ...Object.keys(g.x)]) if (!ids.has(id) && (own(a.c, id) || own(a.x, id))) give(id, `${id.slice(0, 30)}-h${mark}`);
        if (ids.size) g = Nest.parse(rename(g, ids));
        // Odměny
        const sum = { f: g.base.f, i: { ...g.base.i } };
        for (const [key, grant] of Object.entries(g.g)) {
            if (Nest.inBase(a, key, grant.d)) {
                sum.f += grant.f || 0;
                for (const [id, n] of Object.entries(grant.i || {})) sum.i[id] = (sum.i[id] || 0) + n;
                delete g.g[key];
            } else if (a.base.u && grant.d < a.base.u) grant.d = Nest.grantDay(a, key, grant.d);
        }
        g.base = { ...Nest.emptyState().base, better: g.base.better };
        const day = [today, a.base.u || '', ...Object.values(g.c).map(c => c.got)].sort().pop();
        if (day && (sum.f || Object.keys(sum.i).length)) g.g[`host|${mark}`] = { d: day, f: sum.f, i: sum.i };
        // Rodokmeny hosta (značka semínka v rd.h), semínko a obnova
        if (a.seed) {
            const [from, to] = [Nest.seedMark(g), Nest.seedMark(a)];
            for (const c of Object.values(g.c)) if (c.rd && c.rd.h === from) c.rd.h = to;
            g.seed = a.seed;
        }
        delete g.rs;
        if (a.rs) g.rs = a.rs;
        return Nest.parse(g);
    };

    // store: { read(klíč), write(klíč, hodnota) → true, když se zápis povedl (hodnota null = smazat) }, uid() = přihlášený účet ('' = nikdo),
    // frozen() = běží zkouška ve vývojářském režimu (Hnízdo v zařízení je zkušební, nesmí se odložit), today() = pražský den,
    // synced() = účet, se kterým se zařízení naposledy sloučilo, než si Hnízdo začalo majitele pamatovat (bonus-sync.js meta)
    const create = ({ read, write, uid, frozen = () => false, today = () => '', synced = () => '' }) => {
        const main = () => read(Nest.KEY);
        const parsed = () => Nest.parse(main());
        const parked = () => { const all = read(PARKED); return isObject(all) ? all : {}; };
        const park = (all) => write(PARKED, Object.keys(all).length ? all : null);
        const list = (raw) => (Array.isArray(raw) ? raw.filter(id => typeof id === 'string') : []);
        const owner = () => {
            const raw = read(OWNER);
            if (isObject(raw) && typeof raw.uid === 'string') return { v: 1, uid: raw.uid, met: list(raw.met), one: list(raw.one), ...(typeof raw.to === 'string' ? { to: raw.to } : {}) };
            const last = String(synced() || '');
            return { v: 1, uid: last, met: last ? [last] : [], one: last && used(parsed()) ? [last] : [] };
        };
        const put = (rec) => write(OWNER, rec);
        const without = (ids, id) => ids.filter(x => x !== id);
        // Druhá půlka střídání: Hnízdo účtu rec.to na řadu. Dá se kdykoli zopakovat, obě Hnízda jsou v tu chvíli odložená
        const finish = (rec) => {
            const all = parked();
            if (!write(Nest.KEY, own(all, rec.to) || null)) { put(omit(rec, 'to')); return false; }
            put({ ...omit(rec, 'to'), uid: rec.to });
            park(omit(all, rec.to));
            return true;
        };
        // Hnízdo na řadu pro účet, který je přihlášený. Vrací, jestli se tím v zařízení ukáže jiné Hnízdo než dosud
        const use = (id = uid()) => {
            if (frozen()) return false;
            let rec = owner();
            if (rec.to !== undefined) { finish(rec); rec = owner(); }
            if (rec.uid === id || !id) {
                // Bez přihlášení: Hnízdo zůstane, jak je. Prázdné nikomu nepatří, takže co v něm kdo založí, dostane další přihlášený
                if (!id && rec.uid && rec.uid !== GUEST && !used(parsed())) put({ ...rec, uid: '' });
                else if (!read(OWNER)) put(rec);
                return false;
            }
            const all = parked();
            const mine = own(all, id);
            if (!rec.uid) {
                const guest = parsed();
                // Účet tu svoje Hnízdo už má: to hosta se k němu přidá (nebo ho jen vystřídá, když v něm nic není)
                if (mine && used(Nest.parse(mine))) {
                    if (!write(Nest.KEY, used(guest) ? Nest.merge(mine, separate(guest, mine, today()), today()) : mine)) return false;
                    put({ ...rec, uid: id });
                    park(omit(all, id));
                    return true;
                }
                // Převzaté Hnízdo se s Hnízdem z účtu teprve potká (local)
                put({ ...rec, uid: id, one: without(rec.one, id) });
                if (mine) park(omit(all, id));
                return false;
            }
            // Nejdřív odložit, pak vystřídat: kdyby se aplikace zavřela uprostřed nebo došlo místo, nic se neztratí
            const state = main();
            if (!park(state ? { ...all, [rec.uid]: state } : omit(all, rec.uid))) return false;
            return put({ ...rec, to: id }) && finish({ ...rec, to: id });
        };
        // Hnízdo hry bez účtu: kept = je odložené a něco v něm je, forget = pryč, ať už je odložené, nebo na řadě, release = dostane ho účet,
        // který se přihlásí jako první (a jen ten, proto pryč i odložený zbytek z přerušeného střídání)
        const kept = () => used(Nest.parse(own(parked(), GUEST) || null));
        const unpark = () => { const all = parked(); if (own(all, GUEST)) park(omit(all, GUEST)); };
        const forget = () => { unpark(); if (owner().uid === GUEST) write(Nest.KEY, null); };
        const release = () => { const rec = owner(); if (rec.uid !== GUEST) return; unpark(); put({ ...rec, uid: '' }); };
        // Odpověď serveru patří účtu, který se ptal. Přihlásí-li se mezitím (v jiné kartě) jiný, zahodí se s chybou (account: true), ať se dárek
        // nebo koupě nezapíše do cizího Hnízda. Svůj účet si ji vyzvedne znovu, až se vrátí (srovnání v Burze)
        const held = (run) => (...args) => {
            const asked = owner().uid;
            const out = run(...args);
            if (!out || typeof out.then !== 'function') return out;
            return out.then(value => { if (owner().uid !== asked) throw Object.assign(new Error(SWITCHED), { account: true }); return value; });
        };
        // Totéž pro celé rozhraní se serverem (výměny a Burza v app.js), i vnořené
        const guard = (api) => Object.fromEntries(Object.entries(api).map(([key, value]) => [key, typeof value === 'function' ? held(value) : isObject(value) ? guard(value) : value]));
        const mine = (id) => { const rec = owner(); return !frozen() && Boolean(id) && rec.uid === id && rec.to === undefined; };
        // Prázdné Hnízdo účtu, na který se zařízení ještě nezeptalo: v účtu už může být
        const unasked = (id) => !owner().met.includes(id) && !used(parsed());
        const unknown = (id = uid()) => mine(id) && unasked(id);
        const remoteOf = (doc) => { const nest = isObject(doc) ? Nest.parse(doc.hnizdo) : null; return used(nest) ? nest : null; };
        return {
            use, kept, forget, release, mine, held, guard, owner: () => owner().uid,
            // Stav Hnízda k synchronizaci s účtem id; null = na řadě je cizí Hnízdo a do účtu nesmí. doc = dokument z účtu (bonus-sync.js)
            local: (id, state, doc) => {
                if (!mine(id) || !state) return null;
                const remote = remoteOf(doc);
                return owner().one.includes(id) || !remote ? state : separate(state, remote, today());
            },
            // Účet odpověděl (doc) a sloučené Hnízdo je v zařízení, saved = je i v účtu. Od té chvíle je to jedno Hnízdo na víc zařízeních
            merged: (id, doc, saved = false) => {
                if (!mine(id)) return;
                const rec = owner();
                const here = parsed();
                const remote = remoteOf(doc);
                const one = used(here) && (remote ? !remote.seed || remote.seed === here.seed : saved);
                const next = { ...rec, met: [...without(rec.met, id), id], one: one ? [...without(rec.one, id), id] : rec.one };
                if (JSON.stringify(next) !== JSON.stringify(rec)) put(next);
            },
            unknown,
            // Odměna za duel nebo Dobývání má počkat: na řadě není Hnízdo hráče id (přihlásila ho jiná karta prohlížeče, běží zkouška), nebo
            // se ještě neví, jestli účet Hnízdo má. Bez přihlášení (id ''): shown = čí Hnízdo ukazuje tahle karta, last = účet, za který se tu dál
            // hraje, i u něj se nemusí vědět, jestli Hnízdo má (hra bez účtu žádný účet nemá)
            waits: (id, shown = '', last = '') => (id ? !mine(id) || unknown(id) : frozen() || owner().uid !== shown || (Boolean(last) && last !== GUEST && unasked(last)))
        };
    };

    // Než se poprvé načte Hnízdo z účtu (unknown): řádek na Dnes a hláška po klepnutí místo nabídky prvního vejce
    const WAIT = {
        online: { row: 'Načítá se z účtu', toast: 'Hnízdo se načítá z účtu.' },
        offline: { row: 'Načte se po připojení', toast: 'Hnízdo se načte z účtu po připojení k internetu.' }
    };
    return { OWNER, PARKED, WAIT, used, separate, create };
});
