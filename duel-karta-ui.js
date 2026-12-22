// Karetní duel: vykreslení karty (docs/sovicka/85-karetni-duel.md, oddíly 85.10 a 85.28; grafika docs/obrazky/95-karetni-duel.md).
// Jediné místo, které skládá HTML duelové karty: používá ho hrací plocha, ruka, výběr balíčku, detail karty a později Hnízdo.
// - Karta je 5 : 7 a všechny míry jsou v em (1 em = 1/20 šířky), velikost řídí jen proměnná --dk-w na kartě nebo nad ní.
// - Rámeček: kov podle vzácnosti (dk-B, dk-V, dk-S, dk-L) z CSS, rohy a drahokam z icons/duel. Barvu a lesk okraje přidá styl
//   karty tvora z alba (card.sty = stupeň stylu, duel-vyber-ui.js ho doplní z Hnízda).
// - Obrázek tvora: Nest.owlArt podle vzhledu (card.look) a fáze, bez Hnízda základní podoba druhu.
// - Text karty: vlastnosti (KEYWORDS), schopnost druhu a Vědění z hvězdiček. Nic se nepočítá po svém, čísla dává engine.
// Karta je { id, own, st, src, ref, name, ob, phase, look, sty } (balíček, ruka), tvor na poli navíc { a, h, m, kw … }.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./nest.js') : root.MudrlantNest
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelKarta = api;
})(typeof self !== 'undefined' ? self : this, (K, Duel, Nest) => {
    'use strict';
    const ART = 'icons/duel';
    const NEST = 'icons/hnizdo';
    const TOPIC = 'icons/topics';
    const esc = (value) => String(value === undefined || value === null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const cap = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : '');
    const img = (src, cls = '', extra = '') => `<img src="${src}" alt="" draggable="false" decoding="sync"${cls ? ` class="${cls}"` : ''}${extra}>`;

    // Skupiny: soubory v icons/duel (skupina-*, pozadi-*). Savci zatím vlastní znak ani pozadí nemají: znak nakreslí CSS s tlapkou
    // (ikona Lucide) a pozadí se půjčí od louky bezobratlých
    const GROUP_ART = { sova: 'sovy', ptak: 'ptaci', plaz: 'plazi', bezob: 'bezobratli', baj: 'bajni', savec: '' };
    const GROUP_BG = { ...GROUP_ART, savec: 'bezobratli' };
    const TIER_ART = { B: 'bezna', V: 'vzacna', S: 'supervzacna', L: 'legendarni' };
    const TYPE_ART = { tvor: 'typ-tvor', pomucka: 'typ-vedeni', prostredi: 'typ-prostredi', lest: 'typ-lest' };
    const KIND_NAME = { tvor: 'Tvor', ...K.OTHER_KINDS };
    // Žetony (přivolaný vrabec, kuřátko): obrázek druhu a fáze z Hnízda
    const TOKEN_ART = { vrabcik: `${NEST}/hnizdo-vrabec-5.webp`, kure: `${NEST}/hnizdo-slepice-1.webp` };
    // Další karty zatím nemají vlastní ilustrace (oddíl obrázků 95): používají se hotové předměty a scény Hnízda a obrázky aplikace.
    // [obrázek, třída] pro každou vrstvu; scene = pozadí okna přes celou plochu
    const layer = (src, cls = '') => ({ src, cls });
    const OTHER_ART = {
        rybicka: [layer(`${NEST}/predmet-rybicka.webp`)], decka: [layer(`${NEST}/predmet-decka.webp`)], lekarnicka: [layer(`${NEST}/predmet-lekarnicka.webp`)],
        lampicka: [layer(`${NEST}/predmet-lampicka.webp`)], vitaminy: [layer(`${NEST}/predmet-vitaminy.webp`)], paprika: [layer(`${NEST}/predmet-papricka.webp`)],
        sisky: [layer(`${NEST}/predmet-siska.webp`)], 'teply-kamen': [layer(`${NEST}/predmet-teply-kamen.webp`)], mapa: [layer(`${TOPIC}/rezim-mapa.webp`)],
        lupa: [layer(`${TOPIC}/hadej-co.webp`)], encyklopedie: [layer(`${TOPIC}/literatura.webp`)],
        vichrice: [layer(`${ART}/oblacek.webp`), layer(`${ART}/list-javor.webp`, 'dk-leaf dk-leaf-1'), layer(`${ART}/list-dub.webp`, 'dk-leaf dk-leaf-2'), layer(`${ART}/list-briza.webp`, 'dk-leaf dk-leaf-3')],
        ostruzini: [layer(`${NEST}/predmet-maliny.webp`, 'dk-dark-berry')], 'mrtvy-brouk': [layer(`${NEST}/hnizdo-beruska-5.webp`, 'dk-upside')],
        ukryt: [layer(`${ART}/list-dub.webp`, 'dk-pile dk-pile-1'), layer(`${ART}/list-javor.webp`, 'dk-pile dk-pile-2'), layer(`${ART}/list-buk.webp`, 'dk-pile dk-pile-3')],
        'varovne-barvy': [layer(`${NEST}/hnizdo-rumenice-5.webp`)], 'kukacci-vejce': [layer(`${NEST}/vejce-ovalne-kropenate.webp`)],
        hejno: [layer(`${NEST}/hnizdo-vrabec-5.webp`, 'dk-flock dk-flock-1'), layer(`${NEST}/hnizdo-vrabec-5.webp`, 'dk-flock dk-flock-2')],
        ozvena: [layer(`${NEST}/predmet-zvonecek.webp`)], mlha: [layer(`${ART}/oblacek.webp`, 'dk-mist')]
    };
    const SCENE_ART = {
        louka: 'domov-louka-den', jezirko: 'domov-jezirko-den', prales: 'domov-prales-den', zidka: 'domov-zidka-den', dub: 'sovi-les-den', skala: 'domov-stit-den',
        kra: 'domov-kra-den', sopka: 'domov-sopka-den'
    };
    // Ikony stavů na poli (icons/duel/stav-*): vlastnost nebo stav → obrázek. Vlastnosti bez ikony řekne detail karty
    const STATE_ART = { hlidka: 'stav-straz', skryty: 'stav-skryty', jed: 'stav-jed', jedptaci: 'stav-jed', ocas: 'stav-stit', pancir: 'stav-stit', svine: 'stav-stit' };

    const defOf = (id) => K.SPECIES[id] || K.TOKENS[id] || K.OTHERS[id] || null;
    const kindOf = (id) => Duel.rules.kindOf(id);
    const isCreature = (id) => Duel.rules.isCreatureId(id);
    // Jméno na kartě: krátké jméno druhu z Hnízda, žeton a další karty z katalogu
    const nameOf = (id) => (K.SPECIES[id] ? (Nest && Nest.SPECIES[id] ? Nest.SPECIES[id].short : id) : (defOf(id) || {}).name || id);
    const fullNameOf = (id) => (K.SPECIES[id] && Nest && Nest.SPECIES[id] ? Nest.SPECIES[id].name || nameOf(id) : nameOf(id));
    const groupOf = (id) => (isCreature(id) ? defOf(id).g : '');

    const creatureArt = (card) => {
        if (TOKEN_ART[card.id]) return TOKEN_ART[card.id];
        const phase = card.phase && card.phase <= 5 ? card.phase : 5;
        const look = card.look || card.id;
        return Nest ? Nest.owlArt(look, phase) : `${NEST}/hnizdo-${card.id}-${phase}.webp`;
    };
    // Obrázky karty, které je dobré mít načtené dřív, než se ukáže (duel-ui.js předem načte ruku, balíček a pole)
    const artOf = (card) => (isCreature(card.id) ? [creatureArt(card)] : SCENE_ART[card.id] ? [`${NEST}/${SCENE_ART[card.id]}.webp`] : (OTHER_ART[card.id] || []).map(l => l.src));

    // --- Texty ---
    // Vědění z hvězdiček talentu: { text } podle bonusu enginu ('' = nic)
    const VED_PARTS = [['atk', n => `+${n} útok`], ['hp', n => (n > 1 ? `+${n} výdrže` : '+1 výdrž')], ['draw', n => (n > 1 ? `dober ${n} karty` : 'dober kartu')], ['heroHp', n => `hrdina +${n} výdrž`]];
    const starText = (card) => {
        const d = K.SPECIES[card && card.id];
        if (!d || !card.own || !(card.st > 1)) return '';
        const bonus = (d.stars && d.stars[card.st]) || K.RULES.STARS[card.st] || {};
        const parts = [];
        if (bonus.a) parts.push(`+${bonus.a} útok`);
        if (bonus.h) parts.push(bonus.h > 1 ? `+${bonus.h} výdrže` : '+1 výdrž');
        const ved = VED_PARTS.filter(([key]) => bonus.vedeni && bonus.vedeni[key]).map(([key, make]) => make(bonus.vedeni[key]));
        if (ved.length) parts.push(`Vědění: ${ved.join(' a ')}`);
        return parts.join(', ');
    };
    const keywordsOf = (card) => {
        const d = defOf(card.id);
        const list = Array.isArray(card.kw) ? card.kw : (d && d.kw) || [];
        return list.filter(id => K.KEYWORDS[id]);
    };
    // Krátký text karty jako věty: vlastnosti jmény a účinek ('Hlídka. Na konci tahu vyléčí hrdinovi 1.')
    const lineOf = (card) => {
        const d = defOf(card.id);
        if (!d) return '';
        const words = keywordsOf(card).map(id => K.KEYWORDS[id].name);
        const text = d.text ? `${cap(d.text)}${/[.!?]$/.test(d.text) ? '' : '.'}` : '';
        return [words.length ? `${words.join(', ')}.` : '', text].filter(Boolean).join(' ') || (isCreature(card.id) ? 'Bez zvláštní schopnosti.' : '');
    };
    // Kdo na koho má: skupiny, které tvor loví (+1 útok), a skupiny, které loví jeho, s větou proč
    const huntOf = (id) => {
        const d = defOf(id);
        if (!d || !d.g) return { prey: [], hunters: [], line: '' };
        const prey = [...new Set([...K.GROUPS[d.g].prey, ...((d.ab && d.ab.hunt) || [])])];
        const hunters = [...new Set([...K.GROUP_IDS.filter(g => K.GROUPS[g].prey.includes(d.g)), ...((d.ab && d.ab.preyTo) || [])])];
        return { prey, hunters, line: K.GROUPS[d.g].line };
    };

    // --- Kousky karty ---
    const medal = (g, cls = 'dk-medal') => (GROUP_ART[g] ? img(`${ART}/skupina-${GROUP_ART[g]}.webp`, cls)
        : g ? `<span class="${cls} dk-medal-css dk-medal-${g}"><i data-lucide="paw-print"></i></span>` : '');
    const typeMark = (id, cls = 'dk-type') => img(`${ART}/${TYPE_ART[kindOf(id)]}.webp`, cls);
    const num = (icon, value, cls, tone = '') => `<span class="dk-num ${cls}${tone ? ` dk-${tone}` : ''}">${img(`${ART}/${icon}.webp`)}<b>${value}</b></span>`;
    const windowHtml = (card) => {
        const kind = kindOf(card.id);
        if (kind === 'tvor') {
            return `${img(`${ART}/pozadi-${GROUP_BG[groupOf(card.id)]}.webp`, 'dk-bg')}<span class="dk-ground"></span>${img(creatureArt(card), `dk-art dk-art-p${card.phase && card.phase < 5 ? card.phase : 5}`)}`;
        }
        if (SCENE_ART[card.id]) return img(`${NEST}/${SCENE_ART[card.id]}.webp`, 'dk-bg dk-scene');
        return `<span class="dk-halo"></span>${(OTHER_ART[card.id] || [layer(`${ART}/${TYPE_ART[kind]}.webp`)]).map(l => img(l.src, `dk-art dk-item ${l.cls}`.trim())).join('')}`;
    };
    // Stavy tvora na poli: vlastnosti s ikonou, spánek (neútočí) a navenek i dočasné posily
    const statesHtml = (c) => {
        const icons = [];
        const seen = new Set();
        const add = (file, label) => { if (!seen.has(file)) { seen.add(file); icons.push(img(`${ART}/${file}.webp`, 'dk-state', ` title="${esc(label)}"`)); } };
        if (c.frz > 0 || c.na) add('stav-spanek', 'Příští tah neútočí');
        for (const id of keywordsOf(c)) if (STATE_ART[id]) add(STATE_ART[id], K.KEYWORDS[id].name);
        return icons.length ? `<span class="dk-states">${icons.join('')}</span>` : '';
    };
    const tierOf = (id) => (K.SPECIES[id] ? K.SPECIES[id].t : K.TOKENS[id] ? 'B' : '');
    const nameSize = (name) => { const word = Math.max(...name.split(' ').map(w => w.length)); return `${name.length > 18 ? ' dk-name-xs dk-name-xxs' : name.length > 15 ? ' dk-name-xs' : name.length > 10 ? ' dk-name-s' : ''}${word > 10 ? ' dk-name-ww' : word > 8 ? ' dk-name-w' : ''}`; };
    const corners = (tier) => (tier === 'S' || tier === 'L' || tier === 'V' ? ['lt', 'rt', 'lb', 'rb'] : ['lt', 'rb']).map(pos => img(`${ART}/roh-${TIER_ART[tier]}.webp`, `dk-corner dk-corner-${pos}`)).join('');

    // Čísla karty: tvor na poli má skutečný útok (atk = Duel.rules.atkOf) a výdrž, karta v balíčku čísla z enginu
    const numbersOf = (card) => {
        const base = isCreature(card.id) ? Duel.creatureStats(card.card || { id: card.id, own: card.own, st: card.st }) : null;
        if (!base) return null;
        const onBoard = Number.isFinite(card.a) && Number.isFinite(card.h);
        const a = Number.isFinite(card.atk) ? card.atk : onBoard ? card.a : base.a;
        const h = onBoard ? card.h : base.h;
        return { a, h, aTone: onBoard && a > base.a ? 'up' : onBoard && a < base.a ? 'down' : '', hTone: onBoard && h < card.m ? 'down' : onBoard && h > base.h ? 'up' : '' };
    };

    // Styl karty tvora z alba: barva okraje podle stupně (nest-cards.js TIERS), od legendárního stylu i pohyblivý lesk
    const SHINE = ['legendarni', 'extremni', 'neuveritelna', 'mega', 'luxus'];
    const styleClass = (card) => (card.src === 'pujcena' ? ' dk-loan' : card.sty && card.sty !== 'zakladni' ? ` dk-sty-${card.sty}${SHINE.includes(card.sty) ? ' dk-lesk' : ''}` : '');
    // Popis karty pro čtečku a testy
    const labelOf = (card) => {
        const d = defOf(card.id);
        if (!d) return '';
        const n = numbersOf(card);
        return `${card.name && card.name !== nameOf(card.id) ? `${card.name}, ` : ''}${nameOf(card.id)}, ${KIND_NAME[kindOf(card.id)]}, lucerny ${d.c}${n ? `, útok ${n.a}, výdrž ${n.h}` : ''}. ${lineOf(card)}`;
    };

    // --- Karta ---
    // face(card, { size: 'mini' | 'big', cost: false (na poli se cena neukazuje), states: true (na poli) }) → HTML bez obalu s akcí
    const face = (card, { size = 'mini', cost = true, states = false } = {}) => {
        const d = defOf(card.id);
        if (!d) return '';
        const kind = kindOf(card.id);
        const tier = tierOf(card.id);
        const name = nameOf(card.id);
        const n = numbersOf(card);
        const big = size === 'big';
        const hidden = states && Array.isArray(card.kw) && card.kw.includes('skryty');
        const cls = ['dk', `dk-${size}`, `dk-k-${kind}`, tier ? `dk-${tier}` : '', d.token || card.tok ? 'dk-token' : ''].filter(Boolean).join(' ');
        const star = big ? starText(card) : '';
        return `<span class="${cls}${styleClass(card)}${hidden ? ' dk-hidden' : ''}" data-dk="${esc(card.id)}">
            <span class="dk-metal"></span>
            <span class="dk-in"><span class="dk-win">${windowHtml(card)}</span>
            <span class="dk-name${nameSize(name)}">${esc(name)}</span>
            ${big ? `<span class="dk-text"><span>${esc(lineOf(card))}</span>${star ? `<span class="dk-star">${'★'.repeat(card.st)} ${esc(star)}</span>` : ''}</span>` : ''}</span>
            ${tier ? corners(tier) : ''}
            ${cost ? num('lucerna-sviti', d.c, 'dk-cost') : ''}
            ${n ? num('stat-utok', n.a, 'dk-atk', n.aTone) + num('stat-vydrz', n.h, 'dk-hp', n.hTone) : ''}
            <span class="dk-foot">${kind === 'tvor' ? medal(d.g) : typeMark(card.id)}</span>
            ${tier && big ? img(`${ART}/drahokam-${TIER_ART[tier]}.webp`, 'dk-gem') : ''}
            ${card.src === 'pujcena' && big ? '<span class="dk-stamp">půjčená</span>' : ''}
            ${states ? statesHtml(card) : ''}
        </span>`;
    };
    // Rub karty
    const back = (cls = '') => `<span class="dk dk-mini dk-back${cls ? ` ${cls}` : ''}">${img(`${ART}/rub.webp`)}</span>`;

    // --- Detail karty: velká karta a vysvětlení (vlastnosti, talent, kdo na koho má) ---
    // rows = [{ icon, title, text }]; note = věta navíc (třeba proč teď nejde zahrát)
    const explain = (card) => {
        const rows = [];
        const d = defOf(card.id);
        if (!d) return rows;
        const kind = kindOf(card.id);
        const base = d.kw || [];
        for (const id of keywordsOf(card)) rows.push({ art: STATE_ART[id] ? `${ART}/${STATE_ART[id]}.webp` : '', icon: 'sparkles', title: K.KEYWORDS[id].name, text: K.KEYWORDS[id].text });
        for (const id of base) if (Array.isArray(card.kw) && !card.kw.includes(id) && K.KEYWORDS[id] && !['restealthOnce'].includes(id)) rows.push({ icon: 'check', title: K.KEYWORDS[id].name, text: 'Teď neplatí.', off: true });
        if (card.frz > 0 || card.na) rows.push({ art: `${ART}/stav-spanek.webp`, title: 'Spí', text: 'Příští tah neútočí.' });
        if (/Vědění/.test(d.text || '') || starText(card)) rows.push({ art: `${ART}/typ-vedeni.webp`, title: 'Vědění', text: 'Platí, když kartu zahraješ v tahu se správnou odpovědí.' });
        if (kind === 'tvor' && !d.token) {
            const { prey, line } = huntOf(card.id);
            if (prey.length) rows.push({ group: d.g, title: `+1 útok: ${prey.map(g => K.GROUPS[g].name).join(', ')}`, text: prey.length === 1 && K.GROUPS[d.g].prey.includes(prey[0]) ? line : 'Na tyhle skupiny má navrch.' });
        }
        if (kind === 'prostredi') rows.push({ art: `${ART}/typ-prostredi.webp`, title: 'Prostředí', text: 'Leží uprostřed a platí pro obě strany, dokud ho nenahradí jiné.' });
        if (kind === 'lest') rows.push({ art: `${ART}/stav-lest.webp`, title: 'Lest', text: 'Nastraží se skrytě a spustí se sama v tahu soupeře.' });
        if (kind === 'pomucka') rows.push({ art: `${ART}/typ-vedeni.webp`, title: 'Pomůcka', text: 'Zahraje se jednou a hned působí.' });
        const { hunters } = huntOf(card.id);
        if (kind === 'tvor' && hunters.length) rows.push({ icon: 'swords', title: `Pozor na: ${hunters.map(g => K.GROUPS[g].name).join(', ')}`, text: 'Při útoku na tuhle kartu mají +1.' });
        return rows;
    };
    const sourceOf = (card) => {
        if (card.tok || K.TOKENS[card.id]) return 'Přivolaný tvor';
        if (!K.SPECIES[card.id]) return KIND_NAME[kindOf(card.id)];
        const tier = cap(K.TIERS[tierOf(card.id)]);
        const group = K.GROUPS[groupOf(card.id)].name;
        return `${tier}, ${group}`;
    };
    // Karta s textem vedle (výběr karet, výměna): malá karta bez názvu, vedle název a celý účinek čitelným písmem
    const tile = (card) => `${face(card)}<span class="dk-tile-text"><b${/\S{12}/.test(nameOf(card.id)) ? ' class="dk-tile-long"' : ''}>${esc(nameOf(card.id))}</b><small>${esc(lineOf(card))}</small></span>`;

    const rowHtml = (row) => `<li class="du-exp${row.off ? ' du-exp-off' : ''}">${row.group ? medal(row.group, 'du-exp-art dk-medal') : row.art ? img(row.art, 'du-exp-art') : `<span class="du-exp-art"><i data-lucide="${row.icon || 'sparkles'}"></i></span>`}<span><b>${esc(row.title)}</b> ${esc(row.text)}</span></li>`;
    const detail = (card, { note = '' } = {}) => {
        const own = card.card || card;
        const title = own.name && own.name !== nameOf(card.id) ? `${own.name}` : fullNameOf(card.id);
        const sub = own.name && own.name !== nameOf(card.id) ? `${fullNameOf(card.id)}, ${sourceOf(card).toLowerCase()}` : sourceOf(card);
        const merged = { ...own, ...card, name: own.name, look: own.look, sty: own.sty, src: own.src, st: own.st, own: own.own, phase: own.phase };
        return `<div class="du-detail" data-duel-detail="${esc(card.id)}">
            <div class="du-detail-card">${face(merged, { size: 'big' })}</div>
            <div class="du-detail-side"><h2>${esc(title)}</h2><p class="du-detail-sub">${esc(sub)}${own.src === 'pujcena' ? ', půjčená karta' : ''}</p>
            <ul>${explain(merged).slice(0, 5).map(rowHtml).join('')}</ul>${note ? `<p class="du-detail-note">${esc(note)}</p>` : ''}</div></div>`;
    };

    return { ART, KIND_NAME, GROUP_ART, STATE_ART, OTHER_ART, SCENE_ART, esc, cap, img, nameOf, fullNameOf, defOf, kindOf, groupOf, tierOf, creatureArt, artOf, starText, keywordsOf, lineOf, huntOf, medal, typeMark, numbersOf, labelOf, face, back, tile, explain, detail };
});
