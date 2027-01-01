// Hnízdo: Přání dne (docs/sovicka/137-prani-dne.md). Čistá logika bez DOMu, vyčleněná z nest.js, testy v tests/nest-prani-dne.test.js,
// texty v nest-prani-dne-texty.js, pohádky v nest-pohadky.js.
// Neplést s nest-prani.js: tam si hráč přeje tři tvory od Mudrlanta, tady si tvor přeje drobnost na dnešek.
// - Jedno přání za den na hráče. Vysloví ho jeden vylíhnutý tvor doma, mladí mají přednost, po dvou přáních od mladých promluví i dospělý.
// - Přání jen říká, co k běžné péči vybrat (jídlo nebo hračka, kterou hráč má), nebo co udělat zdarma (procházka, pohádka, mazlení, fotka).
//   Nikdy nejde proti výchově a nesplněné nic nebere.
// - state.pd = { den: { id tvora, k druh přání, i předmět, v číslo věty, s 1 = splněno, x id zážitku nebo pohádky } }, posledních KEEP dnů
//   (kvůli střídání). state.pdt = { 'p-<id>' procházka nebo 'b-<id>' pohádka: den, kdy ji hráč naposledy viděl }.
// - Odměna má klíč prani-dne|<den>, takže je za den nejvýš jedna i na dvou zařízeních.
(function (root, create) {
    const node = typeof module === 'object' && module.exports;
    const texty = node ? require('./nest-prani-dne-texty.js') : root.MudrlantNestPraniDneTexty;
    const pohadky = node ? require('./nest-pohadky.js') : root.MudrlantNestPohadky;
    const api = { create: (ctx) => create(ctx, texty, pohadky) };
    if (node) module.exports = api;
    else root.MudrlantNestPraniDne = api;
})(typeof self !== 'undefined' ? self : this, (ctx, Texty, Pohadky) => {
    'use strict';
    const {
        addDays, balance, clone, fail, fitsSpecies, grant, has, hash, HOMES, ID, inBase, inSit, isAdult, isDay, isMasc, isObject, isWaterSp, itemTeaches, ITEMS, maxDay,
        needsOf, phaseOf, rand, ensureSeed, sickList, vychovaOf
    } = ctx;
    const PRANI_DNE_F = 2; // peříčka za splněné přání
    const KEEP = 21;
    const AUTORU = 6;      // kolik knížek se nabídne před pohádkou
    const LIDOVYCH = 2;    // a kolik z nich smí být lidové vyprávění bez jména autora
    const ZNAMYCH = 3;     // a kolik z nich je autorů, které zná skoro každý (dokud od nich je co nečteného)
    const REST = 2;        // druh přání z posledních dvou dnů se neopakuje, dokud je z čeho vybírat
    // need = splní se péčí o tuhle potřebu správným předmětem, bez need = vlastní akce zdarma. w = váha, from = od které fáze,
    // calm = i pro nemocného tvora, text = předpona v pdt
    const KINDS = {
        jidlo: { need: 'hlad', w: 3 },
        hracka: { need: 'nalada', w: 3 },
        prochazka: { w: 2, from: 2, text: 'p', list: Texty.PROCHAZKY },
        pohadka: { w: 2, calm: true, text: 'b', list: Pohadky.POHADKY },
        mazleni: { w: 1, calm: true },
        fotka: { w: 1 }
    };
    const PRANI_DNE_KINDS = Object.keys(KINDS);
    const keyOf = (day) => `prani-dne|${day}`;

    // --- Uložení ---
    const cleanWish = (raw) => {
        if (!isObject(raw) || typeof raw.id !== 'string' || !ID.test(raw.id) || !has(KINDS, raw.k)) return null;
        const kind = KINDS[raw.k];
        const out = { id: raw.id, k: raw.k };
        if (kind.need) {
            if (typeof raw.i !== 'string' || !has(ITEMS, raw.i) || ITEMS[raw.i].need !== kind.need) return null;
            out.i = raw.i;
        }
        if (Number.isInteger(raw.v) && raw.v > 0 && raw.v < 100) out.v = raw.v;
        if (raw.s === 1) {
            out.s = 1;
            if (kind.list && kind.list.some(one => one.id === raw.x)) out.x = raw.x;
        }
        return out;
    };
    const sorted = (map) => Object.fromEntries(Object.entries(map).sort(([a], [b]) => (a < b ? -1 : 1)));
    // limit = dny dál v budoucnosti zahodí (zařízení mělo hodiny napřed); jeden den rezervy má druhé zařízení kolem půlnoci
    const trim = (days, today) => {
        const limit = today ? addDays(today, 1) : '';
        return Object.fromEntries(Object.entries(sorted(days)).filter(([day]) => !limit || day <= limit).slice(-KEEP));
    };
    const put = (state, days, seen) => {
        if (Object.keys(days).length) state.pd = days; else delete state.pd;
        if (Object.keys(seen).length) state.pdt = sorted(seen); else delete state.pdt;
    };
    const cleanPraniDne = (raw, state) => {
        const days = {};
        const seen = {};
        if (isObject(raw.pd)) for (const [day, wish] of Object.entries(raw.pd)) { const one = isDay(day) && cleanWish(wish); if (one) days[day] = one; }
        if (isObject(raw.pdt)) for (const kind of Object.values(KINDS)) {
            for (const { id } of kind.list || []) { const day = raw.pdt[`${kind.text}-${id}`]; if (isDay(day)) seen[`${kind.text}-${id}`] = day; }
        }
        put(state, trim(days), seen);
    };
    // Dvě zařízení: splněné přání má přednost, jinak platí to, co je dřív podle abecedy (na pořadí stran nezáleží)
    const rankOf = (wish) => `${wish.s ? 0 : 1}${JSON.stringify([wish.id, wish.k, wish.i || '', wish.v || 0, wish.x || ''])}`;
    const mergePraniDne = (a, b, out, today) => {
        const days = clone(b.pd || {});
        for (const [day, wish] of Object.entries(a.pd || {})) if (!days[day] || rankOf(wish) < rankOf(days[day])) days[day] = clone(wish);
        const seen = { ...(b.pdt || {}) };
        for (const [key, day] of Object.entries(a.pdt || {})) seen[key] = maxDay(seen[key], day);
        put(out, trim(days, today), seen);
    };
    // Vývojářský režim: dny přání se posunou s ostatními
    const shiftPraniDne = (state, shift) => put(state,
        Object.fromEntries(Object.entries(state.pd || {}).map(([day, wish]) => [shift(day), wish])),
        Object.fromEntries(Object.entries(state.pdt || {}).map(([key, day]) => [key, shift(day)])));
    // Do účtu nepatří přání zkušebních tvorů (nest.js withoutTrial)
    const dropPraniDne = (state, gone) => put(state, Object.fromEntries(Object.entries(state.pd || {}).filter(([, wish]) => !gone(wish.id))), state.pdt || {});

    // --- Výběr přání ---
    const wishOf = (state, today) => (state.pd && has(state.pd, today) ? state.pd[today] : null);
    const atHome = (c) => Boolean(c && c.hatched) && HOMES.includes(c.w);
    // Dřívější přání od nejnovějšího
    const before = (state, today) => Object.entries(state.pd || {}).filter(([day]) => day < today).sort(([a], [b]) => (a < b ? 1 : -1)).map(([day, wish]) => ({ day, ...wish }));
    const lastDay = (past, test) => { const one = past.find(test); return one ? one.day : ''; };
    // Kdo nebo co čekalo nejdéle; při shodě podle semínka
    const longest = (list, dayOf, dice) => list.map(one => ({ one, day: dayOf(one), r: dice(one) })).sort((a, b) => (a.day !== b.day ? (a.day < b.day ? -1 : 1) : b.r - a.r)).map(x => x.one)[0];
    const weighted = (list, weightOf, roll) => {
        let left = roll * list.reduce((sum, one) => sum + weightOf(one), 0);
        for (const one of list) { left -= weightOf(one); if (left < 0) return one; }
        return list[list.length - 1];
    };
    // Vede už péče k útoku, výdrži nebo některé schopnosti? Věc, která učí něco jiného, si tvor nepřeje
    const suits = (c, id, itemId) => {
        const teach = itemTeaches(c, itemId);
        if (!teach) return true;
        const v = vychovaOf(c, id);
        const [count, now, want] = teach.t ? [v.body, v.t, teach.t] : [v.skill, v.s, teach.s];
        // Vyrovnaný tvor si přeje jídlo, kterého měl míň dnů (nebo stejně), ať ho přání z rovnováhy nevychýlí
        return !Object.values(count).some(n => n > 0) || now === want || (now === 'V' && count[want] <= Math.min(count.a, count.h));
    };
    // Barevné kuličky řídí barvu tvora, ty si nepřeje nikdy
    const itemsFor = (state, id, need) => {
        const c = state.c[id];
        const have = balance(state).items;
        return Object.keys(ITEMS).filter(itemId => {
            const item = ITEMS[itemId];
            return item.need === need && !item.tone && have[itemId] > 0 && has(Texty.TVARY, itemId) && !(Texty.TVARY[itemId].sucho && isWaterSp(c.sp)) &&
                fitsSpecies(itemId, c.sp) && suits(c, id, itemId);
        });
    };
    const kindsFor = (state, id, today) => {
        const c = state.c[id];
        const sick = sickList(c).length > 0;
        return PRANI_DNE_KINDS.filter(k => {
            const kind = KINDS[k];
            if ((sick && !kind.calm) || (kind.from && phaseOf(c) < kind.from) || (k === 'mazleni' && c.pet === today)) return false;
            return !kind.need || (needsOf(c).includes(kind.need) && c.done[kind.need] !== today && itemsFor(state, id, kind.need).length > 0);
        });
    };
    const pick = (state, today) => {
        const home = Object.keys(state.c).filter(id => atHome(state.c[id])).sort();
        if (!home.length) return null;
        const seed = ensureSeed(state);
        const dice = (what) => rand(seed, `prani-dne|${today}|${what}`);
        const past = before(state, today);
        // Po dvou přáních od mladých promluví jednou i dospělý, ať je kdo má doma pořád mládě, taky slyší
        const adultsTurn = past.length >= 2 && past.slice(0, 2).every(w => state.c[w.id] && !isAdult(state.c[w.id]));
        const level = (id) => (isAdult(state.c[id]) ? (adultsTurn ? -1 : 2) : sickList(state.c[id]).length ? 1 : 0);
        const first = Math.min(...home.map(level));
        const id = longest(home.filter(one => level(one) === first), one => lastDay(past, w => w.id === one), dice);
        const c = state.c[id];
        // Druh: ne ten, co byl v posledních dnech (když není z čeho brát, aspoň ne včerejší)
        const all = kindsFor(state, id, today);
        if (!all.length) return null;
        let kinds = all;
        for (let n = REST; n > 0; n--) {
            const rest = all.filter(k => !past.slice(0, n).some(w => w.k === k));
            if (rest.length) { kinds = rest; break; }
        }
        const k = weighted(kinds, one => KINDS[one].w, dice('druh'));
        const wish = { id, k };
        if (KINDS[k].need) wish.i = longest(itemsFor(state, id, KINDS[k].need), one => lastDay(past, w => w.i === one), dice);
        const masc = isMasc(c, state, id);
        const v = longest(Texty.vety(k, { item: wish.i, masc, voda: isWaterSp(c.sp) }), n => lastDay(past, w => w.k === k && (w.v || 0) === n), n => dice(`veta|${n}`));
        if (v) wish.v = v;
        return wish;
    };

    // --- Splnění ---
    // Kdy hráč zážitek nebo pohádku naposledy viděl, '' = ještě ne
    const seenDay = (state, kind) => (one) => (state.pdt || {})[`${kind.text}-${one.id}`] || '';
    // Zážitek z procházky nebo pohádka: nejdřív, co hráč ještě neviděl, pak to, co viděl nejdéle (nic se neopakuje, dokud nedojdou všechny
    // vhodné). Zážitky k ročnímu období mají přednost dvakrát větší šancí, celoroční zbudou na jindy
    // autor (jen u pohádky) = klíč do AUTORI, který si hráč vybral
    const tale = (state, today, wish, autor = '') => {
        const kind = KINDS[wish.k];
        const month = Number(today.slice(5, 7));
        const sp = state.c[wish.id].sp;
        const all = wish.k === 'prochazka' ? Texty.zazitky(isWaterSp(sp)) : autor ? kind.list.filter(one => one.o === autor) : kind.list;
        const list = all.filter(one => (!one.m || one.m.includes(month)) && !(one.ne || []).includes(sp));
        const dayOf = seenDay(state, kind);
        const oldest = list.map(dayOf).sort()[0];
        return weighted(list.filter(one => dayOf(one) === oldest), one => (one.m ? 2 : 1), rand(ensureSeed(state), `prani-dne|${today}|text`));
    };
    // Přání splněné pohádkou, která už ve hře není (nebo ji zná jen novější verze na druhém zařízení), ukáže místo ní jinou, po celý den stejnou
    const taleView = (state, today, wish) => {
        const { list } = KINDS[wish.k];
        if (!list) return null;
        const one = list.find(x => x.id === wish.x) || (wish.k === 'pohadka' ? list[hash(`${state.seed}|prani-dne|${today}|nahrada`) % list.length] : null);
        return one ? { id: one.id, title: one.n || '', text: Texty.rod(one.t, isMasc(state.c[wish.id], state, wish.id)), origin: Pohadky.PUVOD[one.o] || '' } : null;
    };
    // Od koho dnes číst (přání uživatele 28. 12. 2026): hráč si před pohádkou vždycky vybere autora. nabidka = AUTORU knížek na dnešek: napřed
    // autoři, od kterých je co nečteného, z nich ti, od kterých hráč nečetl nejdéle, zbytek rozhodne kostka (po celý den stejná).
    // Aspoň tři z nich zná skoro každý (z), ať mezi stovkami autorů nezapadnou.
    // Přečtení autoři přijdou na řadu, až když nečtení dojdou. police = všichni autoři po oblastech, jména podle příjmení, lidová vyprávění na konci.
    // Autor: { id, name, info, read (už od něj není nic nečteného) }
    const autoriPohadek = (state, today) => {
        const kind = KINDS.pohadka;
        const dayOf = seenDay(state, kind);
        const all = Object.entries(Pohadky.AUTORI).map(([id, { j, k, s, l, z }]) => {
            const days = kind.list.filter(one => one.o === id).map(dayOf);
            const lide = Boolean(l);
            return { id, name: j, info: k, s, lide, z: Boolean(z), read: days.every(Boolean), last: days.reduce((a, b) => maxDay(a, b), ''), r: rand(state.seed, `prani-dne|${today}|autor|${id}`), key: lide ? j : `${j.split(' ').pop()} ${j}` };
        });
        const out = ({ id, name, info, read }) => ({ id, name, info, read });
        const next = [...all].sort((a, b) => a.read - b.read || (a.last !== b.last ? (a.last < b.last ? -1 : 1) : b.r - a.r));
        const znami = next.filter(one => one.z && !one.read).slice(0, ZNAMYCH);
        const folk = next.filter(one => one.lide).slice(LIDOVYCH);
        const nabidka = [...znami, ...next.filter(one => !folk.includes(one) && !znami.includes(one)), ...folk].sort((a, b) => a.read - b.read).slice(0, AUTORU)
            .sort((a, b) => a.read - b.read || b.r - a.r).map(out);
        const police = Object.entries(Pohadky.POLICE).map(([s, name]) => ({
            id: s, name, autori: all.filter(one => one.s === s).sort((a, b) => a.lide - b.lide || a.key.localeCompare(b.key, 'cs')).map(out)
        })).filter(one => one.autori.length).map(one => ({ ...one, read: one.autori.every(x => x.read) }));
        return { nabidka, police };
    };
    const thanks = (state, today, wish) => {
        const list = Texty.diky(wish.k, isMasc(state.c[wish.id], state, wish.id), isWaterSp(state.c[wish.id].sp));
        return list[hash(`${state.seed}|prani-dne|${today}|diky`) % list.length];
    };
    // (mění state) Vrací, co má obrazovka říct
    const finish = (state, today, wish, autor = '') => {
        if (KINDS[wish.k].list) {
            const one = tale(state, today, wish, autor);
            wish.x = one.id;
            state.pdt = sorted({ ...(state.pdt || {}), [`${KINDS[wish.k].text}-${one.id}`]: today });
        }
        wish.s = 1;
        const got = grant(state, keyOf(today), today, { f: PRANI_DNE_F });
        return { id: wish.id, kind: wish.k, item: wish.i || '', feathers: got ? got.f || 0 : 0, voda: isWaterSp(state.c[wish.id].sp), thanks: thanks(state, today, wish), story: taleView(state, today, wish) };
    };
    // Usazení dne (nest.js settle a care, mění state): vybere dnešní přání, když ještě není. Vybrané se už za den nezmění
    const settlePraniDne = (state, today) => {
        if (state.pd) put(state, trim(state.pd, today), state.pdt || {});
        const wish = wishOf(state, today);
        if (inSit(state, today)) return;
        if (!wish) {
            const next = pick(state, today);
            if (next) state.pd = trim({ ...(state.pd || {}), [today]: next }, today);
        } else if (!wish.s && wish.k === 'mazleni' && atHome(state.c[wish.id]) && state.c[wish.id].pet === today) {
            // Pomazlení z druhého zařízení, které mělo do sloučení jiné přání
            finish(state, today, wish);
        }
    };
    // Péče (nest.js care, mění state): správná věc u tvora, který si ji přeje. null = přání se nesplnilo
    const carePraniDne = (state, today, id, itemId) => {
        const wish = wishOf(state, today);
        return wish && !wish.s && wish.id === id && wish.i && wish.i === itemId ? finish(state, today, wish) : null;
    };
    // Mazlení (nest.js pet, mění state)
    const petPraniDne = (state, today, id) => {
        const wish = wishOf(state, today);
        return wish && !wish.s && wish.id === id && wish.k === 'mazleni' && atHome(state.c[id]) && !inSit(state, today) ? finish(state, today, wish) : null;
    };

    // --- Veřejné API ---
    // Dnešní přání pro bublinu, null = žádné (nikdo vylíhnutý doma, hlídá babička, tvor mezitím odešel). status: open = čeká, done = splněné,
    // missing = věc mezitím došla, over = dnes už splnit nejde (snědl něco jiného, dospěl). story = zážitek nebo pohádka splněného přání
    // ({ id, title, text, origin }, origin = odkud pohádka je, u zážitku prázdné)
    const praniDne = (state, today) => {
        const wish = wishOf(state, today);
        const c = wish && state.c[wish.id];
        if (!atHome(c) || inSit(state, today)) return null;
        const kind = KINDS[wish.k];
        const masc = isMasc(c, state, wish.id);
        const left = () => {
            if (!kind.need) return 'open';
            const fed = c.done[kind.need] === today;
            // (pohrát si jde za den víckrát, nakrmit ne)
            if (!needsOf(c).includes(kind.need) || (fed && kind.need === 'hlad')) return 'over';
            return balance(state).items[wish.i] > 0 ? 'open' : 'missing';
        };
        const status = wish.s ? 'done' : left();
        const voda = isWaterSp(c.sp); // výlet pod hladinou místo procházky
        const text = { item: wish.i, masc, voda };
        return {
            day: today, id: wish.id, place: c.w, kind: wish.k, item: wish.i || '', need: kind.need || '', status, voda,
            text: Texty.veta(wish.k, wish.v || 0, text) || Texty.veta(wish.k, Texty.vety(wish.k, text)[0], text),
            note: status === 'missing' ? Texty.CHYBI : status === 'over' ? Texty.ZITRA[hash(`${state.seed}|${today}`) % Texty.ZITRA.length] : '',
            feathers: has(state.g, keyOf(today)) || inBase(state, keyOf(today), today) ? 0 : PRANI_DNE_F,
            thanks: wish.s ? thanks(state, today, wish) : '', story: wish.s ? taleView(state, today, wish) : null
        };
    };
    // Splní procházku, pohádku, pomazlení nebo fotku. { state, ok, prani } jako u care. Podruhé vrátí totéž, jen bez peříček (again).
    // autor = od koho pohádka bude (autoriPohadek), bez něj nebo s neznámým vybere hra ze všech
    const splnPraniDne = (input, today, autor = '') => {
        const view = praniDne(input, today);
        if (!view) return fail(input, 'Dnes žádné přání není.');
        if (view.need) return fail(input, 'Tohle přání splní péče.');
        const { id, kind, item, voda } = view;
        if (view.status === 'done') return { state: input, ok: true, again: true, prani: { id, kind, item, feathers: 0, voda, thanks: view.thanks, story: view.story } };
        const state = clone(input);
        return { state, ok: true, prani: finish(state, today, wishOf(state, today), kind === 'pohadka' && has(Pohadky.AUTORI, autor) ? autor : '') };
    };
    return { PRANI_DNE_F, PRANI_DNE_KINDS, autoriPohadek, carePraniDne, cleanPraniDne, dropPraniDne, mergePraniDne, petPraniDne, praniDne, settlePraniDne, shiftPraniDne, splnPraniDne };
});
