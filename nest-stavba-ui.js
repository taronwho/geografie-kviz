// Hnízdo: stavba a zdobení, část ovladače nest-ui.js (docs/SOVICKA.md oddíly 22 a 25). Výzdoba (ozdoby z Tržnice na svých
// pozicích), foťák (obrázek tvora ve scéně, nest-photo.js), stavba hnízda po etapách s materiálem a oslava hotového hnízda.
// Logika je v nest.js. createController v nest-ui.js volá create(ctx) na místě, kde kód dřív byl: ctx dává pomocníky a kroky
// ovladače, sdílený stav ovladače se čte i zapisuje přes ctx. Žádné inline styly (CSP), rozměry přes style.setProperty.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestStavbaUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const create = (ctx) => {
        const {
            Album, ART, BTN, BTN_SOFT, Card, daysText, DECO_PLACE, deps, dialog, esc, feather, FRONT_AT, here, hereId, img, isHome, load, Nest, now,
            Photo, pragueHour, progressBar, root, save, shortDate, sound, timeOfDay, today, open, openPickEgg, openProfile, render, shotTabs,
            switchTo
        } = ctx;
        // Výzdoba (Víc › Výzdoba): ozdoby z Tržnice, každá jde na své pozice (Nest.ITEMS[…].deco) v hnízdě i v krmítku zvlášť
        const SLOT_NAMES = { nahore: 'Nahoře', vlevo: 'Vlevo', vpravo: 'Vpravo', 'mech-l': 'Vlevo', 'mech-r': 'Vpravo' };
        const decorList = () => {
            const state = load();
            const place = DECO_PLACE(here());
            const bal = Nest.balance(state);
            const placed = Object.fromEntries(Nest.decorOf(state, place).map(d => [d.id, d.slot]));
            // Vlastní ozdoby jako řádky s pozicemi; ostatní (jen ty, které teď Tržnice prodává, sezónní jen v sezóně) jako mřížka
            // malých dlaždic s cenou, ať se okno vejde bez posouvání i s mnoha ozdobami
            const buyable = Nest.DECO_IDS.filter(id => !(bal.items[id] > 0) && Nest.inSeason(id, today()));
            const shop = buyable.length ? `<p class="hn-ink-2 mt-0.5 text-[11px] font-black uppercase tracking-wide">Koupit</p><div data-deco-shop class="grid grid-cols-4 gap-1.5">${buyable.map(id => {
                const item = Nest.ITEMS[id];
                const ok = bal.feathers >= item.price;
                return `<button type="button" data-deco-buy="${id}" data-deco-row="${id}" ${ok ? '' : 'aria-disabled="true"'} aria-label="${esc(`${item.name}, ${item.price} peříček. ${item.note}`)}" title="${esc(item.name)}" class="hn-panel flex flex-col items-center rounded-xl px-1 py-1 ${ok ? '' : 'opacity-60'}">${img(Nest.itemArt(id), 'h-9 w-9 object-contain')}<span class="hn-ink flex items-center gap-0.5 text-[12px] font-black tabular-nums">${feather('h-3.5 w-3.5')}${item.price}</span></button>`;
            }).join('')}</div>` : '';
            return Nest.DECO_IDS.filter(id => bal.items[id] > 0).map(id => {
                const item = Nest.ITEMS[id];
                const own = true;
                const chips = own ? [...item.deco.map(slot => `<button type="button" data-deco-slot="${slot}" data-deco="${id}" aria-pressed="${placed[id] === slot}" class="${placed[id] === slot ? 'hn-tab-on' : 'hn-tab'} min-h-[2.5rem] rounded-xl px-2.5 text-[12px] font-black">${SLOT_NAMES[slot]}</button>`),
                    `<button type="button" data-deco-slot="" data-deco="${id}" ${placed[id] ? '' : 'disabled'} class="hn-tab min-h-[2.5rem] rounded-xl px-2.5 text-[12px] font-black disabled:opacity-40">Sundat</button>`].join('')
                    : `<button type="button" data-deco-buy="${id}" ${bal.feathers >= item.price ? '' : 'aria-disabled="true"'} class="${bal.feathers >= item.price ? BTN : BTN_SOFT} !min-h-[2.5rem] tabular-nums ${bal.feathers >= item.price ? '' : 'opacity-60'}">${feather('h-4 w-4')}${item.price}</button>`;
                return `<div data-deco-row="${id}" class="hn-panel flex items-center gap-2 rounded-2xl px-2 py-1.5">
                    ${img(Nest.itemArt(id), 'h-10 w-10 shrink-0 object-contain')}
                    <span class="min-w-0 flex-1"><span class="hn-ink block text-[13.5px] font-black leading-tight">${esc(item.name)}</span><span class="hn-ink-2 block text-[11px] font-semibold leading-tight">${esc(own ? (placed[id] ? 'Visí v hnízdě' : 'Kam ji dáš?') : item.note)}</span></span>
                    <span class="flex shrink-0 flex-wrap justify-end gap-1">${chips}</span>
                </div>`;
            }).join('') + shop;
        };
        const openDecor = () => {
            const overlay = dialog('Výzdoba', `<div class="flex flex-col gap-1.5"><div data-nest-decor-list class="flex flex-col gap-1.5">${decorList()}</div>
                <p class="px-1 text-[11.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Ozdoby se kupují jednou a nespotřebují se. Visí na okrajích, tvora ani tlačítka nezakryjí.${here() === 'krmitko' ? ' V krmítku se zdobí zvlášť.' : Nest.builtNests(load()).length > 1 ? ' Každé hnízdo se zdobí zvlášť.' : ''}</p></div>`, (event) => {
                const buy = event.target.closest('[data-deco-buy]');
                const slot = event.target.closest('[data-deco-slot]');
                if (!buy && !slot) return;
                let result;
                if (buy) result = Nest.buyItem(load(), buy.dataset.decoBuy, today());
                else result = Nest.placeDeco(load(), DECO_PLACE(here()), slot.dataset.deco, slot.dataset.decoSlot, now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                sound('nest');
                if (buy) deps.showToast(`${Nest.ITEMS[buy.dataset.decoBuy].name} je tvoje. Vyber, kam ji dáš.`);
                render();
                const list = overlay && overlay.querySelector('[data-nest-decor-list]');
                if (list) { list.innerHTML = decorList(); deps.renderIcons(list); }
            });
        };
        // Foťák (Víc › Fotka na sdílení): obrázek tvora ve scéně (nest-photo.js), náhled v okně, Sdílet (navigator.share se souborem)
        // nebo Stáhnout PNG. Fotka se připraví hned při otevření okna, aby sdílení šlo bezprostředně po klepnutí (Safari).
        let photoNow = null;
        const photoModel = (state, v, place) => {
            const tod = timeOfDay(pragueHour());
            const c = v.c;
            const look = Nest.lookOf(c);
            const info = c.hatched ? Nest.colorInfo(c) : null;
            const color = info && info.col && info.col !== 'puvodni' ? { name: Nest.COLORS[info.col].name, hex: Nest.COLORS[info.col].hex } : null;
            const lines = c.hatched
                ? [`${v.species ? v.species.name : 'Sova'} · ${v.phaseName}`, color ? `Barva: ${color.name}` : v.personality ? `Povaha: ${v.personality.name}` : '']
                : [v.hatchReady ? 'Už se líhne!' : `Líhnutí za ${daysText(v.info.left)}`];
            const where = (Nest.SITE_INFO[place] || Nest.SITE_INFO.nest).name;
            // Scéna tak, jak ji hráč vidí (nest-photo.js snapshot): výřez pozadí, velikost a poloha tvora, výzdoba, světýlka, přední okraj;
            // sova na fotce vždy se šťastnýma očima (ne spící), vejce s přebarvením z obrazovky
            const stage = deps.appContent && deps.appContent.querySelector('[data-nest-screen] [data-nest-stage]');
            const scene = stage && Photo.snapshot ? Photo.snapshot(stage, {
                layers: c.hatched ? [{ src: Nest.owlArt(look, v.phase) }, { src: Nest.owlArt(look, v.phase, 'stastne') }] : null,
                sparkler: c.hatched ? Nest.sparklerOf(look, v.phase) : null,
                // Třpyt třpytivé barvy, vzoru a Měsíční sovy (statické jiskřičky; .hn-sparkle se ze scény nepřenáší)
                shine: c.hatched && v.phase >= 5 ? Album.shineOf(look) : ''
            }) : null;
            return {
                scene,
                // (další hnízda z oddílu 25: přední okraj podle místa, FRONT_AT)
                place, bg: Nest.sceneArt(place, tod), front: place === 'krmitko' ? `${ART}/krmitko-${tod}-predek.webp` : '', frontAt: FRONT_AT[place] || FRONT_AT.nest,
                body: c.hatched ? Nest.owlArt(look, v.phase) : Nest.eggArt(c.eg.s), eyes: c.hatched ? Nest.owlArt(look, v.phase, 'stastne') : '',
                scale: c.hatched ? v.scale : 0.6, sink: c.hatched ? Nest.sinkOf(look, v.phase) / 100 : 0, sparkler: c.hatched ? Nest.sparklerOf(look, v.phase) : null,
                // Třpytivá barva, vzor a Měsíční sova: na fotce statické jiskřičky jako na obrazovce (zlatavé, Měsíční stříbřité)
                shine: c.hatched && v.phase >= 5 ? Album.shineOf(look) : '',
                decos: Nest.decorOf(state, DECO_PLACE(place)).map(d => ({ slot: d.slot, src: Nest.itemArt(d.id) })),
                name: c.hatched ? v.name : Nest.eggName(c.eg), lines: lines.filter(Boolean), color,
                mascot: 'icons/topics/sova-radost.webp', logo: 'icons/logo.webp', footer: `Mudrlant · ${where} · ${shortDate(today())}`
            };
        };
        const openPhoto = () => {
            const state = load();
            const id = hereId(state);
            if (!id || !Photo) { deps.showToast('Ve scéně teď nikdo není.'); return; }
            const v = Nest.creatureView(state, id, today());
            const model = photoModel(state, v, here());
            if (photoNow) { try { root.URL.revokeObjectURL(photoNow.url); } catch (e) { /* nic */ } photoNow = null; }
            // Karta: tvor (dospělý i mladý) má kartu tvora, vzácné vejce s kartou vejce (oddíl 30) kartu vejce
            const eggCard = !v.c.hatched && Boolean(v.c.ke && v.c.ke.e);
            const canCard = Boolean(Card) && (v.c.hatched || eggCard);
            const overlay = dialog('Fotka na sdílení', `
                <div data-nest-photo class="flex flex-col items-center gap-2.5">
                    ${shotTabs('photo', canCard)}
                    <div data-photo-box class="hn-panel flex aspect-[4/5] h-[min(40vh,21rem)] items-center justify-center overflow-hidden rounded-2xl"><i data-lucide="loader" class="h-6 w-6 motion-safe:animate-spin"></i></div>
                    <div class="grid w-full grid-cols-2 gap-2">
                        <button type="button" data-photo="save" disabled class="${BTN_SOFT}"><i data-lucide="download" class="h-4 w-4"></i>Stáhnout</button>
                        <button type="button" data-photo="share" disabled class="${BTN}"><i data-lucide="share-2" class="h-4 w-4"></i>Sdílet</button>
                    </div>
                    <p class="px-1 text-center text-[11.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Fotka vznikne jen v tomhle zařízení. Kam ji pošleš, vybíráš ty.</p>
                </div>`, async (event) => {
                const tab = event.target.closest('[data-shot-tab]');
                if (tab && tab.dataset.shotTab === 'card' && canCard) { openProfile(id, { tab: 'k', pick: eggCard ? 'e' : '' }); return; }
                const button = event.target.closest('[data-photo]');
                if (!button || !photoNow) return;
                if (button.dataset.photo === 'save') { Photo.download(photoNow); deps.showToast('Fotka je uložená ve stažených souborech'); return; }
                const how = await Photo.share(photoNow, { title: `${model.name} v Hnízdě`, text: 'Moje Hnízdo v Mudrlantovi' });
                if (how === 'downloaded') deps.showToast('Sdílení tu nejde, fotka je uložená ve stažených souborech');
                else if (how === 'failed') deps.showToast('Fotku se nepodařilo uložit');
            });
            Photo.prepare(model, Photo.fileName(model.name, today())).then(photo => {
                photoNow = photo;
                const box = overlay && overlay.isConnected && overlay.querySelector('[data-photo-box]');
                if (!box) return;
                box.innerHTML = `<img src="${esc(photo.url)}" alt="${esc(`Fotka: ${model.name}`)}" data-photo-preview data-shine="${esc(photo.drawn.shine || '')}" data-stage="${esc(photo.drawn.stage || '')}" data-creature="${esc(photo.drawn.creature || '')}" data-footer="${esc(model.footer)}" class="h-full w-full object-contain">`;
                overlay.querySelectorAll('[data-photo]').forEach(el => { el.disabled = false; });
            }, () => {
                const box = overlay && overlay.isConnected && overlay.querySelector('[data-photo-box]');
                if (box) box.innerHTML = '<p class="hn-ink-2 px-3 text-center text-[13px] font-bold">Fotku se nepodařilo vytvořit.</p>';
            });
        };
        // ----- Stavba hnízda (oddíl 25): obrázek místa, kde hnízdo po etapách roste (větvičky, mech, vlna se objevují ve středu),
        // tři etapy, materiál na rozestavěnou etapu s ukazateli, dnešní strop a odkud materiál je; tlačítko postaví etapu.
        // Po třetí etapě oslava a cesta do nového hnízda. Animace jen transform a opacity, při „omezit pohyb“ se nic nehýbe.
        const MAT_FROM = 'Větvičky dává hlavně Kvíz dne, mech a vlnu hotová péče, vlnu i Soví les a strážce hnízda. Kousek přinese každá další hra.';
        const buildScene = (b, fresh = 0) => {
            const tod = timeOfDay(pragueHour());
            const layers = Nest.MATERIALS.map((m, i) => {
                const shown = i < b.stage;
                return `<img src="${esc(Nest.itemArt(m))}" alt="" draggable="false" data-bld-layer="${i + 1}" class="hn-bld-layer hn-bld-l${i + 1}${shown ? ' hn-bld-on' : ''}${fresh === i + 1 ? ' hn-bld-pop' : ''} absolute object-contain">`;
            }).join('');
            return `<div data-build-scene class="hn-bld-scene relative w-full shrink-0 overflow-hidden rounded-2xl">
                ${img(Nest.sceneArt(b.site, tod), 'absolute inset-0 h-full w-full object-cover object-[50%_62%]')}
                <span aria-hidden="true" class="hn-bld-fog hn-bld-fog-${b.stage} pointer-events-none absolute inset-0"></span>
                <span aria-hidden="true" class="pointer-events-none absolute inset-0">${layers}</span>
                ${fresh ? `<span aria-hidden="true" class="pointer-events-none absolute inset-0">${[0, 1, 2, 3, 4, 5].map(i => `<span class="hn-sparkle hn-bld-spark hn-sp${i} absolute">✦</span>`).join('')}</span>` : ''}
                <span class="hn-plaque absolute left-2 top-2 rounded-lg px-2 py-1 text-[11.5px] font-black">${esc(b.info.place)}</span>
            </div>`;
        };
        const buildHtml = (state, fresh = 0) => {
            const b = Nest.buildInfo(state, today());
            if (!b.site) return `<div data-build-done class="flex flex-col gap-2"><p class="hn-panel hn-ink-2 rounded-2xl px-3 py-3 text-[13px] font-semibold leading-snug">Všechna hnízda stojí: v dubu, v lípě u potoka i ve skalním výklenku. V každém může růst jeden tvor.</p></div>`;
            const step = (st) => `<li data-build-step="${st.n}" class="hn-panel${st.done ? ' hn-step-done' : st.n === b.stage + 1 ? ' hn-step-now' : ''} flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-1 py-1 text-center">
                    <span class="flex h-6 w-6 items-center justify-center rounded-full ${st.done ? 'hn-step-ok' : 'hn-disc'} text-[12px] font-black">${st.done ? '<i data-lucide="check" class="h-4 w-4"></i>' : st.n}</span>
                    <span class="hn-ink block w-full hyphens-auto wrap-anywhere text-[11px] font-black leading-tight" lang="cs">${esc(st.name)}</span>
                </li>`;
            const mat = (m) => {
                const need = b.current.need[m] || 0;
                if (!need) return '';
                const have = Math.min(need, b.have[m]);
                return `<div data-build-mat="${m}" class="hn-panel flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-1 py-1 text-center">
                    ${img(Nest.itemArt(m), 'h-8 w-8 object-contain')}
                    <span class="hn-ink block w-full wrap-anywhere text-[11px] font-black leading-tight">${esc(Nest.ITEMS[m].name)}</span>
                    <span class="hn-ink-2 text-[11px] font-bold tabular-nums">${have}/${need}</span>
                    <span class="flex w-full px-1">${progressBar(Math.round(have / need * 100), b.missing[m] ? 'hn-fill-honey' : 'hn-fill-moss')}</span>
                </div>`;
            };
            const mats = Nest.MATERIALS.map(mat).filter(Boolean);
            const lack = Nest.MATERIALS.filter(m => b.missing[m]).map(m => `${b.missing[m]} ${m === 'vetvicky' ? 'větviček' : m === 'mech' ? 'mechu' : 'chomáčků vlny'}`);
            return `<div data-build data-build-site="${b.site}" data-build-stage="${b.stage}" class="flex flex-col gap-1.5">
                ${buildScene(b, fresh)}
                <div class="flex items-center gap-2 px-0.5"><span class="hn-ink min-w-0 flex-1 text-[13.5px] font-black leading-tight">${esc(b.info.name)} · hotovo ${b.pct} %</span></div>
                <span class="flex w-full px-0.5">${progressBar(b.pct)}</span>
                <ol class="grid grid-cols-3 gap-1.5">${b.stages.map(step).join('')}</ol>
                <p class="hn-ink-2 px-0.5 text-[11.5px] font-semibold leading-snug"><b class="hn-ink">${b.stage + 1}. etapa:</b> ${esc(b.current.text)}</p>
                <div class="grid ${mats.length === 2 ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5">${mats.join('')}</div>
                <p data-build-day class="hn-ink-2 px-0.5 text-[11px] font-semibold leading-snug">Z her dnes ${b.day.got} z ${b.day.cap} kusů. ${esc(MAT_FROM)}</p>
                <button type="button" data-build-go ${b.can ? '' : 'disabled'} class="${BTN} w-full">${b.can ? `<i data-lucide="hammer" class="h-4 w-4"></i>Postavit: ${esc(b.current.name)}` : esc(`Ještě chybí ${lack.join(', ')}`)}</button>
            </div>`;
        };
        const openBuild = (fresh = 0) => {
            const state = load();
            dialog('Stavba hnízda', buildHtml(state, fresh), (event) => {
                if (!event.target.closest('[data-build-go]')) return;
                const result = Nest.buildStage(load(), today(), now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                sound('nest');
                if (result.done) { celebrateBuild(result.site); return; }
                openBuild(result.stage);
            });
        };
        // Oslava dokončeného hnízda: obrázek nového místa, krátké pravidlo (jeden tvor v každém hnízdě) a cesta do něj
        const celebrateBuild = (site) => {
            const state = load();
            const info = Nest.SITE_INFO[site];
            const tod = timeOfDay(pragueHour());
            const eggs = [...Nest.stored(state), ...Nest.waiting(state)].filter(id => Nest.placeOf(state.c[id]) === 'nest').length;
            dialog(`${info.name} je postavené!`, `
                <div data-build-celebrate="${site}" class="flex flex-col gap-2">
                    <div class="hn-bld-scene hn-bld-party relative w-full shrink-0 overflow-hidden rounded-2xl">
                        ${img(Nest.sceneArt(site, tod), 'absolute inset-0 h-full w-full object-cover object-[50%_62%]')}
                        <span aria-hidden="true" class="pointer-events-none absolute inset-0">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<span class="hn-sparkle hn-bld-spark hn-sp${i} absolute">✦</span>`).join('')}</span>
                    </div>
                    <p class="hn-ink-2 text-[13px] font-semibold leading-snug">${esc(info.text)} V novém hnízdě může růst další tvor, takže teď vychováš víc tvorů naráz. Péče je stejná jako v dubu a seznam „Co dnes potřebuje“ na Dnes je společný.</p>
                    <div class="grid grid-cols-2 gap-2">
                        <button type="button" data-build-visit class="${BTN}"><i data-lucide="bird" class="h-4 w-4"></i>Podívat se</button>
                        <button type="button" data-build-egg class="${BTN_SOFT}"><i data-lucide="archive" class="h-4 w-4"></i>${eggs ? `Vložit vejce (${eggs})` : 'Koupit vejce'}</button>
                    </div>
                </div>`, (event) => {
                if (event.target.closest('[data-build-visit]')) { deps.closeDialog(); if (root() && isHome(ctx.view)) switchTo(site, 1); else { ctx.view = site; ctx.lastHome = site; render(); } return; }
                if (event.target.closest('[data-build-egg]')) {
                    deps.closeDialog();
                    ctx.view = site; ctx.lastHome = site; render();
                    if (eggs) openPickEgg(site); else { ctx.marketTab = 'vejce'; open('market'); }
                }
            });
            sound('nestHatch');
        };
        return { openBuild, openDecor, openPhoto };
    };
    return { create };
});
