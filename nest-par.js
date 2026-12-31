// Hnízdo: páry v Sovím lese, vejce od páru, adopce, rodokmen a návštěvy rodičů, část logiky nest.js (docs/SOVICKA.md oddíl 37).
// Pohlaví se nikam neukládá: počítá se ze sériového čísla tvora (c.no, vzniká z id při vylíhnutí a cestuje s tvorem i při daru),
// takže se nikdy nezmění. Pár tvoří dva dospělí stejného druhu na dvojici sousedních větví (1 a 2, 3 a 4, 5 a 6 na každé stránce),
// oba s Poutem aspoň PAIR_POUTO. Samička snese vejce nejvýš jednou za EGG_EVERY dní, stejnopohlavní pár stejně často vejce adoptuje.
// Ukládá se jen málo a nepovinně: c.pr (partner a den vzniku páru), c.vj (den posledního vejce či adopce) a c.rd (rodokmen vejce
// z páru a adopce: rodiče se jménem, druhem, barvou a pohlavím). Server obsah tvora při daru, výměně i na Burze nevaliduje po klíčích
// (bloky 55 až 58) a pole jsou malá (rodokmen pod 300 B), takže SQL zůstává beze změny.
// nest.js volá create(ctx) na místě, kde kód dřív byl; výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu a bez sítě.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestPar = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        addCreature, addDays, AUTO_AT, cleanName, clone, COLOR_IDS, COLORS, colorsFor, creatureSex, eggSpec, ensureSeed, fail, FIXED_SEX, forestSlots, krajList, krajOf, krajPerPage, krajWord, GAME_ITEMS, grant, growOf,
        has, hash, ID, inHome, inSit, isAdult, isDay, isObject, isReadySp, isSuperSp, isTajne, tajneInfo, maxDay, minDay, newCreature, pickWeighted, rand,
        SPECIES, SPECIES_IDS, STORE_MAX, stored, devDone, rollColor, traitsOf
    } = ctx;

    // --- Čísla (docs/sovicka/37-parovani.md) ---
    // Pouto obou (1–5 pírek; běžný dospělý má asi 3, mazlivý víc, tvor ze staršího uložení 2)
    const PAIR_POUTO = 3;
    // Stejnopohlavní sousedé tvoří pár jen s touto šancí (pevně pro dvojici): mezi všemi páry je pak asi 5 % stejnopohlavních
    const PAIR_SAME = 0.053;
    // Námluvy: první vejce nejdřív PAIR_COURT dní po vzniku páru, k tomu 0 až PAIR_SPREAD − 1 dní podle dvojice
    const PAIR_COURT = 5;
    const PAIR_SPREAD = 5;
    // Nejvýš jedno vejce za 90 dní (asi 3 měsíce) u samičky, u stejnopohlavního páru jedna adopce za 90 dní
    const EGG_EVERY = 90;
    // Barva mláděte: 90 % po jednom z rodičů; třpytivá barva a vzor se z toho předá jen ve 25 %, jinak běžné losování
    const INHERIT = 0.9;
    const INHERIT_SHINY = 0.25;
    // Návštěva rodiče: denní šance pro každé mládě (asi jednou za 3 dny), dárek u 35 % návštěv, ve hnízdě zůstane asi minutu
    const VISIT_CHANCE = 0.3;
    const VISIT_GIFT = 0.35;
    const VISIT_STAY = 60;
    // Pevné pohlaví podle obrázků (slepice je samička, hýl je kreslený jako sameček): FIXED_SEX a výpočet pohlaví creatureSex jsou
    // v nest.js, aby rod textů o tvorovi (Nest.isMasc) a ♂/♀ nikdy nedaly pro tentýž tvor různý výsledek
    const SEXES = ['m', 'f'];
    const ORIGINS = ['par', 'adopce'];

    // --- Pohlaví ---
    const sexOf = (state, id) => creatureSex(state && state.c && state.c[id], state && state.seed, id);
    const sexSign = (sex) => (sex === 'm' ? '♂' : sex === 'f' ? '♀' : '');
    const sexWord = (sex) => (sex === 'm' ? 'sameček' : sex === 'f' ? 'samička' : '');
    // Pár tvoří běžné a vzácné druhy (sovy, ptáci, plazi, od 24. 12. 2026 i bezobratlí), super vzácní tvorové ne: zůstávají vzácní
    // a líhnou se jen ze svých vajec
    const pairSp = (sp) => Boolean(SPECIES[sp]) && !isSuperSp(sp) && isReadySp(sp);
    // Značka semínka: id rodičů v rodokmenu platí jen u hráče, kde vejce vzniklo (po daru jde rodokmen jen číst)
    const seedMark = (state) => (state && state.seed ? hash(`rodokmen|${state.seed}`).toString(36).slice(0, 6) : '');

    // --- Páry ---
    const pouto = (state, id, today) => { const t = traitsOf(state, state.c[id], id, today); return t ? t.p : 0; };
    const ready = (c) => Boolean(c) && c.w === 'forest' && c.hatched && isAdult(c) && pairSp(c.sp);
    const sameLuck = (state, a, b) => rand(state.seed || 'semeno', `par|${[a, b].sort().join('|')}`) < PAIR_SAME;
    // Soused na dvojici větví (větev 2k a 2k + 1, vždy na stejné stránce)
    const slotOf = (state, id) => { const slots = forestSlots(state, krajOf(state.c[id].sp)); const at = Object.keys(slots).find(key => slots[key] === id); return at === undefined ? -1 : Number(at); };
    const neighborOf = (state, id, slots = state.c[id] ? forestSlots(state, krajOf(state.c[id].sp)) : {}) => {
        const at = Object.keys(slots).find(key => slots[key] === id);
        return at === undefined ? '' : slots[Number(at) ^ 1] || '';
    };
    // Proč spolu dva sousedé (ne)tvoří pár: '' = tvoří
    const pairBlock = (state, a, b, today) => {
        const ca = state.c[a];
        const cb = state.c[b];
        if (!ready(ca) || !ready(cb)) return 'ready';
        if (ca.sp !== cb.sp) return 'druh';
        if (pouto(state, a, today) < PAIR_POUTO) return 'pouto-a';
        if (pouto(state, b, today) < PAIR_POUTO) return 'pouto-b';
        if (sexOf(state, a) === sexOf(state, b) && !sameLuck(state, a, b)) return 'stejne';
        return '';
    };
    // Všechny páry venku: [{ a, b, kraj, slot (první místo dvojice), page, same }]
    const pairs = (state, today) => {
        const out = [];
        for (const { id: kraj } of krajList(state)) {
        const slots = forestSlots(state, kraj);
        for (const key of Object.keys(slots).map(Number).filter(n => n % 2 === 0).sort((x, y) => x - y)) {
            const a = slots[key];
            const b = slots[key + 1];
            if (!a || !b || pairBlock(state, a, b, today)) continue;
            out.push({ a, b, kraj, slot: key, page: Math.floor(key / krajPerPage(kraj)), same: sexOf(state, a) === sexOf(state, b) });
        }
        }
        return out;
    };
    const pairOf = (state, id, today) => {
        const b = ready(state.c[id]) ? neighborOf(state, id) : '';
        return b && !pairBlock(state, id, b, today) ? b : '';
    };
    // Kdy nejdřív bude další vejce (adopce): den, nebo '' (pár není)
    const courtDays = (state, a, b, since) => PAIR_COURT + hash(`${state.seed || 'semeno'}|namluvy|${[a, b].sort().join('|')}|${since}`) % PAIR_SPREAD;
    const dueOf = (state, a, b, same) => {
        const ca = state.c[a];
        const cb = state.c[b];
        const since = maxDay(ca.pr && ca.pr.i === b ? ca.pr.d : '', cb.pr && cb.pr.i === a ? cb.pr.d : '');
        if (!since) return '';
        const last = same ? maxDay(ca.vj, cb.vj) : (sexOf(state, a) === 'f' ? ca.vj : cb.vj) || '';
        return maxDay(addDays(since, courtDays(state, a, b, since)), last ? addDays(last, EGG_EVERY) : '');
    };
    // Rodič v rodokmenu: id, jméno, druh, barva, pohlaví (stačí na obrázek i popis, i když rodič později odejde)
    const parentEntry = (state, id) => {
        const c = state.c[id];
        return { i: id, n: cleanName(c.name), s: c.sp, c: c.col || '', x: sexOf(state, id) };
    };
    const layEgg = (state, today, key, prefix, z, parents) => {
        const seed = ensureSeed(state);
        const eggId = `${prefix}-${hash(`${seed}|${key}`).toString(36)}`;
        const sp = state.c[parents[0]].sp;
        const egg = newCreature(eggSpec(seed, eggId, SPECIES[sp].tier === 'vzacne' ? 'vzacne' : 'bezne'), today, 'sklad', AUTO_AT);
        egg.sp = sp;
        egg.rd = { z, d: today, h: seedMark(state), p: parents.map(id => parentEntry(state, id)) };
        return addCreature(state, eggId, egg) ? eggId : '';
    };
    // Pár si svou větev zapamatuje (pe), i když si ji hráč nevybral: tvor bez vybrané větve sedí na první volné, takže by se posunul, jakmile
    // z lesa odejde kdokoli před ním, a pár by se rozpadl (oddíl 105). Čas výběru (peAt) se jen o kousek posune: přebije stav bez větve
    // z druhého zařízení, pozdější výběr hráče ho přebije vždy. Číslo větve v čase: kdyby dvě zařízení viděla pár jinde, vyberou obě totéž.
    const keepPerch = (c, perch, slot) => {
        if (c.pe === perch) return;
        c.pe = perch;
        c.peAt = (c.peAt || 0) + 1 + slot;
    };
    // Při ustálení stavu (settle): páry podle větví (c.pr), vejce od páru a adopce. Pevné klíče vajec (samička a den jejího
    // posledního vejce, u adopce dvojice a den poslední adopce) zaručí, že dvě zařízení nesnesou dvě vejce.
    const settlePairs = (state, today, events = []) => {
        const list = Object.values(state.c).some(ready) ? pairs(state, today) : [];
        const partner = {};
        for (const p of list) { partner[p.a] = p.b; partner[p.b] = p.a; keepPerch(state.c[p.a], p.slot, p.slot); keepPerch(state.c[p.b], p.slot + 1, p.slot); }
        for (const [id, c] of Object.entries(state.c)) {
            if (!partner[id]) { if (c.pr) delete c.pr; continue; }
            if (!c.pr || c.pr.i !== partner[id]) c.pr = { i: partner[id], d: today };
        }
        for (const { a, b, same } of list) {
            const due = dueOf(state, a, b, same);
            // Plný sklad vajec (STORE_MAX): vejce počká, až se uvolní místo (klíč vejce se nemění, takže přijde totéž vejce)
            if (!due || today < due || stored(state).length >= STORE_MAX) continue;
            const ca = state.c[a];
            const cb = state.c[b];
            if (same) {
                const [x, y] = [a, b].sort();
                const last = maxDay(ca.vj, cb.vj);
                const id = layEgg(state, today, `adopce|${x}|${y}|${last || 'prvni'}`, 'a', 'adopce', [x, y]);
                ca.vj = today; cb.vj = today;
                if (id) events.push({ kind: 'pair-adopt', id });
            } else {
                const f = sexOf(state, a) === 'f' ? a : b;
                const m = f === a ? b : a;
                const id = layEgg(state, today, `vejce|${f}|${state.c[f].vj || 'prvni'}`, 'r', 'par', [f, m]);
                state.c[f].vj = today;
                if (id) events.push({ kind: 'pair-egg', id });
            }
        }
        return state;
    };
    // Vejce z páru a adopce ve skladu nevychladne (jako dárek či vejce z balíčku)
    const keepsWarm = (c) => Boolean(c && c.rd);

    // --- Uložená pole: čištění a sloučení dvou zařízení ---
    const cleanParent = (raw) => {
        if (!isObject(raw) || !ID.test(String(raw.i)) || !SPECIES_IDS.includes(raw.s)) return null;
        return { i: raw.i, n: cleanName(raw.n), s: raw.s, c: COLOR_IDS.includes(raw.c) ? raw.c : '', x: SEXES.includes(raw.x) ? raw.x : '' };
    };
    const cleanPedigree = (raw) => {
        if (!isObject(raw) || !ORIGINS.includes(raw.z) || !isDay(raw.d)) return null;
        const out = { z: raw.z, d: raw.d, h: typeof raw.h === 'string' && /^[a-z0-9]{1,8}$/.test(raw.h) ? raw.h : '', p: [] };
        if (Array.isArray(raw.p)) for (const p of raw.p.slice(0, 2)) { const ok = cleanParent(p); if (ok) out.p.push(ok); }
        if (raw.v === 1) out.v = 1;
        if (isDay(raw.dv)) out.dv = raw.dv;
        return out;
    };
    // cleanCreature (nest.js): přidá do out jen platná pole páru a rodokmenu
    const cleanPar = (raw, out) => {
        if (isObject(raw.pr) && ID.test(String(raw.pr.i)) && isDay(raw.pr.d)) out.pr = { i: raw.pr.i, d: raw.pr.d };
        if (isDay(raw.vj)) out.vj = raw.vj;
        const rd = cleanPedigree(raw.rd);
        if (rd) out.rd = rd;
        return out;
    };
    // mergeCreature (nest.js): stejný partner = dřívější den vzniku páru, jinak novější pár; poslední vejce na maximum; rodokmen je
    // na obou zařízeních stejný (pevné id vejce), ohlášení a vývojářská návštěva z kteréhokoli
    const mergePar = (x, y, out) => {
        const pr = x.pr && y.pr ? (x.pr.i === y.pr.i ? { i: x.pr.i, d: minDay(x.pr.d, y.pr.d) } : (y.pr.d > x.pr.d ? y.pr : x.pr)) : x.pr || y.pr;
        if (pr) out.pr = { ...pr };
        const vj = maxDay(x.vj, y.vj);
        if (vj) out.vj = vj;
        const rd = x.rd || y.rd;
        if (rd) {
            out.rd = clone(rd);
            if ((x.rd && x.rd.v) || (y.rd && y.rd.v)) out.rd.v = 1;
            const dv = maxDay(x.rd && x.rd.dv, y.rd && y.rd.dv);
            if (dv) out.rd.dv = dv;
        }
        return out;
    };

    // --- Barva mláděte po rodičích (rollColor v nest.js; '' = běžné losování) ---
    const parColor = (seed, id, c) => {
        const rd = c && c.rd;
        if (!rd || rd.z !== 'par' || !rd.p.length) return '';
        if (rand(seed, `${id}|barva|rodice`) >= INHERIT) return '';
        const cols = rd.p.map(p => p.c).filter(Boolean);
        if (!cols.length) return '';
        const col = cols[Math.floor(rand(seed, `${id}|barva|po-kom`) * cols.length)];
        if (!has(COLORS, col) || !colorsFor(c.sp).includes(col)) return '';
        if (['trpytiva', 'vzor'].includes(COLORS[col].tier) && rand(seed, `${id}|barva|trpyt-po-rodici`) >= INHERIT_SHINY) return '';
        return col;
    };

    // --- Původ a rodokmen ---
    // Odkud tvor je: z rodokmenu, jinak odvozené z id vejce a příznaků (starší tvorové nic dalšího nemají)
    const originOf = (state, id) => {
        const c = state.c[id];
        if (!c) return { z: '', text: '' };
        if (c.rd) return c.rd.z === 'par' ? { z: 'par', text: c.hatched || knownEgg(state, c) ? `Z páru ${krajWord(c.sp)}` : 'Od páru jiného hráče' } : { z: 'adopce', text: 'Adoptované vejce' };
        if (c.dr) return c.od === 'Mudrlant' ? { z: 'mudrlant', text: 'Dárek od Mudrlanta' } : { z: 'hrac', text: c.od ? `Od jiného hráče: ${c.od}` : 'Od jiného hráče' };
        if (c.bal) return { z: 'balicek', text: 'Z balíčku karet' };
        const rules = [
            [/^e-prvni$/, 'mudrlant', 'První vejce od Mudrlanta'], [/-n$/, 'mudrlant', 'Náhradní vejce od Mudrlanta'],
            [/^t-\d{4}-\d{2}-\d{2}-\d+$/, 'trznice', 'Z Tržnice'], [/^t-/, 'turnaj', 'Odměna z turnaje'], [/^g-/, 'hra', 'Vzácné vejce za hru'],
            [/^s-\d+-/, 'serie', 'Za sérii v Kvízu dne'], [/^d-\d+-/, 'serie', 'Za sérii v Dnešních otázkách'], [/^u-/, 'hra', 'Šťastné vejce z Kvízu dne'],
            [/^v-/, 'hra', 'Sváteční vejce z Kvízu dne'], [/^h-/, 'truhla', 'Z truhly'], [/^p-/, 'hra', 'Za Půlnoční výzvu'], [/^dev-/, 'dev', 'Z vývojářských nástrojů']
        ];
        // (tvor z Hnízda bez přihlášení, které se spojilo s Hnízdem účtu, má na konci id značku -h…; nest-ucty.js, oddíl 108)
        const born = id.replace(/^(.+)-h[a-z0-9]{4,8}$/, '$1');
        const hit = rules.find(([re]) => re.test(born));
        return hit ? { z: hit[1], text: hit[2] } : { z: '', text: 'Původ se nezapsal' };
    };
    const WHERE_TEXT = { sklad: 've skladu vajec', wait: 'u babičky sovy', krmitko: 've Vánočním krmítku' };
    const whereText = (c) => {
        if (!c) return '';
        if (c.w === 'memory') return c.end === 'wild' ? 'v divočině' : ['gift', 'trade', 'sold', 'burza'].includes(c.end) ? 'u jiného hráče' : 've vzpomínkách';
        if (c.w === 'forest') return krajWord(c.sp);
        return WHERE_TEXT[c.w] || (isTajne(c.w) ? tajneInfo(c.w).where : 'v hnízdě');
    };
    // Rodič, jak ho ukázat: živý tvor ve hře (stejné semínko a druh), jinak zápis z rodokmenu
    const parentView = (state, p, own) => {
        const live = own && state.c[p.i] && state.c[p.i].sp === p.s && state.c[p.i].hatched ? state.c[p.i] : null;
        const name = (live ? live.name : p.n) || SPECIES[p.s].short;
        const grand = live && live.rd && live.rd.h === seedMark(state) ? live.rd.p.map(g => g.n || SPECIES[g.s].short) : [];
        return { id: p.i, name, sp: p.s, col: (live && live.col) || p.c || 'puvodni', sex: p.x || (live ? sexOf(state, p.i) : ''), live: Boolean(live), where: live ? whereText(live) : '', grand };
    };
    const kidsOf = (state, id) => {
        const mark = seedMark(state);
        return Object.keys(state.c).filter(k => { const rd = state.c[k].rd; return rd && rd.h === mark && rd.p.some(p => p.i === id); })
            .sort((a, b) => (state.c[a].got < state.c[b].got ? -1 : state.c[a].got > state.c[b].got ? 1 : a < b ? -1 : 1));
    };
    // Stav páru pro okno Rodokmen: { can, partner, same, since, due, full } nebo důvod (why), proč pár zatím není
    // (full = vejce už mělo přijít, ale sklad vajec je plný)
    const pairInfo = (state, id, today) => {
        const c = state.c[id];
        if (!c || !c.hatched) return null;
        if (!pairSp(c.sp)) return { can: false, why: 'Super vzácní tvorové pár netvoří.' };
        const partner = pairOf(state, id, today);
        if (partner) {
            const same = sexOf(state, id) === sexOf(state, partner);
            const due = dueOf(state, id, partner, same);
            return { can: true, partner, same, since: (c.pr && c.pr.i === partner && c.pr.d) || today, due, full: Boolean(due) && due <= today && stored(state).length >= STORE_MAX };
        }
        if (!isAdult(c)) return { can: false, why: 'Pár si najde až v dospělosti.' };
        if (c.w !== 'forest') return { can: false, why: `Teď není ${krajWord(c.sp)}.` };
        const own = pouto(state, id, today);
        if (own < PAIR_POUTO) return { can: false, why: `Na pár je potřeba Pouto ${PAIR_POUTO}, teď má ${own}.` };
        const nb = neighborOf(state, id);
        if (!nb) return { can: false, why: 'Místo hned vedle je volné.' };
        const nc = state.c[nb];
        const nname = nc.name || (SPECIES[nc.sp] ? SPECIES[nc.sp].short : 'Soused');
        const block = pairBlock(state, id, nb, today);
        if (block === 'druh' || block === 'ready') return { can: false, why: `Hned vedle bydlí ${nname}, jiný druh.` };
        if (block === 'pouto-b') return { can: false, why: `${nname} hned vedle má málo Pouta.` };
        return { can: false, why: `S tvorem ${nname} hned vedle pár netvoří.` };
    };
    // Vejce, u kterého hráč druh zná: od jeho vlastního páru. U vejce od jiného hráče (dárek, výměna, Burza) se rodiče i druh ukážou až po vylíhnutí
    const knownEgg = (state, c) => Boolean(c && !c.hatched && c.rd && !c.dr && SPECIES[c.sp]) && c.rd.h === seedMark(state);
    const pedigree = (state, id, today) => {
        const c = state.c[id];
        if (!c) return null;
        const own = Boolean(c.rd) && c.rd.h === seedMark(state);
        const secret = Boolean(c.rd) && !c.hatched && !knownEgg(state, c);
        return {
            secret,
            id, sex: sexOf(state, id), origin: originOf(state, id), z: c.rd ? c.rd.z : '', day: c.rd ? c.rd.d : '',
            parents: c.rd && !secret ? c.rd.p.map(p => parentView(state, p, own)) : [], kids: kidsOf(state, id), pair: pairInfo(state, id, today)
        };
    };

    // --- Novinky: nové vejce od páru a adopce se ohlásí jednou (rd.v) ---
    const pairNews = (state) => {
        const mark = seedMark(state);
        return Object.keys(state.c).filter(id => { const rd = state.c[id].rd; return rd && !rd.v && rd.h === mark && state.c[id].w !== 'memory'; })
            .sort((a, b) => (state.c[a].rd.d < state.c[b].rd.d ? -1 : 1));
    };
    const seeNews = (input, id) => {
        const c = input.c[id];
        if (!c || !c.rd || c.rd.v) return { state: input, ok: false };
        const state = clone(input);
        state.c[id].rd.v = 1;
        return { state, ok: true };
    };

    // --- Návštěvy rodičů ---
    // Rodič může přiletět z lesa, z divočiny i z jiného hnízda (ne od jiného hráče a ne ze vzpomínek)
    const canVisit = (state, p, c) => {
        const pc = state.c[p.i];
        return Boolean(pc) && pc.hatched && pc.sp === p.s && (pc.w === 'forest' || (pc.w === 'memory' && pc.end === 'wild') || (inHome(pc) && pc.w !== c.w));
    };
    const visitKey = (id, today) => `navsteva|${id}|${today}`;
    // Návštěva u tvora doma dnes: { id, parent, gift } nebo null (jen vlastní mládě a vejce, ne při hlídání, nejvýš jednou denně)
    const visitOf = (state, id, today) => {
        const c = state.c[id];
        if (!c || !inHome(c) || !c.rd || !c.rd.p.length || c.rd.h !== seedMark(state) || inSit(state, today) || has(state.g, visitKey(id, today))) return null;
        const seed = state.seed || 'semeno';
        const key = visitKey(id, today);
        const dev = c.rd.dv === today;
        if (!dev && rand(seed, key) >= VISIT_CHANCE) return null;
        const list = c.rd.p.filter(p => canVisit(state, p, c));
        if (!list.length) return null;
        const p = list[Math.floor(rand(seed, `${key}|kdo`) * list.length)];
        return { id, parent: p.i, gift: dev || rand(seed, `${key}|dar`) < VISIT_GIFT };
    };
    // Pozdrav (klepnutí): návštěva je hotová, případný dárek se připíše (pevný klíč, takže jen jednou). leave = odletěla bez pozdravu
    const greetVisit = (input, id, today, leave = false) => {
        const visit = visitOf(input, id, today);
        if (!visit) return fail(input, 'Návštěva už odletěla.');
        const state = clone(input);
        const seed = state.seed || 'semeno';
        const key = visitKey(id, today);
        const content = leave || !visit.gift ? {} : rand(seed, `${key}|co`) < 0.7 ? { f: 2 + Math.floor(rand(seed, `${key}|kolik`) * 3) } : { i: { [pickWeighted(GAME_ITEMS.basic, rand(seed, `${key}|predmet`))]: 1 } };
        const out = grant(state, key, today, content);
        return { state, ok: true, parent: visit.parent, grant: leave ? null : out };
    };

    // --- Vývojář: rychlé vyzkoušení (okno Rodokmen ve vývojářském režimu) ---
    // Partner na vedlejší větev: nový dospělý stejného druhu (opačného pohlaví, nebo stejného, který s tvorem pár opravdu utvoří)
    const devPair = (input, id, today, now = Date.now(), same = false) => {
        const c = input.c[id];
        if (!ready(c)) return fail(input, 'Partnera jde najít jen dospělému, který už bydlí venku (ne super vzácnému tvorovi).');
        const state = clone(input);
        const seed = ensureSeed(state);
        const at = slotOf(state, id);
        const me = sexOf(state, id);
        let pid = '';
        for (let k = 0; k < 400 && !pid; k++) {
            const cand = `dev-par-${now.toString(36)}-${k}`;
            if (has(state.c, cand) || has(state.x, cand)) continue;
            const probe = { sp: c.sp, hatched: addDays(today, -80) };
            const sex = creatureSex(probe, seed, cand);
            if (same ? sex === me && sameLuck(state, id, cand) : sex !== me) pid = cand;
        }
        if (!pid) return fail(input, same ? 'Stejnopohlavní pár pro tenhle druh nejde vytvořit.' : 'Partnera se nepodařilo najít.');
        const p = newCreature(eggSpec(seed, pid, SPECIES[c.sp].tier === 'vzacne' ? 'vzacne' : 'bezne'), addDays(today, -85), 'forest', now);
        Object.assign(p, { sp: c.sp, hatched: addDays(today, -80), gn: growOf(c.sp)[5], adult: addDays(today, -5), pe: at ^ 1, peAt: now, pk: { p: PAIR_POUTO } });
        p.col = rollColor(seed, pid, p);
        state.c[pid] = p;
        // Na pár potřebuje Pouto i tvor sám (vývojářská zkouška ho zvedne)
        if (pouto(state, id, today) < PAIR_POUTO) state.c[id].pk = { ...(state.c[id].pk || {}), p: PAIR_POUTO };
        return devDone(state, today, now);
    };
    // Vejce hned: námluvy i 90 dní od posledního vejce jsou za párem
    const devPairEgg = (input, id, today, now = Date.now()) => {
        const partner = pairOf(input, id, today);
        if (!partner) return fail(input, 'Nejdřív najdi partnera.');
        const state = clone(input);
        for (const x of [id, partner]) {
            const c = state.c[x];
            c.pr = { i: x === id ? partner : id, d: addDays(today, -(PAIR_COURT + PAIR_SPREAD)) };
            if (c.vj) c.vj = addDays(today, -EGG_EVERY);
        }
        return devDone(state, today, now);
    };
    // Návštěva teď: rodič přiletí dnes (s dárkem), i kdyby dnes už jednou byl
    const devVisit = (input, id, today, now = Date.now()) => {
        const c = input.c[id];
        if (!c || !c.rd || !c.rd.p.length) return fail(input, 'Tenhle tvor nemá v rodokmenu rodiče.');
        if (!inHome(c)) return fail(input, 'Rodič přiletí jen do hnízda. Dej tvora nebo vejce do hnízda.');
        const state = clone(input);
        state.c[id].rd.dv = today;
        delete state.g[visitKey(id, today)];
        return devDone(state, today, now);
    };

    return {
        PAIR_POUTO, PAIR_SAME, PAIR_COURT, PAIR_SPREAD, EGG_EVERY, INHERIT, INHERIT_SHINY, VISIT_CHANCE, VISIT_GIFT, VISIT_STAY, FIXED_SEX,
        sexOf, sexSign, sexWord, pairSp, seedMark, pairs, pairOf, pairInfo, settlePairs, keepsWarm, cleanPar, mergePar, parColor, originOf,
        pedigree, knownEgg, kidsOf, pairNews, seeNews, visitOf, greetVisit, devPair, devPairEgg, devVisit
    };
});
