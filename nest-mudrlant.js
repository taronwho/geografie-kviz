// Hnízdo: dárek a nabídky od Mudrlanta (docs/sovicka/34b-mudrlant.md), část logiky nest.js. Přijetí dárku od Mudrlanta ve schránce
// (mladý tvor a karta navíc k vejci a dospělému), obsah pro vývojářský formulář správce (skládačka: druh, vejce, barva, růst, jméno,
// styl karty a póza) a obsah tvora, vejce či karty ze zkušebního Hnízda (Poslat do mého účtu, bez údajů o péči). Server obsah přísně
// ověří (nest_admin_item, blok 60); tady se skládá tak, aby prošel. nest.js volá create(ctx) za částí výměn (nest-vymeny.js), výstupy
// jsou v API Nest.*. Čistá logika bez DOMu a bez sítě; v Node přes require, v prohlížeči se načte před nest.js.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestMudrlant = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        Cards, cardFromPayload, cardSpecial, clone, colorsFor, EGG_COLORS, EGG_SHAPES, eggName, fail, giftCreature, giftIn, giftSpecial, giftView,
        grant, growOf, growth, has, isAdult, isObject, isReadySp, minDay, READY_IDS, SPECIES
    } = ctx;
    // Druhy obsahu jako na serveru: vejce, dospělý tvor, mladý tvor, karta
    const MUDRLANT_KINDS = ['egg', 'tvor', 'mlady', 'karta'];
    const MUDRLANT_NOTE_MAX = 200;
    // Id dárku na serveru (uuid): karta z dárku leží ve Sbírce karet pod klíčem burza|<id>, který přijímá SB_KEY jen s 36 znaky
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

    // ----- Schránka: dárek od Mudrlanta (system) může být i mladý tvor (young) a karta (kind 'karta'); od přátel jen vejce a dospělý -----
    // Náhled dárku: { c, kind: egg | tvor | mlady, special, title } nebo { card, kind: 'karta', tier, special, title }; null = neplatný
    const giftRowView = (row) => {
        if (!isObject(row)) return null;
        const system = row.system === true;
        if (row.kind === 'karta') {
            const card = system ? cardFromPayload(row.payload) : null;
            return card ? { card, kind: 'karta', tier: Cards.tierOf(card.s), special: cardSpecial(card.s), title: SPECIES[card.sp].short } : null;
        }
        if (system && row.young === true) {
            const c = giftCreature(row.payload, true);
            if (!c) return null;
            return { c, kind: !c.hatched ? 'egg' : isAdult(c) ? 'tvor' : 'mlady', special: giftSpecial(c), title: c.hatched ? (c.name || SPECIES[c.sp].short) : eggName(c.eg) };
        }
        return giftView(row.payload);
    };
    // Karta z dárku od Mudrlanta do Sbírky karet (až po potvrzení serveru): stejně jako karta koupená na burze pod klíčem burza|<id dárku>
    // (barva a póza z dárku, album ka), pevný klíč odměny vym|<id dárku>: podruhé (druhé zařízení, ztracená odpověď) nic nepřidá.
    // Karta jde hned dál prodat či vyměnit. gift = { id, payload }; vrací { state, ok, key (klíč ve sbírce), fresh, card }
    const giftCardIn = (input, gift, today) => {
        const gid = String((gift && gift.id) || '').toLowerCase();
        if (!UUID.test(gid)) return fail(input, 'Neplatný dárek.');
        const key = `vym|${gid}`;
        const sbKey = `burza|${gid}`;
        if (has(input.g, key)) return { state: input, ok: true, key: sbKey, fresh: false, card: sbKey };
        const card = cardFromPayload(gift.payload);
        if (!card) return fail(input, 'Kartu se nepodařilo přečíst.');
        const state = clone(input);
        state.sb = { ...(state.sb || {}), [sbKey]: { ...card, d: today } };
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [card.s]: minDay((state.ka || {})[card.s], today) });
        grant(state, key, today, {});
        return { state, ok: true, key: sbKey, fresh: true, card: sbKey };
    };
    // Přijetí řádku ze schránky (Přijmout i srovnání se seznamem got): karta od Mudrlanta do Sbírky karet, tvor či vejce přes giftIn
    // (mladý tvor jen od Mudrlanta: volné hnízdo, Vánoční tvor krmítko, jinak čeká u babičky sovy). Vrací jako giftIn či giftCardIn.
    const giftRowIn = (input, row, today, now = Date.now()) => {
        if (!isObject(row)) return fail(input, 'Neplatný dárek.');
        if (row.kind === 'karta') return row.system === true ? giftCardIn(input, row, today) : fail(input, 'Neplatný dárek.');
        return giftIn(input, { id: row.id, from: row.from, creature: row.creature, payload: row.payload, young: row.system === true && row.young === true }, today, now);
    };

    // ----- Zkušební režim: Poslat do mého účtu. Co jde poslat: tvor či vejce (ref c:<id>), karta ze Sbírky karet (sb:<klíč>)
    // a karta tvora (kr:<id>:<styl>). Obsah bez údajů o péči, místě, darech a burze (server je stejně odebere a neznámé vlastnosti
    // odmítne); dospělému a mladému se dny růstu sečtou do gn, vejce přijde bez růstu. -----
    const SEND_DROP = ['dr', 'od', 'gk', 'kd', 'tz', 'mk', 'st', 'pet', 'at', 'pe', 'peAt', 'end', 'endDay', 'endCare', 'ps', 'w', 'done', 'sick', 'cured'];
    const kindOfCreature = (c) => (!c.hatched ? 'egg' : isAdult(c) ? 'tvor' : 'mlady');
    const creatureOk = (c) => Boolean(c) && c.w !== 'memory' && isReadySp(c.sp || 'sycek') && (!c.hatched || Boolean(c.sp));
    const cardOf = (sp, s, col, pose) => {
        const o = Cards.cleanPose(pose);
        return { sp, s, ...(col && col !== 'puvodni' && colorsFor(sp).includes(col) ? { c: col } : {}), ...(o && Object.keys(o).length ? { o } : {}) };
    };
    // Co jde poslat ze zkušebního Hnízda: [{ ref, kind, sp, s (styl karty), c (tvor), title }], nejdřív tvorové a vejce, pak karty
    const mudrlantItems = (state) => {
        const ids = Object.keys(state.c).filter(id => creatureOk(state.c[id])).sort();
        const creatures = ids.map(id => { const c = state.c[id]; return { ref: `c:${id}`, kind: kindOfCreature(c), sp: c.sp || '', c, title: c.hatched ? (c.name || SPECIES[c.sp].short) : eggName(c.eg) }; });
        const sb = Object.keys(state.sb || {}).sort().filter(key => { const e = state.sb[key]; return isObject(e) && isReadySp(e.sp) && Cards.isCardStyle(e.s); })
            .map(key => ({ ref: `sb:${key}`, kind: 'karta', sp: state.sb[key].sp, s: state.sb[key].s, title: SPECIES[state.sb[key].sp].short }));
        const kr = ids.filter(id => state.c[id].hatched).flatMap(id => Cards.ownedStyles(state.c[id].kr).map(s => ({ ref: `kr:${id}:${s}`, kind: 'karta', sp: state.c[id].sp, s, title: state.c[id].name || SPECIES[state.c[id].sp].short })));
        return [...creatures, ...sb, ...kr];
    };
    // Obsah pro dev_nest_grant: { ok, kind, payload } nebo { ok: false, reason }
    const mudrlantItem = (state, ref) => {
        const text = String(ref || '');
        if (text.startsWith('sb:')) {
            const e = (state.sb || {})[text.slice(3)];
            if (!isObject(e) || !isReadySp(e.sp) || !Cards.isCardStyle(e.s)) return { ok: false, reason: 'Tuhle kartu už nemáš.' };
            return { ok: true, kind: 'karta', payload: { v: 1, k: cardOf(e.sp, e.s, e.c, e.o) } };
        }
        if (text.startsWith('kr:')) {
            const [, id, s] = text.split(':');
            const c = state.c[id];
            if (!creatureOk(c) || !c.hatched || !c.kr || !(c.kr.s || {})[s]) return { ok: false, reason: 'Tuhle kartu už nemáš.' };
            return { ok: true, kind: 'karta', payload: { v: 1, k: cardOf(c.sp, s, c.col, c.kr.o) } };
        }
        const c = text.startsWith('c:') ? state.c[text.slice(2)] : null;
        if (!creatureOk(c)) return { ok: false, reason: 'Tenhle tvor tu už není.' };
        const kind = kindOfCreature(c);
        const out = clone(c);
        for (const key of SEND_DROP) delete out[key];
        if (out.kr) { delete out.kr.b; delete out.kr.g; }
        out.gn = kind === 'egg' ? 0 : Math.min(1000, growth(c));
        out.grown = []; out.boost = [];
        if (kind === 'egg') out.hatched = '';
        if (kind !== 'tvor') { delete out.adult; delete out.col; }
        return { ok: true, kind, payload: { v: 1, c: out } };
    };

    // ----- Vývojářský formulář (skládačka obsahu): form = { kind, s (tvar vejce), ec (barva vejce), sp, col (barva tvora či karty),
    // phase (mladý tvor 1 až 4), name, card (styl karty; '' = podle vzácnosti), pose { e, a } }. Vejce bez druhu se vylíhne podle
    // tvaru; vylíhnutý tvor dostane vejce podle druhu (super vzácný své vejce, vzácný kropenaté, jinak hladké). -----
    const shapeFor = (sp) => {
        const own = Object.keys(EGG_SHAPES).filter(s => EGG_SHAPES[s].sp === sp);
        if (own.length) return own.find(s => !EGG_SHAPES[s].season) || own[0];
        return SPECIES[sp] && SPECIES[sp].tier === 'vzacne' ? 'ovalne-kropenate' : 'ovalne-hladke';
    };
    const cleanFormName = (raw) => String(raw || '').replace(/[<>&"`\\{}\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    const mudrlantBuild = (form, today) => {
        const f = isObject(form) ? form : {};
        const kind = MUDRLANT_KINDS.includes(f.kind) ? f.kind : 'egg';
        const eggColor = has(EGG_COLORS, f.ec) ? f.ec : 'kremova';
        if (kind === 'egg') {
            const s = has(EGG_SHAPES, f.s) ? f.s : 'ovalne-hladke';
            const sp = EGG_SHAPES[s].sp || (isReadySp(f.sp) ? f.sp : '');
            return { kind, payload: { v: 1, c: { eg: { s, c: eggColor }, ...(sp ? { sp } : {}), got: today } } };
        }
        const sp = isReadySp(f.sp) ? f.sp : READY_IDS[0];
        const style = Cards.STYLE_IDS.includes(f.card) ? f.card : '';
        if (kind === 'karta') return { kind, payload: { v: 1, k: cardOf(sp, style || Cards.STYLE_IDS[0], f.col, f.pose) } };
        const grow = growOf(sp);
        const phase = Math.max(1, Math.min(4, Math.floor(Number(f.phase)) || 1));
        const name = cleanFormName(f.name);
        const c = { eg: { s: shapeFor(sp), c: eggColor }, sp, got: today, hatched: today, gn: kind === 'tvor' ? grow[5] : grow[phase] };
        if (name) c.name = name;
        if (kind === 'tvor' && colorsFor(sp).includes(f.col)) c.col = f.col;
        if (style) {
            const o = Cards.cleanPose(f.pose);
            c.card = style;
            c.kr = { s: { [style]: today }, ...(o && Object.keys(o).length ? { o } : {}) };
        }
        return { kind, payload: { v: 1, c } };
    };
    // Poznámka pro příjemce (či u nabídky pro správce): jeden řádek, nejvýš 200 znaků
    const mudrlantNote = (raw) => String(raw || '').replace(/\s+/g, ' ').trim().slice(0, MUDRLANT_NOTE_MAX);

    return { MUDRLANT_KINDS, MUDRLANT_NOTE_MAX, giftCardIn, giftRowIn, giftRowView, mudrlantBuild, mudrlantItem, mudrlantItems, mudrlantNote };
});
