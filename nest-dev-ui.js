// Hnízdo: okno Vývojář (jen ve vývojářském režimu), část ovladače nest-ui.js. Nástroje na zkoušku (stavba, barva tvora,
// karty a jejich styly, karta vejce a fáze, leštění a odhalení), náhledy karty ve stylech a tvora v barvách. Zkoušku se
// zálohou Hnízda zakládá app.js (devBegin). createController v nest-ui.js volá create(ctx) na místě, kde kód dřív byl: ctx dává
// pomocníky a kroky ovladače, sdílený stav ovladače se čte i zapisuje přes ctx. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestDevUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const create = (ctx) => {
        const {
            Album, Card, deps, esc, here, hereId, isHome, load, mudrlant, Nest, now, openPolish, openReveal, owlPic, save, today, render
        } = ctx;
        // ----- Vývojář (jen ve vývojářském režimu): nástroje na zkoušku. Před prvním nástrojem app.js založí zkoušku se zálohou Hnízda
        // (devBegin); Vrátit můj postup v Nastavení Hnízdo vrátí a během zkoušky se nic nesynchronizuje do účtu. Okno se posouvá uvnitř. -----
        const DEV_BTN = 'min-h-[2.25rem] rounded-lg bg-slate-200 px-2 text-[11.5px] font-bold text-slate-700 active:scale-95 disabled:opacity-40 dark:bg-slate-700 dark:text-slate-200';
        const DEV_SEL = 'min-h-[2.25rem] min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-1 text-[12px] font-bold text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100';
        const DEV_H = 'mb-1 text-[10.5px] font-black uppercase tracking-widest text-amber-700 dark:text-amber-400';
        let devForm = { s: 'ovalne-kropenate', c: 'modra', sp: '', item: 'brouci', count: 50, feathers: 500, care: true, cardId: '', reveal: 'koruna', col: '', extraId: '', extraKind: 'e', extraStyle: '' };
        // Náhledy karty tvora ve 30 stylech a tvora v barvách (jen vývojář; pamatují se, ať se panel po každém nástroji nekreslí znovu)
        const devThumbs = new Map();
        const devCardThumbs = (overlay, data) => (async () => {
            // Náhled je těžký (celá karta): mezi kartami pauza na snímek; sloty, které okno mezitím nahradilo jiným obsahem
            // (třeba leštěním), se už nekreslí
            for (const slot of overlay.querySelectorAll('[data-dev-card-thumb]')) {
                if (!overlay.isConnected) return;
                if (!slot.isConnected) continue;
                await new Promise(resolve => setTimeout(resolve, 16));
                if (!slot.isConnected) continue;
                const style = slot.dataset.devCardThumb;
                const key = `${data.id}|${data.card}|${JSON.stringify(data.pose || {})}|${style}`;
                let url = devThumbs.get(key);
                if (!url) {
                    const big = await Card.render({ ...data, card: style }, { style });
                    const small = document.createElement('canvas');
                    small.width = 108; small.height = 151;
                    small.getContext('2d').drawImage(big, 0, 0, 108, 151);
                    url = await new Promise(resolve => small.toBlob(blob => resolve(blob ? URL.createObjectURL(blob) : ''), 'image/png'));
                    if (url) devThumbs.set(key, url);
                }
                if (url && slot.isConnected) slot.innerHTML = `<img src="${esc(url)}" alt="" class="h-full w-full object-contain" draggable="false">`;
            }
        })().catch(() => {});
        const colorThumb = (sp, col, cls) => {
            const look = col === 'puvodni' ? sp : `${sp}~${col}`;
            const shine = Album.sparkle(look, 5);
            return shine ? `<span class="relative inline-block ${cls}">${owlPic(look, 5, 'stastne', 'absolute inset-0 h-full w-full')}${shine}</span>` : owlPic(look, 5, 'stastne', cls);
        };
        const openDev = (note = '') => {
            const state = load();
            const t = today();
            const id = hereId(state);
            const v = id ? Nest.creatureView(state, id, t) : null;
            const b = (attrs, label, extra = '') => `<button type="button" ${attrs} class="${DEV_BTN} ${extra}">${esc(label)}</button>`;
            const opt = (value, label, current) => `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(label)}</option>`;
            // Od Mudrlanta (jen dev_admins, nest-mudrlant-ui.js): otevřít okno dárku a burzy, ze zkoušky Poslat do mého účtu
            const mudrlantH = { button: b, opt, sel: DEV_SEL };
            const mudrlantPart = mudrlant ? mudrlant.devHtml(mudrlantH) : '';
            const section = (title, body) => `<section class="rounded-xl bg-white p-2 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-800/70 dark:ring-slate-700/70"><h3 class="${DEV_H}">${title}</h3>${body}</section>`;
            const eggForm = `
                <div class="flex gap-1"><select data-dev-field="s" aria-label="Tvar a vzor" class="${DEV_SEL}">${Object.keys(Nest.EGG_SHAPES).map(shape => opt(shape, Nest.EGG_SHAPES[shape].tier === 'super' ? `${Nest.EGG_SHAPES[shape].name} (super → ${Nest.SPECIES[Nest.EGG_SHAPES[shape].sp].short}${Nest.EGG_SHAPES[shape].season ? ', sváteční' : ''})` : `${shape.replace('-', ' ')} (${Nest.EGG_SHAPES[shape].tier === 'vzacne' ? 'vzácné' : 'běžné'})`, devForm.s)).join('')}</select>
                <select data-dev-field="c" aria-label="Barva" class="${DEV_SEL} !flex-none w-[6.5rem]">${Object.entries(Nest.EGG_COLORS).map(([c, label]) => opt(c, label, devForm.c)).join('')}</select></div>
                <div class="mt-1 flex gap-1"><select data-dev-field="sp" aria-label="Druh, který se vylíhne" class="${DEV_SEL}">${opt('', 'Druh: podle vejce', devForm.sp)}${Nest.READY_IDS.map(sp => opt(sp, `${Nest.SPECIES[sp].name}${Nest.isSuperSp(sp) ? ' (super)' : ''}`, devForm.sp)).join('')}</select>
                ${b('data-nest-dev="egg"', 'Do hnízda', '!bg-amber-500 !text-white')}${b('data-nest-dev="egg-store"', 'Do skladu')}${b('data-nest-dev="egg-real"', 'Realistické')}</div>`;
            const phases = [[0, 'Vejce'], ['ready', 'K líhnutí'], [1, 'Holátko'], [2, 'Mládě'], [3, 'Mladá sova'], [4, 'Dospívající'], [5, 'Dospělá (v hnízdě)']];
            const warmN = Nest.balance(state).items[Nest.WARM_ITEM] || 0;
            const adults = Nest.forest(state).filter(f => Nest.placeOf(state.c[f]) === Nest.kindOf(here())).length;
            // Nástroje pracují s tím, odkud se panel otevřel: hnízdo, nebo Vánoční krmítko
            const krm = here() === 'krmitko';
            const home = krm ? 'krmítko' : here() === 'nest' ? 'hnízdo' : `hnízdo ${Nest.SITE_INFO[here()].where}`;
            // Stavba (oddíl 25): rozestavěné hnízdo hned celé, zbourat poslední (tvor z něj uhne) a materiál navíc
            const site = Nest.buildSite(state);
            const buildTools = `<div class="flex flex-wrap gap-1">${b('data-nest-dev="build"', site ? `Postavit: ${Nest.SITE_INFO[site].short}` : 'Vše postavené', site ? '' : 'opacity-40')}${b('data-nest-dev="unbuild"', 'Zbourat poslední', Nest.SITES.some(p => Nest.stagesDone(state, p)) ? '' : 'opacity-40')}${b('data-nest-dev="mats"', '+50 materiálu')}</div>
                <p class="mt-1 text-[11px] font-semibold text-slate-500">Materiál: ${Nest.MATERIALS.map(m => `${Nest.ITEMS[m].name} ${Nest.balance(state).items[m] || 0}`).join(', ')} · dnes ${Nest.matsOn(state, t)}/${Nest.MAT_DAY_CAP}</p>`;
            const placeTools = `<div class="flex flex-wrap gap-1">${b('data-nest-dev="empty"', krm ? 'Prázdné krmítko' : 'Prázdné hnízdo', v ? '' : 'opacity-40')}${b('data-nest-dev="to-forest"', 'Dospělého do lesa', v && v.adult ? '' : 'opacity-40')}${b(`data-nest-dev="from-forest"`, `Z lesa do: ${home} (${adults})`, adults ? '' : 'opacity-40')}</div>
                <div class="mt-1 flex flex-wrap items-center gap-1"><span class="text-[11px] font-bold text-slate-500">Nový rok:</span>${b('data-nest-dev="egg-newyear"', 'Novoroční vejce do hnízda')}</div>
                <div class="mt-1 flex flex-wrap items-center gap-1"><span class="text-[11px] font-bold text-slate-500">Vánoce:</span>${b('data-nest-dev="egg-xmas"', 'Vánoční vejce do krmítka')}${b(`data-nest-dev="xmas" aria-pressed="${ctx.devXmas}"`, ctx.devXmas ? 'Ozdoby: zapnuté' : 'Ozdoby: podle data', ctx.devXmas ? '!bg-amber-500 !text-white' : '')}</div>
                <div class="mt-1 flex flex-wrap items-center gap-1"><span class="text-[11px] font-bold text-slate-500">Dečky (teplo vejce): <span data-dev-warm class="tabular-nums">${warmN}</span></span>${b('data-nest-dev="warm-add"', '+5 deček')}${b('data-nest-dev="warm-none"', 'Bez deček', warmN ? '' : 'opacity-40')}</div>`;
            // Barva tvora doma: mřížka tvora v každé barvě a vzoru jeho druhu; dospělému se nastaví, mladý rovnou dospěje v té barvě
            const cols = v && v.c.hatched ? Nest.colorsFor(v.c.sp) : [];
            if (!cols.includes(devForm.col)) devForm = { ...devForm, col: v && v.c.col && cols.includes(v.c.col) ? v.c.col : cols[0] || '' };
            const colorTools = !v || !v.c.hatched ? '<p class="text-[11.5px] text-slate-500">Barvu má jen vylíhnutý tvor.</p>'
                : cols.length < 2 ? '<p class="text-[11.5px] text-slate-500">Tenhle druh má jen původní barvu.</p>'
                    : `<div data-dev-colors class="grid grid-cols-4 gap-1">${cols.map(col => `<button type="button" data-dev-col="${esc(col)}" aria-pressed="${col === devForm.col}" class="flex min-w-0 flex-col items-center rounded-lg p-0.5 ring-1 ring-slate-200 aria-pressed:bg-amber-100 aria-pressed:ring-2 aria-pressed:ring-amber-500 dark:ring-slate-600 dark:aria-pressed:bg-amber-900/40">${colorThumb(v.c.sp, col, 'h-11 w-11')}<span class="block w-full text-center text-[9.5px] font-bold leading-tight text-slate-700 dark:text-slate-200">${esc(Nest.COLORS[col].name)}</span></button>`).join('')}</div>
                        <div class="mt-1 flex flex-wrap gap-1">${b('data-nest-dev="color"', v.adult ? 'Nastavit barvu' : 'Dospělý v této barvě', '!bg-amber-500 !text-white')}</div>`;
            // Karty: libovolnému tvorovi (hnízdo, les, krmítko) jakýkoli styl, vyleštit hned a ukázka odhalení
            const own = Object.keys(state.c).filter(key => state.c[key].hatched && state.c[key].sp && state.c[key].w !== 'memory');
            if (!own.includes(devForm.cardId)) devForm = { ...devForm, cardId: id && own.includes(id) ? id : own[0] || '' };
            const cardC = devForm.cardId ? state.c[devForm.cardId] : null;
            const placeName = (c) => (c.w === 'forest' ? 'les' : c.w === 'krmitko' ? 'krmítko' : c.w === 'sklad' || c.w === 'wait' ? 'u babičky' : 'hnízdo');
            const tiers = Nest.Cards.TIERS.map(tier => [tier, Nest.Cards.stylesIn(tier.id)]);
            const cardPose = (cardC && cardC.kr && cardC.kr.o) || {};
            const cardTools = !Card || !cardC ? '<p class="text-[11.5px] text-slate-500">Zatím tu není žádný vylíhnutý tvor.</p>'
                : `<div class="flex gap-1"><select data-dev-field="cardId" data-dev-rerender aria-label="Tvor" class="${DEV_SEL}">${own.map(key => opt(key, `${state.c[key].name || Nest.SPECIES[state.c[key].sp].short} (${placeName(state.c[key])})`, devForm.cardId)).join('')}</select>
                    ${b('data-nest-dev="card-polish"', 'Vyleštit hned')}</div>
                    <div data-dev-cards class="mt-1 flex flex-col gap-1">${tiers.map(([tier, list]) => `<div><p class="text-[10px] font-black text-slate-500">${esc(tier.name)}</p><div class="grid grid-cols-5 gap-1">${list.map(style => `<button type="button" data-nest-dev="card-style" data-value="${esc(style)}" aria-pressed="${cardC.card === style}" aria-label="${esc(Card.CARD_STYLES[style] ? Card.CARD_STYLES[style].name : style)}" class="flex min-w-0 flex-col items-center rounded-md p-0.5 ring-1 ring-slate-200 aria-pressed:ring-2 aria-pressed:ring-amber-500 dark:ring-slate-600"><span data-dev-card-thumb="${esc(style)}" class="flex aspect-[5/7] w-full items-center justify-center overflow-hidden rounded"><i data-lucide="loader" class="h-3 w-3 motion-safe:animate-spin"></i></span><span class="block w-full text-center text-[8.5px] font-bold leading-tight text-slate-700 dark:text-slate-200">${esc(Card.CARD_STYLES[style] ? Card.CARD_STYLES[style].name : style)}</span></button>`).join('')}</div></div>`).join('')}</div>
                    <div data-dev-pose class="mt-1 flex flex-wrap items-center gap-1"><span class="text-[11px] font-bold text-slate-500">Póza:</span>
                        <select data-dev-pose-e aria-label="Oči" class="${DEV_SEL} !flex-none w-[6.5rem]">${[['', 'Oči otevřené'], ['z', 'Oči zavřené'], ['m', 'Mrknutí']].map(([v2, label]) => opt(v2, label, (cardPose.e || ''))).join('')}</select>
                        <select data-dev-pose-a aria-label="Moment" class="${DEV_SEL} !flex-none w-[7rem]">${[['', 'Bez momentu'], ['k', 'Křídla'], ['s', 'Šťastné oči'], ['v', 'Velké oči']].map(([v2, label]) => opt(v2, label, (cardPose.a || ''))).join('')}</select>
                        ${[['f', 'zrcadlově'], ['z', 'větší'], ['t', 'náklon']].map(([k, label]) => `<label class="flex min-h-[2.25rem] items-center gap-1 px-1 text-[12px] font-bold text-slate-700 dark:text-slate-200"><input type="checkbox" data-dev-pose-${k} ${cardPose[k] ? 'checked' : ''} class="h-4 w-4">${label}</label>`).join('')}
                        ${b('data-nest-dev="card-pose"', 'Nastavit pózu')}</div>
                    <div class="mt-1 flex gap-1"><select data-dev-field="reveal" aria-label="Styl pro ukázku odhalení" class="${DEV_SEL}">${tiers.map(([tier, list]) => `<optgroup label="${esc(tier.name)}">${list.map(style => opt(style, Card.CARD_STYLES[style] ? Card.CARD_STYLES[style].name : style, devForm.reveal)).join('')}</optgroup>`).join('')}</select>
                    ${b('data-nest-dev="card-reveal"', 'Ukázat odhalení')}</div>
                    <p class="mt-1 text-[10px] font-black text-slate-500">Ruby karet podle vzácnosti</p>
                    <div data-dev-backs class="grid grid-cols-10 gap-0.5">${Nest.Cards.TIERS.map(tier => `<span data-dev-back="${esc(tier.id)}" title="${esc(tier.name)}" class="relative block aspect-[5/7] overflow-hidden rounded-sm"><span class="${esc(Nest.Cards.backOf(tier.id).cls)}"></span></span>`).join('')}</div>`;
            // Oddíl 30: karta vejce (i běžnému vejci či už vylíhnutému tvorovi) a karta fáze; styl Los = jako ve hře, jinak zvolený
            const extraOwn = Object.keys(state.c).filter(key => state.c[key].w !== 'memory' && (state.c[key].hatched || state.c[key].w !== 'sklad' || Nest.isSuperEgg(state.c[key].eg)));
            if (!extraOwn.includes(devForm.extraId)) devForm = { ...devForm, extraId: id && extraOwn.includes(id) ? id : extraOwn[0] || '' };
            const extraName = (c) => (c.hatched && c.sp ? `${c.name || Nest.SPECIES[c.sp].short} (${Nest.phaseNamesOf(c)[Nest.phaseOf(c)].toLowerCase()})` : `${Nest.eggName(c)} (${c.w === 'sklad' ? 'sklad' : placeName(c)})`);
            const extraStyles = [['', 'Styl: los'], ...Nest.Cards.EGG_STYLE_IDS.map(st => [st, `Vaječný: ${Card && Card.CARD_STYLES[st] ? Card.CARD_STYLES[st].name : st}`]), ...Nest.Cards.STYLE_IDS.map(st => [st, Card && Card.CARD_STYLES[st] ? Card.CARD_STYLES[st].name : st])];
            const extraTools = !extraOwn.length ? '<p class="text-[11.5px] text-slate-500">Zatím tu není žádné vejce ani tvor.</p>'
                : `<div class="flex gap-1"><select data-dev-field="extraId" aria-label="Vejce nebo tvor" class="${DEV_SEL}">${extraOwn.map(key => opt(key, extraName(state.c[key]), devForm.extraId)).join('')}</select>
                    <select data-dev-field="extraKind" aria-label="Karta" class="${DEV_SEL} !flex-none w-[7.5rem]">${[['e', 'Karta vejce'], ['f1', 'Fáze 1'], ['f2', 'Fáze 2'], ['f3', 'Fáze 3'], ['f4', 'Fáze 4']].map(([k, label]) => opt(k, label, devForm.extraKind)).join('')}</select></div>
                    <div class="mt-1 flex gap-1"><select data-dev-field="extraStyle" aria-label="Styl karty" class="${DEV_SEL}">${extraStyles.map(([st, label]) => opt(st, label, devForm.extraStyle)).join('')}</select>
                    ${b('data-nest-dev="extra-card"', 'Dát kartu', '!bg-amber-500 !text-white')}</div>`;
            const body = `
                <div data-nest-dev class="flex flex-col gap-2 rounded-2xl border-2 border-dashed border-amber-400/70 p-2">
                    <p class="flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-amber-700 dark:text-amber-400"><span>Vývojář</span><span class="font-bold normal-case tracking-normal">${deps.devTrial && deps.devTrial() ? 'zkušební stav' : 'první nástroj založí zkoušku'}</span></p>
                    ${note ? `<p data-nest-dev-note role="status" class="text-[12px] font-bold text-emerald-700 dark:text-emerald-300">${esc(note)}</p>` : ''}
                    <p class="text-[11.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${v ? esc(`${krm ? 'V krmítku' : 'V hnízdě'}: ${v.c.hatched ? `${v.name}, ${v.phaseName.toLowerCase()} (${v.species ? v.species.short : '?'})` : 'vejce'} · růst ${Nest.growth(v.c)} dní · ${v.mood.text}`) : krm ? 'Krmítko je prázdné.' : 'Hnízdo je prázdné.'} Vrátit vše: Nastavení → Vrátit můj postup.</p>
                    ${mudrlantPart ? section('Od Mudrlanta', mudrlantPart) : ''}
                    ${section('Vejce', eggForm)}
                    ${section(krm ? 'Krmítko a Soví les' : 'Hnízdo a Soví les', placeTools)}
                    ${section('Stavba hnízd', buildTools)}
                    ${section('Fáze', `<div class="flex flex-wrap gap-1">${phases.map(([p, label]) => b(`data-nest-dev="phase" data-value="${p}"`, label, v ? '' : 'opacity-40')).join('')}</div>
                        <div class="mt-1 flex flex-wrap items-center gap-1"><span class="text-[11px] font-bold text-slate-500">Praskliny:</span>${[0, 1, 2, 3].map(n => b(`data-nest-dev="crack" data-value="${n}" aria-pressed="${ctx.devCrack === n}"`, String(n), ctx.devCrack === n ? '!bg-amber-500 !text-white' : '')).join('')}
                        <span class="ml-2 text-[11px] font-bold text-slate-500">Druh:</span>${Nest.READY_IDS.map(sp => b(`data-nest-dev="species" data-value="${sp}" ${v && v.c.sp === sp ? 'aria-pressed="true"' : ''}`, Nest.SPECIES[sp].short, v && v.c.sp === sp ? '!bg-amber-500 !text-white' : '')).join('')}</div>`)}
                    ${section('Barva tvora', colorTools)}
                    ${section('Karty', cardTools)}
                    ${section('Karty vejce a fází', extraTools)}
                    ${section('Potřeby', v && v.list.total ? v.list.needs.map(need => `<div class="mb-1 flex items-center gap-1"><span class="w-20 text-[12px] font-bold text-slate-700 dark:text-slate-200">${esc(need.label)} <span class="tabular-nums text-slate-400">${need.level}</span></span>${[0, 50, 100].map(level => b(`data-nest-dev="need" data-need="${need.id}" data-value="${level}"`, String(level), 'flex-1')).join('')}</div>`).join('') : '<p class="text-[11.5px] text-slate-500">Nic nepotřebuje.</p>')}
                    ${section('Nemoci', `<div class="flex flex-wrap gap-1">${Object.keys(Nest.ILLS).map(ill => b(`data-nest-dev="sick" data-value="${ill}"`, Nest.ILLS[ill].name)).join('')}${b('data-nest-dev="sick" data-value="cure"', 'Vyléčit vše', '!bg-emerald-100 !text-emerald-900')}</div>`)}
                    ${section('Zanedbání', `<div class="flex flex-wrap gap-1">${Nest.DEV_NEGLECT.map(([days, label]) => b(`data-nest-dev="neglect" data-value="${days}"`, `${label} (${days} d)`)).join('')}</div>`)}
                    ${section('Čas', `<div class="flex flex-wrap items-center gap-1">${b('data-nest-dev="day"', '+1 den')}<label class="flex min-h-[2.25rem] items-center gap-1 px-1 text-[12px] font-bold text-slate-700 dark:text-slate-200"><input type="checkbox" data-dev-field="care" ${devForm.care ? 'checked' : ''} class="h-4 w-4">s péčí</label>${b('data-nest-dev="day-care"', '+1 den s hotovou péčí')}${b('data-nest-dev="grow"', 'Dorůst do další fáze')}</div>`)}
                    ${section('Předměty a peříčka', `<div class="flex gap-1"><select data-dev-field="item" aria-label="Předmět" class="${DEV_SEL}">${Nest.ITEM_IDS.map(item => opt(item, Nest.ITEMS[item].name, devForm.item)).join('')}</select>
                        <input data-dev-field="count" type="number" min="1" max="9999" value="${devForm.count}" aria-label="Počet" class="${DEV_SEL} !flex-none w-16">${b('data-nest-dev="give"', 'Přidat')}</div>
                        <div class="mt-1 flex gap-1"><input data-dev-field="feathers" type="number" min="1" max="999999" value="${devForm.feathers}" aria-label="Peříčka" class="${DEV_SEL}">${b('data-nest-dev="feathers"', 'Přidat peříčka')}${b('data-nest-dev="all-items"', 'Vše ×99')}</div>`)}
                </div>`;
            deps.showDialog('Hnízdo – vývojář', body, { onClick: (event) => {
                const pickCol = event.target.closest('[data-dev-col]');
                if (pickCol) {
                    devForm = { ...devForm, col: pickCol.dataset.devCol };
                    pickCol.parentElement.querySelectorAll('[data-dev-col]').forEach(el => el.setAttribute('aria-pressed', String(el === pickCol)));
                    return;
                }
                const button = event.target.closest('[data-nest-dev]');
                if (button && button.tagName === 'BUTTON') devRun(button);
            }, onInput: (event) => {
                const field = event.target.closest('[data-dev-field]');
                if (!field) return;
                const key = field.dataset.devField;
                devForm = { ...devForm, [key]: field.type === 'checkbox' ? field.checked : field.type === 'number' ? Math.max(1, Math.floor(Number(field.value) || 1)) : field.value };
            } });
            const overlay = typeof document !== 'undefined' && document.getElementById('dialog-overlay');
            if (overlay) {
                // Výběry (select) a zaškrtávátko hlásí změnu i událostí change
                overlay.querySelectorAll('select[data-dev-field], input[type="checkbox"][data-dev-field]').forEach(field => field.addEventListener('change', () => {
                    devForm = { ...devForm, [field.dataset.devField]: field.type === 'checkbox' ? field.checked : field.value };
                    // Jiný tvor pro karty: náhledy se nakreslí znovu
                    if (field.hasAttribute('data-dev-rerender')) openDev();
                }));
                const cardData = cardC && Nest.cardData(state, devForm.cardId, t);
                if (cardData) devCardThumbs(overlay, { ...cardData, id: devForm.cardId });
                if (mudrlant) mudrlant.devFill(overlay, mudrlantH);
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
            const egg = { s: devForm.s, c: devForm.c, sp: devForm.sp };
            let result = null;
            let note = button.textContent.trim();
            if (kind === 'egg') {
                result = Nest.devEgg(state, t, egg, now(), place); ctx.devCrack = 0;
                // Vejce Vánočního tvora jde do krmítka: obrazovka se přepne tam
                if (result.ok) { const fresh = Object.keys(result.state.c).find(key => !state.c[key]); if (fresh) ctx.view = result.state.c[fresh].w; }
            }
            // Realistické vejce (oddíl 82): druh podle výběru nebo los podle vzácnosti tvaru, okno převzetí se ukáže jako u nového vejce
            else if (kind === 'egg-real') { result = Nest.devEgg(state, t, { ...egg, re: 1 }, now(), place); ctx.devCrack = 0; }
            else if (kind === 'egg-newyear') { result = Nest.devEgg(state, t, { s: Nest.MIDNIGHT_EGG, c: 'kremova', sp: '' }, now()); ctx.devCrack = 0; ctx.view = 'nest'; }
            else if (kind === 'egg-xmas') { result = Nest.devEgg(state, t, { s: 'vanocni', c: 'kremova', sp: '' }, now()); ctx.devCrack = 0; ctx.view = 'krmitko'; }
            else if (kind === 'egg-store') result = Nest.devGive(state, t, { eggs: [egg] }, now());
            else if (kind === 'phase') { result = Nest.devPhase(state, t, value === 'ready' ? 'ready' : Number(value), now(), place); ctx.devCrack = 0; }
            else if (kind === 'species') {
                // Speciální tvor se z hnízda sám přestěhuje do svého domova (oddíl 72): obrazovka jde s ním
                const id = hereId(state);
                result = Nest.devSpecies(state, t, value, now(), place);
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
            if (result.events && result.events.length) note += ` · ${result.events.map(e => ({ sick: 'nemoc', flown: 'odletěla', cooled: 'vejce zchladlo', adult: 'dospělá (zůstává v hnízdě)', 'new-egg': 'nové vejce do skladu', 'stored-cooled': 'vejce ve skladu vychladlo', 'super-stored': 'super vzácné vejce do skladu' }[e.kind] || e.kind)).join(', ')}`;
            ctx.view = ctx.view || 'nest';
            render();
            openDev(note);
        };

        return { openDev };
    };
    return { create };
});
