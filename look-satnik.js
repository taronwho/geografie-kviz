// Šatník Mudrlanta (Nastavení → Mudrlant, docs/sovicka/169-oblekani-mudrlanta.md): velká sova uprostřed, kolem ní čtyři místa (hlava, obličej,
// krk, ruka) a pod ní Oblek. Klepnutí na místo otevře pod sovou jeho doplňky s barvou, klepnutí na Oblek barvu obleku (look-robes.js).
// Ikonka má vždy tu barvu, kterou má doplněk na sově. Zamčená věc je vidět, má zámek a po klepnutí karta řekne, za co se odemkne.
// Používá MudrlantLook (look.js) a MudrlantOwl (look-owl.js).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const need = (name, file) => root[name] || (isNode ? require(file) : null);
    const api = factory(need('MudrlantLook', './look.js'), need('MudrlantOwl', './look-owl.js'), need('MudrlantCore', './quiz-core.js'), need('MudrlantFlags', './look-flags.js'));
    if (isNode) module.exports = api;
    else root.MudrlantWardrobe = api;
})(typeof self !== 'undefined' ? self : this, (Look, Owl, Core, Flags) => {
    'use strict';
    if (!Look || !Owl) return null;
    const ROBE_SLOT = 'oblek';
    // Pruh s duhou pod posuvníkem odstínu a kuličky barev (třídy musí být celé, ať je Tailwind najde)
    const COLOR_DOT = {
        original: 'bg-gradient-to-br from-amber-300 via-rose-400 to-sky-500', cervena: 'bg-red-600', oranzova: 'bg-orange-500', zluta: 'bg-yellow-400',
        zelena: 'bg-green-600', modra: 'bg-blue-600', fialova: 'bg-purple-600', ruzova: 'bg-pink-400', cerna: 'bg-neutral-900 ring-1 ring-white/40',
        vlastni: 'bg-[conic-gradient(#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]'
    };
    const escapeHtml = (text) => Core && Core.escapeHtml ? Core.escapeHtml(text) : String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
    const badgeOf = (item) => (item && item.badge && Core && Core.BADGE_BY_ID ? Core.BADGE_BY_ID[item.badge] || null : null);
    const howText = (item) => Look.unlockText(item, item.badge ? (badgeOf(item) || {}).title || item.badge : null);

    // Otevřené místo; null = první místo s doplňkem (nebo hlava). locked = zamčená věc, na kterou hráč klepl: { item }
    let activeSlot = null;
    let locked = null;
    const openSlotOf = (acc) => (activeSlot === ROBE_SLOT || Look.SLOTS.some(slot => slot.id === activeSlot) ? activeSlot : (Look.SLOTS.map(slot => slot.id).find(id => acc[id]) || Look.SLOTS[0].id));

    const LOCK_BADGE = '<span class="absolute bottom-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-slate-600 text-white ring-1 ring-white dark:bg-slate-200 dark:text-slate-900 dark:ring-slate-800" aria-hidden="true"><i data-lucide="lock" class="h-2.5 w-2.5"></i></span>';
    // Karta zamčené věci: co to je a za co se odemkne (u odznaku i co pro něj udělat). Stojí na místě barev, hned pod mřížkou.
    const lockedCard = (item) => {
        const badge = badgeOf(item);
        const title = item.level ? `${item.title}: ${howText(item)}` : item.title;
        const text = item.level ? 'Na této úrovni se odemkne samo.' : badge ? `Za odznak ${badge.title}: ${badge.text}` : howText(item);
        return `<div role="status" data-owl-locked="${escapeHtml(item.id)}" class="flex min-h-[3.25rem] items-center gap-2 rounded-xl bg-amber-50 px-2.5 py-1.5 text-amber-950 ring-1 ring-amber-300 dark:bg-amber-950/50 dark:text-amber-50 dark:ring-amber-700"><i data-lucide="lock" class="h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300"></i>
            <p class="min-w-0 flex-1 wrap-anywhere text-[13px] font-semibold leading-tight"><b class="font-black">${escapeHtml(title)}</b><span class="mt-0.5 block text-[12px]">${escapeHtml(text)}</span></p></div>`;
    };

    // Zamčená barva: jeden řádek pod kuličkami, aby barvy zůstaly po ruce
    const lockedLine = (item) => `<p role="status" data-owl-locked="${escapeHtml(item.id)}" class="mt-0.5 flex h-7 items-center gap-1.5 rounded-lg bg-amber-50 px-2 text-[12px] font-bold text-amber-950 ring-1 ring-amber-300 dark:bg-amber-950/50 dark:text-amber-50 dark:ring-amber-700"><i data-lucide="lock" class="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"></i>${escapeHtml(`${item.title}: ${Look.unlockText(item)}`)}</p>`;

    // Dlaždice doplňku: tlačítko vyplní celou buňku mřížky, mezery mezi dlaždicemi jsou tak součástí dotykové plochy
    const TILE_HIT = 'flex h-12 w-full items-center justify-center p-px active:scale-95 short:h-11';
    const TILE = 'relative flex h-full w-full items-center justify-center rounded-xl border-2';
    const TILE_ON = 'border-brand-500 bg-brand-50 dark:bg-brand-950';
    const TILE_OFF = 'border-transparent bg-slate-100 dark:bg-slate-700/60';
    const ICON = 'h-9 w-9 object-contain short:h-8 short:w-8';
    const LOCKED_ICON = 'opacity-60 saturate-50';
    const tile = (item, ctx, entry) => {
        const open = Look.isUnlocked(item, ctx);
        const label = open ? item.title : `${item.title}: ${howText(item)}`;
        const selected = Boolean(entry && entry.id === item.id);
        const shown = !open && locked && locked.id === item.id;
        return `<button type="button" data-owl-pick="${item.slot}:${item.id}" aria-pressed="${selected}" ${open ? '' : 'aria-disabled="true"'} title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}" class="${TILE_HIT}">
            <span class="${TILE} ${selected ? TILE_ON : shown ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50' : TILE_OFF}">${Owl.iconHtml(item.id, selected && !entry.flag ? entry.color : 'original', `${ICON} ${open ? '' : LOCKED_ICON}`)}${selected ? flagMark(entry) : ''}${open ? '' : LOCK_BADGE}</span></button>`;
    };
    const plainTile = (slot, id, title, selected, inner) => `<button type="button" data-owl-pick="${slot}:${id}" aria-pressed="${selected}" title="${title}" aria-label="${title}" class="${TILE_HIT}"><span class="${TILE} ${selected ? TILE_ON : TILE_OFF}">${inner}</span></button>`;
    const NONE_ICON = '<i data-lucide="ban" class="h-6 w-6 text-slate-500 dark:text-slate-400"></i>';
    // Obličej začíná dvěma volbami bez doplňku: Monokl (výchozí sova, nic uloženo) a Bez monoklu
    const MONOCLE_ICON = `<img src="icons/doplnky/monokl-ikona.webp" alt="" class="${ICON}">`;
    const NO_MONOCLE_ICON = `${MONOCLE_ICON}<span class="absolute h-0.5 w-9 rotate-45 rounded-full bg-rose-600 dark:bg-rose-400"></span>`;
    const firstTiles = (slot, chosen) => slot === 'face'
        ? plainTile('face', 'none', 'Monokl', chosen === 'none', MONOCLE_ICON) + plainTile('face', Look.NO_MONOCLE, 'Bez monoklu', chosen === Look.NO_MONOCLE, NO_MONOCLE_ICON)
        : plainTile(slot, 'none', 'Bez doplňku', chosen === 'none', NONE_ICON);

    // Vlaječka s vlajkou státu: malá vlajka v rohu ikonky (ukáže se, až se stáhne, look-owl.js)
    const flagMark = (entry) => { const src = entry && entry.flag ? Owl.flagSrc(entry.flag) : null; return src ? `<span class="absolute bottom-0 left-0 opacity-0"><img data-owl-flag-img src="${escapeHtml(src)}" alt="" class="h-4 w-6 max-w-none rounded-sm object-cover ring-1 ring-white dark:ring-slate-800"></span>` : ''; };
    // Co je v místě nasazené: název a ikonka ve skutečné barvě (obličej bez doplňku má monokl, nebo „Bez monoklu“)
    const wornIn = (slot, acc) => {
        const entry = acc[slot.id];
        const item = entry ? Look.find('accessories', entry.id) : null;
        if (item) return { item, name: item.title, icon: Owl.iconHtml(item.id, entry.flag ? 'original' : entry.color, 'h-9 w-9 object-contain short:h-7 short:w-7') + flagMark(entry) };
        if (slot.id === 'face') return Look.monocleShown(acc) ? { name: 'Monokl', icon: '<img src="icons/doplnky/monokl-ikona.webp" alt="" class="h-9 w-9 object-contain short:h-7 short:w-7">' } : { name: 'Bez monoklu', icon: '' };
        return { name: 'Bez doplňku', icon: '' };
    };
    const CHIP = 'flex min-w-0 items-center justify-center rounded-xl border-2 active:scale-95';
    const CHIP_ON = 'border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-950 dark:text-brand-100';
    const CHIP_OFF = 'border-transparent bg-slate-100 text-slate-700 dark:bg-slate-700/60 dark:text-slate-200';
    const slotChip = (slot, acc, open) => {
        const worn = wornIn(slot, acc);
        return `<button type="button" data-owl-slot="${slot.id}" aria-pressed="${open}" aria-label="${escapeHtml(`${slot.title}: ${worn.item ? worn.name : worn.name.toLocaleLowerCase('cs')}`)}" title="${escapeHtml(worn.name)}"
            class="${CHIP} h-[4.25rem] w-[4.5rem] flex-col gap-0.5 px-0.5 short:h-14 short:w-16 ${open ? CHIP_ON : CHIP_OFF}">
            <span class="relative flex h-9 items-center justify-center short:h-7">${worn.icon || '<i data-lucide="plus" class="h-5 w-5 text-slate-400 dark:text-slate-400"></i>'}</span><span class="text-[12px] font-black leading-tight">${slot.title}</span></button>`;
    };
    const robeChip = (ctx, open) => {
        const robe = Look.find('robes', ctx.prefs.robe) || Look.ROBES[0];
        const custom = robe.id === Look.ROBE_CUSTOM;
        const art = `icons/topics/sova-vitej${custom || robe.id === 'vinova' ? '' : `-${robe.id}`}.webp`;
        return `<button type="button" data-owl-slot="${ROBE_SLOT}" aria-pressed="${open}" aria-label="${escapeHtml(`Oblek: ${robe.title}`)}" title="${escapeHtml(robe.title)}" class="${CHIP} h-10 gap-1 px-2 ${open ? CHIP_ON : CHIP_OFF}">
            <img src="${art}" alt="" data-keep${custom ? ` data-robe-preview data-robe-color="${escapeHtml(ctx.prefs.robeColor || Look.ROBE_COLOR_DEFAULT)}"` : ''} class="h-8 w-8 object-contain short:h-7 short:w-7"><span class="text-[12px] font-black leading-tight">Oblek</span></button>`;
    };

    // Mudrlant stárne: jeho podoba (nebo kdy zestárne), celé v popisku
    const ageCaption = () => {
        if (!Look.ageInfo) return '';
        const info = Look.ageInfo();
        const short = info.stage > 1 ? info.title : info.next ? `Zestárne za ${info.next.left} dní` : info.title;
        const full = `${info.title}${info.next ? `. Mudrlant stárne s tebou: za ${info.next.left} dní hraní z něj bude ${info.next.title}.` : '. Víc už nezestárne.'}`;
        return `<span data-owl-age="${info.stage}" title="${escapeHtml(full)}" class="block max-w-full wrap-anywhere text-center text-[11px] font-bold leading-tight text-slate-500 dark:text-slate-400"><span class="sr-only">${escapeHtml(full)}</span><span aria-hidden="true">${escapeHtml(short)}</span></span>`;
    };

    // Barvy doplňku v otevřeném místě, pod nimi posuvník vlastního odstínu; u vlaječky výběr státu
    const HUE_BAR = 'robe-range robe-range-hue h-4 w-full cursor-pointer';
    const colorPanel = (slot, entry, item, ctx, lockedColor = null) => {
        const custom = Look.customHue(entry.color) !== null;
        const flag = item.flags ? entry.flag || '' : '';
        const dot = (color) => {
            const unlocked = Look.isUnlocked(color, ctx);
            const selected = color.id === 'vlastni' ? custom : entry.color === color.id;
            const label = unlocked ? color.title : `${color.title}: ${Look.unlockText(color)}`;
            return `<button type="button" data-owl-color="${slot}:${color.id}" aria-pressed="${selected}" ${unlocked ? '' : 'aria-disabled="true"'} title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}" class="flex h-10 min-w-0 items-center justify-center active:scale-95 short:h-9">
                <span class="relative h-7 w-7 rounded-full ${COLOR_DOT[color.id] || ''} ${selected ? 'ring-2 ring-slate-800 ring-offset-2 dark:ring-white dark:ring-offset-slate-800' : ''}">${unlocked ? '' : LOCK_BADGE}</span></button>`;
        };
        const palette = flag ? '' : item.noColors ? `<p data-owl-fixed class="flex min-h-[2.25rem] items-center text-[12px] font-semibold text-slate-500 dark:text-slate-400"><span><b class="text-slate-700 dark:text-slate-200">${escapeHtml(item.title)}</b> má pevné barvy.</span></p>`
            : `<div class="-mx-1 grid grid-cols-10" role="group" aria-label="Barva doplňku">${Look.ACC_COLORS.map(dot).join('')}</div>${lockedColor ? lockedLine(lockedColor) : custom ? `<label class="mt-0.5 flex items-center gap-2 text-[12px] font-bold text-slate-600 dark:text-slate-300">Odstín<input type="range" min="0" max="355" step="5" value="${Look.customHue(entry.color)}" data-owl-hue="${slot}" aria-label="Odstín vlastní barvy" class="${HUE_BAR}"></label>` : ''}`;
        const picker = item.flags ? `<div class="flex items-center gap-2"><label class="flex min-w-0 flex-1 items-center gap-2 text-[12px] font-bold text-slate-600 dark:text-slate-300"><span class="shrink-0">Vlajka</span>
                <select data-owl-flag="${slot}" aria-label="Vlajka státu na vlaječce" class="h-9 min-w-0 flex-1 rounded-lg border-2 border-slate-200 bg-white px-2 text-sm font-bold text-slate-800 focus:border-brand-600 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
                    <option value=""${flag ? '' : ' selected'}>Bez vlajky státu</option>${Flags ? Flags.list().map(one => `<option value="${one.id}"${one.id === flag ? ' selected' : ''}>${escapeHtml(one.name)}</option>`).join('') : ''}
                </select></label>${Owl.flagSourceHtml(flag)}</div>` : '';
        return palette + picker;
    };

    const slotPanel = (slot, acc, ctx) => {
        const entry = acc[slot.id] || null;
        const item = entry ? Look.find('accessories', entry.id) : null;
        // Sezónní doplňky jen ty, které hráč má (jinak se získat nedají). Nejdřív všechno, co jde nasadit, pak zamčené
        const all = Look.ACCESSORIES.filter(one => one.slot === slot.id && (!one.exclusive || Look.isUnlocked(one, ctx)));
        const mine = all.filter(one => Look.isUnlocked(one, ctx));
        const rest = all.filter(one => !mine.includes(one));
        const heading = `<div class="flex items-baseline justify-between gap-2"><h3 class="min-w-0 wrap-anywhere text-[13px] font-black leading-tight text-slate-800 dark:text-slate-100">${slot.title}: ${escapeHtml(wornIn(slot, acc).name)}</h3><span data-owl-count class="shrink-0 text-[12px] font-bold text-slate-500 dark:text-slate-400">Máš ${mine.length} z ${all.length}</span></div>`;
        const lockedColor = locked && item && Look.ACC_COLORS.includes(locked) ? locked : null;
        const below = locked && !lockedColor ? lockedCard(locked) : item ? colorPanel(slot.id, entry, item, ctx, lockedColor) : '';
        return `${heading}<div data-owl-items="${slot.id}" class="-mx-2 grid grid-cols-8" role="group" aria-label="${escapeHtml(`Doplňky: ${slot.title}`)}">${firstTiles(slot.id, entry ? entry.id : 'none')}${[...mine, ...rest].map(one => tile(one, ctx, entry)).join('')}</div>${below ? `<div data-owl-below>${below}</div>` : ''}`;
    };

    // Karta zamčené věci patří jen k poslednímu klepnutí: zmizí po přepnutí místa a v nově otevřeném okně
    const forget = () => {
        locked = null;
        const robes = Look.getSections().find(section => section.id === 'robes');
        if (robes && robes.reset) robes.reset();
    };
    const render = (ctx) => {
        const overlay = typeof document === 'undefined' ? null : document.getElementById('settings-overlay');
        if (typeof document !== 'undefined' && !(overlay && overlay.firstElementChild)) forget();
        const acc = ctx.prefs.acc || {};
        const open = openSlotOf(acc);
        const chips = Look.SLOTS.map(slot => slotChip(slot, acc, open === slot.id));
        const robes = Look.getSections().find(section => section.id === 'robes');
        const look = Look.activeTopicLook ? Look.activeTopicLook(acc) : null;
        const panel = open === ROBE_SLOT ? (robes ? `<div data-look="robes">${robes.render(ctx)}</div>` : '') : slotPanel(Look.SLOTS.find(slot => slot.id === open), acc, ctx);
        return `<div class="flex flex-col gap-1.5 px-1">
            <div data-owl-slots class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center">
                <div class="z-10 flex flex-col gap-2 short:gap-1.5">${chips[0]}${chips[1]}</div>
                <div class="flex min-w-0 flex-col items-center gap-1 pt-7 short:pt-5">${Owl.logoHtml('', 'h-36 w-auto drop-shadow-lg short:h-[6.5rem]', acc)}<div class="z-10 flex flex-col items-center gap-0.5">${robeChip(ctx, open === ROBE_SLOT)}${ageCaption()}</div></div>
                <div class="z-10 flex flex-col gap-2 short:gap-1.5">${chips[2]}${chips[3]}</div>
            </div>
            ${look ? `<p data-owl-look-line class="-my-0.5 flex justify-center">${Owl.lookTagHtml(look)}</p>` : ''}
            ${panel}
        </div>`;
    };

    // Klepnutí: zamčená věc jen ukáže, za co se odemkne; odemčená se nasadí (nahradí doplněk ve svém místě), „Bez doplňku“ ho sundá
    const click = (event, ctx) => {
        const slotButton = event.target.closest('[data-owl-slot]');
        const pick = event.target.closest('[data-owl-pick]');
        const color = event.target.closest('[data-owl-color]');
        const acc = { ...(ctx.prefs.acc || {}) };
        if (slotButton) {
            const id = slotButton.dataset.owlSlot;
            if (id !== ROBE_SLOT && !Look.SLOTS.some(slot => slot.id === id)) return false;
            activeSlot = id;
            forget();
            return true;
        }
        if (pick) {
            const [slot, id] = pick.dataset.owlPick.split(':');
            const hadCard = Boolean(locked);
            const item = Look.find('accessories', id);
            if (!['none', Look.NO_MONOCLE].includes(id) && (!item || item.slot !== slot)) return false;
            activeSlot = slot;
            locked = null;
            if (id === 'none') delete acc[slot];
            else if (id === Look.NO_MONOCLE) acc.face = { id };
            else {
                if (!Look.isUnlocked(item, ctx)) { locked = item; return true; }
                acc[slot] = acc[slot] && acc[slot].id === id ? acc[slot] : { id, color: 'original' };
            }
            return Look.setPref('acc', acc, ctx) || hadCard;
        }
        if (color) {
            const [slot, id] = color.dataset.owlColor.split(':');
            const item = Look.ACC_COLORS.find(entry => entry.id === id);
            if (!item || !acc[slot] || (Look.find('accessories', acc[slot].id) || {}).noColors) return false;
            activeSlot = slot;
            if (!Look.isUnlocked(item, ctx)) { locked = item; return true; }
            locked = null;
            // Paleta začíná od odstínu, který už doplněk má, jinak od odstínu dosavadní barvy
            const start = Look.customHue(acc[slot].color) !== null ? acc[slot].color : `h${Owl.startHue(acc[slot])}`;
            acc[slot] = { ...acc[slot], color: id === 'vlastni' ? start : id };
            return Look.setPref('acc', acc, ctx);
        }
        return false;
    };
    // Puštěný posuvník odstínu a výběr vlajky státu
    const change = (event, ctx) => {
        const acc = { ...(ctx.prefs.acc || {}) };
        const select = event.target.closest('[data-owl-flag]');
        const range = event.target.closest('[data-owl-hue]');
        const slot = select ? select.dataset.owlFlag : range ? range.dataset.owlHue : null;
        if (!slot || !acc[slot]) return false;
        activeSlot = slot;
        if (select) {
            const { flag, ...rest } = acc[slot];
            acc[slot] = Look.flagOk(select.value) ? { ...rest, flag: select.value } : rest;
        } else acc[slot] = { ...acc[slot], color: hueText(range) };
        return Look.setPref('acc', acc, ctx);
    };
    const hueText = (range) => `h${Math.round(Number(range.value) / 5) * 5 % 360}`;
    // Tažení posuvníkem: velká sova i ikonky se přebarvují hned, uloží se až po puštění
    if (typeof document !== 'undefined') {
        document.addEventListener('input', (event) => {
            const range = event.target.closest && event.target.closest('[data-owl-hue]');
            const box = range ? range.closest('[data-look="owl"]') : null;
            if (!box) return;
            box.querySelectorAll('img[data-acc-hue]').forEach(img => {
                const entry = (Look.prefs().acc || {})[range.dataset.owlHue];
                if (entry && [`icons/doplnky/${entry.id}.webp`, `icons/doplnky/${entry.id}-ikona.webp`].includes(img.getAttribute('data-acc-base'))) img.setAttribute('data-acc-hue', hueText(range).slice(1));
            });
        });
    }

    // Nové zařízení (Mudrlant tu nemá nic na sobě): oblékne se podle sovy uložené v profilu účtu. Co na zařízení už je, to se nemění.
    const adopt = (owlText, ctx) => {
        const worn = owlText ? Owl.parseOwl(owlText) : null;
        const now = Look.prefs(ctx);
        if (!worn || now.robe !== 'vinova' || Object.keys(now.acc).length) return false;
        const mine = Look.normalize({ robe: worn.robe, robeColor: worn.robeColor, acc: worn.acc }, ctx);
        const color = worn.robeColor ? Look.setPref('robeColor', mine.robeColor, ctx) : false;
        const robe = mine.robe !== 'vinova' && Look.setPref('robe', mine.robe, ctx);
        const acc = Object.keys(mine.acc).length > 0 && Look.setPref('acc', mine.acc, ctx);
        return Boolean(color || robe || acc);
    };

    Look.register({ id: 'owl', tab: 'owl', title: 'Doplňky Mudrlanta', noTitle: true, tight: true, order: 5, render, click, change, apply: (prefs) => Owl.refresh(prefs.acc || {}) });
    return { adopt, ROBE_SLOT, LOCK_BADGE, LOCK_BADGE_TOP: LOCK_BADGE.replace('bottom-0', 'top-0'), lockedCard, render, click, change };
});
