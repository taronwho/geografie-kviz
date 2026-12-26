// Karetní duel v Hnízdě (docs/sovicka/85-karetni-duel.md, oddíl 85.33): jak je tvor silný v duelu. Záložka Duel v profilu tvora,
// duelová strana karty v albu, řádek síly na Burze a řádky do oken Talent a Moudrost. Jen skládá HTML z karty, čísel enginu a vět
// z duel-texty.js, nic nepočítá po svém. Kde se co ukáže a klepnutí má nest-duel-ui.js, které je v aplikaci pro všechny. Tenhle
// soubor se načte jen tomu, kdo duel smí hrát (duel-nacteni.js loadCards).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./nest.js') : root.MudrlantNest,
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-balicek.js') : root.MudrlantDuelBalicek,
        isNode ? require('./duel-hnizdo.js') : root.MudrlantDuelHnizdo,
        isNode ? require('./duel-karta-alba-ui.js') : root.MudrlantDuelAlba,
        isNode ? require('./duel-texty.js') : root.MudrlantDuelTexty,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelProfil = api;
})(typeof self !== 'undefined' ? self : this, (Nest, K, Duel, Balicek, Hnizdo, Alba, Texty, Karta) => {
    'use strict';
    const { esc, cap } = Karta;

    // --- Karta ---
    // Tvor z Hnízda i z nabídky na Burze: karta, jakou by měl v balíčku. data = podklad karty z alba ze stejného stavu, takže se karta
    // nakreslí, i když tvor v Hnízdě hráče není. Vejce, vzpomínka a druh, který v duelu není, kartu nemají (null)
    const withData = (state, card, today) => { const out = Alba.withLook(state, card, today); const data = Alba.ownData(state, card, today); return data ? { ...out, data } : out; };
    const ofCreature = (state, id, today) => { const entry = Hnizdo.entryOf(state, id, today); return entry ? withData(state, Balicek.cardOf(entry), today) : null; };
    // Karta ze Sbírky karet: základní síla druhu
    const ofCollection = (state, key, today) => { const e = state && state.sb ? state.sb[key] : null; return e && K.SPECIES[e.sp] ? withData(state, { id: e.sp, own: false, st: 1, src: 'sbirka', ref: key }, today) : null; };

    // --- Odkud je síla: rozdíly mezi kartou druhu, dospělým tvorem a tvorem s hvězdičkami, spočítané enginem ---
    const more = (from, to) => [to.a > from.a ? `útok o ${to.a - from.a} vyšší` : '', to.h > from.h ? `výdrž o ${to.h - from.h} vyšší` : ''].filter(Boolean).join(' a ');
    const starsText = (n) => '★'.repeat(n);
    const sources = (card) => {
        const kind = Duel.creatureStats({ id: card.id, own: false, st: 1 });
        const grown = Duel.creatureStats({ id: card.id, own: true, st: 1 });
        const full = Duel.creatureStats({ id: card.id, own: card.own, st: card.st });
        const rows = [{ key: 'druh', label: `Druh ${Karta.nameOf(card.id)}`, text: `útok ${kind.a} a výdrž ${kind.h}` }];
        if (card.src === 'sbirka') return rows;
        const age = more(kind, grown);
        if (!card.own) return age ? [...rows, { key: 'vek', label: 'Mládě', text: `až bude dospívat, bude mít ${age}` }] : rows;
        if (age) rows.push({ key: 'vek', label: card.phase >= 5 ? 'Dospělý tvor' : 'Dospívající tvor', text: age });
        rows.push({ key: 'talent', stars: card.st, label: `Talent ${starsText(card.st)}`, text: talentText(card, more(grown, full)) });
        return rows;
    };
    // Co dělají hvězdičky talentu teď, u jedné hvězdičky co přibude s druhou
    const talentText = (card, stats = '') => {
        const bonus = Texty.starBonus(card);
        if (stats || bonus) return [stats, bonus ? `${bonus}, když správně odpovíš` : ''].filter(Boolean).join(' a ');
        const next = Texty.starBonus({ ...card, own: true, st: 2 });
        return next ? `s druhou hvězdičkou ${next}, když správně odpovíš` : '';
    };

    // --- Kousky ---
    // Lov podle skupin krátce: na koho útočí silněji a proti komu se hůř brání. Bezobratlí a ptáci se loví navzájem, proto je v řádku
    // vždy i směr (útok na, obrana proti), jinak by byl tvor „silnější i slabší proti ptákům“
    const listOf = (groups, tvar) => { const names = groups.flatMap(g => Texty.GROUP[g][tvar].split(' a ')); return names.length > 1 ? `${names.slice(0, -1).join(', ')} a ${names[names.length - 1]}` : names[0]; };
    const versus = (key, title, groups, tvar) => (groups.length ? `<p class="dp-vs" data-duel-vs="${key}"><span class="dp-medals">${groups.map(g => Karta.medal(g, 'dp-medal')).join('')}</span><span><b>${title}</b> ${esc(listOf(groups, tvar))}</span></p>` : '');
    const versusHtml = (card) => versus('silny', 'Silnější útok na', Texty.preyOf(card.id), 'koho') + versus('slaby', 'Slabší obrana proti', Texty.huntersOf(card.id), 'proti');
    const groupHtml = (card) => `<p class="dp-vs" data-duel-group><span class="dp-medals">${Karta.medal(Karta.groupOf(card.id), 'dp-medal')}</span><b>${esc(Texty.groupLabel(card.id))}</b></p>`;
    const sourceHtml = (row) => `<p data-duel-source="${row.key}"><b>${esc(row.label)}:</b> ${esc(row.text)}</p>`;

    // --- Záložka Duel v profilu tvora ---
    // Karta jde ťuknout: celé vysvětlení jako ve hře po podržení. Tlačítko Hrát karetní duel je dole v akcích profilu (nest-profile.js)
    const tabHtml = (card) => Texty.glueHtml(`<div data-profile-panel="d" data-duel-tab="${esc(card.id)}" class="dp flex flex-col gap-1.5 short:gap-1">
            <div class="dp-top">
                <button type="button" data-duel-detail-open class="dp-card" aria-label="${esc(`Celé vysvětlení karty: ${Karta.labelOf(card)}`)}">${Karta.face(card)}<span class="dp-lens" aria-hidden="true"><i data-lucide="info"></i></span></button>
                <div class="dp-facts">${Karta.statsHtml(card)}${groupHtml(card)}${versusHtml(card)}</div>
            </div>
            <div class="hn-panel dp-box"><h3 class="hn-ink">Co umí</h3><p class="hn-ink-2" data-duel-umi>${esc(Texty.short(card))}</p></div>
            <div class="hn-panel dp-box hn-ink-2" data-duel-sources><h3 class="hn-ink">Odkud je síla</h3>${sources(card).map(sourceHtml).join('')}</div>
        </div>`);
    // Celé vysvětlení karty stejné jako ve hře po podržení karty, ve vrstvě přes okno profilu (.hn-zoom)
    const detailHtml = (card) => Texty.glueHtml(`<div class="hn-zoom dp-zoom" role="group" aria-label="${esc(`Karta v duelu: ${Karta.nameOf(card.id)}`)}" data-duel-card-detail="${esc(card.id)}"><div class="hn-zoom-dim" data-zoom-close></div>
            <div class="du-box">${Karta.detail(card)}<div class="dv-actions"><button type="button" class="dv-go dv-go-light" data-zoom-close data-x-back>Zavřít</button></div></div></div>`);
    const mountDetail = (root, card, options) => Karta.mountDetail(root, card, options);

    // --- Duelová strana karty v albu: leží na rubu zvětšené karty místo loga ---
    const backHtml = (card) => Texty.glueHtml(`<span class="dp-back" data-duel-back="${esc(card.id)}">
            <b class="dp-back-name">${esc(card.name && card.name !== Karta.nameOf(card.id) ? `${card.name}, ${Karta.nameOf(card.id)}` : Karta.fullNameOf(card.id))}</b>
            <span class="dp-top"><span class="dp-card">${Karta.face(card)}</span><span class="dp-facts">${Karta.statsHtml(card)}${groupHtml(card)}</span></span>
            <span class="dp-back-text">${esc(Texty.short(card))}</span>
            <span class="dp-back-vs">${versusHtml(card)}</span>
            <span class="dp-back-src">${esc(card.src === 'sbirka' ? 'Karta ze Sbírky má v duelu základní sílu svého druhu.' : cap(sources(card).slice(1).map(row => `${row.label}: ${row.text}.`).join(' ')))}</span>
        </span>`).replace(/<(\/?)p\b/g, '<$1span').replace(/<(\/?)div\b/g, '<$1span');

    // --- Řádky jinde v Hnízdě ---
    // Zvětšená karta na Burze: síla, jakou karta má v duelu
    const lineHtml = (id) => { const s = K.SPECIES[id] ? Duel.creatureStats({ id, own: false, st: 1 }) : null; return s ? `<p class="dp-line" data-duel-line>${Texty.glueHtml(`V duelu: cena ${s.c}, útok ${s.a}, výdrž ${s.h}`)}</p>` : ''; };
    // Okno Talent a okno Moudrost (nest-schopnost-ui.js): řádek V duelu. m = pírka Moudrosti
    const talentRow = (state, id, today) => { const card = ofCreature(state, id, today); if (!card || !card.own) return ''; const text = talentText(card); return text ? Texty.glue(`${cap(text)}.`) : ''; };
    const times = (n) => (n === 1 ? 'jednou' : n === 2 ? 'dvakrát' : n === 3 ? 'třikrát' : `${n}krát`);
    const adviceRow = (state, id, today) => { const t = state.c[id] && state.c[id].hatched ? Nest.traitsOf(state, state.c[id], id, today) : null; return t ? Texty.glue(`Jako hrdina ti poradí ${times(Duel.adviceOf(t.m))} za hru.`) : ''; };

    // Okno Odvaha, jen když je duel otevřený všem (jinak odměny nejsou). Tvor, kterému Odvaha neroste, řádek nemá
    const courageRow = (state, id, today) => { const c = state.c[id]; const grows = c && c.hatched ? Nest.traitProgress(state, c, id, today) : null; return grows && grows.o !== null ? 'Dohraný duel posílí Odvahu jako dvě Bleskovky.' : ''; };

    // --- Tlačítko Za hrdinu (85.38) ---
    // pick = hrdina zvolený jen pro duel ('' = parťák). heroOn = tenhle tvor teď v duelu hraje za hrdinu, heroTap = co se po klepnutí
    // uloží a co se hráči řekne. Druhé klepnutí volbu zruší, výchozího parťáka vypnout nejde, jen vybrat někoho jiného
    const heroOn = (state, id, pick) => Hnizdo.heroFromNest(state, '', pick).ref === id;
    const heroTap = (state, id, pick) => {
        const name = Hnizdo.heroFromNest(state, '', id).name;
        if (!heroOn(state, id, pick)) return { pick: Hnizdo.pickOf(state, id), text: `V duelu je teď tvůj hrdina ${name}.` };
        const back = Hnizdo.heroFromNest(state, '').name;
        return { pick: '', text: Hnizdo.pickOf(state, pick) ? `V duelu je zase tvůj hrdina ${back}.` : `Hrdinou je tvůj parťák ${name}. Změníš ho u jiného tvora.` };
    };

    return { ofCreature, ofCollection, sources, talentText, tabHtml, detailHtml, mountDetail, backHtml, lineHtml, talentRow, adviceRow, courageRow, heroOn, heroTap, prepare: Alba.prepare };
});
