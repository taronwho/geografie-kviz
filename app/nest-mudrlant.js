// Hnízdo: dárek a nabídky od Mudrlanta (docs/sovicka/34b-mudrlant.md), část logiky nest.js. Přijetí dárku od Mudrlanta ve schránce
// (mladý tvor, karta a balíček věcí, vajec, karet a balíčků karet navíc k vejci a dospělému), obsah pro vývojářský formulář správce
// (balíček karet na Burzu přes nest-balicky.js; skládačka: druh, vejce, barva, barva dospělého u vejce a mladého tvora, růst, jméno,
// styl karty a póza) a obsah tvora, vejce či karty ze zkušebního Hnízda (Poslat do mého účtu, bez údajů o péči). Server obsah přísně
// ověří (nest_admin_item, blok 60); tady se skládá tak, aby prošel. nest.js volá create(ctx) za částí výměn (nest-vymeny.js), výstupy
// jsou v API Nest.*. Čistá logika bez DOMu a bez sítě; v Node přes require, v prohlížeči se načte před nest.js.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestMudrlant = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        cardDay, Cards, cardFromPayload, cardSpecial, cleanReal, clone, colorsFor, EGG_COLORS, EGG_SHAPES, eggName, eggSpec, fail, giftCreature, giftIn, giftSpecial, giftView,
        grant, growOf, growth, has, hasColors, isAdult, isObject, isPackType, isReadySp, ITEMS, minDay, packBuild, packGiftIn, packGiftKey, packTypeName, packTypeText,
        Pomucky, READY_IDS, realOk, SPECIES
    } = ctx;
    // Druhy obsahu jako na serveru: vejce, dospělý tvor, mladý tvor, karta
    const MUDRLANT_KINDS = ['egg', 'tvor', 'mlady', 'karta'];
    const MUDRLANT_NOTE_MAX = 200;
    // Id dárku na serveru (uuid): karta z dárku leží ve Sbírce karet pod klíčem burza|<id>, který přijímá SB_KEY jen s 36 znaky
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

    // ----- Balíček od Mudrlanta (kind 'balicek', blok 64, 7. 12. 2026): peříčka a předměty z ITEMS (jídlo, péče, hračky, léky, vitamíny
    // a další posilovače, výbava, výzdoba, materiál). Obsah { "v": 1, "b": { "f": peříčka, "i": { id: počet } } }: nejvýš BOX_KINDS_MAX
    // druhů po 1 až BOX_N_MAX kusech, peříček 0 až BOX_F_MAX, aspoň něco. Stejně ho ověří server (nest_admin_box).
    // Blok 67 (přání správce 7. 12. 2026): v balíčku můžou být i vejce (e, nejvýš BOX_EGG_MAX, každé jako dárek vejce { eg, sp, got }),
    // karty (k, nejvýš BOX_CARD_MAX, jako dárek karta { sp, s, c, o }) a balíčky karet (p, nejvýš BOX_PACK_MAX typů, nest-balicky.js).
    // Takový obsah má verzi 2 ({ "v": 2, "b": { f, i, e, k, p } }), aby ho starší aplikace nepřijala bez vajec a karet (dárek
    // nezobrazí); balíček jen s peříčky a předměty zůstává ve verzi 1. Neplatné vejce, karta či typ = celý balíček nejde přečíst.
    // Schéma 104: i tvorové (t, nejvýš BOX_BEING_MAX, dospělí a mladí jako samostatný dárek), verze 3.
    // Schéma 105: i ochrana série a pomůcky (u, nest-pomucky.js), verze 4, jen v dárku. Klíč u má jen balíček, ve kterém nějaká je. -----
    const BOX_KINDS_MAX = 12;
    const BOX_N_MAX = 99;
    const BOX_F_MAX = 10000;
    const BOX_EGG_MAX = 5;
    const BOX_CARD_MAX = 5;
    const BOX_PACK_MAX = 3;
    const BOX_BEING_MAX = 3;
    const boxEggOk = (e) => isObject(e) && !e.hatched && Boolean(giftCreature({ v: 1, c: e }));
    const boxBeingOk = (c) => isObject(c) && Boolean(c.hatched) && Boolean(giftCreature({ v: 1, c }, true));
    const cleanBox = (raw, v = 4) => {
        if (!isObject(raw)) return null;
        const f = Number.isInteger(raw.f) && raw.f >= 0 && raw.f <= BOX_F_MAX ? raw.f : 0;
        const i = {};
        if (isObject(raw.i)) {
            for (const [id, n] of Object.entries(raw.i)) {
                if (!has(ITEMS, id) || !Number.isInteger(n) || n < 1 || n > BOX_N_MAX) continue;
                if (Object.keys(i).length >= BOX_KINDS_MAX) break;
                i[id] = n;
            }
        }
        const list = (key, max, from = 2) => (v >= from && raw[key] !== undefined ? (Array.isArray(raw[key]) && raw[key].length <= max ? raw[key] : null) : []);
        const e = list('e', BOX_EGG_MAX);
        const k = list('k', BOX_CARD_MAX);
        const p = list('p', BOX_PACK_MAX);
        const t = list('t', BOX_BEING_MAX, 3);
        const u = v >= 4 ? Pomucky.cleanPomucky(raw.u) : {};
        if (!u || !e || !k || !p || !t || !e.every(boxEggOk) || !k.every(card => cardFromPayload({ v: 1, k: card })) || !p.every(isPackType) || !t.every(boxBeingOk)) return null;
        const out = { f, i, e: clone(e), k: k.map(card => cardFromPayload({ v: 1, k: card })), p: p.slice(), t: clone(t), ...(Object.keys(u).length ? { u } : {}) };
        return f || Object.keys(i).length || e.length || k.length || p.length || t.length || out.u ? out : null;
    };
    const boxOf = (payload) => (isObject(payload) && [1, 2, 3, 4].includes(payload.v) ? cleanBox(payload.b, payload.v) : null);
    // Balíček překvapení (blok 68, jen na Burze): příznak "s": 1 v obsahu; obsah server ukáže jen správci a kupujícímu, ostatní
    // dostanou { "v": 1, "s": 1 }
    const boxSurpriseOf = (payload) => isObject(payload) && payload.s === 1;
    // Obsah pro dev_nest_grant a dev_market_system_offer: { kind: 'balicek', payload } nebo null (prázdný balíček); surprise = balíček
    // překvapení (jen nabídka na Burze, dárek ho nezná)
    const boxBuild = (raw, surprise = false) => {
        const b = cleanBox(raw);
        if (!b) return null;
        const more = b.e.length || b.k.length || b.p.length;
        return {
            kind: 'balicek',
            payload: {
                v: b.u ? 4 : b.t.length ? 3 : more ? 2 : 1,
                b: {
                    ...(b.f ? { f: b.f } : {}), ...(Object.keys(b.i).length ? { i: b.i } : {}),
                    ...(b.e.length ? { e: b.e } : {}), ...(b.k.length ? { k: b.k } : {}), ...(b.p.length ? { p: b.p } : {}),
                    ...(b.t.length ? { t: b.t } : {}), ...(b.u ? { u: b.u } : {})
                },
                ...(surprise ? { s: 1 } : {})
            }
        };
    };
    const czech = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    // „12 věcí a 50 peříček“, „4 věci, 2 vejce, 1 karta a 50 peříček“
    const boxText = (b) => {
        if (!b) return '';
        const n = Object.values(b.i || {}).reduce((sum, k) => sum + k, 0);
        const e = (b.e || []).length;
        const k = (b.k || []).length;
        const p = (b.p || []).length;
        const t = (b.t || []).length;
        const parts = [n ? czech(n, 'věc', 'věci', 'věcí') : '', e ? czech(e, 'vejce', 'vejce', 'vajec') : '', t ? czech(t, 'tvor', 'tvorové', 'tvorů') : '', k ? czech(k, 'karta', 'karty', 'karet') : '',
            p ? czech(p, 'balíček karet', 'balíčky karet', 'balíčků karet') : '', ...Pomucky.pomuckyParts(b.u), b.f ? czech(b.f, 'peříčko', 'peříčka', 'peříček') : ''].filter(Boolean);
        return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} a ${parts[parts.length - 1]}` : parts.join('');
    };
    // Překvapení (tlačítko ve formuláři správce): pestrý balíček z jídla, péče, léku, posilovače, občas lékárničky a ozdoby, materiálu
    // a peříček. rnd = náhoda 0 až 1 (v testu pevná). Jen předměty pro všechny druhy (bez only) a bez sezónních ozdob.
    const boxSurprise = (rnd = Math.random) => {
        const pick = (list) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
        const span = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
        const all = Object.keys(ITEMS).filter(id => !ITEMS[id].only && !ITEMS[id].season);
        const of = (test) => all.filter(id => test(ITEMS[id]));
        const i = {};
        const add = (list, lo, hi) => { const free = list.filter(id => !i[id]); if (free.length) i[pick(free)] = span(lo, hi); };
        const food = of(t => t.need === 'hlad');
        add(food, 3, 6); add(food, 2, 5);
        add(of(t => ['cistota', 'nalada', 'odpocinek'].includes(t.need)), 2, 4);
        add(of(t => t.tier === 'lek'), 1, 2);
        add(of(t => Boolean(t.boost)), 1, 2);
        if (rnd() < 0.3) i.lekarnicka = 1;
        if (rnd() < 0.4) add(of(t => t.tier === 'deco'), 1, 1);
        add(of(t => t.tier === 'mat'), 3, 8);
        return { f: 5 * span(4, 16), i };
    };

    // Balíček jen s jedním druhem pomůcky (samotný dárek Pomůcka, i zbytek dárku ve schránce): { id, n }, jinak null
    const soloPomucka = (b) => {
        const ids = Object.keys((b && b.u) || {});
        const other = b && (b.f || Object.keys(b.i || {}).length || ['e', 'k', 'p', 't'].some(key => (b[key] || []).length));
        return ids.length === 1 && !other ? { id: ids[0], n: b.u[ids[0]] } : null;
    };
    // Nabídka balíčku na Burze (blok 68, jako marketView): { kind: 'balicek', cls: 'balicek', box (null = překvapení, obsah skrytý),
    // surprise, title, text (obsah slovy), special: '' } nebo null
    const BOX_TITLE = 'Balíček věcí';
    const BOX_SURPRISE_TITLE = 'Balíček překvapení';
    const boxOfferView = (payload) => {
        const surprise = boxSurpriseOf(payload);
        const box = boxOf(payload);
        // Pomůcky na Burzu nejdou (server je odmítne)
        if (box && box.u) return null;
        if (!box && !(surprise && isObject(payload) && payload.b === undefined)) return null;
        return { kind: 'balicek', cls: 'balicek', box, surprise, title: surprise ? BOX_SURPRISE_TITLE : BOX_TITLE, text: boxText(box), special: '' };
    };

    // ----- Schránka: dárek od Mudrlanta (system) může být i mladý tvor (young) a karta (kind 'karta'); od přátel jen vejce a dospělý -----
    // Náhled dárku: { c, kind: egg | tvor | mlady, special, title } nebo { card, kind: 'karta', tier, special, title }; null = neplatný
    const giftRowView = (row) => {
        if (!isObject(row)) return null;
        const system = row.system === true;
        if (row.kind === 'balicek') {
            const box = system ? boxOf(row.payload) : null;
            // Samotný balíček karet (dárek Balíček karet) se jmenuje podle svého obalu
            if (box && box.p.length === 1 && boxText(box) === '1 balíček karet') return { kind: 'balicek', box, pack: box.p[0], title: packTypeName(box.p[0]), text: packTypeText(box.p[0]) };
            // Samotná ochrana série či pomůcka se jmenuje podle sebe (nest-pomucky.js)
            const solo = soloPomucka(box);
            if (solo) return { kind: 'balicek', box, pomucka: solo.id, n: solo.n, title: `${Pomucky.POMUCKY[solo.id].name}${solo.n > 1 ? ` ${solo.n}×` : ''}`, text: Pomucky.pomuckaGroup(solo.id) };
            return box ? { kind: 'balicek', box, title: 'Balíček od Mudrlanta', text: boxText(box) } : null;
        }
        if (row.kind === 'karta') {
            const card = system ? cardFromPayload(row.payload) : null;
            return card ? { card, kind: 'karta', tier: Cards.tierOf(card.s), special: cardSpecial(card.s), title: SPECIES[card.sp].short } : null;
        }
        if (system && row.young === true) {
            const c = giftCreature(row.payload, true);
            if (!c) return null;
            return { c, kind: !c.hatched ? 'egg' : isAdult(c) ? 'tvor' : 'mlady', special: giftSpecial(c), title: c.hatched ? (c.name || SPECIES[c.sp].short) : eggName(c) };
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
        state.sb = { ...(state.sb || {}), [sbKey]: { ...card, d: cardDay(card.sp, gift.created_at, today) } };
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [card.s]: minDay((state.ka || {})[card.s], today) });
        grant(state, key, today, {});
        return { state, ok: true, key: sbKey, fresh: true, card: sbKey };
    };
    // Karta z balíčku od Mudrlanta: klíč ve Sbírce karet ve tvaru uuid (burza|<id dárku>, jen znak verze uuid nahradí a až e podle pořadí
    // karty), takže se nepotká s kartou z nabídky ani z dárku (uuid verze 4) a SB_KEY ho přijme
    const boxCardKey = (gid, n) => `burza|${gid.slice(0, 14)}${'abcde'[n] || 'e'}${gid.slice(15)}`;
    // Balíček do zásoby Hnízda (až po potvrzení serveru) jako odměna pod pevným klíčem vym|<id dárku>: podruhé (druhé zařízení,
    // ztracená odpověď) nic nepřidá. Běžné předměty nad stropem zásoby se promění v peříčka (grant). Vejce z balíčku jako dárek vejce
    // (giftIn pod klíčem vym|<id dárku>-v<pořadí>: do skladu i nad limit, nevychladne), karty do Sbírky karet (boxCardKey, album ka)
    // a balíčky karet mezi balíčky v Hnízdě (nest-balicky.js), všechno naráz. Vrací { state, ok, fresh, key, box (co v balíčku bylo),
    // got: { f, i (co opravdu přibylo), e: [{ id, c }], k: [{ key, card }], p: [{ key, t }], t: [{ id, c }] } }. Tvorové z balíčku (t, schéma 104)
    // jako dárek tvor pod klíčem vym|<id dárku>-t<pořadí>: dospělý do Sovího lesa, mladý do volného hnízda, jinak čeká u babičky sovy.
    // Pomůcky a ochranu série (u) připsal server, sem se jen vrátí v got.u, ať je rozbalení ukáže.
    // Společné přijetí balíčku: where = 'dar' (dárek, klíč vym|<id>) nebo 'burza' (koupený či vyhraný na Burze, klíč burzak|<id nabídky>,
    // balíčky karet <typ>|burza-<id>-<pořadí> s původem Z Burzy); vejce vždy jako dárek vejce pod vym|<id>-v<pořadí>
    const boxIn = (input, src, today, now, where) => {
        const gid = String((src && src.id) || '').toLowerCase();
        if (!UUID.test(gid)) return fail(input, where === 'burza' ? 'Neplatná nabídka.' : 'Neplatný dárek.');
        const key = where === 'burza' ? `burzak|${gid}` : `vym|${gid}`;
        const box = boxOf(src.payload);
        const cards = box ? box.k.map((card, n) => ({ key: boxCardKey(gid, n), card })) : [];
        const packs = box ? box.p.map((t, n) => ({ key: packGiftKey(t, gid, n, where), t })) : [];
        if (has(input.g, key)) {
            const g = input.g[key];
            const eggs = box ? box.e.map(c => ({ id: '', c: giftCreature({ v: 1, c }) })) : [];
            const beings = box ? box.t.map(c => ({ id: '', c: giftCreature({ v: 1, c }, true) })) : [];
            return { state: input, ok: true, fresh: false, key, box, got: { f: g.f || 0, i: g.i || {}, e: eggs, k: cards, p: packs, t: beings, ...(box && box.u ? { u: box.u } : {}) } };
        }
        if (!box) return fail(input, 'Balíček se nepodařilo přečíst.');
        let state = clone(input);
        const eggs = [];
        const beings = [];
        const from = where === 'burza' ? 'Mudrlant' : src.from || 'Mudrlant';
        for (const [letter, list, out] of [['v', box.e, eggs], ['t', box.t, beings]]) {
            for (let n = 0; n < list.length; n++) {
                const creature = `${String(src.creature || 'mudrlant').slice(0, 36)}-${letter}${n}`;
                const r = giftIn(state, { id: `${gid}-${letter}${n}`, from, creature, payload: { v: 1, c: list[n] }, young: letter === 't', take: true }, today, now);
                if (!r.ok) return fail(input, 'Balíček se nepodařilo přečíst.');
                state = r.state;
                out.push({ id: r.id, c: state.c[r.id] });
            }
        }
        if (cards.length) {
            state.sb = { ...(state.sb || {}) };
            const ka = { ...(state.ka || {}) };
            for (const { key: sbKey, card } of cards) {
                state.sb[sbKey] = { ...card, d: cardDay(card.sp, src.created_at, today) };
                ka[card.s] = minDay(ka[card.s], today);
            }
            state.ka = Cards.cleanAlbum(ka);
        }
        packGiftIn(state, box.p, gid, today, where);
        const out = grant(state, key, today, { f: box.f, i: box.i });
        if (!out) return fail(input, 'Balíček teď otevřít nejde.');
        return { state, ok: true, fresh: true, key, box, got: { f: out.f || 0, i: out.i || {}, e: eggs, k: cards, p: packs, t: beings, ...(box.u ? { u: box.u } : {}) } };
    };
    const giftBoxIn = (input, gift, today, now = Date.now()) => boxIn(input, gift, today, now, 'dar');
    // Balíček koupený či vyhraný na Burze (blok 68, až po potvrzení serveru, Nest.marketBuy): obsah jako u dárku Balíček, ale pod klíčem
    // odměny burzak|<id nabídky> (nest_market_mine ho bere za převzatý), podruhé nic. row = { id, creature, payload (celý obsah od serveru) }.
    // Vrací jako giftBoxIn a navíc id: '' (jako ostatní koupě)
    const boxMarketIn = (input, row, today, now = Date.now()) => ({ id: '', ...boxIn(input, row, today, now, 'burza') });
    // Přijetí řádku ze schránky (Přijmout i srovnání se seznamem got): karta od Mudrlanta do Sbírky karet, tvor či vejce přes giftIn
    // (mladý tvor jen od Mudrlanta: volné hnízdo, Vánoční tvor krmítko, jinak čeká u babičky sovy), balíček přes giftBoxIn.
    // Vrací jako giftIn, giftCardIn či giftBoxIn.
    const giftRowIn = (input, row, today, now = Date.now()) => {
        if (!isObject(row)) return fail(input, 'Neplatný dárek.');
        if (row.kind === 'karta') return row.system === true ? giftCardIn(input, row, today) : fail(input, 'Neplatný dárek.');
        if (row.kind === 'balicek') return row.system === true ? giftBoxIn(input, row, today) : fail(input, 'Neplatný dárek.');
        return giftIn(input, { id: row.id, from: row.from, creature: row.creature, payload: row.payload, young: row.system === true && row.young === true, take: row.system === true, made: row.created_at }, today, now);
    };

    // ----- Zkušební režim: Poslat do mého účtu. Co jde poslat: tvor či vejce (ref c:<id>), karta ze Sbírky karet (sb:<klíč>)
    // a karta tvora (kr:<id>:<styl>). Obsah bez údajů o péči, místě, darech a burze (server je stejně odebere a neznámé vlastnosti
    // odmítne); dospělému a mladému se dny růstu sečtou do gn, vejce přijde bez růstu. Jméno jde s tvorem, rodné jméno (rn) a zvykání
    // (nz, oddíl 41) ne: server (nest_admin_item) je nezná, rodné jméno si příjemce doplní ze jména (cleanJmeno). Barva dospělého
    // předem zvolená u vejce či mladého tvora (col, schéma 70) jde s ním, jen když druh je známý a barvu má; karta mladšího tvora
    // je v původní barvě (barva se ukáže až v dospělosti). Pošlou se jen vlastnosti, které server zná (SEND_KEYS jako nest_admin_item):
    // co patří jen k místu a hře tady (domovy, třpyt, nálada a podobně), zůstane a tvor si to u příjemce založí znovu. -----
    const SEND_DROP = ['dr', 'od', 'gk', 'kd', 'tz', 'tk', 'mk', 'st', 'pet', 'at', 'pe', 'peAt', 'end', 'endDay', 'endCare', 'ps', 'w', 'done', 'sick', 'cured', 'rn', 'nz'];
    const SEND_KEYS = ['eg', 'sp', 'got', 'hatched', 'grown', 'gn', 'boost', 'name', 'nameAt', 'adult', 'tr', 'col', 'fv', 'ln', 'sk', 'sb', 'skd', 'pk', 'kp', 'ob', 'lt', 'zn', 'no',
        'card', 'kr', 'ke', 'mw', 'mwd', 'bal', 'dk', 'dp', 're'];
    const kindOfCreature = (c) => (!c.hatched ? 'egg' : isAdult(c) ? 'tvor' : 'mlady');
    const creatureOk = (c) => Boolean(c) && c.w !== 'memory' && isReadySp(c.sp || 'sycek') && (!c.hatched || Boolean(c.sp));
    const cardOf = (sp, s, col, pose) => {
        const o = Cards.cleanPose(pose);
        return { sp, s, ...(col && col !== 'puvodni' && colorsFor(sp).includes(col) ? { c: col } : {}), ...(o && Object.keys(o).length ? { o } : {}) };
    };
    // Co jde poslat ze zkušebního Hnízda: [{ ref, kind, sp, s (styl karty), c (tvor), title }], nejdřív tvorové a vejce, pak karty
    const mudrlantItems = (state) => {
        const ids = Object.keys(state.c).filter(id => creatureOk(state.c[id])).sort();
        const creatures = ids.map(id => { const c = state.c[id]; return { ref: `c:${id}`, kind: kindOfCreature(c), sp: c.sp || '', c, title: c.hatched ? (c.name || SPECIES[c.sp].short) : eggName(c) }; });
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
            return { ok: true, kind: 'karta', payload: { v: 1, k: cardOf(c.sp, s, isAdult(c) ? c.col : '', c.kr.o) } };
        }
        const c = text.startsWith('c:') ? state.c[text.slice(2)] : null;
        if (!creatureOk(c)) return { ok: false, reason: 'Tenhle tvor tu už není.' };
        const kind = kindOfCreature(c);
        const out = clone(c);
        for (const key of Object.keys(out)) if (SEND_DROP.includes(key) || !SEND_KEYS.includes(key)) delete out[key];
        if (out.re) out.re.k = Math.min(999, out.re.k);
        if (out.kr) { delete out.kr.b; delete out.kr.g; }
        out.gn = kind === 'egg' ? 0 : Math.min(1000, growth(c));
        out.grown = []; out.boost = [];
        if (kind === 'egg') out.hatched = '';
        if (kind !== 'tvor') delete out.adult;
        if (kind !== 'tvor' && !adultColOk(out.sp || (EGG_SHAPES[out.eg && out.eg.s] || {}).sp || (out.re && out.re.f ? out.re.s : ''), out.col)) delete out.col;
        if (kind === 'tvor' || !Cards.isCardStyle(out.dk)) delete out.dk;
        if (kind === 'tvor' || !isObject(out.dp)) delete out.dp;
        return { ok: true, kind, payload: { v: 1, c: out } };
    };

    // ----- Vývojářský formulář (skládačka obsahu): form = { kind, s (tvar vejce), ec (barva vejce), sp, col (barva tvora či karty),
    // ac (barva dospělého u vejce a mladého tvora, schéma 70; '' = náhodná jako dřív), phase (mladý tvor 1 až 4), name, card (styl
    // karty; '' = podle vzácnosti), pose { e, a }, dk (karta v dospělosti u vejce a mladého tvora, blok 72; '' = los jako dřív),
    // dp (póza té karty { e, a, f, z, t }, schéma 120, {} = obyčejná; bez ní padne náhodně jako dřív) }. Vejce bez druhu se vylíhne podle tvaru; vylíhnutý tvor dostane vejce podle druhu
    // (super vzácný své vejce, vzácný kropenaté, jinak hladké). Barva dospělého jen u známého druhu, který barvy má (hasColors).
    // Schéma 104: skutečné vejce druhu (re = druh s přírodním vejcem, REAL_IDS). Vylíhne se z něj jistě ten druh (re.f) a do vylíhnutí se
    // hráči nikde neprozradí (c.sp zůstane prázdné). nt = nátěr: 'hrac' (vybere si ho hráč v okně převzetí jako u každého nového vejce),
    // 'prirodni' (bez nátěru) a 'nater' (nabarvené vzorem s a barvou ec, mudrlantPaint ho vylosuje podle vzácnosti). -----
    const MUDRLANT_PAINTS = ['hrac', 'prirodni', 'nater'];
    // Náhodný nátěr skutečného vejce druhu sp jako u nového vejce ve hře (eggSpec podle vzácnosti): { s, ec }; rnd = náhoda 0 až 1
    const mudrlantPaint = (sp, rnd = Math.random) => {
        const spec = eggSpec(`nater-${rnd()}`, 'mudrlant', SPECIES[sp] && SPECIES[sp].tier === 'vzacne' ? 'vzacne' : 'bezne');
        return { s: spec.s, ec: spec.c };
    };
    // Druh, který z vejce, mladého či dospělého ve skládačce bude ('' = rozhodne až líhnutí): podle něj jdou vybrat barvy dospělého
    const mudrlantAdultSp = (form) => {
        const f = isObject(form) ? form : {};
        if (f.kind && f.kind !== 'egg') return isReadySp(f.sp) ? f.sp : READY_IDS[0];
        if (realOk(f.re)) return f.re;
        return (EGG_SHAPES[f.s] || {}).sp || (isReadySp(f.sp) ? f.sp : '');
    };
    const adultPose = (f) => (isObject(f.dp) ? { dp: Cards.cleanPose(f.dp) } : {});
    const adultColOk = (sp, col) => Boolean(sp) && hasColors(sp) && colorsFor(sp).includes(col);
    const shapeFor = (sp) => {
        const own = Object.keys(EGG_SHAPES).filter(s => (EGG_SHAPES[s].sp === sp || EGG_SHAPES[s].alt === sp) && !EGG_SHAPES[s].old);
        if (own.length) return own.find(s => !EGG_SHAPES[s].season) || own[0];
        return SPECIES[sp] && SPECIES[sp].tier === 'vzacne' ? 'ovalne-kropenate' : 'ovalne-hladke';
    };
    const cleanFormName = (raw) => String(raw || '').replace(/[<>&"`\\{}\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    // Balíček karet na Burzu (kind 'pack', nest-balicky.js): form = { kind: 'pack', pt: typ }
    const mudrlantBuild = (form, today) => {
        const f = isObject(form) ? form : {};
        if (f.kind === 'pack') return packBuild(isPackType(f.pt) ? f.pt : 'liga');
        const kind = MUDRLANT_KINDS.includes(f.kind) ? f.kind : 'egg';
        const eggColor = has(EGG_COLORS, f.ec) ? f.ec : 'kremova';
        if (kind === 'egg' && realOk(f.re)) {
            const t = SPECIES[f.re].tier;
            const own = has(EGG_SHAPES, f.s) && EGG_SHAPES[f.s].tier === t && !EGG_SHAPES[f.s].sp;
            const nt = MUDRLANT_PAINTS.includes(f.nt) ? f.nt : 'hrac';
            const re = { s: f.re, t, n: nt === 'nater' ? 1 : 0, k: 0, p: 0, v: nt === 'hrac' ? 0 : 1, f: 1 };
            return { kind, payload: { v: 1, c: { eg: { s: own ? f.s : shapeFor(f.re), c: eggColor }, re, ...(adultColOk(f.re, f.ac) ? { col: f.ac } : {}), ...(Cards.isCardStyle(f.dk) ? { dk: f.dk } : {}), ...adultPose(f), got: today } } };
        }
        if (kind === 'egg') {
            const s = has(EGG_SHAPES, f.s) ? f.s : 'ovalne-hladke';
            const sp = EGG_SHAPES[s].sp || (isReadySp(f.sp) ? f.sp : '');
            return { kind, payload: { v: 1, c: { eg: { s, c: eggColor }, ...(sp ? { sp } : {}), ...(adultColOk(sp, f.ac) ? { col: f.ac } : {}), ...(Cards.isCardStyle(f.dk) ? { dk: f.dk } : {}), ...adultPose(f), got: today } } };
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
        if (kind === 'mlady' && adultColOk(sp, f.ac)) c.col = f.ac;
        if (kind === 'mlady' && Cards.isCardStyle(f.dk)) c.dk = f.dk;
        if (kind === 'mlady') Object.assign(c, adultPose(f));
        if (style) {
            const o = Cards.cleanPose(f.pose);
            c.card = style;
            c.kr = { s: { [style]: today }, ...(o && Object.keys(o).length ? { o } : {}) };
        }
        return { kind, payload: { v: 1, c } };
    };
    // Dárek z formuláře: jako mudrlantBuild, jen balíček karet (kind 'pack') jde do schránky jako Balíček s jediným balíčkem karet a pomůcka
    // (kind 'pomucka', pom = druh, pn = počet) jako Balíček jen s ní
    // (druh 'balicek', server ho zná od schématu 67). Vrací { kind, payload } nebo null
    const mudrlantGift = (form, today) => {
        if (isObject(form) && form.kind === 'pack') return boxBuild({ p: [isPackType(form.pt) ? form.pt : 'liga'] });
        if (isObject(form) && form.kind === 'pomucka') {
            const id = Pomucky.isPomucka(form.pom) ? form.pom : Pomucky.POMUCKA_IDS[0];
            return boxBuild({ u: { [id]: Math.max(1, Math.min(Pomucky.POMUCKY[id].max, Math.floor(Number(form.pn)) || 1)) } });
        }
        return mudrlantBuild(form, today);
    };
    // Úprava nabídky na Burze (blok 68): skládačka předvyplněná z obsahu vystavené nabídky. Vrací { form (jako pro mudrlantBuild),
    // box (obsah balíčku věcí pro skládačku balíčku, jinak null), surprise } nebo null (obsah, který skládačka neumí). Jméno tvora
    // zůstane (blok 68: jde s tvorem i na Burzu), mladý tvor dostane fázi podle dnů růstu. Barva dospělého (ac), karta v dospělosti (dk)
    // a její póza (dp, jen když je vybraná) u vejce a mladého.
    const mudrlantForm = (kind, payload) => {
        if (kind === 'balicek') {
            const box = boxOf(payload);
            return box ? { form: { kind }, box, surprise: boxSurpriseOf(payload) } : null;
        }
        if (kind === 'pack') { const t = isObject(payload) && isObject(payload.p) && isPackType(payload.p.t) ? payload.p.t : ''; return t ? { form: { kind, pt: t }, box: null, surprise: false } : null; }
        if (kind === 'karta') {
            const card = cardFromPayload(payload);
            if (!card) return null;
            const o = card.o || {};
            return { form: { kind, sp: card.sp, col: card.c || 'puvodni', card: card.s, pose: o.a || o.e || '' }, box: null, surprise: false };
        }
        const c = isObject(payload) && isObject(payload.c) ? payload.c : null;
        if (!MUDRLANT_KINDS.includes(kind) || !c || !isObject(c.eg) || !has(EGG_SHAPES, c.eg.s)) return null;
        const ec = has(EGG_COLORS, c.eg.c) ? c.eg.c : 'kremova';
        const egSp = isReadySp(c.sp) ? c.sp : '';
        const re = kind === 'egg' ? cleanReal(c.re, c.eg) : null;
        const ac = kind !== 'tvor' && adultColOk(egSp || EGG_SHAPES[c.eg.s].sp || (re ? re.s : ''), c.col) ? c.col : '';
        const dk = kind !== 'tvor' && Cards.isCardStyle(c.dk) ? c.dk : '';
        const dp = kind !== 'tvor' ? adultPose(c) : {};
        if (re) return { form: { kind, re: re.s, nt: re.n ? 'nater' : re.v ? 'prirodni' : 'hrac', s: c.eg.s, ec, sp: '', ac, dk, ...dp }, box: null, surprise: false };
        if (kind === 'egg') return { form: { kind, s: c.eg.s, ec, sp: egSp, ac, dk, ...dp }, box: null, surprise: false };
        if (!isReadySp(c.sp)) return null;
        const grow = growOf(c.sp);
        const gn = Number(c.gn) || 0;
        const phase = [4, 3, 2, 1].find(p => gn >= grow[p]) || 1;
        const style = Cards.STYLE_IDS.includes(c.card) ? c.card : '';
        const o = (style && isObject(c.kr) && isObject(c.kr.o)) ? c.kr.o : {};
        return { form: { kind, sp: c.sp, ec, ...(kind === 'tvor' ? { col: c.col || 'puvodni' } : { ac, dk, ...dp }), phase, name: cleanFormName(c.name), card: style, pose: o.a || o.e || '' }, box: null, surprise: false };
    };
    // Poznámka pro příjemce (či u nabídky pro správce): jeden řádek, nejvýš 200 znaků
    const mudrlantNote = (raw) => String(raw || '').replace(/\s+/g, ' ').trim().slice(0, MUDRLANT_NOTE_MAX);

    return {
        BOX_BEING_MAX, BOX_CARD_MAX, BOX_EGG_MAX, BOX_F_MAX, BOX_KINDS_MAX, BOX_N_MAX, BOX_PACK_MAX, BOX_SURPRISE_TITLE, BOX_TITLE, MUDRLANT_KINDS, MUDRLANT_NOTE_MAX,
        MUDRLANT_PAINTS, SEND_KEYS, boxBuild, boxCardKey, boxMarketIn, boxOf, boxOfferView, boxSurprise, boxSurpriseOf, boxText, cleanBox, giftBoxIn, giftCardIn, giftRowIn,
        giftRowView, mudrlantAdultSp, mudrlantBuild, mudrlantForm, mudrlantGift, mudrlantItem, mudrlantItems, mudrlantNote, mudrlantPaint, soloPomucka
    };
});
