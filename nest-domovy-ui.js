// Hnízdo: speciální domovy na obrazovce (docs/sovicka/72-specialni-domovy.md), část ovladače nest-ui.js. Živé prostředí domova
// (jiskry, kruhy na vodě, pyl, sníh, třpyt, mlha, kapky, prach), přední okraj pelíšku a pozice výzdoby, prázdný domov, cedulky
// míst (s mnoha místy jen ty nejdůležitější a okno Všechna místa), přestěhování hosta mezi hnízdem a domovem a novinka o stěhování.
// Pohyb je jen v třídách src/input.css (.hn-dm-*), při „omezit pohyb“ stojí; polohy přes data-at a CSSOM (placeScene), žádné
// inline styly. Statické části (prostředí, přední okraj, výzdoba) volá nest-ui.js přímo, zbytek create(ctx) z createController.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestDomovyUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Domovy = typeof module === 'object' && module.exports ? require('./nest-domovy.js') : root.MudrlantNestDomovy;
    const { DOMOVY } = Domovy;

    // --- Živé prostředí domova (DOMOVY[id].amb) ---
    // Typ → třída a tečky [x, y] nebo plochy [x, y, šířka, výška] v souřadnicích pozadí (0–1). Polohy jsou odhad podle společné
    // kompozice domovů (pelíšek uprostřed, jeho přední okraj v 55–58 % výšky, voda či zem pod ním, obloha nebo strop nahoře);
    // s hotovými obrázky jde typ pro jeden domov upřesnit v DOMOVY[id].ambAt ({ typ: [...] }).
    const AMB = {
        // Jiskry z ohně a žhavých uhlíků stoupají a hasnou
        ember: { cls: 'hn-dm-ember', pts: [[0.3, 0.6], [0.4, 0.64], [0.52, 0.62], [0.63, 0.66], [0.72, 0.6], [0.46, 0.68]] },
        // Kruhy na hladině se rozbíhají a mizí
        ripple: { cls: 'hn-dm-ripple', box: [[0.1, 0.78, 0.18, 0.025], [0.6, 0.83, 0.2, 0.028], [0.34, 0.9, 0.16, 0.022]] },
        // Pyl a semínka plují vzduchem
        pollen: { cls: 'hn-dm-pollen', pts: [[0.18, 0.4], [0.3, 0.3], [0.7, 0.34], [0.82, 0.46], [0.6, 0.24], [0.4, 0.48]] },
        // Sněhové vločky padají šikmo ve větru
        snow: { cls: 'hn-dm-snow', pts: [[0.08, 0.02], [0.22, 0.06], [0.37, 0], [0.55, 0.04], [0.7, 0.01], [0.86, 0.05], [0.95, 0.12]] },
        // Třpyt krystalů, ledu, pokladu nebo vody (stejné jiskřičky jako hvězdy v Hnízdě, za soumraku teplé)
        glint: { cls: 'hn-star', pts: [[0.12, 0.3], [0.86, 0.26], [0.2, 0.7], [0.8, 0.72], [0.5, 0.14], [0.66, 0.44]] },
        // Pásy mlhy nebo oblaků (dole u země a vysoko nahoře) pomalu plují do strany
        mist: { cls: 'hn-dm-mist', box: [[-0.1, 0.62, 0.7, 0.12], [0.45, 0.7, 0.7, 0.14], [0.1, 0.16, 0.6, 0.1]] },
        // Kapky deště padají z listů
        drop: { cls: 'hn-dm-drop', pts: [[0.14, 0.08], [0.28, 0.16], [0.44, 0.04], [0.62, 0.12], [0.78, 0.06], [0.9, 0.18]] },
        // Zrnka prachu ve slunci (stejná jako v Hnízdě)
        dust: { cls: 'hn-mote', pts: [[0.42, 0.42], [0.5, 0.36], [0.58, 0.47], [0.47, 0.3], [0.62, 0.38], [0.53, 0.5]] }
    };
    const AMB_TYPES = Object.keys(AMB);
    // at = pomocník nest-ui.js (data-at="x,y,w,h"), vrstvu usadí fitScene a placeScene jako ostatní prostředí
    const sceneHtml = (place, tod, at) => {
        const d = DOMOVY[place];
        if (!d) return '';
        const own = d.ambAt || {};
        const parts = (d.amb || []).filter(type => AMB[type]).map(type => {
            const spec = AMB[type];
            const cls = type === 'glint' && tod === 'soumrak' ? 'hn-star hn-star-warm' : spec.cls;
            const list = own[type] || spec.box || spec.pts;
            return list.map((p, i) => `<span class="${cls} hn-a${i % 6} absolute" ${at(...p)}></span>`).join('');
        });
        return `<div data-nest-scene="${place}-${tod}" data-domov-amb="${(d.amb || []).join(' ')}" aria-hidden="true" class="hn-amb pointer-events-none absolute left-0 top-0 h-full w-full">${parts.join('')}</div>`;
    };
    // --- Přední okraj pelíšku a výzdoba (jen s hotovými obrázky domova, Nest.domovArtReady; do té doby skalní výklenek) ---
    // Vrstva domov-<id>-<doba>-predek.webp je průhledná a kryje celé pozadí (1080 × 1912), vidět je jen přední okraj pelíšku;
    // obrázek s jiným výřezem má box v DOMOVY[id].front (x, y, šířka, výška v souřadnicích pozadí)
    const FRONT_BOX = [0, 0, 1, 1];
    const frontBox = (place) => (DOMOVY[place] && DOMOVY[place].front) || FRONT_BOX;
    const frontHtml = (place, tod, at) => `<div data-nest-scene="front" aria-hidden="true" class="pointer-events-none absolute left-0 top-0 h-full w-full"><img src="${Domovy.domovFront(place, tod)}" alt="" class="hn-front-krm absolute" ${at(...frontBox(place))} draggable="false"></div>`;
    // Pozice výzdoby (stejné sloty jako hnízdo, Nest.DECO_SLOTS): pelíšek je uprostřed a zabírá asi 48 % šířky, jeho přední okraj je
    // v 55–58 % výšky. Ozdoby jsou kolem něj, nikdy přes tvora ani přes cedulky v rozích; domov s jinou kompozicí má DOMOVY[id].deco
    const DECO_AT = {
        nahore: [0.25, 0.31, 0.5, 0.08],
        vlevo: [0.06, 0.44, 0.15, 0.085],
        vpravo: [0.79, 0.44, 0.15, 0.085],
        'mech-l': [0.15, 0.545, 0.11, 0.05],
        'mech-r': [0.74, 0.545, 0.11, 0.05]
    };
    const decoAt = (place) => ({ ...DECO_AT, ...((DOMOVY[place] && DOMOVY[place].deco) || {}) });

    // Cedulek míst vpravo nahoře na scéně je nejvýš tolik (jinak by na telefonu přerostly scénu); s víc místy jsou vidět ta, kde dnes
    // něco čeká, a pak podle pořadí míst, poslední cedulka otevře okno Všechna místa
    const MAX_PLAQUES = 3;
    const pickPlaques = (places, place, dueOf) => {
        const others = places.filter(p => p !== place);
        if (others.length <= MAX_PLAQUES) return { show: others, more: 0 };
        const order = (p) => places.indexOf(p);
        const ranked = [...others].sort((a, b) => Number(dueOf(b)) - Number(dueOf(a)) || order(a) - order(b));
        const show = ranked.slice(0, MAX_PLAQUES - 1).sort((a, b) => order(a) - order(b));
        return { show, more: others.length - show.length };
    };

    const create = (ctx) => {
        const { BTN, BTN_SOFT, ROW, Nest, deps, esc, fem, img, plural, thumb } = ctx;
        const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
        const info = (place) => DOMOVY[place];
        // Kde je tvor nebo vejce (do vět „je …“): ve skladu, v hnízdě, ve Vánočním krmítku, v jezírku
        const homeAt = (place) => (!place || place === 'sklad' ? 've skladu v Hnízdě'
            : place === 'nest' ? 'v hnízdě' : place === 'krmitko' ? 've Vánočním krmítku'
                : Nest.isDomov(place) ? `${info(place).where} v Hnízdě` : `v hnízdě ${Nest.SITE_INFO[place].where}`);
        // Malý obrázek domova bez tvora (cedulka, okno Všechna místa): s hotovými obrázky výřez scény, jinak ikona oblíbené péče
        const placeIcon = (place, cls, tod) => (Nest.domovArtReady(place)
            ? `<span class="hn-place-thumb relative ${cls} shrink-0 overflow-hidden rounded-lg">${img(Nest.sceneArt(place, tod), 'absolute inset-0 h-full w-full object-cover object-[50%_60%]')}</span>`
            : `<span data-domov-icon="${place}" class="hn-disc flex ${cls} shrink-0 items-center justify-center rounded-lg"><i data-lucide="${info(place).care.icon}" class="h-5 w-5"></i></span>`);
        // Vejce a mláďata ze skladu (i od babičky), která sem smí (Nest.canPlace: skupina domova a host se známým druhem)
        const eligible = (state, place) => [...Nest.waiting(state), ...Nest.stored(state)].filter(id => Nest.canPlace(state, state.c[id], place));
        // Mladý host v hnízdě na stromě, který by se sem mohl přestěhovat (domov hráč má a je volný)
        const guestsAway = (state, place) => Object.keys(state.c).filter(id => {
            const c = state.c[id];
            return Nest.NESTS.includes(c.w) && !Nest.isAdult(c) && Nest.isHost(c, place) && Nest.canPlace(state, c, place);
        });
        // Dospělý tvor odsud, který je v Sovím lese
        const awayAdults = (state, place) => Nest.forest(state).filter(id => Nest.canBringHome(state, id, place));
        // Prázdný domov: nikdo tu teď nebydlí. Nabídne vejce ze skladu, která sem patří, dospělého z lesa, mladého hosta z hnízda,
        // jinak řekne, kdo tu bydlí a kdo se sem hodí (vejce se nekupuje: speciální vejce v Tržnici nejsou).
        // layers = { under, over } (scéna pod tlačítkem vejce a nad ním, staví nest-ui.js)
        const emptyHtml = (state, place, head, layers, ROOT) => {
            const d = info(place);
            const stored = eligible(state, place);
            const away = awayAdults(state, place);
            const guests = guestsAway(state, place);
            const names = (list) => list.map(sp => (Nest.SPECIES[sp] ? Nest.SPECIES[sp].short.toLowerCase() : sp));
            const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} a ${list[list.length - 1]}` : list[0] || '');
            const who = join(names(d.sp));
            const hosts = join(names(d.hosts));
            const guest = guests.length ? state.c[guests[0]] : null;
            const adult = away.length ? state.c[away[0]] : null;
            const hint = stored.length
                ? `Ve skladu ${stored.length >= 2 && stored.length <= 4 ? 'čekají' : 'čeká'} ${plural(stored.length, 'vejce', 'vejce', 'vajec')}, ${stored.length > 1 ? 'která' : 'které'} sem patří.`
                : adult ? `${adult.name || 'Tvor'} je v Sovím lese. Zpátky ${fem(adult, 'ji', 'ho')} můžeš vzít sem.`
                    : guest ? `${guest.name || 'Mládě'} se sem hodí víc než do hnízda. Můžeš ${fem(guest, 'ji', 'ho')} přestěhovat.`
                        : `Bydlí tu ${who}.${hosts ? ` Hodí se sem i ${hosts}: ${d.hosts.length > 1 ? 'jejich' : 'jeho'} vejce půjde rovnou sem.` : ' Až přijde další vejce, půjde rovnou sem.'}`;
            const button = stored.length
                ? `<button type="button" data-action="nest-pick-egg" data-place="${place}" class="${BTN} w-full"><i data-lucide="archive" class="h-4 w-4"></i>Ze skladu (${stored.length})</button>`
                : adult ? `<button type="button" data-action="nest-bring" data-id="${esc(away[0])}" class="${BTN} w-full"><i data-lucide="trees" class="h-4 w-4"></i>Vzít ze Sovího lesa</button>`
                    : guest ? `<button type="button" data-action="nest-move-home" data-id="${esc(guests[0])}" data-to="${place}" class="${BTN} w-full"><i data-lucide="house" class="h-4 w-4"></i>Přestěhovat sem</button>` : '';
            return `
                <div id="nest-${place}" data-nest-screen="${place}" data-nest-empty data-nest-domov="${place}" class="fade-in ${ROOT}">
                    ${head(esc(d.name), 'Nikdo tu teď nebydlí')}
                    <div data-nest-stage data-light="${layers.tod}" data-nest-place="${place}" class="relative min-h-[9rem] flex-1 overflow-hidden rounded-[1.4rem] bg-slate-800 shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-700/70">
                        ${layers.under}
                        ${stored.length ? `<button type="button" data-action="nest-pick-egg" data-place="${place}" aria-label="Vložit vejce ${esc(d.to)}" class="hn-spot absolute left-1/2 -translate-x-1/2">
                            <span class="hn-scale relative block h-full w-full" data-scale="0.6"><span class="hn-empty-egg absolute flex items-center justify-center"><i data-lucide="plus" class="h-7 w-7 text-white/90"></i></span></span>
                        </button>` : ''}
                        ${layers.over}
                    </div>
                    <section data-nest-empty-panel aria-label="${esc(d.name)}" class="hn-panel flex shrink-0 flex-col gap-1.5 rounded-2xl px-3 py-2">
                        <p class="hn-ink text-[15px] font-black leading-tight">${esc(d.name)}</p>
                        <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(`${d.text} ${hint}`)}</p>
                        ${button}
                    </section>
                </div>`;
        };
        // Okno Všechna místa (poslední cedulka, když je míst víc, než se vejde na scénu): mřížka míst s obrázkem tvora nebo místa,
        // zlatá tečka, kde dnes něco čeká; klepnutí přejde na místo. dueOf(place) = dnes tam něco čeká
        const openPlaces = (state, here, places, dueOf, tod, go) => {
            const tiles = places.map(p => {
                const id = Nest.homeId(state, p);
                const c = id ? state.c[id] : null;
                const due = dueOf(p);
                const art = c ? thumb(c, 'h-11 w-11 shrink-0') : Nest.isDomov(p) ? placeIcon(p, 'h-11 w-11', tod)
                    : img(`${Nest.ART}/ikona-hnizdo.webp`, 'h-11 w-11 shrink-0 object-contain');
                const label = `${Nest.SITE_INFO[p].name}${c ? `: ${c.hatched ? c.name || 'tvor' : 'vejce'}` : ''}${due ? ', dnes čeká na péči' : ''}${p === here ? ', jsi tady' : ''}`;
                return `<button type="button" data-place-go="${p}" aria-label="${esc(label)}"${p === here ? ' aria-current="true"' : ''} class="hn-panel relative flex min-w-0 flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 text-center${p === here ? ' hn-place-here' : ''}">
                    ${art}${due ? '<span aria-hidden="true" class="hn-due absolute right-1 top-1 h-2.5 w-2.5 rounded-full"></span>' : ''}
                    <span class="hn-ink block w-full wrap-anywhere text-[11px] font-black leading-tight">${esc(Nest.SITE_INFO[p].short)}</span>
                </button>`;
            }).join('');
            ctx.dialog('Všechna místa', `<div data-places-all class="grid grid-cols-4 gap-1.5">${tiles}</div>`, (event) => {
                const button = event.target.closest('[data-place-go]');
                if (!button) return;
                deps.closeDialog();
                if (button.dataset.placeGo !== here) go(button.dataset.placeGo);
            });
        };
        // Přestěhování hosta (běžný či vzácný tvor, který se hodí do domova) na přání hráče: z hnízda do volného získaného domova,
        // nebo z domova zpátky do volného postaveného hnízda. Speciální tvor se stěhuje sám (Nest.settle), dospělý zůstává.
        const moveOption = (state, id) => {
            const c = id ? state.c[id] : null;
            if (!c || Nest.isAdult(c) || !c.sp) return null;
            if (Nest.isDomov(c.w) && Nest.isHost(c, c.w)) {
                const to = Nest.builtNests(state).find(p => !Nest.homeId(state, p));
                return to ? { to, title: 'Přestěhovat do hnízda', text: Nest.SITE_INFO[to].name } : null;
            }
            if (Nest.NESTS.includes(c.w)) {
                const to = Nest.guestHomes(state, c)[0];
                return to ? { to, title: 'Přestěhovat', text: cap(info(to).to) } : null;
            }
            return null;
        };
        // Přestěhovat: místo se hned ukáže (render), krátká zpráva řekne kam
        const moveHome = (id, to) => {
            const result = Nest.moveHome(ctx.load(), id, to, ctx.now());
            if (!result.ok) { deps.showToast(result.reason); return; }
            ctx.save(result.state);
            deps.closeDialog();
            const c = result.state.c[id];
            const name = c.hatched ? c.name || 'Mládě' : 'Vejce';
            deps.showToast(`${name} ${c.hatched ? 'bydlí' : 'je'} ${Nest.isDomov(to) ? info(to).where : to === 'nest' ? 'v hnízdě' : `v hnízdě ${Nest.SITE_INFO[to].where}`}.`);
            ctx.go(to);
        };
        // Novinka o stěhování (Nest.settle: událost domov-move): speciální tvor se přestěhoval z hnízda do svého domova
        const news = (state, events) => events.filter(e => e.kind === 'domov-move' && state.c[e.id] && info(e.to)).map(e => {
            const c = state.c[e.id];
            return c.hatched ? `${c.name || 'Mládě'} se ${fem(c, 'přestěhovala', 'přestěhoval')} ${info(e.to).to}.` : `Vejce se přestěhovalo ${info(e.to).to}.`;
        }).join(' ');
        // Mládě se po vylíhnutí přestěhovalo do domova (Nest.hatch: moved)
        const hatchMoved = (to) => (info(to) ? `Mládě se přestěhovalo ${info(to).to}.` : '');
        // Karta oblíbené péče v záložce Navíc (Nest.extrasOf: id 'domov', label, icon a text z tabulky domovů)
        const careCard = (x) => ({
            item: '', kind: 'extra', need: 'domov', name: x.label, icon: x.icon, ready: !x.today, free: true, why: 'Na dnes už hotovo.',
            effect: x.today ? 'Hotovo' : 'Oblíbené', say: x.today ? '' : `Oblíbené, ${plural(x.feathers || 0, 'peříčko', 'peříčka', 'peříček')}`
        });
        return { careCard, eligible, emptyHtml, hatchMoved, homeAt, moveHome, moveOption, news, openPlaces, placeIcon };
    };
    return { AMB, AMB_TYPES, DECO_AT, FRONT_BOX, MAX_PLAQUES, create, decoAt, frontBox, frontHtml, pickPlaques, sceneHtml };
});
