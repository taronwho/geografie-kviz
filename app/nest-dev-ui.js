// Hnízdo: okno Vývojář (jen ve vývojářském režimu, docs/sovicka/95-okno-vyvojar.md), část ovladače nest-ui.js. Nástroje na zkoušku
// jsou v záložkách: Vejce (nest-dev-vejce-ui.js), Tvor (fáze, praskliny, barva, druh), Péče (čas, potřeby, teplo, nemoci, zanedbání),
// Karty (styly, póza, odhalení, karty vejce a fází), Hnízdo (místo, stavba, předměty, výzdoba) a Mudrlant (jen správce). Záložka,
// výběr i posun vydrží po použití nástroje i po zavření okna. Zkoušku se zálohou Hnízda zakládá app.js (devBegin). createController
// v nest-ui.js volá create(ctx): ctx dává pomocníky a kroky ovladače, sdílený stav ovladače se čte i zapisuje přes ctx. Žádné inline
// styly (CSP).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestDevUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const VejceUi = typeof module === 'object' && module.exports ? require('./nest-dev-vejce-ui.js') : root.MudrlantNestDevVejceUi;
    const TITLE = 'Hnízdo – vývojář';
    const TABS = [['vejce', 'Vejce'], ['tvor', 'Tvor'], ['pece', 'Péče'], ['karty', 'Karty'], ['hnizdo', 'Hnízdo'], ['mudrlant', 'Mudrlant']];
    const create = (ctx) => {
        const {
            Album, Card, deps, eggImg, esc, here, hereId, isHome, load, mudrlant, Nest, now, openPolish, openReveal, owlPic, save, takeOver, tint, today, render
        } = ctx;
        // ----- Vývojář (jen ve vývojářském režimu): nástroje na zkoušku. Před prvním nástrojem app.js založí zkoušku se zálohou Hnízda
        // (devBegin); Vrátit můj postup v Nastavení Hnízdo vrátí a během zkoušky se nic nesynchronizuje do účtu. Okno se posouvá uvnitř. -----
        const DEV_BTN = 'min-h-[2.5rem] rounded-lg bg-slate-200 px-2.5 text-[12px] font-bold leading-tight text-slate-700 active:scale-95 disabled:opacity-40 dark:bg-slate-700 dark:text-slate-100';
        const DEV_MAIN = '!bg-amber-700 !text-white';
        const DEV_FIELD = 'min-h-[2.5rem] min-w-0 rounded-lg border border-slate-300 bg-white font-bold text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100';
        const DEV_SEL = `${DEV_FIELD} flex-1 px-1.5 text-[12.5px]`;
        const DEV_H = 'mb-1 text-[11px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-400';
        const DEV_HINT = 'text-[11.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400';
        const OFF = 'opacity-40';
        const b = (attrs, label, extra = '') => `<button type="button" ${attrs} class="${DEV_BTN} ${extra}">${esc(label)}</button>`;
        const opt = (value, label, current) => `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(label)}</option>`;
        const row = (...items) => `<div class="flex flex-wrap items-center gap-1.5">${items.join('')}</div>`;
        const section = (title, body) => `<section class="rounded-xl bg-white p-2 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-800/70 dark:ring-slate-700/70"><h3 class="${DEV_H}">${esc(title)}</h3>${body}</section>`;
        const hint = (text) => `<p class="${DEV_HINT}">${esc(text)}</p>`;
        const vejce = VejceUi.create({ eggImg, esc, Nest, now, tint, h: { button: b, opt, main: DEV_MAIN, field: DEV_FIELD, title: DEV_H, hint: DEV_HINT } });
        let devForm = { item: 'brouci', count: 50, feathers: 500, care: true, cardId: '', reveal: 'koruna', col: '', extraId: '', extraKind: 'e', extraStyle: '' };
        // Otevřená záložka a posun každé z nich (u vajec i podle přepínače)
        let tab = 'vejce';
        const scrolls = {};
        const scrollKey = () => (tab === 'vejce' ? `vejce:${vejce.form.kind}` : tab);
        // Náhledy karty tvora ve 30 stylech a tvora v barvách (jen vývojář; pamatují se, ať se panel po každém nástroji nekreslí znovu)
        const devThumbs = new Map();
        // Trvalá mezipaměť náhledů (Cache Storage, předpona mudrlant-album-, kterou service worker při nové verzi nechává): po dalším otevření
        // aplikace se už nakreslené náhledy jen načtou. V klíči je verze aplikace a otisk dat karty, náhledy jiné verze se smažou.
        const devStore = (() => {
            let open = null;
            return () => (open = open || (async () => {
                if (!window.caches) return null;
                const version = (await caches.keys()).filter(name => /^mudrlant-[0-9a-f]{7}$/.test(name)).sort().join('+');
                if (!version) return null;
                const store = await caches.open('mudrlant-album-dev-v1');
                const base = `${location.origin}/__dev-karty/${version}/`;
                await Promise.all((await store.keys()).filter(req => !req.url.startsWith(base)).map(req => store.delete(req)));
                return { get: async (key) => { const hit = await store.match(base + key); return hit ? hit.blob() : null; },
                    put: (key, blob) => store.put(base + key, new Response(blob, { headers: { 'Content-Type': 'image/webp' } })) };
            })().catch(() => null));
        })();
        const hash = (text) => { let h1 = 7, h2 = 11; for (let i = 0; i < text.length; i++) { h1 = Math.imul(h1 ^ text.charCodeAt(i), 2654435761); h2 = Math.imul(h2 ^ text.charCodeAt(i), 1597334677); } return `${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}`; };
        const devCardThumbs = (overlay, data) => (async () => {
            const print = hash(JSON.stringify({ ...data, card: '' }));
            const store = await devStore();
            const show = (slot, url) => { if (url && slot.isConnected) slot.innerHTML = `<img src="${esc(url)}" alt="" class="h-full w-full object-contain" draggable="false">`; };
            const keep = (key, blob) => { const url = blob ? URL.createObjectURL(blob) : ''; if (url) devThumbs.set(key, url); return url; };
            // Nejdřív najednou všechny, které už jsou nakreslené (paměť, trvalá mezipaměť)
            const left = new Set();
            await Promise.all([...overlay.querySelectorAll('[data-dev-card-thumb]')].map(async (slot) => {
                const key = `${print}-${slot.dataset.devCardThumb}`;
                const url = devThumbs.get(key) || (store ? keep(key, await store.get(key).catch(() => null)) : '');
                if (url) show(slot, url); else left.add(slot);
            }));
            // Zbytek se kreslí postupně, vždy nejdřív to, co je právě vidět, potom to, co je k obrazovce nejblíž (celá karta je těžká);
            // sloty, které okno mezitím nahradilo jiným obsahem, se už nekreslí
            const far = (slot) => { const r = slot.getBoundingClientRect(); return r.bottom < 0 ? -r.bottom : Math.max(0, r.top - window.innerHeight); };
            while (left.size && overlay.isConnected) {
                await new Promise(resolve => setTimeout(resolve, 16));
                let slot = null;
                let best = Infinity;
                for (const el of [...left]) {
                    if (!el.isConnected) { left.delete(el); continue; }
                    const d = far(el);
                    if (d < best) { best = d; slot = el; }
                }
                if (!slot) return;
                left.delete(slot);
                const style = slot.dataset.devCardThumb;
                const key = `${print}-${style}`;
                try {
                    const big = await Card.render({ ...data, card: style }, { style });
                    const small = document.createElement('canvas');
                    small.width = 162; small.height = 227;
                    const g = small.getContext('2d');
                    g.imageSmoothingQuality = 'high';
                    g.drawImage(big, 0, 0, 162, 227);
                    big.width = big.height = 0; // paměť plátna hned zpátky
                    const blob = await new Promise(resolve => small.toBlob(resolve, 'image/webp', 0.85));
                    show(slot, keep(key, blob));
                    if (blob && store) store.put(key, blob).catch(() => {});
                } catch (e) { /* jeden styl se nenakreslil, ostatní pokračují */ }
            }
        })().catch(() => {});
        const colorThumb = (sp, col, cls) => {
            const look = col === 'puvodni' ? sp : `${sp}~${col}`;
            const shine = Album.sparkle(look, 5);
            return shine ? `<span class="relative inline-block ${cls}">${owlPic(look, 5, 'stastne', 'absolute inset-0 h-full w-full')}${shine}</span>` : owlPic(look, 5, 'stastne', cls);
        };
        // ----- Obsah záložek (s = { state, t, id, v }) -----
        const eggTab = () => vejce.eggHtml();
        const beingTab = ({ v }) => {
            const phases = [[0, 'Vejce'], ['ready', 'K líhnutí'], [1, 'Holátko'], [2, 'Mládě'], [3, 'Mladá sova'], [4, 'Dospívající'], [5, 'Dospělý']];
            const now5 = v && v.c.hatched ? Nest.phaseOf(v.c) : v ? (v.hatchReady ? 'ready' : 0) : '';
            // Barva tvora doma: mřížka tvora v každé barvě a vzoru jeho druhu; dospělému se nastaví, mladý rovnou dospěje v té barvě
            const cols = v && v.c.hatched ? Nest.colorsFor(v.c.sp) : [];
            if (!cols.includes(devForm.col)) devForm = { ...devForm, col: v && v.c.col && cols.includes(v.c.col) ? v.c.col : cols[0] || '' };
            const colorTools = !v || !v.c.hatched ? hint('Barvu má jen vylíhnutý tvor.')
                : cols.length < 2 ? hint('Tenhle druh má jen původní barvu.')
                    : `<div data-dev-colors class="grid ${cols.some(col => Nest.COLORS[col].name.length > 11) ? 'grid-cols-3 min-[420px]:grid-cols-4' : 'grid-cols-4'} gap-1.5">${cols.map(col => `<button type="button" data-dev-col="${esc(col)}" aria-pressed="${col === devForm.col}" class="hn-dev-tile"><span class="hn-dev-pic">${colorThumb(v.c.sp, col, 'absolute inset-0 h-full w-full')}</span><span class="hn-dev-name">${esc(Nest.COLORS[col].name)}</span></button>`).join('')}</div>
                        <div class="mt-1.5">${b('data-nest-dev="color"', v.adult ? 'Nastavit barvu' : 'Dospělý v této barvě', `${DEV_MAIN} w-full`)}</div>`;
            return `${v ? '' : hint('Na tomhle místě teď nikdo není. Přidej vejce na záložce Vejce.')}
                ${section('Fáze', `<div class="grid grid-cols-3 gap-1.5">${phases.map(([p, label]) => b(`data-nest-dev="phase" data-value="${p}" aria-pressed="${p === now5}"`, label, v ? (p === now5 ? DEV_MAIN : '') : OFF)).join('')}
                    ${b('data-nest-dev="grow"', 'Dorůst do další fáze', `col-span-2${v ? '' : ` ${OFF}`}`)}</div>`)}
                ${section('Praskliny vejce', `<div class="grid grid-cols-4 gap-1.5">${[0, 1, 2, 3].map(n => b(`data-nest-dev="crack" data-value="${n}" aria-pressed="${ctx.devCrack === n}" aria-label="Praskliny ${n}"`, n ? String(n) : 'Žádné', ctx.devCrack === n ? DEV_MAIN : '')).join('')}</div>`)}
                ${section('Barva tvora', colorTools)}
                ${section('Druh tvora', `${hint('Klepnutím se tvor na tomhle místě hned změní.')}<div class="mt-1.5 flex flex-col gap-1.5">${vejce.speciesHtml()}</div>`)}`;
        };
        const careTab = ({ state, v }) => {
            const warmN = Nest.balance(state).items[Nest.WARM_ITEM] || 0;
            const needs = v && v.list.total ? v.list.needs.map(need => `<div class="mb-1.5 flex items-center gap-1.5 last:mb-0"><span class="w-24 text-[12.5px] font-bold leading-tight text-slate-700 dark:text-slate-200">${esc(need.label)} <span class="tabular-nums text-slate-500 dark:text-slate-400">${need.level}</span></span>${[0, 50, 100].map(level => b(`data-nest-dev="need" data-need="${need.id}" data-value="${level}" aria-label="${esc(need.label)} na ${level}"`, String(level), 'flex-1')).join('')}</div>`).join('') : hint('Nic nepotřebuje.');
            return `${section('Čas', `${row(b('data-nest-dev="day"', '+1 den', DEV_MAIN), `<label class="flex min-h-[2.5rem] items-center gap-1.5 px-1 text-[12.5px] font-bold text-slate-700 dark:text-slate-200"><input type="checkbox" data-dev-field="care" ${devForm.care ? 'checked' : ''} class="h-5 w-5">s péčí</label>`, b('data-nest-dev="day-care"', '+1 den s hotovou péčí'))}`)}
                ${section('Potřeby', needs)}
                ${section('Teplo vejce', `<div class="flex items-center gap-1.5"><span class="flex-1 text-[12.5px] font-bold text-slate-700 dark:text-slate-200">Dečky v zásobě: <span data-dev-warm class="tabular-nums">${warmN}</span></span>${b('data-nest-dev="warm-add"', '+5 deček')}${b('data-nest-dev="warm-none"', 'Bez deček', warmN ? '' : OFF)}</div>`)}
                ${section('Nemoci', row(...Object.keys(Nest.ILLS).map(ill => b(`data-nest-dev="sick" data-value="${ill}"`, Nest.ILLS[ill].name)), b('data-nest-dev="sick" data-value="cure"', 'Vyléčit vše', '!bg-emerald-100 !text-emerald-900')))}
                ${section('Zanedbání', row(...Nest.DEV_NEGLECT.map(([days, label]) => b(`data-nest-dev="neglect" data-value="${days}"`, `${label} (${days} d)`))))}`;
        };
        // Karty: libovolnému tvorovi (hnízdo, les, krmítko) jakýkoli styl, vyleštit hned a ukázka odhalení
        const styleName = (style) => (Card && Card.CARD_STYLES[style] ? Card.CARD_STYLES[style].name : style);
        const cardTab = ({ state, id }) => {
            const own = Object.keys(state.c).filter(key => state.c[key].hatched && state.c[key].sp && state.c[key].w !== 'memory');
            if (!own.includes(devForm.cardId)) devForm = { ...devForm, cardId: id && own.includes(id) ? id : own[0] || '' };
            const cardC = devForm.cardId ? state.c[devForm.cardId] : null;
            const placeName = (c) => (c.w === 'forest' ? 'les' : c.w === 'krmitko' ? 'krmítko' : c.w === 'sklad' || c.w === 'wait' ? 'u babičky' : 'hnízdo');
            const tiers = Nest.Cards.TIERS.map(tier => [tier, Nest.Cards.stylesIn(tier.id)]);
            const cardPose = (cardC && cardC.kr && cardC.kr.o) || {};
            // Oddíl 30: karta vejce (i běžnému vejci či už vylíhnutému tvorovi) a karta fáze; styl Los = jako ve hře, jinak zvolený
            const extraOwn = Object.keys(state.c).filter(key => state.c[key].w !== 'memory' && (state.c[key].hatched || state.c[key].w !== 'sklad' || Nest.isSuperEgg(state.c[key].eg)));
            if (!extraOwn.includes(devForm.extraId)) devForm = { ...devForm, extraId: id && extraOwn.includes(id) ? id : extraOwn[0] || '' };
            const extraName = (c) => (c.hatched && c.sp ? `${c.name || Nest.SPECIES[c.sp].short} (${Nest.phaseNamesOf(c)[Nest.phaseOf(c)].toLowerCase()})` : `${Nest.eggName(c)} (${c.w === 'sklad' ? 'sklad' : placeName(c)})`);
            const extraStyles = [['', 'Styl: los'], ...Nest.Cards.EGG_STYLE_IDS.map(st => [st, `Vaječný: ${styleName(st)}`]), ...Nest.Cards.STYLE_IDS.map(st => [st, styleName(st)])];
            const extraTools = !extraOwn.length ? hint('Zatím tu není žádné vejce ani tvor.')
                : `<div class="flex gap-1.5"><select data-dev-field="extraId" aria-label="Vejce nebo tvor" class="${DEV_SEL}">${extraOwn.map(key => opt(key, extraName(state.c[key]), devForm.extraId)).join('')}</select>
                    <select data-dev-field="extraKind" aria-label="Karta" class="${DEV_SEL} !flex-none w-[7rem]">${[['e', 'Karta vejce'], ['f1', 'Fáze 1'], ['f2', 'Fáze 2'], ['f3', 'Fáze 3'], ['f4', 'Fáze 4']].map(([k, label]) => opt(k, label, devForm.extraKind)).join('')}</select></div>
                    <div class="mt-1.5 flex gap-1.5"><select data-dev-field="extraStyle" aria-label="Styl karty" class="${DEV_SEL}">${extraStyles.map(([st, label]) => opt(st, label, devForm.extraStyle)).join('')}</select>
                    ${b('data-nest-dev="extra-card"', 'Dát kartu', DEV_MAIN)}</div>`;
            const extra = section('Karty vejce a fází', extraTools);
            if (!Card || !cardC) return `${section('Karta tvora', hint('Zatím tu není žádný vylíhnutý tvor.'))}${extra}`;
            return `${section('Karta tvora', `<div class="flex gap-1.5"><select data-dev-field="cardId" data-dev-rerender aria-label="Tvor" class="${DEV_SEL}">${own.map(key => opt(key, `${state.c[key].name || Nest.SPECIES[state.c[key].sp].short} (${placeName(state.c[key])})`, devForm.cardId)).join('')}</select>
                    ${b('data-nest-dev="card-polish"', 'Vyleštit hned', DEV_MAIN)}</div>
                    <div class="mt-1.5 flex gap-1.5"><select data-dev-field="reveal" aria-label="Styl pro ukázku odhalení" class="${DEV_SEL}">${tiers.map(([tier, list]) => `<optgroup label="${esc(tier.name)}">${list.map(style => opt(style, styleName(style), devForm.reveal)).join('')}</optgroup>`).join('')}</select>
                    ${b('data-nest-dev="card-reveal"', 'Ukázat odhalení')}</div>`)}
                ${extra}
                ${section('Póza karty', `<div data-dev-pose class="flex flex-col gap-1.5"><div class="flex gap-1.5">
                        <select data-dev-pose-e aria-label="Oči" class="${DEV_SEL}">${[['', 'Oči otevřené'], ['z', 'Oči zavřené'], ['m', 'Mrknutí']].map(([v2, label]) => opt(v2, label, (cardPose.e || ''))).join('')}</select>
                        <select data-dev-pose-a aria-label="Moment" class="${DEV_SEL}">${[['', 'Bez momentu'], ['k', cardC && Nest.hasLeg(cardC.sp) ? 'Zvednutá noha' : 'Křídla'], ['s', 'Šťastné oči'], ['v', 'Velké oči']].map(([v2, label]) => opt(v2, label, (cardPose.a || ''))).join('')}</select></div>
                        <div class="flex justify-between">${[['f', 'zrcadlově'], ['z', 'větší'], ['t', 'náklon']].map(([k, label]) => `<label class="flex min-h-[2.5rem] items-center gap-1.5 px-1 text-[12.5px] font-bold text-slate-700 dark:text-slate-200"><input type="checkbox" data-dev-pose-${k} ${cardPose[k] ? 'checked' : ''} class="h-5 w-5">${label}</label>`).join('')}</div>
                        ${b('data-nest-dev="card-pose"', 'Nastavit pózu', 'w-full')}</div>`)}
                ${section('Styl karty', `<div data-dev-cards class="flex flex-col gap-1.5">${tiers.map(([tier, list]) => `<div><p class="${DEV_HINT}">${esc(tier.name)}</p><div class="grid grid-cols-4 gap-1.5">${list.map(style => `<button type="button" data-nest-dev="card-style" data-value="${esc(style)}" aria-pressed="${cardC.card === style}" aria-label="${esc(styleName(style))}" class="flex min-w-0 flex-col items-center rounded-md p-0.5 ring-1 ring-slate-200 aria-pressed:ring-2 aria-pressed:ring-amber-600 dark:ring-slate-600"><span data-dev-card-thumb="${esc(style)}" class="flex aspect-[5/7] w-full items-center justify-center overflow-hidden rounded"><i data-lucide="loader" class="h-3 w-3 motion-safe:animate-spin"></i></span><span class="wrap-anywhere mt-0.5 block w-full text-center text-[10px] font-bold leading-tight text-slate-700 dark:text-slate-200">${esc(styleName(style))}</span></button>`).join('')}</div></div>`).join('')}</div>`)}
                ${section('Ruby karet podle vzácnosti', `<div data-dev-backs class="grid grid-cols-10 gap-0.5">${Nest.Cards.TIERS.map(tier => `<span data-dev-back="${esc(tier.id)}" title="${esc(tier.name)}" class="relative block aspect-[5/7] overflow-hidden rounded-sm"><span class="${esc(Nest.Cards.backOf(tier.id).cls)}"></span></span>`).join('')}</div>`)}`;
        };
        const placeTab = ({ state, t, v }) => {
            const adults = Nest.forest(state).filter(f => Nest.placeOf(state.c[f]) === Nest.kindOf(here())).length;
            // Nástroje pracují s tím, odkud se panel otevřel: hnízdo, nebo Vánoční krmítko
            const krm = here() === 'krmitko';
            const home = krm ? 'krmítka' : here() === 'nest' ? 'hnízda' : Nest.isDomov(here()) ? 'domova' : Nest.isTajne(here()) ? 'Tajemného hnízda' : `hnízda ${Nest.SITE_INFO[here()].where}`;
            // Stavba (oddíl 25): rozestavěné hnízdo hned celé, zbourat poslední (tvor z něj uhne) a materiál navíc
            const site = Nest.buildSite(state);
            const items = Nest.balance(state).items;
            return `${section(krm ? 'Krmítko a Soví les' : 'Hnízdo a Soví les', row(b('data-nest-dev="empty"', krm ? 'Prázdné krmítko' : 'Prázdné hnízdo', v ? '' : OFF), b('data-nest-dev="to-forest"', 'Dospělého do lesa', v && v.adult ? '' : OFF), b('data-nest-dev="from-forest"', `Z lesa do ${home} (${adults})`, adults ? '' : OFF)))}
                ${section('Předměty a peříčka', `<div class="flex gap-1.5"><select data-dev-field="item" aria-label="Předmět" class="${DEV_SEL}">${Nest.ITEM_IDS.map(item => opt(item, Nest.ITEMS[item].name, devForm.item)).join('')}</select>
                    <input data-dev-field="count" type="number" inputmode="numeric" min="1" max="9999" value="${devForm.count}" aria-label="Počet" class="${DEV_SEL} !flex-none w-16">${b('data-nest-dev="give"', 'Přidat', DEV_MAIN)}</div>
                    <div class="mt-1.5 flex gap-1.5"><input data-dev-field="feathers" type="number" inputmode="numeric" min="1" max="999999" value="${devForm.feathers}" aria-label="Peříčka" class="${DEV_SEL}">${b('data-nest-dev="feathers"', 'Přidat peříčka')}${b('data-nest-dev="all-items"', 'Vše ×99')}</div>`)}
                ${section('Stavba hnízd', `${row(b('data-nest-dev="build"', site ? `Postavit: ${Nest.SITE_INFO[site].short}` : 'Vše postavené', site ? '' : OFF), b('data-nest-dev="unbuild"', 'Zbourat poslední', Nest.SITES.some(p => Nest.stagesDone(state, p)) ? '' : OFF), b('data-nest-dev="mats"', '+50 materiálu'))}
                    <p class="mt-1.5 ${DEV_HINT}">Materiál: ${esc(Nest.MATERIALS.map(m => `${Nest.ITEMS[m].name} ${items[m] || 0}`).join(', '))} · dnes ${Nest.matsOn(state, t)}/${Nest.MAT_DAY_CAP}</p>`)}
                ${section('Vánoční výzdoba', b(`data-nest-dev="xmas" aria-pressed="${ctx.devXmas}"`, ctx.devXmas ? 'Ozdoby: zapnuté' : 'Ozdoby: podle data', ctx.devXmas ? DEV_MAIN : ''))}
                ${section('Zkouška', hint('První nástroj uloží zálohu Hnízda a do účtu nejde nic. Všechno vrátíš v Nastavení, Vrátit můj postup.'))}`;
        };
        // Od Mudrlanta (jen dev_admins, nest-mudrlant-ui.js): otevřít okno dárku a burzy, ze zkoušky Poslat do mého účtu
        const mudrlantH = { button: b, opt, sel: DEV_SEL };
        const mudrlantHtml = () => (mudrlant ? mudrlant.devHtml(mudrlantH) : '');
        const mudrlantTab = () => section('Od Mudrlanta', mudrlantHtml());
        const PANELS = { vejce: eggTab, tvor: beingTab, pece: careTab, karty: cardTab, hnizdo: placeTab, mudrlant: mudrlantTab };

        const overlayNow = () => {
            const overlay = typeof document !== 'undefined' && document.getElementById('dialog-overlay');
            return overlay && overlay.querySelector('.hn-dev') ? overlay : null;
        };
        const statusText = (v) => {
            const place = here() === 'krmitko' ? 'V krmítku' : Nest.isDomov(here()) || Nest.isTajne(here()) ? Nest.SITE_INFO[here()].where.replace(/^./, ch => ch.toUpperCase()) : 'V hnízdě';
            return v ? `${place}: ${v.c.hatched ? `${v.name}, ${v.phaseName.toLowerCase()} (${v.species ? v.species.short : '?'})` : 'vejce'}\u00a0· růst\u00a0${Nest.growth(v.c)}\u00a0dní\u00a0· ${v.mood.text}` : `${place} nikdo není.`;
        };
        const openDev = (note = '') => {
            const state = load();
            const t = today();
            const id = hereId(state);
            const v = id ? Nest.creatureView(state, id, t) : null;
            const tabs = TABS.filter(([key]) => key !== 'mudrlant' || mudrlantHtml());
            if (!tabs.some(([key]) => key === tab)) tab = 'vejce';
            const body = `
                <div data-nest-dev data-dev-open="${tab}" class="hn-dev">
                    <div class="hn-dev-top">
                        <div role="tablist" aria-label="Nástroje" class="flex gap-0.5">${tabs.map(([key, label]) => `<button type="button" role="tab" id="hn-dev-tab-${key}" data-dev-tab="${key}" aria-selected="${key === tab}" class="hn-dev-tab">${esc(label)}</button>`).join('')}</div>
                        ${note ? `<p data-nest-dev-note role="status" class="hn-dev-status text-emerald-800 dark:text-emerald-300">${esc(note)}</p>` : `<p data-dev-status class="hn-dev-status text-slate-600 dark:text-slate-300">${esc(statusText(v))}</p>`}
                    </div>
                    ${PANELS[tab]({ state, t, id, v })}
                </div>`;
            // Mřížky obrázků zůstanou stejné uzly, ať po nástroji neblikají a nenačítají se znovu
            const before = overlayNow();
            const kept = new Map(before ? [...before.querySelectorAll('[data-dev-keep]')].map(el => [el.dataset.devKeep, el]) : []);
            deps.showDialog(TITLE, body, { onClick: (event) => {
                const overlay = overlayNow();
                const go = event.target.closest('[data-dev-tab]');
                if (go) { if (go.dataset.devTab !== tab) { tab = go.dataset.devTab; openDev(); } return; }
                const mine = vejce.click(event, overlay);
                if (mine) { if (mine === 'draw') openDev(); return; }
                const pickCol = event.target.closest('[data-dev-col]');
                if (pickCol) {
                    devForm = { ...devForm, col: pickCol.dataset.devCol };
                    pickCol.parentElement.querySelectorAll('[data-dev-col]').forEach(el => el.setAttribute('aria-pressed', String(el === pickCol)));
                    return;
                }
                const button = event.target.closest('[data-nest-dev]');
                if (button && button.tagName === 'BUTTON') devRun(button);
            }, onInput: (event) => {
                if (vejce.input(event, overlayNow())) return;
                const field = event.target.closest('[data-dev-field]');
                if (!field) return;
                const key = field.dataset.devField;
                devForm = { ...devForm, [key]: field.type === 'checkbox' ? field.checked : field.type === 'number' ? Math.max(1, Math.floor(Number(field.value) || 1)) : field.value };
            } });
            const overlay = overlayNow();
            if (!overlay) return;
            overlay.querySelectorAll('[data-dev-keep]').forEach(el => { const old = kept.get(el.dataset.devKeep); if (old) el.replaceWith(old); });
            vejce.sync(overlay);
            vejce.syncSpecies(overlay, v ? v.c.sp : '');
            // Posun záložky, kde naposledy byla
            const panel = overlay.firstElementChild;
            const key = scrollKey();
            panel.scrollTop = scrolls[key] || 0;
            panel.addEventListener('scroll', () => { scrolls[key] = panel.scrollTop; }, { passive: true });
            // Výběry (select) a zaškrtávátko hlásí změnu i událostí change
            overlay.querySelectorAll('select[data-dev-field], input[type="checkbox"][data-dev-field]').forEach(field => field.addEventListener('change', (event) => {
                if (vejce.input(event, overlay)) return;
                devForm = { ...devForm, [field.dataset.devField]: field.type === 'checkbox' ? field.checked : field.value };
                // Jiný tvor pro karty: náhledy se nakreslí znovu
                if (field.hasAttribute('data-dev-rerender')) openDev();
            }));
            const cardData = tab === 'karty' && Card && devForm.cardId ? Nest.cardData(state, devForm.cardId, t) : null;
            if (cardData) devCardThumbs(overlay, { ...cardData, id: devForm.cardId });
            // Ověření správce doběhne později: bez práv záložka Mudrlant zmizí
            if (mudrlant && !mudrlant.adminKnown()) {
                mudrlant.devFill(overlay, mudrlantH);
                mudrlant.checkAdmin().then(() => {
                    const open = overlayNow();
                    if (!open || mudrlantHtml()) return;
                    if (tab === 'mudrlant') { openDev(); return; }
                    const gone = open.querySelector('[data-dev-tab="mudrlant"]');
                    if (gone) gone.remove();
                });
            }
        };
        const devRun = (button) => {
            const kind = button.dataset.nestDev;
            const value = button.dataset.value;
            if (kind === 'crack') { ctx.devCrack = Number(value) || 0; ctx.view = here(); render(); openDev(`Praskliny: ${ctx.devCrack}`); return; }
            if (kind === 'xmas') { ctx.devXmas = !ctx.devXmas; ctx.view = ctx.view || 'nest'; render(); openDev(ctx.devXmas ? 'Vánoční ozdoby zapnuté' : 'Vánoční ozdoby podle data'); return; }
            // Karty: vyleštit hned (okno leštění s tlačítkem vývojáře) a ukázka odhalení (nic se neukládá)
            if (kind === 'card-polish') { if (devForm.cardId) openPolish(devForm.cardId); return; }
            if (kind === 'card-reveal') { if (devForm.cardId) openReveal(devForm.cardId, { demo: devForm.reveal, title: 'Ukázka odhalení' }); return; }
            // Od Mudrlanta: okno se Zpět do Vývojáře; Poslat do mého účtu ze zkoušky (zkouška už běží, nic nového nezakládá)
            if (kind === 'mudrlant') { if (mudrlant) mudrlant.openMudrlant({ back: () => openDev() }); return; }
            if (kind === 'mudrlant-send') { if (mudrlant) mudrlant.sendMine(button); return; }
            const place = here();
            if (deps.devBegin) deps.devBegin();
            const t = today();
            const state = load();
            let result = null;
            let note = button.textContent.trim();
            if (kind === 'egg' || kind === 'egg-store') {
                const added = vejce.add(state, t, place, kind === 'egg-store');
                result = added.result;
                note = added.note;
                if (result.ok && kind === 'egg') {
                    ctx.devCrack = 0;
                    // Vejce, které zná svůj domov, jde rovnou tam (Vánoční do krmítka): obrazovka se přepne s ním
                    if (added.id) ctx.view = result.state.c[added.id].w;
                }
                // Okno převzetí jako u nového vejce (oddíl 82): Vývojář se zavře, výběr si pamatuje
                if (result.ok && added.take) { save(result.state); ctx.view = ctx.view || 'nest'; deps.closeDialog(); render(); if (!takeOver(added.id)) openDev(note); return; }
            }
            else if (kind === 'phase') { result = Nest.devPhase(state, t, value === 'ready' ? 'ready' : Number(value), now(), place); ctx.devCrack = 0; }
            else if (kind === 'species') {
                // Speciální tvor se z hnízda sám přestěhuje do svého domova (oddíl 72): obrazovka jde s ním
                const id = hereId(state);
                result = Nest.devSpecies(state, t, value, now(), place);
                note = `Druh: ${Nest.SPECIES[value] ? Nest.SPECIES[value].name : value}`;
                const moved = result.ok && id && result.state.c[id] ? result.state.c[id].w : '';
                if (moved && moved !== place && isHome(moved)) ctx.view = moved;
            }
            else if (kind === 'need') { result = Nest.devNeed(state, t, button.dataset.need, Number(value), now(), place); note = `${Nest.NEEDS[button.dataset.need].label}: ${value}`; }
            else if (kind === 'sick') result = Nest.devSick(state, t, value, now(), place);
            else if (kind === 'neglect') result = Nest.devNeglect(state, t, Number(value), now(), place);
            else if (kind === 'day') { result = Nest.devDay(state, t, devForm.care, now()); note = devForm.care ? '+1 den s péčí' : '+1 den bez péče'; }
            else if (kind === 'day-care') result = Nest.devDay(state, t, true, now());
            else if (kind === 'grow') result = Nest.devGrow(state, t, now(), place);
            else if (kind === 'color') { result = Nest.devColor(state, t, devForm.col, now(), place, true); note = `Barva: ${Nest.COLORS[devForm.col] ? Nest.COLORS[devForm.col].name : devForm.col}`; }
            else if (kind === 'card-pose') {
                const box = button.closest('[data-dev-pose]');
                const pose = { e: box.querySelector('[data-dev-pose-e]').value, a: box.querySelector('[data-dev-pose-a]').value, ...Object.fromEntries(['f', 'z', 't'].filter(k => box.querySelector(`[data-dev-pose-${k}]`).checked).map(k => [k, 1])) };
                result = Nest.devPose(state, t, devForm.cardId, pose, now());
                note = 'Póza karty nastavená';
            }
            else if (kind === 'card-style') { result = Nest.devCard(state, t, devForm.cardId, value, now()); note = `Karta: ${Card && Card.CARD_STYLES[value] ? Card.CARD_STYLES[value].name : value}`; }
            else if (kind === 'extra-card') {
                result = Nest.devExtraCard(state, t, devForm.extraId, devForm.extraKind, devForm.extraStyle, now());
                // Nová karta se hned odhalí otočením
                if (result.ok) { save(result.state); deps.closeDialog(); render(); openReveal(devForm.extraId, { kind: devForm.extraKind }); return; }
            }
            else if (kind === 'give') { result = Nest.devGive(state, t, { items: { [devForm.item]: devForm.count } }, now()); note = `+${devForm.count}× ${Nest.ITEMS[devForm.item].name}`; }
            else if (kind === 'feathers') { result = Nest.devGive(state, t, { feathers: devForm.feathers }, now()); note = `+${devForm.feathers} peříček`; }
            else if (kind === 'empty') { result = Nest.devEmpty(state, t, now(), place); ctx.devCrack = 0; }
            else if (kind === 'to-forest') result = Nest.devToForest(state, t, now(), place);
            else if (kind === 'from-forest') result = Nest.devFromForest(state, t, now(), place);
            else if (kind === 'warm-add') result = Nest.devGive(state, t, { items: { [Nest.WARM_ITEM]: 5 } }, now());
            else if (kind === 'warm-none') result = Nest.devTake(state, t, Nest.WARM_ITEM, now());
            else if (kind === 'all-items') result = Nest.devGive(state, t, { items: Object.fromEntries(Nest.ITEM_IDS.map(item => [item, 99])) }, now());
            else if (kind === 'build') result = Nest.devBuild(state, t, now());
            else if (kind === 'unbuild') { result = Nest.devUnbuild(state, t, now()); if (result.ok && isHome(ctx.view) && !Nest.siteBuilt(result.state, ctx.view)) ctx.view = 'nest'; }
            else if (kind === 'mats') result = Nest.devGive(state, t, { items: Object.fromEntries(Nest.MATERIALS.map(m => [m, 50])) }, now());
            if (!result || !result.ok) { deps.showToast((result && result.reason) || 'Tohle nejde.'); return; }
            save(result.state);
            // Události (nemoc, odlet, dospělost) ukáže obrazovka až po zavření panelu; tady jen poznámka
            if (result.events && result.events.length) note += ` · ${result.events.map(e => ({ sick: 'nemoc', flown: 'odletěla', cooled: 'vejce zchladlo', adult: 'dospělá (zůstává v hnízdě)', 'new-egg': 'nové vejce do skladu', 'stored-cooled': 'vejce ve skladu vychladlo', 'super-stored': 'super vzácné vejce do skladu', 'domov-move': 'stěhování do domova', 'pair-egg': 'vejce od páru', 'pair-adopt': 'vejce z adopce' }[e.kind] || e.kind)).join(', ')}`;
            ctx.view = ctx.view || 'nest';
            render();
            openDev(note);
        };

        return { openDev };
    };
    return { create };
});
