// Hnízdo: karty a sbírka, část logiky nest.js (docs/SOVICKA.md oddíly 24, 30, 32 a 35). Balíček karet, Sbírka karet,
// pořadí karet v albu a vlastní alba, karty tvorů (padání, leštění, album), Luxusní karta a karty vzácných vajec a fází.
// Pravidla a tabulky karet jsou v nest-cards.js.
// nest.js volá create(ctl) na místě, kde kód dřív byl (pořadí se nemění): ctl dává pomocníky a tabulky nest.js, výstupy jsou
// dál ve veřejném API Nest.* beze změny. Čistá logika bez DOMu a bez sítě; v Node přes require, v prohlížeči se načte před nest.js.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestKarty = { create };
})(typeof self !== 'undefined' ? self : this, (ctl) => {
    'use strict';
    const {
        bump, addCreature, balance, Cards, cleanGiftName, clone, COLORS, colorsFor, EGG_SHAPES, eggSpec, eggTier, ensureDevice, ensureSeed, fail, formsOf,
        GIFT_KEY, grant, growOf, growth, has, hasColors, hash, homeOf, inHome, isAdult, isBirdSp, isBugSp, isDay, isFishSp, isObject, isOwlSp, isPaintSp, isReptileSp, isSuperEgg,
        isLegendSp, isSuperSp, kindOf, LEGEND_CHANCE, LIVE_SUPER, maxDay, minDay, newCreature, num, OWL_FORMS, parse, phaseNames, phaseOf, pickWeighted, rand, rankOf, READY_IDS,
        SPECIES, SPECIES_IDS, spend, started, SUPER_SHAPES, WARM_ITEM, WARM_START, devDone, freeHome, placeFor, hasWings, presetPose, oboryOf, sbHidden, tierOn, traitsOf
    } = ctl;
    // --- Balíček karet (docs/SOVICKA.md oddíl 32): 5 karet tvorů rubem nahoru, hráč si jednu vybere a dostane vejce toho tvora ---
    // Za ligovou sezónu s Mistrem (liga|RRRR-MM), plné mistrovství tématu (mistr|téma), 365 dní série Kvízu dne (serie|365) a Dnešních
    // otázek (dnes-serie|365) a občas ze Zlaté truhly (zlata|n…). Neotevřené balíčky čekají ve stavu (state.bal: klíč → { d, c, o, p }),
    // otevřít jdou v Hnízdě. Karty (druhy) se losují ze semínka a klíče při udělení a uloží se, takže se nedají přelosovat; každý klíč jen
    // jednou (bal se nikdy nezkracuje jako odměny g). Vybraný tvor: vejce s daným druhem do volného hnízda (s 2 dečkami na zahřátí),
    // jinak do skladu, kde nikdy nevychladne a neroste, dokud pro něj hráč neudělá místo (c.bal = 1, i nad limit skladu).
    const PACK_SIZE = 5;
    const PACK_ODDS = [['bezne', 0.6], ['vzacne', 0.32], ['super', 0.08]];
    const PACK_TIERS = ['bezne', 'vzacne', 'super'];
    const PACK_KINDS = {
        liga: 'Za Mistra v ligové sezóně',
        mistr: 'Za plné mistrovství tématu',
        serie: 'Za 365 dní Kvízu dne',
        'dnes-serie': 'Za 365 dní Dnešních otázek',
        zlata: 'Ze Zlaté truhly'
    };
    // Názvy balíčků podle barvy obalu (hn-pack-tint-<důvod> v src/input.css, nest-pack.js), ne podle místa, kde se dají získat;
    // odkud balíček je (PACK_KINDS, PACK_ORIGIN), ukazuje jen podtitul. Stejné názvy na Burze a Od Mudrlanta (nest-balicky.js PACK_TYPE_NAMES).
    const PACK_NAMES = {
        liga: 'Vínový balíček',
        mistr: 'Zelený balíček',
        serie: 'Červený balíček',
        'dnes-serie': 'Modrý balíček',
        zlata: 'Zlatý balíček'
    };
    // Série 365 dní: balíček s jistým super vzácným tvorem; ostatní aspoň jeden vzácný
    const PACK_MIN = { serie: 'super', 'dnes-serie': 'super' };
    // Nižší balíčky za ligovou sezónu (18. 12. 2026): za Platinu a Diamant (vrchol skončené sezóny) balíček s menší šancí na vzácné
    // tvory. Klíč liga|RRRR-MM-platina a liga|RRRR-MM-diamant (druh balíčku zůstává liga, takže karty z nich server bere jako dosud);
    // vzhled (look) dává vlastní barvu obalu, název, podtitul a šance. Za Mistra zůstává Vínový balíček (PACK_ODDS, aspoň jeden vzácný).
    const LEAGUE_PACKS = {
        platina: { name: 'Stříbrný balíček', from: 'Za Platinu v ligové sezóně', odds: [['bezne', 0.8], ['vzacne', 0.18], ['super', 0.02]], min: 'bezne' },
        diamant: { name: 'Tyrkysový balíček', from: 'Za Diamant v ligové sezóně', odds: [['bezne', 0.7], ['vzacne', 0.26], ['super', 0.04]], min: 'vzacne' },
        // Čistý den (docs/sovicka/77-cisty-den.md): do schématu 95 za 7 čistých dnů v řadě, šance jako Stříbrný za Platinu; klíč
        // liga|cisty-RRRR-MM-DD (už udělené balíčky zůstávají, nové se od bloku 96 nedávají)
        cisty: { name: 'Blankytný balíček', from: 'Za 7 čistých dnů v řadě', odds: [['bezne', 0.8], ['vzacne', 0.18], ['super', 0.02]], min: 'bezne' },
        // Balíčky dne za Čistý den (blok 96, klíč liga|cisty-RRRR-MM-DD-<druh>): Pískový občas (jen běžní tvorové, egg: false = karty jdou
        // jen do Sbírky karet, vejce z nich není: přání hráče 22. 12. 2026), milníky série 60, 120 a 360 čistých dnů v řadě stupňované
        // jako Tyrkysový za Diamant, Vínový za Mistra a Červený za 365 dní Kvízu dne (jistý super vzácný tvor). Vejce z milníkových
        // balíčků (egg) je otázka pro hráče (docs/sovicka/77-cisty-den.md), doporučeno ano; změní se tady.
        cistyk: { name: 'Pískový balíček', from: 'Za čistý den', odds: [['bezne', 1]], min: 'bezne', egg: false },
        cisty60: { name: 'Bronzový balíček', from: 'Za 60 čistých dnů v řadě', odds: [['bezne', 0.7], ['vzacne', 0.26], ['super', 0.04]], min: 'vzacne', egg: true },
        cisty120: { name: 'Ametystový balíček', from: 'Za 120 čistých dnů v řadě', odds: [['bezne', 0.6], ['vzacne', 0.32], ['super', 0.08]], min: 'vzacne', egg: true },
        cisty360: { name: 'Duhový balíček', from: 'Za 360 čistých dnů v řadě', odds: [['bezne', 0.6], ['vzacne', 0.32], ['super', 0.08]], min: 'super', egg: true }
    };
    // Balíčky za výhry v Karetním duelu (docs/sovicka/114-odmeny-za-duel.md): za 7 výher v týdnu jen karty se stejnými šancemi jako
    // Pískový, za 75 výher ve čtvrtletí i vejce se šancemi jako Tyrkysový za Diamant. Klíč liga|duel-<pondělí> a liga|duel-RRRR-q1 až
    // q4 (druh zůstává liga, takže karty z nich server bere jako dosud). Mudrlant je na Burze ani v dárku nenabízí, proto nejsou
    // v LEAGUE_PACKS: z té se skládá seznam balíčků, který zná i server (nest-balicky.js PACK_TYPES)
    const DUEL_PACKS = {
        duel: { name: 'Olivový balíček', from: 'Za 7 výher v duelu za týden', odds: LEAGUE_PACKS.cistyk.odds, min: 'bezne', egg: false },
        duelq: { name: 'Korálový balíček', from: 'Za 75 výher v duelu za čtvrtletí', odds: LEAGUE_PACKS.diamant.odds, min: LEAGUE_PACKS.diamant.min, egg: true }
    };
    const DUEL_PACK_ID = /^duel-\d{4}-((0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])|q[1-4])$/;
    const lookInfo = (look) => LEAGUE_PACKS[look] || DUEL_PACKS[look] || null;
    const LEAGUE_PACK_ID = /^\d{4}-(0[1-9]|1[0-2])-(platina|diamant)$/;
    const CLEAN_PACK_ID = /^cisty-\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(-(karty|m60|m120|m360))?$/;
    // Druh balíčku dne Čistého dne (server clean_days.pk) → vzhled v LEAGUE_PACKS
    const CLEAN_PACK_LOOK = { karty: 'cistyk', m60: 'cisty60', m120: 'cisty120', m360: 'cisty360' };
    // Balíček od Mudrlanta s vlastním vzhledem (schéma 104, nest-balicky.js): liga|dar-<id dárku>-<pořadí><písmeno> a
    // liga|trh-<id nabídky>-<pořadí><písmeno>. Druh zůstává liga (karty z něj server bere jako dosud), písmeno říká vzhled z LEAGUE_PACKS.
    const GIVEN_PACK_ID = /^(dar|trh)-[0-9a-f]{32}-[0-9]([a-z])$/;
    const GIVEN_PACK_LETTER = { platina: 'p', diamant: 'd', cisty: 'c', cistyk: 'k', cisty60: 'b', cisty120: 'a', cisty360: 'h' };
    const givenLook = (letter) => Object.keys(GIVEN_PACK_LETTER).find(look => GIVEN_PACK_LETTER[look] === letter) || '';
    // Vzhled balíčku podle klíče: platina, diamant, cisty a balíčky dne Čistého dne, jinak druh (liga, mistr…)
    const packLook = (key) => {
        const [kind, id = ''] = String(key).split('|');
        const given = kind === 'liga' ? GIVEN_PACK_ID.exec(id) : null;
        if (given) return givenLook(given[2]) || kind;
        const c = kind === 'liga' ? CLEAN_PACK_ID.exec(id) : null;
        if (c) return c[4] ? CLEAN_PACK_LOOK[c[4]] : 'cisty';
        const duel = kind === 'liga' ? DUEL_PACK_ID.exec(id) : null;
        if (duel) return duel[1].startsWith('q') ? 'duelq' : 'duel';
        const m = kind === 'liga' ? LEAGUE_PACK_ID.exec(id) : null;
        return m ? m[2] : kind;
    };
    // Dá balíček vejce (výběr jedné karty)? Jen balíčky s egg: false (Pískový za Čistý den) dávají jen karty do Sbírky karet
    const packEggs = (key) => { const lower = lookInfo(packLook(key)); return !(lower && lower.egg === false); };
    // Zlatá truhla: když by jinak nedala nic, s touto šancí balíček (asi 5 % všech zlatých truhel)
    const CHEST_PACK = 0.1;
    const PACK_MAX = 200;
    const PACK_ONCE = ['mistr', 'serie', 'dnes-serie'];
    const PKEY = /^(liga|mistr|serie|dnes-serie|zlata)\|[a-z0-9-]{1,40}$/;
    const packKind = (key) => String(key).split('|')[0];
    // Druhy, které můžou padnout: hotové obrázky; super jen celoroční (ne sváteční), legendární jen s LEGEND_CHANCE
    const packPool = (tier, legend = false) => (tier === 'super'
        ? LIVE_SUPER.filter(id => !EGG_SHAPES[id].season && Boolean(EGG_SHAPES[id].legend) === legend).map(id => EGG_SHAPES[id].sp).filter(sp => READY_IDS.includes(sp))
        : READY_IDS.filter(sp => SPECIES[sp].tier === tier && !isSuperSp(sp)));
    // p = balíček: druh, který byl v den balíčku ještě vzácný, je v něm vzácný dál a bezobratlý v balíčku bez značky b (získaném, dokud byl super vzácný) je dál super, i s vejcem
    const packTier = (sp, p = null) => (SPECIES[sp] ? (SPECIES[sp].tier === 'super' || (p && isBugSp(sp) && !p.b) ? 'super' : tierOn(sp, p && p.d) === 'bezne' ? 'bezne' : 'vzacne') : 'bezne');
    // Pět různých druhů: vzácnost losem (PACK_ODDS), u super tvora přednost těm, které hráč ještě nemá; pojistka PACK_MIN
    const packCards = (state, seed, key) => {
        const had = new Set(Object.values(state.c).map(c => c.sp || (isSuperEgg(c.eg) ? EGG_SHAPES[c.eg.s].sp : '')));
        const lower = lookInfo(packLook(key));
        const tiers = Array.from({ length: PACK_SIZE }, (_, k) => pickWeighted(lower ? lower.odds : PACK_ODDS, rand(seed, `${key}|balicek|${k}`)));
        const min = lower ? lower.min : PACK_MIN[packKind(key)] || 'vzacne';
        if (!tiers.some(t => PACK_TIERS.indexOf(t) >= PACK_TIERS.indexOf(min))) tiers[hash(`${seed}|${key}|pojistka`) % PACK_SIZE] = min;
        const cards = [];
        tiers.forEach((tier, k) => {
            const legend = tier === 'super' && rand(seed, `${key}|balicek|${k}|legenda`) < LEGEND_CHANCE;
            const all = packPool(tier, legend).length ? packPool(tier, legend) : packPool(tier);
            const free = all.filter(sp => !cards.includes(sp));
            const fresh = tier === 'super' ? free.filter(sp => !had.has(sp)) : [];
            const pool = fresh.length ? fresh : free.length ? free : all;
            cards.push(pool[hash(`${seed}|${key}|balicek|${k}|druh`) % pool.length]);
        });
        return cards;
    };
    const cleanPacks = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        const list = Object.entries(raw).filter(([key, p]) => PKEY.test(key) && isObject(p) && isDay(p.d) && Array.isArray(p.c) && p.c.length === PACK_SIZE && p.c.every(sp => SPECIES_IDS.includes(sp)));
        // Přes strop odcházejí nejstarší otevřené. Balíček za mistrovství tématu a za 365 dní série zůstane (jednou za život, jinak by
        // přišel znovu)
        const keep = ([key, p]) => (PACK_ONCE.includes(packKind(key)) && !packOrigin(key) ? 0 : p.o ? 2 : 1);
        for (const [key, p] of list.sort((a, b) => keep(a) - keep(b) || (a[1].d < b[1].d ? 1 : -1)).slice(0, PACK_MAX)) {
            const pack = { d: p.d, c: p.c.slice() };
            // x = luxusní karty v balíčku (pořadí karty → luxusní styl, oddíl 24); los při udělení, uloží se
            const x = {};
            if (isObject(p.x)) for (const [k, style] of Object.entries(p.x)) if (/^[0-4]$/.test(k) && Cards.isCardStyle(style) && Cards.tierOf(style) === 'luxus') x[k] = style;
            if (Object.keys(x).length) pack.x = x;
            if (p.b === 1) pack.b = 1;
            if (isDay(p.o) && Number.isInteger(p.p) && p.p >= 0 && p.p < PACK_SIZE) { pack.o = p.o; pack.p = p.p; }
            out[key] = pack;
        }
        return out;
    };
    // Sloučení: klíče z obou zařízení; otevřený vyhrává nad neotevřeným, dva otevřené = dřívější (pak menší volba), jinak stejně všude
    const mergePacks = (a, b) => {
        const out = {};
        for (const key of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
            const list = [a && a[key], b && b[key]].filter(Boolean).sort((x, y) => (Boolean(y.o) - Boolean(x.o)) || (x.o && y.o && (x.o < y.o ? -1 : x.o > y.o ? 1 : x.p - y.p)) || (JSON.stringify(x) < JSON.stringify(y) ? -1 : 1));
            out[key] = clone(list[0]);
        }
        return out;
    };
    const packId = (seed, key) => `k-${hash(`${seed}|bal|${key}`).toString(36)}`;
    const hasPack = (state, key) => Boolean(state.bal && has(state.bal, key));
    // Zapíše nový balíček (jen jednou na klíč); vrací true, když přibyl
    const addPack = (state, seed, key, today) => {
        if (!PKEY.test(key) || hasPack(state, key)) return false;
        state.bal = state.bal || {};
        state.bal[key] = { d: today, c: packCards(state, seed, key) };
        // Výjimečná luxusní karta (oddíl 24): každá karta s šancí Cards.LUX_PACK, ze semínka a klíče balíčku (od 8. 12. 2026 je 0)
        const x = {};
        for (let k = 0; k < PACK_SIZE; k++) { const style = Cards.packLux(seed, key, k); if (style) x[k] = style; }
        if (Object.keys(x).length) state.bal[key].x = x;
        // b = bezobratlý padl už jako vzácný (packTier)
        if (state.bal[key].c.some(isBugSp)) state.bal[key].b = 1;
        return true;
    };
    const pendingPacks = (state) => Object.keys(state.bal || {}).filter(key => !state.bal[key].o).sort((a, b) => (state.bal[a].d < state.bal[b].d ? -1 : state.bal[a].d > state.bal[b].d ? 1 : a < b ? -1 : 1));
    // Balíček za ligovou sezónu nebo mistrovství tématu (app.js); kind 'liga' (id = RRRR-MM za Mistra, RRRR-MM-platina a RRRR-MM-diamant
    // za Platinu a Diamant) nebo 'mistr' (id = téma).
    // Jen s rozehraným Hnízdem (jinak app.js zkusí znovu později, podmínka trvá). Vrací { state, pack: klíč | '' }.
    const packReward = (input, ctx = {}) => {
        const today = ctx.today;
        const id = String(ctx.id || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
        const kind = ['liga', 'mistr'].includes(ctx.kind) ? ctx.kind : '';
        if (!isDay(today) || !kind || !id || !started(input)) return { state: input, pack: '' };
        const key = `${kind}|${id}`;
        if (hasPack(input, key)) return { state: input, pack: '' };
        const state = clone(input);
        const seed = ctx.seed || ensureSeed(state);
        return addPack(state, seed, key, today) ? { state, pack: key } : { state: input, pack: '' };
    };
    // Balíček od Mudrlanta (nest-balicky.js, blok 67): koupený na Burze (<typ>|burza-…, i z balíčku věcí z Burzy, blok 68) či z dárku
    // (<typ>|dar-…) má původ (origin) a podtitul podle něj, typ dává barvu obalu, název a pojistku.
    // title: název podle barvy (PACK_NAMES), from: odkud balíček je (podtitul v okně balíčku a v oslavě)
    const PACK_ORIGIN = { burza: 'Z Burzy', dar: 'Dárek od Mudrlanta' };
    // Odkud balíček je: 'burza' (koupený, i v balíčku z Burzy), 'dar' (od Mudrlanta v dárku), jinak '' (odměna ve hře)
    const packOrigin = (key) => {
        const id = String(key || '').split('|')[1] || '';
        const given = GIVEN_PACK_ID.exec(id);
        if (given) return given[1] === 'trh' ? 'burza' : 'dar';
        return /^burza-[0-9a-f]{32}(-[0-9])?$/.test(id) ? 'burza' : /^dar-[0-9a-f]{32}-[0-9]$/.test(id) ? 'dar' : '';
    };
    const packView = (state, key) => {
        const p = state.bal && state.bal[key];
        if (!p) return null;
        const kind = packKind(key);
        const id = key.split('|')[1] || '';
        const origin = packOrigin(key);
        const topic = kind === 'mistr' && !origin ? id : '';
        // look: barva obalu (nest-pack.js tint), u nižších ligových balíčků platina či diamant, jinak druh
        const look = packLook(key);
        const lower = lookInfo(look);
        return {
            key, kind, look, topic, origin, title: lower ? lower.name : PACK_NAMES[kind] || 'Balíček karet', from: PACK_ORIGIN[origin] || (lower ? lower.from : PACK_KINDS[kind]) || '', got: p.d, opened: Boolean(p.o),
            // egg: false = jen karty do Sbírky karet, vejce z balíčku není (pick pak nic neznamená)
            egg: packEggs(key), pick: p.o && packEggs(key) ? p.p : -1,
            cards: p.c.map((sp, k) => ({ sp, lux: (p.x && p.x[k]) || '', tier: packTier(sp, p), name: SPECIES[sp].name, short: SPECIES[sp].short, legend: isLegendSp(sp) }))
        };
    };
    // Vejce vybraného tvora: super tvor ze svého (celoročního) vejce, ostatní z vejce své vzácnosti s druhem napevno
    const packEgg = (seed, id, sp, p = null) => {
        const tier = packTier(sp, p);
        if (tier === 'super') {
            const shape = SUPER_SHAPES.find(s => EGG_SHAPES[s].sp === sp && !EGG_SHAPES[s].season) || SUPER_SHAPES.find(s => EGG_SHAPES[s].sp === sp);
            return { s: shape, c: 'kremova' };
        }
        return eggSpec(seed, id, tier);
    };
    // Otevření: hráč vybral kartu pick (0–4). Vrací { state, ok, id, place ('nest' | další hnízdo | 'sklad'), sp }.
    // Balíček bez vejce (packEggs = false): jen všech 5 karet do Sbírky karet, pick se nepoužije: { state, ok, id: '', place: '', sp: '',
    // egg: false, cards }
    const openPack = (input, key, pick, today, now = Date.now()) => {
        const p = input.bal && input.bal[key];
        if (!p || !isDay(today)) return fail(input, 'Balíček tu není.');
        if (p.o) return fail(input, 'Balíček už je otevřený.');
        if (!packEggs(key)) {
            const state = clone(input);
            ensureSeed(state);
            ensureDevice(state);
            state.bal[key] = { ...p, o: today, p: 0 };
            fillCollection(state);
            return { state, ok: true, id: '', place: '', sp: '', lux: '', egg: false, cards: PACK_SIZE };
        }
        if (!Number.isInteger(pick) || pick < 0 || pick >= PACK_SIZE) return fail(input, 'Vyber jednu kartu.');
        const state = clone(input);
        const seed = ensureSeed(state);
        ensureDevice(state);
        const id = packId(seed, key);
        const sp = p.c[pick];
        const c = newCreature(packEgg(seed, id, sp, p), today, 'sklad', now);
        c.sp = sp;
        c.bal = 1;
        if (!addCreature(state, id, c)) return fail(input, 'Balíček už je otevřený.');
        // Vejce jde přednostně do volného domova (docs/sovicka/72-specialni-domovy.md), jinak do volného hnízda, jinak do skladu
        const free = placeFor(state, c);
        if (free) { c.w = free; c.st = ''; grant(state, `bal|${key}`, today, { i: { [WARM_ITEM]: WARM_START } }); }
        state.start = state.start || today;
        state.bal[key] = { ...p, o: today, p: pick };
        // Všech 5 karet jde do Sbírky karet (oddíl 32)
        fillCollection(state);
        return { state, ok: true, id, place: free || 'sklad', sp, lux: (p.x && p.x[pick]) || '', egg: true, cards: PACK_SIZE };
    };
    // Tvor z balíčku, který čeká ve skladu, ještě nevychladne: c.bal (i u starších záznamů, které vznikly z balíčku)
    const fromPack = (c) => Boolean(c && c.bal);

    // --- Sbírka karet (oddíl 32, přání hráče 6. 12. 2026): otevřený balíček dá všech 5 karet do sbírky jako hotové karty dospělé
    // podoby druhu (bez živého tvora); vejce si hráč dál vybírá jako dosud. state.sb: klíč `<klíč balíčku>#<pořadí karty>` →
    // { sp druh, s styl, c forma sovy (jen když není Původní), d den otevření }. Styl losuje Cards.packCardRoll (šance podle vzácnosti
    // tvora jako u běžných karet, bez pojistky; luxusní karta balíčku bal.x je ve sbírce rovnou luxusní). Forma: sova s barevnými
    // formami podle skutečné četnosti (OWL_FORMS, bez vymyšlené Měsíční), ostatní druhy v původní barvě. Karty se uloží (nezmění je
    // pozdější změna tabulek); balíčky otevřené před sbírkou se doplní zpětně při usazení stejným losem. Sloučení: klíče z obou zařízení,
    // stejný klíč = dřívější den, pak menší zápis (ze semínka je stejný). Strop karet z balíčků je jako u balíčků (PACK_MAX × PACK_SIZE).
    // Koupené a vyměněné karty se do něj nepočítají (oddíl 109), mají jen vysokou pojistku SB_OWN_MAX, ať se postup vejde do účtu.
    // Oddíl 34 (verze 2): karta koupená na burze má klíč burza|<id nabídky> (barva tvora a póza karty jdou s ní). Oddíl 33b: karta
    // z výměny s kamarádem má klíč vymk|<id výměny>#0 (z: 1 = z výměny, od = od koho, o = póza karty, jak ji kamarád měl; barva c
    // jak ji měl tvor, viz tradeColorOk)
    const SB_KEY = /^((liga|mistr|serie|dnes-serie|zlata)\|[a-z0-9-]{1,40}#[0-4]|burza\|[0-9a-f-]{36}|vymk\|[a-z0-9-]{8,64}#0)$/;
    const SB_MAX = PACK_MAX * PACK_SIZE;
    const SB_OWN_MAX = 2000;
    const sbOwn = (key) => /^(burza|vymk)\|/.test(key);
    const sbForm = (seed, key, k, sp) => (OWL_FORMS[sp] && !isPaintSp(sp) ? pickWeighted(Object.entries(OWL_FORMS[sp]), rand(seed, `${key}|sbirka|${k}|forma`)) : 'puvodni');
    // Karty otevřeného balíčku p: [[klíč, záznam]]
    const packCollection = (seed, key, p) => (p && p.o ? p.c.map((sp, k) => {
        const c = sbForm(seed, key, k, sp);
        const roll = Cards.packCardRoll(seed, key, k, Cards.classOf(packTier(sp, p), COLORS[c].tier), (p.x && p.x[k]) || '');
        return [`${key}#${k}`, { sp, s: roll.s, ...(c !== 'puvodni' ? { c } : {}), d: p.o }];
    }) : []);
    const cleanCollection = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        const list = Object.entries(raw).filter(([key, e]) => SB_KEY.test(key) && isObject(e) && SPECIES_IDS.includes(e.sp) && Cards.isCardStyle(e.s) && isDay(e.d));
        list.sort((a, b) => (a[1].d < b[1].d ? 1 : a[1].d > b[1].d ? -1 : a[0] < b[0] ? -1 : 1));
        for (const [key, e] of [...list.filter(([key]) => !sbOwn(key)).slice(0, SB_MAX), ...list.filter(([key]) => sbOwn(key)).slice(0, SB_OWN_MAX)]) {
            // Karta z burzy (burza|<id>) nese barvu tvora a pózu karty prodávajícího; karta z výměny (vymk|<id>#0, z: 1) navíc od koho
            const fromMarket = key.startsWith('burza|');
            const z = e.z === 1 && key.startsWith('vymk|');
            const c = (formsOf(e.sp).includes(e.c) && !isPaintSp(e.sp)) || (fromMarket && e.c !== 'puvodni' && colorsFor(e.sp).includes(e.c)) || (z && tradeColorOk(e.sp, e.c)) ? e.c : '';
            const od = z ? cleanGiftName(e.od) : '';
            const o = fromMarket || z ? Cards.cleanPose(e.o) : null;
            out[key] = { sp: e.sp, s: e.s, ...(c ? { c } : {}), ...(o && Object.keys(o).length ? { o } : {}), d: e.d, ...(z ? { z: 1 } : {}), ...(od ? { od } : {}) };
        }
        return out;
    };
    // Barva karty z výměny (karta tvora nese barvu tvora): jen barva, kterou druh opravdu může mít
    const tradeColorOk = (sp, c) => Boolean(c) && c !== 'puvodni' && hasColors(sp) && has(COLORS, c)
        && (isOwlSp(sp) && !isPaintSp(sp) ? formsOf(sp).includes(c) || COLORS[c].tier === 'trpytiva' : COLORS[c].tier !== 'forma');
    const mergeCollection = (a, b) => {
        const out = {};
        for (const key of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
            const list = [a && a[key], b && b[key]].filter(Boolean).sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : JSON.stringify(x) < JSON.stringify(y) ? -1 : 1));
            out[key] = clone(list[0]);
        }
        return cleanCollection(out);
    };
    // Doplní karty všech otevřených balíčků, které ve sbírce ještě nejsou (i zpětně); vrací, kolik jich přibylo
    const fillCollection = (state) => {
        if (!state.bal || !Object.values(state.bal).some(p => p.o)) return 0;
        const seed = ensureSeed(state);
        let n = 0;
        for (const [key, p] of Object.entries(state.bal)) {
            for (const [k, e] of packCollection(seed, key, p)) {
                if (state.sb && has(state.sb, k)) continue;
                state.sb = state.sb || {};
                state.sb[k] = e;
                n++;
            }
        }
        if (n) state.sb = cleanCollection(state.sb);
        return n;
    };
    // Karty ve sbírce od nejvzácnějšího stylu, pak od nejvzácnějšího druhu, pak podle druhu a stylu:
    // [{ key, sp, s, t (vzácnost stylu), c (forma), d }]
    const SB_SP_TIER = { super: 2, vzacne: 1 };
    // Vzácnost tvora na kartě ve sbírce: karta z doby, kdy byl bezobratlý super vzácný, a karta z balíčku z té doby zůstanou super
    const sbTier = (state, key, e) => {
        const p = (state.bal && state.bal[key.split('#')[0]]) || null;
        const tiers = [tierOn(e.sp, e.d), packTier(e.sp, p)];
        return ['super', 'vzacne'].find(t => tiers.includes(t)) || 'bezne';
    };
    // Karty ze sbírky na burze (oddíl 34, state.sbb): v úschově nebo prodané ve sbírce nejsou, vrácené ano
    const cleanSbb = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const [key, e] of Object.entries(raw).slice(0, SB_MAX + SB_OWN_MAX + 200)) {
            if (!SB_KEY.test(key) || !isObject(e) || typeof e.k !== 'string' || !GIFT_KEY.test(e.k) || !isDay(e.d)) continue;
            out[key] = { k: e.k, d: e.d, ...(isDay(e.z) ? { z: e.z } : isDay(e.p) ? { p: e.p } : {}) };
        }
        return out;
    };
    const mergeSbb = (a, b) => {
        const out = {};
        for (const key of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
            const list = [a && a[key], b && b[key]].filter(Boolean);
            // Tentýž den: karta stažená a hned znovu vystavená (nebo prodaná) zůstane schovaná, stažený záznam ji neukáže
            const back = (e) => (e.z ? 1 : 0);
            const later = list.sort((x, y) => (x.d < y.d ? 1 : x.d > y.d ? -1 : back(x) - back(y) || (x.p ? 0 : 1) - (y.p ? 0 : 1) || (x.k < y.k ? -1 : 1)))[0];
            const same = list.filter(e => e.k === later.k);
            const z = maxDay(...same.map(e => e.z));
            const p = maxDay(...same.map(e => e.p));
            out[key] = { k: later.k, d: minDay(...same.map(e => e.d)), ...(z ? { z } : p ? { p } : {}) };
        }
        return cleanSbb(out);
    };
    const collectionList = (state) => Object.entries(state.sb || {}).filter(([key, e]) => SPECIES[e.sp] && Cards.isCardStyle(e.s) && !sbHidden(state, key))
        .map(([key, e]) => ({ key, sp: e.sp, s: e.s, t: Cards.tierOf(e.s), c: e.c || 'puvodni', d: e.d, r: SB_SP_TIER[sbTier(state, key, e)] || 0 }))
        .sort((a, b) => (Cards.tierIndex(b.t) - Cards.tierIndex(a.t)) || (b.r - a.r)
            || (SPECIES_IDS.indexOf(a.sp) - SPECIES_IDS.indexOf(b.sp)) || (Cards.styleNo(a.s) - Cards.styleNo(b.s)) || (a.key < b.key ? -1 : 1));

    // --- Oddíl 35: pořadí karet v albu a vlastní alba (přání hráče 6. 12. 2026, docs/SOVICKA.md oddíl 35) ---
    // Hráč si karty v albu přeskládá přetažením a může si založit vlastní alba s názvem a barvou kůže. Vlastní album je jen výběr
    // (odkazy na karty), karta se nekopíruje a může být ve více albech. state.ab = {
    //   o: { tvorove | sbirka: { k: [klíče karet v pořadí], t: čas úpravy } }   vlastní pořadí vestavěných alb (prázdné k = automaticky),
    //   v: { <id alba>: { n název, c barva kůže, k: [klíče karet], t čas úpravy, z čas založení } },
    //   x: { <id alba>: čas smazání } }   náhrobky smazaných alb, ať se po sloučení zařízení nevrátí.
    // Klíč karty: t:<id tvora> (karta tvora), t:<id tvora>:<e|f1–f4> (karta vejce či fáze, oddíl 30), b:<klíč sbírky> (Sbírka karet).
    // Sloučení zařízení: pořadí i každé album podle novější úpravy, smazání vyhrává nad starší úpravou. Karty, které už nejsou
    // (tvor předaný, karta ze sbírky ořezaná), se při zobrazení vynechají a při další úpravě alba zmizí ze stavu.
    const ALBUM_CARD_KEY = /^(t:[a-z0-9-]{1,40}(:(e|f[1-4]))?|b:((liga|mistr|serie|dnes-serie|zlata)\|[a-z0-9-]{1,40}#[0-4]|burza\|[0-9a-f-]{36}|vymk\|[a-z0-9-]{8,64}#0))$/;
    const ALBUM_ID = /^a[a-z0-9]{3,23}$/;
    const ALBUM_TABS = ['tvorove', 'sbirka'];
    const ALBUM_MAX = 10;
    const ALBUM_CARDS = 300;
    // Klíčů v datech smí být víc: karty tvorů ve Vzpomínkách a karty v úschově jsou skryté a do limitu 300 se nepočítají (oddíl 109)
    const ALBUM_KEYS = 900;
    const ALBUM_ORDER_MAX = 3000;
    const ALBUM_NAME_MAX = 24;
    const ALBUM_TOMBS = 60;
    // Barvy kůže desek (src/input.css .hn-book-<barva>); první je výchozí
    const ALBUM_COLORS = { zelena: 'Lahvově zelená', vinova: 'Vínová', modra: 'Půlnoční modrá', hneda: 'Oříšková', medova: 'Medová', svestkova: 'Švestková' };
    const ALBUM_COLOR_IDS = Object.keys(ALBUM_COLORS);
    // Barva vestavěných alb
    const ALBUM_BUILTIN_COLOR = { tvorove: 'zelena', sbirka: 'vinova' };
    const cleanAlbumName = (text) => (typeof text === 'string' ? text.replace(/[^\p{L}\p{N} .,'!?&()-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, ALBUM_NAME_MAX).trim() : '');
    const cleanAlbumKeys = (raw, max) => {
        if (!Array.isArray(raw)) return [];
        const seen = new Set();
        for (const key of raw.slice(0, max * 2)) {
            if (typeof key !== 'string' || !ALBUM_CARD_KEY.test(key) || seen.has(key)) continue;
            seen.add(key);
            if (seen.size >= max) break;
        }
        return [...seen];
    };
    const cleanAlbums = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        const o = {};
        if (isObject(raw.o)) for (const tab of ALBUM_TABS) {
            const e = raw.o[tab];
            if (isObject(e) && num(e.t, 1e13)) o[tab] = { k: cleanAlbumKeys(e.k, ALBUM_ORDER_MAX), t: num(e.t, 1e13) };
        }
        const x = {};
        if (isObject(raw.x)) {
            Object.entries(raw.x).filter(([id, t]) => ALBUM_ID.test(id) && num(t, 1e13)).sort((p, q) => q[1] - p[1]).slice(0, ALBUM_TOMBS).forEach(([id, t]) => { x[id] = num(t, 1e13); });
        }
        const v = {};
        if (isObject(raw.v)) {
            const list = Object.entries(raw.v).filter(([id, a]) => ALBUM_ID.test(id) && isObject(a) && cleanAlbumName(a.n) && num(a.t, 1e13) && !(x[id] >= num(a.t, 1e13)));
            list.sort((p, q) => ((num(p[1].z, 1e13) || num(p[1].t, 1e13)) - (num(q[1].z, 1e13) || num(q[1].t, 1e13))) || (p[0] < q[0] ? -1 : 1));
            for (const [id, a] of list.slice(0, ALBUM_MAX)) {
                v[id] = { n: cleanAlbumName(a.n), c: ALBUM_COLOR_IDS.includes(a.c) ? a.c : ALBUM_COLOR_IDS[0], k: cleanAlbumKeys(a.k, ALBUM_KEYS), t: num(a.t, 1e13), z: num(a.z, 1e13) || num(a.t, 1e13) };
            }
        }
        if (Object.keys(o).length) out.o = o;
        if (Object.keys(v).length) out.v = v;
        if (Object.keys(x).length) out.x = x;
        return out;
    };
    const mergeAlbums = (a, b) => {
        const A = a || {};
        const B = b || {};
        const out = { o: {}, v: {}, x: { ...(B.x || {}) } };
        for (const [id, t] of Object.entries(A.x || {})) out.x[id] = Math.max(out.x[id] || 0, t);
        for (const tab of ALBUM_TABS) {
            const p = A.o && A.o[tab];
            const q = B.o && B.o[tab];
            const win = p && q ? (q.t > p.t || (q.t === p.t && JSON.stringify(q) > JSON.stringify(p)) ? q : p) : p || q;
            if (win) out.o[tab] = clone(win);
        }
        for (const id of new Set([...Object.keys(A.v || {}), ...Object.keys(B.v || {})])) {
            const p = A.v && A.v[id];
            const q = B.v && B.v[id];
            const win = p && q ? (q.t > p.t || (q.t === p.t && JSON.stringify(q) > JSON.stringify(p)) ? q : p) : p || q;
            if (!(out.x[id] >= win.t)) out.v[id] = clone(win);
        }
        return cleanAlbums(out);
    };
    // Vlastní alba v pořadí záložek (podle založení): [{ id, n, c, k, t, z }]
    const customAlbums = (state) => Object.entries((state.ab && state.ab.v) || {}).map(([id, a]) => ({ id, ...a })).sort((p, q) => (p.z - q.z) || (p.id < q.id ? -1 : 1));
    const isCustomAlbum = (state, id) => Boolean(state.ab && state.ab.v && has(state.ab.v, id));
    // Klíč karty v albu podle místa karty: tvor (id, ck) nebo Sbírka karet (sb)
    const albumCardKey = (item) => (item && item.sb ? `b:${item.sb}` : item && item.id ? `t:${item.id}${item.ck ? `:${item.ck}` : ''}` : '');
    // Existuje karta ještě? (tvor ve stavu, záznam ve sbírce)
    const albumKeyLive = (state, key) => (key.startsWith('b:') ? Boolean(state.sb && has(state.sb, key.slice(2))) : Boolean(state.c[key.split(':')[1]]));
    // Karta tvora, který je ve Vzpomínkách (vypuštěný, odletěný, předaný): v albech se neukazuje, klíč se ale nemaže (vrátí-li se tvor
    // z výměny, karta je zpátky na svém místě)
    const albumKeyMemory = (state, key) => key.startsWith('t:') && Boolean(state.c[key.split(':')[1]]) && state.c[key.split(':')[1]].w === 'memory';
    // Skrytá karta: tvor ve Vzpomínkách, nebo karta ze Sbírky karet v úschově výměny či na Burze
    const albumKeyHidden = (state, key) => albumKeyMemory(state, key) || (key.startsWith('b:') && sbHidden(state, key.slice(2)));
    // Nové pořadí (list) viditelných karet a k němu skryté karty z dosavadního pořadí old: každá zůstane za kartou, za kterou byla (první na
    // začátku), takže se tvor po návratu objeví na svém místě
    const withHidden = (state, old, list) => {
        const out = [...list];
        let before = '';
        for (const key of old) {
            if (!list.includes(key) && albumKeyLive(state, key) && albumKeyHidden(state, key)) { out.splice(before ? out.indexOf(before) + 1 : 0, 0, key); before = key; } else if (out.includes(key)) before = key;
        }
        return out;
    };
    const ownerOf = (key) => (key.startsWith('t:') ? key.split(':')[1] : '');
    // Pořadí karet: uložené pořadí (bez karet, které už nejsou), nové karty za poslední kartu téhož tvora (řada vývoje zůstane
    // pohromadě), jinak na konec v automatickém pořadí. defaults = klíče v automatickém pořadí. Prázdné uložené pořadí = automaticky.
    const arrange = (defaults, saved) => {
        if (!saved || !saved.length) return [...defaults];
        const live = new Set(defaults);
        const out = saved.filter(key => live.has(key));
        const placed = new Set(out);
        for (const key of defaults) {
            if (placed.has(key)) continue;
            const owner = ownerOf(key);
            let at = -1;
            if (owner) for (let i = out.length - 1; i >= 0; i--) if (ownerOf(out[i]) === owner) { at = i; break; }
            if (at >= 0) out.splice(at + 1, 0, key); else out.push(key);
            placed.add(key);
        }
        return out;
    };
    // Pořadí karet alba: vestavěné (tvorove, sbirka) z automatického pořadí defaults, vlastní album = jeho karty, které ještě existují
    const albumOrder = (state, tab, defaults = []) => {
        if (ALBUM_TABS.includes(tab)) return arrange(defaults, state.ab && state.ab.o && state.ab.o[tab] ? state.ab.o[tab].k : []);
        const a = state.ab && state.ab.v && state.ab.v[tab];
        return a ? a.k.filter(key => albumKeyLive(state, key)) : [];
    };
    const albumsWith = (state, key) => customAlbums(state).filter(a => a.k.includes(key)).map(a => a.id);
    const ensureAb = (state) => { state.ab = state.ab || {}; return state.ab; };
    const albumDone = (state) => { const ab = cleanAlbums(state.ab); if (Object.keys(ab).length) state.ab = ab; else delete state.ab; return state; };
    // Přeskládání: keys = nové pořadí (celé album, jak ho hráč vidí)
    const setAlbumOrder = (input, tab, keys, now = Date.now()) => {
        const state = parse(input);
        const list = cleanAlbumKeys(keys, ALBUM_ORDER_MAX).filter(key => albumKeyLive(state, key));
        if (ALBUM_TABS.includes(tab)) {
            const ab = ensureAb(state);
            ab.o = ab.o || {};
            ab.o[tab] = { k: withHidden(state, (ab.o[tab] || {}).k || [], list), t: bump((ab.o[tab] || {}).t, now) };
        } else {
            if (!isCustomAlbum(state, tab)) return { state, ok: false, reason: 'Album už není.' };
            const a = state.ab.v[tab];
            const mine = new Set(a.k);
            // (viditelná karta, která v novém pořadí chybí, zůstane na konci)
            const shown = [...list.filter(key => mine.has(key)), ...a.k.filter(key => !list.includes(key) && albumKeyLive(state, key) && !albumKeyHidden(state, key))];
            a.k = withHidden(state, a.k, shown);
            a.t = bump(a.t, now);
        }
        return { state: albumDone(state), ok: true };
    };
    // Seřadit automaticky: vestavěné album zapomene vlastní pořadí; vlastní album se seřadí podle automatického pořadí defaults
    const autoAlbumOrder = (input, tab, defaults = [], now = Date.now()) => {
        const state = parse(input);
        if (ALBUM_TABS.includes(tab)) {
            const ab = ensureAb(state);
            ab.o = ab.o || {};
            ab.o[tab] = { k: [], t: bump((ab.o[tab] || {}).t, now) };
            return { state: albumDone(state), ok: true };
        }
        if (!isCustomAlbum(state, tab)) return { state, ok: false, reason: 'Album už není.' };
        const a = state.ab.v[tab];
        const rank = new Map(defaults.map((key, i) => [key, i]));
        const place = (key) => (rank.has(key) ? rank.get(key) : 1e9);
        a.k = withHidden(state, a.k, a.k.filter(key => albumKeyLive(state, key) && !albumKeyHidden(state, key)).sort((p, q) => place(p) - place(q)));
        a.t = bump(a.t, now);
        return { state: albumDone(state), ok: true };
    };
    const createAlbum = (input, name, color, now = Date.now()) => {
        const state = parse(input);
        const n = cleanAlbumName(name);
        if (!n) return { state, ok: false, reason: 'Napiš název alba.' };
        if (customAlbums(state).length >= ALBUM_MAX) return { state, ok: false, reason: `Vlastních alb může být nejvýš ${ALBUM_MAX}.` };
        const ab = ensureAb(state);
        ab.v = ab.v || {};
        let id = `a${now.toString(36)}${(hash(`${state.me}|${state.seed}|${now}`) % 46656).toString(36)}`.slice(0, 24);
        while (has(ab.v, id) || (ab.x && has(ab.x, id))) id = `${id.slice(0, 22)}${(hash(id) % 36).toString(36)}`;
        ab.v[id] = { n, c: ALBUM_COLOR_IDS.includes(color) ? color : ALBUM_COLOR_IDS[0], k: [], t: now, z: now };
        return { state: albumDone(state), ok: true, id };
    };
    const editAlbum = (input, id, name, color, now = Date.now()) => {
        const state = parse(input);
        if (!isCustomAlbum(state, id)) return { state, ok: false, reason: 'Album už není.' };
        const n = cleanAlbumName(name);
        if (!n) return { state, ok: false, reason: 'Napiš název alba.' };
        const a = state.ab.v[id];
        a.n = n;
        if (ALBUM_COLOR_IDS.includes(color)) a.c = color;
        a.t = bump(a.t, now);
        return { state: albumDone(state), ok: true };
    };
    // Smazání alba: karty zůstanou v Mých tvorech a ve Sbírce karet (album je jen výběr)
    const deleteAlbum = (input, id, now = Date.now()) => {
        const state = parse(input);
        if (!isCustomAlbum(state, id)) return { state, ok: false, reason: 'Album už není.' };
        const gone = bump(state.ab.v[id].t, now);
        delete state.ab.v[id];
        state.ab.x = { ...(state.ab.x || {}), [id]: gone };
        return { state: albumDone(state), ok: true };
    };
    // Přidat kartu do vlastního alba (na konec) nebo ji z něj vyjmout (on = false)
    const albumCard = (input, id, key, on = true, now = Date.now()) => {
        const state = parse(input);
        if (!isCustomAlbum(state, id)) return { state, ok: false, reason: 'Album už není.' };
        if (typeof key !== 'string' || !ALBUM_CARD_KEY.test(key) || (on && !albumKeyLive(state, key))) return { state, ok: false, reason: 'Tuhle kartu do alba dát nejde.' };
        // Karty tvorů ve Vzpomínkách se v albech neukazují (přání hráče 11. 12. 2026); už vložené klíče zůstávají v datech (skryté)
        if (on && albumKeyMemory(state, key)) return { state, ok: false, reason: 'Karta tvora ve Vzpomínkách do alba nejde.' };
        const a = state.ab.v[id];
        const live = a.k.filter(k => albumKeyLive(state, k));
        if (on && live.includes(key)) return { state, ok: true, same: true };
        const hidden = live.filter(k => albumKeyHidden(state, k));
        if (on && live.length - hidden.length >= ALBUM_CARDS) return { state, ok: false, reason: `V jednom albu může být nejvýš ${ALBUM_CARDS} karet.` };
        // (když by se klíče nevešly do dat, uvolní místo nejstarší skrytý)
        a.k = on ? [...live.filter(k => live.length < ALBUM_KEYS || k !== hidden[0]), key] : live.filter(k => k !== key);
        a.t = bump(a.t, now);
        return { state: albumDone(state), ok: true };
    };

    // --- Oddíl 24: karty tvorů (padání, milník, leštění, album; pravidla a tabulky v nest-cards.js) ---
    // Vzácnost tvora pro tabulku šancí: druh a u super tvora ustálená barva (jen dospělý: barva předem zvolená u mladšího tvora,
    // oddíl 34b, se do šancí karet fází nepočítá)
    const grownTier = (c) => (isAdult(c) && c.col && COLORS[c.col] ? COLORS[c.col].tier : '');
    const cardClass = (c) => Cards.classOf(rankOf(c), grownTier(c));
    // Třída karty slovy: pták a jiný tvor ze vzácného vejce není sova
    const className = (c, cls) => (cls !== 'sovaVzacna' ? Cards.CLASSES[cls].name : isBirdSp(c.sp) ? 'Vzácný pták' : isReptileSp(c.sp) || isBugSp(c.sp) || isFishSp(c.sp) ? 'Vzácný tvor' : Cards.CLASSES[cls].name);
    // Milník pro druhý los: Pouto 5, nebo obor na stupni Mistr (★★★)
    const cardMilestone = (state, c, id, today) => (traitsOf(state, c, id, today).p >= ctl.TRAIT_MAX) || oboryOf(c).some(o => o.stars >= 3);
    // Karta v dospělosti vybraná Mudrlantem (c.dk, blok 72, oddíl 53): místo losu d či g padne ona (u: 1), nasadí se a dk zmizí.
    // Odhalí se otočením jako každý los (Cards.unseen); druhý los za milník zůstává náhodný. Vybraná póza (c.dp, oddíl 143) se
    // u karty ustálí stejně, i když se styl losuje.
    const rollCard = (state, id, kind, today) => {
        const c = state.c[id];
        const first = kind === 'd' || kind === 'g';
        const preset = first && Cards.isCardStyle(c.dk) ? c.dk : '';
        const pose = first ? presetPose(c) : null;
        if (first) { delete c.dk; delete c.dp; }
        const pity = Cards.pityOf(state.c);
        const roll = preset ? { k: kind, d: today, s: preset, t: Cards.tierOf(preset), u: 1 } : Cards.roll(ensureSeed(state), id, kind, cardClass(c), pity.floor, today);
        const kr = { ...(c.kr || {}), ...(pose ? { o: pose } : {}) };
        kr.r = [...(kr.r || []), roll];
        kr.s = { ...(kr.s || {}), [roll.s]: minDay((kr.s || {})[roll.s], today) };
        if (kind === 'g') {
            // První karta po vydání: dosavadní výchozí styl (který hráč už viděl a sdílel) zůstane ve sbírce; nasadí se vyšší z obou
            const legacy = Cards.legacyStyle(rankOf(c), grownTier(c));
            kr.s[legacy] = minDay(kr.s[legacy], today);
            const keep = ctl.CARD_ID.test(c.card || '') && kr.s[c.card] ? c.card : legacy;
            c.card = preset || (Cards.tierIndex(roll.t) > Cards.tierIndex(Cards.tierOf(keep)) ? roll.s : keep);
        } else if (kind === 'd') c.card = roll.s;
        c.kr = Cards.clean(kr);
        return roll;
    };
    // Karta padne jednou, když tvor dospěje (ve stejném usazení, kdy se ustálí barva). Dospělý, který kartu ještě nemá a dospěl
    // dřív (než karty existovaly, nebo na jiném zařízení před vydáním), dostane jeden los se stejnými pravidly (druh 'g') a jeho
    // dosavadní výchozí styl mu zůstane. Druhý los za milník nejvýš jednou. Vzpomínky se nelosují.
    const settleCards = (state, today) => {
        // Oddíl 32: karty z balíčků otevřených před Sbírkou karet se doplní zpětně (stejný los)
        fillCollection(state);
        // Oddíl 30: každé vejce dostane kartu, jakmile leží v hnízdě či v krmítku (i vejce z doby před kartami vajec)
        for (const id of Object.keys(state.c).sort()) {
            const c = state.c[id];
            if (c.hatched || !inHome(c) || !EGG_CARD_TIERS.includes(eggTier(c)) || (c.ke && c.ke.e)) continue;
            rollExtraCard(state, id, 'e', today);
        }
        for (const id of Object.keys(state.c).sort()) {
            const c = state.c[id];
            if (!c.hatched || !c.sp || c.w === 'memory' || !isAdult(c)) continue;
            const kinds = ((c.kr && c.kr.r) || []).map(r => r.k);
            if (!kinds.includes('d') && !kinds.includes('g')) {
                // Los bez okna události: nest-ui.js odhalí každý neviděný los (Cards.unseen, c.kr.v) otočením karty
                const kind = c.adult === today ? 'd' : 'g';
                rollCard(state, id, kind, today);
                // Dospělý z doby před kartami, který milník už má, dostane i druhý los hned (obojí se pak oznámí jen krátce)
                if (kind === 'g' && cardMilestone(state, c, id, today)) rollCard(state, id, 'm', today);
            } else if (!kinds.includes('m') && cardMilestone(state, c, id, today)) rollCard(state, id, 'm', today);
        }
        // Póza karty se ustálí u každé karty (i u dřívějších, zpětně ze semínka) a už se nemění
        for (const id of Object.keys(state.c)) {
            const c = state.c[id];
            if (c.kr && c.kr.r && c.kr.r.length && !c.kr.o) c.kr = Cards.clean({ ...c.kr, o: Cards.poseOf(ensureSeed(state), id, hasWings(c.sp)) });
        }
        const ka = { ...(state.ka || {}) };
        for (const c of Object.values(state.c)) for (const [style, day] of Object.entries((c.kr && c.kr.s) || {})) ka[style] = minDay(ka[style], day);
        for (const c of Object.values(state.c)) for (const x of Cards.extraList(c.ke)) for (const [style, day] of Cards.extraStyles(x)) ka[style] = minDay(ka[style], day);
        // Oddíl 32: styly karet ze Sbírky karet jsou taky objevené (Album stylů, milník luxusní karty)
        for (const e of Object.values(state.sb || {})) ka[e.s] = minDay(ka[e.s], e.d);
        if (Object.keys(ka).length) state.ka = Cards.cleanAlbum(ka);
        settleLux(state, today);
    };
    // Přehled karty tvora pro okna: nasazený styl, sbírka stylů, losy, neviděné losy, šance (podle vzácnosti tvora a pojistky),
    // pojistka a leštění
    const cardView = (state, id, today) => {
        const c = state.c[id];
        if (!c || !c.hatched || !c.sp) return null;
        const kr = c.kr || {};
        const pity = Cards.pityOf(state.c);
        const cls = cardClass(c);
        const owned = Object.keys(kr.s || {}).sort((a, b) => Cards.STYLE_NO[a] - Cards.STYLE_NO[b]);
        return {
            id, has: Boolean(kr.r && kr.r.length), card: ctl.CARD_ID.test(c.card || '') ? c.card : '', owned, rolls: kr.r || [], unseen: Cards.unseen(kr), cls, className: className(c, cls),
            chances: Cards.chancesFor(cls), pityChances: Cards.chancesFor(cls, pity.floor), pity, milestone: !(kr.r || []).some(r => r.k === 'm'),
            polish: Cards.polishInfo(ensureSeedView(state), id, c, today, balance(state).feathers), polished: kr.l || []
        };
    };
    const ensureSeedView = (state) => state.seed || 'semeno';
    // Hráč viděl odhalení všech losů tvora
    const seeCards = (input, id) => {
        const c = input.c[id];
        if (!c || !c.kr || !c.kr.r) return { state: input, ok: false };
        if ((c.kr.v || 0) >= c.kr.r.length) return { state: input, ok: true };
        const state = clone(input);
        state.c[id].kr = Cards.clean({ ...state.c[id].kr, v: state.c[id].kr.r.length });
        return { state, ok: true };
    };
    // Nasadit kartě jiný styl ze sbírky (nic se neztratí, jen se mění vzhled)
    const wearCard = (input, id, style, now = Date.now()) => {
        const c = input.c[id];
        if (c && c.w === 'memory') return fail(input, 'Karta vzpomínky se už nemění.');
        if (!c || !c.kr || !c.kr.s || !c.kr.s[style]) return fail(input, 'Tenhle styl karta ještě nemá.');
        const state = clone(input);
        state.c[id].card = style;
        state.c[id].kr = Cards.clean({ ...state.c[id].kr, wa: bump((state.c[id].kr || {}).wa, now) });
        return { state, ok: true };
    };
    // Vyleštit kartu o stupeň: peříčka a splněný úkol, nejvýš jednou za 7 dní, hráč vybere jeden ze tří stylů (jistý výsledek)
    const polishCard = (input, id, style, today, now = Date.now()) => {
        const c = input.c[id];
        if (!c || !c.hatched || c.w === 'memory') return fail(input, 'Tvor tu není.');
        const info = Cards.polishInfo(ensureSeedView(input), id, c, today, balance(input).feathers);
        if (!info.can) return fail(input, info.reason);
        if (!info.options.includes(style)) return fail(input, 'Tenhle styl teď vybrat nejde.');
        const state = clone(input);
        spend(state, info.cost);
        const t = state.c[id];
        t.kr = Cards.clean({ ...t.kr, l: [...(t.kr.l || []), { d: today, s: style, t: info.to }], s: { ...(t.kr.s || {}), [style]: minDay((t.kr.s || {})[style], today) }, wa: bump(t.kr.wa, now) });
        t.card = style;
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [style]: minDay((state.ka || {})[style], today) });
        return { state, ok: true, style, tier: info.to, cost: info.cost };
    };
    // Album stylů karet hráče: styl → { day, id, ck } (u kterého tvora a na které jeho kartě ho hráč poprvé měl)
    // Oddíl 32: styl, který hráč má jen ve Sbírce karet, nese karta ze sbírky (sb = její klíč; dřívější den, pak menší klíč)
    const cardAlbum = (state) => {
        const out = Cards.albumOf(state.c, state.ka || {});
        const list = Object.entries(state.sb || {}).filter(([key, e]) => Cards.isCardStyle(e.s) && !sbHidden(state, key)).sort((a, b) => (a[1].d < b[1].d ? -1 : a[1].d > b[1].d ? 1 : a[0] < b[0] ? -1 : 1));
        for (const [key, e] of list) {
            const mine = out[e.s];
            if (!mine) out[e.s] = { day: e.d, id: '', ck: '', sb: key };
            else if (!mine.id && !mine.sb) { mine.sb = key; mine.day = minDay(mine.day, e.d); }
        }
        return out;
    };

    // --- Oddíl 24: další cesty k Luxusní kartě (6. 12. 2026, rozhodnutí majitele) ---
    // 1) Milník Alba stylů: za 50 objevených neluxusních stylů (Cards.albumLuxCount, i vaječné styly) jednou luxusní karta. Udělí se při
    //    usazení (state.lx['lux|album50'] = { d }), hráč ji pak dá jednomu dospělému tvorovi podle svého výběru (useLux); styl je ze
    //    semínka a klíče, přednostně luxusní styl, který ještě nemá. Na tvorovi je jako c.kr.x { k, d, s } a nasadí se.
    // 2) Balíček karet: každá karta s šancí 1 % nese luxusní styl (bal.x, los při udělení); vybraný tvor dostane luxusní kartu, až
    //    dospěje (klíč lux|bal|<klíč balíčku>), vedle běžné karty za dospělost. Obojí se odhalí stejně jako Luxusní z losu.
    const LUX_REC_KEY = /^lux\|album\d{1,4}$/;
    const cleanLux = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const [key, r] of Object.entries(raw)) {
            if (!LUX_REC_KEY.test(key) || !isObject(r) || !isDay(r.d)) continue;
            const rec = { d: r.d };
            if (r.n === 1) rec.n = 1;
            if (isDay(r.u) && typeof r.id === 'string' && LUX_ID.test(r.id) && Cards.isCardStyle(r.s) && Cards.tierOf(r.s) === 'luxus') { rec.u = r.u; rec.id = r.id; rec.s = r.s; rec.n = 1; }
            out[key] = rec;
        }
        return out;
    };
    const LUX_ID = /^[A-Za-z0-9_-]{1,60}$/;
    // Sloučení: použitá vyhrává nad nepoužitou, dvě použité = dřívější den, pak menší id tvora; ohlášená na kterémkoli zařízení = ohlášená
    const mergeLux = (a, b) => {
        const out = {};
        for (const key of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
            const list = [a && a[key], b && b[key]].filter(Boolean);
            const used = list.filter(r => r.u).sort((x, y) => (x.u < y.u ? -1 : x.u > y.u ? 1 : x.id < y.id ? -1 : x.id > y.id ? 1 : x.s < y.s ? -1 : 1));
            const rec = used.length ? clone(used[0]) : {};
            rec.d = list.map(r => r.d).sort()[0];
            if (list.some(r => r.n === 1)) rec.n = 1;
            out[key] = rec;
        }
        return out;
    };
    // Po sloučení: luxusní karta za milník zůstane jen u tvora, kterému ji dalo vítězné zařízení (u ostatních zmizí i ze sbírky stylů,
    // pokud ji karta nemá i odjinud, a nasadí se nejvzácnější zbylý styl). Karta, kterou tvor dostal u jiného hráče, má svůj klíč
    // (settleForeignLux, nest-spojeni.js), takže zůstane.
    const luxReconcile = (state) => {
        for (const [id, c] of Object.entries(state.c)) {
            const x = (c.kr && c.kr.x) || [];
            const drop = x.filter(e => LUX_REC_KEY.test(e.k) && state.lx && state.lx[e.k] && state.lx[e.k].u && state.lx[e.k].id !== id);
            if (!drop.length) continue;
            const keep = x.filter(e => !drop.includes(e));
            const s = { ...(c.kr.s || {}) };
            for (const e of drop) if (!keep.some(k => k.s === e.s) && !(c.kr.r || []).some(r => r.s === e.s) && !(c.kr.l || []).some(l => l.s === e.s)) delete s[e.s];
            const kr = { ...c.kr, x: keep, s };
            if (!keep.length) delete kr.x;
            c.kr = Cards.clean(kr);
            if (c.kr && c.card && !(c.kr.s || {})[c.card]) {
                const owned = Object.keys(c.kr.s || {});
                c.card = owned.sort((p, q) => (Cards.tierIndex(Cards.tierOf(q)) - Cards.tierIndex(Cards.tierOf(p))) || Cards.styleNo(p) - Cards.styleNo(q))[0] || c.card;
            }
        }
    };
    // Komu jde luxusní karta dát: vylíhnutý dospělý tvor (doma i v lese), ne vzpomínka
    const luxTarget = (c) => Boolean(c && c.hatched && c.sp && c.w !== 'memory' && isAdult(c));
    const luxTargets = (state) => Object.keys(state.c).filter(id => luxTarget(state.c[id])).sort((a, b) => ((state.c[a].hatched || '') < (state.c[b].hatched || '') ? -1 : (state.c[a].hatched || '') > (state.c[b].hatched || '') ? 1 : a < b ? -1 : 1));
    // Milník alba pro okno: { key, count (neluxusní objevené styly), need, got (udělená), used, id, s, ready (čeká na použití), told }
    const luxAlbum = (state) => {
        const key = Cards.LUX_ALBUM_KEY;
        const rec = (state.lx && state.lx[key]) || null;
        return { key, count: Cards.albumLuxCount(cardAlbum(state)), need: Cards.LUX_ALBUM, got: Boolean(rec), used: Boolean(rec && rec.u), id: (rec && rec.id) || '', s: (rec && rec.s) || '', ready: Boolean(rec && !rec.u), told: Boolean(rec && rec.n) };
    };
    // Usazení: udělení milníku (jednou) a luxusní karta z balíčku dospělému tvorovi z balíčku (k běžné kartě za dospělost)
    const settleLux = (state, today) => {
        const key = Cards.LUX_ALBUM_KEY;
        if (!(state.lx && state.lx[key]) && Cards.albumLuxCount(cardAlbum(state)) >= Cards.LUX_ALBUM) state.lx = { ...(state.lx || {}), [key]: { d: today } };
        if (!state.bal || !state.seed) return;
        for (const [pk, p] of Object.entries(state.bal)) {
            if (!p.o || !p.x || !p.x[p.p]) continue;
            const id = packId(state.seed, pk);
            const c = state.c[id];
            const k = `lux|bal|${pk}`;
            if (!c || !c.hatched || c.sp !== p.c[p.p] || c.w === 'memory' || !isAdult(c) || !c.kr || !(c.kr.r || []).length || (c.kr.x || []).some(e => e.k === k)) continue;
            c.kr = Cards.clean({ ...c.kr, x: [...(c.kr.x || []), { k, d: today, s: p.x[p.p] }] });
            c.card = p.x[p.p];
            state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [p.x[p.p]]: minDay((state.ka || {})[p.x[p.p]], today) });
        }
    };
    // Hráč viděl oslavu milníku (okno se ukáže jen jednou)
    const tellLux = (input, key = Cards.LUX_ALBUM_KEY) => {
        const rec = input.lx && input.lx[key];
        if (!rec || rec.n) return { state: input, ok: Boolean(rec) };
        const state = clone(input);
        state.lx[key] = { ...rec, n: 1 };
        return { state, ok: true };
    };
    // Použít luxusní kartu za milník: tvor ji dostane a nasadí; vrací { state, ok, style }
    const useLux = (input, id, today, now = Date.now(), key = Cards.LUX_ALBUM_KEY) => {
        const rec = input.lx && input.lx[key];
        if (!rec) return fail(input, 'Luxusní kartu zatím nemáš.');
        if (rec.u) return fail(input, 'Luxusní karta už je použitá.');
        if (!isDay(today) || !luxTarget(input.c[id])) return fail(input, 'Luxusní kartu dostane jen dospělý tvor.');
        const state = clone(input);
        ctl.settleForeignLux(state);
        const seed = ensureSeed(state);
        const owned = Object.keys(cardAlbum(state)).filter(s => Cards.tierOf(s) === 'luxus');
        const style = Cards.luxStyle(seed, key, owned);
        const c = state.c[id];
        c.kr = Cards.clean({ ...(c.kr || {}), x: [...((c.kr && c.kr.x) || []), { k: key, d: today, s: style }], wa: bump((c.kr || {}).wa, now) });
        c.card = style;
        state.lx[key] = { ...rec, u: today, id, s: style, n: 1 };
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [style]: minDay((state.ka || {})[style], today) });
        ensureDevice(state);
        return { state, ok: true, style };
    };
    // Neodhalené luxusní karty: [{ id, k, s, d }]
    const luxUnseen = (state) => Object.keys(state.c).sort().flatMap(id => Cards.luxUnseen(state.c[id].kr).map(e => ({ id, ...e })));
    const seeLux = (input, id, key) => {
        const c = input.c[id];
        if (!c || !c.kr || !(c.kr.x || []).some(e => e.k === key)) return { state: input, ok: false };
        const state = clone(input);
        state.c[id].kr = Cards.clean({ ...c.kr, x: c.kr.x.map(e => (e.k === key ? { ...e, v: 1 } : e)) });
        return { state, ok: true };
    };

    // --- Oddíl 30 (docs/SOVICKA.md): karty vzácných vajec a karty fází ---
    // Karta vejce: každé vejce (od 26. 12. 2026 i běžné, přání uživatele, šance jako běžná sova) ji dostane, jakmile leží v hnízdě; po vylíhnutí zůstane jako památka.
    // Karta fáze: v každé fázi před dospělostí (1 holátko či mláďátko, 2 mládě, 3 mladá sova či odrostlé mládě, 4 dospívající) si ji hráč
    // může jednou uložit (savePhaseCard). Styl se losuje jako u ostatních karet (stejné šance, pojistka, Mega vzácná); karta vejce
    // většinou z vaječných stylů (nest-cards.js rollExtra). Losy jsou ze semínka hráče a id tvora, takže stejné na všech zařízeních.
    const EGG_CARD_TIERS = ['bezne', 'vzacne', 'super'];
    const PHASE_KINDS = ['f1', 'f2', 'f3', 'f4'];
    const isLegendEgg = (eg) => isSuperEgg(eg) && Boolean(EGG_SHAPES[eg.s].legend);
    const eggCardClass = (c) => Cards.eggClass(eggTier(c), isLegendEgg(c.eg) || Boolean(EGG_SHAPES[c.eg.s] && EGG_SHAPES[c.eg.s].divine));
    const extraClass = (c, kind) => (kind === 'e' ? eggCardClass(c) : cardClass(c));
    // Šance karty navíc (v %, pořadí TIERS) podle vzácnosti vejce či tvora; floor = pojistka, která pomohla
    const extraChances = (c, kind, floor = '') => (kind === 'e' ? Cards.eggChances(eggCardClass(c), floor) : Cards.chancesFor(cardClass(c), floor));
    const rollExtraCard = (state, id, kind, today) => {
        const c = state.c[id];
        const pity = Cards.pityOf(state.c);
        const roll = Cards.rollExtra(ensureSeed(state), id, kind, extraClass(c, kind), pity.floor, today);
        // Póza tvora na kartě fáze (vejce pózu nemá): křídla až od mláděte, kdy je tvor má
        if (kind !== 'e') roll.o = Cards.poseOf(ensureSeed(state), `${id}|${kind}`, hasWings(c.sp) && Number(kind.slice(1)) >= 2);
        c.ke = Cards.cleanExtras({ ...(c.ke || {}), [kind]: roll });
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [roll.s]: minDay((state.ka || {})[roll.s], today) });
        return c.ke[kind];
    };
    // Karta fáze teď: { phase, kind, name (název fáze), have (už uložená), can, reason }
    const phaseCardInfo = (state, id) => {
        const c = state.c[id];
        if (!c || !c.hatched || !c.sp) return { can: false, phase: 0, kind: '', name: '', have: false, reason: 'Kartu fáze má jen vylíhnutý tvor.' };
        const phase = phaseOf(c);
        if (phase < 1 || phase > 4) return { can: false, phase, kind: '', name: phaseNames(c.sp)[phase] || '', have: false, reason: 'Dospělý tvor má svou kartu za dospělost.' };
        const kind = `f${phase}`;
        const have = Boolean(c.ke && c.ke[kind]);
        const here = inHome(c) || c.w === 'wait';
        const reason = have ? 'Kartu téhle fáze už máš.' : here ? '' : 'Kartu jde uložit, jen když je tvor doma.';
        return { can: !reason, phase, kind, name: phaseNames(c.sp)[phase], have, reason };
    };
    // Karta fáze se od AUTO_PHASE_FROM uloží sama těsně předtím, než tvor doroste do další fáze (poslední den fáze, před přírůstkem
    // růstu): volá se z settleDay a z urychlovače. Odhalí ji nest-ui.js otočením jako ostatní nové karty (extraUnseen).
    const AUTO_PHASE_FROM = '2026-12-07';
    const autoPhaseCard = (state, id, today) => {
        const c = state.c[id];
        if (!c || !isDay(today) || today < AUTO_PHASE_FROM) return false;
        const info = phaseCardInfo(state, id);
        if (!info.can || growth(c) + 1 < growOf(c.sp)[info.phase + 1]) return false;
        rollExtraCard(state, id, info.kind, today);
        return true;
    };
    // Uložit kartu fáze (jednou za fázi): los stylu, odhalí se otočením jako ostatní karty
    const savePhaseCard = (input, id, today) => {
        if (!isDay(today)) return fail(input, 'Chybí den.');
        const info = phaseCardInfo(input, id);
        if (!info.can) return fail(input, info.reason);
        const state = clone(input);
        const roll = rollExtraCard(state, id, info.kind, today);
        return { state, ok: true, kind: info.kind, roll };
    };
    // Neodhalené karty navíc: [{ id, kind }] (nest-ui.js je odhalí otočením jako kartu za dospělost)
    const extraUnseen = (state) => {
        const out = [];
        for (const id of Object.keys(state.c).sort()) for (const x of Cards.extraList(state.c[id].ke)) if (!x.v) out.push({ id, kind: x.k });
        return out;
    };
    const seeExtra = (input, id, kind) => {
        const c = input.c[id];
        if (!c || !c.ke || !c.ke[kind]) return { state: input, ok: false };
        if (c.ke[kind].v) return { state: input, ok: true };
        const state = clone(input);
        state.c[id].ke = Cards.cleanExtras({ ...state.c[id].ke, [kind]: { ...state.c[id].ke[kind], v: 1 } });
        return { state, ok: true };
    };
    // Přehled karty navíc pro okna: { kind, roll, chance (šance na její vzácnost), chances, className, phaseName }
    const extraView = (state, id, kind, today = '') => {
        const c = state.c[id];
        const roll = c && c.ke && c.ke[kind];
        if (!roll) return null;
        const chances = extraChances(c, kind, roll.p ? (roll.p === 2 ? 'epicka' : 'vzacna') : '');
        const cls = extraClass(c, kind);
        const style = Cards.extraStyle(roll);
        return {
            id, kind, roll: { k: kind, ...roll }, chance: chances[Cards.tierIndex(roll.t)], chances: extraChances(c, kind), cls,
            // style a tier = co karta nosí (po leštění vzácnější styl), polish = leštění (egg = vejce ještě v hnízdě, jiný text úkolu)
            style, tier: Cards.tierOf(style), polished: roll.l || [],
            polish: { ...Cards.polishExtraInfo(ensureSeedView(state), id, kind, roll, today || '', balance(state).feathers), egg: kind === 'e' && !c.hatched },
            className: kind === 'e' ? Cards.EGG_CLASS_NAME[cls] : className(c, cls),
            phaseName: kind === 'e' ? 'Vejce' : phaseNames(c.sp)[Number(kind.slice(1))]
        };
    };
    // Vyleštit kartu vejce nebo fáze o stupeň (6. 12. 2026, přání hráče): stejná pravidla jako u karty tvora, karta nosí nový styl.
    // dev = vývojář bez peříček, úkolu a čekání
    const polishExtra = (input, id, kind, style, today, dev = false) => {
        const c = input.c[id];
        const x = c && c.ke && c.ke[kind];
        if (!x || !isDay(today)) return fail(input, 'Tahle karta tu není.');
        // Karta vzpomínky (vychladlé vejce, tvor ve Vzpomínkách) je jen ke čtení, okno ji leštit nenabízí (PR #351)
        if (c.w === 'memory') return fail(input, 'Karta vzpomínky se už nemění.');
        const info = Cards.polishExtraInfo(ensureSeedView(input), id, kind, x, today, dev ? Infinity : balance(input).feathers);
        if (dev ? !info.to : !info.can) return fail(input, info.reason);
        if (!info.options.includes(style)) return fail(input, 'Tenhle styl teď vybrat nejde.');
        const state = clone(input);
        if (!dev) spend(state, info.cost);
        const t = state.c[id];
        t.ke = Cards.cleanExtras({ ...t.ke, [kind]: { ...t.ke[kind], l: [...(t.ke[kind].l || []), { d: today, s: style, t: info.to }] } });
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [style]: minDay((state.ka || {})[style], today) });
        return { state, ok: true, style, tier: info.to, cost: dev ? 0 : info.cost };
    };
    // Karta vejce nebo fáze libovolnému tvorovi (vývojář): style = konkrétní styl (vaječný jen u vejce), jinak los. Neviděná, takže
    // se hned odhalí otočením.
    const devExtraCard = (input, today, id, kind, style = '', now = Date.now()) => {
        const c0 = input.c[id];
        if (!c0 || c0.w === 'memory') return fail(input, 'Tvor tu není.');
        if (!Cards.EXTRA_KINDS.includes(kind)) return fail(input, 'Taková karta není.');
        if (kind !== 'e' && !c0.hatched) return fail(input, 'Kartu fáze má jen vylíhnutý tvor.');
        if (style && !(kind === 'e' ? Cards.isStyle(style) : Cards.isCardStyle(style))) return fail(input, 'Takový styl tu nejde.');
        const state = clone(input);
        const c = state.c[id];
        const ke = { ...(c.ke || {}) };
        delete ke[kind];
        c.ke = Cards.cleanExtras(ke);
        if (!c.ke) delete c.ke;
        const roll = rollExtraCard(state, id, kind, today);
        if (style) {
            c.ke[kind] = { ...roll, s: style, t: Cards.tierOf(style) };
            delete c.ke[kind].p;
            state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [style]: minDay((state.ka || {})[style], today) });
        }
        return devDone(state, today, now);
    };

    return {
        ALBUM_BUILTIN_COLOR, ALBUM_CARDS, ALBUM_CARD_KEY, ALBUM_KEYS, ALBUM_COLORS, ALBUM_COLOR_IDS, ALBUM_MAX, ALBUM_NAME_MAX, AUTO_PHASE_FROM, CHEST_PACK,
        DUEL_PACKS, EGG_CARD_TIERS, GIVEN_PACK_LETTER, LEAGUE_PACKS, PACK_KINDS, PACK_MIN, PACK_NAMES, PACK_ODDS, PACK_SIZE, PHASE_KINDS, SB_KEY, SB_MAX, addPack, albumCard, albumCardKey, albumKeyLive,
        albumOrder, albumsWith, arrange, autoAlbumOrder, autoPhaseCard, cardAlbum, cardClass, cardView, cleanAlbumName, cleanAlbums, cleanCollection,
        cleanLux, cleanPacks, cleanSbb, collectionList, createAlbum, customAlbums, deleteAlbum, devExtraCard, editAlbum, eggCardClass,
        ensureSeedView, extraChances, extraUnseen, extraView, fillCollection, fromPack, hasPack, isCustomAlbum, isLegendEgg, luxAlbum, luxReconcile,
        luxTargets, luxUnseen, mergeAlbums, mergeCollection, mergeLux, mergePacks, mergeSbb, openPack, packCards, packCollection, packEgg, packId,
        packEggs, packLook, packOrigin, packPool, packReward, packTier, packView, pendingPacks, phaseCardInfo, polishCard, polishExtra, rollExtraCard, savePhaseCard, sbForm, sbTier,
        seeCards, seeExtra, seeLux, setAlbumOrder, settleCards, tellLux, tradeColorOk, useLux, wearCard
    };
});
