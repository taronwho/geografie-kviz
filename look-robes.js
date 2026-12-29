// Barva obleku sovy (Nastavení → Mudrlant). Sova v aplikaci jsou obrázky icons/logo.webp a icons/topics/sova-<póza>.webp (vínový talár);
// ostatní barvy jsou předpřipravené varianty <název>-<barva>.webp (scripts/owl-robes.py). Po výběru se všechny obrázky sovy
// přepnou na variantu (i ty, které se vykreslí později – hlídá je MutationObserver). Používá MudrlantLook (look.js).
// Vlastní barva obleku (od úrovně 20, robe 'vlastni'): odstín a světlost z posuvníků, vínová sova se přebarví v prohlížeči
// (robe-color.js, adresa blob:; původní obrázek zůstane v data-owl-base). Cizí sova s vlastní barvou má data-robe-color (look-owl.js)
// a přebarví se stejně, i když jinak se obrázky s data-keep nemění.
(function () {
    'use strict';
    const Look = window.MudrlantLook;
    const RobeColor = window.MudrlantRobeColor || null;
    if (!Look) return;
    const CUSTOM = Look.ROBE_CUSTOM;
    const ROBE_IDS = Look.ROBES.map(robe => robe.id).filter(id => id !== 'vinova' && id !== CUSTOM);
    // Pózy sovy včetně sov titulů (sova-titul-1 … 11) a logo bez monoklu (icons/logo-bez-monoklu.webp, look-owl.js)
    const OWL_SRC = /^(icons\/(?:logo(?:-vek\d)?(?:-bez-monoklu)?|topics\/sova-[a-z0-9-]+?))(?:-(?:zelena|modra|ruzova|fialova|cerna|zlata|bila))?\.webp$/;
    const owlSrc = (src, robe) => {
        const match = OWL_SRC.exec(src || '');
        return match ? `${match[1]}${robe && ROBE_IDS.includes(robe) ? `-${robe}` : ''}.webp` : null;
    };
    const esc = (text) => String(text).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

    let robe = 'vinova';
    let robeColor = Look.ROBE_COLOR_DEFAULT;
    // Zamčený talár, na který hráč klepl: karta řekne, za co se odemkne
    let locked = null;
    const retint = (img) => {
        const keep = img.hasAttribute('data-keep');
        const color = img.getAttribute('data-robe-color') || (!keep && robe === CUSTOM ? robeColor : null);
        const base = img.getAttribute('data-owl-base') || img.getAttribute('src');
        if (color && RobeColor) {
            const vinova = owlSrc(base, 'vinova');
            if (!vinova) return;
            const key = `${vinova}|${color}`;
            if (img.getAttribute('data-owl-tint') === key) return;
            img.setAttribute('data-owl-base', vinova);
            img.setAttribute('data-owl-tint', key);
            // Už přebarvená sova se vymění hned, bez probliknutí vínové
            const now = RobeColor.ready(vinova, color);
            if (now) { if (img.getAttribute('src') !== now) img.setAttribute('src', now); return; }
            if (!/^blob:/.test(img.getAttribute('src') || '')) img.setAttribute('src', vinova);
            RobeColor.tint(vinova, color).then(url => { if (img.getAttribute('data-owl-tint') === key && url) img.setAttribute('src', url); });
            return;
        }
        if (keep) return;
        const next = owlSrc(base, robe);
        if (img.hasAttribute('data-owl-base')) { img.removeAttribute('data-owl-base'); img.removeAttribute('data-owl-tint'); }
        if (next && next !== img.getAttribute('src')) img.setAttribute('src', next);
    };
    const retintAll = (rootNode) => {
        if (rootNode.nodeType !== 1) return;
        if (rootNode.tagName === 'IMG') retint(rootNode);
        else rootNode.querySelectorAll('img').forEach(retint);
    };
    let observer = null;
    const observe = () => {
        if (observer || typeof MutationObserver === 'undefined') return;
        observer = new MutationObserver(records => {
            for (const record of records) {
                if (record.type === 'attributes') retint(record.target);
                else record.addedNodes.forEach(retintAll);
            }
        });
        observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'data-robe-color'] });
    };
    // Tažení posuvníkem: velká sova v okně, její dlaždice i čip Oblek se přebarvují hned, uloží se až po puštění ('change')
    const draft = (scope) => {
        const hue = scope.querySelector('[data-robe-hue]');
        const light = scope.querySelector('[data-robe-light]');
        return hue && light ? (Look.cleanRobeColor(`${Math.round(Number(hue.value) / 5) * 5 % 360}.${Math.round(Number(light.value) / 5) * 5}`) || robeColor) : robeColor;
    };
    document.addEventListener('input', (event) => {
        const box = event.target.closest && event.target.closest('[data-robe-hue], [data-robe-light]') ? event.target.closest('[data-robe-custom]') : null;
        if (!box) return;
        const color = draft(box);
        (box.closest('[data-look="owl"]') || box).querySelectorAll('[data-robe-preview], [data-owl-slots] [data-owl] > img').forEach(img => img.setAttribute('data-robe-color', color));
    });

    // Posuvníky vlastní barvy jsou vidět, jen když ji Mudrlant nosí: ukazují tak vždy barvu, kterou má na sobě
    const sliders = (color) => {
        const [hue, light] = color.split('.').map(Number);
        const row = (label, input) => `<label class="flex h-7 items-center gap-2 text-[12px] font-bold text-slate-600 dark:text-slate-300"><span class="w-14 shrink-0">${label}</span>${input}</label>`;
        return `<div data-robe-custom class="flex flex-col">
            ${row('Odstín', `<input type="range" min="0" max="355" step="5" value="${hue}" data-robe-hue aria-label="Vlastní barva obleku: odstín" class="robe-range robe-range-hue h-4 min-w-0 flex-1 cursor-pointer">`)}
            ${row('Světlost', `<input type="range" min="-40" max="40" step="5" value="${light}" data-robe-light aria-label="Vlastní barva obleku: světlost" class="robe-range robe-range-light h-4 min-w-0 flex-1 cursor-pointer">`)}
        </div>`;
    };
    // Krátký název pod dlaždicí: „Vínový talár“ → „Vínový“, vlastní barva → „Vlastní“
    const shortTitle = (item) => item.title.split(' ')[0];

    Look.register({
        // panel: kreslí ho šatník (look-satnik.js) po klepnutí na Oblek, samostatnou kartu v Nastavení nemá
        id: 'robes', tab: 'owl', title: 'Barva obleku', order: 20, panel: true, noTitle: true,
        reset: () => { locked = null; },
        render: (ctx) => {
            // Šatník se načítá až po tomhle souboru
            const Wardrobe = window.MudrlantWardrobe || null;
            const chosen = ctx.prefs.robe;
            const color = ctx.prefs.robeColor || Look.ROBE_COLOR_DEFAULT;
            const mine = Look.ROBES.filter(item => Look.isUnlocked(item, ctx)).length;
            const tiles = Look.ROBES.map(item => {
                const open = Look.isUnlocked(item, ctx);
                const selected = item.id === chosen;
                const how = open ? '' : Look.unlockText(item);
                const art = item.custom ? 'icons/topics/sova-vitej.webp' : owlSrc('icons/topics/sova-vitej.webp', item.id);
                return `<button type="button" data-robe-pick="${item.id}" ${open ? '' : 'aria-disabled="true"'} aria-pressed="${selected}" aria-label="${esc(item.title)}${open ? '' : `, zamčeno: ${esc(how)}`}" title="${esc(item.title)}${open ? '' : `: ${esc(how)}`}" class="flex min-w-0 p-0.5 active:scale-95">
                    <span class="relative flex h-[4.5rem] w-full min-w-0 flex-col items-center justify-center rounded-xl border-2 short:h-16 ${selected ? 'border-brand-500 bg-brand-50 dark:bg-brand-950' : locked === item ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50' : 'border-transparent bg-slate-100 dark:bg-slate-700/60'}">
                        <span class="flex h-11 w-11 items-center justify-center short:h-10 ${item.custom ? 'robe-rainbow rounded-full p-0.5' : ''}"><img src="${art}" alt="" data-keep ${item.custom ? `data-robe-preview data-robe-color="${esc(color)}"` : ''} class="h-full w-full object-contain ${item.custom ? 'rounded-full bg-slate-100 dark:bg-slate-700' : ''} ${open ? '' : 'opacity-60 saturate-50'}"></span>
                        <span class="text-[11px] font-black leading-tight text-slate-700 dark:text-slate-200">${esc(open ? shortTitle(item) : how.replace('Úroveň', 'Úr.'))}</span>
                        ${open || !Wardrobe ? '' : Wardrobe.LOCK_BADGE_TOP}
                    </span></button>`;
            }).join('');
            const current = Look.find('robes', chosen) || Look.ROBES[0];
            const below = locked && Wardrobe ? Wardrobe.lockedCard(locked) : chosen === CUSTOM ? sliders(color) : '';
            return `<div class="flex items-baseline justify-between gap-2"><h3 class="min-w-0 wrap-anywhere text-[13px] font-black leading-tight text-slate-800 dark:text-slate-100">Oblek: ${esc(current.title)}</h3><span class="shrink-0 text-[12px] font-bold text-slate-500 dark:text-slate-400">Máš ${mine} z ${Look.ROBES.length}</span></div>
                <div class="-mx-1 mt-1 grid grid-cols-5" role="group" aria-label="Barva obleku Mudrlanta">${tiles}</div>
                ${below ? `<div class="mt-1.5">${below}</div>` : ''}`;
        },
        click: (event, ctx) => {
            const button = event.target.closest('[data-robe-pick]');
            if (!button) return false;
            const item = Look.find('robes', button.dataset.robePick);
            if (!item) return false;
            const hadCard = Boolean(locked);
            locked = Look.isUnlocked(item, ctx) ? null : item;
            return locked ? true : Look.setPref('robe', item.id, ctx) || hadCard;
        },
        change: (event, ctx) => {
            const box = event.target.closest('[data-robe-custom]');
            if (!box || !event.target.closest('[data-robe-hue], [data-robe-light]')) return false;
            const item = Look.find('robes', CUSTOM);
            if (!item || !Look.isUnlocked(item, ctx)) return false;
            locked = null;
            Look.setPref('robeColor', draft(box), ctx);
            return true;
        },
        apply: (prefs) => {
            robe = prefs.robe === CUSTOM || ROBE_IDS.includes(prefs.robe) ? prefs.robe : 'vinova';
            robeColor = Look.cleanRobeColor(prefs.robeColor) || Look.ROBE_COLOR_DEFAULT;
            document.documentElement.dataset.robe = robe;
            if (RobeColor) RobeColor.setCurrent(robe === CUSTOM ? robeColor : null);
            observe();
            retintAll(document.documentElement);
        }
    });
})();
