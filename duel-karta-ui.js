// Karetní duel: vykreslení karty (docs/sovicka/85-karetni-duel.md, oddíly 85.10 a 85.28; grafika docs/obrazky/95-karetni-duel.md).
// Jediné místo, které skládá HTML duelové karty: používá ho hrací plocha, ruka, výběr balíčku, detail karty a později Hnízdo.
// - Karta je 5 : 7 a všechny míry jsou v em (1 em = 1/20 šířky), velikost řídí jen proměnná --dk-w na kartě nebo nad ní.
// - Tvor: celá karta z alba (duel-karta-alba-ui.js), přes ni cena, útok, výdrž, znak skupiny s prstencem a drahokamem podle
//   vzácnosti druhu a proužek se jménem druhu. Proužek je na všech kartách stejný (barva, tvar, výška, písmo i poloha).
//   Dokud se karta z alba kreslí, je na jejím místě tvor na pozadí skupiny.
// - Pomůcky, Prostředí, Lsti a přivolaní tvorové v albu nejsou: barevný okraj, světlý papír a vlastní ilustrace v okně.
// - Vejce (85.34) nemá útok, vlevo dole je místo něj na poli odpočet do vylíhnutí. Vlastní karta vejce je karta z alba, půjčená
//   a soupeřova má obrázek podle vzácnosti a na poli oblouk místo obdélníku. Zralé vejce (vylíhne se určitě příští tah) je prasklé.
// - Texty karet píše duel-texty.js (oddíl 85.31), tady se jen kreslí. Nic se nepočítá po svém, čísla dává engine.
// Karta je { id, own, st, src, ref, name, ob, phase, look, alb } (balíček, ruka), tvor na poli navíc { a, h, m, kw … }.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./nest.js') : root.MudrlantNest,
        isNode ? require('./duel-karta-alba-ui.js') : root.MudrlantDuelAlba,
        isNode ? require('./duel-texty.js') : root.MudrlantDuelTexty,
        isNode ? require('./duel-skorapky-ui.js') : root.MudrlantDuelSkorapky,
        isNode ? require('./duel-symboly.js') : root.MudrlantDuelSymboly
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelKarta = api;
})(typeof self !== 'undefined' ? self : this, (K, Duel, Nest, Alba, Texty, Skorapky, Symboly) => {
    'use strict';
    const ART = 'icons/duel';
    const NEST = 'icons/hnizdo';
    const esc = (value) => String(value === undefined || value === null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const cap = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : '');
    const img = (src, cls = '', extra = '') => `<img src="${src}" alt="" draggable="false" decoding="sync"${cls ? ` class="${cls}"` : ''}${extra}>`;

    // Pomůcky, Prostředí, Lsti a přivolaní tvorové mají vlastní ilustraci icons/duel/karta-<id>.webp: malovaná scéna přes celé okno
    // karty, motiv uprostřed (docs/obrazky/95-karetni-duel.md). Žetony mají soubory podle zvířete
    const TOKEN_FILE = { vrabcik: 'vrabec', kure: 'kuratko' };
    const illustrationOf = (id) => `${ART}/karta-${TOKEN_FILE[id] || id}.webp`;
    const crackedOf = (id) => `${ART}/karta-${id}-puk.webp`; // vejce s prasklinami
    // Skupiny: soubory skupina-* (znak) a pozadi-* (než se dokreslí karta z alba)
    const GROUP_ART = { sova: 'sovy', ptak: 'ptaci', plaz: 'plazi', bezob: 'bezobratli', savec: 'savci', baj: 'bajni' };
    const TIER_ART = { B: 'bezna', V: 'vzacna', S: 'supervzacna', L: 'legendarni' };
    const TYPE_ART = { tvor: 'typ-tvor', pomucka: 'typ-vedeni', prostredi: 'typ-prostredi', lest: 'typ-lest' };
    const KIND_NAME = { tvor: 'Tvor', ...K.OTHER_KINDS };

    const defOf = (id) => Duel.rules.def(id);
    const kindOf = (id) => Duel.rules.kindOf(id);
    const isCreature = (id) => Duel.rules.isCreatureId(id);
    const isEgg = (card) => Duel.rules.isEgg(card);
    // Vejce na poli má odpočet (eg), v ruce a v balíčku ne
    const eggTime = (card) => (isEgg(card) && Number.isFinite(card.eg) ? Texty.hatchTime(card, Boolean(card.now)) : null);
    // Jméno na kartě: krátké jméno druhu z Hnízda, žeton a další karty z katalogu
    const nameOf = (id) => (K.SPECIES[id] ? (Nest && Nest.SPECIES[id] ? Nest.SPECIES[id].short : id) : (defOf(id) || {}).name || id);
    const fullNameOf = (id) => (K.SPECIES[id] && Nest && Nest.SPECIES[id] ? Nest.SPECIES[id].name || nameOf(id) : nameOf(id));
    // Na proužek se celé jméno nevejde čitelně, vedle karty a v detailu zůstává celé
    const STRIP_NAME = { dub: 'Starý dub', 'vejce-super': 'Super vzácné' };
    const stripName = (id) => STRIP_NAME[id] || nameOf(id);
    const groupOf = (id) => (isCreature(id) ? defOf(id).g : '');

    const creatureArt = (card) => {
        const phase = card.phase && card.phase <= 5 ? card.phase : 5;
        const look = card.look || card.id;
        return Nest ? Nest.owlArt(look, phase) : `${NEST}/hnizdo-${card.id}-${phase}.webp`;
    };
    // Obrázky karty, které je dobré mít načtené dřív, než se ukáže (duel-ui.js předem načte ruku, balíček a pole)
    const artOf = (card) => (isEgg(card) ? [illustrationOf(card.id), crackedOf(card.id)] : !Alba.isAlbum(card) ? [illustrationOf(card.id)] : Alba.urlOf(card) ? [] : [creatureArt(card)]);

    // --- Texty ---
    const keywordsOf = (card) => {
        const d = defOf(card.id);
        const list = Array.isArray(card.kw) ? card.kw : (d && d.kw) || [];
        return list.filter(id => K.KEYWORDS[id]);
    };
    // Krátký text karty (panel, dlaždice, ukázka, popis pro čtečku). foe = karta soupeře: věty jsou z pohledu hráče na ni
    const lineOf = (card, { foe = Boolean(card.foe) } = {}) => Texty.short(card, { foe });

    // --- Kousky karty ---
    const medal = (g, cls = 'dk-medal') => (GROUP_ART[g] ? img(`${ART}/skupina-${GROUP_ART[g]}.webp`, cls) : '');
    // Vejce vlastní znak nemá: jeho znakem je samo vejce v kolečku (výřez z obrázku karty)
    const typeMark = (id, cls = 'dk-type') => (K.EGGS[id] ? `<span class="${cls} dk-egg-mark">${img(illustrationOf(id))}</span>` : img(`${ART}/${TYPE_ART[kindOf(id)]}.webp`, cls));
    const num = (icon, value, cls, tone = '') => `<span class="dk-num ${cls}${tone ? ` dk-${tone}` : ''}">${img(`${ART}/${icon}.webp`)}<b>${value}</b></span>`;
    // Okno karty: ilustrace, u tvora z alba tvor na pozadí skupiny, než se jeho karta dokreslí
    const windowHtml = (card, cracks = false) => (isEgg(card) ? `${img(illustrationOf(card.id), 'dk-bg')}${cracks ? img(crackedOf(card.id), 'dk-bg dk-puk') : ''}` : Alba.isAlbum(card)
        ? `${img(`${ART}/pozadi-${GROUP_ART[groupOf(card.id)]}.webp`, 'dk-bg')}<span class="dk-ground"></span>${img(creatureArt(card), `dk-art dk-art-p${card.phase && card.phase < 5 ? card.phase : 5}`)}`
        : img(illustrationOf(card.id), 'dk-bg'));
    // Stav tvora na poli vpravo nahoře: měsíc = teď nesmí zaútočit, škrtnutý štít a páska se slovem = odkrytý (zaútočil na hrdinu, takže se
    // do svého dalšího tahu nebrání, 85.44). Co umí, říkají symboly vlevo (duel-symboly.js)
    const stateHtml = (c) => {
        const list = [
            c.op ? Symboly.one('!stit', 'dk-state') : '',
            c.frz > 0 || c.na ? img(`${ART}/stav-spanek.webp`, 'dk-state', ` title="${c.na ? 'V tomhle tahu nesmí zaútočit' : 'V příštím tahu nesmí zaútočit'}"`) : ''
        ].filter(Boolean);
        return `${list.length ? `<span class="dk-states">${list.join('')}</span>` : ''}${c.op ? `<b class="dk-odkryty">${Texty.say('{odkryty}', c.id)}</b>` : ''}`;
    };
    const tierOf = (id) => (K.SPECIES[id] ? K.SPECIES[id].t : K.EGGS[id] ? K.EGGS[id].t : K.TOKENS[id] ? 'B' : '');
    // Písmo jména na proužku: největší z SIZES, se kterým se jméno vejde. Šířka znaků je odhad pro tučné písmo aplikace (em),
    // vejití všech jmen hlídá e2e-duel. dk-s = celý proužek (jeden řádek), dk-c = vějíř, kde kus karty zakrývá soused (dva řádky)
    const SIZES = [1.6, 1.75, 1.9, 2.05, 2.2, 2.35, 2.5, 2.65, 2.8];
    const charWidth = (ch) => (/[mwMW]/.test(ch) ? 0.88 : /[ilíjtfr ]/.test(ch) ? 0.36 : /[A-ZÁČĎÉÍŇÓŘŠŤÚŽ]/.test(ch) ? 0.68 : 0.57);
    const textWidth = (text) => [...text].reduce((sum, ch) => sum + charWidth(ch), 0);
    const sizeFor = (width, room, max) => { let at = 0; SIZES.forEach((size, i) => { if (size <= max && size * width <= room) at = i; }); return at; };
    const nameClass = (name) => { const words = name.split(' '); return `dk-s${sizeFor(textWidth(name), 18.4, 2.8)} dk-c${sizeFor(Math.max(...words.map(textWidth)), 11.3, words.length > 1 ? 1.75 : 2.8)}`; };
    const nameHtml = (name, mark = '') => `<span class="dk-name"><b class="${nameClass(name)}">${esc(name)}</b>${mark}</span>`;

    // Čísla karty: tvor na poli má skutečný útok (atk = Duel.rules.atkOf) a výdrž, karta v balíčku čísla z enginu. Vejce má jen výdrž
    const numbersOf = (card) => {
        const base = isCreature(card.id) || isEgg(card) ? Duel.creatureStats(card.card || { id: card.id, own: card.own, st: card.st, vy: card.vy, sk: card.sk }) : null;
        if (!base) return null;
        const onBoard = Number.isFinite(card.a) && Number.isFinite(card.h);
        const a = Number.isFinite(card.atk) ? card.atk : onBoard ? card.a : base.a;
        const h = onBoard ? card.h : base.h;
        if (isEgg(card)) return { h, hTone: onBoard && h < card.m ? 'down' : '' };
        return { a, h, aTone: onBoard && a > base.a ? 'up' : onBoard && a < base.a ? 'down' : '', hTone: onBoard && h < card.m ? 'down' : onBoard && h > base.h ? 'up' : '' };
    };

    // Hrdina může být v balíčku i jako karta (přání uživatele 1. 1. 2027). Jeho karta má korunku, ať je vidět, že jde o téhož tvora.
    // heroRef = id tvora v Hnízdě, nastavuje ho výběr balíčku (duel-vyber-ui.js) a deska (duel-deska-ui.js) před kreslením
    let heroRef = '';
    const setHero = (ref) => { heroRef = ref || ''; };
    const isHero = (card) => Boolean(heroRef && card.ref === heroRef && card.src === 'tvor' && !card.foe && !isEgg(card));

    // Popis karty pro čtečku a testy
    const labelOf = (card, options) => {
        const d = defOf(card.id);
        if (!d) return '';
        const n = numbersOf(card);
        return `${card.name && card.name !== nameOf(card.id) ? `${card.name}, ` : ''}${nameOf(card.id)}, ${isHero(card) ? 'tvůj hrdina, ' : ''}${isEgg(card) ? 'neútočí' : KIND_NAME[kindOf(card.id)]}, cena ${d.c}${n && n.a !== undefined ? `, útok ${n.a}` : ''}${n ? `, výdrž ${n.h}` : ''}. ${card.op ? `${Texty.openLine(card, Boolean(options && options.foe))} ` : ''}${lineOf(card, options)}`;
    };

    // --- Karta ---
    // Podklad karty: karta z alba (data-alb = klíč, ať ji duel-karta-alba-ui.js po dokreslení doplní na místo), nebo okno v rámečku
    const TYPE_CLASS = { pomucka: 'pomucka', prostredi: 'prostredi', lest: 'lest', tvor: 'zeton', vejce: 'vejce' };
    // cracks = karta vejce i s prasklinami: obecné má druhý obrázek, na vlastní kartě se lom kreslí přes její vejce
    const cardHtml = (card, over = '', cracks = false) => {
        if (!Alba.isAlbum(card)) return `<span class="dk-card"><span class="dk-win">${windowHtml(card, cracks)}</span>${over}</span>`;
        const url = Alba.urlOf(card);
        const style = Alba.styleOf(card);
        const at = cracks ? Alba.eggAt(card) : null;
        return `<span class="dk-card" data-alb="${esc(Alba.keyOf(card))}" data-style="${esc(style)}" data-up="${Alba.upOf(style)}">${url ? img(url, 'dk-alb') : `<span class="dk-win">${windowHtml(card, cracks)}</span>`}${at ? Skorapky.crackSvg(at) : ''}${over}</span>`;
    };
    // Znak skupiny: prstenec podle vzácnosti druhu a pod ním její drahokam
    const rankMark = (card) => { const tier = tierOf(card.id); return `<span class="dk-foot dk-rank dk-${tier}">${isEgg(card) ? typeMark(card.id, 'dk-medal') : medal(groupOf(card.id))}${img(`${ART}/drahokam-${TIER_ART[tier]}.webp`, 'dk-gem')}</span>`; };
    // Odpočet vejce na poli: za jak dlouho se nejpozději vylíhne. Na místě útoku, ať je hned vidět, že vejce neútočí
    const waitHtml = (time) => `<span class="dk-wait${time.ripe ? ' dk-wait-ripe' : ''}"><small>vylíhne se</small><b>${time.text}</b></span>`;
    // face(card, { cost: false (na poli se cena neukazuje), states: true (na poli: spánek, keř, symboly schopností nahoře místo pod cenou), plain: true (bez čísel, vedle nich je detail), cracks: true (vejce i s prasklinami, pro líhnutí),
    // umi: false (bez symbolů schopností), foe = karta soupeře, bonus = 'on' | 'off' (bonus za odpověď platí / neplatí) })
    const face = (card, { cost = true, states = false, plain = false, cracks = false, umi = !plain, foe = Boolean(card.foe), bonus = '' } = {}) => {
        const d = defOf(card.id);
        if (!d) return '';
        const kind = kindOf(card.id);
        const n = plain ? null : numbersOf(card);
        const hidden = states && Array.isArray(card.kw) && card.kw.includes('skryty');
        const time = states ? eggTime(card) : null;
        const sleep = states && (card.frz > 0 || card.na);
        const over = `${hidden ? `<span class="dk-veil">${img(`${ART}/stav-skryty.webp`)}</span>` : ''}${sleep ? '<span class="dk-night"></span>' : ''}`;
        const cls = ['dk', 'dk-mini', Alba.isAlbum(card) ? '' : `dk-o dk-o-${TYPE_CLASS[kind]}`, hidden ? 'dk-hidden' : '', isEgg(card) ? `dk-egg dk-egg-${tierOf(card.id)}` : '', states && isEgg(card) ? 'dk-egg-pole' : '', time && time.ripe ? 'dk-egg-ripe' : ''].filter(Boolean).join(' ');
        return `<span class="${cls}" data-dk="${esc(card.id)}">
            ${cardHtml(card, over, cracks || Boolean(time && time.ripe))}
            ${nameHtml(stripName(card.id), !foe && isHero(card) ? img(`${ART}/korunka.webp`, 'dk-crown') : '')}
            ${cost && !plain ? num('lucerna-sviti', d.c, 'dk-cost') : ''}
            ${n && n.a !== undefined ? num('stat-utok', n.a, 'dk-atk', n.aTone) : ''}${n ? num('stat-vydrz', n.h, 'dk-hp', n.hTone) : ''}
            ${time ? waitHtml(time) : kind === 'tvor' || kind === 'vejce' ? rankMark(card) : `<span class="dk-foot">${typeMark(card.id)}</span>`}
            ${states ? stateHtml(card) : ''}${umi ? Symboly.html(card, { foe, bonus, cls: states ? 'dk-umi-pole' : '' }) : ''}
        </span>`;
    };
    // Rub karty
    const back = (cls = '') => `<span class="dk dk-mini dk-back${cls ? ` ${cls}` : ''}">${img(`${ART}/rub.webp`)}</span>`;

    // --- Detail karty: velká karta a pod ní bloky s nadpisy (Texty.blocks): co umí, bonus, na koho je silnější a kdo na ni ---
    const TIER_NAME = { B: 'Běžný', V: 'Vzácný', S: 'Super vzácný', L: 'Legendární' };
    const EGG_TIER_NAME = { B: 'Běžné', V: 'Vzácné', S: 'Super vzácné', L: 'Legendární' };
    // Karta s textem vedle (výběr karet, výměna): malá karta, vedle název a celý účinek čitelným písmem
    const tile = (card) => `${face(card)}<span class="dk-tile-text"><b${/\S{12}/.test(nameOf(card.id)) ? ' class="dk-tile-long"' : ''}>${esc(nameOf(card.id))}</b><small>${esc(lineOf(card))}</small></span>`;

    // Skupina, na kterou má druh vlastní výhodu (row.own), má v detailu stejný terč jako na kartě
    const rowArt = (row) => (row.groups ? `<span class="du-exp-groups">${row.groups.map(g => (row.own ? Symboly.one(`terc ${g}`, 'du-exp-art') : medal(g))).join('')}</span>`
        : row.stars ? `<span class="du-exp-art">${row.stars}★</span>`
            : row.sym ? row.sym : row.art ? img(`${ART}/${row.art}.webp`, 'du-exp-art') : `<span class="du-exp-art"><i data-lucide="${row.icon || 'sparkles'}"></i></span>`);
    const blockHtml = (block, card) => `<section class="du-block" data-blok="${block.key}">${block.title ? `<h3>${esc(block.title)}</h3>` : ''}${block.rows.map(row => ({ ...row, sym: row.open ? Symboly.one('!stit', 'du-exp-art') : Symboly.forRow(card, row, block.key) })).map(row => `<p class="du-exp${row.off ? ' du-exp-off' : ''}">${rowArt(row)}<span>${row.title ? `<b>${esc(row.title)}:</b> ` : ''}${esc(row.text)}</span></p>`).join('')}</section>`;
    // Nadpis detailu: celé jméno druhu. Když začíná jinak než jméno na kartě (Beruška a Slunéčko sedmitečné), zůstane nahoře jméno
    // z karty a celé jméno je pod ním
    const titleOf = (id) => { const [short, full] = [nameOf(id), fullNameOf(id)]; return full === short ? { title: short, latin: '' } : full.startsWith(`${short} `) || id === 'salamandra' ? { title: full, latin: '' } : { title: short, latin: full }; };
    // Velká karta: tvor = celá karta z alba bez symbolů (otáčí ji Alba.zoom, viz mountDetail), vedle ní cena, útok, výdrž, vzácnost
    // a skupina, pod ní bloky s vysvětlením. Ostatní karty stejně, jen ve svém rámečku
    const merge = (card) => { const own = card.card || card; return { ...own, ...card, name: own.name, look: own.look, alb: own.alb, ref: own.ref, src: own.src, st: own.st, own: own.own, vy: own.vy, sk: own.sk, phase: own.phase }; };
    const statHtml = (icon, value, label, cls, tone = '') => `<div class="${cls}${tone ? ` dk-${tone}` : ''}">${img(`${ART}/${icon}.webp`)}<b>${value}</b><span>${label}</span></div>`;
    const statsHtml = (card) => {
        const n = numbersOf(card);
        return `<div class="du-detail-stats">${statHtml('lucerna-sviti', defOf(card.id).c, 'cena', 'dk-d-cost')}${n && n.a !== undefined ? statHtml('stat-utok', n.a, 'útok', 'dk-d-atk', n.aTone) : ''}${n ? statHtml('stat-vydrz', n.h, 'výdrž', 'dk-d-hp', n.hTone) : ''}</div>`;
    };
    const detail = (raw, { note = '' } = {}) => {
        const card = merge(raw);
        const foe = Boolean(raw.foe);
        const d = defOf(card.id);
        const kind = kindOf(card.id);
        const album = Alba.isAlbum(card);
        const named = Boolean(card.name && card.name !== nameOf(card.id));
        const tier = tierOf(card.id);
        const { title, latin } = titleOf(card.id);
        const sub = [latin, card.tok || d.token ? 'přivolaný tvor' : foe ? (kind === 'tvor' ? 'tvor soupeře' : kind === 'vejce' ? 'vejce soupeře' : 'karta soupeře') : kind === 'vejce' && album ? 'tvoje karta z alba' : card.src === 'pujcena' ? 'půjčená karta' : named ? `tvůj tvor ${card.name}` : '', !foe && isHero(card) ? 'zároveň tvůj hrdina' : ''].filter(Boolean).join(', ');
        const url = album ? Alba.urlOf(card) : '';
        const picture = album
            ? `<div class="dk-zoom" data-dk-zoom data-tier="${esc(Alba.tierOf(card))}">${url ? img(url, 'dk-alb') : `<span class="dk-win">${windowHtml(card)}</span>`}</div>${card.src === 'pujcena' && !foe ? '<span class="dk-stamp">půjčená</span>' : ''}`
            : face(card, { plain: true, cracks: Boolean(eggTime(card) && eggTime(card).ripe) });
        const blocks = Texty.blocks(card, { foe });
        // Délka textu rozhoduje o zhuštění na nízkém displeji: dlouhé (long), nejdelší (max, hlavně vlastní tvor s výchovou z Hnízda) a ty, které umějí víc věcí najednou (full)
        const size = blocks.flatMap(b => b.rows).reduce((sum, row) => sum + row.text.length + 40, blocks.length * 60);
        return `<div class="du-detail${size > 620 ? ' du-detail-long' : ''}${size > 760 ? ' du-detail-max' : ''}${size > 920 ? ' du-detail-full' : ''}" data-duel-detail="${esc(card.id)}">
            <div class="du-detail-top"><div class="du-detail-card">${picture}</div>
                <div class="du-detail-facts"><h2>${esc(title)}</h2>${sub ? `<p class="du-detail-sub">${esc(cap(sub))}</p>` : ''}
                ${statsHtml(card)}
                ${tier && !d.token ? `<p class="du-detail-rank">${img(`${ART}/drahokam-${TIER_ART[tier]}.webp`)}${(kind === 'vejce' ? EGG_TIER_NAME : TIER_NAME)[tier]}</p>` : ''}
                <p class="du-detail-rank">${kind === 'tvor' ? `${medal(d.g)}${esc(Texty.groupLabel(card.id))}` : `${typeMark(card.id, 'dk-medal')}${KIND_NAME[kind]}`}</p></div></div>
            <div class="du-detail-blocks">${blocks.map(b => blockHtml(b, card)).join('')}</div>${note ? `<p class="du-detail-note">${esc(note)}</p>` : ''}</div>`;
    };
    // Po vložení detailu do stránky: karta z alba se dokreslí v plné velikosti a jde s ní otáčet
    const mountDetail = (root, raw, options) => { const box = root && root.querySelector('[data-dk-zoom]'); return box ? Alba.zoom(box, merge(raw), options) : null; };

    return { ART, KIND_NAME, GROUP_ART, illustrationOf, crackedOf, isEgg, esc, cap, img, nameOf, fullNameOf, defOf, kindOf, groupOf, tierOf, creatureArt, artOf, keywordsOf, lineOf, glue: Texty.glue, glueHtml: Texty.glueHtml, medal, typeMark, numbersOf, labelOf, nameHtml, setHero, face, back, tile, statsHtml, detail, mountDetail };
});
