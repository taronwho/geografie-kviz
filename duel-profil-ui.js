// Karetní duel v Hnízdě (docs/sovicka/85-karetni-duel.md, oddíl 85.33): jak je tvor silný v duelu. Záložka Duel v profilu tvora
// (i s výchovou, oddíl 135, kreslí ji nest-vychova-ui.js), duelová strana karty v albu, řádek síly na Burze a řádek do okna Moudrost. Jen skládá HTML z karty, čísel enginu a vět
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
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./nest-vychova-ui.js') : root.MudrlantNestVychovaUi
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelProfil = api;
})(typeof self !== 'undefined' ? self : this, (Nest, K, Duel, Balicek, Hnizdo, Alba, Texty, Karta, VychovaUi) => {
    'use strict';
    const { esc, cap } = Karta;

    // --- Karta ---
    // Tvor z Hnízda i z nabídky na Burze: karta, jakou by měl v balíčku. data = podklad karty z alba ze stejného stavu, takže se karta
    // nakreslí, i když tvor v Hnízdě hráče není. Vejce, vzpomínka a druh, který v duelu není, kartu nemají (null)
    const withData = (state, card, today) => { const out = Alba.withLook(state, card, today); const data = Alba.ownData(state, card, today); return data ? { ...out, data } : out; };
    const ofCreature = (state, id, today) => { const entry = Hnizdo.entryOf(state, id, today); return entry ? withData(state, Balicek.cardOf(entry), today) : null; };
    // Karta ze Sbírky karet: základní síla druhu
    const ofCollection = (state, key, today) => { const e = state && state.sb ? state.sb[key] : null; return e && K.SPECIES[e.sp] ? withData(state, { id: e.sp, own: false, st: 1, src: 'sbirka', ref: key }, today) : null; };

    // --- Odkud je síla: druh a k němu výchova (oddíl 135), tělo dospívajícího a dospělého a schopnost dospělého tvora ---
    // Věty o výchově jsou z duel-texty.js. Rada, které tělo se k druhu hodí: útok tomu, kdo ho má slabý, výdrž drahým (měřeno, 135.2)
    const adviceOf = (sp) => { if (Texty.bodyAdvice) return Texty.bodyAdvice(sp); const d = K.SPECIES[sp]; return !d ? '' : d.a <= 2 ? 'a' : d.c >= 4 ? 'h' : ''; };
    // masc = rod tvora (Nest.isMasc), bez něj rod druhu
    const vychovaTexts = (sp, masc = null) => VychovaUi.textsOf(Texty, sp, adviceOf(sp), masc);
    const lower = (text) => text.charAt(0).toLocaleLowerCase('cs') + text.slice(1).replace(/\.$/, '');
    const sources = (card, raised = null) => {
        const kind = Duel.creatureStats({ id: card.id, own: false, st: 1 });
        const rows = [{ key: 'druh', label: `Druh ${Karta.nameOf(card.id)}`, text: `útok ${kind.a} a výdrž ${kind.h}` }];
        if (card.src === 'sbirka' || !raised) return rows;
        const texts = vychovaTexts(card.id);
        if (raised.t) rows.push({ key: 'telo', label: cap(Nest.BODY_INFO[raised.t].strong), text: VychovaUi.afterLabel(raised.t, texts.body(raised.t)).replace(/\.$/, '') });
        if (raised.s) rows.push({ key: 'schopnost', label: `Schopnost ${Nest.SKILL_INFO[raised.s].name}`, text: lower(texts.skill(raised.s)) });
        return rows;
    };
    // Výchova tvora ze stavu Hnízda, jaká v duelu platí teď ({ t, s }, prázdné = ještě nic). Karta ze Sbírky a vejce ji nemají
    const raisedOf = (state, id) => { const c = state && state.c ? state.c[id] : null; return c && c.hatched ? Nest.duelVychova(c, id) : null; };

    // Rub zvětšené karty má místo jen na jména, co výchova dělá, říká záložka Duel a vysvětlení pod lupou
    const raisedLine = (raised) => { const has = raised ? [raised.t && Nest.BODY_INFO[raised.t].has, raised.s && `schopnost ${Nest.SKILL_INFO[raised.s].name}`].filter(Boolean) : []; return has.length ? `Z výchovy má v duelu ${has.join(' a ')}.` : ''; };

    // --- Kousky ---
    // Lov podle skupin krátce: na koho útočí silněji a proti komu se hůř brání. Bezobratlí a ptáci se loví navzájem, proto je v řádku
    // vždy i směr (útok na, obrana proti), jinak by byl tvor „silnější i slabší proti ptákům“
    const listOf = (groups, tvar) => { const names = groups.flatMap(g => Texty.GROUP[g][tvar].split(/, | a /)); return names.length > 1 ? `${names.slice(0, -1).join(', ')} a ${names[names.length - 1]}` : names[0]; };
    const versus = (key, title, groups, tvar) => (groups.length ? `<p class="dp-vs" data-duel-vs="${key}"><span class="dp-medals">${groups.map(g => Karta.medal(g, 'dp-medal')).join('')}</span><span><b>${title}</b> ${esc(listOf(groups, tvar))}</span></p>` : '');
    const versusHtml = (card) => versus('silny', 'Silnější útok na', Texty.preyOf(card.id), 'koho') + versus('slaby', 'Slabší obrana proti', Texty.huntersOf(card.id), 'proti');
    const groupHtml = (card) => `<p class="dp-vs" data-duel-group><span class="dp-medals">${Karta.medal(Karta.groupOf(card.id), 'dp-medal')}</span><b>${esc(Texty.groupLabel(card.id))}</b></p>`;
    const sourceHtml = (row) => `<p data-duel-source="${row.key}"><b>${esc(row.label)}:</b> ${esc(row.text)}</p>`;

    // Co umí druh sám. Posílení a schopnost z výchovy má tvor popsané hned pod tím, podruhé by se jen pletly
    const kindText = (card) => Texty.short({ ...card, vy: undefined, sk: undefined });

    // --- Záložka Duel v profilu tvora ---
    // Karta jde ťuknout: celé vysvětlení jako ve hře po podržení. Tlačítko Hrát karetní duel je dole v akcích profilu (nest-profile.js)
    // v = výchova tvora (Nest.vychovaOf): mládě a dospívající vidí, co se teprve rozhoduje, dospělý co má. Dokud roste, je místo na
    // výchovu důležitější než Co umí (celé vysvětlení karty je pod lupou). Kdo čeká na volbu, má Co umí jen na vysokém displeji
    const tabHtml = (card, v = null, { ro = false, forget = false, masc = true } = {}) => {
        const parts = v ? VychovaUi.panels(v, { texts: vychovaTexts(card.id, masc), ro, forget, masc }) : { settled: '', growing: '', row: false };
        return Texty.glueHtml(`<div data-profile-panel="d" data-duel-tab="${esc(card.id)}" class="dp ${parts.growing ? 'dp-roste ' : ''}flex flex-col gap-1.5 short:gap-1">
            <div class="dp-top">
                <button type="button" data-duel-detail-open class="dp-card" aria-label="${esc(`Celé vysvětlení karty: ${Karta.labelOf(card)}`)}">${Karta.face(card)}<span class="dp-lens" aria-hidden="true"><i data-lucide="info"></i></span></button>
                <div class="dp-facts">${Karta.statsHtml(card)}${groupHtml(card)}${versusHtml(card)}</div>
            </div>
            ${parts.growing ? '' : `<div class="hn-panel dp-box${parts.row ? ' hn-pf-hide-short' : ''}"><h3 class="hn-ink">Co umí celý druh</h3><p class="hn-ink-2" data-duel-umi>${esc(kindText(card))}</p></div>`}
            ${parts.settled ? `<div class="hn-panel dp-box hn-ink-2" data-duel-sources><h3 class="hn-ink">${parts.growing ? 'Co už má z výchovy' : 'Co má z druhu a z výchovy'}</h3>${parts.growing ? '' : sourceHtml(sources(card)[0])}${parts.settled}</div>` : ''}
            ${parts.growing}
        </div>`);
    };
    // Celé vysvětlení karty stejné jako ve hře po podržení karty, ve vrstvě přes okno profilu (.hn-zoom)
    const detailHtml = (card) => Texty.glueHtml(`<div class="hn-zoom dp-zoom" role="group" aria-label="${esc(`Karta v duelu: ${Karta.nameOf(card.id)}`)}" data-duel-card-detail="${esc(card.id)}"><div class="hn-zoom-dim" data-zoom-close></div>
            <div class="du-box">${Karta.detail(card)}<div class="dv-actions"><button type="button" class="dv-go dv-go-light" data-zoom-close data-x-back>Zavřít</button></div></div></div>`);
    const mountDetail = (root, card, options) => Karta.mountDetail(root, card, options);

    // --- Duelová strana karty v albu: leží na rubu zvětšené karty místo loga ---
    const backHtml = (card, raised = null) => Texty.glueHtml(`<span class="dp-back" data-duel-back="${esc(card.id)}">
            <b class="dp-back-name">${esc(card.name && card.name !== Karta.nameOf(card.id) ? `${card.name}, ${Karta.nameOf(card.id)}` : Karta.fullNameOf(card.id))}</b>
            <span class="dp-top"><span class="dp-card">${Karta.face(card)}</span><span class="dp-facts">${Karta.statsHtml(card)}${groupHtml(card)}</span></span>
            <span class="dp-back-text">${esc(Texty.short(card))}</span>
            <span class="dp-back-vs">${versusHtml(card)}</span>
            <span class="dp-back-src">${esc(card.src === 'sbirka' ? 'Karta ze Sbírky má v duelu základní sílu svého druhu.' : raisedLine(raised) || 'Podle jídla bude mít vyšší útok, nebo výdrž, až začne dospívat. Podle hraní získá v dospělosti schopnost.')}</span>
        </span>`).replace(/<(\/?)p\b/g, '<$1span').replace(/<(\/?)div\b/g, '<$1span');

    // --- Řádky jinde v Hnízdě ---
    // Zvětšená karta na Burze: síla, jakou karta má v duelu
    const lineHtml = (id) => { const s = K.SPECIES[id] ? Duel.creatureStats({ id, own: false, st: 1 }) : null; return s ? `<p class="dp-line" data-duel-line>${Texty.glueHtml(`V duelu: cena ${s.c}, útok ${s.a}, výdrž ${s.h}`)}</p>` : ''; };
    // Okno Moudrost (nest-schopnost-ui.js): řádek V duelu. m = pírka Moudrosti. Hvězdičky talentu v duelu nic nedělají (oddíl 135)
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

    return { ofCreature, ofCollection, sources, raisedOf, vychovaTexts, tabHtml, detailHtml, mountDetail, backHtml, lineHtml, adviceRow, courageRow, heroOn, heroTap, prepare: Alba.prepare };
});
