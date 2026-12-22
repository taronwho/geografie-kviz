// Karetní duel: vykreslení karty (docs/sovicka/85-karetni-duel.md, oddíly 85.10 a 85.28; grafika docs/obrazky/95-karetni-duel.md).
// Jediné místo, které skládá HTML duelové karty: používá ho hrací plocha, ruka, výběr balíčku, detail karty a později Hnízdo.
// - Karta je 5 : 7 a všechny míry jsou v em (1 em = 1/20 šířky), velikost řídí jen proměnná --dk-w na kartě nebo nad ní.
// - Tvor: celá karta z alba (duel-karta-alba-ui.js), přes ni cena, útok, výdrž, znak skupiny s prstencem a drahokamem podle
//   vzácnosti druhu a proužek se jménem druhu. Proužek je na všech kartách stejný (barva, tvar, výška, písmo i poloha).
//   Dokud se karta z alba kreslí, je na jejím místě tvor na pozadí skupiny.
// - Pomůcky, Prostředí, Lsti a přivolaní tvorové v albu nejsou: barevný okraj, světlý papír a obrázek v okně.
// - Text karty: vlastnosti (KEYWORDS), schopnost druhu a Vědění z hvězdiček. Nic se nepočítá po svém, čísla dává engine.
// Karta je { id, own, st, src, ref, name, ob, phase, look, alb } (balíček, ruka), tvor na poli navíc { a, h, m, kw … }.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./nest.js') : root.MudrlantNest,
        isNode ? require('./duel-karta-alba-ui.js') : root.MudrlantDuelAlba
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelKarta = api;
})(typeof self !== 'undefined' ? self : this, (K, Duel, Nest, Alba) => {
    'use strict';
    const ART = 'icons/duel';
    const NEST = 'icons/hnizdo';
    const TOPIC = 'icons/topics';
    const esc = (value) => String(value === undefined || value === null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const cap = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : '');
    const img = (src, cls = '', extra = '') => `<img src="${src}" alt="" draggable="false" decoding="sync"${cls ? ` class="${cls}"` : ''}${extra}>`;

    // Vlastní ilustrace Pomůcek, Prostředí, Lstí a přivolaných tvorů: icons/duel/karta-<id>.webp (512 × 512, motiv uprostřed).
    // Tady jsou id hotových obrázků, ostatní karty mají zatím obrázky z Hnízda a témat (OTHER_ART, SCENE_ART). Až přibude soubor,
    // tests/duel-ui.test.js vypíše, co sem doplnit
    const ILUSTRACE = [];
    const ILUSTRACE_SOUBOR = { vrabcik: 'vrabec', kure: 'kuratko' };
    const illustrationOf = (id) => `${ART}/karta-${ILUSTRACE_SOUBOR[id] || id}.webp`;
    // Skupiny: soubory v icons/duel (skupina-*, pozadi-*). Dokud savci nemají vlastní, znak nakreslí CSS s tlapkou (ikona Lucide)
    // a pozadí se půjčí od louky bezobratlých. Až přibudou skupina-savci.webp a pozadi-savci.webp, stačí SAVCI = true (hlídá test)
    const SAVCI = false;
    const GROUP_ART = { sova: 'sovy', ptak: 'ptaci', plaz: 'plazi', bezob: 'bezobratli', baj: 'bajni', savec: SAVCI ? 'savci' : '' };
    const GROUP_BG = { ...GROUP_ART, savec: SAVCI ? 'savci' : 'bezobratli' };
    const TIER_ART = { B: 'bezna', V: 'vzacna', S: 'supervzacna', L: 'legendarni' };
    const TYPE_ART = { tvor: 'typ-tvor', pomucka: 'typ-vedeni', prostredi: 'typ-prostredi', lest: 'typ-lest' };
    const KIND_NAME = { tvor: 'Tvor', ...K.OTHER_KINDS };
    // Žetony (přivolaný vrabec, kuřátko): obrázek druhu a fáze z Hnízda
    const TOKEN_ART = { vrabcik: `${NEST}/hnizdo-vrabec-5.webp`, kure: `${NEST}/hnizdo-slepice-1.webp` };
    // Karty bez vlastní ilustrace: hotové předměty a scény Hnízda a obrázky aplikace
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
    const artOf = (card) => (ILUSTRACE.includes(card.id) ? [illustrationOf(card.id)] : isCreature(card.id) ? (Alba.urlOf(card) ? [] : [creatureArt(card)]) : SCENE_ART[card.id] ? [`${NEST}/${SCENE_ART[card.id]}.webp`] : (OTHER_ART[card.id] || []).map(l => l.src));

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
    // Okno karty: vlastní ilustrace, tvor na pozadí skupiny (přivolaný, nebo než se dokreslí karta z alba), scéna nebo předmět
    const windowHtml = (card) => {
        const kind = kindOf(card.id);
        if (ILUSTRACE.includes(card.id)) return img(illustrationOf(card.id), 'dk-bg');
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
    // Písmo jména na proužku: největší z SIZES, se kterým se jméno vejde. Šířka znaků je odhad pro tučné písmo aplikace (em),
    // vejití všech jmen hlídá e2e-duel. dk-s = celý proužek (jeden řádek), dk-c = vějíř, kde kus karty zakrývá soused (dva řádky)
    const SIZES = [1.6, 1.75, 1.9, 2.05, 2.2, 2.35, 2.5, 2.65, 2.8];
    const charWidth = (ch) => (/[mwMW]/.test(ch) ? 0.88 : /[ilíjtfr ]/.test(ch) ? 0.36 : /[A-ZÁČĎÉÍŇÓŘŠŤÚŽ]/.test(ch) ? 0.68 : 0.57);
    const textWidth = (text) => [...text].reduce((sum, ch) => sum + charWidth(ch), 0);
    const sizeFor = (width, room, max) => { let at = 0; SIZES.forEach((size, i) => { if (size <= max && size * width <= room) at = i; }); return at; };
    const nameClass = (name) => { const words = name.split(' '); return `dk-s${sizeFor(textWidth(name), 18.4, 2.8)} dk-c${sizeFor(Math.max(...words.map(textWidth)), 12.2, words.length > 1 ? 1.75 : 2.8)}`; };
    const nameHtml = (name) => `<span class="dk-name"><b class="${nameClass(name)}">${esc(name)}</b></span>`;

    // Čísla karty: tvor na poli má skutečný útok (atk = Duel.rules.atkOf) a výdrž, karta v balíčku čísla z enginu
    const numbersOf = (card) => {
        const base = isCreature(card.id) ? Duel.creatureStats(card.card || { id: card.id, own: card.own, st: card.st }) : null;
        if (!base) return null;
        const onBoard = Number.isFinite(card.a) && Number.isFinite(card.h);
        const a = Number.isFinite(card.atk) ? card.atk : onBoard ? card.a : base.a;
        const h = onBoard ? card.h : base.h;
        return { a, h, aTone: onBoard && a > base.a ? 'up' : onBoard && a < base.a ? 'down' : '', hTone: onBoard && h < card.m ? 'down' : onBoard && h > base.h ? 'up' : '' };
    };

    // Popis karty pro čtečku a testy
    const labelOf = (card) => {
        const d = defOf(card.id);
        if (!d) return '';
        const n = numbersOf(card);
        return `${card.name && card.name !== nameOf(card.id) ? `${card.name}, ` : ''}${nameOf(card.id)}, ${KIND_NAME[kindOf(card.id)]}, lucerny ${d.c}${n ? `, útok ${n.a}, výdrž ${n.h}` : ''}. ${lineOf(card)}`;
    };

    // --- Karta ---
    // Podklad karty: karta z alba (data-alb = klíč, ať ji duel-karta-alba-ui.js po dokreslení doplní na místo), nebo okno v rámečku
    const TYPE_CLASS = { pomucka: 'pomucka', prostredi: 'prostredi', lest: 'lest', tvor: 'zeton' };
    const cardHtml = (card, over = '') => {
        if (!Alba.isAlbum(card)) return `<span class="dk-card"><span class="dk-win">${windowHtml(card)}</span>${over}</span>`;
        const url = Alba.urlOf(card);
        const style = Alba.styleOf(card);
        return `<span class="dk-card" data-alb="${esc(Alba.keyOf(card))}" data-style="${esc(style)}" data-up="${Alba.upOf(style)}">${url ? img(url, 'dk-alb') : `<span class="dk-win">${windowHtml(card)}</span>`}${over}</span>`;
    };
    // Znak skupiny: prstenec podle vzácnosti druhu a pod ním její drahokam
    const rankMark = (card) => { const tier = tierOf(card.id); return `<span class="dk-foot dk-rank dk-${tier}">${medal(groupOf(card.id))}${img(`${ART}/drahokam-${TIER_ART[tier]}.webp`, 'dk-gem')}</span>`; };
    // face(card, { cost: false (na poli se cena neukazuje), states: true (na poli), plain: true (bez čísel, vedle nich je detail) })
    const face = (card, { cost = true, states = false, plain = false } = {}) => {
        const d = defOf(card.id);
        if (!d) return '';
        const kind = kindOf(card.id);
        const n = plain ? null : numbersOf(card);
        const hidden = states && Array.isArray(card.kw) && card.kw.includes('skryty');
        const sleep = states && (card.frz > 0 || card.na);
        const over = `${hidden ? `<span class="dk-veil">${img(`${ART}/stav-skryty.webp`)}</span>` : ''}${sleep ? '<span class="dk-night"></span>' : ''}`;
        const cls = ['dk', 'dk-mini', Alba.isAlbum(card) ? '' : `dk-o dk-o-${TYPE_CLASS[kind]}`, hidden ? 'dk-hidden' : ''].filter(Boolean).join(' ');
        return `<span class="${cls}" data-dk="${esc(card.id)}">
            ${cardHtml(card, over)}
            ${nameHtml(nameOf(card.id))}
            ${cost && !plain ? num('lucerna-sviti', d.c, 'dk-cost') : ''}
            ${n ? num('stat-utok', n.a, 'dk-atk', n.aTone) + num('stat-vydrz', n.h, 'dk-hp', n.hTone) : ''}
            ${kind === 'tvor' ? rankMark(card) : `<span class="dk-foot">${typeMark(card.id)}</span>`}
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
    const TIER_NAME = { B: 'Běžný druh', V: 'Vzácný druh', S: 'Super vzácný druh', L: 'Legendární druh' };
    // Karta s textem vedle (výběr karet, výměna): malá karta, vedle název a celý účinek čitelným písmem
    const tile = (card) => `${face(card)}<span class="dk-tile-text"><b${/\S{12}/.test(nameOf(card.id)) ? ' class="dk-tile-long"' : ''}>${esc(nameOf(card.id))}</b><small>${esc(lineOf(card))}</small></span>`;

    const rowHtml = (row) => `<li class="du-exp${row.off ? ' du-exp-off' : ''}">${row.group ? medal(row.group, 'du-exp-art dk-medal') : row.art ? img(row.art, 'du-exp-art') : `<span class="du-exp-art"><i data-lucide="${row.icon || 'sparkles'}"></i></span>`}<span><b>${esc(row.title)}</b> ${esc(row.text)}</span></li>`;
    // Velká karta: tvor = celá karta z alba bez symbolů (otáčí ji Alba.zoom, viz mountDetail), vedle ní cena, útok, výdrž, vzácnost
    // a skupina, pod ní schopnost a vysvětlení. Ostatní karty stejně, jen ve svém rámečku
    const merge = (card) => { const own = card.card || card; return { ...own, ...card, name: own.name, look: own.look, alb: own.alb, ref: own.ref, src: own.src, st: own.st, own: own.own, phase: own.phase }; };
    const statHtml = (icon, value, label, cls, tone = '') => `<div class="${cls}${tone ? ` dk-${tone}` : ''}">${img(`${ART}/${icon}.webp`)}<b>${value}</b><span>${label}</span></div>`;
    const detail = (raw, { note = '' } = {}) => {
        const card = merge(raw);
        const d = defOf(card.id);
        const kind = kindOf(card.id);
        const n = numbersOf(card);
        const album = Alba.isAlbum(card);
        const named = Boolean(card.name && card.name !== nameOf(card.id));
        const tier = tierOf(card.id);
        const star = starText(card);
        const sub = [named ? fullNameOf(card.id) : '', card.src === 'pujcena' ? 'půjčená karta' : card.tok || d.token ? 'přivolaný tvor' : ''].filter(Boolean).join(', ');
        const url = album ? Alba.urlOf(card) : '';
        const picture = album
            ? `<div class="dk-zoom" data-dk-zoom data-tier="${esc(Alba.tierOf(card))}">${url ? img(url, 'dk-alb') : `<span class="dk-win">${windowHtml(card)}</span>`}</div>${card.src === 'pujcena' ? '<span class="dk-stamp">půjčená</span>' : ''}`
            : face(card, { plain: true });
        const line = d.text ? lineOf({ ...card, kw: [] }) : keywordsOf(card).length ? '' : lineOf(card);
        return `<div class="du-detail" data-duel-detail="${esc(card.id)}">
            <div class="du-detail-top"><div class="du-detail-card">${picture}</div>
                <div class="du-detail-facts"><h2>${esc(named ? card.name : fullNameOf(card.id))}</h2>${sub ? `<p class="du-detail-sub">${esc(cap(sub))}</p>` : ''}
                <div class="du-detail-stats">${statHtml('lucerna-sviti', d.c, 'cena', 'dk-d-cost')}${n ? statHtml('stat-utok', n.a, 'útok', 'dk-d-atk', n.aTone) + statHtml('stat-vydrz', n.h, 'výdrž', 'dk-d-hp', n.hTone) : ''}</div>
                ${tier && !d.token ? `<p class="du-detail-rank">${img(`${ART}/drahokam-${TIER_ART[tier]}.webp`)}${TIER_NAME[tier]}</p>` : ''}
                <p class="du-detail-rank">${kind === 'tvor' ? `${medal(d.g)}${esc(K.GROUPS[d.g].name)}` : `${typeMark(card.id, 'dk-medal')}${KIND_NAME[kind]}`}</p></div></div>
            ${line || star ? `<p class="du-detail-line">${esc(line)}${star ? `<span>${'★'.repeat(card.st)} ${esc(star)}</span>` : ''}</p>` : ''}
            <ul class="du-detail-list">${explain(card).slice(0, 5).map(rowHtml).join('')}</ul>${note ? `<p class="du-detail-note">${esc(note)}</p>` : ''}</div>`;
    };
    // Po vložení detailu do stránky: karta z alba se dokreslí v plné velikosti a jde s ní otáčet
    const mountDetail = (root, raw, options) => { const box = root && root.querySelector('[data-dk-zoom]'); return box ? Alba.zoom(box, merge(raw), options) : null; };

    return { ART, KIND_NAME, GROUP_ART, SAVCI, ILUSTRACE, STATE_ART, OTHER_ART, SCENE_ART, illustrationOf, esc, cap, img, nameOf, fullNameOf, defOf, kindOf, groupOf, tierOf, creatureArt, artOf, starText, keywordsOf, lineOf, huntOf, medal, typeMark, numbersOf, labelOf, nameHtml, face, back, tile, explain, detail, mountDetail };
});
