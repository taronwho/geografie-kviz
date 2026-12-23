// Hnízdo: balíčky karet od Mudrlanta (docs/sovicka/34b-mudrlant.md, blok 67), část logiky nest.js. Balíček karet zvoleného typu
// na Burze (nabídka kind 'pack', vystavit ho smí jen Mudrlant), balíček karet v dárku Balíček od Mudrlanta a šance v balíčku spočítané
// z pravidel hry (PACK_ODDS, PACK_MIN, PACK_SIZE, LEGEND_CHANCE, packPool, OWL_FORMS, Cards.classOf, Cards.chancesFor a Cards.LUX_PACK),
// ne opsaná čísla. Koupený či darovaný balíček je obyčejný balíček karet (state.bal, nest-karty.js): hráč ho otevře v Hnízdě a vybere
// si z něj jedno vejce, všech 5 karet jde do Sbírky karet. Klíč balíčku: <typ>|burza-<id nabídky bez pomlček> (koupě, odměna
// burzak|<id nabídky>) a <typ>|dar-<id dárku bez pomlček>-<pořadí> (dárek). Od schématu 104 jde darovat a vystavit všech 12 balíčků
// ze hry, i ty za Platinu, Diamant a Čistý den (LEAGUE_PACKS): jejich klíč je liga|trh-<id>-<pořadí><písmeno> a
// liga|dar-<id>-<pořadí><písmeno> (nest-karty.js GIVEN_PACK_LETTER). Typ určuje barvu obalu a pojistku (série: jistý super
// vzácný tvor). nest.js volá create(ctx) hned za kartami (nest-karty.js); výstupy jsou v API Nest.*. Čistá logika bez DOMu a bez sítě.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestBalicky = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        addPack, Cards, clone, COLORS, ensureSeed, fail, GIVEN_PACK_LETTER, grant, has, isObject, isPaintSp, LEAGUE_PACKS, LEGEND_CHANCE, OWL_FORMS, PACK_MIN, PACK_NAMES,
        PACK_ODDS, PACK_SIZE, packPool, packTier
    } = ctx;
    // Typy balíčků (stejné jako důvody balíčků v nest-karty.js PACK_KINDS) a jejich názvy podle barvy obalu (nest-karty.js PACK_NAMES:
    // Vínový, Zelený, Červený, Modrý a Zlatý balíček; LEAGUE_PACKS: Stříbrný, Tyrkysový, Blankytný, Pískový, Bronzový, Ametystový
    // a Duhový) na Burze, v okně Od Mudrlanta i v Hnízdě. Stejný seznam má server (nest_admin_pack_types).
    const PACK_TYPES = ['liga', 'mistr', 'serie', 'dnes-serie', 'zlata', ...Object.keys(LEAGUE_PACKS)];
    const PACK_TYPE_NAMES = { ...PACK_NAMES, ...Object.fromEntries(Object.entries(LEAGUE_PACKS).map(([t, p]) => [t, p.name])) };
    const isPackType = (t) => PACK_TYPES.includes(t);
    const packTypeName = (t) => PACK_TYPE_NAMES[t] || 'Balíček karet';
    // Vybírá se z balíčku i vejce? Jen z Pískového ne (egg: false, jen karty do Sbírky karet)
    const packTypeEggs = (t) => !(has(LEAGUE_PACKS, t) && LEAGUE_PACKS[t].egg === false);
    // Co v balíčku je, slovy (podtitul obalu)
    const packTypeText = (t) => `${PACK_SIZE} karet tvorů, ${packTypeEggs(t) ? 'jedno vejce na výběr' : 'bez vejce'}`;
    // Nabídka na Burze: { "v": 1, "p": { "t": typ } }, kind 'pack', cls 'karta' (filtr Karty)
    const PACK_KIND = 'pack';
    const packOf = (payload) => (isObject(payload) && payload.v === 1 && isObject(payload.p) && isPackType(payload.p.t) ? payload.p.t : '');
    const packBuild = (t) => (isPackType(t) ? { kind: PACK_KIND, payload: { v: 1, p: { t } } } : null);
    // Náhled nabídky (jako marketView): { kind: 'pack', cls: 'karta', pack: typ, title, special: '' } nebo null
    const packOfferView = (payload) => {
        const t = packOf(payload);
        return t ? { kind: PACK_KIND, cls: 'karta', pack: t, title: packTypeName(t), special: '' } : null;
    };
    const hex = (id) => String(id || '').toLowerCase().replace(/[^0-9a-f]/g, '');
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    const packMarketKey = (t, id) => (has(GIVEN_PACK_LETTER, t) ? `liga|trh-${hex(id)}-0${GIVEN_PACK_LETTER[t]}` : `${t}|burza-${hex(id)}`);
    // Balíček karet z balíčku od Mudrlanta: z dárku <typ>|dar-<id dárku>-<pořadí>, z balíčku koupeného na Burze (blok 68)
    // <typ>|burza-<id nabídky>-<pořadí>. Balíčky z LEAGUE_PACKS mají druh liga a na konci písmeno vzhledu (klíč nejvýš 40 znaků, PKEY)
    const packGiftKey = (t, gid, n, where = 'dar') => (has(GIVEN_PACK_LETTER, t) ? `liga|${where === 'burza' ? 'trh' : 'dar'}-${hex(gid)}-${n}${GIVEN_PACK_LETTER[t]}`
        : `${t}|${where === 'burza' ? 'burza' : 'dar'}-${hex(gid)}-${n}`);
    // Koupě či vyhraná dražba balíčku (až po potvrzení serveru, Nest.marketBuy): balíček do Hnízda pod pevným klíčem odměny
    // burzak|<id nabídky>, podruhé (druhé zařízení, ztracená odpověď) nic. Vrací { state, ok, id: '', fresh, pack: klíč balíčku }
    const packMarketIn = (input, row, today) => {
        const mid = String((row && row.id) || '').toLowerCase();
        if (!UUID.test(mid)) return fail(input, 'Neplatná nabídka.');
        const t = packOf(row.payload);
        const key = `burzak|${mid}`;
        if (has(input.g, key)) return { state: input, ok: true, id: '', fresh: false, pack: t ? packMarketKey(t, mid) : '' };
        if (!t) return fail(input, 'Balíček se nepodařilo přečíst.');
        const state = clone(input);
        const pack = packMarketKey(t, mid);
        addPack(state, ensureSeed(state), pack, today);
        grant(state, key, today, {});
        return { state, ok: true, id: '', fresh: true, pack };
    };
    // Balíčky karet z balíčku od Mudrlanta (state je už kopie): typy po pořadí, where = 'dar' (dárek) či 'burza' (koupený na Burze),
    // vrací [{ key, t }]
    const packGiftIn = (state, types, gid, today, where = 'dar') => {
        const seed = types.length ? ensureSeed(state) : '';
        return types.map((t, n) => {
            const key = packGiftKey(t, gid, n, where);
            addPack(state, seed, key, today);
            return { key, t };
        });
    };

    // ----- Šance v balíčku: spočítané z pravidel nest-karty.js packCards a packCollection (bez simulace) -----
    // Vzácnost tvora každé z PACK_SIZE karet se losuje zvlášť podle PACK_ODDS; když žádná nedosáhne PACK_MIN (jinak aspoň vzácný), dostane
    // ji jedna karta (místo ze semínka, tedy každé stejně často). Super vzácný tvor je legendární s LEGEND_CHANCE (když nějaký legendární
    // v balíčku může padnout). Styl karty ve Sbírce: s Cards.LUX_PACK (od 8. 12. 2026 je 0) luxusní, jinak vzácnost podle šancí tvora (Cards.chancesFor podle
    // Cards.classOf ze vzácnosti druhu a barvy formy sovy, OWL_FORMS), druhy každé vzácnosti stejně často. Všechny výčty jsou přesné
    // (každá kombinace vzácností tvorů, 3^5); jen druh uvnitř vzácnosti se bere stejně častý (hra dává přednost nechyceným).
    const TIERS = PACK_ODDS.map(([t]) => t);
    const weightsOf = (odds) => Object.fromEntries(TIERS.map(t => [t, (odds.find(([id]) => id === t) || [t, 0])[1] / odds.reduce((s, [, x]) => s + x, 0)]));
    // Vzácnost karty (Cards.TIER_IDS) → šance 0 až 1 pro kartu tvora vzácnosti tier: průměr přes druhy z packPool a jejich formy
    const styleOdds = (tier, legend = false) => {
        const pool = packPool(tier, legend).length ? packPool(tier, legend) : packPool(tier);
        const out = Object.fromEntries(Cards.TIER_IDS.map(id => [id, 0]));
        if (!pool.length) return out;
        for (const sp of pool) {
            const forms = OWL_FORMS[sp] && !isPaintSp(sp) ? Object.entries(OWL_FORMS[sp]) : [['puvodni', 1]];
            const total = forms.reduce((s, [, w]) => s + w, 0);
            for (const [c, w] of forms) {
                const chances = Cards.chancesFor(Cards.classOf(packTier(sp), (COLORS[c] || {}).tier || ''));
                const sum = chances.reduce((s, x) => s + x, 0) || 1;
                Cards.TIER_IDS.forEach((id, i) => { out[id] += (w / total / pool.length) * (1 - Cards.LUX_PACK) * chances[i] / sum; });
            }
        }
        out.luxus += Cards.LUX_PACK;
        return out;
    };
    const oddsCache = {};
    // { type, name, min, card: { bezne, vzacne, super, legend } (na kartu), pack: { vzacne, super, legend } (aspoň jeden v balíčku),
    // styles: [{ id, name, card (na kartu), pack (aspoň jedna v balíčku) }] }; všechno 0 až 1
    const packOdds = (type) => {
        const t = isPackType(type) ? type : 'liga';
        if (oddsCache[t]) return clone(oddsCache[t]);
        const lower = has(LEAGUE_PACKS, t) ? LEAGUE_PACKS[t] : null;
        const min = lower ? lower.min : PACK_MIN[t] || 'vzacne';
        const tierW = weightsOf(lower ? lower.odds : PACK_ODDS);
        const at = TIERS.indexOf(min);
        const legendOk = packPool('super', true).length > 0;
        const L = legendOk ? LEGEND_CHANCE : 0;
        const plain = styleOdds('super', false);
        const legendary = legendOk ? styleOdds('super', true) : plain;
        const st = { bezne: styleOdds('bezne'), vzacne: styleOdds('vzacne'), super: Object.fromEntries(Cards.TIER_IDS.map(id => [id, (1 - L) * plain[id] + L * legendary[id]])) };
        const card = { bezne: 0, vzacne: 0, super: 0, legend: 0 };
        const pack = { vzacne: 0, super: 0, legend: 0 };
        const styleCard = Object.fromEntries(Cards.TIER_IDS.map(id => [id, 0]));
        const styleNone = Object.fromEntries(Cards.TIER_IDS.map(id => [id, 0]));
        // Každá kombinace vzácností (3^PACK_SIZE) s pravděpodobností; pojistka na každé z míst stejně často
        const combos = [[[], 1]];
        for (let k = 0; k < PACK_SIZE; k++) {
            const next = [];
            for (const [list, p] of combos) for (const tier of TIERS) if (tierW[tier]) next.push([[...list, tier], p * tierW[tier]]);
            combos.splice(0, combos.length, ...next);
        }
        for (const [raw, p] of combos) {
            const fixes = raw.some(tier => TIERS.indexOf(tier) >= at) ? [[raw, 1]] : raw.map((_, j) => [raw.map((tier, k) => (k === j ? min : tier)), 1 / PACK_SIZE]);
            for (const [tiers, q] of fixes) {
                const w = p * q;
                const supers = tiers.filter(tier => tier === 'super').length;
                tiers.forEach(tier => { card[tier] += w / PACK_SIZE; });
                card.legend += (w * supers * L) / PACK_SIZE;
                if (tiers.some(tier => tier !== 'bezne')) pack.vzacne += w;
                if (supers) pack.super += w;
                pack.legend += w * (1 - (1 - L) ** supers);
                // Styly karet se losují každý zvlášť: v balíčku žádná karta této vzácnosti = součin (1 − šance karty)
                for (const id of Cards.TIER_IDS) {
                    styleNone[id] += w * tiers.reduce((x, tier) => x * (1 - st[tier][id]), 1);
                    styleCard[id] += (w / PACK_SIZE) * tiers.reduce((x, tier) => x + st[tier][id], 0);
                }
            }
        }
        // Bez šumu desetinných čísel (součet 243 kombinací)
        const fix = (x) => Math.min(1, Math.max(0, Math.round(x * 1e12) / 1e12));
        const fixAll = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, fix(x)]));
        const out = {
            type: t, name: packTypeName(t), min, egg: packTypeEggs(t), size: PACK_SIZE, card: fixAll(card), pack: fixAll(pack),
            styles: Cards.TIER_IDS.map(id => ({ id, name: Cards.tierName(id), card: fix(styleCard[id]), pack: fix(1 - styleNone[id]) }))
        };
        oddsCache[t] = out;
        return clone(out);
    };
    // Procenta česky: od 1 % na jedno desetinné místo, menší na dvě platné číslice (bez nul na konci), „58,4 %“, „0,48 %“, „0,005 %“
    const pctText = (p) => {
        const v = Math.max(0, Number(p) || 0) * 100;
        if (v >= 99.95 && v < 99.9999) return '99,9 %';
        if (v >= 99.9999) return '100 %';
        const text = v >= 1 ? String(Math.round(v * 10) / 10) : v > 0 ? String(Number(v.toPrecision(2))) : '0';
        return `${text.replace('.', ',')} %`;
    };

    return {
        PACK_KIND, PACK_TYPES, PACK_TYPE_NAMES, isPackType, packBuild, packGiftIn, packGiftKey, packMarketIn, packMarketKey, packOdds, packOf,
        packOfferView, packTypeEggs, packTypeName, packTypeText, pctText
    };
});
