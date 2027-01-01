// Hnízdo: Soví les, část ovladače nest-ui.js (docs/SOVICKA.md oddíly 14 a 17). Voliéra s větvemi po stránkách a jejich
// posun, živé chování sov v lese i v hnízdě (rozhlížení, poskoky, rytmus), poslání dospělé do lesa, stěhování na jinou větev
// (klepnutím i přetažením, Pointer Events) a vypuštění do divočiny. Logika je v nest.js.
// createController v nest-ui.js volá create(ctx) na místě, kde dřív byl kód poslání do lesa (pořadí posluchačů zůstává):
// ctx dává pomocníky a kroky ovladače, sdílený stav ovladače se čte i zapisuje přes ctx. Žádné inline styly (CSP), rozměry
// přes style.setProperty.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestLesUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    // Oddíl 47: nález hravých sov (obrázek věci nad sovou, tlačítko Nález, věta pod voliérou; nest-strazce-ui.js)
    const StrazceUi = typeof module === 'object' && module.exports ? require('./nest-strazce-ui.js') : root.MudrlantNestStrazceUi;
    // Vypuštění parťáka nebo strážce: co tím hráč ztratí (oddíl 105); jiného si vybere, jen když v lese někdo další je
    const rolesLost = (Nest, state, id) => {
        const roles = [Nest.partnerId(state) === id ? 'parťáka, který radí v otázkách' : '', Nest.guardianId(state) === id ? 'strážce hnízda' : ''].filter(Boolean);
        if (!roles.length) return '';
        const more = Nest.forest(state).some(other => other !== id && Nest.isAdult(state.c[other]));
        return `Přijdeš tím o ${roles.length > 1 ? 'parťáka i strážce hnízda' : roles[0]}.${more ? ' Vybrat si pak můžeš jiného.' : ''}`;
    };
    const create = (ctx) => {
        const {
            ART, BTN, BTN_DANGER, BTN_SOFT, calm, CHIP, christmas, current, decorHtml, deps, dialog, esc, featherChip, fem, flap, forestSceneHtml, H1,
            hlasy, img, isHome, kad, LES_EXT, lesBg, lesExt, lesLight, liveOwlCut, owlCut, load, Nest, now, nowMs, plural, pragueHour, prepWings, root,
            ROOT, save, shadow, Skills, sound, SUB, thumb, timeOfDay, today, traitAttr, openProfile, render, switchTo, travel
        } = ctx;
        // ----- Soví les -----
        // Bidýlka v obrázku sovi-les (9 : 16, výřez 9 : 14 uprostřed): x a y spodku sovy v procentech
        const Kraje = Nest.Kraje;
        // Tlačítka na obraze v jednom sloupci či řádku (poloha je na obalu)
        const SCENE_IN = 'hn-plaque flex min-h-[2.75rem] items-center gap-1 rounded-xl pl-1 pr-2.5 text-[12.5px] font-black';
        const PERCHES = [[33, 18], [69, 28.5], [32, 37.5], [71, 49], [29, 60.5], [71, 70]];
        const forestHtml = () => {
            const state = current();
            const t = today();
            const forestTod = timeOfDay(pragueHour());
            const kraj = ctx.kraj;
            const les = kraj === 'les';
            const land = Kraje.KRAJE[kraj];
            const per = Kraje.perPage(kraj);
            const adults = Nest.forest(state, kraj);
            // V lese jsou i super vzácní tvorové: texty o „obyvatelích“ místo o sovách
            const mixed = adults.some(id => Nest.isCreatureSp(state.c[id].sp));
            if (ctx.forestMove && !(state.c[ctx.forestMove] && state.c[ctx.forestMove].w === 'forest')) ctx.forestMove = '';
            if (ctx.forestMove && Nest.krajOf(state.c[ctx.forestMove].sp) !== kraj) ctx.forestMove = '';
            // Větve: každá sova má svou (Nest.forestSlots); při stěhování je navíc jedna prázdná stránka, kdyby byly všechny plné
            const slots = Nest.forestSlots(state, kraj);
            const pages = Nest.forestPages(state, kraj) + (ctx.forestMove ? 1 : 0);
            ctx.forestPage = Math.min(ctx.forestPage, pages - 1);
            const found = Nest.forestFind(state, t);
            const find = found && adults.includes(found.id) ? found : null;
            // Mimo les má každé místo svou výšku a druh (nest-kraje.js); kdo stojí blíž, je v obraze před těmi vzadu
            const spots = les ? PERCHES.map(([x, y], index) => ({ x, y, index })) : land.spots.map((sp, index) => ({ x: sp.x * 100, y: sp.y * 100, index })).sort((a, b) => a.y - b.y);
            const owls = spots.map(({ x, y, index }) => {
                const slot = ctx.forestPage * per + index;
                const id = slots[slot];
                // Volná větev: při stěhování se na ní ukáže kroužek, kam sovu posadit
                if (!id) return ctx.forestMove && (les || Kraje.fits(kraj, slot, state.c[ctx.forestMove].sp)) ? `<button type="button" data-action="nest-perch" data-slot="${slot}" data-free-perch="${index}" data-x="${x}" data-y="${y}" aria-label="Posadit sem (${les ? 'větev' : 'místo'} ${index + 1})" class="hn-free-perch absolute"><span class="hn-free-ring absolute" aria-hidden="true"></span></button>` : '';
                const c = state.c[id];
                const at = les ? null : Kraje.boxAt(kraj, slot, c.sp);
                const swims = Boolean(at) && at.water < 1;
                const tank = les && kad.needs(Nest.lookOf(c));
                const gift = Nest.giftReady(state, id, t);
                const pers = Nest.personality(c, id);
                const moving = ctx.forestMove === id;
                // Sovy dýchají, mrkají, rozhlížejí se, protřepávají a občas poskočí na místě, každá po svém (forestLife; létání ne).
                // Kdo dýchá pod vodou, stojí v kádi s vodou (nest-kad-ui.js)
                return `
                    <button type="button" data-action="nest-owl" data-id="${esc(id)}" data-perch="${index}" data-slot="${slot}" data-pers="${pers ? pers.id : ''}"${traitAttr({ skills: Nest.skillsView(state, id, t) })} aria-label="${esc(ctx.forestMove ? (moving ? `${c.name || 'Sova'}: vyber pro ${fem(c, 'ni', 'něj')} jiné místo` : `Vyměnit místo s ${c.name || 'sovou'}`) : `${c.name || 'Sova'}${gift ? ', má pro tebe dárek' : ''}. Klepni a pohlaď ${fem(c, 'ji', 'ho')}`)}" class="hn-perch hn-at${index}${tank ? ' hn-ma-kad' : ''}${les ? '' : ' hn-kraj-perch'}${moving ? ' hn-moving' : ''}${ctx.forestMove && !moving ? ' hn-swap' : ''} absolute" data-x="${x}" data-y="${y}"${at ? ` data-size="${at.size.toFixed(4)}" data-water="${at.water.toFixed(3)}"` : ''}>
                        ${swims ? '' : shadow()}
                        ${swims ? `<span class="hn-odraz absolute inset-x-0" aria-hidden="true">${owlCut(Nest.lookOf(c), 5, img(Nest.owlArt(Nest.lookOf(c), 5), 'absolute inset-0 h-full w-full object-contain'))}</span><span class="hn-hladina absolute" aria-hidden="true"></span><span class="hn-plave relative block h-full w-full">` : ''}${(les ? kad.wrap : (look, inner) => inner)(Nest.lookOf(c), `<span class="hn-breathe relative block h-full w-full">
                            <span class="hn-fo-look relative block h-full w-full">
                                <span class="hn-fo-body relative block h-full w-full">
                                    <span class="hn-pet relative block h-full w-full">
                                        ${liveOwlCut(Nest.lookOf(c), 5, `
                                            ${img(Nest.owlArt(Nest.lookOf(c), 5), 'absolute inset-0 h-full w-full object-contain')}
                                            ${img(Nest.owlArt(Nest.lookOf(c), 5, 'zavrene'), 'hn-fo-blink absolute inset-0 h-full w-full object-contain')}
                                            ${img(Nest.owlArt(Nest.lookOf(c), 5, 'stastne'), 'hn-happy absolute inset-0 h-full w-full object-contain opacity-0')}`)}
                                    </span>
                                </span>
                            </span>
                        </span>`)}${swims ? '</span>' : ''}
                        ${gift ? `<span class="hn-gift ${x < 50 ? 'hn-gift-r' : 'hn-gift-l'} pointer-events-none absolute">${img(`${ART}/darek-od-sovy.webp`, 'h-7 w-7 object-contain drop-shadow')}</span>` : ''}
                        ${StrazceUi.findBadge(find, id, img)}
                    </button>`;
            }).join('');
            // Jednou po přestěhování: v lese zůstaly jen sovy a lesní tvorové, dokud hráč poprvé neotevře krajinu
            const away = Nest.krajList(state).length > 1;
            const moved = les && away && !Nest.hintSeen(state, 'krajina');
            const pick = ctx.forestPick && state.c[ctx.forestPick] && state.c[ctx.forestPick].w === 'forest' ? ctx.forestPick : '';
            const moveBar = ctx.forestMove ? `
                    <div data-perch-bar class="hn-panel flex shrink-0 flex-col gap-1.5 rounded-2xl px-2.5 py-1.5">
                        <div class="flex min-w-0 items-center gap-2">${thumb(state.c[ctx.forestMove], 'h-10 w-10 shrink-0', 'stastne')}
                        <span class="min-w-0 flex-1"><span class="hn-ink block break-words text-[14px] font-black leading-tight">Kam posadit ${esc(state.c[ctx.forestMove].name || 'tvora')}?</span>
                        <span class="hn-ink-2 block text-[11.5px] font-semibold leading-tight">Klepni na ${les ? 'volnou větev' : 'volné místo'}, nebo na tvora, se kterým si má vyměnit místo. ${les ? 'Další větve jsou' : 'Další místa jsou'} na dalších stránkách.</span></span></div>
                        <button type="button" data-action="nest-perch-cancel" class="${BTN_SOFT} w-full">Hotovo</button>
                    </div>` : '';
            const card = moveBar || (pick ? (() => {
                const v = Nest.creatureView(state, pick, t);
                const gift = Nest.giftReady(state, pick, t);
                // Oddíl 26: dospělý se venku může jednou denně učit: tlačítko je tu, jen když to dnes ještě jde
                const canLearn = Nest.wisdomReady(state, pick, t);
                // Jméno, druh a povaha mají celou šířku, tlačítka jsou pod nimi v jednom řádku (slovo se nikdy neláme uprostřed;
                // break-words jen jako poslední záchrana u extrémně dlouhého jména)
                const buttons = [
                    gift ? `<button type="button" data-action="nest-gift" data-id="${esc(pick)}" class="${BTN} min-w-0 flex-1">${img(`${ART}/darek-od-sovy.webp`, 'h-6 w-6 object-contain')}Dárek</button>` : '',
                    StrazceUi.findButton(find, pick, img, gift ? BTN_SOFT : BTN),
                    canLearn ? `<button type="button" data-action="nest-learn" data-forest-learn data-id="${esc(pick)}" class="${gift || (find && find.id === pick) ? BTN_SOFT : BTN} min-w-0 flex-1 !px-2.5"><i data-lucide="graduation-cap" class="h-4 w-4"></i>Učit se</button>` : '',
                    // Speciální tvor a host jdou domů do domova (oddíl 72, Nest.homeFor)
                    Nest.canBringHome(state, pick) && Nest.isDomov(Nest.homeFor(state, pick))
                        ? `<button type="button" data-action="nest-bring" data-id="${esc(pick)}" aria-label="Vzít ${esc(v.name)} ${esc(Nest.SITE_INFO[Nest.homeFor(state, pick)].to)}" class="${BTN_SOFT} min-w-0 flex-1 !px-2.5"><i data-lucide="house" class="h-4 w-4"></i>Domů</button>`
                        : Nest.canBringHome(state, pick) ? (Nest.placeOf(v.c) === 'krmitko'
                        ? `<button type="button" data-action="nest-bring" data-id="${esc(pick)}" aria-label="Vzít ${esc(v.name)} do Vánočního krmítka" class="${BTN_SOFT} min-w-0 flex-1 !px-2.5"><i data-lucide="bell" class="h-4 w-4"></i>Do krmítka</button>`
                        : `<button type="button" data-action="nest-bring" data-id="${esc(pick)}" aria-label="Vzít ${esc(v.name)} do hnízda" class="${BTN_SOFT} min-w-0 flex-1 !px-2.5">${img(`${ART}/ikona-hnizdo.webp`, 'h-6 w-6 -my-1 object-contain')}Do hnízda</button>`) : ''
                ].filter(Boolean);
                return `
                    <div data-forest-card class="hn-panel flex shrink-0 flex-col gap-1.5 rounded-2xl px-2.5 py-1.5">
                        <button type="button" data-action="nest-owl-info" data-id="${esc(pick)}" aria-label="O sově ${esc(v.name)}${canLearn ? ', může se učit' : ''}" class="flex min-h-[2.75rem] w-full min-w-0 items-center gap-2 rounded-xl text-left active:scale-[0.98]">
                        ${thumb(v.c, 'h-10 w-10 shrink-0', 'stastne')}
                        <span class="min-w-0 flex-1"><span data-forest-name class="hn-ink block break-words text-[14px] font-black leading-tight">${esc(v.name)} <span class="hn-ink-2 font-bold">· ${esc(v.species ? v.species.short : 'Sova')}</span>${ctx.par ? ctx.par.badge(state, pick) : ''} ${Skills.wisdomBadge(v.skills && v.skills.wisdom)}</span>
                        <span class="hn-ink-2 block text-[11.5px] font-semibold leading-tight">${v.personality ? `${esc(v.personality.name)}: ${esc(v.personality.text.toLowerCase())}` : esc(v.species ? v.species.fact : '')}</span></span>
                        <i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i>
                        </button>
                        ${buttons.length ? `<div data-forest-actions class="flex flex-wrap gap-1.5">${buttons.join('')}</div>` : ''}
                    </div>`;
            })() : `${find ? StrazceUi.findHint(state, find) : moved ? `<p data-krajina-news class="hn-ink-2 shrink-0 px-1 text-center text-[12.5px] font-semibold leading-snug">Někteří tvorové se přestěhovali jinam. Klepni na Do krajiny a uvidíš kam.</p>` : `<p data-forest-hint class="hn-ink-2 shrink-0 px-1 text-center text-[12.5px] font-semibold leading-snug">${esc(adults.length ? 'Klepni na tvora a pohlaď ho. Občas ti přinese dárek.' : 'Dospělou sovu sem pošleš z hnízda. Nic nepotřebuje a nikdy neodletí.')}</p>`}${ctx.obyvatele.barHtml(state)}`);
            return `
                <div id="nest-forest" data-nest-screen="forest" ${ctx.forestMove ? 'data-perch-move' : ''} class="fade-in ${ROOT}">
                    <div class="flex shrink-0 items-center gap-2">
                        <div class="min-w-0 flex-1"><h1 class="${H1}">${esc(land.name)}</h1>
                        <p class="${SUB}">${!adults.length ? 'Domov dospělých sov' : mixed ? plural(adults.length, 'obyvatel', 'obyvatelé', 'obyvatel') : plural(adults.length, 'sova', 'sovy', 'sov')}</p></div>
                        ${featherChip(state)}
                    </div>
                    <div data-forest-wrap class="relative flex min-h-[10rem] flex-1 items-center justify-center overflow-hidden rounded-[1.4rem] bg-slate-900">
                        <div data-forest-ext aria-hidden="true" class="pointer-events-none absolute left-0 top-0 h-0 w-0">${img(les ? lesExt(forestTod) : `${ART}/krajina/krajina-${forestTod}.webp`, 'h-full w-full')}</div>
                        <div data-forest-box data-kraj="${kraj}" data-light="${les ? lesLight(forestTod) : forestTod}" class="${les ? 'relative h-full overflow-hidden' : 'absolute'}">
                            ${img(les ? lesBg(forestTod) : `${ART}/krajina/${kraj}-${forestTod}.webp`, `absolute inset-0 h-full w-full ${les ? 'object-cover' : ''}`)}
                            ${les ? forestSceneHtml(forestTod) : ''}
                            ${les && christmas() ? decorHtml('les') : ''}
                            ${owls}
                            ${ctx.par ? ctx.par.hearts(state, ctx.forestPage, kraj) : ''}
                            <span data-nest-fx aria-hidden="true" class="pointer-events-none absolute inset-0"></span>
                        </div>
                        <div class="absolute bottom-2 left-2 z-10 flex ${pages > 1 ? 'flex-col' : ''} items-start gap-1.5">
                            ${!les || ctx.krajina.open(state) ? `<button type="button" data-action="nest-land-open" aria-label="Do krajiny: všechna místa z dálky" class="${SCENE_IN}"><i data-lucide="mountain" class="ml-1.5 h-4 w-4"></i>Do krajiny</button>` : ''}
                            ${les ? `<button type="button" data-action="nest-home" aria-label="Zpět do Hnízda" class="${SCENE_IN}"><i data-lucide="bird" class="ml-1.5 h-4 w-4"></i>Hnízdo</button>` : ''}
                        </div>
                        ${pages > 1 ? `<div class="hn-plaque absolute bottom-2 right-2 flex items-center gap-1 rounded-xl">
                            <button type="button" data-action="nest-forest-page" data-dir="-1" ${ctx.forestPage === 0 ? 'disabled' : ''} aria-label="Předchozí ${les ? 'větve' : 'místa'}" class="flex h-11 w-11 items-center justify-center disabled:opacity-40"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
                            <span class="text-[12px] font-black tabular-nums">${ctx.forestPage + 1}/${pages}</span>
                            <button type="button" data-action="nest-forest-page" data-dir="1" ${ctx.forestPage >= pages - 1 ? 'disabled' : ''} aria-label="Další ${les ? 'větve' : 'místa'}" class="flex h-11 w-11 items-center justify-center disabled:opacity-40"><i data-lucide="chevron-right" class="h-5 w-5"></i></button></div>` : ''}
                    </div>
                    ${card}
                </div>`;
        };
        // Místo mimo les: obraz vyplní plochu, jen když by se do ní nevešli všichni tvorové, zmenší se a kolem něj je vidět krajina,
        // ve které leží (data-forest-ext). Dole je místo pro tlačítka. Tvor stojí nohama přesně na svém bodě (Kraje.boxAt)
        const fitKraj = (wrap, box) => {
            const { width: W, height: H } = wrap.getBoundingClientRect();
            const kraj = box.dataset.kraj;
            const [x0, top0, x1, y1] = Kraje.viewOf(kraj);
            const y0 = top0 - 0.02; // ať se hlava nejvýš stojícího tvora nedotýká rámu
            const free = Math.max(120, H - 56);
            const iw = Math.min(Math.max(W, H * 9 / 16), W / (x1 - x0), free / ((y1 - y0) * 16 / 9));
            const ih = iw * 16 / 9;
            const seat = (size, room, mid) => { const v = mid; return size >= room ? Math.min(0, Math.max(room - size, v)) : v; };
            const left = seat(iw, W, W / 2 - (x0 + x1) / 2 * iw);
            const top = seat(ih, H, free / 2 - (y0 + y1) / 2 * ih);
            for (const [name, v] of [['width', iw], ['height', ih], ['left', left], ['top', top]]) box.style[name] = `${v.toFixed(2)}px`;
            const put = (el, size, x, y) => { el.style.width = `${size}px`; el.style.height = `${size}px`; el.style.left = `${x * iw - size / 2}px`; el.style.top = `${y * ih - size * Kraje.NOHY}px`; };
            box.querySelectorAll('[data-perch]').forEach(el => { put(el, Number(el.dataset.size) * iw, Number(el.dataset.x) / 100, Number(el.dataset.y) / 100); el.style.setProperty('--hn-voda', `${Number(el.dataset.water) * 100}%`); });
            box.querySelectorAll('[data-free-perch]').forEach(el => put(el, Math.max(48, Kraje.KRAJE[kraj].spots[Number(el.dataset.freePerch)].m * iw * 1.3), Number(el.dataset.x) / 100, Number(el.dataset.y) / 100));
            box.querySelectorAll('[data-pair-heart]').forEach(el => {
                const [a, b] = Kraje.KRAJE[kraj].spots.slice(Number(el.dataset.pairHeart) * 2);
                el.style.left = `${(a.x + b.x) / 2 * iw}px`;
                el.style.top = `${((a.y + b.y) / 2) * ih - (a.m + b.m) / 2 * iw * 0.75}px`;
            });
            const [ax, ay, aw] = Kraje.KRAJE[kraj].at;
            const k = iw / aw;
            const ext = wrap.querySelector('[data-forest-ext]');
            if (ext) for (const [name, v] of [['width', k], ['height', k * 16 / 9], ['left', left - ax * k], ['top', top - ay * k * 16 / 9]]) ext.style[name] = `${v.toFixed(2)}px`;
        };
        // Voliéra drží poměr stran obrázku (9 : 14), ať sovy sedí na bidýlkách; velikost spočítá prohlížeč z volného místa
        const fitForest = () => {
            const wrap = deps.appContent.querySelector('[data-forest-wrap]');
            const box = deps.appContent.querySelector('[data-forest-box]');
            if (!wrap || !box) return;
            if (box.dataset.kraj !== 'les') { fitKraj(wrap, box); return; }
            const rect = wrap.getBoundingClientRect();
            const width = Math.min(rect.width, rect.height * 9 / 14);
            box.style.width = `${Math.floor(width)}px`;
            box.style.height = `${Math.floor(width * 14 / 9)}px`;
            box.querySelectorAll('[data-perch], [data-free-perch]').forEach(el => {
                const size = width * 0.27;
                el.style.width = `${size}px`;
                el.style.height = `${size}px`;
                el.style.left = `${Number(el.dataset.x) / 100 * width - size / 2}px`;
                el.style.top = `${Number(el.dataset.y) / 100 * width * 14 / 9 - size * 0.88}px`;
            });
            // Okolí voliéry (místo prázdných pruhů): dokreslený les leží tak, že jeho původní obrázek je přesně pod obrázkem voliéry
            // (object-cover: na šířku voliéry, svisle uprostřed), takže les plynule pokračuje do stran i nahoru a dolů. Poloha se počítá
            // od středu plochy jako u voliéry (ta je v ní vycentrovaná), takže sedí, i kdyby se plocha později trochu změnila.
            const ext = wrap.querySelector('[data-forest-ext]');
            if (ext) {
                const base = wrap.getBoundingClientRect();
                const at = box.getBoundingClientRect();
                const k = Math.max(at.width / LES_EXT.ow, at.height / LES_EXT.oh);
                const cx = at.left + at.width / 2 - (base.left + base.width / 2);
                const cy = at.top + at.height / 2 - (base.top + base.height / 2);
                ext.style.width = `${LES_EXT.w * k}px`;
                ext.style.height = `${LES_EXT.h * k}px`;
                ext.style.left = `calc(50% + ${(cx - LES_EXT.ow * k / 2 - LES_EXT.x * k).toFixed(3)}px)`;
                ext.style.top = `calc(50% + ${(cy - LES_EXT.oh * k / 2 - LES_EXT.y * k).toFixed(3)}px)`;
            }
        };
        // Okolí voliéry se přednačte už v Hnízdě, ať je po přechodu do lesa hned celé
        const warmForestExt = () => {
            if (typeof Image === 'undefined') return;
            const image = new Image();
            image.decoding = 'async';
            image.src = lesExt(timeOfDay(pragueHour()));
        };

        // Přepnutí stránky v Sovím lese (i při stěhování): posune se celý obraz voliéry jako pohled k vedlejším stromům – pozadí,
        // dokreslené okolí ([data-forest-ext]), lucerny, ozdoby, větve i sovy odjedou jako jeden celek do strany a nová stránka (týž les)
        // přijede z druhé (PAGE_MS, měkký rozjezd i dojezd). Obrazovka se vykreslí jednou s novou stránkou (rozměry se nemění, kartička
        // sovy i ovládání zůstanou na místě); stará stránka je jen kopie obrazu (.hn-page-old, bez odkazů).
        // Obě stránky jsou jeden pás: stará zabírá přesně šířku plochy (okolí přesahující do strany se ořízne, jinak by kus starého lesa
        // překryl okraj nové stránky a po dojezdu zůstal u kraje jako svislý pruh) a na náběžné hraně má úzký pruh (PAGE_SEAM), ve kterém
        // se plynule prolne do okolí nové stránky pod ní. Obě se posunou o šířku plochy + pruh stejnou rychlostí, takže se nikdy
        // nerozestoupí ani nepřekryjí jinak než v pruhu a pruh na začátku i na konci leží celý mimo plochu (nic neposkočí, po dojezdu
        // nezůstane ani kousek). Jen transform; další klepnutí předchozí posun hned dokončí, při „omezit pohyb“ se stránka vymění hned.
        const PAGE_MS = 540;
        const PAGE_SEAM = 28; // px, pruh prolnutí na spoji stránek
        let pageSlide = null; // dokončení běžícího posunu
        const finishPage = () => { if (pageSlide) pageSlide(); };
        const turnPage = (dir) => {
            finishPage();
            const wrap = deps.appContent.querySelector('[data-forest-wrap]');
            const motion = Boolean(wrap) && !calm() && typeof wrap.animate === 'function';
            const width = wrap ? wrap.getBoundingClientRect().width : 0;
            const boxWidth = wrap && wrap.querySelector(':scope > [data-forest-box]') ? wrap.querySelector(':scope > [data-forest-box]').getBoundingClientRect().width : 0;
            // Pruh prolnutí: úzký, a jen tak široký, aby pod ním ještě bylo okolí nové stránky (to přesahuje voliéru o její půlku)
            const seam = Math.max(0, Math.min(PAGE_SEAM, Math.round(width * 0.09), Math.floor(boxWidth - width / 2)));
            let shot = null;
            if (motion && width) {
                // shot = okno široké jako plocha + pruh (ořízne přesah okolí, na náběžné hraně maska do průhledna), inner = stará stránka
                shot = document.createElement('div');
                shot.className = 'hn-page-old pointer-events-none absolute inset-y-0 overflow-hidden';
                shot.setAttribute('aria-hidden', 'true');
                shot.style.width = `${width + seam}px`;
                shot.style.left = dir > 0 ? '0px' : `${-seam}px`;
                if (seam) {
                    const fade = `linear-gradient(${dir > 0 ? 90 : 270}deg, #000 calc(100% - ${seam}px), rgb(0 0 0 / 0.5) calc(100% - ${seam / 2}px), transparent)`;
                    shot.style.webkitMaskImage = fade;
                    shot.style.maskImage = fade;
                }
                const inner = document.createElement('div');
                inner.className = 'absolute inset-y-0 flex items-center justify-center';
                inner.style.width = `${width}px`;
                inner.style.left = dir > 0 ? '0px' : `${seam}px`;
                shot.appendChild(inner);
                for (const el of wrap.querySelectorAll(':scope > [data-forest-ext], :scope > [data-forest-box]')) {
                    const copy = el.cloneNode(true);
                    for (const node of [copy, ...copy.querySelectorAll('*')]) {
                        for (const name of ['id', 'data-action', 'data-perch', 'data-free-perch', 'data-id', 'data-slot', 'data-forest-box', 'data-forest-ext', 'data-nest-fx', 'data-owl-id']) node.removeAttribute(name);
                        if (node.tabIndex >= 0 && node.matches('button, a')) node.tabIndex = -1;
                    }
                    copy.querySelectorAll('.hn-picked, .hn-react').forEach(node => node.classList.remove('hn-picked', 'hn-react'));
                    inner.appendChild(copy);
                }
            }
            ctx.forestPage = Math.max(0, ctx.forestPage + dir);
            render();
            const next = deps.appContent.querySelector('[data-forest-box]');
            const nextWrap = deps.appContent.querySelector('[data-forest-wrap]');
            if (!shot || !next || !nextWrap) return;
            // Pořadí vrstev: nové okolí, stará stránka, nová voliéra (přijíždějící voliéra je navrchu, okolí pod odjíždějící stránkou)
            nextWrap.insertBefore(shot, next);
            const fresh = [nextWrap.querySelector(':scope > [data-forest-ext]'), next].filter(Boolean);
            const timing = { duration: PAGE_MS, easing: 'cubic-bezier(0.45, 0.05, 0.2, 1)' };
            const shift = dir * (width + seam);
            const anims = [
                shot.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-shift}px)` }], { ...timing, fill: 'forwards', id: 'hnPage-out' }),
                ...fresh.map(el => el.animate([{ transform: `translateX(${shift}px)` }, { transform: 'translateX(0)' }], { ...timing, fill: 'backwards', id: 'hnPage-in' }))
            ];
            next.dataset.pageSlide = dir > 0 ? 'next' : 'prev';
            let done = false;
            const end = () => {
                if (done) return;
                done = true;
                anims.forEach(a => { try { a.cancel(); } catch (e) { /* už doběhla */ } });
                shot.remove();
                delete next.dataset.pageSlide;
                if (pageSlide === end) pageSlide = null;
            };
            pageSlide = end;
            anims[anims.length - 1].onfinish = end;
        };

        // Život v Sovím lese: každá sova sama za sebe. Dech má jinou délku (3,2–4,6 s) a náhodný posun fáze; mrkání a drobné pohyby
        // (rozhlédnutí, naklonění hlavy, kývnutí, protřepání, poskok) plánuje každá sova zvlášť v náhodných intervalech a nikdy dvě
        // naráz (mezi začátky aspoň 420 ms). Pohyb se nevybírá dvakrát po sobě stejný. Při „omezit pohyb“ jen mrkání (prolnutí).
        const life = { timers: new Set(), last: 0 };
        const rhythm = new Map();
        const stopLife = () => { life.timers.forEach(id => clearTimeout(id)); life.timers.clear(); };
        const later = (fn, ms) => { const id = setTimeout(() => { life.timers.delete(id); fn(); }, ms); life.timers.add(id); };
        const rnd = (a, b) => a + Math.random() * (b - a);
        const deg = (v) => `${v.toFixed(1)}deg`;
        const IDLE = {
            // Mrknutí skokem (steps), ne prolnutím: při prolnutí by přes zavřené oči na chvilku prosvítalo otevřené oko (hlavně u světlých obličejů)
            blink: (o) => [[o.blink, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }].map(f => ({ ...f, easing: 'steps(1, end)' })), 180, 'linear']],
            blink2: (o) => [[o.blink, [0, 1, 1, 0, 0, 1, 1, 0].map((opacity, i) => ({ opacity, offset: [0, 0.12, 0.3, 0.42, 0.58, 0.7, 0.88, 1][i], easing: 'steps(1, end)' })), 520, 'linear']],
            lookL: (o) => [[o.look, [{ rotate: '0deg' }, { rotate: deg(-8 * o.k), offset: 0.22 }, { rotate: deg(-7 * o.k), offset: 0.72 }, { rotate: '0deg' }], rnd(1500, 2400), 'ease-in-out']],
            lookR: (o) => [[o.look, [{ rotate: '0deg' }, { rotate: deg(8 * o.k), offset: 0.22 }, { rotate: deg(7 * o.k), offset: 0.72 }, { rotate: '0deg' }], rnd(1500, 2400), 'ease-in-out']],
            around: (o) => [[o.look, [{ rotate: '0deg' }, { rotate: deg(-7 * o.k), offset: 0.16 }, { rotate: deg(-7 * o.k), offset: 0.38 }, { rotate: deg(6 * o.k), offset: 0.54 }, { rotate: deg(6 * o.k), offset: 0.82 }, { rotate: '0deg' }], rnd(2600, 3400), 'ease-in-out']],
            tilt: (o) => [[o.look, [{ rotate: '0deg' }, { rotate: deg(13 * o.k * o.side), offset: 0.25 }, { rotate: deg(12 * o.k * o.side), offset: 0.65 }, { rotate: '0deg' }], rnd(1100, 1500), 'ease-in-out']],
            nod: (o) => [[o.body, [{ translate: '0 0', scale: '1 1' }, { translate: '0 3%', scale: '1.03 0.96', offset: 0.35 }, { translate: '0 0', scale: '1 1' }], 650, 'ease-in-out']],
            ruffle: (o) => [[o.body, [{ rotate: '0deg', scale: '1 1' }, { scale: '1.05 0.95', offset: 0.12 }, { rotate: '-5deg', scale: '0.98 1.03', offset: 0.25 }, { rotate: '5deg', offset: 0.38 }, { rotate: '-4deg', offset: 0.52 }, { rotate: '3deg', offset: 0.66 }, { rotate: '-1deg', scale: '1.01 0.99', offset: 0.82 }, { rotate: '0deg', scale: '1 1' }], rnd(900, 1150)]],
            hop: (o) => [
                [o.body, [{ translate: '0 0', scale: '1 1' }, { scale: '1.06 0.92', offset: 0.18 }, { translate: '0 -14%', scale: '0.95 1.06', offset: 0.45 }, { translate: '0 0', scale: '1.05 0.94', offset: 0.72 }, { scale: '0.99 1.01', offset: 0.88 }, { translate: '0 0', scale: '1 1' }], 640, 'cubic-bezier(0.3, 0.7, 0.4, 1)'],
                [o.shadow, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.05)', offset: 0.18 }, { transform: 'scale(0.7)', opacity: 0.55, offset: 0.45 }, { transform: 'scale(1.04)', opacity: 1, offset: 0.72 }, { transform: 'scale(1)', opacity: 1 }], 640, 'cubic-bezier(0.3, 0.7, 0.4, 1)']
            ]
        };
        const MOVES = [['lookL', 3], ['lookR', 3], ['around', 2], ['tilt', 2], ['nod', 2], ['ruffle', 1.5], ['hop', 1.2]];
        const idle = (o, kind) => {
            if (!o.perch.isConnected) return;
            // Během přechodu cílová obrazovka stojí (viz travel, třída hn-hold)
            if (o.perch.closest('.hn-hold')) { later(() => idle(o, kind), 1200); return; }
            const t = typeof performance !== 'undefined' ? performance.now() : Date.now();
            // Dvě sovy nikdy nezačnou naráz: druhá chvilku počká
            if (t - life.last < 420) { later(() => idle(o, kind), rnd(250, 700)); return; }
            life.last = t;
            let name = 'blink';
            if (kind === 'blink') name = Math.random() < 0.22 ? 'blink2' : 'blink';
            else {
                const pool = MOVES.filter(([m]) => m !== o.lastMove);
                let roll = Math.random() * pool.reduce((sum, [, w]) => sum + w, 0);
                name = pool.find(([, w]) => (roll -= w) <= 0)[0];
                o.lastMove = name;
            }
            // Právě hlazená sova se v klidu nehýbe (reakce má přednost)
            if (!o.perch.classList.contains('hn-react') && !(Number(o.perch.dataset.petAt || 0) > t - 2600)) {
                for (const [el, frames, duration, easing = 'ease-out'] of IDLE[name](o)) if (el && el.animate) el.animate(frames, { duration, easing, id: `hnIdle-${name}` });
                // Protřepání: zvednou se i křídla (snímek s křídly, scripts/hnizdo-art.py)
                if (name === 'ruffle') flap(o.cut);
                o.perch.dataset.idle = name;
            }
            later(() => idle(o, kind), kind === 'blink' ? rnd(2400, 7000) * o.rate : rnd(2000, 6500) * o.rate);
        };
        const forestLife = () => {
            stopLife();
            const box = deps.appContent.querySelector('[data-forest-box]');
            if (!box) return;
            const still = calm();
            box.querySelectorAll('[data-perch]').forEach(perch => {
                // Povaha pohybů sovy (rozsah, strana naklonění, tempo, dech) zůstane stejná i po překreslení obrazovky
                const id = perch.dataset.id || '';
                if (!rhythm.has(id)) {
                    // Délka a fáze dechu se u sov nikdy neshodují (aspoň 0,05 s od ostatních), ať nedýchají dvě stejně
                    const taken = [...rhythm.values()];
                    let br = rnd(3.2, 4.6);
                    let brd = -rnd(0, 4.6);
                    for (let i = 0; i < 20 && taken.some(o => Math.abs(o.br - br) < 0.05); i++) br = rnd(3.2, 4.6);
                    for (let i = 0; i < 20 && taken.some(o => Math.abs(o.brd - brd) < 0.05); i++) brd = -rnd(0, 4.6);
                    rhythm.set(id, { k: rnd(0.8, 1.2), side: Math.random() < 0.5 ? -1 : 1, rate: rnd(0.8, 1.25), br, brd });
                }
                const r = rhythm.get(id);
                const o = { perch, look: perch.querySelector('.hn-fo-look'), body: perch.querySelector('.hn-fo-body'), blink: perch.querySelector('.hn-fo-blink'), shadow: perch.classList.contains('hn-ma-kad') ? null : perch.querySelector('.hn-shadow'), cut: perch.querySelector('.hn-live'), ...r, lastMove: '' };
                const breathe = perch.querySelector('.hn-breathe');
                if (breathe) {
                    breathe.style.setProperty('--hn-br', `${r.br.toFixed(2)}s`);
                    breathe.style.setProperty('--hn-br-d', `${r.brd.toFixed(2)}s`);
                }
                later(() => idle(o, 'blink'), rnd(300, 4000));
                if (!still) later(() => idle(o, 'move'), rnd(800, 5500));
                // Křídla se načtou až chvíli po vykreslení lesa (každá sova jindy), první protřepání počká na ně
                if (!still) later(() => prepWings(o.cut), rnd(900, 2400));
            });
        };
        // Sova v hnízdě: občas (náhodně 8–17 s) se protřepe a zvedne křídla (holátko jen načepýří chmýří). Ne když spí, je smutná
        // nebo nemocná, právě se o ni pečuje nebo ji hráč hladí; při „omezit pohyb“ vůbec.
        const nestLife = () => {
            const owl = deps.appContent.querySelector('[data-nest-creature="owl"]');
            if (!owl || calm() || owl.classList.contains('hn-asleep') || owl.classList.contains('hn-low')) return;
            const cutEl = owl.querySelector('.hn-live');
            const body = owl.querySelector('.hn-ruffle');
            const k = rnd(0.85, 1.15);
            later(() => prepWings(cutEl), rnd(900, 1800));
            const tick = () => {
                if (!owl.isConnected) return;
                if (owl.closest('.hn-hold')) { later(tick, 1500); return; }
                const t = nowMs();
                if (!(Number(owl.dataset.petAt || 0) > t - 2600) && !/\bhn-do-/.test(owl.className) && body && body.animate) {
                    body.animate([{ rotate: '0deg', scale: '1 1' }, { scale: `${1 + 0.05 * k} ${1 - 0.05 * k}`, offset: 0.12 }, { rotate: deg(-4 * k), scale: '0.98 1.03', offset: 0.28 }, { rotate: deg(4 * k), offset: 0.44 }, { rotate: deg(-3 * k), offset: 0.6 }, { rotate: deg(2 * k), offset: 0.76 }, { rotate: '0deg', scale: '1.01 0.99', offset: 0.88 }, { rotate: '0deg', scale: '1 1' }], { duration: rnd(820, 1000), easing: 'ease-out', id: 'hnIdle-ruffle' });
                    flap(cutEl);
                    owl.dataset.idle = 'ruffle';
                }
                later(tick, rnd(8000, 17000));
            };
            later(tick, rnd(3500, 9000));
        };

        // Dospělá do Sovího lesa: krátké potvrzení. Zpátky jde do prázdného místa nebo výměnou s dospělým, ne k vejci a mláděti (oddíl 108)
        const confirmSend = (id, back = null) => {
            const state = load();
            const c = state.c[id];
            if (!c || !Nest.isAdult(c)) return;
            const name = c.name || 'Sova';
            // Vánoční tvor (z krmítka) se do lesa stěhuje stejně, zpátky jde do krmítka
            const krm = c.w === 'krmitko';
            // Speciální domov (oddíl 72): zpátky jde do domova, až bude volný
            const domov = Nest.isDomov(c.w) ? Nest.SITE_INFO[c.w] : null;
            const kam = Nest.krajWord(c.sp, 'kam');
            const toLes = Nest.krajOf(c.sp) === 'les';
            const text = domov
                ? `${esc(name)} se přestěhuje ${kam}. ${esc(domov.where.charAt(0).toUpperCase() + domov.where.slice(1))} se uvolní místo pro dalšího tvora. Zpátky ${fem(c, 'ji', 'ho')} můžeš vzít, když tam nebude mládě.`
                : krm
                ? `${esc(name)} se přestěhuje ${kam}. Krmítko bude volné pro další vánoční vejce. Zpátky ${fem(c, 'ji', 'ho')} můžeš vzít, když v krmítku nebude vejce ani mládě.`
                : `${esc(name)} se přestěhuje ${kam}${toLes && !Nest.isCreatureSp(c.sp) ? ' k ostatním sovám' : ''}. Hnízdo bude volné pro nové vejce. Zpátky ${fem(c, 'ji', 'ho')} můžeš vzít, když ${Nest.builtNests(state).length > 1 ? 'aspoň v jednom hnízdě' : 'v hnízdě'} nebude vejce ani mládě.`;
            dialog(`Poslat ${kam}?`, `
                <div class="flex flex-col gap-3">
                    <div class="flex items-center gap-3">${thumb(c, 'h-16 w-16 shrink-0', 'stastne')}<p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${text}</p></div>
                    <div class="grid grid-cols-2 gap-2"><button type="button" ${back ? 'data-send-no' : 'data-close'} class="${BTN_SOFT}">Nechat tady</button><button type="button" data-send-yes data-autofocus class="${BTN}">Poslat</button></div>
                </div>`, (event) => {
                if (back && event.target.closest('[data-send-no]')) { back(); return; }
                if (!event.target.closest('[data-send-yes]')) return;
                const result = Nest.sendToForest(load(), id, now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                ctx.sbirka.prof = null;
                deps.closeDialog();
                hlasy.move(Nest.lookOf(c));
                deps.showToast(`${name} je ${Nest.krajWord(c.sp, 'kde')}.`);
                // Sova jde s kamerou po cestě na svou polici (stránka voliéry, kde sedí, a její kartička)
                const at = Nest.forestSpot(result.state, id);
                const home = { id, sp: Nest.lookOf(c) };
                if (ctx.view === 'nest' && root() && toLes) { ctx.forestPage = at.page; ctx.forestPick = id; travel('forest', home); }
                else if (isHome(ctx.view) && root()) ctx.krajina.fly({ view: 'forest', kraj: at.kraj }, { page: at.page, pick: id, hide: id });
                else { ctx.kraj = at.kraj; ctx.forestPage = at.page; ctx.forestPick = id; ctx.view = 'forest'; render(); }
            });
        };
        // Sova v Sovím lese: kdo je zač, a vypuštění do divočiny (natrvalo, až po potvrzení; vzpomínka zůstane, na rozloučenou peříčka)
        // Přestěhovat sovu (forestMove) na větev slot: obsazená větev = výměna. Sova přeskočí na nové místo (FLIP: z původní polohy
        // obloukem na novou), na jinou stránku se jen objeví. Stěhování pokračuje, dokud hráč neklepne na Hotovo.
        // Při přetažení (perchDrag) jde o sovu dragId a let začíná tam, kde ji hráč pustil (dragFrom); stěhování pak skončí
        const movePerch = (slot, dragId = '', dragFrom = null) => {
            const id = dragId || ctx.forestMove;
            if (!id || !Number.isInteger(slot)) return;
            const before = new Map([...deps.appContent.querySelectorAll('[data-action="nest-owl"]')].map(el => [el.dataset.id, el.getBoundingClientRect()]));
            const result = Nest.movePerch(load(), id, slot, now());
            if (!result.ok) { deps.showToast(result.reason); if (dragId) { ctx.forestMove = ''; render(); } return; }
            if (dragId) ctx.forestMove = '';
            if (!result.moved) { if (dragId) render(); return; }
            save(result.state);
            hlasy.move(Nest.lookOf(load().c[id]));
            render();
            if (calm()) return;
            for (const owl of [id, result.swapped].filter(Boolean)) {
                const el = deps.appContent.querySelector(`[data-action="nest-owl"][data-id="${owl}"]`);
                const from = owl === id && dragFrom ? dragFrom : before.get(owl);
                if (!el || !from || !el.animate) continue;
                const to = el.getBoundingClientRect();
                const dx = from.left - to.left;
                const dy = from.top - to.top;
                el.animate([
                    { transform: `translate(${dx}px, ${dy}px)` },
                    { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - Math.max(30, Math.abs(dx) * 0.25)}px) scale(1.04)`, offset: 0.5 },
                    { transform: 'translate(0, 0)' }
                ], { duration: 650, easing: 'cubic-bezier(.4,.1,.3,1)' });
            }
        };
        // ----- Stěhování přetažením (myš i prst): tvora v Sovím lese jde chytit a táhnout. Po kousku pohybu se zapne stěhování
        // (volné větve svítí kroužky, obsazené ukážou výměnu), kopie tvora jde za prstem a větev pod ní se zvýrazní. Puštění nad
        // větví zavolá movePerch (FLIP let z místa puštění, výměna, uložení), jinde se tvor vrátí. Když hráč chvíli drží tvora
        // u levého či pravého okraje voliéry, přepne se sousední stránka (i prázdná navíc), takže jde přestěhovat i jinam. Klepnutí dál
        // otevře profil a „Přestěhovat“ v něm zůstává. Jen transform a opacity; při „omezit pohyb“ se kopie jen prolne. -----
        const PERCH_SLOP = 10;
        const EDGE = 30;
        const EDGE_MS = 650;
        let perchDrag = null; // { id, sp, pointer, x0, y0, x, y, live, ghost, size, edge, edgeAt, raf, target }
        const perchTargetAt = (x, y, id) => {
            const box = deps.appContent.querySelector('[data-forest-box]');
            if (!box) return null;
            let best = null;
            box.querySelectorAll('[data-free-perch], [data-action="nest-owl"][data-perch]').forEach(el => {
                if (el.dataset.id === id) return;
                const r = el.getBoundingClientRect();
                const pad = r.width * 0.15;
                if (x < r.left - pad || x > r.right + pad || y < r.top - pad || y > r.bottom + pad) return;
                const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
                if (!best || d < best.d) best = { el, d, slot: Number(el.dataset.slot) };
            });
            return best;
        };
        const perchMark = (target) => {
            const d = perchDrag;
            if (!d) return;
            if (d.target && d.target.el !== (target && target.el)) d.target.el.classList.remove('hn-drop-on');
            if (target) target.el.classList.add('hn-drop-on');
            d.target = target;
        };
        const perchPaint = () => {
            const d = perchDrag;
            if (!d || !d.ghost) return;
            d.raf = 0;
            d.ghost.style.transform = `translate3d(${(d.x - d.size / 2).toFixed(1)}px, ${(d.y - d.size * 0.6).toFixed(1)}px, 0)`;
            perchMark(perchTargetAt(d.x, d.y, d.id));
            // U okraje voliéry chvíli podržet = sousední stránka
            const wrap = deps.appContent.querySelector('[data-forest-wrap]');
            const r = wrap && wrap.getBoundingClientRect();
            const edge = !r ? 0 : d.x < r.left + EDGE ? -1 : d.x > r.right - EDGE ? 1 : 0;
            if (edge !== d.edge) { d.edge = edge; d.edgeAt = nowMs(); }
            if (edge && nowMs() - d.edgeAt > EDGE_MS) {
                const pages = Nest.forestPages(load(), ctx.kraj) + 1;
                const to = ctx.forestPage + edge;
                // Další stránka až po odjetí od okraje a návratu
                d.edgeAt = Infinity;
                if (to >= 0 && to < pages) { perchMark(null); turnPage(edge); }
            }
            if (edge && !d.raf) d.raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(perchPaint) : 0;
        };
        const perchBegin = () => {
            const d = perchDrag;
            d.live = true;
            const el = deps.appContent.querySelector(`[data-action="nest-owl"][data-id="${d.id}"]`);
            const r = el ? el.getBoundingClientRect() : { width: 90, left: d.x0, top: d.y0, height: 90 };
            d.size = r.width;
            d.from = r;
            ctx.forestPick = '';
            ctx.forestMove = d.id;
            render();
            const ghost = document.createElement('div');
            ghost.className = 'hn-perch-ghost';
            ghost.setAttribute('aria-hidden', 'true');
            ghost.dataset.perchGhost = d.id;
            // Bez krémového okraje, stejně jako na větvi (maska scény)
            ghost.dataset.light = ctx.kraj === 'les' ? lesLight(timeOfDay(pragueHour())) : timeOfDay(pragueHour());
            ghost.innerHTML = `<div class="hn-drag-lift">${(ctx.kraj === 'les' ? kad.wrap : (look, inner) => inner)(d.sp, liveOwlCut(d.sp, 5, img(Nest.owlArt(d.sp, 5), 'absolute inset-0 h-full w-full object-contain')))}</div>`;
            ghost.querySelectorAll('[data-cut]').forEach(el => { el.style.setProperty('--hn-cut', `url("${el.dataset.cut}")`); });
            ghost.style.width = `${d.size}px`;
            ghost.style.height = `${d.size}px`;
            document.body.appendChild(ghost);
            d.ghost = ghost;
            const lift = ghost.firstElementChild;
            if (lift.animate) lift.animate(calm() ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'scale(1)' }, { transform: 'scale(1.12) rotate(-6deg)', offset: 0.6 }, { transform: 'scale(1.06) rotate(-4deg)' }], { duration: calm() ? 120 : 240, easing: 'ease-out', fill: 'forwards', id: 'hnPerch-lift' });
            const src = deps.appContent.querySelector(`[data-action="nest-owl"][data-id="${d.id}"]`);
            if (src) src.classList.add('hn-perch-src');
            sound('hnizdo-hlazeni', 'nestPet');
            perchPaint();
        };
        const perchListen = (on) => {
            if (typeof window === 'undefined') return;
            const method = on ? 'addEventListener' : 'removeEventListener';
            window[method]('pointermove', perchMove, { passive: false });
            window[method]('pointerup', perchUp);
            window[method]('pointercancel', perchUp);
        };
        const perchMove = (event) => {
            const d = perchDrag;
            if (!d || event.pointerId !== d.pointer) return;
            d.x = event.clientX;
            d.y = event.clientY;
            if (!d.live) {
                if (Math.hypot(d.x - d.x0, d.y - d.y0) < PERCH_SLOP) return;
                perchBegin();
            }
            if (event.cancelable) event.preventDefault();
            if (!d.raf) d.raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(perchPaint) : (perchPaint(), 0);
        };
        const perchUp = (event) => {
            const d = perchDrag;
            if (!d || event.pointerId !== d.pointer) return;
            perchDrag = null;
            perchListen(false);
            if (d.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(d.raf);
            if (!d.live) return; // klepnutí: kartička sovy (nest-owl)
            ctx.dragEnded = nowMs();
            if (d.target) d.target.el.classList.remove('hn-drop-on');
            const ghost = d.ghost;
            const target = event.type === 'pointerup' ? perchTargetAt(d.x, d.y, d.id) : null;
            if (target && Number.isInteger(target.slot)) {
                const at = ghost.getBoundingClientRect();
                ghost.remove();
                movePerch(target.slot, d.id, at);
                return;
            }
            // Netrefil: tvor se vrátí na svou větev (je-li na této stránce), stěhování skončí
            ctx.forestMove = '';
            render();
            const home = deps.appContent.querySelector(`[data-action="nest-owl"][data-id="${d.id}"]`);
            const r = home && home.getBoundingClientRect();
            if (!ghost.animate || calm() || !r) {
                const fade = ghost.animate ? ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards', id: 'hnPerch-back' }) : null;
                if (fade) fade.onfinish = () => ghost.remove(); else ghost.remove();
                return;
            }
            if (home) home.classList.add('hn-perch-src');
            const back = ghost.animate([{ transform: ghost.style.transform }, { transform: `translate3d(${r.left.toFixed(1)}px, ${r.top.toFixed(1)}px, 0)` }], { duration: 420, easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)', fill: 'forwards', id: 'hnPerch-back' });
            ghost.firstElementChild.animate([{ transform: 'scale(1.06) rotate(-4deg)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out', fill: 'forwards' });
            back.onfinish = () => { ghost.remove(); if (home) home.classList.remove('hn-perch-src'); };
        };
        if (typeof document !== 'undefined' && document.addEventListener && deps.appContent) {
            document.addEventListener('pointerdown', (event) => {
                const el = event.target && event.target.closest ? event.target.closest('[data-nest-screen="forest"] [data-action="nest-owl"]') : null;
                if (!el || !deps.appContent.contains(el) || perchDrag || ctx.drag || ctx.busy || (typeof event.button === 'number' && event.button > 0)) return;
                const c = load().c[el.dataset.id];
                if (!c) return;
                perchDrag = { id: el.dataset.id, sp: Nest.lookOf(c), pointer: event.pointerId, x0: event.clientX, y0: event.clientY, x: event.clientX, y: event.clientY, live: false, ghost: null, size: 90, edge: 0, edgeAt: 0, raf: 0, target: null };
                perchListen(true);
            });
        }
        // Vypustit do divočiny (z profilu sovy v lese, Další): natrvalo, až po potvrzení; vzpomínka zůstane, na rozloučenou peříčka.
        // Nechat v lese vrátí do profilu.
        const confirmRelease = (id) => {
            const state = load();
            const c = state.c[id];
            if (!c || c.w !== 'forest') return;
            const v = Nest.creatureView(state, id, today());
            const name = c.name || 'Sova';
            const feathers = Nest.RELEASE_FEATHERS[v.egg.tier] || 0;
            const lost = rolesLost(Nest, state, id);
            const overlay = dialog(`Vypustit: ${name}?`, `
                <div data-release-ask class="flex flex-col gap-3">
                    <div class="flex items-center gap-3">${thumb(c, 'h-16 w-16 shrink-0', 'stastne')}
                    <p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(name)} ${Nest.partWord(c.sp, 'ted')} do divočiny natrvalo a už se nevrátí. Vzpomínka na ${fem(c, 'ni', 'něj')} zůstane${feathers ? ` a na rozloučenou ti nechá ${plural(feathers, 'peříčko', 'peříčka', 'peříček')}` : ''}.</p></div>
                    ${lost ? `<p data-release-roles class="hn-panel rounded-2xl px-3 py-2 text-[13px] font-bold leading-snug text-slate-700 dark:text-slate-200">${esc(lost)}</p>` : ''}
                    <div class="grid grid-cols-2 gap-2"><button type="button" data-release-no data-autofocus class="${BTN_SOFT}">Nechat tady</button><button type="button" data-release-yes class="${BTN_DANGER}">Vypustit</button></div>
                </div>`, (event) => {
                if (event.target.closest('[data-release-no]')) { openProfile(id); return; }
                if (!event.target.closest('[data-release-yes]')) return;
                const result = Nest.release(load(), id, today(), now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                ctx.sbirka.prof = null;
                deps.closeDialog();
                save(result.state);
                hlasy.move(Nest.lookOf(c));
                ctx.forestPick = '';
                deps.showToast(`${name} ${fem(c, Nest.partWord(c.sp, 'ona'), Nest.partWord(c.sp, 'on'))} do divočiny.${result.feathers ? ` ${fem(c, 'Nechala', 'Nechal')} ti ${plural(result.feathers, 'peříčko', 'peříčka', 'peříček')}.` : ''}`);
                // Tvor zmizí z větve (sova vzlétne), potom se les překreslí
                const el = deps.appContent.querySelector(`[data-action="nest-owl"][data-id="${id}"]`);
                const done = () => { if (ctx.view === 'forest') render(); };
                if (el && el.animate && !calm()) {
                    el.style.pointerEvents = 'none';
                    // Kdo nemá křídla, odejde stranou, káď s vodou se jen rozplyne
                    const leave = kad.needs(Nest.lookOf(c)) || Kraje.swims(Kraje.domovOf(c.sp).t) ? [{ opacity: 1 }, { opacity: 0 }] : Nest.partWord(c.sp, 'ted') === 'odejde'
                        ? [{ transform: 'translate(0, 0)', opacity: 1 }, { transform: 'translate(14%, -4%)', opacity: 0.9, offset: 0.4 }, { transform: 'translate(46%, 2%) scale(0.94)', opacity: 0 }]
                        : [{ transform: 'translate(0, 0) scale(1)', opacity: 1 }, { transform: 'translate(8%, -22%) scale(1.06)', opacity: 0.9, offset: 0.35 }, { transform: 'translate(30%, -120%) scale(0.7)', opacity: 0 }];
                    el.animate(leave, { duration: 1100, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' }).finished.then(done, done);
                } else done();
            });
            const yes = overlay && overlay.querySelector('[data-release-yes]');
            if (yes) yes.focus({ preventScroll: true });
        };
        return { confirmRelease, confirmSend, finishPage, fitForest, forestHtml, forestLife, movePerch, nestLife, stopLife, turnPage, warmForestExt };
    };
    return { create, rolesLost };
});
