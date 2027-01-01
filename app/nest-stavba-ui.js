// Hnízdo: stavba a zdobení, část ovladače nest-ui.js (docs/SOVICKA.md oddíly 22 a 25). Výzdoba (ozdoby z Tržnice na svých
// pozicích), foťák (obrázek tvora ve scéně, nest-photo.js), stavba hnízda po krocích s materiálem a oslava hotového hnízda.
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
            Album, ART, BTN, BTN_SOFT, Card, daysText, DECO_PLACE, deps, dialog, DomovyUi, esc, feather, FRONT_AT, here, hereId, img, isHome, load, Nest, now,
            Photo, pragueHour, progressBar, root, save, shortDate, sound, timeOfDay, today, open, openPickEgg, openProfile, render, shotTabs,
            switchTo
        } = ctx;
        // Výzdoba (Víc › Výzdoba): ozdoby z Tržnice, každá jde na své pozice (Nest.ITEMS[…].deco) v hnízdě i v krmítku zvlášť
        const SLOT_NAMES = { nahore: 'Nahoře', vlevo: 'Vlevo', vpravo: 'Vpravo', 'mech-l': 'Vlevo', 'mech-r': 'Vpravo' };
        // Umístěná ozdoba podle pravdy (hlášení hráče 24. 12. 2026: „kamínky určitě nevisí“): na mechu věci leží, hříbek a věci se stands (oddíl 138) stojí, zbytek visí.
        // Slovesa i „Vyber místo“ sedí na jednu věc i na víc věcí (Lampion visí, Vlaječky visí)
        const decorWhere = (id, slot, place) => `${id === 'hribek' || Nest.ITEMS[id].stands ? 'Stojí' : slot.startsWith('mech-') ? 'Leží' : 'Visí'} v ${place === 'krmitko' ? 'krmítku' : 'hnízdě'}`;
        const decorList = () => {
            const state = load();
            const place = DECO_PLACE(here());
            const bal = Nest.balance(state);
            const placed = Object.fromEntries(Nest.decorOf(state, place).map(d => [d.id, d.slot]));
            // Speciální domov (oddíl 72) má vlastní místa ozdob kolem pelíšku, bez pozice nahoře (nest-domovy-ui.js decoSlots)
            const domov = Nest.isDomov(place) && Nest.domovArtReady(place) && DomovyUi;
            const slotsHere = domov ? DomovyUi.decoSlots(place) : Nest.DECO_SLOTS;
            // Vlastní ozdoby jako řádky s pozicemi; ostatní (jen ty, které teď Tržnice prodává, sezónní jen v sezóně) jako mřížka
            // malých dlaždic s cenou, ať se okno vejde bez posouvání i s mnoha ozdobami
            const buyable = Nest.DECO_IDS.filter(id => Nest.ITEMS[id].price && !(bal.items[id] > 0) && Nest.inSeason(id, today()));
            const shop = buyable.length ? `<p class="hn-ink-2 mt-0.5 text-[11px] font-black uppercase tracking-wide">Koupit</p><div data-deco-shop class="grid grid-cols-4 gap-1.5">${buyable.map(id => {
                const item = Nest.ITEMS[id];
                const price = Nest.priceOf(id, today());
                const ok = bal.feathers >= price;
                return `<button type="button" data-deco-buy="${id}" data-deco-row="${id}" ${ok ? '' : 'aria-disabled="true"'} aria-label="${esc(`${item.name}, ${price} peříček. ${item.note}`)}" title="${esc(item.name)}" class="hn-panel flex flex-col items-center rounded-xl px-1 py-1 ${ok ? '' : 'opacity-60'}">${img(Nest.itemArt(id), 'h-9 w-9 object-contain')}<span class="hn-ink flex items-center gap-0.5 text-[12px] font-black tabular-nums">${feather('h-3.5 w-3.5')}${price}</span></button>`;
            }).join('')}</div>` : '';
            return Nest.DECO_IDS.filter(id => bal.items[id] > 0).map(id => {
                const item = Nest.ITEMS[id];
                const own = true;
                const fits = item.deco.filter(slot => slotsHere.includes(slot));
                const chips = own ? [...fits.map(slot => `<button type="button" data-deco-slot="${slot}" data-deco="${id}" aria-pressed="${placed[id] === slot}" class="${placed[id] === slot ? 'hn-tab-on' : 'hn-tab'} min-h-[2.5rem] rounded-xl px-2.5 text-[12px] font-black">${SLOT_NAMES[slot]}</button>`),
                    `<button type="button" data-deco-slot="" data-deco="${id}" ${placed[id] ? '' : 'disabled'} class="hn-tab min-h-[2.5rem] rounded-xl px-2.5 text-[12px] font-black disabled:opacity-40">Sundat</button>`].join('')
                    : `<button type="button" data-deco-buy="${id}" ${bal.feathers >= item.price ? '' : 'aria-disabled="true"'} class="${bal.feathers >= item.price ? BTN : BTN_SOFT} !min-h-[2.5rem] tabular-nums ${bal.feathers >= item.price ? '' : 'opacity-60'}">${feather('h-4 w-4')}${item.price}</button>`;
                return `<div data-deco-row="${id}" class="hn-panel flex items-center gap-2 rounded-2xl px-2 py-1.5">
                    ${img(Nest.itemArt(id), 'h-10 w-10 shrink-0 object-contain')}
                    <span class="min-w-0 flex-1"><span class="hn-ink block text-[13.5px] font-black leading-tight">${esc(item.name)}</span><span class="hn-ink-2 block text-[11px] font-semibold leading-tight">${esc(own ? (placed[id] && fits.includes(placed[id]) ? (domov ? 'Zdobí domov' : decorWhere(id, placed[id], place)) : fits.length ? 'Vyber místo' : 'Do domova se nehodí') : item.note)}</span></span>
                    <span class="flex shrink-0 flex-wrap justify-end gap-1">${chips}</span>
                </div>`;
            }).join('') + shop;
        };
        const openDecor = () => {
            const overlay = dialog('Výzdoba', `<div class="flex flex-col gap-1.5"><div data-nest-decor-list class="flex flex-col gap-1.5">${decorList()}</div>
                <p class="px-1 text-[11.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Ozdoby se kupují jednou a nespotřebují se. Jsou na okrajích, takže tvora ani tlačítka nezakryjí.${here() === 'krmitko' ? ' V krmítku se zdobí zvlášť.' : Nest.isDomov(here()) ? ' Každý domov se zdobí zvlášť.' : Nest.builtNests(load()).length > 1 ? ' Každé hnízdo se zdobí zvlášť.' : ''}</p></div>`, (event) => {
                const buy = event.target.closest('[data-deco-buy]');
                const slot = event.target.closest('[data-deco-slot]');
                if (!buy && !slot) return;
                let result;
                if (buy) result = Nest.buyItem(load(), buy.dataset.decoBuy, today());
                else result = Nest.placeDeco(load(), DECO_PLACE(here()), slot.dataset.deco, slot.dataset.decoSlot, now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                sound(buy ? 'burza-prodej' : 'hnizdo-decka');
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
                // (další hnízda z oddílu 25: přední okraj podle místa, FRONT_AT; adresa přední vrstvy s výřezem jako ve scéně, nest-domovy-ui.js frontSrc)
                place, bg: Nest.sceneArt(place, tod), front: place === 'krmitko' ? `${ART}/krmitko-${tod}-predek.webp?v=${Photo.KRM_FRONT.join('-')}` : Nest.domovArtReady(place) ? (DomovyUi ? DomovyUi.frontSrc(place, tod) : Nest.domovFront(place, tod)) : '', frontAt: FRONT_AT[place] || FRONT_AT.nest,
                // Speciální domov s vlastními obrázky (oddíl 72): přední okraj jako vrstva a ozdoby kolem pelíšku (nest-domovy-ui.js)
                ...(Nest.domovArtReady(place) && DomovyUi ? { frontBox: DomovyUi.frontBox(place), decoAt: DomovyUi.decoAt(place) } : {}),
                body: c.hatched ? Nest.owlArt(look, v.phase) : Nest.lookArt(Nest.eggLook(c)), tints: c.hatched ? [] : Nest.eggLayers(Nest.eggLook(c)), eyes: c.hatched ? Nest.owlArt(look, v.phase, 'stastne') : '',
                scale: c.hatched ? v.scale : 0.6, sink: c.hatched ? Nest.sinkOf(look, v.phase) / 100 : 0, dx: c.hatched ? Nest.dxOf(look, v.phase) / 100 : 0, sparkler: c.hatched ? Nest.sparklerOf(look, v.phase) : null,
                // Třpytivá barva, vzor a Měsíční sova: na fotce statické jiskřičky jako na obrazovce (zlatavé, Měsíční stříbřité)
                shine: c.hatched && v.phase >= 5 ? Album.shineOf(look) : '',
                decos: Nest.decorOf(state, DECO_PLACE(place)).map(d => ({ slot: d.slot, src: `${Nest.ART}/scena-${d.id}.webp` })),
                name: c.hatched ? v.name : Nest.eggName(c), lines: lines.filter(Boolean), color,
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
                // Přání dne (oddíl 137): fotka je hotová, tvor poděkuje, až hráč okno zavře
                if (ctx.photoTaken) ctx.photoTaken(id);
                const box = overlay && overlay.isConnected && overlay.querySelector('[data-photo-box]');
                if (!box) return;
                box.innerHTML = `<img src="${esc(photo.url)}" alt="${esc(`Fotka: ${model.name}`)}" data-photo-preview data-shine="${esc(photo.drawn.shine || '')}" data-stage="${esc(photo.drawn.stage || '')}" data-creature="${esc(photo.drawn.creature || '')}" data-footer="${esc(model.footer)}" class="h-full w-full object-contain">`;
                overlay.querySelectorAll('[data-photo]').forEach(el => { el.disabled = false; });
            }, () => {
                const box = overlay && overlay.isConnected && overlay.querySelector('[data-photo-box]');
                if (box) box.innerHTML = '<p class="hn-ink-2 px-3 text-center text-[13px] font-bold">Fotku se nepodařilo vytvořit.</p>';
            });
        };
        // ----- Stavba hnízda (oddíl 25): hráč staví hnízdo sám krok za krokem (šest kroků, nest-stavba.js STAGES) a hnízdo viditelně
        // roste. Scéna: prázdné místo (Nest.emptyArt, jen den; soumrak a noc jemným zbarvením přes celou scénu) a přes něj obrázek
        // posledního hotového kroku (Nest.stageArt) přesně na místě hnízda. Pod scénou šest kroků s malým obrázkem, věta o kroku,
        // materiál na rozestavěný krok s ukazateli, dnešní strop a odkud materiál je; tlačítko postaví krok.
        // Animace kroku (asi 1,2–1,8 s, jen transform a opacity): kousky materiálu přiletí obloukem z dlaždic do hnízda, nový krok se
        // prolne přes předchozí s malým usazením a pár jiskřičkami; tlačítko je mezitím neaktivní. Při „omezit pohyb“ jen krátké
        // prolnutí. Okno se po kroku neotvírá znovu (žádné probliknutí): obsah pod scénou se přepíše na místě. Po šestém kroku oslava.
        const MAT_FROM = 'Větvičky dává hlavně Kvíz dne, mech a vlnu hotová péče, vlnu i Soví les a strážce hnízda. Kousek přinese každá další hra, Karetní duel i Dobývání.';
        const calm = () => Boolean(deps.reducedMotion && deps.reducedMotion());
        // Obrázek kroku n ve scéně: rámeček 1080 × 1912 jako pozadí, poloha hnízda v procentech rámečku (src/input.css .hn-bld-at-<místo>)
        const stageImg = (site, n, cls = '') => `<img src="${esc(Nest.stageArt(site, n))}" alt="" draggable="false" data-build-art="${n}" class="hn-bld-art hn-bld-at-${site}${cls} absolute">`;
        const buildScene = (b) => {
            const tod = timeOfDay(pragueHour());
            return `<div data-build-scene data-build-tod="${tod}" role="img" aria-label="${esc(`${b.info.place}: postavené kroky ${b.stage} z ${Nest.STAGE_COUNT}`)}" class="hn-bld-scene relative w-full shrink-0 overflow-hidden rounded-2xl">
                <div data-build-frame class="hn-bld-frame absolute left-0 w-full">
                    ${img(Nest.emptyArt(b.site), 'absolute inset-0 h-full w-full')}
                    <span data-build-target aria-hidden="true" class="hn-bld-at-${b.site} pointer-events-none absolute"></span>
                    ${b.stage ? stageImg(b.site, b.stage) : ''}
                </div>
                <span aria-hidden="true" class="hn-bld-tod hn-bld-tod-${tod} pointer-events-none absolute inset-0"></span>
                <span aria-hidden="true" class="hn-plaque absolute left-2 top-2 rounded-lg px-2 py-1 text-[11.5px] font-black">${esc(b.info.place)}</span>
            </div>`;
        };
        // Vše pod scénou (přepisuje se po každém kroku na místě)
        const buildPanel = (b) => {
            const next = b.stage + 1;
            const step = (st) => `<li data-build-step="${st.n}" title="${esc(`${st.n}. ${st.name}`)}" class="hn-panel hn-bld-step${st.done ? ' hn-step-done' : st.n === next ? ' hn-step-now' : ''} flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-0.5 pb-0.5 pt-1">
                    <img src="${esc(Nest.stageArt(b.site, st.n))}" alt="" draggable="false" class="hn-bld-thumb${st.done || st.n === next ? '' : ' hn-bld-later'} h-7 w-full object-contain">
                    <span aria-hidden="true" class="flex h-4 min-w-[1rem] items-center justify-center rounded-full px-0.5 ${st.done ? 'hn-step-ok' : 'hn-disc'} text-[10.5px] font-black tabular-nums">${st.done ? '<i data-lucide="check" class="h-3 w-3"></i>' : st.n}</span>
                    <span class="sr-only">${esc(`${st.n}. ${st.name}${st.done ? ', hotovo' : st.n === next ? ', teď na řadě' : ''}`)}</span>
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
            // Postup ukazují kroky s obrázky; procenta (podíl materiálu jako na cedulce Stavba) jen v nadpisu
            return `<p class="hn-ink px-0.5 text-[13.5px] font-black leading-tight">${esc(b.info.name)} · hotovo ${b.pct} %</p>
                <ol aria-label="Kroky stavby" class="grid grid-cols-6 gap-1">${b.stages.map(step).join('')}</ol>
                <p data-build-text class="hn-ink-2 px-0.5 text-[11.5px] font-semibold leading-snug"><b class="hn-ink">${next}. krok · ${esc(b.current.name)}.</b> ${esc(b.current.text)}</p>
                <div class="grid ${mats.length === 1 ? 'grid-cols-1' : mats.length === 2 ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5">${mats.join('')}</div>
                <p data-build-day class="hn-ink-2 px-0.5 text-[11px] font-semibold leading-snug">Z her dnes ${b.day.got} z ${b.day.cap} kusů${b.day.duel ? `, z duelu ${b.day.duel} ze ${b.day.duelCap}` : ''}${b.day.conquest ? `, z Dobývání ${b.day.conquest} z ${b.day.conquestCap}` : ''}. ${esc(MAT_FROM)}</p>
                <button type="button" data-build-go ${b.can ? '' : 'disabled'} class="${BTN} w-full">${b.can ? `<i data-lucide="hammer" class="h-4 w-4"></i>Postavit: ${esc(b.current.name)}` : esc(`Ještě chybí ${lack.join(', ')}`)}</button>`;
        };
        const buildHtml = (state) => {
            const b = Nest.buildInfo(state, today());
            if (!b.site) return `<div data-build-done class="flex flex-col gap-2"><p class="hn-panel hn-ink-2 rounded-2xl px-3 py-3 text-[13px] font-semibold leading-snug">Všechna hnízda stojí: v dubu, v lípě u potoka i ve skalním výklenku. V každém může růst jeden tvor.</p></div>`;
            return `<div data-build data-build-site="${b.site}" data-build-stage="${b.stage}" class="relative flex flex-col gap-1.5">
                ${ctx.buildTabs ? ctx.buildTabs(state, 'strom') : ''}
                ${buildScene(b)}
                <div data-build-panel class="flex flex-col gap-1.5">${buildPanel(b)}</div>
                <div data-build-fx aria-hidden="true" class="pointer-events-none absolute inset-0 z-10"></div>
            </div>`;
        };
        const fromHtml = (doc, html) => { const box = doc.createElement('div'); box.innerHTML = html.trim(); return box.firstElementChild; };
        const boxOf = (el, base) => { const r = el.getBoundingClientRect(); return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height }; };
        const playAll = (list) => Promise.all(list.filter(Boolean).map(a => a.finished.catch(() => {})));
        // Animace postaveného kroku: kousky materiálu (2 od každého druhu z ceny kroku) obloukem z dlaždic do hnízda, pak prolnutí
        // na nový obrázek s usazením a jiskřičky. Vrací slib, který se splní po doběhnutí (při „omezit pohyb“ jen krátké prolnutí).
        const BUILD_FLY = 620;
        const BUILD_GAP = 110;
        const BUILD_SETTLE = 560;
        // Stejnou animaci má i Stavba domova (nest-domov-stavba-ui.js): html = nový obrázek, old = selektor předchozího, mats = druhy
        // materiálu, still = nový obrázek se jen prolne (vybarvená část scény se nesmí posunout proti náčrtu pod ní)
        const flyIn = (box, { html, old: oldSel, mats, still = false }) => {
            const frame = box.querySelector('[data-build-frame]');
            const old = frame.querySelector(oldSel);
            const doc = box.ownerDocument;
            const fresh = fromHtml(doc, html);
            frame.appendChild(fresh);
            const finish = () => { if (old && old.isConnected) old.remove(); };
            if (calm() || !fresh.animate) {
                const fade = fresh.animate ? fresh.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out', fill: 'backwards' }) : null;
                const out = old && old.animate ? old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }) : null;
                return playAll([fade, out]).then(finish);
            }
            const fx = box.querySelector('[data-build-fx]');
            const base = box.getBoundingClientRect();
            const target = boxOf(box.querySelector('[data-build-target]'), base);
            const tx = target.x + target.w / 2;
            const ty = target.y + target.h * 0.62;
            const anims = [];
            const pieces = mats.flatMap(m => [m, m]);
            pieces.forEach((m, i) => {
                const tile = box.querySelector(`[data-build-mat="${m}"] img`);
                if (!tile) return;
                const from = boxOf(tile, base);
                const piece = fromHtml(doc, `<img src="${esc(Nest.itemArt(m))}" alt="" draggable="false" class="hn-bld-fly absolute">`);
                const size = Math.min(from.w, 34);
                const sx = from.x + from.w / 2 + (i % 2 ? 5 : -5);
                const sy = from.y + from.h / 2;
                piece.style.setProperty('left', `${(sx - size / 2).toFixed(1)}px`);
                piece.style.setProperty('top', `${(sy - size / 2).toFixed(1)}px`);
                piece.style.setProperty('width', `${size.toFixed(1)}px`);
                piece.style.setProperty('height', `${size.toFixed(1)}px`);
                fx.appendChild(piece);
                // Oblouk (kvadratická Bézierova křivka): vrchol nad spojnicí, každý kousek dopadne trochu jinam do hnízda
                const ex = tx + ((i % 3) - 1) * target.w * 0.12 - sx;
                const ey = ty + ((i % 2) ? -1 : 1) * target.h * 0.08 - sy;
                const cx = ex * 0.45 + (i % 2 ? 18 : -18);
                const cy = Math.min(ey, 0) - 46 - (i % 3) * 10;
                const spin = (i % 2 ? 1 : -1) * (40 + i * 12);
                const frames = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1].map(t => {
                    const x = 2 * (1 - t) * t * cx + t * t * ex;
                    const y = 2 * (1 - t) * t * cy + t * t * ey;
                    return { transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(spin * t).toFixed(1)}deg) scale(${(1 - 0.5 * t).toFixed(3)})`, opacity: t === 0 ? 0 : t >= 0.88 ? (t === 1 ? 0 : 0.9) : 1, offset: t };
                });
                anims.push(piece.animate(frames, { duration: BUILD_FLY, delay: i * BUILD_GAP, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'both' }));
            });
            const t0 = Math.max(0, (pieces.length - 1) * BUILD_GAP + BUILD_FLY * 0.75);
            anims.push(fresh.animate(still ? [{ opacity: 0 }, { opacity: 1 }] : [
                { opacity: 0, transform: 'translateY(-4%) scale(0.96)' },
                { opacity: 1, transform: 'translateY(1.5%) scale(1.025)', offset: 0.55 },
                { opacity: 1, transform: 'translateY(-0.5%) scale(0.995)', offset: 0.8 },
                { opacity: 1, transform: 'none' }
            ], { duration: BUILD_SETTLE, delay: t0, easing: 'ease-out', fill: 'backwards' }));
            if (old && !still) anims.push(old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: BUILD_SETTLE * 0.7, delay: t0, easing: 'ease-in', fill: 'forwards' }));
            // Jiskřičky kolem hnízda při usazení
            [[-0.42, -0.2], [0.4, -0.3], [-0.2, -0.55], [0.18, -0.62], [0.47, 0.05], [-0.48, 0.08]].forEach(([dx, dy], i) => {
                const spark = fromHtml(doc, '<span class="hn-bld-burst absolute">✦</span>');
                spark.style.setProperty('left', `${(tx + dx * target.w).toFixed(1)}px`);
                spark.style.setProperty('top', `${(ty + dy * target.h).toFixed(1)}px`);
                fx.appendChild(spark);
                anims.push(spark.animate([
                    { opacity: 0, transform: 'translate(-50%, -50%) scale(0.3)' },
                    { opacity: 1, transform: 'translate(-50%, -50%) scale(1.25)', offset: 0.35 },
                    { opacity: 0, transform: 'translate(-50%, -90%) scale(0.7)' }
                ], { duration: 560, delay: t0 + 80 + i * 45, easing: 'ease-out', fill: 'both' }));
            });
            return playAll(anims).then(() => { fx.replaceChildren(); finish(); });
        };
        const animateStep = (box, site, n, need) => flyIn(box, { html: stageImg(site, n), old: '[data-build-art]', mats: Nest.MATERIALS.filter(m => need[m]) });
        const openBuild = () => {
            let busy = false;
            const overlay = dialog('Stavba hnízda', buildHtml(load()), (event) => {
                const tab = event.target.closest('[data-build-tab]');
                if (tab) { if (!busy && tab.dataset.buildTab !== 'strom') ctx.openHome(tab.dataset.buildTab); return; }
                const go = event.target.closest('[data-build-go]');
                if (!go || busy) return;
                const box = overlay && overlay.querySelector('[data-build]');
                const result = Nest.buildStage(load(), today(), now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                const site = result.site;
                const n = Nest.stagesDone(result.state, site);
                const need = (Nest.STAGES[site][n - 1] || {}).need || {};
                save(result.state);
                sound('hnizdo-stavba');
                if (!box) { if (result.done) celebrateBuild(site); return; }
                busy = true;
                go.disabled = true;
                go.setAttribute('aria-busy', 'true');
                box.dataset.buildBusy = '1';
                animateStep(box, site, n, need).then(() => {
                    busy = false;
                    delete box.dataset.buildBusy;
                    // Oslava hotového hnízda i tehdy, když hráč okno během animace zavřel
                    if (result.done) { celebrateBuild(site); return; }
                    if (!box.isConnected) { render(); return; }
                    const b = Nest.buildInfo(load(), today());
                    if (b.site !== site) { celebrateBuild(site); return; }
                    box.dataset.buildStage = String(b.stage);
                    const scene = box.querySelector('[data-build-scene]');
                    if (scene) scene.setAttribute('aria-label', `${b.info.place}: postavené kroky ${b.stage} z ${Nest.STAGE_COUNT}`);
                    const panel = box.querySelector('[data-build-panel]');
                    panel.innerHTML = buildPanel(b);
                    panel.querySelectorAll('[data-progress]').forEach(bar => { bar.style.setProperty('width', `${bar.dataset.progress}%`); });
                    deps.renderIcons(panel);
                    render();
                });
            });
        };
        // Oslava dokončeného hnízda: obrázek nového místa, krátké pravidlo (jeden tvor v každém hnízdě) a cesta do něj
        const celebrateBuild = (site) => {
            const state = load();
            const info = Nest.SITE_INFO[site];
            const tod = timeOfDay(pragueHour());
            const eggs = [...Nest.stored(state), ...Nest.waiting(state)].filter(id => Nest.kindFor(state.c[id]) === 'nest').length;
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
            sound('hnizdo-rust');
        };
        return { flyIn, openBuild, openDecor, openPhoto };
    };
    return { create };
});
