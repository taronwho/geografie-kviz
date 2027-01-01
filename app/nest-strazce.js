// Hnízdo: strážce a hravé sovy, které jdou vidět (docs/sovicka/47-schopnosti-k-necemu.md, schválil hráč 13. 12. 2026), část logiky
// nest.js. Schopnost určuje, jak dobře tvor dělá svou práci; tady je práce strážce hnízda (oddíl 23, state.gd) a hraní sov v lese:
// - Odvaha strážce od 3 pírek: tvor doma nechytí parazity a dny bez úklidu se počítají napůl (nepořádek); s 5 pírky přijde nemoc
//   o den později. Jen dny od STRAZCE_FROM, kdy strážce hlídal (stejné podmínky jako talent: dospělý strážce z lesa, doma mládě
//   nebo vejce, nehlídá babička) a už měl potřebnou Odvahu (den, kdy ji hnízdo poznalo, c.sv). Dny hlídání se zapisují do
//   state.sg (úseky od–do s úrovní 3 nebo 5), takže výměna či odvolání strážce nic zpětně nezmění a sloučení dvou zařízení je
//   sjednotí. Zpráva v hnízdě nejvýš jednou denně (state.sz) a jen když strážce opravdu něco zařídil.
// - Hravost strážce od 3 pírek: jednou za 7 dní (s 5 pírky každý 3. den, PLAY_EVERY) si sám pohraje s mládětem a splní mu potřebu
//   Nálada (c.hs = den). Dny jsou pevné ze semínka hráče, výměna strážce je nezrychlí (state.sh = den posledního hraní, další až po
//   celém rytmu). Počítá se do „Co dnes potřebuje“ (růst c.grown a jiskry dne), ne do péče hráče (peříčka, Pouto, odlet).
// - Hravé sovy v lese: obyvatel lesa s Hravostí od 3 si občas hraje s ostatními a najde drobnost (FIND_ITEMS) k vyzvednutí jako dárek
//   z lesa, nejvýš jednou denně za celý les (klíč nalez|den), šance podle nejhravějšího (FIND_CHANCE).
// - Nová dovednost: když tvor dosáhne Odvahy či Hravosti 3 nebo 5 (c.sv: o3, o5, h3, h5 → den), hnízdo to jednou oznámí.
// nest.js volá create(ctx) za oddílem talentů; výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu a bez sítě.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestStrazce = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        addDays, addEff, dayNum, dirtFrom, effDays, ensureSeed, fail, forest, grant, guardianId, has, hash, HOMES, homeId, inSit, isAdult,
        isCreatureSp, isDay, isObject, maxDay, minDay, MESS_LEVELS, needsOf, PARASITE_AFTER, PARASITE_FROM, pickWeighted, rand, settleDay,
        settledTraits, SICK_AFTER, clone
    } = ctx;

    // Od kdy strážce a hravé sovy působí (nic zpětně): den nasazení po schválení hráčem
    const STRAZCE_FROM = '2026-12-14';
    // Dovednosti, které hnízdo oznámí a od jejichž dne působí: klíč → [vlastnost, pírka]
    const SKILL_LEVELS = { o3: ['o', 3], o5: ['o', 5], h3: ['h', 3], h5: ['h', 5] };
    const SKILL_KEYS = Object.keys(SKILL_LEVELS);
    // Kolik dní zpátky se dny hlídání pamatují (nepořádek dál zpátky se počítá celý; paraziti přijdou nejdřív za 40 dní hlídání)
    const GUARD_KEEP = 90;
    // Hraní strážce s mládětem: Hravost 3 a 4 jednou za 7 dní, Hravost 5 každý 3. den
    const PLAY_EVERY = { 3: 7, 5: 3 };
    // Hravé sovy v lese: šance na nález za den podle Hravosti nejhravějšího obyvatele (jen když jsou v lese aspoň dva)
    const FIND_CHANCE = { 3: 0.1, 4: 0.15, 5: 0.2 };
    const FIND_MIN = 2;
    // Co najdou: hračky pro Náladu (šiška, klubíčko, peříčko na proutku a další běžné věci z Tržnice)
    const FIND_ITEMS = [['siska', 3], ['klubicko', 2], ['pericko-na-proutku', 2], ['micek-z-peri', 2], ['zvonecek', 1], ['zrcatko', 1], ['bubliny', 1]];
    const FIND_PREFIX = 'nalez|';

    // --- Uložení a sloučení ---
    // Tvor: sv = oznámené dovednosti (klíč → den, kdy je hnízdo poznalo), hs = den, kdy si s ním strážce pohrál (Nálada)
    const cleanStrazce = (raw, out) => {
        if (!out.hatched) return;
        if (isObject(raw.sv)) {
            const sv = {};
            for (const key of SKILL_KEYS) if (isDay(raw.sv[key])) sv[key] = raw.sv[key];
            if (Object.keys(sv).length) out.sv = sv;
        }
        if (isDay(raw.hs)) out.hs = raw.hs;
    };
    // Dovednost platí od dřívějšího dne (ani sloučení ji nezopakuje), hraní pozdější den
    const mergeStrazce = (x, y, out) => {
        if (!out.hatched) return;
        const sv = {};
        for (const key of SKILL_KEYS) { const day = minDay(x.sv && x.sv[key], y.sv && y.sv[key]); if (day) sv[key] = day; }
        if (Object.keys(sv).length) out.sv = sv;
        const hs = maxDay(x.hs, y.hs);
        if (hs) out.hs = hs;
    };
    // Stav: sg = dny hlídání ({ od: [do, úroveň Odvahy 3 nebo 5] }), sh = den posledního hraní strážce, sz = den poslední zprávy
    const SG_MAX = 120;
    const cleanSg = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const from of Object.keys(raw).filter(isDay).sort().slice(-SG_MAX)) {
            const v = raw[from];
            if (Array.isArray(v) && isDay(v[0]) && v[0] >= from && dayNum(v[0]) - dayNum(from) <= GUARD_KEEP && (v[1] === 3 || v[1] === 5)) out[from] = [v[0], v[1]];
        }
        return out;
    };
    const cleanStrazceState = (v, state) => {
        const sg = cleanSg(v.sg);
        if (Object.keys(sg).length) state.sg = sg;
        if (isDay(v.sh)) state.sh = v.sh;
        if (isDay(v.sz)) state.sz = v.sz;
    };
    // Dny po jednotlivých dnech (den → úroveň) a zpátky do úseků
    const unpack = (sg) => {
        const map = new Map();
        for (const [from, [to, o]] of Object.entries(sg || {})) {
            for (let d = from, i = 0; d <= to && i <= GUARD_KEEP; d = addDays(d, 1), i++) map.set(d, Math.max(map.get(d) || 0, o));
        }
        return map;
    };
    const pack = (map) => {
        const out = {};
        let from = '';
        let prev = '';
        let level = 0;
        for (const day of [...map.keys()].sort()) {
            const o = map.get(day);
            if (from && o === level && addDays(prev, 1) === day && dayNum(day) - dayNum(from) < GUARD_KEEP) { prev = day; continue; }
            if (from) out[from] = [prev, level];
            from = day; prev = day; level = o;
        }
        if (from) out[from] = [prev, level];
        return out;
    };
    const mergeStrazceState = (a, b, out) => {
        const map = unpack(a.sg);
        for (const [d, o] of unpack(b.sg)) map.set(d, Math.max(map.get(d) || 0, o));
        const sg = cleanSg(pack(map));
        if (Object.keys(sg).length) out.sg = sg;
        const sh = maxDay(a.sh, b.sh);
        if (sh) out.sh = sh;
        const sz = maxDay(a.sz, b.sz);
        if (sz) out.sz = sz;
    };

    // --- Dny hlídání ---
    // Úroveň dovednosti tvora v den (0, 3, nebo 5) podle dne, kdy ji hnízdo poznalo (c.sv), t = 'o' Odvaha, 'h' Hravost
    const levelOn = (c, t, day) => {
        const sv = (c && c.sv) || {};
        return sv[`${t}5`] && day >= sv[`${t}5`] ? 5 : sv[`${t}3`] && day >= sv[`${t}3`] ? 3 : 0;
    };
    // Dny, kdy strážce s Odvahou aspoň 3 hlídal: den → úroveň (3 nebo 5), od STRAZCE_FROM a nejvýš GUARD_KEEP dní zpátky. Zapsané dny
    // (state.sg) a dny současného strážce od jeho volby (state.gdd), bez dnů hlídání babičkou.
    const guardDays = (state, today) => {
        const map = new Map();
        if (!isDay(today) || today < STRAZCE_FROM) return map;
        const lo = maxDay(STRAZCE_FROM, addDays(today, -GUARD_KEEP));
        for (const [d, o] of unpack(state.sg)) if (d >= lo && d <= today && !inSit(state, d)) map.set(d, o);
        const gid = guardianId(state);
        if (gid && isDay(state.gdd)) {
            const g = state.c[gid];
            for (let d = maxDay(lo, state.gdd), i = 0; d <= today && i <= GUARD_KEEP + 1; d = addDays(d, 1), i++) {
                const o = levelOn(g, 'o', d);
                if (o && !inSit(state, d)) map.set(d, Math.max(map.get(d) || 0, o));
            }
        }
        return map;
    };
    const guardOn = (map, day) => map.get(day) || 0;
    // Dny bez úklidu pro nepořádek a parazity: dny hlídání se počítají napůl (zaokrouhleno dolů); bez strážce jako dřív
    const guardDirt = (state, from, today, map = guardDays(state, today)) => {
        const raw = effDays(state, from, today);
        if (!raw || !map.size) return raw;
        let guarded = 0;
        for (const [d, o] of map) if (d > from && d <= today && o >= 3) guarded++;
        return raw - Math.ceil(guarded / 2);
    };
    // Den, kdy tvor chytí parazity: dny bez úklidu (hlídané napůl) dosáhnou PARASITE_AFTER v den, kdy strážce nehlídá. plain = den
    // bez strážce (pro zprávu „zahnala parazity“). Den po dnešku = dnes ještě ne.
    const guardParasite = (state, from, today, map = guardDays(state, today)) => {
        const plain = addEff(state, from, PARASITE_AFTER);
        if (plain > today || !map.size) return { day: plain, plain };
        let count = 0;
        for (let d = addDays(from, 1), i = 0; d <= today && i < 4000; d = addDays(d, 1), i++) {
            if (inSit(state, d)) continue;
            const o = guardOn(map, d);
            count += o >= 3 ? 0.5 : 1;
            if (count >= PARASITE_AFTER && o < 3) return { day: d, plain };
        }
        return { day: addDays(today, 1), plain };
    };
    // Den nemoci: SICK_AFTER dní bez potřeby; když v ten den hlídal strážce s Odvahou 5, o den později
    const guardSick = (state, from, today, map = guardDays(state, today)) => {
        const plain = addEff(state, from, SICK_AFTER);
        if (plain > today || guardOn(map, plain) < 5) return { day: plain, plain };
        return { day: addEff(state, from, SICK_AFTER + 1), plain };
    };
    // Den, kdy by bez strážce přibyla vrstva nepořádku, ale díky němu nepřibyla (nepořádek je nižší než bez něj), jinak ''
    const messLevel = (days) => MESS_LEVELS.filter(n => days >= n).length;
    const guardMessDay = (state, c, today, map = guardDays(state, today)) => {
        if (!c || !c.hatched || today <= PARASITE_FROM || !map.size) return '';
        const from = dirtFrom(c);
        const plain = messLevel(effDays(state, from, today));
        if (!plain || messLevel(guardDirt(state, from, today, map)) >= plain) return '';
        return addEff(state, from, MESS_LEVELS[plain - 1]);
    };
    // Den, kdy strážce splnil potřebu za hráče (jen Nálada), jinak ''
    const guardPlayDay = (c, need) => (need === 'nalada' && c && isDay(c.hs) ? c.hs : '');

    // --- Usazení k dnešku (settle volá před nemocemi) ---
    // Oznámení nové dovednosti: mládě (vylíhnuté, ještě ne dospělé) a současný strážce, jednou za tvora a úroveň. Bere pírka bez
    // dnešní jiskry „naoko“ (settledTraits), takže oznámená dovednost už nikdy nezmizí.
    const settleSkillsUp = (state, today, events) => {
        const gid = guardianId(state);
        for (const [id, c] of Object.entries(state.c)) {
            if (!c.hatched || c.w === 'memory' || (isAdult(c) && id !== gid)) continue;
            const traits = settledTraits(state, c, id, today);
            if (!traits) continue;
            const fresh = SKILL_KEYS.filter(key => !(c.sv && c.sv[key]) && traits[SKILL_LEVELS[key][0]] >= SKILL_LEVELS[key][1]);
            if (!fresh.length) continue;
            c.sv = { ...(c.sv || {}), ...Object.fromEntries(fresh.map(key => [key, today])) };
            events.push({ kind: 'strazce-up', id, keys: fresh, guard: id === gid });
        }
    };
    // Rytmus hraní ze semínka: pevné dny (posun podle semínka), stejné pro všechny strážce
    const playDay = (seed, every, day) => (dayNum(day) + hash(`${seed}|strazce-hra|${every}`)) % every === 0;
    // Komu strážce dnes pohraje: mládě doma, které dnes ještě nemá Nálada splněnou
    const playKids = (state, today) => HOMES.map(place => homeId(state, place)).filter(id => {
        const c = id && state.c[id];
        return Boolean(c) && c.hatched && !isAdult(c) && needsOf(c).includes('nalada') && c.done.nalada !== today && c.hs !== today;
    });
    // Strážce s Hravostí si pohraje s mládětem: v den rytmu, nejdřív po celém rytmu od posledního hraní (výměna strážce nezrychlí)
    const settlePlay = (state, today, events) => {
        const gid = guardianId(state);
        if (!gid || inSit(state, today)) return;
        const level = levelOn(state.c[gid], 'h', today);
        if (!level) return;
        const every = PLAY_EVERY[level];
        if (!playDay(ensureSeed(state), every, today)) return;
        if (isDay(state.sh) && dayNum(today) - dayNum(state.sh) < every) return;
        const kids = playKids(state, today);
        if (!kids.length) return;
        for (const id of kids) { state.c[id].hs = today; settleDay(state, id, today); }
        state.sh = today;
        events.push({ kind: 'strazce-hra', id: gid, kids });
    };
    const settleStrazce = (state, today, events) => {
        if (!isDay(today) || today < STRAZCE_FROM) return;
        settleSkillsUp(state, today, events);
        // Dny hlídání se zapíšou (výměna nebo odvolání strážce je pak nezmění)
        const sg = pack(guardDays(state, today));
        if (Object.keys(sg).length) state.sg = sg; else delete state.sg;
        settlePlay(state, today, events);
    };
    // Co strážce zařídil a kdy (seen: paraziti, nemoc, neporadek → den, kdy by se to bez něj stalo; vejce neonemocní, oddíl 51)
    const noteGuard = (seen, what, day) => { if (isDay(day) && day > (seen.get(what) || '')) seen.set(what, day); };
    // Zpráva v hnízdě nejvýš jedna denně (state.sz), jen o tom, co se stalo od minulé zprávy a nejvýš NEWS_DAYS dní zpátky (stará
    // věc se po dlouhé pauze neoznamuje); pořadí podle důležitosti
    const NEWS_ORDER = ['paraziti', 'nemoc', 'neporadek'];
    const NEWS_DAYS = 2;
    const strazceNews = (state, today, events, seen) => {
        const gid = guardianId(state);
        if (!gid || !seen || !seen.size || state.sz === today) return;
        const lo = maxDay(addDays(today, -NEWS_DAYS), state.sz ? addDays(state.sz, 1) : '');
        const what = NEWS_ORDER.find(key => seen.has(key) && seen.get(key) >= lo && seen.get(key) <= today);
        if (!what) return;
        state.sz = today;
        events.push({ kind: 'strazce', id: gid, what });
    };

    // --- Hravé sovy v lese ---
    // Dnešní nález: { key, id (kdo našel), item, hravost, owl (sova, ne jiný tvor) }, nebo null
    const forestFind = (state, today) => {
        if (!state || !isDay(today) || today < STRAZCE_FROM) return null;
        const key = `${FIND_PREFIX}${today}`;
        if (has(state.g, key)) return null;
        const ids = forest(state).filter(id => isAdult(state.c[id]));
        if (ids.length < FIND_MIN) return null;
        let best = 0;
        let finder = '';
        // Hravost bez dnešní jiskry naoko (settledTraits): nález se během dne nezmění podle toho, co hráč udělá
        for (const id of ids) {
            const traits = settledTraits(state, state.c[id], id, today);
            const h = traits ? traits.h : 0;
            if (h > best) { best = h; finder = id; }
        }
        if (best < 3) return null;
        const seed = state.seed || 'les';
        if (rand(seed, key) >= FIND_CHANCE[Math.min(5, best)]) return null;
        return { key, id: finder, item: pickWeighted(FIND_ITEMS, rand(seed, `${key}|co`)), hravost: best, owl: !isCreatureSp(state.c[finder].sp) };
    };
    // Vyzvednout nález: pod pevným klíčem nalez|den (ani po sloučení dvou zařízení nikdy dvakrát)
    const claimFind = (input, today) => {
        const find = forestFind(input, today);
        if (!find) return fail(input, 'Dnes tu nic není.');
        const state = clone(input);
        const out = grant(state, find.key, today, { i: { [find.item]: 1 } });
        if (!out) return fail(input, 'Dnes tu nic není.');
        return { state, ok: true, grant: out, ...find };
    };

    return {
        FIND_CHANCE, FIND_ITEMS, FIND_MIN, GUARD_KEEP, PLAY_EVERY, SKILL_LEVELS, STRAZCE_FROM, claimFind, cleanStrazce, cleanStrazceState,
        forestFind, guardDays, guardDirt, guardMessDay, guardParasite, guardPlayDay, guardSick, levelOn, mergeStrazce, mergeStrazceState,
        noteGuard, playDay, settleStrazce, strazceNews
    };
});
