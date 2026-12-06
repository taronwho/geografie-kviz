// Hnízdo (docs/SOVICKA.md): obrazovky Hnízdo, Vánoční krmítko (oddíl 16), Soví les a Tržnice, řádek na záložce Dnes a okna (výběr předmětu, líhnutí, hlídání,
// sklad vajec, předání do dobrých rukou). Logika je v nest.js (bez DOMu); app.js sem dává jen pomocníky (deps) a volá reward na konci her.
// Obrazovky se vejdou bez posouvání na 360×640 i 390×780 ve světlém i tmavém režimu. Pohyb (dech, mrkání, natočení hlavy, líhnutí,
// reakce na péči) je v src/input.css (třídy hn-*); při „omezit pohyb“ zůstane jen prolínání. Zvuky jen podle nastavení (sound.js).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestUI = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Nest = typeof module === 'object' && module.exports ? require('./nest.js') : root.MudrlantNest;
    // Barvy tvorů a Album sbírky (nest-album.js): okno Album, řádek s barvou, karta Pamlsky a třpyt třpytivých barev
    const Album = typeof module === 'object' && module.exports ? require('./nest-album.js') : root.MudrlantNestAlbum;
    // Proměna do další fáze (oddíl 26, nest-promena.js)
    const Promena = typeof module === 'object' && module.exports ? require('./nest-promena.js') : root.MudrlantNestPromena;
    // Foťák a pozice výzdoby (nest-photo.js, docs/SOVICKA.md oddíl 22)
    const Photo = typeof module === 'object' && module.exports ? require('./nest-photo.js') : root.MudrlantNestPhoto;
    // Schopnosti tvorů a sběratelská karta (nest-skills.js, nest-card.js, docs/SOVICKA.md oddíl 23)
    const Skills = typeof module === 'object' && module.exports ? require('./nest-skills.js') : root.MudrlantNestSkills;
    const Card = typeof module === 'object' && module.exports ? null : root.MudrlantNestCard;
    // Karty tvorů: padání, odhalení, šance, leštění a album stylů (nest-cards.js, nest-cards-ui.js, docs/SOVICKA.md oddíl 24)
    const CardsUi = typeof module === 'object' && module.exports ? require('./nest-cards-ui.js') : root.MudrlantNestCardsUi;
    // Sběratelské album s kapsami (nest-binder.js) a fáze odhalení nové karty (nest-reveal.js), přání hráče 1. 12. 2026
    const Binder = typeof module === 'object' && module.exports ? require('./nest-binder.js') : root.MudrlantNestBinder;
    const Reveal = typeof module === 'object' && module.exports ? require('./nest-reveal.js') : root.MudrlantNestReveal;
    const Tilt = typeof module === 'object' && module.exports ? require('./nest-tilt.js') : root.MudrlantNestTilt;
    // Profil tvora: jedno okno pro tvora i vejce se záložkami O tvorovi, Schopnosti a Karty (nest-profile.js, docs/SOVICKA.md oddíl 31)
    const Profile = typeof module === 'object' && module.exports ? require('./nest-profile.js') : root.MudrlantNestProfile;
    // Balíček karet: obal, roztržení, karty k výběru (nest-pack.js, docs/SOVICKA.md oddíl 32)
    const Pack = typeof module === 'object' && module.exports ? require('./nest-pack.js') : root.MudrlantNestPack;
    // Okno Burza: jedno okno přes celou výšku se záložkami Nabídky, Moje, Kamarádi a Historie (nest-burza-ui.js, docs/SOVICKA.md oddíl 34)
    const BurzaUi = typeof module === 'object' && module.exports ? require('./nest-burza-ui.js') : root.MudrlantNestBurza;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    const daysText = (n) => plural(n, 'den', 'dny', 'dní');
    const shortDate = (day) => { const [, m, d] = day.split('-').map(Number); return `${d}. ${m}.`; };
    // Denní doba v Praze: den (spí), soumrak, noc
    const pragueHour = (now = new Date()) => {
        try { return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hour: '2-digit', hourCycle: 'h23' }).format(now)) % 24; } catch (e) { return now.getHours(); }
    };
    const timeOfDay = (hour) => (hour >= 7 && hour < 17 ? 'den' : (hour >= 17 && hour < 20) || (hour >= 5 && hour < 7) ? 'soumrak' : 'noc');
    const ART = Nest.ART;
    // Místa, kde bydlí tvor (hnízdo v dubu, další hnízda ze stavby, Vánoční krmítko): stejná obrazovka, posun do strany mezi nimi
    const isHome = (name) => Nest.HOMES.includes(name);
    const placeIndex = (place) => Nest.HOMES.indexOf(place);
    const img = (src, cls, alt = '') => `<img src="${esc(src)}" alt="${esc(alt)}" class="${cls}" draggable="false">`;
    const feather = (cls = 'h-5 w-5') => img(`${ART}/pericko.webp`, `${cls} shrink-0 object-contain`);
    // Vejce a skořápky jsou šedé se vzorem; barvu doplní vrstva s maskou (icons/hnizdo/<obrázek>-skorapka a -vzor, scripts/hnizdo-art.py):
    // barva vrstvy + maska v režimu hard-light (šeď 128 = přesně zvolená barva, stínování zůstane). Adresu masky a barvu nastaví
    // tint() přes style.setProperty (CSP bez inline stylů). [skořápka, vzor]
    // (barvy má nest.js EGG_TINTS, stejné použije i karta vejce v nest-card.js)
    const EGG_TINTS = Nest.EGG_TINTS;
    const tintLayer = (mask, color) => `<span class="hn-tint pointer-events-none absolute inset-0" data-tint="${esc(mask)}" data-color="${color}"></span>`;
    const tinted = (base, eg, cls, pattern) => {
        const colors = EGG_TINTS[eg.c] || EGG_TINTS.kremova;
        return `<span class="${/\babsolute\b/.test(cls) ? '' : 'relative '}inline-block ${cls}">${img(`${base}.webp`, 'absolute inset-0 h-full w-full object-contain')}${tintLayer(`${base}-skorapka.webp`, colors[0])}${pattern ? tintLayer(`${base}-vzor.webp`, colors[1]) : ''}</span>`;
    };
    // Super vzácné vejce má vlastní barevný obrázek (bez masek přebarvení); stejný obal jako přebarvené vejce
    const eggImg = (eg, cls) => (Nest.isSuperEgg(eg)
        ? `<span class="${/\babsolute\b/.test(cls) ? '' : 'relative '}inline-block ${cls}" data-super-egg="${esc(eg.s)}">${img(Nest.eggArt(eg.s), 'absolute inset-0 h-full w-full object-contain')}</span>`
        : tinted(`${ART}/vejce-${eg.s}`, eg, cls, Nest.EGG_SHAPES[eg.s].tier === 'vzacne'));
    // Rod tvora pro texty (sovy a slepice ženský, ostatní super vzácní tvorové mužský): fem(c, 'vyrostla', 'vyrostl')
    const fem = (c, f, m) => (c && c.sp && Nest.SPECIES[c.sp] && Nest.SPECIES[c.sp].g === 'm' ? m : f);
    // Jak tvora nazvat ve větě: sova, nebo druh super vzácného tvora (dráček, robot Šroubek…) či ptáka, který není sova (ledňáček, oddíl 29)
    const kindWord = (c) => (c && Nest.isCreatureSp(c.sp) ? Nest.SPECIES[c.sp].say || Nest.SPECIES[c.sp].short.toLowerCase() : 'sova');
    const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
    // Na koho přetáhnout lék (4. pád): vejce, sovičku, nebo super vzácného tvora
    const ACC = { dracek: 'dráčka', fenix: 'fénixe', axolotl: 'axolotla', tucnak: 'tučňáka', robot: 'robota Šroubka', raptor: 'raptora', pterodaktyl: 'pterodaktyla', albatros: 'albatrosa', slepice: 'slepici', pstros: 'pštrosa', ptakopysk: 'ptakopyska', hyl: 'hýlka', zelvicka: 'želvičku', lednacek: 'ledňáčka', tukan: 'tukana', plamenak: 'plameňáka', noh: 'ptáka Noha', hipogryf: 'hipogryfa' };
    const cureTarget = (c) => (!c || !c.hatched ? 'vejce' : ACC[c.sp] || 'sovičku');
    const adultWord = (c) => `${fem(c, 'Dospělá', 'Dospělý')} ${kindWord(c)}`;
    const tint = (scope) => {
        if (!scope) return;
        scope.querySelectorAll('[data-tint]').forEach(el => { el.style.setProperty('--hn-mask', `url("${el.dataset.tint}")`); el.style.setProperty('--hn-color', el.dataset.color); });
        scope.querySelectorAll('[data-cut]').forEach(el => { el.style.setProperty('--hn-cut', `url("${el.dataset.cut}")`); });
        scope.querySelectorAll('[data-fx-color]').forEach(el => { el.style.setProperty('--hn-color', el.dataset.fxColor); });
        Album.watchSparklers(scope);
    };
    // ----- Zasazení do scény (Hnízdo, Soví les): samolepka bez krémového okraje (maska <obrázek>-scena.webp, scripts/hnizdo-art.py),
    // světlo denní doby (.hn-shade násobí barvou a stínem u nohou, .hn-rim přisvětlí stranu ke zdroji světla) jen uvnitř obrysu sovy,
    // měkký stín na mechu či prkně pod nohama (.hn-shadow). Ikony (řádek na Dnes, sklad, karta v lese) zůstanou samolepkami. -----
    // Maska scény (i k přebarvenému tvorovi: tvar je stejný, Nest.maskArt vezme masku původního obrázku)
    const sceneMask = (src) => Nest.maskArt(src);
    const cut = (mask, inner, light = true, cls = '', attrs = '') => `<span class="hn-cut ${cls} absolute inset-0 block" data-cut="${esc(mask)}"${attrs}>${inner}${light ? '<span class="hn-shade absolute inset-0"></span><span class="hn-rim absolute inset-0"></span>' : ''}</span>`;
    const owlCut = (sp, phase, inner) => cut(sceneMask(Nest.owlArt(sp, phase)), inner);
    // Vlastnosti tvora pro reakce na pohlazení (oddíl 23): data-traits="m,o,h,p"
    const traitAttr = (v) => (v && v.skills ? ` data-traits="${Nest.TRAITS.map(t => v.skills.traits[t]).join(',')}"` : '');
    // Sova ve scéně, která reaguje na pohlazení (hnízdo, Soví les): data-owl (druh|fáze) pro vrstvy reakcí, které se přidají až
    // při prvním pohlazení (prepOwl: velké, zavřené a pootevřené oko), a maska scény se zvednutými křídly (protřepání, prepWings)
    const liveOwlCut = (sp, phase, inner) => {
        const wing = Nest.wingArt(sp, phase);
        // Tvor s dlouhým ocasem pod nohama (fénix) sedí níž, ať nohy stojí na mechu či bidýlku (Nest.sinkOf, src/input.css .hn-sink-*)
        const sink = Nest.sinkOf(sp, phase);
        // sp je vzhled (Nest.lookOf: druh, nebo druh~barva); třpytivá barva dospělého jemně jiskří v masce tvora
        // Prskavka (želvička) mimo masku: jiskry létají i za obrys, box je stejný jako obrázek, takže jde s tvorem (nest-album.js)
        return cut(sceneMask(Nest.owlArt(sp, phase)), inner + Album.sparkle(sp, phase), true, `hn-live${sink ? ` hn-sink-${sink}` : ''}`, ` data-owl="${esc(sp)}|${phase}"${wing ? ` data-cut-wings="${esc(sceneMask(wing))}"` : ''}`) + Album.sparkler(sp, phase);
    };
    const eggCut = (eg, cls = 'absolute inset-0 h-full w-full') => cut(sceneMask(Nest.eggArt(eg.s)), eggImg(eg, cls));
    const shellCut = (part, eg, cls) => (Nest.isSuperEgg(eg)
        ? cut(sceneMask(Nest.shellArt(eg, part)), img(Nest.shellArt(eg, part), 'absolute inset-0 h-full w-full object-contain'), true, cls)
        : cut(`${ART}/skorapka-${part}-scena.webp`, tinted(`${ART}/skorapka-${part}`, eg, 'absolute inset-0 h-full w-full', false), true, cls));
    const shadow = (scale) => `<span class="hn-shadow pointer-events-none absolute" aria-hidden="true"${scale ? ` data-scale="${scale}"` : ''}></span>`;
    // Výraz je vrstva jen s očima (scripts/hnizdo-art.py), vždy leží přes tělo: obrázek sovy s výrazem = tělo + vrstva očí
    const owlPic = (sp, phase, expr, cls) => (expr && expr !== 'base'
        ? `<span class="${/\babsolute\b/.test(cls) ? '' : 'relative '}inline-block ${cls}">${img(Nest.owlArt(sp, phase), 'absolute inset-0 h-full w-full object-contain')}${img(Nest.owlArt(sp, phase, expr), 'absolute inset-0 h-full w-full object-contain')}</span>`
        : img(Nest.owlArt(sp, phase), `${cls} object-contain`));
    // Malý obrázek sovičky nebo vejce (řádek na Dnes, sklad, les)
    // Tvor ve své barvě (Nest.lookOf; dospívající s nádechem), třpytivá barva s jiskřičkami
    const thumb = (c, cls, expr = 'base') => {
        if (!c.hatched) return eggImg(c.eg, cls);
        const look = Nest.lookOf(c);
        const phase = Nest.phaseOf(c);
        const shine = Album.sparkle(look, phase) + Album.sparkler(look, phase, true);
        return shine ? `<span class="${/\babsolute\b/.test(cls) ? '' : 'relative '}inline-block ${cls}">${owlPic(look, phase, expr, 'absolute inset-0 h-full w-full')}${shine}</span>` : owlPic(look, phase, expr, cls);
    };
    // ----- Živé prostředí: vrstvy přes pozadí (pozadí se nepřekresluje), jen transform a opacity; při „omezit pohyb“ stojí (src/input.css .hn-amb) -----
    // Souřadnice jsou v obrázku pozadí (0–1); placeScene je převede na procenta vrstvy, která přesně kryje vykreslené pozadí.
    // Listy jsou výřezy z pozadí s měkkým okrajem, které se kolem stopky jemně pohupují.
    const LEAVES = [[0, 0.43, 0.2, 0.16, 'r'], [0.78, 0.21, 0.22, 0.14, 'l'], [0.86, 0.62, 0.14, 0.18, 'l']];
    const at = (x, y, w = 0, h = 0) => `data-at="${x},${y},${w},${h}"`;
    const dots = (cls, list) => list.map(([x, y], i) => `<span class="${cls} hn-a${i % 6} absolute" ${at(x, y)}></span>`).join('');
    const sceneHtml = (tod) => {
        const bg = `${ART}/hnizdo-${tod}.webp`;
        const parts = LEAVES.map(([x, y, w, h, o], i) => `<span class="hn-leaf hn-o-${o} hn-a${i} absolute" ${at(x, y, w, h)} data-bg="${bg}"></span>`);
        if (tod === 'den') {
            // Sluneční paprsky pulzují, ve světle plují zrnka prachu
            parts.push(`<span class="hn-ray absolute" ${at(0.3, 0.1, 0.5, 0.46)}></span>`);
            parts.push(dots('hn-mote', [[0.42, 0.42], [0.5, 0.36], [0.58, 0.47], [0.47, 0.3], [0.62, 0.38], [0.53, 0.5]]));
        } else if (tod === 'soumrak') {
            // Lampička v dutině bliká, přilétne pár světlušek
            parts.push(`<span class="hn-glow hn-flicker absolute" ${at(0.635, 0.378, 0.22, 0.124)}></span>`);
            parts.push(dots('hn-firefly', [[0.25, 0.62], [0.7, 0.66], [0.4, 0.33], [0.82, 0.52]]));
        } else {
            // Měsíční světlo dýchá, hvězdy se třpytí, světlušky bloudí
            parts.push(`<span class="hn-moonlight absolute" ${at(0.22, 0.08, 0.6, 0.5)}></span>`);
            parts.push(`<span class="hn-moonglow absolute" ${at(0.59, 0.015, 0.3, 0.17)}></span>`);
            parts.push(dots('hn-star', [[0.55, 0.05], [0.63, 0.19], [0.92, 0.05], [0.96, 0.2], [0.06, 0.07], [0.14, 0.18], [0.5, 0.13], [0.03, 0.3]]));
            parts.push(dots('hn-firefly', [[0.22, 0.42], [0.74, 0.47], [0.3, 0.66], [0.68, 0.7], [0.5, 0.36]]));
        }
        return `<div data-nest-scene="${tod}" aria-hidden="true" class="hn-amb pointer-events-none absolute left-0 top-0 h-full w-full">${parts.join('')}</div>`;
    };
    // Popředí: přední okraj mechu v dutině (výřez z pozadí s měkkým horním okrajem) překryje spodek nohou, sova sedí v mechu, ne na něm.
    // Nohy sovy i spodek vejce jsou vždy v 60 % výšky pozadí (fitScene), vrstva má stejné rozměry jako vrstva prostředí.
    // Další hnízda (oddíl 25): v lípě je přední okraj mechu na stejném místě jako v dubu, ve skále přední okraj spleti větviček
    const FRONT_AT = { nest: [0.3, 0.585, 0.4, 0.06], lipa: [0.3, 0.585, 0.4, 0.06], skala: [0.27, 0.6, 0.46, 0.06] };
    const frontHtml = (tod, place = 'nest') => `<div data-nest-scene="front" aria-hidden="true" class="pointer-events-none absolute left-0 top-0 h-full w-full"><span class="hn-front absolute" ${at(...(FRONT_AT[place] || FRONT_AT.nest))} data-bg="${Nest.sceneArt(place, tod)}"></span></div>`;
    // Živé prostředí dalších hnízd (oddíl 25): ve dne paprsky a zrnka prachu, za soumraku a v noci světlušky, v noci měsíční svit
    // a záře u měsíce (poloha měsíce v obrázku), u lípy třpyt na potoce
    const SITE_SCENE = {
        lipa: { moon: [0.74, 0, 0.26, 0.12], water: [[0.08, 0.86], [0.22, 0.9], [0.4, 0.875], [0.58, 0.9], [0.14, 0.95], [0.34, 0.96]] },
        skala: { moon: [0.7, 0.02, 0.26, 0.12], water: [] }
    };
    const siteSceneHtml = (place, tod) => {
        const spec = SITE_SCENE[place];
        const parts = [];
        if (tod === 'den') {
            parts.push(`<span class="hn-ray absolute" ${at(0.3, 0.1, 0.5, 0.46)}></span>`);
            parts.push(dots('hn-mote', [[0.42, 0.42], [0.5, 0.36], [0.58, 0.47], [0.47, 0.3], [0.62, 0.38], [0.53, 0.5]]));
        } else if (tod === 'soumrak') {
            parts.push(dots('hn-firefly', [[0.25, 0.62], [0.7, 0.66], [0.4, 0.33], [0.82, 0.52]]));
        } else {
            parts.push(`<span class="hn-moonlight absolute" ${at(0.22, 0.08, 0.6, 0.5)}></span>`);
            parts.push(`<span class="hn-moonglow absolute" ${at(...spec.moon)}></span>`);
            parts.push(dots('hn-firefly', [[0.22, 0.42], [0.74, 0.47], [0.3, 0.66], [0.68, 0.7], [0.5, 0.36]]));
        }
        if (spec.water.length) parts.push(dots(tod === 'soumrak' ? 'hn-star hn-star-warm' : 'hn-star', spec.water));
        return `<div data-nest-scene="${place}-${tod}" aria-hidden="true" class="hn-amb pointer-events-none absolute left-0 top-0 h-full w-full">${parts.join('')}</div>`;
    };
    // Prostředí a přední okraj podle místa (hnízdo v dubu, další hnízda, Vánoční krmítko)
    const ambientHtml = (place, tod) => (place === 'krmitko' ? krmitkoSceneHtml(tod) : Nest.SITES.includes(place) ? siteSceneHtml(place, tod) : sceneHtml(tod));
    // Vánoční krmítko: přední okraj ptačího hnízda na prkénku překryje hýlkovi nožky a spodek bříška (vejci spodek), takže sedí v hnízdě.
    // Vrstva krmitko-<doba>-predek.webp je výřez pozadí KRM_FRONT (x0, y0, x1, y1 v pixelech pozadí 1080 × 1912, scripts/hnizdo-art.py
    // FRONT_BOX) průhledný nad skutečnou horní hranou sena přední části hnízda (odečtenou z obrázku), takže hranice sedí přesně na seně
    const KRM_FRONT = [330, 1029, 776, 1223];
    const krmitkoFrontHtml = (tod) => {
        const [x0, y0, x1, y1] = KRM_FRONT;
        return `<div data-nest-scene="front" aria-hidden="true" class="pointer-events-none absolute left-0 top-0 h-full w-full"><img src="${ART}/krmitko-${tod}-predek.webp" alt="" class="hn-front-krm absolute" ${at(x0 / 1080, y0 / 1912, (x1 - x0) / 1080, (y1 - y0) / 1912)} draggable="false"></div>`;
    };
    // Soví les: lucerny (výřez kývající se kolem háčku a záře), světlušky; vrstva kryje celý obrázek 9 : 16 (voliéra ukazuje výřez 9 : 14)
    const LANTERNS = [[0.325, 0.27], [0.695, 0.553], [0.265, 0.655]];
    // Soví les a lesní cesta podle denní doby (soumrak = původní obrázky; den a noc jsou jejich úpravy se stejnou kompozicí),
    // aby přechod z hnízda ani obrazovka lesa nepřeskočily ze dne do tmy
    const lesBg = (tod) => `${ART}/${tod === 'soumrak' ? 'sovi-les' : `sovi-les-${tod}`}.webp`;
    const panoBg = (tod) => `${ART}/${tod === 'soumrak' ? 'cesta-do-lesa' : `cesta-do-lesa-${tod}`}.webp`;
    // Okolí voliéry: týž les dokreslený do stran, nahoru i dolů (sovi-les-siroky*, docs/OBRAZKY.md oddíl 49), čtverec LES_EXT.w × h,
    // v němž původní obrázek (ow × oh jako sovi-les*.webp) leží na (x, y). Prostředek pod voliérou je ve WebP jen plocha (překryje ho voliéra).
    const lesExt = (tod) => `${ART}/${tod === 'soumrak' ? 'sovi-les-siroky' : `sovi-les-siroky-${tod}`}.webp`;
    const LES_EXT = { w: 2160, h: 2160, x: 540, y: 124, ow: 1080, oh: 1912 };
    const lesLight = (tod) => (tod === 'soumrak' ? 'les' : tod);
    // Ve dne lucerny nesvítí a místo světlušek plují zrnka prachu ve slunci; večer a v noci lucerny září a světlušky bloudí
    const forestSceneHtml = (tod) => `<div data-nest-scene="les" aria-hidden="true" class="hn-amb pointer-events-none absolute inset-x-0 top-[-7.143%] h-[114.286%]">
            ${LANTERNS.map(([x, y], i) => `${tod === 'den' ? '' : `<span class="hn-glow hn-flicker hn-a${i} absolute" ${at(x - 0.08, y - 0.045, 0.16, 0.09)}></span>`}<span class="hn-lantern hn-a${i} absolute" ${at(x - 0.035, y - 0.04, 0.07, 0.07)} data-bg="${lesBg(tod)}"></span>`).join('')}
            ${tod === 'den' ? dots('hn-mote', [[0.3, 0.3], [0.62, 0.36], [0.45, 0.5], [0.7, 0.62], [0.36, 0.7], [0.55, 0.24]]) : dots('hn-firefly', [[0.2, 0.3], [0.8, 0.4], [0.45, 0.55], [0.15, 0.78], [0.75, 0.8], [0.55, 0.22]])}
        </div>`;
    // Vánoční krmítko (Nest.sceneArt, výřez obrázku podle scripts/hnizdo-art.py CROPS): ve dne i v noci se na sněhu třpytí pár
    // jiskřiček, za soumraku teple; jen klidné třpytivé tečky (sníh a světýlka přidají o Vánocích ozdoby, decorHtml)
    const krmitkoSceneHtml = (tod) => `<div data-nest-scene="krmitko-${tod}" aria-hidden="true" class="hn-amb pointer-events-none absolute left-0 top-0 h-full w-full">
            ${dots(tod === 'soumrak' ? 'hn-star hn-star-warm' : 'hn-star', [[0.06, 0.422], [0.95, 0.462], [0.9, 0.782], [0.08, 0.822], [0.36, 0.862], [0.66, 0.882], [0.97, 0.662]])}
        </div>`;
    // ----- Vánoční ozdoby (1. 12.–6. 1. podle pražského dne, Nest.isChristmas): padající sníh a blikající řetězy světýlek po větvích.
    // Jen vrstva přes obrázek (obrázky scén zůstávají stejné), souřadnice v obrázku pozadí (0–1): Hnízdo (hnizdo-*), Vánoční krmítko
    // (krmitko-*, výřez) a Soví les (sovi-les*, celý obrázek 9 : 16). Řetěz = lomená čára kotev, mezi kotvami se drát lehce prověsí;
    // žárovky jsou po celé délce v pravidelných rozestupech. Animuje se jen transform a opacity (src/input.css .hn-flake, .hn-bulb),
    // při „omezit pohyb“ sníh stojí na místě a světýlka svítí bez blikání. Vrstva má třídu hn-amb, takže ji přechod do lesa ve
    // vrstvách kamery vynechá (v kopii výchozí obrazovky zůstane). -----
    const LIGHTS = {
        // Hnízdo: girlanda kolem okraje dutiny (zleva dolů pod mech a zpátky nahoru), sova sedí uvnitř a girlanda ji nikdy nepřekryje
        nest: [[[0.1, 0.3], [0.055, 0.4], [0.06, 0.5], [0.12, 0.6], [0.24, 0.672], [0.38, 0.703], [0.5, 0.71], [0.62, 0.703], [0.76, 0.672], [0.86, 0.6], [0.915, 0.5], [0.92, 0.4], [0.885, 0.3]]],
        // Vánoční krmítko: po levém sloupku dolů, podél přední hrany prkénka a po pravém sloupku nahoru
        krmitko: [[[0.22, 0.432], [0.215, 0.662], [0.12, 0.697], [0.35, 0.714], [0.55, 0.722], [0.75, 0.717], [0.98, 0.707], [0.83, 0.667], [0.825, 0.432]]],
        // Další hnízda (oddíl 25): lípa kolem okraje dutiny jako v dubu, skála kolem výklenku a podél přední hrany římsy
        lipa: [[[0.1, 0.3], [0.055, 0.4], [0.06, 0.5], [0.12, 0.6], [0.24, 0.672], [0.38, 0.703], [0.5, 0.71], [0.62, 0.703], [0.76, 0.672], [0.86, 0.6], [0.915, 0.5], [0.92, 0.4], [0.885, 0.3]]],
        skala: [[[0.17, 0.27], [0.13, 0.4], [0.14, 0.53], [0.2, 0.63], [0.34, 0.675], [0.5, 0.69], [0.66, 0.675], [0.8, 0.63], [0.87, 0.53], [0.88, 0.4], [0.84, 0.27]]],
        // Soví les: pod přední hranou každé police (sovy sedí nahoře, řetěz visí pod nimi)
        les: [
            [[0.17, 0.238], [0.48, 0.238]], [[0.53, 0.328], [0.86, 0.328]], [[0.14, 0.405], [0.48, 0.405]],
            [[0.52, 0.503], [0.85, 0.503]], [[0.1, 0.602], [0.48, 0.602]], [[0.52, 0.683], [0.85, 0.683]]
        ]
    };
    // Rozestup žárovek a prověšení drátu (podíl šířky obrázku); obrázek má poměr 9 : 16
    const BULB_GAP = 0.05;
    const SAG = 0.012;
    const strand = (anchors) => {
        const pts = [];
        anchors.forEach((p, i) => {
            if (!i) { pts.push(p); return; }
            const q = anchors[i - 1];
            const len = Math.hypot((p[0] - q[0]) * 9, (p[1] - q[1]) * 16) / 9;
            const steps = Math.max(2, Math.round(len / 0.02));
            for (let k = 1; k <= steps; k++) {
                const t = k / steps;
                // Drát se mezi kotvami prověsí (parabola), u svislých úseků skoro vůbec
                const sag = SAG * Math.min(1, Math.abs(p[0] - q[0]) / 0.08) * 4 * t * (1 - t);
                pts.push([q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t + sag]);
            }
        });
        return pts;
    };
    const bulbsOn = (pts) => {
        const seg = pts.slice(1).map((b, i) => Math.hypot((b[0] - pts[i][0]) * 9, (b[1] - pts[i][1]) * 16) / 9);
        const total = seg.reduce((sum, len) => sum + len, 0);
        const out = [];
        for (let pos = BULB_GAP / 2; pos < total; pos += BULB_GAP) {
            let i = 0;
            let rest = pos;
            while (i < seg.length - 1 && rest > seg[i]) { rest -= seg[i]; i++; }
            const t = seg[i] ? Math.min(1, rest / seg[i]) : 0;
            // Žárovka visí kousek pod drátem
            out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t + 0.004]);
        }
        return out;
    };
    // Vločky: x v obrázku a varianta (velikost, rychlost, zpoždění, výchozí výška při „omezit pohyb“ – src/input.css .hn-f0–.hn-f8)
    const FLAKES = [0.04, 0.13, 0.21, 0.29, 0.36, 0.44, 0.52, 0.6, 0.67, 0.74, 0.81, 0.88, 0.95, 0.09, 0.33, 0.56, 0.78, 0.98];
    const decorHtml = (kind) => {
        const lines = LIGHTS[kind] || [];
        const strands = lines.map(strand);
        const wire = strands.map(pts => `<polyline class="hn-wire" vector-effect="non-scaling-stroke" points="${pts.map(([x, y]) => `${(x * 900).toFixed(1)},${(y * 1600).toFixed(1)}`).join(' ')}"></polyline>`).join('');
        let n = 0;
        const bulbs = strands.flatMap(bulbsOn).map(([x, y]) => `<span class="hn-bulb hn-b${n % 5} hn-t${(n++ * 3) % 7} absolute" ${at(x.toFixed(4), y.toFixed(4))}></span>`).join('');
        const flakes = FLAKES.slice(0, kind === 'les' ? 15 : 18).map((x, i) => `<span class="hn-flake hn-f${i % 9} absolute" ${at(x, 0, 0, 1)}><span></span></span>`).join('');
        return `<div data-nest-decor="${kind}" aria-hidden="true" class="hn-amb hn-xmas pointer-events-none absolute ${kind === 'les' ? 'inset-x-0 top-[-7.143%] h-[114.286%]' : 'left-0 top-0 h-full w-full'}">
            <svg class="hn-wires absolute inset-0 h-full w-full" viewBox="0 0 900 1600" preserveAspectRatio="none" aria-hidden="true" focusable="false">${wire}</svg>${bulbs}${flakes}</div>`;
    };
    // Rozmístění: procenta z data-at, výřez z pozadí přes velikost a polohu obrázku pozadí (CSSOM, ne inline styl v HTML)
    const placeScene = (scope) => {
        scope.querySelectorAll('[data-nest-scene] [data-at], [data-nest-decor] [data-at], [data-nest-layer] [data-at]').forEach(el => {
            const [x, y, w, h] = el.dataset.at.split(',').map(Number);
            el.style.left = `${x * 100}%`;
            el.style.top = `${y * 100}%`;
            if (w) el.style.width = `${w * 100}%`;
            if (h) el.style.height = `${h * 100}%`;
            if (el.dataset.bg && w && h) {
                el.style.backgroundImage = `url("${el.dataset.bg}")`;
                el.style.backgroundSize = `${100 / w}% ${100 / h}%`;
                el.style.backgroundPosition = `${x / (1 - w) * 100}% ${y / (1 - h) * 100}%`;
            }
        });
    };
    // Vrstva Hnízda kryje pozadí tak, jak ho vykreslí object-cover s object-position 50 % 60 % (pozadí 1080 × 1912); sel = které vrstvy
    // (ozdoby se usazují vždy, aby světýlka seděla na větvích; vrstvy prostředí Hnízda volá jen změna velikosti, jako dřív)
    const fitScene = (scope, sel = '[data-nest-scene]') => {
        const stage = scope && scope.querySelector('[data-nest-stage]');
        const layers = stage ? stage.querySelectorAll(sel) : [];
        if (!layers.length) return;
        const rect = stage.getBoundingClientRect();
        const width = Math.max(rect.width, rect.height * 1080 / 1912);
        const height = width * 1912 / 1080;
        layers.forEach(layer => {
            layer.style.width = `${width}px`;
            layer.style.height = `${height}px`;
            layer.style.left = `${(rect.width - width) * 0.5}px`;
            layer.style.top = `${(rect.height - height) * 0.6}px`;
        });
    };
    const BTN = 'btn-3d flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl bg-brand-700 px-3 text-sm font-black text-white disabled:opacity-50';
    // Vzhled lesa (src/input.css .hn-*): pergamen ve světlém, tmavé dřevo v tmavém režimu; hlavní tlačítko zůstává v barvě tématu
    const BTN_SOFT = 'btn-3d-light hn-soft flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl px-3 text-sm font-bold';
    const ROOT = 'hn-root relative flex h-full min-h-0 w-full flex-col gap-2 p-3 short:gap-1.5 short:p-2';
    const CHIP = 'hn-chip flex min-h-[2.75rem] shrink-0 items-center gap-1 rounded-2xl px-2.5 text-sm font-black';
    // Řádek v okně (výběr předmětu, menu, sklad): papírová (dřevěná) destička
    const ROW = 'hn-panel flex min-h-[3.25rem] w-full items-center gap-3 rounded-2xl px-3 py-1.5 text-left';
    const H1 = 'hn-title wrap-anywhere text-[19px] font-black leading-tight';
    const SUB = 'hn-ink-2 wrap-anywhere text-[12px] font-bold leading-tight';
    const HINT = 'hn-ink-2 shrink-0 px-1 text-center text-[11.5px] font-semibold leading-snug';
    const NEED_ITEMS = (need) => Nest.ITEM_IDS.filter(id => Nest.ITEMS[id].need === need);
    // Štítek super vzácného tvora v okně o něm (Nest.SPECIES[…].kind)
    // Animace péče podle potřeby (react v createController)
    const CARE_FX = { hlad: 'feed', cistota: 'bath', nalada: 'play', odpocinek: 'sleep', teplo: 'warm', voda: 'drink' };

    // ----- Inventář pod scénou: záložky potřeb (docs/SOVICKA.md oddíl 20) -----
    // Řádek „Co dnes potřebuje“ je zároveň přepínač zásoby. Záložky potřeb (podle dnešního seznamu péče tvora) mají zelený ukazatel
    // a pečeť hotovo, další druhy věcí (SHELVES) mají místo ukazatele počet. Věc patří do záložky podle vlastností v Nest.ITEMS:
    // need → záložka té potřeby (nový pamlsek s need: 'hlad' se ukáže pod Nakrmit sám, bez úprav tady), cure → Léky, boost a sit →
    // Posilovače. Nový druh věcí = nový řádek v SHELVES: id, název, ikona, barva (třída hn-cat-<id> v src/input.css, jinak medová),
    // has (které věci sem patří) a kind (co karta udělá: useCard a dropOn v createController).
    const SHELVES = [
        { id: 'leky', label: 'Léky', icon: 'heart-pulse', has: (item) => Boolean(item.cure), kind: () => 'cure' },
        { id: 'posily', label: 'Posilovače', icon: 'sparkles', has: (item, c) => Boolean(item.sit) || (Boolean(item.boost) && item.boost === (c.hatched ? 'owl' : 'egg')), kind: (item) => (item.sit ? 'sit' : 'boost') }
    ];
    // Péče zdarma (karta bez předmětu): pomazlení, a po splnění pohrát si a uspat znovu (Nest.REPEAT_NEEDS, jen pro radost)
    // Miska s vodou (od verze 6 pátá povinná potřeba) je vždy zdarma; robot má místo ní olejíček (Nest.waterOf)
    const FREE_CARD = { nalada: { name: 'Pomazlit se', icon: 'hand' }, voda: { name: '', icon: 'droplets', effect: 'Zdarma · peříčko' } };
    const AGAIN_CARD = { nalada: { name: 'Pohladit znovu', icon: 'hand' }, odpocinek: { name: 'Uspat znovu', icon: 'moon' } };
    const REPEAT_DONE = { nalada: 'pohráno', odpocinek: 'vyspáno' };
    // Nemoc ve 4. pádě pro účinek léku („Na rýmu“)
    const ILL_ACC = { bricho: 'bolení bříška', peri: 'svědění peří', stesk: 'stesk', vycerpani: 'vyčerpání', ryma: 'rýmu', zizen: 'žízeň' };
    // Co věc udělá (řádek pod názvem karty): „Hlad +1 · peříčko navíc“, „Na rýmu“, „Růst o den navíc“
    const effectOf = (id, need) => {
        const item = Nest.ITEMS[id];
        if (need) return `${Nest.NEEDS[need].label} +1${item.bonus ? ' · peříčko navíc' : ''}`;
        if (item.cure) return item.cure === '*' ? 'Na každou nemoc' : `Na ${ILL_ACC[item.cure] || 'nemoc'}`;
        if (item.boost) return item.boost === 'egg' ? 'Líhnutí o den dřív' : 'Růst o den navíc';
        if (item.sit) return `Hlídá až ${Nest.SIT_DAYS} dní`;
        return item.note || '';
    };
    // Prázdná záložka: krátce, kde věc vzít; vedle je koupě té nejlevnější (cheapest) a cesta do Tržnice
    const NEED_SOURCE = {
        hlad: 'Nic k jídlu. Krmení dávají Kvíz dne a Dnešní otázky, nebo je v Tržnici.',
        cistota: 'Nic na koupání. Koupel a hřebínek dávají Řazení dne, Skládačka a trénink, nebo jsou v Tržnici.',
        nalada: 'Hračky dávají hry za odměnu, nebo jsou v Tržnici.',
        odpocinek: 'První uspání za den potřebuje lampičku nebo polštářek. Je v denním balíčku za Kvíz dne i v Tržnici.',
        teplo: 'Vejce zahřeje jen pletená dečka. Je v denním balíčku za Kvíz dne i v Tržnici.'
    };
    // Jednopísmenné předložky a spojky nezůstanou na konci řádku („v Tržnici“, „i v balíčku“): nezlomitelná mezera za nimi
    const glue = (text) => String(text).replace(/(?<=^|\s)([vVkKsSzZoOuUaAiI]) /g, '$1\u00a0');
    const cheapest = (ids) => ids.filter(id => Nest.ITEMS[id].price).sort((a, b) => Nest.ITEMS[a].price - Nest.ITEMS[b].price)[0] || '';

    // ----- Oddíl 22 (docs/SOVICKA.md): potřeby navíc, oblíbené věci, výzdoba a foťák -----
    // Potřeby navíc mají jednu společnou záložku Navíc (za potřebami, před Léky): místo ukazatele hvězdička s počtem toho, co dnes
    // ještě čeká, po splnění všeho pečeť. Do „Co dnes potřebuje X/Y“ se nepočítají (jsou jen pro radost a peříčka).
    const EXTRA_TAB = { id: 'navic', label: 'Navíc', icon: 'star' };
    // Animace péče navíc (react): voda kapky, úklid odlétající stébla, zima teplo, učení srdíčka
    const EXTRA_FX = { uklid: 'sweep', zima: 'warm', uceni: 'pet' };
    // Karty potřeb navíc bez předmětu: vlastní obrázek (icons/hnizdo/<art>.webp, docs/OBRAZKY.md oddíl 52), ve skladu nejsou
    // (miska s vodou je od verze 6 základní potřeba se záložkou Napojit, obrázek WATER_ART)
    const EXTRA_CARD = {
        uceni: { name: 'Otázka z kvízu', art: 'predmet-otazka', effect: 'Správně = peříčka' },
        uklid: { name: 'Vymést hnízdo', art: 'predmet-kostet', effect: 'Zdarma · peříčka' }
    };
    const EXTRA_SOURCE = {
        zima: 'V zimě hřeje pletená šála (nespotřebuje se) nebo dečka. Šálu dá Mudrlant, další je v Tržnici.'
    };
    // Výzdoba: vrstva přes pozadí scény za tvorem (pozice nest-photo.js DECO_AT v souřadnicích pozadí, usadí ji fitScene jako ozdoby)
    // Každé místo se zdobí zvlášť (hnízdo v dubu, další hnízda z oddílu 25, krmítko); lípa a skála mají dutinu, resp. výklenek
    // na stejném místě jako dub, takže berou jeho pozice ozdob
    const DECO_PLACE = (place) => (isHome(place) ? place : 'nest');
    const decoGeom = (place) => (place === 'krmitko' ? 'krmitko' : 'nest');
    const decoLayer = (state, place) => {
        const list = Nest.decorOf(state, DECO_PLACE(place));
        if (!list.length) return '';
        const spots = Photo.DECO_AT[decoGeom(place)];
        return `<div data-nest-layer="vyzdoba" aria-hidden="true" class="hn-amb pointer-events-none absolute left-0 top-0 h-full w-full">${list.map(d => `<img src="${esc(Nest.itemArt(d.id))}" alt="" draggable="false" data-deco="${d.id}" data-slot="${d.slot}" class="hn-deco absolute object-contain" ${at(...spots[d.slot])}>`).join('')}</div>`;
    };
    // Nepořádek v hnízdě (úklid čeká): obrázek stébel, větviček a pírek v řadě na mechu kolem nohou, za tvorem (souřadnice pozadí,
    // x, y, šířka, výška; icons/hnizdo/hnizdo-neporadek.webp, docs/OBRAZKY.md č. 1548); ve Vánočním krmítku o kus níž na seně
    const MESS_AT = [0.25, 0.56, 0.5, 0.046];
    // Úrovně nepořádku (Nest.MESS_LEVELS: 4, 7, 14, 20 dní bez úklidu): s každou úrovní přibude další kopie obrázku (převrácená,
    // posunutá), vrstva je hustší a širší; na nejvyšší úrovni (paraziti) je nepořádek navíc tmavší a zanesený
    const MESS_MORE = [[-0.05, -0.012, 'hn-mess-flip'], [0.06, 0.01, ''], [-0.1, 0.006, ''], [0.11, -0.008, 'hn-mess-flip']];
    const messLayer = (place, level = 1) => {
        const [x, y, w, h] = MESS_AT;
        const top = place === 'krmitko' ? y + 0.07 : y;
        const grime = level >= 4 ? ' hn-mess-grime' : '';
        const img = (dx, dy, cls) => `<img src="${ART}/hnizdo-neporadek.webp" alt="" draggable="false" class="hn-mess ${cls}${grime} absolute object-contain" ${at(x + dx, top + dy, w, h)}>`;
        const extra = MESS_MORE.slice(0, level <= 1 ? 0 : level === 2 ? 1 : level === 3 ? 2 : 4);
        return `<div data-nest-layer="neporadek" data-nest-mess="${level}"${level >= 3 ? ' data-nest-dirty' : ''} aria-hidden="true" class="hn-amb pointer-events-none absolute left-0 top-0 h-full w-full">${extra.map(([dx, dy, cls]) => img(dx, dy, cls)).join('')}${img(0, 0, '')}</div>`;
    };
    // Karta Prodat v Tržnici (oddíl 36): kolik věcí na stránce (3 sloupce × 5 řad, vejde se bez posouvání)
    const SELL_PAGE = 15;
    // Kategorie Tržnice (karta Zboží): ať se seznam vejde bez posouvání, je zboží rozdělené jako inventář
    const MARKET_CATS = [
        { id: 'jidlo', label: 'Jídlo', has: (item) => item.need === 'hlad' && !item.tone },
        { id: 'pece', label: 'Péče', has: (item) => item.need === 'cistota' },
        { id: 'hracky', label: 'Hračky', has: (item) => item.need === 'nalada' },
        { id: 'spanek', label: 'Spánek', has: (item) => item.need === 'odpocinek' || item.need === 'zima' },
        { id: 'leky', label: 'Léky', has: (item) => Boolean(item.cure) },
        { id: 'vyzdoba', label: 'Výzdoba', has: (item) => Boolean(item.deco) }
    ];
    // Otázka z kvízu (app.js deps.question, stejná příprava jako Jednohubka) pro učení: krátký text, možnosti a věta k zapamatování.
    // Dlouhý popis se zkrátí po celých větách (nikdy třemi tečkami); otázka bez krátké věty se nehodí (null, vezme se jiná).
    const sentences = (text) => String(text || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ0-9„])/).filter(Boolean);
    const learnFromQuiz = (data) => {
        if (!data || !data.question || !Array.isArray(data.question.choices) || data.question.choices.filter(ch => ch && ch.correct).length !== 1 || data.question.choices.length < 2) return null;
        const first = sentences(data.questionText)[0] || '';
        if (!first || first.length > 200 || !first.includes('[***]')) return null;
        const fact = Nest.cleanFact(first.replace(/\[\*\*\*\]/g, data.name || ''));
        if (!fact) return null;
        return { title: data.question.title || 'Co je to?', text: first.replace(/\[\*\*\*\]/g, '___'), choices: data.question.choices.map(ch => ({ label: String(ch.label), correct: Boolean(ch.correct) })), fact, topic: data.topic || '' };
    };

    // deps: appContent, setScreen, renderHome, renderIcons, updateControlsUI, closePlaceInfo, readJson, writeJson, getDayKey, showDialog, closeDialog,
    // showToast, sound, playDays() (dny hraní), seed() (id účtu nebo ''), changed() (po změně: synchronizace do účtu), reducedMotion(), now()
    const createController = (deps) => {
        let view = null; // 'nest' | 'lipa' | 'skala' (další hnízda, oddíl 25) | 'krmitko' (Vánoční krmítko) | 'forest' | 'market'
        let lastHome = 'nest'; // odkud hráč přišel do Tržnice (hnízdo, nebo krmítko), tam ho vrátí Zpět
        let devXmas = false; // vývojářský náhled vánočních ozdob mimo Vánoce (jen na obrazovce)
        let marketTab = 'zbozi';
        let marketCat = 'jidlo'; // kategorie na kartě Zboží (MARKET_CATS)
        let sellPage = 0; // stránka na kartě Prodat (oddíl 36)
        let sellPick = null; // okno prodeje: { id, n (kolik kusů), sure }
        let forestPage = 0;
        let forestPick = '';
        let forestMove = ''; // sova, které hráč právě vybírá novou větev (Přestěhovat); jinak ''
        let busy = false; // běží líhnutí
        let devCrack = 0; // vývojářský náhled prasklin na vejci (0–3, jen na obrazovce)
        let pendingEvents = [];
        let justDone = ''; // potřeba, která se právě splnila (fajfka se odškrtne s animací)
        // Vybraná záložka inventáře (invTab) a tvor, pro kterého platí (invOf); prázdná = výchozí (nemoc → Léky, jinak první nesplněná potřeba)
        let invTab = '';
        let invOf = '';
        let dropIn = false; // vejce právě přišlo do hnízda (spadne do mechu)
        const levels = {}; // poslední ukázané hodnoty ukazatelů potřeb (plní se plynule od nich)
        const now = () => (deps.now ? deps.now() : Date.now());
        // Proměna do další fáze, která právě běží (oddíl 26): { skip }; nové vykreslení ji dokončí
        let morph = null;
        const stopMorph = () => { if (morph) { const m = morph; morph = null; m.skip(); } };
        const today = () => deps.getDayKey();
        // Obrazovka hnízda, nebo Vánočního krmítka: s kým se právě pečuje (Nest.care … place)
        const here = () => (isHome(view) ? view : 'nest');
        const hereId = (state) => Nest.homeId(state, here());
        // Vánoční ozdoby (sníh, světýlka): 1. 12.–6. 1. podle pražského dne, ve vývojářském režimu i na zkoušku
        const christmas = () => devXmas || Nest.isChristmas(today());
        const calm = () => (deps.reducedMotion ? deps.reducedMotion() : false);
        // Krátké hlášky Hnízda. Když čeká nebo je otevřené okno Objev (openFound), počkají, až ho hráč zavře, ať ho nic nepřebije
        let foundWait = null; // { queue: [hlášky] }
        const toast = (text) => { if (foundWait) foundWait.queue.push(text); else deps.showToast(text); };
        const load = () => Nest.parse(deps.readJson(Nest.KEY));
        const save = (state) => { deps.writeJson(Nest.KEY, state); if (deps.changed) deps.changed(); };
        const sound = (name) => { try { if (deps.sound) deps.sound.play(name); } catch (e) { /* bez zvuku */ } };
        // Stav k dnešku: nemoci, dospělost, odlet; události se ukážou v okně (nejdřív ty nejdůležitější)
        // Hráčova témata a hraní (app.js deps.profile) pro schopnosti tvorů vylíhnutých dřív a obor bez kapek (oddíl 23)
        let profiled = false;
        const withProfile = (state) => {
            if (profiled || !deps.profile) return state;
            profiled = true;
            try { return Nest.setProfile(state, deps.profile()); } catch (error) { return state; }
        };
        const current = () => {
            const state = withProfile(load());
            if (!Nest.started(state)) return state;
            const result = Nest.settle(state, today(), now());
            if (JSON.stringify(result.state) !== JSON.stringify(state)) save(result.state);
            if (result.events.length) pendingEvents.push(...result.events);
            return result.state;
        };
        const root = () => deps.appContent.firstElementChild;
        // Vánoční ozdoby běží podle společných hodin dokumentu (startTime 0, pak už jen zpoždění vločky): kopie obrazovky v přechodu
        // do lesa či do krmítka má vločky a světýlka přesně tam, kde byly, takže na začátku přechodu nic neposkočí. Kopie přechodu
        // do lesa se srovnají, jakmile se jeho vrstva objeví v dokumentu (přechod samotný se tím nemění).
        const DECOR_ANIM = '[data-nest-decor] .hn-flake, [data-nest-decor] .hn-flake > span, [data-nest-decor] .hn-bulb';
        const syncDecor = (scope) => {
            if (!scope || !scope.querySelectorAll) return;
            scope.querySelectorAll(DECOR_ANIM).forEach(el => {
                if (el.getAnimations) el.getAnimations().forEach(anim => { try { anim.startTime = 0; } catch (e) { /* bez Web Animations */ } });
            });
        };
        if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined' && document.body) {
            new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
                if (node.classList && (node.classList.contains('hn-trip') || node.classList.contains('hn-switch'))) syncDecor(node);
            }))).observe(document.body, { childList: true });
        }

        // ----- Řádek na záložce Dnes -----
        // { art, title, text, cta, hot, label } nebo null (hráč ještě nemá hnízdo a nabídka nečeká)
        const home = () => {
            try {
                const state = current();
                const view = Nest.homeView(state, today(), deps.playDays ? deps.playDays() : 0);
                if (!view) return null;
                if (view.kind === 'offer') return { art: (cls) => img(`${ART}/mudrlant-vejce.webp`, `${cls} object-contain`), title: 'Mudrlant něco našel', text: 'Vejce v lese. Postaráš se o něj?', cta: 'Ukázat', hot: true, offer: true };
                // Oddíl 25: tvorové i v dalších hnízdech (lípa, skála): všichni na jednom řádku, společný seznam péče
                if (view.others && view.others.length) return multiRow(view);
                const k = view.krmitko;
                // Tvor ve Vánočním krmítku: co dnes potřebuje (seznam péče hnízda a krmítka se sčítá)
                const leftOf = (x) => (x ? x.list.total - x.list.done : 0);
                if (view.kind === 'empty' && k) {
                    if (view.sit) return { art: (cls) => thumb(k.c, cls, 'zavrene'), title: `Krmítko · ${k.name}`, text: `Hlídá babička sova do ${shortDate(view.sit.to)}`, cta: 'Otevřít', place: 'krmitko' };
                    if (k.hatchReady) return { art: (cls) => thumb(k.c, cls), title: 'Vánoční krmítko', text: 'Vejce se líhne!', cta: 'Otevřít', hot: true, place: 'krmitko' };
                    const kLeft = leftOf(k);
                    return { art: (cls) => thumb(k.c, cls, k.mood.expr || 'base'), title: `Krmítko · ${k.name}`, text: `${kLeft ? `Co dnes potřebuje ${k.list.done}/${k.list.total}` : k.adult ? 'Nic nepotřebuje' : 'Na dnes hotovo'} · Hnízdo je prázdné`, cta: kLeft ? 'Pečovat' : 'Otevřít', done: !kLeft && !k.sick.length, hot: Boolean(kLeft) && k.sick.length > 0, place: 'krmitko' };
                }
                if (view.kind === 'empty') return { art: (cls) => img(`${ART}/ikona-hnizdo.webp`, `${cls} object-contain`), title: 'Hnízdo', text: 'Hnízdo je prázdné · Vložit vejce', cta: 'Vložit', empty: true };
                const v = view.view;
                const c = v.c;
                if (k) {
                    // Hnízdo i Vánoční krmítko: oba obrázky (krmítko menší v rohu), jeden společný seznam péče
                    const art = (cls) => `<span class="relative inline-block ${cls}">${thumb(c, 'absolute inset-0 h-full w-full', view.sit ? 'zavrene' : 'base')}<span class="absolute -bottom-1 -right-1.5 h-[62%] w-[62%]">${thumb(k.c, 'absolute inset-0 h-full w-full', view.sit ? 'zavrene' : 'base')}</span></span>`;
                    const title = `Hnízdo · ${v.name} a ${k.name}`;
                    if (view.sit) return { art, title, text: `Hlídá babička sova do ${shortDate(view.sit.to)}`, cta: 'Otevřít' };
                    if (v.hatchReady || k.hatchReady) return { art, title, text: 'Vejce se líhne!', cta: 'Otevřít', hot: true, place: v.hatchReady ? 'nest' : 'krmitko' };
                    const nLeft = leftOf(v);
                    const kLeft = leftOf(k);
                    const total = v.list.total + k.list.total;
                    const done = v.list.done + k.list.done;
                    const sick = v.sick.length > 0 || k.sick.length > 0;
                    const where = nLeft && kLeft ? 'hnízdo i krmítko' : kLeft ? `krmítko: ${k.mood.text.toLowerCase()}` : nLeft ? v.mood.text : 'hnízdo i krmítko';
                    const status = nLeft + kLeft ? `Co dnes potřebuje ${done}/${total}` : total ? 'Na dnes hotovo' : 'Nic nepotřebují';
                    return { art, title, text: `${status} · ${where}`, cta: nLeft + kLeft ? 'Pečovat' : 'Otevřít', done: !(nLeft + kLeft) && !sick, hot: Boolean(nLeft + kLeft) && sick, place: !nLeft && kLeft ? 'krmitko' : 'nest' };
                }
                if (view.sit) return { art: (cls) => thumb(c, cls, 'zavrene'), title: `Hnízdo · ${v.name}`, text: `Hlídá babička sova do ${shortDate(view.sit.to)}`, cta: 'Otevřít' };
                if (v.adult) return { art: (cls) => thumb(c, cls), title: `Hnízdo · ${v.name}`, text: `${adultWord(c)} · nic nepotřebuje`, cta: 'Otevřít', done: true };
                if (v.hatchReady) return { art: (cls) => thumb(c, cls), title: 'Hnízdo', text: 'Vejce se líhne!', cta: 'Otevřít', hot: true };
                const left = v.list.total - v.list.done;
                const status = left ? `Co dnes potřebuje ${v.list.done}/${v.list.total}` : 'Na dnes hotovo';
                return { art: (cls) => thumb(c, cls, v.mood.expr || 'base'), title: `Hnízdo · ${v.name}`, text: `${status} · ${v.mood.text}`, cta: left ? 'Pečovat' : 'Otevřít', done: !left && !v.sick.length, hot: Boolean(left) && v.sick.length > 0 };
            } catch (error) { return null; }
        };

        // Řádek na Dnes s více hnízdy (oddíl 25): obrázek prvního tvora a v rozích malí ostatní, jména všech, jeden společný seznam
        // „Co dnes potřebuje X/Y“ a kde ještě něco čeká (dub, lípa, skála, krmítko); vede tam, kde čeká péče, líhnutí, nebo prázdné hnízdo
        const MINI = ['-bottom-1 -right-1.5 h-[55%] w-[55%]', '-bottom-1 -left-1.5 h-[50%] w-[50%]', '-right-1.5 -top-1 h-[46%] w-[46%]'];
        const multiRow = (view) => {
            const list = view.homes.filter(h => h.view);
            const sitExpr = view.sit ? 'zavrene' : '';
            const art = (cls) => `<span data-row-multi class="relative inline-block ${cls}">${thumb(list[0].view.c, 'absolute inset-0 h-full w-full', sitExpr || list[0].view.mood.expr || 'base')}${list.slice(1, 4).map((h, i) => `<span class="absolute ${MINI[i]}">${thumb(h.view.c, 'absolute inset-0 h-full w-full', sitExpr || 'base')}</span>`).join('')}</span>`;
            const names = list.map(h => (h.view.c.hatched ? h.view.name : 'vejce'));
            const title = `Hnízda · ${names.length > 1 ? `${names.slice(0, -1).join(', ')} a ${names[names.length - 1]}` : names[0]}`;
            if (view.sit) return { art, title, text: `Hlídá babička sova do ${shortDate(view.sit.to)}`, cta: 'Otevřít', place: list[0].place };
            const ready = list.find(h => h.view.hatchReady);
            if (ready) return { art, title, text: 'Vejce se líhne!', cta: 'Otevřít', hot: true, place: ready.place };
            const total = list.reduce((n, h) => n + h.view.list.total, 0);
            const done = list.reduce((n, h) => n + h.view.list.done, 0);
            const left = list.filter(h => h.view.list.done < h.view.list.total);
            const sick = list.some(h => h.view.sick.length > 0);
            const short = (p) => Nest.SITE_INFO[p].short.toLowerCase();
            const status = left.length ? `Co dnes potřebuje ${done}/${total}` : total ? 'Na dnes hotovo' : 'Nic nepotřebují';
            const where = left.length ? left.map(h => short(h.place)).join(', ') : view.empty.length ? `prázdné hnízdo: ${view.empty.map(short).join(', ')}` : '';
            return {
                art, title, text: where ? `${status} · ${where}` : status, cta: left.length ? 'Pečovat' : view.empty.length ? 'Vložit' : 'Otevřít',
                done: !left.length && !sick, hot: left.length > 0 && sick, place: left.length ? left[0].place : view.empty.length ? view.empty[0] : list[0].place
            };
        };

        // ----- Společné kousky -----
        // Návrat do Hnízda z Tržnice a Sovího lesa (vedle peříček v záhlaví)
        // Tlačítka přímo na obrázku scény (Soví les v hnízdě, Hnízdo v Sovím lese): stejný vzhled i místo vlevo dole
        // Dřevěné cedulky (.hn-plaque); Víc vpravo dole
        const SCENE_BTN = 'hn-plaque absolute bottom-2 left-2 z-10 flex min-h-[2.75rem] items-center gap-1 rounded-xl pl-1 pr-2.5 text-[12.5px] font-black';
        const SCENE_MORE = 'hn-plaque flex min-h-[2.75rem] items-center gap-1 rounded-xl px-2.5 text-[12.5px] font-black';
        // Vpravo dole: Víc (zásoba jako přehled, sklad vajec, hlídání…); věci se používají ze záložek pod scénou (invHtml)
        // (s tvorem či vejcem ve scéně i Foťák: fotka na sdílení, oddíl 22)
        const sceneMore = (photo = false) => `<div class="absolute bottom-2 right-2 z-10 flex items-end gap-1.5">
                ${photo ? `<button type="button" data-action="nest-photo" aria-label="Foťák: fotka na sdílení" class="hn-plaque flex min-h-[2.75rem] min-w-[2.75rem] items-center justify-center rounded-xl px-1.5">${img(`${ART}/ikona-fotak.webp`, 'h-8 w-8 object-contain')}</button>` : ''}
                <button type="button" data-action="nest-menu" aria-label="Další možnosti: zásoba, sklad vajec, hlídání" class="${SCENE_MORE}"><i data-lucide="ellipsis" class="h-4 w-4"></i>Víc</button>
            </div>`;
        const homeSceneBtn = () => `<button type="button" data-action="nest-home" aria-label="Zpět do Hnízda" class="${SCENE_BTN}"><i data-lucide="bird" class="ml-1.5 h-4 w-4"></i>Hnízdo</button>`;
        const homeChip = () => `<button type="button" data-action="nest-home" aria-label="Zpět do Hnízda" class="${CHIP} !pl-1.5">${img(`${ART}/ikona-hnizdo.webp`, 'h-7 w-7 -my-1 object-contain')}<span>Hnízdo</span></button>`;
        const featherChip = (state, action = 'nest-market') => `<button type="button" data-action="${action}" data-nest-feathers aria-label="Peříčka: ${Nest.balance(state).feathers}. Otevřít Tržnici" class="${CHIP}">${feather('h-6 w-6 -my-1')}<span class="tabular-nums">${Nest.balance(state).feathers}</span></button>`;
        const progressBar = (pct, cls = 'hn-fill-honey') => `<span class="hn-track block h-1.5 min-w-0 flex-1 overflow-hidden rounded-full" aria-hidden="true"><span class="block h-full w-0 rounded-full ${cls}" data-progress="${Math.max(0, Math.min(100, pct))}"></span></span>`;
        const fills = (scope) => scope.querySelectorAll('[data-fill]').forEach(el => { el.style.setProperty('--p', Number(el.dataset.fill) / 100); el.style.setProperty('--p0', Number(el.dataset.fillFrom) / 100); });
        // Proměna do další fáze (oddíl 26): stará podoba ve scéně, pak světlo a jiskry, pak nová podoba s hláškou. Hned se zapíše, že
        // ji hráč viděl (Nest.markGrown), ať se nezopakuje; okno dospělosti a odhalení karty počkají, až proměna skončí (nebo ji hráč
        // přeskočí klepnutím).
        const startMorph = (wrap) => {
            const spot = wrap && wrap.querySelector('.hn-morph-pre[data-owl-id]');
            if (!spot || !Promena) return;
            const state = load();
            const id = spot.dataset.owlId;
            const step = Nest.growStep(state, id);
            if (!step) { spot.classList.remove('hn-morph-pre'); return; }
            const marked = Nest.markGrown(state, id);
            if (marked.ok) save(marked.state);
            const c = state.c[id];
            busy = true;
            morph = Promena.run(spot, wrap.querySelector('[data-nest-stage]'), {
                c, steps: step.steps, scales: Nest.SCALES, scale: Nest.scaleOf(c), calm: calm(), sound: () => sound('nestHatch'),
                done: () => {
                    morph = null;
                    busy = false;
                    if (!view || !isHome(view)) return;
                    showEvents();
                    if (!(typeof document !== 'undefined' && document.getElementById('dialog-overlay'))) revealCards();
                }
            });
        };
        const paint = (html, name) => {
            preDrop();
            stopMorph();
            finishPage();
            stopLife();
            deps.setScreen('nest');
            if (deps.closePlaceInfo) deps.closePlaceInfo();
            const before = root();
            const same = before && before.dataset && before.dataset.nestScreen;
            deps.appContent.innerHTML = html;
            const wrap = root();
            // Překreslení téže obrazovky (po péči, nákupu) bez prolnutí celé obrazovky, ať běží jen animace sovy a efektů
            if (same && wrap.dataset.nestScreen === same) wrap.classList.remove('fade-in');
            wrap.querySelectorAll('[data-progress]').forEach(bar => { bar.style.width = `${bar.dataset.progress}%`; });
            wrap.querySelectorAll('[data-scale]').forEach(el => { el.style.setProperty('--hn-scale', el.dataset.scale); });
            // Ukazatele potřeb se plynule naplní od poslední ukázané hodnoty (transform: scaleX, src/input.css .hn-fill)
            fills(wrap);
            deps.renderIcons(deps.appContent);
            tint(deps.appContent);
            placeScene(deps.appContent);
            syncDecor(deps.appContent);
            // Přejetí prstem mezi hnízdy (oddíl 25), jen když je kam (scéna pak má touch-action: pan-y, src/input.css)
            if (isHome(name)) { const stage = wrap.querySelector('[data-nest-stage]'); if (stage && shownPlaces(load()).length > 1) stage.dataset.nestSwipe = '1'; }
            deps.appContent.scrollTo(0, 0);
            deps.updateControlsUI();
            if (name === 'forest') { fitForest(); forestLife(); }
            if (isHome(name)) nestLife();
            // Naučená věta v bublině (oddíl 22): občas při příchodu na obrazovku, ne po každém překreslení
            if ((isHome(name)) && !(same && wrap.dataset.nestScreen === same)) maybeSay();
            if (name === 'forest' || name === 'nest') setTimeout(preloadTrip, 400);
            else fitScene(wrap);
            if (name === 'nest') setTimeout(warmForestExt, 450);
            // Vánoční ozdoby i živé prostředí (listy, paprsky, prach…) sedí na obrázku pozadí: listy jsou výřezy z pozadí a na nesrovnané
            // vrstvě by ukázaly zmáčknutý kus obrázku (světlá skvrna kolem listu); přední okraj hnízda (front) zůstává, jak byl
            fitScene(wrap, '[data-nest-decor], [data-nest-layer], .hn-amb[data-nest-scene]');
            if (isHome(name)) setTimeout(preloadSwitch, 500);
            // Kopie ostatních míst pro plynulý posun mezi hnízdy (Předem připravená místa)
            if (isHome(name) && !calm()) preSchedule();
            // Proměna tvora běží dřív než okno dospělosti a odhalení karty (busy je odloží, startMorph je pak ukáže)
            startMorph(wrap);
            showEvents();
            // Oddíl 24: nová karta (dospělost, milník) se odhalí, když není otevřené jiné okno
            if (!(typeof document !== 'undefined' && document.getElementById('dialog-overlay'))) revealCards();
        };

        // ----- Hnízdo a Vánoční krmítko (stejná obrazovka, place = 'nest' | 'krmitko') -----
        // Cedulka vpravo nahoře na scéně: z Hnízda do Vánočního krmítka (když ho hráč má) a zpátky. Obrázek toho, kdo tam bydlí,
        // a zlatá tečka, když tam dnes něco čeká (seznam péče, líhnutí).
        // Všechny cedulky míst stejně velké (čtverec 2,75 rem): obrázek tvora, nebo místa, zlatá tečka v rohu, popisek v aria-label
        const SWITCH_BTN = 'hn-plaque hn-place-btn pointer-events-auto relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl p-1';
        // Oddíl 25: s dalšími hnízdy jsou vpravo nahoře pod sebou cedulky všech ostatních míst (pořadí dub → lípa → skála → krmítko,
        // stejné jako tečky pod scénou) s obrázkem tvora či místa a zlatou tečkou, když tam dnes něco čeká; posun obrazovky jde směrem
        // podle pořadí míst. Mezi místy jde i přejet prstem (swipe, viz Přejetí prstem mezi hnízdy). Pod scénou je tečkový ukazatel, kde hráč je (placeDots).
        const shownPlaces = (state) => Nest.HOMES.filter(place => (place === 'krmitko' ? Nest.krmitkoShown(state) : Nest.siteBuilt(state, place)));
        const placeLabel = (state, place) => (place === 'nest' ? (Nest.builtNests(state).length > 1 ? 'Dub' : 'Hnízdo') : Nest.SITE_INFO[place].short);
        const placeThumb = (place, cls) => `<span class="hn-place-thumb relative ${cls} shrink-0 overflow-hidden rounded-lg">${img(Nest.sceneArt(place, timeOfDay(pragueHour())), 'absolute inset-0 h-full w-full object-cover object-[50%_60%]')}</span>`;
        // Vpravo nahoře: cedulky dalších míst a pod nimi neotevřené balíčky karet (oddíl 32: s počtem, klepnutí otevře nejstarší)
        const switchPlaque = (state, place) => {
            const places = shownPlaces(state);
            const packs = Pack ? Nest.pendingPacks(state) : [];
            if (places.length < 2 && !packs.length) return '';
            const others = places.length < 2 ? [] : places.filter(p => p !== place);
            const pack = packs.length ? `<button type="button" data-action="nest-pack" data-nest-packs="${packs.length}" aria-label="${esc(`Balíček karet${packs.length > 1 ? `: ${packs.length}` : ''}. Otevřít`)}" class="${SWITCH_BTN} hn-pack-btn">${Pack.packIcon(Nest.packView(state, packs[0]).kind, 'h-9 w-[1.6rem]')}${packs.length > 1 ? `<span aria-hidden="true" class="absolute -bottom-1 -right-1 rounded-full bg-amber-500 px-1 text-[0.65rem] font-black leading-4 text-white">${packs.length}</span>` : '<span aria-hidden="true" class="hn-due absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full"></span>'}</button>` : '';
            return `<div data-place-switch class="pointer-events-none absolute right-2 top-2 z-10 flex flex-col items-end gap-1.5">${others.map(to => switchOne(state, to)).join('')}${pack}</div>`;
        };
        const switchOne = (state, to) => {
            const id = Nest.homeId(state, to);
            const v = id ? Nest.creatureView(state, id, today()) : null;
            const due = Boolean(v) && !Nest.activeSit(state, today()) && (v.hatchReady || v.list.done < v.list.total);
            const art = v ? thumb(v.c, 'h-9 w-9 shrink-0') : to === 'nest' ? img(`${ART}/ikona-hnizdo.webp`, 'h-9 w-9 shrink-0 object-contain') : placeThumb(to, 'h-9 w-9');
            const name = to === 'krmitko' ? 'Vánoční krmítko' : to === 'nest' ? (Nest.builtNests(state).length > 1 ? 'Hnízdo v dubu' : 'Zpět do Hnízda') : Nest.SITE_INFO[to].name;
            const label = `${name}${v ? `: ${v.name || (v.c.hatched ? 'tvor' : 'vejce')}` : ''}${due ? ', dnes čeká na péči' : ''}`;
            return `<button type="button" data-action="nest-switch" data-to="${to}" aria-label="${esc(label)}" title="${esc(placeLabel(state, to))}" class="${SWITCH_BTN}">${art}${due ? '<span aria-hidden="true" data-switch-due class="hn-due absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full"></span>' : ''}</button>`;
        };
        // Tečky pod scénou: která místa hráč má a kde je (jen obrázek, pořadí jako posun)
        const placeDots = (state, place, raised = false) => {
            const places = shownPlaces(state);
            if (places.length < 2 || Nest.builtNests(state).length < 2) return '';
            return `<span data-place-dots aria-hidden="true" class="hn-dots pointer-events-none absolute ${raised ? 'bottom-[3.6rem]' : 'bottom-3.5'} left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full px-2 py-1">${places.map(p => `<span class="hn-dot${p === place ? ' hn-dot-on' : ''} block rounded-full"></span>`).join('')}</span>`;
        };
        // Cedulka Stavba (oddíl 25) v hnízdě v dubu pod cedulkou míst: kolik je hotovo a zlatá tečka, když jde postavit další etapu
        // (dole uprostřed mezi Sovím lesem a Víc: v rozích nahoře visí ozdoby a cedulka míst)
        const buildPlaque = (state, place) => {
            if (place !== 'nest' || !Nest.building(state)) return '';
            const b = Nest.buildInfo(state, today());
            return `<button type="button" data-action="nest-build" aria-label="${esc(`Stavba hnízda ${b.info.where}: hotovo ${b.pct} %${b.can ? ', další etapa jde postavit' : ''}`)}" class="hn-plaque absolute bottom-2 left-1/2 z-10 flex min-h-[2.75rem] -translate-x-1/2 items-center gap-1 rounded-xl pl-1 pr-2 text-[12.5px] font-black">${img(`${ART}/predmet-vetvicky.webp`, 'h-8 w-8 -my-1 shrink-0 object-contain')}<span class="tabular-nums">${b.pct} %</span>${b.can ? '<span aria-hidden="true" data-build-ready class="hn-due -ml-0.5 h-2 w-2 shrink-0 self-start rounded-full"></span>' : ''}</button>`;
        };
        const owlStage = (state, v, place = 'nest') => {
            const c = v.c;
            const tod = timeOfDay(pragueHour());
            const bg = img(Nest.sceneArt(place, tod), 'absolute inset-0 h-full w-full object-cover object-[50%_60%]') + ambientHtml(place, tod);
            const sit = Nest.activeSit(state, today());
            // Měkká záře kolem tvora, když hráč táhne lék nebo jinou věc (silnější, když je věc nad ním; cureDrag)
            const aim = !sit ? '<span data-cure-aim aria-hidden="true" class="hn-cure-aim pointer-events-none absolute"></span>' : '';
            let body;
            if (!c.hatched) {
                // Vejce: kolébá se a „dýchá“, občas se samo zavrtí či poskočí (čím blíž líhnutí, tím častěji: hn-egg-l0–l3), podle vzácnosti
                // odlesk přejíždějící po skořápce, třpyt a záře, u zlatavých a mramorovaných duhový lesk
                const level = v.hatchReady ? 3 : v.info.pct >= 80 ? 2 : v.info.pct >= 50 ? 1 : 0;
                const tier = Nest.EGG_SHAPES[c.eg.s] ? Nest.EGG_SHAPES[c.eg.s].tier : 'bezne';
                // Super vzácné vejce: duhová záře, víc jisker a duhový lesk; vzácné zlatavé, mramorované a pruhované jen duhový lesk
                const iris = tier === 'super' || (tier === 'vzacne' && (c.eg.c === 'zlata' || /mramorovane|pruhovane/.test(c.eg.s)));
                const shiny = tier === 'vzacne' || tier === 'super';
                const egg = eggImg(c.eg, 'absolute inset-0 h-full w-full');
                body = `
                    <button type="button" data-action="${v.hatchReady ? 'nest-hatch' : 'nest-pet'}" data-nest-creature="egg" data-tier="${tier}" aria-label="${v.hatchReady ? 'Vejce se líhne. Klepni a pomoz mu' : 'Vejce. Klepni a pohlaď ho'}" class="hn-spot hn-egg-l${level} hn-tier-${tier}${v.dropIn ? ' hn-drop-in' : ''} absolute left-1/2 -translate-x-1/2">
                        ${shiny ? `<span class="hn-egg-aura pointer-events-none absolute" aria-hidden="true"></span>${tier === 'super' ? '<span class="hn-egg-halo pointer-events-none absolute" aria-hidden="true"></span>' : ''}` : ''}
                        ${shadow('0.6')}
                        <span class="hn-scale relative block h-full w-full" data-scale="0.6">${aim}
                            <span class="hn-egg-wobble${v.hatchReady ? ' hn-egg-ready' : ''} relative block h-full w-full">
                                <span class="hn-egg-idle relative block h-full w-full">
                                    <span class="hn-shake relative block h-full w-full">
                                        ${cut(sceneMask(Nest.eggArt(c.eg.s)), `${egg}<span class="hn-sheen absolute inset-0"></span>${iris ? '<span class="hn-iris absolute inset-0"></span>' : ''}`)}
                                        <span data-nest-cracks class="absolute inset-0">${[1, 2, 3].map(n => cut(`${ART}/vejce-praskliny-${n}-vrstva-scena.webp`, img(`${ART}/vejce-praskliny-${n}-vrstva.webp`, `hn-crack hn-crack-${n}${n <= devCrack ? ' hn-shown' : ''} absolute inset-0 h-full w-full object-contain opacity-0`), false)).join('')}</span>
                                    </span>
                                </span>
                            </span>
                        </span>
                        ${shiny ? `<span class="pointer-events-none absolute inset-0" aria-hidden="true">${(tier === 'super' ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3, 4]).map(i => `<span class="hn-sparkle hn-sp${i} absolute">✦</span>`).join('')}</span>` : ''}
                    </button>`;
            } else {
                const expr = sit ? 'zavrene' : v.mood.expr || 'base';
                // Ve dne sova spí, když má na dnes hotovo
                const asleep = !sit && tod === 'den' && v.list.total && v.list.done === v.list.total && !v.sick.length;
                // Smutná či nemocná sova dýchá pomaleji a drží se svěšeně
                const low = ['sick', 'weak', 'sad'].includes(v.mood.id) && !sit;
                body = `
                    <button type="button" data-action="nest-pet" data-nest-creature="owl" data-owl-id="${esc(v.id)}" data-pers="${v.personality ? v.personality.id : ''}"${traitAttr(v)} aria-label="${esc(`${v.name}: ${v.mood.text}. Klepni a pohlaď ${fem(c, 'ji', 'ho')}, podrž a pomazli se`)}" class="hn-spot${low ? ' hn-low' : ''}${asleep || sit ? ' hn-asleep' : ''}${v.morph ? ' hn-morph-pre' : ''}${tod === 'noc' && v.skills && v.skills.sign && v.skills.sign.id === 'uplnek' ? ' hn-moonlit' : ''} absolute left-1/2 -translate-x-1/2">
                        ${shadow(v.scale)}
                        <span class="hn-scale relative block h-full w-full" data-scale="${v.scale}">${aim}
                            <span class="hn-act relative block h-full w-full">
                                <span class="hn-breathe relative block h-full w-full">
                                    <span class="hn-tilt relative block h-full w-full">
                                        <span class="hn-ruffle relative block h-full w-full">
                                            <span class="hn-pet relative block h-full w-full">
                                                ${liveOwlCut(Nest.lookOf(c), v.phase, `
                                                    ${img(Nest.owlArt(Nest.lookOf(c), v.phase), 'absolute inset-0 h-full w-full object-contain', '')}
                                                    ${asleep || expr !== 'base' ? img(Nest.owlArt(Nest.lookOf(c), v.phase, asleep ? 'zavrene' : expr), 'hn-expr absolute inset-0 h-full w-full object-contain') : ''}
                                                    ${asleep || expr === 'zavrene' ? '' : img(Nest.owlArt(Nest.lookOf(c), v.phase, 'zavrene'), 'hn-blink absolute inset-0 h-full w-full object-contain')}
                                                    ${img(Nest.owlArt(Nest.lookOf(c), v.phase, 'stastne'), 'hn-happy absolute inset-0 h-full w-full object-contain opacity-0')}
                                                    ${asleep || expr === 'zavrene' ? '' : img(Nest.owlArt(Nest.lookOf(c), v.phase, 'zavrene'), 'hn-doze absolute inset-0 h-full w-full object-contain opacity-0')}`)}
                                            </span>
                                        </span>
                                    </span>
                                </span>
                            </span>
                            ${v.morph ? Promena.oldHtml(c, v.morph.steps) : ''}
                            ${asleep ? '<span aria-hidden="true" data-nest-zzz class="hn-zzz-wrap pointer-events-none absolute"><span class="hn-zzz block font-black text-white/90">z z z</span></span>' : ''}
                        </span>
                    </button>`;
            }
            const tags = [];
            if (sit) tags.push(`<span class="flex items-center gap-1 rounded-full bg-slate-900/75 py-0.5 pl-0.5 pr-2 text-[11.5px] font-bold text-white">${img(`${ART}/pomocnik-babicka-sova.webp`, 'h-6 w-6 object-contain')}Hlídá babička sova do ${shortDate(sit.to)}</span>`);
            else if (v.sick.length) tags.push(`<span data-nest-sick class="rounded-full bg-rose-700/90 px-2 py-0.5 text-[11.5px] font-bold text-white">${esc(v.sick.map(ill => ill.name).join(', '))}</span>`);
            else if (v.warning) tags.push(`<span data-nest-warning class="rounded-full bg-amber-600/90 px-2 py-0.5 text-[11.5px] font-bold text-white">${esc(v.warning.text)}</span>`);
            else if (!c.hatched && Nest.isSuperEgg(c.eg)) tags.push(`<span data-nest-super-hint class="hn-super-tag rounded-full px-2 py-0.5 text-[11.5px] font-bold">✦ ${esc(v.hint || Nest.EGG_SHAPES[c.eg.s].hint)}</span>`);
            const sw = switchPlaque(state, place);
            const bp = buildPlaque(state, place);
            // Výzdoba za tvorem a nepořádek na mechu, když čeká úklid (oddíl 22)
            const mess = !sit && (v.extras || []).some(extra => extra.id === 'uklid' && !extra.today);
            const messLevel = mess ? Math.max(1, ...(v.extras || []).filter(extra => extra.id === 'uklid').map(extra => extra.mess || 1)) : 0;
            return `
                <div data-nest-stage data-light="${tod}" data-nest-place="${place}" class="relative min-h-[9rem] flex-1 overflow-hidden rounded-[1.4rem] bg-slate-800 shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-700/70">
                    ${bg}
                    ${decoLayer(state, place)}
                    ${mess ? messLayer(place, messLevel) : ''}
                    ${body}
                    ${place === 'krmitko' ? krmitkoFrontHtml(tod) : frontHtml(tod, place)}
                    ${christmas() ? decorHtml(place) : ''}
                    <span data-nest-dim aria-hidden="true" class="hn-dim pointer-events-none absolute inset-0 opacity-0"></span>
                    <span data-nest-fx aria-hidden="true" class="pointer-events-none absolute inset-0"></span>
                    <div data-nest-tags class="pointer-events-none absolute inset-x-2 top-2 flex flex-col items-start gap-1${sw ? ' pr-[3.5rem]' : ''}">${tags.join('')}</div>
                    ${sw}${bp}
                    ${placeDots(state, place, Boolean(bp))}
                    <button type="button" data-action="nest-forest" class="${SCENE_BTN}"><i data-lucide="trees" class="ml-1.5 h-4 w-4"></i>Soví les</button>
                    ${sceneMore(true)}
                </div>`;
        };
        // ----- Inventář pod scénou (SHELVES): řádek „Co dnes potřebuje“ se záložkami a pod ním velké karty věcí vybrané záložky.
        // Kartu jde přetáhnout na tvora (careDrag níže: stejné zvednutí, let do tvora, minutí → návrat), klepnutí funguje jako záloha.
        // Ukazatel potřeby: mech (dost), med, jantar, šípek (málo); plní se plynule od poslední ukázané hodnoty (levels)
        const needBar = (need) => {
            const tone = need.level >= 75 ? 'hn-fill-moss' : need.level >= 50 ? 'hn-fill-honey' : need.level >= 25 ? 'hn-fill-amber' : 'hn-fill-berry';
            const from = levels[need.id];
            levels[need.id] = need.level;
            return `<span class="hn-track block h-1.5 w-full overflow-hidden rounded-full" aria-hidden="true"><span class="hn-fill block h-full w-full origin-left rounded-full ${tone}" data-fill="${need.level}" data-fill-from="${from === undefined ? 0 : from}"></span></span>`;
        };
        // Záložky pro tvora: potřeby z dnešního seznamu (vejce jen Zahřát), pak další druhy věcí
        // (za potřebami záložka Navíc s potřebami navíc, když nějaká dnes je, nebo když tučňák slaví zimu; oddíl 22)
        const invTabs = (v) => [...v.list.needs.map(need => ({ id: need.id, need })), ...((v.extras || []).length || Nest.winterJoke(v.c, today()) ? [{ id: EXTRA_TAB.id, extras: v.extras || [] }] : []), ...SHELVES.map(shelf => ({ id: shelf.id, shelf }))];
        // Výchozí záložka: nemoc → Léky, jinak první nesplněná potřeba (vše hotovo: první potřeba)
        const pickTab = (v, tabs) => {
            if (invOf !== v.id) { invOf = v.id; invTab = ''; }
            if (tabs.some(tab => tab.id === invTab)) return invTab;
            if (v.sick.length) return 'leky';
            const open = v.list.needs.find(need => !need.today);
            if (open) return open.id;
            // Základní péče hotová: potřeby navíc, když dnes ještě něco čeká
            if ((v.extras || []).some(extra => !extra.today) && tabs.some(tab => tab.id === EXTRA_TAB.id)) return EXTRA_TAB.id;
            return v.list.needs[0] ? v.list.needs[0].id : tabs[0].id;
        };
        // Karty záložky: { item, kind (care | cure | boost | sit | buy), need, n, name, icon, effect, ready, why, hot }
        const invCards = (tab, state, v) => {
            const items = Nest.balance(state).items;
            if (tab.need) {
                const need = tab.need;
                // Pohrát si a uspat jde po splnění znovu (jen pro radost: předmět se nespotřebuje); ostatní potřeby jednou za den
                const again = need.today && Nest.REPEAT_NEEDS.includes(need.id);
                // Věci jen pro jiný druh (olejnička, písková koupel…) se neukážou; oblíbená věc, kterou hráč už objevil, má srdíčko
                const fav = (v.favs || {})[need.id];
                const cards = NEED_ITEMS(need.id).filter(id => items[id] > 0 && Nest.fitsSpecies(id, v.c.sp)).map(id => ({
                    item: id, kind: 'care', need: need.id, n: items[id], ready: !need.today || again, why: 'Na dnes už hotovo.', fav: fav === id,
                    effect: `${again ? 'Znovu, nespotřebuje se' : need.today ? 'Na dnes hotovo' : treatEffect(state, id, effectOf(id, need.id))}${fav === id ? ' · oblíbené' : ''}`
                })).sort((a, b) => Number(b.fav) - Number(a.fav));
                const free = again ? AGAIN_CARD[need.id] : !need.today && FREE_CARD[need.id];
                if (free) cards[again ? 'unshift' : 'push']({ item: '', kind: 'care', need: need.id, name: need.id === 'voda' ? Nest.waterOf(v.c.sp).name : free.name, icon: need.id === 'voda' ? need.icon : free.icon, art: need.id === 'voda' && v.c.sp !== 'robot' ? 'predmet-miska-vody' : '', ready: true, effect: again ? 'Zdarma, pro radost' : free.effect || 'Zdarma', free: true });
                return cards;
            }
            if (tab.extras) return extraCards(tab, items, v);
            const shelf = tab.shelf;
            const ids = Nest.ITEM_IDS.filter(id => shelf.has(Nest.ITEMS[id], v.c));
            if (shelf.id === 'leky') {
                // Lék, který teď pomůže, je první a svítí; chybí-li, je první karta jeho koupě
                const helps = (id) => v.sick.some(ill => Nest.ITEMS[id].cure === '*' || Nest.ITEMS[id].cure === ill.id);
                const cards = ids.filter(id => items[id] > 0).map(id => ({ item: id, kind: 'cure', n: items[id], hot: helps(id), ready: helps(id), why: v.sick.length ? 'Tenhle lék teď nepomůže.' : 'Teď není potřeba, nikdo není nemocný.', effect: effectOf(id) }))
                    .sort((a, b) => Number(b.hot) - Number(a.hot));
                const ill = v.sick[0];
                if (ill && cards.length && !cards.some(cd => cd.hot)) cards.unshift({ item: ill.cure, kind: 'buy', ready: true, effect: effectOf(ill.cure) });
                return cards;
            }
            const t = today();
            const sit = Nest.sitInfo(state, t);
            const boostWhy = v.c.boost.includes(t) ? 'Dnes už jeden posilovač byl. Další zase zítra.' : v.sick.length ? 'Nejdřív lék, pak posilovač.' : v.hatchReady ? 'Vejce se už líhne.' : '';
            return ids.filter(id => items[id] > 0 || (Nest.ITEMS[id].sit && sit.freeLeft > 0)).map(id => {
                const kind = shelf.kind(Nest.ITEMS[id]);
                const why = kind === 'boost' ? boostWhy : '';
                return { item: id, kind, n: items[id] || 0, ready: !why, why, effect: kind === 'sit' && !items[id] ? `Zdarma ještě ${sit.freeLeft}×` : effectOf(id) };
            });
        };
        // Karty záložky Navíc (oddíl 22): voda a úklid zdarma (jdou i přetáhnout na tvora), otázka z kvízu (okno), v zimě šála a dečka;
        // tučňák v zimě jen hláška. Hotové jsou zašedlé s „Na dnes hotovo“.
        const extraCards = (tab, items, v) => {
            const cards = [];
            for (const x of tab.extras) {
                if (x.id === 'zima') {
                    if (x.today) { cards.push({ item: '', kind: 'extra', need: 'zima', name: 'V teple', icon: 'thermometer', ready: false, why: 'Na dnes je v teple.', effect: 'Na dnes hotovo' }); continue; }
                    const own = Nest.WINTER_ITEMS.filter(id => items[id] > 0);
                    own.forEach(id => cards.push({ item: id, kind: 'extra', need: 'zima', n: Nest.ITEMS[id].keep ? 0 : items[id], ready: true, effect: Nest.ITEMS[id].keep ? 'Zima · nespotřebuje se' : 'Zima · spotřebuje se' }));
                    if (!own.length) cards.push({ item: 'sala', kind: 'buy', ready: true, effect: 'Hřeje v zimě' });
                    continue;
                }
                const card = EXTRA_CARD[x.id];
                cards.push({
                    item: '', kind: x.id === 'uceni' ? 'learn' : 'extra', need: x.id, name: card.name, art: card.art, ready: !x.today,
                    why: x.id === 'uceni' ? 'Na dnes je naučeno. Další otázka přijde za pár dní.' : 'Na dnes už hotovo.', effect: x.today ? 'Na dnes hotovo' : x.mess >= 4 ? 'Zanesené hnízdo · paraziti' : x.mess === 3 ? 'Hodně nepořádku · hrozí paraziti' : x.mess === 2 ? 'Víc nepořádku' : card.effect, free: x.id !== 'uceni'
                });
            }
            const joke = Nest.winterJoke(v.c, today());
            if (joke) cards.push({ item: '', kind: 'info', name: 'Zima? Hurá!', icon: 'thermometer', ready: false, why: joke, effect: 'Tučňák zimu miluje' });
            return cards;
        };
        // Barevný pamlsek (Nest.ITEMS[…].tone, nest-album.js): k čemu táhne barvu, nebo že teď jen chutná (treatNote)
        const treatEffect = (state, id, base) => {
            const item = Nest.ITEMS[id];
            if (!item.tone) return base;
            const note = treatNote(state, id);
            return `${base} · ${note.startsWith('Barevný pamlsek:') ? note.replace(/^[^:]*:\s*/, '').replace(/\.$/, '') : 'jen chutná'}`;
        };
        const cardHtml = (cd, whom) => {
            const item = cd.item ? Nest.ITEMS[cd.item] : null;
            const name = cd.name || item.name;
            const buy = cd.kind === 'buy';
            const drag = cd.ready && !buy && (cd.item || cd.free) ? ` data-care-drag="${cd.item}" data-care-need="${cd.kind === 'care' || cd.kind === 'extra' ? cd.need : cd.kind}"` : '';
            const label = buy ? `${name}: ${cd.effect}. Koupit za ${item.price} peříček` : `${name}${cd.n ? `, ${cd.n}×` : ''}. ${cd.effect}. ${cd.ready ? (drag ? `Přetáhni na ${whom}, nebo klepni` : 'Klepni') : cd.why}`;
            const art = cd.item ? img(Nest.itemArt(cd.item), 'h-full w-full object-contain') : cd.art ? img(`${ART}/${cd.art}.webp`, 'h-full w-full object-contain') : `<span class="hn-disc flex h-full w-full items-center justify-center rounded-full"><i data-lucide="${cd.icon}" class="h-5 w-5"></i></span>`;
            return `<button type="button" data-action="${buy ? 'nest-buy-item' : 'nest-use'}" data-kind="${cd.kind}" data-item="${cd.item}"${cd.need ? ` data-need="${cd.need}"` : ''} data-ready="${cd.ready ? 1 : 0}"${cd.ready ? '' : ` data-why="${esc(cd.why)}"`}${drag} aria-label="${esc(label)}" class="hn-card hn-card-${buy ? 'buy' : item ? item.tier : 'free'}${cd.hot ? ' hn-card-hot' : ''}${cd.ready ? '' : ' hn-card-off'} relative flex flex-col items-center rounded-xl px-1 pb-1.5 pt-1.5 text-center">
                ${cd.n ? `<span class="hn-card-n absolute right-1.5 top-1 text-[11px] font-black leading-none tabular-nums">${cd.n}×</span>` : ''}
                ${cd.fav ? '<span data-card-fav class="hn-card-fav absolute left-1 top-1 flex h-4 w-4 items-center justify-center rounded-full" aria-hidden="true"><i data-lucide="heart" class="h-2.5 w-2.5"></i></span>' : ''}
                <span class="hn-card-art flex h-10 w-10 shrink-0 items-center justify-center short:h-9 short:w-9">${art}</span>
                <span class="hn-ink mt-0.5 block w-full hyphens-auto wrap-anywhere text-[11.5px] font-black leading-[1.12] short:text-[11px]" lang="cs">${esc(glue(name))}</span>
                <span class="hn-card-fx mt-0.5 flex w-full flex-wrap items-center justify-center gap-x-0.5 hyphens-auto wrap-anywhere text-[10px] font-extrabold leading-[1.15]" lang="cs">${buy ? `${feather('h-3.5 w-3.5')}<span class="tabular-nums">Koupit za ${item.price}</span>` : esc(glue(cd.effect))}</span>
            </button>`;
        };
        // Prázdná záložka: krátká výzva, kde věc získat, koupě té nejlevnější a Tržnice
        const emptyTab = (tab, v) => {
            let text;
            let buy = '';
            let market = true;
            if (tab.need) {
                const need = tab.need;
                text = need.today ? `${need.done}. Na dnes je hotovo.` : NEED_SOURCE[need.id] || NEED_SOURCE.hlad;
                if (!need.today) buy = cheapest(NEED_ITEMS(need.id));
            } else if (tab.id === 'leky') {
                const ill = v.sick[0];
                text = ill ? `Pomůže ${Nest.ITEMS[ill.cure].name.toLowerCase()}. Je v denním balíčku za Kvíz dne i v Tržnici.` : 'Teď nikdo není nemocný. Kdyby přišla nemoc, chybějící lék dá denní balíček za Kvíz dne.';
                if (ill) buy = ill.cure;
            } else {
                text = 'Posilovače jsou vzácné věci. Za hraní přicházejí zhruba jednou za týden.';
                market = false;
            }
            const item = buy ? Nest.ITEMS[buy] : null;
            return `<div data-nest-empty-tab class="flex h-full items-center gap-2 px-1.5">
                <p class="hn-ink-2 min-w-0 flex-1 text-[12px] font-semibold leading-snug">${esc(glue(text))}</p>
                ${buy || market ? `<div class="flex shrink-0 flex-col gap-1.5">
                    ${buy ? `<button type="button" data-action="nest-buy-item" data-item="${buy}" aria-label="${esc(`Koupit: ${item.name} za ${item.price} peříček`)}" class="${BTN} !min-h-[2.5rem] !gap-1 !px-2.5 tabular-nums">${feather('h-4 w-4')}Koupit za ${item.price}</button>` : ''}
                    ${market ? `<button type="button" data-action="nest-market" data-tab="zbozi" class="${BTN_SOFT} !min-h-[2.5rem] !gap-1 !px-2.5">${img(`${ART}/ikona-trznice.webp`, 'h-6 w-6 -my-1 object-contain')}Tržnice</button>` : ''}
                </div>` : ''}
            </div>`;
        };
        const tabHtml = (tab, on, count, alert) => {
            const base = `type="button" role="tab" aria-selected="${on}" data-action="nest-tab" data-tab="${tab.id}"`;
            const look = `hn-itab hn-cat-${tab.id}${on ? ' hn-itab-on' : ''}`;
            const box = 'relative flex flex-1 flex-col items-center justify-center gap-[3px] rounded-xl px-1.5 pb-1.5 pt-1 short:pt-0.5';
            const label = (text) => `<span class="whitespace-nowrap text-[10.5px] font-black leading-none">${text}</span>`;
            if (tab.need) {
                const need = tab.need;
                const again = need.today && Nest.REPEAT_NEEDS.includes(need.id);
                return `<button ${base} data-need="${need.id}" data-done="${need.today ? 1 : 0}"${again ? ' data-again' : ''} aria-label="${esc(`${need.action}: ${need.label} ${need.level} %${need.today ? `, na dnes ${again ? REPEAT_DONE[need.id] : 'hotovo'}` : ''}`)}" class="${look}${on ? '' : need.today ? ' hn-tile-done' : ' hn-tile'} ${box}">
                    <i data-lucide="${need.icon}" class="hn-itab-icon h-4 w-4"></i>${label(esc(need.action))}${needBar(need)}
                    ${need.today ? `<span class="${justDone === need.id ? 'hn-tick ' : ''}hn-seal absolute -right-1 -top-1" aria-hidden="true"><i data-lucide="check" class="h-2.5 w-2.5"></i></span>` : ''}
                </button>`;
            }
            if (tab.extras) {
                // Navíc: hvězdička místo ukazatele, odznak s počtem toho, co dnes čeká; vše hotovo = pečeť (do „Co dnes potřebuje“ se nepočítá)
                const left = tab.extras.filter(extra => !extra.today).length;
                const done = tab.extras.length > 0 && !left;
                return `<button ${base} data-done="${done ? 1 : 0}" aria-label="${esc(`${EXTRA_TAB.label}: ${left ? `${left}× čeká, nepovinné` : done ? 'na dnes hotovo' : 'nic nečeká'}`)}" class="${look}${on ? '' : done ? ' hn-tile-done' : ' hn-tile'} ${box}">
                    <i data-lucide="${EXTRA_TAB.icon}" class="hn-itab-icon h-4 w-4"></i>${label(EXTRA_TAB.label)}<span class="block h-1.5" aria-hidden="true"></span>
                    ${left ? `<span data-tab-count class="hn-itab-n absolute -right-1 -top-1.5 min-w-[1.15rem] rounded-full px-1 text-center text-[9.5px] font-black leading-[1.15rem] tabular-nums">${left}</span>` : done ? `<span class="${justDone && Nest.EXTRA_NEEDS[justDone] ? 'hn-tick ' : ''}hn-seal absolute -right-1 -top-1" aria-hidden="true"><i data-lucide="check" class="h-2.5 w-2.5"></i></span>` : ''}
                </button>`;
            }
            const shelf = tab.shelf;
            return `<button ${base} aria-label="${esc(`${shelf.label}: ${count}×${alert ? ', teď potřeba' : ''}`)}" class="${look}${on ? '' : ' hn-tile'}${alert ? ' hn-itab-alert' : ''} ${box}">
                <i data-lucide="${shelf.icon}" class="hn-itab-icon h-4 w-4"></i>${label(esc(shelf.label))}<span class="block h-1.5" aria-hidden="true"></span>
                ${count ? `<span data-tab-count class="hn-itab-n absolute -right-1 -top-1.5 min-w-[1.15rem] rounded-full px-1 text-center text-[9.5px] font-black leading-[1.15rem] tabular-nums">${count > 99 ? '99+' : count}</span>` : ''}
            </button>`;
        };
        const invHtml = (state, v) => {
            const tabs = invTabs(v);
            const sel = pickTab(v, tabs);
            const whom = cureTarget(v.c);
            const list = v.list;
            const allDone = list.total > 0 && list.done === list.total && !v.sick.length;
            const tabsHtml = tabs.map(tab => {
                const count = tab.shelf ? invCards(tab, state, v).filter(cd => cd.kind !== 'buy').reduce((sum, cd) => sum + (cd.n || 0), 0) : 0;
                return tabHtml(tab, tab.id === sel, count, tab.id === 'leky' && v.sick.length > 0);
            }).join('');
            const cards = invCards(tabs.find(tab => tab.id === sel), state, v);
            const body = cards.length ? `<div data-nest-cards class="hn-inv-row flex h-full gap-1.5 overflow-x-auto overflow-y-hidden overscroll-x-contain">${cards.map(cd => cardHtml(cd, whom)).join('')}</div>` : emptyTab(tabs.find(tab => tab.id === sel), v);
            return `
                <section data-nest-inv data-tab="${sel}" aria-label="Co dnes potřebuje" class="hn-inv hn-cat-${sel} flex shrink-0 flex-col">
                    <h2 class="hn-heading flex items-center gap-1 whitespace-nowrap px-1 pb-1.5 text-[11px] font-black uppercase tracking-[0.08em] short:pb-1"><span class="hn-sprig" aria-hidden="true"></span>${list.total ? `Co dnes potřebuje <span data-nest-count class="hn-count${list.done === list.total ? ' hn-count-done' : ''} ml-0.5 tabular-nums">${list.done}/${list.total}</span>` : 'Zásoba'}${allDone
                        ? '<span class="hn-moss-text ml-auto normal-case tracking-normal">Na dnes je vše hotovo</span>'
                        : `<span data-nest-drag-hint class="hn-ink-2 ml-auto flex items-center gap-1 text-[11px] font-bold normal-case tracking-normal"><i data-lucide="hand" class="h-3.5 w-3.5"></i>Táhni na ${esc(whom)}</span>`}</h2>
                    <div role="tablist" aria-label="Zásoba podle potřeb" class="hn-itabs${tabs.length > 7 ? ' hn-itabs-many hn-itabs-full' : tabs.length > 6 ? ' hn-itabs-many' : ''} relative z-[1] flex gap-1">${tabsHtml}</div>
                    <div role="tabpanel" data-nest-panel class="hn-inv-panel h-[6.75rem] rounded-2xl p-1.5 short:h-[6.1rem]">${body}</div>
                </section>`;
        };
        // Záložka bez překreslení scény (tvor dál dýchá, efekty běží): jen řádek záložek a karty
        const showTab = (tabId) => {
            invTab = tabId;
            const wrap = root();
            const old = wrap && wrap.querySelector('[data-nest-inv]');
            const state = load();
            const id = hereId(state);
            if (!old || !id) { render(); return; }
            old.outerHTML = invHtml(state, Nest.creatureView(state, id, today()));
            const fresh = wrap.querySelector('[data-nest-inv]');
            fresh.classList.add('hn-inv-in');
            deps.renderIcons(fresh);
            fills(fresh);
            const on = fresh.querySelector(`[data-tab="${tabId}"][role="tab"]`);
            if (on && on.focus && deps.appContent.contains(document.activeElement)) on.focus({ preventScroll: true });
        };
        // Klepnutí na kartu (záloha přetažení): stejné akce jako puštění na tvora
        const useCard = (button) => {
            if (button.dataset.ready === '0') { deps.showToast(button.dataset.why || 'Teď to nejde.'); return; }
            const kind = button.dataset.kind;
            const item = button.dataset.item || null;
            if (kind === 'care') doCare(button.dataset.need, item);
            else if (kind === 'cure') giveCure(item);
            else if (kind === 'boost') useBoost(item);
            else if (kind === 'sit') openSit();
            else if (kind === 'extra') doCare(button.dataset.need, item);
            else if (kind === 'learn') openLearn();
        };
        const nestHtml = (place = 'nest') => {
            const state = current();
            const t = today();
            const id = Nest.homeId(state, place);
            const krm = place === 'krmitko';
            // who = id tvora či vejce: jméno nad scénou je tlačítko, které otevře jeho profil (šipka napoví, že jde klepnout)
            const head = (title, sub, pct = null, who = '') => `
                <div class="flex shrink-0 items-center gap-2">
                    <div class="min-w-0 flex-1">
                        <h1 class="${H1}">${who ? `<button type="button" data-action="nest-profile" data-id="${esc(who)}" aria-label="Profil: ${title}" class="hn-name-btn -mx-1 inline-flex max-w-full items-center gap-0.5 rounded-lg px-1 text-left"><span class="min-w-0 wrap-anywhere">${title}</span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>` : title}</h1>
                        <p class="${SUB} mt-0.5">${sub}</p>${pct === null ? '' : `<span class="mt-1 flex w-full max-w-[8rem]">${progressBar(pct)}</span>`}
                    </div>
                    ${featherChip(state)}
                    <button type="button" data-action="nest-market" aria-label="Tržnice" class="${CHIP} !px-1.5">${img(`${ART}/ikona-trznice.webp`, 'h-8 w-8 object-contain')}</button>
                </div>`;
            if (!id && krm) return krmitkoEmptyHtml(state, head);
            // Oddíl 25: s více hnízdy má každé svůj nadpis (Hnízdo v dubu, v lípě, ve skále) a obrazovka id nest-<místo>
            const multi = Nest.builtNests(state).length > 1;
            const placeTitle = multi ? Nest.SITE_INFO[place].name : 'Hnízdo';
            const screenId = place === 'nest' ? 'nest-screen' : `nest-${place}`;
            if (!id) {
                // Prázdné hnízdo: vejce sem nikdy nepřijde samo, vloží ho hráč (ze skladu, nebo koupí v Tržnici); dospělou sovu lze vzít z lesa
                const count = [...Nest.stored(state), ...Nest.waiting(state)].filter(key => Nest.placeOf(state.c[key]) === 'nest').length;
                const adults = Nest.forest(state).filter(f => Nest.placeOf(state.c[f]) === 'nest').length;
                const tod = timeOfDay(pragueHour());
                const hint = count
                    ? `Ve skladu ${count >= 2 && count <= 4 ? 'čekají' : 'čeká'} ${plural(count, 'vejce', 'vejce', 'vajec')}. Vyber, co do hnízda vložíš.`
                    : `Vejce koupíš v Tržnici za peříčka.${adults ? ' Nebo si vezmi dospělou sovu ze Sovího lesa.' : ''}`;
                const sw = switchPlaque(state, place);
                const bp = buildPlaque(state, place);
                return `
                <div id="${screenId}" data-nest-screen="${place}" data-nest-empty class="fade-in ${ROOT}">
                    ${head(placeTitle, 'Hnízdo je prázdné')}
                    <div data-nest-stage data-light="${tod}" data-nest-place="${place}" class="relative min-h-[9rem] flex-1 overflow-hidden rounded-[1.4rem] bg-slate-800 shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-700/70">
                        ${img(Nest.sceneArt(place, tod), 'absolute inset-0 h-full w-full object-cover object-[50%_60%]')}${ambientHtml(place, tod)}${decoLayer(state, place)}
                        <button type="button" data-action="nest-pick-egg" data-place="${place}" aria-label="Vložit vejce do hnízda" class="hn-spot absolute left-1/2 -translate-x-1/2">
                            <span class="hn-scale relative block h-full w-full" data-scale="0.6"><span class="hn-empty-egg absolute flex items-center justify-center"><i data-lucide="plus" class="h-7 w-7 text-white/90"></i></span></span>
                        </button>
                        ${frontHtml(tod, place)}
                        ${christmas() ? decorHtml(place) : ''}
                        ${sw}${bp}
                        ${placeDots(state, place, Boolean(bp))}
                        <button type="button" data-action="nest-forest" class="${SCENE_BTN}"><i data-lucide="trees" class="ml-1.5 h-4 w-4"></i>Soví les</button>
                        ${sceneMore()}
                    </div>
                    <section data-nest-empty-panel aria-label="Hnízdo je prázdné" class="hn-panel flex shrink-0 flex-col gap-1.5 rounded-2xl px-3 py-2">
                        <p class="hn-ink text-[15px] font-black leading-tight">Hnízdo je prázdné</p>
                        <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(hint)}</p>
                        <div class="grid grid-cols-2 gap-2">
                            <button type="button" data-action="nest-pick-egg" data-place="${place}" class="${count ? BTN : BTN_SOFT}"><i data-lucide="archive" class="h-4 w-4"></i>Ze skladu${count ? ` (${count})` : ''}</button>
                            <button type="button" data-action="nest-market" data-tab="vejce" class="${count ? BTN_SOFT : BTN}">${img(`${ART}/ikona-trznice.webp`, 'h-6 w-6 -my-1 object-contain')}Koupit vejce</button>
                        </div>
                    </section>
                </div>`;
            }
            const v = Nest.creatureView(state, id, t);
            // Přechod do další fáze (oddíl 26): tvor, který od posledního pohledu povyrostl, se ve scéně promění (nest-promena.js,
            // spustí startMorph po vykreslení); viděnou fázi má stav (c.ps), takže se proměna nezopakuje ani na jiném zařízení.
            // Líhnutí má vlastní animaci.
            v.morph = Promena && !Nest.activeSit(state, t) ? Nest.growStep(state, id) : null;
            v.dropIn = dropIn;
            dropIn = false;
            const sit = Nest.activeSit(state, t);
            const info = v.info;
            // Podtitulek se zalomí za tečkou: „líhnutí za 5 dní“ drží pohromadě (nezlomitelné mezery), ať na druhém řádku nezůstane samotné „dní“
            const together = (text) => text.replace(/ /g, '\u00a0');
            const sub = !v.c.hatched
                ? (v.hatchReady ? 'Vejce se líhne!' : `${Nest.EGG_TIERS[v.egg.tier]} · ${together(`líhnutí za ${daysText(info.left)}`)}`)
                : info.phase >= 5 ? `${info.name}${v.species ? ` · ${v.species.short}` : ''}` : `${info.name} · ${together(`ještě ${daysText(info.left)}`)}`;
            // Super vzácné vejce má v nadpisu své jméno (Šupinaté vejce…)
            const title = esc(v.c.hatched ? v.name : v.egg.tier === 'super' ? Nest.eggName(v.c.eg) : 'Vejce');
            // Dospělá v hnízdě nic nepotřebuje; do Sovího lesa ji pošle jen hráč (s potvrzením)
            const adultPanel = v.adult && !sit ? `
                <section data-nest-adult aria-label="${esc(adultWord(v.c))}" class="hn-panel flex shrink-0 flex-col gap-1.5 rounded-2xl px-3 py-2">
                    <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(adultWord(v.c))} nic nepotřebuje a nikdy neodletí. Může zůstat tady, nebo se přestěhovat do Sovího lesa. ${krm ? 'Pak bude krmítko volné pro další Vánoční vejce.' : 'Pak bude hnízdo volné pro nové vejce.'}</p>
                    <button type="button" data-action="nest-send" data-id="${esc(id)}" class="${BTN} w-full"><i data-lucide="trees" class="h-4 w-4"></i>Poslat do Sovího lesa</button>
                </section>` : '';
            // Babička sova hlídá: místo zásoby jen zpráva; jinak inventář se záložkami potřeb (invHtml)
            const checklist = sit ? `
                <div class="hn-panel flex shrink-0 items-center gap-2 rounded-2xl px-3 py-2">
                    <span class="hn-ink-2 min-w-0 flex-1 text-[13px] font-semibold leading-snug">Babička sova se stará. Nic se nezhorší, jen se na chvíli zastaví růst.</span>
                    <button type="button" data-action="nest-sit-end" class="${BTN_SOFT} shrink-0">Jsem zpět</button>
                </div>` : invHtml(state, v);
            return `
                <div id="${screenId}" data-nest-screen="${place}" data-nest-place-name="${esc(placeTitle)}" data-nest-phase="${v.phase}" class="fade-in ${ROOT}">
                    ${head(title, esc(sub), v.c.hatched && info.phase < 5 ? info.pct : !v.c.hatched ? info.pct : null, id)}
                    ${owlStage(state, v, place)}
                    ${adultPanel || checklist}
                </div>`;
        };

        // Prázdné Vánoční krmítko: Vánoční tvor jde vložit ze skladu (vejce, mládě u babičky), nebo vzít ze Sovího lesa; jinak jen
        // vysvětlení, odkud Vánoční vejce přichází (bez nabídky koupě: super vzácná vejce v Tržnici nejsou)
        const krmitkoEmptyHtml = (state, head) => {
            const tod = timeOfDay(pragueHour());
            const mine = (w) => Object.keys(state.c).filter(id => state.c[id].w === w && Nest.placeOf(state.c[id]) === 'krmitko');
            const stored = [...mine('wait'), ...mine('sklad')];
            const away = mine('forest');
            const guest = away.length ? state.c[away[0]] : null;
            const hint = stored.length ? `Ve skladu ${stored.length >= 2 && stored.length <= 4 ? 'čekají' : 'čeká'} ${plural(stored.length, 'Vánoční vejce', 'Vánoční vejce', 'Vánočních vajec')}. Vlož ho do krmítka.`
                : guest ? `${guest.name || 'Hýlek'} je v Sovím lese. Do krmítka ${fem(guest, 'ji', 'ho')} můžeš vzít zpátky.`
                : 'Vánoční vejce přináší o Vánocích Kvíz dne. Krmítko na něj počká.';
            return `
                <div id="nest-krmitko" data-nest-screen="krmitko" data-nest-empty class="fade-in ${ROOT}">
                    ${head('Vánoční krmítko', 'Krmítko je prázdné')}
                    <div data-nest-stage data-light="${tod}" data-nest-place="krmitko" class="relative min-h-[9rem] flex-1 overflow-hidden rounded-[1.4rem] bg-slate-800 shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-700/70">
                        ${img(Nest.sceneArt('krmitko', tod), 'absolute inset-0 h-full w-full object-cover object-[50%_60%]')}${krmitkoSceneHtml(tod)}
                        ${stored.length ? `<button type="button" data-action="nest-pick-egg" data-place="krmitko" aria-label="Vložit vejce do krmítka" class="hn-spot absolute left-1/2 -translate-x-1/2">
                            <span class="hn-scale relative block h-full w-full" data-scale="0.6"><span class="hn-empty-egg absolute flex items-center justify-center"><i data-lucide="plus" class="h-7 w-7 text-white/90"></i></span></span>
                        </button>` : ''}
                        ${christmas() ? decorHtml('krmitko') : ''}
                        ${switchPlaque(state, 'krmitko')}
                        <button type="button" data-action="nest-forest" class="${SCENE_BTN}"><i data-lucide="trees" class="ml-1.5 h-4 w-4"></i>Soví les</button>
                        ${sceneMore()}
                    </div>
                    <section data-nest-empty-panel aria-label="Krmítko je prázdné" class="hn-panel flex shrink-0 flex-col gap-1.5 rounded-2xl px-3 py-2">
                        <p class="hn-ink text-[15px] font-black leading-tight">Krmítko je prázdné</p>
                        <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(hint)}</p>
                        ${stored.length ? `<button type="button" data-action="nest-pick-egg" data-place="krmitko" class="${BTN} w-full"><i data-lucide="archive" class="h-4 w-4"></i>Ze skladu (${stored.length})</button>`
                            : guest ? `<button type="button" data-action="nest-bring" data-id="${esc(away[0])}" class="${BTN} w-full"><i data-lucide="trees" class="h-4 w-4"></i>Vzít ze Sovího lesa</button>` : ''}
                    </section>
                </div>`;
        };

        // ----- Soví les -----
        // Bidýlka v obrázku sovi-les (9 : 16, výřez 9 : 14 uprostřed): x a y spodku sovy v procentech
        const PERCHES = [[33, 18], [69, 28.5], [32, 37.5], [71, 49], [29, 60.5], [71, 70]];
        const forestHtml = () => {
            const state = current();
            const t = today();
            const forestTod = timeOfDay(pragueHour());
            const adults = Nest.forest(state);
            // V lese jsou i super vzácní tvorové: texty o „obyvatelích“ místo o sovách
            const mixed = adults.some(id => Nest.isCreatureSp(state.c[id].sp));
            if (forestMove && !(state.c[forestMove] && state.c[forestMove].w === 'forest')) forestMove = '';
            // Větve: každá sova má svou (Nest.forestSlots); při stěhování je navíc jedna prázdná stránka, kdyby byly všechny plné
            const slots = Nest.forestSlots(state);
            const pages = Nest.forestPages(state) + (forestMove ? 1 : 0);
            forestPage = Math.min(forestPage, pages - 1);
            const memories = Nest.memories(state).length;
            const owls = PERCHES.map(([x, y], index) => {
                const slot = forestPage * Nest.PERCHES + index;
                const id = slots[slot];
                // Volná větev: při stěhování se na ní ukáže kroužek, kam sovu posadit
                if (!id) return forestMove ? `<button type="button" data-action="nest-perch" data-slot="${slot}" data-free-perch="${index}" data-x="${x}" data-y="${y}" aria-label="Posadit sem (větev ${index + 1})" class="hn-free-perch absolute"><span class="hn-free-ring absolute" aria-hidden="true"></span></button>` : '';
                const c = state.c[id];
                const gift = Nest.giftReady(state, id, t);
                const pers = Nest.personality(c, id);
                const moving = forestMove === id;
                // Sovy dýchají, mrkají, rozhlížejí se, protřepávají a občas poskočí na místě, každá po svém (forestLife; létání ne)
                return `
                    <button type="button" data-action="nest-owl" data-id="${esc(id)}" data-perch="${index}" data-slot="${slot}" data-pers="${pers ? pers.id : ''}"${traitAttr({ skills: Nest.skillsView(state, id, t) })} aria-label="${esc(forestMove ? (moving ? `${c.name || 'Sova'}: vyber pro ${fem(c, 'ni', 'něj')} jinou větev` : `Vyměnit místo s ${c.name || 'sovou'}`) : `${c.name || 'Sova'}${gift ? ', má pro tebe dárek' : ''}. Klepni a pohlaď ${fem(c, 'ji', 'ho')}`)}" class="hn-perch hn-at${index}${moving ? ' hn-moving' : ''}${forestMove && !moving ? ' hn-swap' : ''} absolute" data-x="${x}" data-y="${y}">
                        ${shadow()}
                        <span class="hn-breathe relative block h-full w-full">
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
                        </span>
                        ${gift ? `<span class="hn-gift pointer-events-none absolute -right-1 -top-1">${img(`${ART}/darek-od-sovy.webp`, 'h-7 w-7 object-contain drop-shadow')}</span>` : ''}
                    </button>`;
            }).join('');
            const pick = forestPick && state.c[forestPick] && state.c[forestPick].w === 'forest' ? forestPick : '';
            const moveBar = forestMove ? `
                    <div data-perch-bar class="hn-panel flex shrink-0 flex-col gap-1.5 rounded-2xl px-2.5 py-1.5">
                        <div class="flex min-w-0 items-center gap-2">${thumb(state.c[forestMove], 'h-10 w-10 shrink-0', 'stastne')}
                        <span class="min-w-0 flex-1"><span class="hn-ink block break-words text-[14px] font-black leading-tight">Kam posadit ${esc(state.c[forestMove].name || 'sovu')}?</span>
                        <span class="hn-ink-2 block text-[11.5px] font-semibold leading-tight">Klepni na volnou větev, nebo na sovu a vymění se. Další větve najdeš na dalších stránkách.</span></span></div>
                        <button type="button" data-action="nest-perch-cancel" class="${BTN_SOFT} w-full">Hotovo</button>
                    </div>` : '';
            const card = moveBar || (pick ? (() => {
                const v = Nest.creatureView(state, pick, t);
                const gift = Nest.giftReady(state, pick, t);
                // Oddíl 26: dospělý se v lese může jednou denně učit (v profilu sovy); čepička napoví, že dnes ještě může
                const canLearn = Nest.wisdomReady(state, pick, t);
                // Jméno, druh a povaha mají celou šířku, tlačítka jsou pod nimi v jednom řádku (slovo se nikdy neláme uprostřed;
                // break-words jen jako poslední záchrana u extrémně dlouhého jména)
                const buttons = [
                    gift ? `<button type="button" data-action="nest-gift" data-id="${esc(pick)}" class="${BTN} min-w-0 flex-1">${img(`${ART}/darek-od-sovy.webp`, 'h-6 w-6 object-contain')}Dárek</button>` : '',
                    Nest.canBringHome(state, pick) ? (Nest.placeOf(v.c) === 'krmitko'
                        ? `<button type="button" data-action="nest-bring" data-id="${esc(pick)}" aria-label="Vzít ${esc(v.name)} do Vánočního krmítka" class="${gift ? BTN_SOFT : BTN} min-w-0 flex-1 !px-2.5"><i data-lucide="bell" class="h-4 w-4"></i>Do krmítka</button>`
                        : `<button type="button" data-action="nest-bring" data-id="${esc(pick)}" aria-label="Vzít ${esc(v.name)} do hnízda" class="${gift ? BTN_SOFT : BTN} min-w-0 flex-1 !px-2.5">${img(`${ART}/ikona-hnizdo.webp`, 'h-6 w-6 -my-1 object-contain')}Do hnízda</button>`) : ''
                ].filter(Boolean);
                return `
                    <div data-forest-card class="hn-panel flex shrink-0 flex-col gap-1.5 rounded-2xl px-2.5 py-1.5">
                        <button type="button" data-action="nest-owl-info" data-id="${esc(pick)}" aria-label="O sově ${esc(v.name)}${canLearn ? ', může se učit' : ''}" class="flex min-h-[2.75rem] w-full min-w-0 items-center gap-2 rounded-xl text-left active:scale-[0.98]">
                        ${thumb(v.c, 'h-10 w-10 shrink-0', 'stastne')}
                        <span class="min-w-0 flex-1"><span data-forest-name class="hn-ink block break-words text-[14px] font-black leading-tight">${esc(v.name)} <span class="hn-ink-2 font-bold">· ${esc(v.species ? v.species.short : 'Sova')}</span> ${Skills.wisdomBadge(v.skills && v.skills.wisdom)}</span>
                        <span class="hn-ink-2 block text-[11.5px] font-semibold leading-tight">${v.personality ? `${esc(v.personality.name)}: ${esc(v.personality.text.toLowerCase())}` : esc(v.species ? v.species.fact : '')}</span></span>
                        ${canLearn ? '<span data-forest-learn class="hn-accent -ml-1 flex shrink-0"><i data-lucide="graduation-cap" class="h-4 w-4"></i></span>' : ''}<i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i>
                        </button>
                        ${buttons.length ? `<div data-forest-actions class="flex gap-1.5">${buttons.join('')}</div>` : ''}
                    </div>`;
            })() : `<p class="hn-ink-2 shrink-0 px-1 text-center text-[12.5px] font-semibold leading-snug">${adults.length ? (mixed ? `Klepni na obyvatele lesa a pohlaď ho. Občas ti přinese dárek.${Nest.canBringHome(state) ? ' Do prázdného hnízda ho můžeš vzít zpátky.' : ''}` : `Klepni na sovu a pohlaď ji. Občas ti přinese dárek.${Nest.canBringHome(state) ? ' Do prázdného hnízda ji můžeš vzít zpátky.' : ''}`) : 'Dospělou sovu sem pošleš z hnízda. Tady nic nepotřebuje a nikdy neodletí.'}</p>`);
            return `
                <div id="nest-forest" data-nest-screen="forest" ${forestMove ? 'data-perch-move' : ''} class="fade-in ${ROOT}">
                    <div class="flex shrink-0 items-center gap-2">
                        <div class="min-w-0 flex-1"><h1 class="${H1}">Soví les</h1>
                        <p class="${SUB}">${adults.length ? `${mixed ? plural(adults.length, 'obyvatel', 'obyvatelé', 'obyvatel') : plural(adults.length, 'sova', 'sovy', 'sov')} ve voliéře` : 'Voliéra dospělých sov'}</p></div>
                        ${featherChip(state)}
                        <button type="button" data-action="nest-memories" class="${CHIP}" aria-label="Vzpomínky: ${memories}"><i data-lucide="feather" class="hn-accent h-4 w-4"></i><span class="tabular-nums">${memories}</span></button>
                    </div>
                    <div data-forest-wrap class="relative flex min-h-[10rem] flex-1 items-center justify-center overflow-hidden rounded-[1.4rem] bg-slate-900">
                        <div data-forest-ext aria-hidden="true" class="pointer-events-none absolute left-0 top-0 h-0 w-0">${img(lesExt(forestTod), 'h-full w-full')}</div>
                        <div data-forest-box data-light="${lesLight(forestTod)}" class="relative h-full overflow-hidden">
                            ${img(lesBg(forestTod), 'absolute inset-0 h-full w-full object-cover')}
                            ${forestSceneHtml(forestTod)}
                            ${christmas() ? decorHtml('les') : ''}
                            ${owls}
                            <span data-nest-fx aria-hidden="true" class="pointer-events-none absolute inset-0"></span>
                        </div>
                        ${homeSceneBtn()}
                        ${pages > 1 ? `<div class="hn-plaque absolute bottom-2 right-2 flex items-center gap-1 rounded-xl">
                            <button type="button" data-action="nest-forest-page" data-dir="-1" ${forestPage === 0 ? 'disabled' : ''} aria-label="Předchozí větve" class="flex h-11 w-11 items-center justify-center disabled:opacity-40"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
                            <span class="text-[12px] font-black tabular-nums">${forestPage + 1}/${pages}</span>
                            <button type="button" data-action="nest-forest-page" data-dir="1" ${forestPage >= pages - 1 ? 'disabled' : ''} aria-label="Další větve" class="flex h-11 w-11 items-center justify-center disabled:opacity-40"><i data-lucide="chevron-right" class="h-5 w-5"></i></button></div>` : ''}
                    </div>
                    ${card}
                </div>`;
        };
        // Voliéra drží poměr stran obrázku (9 : 14), ať sovy sedí na bidýlkách; velikost spočítá prohlížeč z volného místa
        const fitForest = () => {
            const wrap = deps.appContent.querySelector('[data-forest-wrap]');
            const box = deps.appContent.querySelector('[data-forest-box]');
            if (!wrap || !box) return;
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
            forestPage = Math.max(0, forestPage + dir);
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
            blink: (o) => [[o.blink, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], 180]],
            blink2: (o) => [[o.blink, [0, 1, 1, 0, 0, 1, 1, 0].map((opacity, i) => ({ opacity, offset: [0, 0.12, 0.3, 0.42, 0.58, 0.7, 0.88, 1][i] })), 520]],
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
                const o = { perch, look: perch.querySelector('.hn-fo-look'), body: perch.querySelector('.hn-fo-body'), blink: perch.querySelector('.hn-fo-blink'), shadow: perch.querySelector('.hn-shadow'), cut: perch.querySelector('.hn-live'), ...r, lastMove: '' };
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

        // ----- Tržnice -----
        const marketHtml = () => {
            const state = current();
            const t = today();
            const bal = Nest.balance(state);
            const tabs = [['zbozi', 'Zboží'], ['pamlsky', 'Pamlsky'], ['vejce', 'Vejce'], ['sklad', `Sklad ${Nest.stored(state).length}/${Nest.STORE_MAX}`], ['prodat', 'Prodat']];
            let body = '';
            if (marketTab === 'prodat') {
                // Oddíl 36: prodej věcí ze zásoby za 70 % ceny, po SELL_PAGE na stránce (bez posouvání)
                const list = Nest.sellList(state);
                const pages = Math.max(1, Math.ceil(list.length / SELL_PAGE));
                sellPage = Math.min(sellPage, pages - 1);
                const tiles = list.slice(sellPage * SELL_PAGE, (sellPage + 1) * SELL_PAGE).map(({ id, n, price, placed }) => {
                    const item = Nest.ITEMS[id];
                    return `<button type="button" data-action="nest-sell-item" data-item="${id}" aria-label="${esc(`${item.name}: máš ${n}, za kus ${plural(price, 'peříčko', 'peříčka', 'peříček')}${placed ? ', visí v hnízdě' : ''}`)}" class="hn-panel relative flex min-h-[3.3rem] min-w-0 items-center gap-1.5 rounded-xl px-1.5 py-1 text-left short:min-h-[2.9rem]${placed ? ' opacity-70' : ''}">
                        <span class="relative shrink-0">${img(Nest.itemArt(id), 'h-8 w-8 object-contain short:h-7 short:w-7')}<span data-item-count class="hn-badge absolute -bottom-1 -right-1.5 min-w-[1.15rem] rounded-full px-1 text-center text-[9px] font-black leading-[1.15rem] tabular-nums">${n > 99 ? '99+' : n}</span></span>
                        <span class="min-w-0 flex-1"><span class="hn-ink block hyphens-auto wrap-anywhere text-[10.5px] font-black leading-[1.1]" lang="cs">${esc(item.name)}</span><span class="flex items-center gap-0.5 text-[11px] font-black tabular-nums text-gold-700 dark:text-gold-300">+${feather('h-3.5 w-3.5')}${price}${placed ? '<i data-lucide="map-pin" class="hn-ink-2 ml-auto h-3 w-3"></i>' : ''}</span></span>
                    </button>`;
                }).join('');
                const pager = pages > 1 ? `<div data-sell-pager class="flex shrink-0 items-center justify-center gap-2">
                    <button type="button" data-action="nest-sell-page" data-page="${sellPage - 1}" ${sellPage ? '' : 'disabled'} aria-label="Předchozí stránka" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
                    <span class="hn-ink-2 min-w-[3.5rem] text-center text-[12px] font-black tabular-nums">${sellPage + 1} / ${pages}</span>
                    <button type="button" data-action="nest-sell-page" data-page="${sellPage + 1}" ${sellPage < pages - 1 ? '' : 'disabled'} aria-label="Další stránka" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="chevron-right" class="h-5 w-5"></i></button>
                </div>` : '';
                body = list.length ? `<div data-sell-list class="grid min-h-0 flex-1 grid-cols-3 content-start gap-1.5 short:gap-1">${tiles}</div>${pager}
                    <p class="${HINT}">Prodáš za ${Math.round(Nest.SELL_RATE * 100)} % ceny z Tržnice, materiál za ${plural(Nest.MAT_SELL, 'peříčko', 'peříčka', 'peříček')} za kus.</p>`
                    : '<p data-sell-empty class="hn-ink-2 px-1 py-6 text-center text-[13px] font-semibold">Zásoba je prázdná. Věci dávají hry, péče a Kvíz dne.</p>';
            } else if (marketTab === 'pamlsky') {
                body = Album.treatsTab(bal, { hint: HINT, feather: feather('h-4 w-4') });
            } else if (marketTab === 'zbozi') {
                // Barevné pamlsky mají vlastní kartu (Pamlsky), ať je hned vidět, co dělají; zboží je rozdělené do kategorií (MARKET_CATS),
                // ať se vejde bez posouvání i s jídlem, hračkami a výzdobou podle druhu (oddíl 22)
                const cat = MARKET_CATS.find(item => item.id === marketCat) || MARKET_CATS[0];
                const chips = `<div role="tablist" aria-label="Druh zboží" class="flex shrink-0 gap-1">${MARKET_CATS.map(item => `<button type="button" role="tab" data-action="nest-market-cat" data-cat="${item.id}" aria-selected="${item.id === cat.id}" class="${item.id === cat.id ? 'hn-tab-on' : 'hn-tab'} min-h-[2.25rem] min-w-0 flex-1 rounded-xl px-0.5 text-[11px] font-black leading-tight">${esc(item.label)}</button>`).join('')}</div>`;
                body = `${chips}<div data-market-cat="${cat.id}" class="grid min-h-0 flex-1 grid-cols-3 content-start gap-1.5 short:gap-1">${Nest.marketItems(today()).filter(id => !Nest.ITEMS[id].tone && cat.has(Nest.ITEMS[id])).map(id => {
                    const item = Nest.ITEMS[id];
                    const afford = bal.feathers >= item.price;
                    return `<button type="button" data-action="nest-buy" data-item="${id}" ${afford ? '' : 'aria-disabled="true"'} aria-label="${esc(`${item.name}, ${item.price} peříček${item.cure ? `, lék: ${Nest.ILLS[item.cure].name}` : ''}. Máš ${bal.items[id] || 0}`)}" class="hn-panel${item.cure ? ' hn-cure-ring' : ''} relative flex min-h-[3.3rem] min-w-0 items-center gap-1.5 rounded-xl px-1.5 py-1 text-left ${afford ? '' : 'opacity-60'} short:min-h-[2.9rem]">
                        <span class="relative shrink-0">${img(Nest.itemArt(id), 'h-8 w-8 object-contain short:h-7 short:w-7')}${bal.items[id] ? `<span data-item-count class="hn-badge absolute -bottom-1 -right-1.5 min-w-[1.15rem] rounded-full px-1 text-center text-[9px] font-black leading-[1.15rem] tabular-nums">${bal.items[id] > 99 ? '99+' : bal.items[id]}</span>` : ''}</span>
                        <span class="min-w-0 flex-1"><span class="hn-ink block hyphens-auto wrap-anywhere text-[10.5px] font-black leading-[1.1]" lang="cs">${esc(item.name)}</span><span class="flex items-center gap-0.5 text-[11px] font-black tabular-nums text-gold-700 dark:text-gold-300">${feather('h-3.5 w-3.5')}${item.price}</span></span>
                    </button>`;
                }).join('')}</div>
                <p class="${HINT}">Peříčka dostáváš za péči a od dospělých sov. Léky jsou v červeném rámečku.</p>`;
            } else if (marketTab === 'vejce') {
                body = `<div class="flex min-h-0 flex-1 flex-col gap-1.5">${Nest.marketEggs(state, t).map(offer => `
                    <div data-egg-offer="${offer.id}" class="hn-panel${offer.tier === 'vzacne' ? ' hn-rare' : ''} flex min-h-0 flex-1 items-center gap-3 rounded-2xl px-3 py-1.5">
                        ${eggImg(offer.eg, 'hn-egg-pick h-14 w-14 shrink-0 short:h-11 short:w-11')}
                        <span class="min-w-0 flex-1"><span class="hn-ink block text-[14px] font-black leading-tight">${esc(Nest.EGG_TIERS[offer.tier])}</span><span class="hn-ink-2 block text-[11.5px] font-semibold leading-snug">${esc(Nest.EGG_COLORS[offer.eg.c])} · co se vylíhne, je překvapení</span></span>
                        ${offer.sold ? '<span class="hn-moss-text shrink-0 text-[12px] font-black">Koupeno</span>' : `<button type="button" data-action="nest-buy-egg" data-offer="${offer.id}" ${bal.feathers >= offer.price ? '' : 'aria-disabled="true"'} class="${bal.feathers >= offer.price ? BTN : BTN_SOFT} shrink-0 tabular-nums ${bal.feathers >= offer.price ? '' : 'opacity-60'}">${feather('h-4 w-4')}${offer.price}</button>`}
                    </div>`).join('')}</div>
                <p class="${HINT}">Nabídka se mění každý den. Co se z vejce vylíhne, je vždycky překvapení.</p>`;
            } else {
                const eggs = Nest.stored(state);
                const waiting = Object.keys(state.c).filter(id => state.c[id].w === 'wait');
                const rows = [...waiting, ...eggs].map(id => {
                    const c = state.c[id];
                    const left = c.w === 'sklad' ? Math.max(0, Nest.STORE_DAYS - (Nest.dayNum(t) - Nest.dayNum(c.st || t))) : null;
                    return `
                    <div data-stored="${esc(id)}" class="hn-panel${Nest.isSuperEgg(c.eg) && !c.hatched ? ' hn-super-row' : ''} flex shrink-0 items-center gap-2 rounded-2xl px-2.5 py-1">
                        <button type="button" data-action="nest-profile" data-id="${esc(id)}" aria-label="${esc(`Profil: ${c.hatched ? c.name : Nest.eggName(c.eg)}`)}" class="flex min-h-[2.75rem] min-w-0 flex-1 items-center gap-2 rounded-xl text-left">
                        ${thumb(c, 'hn-egg-pick h-11 w-11 shrink-0 short:h-10 short:w-10')}
                        <span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[13px] font-black leading-tight">${esc(c.hatched ? c.name : Nest.isSuperEgg(c.eg) ? Nest.eggName(c.eg) : Nest.EGG_TIERS[Nest.EGG_SHAPES[c.eg.s].tier])}</span><span class="${Nest.isSuperEgg(c.eg) && !c.hatched ? 'hn-super-text' : 'hn-ink-2'} block text-[11px] font-semibold leading-tight">${c.w === 'wait' ? 'Čeká u babičky sovy' : Nest.isSuperEgg(c.eg) ? 'Nikdy nevychladne' : `Vychladne za ${daysText(left)}`}</span></span>
                        </button>
                        <button type="button" data-action="nest-sell" data-id="${esc(id)}" aria-label="Předat do dobrých rukou" class="${BTN_SOFT} !px-2 shrink-0">${feather('h-4 w-4')}${Nest.sellPrice(c)}</button>
                        <button type="button" data-action="nest-to-nest" data-id="${esc(id)}" class="${BTN} !px-2.5 shrink-0">${Nest.placeOf(c) === 'krmitko' ? 'Do krmítka' : 'Do hnízda'}</button>
                    </div>`;
                }).join('');
                body = `<div class="flex min-h-0 flex-1 flex-col gap-1.5">${rows || '<p class="hn-ink-2 px-1 py-6 text-center text-[13px] font-semibold">Sklad je prázdný. Vejce koupíš na kartě Vejce.</p>'}</div>
                <p class="${HINT}">Ve skladu vydrží ${Nest.STORE_MAX} vajec ${Nest.STORE_DAYS} dní, pak vychladnou a promění se v peříčka. Super vzácná vejce nevychladnou.</p>`;
            }
            return `
                <div id="nest-market" data-nest-screen="market" data-market-tab="${marketTab}" class="fade-in ${ROOT}">
                    <div class="flex shrink-0 items-center gap-2">
                        <div class="min-w-0 flex-1"><h1 class="${H1}">Tržnice</h1><p class="${SUB}">Za peříčka z péče a dárků</p></div>
                        ${homeChip()}
                        <span data-nest-feathers class="${CHIP}">${feather('h-6 w-6 -my-1')}<span class="tabular-nums">${bal.feathers}</span></span>
                    </div>
                    <div role="tablist" class="hn-tabs grid shrink-0 grid-cols-5 gap-1 rounded-2xl p-1">${tabs.map(([id, label]) => `<button type="button" role="tab" data-action="nest-market-tab" data-tab="${id}" aria-selected="${marketTab === id}" class="min-h-[2.5rem] min-w-0 rounded-xl px-0.5 text-[11.5px] font-black leading-tight ${marketTab === id ? 'hn-tab-on' : 'hn-tab'}">${esc(label)}</button>`).join('')}</div>
                    ${body}
                </div>`;
        };

        // ----- Okna -----
        const dialog = (title, body, onClick, aside = '') => { const overlay = deps.showDialog(title, body, { onClick, aside }); tint(overlay); if (overlay && overlay.querySelectorAll) overlay.querySelectorAll('[data-progress]').forEach(bar => { bar.style.width = `${bar.dataset.progress}%`; }); return overlay; };
        // Barva se ustálila (dospělý super vzácný tvor): věta do okna Dospělost
        const colorNews = (c) => {
            const info = c ? Nest.colorInfo(c) : null;
            if (!info || !info.col) return '';
            const color = Nest.COLORS[info.col];
            // Sova (oddíl 27): forma a pravdivá věta o ní (info.fact)
            const fact = info.fact ? ` ${info.fact}` : '';
            if (info.col === 'puvodni') return ` Barvu si nechává svou původní.${fact}`;
            // Pták ze vzácného vejce (oddíl 29): pohádková barva, pravdivá věta o skutečném zbarvení je v info.fact
            const fairy = Nest.isPaintSp(c.sp) ? ' pohádková' : '';
            return ` Barva se ustálila: ${color.name}${color.tier === 'bezne' ? (fairy ? ',' + fairy : '') : color.tier === 'vzacne' ? `, vzácná${fairy}` : color.tier === 'forma' ? ', přirozená barevná forma' : `, třpytivá${fairy} a super vzácná`}!${fact}`;
        };
        const showEvents = () => {
            if (!pendingEvents.length || busy) return;
            const events = pendingEvents;
            pendingEvents = [];
            const state = load();
            const nameOf = (id) => (state.c[id] && state.c[id].name) || 'Sovička';
            const whoOf = () => (main && state.c[main.id]) || null;
            const main = events.find(e => e.kind === 'flown') || events.find(e => e.kind === 'cooled') || events.find(e => e.kind === 'super-stored') || events.find(e => e.kind === 'adult') || events.find(e => e.kind === 'sick') || events.find(e => e.kind === 'stored-cooled');
            // Nové pravidlo uspání (verze 3): jednou krátká zpráva, s jiným oknem jako věta navíc
            const sleepNews = events.some(e => e.kind === 'sleep-items') ? 'Uspávání teď potřebuje lampičku nebo polštářek, Mudrlant ti dal oboje. Další uspání ten den je zdarma.' : '';
            // Zima (oddíl 22): Mudrlant jednou dal šálu, věta navíc nebo krátká zpráva
            const scarfNews = events.some(e => e.kind === 'winter-scarf') ? 'Je zima. Mudrlant ti dal pletenou šálu: najdeš ji v záložce Navíc a nespotřebuje se.' : '';
            // Oddíl 23: dárek strážce hnízda podle talentu a nový obor (krátká zpráva, s jiným oknem jako věta navíc)
            const giftText = (e) => [...Object.entries(e.items).map(([item, n]) => `${Nest.ITEMS[item].name.toLowerCase()}${n > 1 ? ` ×${n}` : ''}`), ...(e.feathers ? [plural(e.feathers, 'peříčko', 'peříčka', 'peříček')] : [])].join(' a ');
            const skillNews = [
                ...events.filter(e => e.kind === 'talent' && state.c[e.id]).map(e => `Strážce ${state.c[e.id].name || Nest.SPECIES[state.c[e.id].sp].short} ${fem(state.c[e.id], 'přinesla', 'přinesl')} mláděti dárek: ${giftText(e)}.`),
                ...events.filter(e => e.kind === 'obor' && state.c[e.id]).map(e => `${state.c[e.id].name || 'Tvor'} má ${e.slot}. obor: ${Nest.TOPIC_NAMES[e.topic]}. V tréninku ti v něm pomůže.`)
            ].join(' ');
            if (!main) { if (sleepNews || scarfNews || skillNews) toast([sleepNews, scarfNews, skillNews].filter(Boolean).join(' ')); return; }
            const who = whoOf();
            const owlish = !(who && Nest.isCreatureSp(who.sp));
            const newEgg = events.some(e => e.kind === 'new-egg');
            // Texty jako funkce: počítá se jen ten pro hlavní událost (nemoc potřebuje main.ill, ostatní události ho nemají)
            const texts = {
                flown: () => [`${nameOf(main.id)} ${fem(who, 'odletěla', 'odletěl')} do lesa`, `${nameOf(main.id)} se ${fem(who, 'cítila', 'cítil')} osaměle a ${fem(who, 'odletěla', 'odletěl')} do lesa k ostatním ${owlish ? 'sovám' : 'tvorům'}. Možná se jednou vrátí. Vzpomínka na ${fem(who, 'ni', 'něj')} zůstává v Sovím lese.`, 'feather'],
                cooled: () => ['Vejce zchladlo', 'Vejce dlouho nikdo nezahřál a zchladlo. Nic se neděje, vzpomínka zůstává v Sovím lese.', 'feather'],
                'super-stored': () => [`${state.c[main.id] ? Nest.eggName(state.c[main.id].eg) : 'Super vzácné vejce'} je ve skladu`, `Vejce dlouho nikdo nezahřál. Super vzácné vejce ale nevychladne: Mudrlant ho uklidil do skladu. Až budeš mít čas, vlož ho zpátky do ${who && Nest.placeOf(who) === 'krmitko' ? 'krmítka' : 'hnízda'}.`, 'feather'],
                adult: () => [`${nameOf(main.id)} je ${fem(who, 'dospělá', 'dospělý')}!`, `${nameOf(main.id)} ${fem(who, 'vyrostla', 'vyrostl')}.${colorNews(who)} ${adultWord(who)} nic nepotřebuje a nikdy neodletí. ${who && who.w === 'krmitko' ? `Může zůstat v krmítku, nebo ${fem(who, 'ji', 'ho')} pošli do Sovího lesa, kde nosí dárky. Pak bude krmítko volné pro další Vánoční vejce.` : `Může zůstat v hnízdě, nebo ${fem(who, 'ji', 'ho')} pošli do Sovího lesa, kde nosí dárky. Pak bude hnízdo volné pro nové vejce.`}`, 'trees'],
                sick: () => [owlish ? `Sovička onemocněla: ${Nest.ILLS[main.ill].name}` : `${nameOf(main.id)} ${fem(who, 'onemocněla', 'onemocněl')}: ${Nest.ILLS[main.ill].name}`, `${Nest.ILLS[main.ill].sign} Pomůže ${Nest.ITEMS[Nest.ILLS[main.ill].cure].name.toLowerCase()}. Když lék nemáš, dostaneš ho s denním balíčkem za Kvíz dne, nebo ho koupíš v Tržnici.`, 'heart'],
                'stored-cooled': () => ['Vejce ve skladu vychladlo', `Jedno vejce bylo ve skladu moc dlouho a proměnilo se v ${main.feathers} peříček.`, 'feather']
            }[main.kind]();
            // Dospělost s novou kartou: karta se odhalí přímo v okně Dospělost (rub, klepnutím se otočí)
            const intro = `${texts[1]}${newEgg ? ' Mudrlant ti dal nové vejce do skladu. Do hnízda ho vložíš, až budeš chtít.' : ''}${sleepNews ? ` ${sleepNews}` : ''}${scarfNews ? ` ${scarfNews}` : ''}${skillNews ? ` ${skillNews}` : ''}`;
            if (main.kind === 'adult' && who && who.kr && Nest.Cards.unseen(who.kr).some(r => r.k === 'd') && openReveal(main.id, { title: texts[0], intro })) return;
            dialog(texts[0], `
                <div class="flex flex-col gap-3">
                    <p class="text-[14px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(texts[1])}${newEgg ? ' Mudrlant ti dal nové vejce do skladu. Do hnízda ho vložíš, až budeš chtít.' : ''}${sleepNews ? ` ${sleepNews}` : ''}${scarfNews ? ` ${scarfNews}` : ''}${skillNews ? ` ${esc(skillNews)}` : ''}</p>
                    <button type="button" data-close class="${BTN} w-full">Rozumím</button>
                </div>`, null);
        };
        const openOffer = () => {
            const state = load();
            dialog('Mudrlant něco našel', `
                <div class="flex flex-col items-center gap-3 text-center">
                    ${img(`${ART}/mudrlant-vejce.webp`, 'h-36 w-36 object-contain short:h-28 short:w-28')}
                    <p class="text-[15px] font-bold leading-snug text-slate-700 dark:text-slate-200">„Našel jsem v lese vejce… postaráš se o něj?“</p>
                    <p class="text-[12.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Stačí jedna krátká návštěva denně. Věci na péči dostaneš za hraní kvízu. Když nebudeš mít čas, pohlídá ho babička sova.</p>
                    <p data-offer-start class="flex items-center gap-2 text-left text-[12.5px] font-bold leading-snug text-slate-600 dark:text-slate-300">${img(Nest.itemArt(Nest.WARM_ITEM), 'h-8 w-8 shrink-0 object-contain')}Přidám ${Nest.WARM_START} pletené dečky na zahřátí. Další dostaneš za Kvíz dne.</p>
                    <div class="grid w-full grid-cols-2 gap-2">
                        <button type="button" data-offer="no" class="${BTN_SOFT}">Teď ne</button>
                        <button type="button" data-offer="yes" data-autofocus class="${BTN}">Postarám se</button>
                    </div>
                </div>`, (event) => {
                const button = event.target.closest('[data-offer]');
                if (!button) return;
                if (button.dataset.offer === 'yes') {
                    const result = Nest.acceptOffer(load(), today(), now());
                    if (result.ok) save(result.state);
                    deps.closeDialog();
                    dropIn = true;
                    open('nest');
                    if (result.ok) deps.showToast(`Vejce je v hnízdě. Máš ${Nest.WARM_START} dečky na zahřátí.`);
                } else {
                    const result = Nest.declineOffer(load(), today());
                    save(result.state);
                    deps.closeDialog();
                    deps.showToast(result.last ? 'Dobře. Vejce si Mudrlant nechá u sebe.' : 'Dobře, Mudrlant se zeptá zase za týden.');
                    deps.renderHome();
                }
            });
            return state;
        };
        // Co pamlsek udělá tvorovi, který je teď na scéně (barva jen u super vzácného tvora od mláděte po dospívajícího)
        const treatNote = (state, itemId) => {
            // Logika v nest.js (Nest.treatNote): u sovy jen pamlsek, který postrčí některou její formu (oddíl 27)
            const id = hereId(state);
            return Nest.treatNote(id ? state.c[id] : null, itemId);
        };
        const doCare = (need, itemId) => {
            // Potřeby navíc (voda, úklid, zima) mají vlastní logiku (Nest.careExtra), učení okno s otázkou
            if (Nest.EXTRA_NEEDS[need]) { if (need === 'uceni') openLearn(); else doExtra(need, itemId || null); return; }
            const before = load();
            const result = Nest.care(before, today(), need, itemId, now(), here());
            if (!result.ok) { deps.showToast(result.reason); return; }
            if (result.repeat) {
                // Znovu ještě ten den (pohrát si, uspat): péče se nemění, obrazovka se nepřekreslí, jen se znovu přehraje animace;
                // do dne se zapíše hraní (Hravost) či uspání (Pouto) pro radost (oddíl 23)
                const noted = Nest.note(before, need === 'nalada' ? 'znovu' : 'spanek', { today: today() });
                if (noted.changed) save(noted.state);
                sound(CARE_FX[need] === 'play' && !itemId ? 'nestPet' : 'nest');
                react(CARE_FX[need] === 'play' && !itemId ? 'pet' : CARE_FX[need] || 'pet', itemId);
                return;
            }
            save(result.state);
            if (result.events && result.events.length) pendingEvents.push(...result.events);
            sound('nest');
            // Hotovo: inventář přejde na další nesplněnou potřebu (výchozí záložka)
            if (invTab === need) invTab = '';
            justDone = need;
            render();
            justDone = '';
            react(CARE_FX[need] === 'play' && !itemId ? 'pet' : CARE_FX[need] || 'pet', itemId);
            flyFeathers(Nest.balance(result.state).feathers - Nest.balance(before).feathers);
            const list = Nest.creatureView(result.state, hereId(result.state), today());
            // Oblíbená věc druhu: radost navíc (srdíčka); poprvé objev v okně s faktem od Mudrlanta (oddíl 22, openFound)
            if (result.fav) setTimeout(() => favJoy(), calm() ? 0 : 700);
            const doneNote = list && list.list.total && list.list.done === list.list.total
                ? `${list.c.hatched ? (Nest.isCreatureSp(list.c.sp) ? `Na dnes je vše hotovo. ${list.name} je ${fem(list.c, 'spokojená', 'spokojený')}.` : 'Na dnes je vše hotovo. Sovička je spokojená.') : 'Vejce je na dnes v teple.'}${matsNote(result.mats)}` : '';
            // Objev: okno až po animaci péče a přeletu peříček; fakt o barevném pamlsku a hláška „vše hotovo“ přijdou po jeho zavření
            if (result.found && list) { openFound(list.id, itemId, need); if (result.treat) toast(`Mudrlant: ${Nest.treatFact(itemId, list.c.sp)}`); if (doneNote) toast(doneNote); }
            // Barevný pamlsek se započítal do barvy: Mudrlant přidá krátký fakt (plameňáci, karotenoidy…)
            else if (result.treat) toast(`Mudrlant: ${Nest.treatFact(itemId, list ? list.c.sp : '')}`);
            // Miska s vodou (od verze 6 základní potřeba): u druhů se zvláštní vodou fakt od Mudrlanta
            else if (need === 'voda' && list && Nest.waterOf(list.c.sp).fact && !(list.list.done === list.list.total)) toast(`Mudrlant: ${Nest.waterOf(list.c.sp).fact}`);
            else if (doneNote) toast(doneNote);
        };
        // Materiál na stavbu za hotovou péči (oddíl 25), jednou denně
        const matsNote = (mats) => (mats && Object.keys(mats).length ? ` Na stavbu hnízda: ${Object.entries(mats).map(([id, n]) => `${Nest.ITEMS[id].name}${n > 1 ? ` ×${n}` : ''}`).join(', ')}.` : '');
        // ----- Oddíl 22: potřeby navíc, učení, bublina s naučenou větou, výzdoba a foťák -----
        // Co má tvor nejradši (Víc, info o tvorovi): jen objevené věci, zbytek je překvapení
        const favLine = (v) => {
            const fav = Nest.FAVS[v.c.sp];
            if (!fav) return '';
            const known = Object.values(v.favs || {}).map(id => Nest.likesOf(id));
            const total = Nest.FAV_NEEDS.filter(need => fav[need]).length;
            // (pokračuje řádek Povaha, ať je okno Víc nízké)
            return ` <span data-nest-favs>· ${known.length ? `Má nejradši: ${esc(known.join(', '))}` : 'Co má nejradši? Zkoušej jídlo a hračky.'}${known.length && known.length < total ? ' · ještě něco objevíš' : ''}</span>`;
        };
        // Oblíbená věc: větší shluk srdíček a šťastné oči (navíc k animaci péče)
        const favJoy = () => {
            const wrap = root();
            const fx = wrap && wrap.querySelector('[data-nest-fx]');
            const target = wrap && wrap.querySelector('[data-nest-creature="owl"]');
            if (fx && target) burst(fx, target, 'joy');
        };
        // Objev oblíbené věci (oddíl 22): vzácná událost, proto vlastní okno s tvorem a věcí, nadpisem „Objev!“, větou „Šiška má nejradši
        // žížalky“ a u jídla pravdivým faktem od Mudrlanta. Otevře se až po animaci péče, srdíčkách a přeletu peříček (FOUND_DELAY),
        // když je jiné okno otevřené (dospělost, karta), počká na jeho zavření. Samo nezmizí: zavře ho až hráč (Super, křížek).
        const FOUND_DELAY = 1600;
        const foundBody = (v, itemId, need) => {
            const fact = need === 'hlad' && Nest.FAVS[v.c.sp] ? Nest.FAVS[v.c.sp].fact : '';
            const what = need === 'hlad' ? 'Oblíbené jídlo' : need === 'nalada' ? 'Oblíbenou hračku' : 'Oblíbenou péči';
            return `
                <div data-nest-found="${esc(need)}" class="flex flex-col items-center gap-3 text-center">
                    <div class="hn-found-pics flex items-end justify-center gap-1" aria-hidden="true">
                        ${thumb(v.c, 'h-28 w-28 short:h-24 short:w-24', 'stastne')}
                        <i data-lucide="heart" class="hn-found-heart mb-8 h-7 w-7 shrink-0 fill-current short:mb-6"></i>
                        ${img(Nest.itemArt(itemId), 'h-20 w-20 shrink-0 object-contain short:h-16 short:w-16')}
                    </div>
                    <p data-found-title class="text-[18px] font-black leading-snug text-slate-800 dark:text-slate-100">${esc(`${v.name} má nejradši ${Nest.likesOf(itemId)}`)}</p>
                    ${fact ? `<div data-found-fact class="hn-panel flex w-full items-start gap-2.5 rounded-2xl px-3 py-2.5 text-left">
                        ${img('icons/topics/sova-radost.webp', 'h-10 w-10 shrink-0 object-contain')}
                        <p class="hyphens-auto text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200" lang="cs"><span class="block text-[12px] font-black text-brand-700 dark:text-brand-300">Mudrlant</span>${esc(fact)}</p>
                    </div>` : ''}
                    <p class="text-[12.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">${esc(`${what} poznáš v inventáři podle srdíčka. Každý den dá peříčko navíc.`)}</p>
                    <button type="button" data-close data-autofocus class="${BTN} w-full">Super</button>
                </div>`;
        };
        const openFound = (id, itemId, need) => {
            const wait = foundWait || { queue: [] };
            foundWait = wait;
            const finish = () => {
                if (foundWait !== wait) return;
                foundWait = null;
                // Hlášky, které mezitím přišly, jedna po druhé (každá svou dobu, app.js showToast)
                const next = () => { const text = wait.queue.shift(); if (!text) return; deps.showToast(text); if (wait.queue.length) setTimeout(next, Math.min(12000, Math.max(2600, 1500 + text.length * 60))); };
                next();
            };
            const dialogOpen = () => typeof document !== 'undefined' && document.getElementById('dialog-overlay');
            let tries = 0;
            const show = () => {
                // Jiné okno (dospělost, odhalení karty): počkat, až ho hráč zavře (nejvýš asi 3 minuty, pak aspoň hláška)
                if (dialogOpen()) { if (++tries < 600) { setTimeout(show, 300); return; } }
                const state = load();
                const v = state.c[id] ? Nest.creatureView(state, id, today()) : null;
                if (!v || dialogOpen() || !root() || !root().dataset.nestScreen) {
                    // Hráč mezitím Hnízdo opustil: objev aspoň jako hláška (karta má srdíčko a Víc ho ukáže taky)
                    if (v) wait.queue.unshift(`Objev! ${v.name} má nejradši ${Nest.likesOf(itemId)}.`);
                    finish();
                    return;
                }
                const overlay = dialog('Objev!', foundBody(v, itemId, need), null);
                if (!overlay) { finish(); return; }
                sound('nestPet');
                const gone = new MutationObserver(() => { if (!overlay.isConnected || overlay.dataset.title !== 'Objev!') { gone.disconnect(); finish(); } });
                gone.observe(document.body, { childList: true });
                gone.observe(overlay, { attributes: true, attributeFilter: ['data-title'] });
            };
            setTimeout(show, calm() ? 300 : FOUND_DELAY);
        };
        // Úklid a zima (Nest.careExtra): peříčka, animace a krátká věta (voda je od verze 6 základní potřeba, doCare)
        const doExtra = (need, itemId) => {
            const before = load();
            const result = Nest.careExtra(before, today(), need, itemId, now(), here());
            if (!result.ok) { deps.showToast(result.reason); return; }
            save(result.state);
            sound('nest');
            const v = Nest.creatureView(result.state, hereId(result.state), today());
            if (invTab === EXTRA_TAB.id && v && !v.extras.some(extra => !extra.today)) invTab = '';
            justDone = need;
            render();
            justDone = '';
            react(EXTRA_FX[need] || 'pet', itemId);
            flyFeathers(Nest.balance(result.state).feathers - Nest.balance(before).feathers);
            const name = v ? v.name : '';
            const text = need === 'uklid' ? 'Hnízdo je vymetené a nastlané čistým mechem.'
                : `${name} je v teple. ${itemId === 'sala' ? 'Šála zůstává na další mrazivé dny.' : 'Dečka hřeje.'}`;
            deps.showToast(text);
        };
        // Učení (oddíl 22): otázka z kvízu (deps.question, stejná příprava jako Jednohubka), bez sítě záložní otázka z nest.js.
        // Správně = potřeba splněná, tvor si větu zapamatuje (Nest.learn) a občas ji řekne v bublině; špatně = bez trestu, jiná otázka.
        let learnTries = 0;
        let learnSeq = 0;
        // Otázka z kvízu nejvýš QUESTION_WAIT (jinak, bez sítě či bez krátké věty záložní otázka, ať tvor nečeká)
        const QUESTION_WAIT = 7000;
        const nextQuestion = async () => {
            const online = typeof navigator === 'undefined' || navigator.onLine !== false;
            if (deps.question && online) {
                try {
                    const data = await Promise.race([deps.question(), new Promise((resolve, reject) => setTimeout(() => reject(new Error('čas')), QUESTION_WAIT))]);
                    const q = learnFromQuiz(data);
                    if (q) return q;
                } catch (error) { /* záložní otázka */ }
            }
            const state = load();
            return { ...Nest.learnQuestion(state.seed || 'uceni', today(), learnTries++), text: '' };
        };
        const learnBody = (q, v, picked = -1) => {
            const answered = picked >= 0;
            const right = answered && q.choices[picked].correct;
            const choice = (ch, i) => {
                const tone = !answered ? 'hn-learn-choice' : ch.correct ? 'hn-learn-right' : i === picked ? 'hn-learn-wrong' : 'hn-learn-choice opacity-60';
                return `<button type="button" data-learn-choice="${i}" ${answered ? 'disabled' : ''} class="${tone} flex min-h-[2.75rem] w-full items-center gap-2 rounded-2xl px-3 py-1.5 text-left text-[14px] font-black leading-tight">${answered && ch.correct ? '<i data-lucide="check" class="h-4 w-4 shrink-0"></i>' : answered && i === picked ? '<i data-lucide="x" class="h-4 w-4 shrink-0"></i>' : ''}<span class="min-w-0 flex-1 wrap-anywhere">${esc(ch.label)}</span></button>`;
            };
            const who = v ? v.name : 'Sovička';
            return `
                <p class="hn-ink-2 text-[12.5px] font-bold leading-snug">${esc(`${who} se chce něco naučit. Pomůžeš ${fem(v && v.c, 'jí', 'mu')}?`)}</p>
                <p data-learn-q class="text-[15px] font-black leading-snug text-slate-800 dark:text-slate-100">${esc(q.title)}</p>
                ${q.text ? `<p class="hyphens-auto text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300" lang="cs">${esc(q.text)}</p>` : ''}
                <div class="flex flex-col gap-1.5">${q.choices.map(choice).join('')}</div>
                ${!answered ? '' : right
                    ? `<p data-learn-done class="hn-moss-text text-[13px] font-bold leading-snug">${esc(`Správně! ${who} si ${fem(v && v.c, 'zapamatovala', 'zapamatoval')}: ${q.fact}`)}</p><button type="button" data-close class="${BTN} w-full">Hotovo</button>`
                    : `<p data-learn-miss class="text-[13px] font-bold leading-snug text-slate-600 dark:text-slate-300">Nevadí, učení je zkoušení. Zkusíme jinou otázku?</p><button type="button" data-learn-next class="${BTN} w-full">Jiná otázka</button>`}`;
        };
        // forestId: dospělý tvor v Sovím lese (oddíl 26, úroveň moudrosti): stejná otázka, správně = bod moudrosti (Nest.learnWisdom)
        const openLearn = (forestId = '') => {
            const state = load();
            const who = () => forestId || hereId(load());
            const id = forestId || hereId(state);
            const v = id ? Nest.creatureView(state, id, today()) : null;
            if (forestId) {
                if (!v || !Nest.wisdomReady(state, forestId, today())) { deps.showToast('Na dnes je naučeno. Další otázka přijde zítra.'); return; }
            } else if (!v || !v.extras.some(extra => extra.id === 'uceni' && !extra.today)) { deps.showToast('Na dnes je naučeno. Další otázka přijde za pár dní.'); return; }
            const seq = ++learnSeq;
            let q = null;
            const overlay = dialog('Učení', `<div data-nest-learn class="flex flex-col gap-2.5"><p class="hn-ink-2 flex items-center gap-2 py-6 text-[13px] font-bold"><i data-lucide="loader" class="h-5 w-5 motion-safe:animate-spin"></i>Mudrlant chystá otázku</p></div>`, (event) => {
                const box = overlay && overlay.querySelector('[data-nest-learn]');
                if (!box || !q) return;
                const pick = event.target.closest('[data-learn-choice]');
                if (event.target.closest('[data-learn-next]')) { load_(); return; }
                if (!pick) return;
                const index = Number(pick.dataset.learnChoice);
                const fresh = Nest.creatureView(load(), who(), today());
                box.innerHTML = learnBody(q, fresh, index);
                deps.renderIcons(box);
                if (!q.choices[index].correct) { sound('nestPet'); return; }
                const before = load();
                if (forestId) {
                    const result = Nest.learnWisdom(before, forestId, today(), q.fact, now(), q.topic || '');
                    if (!result.ok) { deps.showToast(result.reason); return; }
                    save(result.state);
                    sound('nest');
                    // Pod větu přibude řádek o moudrosti (nová úroveň a dárek, jinak kolik ještě zbývá)
                    const c = result.state.c[forestId];
                    const w = Nest.wisdomOf(c);
                    const g = result.gift || {};
                    const items = Object.keys(g.i || {}).map(item => Nest.ITEMS[item].name);
                    const gift = [g.f ? plural(g.f, 'peříčko', 'peříčka', 'peříček') : '', ...items].filter(Boolean).join(' a ');
                    const line = result.up
                        ? `Úroveň moudrosti ${w.level}!${gift ? ` ${c.name || 'Sova'} ti ${fem(c, 'dala', 'dal')}: ${gift}.` : ''}`
                        : w.top ? `Úroveň moudrosti ${w.level}, víc už nejde.` : `Moudrost +1. Do úrovně ${w.level + 1} ještě ${plural(w.left, 'správná odpověď', 'správné odpovědi', 'správných odpovědí')}.`;
                    const done = box.querySelector('[data-learn-done]');
                    if (done) done.insertAdjacentHTML('afterend', `<p data-learn-wisdom="${w.level}" class="hn-ink flex items-center gap-1.5 text-[13px] font-black leading-snug">${Skills.wisdomStars(w.level, w.max)}<span class="min-w-0 flex-1">${esc(line)}</span></p>`);
                    if (view === 'forest') render();
                    return;
                }
                const result = Nest.learn(before, today(), q.fact, now(), here());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                sound('nest');
                if (invTab === EXTRA_TAB.id) invTab = '';
                justDone = 'uceni';
                render();
                justDone = '';
                react('pet');
                flyFeathers(Nest.balance(result.state).feathers - Nest.balance(before).feathers);
                sayLater(q.fact, 1600);
            });
            // Otázka se načte do už otevřeného okna (Jednohubka čeká na Wikipedii); zavřené okno se nepřepisuje
            const load_ = async () => {
                const box = overlay && overlay.querySelector('[data-nest-learn]');
                if (box) { box.innerHTML = '<p class="hn-ink-2 flex items-center gap-2 py-6 text-[13px] font-bold"><i data-lucide="loader" class="h-5 w-5 motion-safe:animate-spin"></i>Mudrlant chystá otázku</p>'; deps.renderIcons(box); }
                q = null;
                const next = await nextQuestion();
                const target = overlay && overlay.isConnected && overlay.querySelector('[data-nest-learn]');
                if (!target || seq !== learnSeq) return;
                q = next;
                target.innerHTML = learnBody(q, Nest.creatureView(load(), who(), today()));
                deps.renderIcons(target);
            };
            load_();
        };
        // Bublina s naučenou větou nad tvorem (6,5 s, delší věta déle, jen prolnutí); při otevření Hnízda občas (SAY_CHANCE) a hned po naučení
        const SAY_CHANCE = 0.35;
        const SAY_LIFE = 6500;
        const sayLater = (text, delay) => {
            const place = here();
            setTimeout(() => {
                const wrap = root();
                // Jen když je hráč pořád u téhož tvora (Hnízdo, nebo krmítko); obrazovka se mezitím smí překreslit
                if (!wrap || wrap.dataset.nestScreen !== place || here() !== place || !text) return;
                const fx = wrap.querySelector('[data-nest-fx]');
                if (!fx) return;
                fx.querySelectorAll('[data-nest-say]').forEach(el => el.remove());
                // Bublina vlevo nahoře ve scéně, vpravo nechá místo cedulkám hnízd; spící tvor mumlá ze spaní (jiný nadpis, kurzíva)
                const asleep = Boolean(wrap.querySelector('[data-nest-creature].hn-asleep'));
                const say = document.createElement('span');
                say.className = `hn-say pointer-events-none absolute${wrap.querySelector('[data-place-switch]') ? ' hn-say-side' : ''}${asleep ? ' hn-say-sleep' : ''}`;
                say.dataset.nestSay = asleep ? 'sleep' : '1';
                say.setAttribute('role', 'status');
                say.innerHTML = `<span class="hn-say-who block">${asleep ? 'Ze spaní mumlá: Pamatuju si…' : 'Pamatuju si:'}</span><span class="hn-say-text block">${esc(text)}</span>`;
                // Pod štítky (nemoc, varování, hlídání) vlevo nahoře, ať je nic nezakryje
                const tags = wrap.querySelector('[data-nest-tags]');
                if (tags && tags.children.length) say.style.top = `${tags.getBoundingClientRect().bottom - fx.getBoundingClientRect().top + 6}px`;
                fx.appendChild(say);
                // Delší věta zůstane déle (asi 60 ms na znak), ať se dá v klidu dočíst; prolnutí trvá stejně dlouho (--hn-say-life)
                const life = Math.max(SAY_LIFE, 2500 + text.length * 60);
                say.style.setProperty('--hn-say-life', `${life}ms`);
                setTimeout(() => say.remove(), life);
            }, delay);
        };
        const maybeSay = () => {
            const state = load();
            const id = hereId(state);
            const c = id ? state.c[id] : null;
            const facts = Nest.learnedFacts(c);
            if (!facts.length || Nest.activeSit(state, today()) || Math.random() > SAY_CHANCE) return;
            sayLater(facts[Math.floor(Math.random() * facts.length)], 2400);
        };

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
        // Reakce na péči (src/input.css .hn-do-*, efekty v [data-nest-fx]): krmení (předmět přiletí, sova se nakloní a zobe, padají
        // drobky), koupel (bublinky, otřepání, odletí kapky), hra (klubíčko se kutálí, peříčko či zvoneček se houpe, sova pokukuje a
        // poskočí), uspání (lampička zhasne, sova přivře oči, stoupají z, scéna ztmavne), teplo (záře a vlnky tepla), lék (zelené jiskry
        // a úleva), pohlazení (srdíčka a šťastné oči). Při „omezit pohyb“ se efekty jen prolnou (bez letu a skákání).
        const FX_TIME = { feed: 2300, bath: 2500, play: 2600, sleep: 3600, warm: 2300, cure: 2300, boost: 1900, pet: 1600, drink: 2200, sweep: 2200 };
        const many = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');
        const fxHtml = (kind, itemId) => {
            const art = (id, cls) => img(Nest.itemArt(id), `${cls} object-contain`);
            let box = '';
            if (kind === 'feed') box = `<span class="hn-fx-item hn-feed-item absolute">${art(itemId || 'brouci', 'h-full w-full')}</span>${many(7, i => `<span class="hn-crumb hn-c${i} absolute"></span>`)}`;
            else if (kind === 'bath') box = `${itemId ? `<span class="hn-fx-item hn-bath-item absolute">${art(itemId, 'h-full w-full')}</span>` : ''}${many(9, i => `<span class="hn-bubble hn-c${i} absolute"></span>`)}${many(8, i => `<span class="hn-drop hn-c${i} absolute"></span>`)}`;
            else if (kind === 'play') box = itemId === 'klubicko' ? `<span class="hn-fx-item hn-roll absolute">${art(itemId, 'h-full w-full')}</span>` : `<span class="hn-swing absolute"><span class="hn-string absolute"></span>${art(itemId, 'hn-swing-item absolute')}</span>`;
            else if (kind === 'sleep') box = `${itemId && itemId !== 'lampicka' ? `<span class="hn-fx-item hn-pillow absolute">${art(itemId, 'h-full w-full')}</span>` : ''}<span class="hn-lamp absolute"><span class="hn-lamp-glow absolute"></span>${art('lampicka', 'relative h-full w-full')}</span>${many(3, i => `<span class="hn-z hn-c${i} absolute font-black">z</span>`)}`;
            else if (kind === 'warm') box = `<span class="hn-warm absolute"></span>${many(4, i => `<span class="hn-heat hn-c${i} absolute"></span>`)}${itemId ? `<span class="hn-fx-item hn-pop-item absolute">${art(itemId, 'h-full w-full')}</span>` : ''}`;
            else if (kind === 'cure') box = `${itemId ? `<span class="hn-fx-item hn-pop-item absolute">${art(itemId, 'h-full w-full')}</span>` : ''}${many(9, i => `<span class="hn-heal hn-c${i} absolute">✚</span>`)}`;
            // Oddíl 22: napití (kapky vody stoupají k zobáku) a úklid (stébla a pírka odletí do stran)
            else if (kind === 'drink') box = many(8, i => `<span class="hn-drop hn-sip hn-c${i} absolute"></span>`);
            else if (kind === 'sweep') box = many(8, i => `<span class="hn-sweep hn-c${i} absolute">${i % 2 ? img(`${ART}/pericko.webp`, 'h-full w-full object-contain') : '<span class="hn-straw block h-full w-full"></span>'}</span>`);
            else if (kind === 'boost') box = `${itemId ? `<span class="hn-fx-item hn-pop-item absolute">${art(itemId, 'h-full w-full')}</span>` : ''}${many(7, i => `<span class="hn-glint hn-c${i} absolute">✦</span>`)}`;
            return box;
        };
        // Srdíčka (pohlazení, hra) a zelené jiskry (lék): měkký shluk těsně nad hlavou té sovy, na kterou se klepnulo (v hnízdě i v lese).
        // Hlava: obrázek sovy sahá od 10 % do 89 % výšky boxu, nohy drží 88 % a velikost fáze (--hn-scale) se měří od nohou.
        // Každé srdíčko má náhodný posun, natočení a zpoždění (CSS proměnné přes CSSOM, CSP bez inline stylů); při „omezit pohyb“
        // stojí shluk na místě a jen se prolne (src/input.css .hn-hearts).
        let heartSeq = 0;
        const heartSvg = () => {
            const id = `hn-hg${++heartSeq}`;
            return `<svg viewBox="0 0 32 30" aria-hidden="true" focusable="false" class="block h-full w-full"><defs><linearGradient id="${id}" x1="0.15" y1="0" x2="0.55" y2="1"><stop offset="0" stop-color="#ffc2d6"/><stop offset="0.5" stop-color="#ff6b96"/><stop offset="1" stop-color="#d4245c"/></linearGradient></defs><path d="M16 28.6C14.5 27.3 2 19.7 2 10.5 2 5.9 5.4 2.6 9.6 2.6c2.7 0 4.9 1.4 6.4 3.6 1.5-2.2 3.7-3.6 6.4-3.6 4.2 0 7.6 3.3 7.6 7.9 0 9.2-12.5 16.8-14 18.1z" fill="url(#${id})" stroke="#a3123f" stroke-opacity="0.35" stroke-width="1"/><ellipse cx="9.4" cy="8.8" rx="4.3" ry="2.5" transform="rotate(-32 9.4 8.8)" fill="#fff" fill-opacity="0.78"/><circle cx="14.1" cy="6.2" r="1.15" fill="#fff" fill-opacity="0.85"/><path d="M22.5 22.5c2.6-2.3 4.6-4.9 5.6-7.6" fill="none" stroke="#fff" stroke-opacity="0.28" stroke-width="1.6" stroke-linecap="round"/></svg>`;
        };
        const HEART_LIFE = 2700;
        // Tvor posazený níž (hn-sink-<n>, fénix): hlava je o tolik níž, efekty u hlavy taky
        const sinkIn = (target) => { const el = target && target.querySelector('.hn-live'); const m = el && /\bhn-sink-(\d+)/.exec(el.className); return m ? Number(m[1]) / 100 : 0; };
        const burst = (fx, target, kind) => {
            if (!fx || !target || typeof document === 'undefined') return;
            const box = fx.getBoundingClientRect();
            const rect = target.getBoundingClientRect();
            const scaleEl = target.querySelector('[data-scale]');
            const scale = scaleEl ? Number(scaleEl.dataset.scale) || 1 : 1;
            const size = Math.max(15, Math.min(30, rect.width * scale * 0.17));
            const wrap = document.createElement('span');
            wrap.className = 'hn-hearts pointer-events-none absolute';
            wrap.setAttribute('aria-hidden', 'true');
            wrap.dataset.hearts = kind;
            wrap.style.left = `${rect.left - box.left + rect.width / 2}px`;
            wrap.style.top = `${rect.top - box.top + rect.height * (0.88 - 0.8 * scale + sinkIn(target) * scale) - size * 0.15}px`;
            wrap.style.setProperty('--hs', `${size}px`);
            const heal = kind === 'cure';
            // Radost (víc klepnutí za sebou): větší shluk, srdíčka výš a víc do stran
            const joy = kind === 'joy';
            const count = heal ? 6 : joy ? 8 : 5;
            const r = () => Math.random();
            for (let i = 0; i < count; i++) {
                const el = document.createElement('span');
                el.className = heal ? 'hn-heal2' : 'hn-heart2';
                // Střídavě vlevo a vpravo od středu, menší vedlejší srdíčka, první největší uprostřed
                const side = i === 0 ? 0 : (i % 2 ? -1 : 1) * (0.35 + (joy ? 0.32 : 0.25) * Math.ceil(i / 2) + r() * 0.2);
                const k = i === 0 ? (joy ? 1.3 : 1.1) : (joy ? 0.7 : 0.62) + r() * 0.3;
                el.style.setProperty('--hk', k.toFixed(2));
                el.style.setProperty('--hx0', `${(side * size).toFixed(1)}px`);
                el.style.setProperty('--hy0', `${(-(i % 3) * size * 0.32).toFixed(1)}px`);
                el.style.setProperty('--hx1', `${((side + (r() - 0.5) * 1.2) * size).toFixed(1)}px`);
                el.style.setProperty('--hrise', `${(-((joy ? 3.2 : 2.6) + r() * 1.3) * size).toFixed(1)}px`);
                el.style.setProperty('--hr0', `${((r() - 0.5) * 30).toFixed(0)}deg`);
                el.style.setProperty('--hr1', `${((r() - 0.5) * 36).toFixed(0)}deg`);
                el.style.setProperty('--hd', `${(i * (joy ? 0.08 : 0.13) + r() * 0.06).toFixed(2)}s`);
                el.innerHTML = heal ? '<span>✦</span>' : `<span>${heartSvg()}</span>`;
                wrap.appendChild(el);
            }
            if (!heal) {
                // Drobné jiskřičky mezi srdíčky
                for (let i = 0; i < (joy ? 4 : 2); i++) {
                    const el = document.createElement('span');
                    el.className = 'hn-spark2';
                    el.textContent = '✦';
                    el.style.setProperty('--hx0', `${((i % 2 ? 0.9 : -1.0) * (1 + (i >> 1) * 0.6) * size).toFixed(1)}px`);
                    el.style.setProperty('--hy0', `${(-(0.9 + (i % 2) * 0.7 + (i >> 1) * 0.5) * size).toFixed(1)}px`);
                    el.style.setProperty('--hd', `${(0.25 + i * 0.3).toFixed(2)}s`);
                    wrap.appendChild(el);
                }
            }
            addFx(fx, wrap, HEART_LIFE);
            petting(fx, HEART_LIFE - 400);
        };
        // Skupiny efektů (srdíčka, noty, bublina…) v jedné vrstvě: nejvýš FX_MAX naráz (nejstarší zmizí), každá se po době života sama
        // odstraní, takže ani rychlé klepání nenahromadí uzly
        const FX_MAX = 4;
        const addFx = (fx, wrap, life) => {
            const old = fx.querySelectorAll(':scope > .hn-hearts, :scope > .hn-petfx');
            for (let i = 0; i <= old.length - FX_MAX; i++) old[i].remove();
            fx.appendChild(wrap);
            setTimeout(() => wrap.remove(), life);
        };
        // „z z z“ spící sovy na chvíli zmizí, ať se s efekty nepřekrývá
        const petting = (fx, ms) => {
            const stage = fx.closest('[data-nest-stage], [data-forest-box]');
            if (stage) { stage.classList.add('hn-petting'); clearTimeout(stage.hnPet); stage.hnPet = setTimeout(() => stage.classList.remove('hn-petting'), ms); }
        };
        const react = (kind = 'pet', itemId = null) => {
            const wrap = root();
            const fx = wrap && wrap.querySelector('[data-nest-fx]');
            const target = wrap && wrap.querySelector('[data-nest-creature], [data-action="nest-owl"].hn-picked');
            if (target) {
                target.classList.remove('hn-react', ...Object.keys(FX_TIME).map(k => `hn-do-${k}`));
                void target.offsetWidth;
                target.classList.add('hn-react', `hn-do-${kind}`);
                clearTimeout(target.hnTimer);
                target.hnTimer = setTimeout(() => target.classList.remove(`hn-do-${kind}`), FX_TIME[kind] || 1600);
            }
            const dim = wrap && wrap.querySelector('[data-nest-dim]');
            if (dim && kind === 'sleep') { dim.classList.remove('hn-dim-on'); void dim.offsetWidth; dim.classList.add('hn-dim-on'); }
            if (!fx) return;
            const boxHtml = fxHtml(kind, itemId);
            const scale = target && target.querySelector('[data-scale]');
            const clear = () => fx.querySelectorAll(':scope > :not(.hn-hearts):not(.hn-petfx):not(.hn-say)').forEach(el => el.remove());
            clear();
            if (target && target.dataset.nestCreature && boxHtml) fx.insertAdjacentHTML('beforeend', `<span class="hn-fxbox hn-fx-${kind} absolute left-1/2 top-[5.4%] h-[62%] -translate-x-1/2" data-scale="${scale ? scale.dataset.scale : 1}">${boxHtml}</span>`);
            fx.querySelectorAll('[data-scale]').forEach(el => el.style.setProperty('--hn-scale', el.dataset.scale));
            if (kind === 'pet' || kind === 'play' || kind === 'cure') burst(fx, target, kind);
            clearTimeout(fx.hnTimer);
            fx.hnTimer = setTimeout(() => { if (fx.isConnected) clear(); }, (FX_TIME[kind] || 1600) + 100);
        };
        // ----- Pohlazení sovy (v hnízdě i v Sovím lese): stupňující se a pestré reakce podle Nest.petReaction -----
        // Každá sova má vlastní počítadlo klepnutí za sebou (Nest.petCombo, zapomene se po PET_DECAY). Pohyb je na vlastní vrstvě .hn-pet
        // (Web Animations jen s transform, nová reakce plynule navazuje na rozběhnutou), oči jsou vrstvy přes tělo (šťastné, zavřené,
        // velké, pootevřené jedno oko) a efekty (noty, jiskry, bublina, pírko, obláček) jsou malé SVG a text ve vrstvě [data-nest-fx]
        // nad hlavou té sovy. Velikost efektů podle velikosti fáze. Při „omezit pohyb“ se nic nehýbe: oči, bubliny a efekty se jen
        // prolnou na místě. Protřepání křídel (flap) prohodí masku scény za masku se zvednutými křídly a přepne vrstvu křídel.
        const combos = new Map(); // id sovy → { n, at }
        const lastPet = new Map(); // id sovy → poslední reakce (stejná se hned neopakuje)
        const HOLD_MS = 520;
        const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
        const petImg = (cutEl, src, cls) => {
            const el = document.createElement('img');
            el.src = src;
            el.alt = '';
            el.draggable = false;
            el.className = `${cls} absolute inset-0 h-full w-full object-contain`;
            cutEl.insertBefore(el, cutEl.querySelector(':scope > .hn-shade'));
            return el;
        };
        // Vrstvy očí pro reakce: přidají se až při prvním pohlazení té sovy (první reakce jsou vždy srdíčka, než jsou potřeba, načtou se)
        const prepOwl = (cutEl) => {
            if (!cutEl || cutEl.dataset.prep || typeof document === 'undefined') return;
            cutEl.dataset.prep = '1';
            const [sp, phase] = cutEl.dataset.owl.split('|');
            petImg(cutEl, Nest.owlArt(sp, Number(phase), 'zavrene'), 'hn-pe-closed');
            petImg(cutEl, Nest.owlArt(sp, Number(phase), 'velke'), 'hn-pe-big');
            // Spící: pootevřené jedno oko je vrstva jen s tím okem (scripts/hnizdo-art.py one_eye), druhé zavřené oko zůstane celé
            if (cutEl.closest('.hn-asleep')) petImg(cutEl, Nest.owlArt(sp, Number(phase), 'mrk'), 'hn-pe-wink');
        };
        // Křídla (fáze 2–5): vrstva křídel a maska scény se načtou chvíli po vykreslení; protřepat se dá, až jsou obě dekódované
        // (maska, která se ještě nenačetla, by sovu na okamžik skryla)
        const prepWings = (cutEl) => {
            if (!cutEl || !cutEl.isConnected || !cutEl.dataset.cutWings || cutEl.querySelector('.hn-wings') || typeof Image === 'undefined') return;
            const [sp, phase] = cutEl.dataset.owl.split('|');
            const wings = petImg(cutEl, Nest.wingArt(sp, Number(phase)), 'hn-wings');
            // Maska s křídly je už teď na (neviditelné) vrstvě křídel: prohlížeč ji načte jako obrázek CSS, takže při první výměně
            // masky scény sova ani na snímek nezmizí (maska, která se ještě načítá, by ji skryla)
            wings.style.setProperty('--hn-wing-mask', `url("${cutEl.dataset.cutWings}")`);
            const mask = new Image();
            mask.src = cutEl.dataset.cutWings;
            cutEl.hnWingMask = mask;
            const ready = (el) => (el.decode ? el.decode() : Promise.resolve());
            const frame = () => new Promise(done => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => requestAnimationFrame(done)) : done()));
            Promise.all([ready(wings), ready(mask)]).then(frame).then(() => { wings.dataset.ready = '1'; }).catch(() => {});
        };
        // Protřepání křídel: dvakrát zvednout a složit. Snímek s křídly se střídá s tělem natvrdo (jako kreslená animace) a ve stejném
        // okamžiku se vymění maska scény (obě animace mají stejný průběh, takže se nikdy nerozejdou): průsvitné prolínání by mimo
        // obrys těla ukázalo světlo scény bez peří. Pohyb těla (přikrčení, zavrtění) dodá volající. Bez pohybu se křídla nezvedají.
        const FLAP = [[0.06, 1], [0.36, 0], [0.5, 1], [0.86, 0]];
        const flap = (cutEl, ms = 680) => {
            const wings = cutEl && cutEl.querySelector('.hn-wings');
            if (calm() || !wings || wings.dataset.ready !== '1' || !wings.animate || (wings.hnFlap && wings.hnFlap.playState === 'running')) return false;
            const masks = [`url("${cutEl.dataset.cut}")`, `url("${cutEl.dataset.cutWings}")`];
            const frames = (value) => {
                const list = [{ offset: 0, ...value(0) }];
                let up = 0;
                for (const [offset, next] of FLAP) { list.push({ offset, ...value(up) }, { offset, ...value(next) }); up = next; }
                list.push({ offset: 1, ...value(0) });
                return list;
            };
            const timing = { duration: ms, easing: 'linear' };
            // visibility (ne opacity): opacity běží na vlákně kompozitoru, výměna masky na hlavním vlákně; při zatíženém telefonu se
            // rozešly o snímek a pod zvednutými křídly problesklo světlo scény. Obě vlastnosti teď mění jeden přepočet stylu.
            wings.hnFlap = wings.animate(frames(on => ({ visibility: on ? 'visible' : 'hidden' })), { ...timing, id: 'hnWings' });
            cutEl.animate(frames(on => ({ maskImage: masks[on], webkitMaskImage: masks[on] })), { ...timing, id: 'hnWings-maska' });
            return true;
        };
        // Animace s plynulým navázáním: nová začne z právě vykreslené hodnoty (transform nebo opacity) a předchozí se zruší
        const run = (el, prop, frames, duration, { easing = 'ease-out', delay = 0, name = 'pet' } = {}) => {
            if (!el || !el.animate) return null;
            const from = getComputedStyle(el)[prop];
            if (el.hnPetAnim) { try { el.hnPetAnim.cancel(); } catch (e) { /* už doběhla */ } }
            const list = frames.map((f, i) => (i === 0 ? { ...f, [prop]: from === 'none' && prop === 'transform' ? 'none' : from } : f));
            const anim = el.animate(list, { duration, easing, delay, fill: 'backwards', id: `hnPet-${name}` });
            el.hnPetAnim = anim;
            return anim;
        };
        // Pohyb celé sovy (jen bez „omezit pohyb“); keyframes jako transform (počátek 50 % 88 % = u nohou)
        const move = (o, name, frames, duration, easing) => {
            if (calm()) return;
            run(o.pet, 'transform', [{ transform: 'none' }, ...frames.map(([offset, transform]) => ({ offset, transform })), { transform: 'none' }], duration, { easing, name });
        };
        // Oči: vrstva se prolne, chvíli zůstane a zase zmizí (i při „omezit pohyb“)
        const eyes = (el, hold, delay = 0, name = 'oci') => {
            if (!el) return;
            const total = hold + 340;
            run(el, 'opacity', [{ opacity: 0 }, { opacity: 1, offset: 120 / total }, { opacity: 1, offset: (120 + hold) / total }, { opacity: 0 }], total, { easing: 'linear', delay, name });
        };
        // Stín u nohou se při poskoku zmenší
        const shadowHop = (o, duration, lift = 0.7) => {
            if (calm() || !o.shadow || !o.shadow.animate) return;
            o.shadow.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `scale(${lift})`, opacity: 0.55, offset: 0.45 }, { transform: 'scale(1)', opacity: 1 }], { duration, easing: 'ease-in-out', id: 'hnPet-stin' });
        };
        // Kde je sova ve vrstvě efektů: střed, temeno, zobák, velikost efektů a strana pro bublinu (k bližšímu okraji ne)
        const where = (target) => {
            const stage = target.closest('[data-nest-stage], [data-forest-box]');
            const fx = stage && stage.querySelector('[data-nest-fx]');
            if (!fx) return null;
            const box = fx.getBoundingClientRect();
            const rect = target.getBoundingClientRect();
            const scaleEl = target.querySelector('[data-scale]');
            const scale = scaleEl ? Number(scaleEl.dataset.scale) || 1 : 1;
            const size = Math.max(14, Math.min(30, rect.width * scale * 0.17));
            const x = rect.left - box.left + rect.width / 2;
            return {
                fx, size, x, head: rect.top - box.top + rect.height * (0.88 - 0.8 * scale + sinkIn(target) * scale), owlH: rect.height * 0.78 * scale, owlW: rect.width * scale,
                // V hnízdě a krmítku vždy vlevo: vpravo nahoře je cedulka Krmítko / Hnízdo, bublina by se schovala za ni
                side: stage.matches('[data-nest-stage]') || x > box.width * 0.56 ? -1 : 1
            };
        };
        const SVG = {
            note: (a) => `<svg viewBox="0 0 24 28" aria-hidden="true" class="block h-full w-full"><path d="M9 4.5 21 1.5v17.2a4.3 3.6 0 1 1-2.4-3.2V7.2L11.4 9v12.7A4.3 3.6 0 1 1 9 18.5Z" fill="${a}" stroke="#3b1d2a" stroke-opacity="0.35" stroke-width="0.8"/></svg>`,
            star: (c) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="block h-full w-full"><path d="M12 1.5l2.6 7.1 7.6.3-6 4.7 2.1 7.3L12 16.7l-6.3 4.2 2.1-7.3-6-4.7 7.6-.3z" fill="${c}" stroke="#7a4a00" stroke-opacity="0.35" stroke-width="0.8"/></svg>`,
            swirl: () => '<svg viewBox="0 0 32 32" aria-hidden="true" class="block h-full w-full"><path d="M16 16.5c0-1.6 2.6-1.5 2.6.3 0 2.4-3.6 2.9-5 .6-1.8-2.9 1.4-6.2 4.6-5.3 4 1.1 4.7 6.6 1.7 9.2-3.6 3.2-9.8 1.6-10.9-3.2C7.8 12.4 12.6 7.4 18 8c6 .7 9 7.3 6.3 12.4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M16 16.5c0-1.6 2.6-1.5 2.6.3 0 2.4-3.6 2.9-5 .6-1.8-2.9 1.4-6.2 4.6-5.3 4 1.1 4.7 6.6 1.7 9.2-3.6 3.2-9.8 1.6-10.9-3.2C7.8 12.4 12.6 7.4 18 8c6 .7 9 7.3 6.3 12.4" fill="none" stroke="#8b5cf6" stroke-width="1.1" stroke-linecap="round"/></svg>',
            puff: () => '<svg viewBox="0 0 32 22" aria-hidden="true" class="block h-full w-full"><path d="M8 20.5a6 6 0 0 1-1.3-11.9A7.5 7.5 0 0 1 21 6.2a6.2 6.2 0 0 1 3.4 11.9 4 4 0 0 1-3.4 2.4Z" fill="#fff" fill-opacity="0.92" stroke="#94a3b8" stroke-opacity="0.6" stroke-width="1"/></svg>',
            feather: () => '<svg viewBox="0 0 20 34" aria-hidden="true" class="block h-full w-full"><path d="M10 1.5c5.6 4.6 7.2 12.4 4.4 19.6-1.3 3.4-3 5.6-4.4 6.8-1.4-1.2-3.1-3.4-4.4-6.8C2.8 13.9 4.4 6.1 10 1.5Z" fill="#f5ead6" stroke="#8a5a3b" stroke-width="1.1"/><path d="M10 4.5v28" stroke="#8a5a3b" stroke-width="1.1" stroke-linecap="round"/><path d="M10 12 6.8 9.4M10 17l-3.6-2.8M10 12l3.2-2.6M10 17l3.6-2.8M10 22l-2.8-2.2M10 22l2.8-2.2" stroke="#c9a27a" stroke-width="0.9" stroke-linecap="round"/></svg>',
            fluff: () => '<svg viewBox="0 0 12 12" aria-hidden="true" class="block h-full w-full"><circle cx="6" cy="6" r="4.6" fill="#fff8ec" fill-opacity="0.95" stroke="#c9a27a" stroke-opacity="0.6"/></svg>'
        };
        const NOTE_COLORS = ['#ffd166', '#8ecae6', '#f4a3c4', '#b5e48c'];
        const STAR_COLORS = ['#ffe27a', '#fff3b8', '#ffd166'];
        // Skupina efektů u hlavy sovy; part = jeden efekt s pohybem (bez „omezit pohyb“ jen prolnutí na výchozím místě)
        const fxGroup = (a, kind, life) => {
            const wrap = document.createElement('span');
            wrap.className = 'hn-petfx pointer-events-none absolute';
            wrap.setAttribute('aria-hidden', 'true');
            wrap.dataset.petFx = kind;
            wrap.style.left = `${a.x}px`;
            wrap.style.top = `${a.head}px`;
            wrap.style.setProperty('--hs', `${a.size}px`);
            addFx(a.fx, wrap, life);
            petting(a.fx, life);
            return wrap;
        };
        // fit = prvek scény, uvnitř kterého musí efekt celý zůstat (bublina s textem): posune se dovnitř s okrajem FIT_PAD
        const FIT_PAD = 8;
        const part = (wrap, cls, html, [x, y], frames, duration, { delay = 0, easing = 'ease-out', text = '', fit = null } = {}) => {
            const el = document.createElement('span');
            el.className = `${cls} absolute`;
            if (text) { const inner = document.createElement('span'); inner.textContent = text; el.appendChild(inner); } else el.innerHTML = html;
            el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
            wrap.appendChild(el);
            if (fit && el.firstElementChild) {
                const box = fit.getBoundingClientRect();
                const r = el.firstElementChild.getBoundingClientRect();
                if (box.width && r.width) {
                    const dx = r.left < box.left + FIT_PAD ? box.left + FIT_PAD - r.left : r.right > box.right - FIT_PAD ? box.right - FIT_PAD - r.right : 0;
                    const dy = r.top < box.top + FIT_PAD ? box.top + FIT_PAD - r.top : 0;
                    x += dx; y += dy;
                    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
                }
            }
            if (!el.animate) return el;
            const at = (dx, dy, extra = '') => `translate(${(x + dx).toFixed(1)}px, ${(y + dy).toFixed(1)}px)${extra ? ` ${extra}` : ''}`;
            const still = calm();
            const list = still ? [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }]
                : frames.map(([offset, dx, dy, opacity, extra]) => ({ offset, transform: at(dx, dy, extra), opacity }));
            el.animate(list, { duration, delay, easing, fill: 'both', id: `hnPet-fx-${cls}` });
            return el;
        };
        // Bublina s krátkým textem („Hú!“, „Hmpf!“…) vedle hlavy, ke středu scény
        const bubble = (a, text, delay = 0, life = 1500) => {
            if (!text) return;
            const wrap = fxGroup(a, 'bublina', life + delay + 200);
            const x = a.side * (a.owlW * 0.36 + a.size * 0.4);
            const y = a.size * 0.5;
            // Třída hn-speech (ne hn-say: to je rámeček „Pamatuju si“ nahoře ve scéně a jeho pozadí by tu kreslilo prázdný obdélník);
            // bublina zůstane celá ve scéně, ocas míří k hlavě tvora
            const scene = a.fx.closest('[data-nest-stage], [data-forest-box]') || a.fx;
            part(wrap, `hn-speech${a.side < 0 ? ' hn-speech-l' : ''}`, '', [x, y], [[0, 0, 6, 0, 'scale(0.4)'], [0.14, 0, -2, 1, 'scale(1.1)'], [0.24, 0, 0, 1, 'scale(1)'], [0.8, 0, -2, 1, 'scale(1)'], [1, 0, -8, 0, 'scale(0.9)']], life, { delay, text, fit: scene, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' });
        };
        const notes = (a, count, life = 1800, spread = 1) => {
            const wrap = fxGroup(a, 'noty', life + 400);
            for (let i = 0; i < count; i++) {
                const side = (i % 2 ? 1 : -1) * (0.5 + 0.35 * i) * spread;
                const x = side * a.size;
                const rise = -(2.4 + Math.random()) * a.size;
                part(wrap, 'hn-note', SVG.note(NOTE_COLORS[i % NOTE_COLORS.length]), [x, -a.size * 0.2],
                    [[0, 0, 6, 0, 'scale(0.4) rotate(-12deg)'], [0.18, side * 2, rise * 0.25, 1, 'scale(1.05) rotate(10deg)'], [0.45, -side * 3, rise * 0.55, 1, 'scale(1) rotate(-10deg)'], [0.75, side * 4, rise * 0.8, 1, 'rotate(8deg)'], [1, side * 2, rise, 0, 'scale(0.8) rotate(-6deg)']],
                    life, { delay: i * 160, easing: 'ease-in-out' });
            }
        };
        const sparkles = (a, count, radius = 2.2, life = 900, y0 = 0.6) => {
            const wrap = fxGroup(a, 'jiskry', life + 300);
            for (let i = 0; i < count; i++) {
                const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
                const dx = Math.cos(ang) * radius * a.size;
                const dy = Math.sin(ang) * radius * a.size * 0.8;
                part(wrap, 'hn-twinkle', SVG.star(STAR_COLORS[i % STAR_COLORS.length]), [0, a.size * y0],
                    [[0, 0, 0, 0, 'scale(0.2)'], [0.3, dx * 0.6, dy * 0.6, 1, 'scale(1.1) rotate(40deg)'], [1, dx, dy, 0, 'scale(0.5) rotate(120deg)']], life, { delay: i * 30 });
            }
        };
        const fluffs = (a, count, life = 900) => {
            const wrap = fxGroup(a, 'chmyri', life + 300);
            for (let i = 0; i < count; i++) {
                const side = i % 2 ? 1 : -1;
                const y = a.owlH * (0.42 + 0.12 * (i >> 1));
                part(wrap, 'hn-fluff', SVG.fluff(), [side * a.owlW * 0.3, y],
                    [[0, 0, 0, 0, 'scale(0.4)'], [0.25, side * a.size * 0.6, -a.size * 0.2, 1, 'scale(1)'], [1, side * a.size * 1.4, a.size * 0.6, 0, 'scale(0.6)']], life, { delay: i * 50 });
            }
        };
        // Jednotlivé reakce (o = sova: pet, cut, oči, stín; a = poloha efektů)
        const PET = {
            srdicka: (o, a) => {
                burst(a.fx, o.target, 'pet');
                eyes(o.happy, 900);
                move(o, 'poskok', [[0.15, 'scale(1.07, 0.92)'], [0.42, 'translateY(-9%) scale(0.95, 1.06)'], [0.7, 'scale(1.05, 0.95)'], [0.86, 'scale(0.99, 1.01)']], 620, 'cubic-bezier(0.3, 0.7, 0.4, 1)');
                shadowHop(o, 620);
                return 'nestPet';
            },
            radost: (o, a) => {
                burst(a.fx, o.target, 'joy');
                eyes(o.happy, 1500);
                move(o, 'zavrteni', [[0.12, 'scale(1.06, 0.94)'], [0.26, 'rotate(-7deg) scale(0.98, 1.03)'], [0.42, 'rotate(7deg)'], [0.58, 'rotate(-5deg)'], [0.74, 'rotate(4deg) scale(1.02, 0.98)'], [0.88, 'rotate(-1deg)']], 1000, 'ease-in-out');
                return 'nestPet';
            },
            rozhled: (o, a) => {
                eyes(o.big, 1300, 100);
                bubble(a, o.r.bubble, 250, 1300);
                move(o, 'rozhled', [[0.18, 'rotate(-11deg)'], [0.42, 'rotate(-10deg)'], [0.58, 'rotate(12deg)'], [0.84, 'rotate(11deg)']], 1800, 'ease-in-out');
                return 'nestPet';
            },
            noty: (o, a) => {
                notes(a, 4);
                eyes(o.happy, 1500);
                move(o, 'pohupovani', [[0.2, 'rotate(-6deg) translateY(-2%)'], [0.4, 'rotate(6deg)'], [0.6, 'rotate(-6deg) translateY(-2%)'], [0.8, 'rotate(5deg)']], 1500, 'ease-in-out');
                return 'nestNotes';
            },
            piruet: (o, a) => {
                eyes(o.happy, 900);
                sparkles(a, 6, 2.2, 900, 1.2);
                move(o, 'piruetka', [[0.14, 'translateY(0) scale(1.08, 0.9)'], [0.3, 'translateY(-15%) scale(1, 1)'], [0.4, 'translateY(-17%) scale(-1, 1)'], [0.52, 'translateY(-17%) scale(-1, 1)'], [0.64, 'translateY(-14%) scale(1, 1)'], [0.78, 'translateY(0) scale(1.07, 0.92)'], [0.9, 'translateY(0) scale(0.99, 1.01)']], 950, 'ease-in-out');
                shadowHop(o, 900, 0.65);
                return 'nestPet';
            },
            hu: (o, a) => {
                bubble(a, o.r.bubble, 120, 1400);
                eyes(o.big, 700);
                move(o, 'nacepyreni', [[0.2, 'scale(1.13, 1.1)'], [0.34, 'scale(0.95, 0.97)'], [0.5, 'scale(1.06, 1.05)'], [0.7, 'scale(0.99)']], 900, 'ease-out');
                fluffs(a, 4);
                // Houká jen sova, ostatní tvorové zacvrlikají
                return Nest.isCreatureSp(o.sp) ? 'nestPet' : 'nestHoot';
            },
            kridla: (o, a) => {
                const wings = flap(o.cut);
                if (!wings) fluffs(a, 4);
                sparkles(a, 3, 1.8, 800, 1.6);
                eyes(o.happy, 800);
                move(o, 'protrepani', [[0.12, 'scale(1.06, 0.95)'], [0.3, 'rotate(-4deg) scale(1.03, 1.02)'], [0.5, 'rotate(4deg) scale(1.05, 0.97)'], [0.7, 'rotate(-2deg)'], [0.86, 'scale(1.01, 0.99)']], 680, 'ease-in-out');
                return 'nestPet';
            },
            tanec: (o, a) => {
                notes(a, 3, 1700, 1.3);
                eyes(o.happy, 1500);
                move(o, 'tanec', [[0.12, 'translate(-6%, -5%) rotate(-9deg)'], [0.25, 'translate(-6%, 0) rotate(-4deg) scale(1.04, 0.96)'], [0.38, 'translate(6%, -5%) rotate(9deg)'], [0.5, 'translate(6%, 0) rotate(4deg) scale(1.04, 0.96)'], [0.63, 'translate(-6%, -5%) rotate(-9deg)'], [0.76, 'translate(-4%, 0) scale(1.04, 0.96)'], [0.9, 'translateY(-6%) scale(0.97, 1.03)']], 1600, 'ease-in-out');
                shadowHop(o, 1600, 0.85);
                return 'nestNotes';
            },
            otravena: (o, a) => {
                eyes(o.big, 500);
                eyes(o.closed, 1000, 650, 'oci2');
                const wrap = fxGroup(a, 'motani', 1900);
                part(wrap, 'hn-swirl', SVG.swirl(), [0, -a.size * 0.6], [[0, 0, 0, 0, 'scale(0.3) rotate(0deg)'], [0.2, 0, 0, 1, 'scale(1) rotate(200deg)'], [0.7, 0, 0, 1, 'scale(1) rotate(560deg)'], [1, 0, -4, 0, 'scale(0.6) rotate(720deg)']], 1300, { easing: 'linear' });
                for (let i = 0; i < 3; i++) {
                    const steps = 8;
                    const frames = Array.from({ length: steps + 1 }, (_, k) => {
                        const ang = (k / steps) * Math.PI * 2 + (i * Math.PI * 2) / 3;
                        return [k / steps, Math.cos(ang) * a.size * 1.5, -a.size * 0.5 + Math.sin(ang) * a.size * 0.45, k === 0 || k === steps ? 0 : 1, `scale(${(0.7 + 0.3 * Math.sin(ang)).toFixed(2)})`];
                    });
                    part(wrap, 'hn-orbit', SVG.star(STAR_COLORS[i]), [0, 0], frames, 1300, { easing: 'linear' });
                }
                bubble(a, o.r.bubble, 500, 1200);
                const puffs = fxGroup(a, 'oblacek', 1500);
                for (let i = 0; i < 2; i++) part(puffs, 'hn-puff', SVG.puff(), [a.side * (0.2 + i * 0.3) * a.size, a.owlH * 0.28], [[0, 0, 0, 0, 'scale(0.4)'], [0.3, a.side * a.size * 0.6, -a.size * 0.2, 0.9, 'scale(1)'], [1, a.side * a.size * 1.4, -a.size * 0.5, 0, 'scale(1.3)']], 800, { delay: 550 + i * 90 });
                move(o, 'otraveni', [[0.06, 'rotate(-4deg)'], [0.12, 'rotate(4deg)'], [0.18, 'rotate(-3deg)'], [0.26, 'none'], [0.38, 'translateX(-3%) rotate(-10deg) scale(0.95, 1)'], [0.82, 'translateX(-3%) rotate(-10deg) scale(0.95, 1)']], 1900, 'ease-in-out');
                return 'nestHmpf';
            },
            mazleni: (o, a) => {
                eyes(o.closed, 2000);
                const wrap = fxGroup(a, 'vrneni', 2400);
                for (let i = 0; i < 3; i++) {
                    const x = (i - 1) * a.size * 0.9;
                    part(wrap, 'hn-purr', `<span>${heartSvg()}</span>`, [x, -a.size * (0.2 + (i % 2) * 0.4)], [[0, 0, 4, 0, 'scale(0.3)'], [0.2, 0, 0, 1, 'scale(0.9)'], [0.35, 0, -2, 1, 'scale(0.7)'], [0.5, 0, -4, 1, 'scale(0.95)'], [0.65, 0, -6, 1, 'scale(0.72)'], [1, 0, -16, 0, 'scale(0.6)']], 1900, { delay: i * 220, easing: 'ease-in-out' });
                }
                if (o.target.dataset.pers === 'ospala' || o.target.classList.contains('hn-asleep')) part(wrap, 'hn-zz', '', [a.side * a.size * 1.2, -a.size * 0.4], [[0, 0, 0, 0, 'scale(0.5)'], [0.3, 4, -8, 1, 'scale(1)'], [1, 12, -28, 0, 'scale(1.2)']], 1700, { delay: 500, text: 'z' });
                move(o, 'pritulni', [[0.25, 'rotate(4deg) scale(1.03, 0.97)'], [0.5, 'rotate(3deg) scale(1.02, 0.98)'], [0.75, 'rotate(4deg) scale(1.03, 0.97)']], 2200, 'ease-in-out');
                return 'nestPet';
            },
            rozespala: (o, a) => {
                if (o.wink) eyes(o.wink, 650, 150);
                bubble(a, o.r.bubble, 200, 1300);
                move(o, 'zavrteni-ve-spanku', [[0.3, 'scale(1.02, 0.98)'], [0.6, 'rotate(-2deg) scale(1.01, 0.99)']], 1100, 'ease-in-out');
                return 'nestMhm';
            },
            pirko: (o, a) => {
                eyes(o.big, 1100, 150);
                const wrap = fxGroup(a, 'pirko', 2800);
                const fall = a.owlH * 0.5;
                part(wrap, 'hn-feather', SVG.feather(), [a.side * a.owlW * 0.22, a.owlH * 0.45],
                    [[0, 0, 0, 0, 'rotate(-20deg) scale(0.6)'], [0.1, a.side * 6, -8, 1, 'rotate(10deg) scale(1)'], [0.3, -a.side * 10, fall * 0.3, 1, 'rotate(-30deg)'], [0.5, a.side * 12, fall * 0.55, 1, 'rotate(25deg)'], [0.7, -a.side * 8, fall * 0.8, 1, 'rotate(-20deg)'], [0.85, a.side * 4, fall * 0.95, 1, 'rotate(10deg)'], [1, a.side * 4, fall, 0, 'rotate(60deg) scale(0.9)']],
                    2500, { easing: 'ease-in-out' });
                move(o, 'leknuti', [[0.15, 'translateY(-5%) scale(0.96, 1.05)'], [0.35, 'scale(1.03, 0.97)'], [0.55, 'none']], 700, 'ease-out');
                return 'nestPet';
            },
            kychnuti: (o, a) => {
                eyes(o.closed, 420);
                bubble(a, o.r.bubble, 380, 1200);
                const wrap = fxGroup(a, 'kychnuti', 1600);
                for (let i = 0; i < 4; i++) {
                    const dx = (i - 1.5) * a.size * 0.7;
                    part(wrap, 'hn-puff hn-puff-s', SVG.puff(), [0, a.owlH * 0.26], [[0, 0, 0, 0, 'scale(0.3)'], [0.25, dx * 0.6, a.size * 0.3, 0.95, 'scale(0.8)'], [1, dx * 1.5, a.size * 0.9, 0, 'scale(1.3)']], 900, { delay: 380 + i * 40 });
                }
                move(o, 'kychnuti', [[0.3, 'translateY(1%) rotate(-3deg) scale(0.97, 1.05)'], [0.42, 'translateY(3%) rotate(5deg) scale(1.08, 0.9)'], [0.56, 'scale(0.98, 1.02)'], [0.7, 'scale(1.01, 0.99)']], 1000, 'ease-in-out');
                return 'nestSneeze';
            }
        };
        // Klepnutí (nebo podržení) na sovu: počítadlo, výběr reakce, provedení. Vrací reakci (pro testy a zvuk).
        const petOwl = (target, { hold = false } = {}) => {
            const cutEl = target && target.isConnected && target.querySelector('.hn-live');
            if (!cutEl || typeof document === 'undefined') return null;
            prepOwl(cutEl);
            prepWings(cutEl);
            const id = target.dataset.id || target.dataset.owlId || 'hnizdo';
            const t = nowMs();
            const combo = hold ? (combos.get(id) || { n: 0, at: t }) : Nest.petCombo(combos.get(id), t);
            combos.set(id, combo);
            const [sp, phaseText] = cutEl.dataset.owl.split('|');
            const phase = Number(phaseText) || 1;
            // Smutná nebo nemocná sova se jen tiše raduje (srdíčka, šťastné oči), nerozjaří se ani neotráví
            const low = target.classList.contains('hn-low');
            const tv = String(target.dataset.traits || '').split(',').map(Number);
            const traits = tv.length === 4 && tv.every(n => n >= 1) ? Object.fromEntries(Nest.TRAITS.map((t, i) => [t, tv[i]])) : null;
            const r = Nest.petReaction({ n: low ? Math.min(combo.n, 2) : combo.n, hold, asleep: target.classList.contains('hn-asleep'), phase, sp, pers: target.dataset.pers || '', last: lastPet.get(id) || '', traits });
            // Moudrost 4–5: občas řekne naučenou větu (jen v hnízdě a krmítku, kde je bublina)
            if (r.say && target.dataset.nestCreature === 'owl') { const st = load(); const facts = Nest.learnedFacts(st.c[hereId(st)]); if (facts.length) sayLater(facts[Math.floor(Math.random() * facts.length)], 500); }
            lastPet.set(id, r.id);
            target.dataset.pet = r.id;
            target.dataset.petTier = String(r.tier);
            target.dataset.petN = String(combo.n);
            target.dataset.petAt = String(Math.round(t));
            const a = where(target);
            if (!a) return r;
            const o = {
                r, sp, target, cut: cutEl, pet: target.querySelector('.hn-pet'), shadow: target.querySelector('.hn-shadow'),
                happy: cutEl.querySelector('.hn-happy'), closed: cutEl.querySelector('.hn-pe-closed'), big: cutEl.querySelector('.hn-pe-big'), wink: cutEl.querySelector('.hn-pe-wink')
            };
            const tone = PET[r.id](o, a);
            sound(tone);
            return r;
        };
        // Podržení prstu na sově = mazlení (klepnutí, které po něm přijde, se už nepočítá)
        const holdOwl = (owl) => {
            const id = owl.dataset.id || owl.dataset.owlId || hereId(load());
            petSave(id);
            petOwl(owl, { hold: true });
        };
        const petSave = (id) => {
            const state = load();
            const c = id && state.c[id];
            if (!c || !c.hatched || c.pet === today()) return;
            const result = Nest.pet(state, id, today());
            if (result.ok) save(result.state);
        };
        const held = (button) => {
            if (!button.hnHeld || nowMs() - button.hnHeld > 1500) return false;
            button.hnHeld = 0;
            return true;
        };
        if (deps.appContent && deps.appContent.addEventListener) {
            let press = null;
            const OWL = '[data-nest-creature="owl"], [data-action="nest-owl"]';
            const release = () => { if (press) { clearTimeout(press.timer); press = null; } };
            deps.appContent.addEventListener('pointerdown', (event) => {
                const owl = event.target && event.target.closest ? event.target.closest(OWL) : null;
                release();
                if (!owl || (typeof event.button === 'number' && event.button > 0)) return;
                press = { x: event.clientX, y: event.clientY, timer: setTimeout(() => { press = null; if (!owl.isConnected) return; owl.hnHeld = nowMs(); holdOwl(owl); }, HOLD_MS) };
            });
            deps.appContent.addEventListener('pointermove', (event) => { if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 14) release(); });
            for (const type of ['pointerup', 'pointercancel']) deps.appContent.addEventListener(type, release);
            deps.appContent.addEventListener('contextmenu', (event) => { if (event.target && event.target.closest && event.target.closest(OWL)) event.preventDefault(); });
        }
        // Peříčka za péči přiletí od sovy do počítadla (oblouk: vodorovně rovnoměrně, svisle se zrychlením), počítadlo poskočí
        const flyFeathers = (count) => {
            const wrap = root();
            const chip = wrap && wrap.querySelector('[data-nest-feathers]');
            const from = wrap && wrap.querySelector('[data-nest-creature]');
            if (!chip || count <= 0) return;
            const bump = () => { chip.classList.remove('hn-bump'); void chip.offsetWidth; chip.classList.add('hn-bump'); };
            if (!from || calm()) { bump(); return; }
            const base = wrap.getBoundingClientRect();
            const a = from.getBoundingClientRect();
            const b = chip.getBoundingClientRect();
            for (let i = 0; i < Math.min(count, 4); i++) {
                const el = document.createElement('span');
                el.className = `hn-fly hn-c${i} pointer-events-none absolute`;
                el.setAttribute('aria-hidden', 'true');
                el.innerHTML = `<span class="hn-fly-y block">${feather('h-6 w-6')}</span>`;
                const x = a.left - base.left + a.width * 0.5 - 12;
                const y = a.top - base.top + a.height * 0.55 - 12;
                el.style.left = `${x}px`;
                el.style.top = `${y}px`;
                el.style.setProperty('--dx', `${b.left - base.left + 14 - x}px`);
                el.style.setProperty('--dy', `${b.top - base.top + b.height / 2 - 12 - y}px`);
                wrap.appendChild(el);
                setTimeout(() => el.remove(), 1400 + i * 120);
            }
            setTimeout(bump, 1050);
        };
        // Podání léku (tlačítkem, klepnutím na lék i přetažením na tvora): vyléčí, ukáže hlášku a reakci. dragged = lék už do tvora
        // vletěl (přetažením), takže se nad hlavou znovu neukazuje a místo toho přijde úleva (relief). true = vyléčeno.
        const giveCure = (useId, dragged = false) => {
            const result = Nest.cure(load(), today(), useId, now(), here());
            if (!result.ok) { deps.showToast(result.reason); render(); return false; }
            save(result.state);
            sound('nest');
            if (invTab === 'leky') invTab = '';
            const healed = hereId(result.state) ? result.state.c[hereId(result.state)] : null;
            const well = healed && !healed.hatched ? 'Vejce je v pořádku.' : healed && Nest.isCreatureSp(healed.sp) ? `${healed.name || cap(kindWord(healed))} je ${fem(healed, 'zdravá', 'zdravý')}.` : 'Sovička je zdravá.';
            deps.showToast(useId === 'lekarnicka' ? `Lékárnička pomohla. ${well}` : `Lék pomohl. ${well}`);
            render();
            react('cure', dragged ? null : useId);
            if (dragged) relief();
            return true;
        };
        // Úleva po léku podaném přetažením: tvor se rozzáří (měkká zelenozlatá záře se rozplyne), vyskočí srdíčka, sova šťastně
        // přivře oči, vydechne (obláček) a řekne „Uf, díky!“. Vejce jen záře a srdíčka. Při „omezit pohyb“ se vše jen prolne na místě.
        const relief = () => {
            const wrap = root();
            const target = wrap && wrap.querySelector('[data-nest-stage] [data-nest-creature]');
            const a = target && where(target);
            if (!a || typeof document === 'undefined') return;
            const owlish = target.dataset.nestCreature === 'owl';
            const glow = fxGroup(a, 'uleva', 2600);
            const size = Math.max(a.owlW, a.size * 3) * 1.35;
            const ring = part(glow, 'hn-heal-glow', '', [0, a.owlH * 0.42], [[0, 0, 0, 0, 'scale(0.35)'], [0.28, 0, 0, 0.95, 'scale(1)'], [0.62, 0, 0, 0.6, 'scale(1.12)'], [1, 0, 0, 0, 'scale(1.45)']], 1500, { easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' });
            ring.style.setProperty('--hg', `${size.toFixed(1)}px`);
            burst(a.fx, target, 'joy');
            if (!owlish) return;
            const cutEl = target.querySelector('.hn-live');
            eyes(cutEl && cutEl.querySelector('.hn-happy'), 1500, 450);
            // Vydechnutí: obláček od zobáku do strany
            part(glow, 'hn-puff hn-puff-s', SVG.puff(), [a.side * a.size * 0.5, a.owlH * 0.3], [[0, 0, 0, 0, 'scale(0.3)'], [0.3, a.side * a.size * 0.5, -a.size * 0.1, 0.9, 'scale(0.9)'], [1, a.side * a.size * 1.5, -a.size * 0.45, 0, 'scale(1.35)']], 1000, { delay: 600 });
            bubble(a, 'Uf, díky!', 750, 1500);
        };

        // ----- Věc přetažením na tvora (myš i prst, Pointer Events): karta v inventáři pod scénou (jídlo, koupel, hračka, uspání, dečka,
        // lék, posilovač, babička sova) jde chytit a přetáhnout na tvora ve scéně. Kopie věci se zvedne (zvětší a nakloní, se stínem)
        // a jde za prstem (u prstu kousek nad ním, ať ho prst nezakrývá). Když je věc nad tvorem, tvor zvedne hlavu s velkýma očima
        // a záře kolem něj zesílí. Puštěná nad tvorem věc do něj vletí obloukem a stane se totéž co po klepnutí (péče, lék s úlevou,
        // posilovač, okno hlídání); jinde se s pružným překmitem vrátí na místo. Karta má touch-action: pan-x, takže vodorovné
        // přejetí prstem posouvá řádek karet a tah nahoru k tvorovi věc zvedne. Klepnutí bez pohybu věc podá jako tlačítko.
        // Animuje se jen transform a opacity; při „omezit pohyb“ lék nelétá: jen se prolne pryč a reakce se prolnou na místě.
        const DRAG_SLOP = 6;
        // Podržení prstu na kartě v posuvném řádku, po kterém jde věc táhnout i do strany (jinak jen nahoru, do strany se posouvá)
        const DRAG_HOLD = 350;
        const DRAG_SIZE = 64;
        let drag = null; // { id, handle, item, x0, y0, x, y, lift, live, ghost, over, raf }
        let dragEnded = -1e9;
        const dragTarget = () => { const wrap = root(); return wrap && wrap.querySelector('[data-nest-stage] [data-nest-creature]'); };
        // Kam lék pustit: obrázek tvora (box .hn-scale má velikost fáze) a kousek okolo, ať se trefí i malé dítě
        const overTarget = (el, x, y) => {
            if (!el) return false;
            const r = (el.querySelector('.hn-scale') || el).getBoundingClientRect();
            const pad = Math.max(16, r.width * 0.12);
            return x >= r.left + r.width * 0.1 - pad && x <= r.right - r.width * 0.1 + pad && y >= r.top + r.height * 0.08 - pad && y <= r.bottom + pad * 0.5;
        };
        const ghostAt = (x, y) => `translate3d(${(x - DRAG_SIZE / 2).toFixed(1)}px, ${(y - DRAG_SIZE / 2).toFixed(1)}px, 0)`;
        // Tvor si lék všimne: sova se natáhne a zvedne hlavu s velkýma očima, vejce se nadmout; on = false vše vrátí
        const lookUp = (el, on) => {
            const stage = el && el.closest('[data-nest-stage]');
            if (stage) stage.classList.toggle('hn-cure-hover', on);
            if (!el) return;
            const cutEl = el.querySelector('.hn-live');
            if (on && cutEl) prepOwl(cutEl);
            const body = el.querySelector('.hn-pet') || el.querySelector('.hn-shake');
            if (body && body.animate && !calm()) {
                const from = getComputedStyle(body).transform;
                if (body.hnLook) { try { body.hnLook.cancel(); } catch (e) { /* už doběhla */ } }
                const pose = el.dataset.nestCreature === 'owl' ? 'translateY(-4%) scale(1.03, 1.06)' : 'scale(1.06, 1.04)';
                body.hnLook = body.animate([{ transform: from === 'none' ? 'none' : from }, { transform: on ? pose : 'none' }], { duration: on ? 280 : 220, easing: on ? 'cubic-bezier(0.3, 0.7, 0.4, 1.4)' : 'ease-out', fill: 'forwards', id: 'hnCure-look' });
            }
            const big = cutEl && cutEl.querySelector('.hn-pe-big');
            if (big && big.animate) {
                if (big.hnLook) { try { big.hnLook.cancel(); } catch (e) { /* už doběhla */ } }
                big.hnLook = big.animate([{ opacity: on ? 0 : 1 }, { opacity: on ? 1 : 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards', id: 'hnCure-eyes' });
            }
        };
        const dragListen = (on) => {
            if (typeof window === 'undefined') return;
            const method = on ? 'addEventListener' : 'removeEventListener';
            window[method]('pointermove', dragMove, { passive: false });
            window[method]('pointerup', dragUp);
            window[method]('pointercancel', dragCancel);
        };
        const dragBegin = () => {
            const d = drag;
            d.live = true;
            // Z karty inventáře se zvedá obrázek věci (ne celá karta)
            d.art = d.handle.querySelector('.hn-card-art') || d.handle;
            d.from = d.art.getBoundingClientRect();
            const ghost = document.createElement('div');
            ghost.className = 'hn-drag';
            ghost.setAttribute('aria-hidden', 'true');
            ghost.dataset.cureGhost = d.item;
            // (karta péče navíc bez předmětu, třeba Vymést: zvedne se její ikona)
            ghost.innerHTML = `<div class="hn-drag-lift">${d.item && Nest.ITEMS[d.item] ? img(Nest.itemArt(d.item), 'h-full w-full object-contain') : d.art.innerHTML}</div>`;
            ghost.style.transform = ghostAt(d.from.left + d.from.width / 2, d.from.top + d.from.height / 2);
            document.body.appendChild(ghost);
            d.ghost = ghost;
            d.handle.classList.add('hn-drag-src');
            const stage = d.handle.closest('[data-nest-screen]') && root() && root().querySelector('[data-nest-stage]');
            if (stage) stage.classList.add('hn-cure-aiming');
            // Zvednutí: lék povyskočí do ruky (z velikosti v liště na velikost kopie), pak jen jde za prstem
            const lift = ghost.firstElementChild;
            const small = Math.min(1, d.from.width / DRAG_SIZE);
            if (lift.animate) lift.animate(calm() ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: `scale(${small.toFixed(2)})` }, { transform: 'scale(1.12) rotate(-12deg)', offset: 0.6 }, { transform: 'scale(1) rotate(-8deg)' }], { duration: calm() ? 120 : 240, easing: 'ease-out', fill: 'forwards', id: 'hnCure-lift' });
            sound('nestPet');
        };
        const dragPaint = () => {
            const d = drag;
            if (!d || !d.ghost) return;
            d.raf = 0;
            const gx = d.x;
            const gy = d.y + d.lift;
            d.ghost.style.transform = ghostAt(gx, gy);
            const el = dragTarget();
            const over = overTarget(el, gx, gy);
            if (over !== d.over) { d.over = over; d.ghost.classList.toggle('hn-drag-over', over); lookUp(el, over); }
        };
        const dragMove = (event) => {
            const d = drag;
            if (!d || event.pointerId !== d.id) return;
            d.x = event.clientX;
            d.y = event.clientY;
            if (!d.live) {
                const dx = d.x - d.x0;
                const dy = d.y - d.y0;
                if (Math.hypot(dx, dy) < DRAG_SLOP) return;
                // Karta v posuvném řádku inventáře: vodorovný tah je posouvání (prohlížeč řádek posune sám), věc se zvedne jen tahem
                // nahoru (k tvorovi), nebo po podržení prstu (DRAG_HOLD ms) libovolným směrem. Hlášení hráče 30. 11. 2026: „hned při
                // prvním doteku chytnu tu věc, i když chci jen scrollovat“.
                if (d.row && nowMs() - d.t0 < DRAG_HOLD && !(dy < 0 && -dy > Math.abs(dx) * 1.2)) { dragStop(); dragEnded = nowMs(); return; }
                dragBegin();
            }
            if (event.cancelable) event.preventDefault();
            if (!d.raf) d.raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(dragPaint) : (dragPaint(), 0);
        };
        const dragStop = () => {
            const d = drag;
            drag = null;
            dragListen(false);
            if (d && d.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(d.raf);
            return d;
        };
        // Lék se vrátí do lišty (s pružným překmitem); tvor a záře se uklidní
        const springBack = (d) => {
            const el = dragTarget();
            lookUp(el, false);
            const stage = root() && root().querySelector('[data-nest-stage]');
            if (stage) stage.classList.remove('hn-cure-aiming');
            const ghost = d.ghost;
            const home = d.art && d.art.isConnected ? d.art.getBoundingClientRect() : d.from;
            const done = () => { ghost.remove(); d.handle.classList.remove('hn-drag-src'); if (el) [el.querySelector('.hn-pet'), el.querySelector('.hn-shake')].forEach(b => { if (b && b.hnLook) { try { b.hnLook.cancel(); } catch (e) { /* už doběhla */ } } }); };
            if (!ghost.animate) { done(); return; }
            const back = calm()
                ? ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease', fill: 'forwards', id: 'hnCure-back' })
                : ghost.animate([{ transform: ghost.style.transform }, { transform: ghostAt(home.left + home.width / 2, home.top + home.height / 2) }], { duration: 460, easing: 'cubic-bezier(0.3, 1.45, 0.5, 1)', fill: 'forwards', id: 'hnCure-back' });
            if (!calm()) ghost.firstElementChild.animate([{ transform: 'scale(1) rotate(-8deg)' }, { transform: `scale(${Math.min(1, home.width / DRAG_SIZE).toFixed(2)}) rotate(0deg)` }], { duration: 460, easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)', fill: 'forwards' });
            back.onfinish = done;
            back.oncancel = done;
        };
        // Lék vletí obloukem do tvora (k hrudi), zmenší se a rozplyne; pak se vyléčí (giveCure) a přijde úleva
        const dropOn = (d, el, x, y) => {
            const ghost = d.ghost;
            const r = (el.querySelector('.hn-scale') || el).getBoundingClientRect();
            const tx = r.left + r.width / 2;
            const ty = r.top + r.height * (el.dataset.nestCreature === 'owl' ? 0.52 : 0.6);
            const stage = el.closest('[data-nest-stage]');
            const done = () => {
                ghost.remove();
                if (stage) stage.classList.remove('hn-cure-aiming', 'hn-cure-hover');
                if (d.need === 'cure') giveCure(d.item, true);
                else if (d.need === 'boost') useBoost(d.item);
                else if (d.need === 'sit') openSit();
                else doCare(d.need, d.item);
            };
            if (!ghost.animate) { done(); return; }
            if (calm()) {
                const fade = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease', fill: 'forwards', id: 'hnCure-in' });
                fade.onfinish = done;
                return;
            }
            const hop = Math.max(26, Math.hypot(tx - x, ty - y) * 0.35);
            const fly = ghost.animate([
                { transform: ghost.style.transform },
                { transform: ghostAt((x + tx) / 2, Math.min(y, ty) - hop), offset: 0.45 },
                { transform: ghostAt(tx, ty) }
            ], { duration: 520, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'forwards', id: 'hnCure-in' });
            ghost.firstElementChild.animate([{ transform: 'scale(1) rotate(-8deg)', opacity: 1 }, { transform: 'scale(0.95) rotate(14deg)', opacity: 1, offset: 0.55 }, { transform: 'scale(0.3) rotate(30deg)', opacity: 0 }], { duration: 520, easing: 'ease-in', fill: 'forwards' });
            fly.onfinish = done;
        };
        const dragUp = (event) => {
            const d = drag;
            if (!d || event.pointerId !== d.id) return;
            dragStop();
            if (!d.live) return; // klepnutí bez pohybu: věc podá click (data-action="nest-use")
            dragEnded = nowMs();
            const x = event.clientX;
            const y = event.clientY + d.lift;
            d.ghost.style.transform = ghostAt(x, y);
            const el = dragTarget();
            if (overTarget(el, x, y) && !busy) dropOn(d, el, x, y);
            else springBack(d);
        };
        const dragCancel = (event) => {
            const d = drag;
            if (!d || event.pointerId !== d.id) return;
            dragStop();
            if (d.live) { dragEnded = nowMs(); springBack(d); }
        };
        // Úchyty jsou karty inventáře na obrazovce Hnízda (inNest); poslech na dokumentu
        const dragHost = typeof document !== 'undefined' && document.addEventListener ? document : null;
        const inNest = (el) => Boolean(el) && Boolean(deps.appContent) && deps.appContent.contains(el);
        if (dragHost && deps.appContent) {
            dragHost.addEventListener('pointerdown', (event) => {
                const handle = event.target && event.target.closest ? event.target.closest('[data-cure-drag], [data-care-drag]') : null;
                if (!handle || !inNest(handle) || drag || busy || (typeof event.button === 'number' && event.button > 0)) return;
                drag = { id: event.pointerId, t0: nowMs(), row: Boolean(handle.closest('[data-nest-cards]')), handle, item: handle.dataset.cureDrag || handle.dataset.careDrag, need: handle.dataset.careNeed || 'cure', x0: event.clientX, y0: event.clientY, x: event.clientX, y: event.clientY, lift: event.pointerType === 'touch' ? -44 : -6, live: false, ghost: null, over: false, raf: 0 };
                dragListen(true);
            });
            // Po přetažení prohlížeč někdy pošle i klepnutí: to se nesmí počítat (lék by se podal dvakrát, nebo by se sova pohladila)
            dragHost.addEventListener('click', (event) => {
                if (nowMs() - dragEnded < 450 && inNest(event.target)) { event.stopImmediatePropagation(); event.preventDefault(); }
            }, true);
        }
        // Víc (oddíl 31): jen věci hnízda v mřížce 2 × 3 stejně velkých dlaždic s obrázky (zásoba, sklad vajec, album, výzdoba, parťák
        // a strážce, hlídání), se zapnutými výměnami pod nimi jeden řádek Burza (oddíl 34: nabídky, dražby, výměny a dárky v jednom
        // okně), věta, kde je profil tvora, a dole Vývojář. Jméno, schopnosti, karty a předání tvora jsou v profilu.
        const openMenu = () => {
            const state = load();
            const t = today();
            const bal = Nest.balance(state);
            const sit = Nest.sitInfo(state, t);
            const special = Object.keys(bal.items).filter(item => Nest.ITEMS[item].tier === 'better');
            const albumCount = Nest.album(state);
            const items = Object.values(bal.items).reduce((sum, n) => sum + n, 0);
            const stored = [...Nest.stored(state), ...Nest.waiting(state)];
            const pt = Nest.partnerId(state);
            const gd = Nest.guardianId(state);
            const art = (src) => img(src, 'h-11 w-11 shrink-0 object-contain');
            const helpersArt = pt || gd
                ? `<span class="relative flex h-11 w-16 shrink-0 items-end justify-center" aria-hidden="true">${gd ? thumb(state.c[gd], 'absolute bottom-0 left-0 h-11 w-11', 'stastne') : ''}${pt && pt !== gd ? thumb(state.c[pt], `absolute bottom-0 ${gd ? 'right-0 h-10 w-10' : 'left-2.5 h-11 w-11'}`, 'stastne') : ''}</span>`
                : '<span class="hn-disc flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><i data-lucide="shield-check" class="h-6 w-6"></i></span>';
            const tile = (key, icon, title, text) => `<button type="button" data-menu="${key}" class="hn-panel hn-vic-tile flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-2 text-center">${icon}<span class="hn-ink block w-full wrap-anywhere text-[13.5px] font-black leading-tight">${title}</span><span class="hn-ink-2 block w-full wrap-anywhere text-[11px] font-semibold leading-snug">${text}</span></button>`;
            const row = (attrs, icon, title, text) => `<button type="button" ${attrs} class="${ROW}">${icon}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">${title}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${text}</span></span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>`;
            dialog('Hnízdo', `
                <div data-nest-menu class="flex flex-col gap-1.5">
                    <div class="grid auto-rows-fr grid-cols-2 gap-1.5">
                        ${tile('items', art(`${ART}/denni-balicek.webp`), 'Zásoba', `${plural(items, 'předmět', 'předměty', 'předmětů')}${special.length ? ' · vzácné věci' : ''}`)}
                        ${tile('sklad', Profile.icon('sklad', stored.length ? thumb(state.c[stored[0]], 'h-11 w-11 shrink-0') : eggImg({ s: 'ovalne-kropenate', c: 'kremova' }, 'h-11 w-11 shrink-0'), 'h-11 w-11'), 'Sklad vajec', `${Nest.stored(state).length}/${Nest.STORE_MAX} vajec`)}
                        ${tile('album', Profile.icon('album', art('icons/topics/album.webp'), 'h-11 w-11'), 'Album sbírky', `${albumCount.have} objeveno`)}
                        ${tile('decor', Profile.icon('vyzdoba', art(`${ART}/predmet-vlajecka.webp`), 'h-11 w-11'), 'Výzdoba', plural(Nest.decorOf(state, DECO_PLACE(here())).length, 'ozdoba', 'ozdoby', 'ozdob'))}
                        ${tile('helpers', Profile.icon('partak-strazce', helpersArt, 'h-11 w-11'), 'Parťák a strážce', esc(Skills.helpersLine(state)))}
                        ${tile('sit', art(`${ART}/pomocnik-babicka-sova.webp`), 'Hlídání', sit.active ? `Hlídá do ${shortDate(sit.active.to)}` : `Zdarma ještě ${sit.freeLeft}×${sit.items ? `, babičky ${sit.items}×` : ''}`)}
                    </div>
                    ${tradeApi() ? `<button type="button" data-menu="burza" class="${ROW} hn-burza-menu !min-h-[2.75rem] !gap-2.5 !py-1 !pl-2">${img(BurzaUi.IMG.buy, 'h-9 w-9 shrink-0 object-contain')}<span class="min-w-0 flex-1"><span class="hn-ink block text-[14px] font-black leading-tight">Burza</span><span class="hn-ink-2 block wrap-anywhere text-[11px] font-semibold leading-snug">Nabídky, dražby, výměny a dárky</span></span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>` : ''}
                    <p data-menu-profile class="hn-ink-2 flex items-start gap-1.5 px-1 text-[11.5px] font-semibold leading-snug"><i data-lucide="info" class="hn-accent mt-0.5 h-3.5 w-3.5 shrink-0"></i><span>Jméno, schopnosti a karty tvora najdeš v jeho profilu. Klepni na jméno nad obrázkem.</span></p>
                    ${deps.dev && deps.dev() ? `<div data-nest-dev-row class="rounded-2xl border-2 border-dashed border-amber-400/70 p-1">${row('data-menu="dev"', '<span class="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200"><i data-lucide="settings-2" class="h-5 w-5"></i></span>', 'Vývojář', 'Vejce, fáze, barvy, karty, čas a předměty na zkoušku')}</div>` : ''}
                </div>`, (event) => {
                const button = event.target.closest('[data-menu]');
                if (!button) return;
                const which = button.dataset.menu;
                if (which === 'items') openItems();
                else if (which === 'sklad') { deps.closeDialog(); marketTab = 'sklad'; open('market'); }
                else if (which === 'sit') openSit();
                else if (which === 'album') openAlbum();
                else if (which === 'helpers') openHelpers('pt');
                else if (which === 'decor') openDecor();
                else if (which === 'dev') openDev();
                else if (which === 'burza') openBurza();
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
                if (event.target.closest('[data-build-visit]')) { deps.closeDialog(); if (root() && isHome(view)) switchTo(site, 1); else { view = site; lastHome = site; render(); } return; }
                if (event.target.closest('[data-build-egg]')) {
                    deps.closeDialog();
                    view = site; lastHome = site; render();
                    if (eggs) openPickEgg(site); else { marketTab = 'vejce'; open('market'); }
                }
            });
            sound('nestHatch');
        };
        // Zásoba ve Víc: jen přehled všeho, co hráč má (i věcí, jejichž záložka teď není vidět, třeba krmení u vejce). Používají se
        // v inventáři pod scénou (záložky potřeb, Léky, Posilovače).
        const openItems = () => {
            const state = load();
            const bal = Nest.balance(state);
            const ids = Object.keys(bal.items).sort((a, b) => Nest.ITEM_IDS.indexOf(a) - Nest.ITEM_IDS.indexOf(b));
            const tile = (id) => {
                const item = Nest.ITEMS[id];
                return `<div class="hn-panel${item.tier === 'better' ? ' hn-rare' : ''} relative flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-center">
                    ${img(Nest.itemArt(id), 'h-9 w-9 object-contain')}
                    <span class="hn-ink block w-full hyphens-auto wrap-anywhere text-[10.5px] font-black leading-tight" lang="cs">${esc(item.name)}</span>
                    <span class="hn-ink-2 text-[10.5px] font-bold tabular-nums">${bal.items[id]}×</span>
                </div>`;
            };
            dialog('Zásoba', `
                <div class="flex flex-col gap-2">
                    ${ids.length ? `<div class="grid grid-cols-4 gap-1.5">${ids.map(tile).join('')}</div>` : '<p class="px-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300">Zásoba je prázdná. Věci dostaneš za Kvíz dne, Dnešní otázky, Řetězovku, Tajemnou otázku, Minihry dne a trénink.</p>'}
                    <p data-items-how class="px-1 text-[11.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Věci se používají v záložkách pod obrázkem: vyber záložku a věc přetáhni na tvora, nebo na ni klepni. Běžných věcí uschováš nejvýš ${Nest.COMMON_CAP}, co je navíc, promění se v peříčka. Vzácné věci (zlatý rámeček) přicházejí zhruba jednou za týden.</p>
                </div>`);
        };
        // Posilovač (teplý kámen, vitamíny, zlatý pamlsek): ze záložky Posilovače klepnutím, nebo přetažením na tvora (careDrag)
        const useBoost = (itemId) => {
            const result = Nest.boost(load(), today(), itemId, now(), here());
            if (!result.ok) { deps.showToast(result.reason); return false; }
            save(result.state);
            if (result.events) pendingEvents.push(...result.events);
            deps.closeDialog();
            const grownUp = result.state.c[hereId(result.state)];
            deps.showToast(Nest.ITEMS[itemId].boost === 'egg' ? 'Vejce je o den blíž k líhnutí.' : grownUp && Nest.isCreatureSp(grownUp.sp) ? `${grownUp.name || cap(kindWord(grownUp))} ${fem(grownUp, 'povyrostla', 'povyrostl')} o den.` : 'Sovička povyrostla o den.');
            render();
            react(Nest.ITEMS[itemId].boost === 'egg' ? 'warm' : 'boost', itemId);
            return true;
        };
        const openSit = () => {
            const state = load();
            const t = today();
            const info = Nest.sitInfo(state, t);
            const body = info.active ? `
                <p class="text-[14px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Babička sova hlídá do ${shortDate(info.active.to)}. Do té doby se nic nezhorší, jen se zastaví růst.</p>
                <button type="button" data-sit="end" class="${BTN} w-full">Jsem zpět, ukončit hlídání</button>` : `
                <div class="flex items-center gap-3">${img(`${ART}/pomocnik-babicka-sova.webp`, 'h-16 w-16 shrink-0 object-contain')}<p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Jedeš pryč? Babička sova pohlídá hnízdo až ${Nest.SIT_DAYS} dní. Nic se nezhorší, jen se mezitím zastaví růst. Kdykoli se můžeš vrátit dřív.</p></div>
                <p class="text-[12px] font-bold text-slate-500 dark:text-slate-400">${info.freeLeft ? `Letos zdarma ještě ${info.freeLeft}×.` : info.items ? `Hlídání zdarma letos došla, použije se babička ze zásoby (${info.items}×).` : 'Hlídání zdarma letos došla. Babičku sovu můžeš získat jako vzácnou věc za hraní.'}</p>
                <button type="button" data-sit="start" ${info.freeLeft || info.items ? '' : 'disabled'} class="${BTN} w-full">Pohlídat ${Nest.SIT_DAYS} dní</button>`;
            dialog('Hlídání babičkou sovou', `<div class="flex flex-col gap-3">${body}</div>`, (event) => {
                const button = event.target.closest('[data-sit]');
                if (!button) return;
                const result = button.dataset.sit === 'end' ? Nest.endSit(load(), today()) : Nest.startSit(load(), today());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                deps.closeDialog();
                const home = result.state.c[hereId(result.state)];
                deps.showToast(button.dataset.sit === 'end' ? `Vítej zpátky! ${home && home.hatched && Nest.isCreatureSp(home.sp) ? home.name || cap(kindWord(home)) : 'Sovička'} se těší.` : 'Babička sova hlídá. Hezký výlet!');
                render();
            });
        };
        // back = kam vrátí Nechat si (profil tvora); bez něj se okno zavře
        const confirmSell = (id, back = null) => {
            const state = load();
            const c = state.c[id];
            if (!c) return;
            const price = Nest.sellPrice(c);
            const what = c.hatched ? (c.name || (Nest.isCreatureSp(c.sp) ? cap(kindWord(c)) : 'Sovičku')) : 'Vejce';
            dialog('Předat do dobrých rukou?', `
                <div class="flex flex-col gap-3">
                    <div class="flex items-center gap-3">${thumb(c, 'h-16 w-16 shrink-0')}<p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(what)} si vezme do péče někdo jiný. Dostaneš ${price} peříček a vzpomínka zůstane v Sovím lese. Vrátit to nejde.</p></div>
                    <div class="grid grid-cols-2 gap-2"><button type="button" ${back ? 'data-sell-no' : 'data-close'} class="${BTN_SOFT}">Nechat si</button><button type="button" data-sell-yes class="${BTN}">Předat</button></div>
                </div>`, (event) => {
                if (back && event.target.closest('[data-sell-no]')) { back(); return; }
                if (!event.target.closest('[data-sell-yes]')) return;
                const result = Nest.sell(load(), id, today(), now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                deps.closeDialog();
                prof = null;
                deps.showToast(`Předáno do dobrých rukou. +${result.feathers} peříček`);
                render();
            });
        };
        // K čemu předmět je (potvrzení nákupu v Tržnici): vlastní poznámka, lék na nemoc s příznakem, nebo potřeba, kterou splní
        const itemPurpose = (id) => {
            const item = Nest.ITEMS[id];
            if (!item) return '';
            const parts = [];
            if (item.note) parts.push(item.note);
            else if (item.cure && Nest.ILLS[item.cure]) parts.push(`Lék na nemoc ${Nest.ILLS[item.cure].name}. Poznáš ji takhle: ${Nest.ILLS[item.cure].sign}`);
            if (item.need && Nest.NEEDS[item.need] && !item.note) parts.push(`Splní potřebu ${Nest.NEEDS[item.need].label} (${Nest.NEEDS[item.need].action}).${item.bonus ? ' Za použití dostaneš peříčko navíc.' : ''}`);
            // Oddíl 22: věc jen pro některé druhy, výzdoba
            if (item.only) parts.push(Nest.onlyText(id));
            if (item.deco) parts.push('Ozdobu umístíš v Hnízdě pod tlačítkem Víc, Výzdoba.');
            return parts.join(' ');
        };
        // Nákup v Tržnici: nejdřív se zeptá a řekne, k čemu věc je (hráč klepnutím nekoupí omylem)
        const confirmBuy = (id) => {
            const item = Nest.ITEMS[id];
            if (!item) return;
            const bal = Nest.balance(load());
            const afford = bal.feathers >= item.price;
            dialog(`Koupit: ${item.name}?`, `
                <div class="flex flex-col gap-3">
                    <div class="flex items-center gap-3">${img(Nest.itemArt(id), 'h-16 w-16 shrink-0 object-contain')}<div class="min-w-0 flex-1"><p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(itemPurpose(id))}</p><p class="mt-1 text-[12.5px] font-bold text-slate-500 dark:text-slate-400">Máš ${bal.items[id] || 0}× · cena ${item.price} peříček (máš ${bal.feathers})</p></div></div>
                    <div class="grid grid-cols-2 gap-2"><button type="button" data-close class="${BTN_SOFT}">Zpět</button><button type="button" data-buy-yes ${afford ? 'data-autofocus' : 'aria-disabled="true"'} class="${BTN} tabular-nums${afford ? '' : ' opacity-60'}">${feather('h-5 w-5')}Koupit za ${item.price}</button></div>
                </div>`, (event) => {
                if (!event.target.closest('[data-buy-yes]')) return;
                const result = Nest.buyItem(load(), id, today());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                sound('nest');
                deps.closeDialog();
                deps.showToast(`Koupeno: ${item.name}`);
                render();
            });
        };
        // Prodej věci ze zásoby (oddíl 36): kolik kusů (po jednom, nebo vše), celkem peříček; dražší prodej (od SELL_SURE peříček nebo
        // věc, která se v Tržnici koupit nedá) se potvrzuje zaškrtnutím. Ozdoba, která visí, se prodejem sundá (okno to řekne předem).
        const SELL_SURE = 20;
        const confirmSellItem = (id) => {
            const item = Nest.ITEMS[id];
            const state = load();
            const have = Nest.balance(state).items[id] || 0;
            if (!item || !have) { sellPick = null; deps.closeDialog(); render(); return; }
            const max = Math.min(have, Nest.SELL_MAX);
            if (!sellPick || sellPick.id !== id) sellPick = { id, n: 1, sure: false };
            const p = sellPick;
            p.n = Math.max(1, Math.min(max, p.n));
            const price = Nest.itemSellPrice(id);
            const total = price * p.n;
            const rare = !item.price && !item.mat;
            const needSure = total >= SELL_SURE || rare;
            const placed = Nest.decoPlaced(state, id);
            const ready = !needSure || p.sure;
            const step = (attrs, icon, label, off) => `<button type="button" ${attrs} ${off ? 'disabled' : ''} aria-label="${esc(label)}" class="hn-disc flex h-11 w-11 shrink-0 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="${icon}" class="h-5 w-5"></i></button>`;
            dialog(`Prodat: ${item.name}?`, `
                <div data-sell-confirm="${id}" data-sell-n="${p.n}" class="flex flex-col gap-2.5">
                    <div class="flex items-center gap-3">${img(Nest.itemArt(id), 'h-14 w-14 shrink-0 object-contain')}<div class="min-w-0 flex-1"><p class="text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Máš ${have}×. Za kus dostaneš ${plural(price, 'peříčko', 'peříčka', 'peříček')}.</p>${rare ? '<p class="mt-0.5 text-[12px] font-bold leading-snug text-slate-500 dark:text-slate-400">V Tržnici se tahle věc koupit nedá.</p>' : ''}</div></div>
                    ${max > 1 ? `<div data-sell-count class="flex items-center justify-center gap-2">${step('data-sell-step="-1"', 'minus', 'O kus méně', p.n <= 1)}<span data-sell-n-label class="hn-ink min-w-[3rem] text-center text-[20px] font-black tabular-nums">${p.n}×</span>${step('data-sell-step="1"', 'plus', 'O kus víc', p.n >= max)}<button type="button" data-sell-all ${p.n >= max ? 'disabled' : ''} class="${BTN_SOFT} !min-h-[2.75rem] !px-3 disabled:opacity-40">Vše (${max})</button></div>` : ''}
                    ${placed ? '<p data-sell-placed class="hn-panel hn-ink-2 rounded-2xl px-3 py-2 text-[12.5px] font-semibold leading-snug">Ozdoba teď visí v hnízdě. Prodejem ji sundáš.</p>' : ''}
                    ${needSure ? `<label class="hn-ink flex min-h-[2.75rem] items-center gap-2 text-[13px] font-black"><input type="checkbox" data-sell-sure ${p.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Opravdu chci prodat</label>` : ''}
                    <div class="grid grid-cols-2 gap-2"><button type="button" data-close class="${BTN_SOFT}">Zpět</button><button type="button" data-sell-yes ${ready ? 'data-autofocus' : 'disabled'} class="${BTN} tabular-nums">${feather('h-5 w-5')}Prodat za ${total}</button></div>
                </div>`, (event) => {
                const t = event.target;
                const stepBtn = t.closest('[data-sell-step]');
                if (stepBtn && !stepBtn.disabled) { p.n += Number(stepBtn.dataset.sellStep) || 0; p.sure = false; confirmSellItem(id); return; }
                const all = t.closest('[data-sell-all]');
                if (all && !all.disabled) { p.n = max; p.sure = false; confirmSellItem(id); return; }
                const sure = t.closest('[data-sell-sure]');
                if (sure) { p.sure = sure.checked; const yes = sure.closest('[data-sell-confirm]').querySelector('[data-sell-yes]'); if (yes) yes.disabled = !p.sure; return; }
                const yes = t.closest('[data-sell-yes]');
                if (!yes || yes.disabled) return;
                const result = Nest.sellItem(load(), id, p.n, today(), now(), { takeDown: true });
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                sound('nest');
                sellPick = null;
                deps.closeDialog();
                deps.showToast(`Prodáno: ${item.name} ${result.n}×. +${plural(result.feathers, 'peříčko', 'peříčka', 'peříček')}`);
                render();
            });
        };
        const confirmBuyEgg = (offerId) => {
            const state = load();
            const offer = Nest.marketEggs(state, today()).find(entry => entry.id === offerId);
            if (!offer || offer.sold) return;
            const afford = Nest.balance(state).feathers >= offer.price;
            dialog(`Koupit: ${Nest.EGG_TIERS[offer.tier]}?`, `
                <div class="flex flex-col gap-3">
                    <div class="flex items-center gap-3">${eggImg(offer.eg, 'h-16 w-16 shrink-0')}<p class="min-w-0 flex-1 text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(Nest.EGG_COLORS[offer.eg.c])} vejce. Půjde do prázdného hnízda, jinak do skladu. Co se z něj vylíhne, je překvapení.</p></div>
                    <div class="grid grid-cols-2 gap-2"><button type="button" data-close class="${BTN_SOFT}">Zpět</button><button type="button" data-buy-yes ${afford ? 'data-autofocus' : 'aria-disabled="true"'} class="${BTN} tabular-nums${afford ? '' : ' opacity-60'}">${feather('h-5 w-5')}Koupit za ${offer.price}</button></div>
                </div>`, (event) => {
                if (!event.target.closest('[data-buy-yes]')) return;
                // Do hnízda, odkud hráč přišel, je-li prázdné (oddíl 25), jinak do prvního prázdného, jinak do skladu
                const result = Nest.buyEgg(load(), today(), offerId, now(), lastHome);
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                deps.closeDialog();
                deps.showToast(result.toNest ? (result.place === 'nest' ? 'Vejce je v hnízdě.' : `Vejce je v hnízdě ${Nest.SITE_INFO[result.place].where}.`) : 'Vejce je ve skladu.');
                if (result.toNest) { view = result.place; lastHome = view; dropIn = true; }
                render();
            });
        };
        // Dečka na zahřátí vejce (nebo lampička na uspání) rovnou z Hnízda bez cesty do Tržnice; true = koupeno
        const buyNow = (itemId = Nest.WARM_ITEM) => {
            const result = Nest.buyItem(load(), itemId, today());
            if (!result.ok) { deps.showToast(result.reason); return false; }
            save(result.state);
            sound('nest');
            deps.showToast(`Koupeno: ${Nest.ITEMS[itemId].name}`);
            return true;
        };
        // Dospělá do Sovího lesa: krátké potvrzení (jde to vrátit, když bude hnízdo prázdné)
        const confirmSend = (id, back = null) => {
            const state = load();
            const c = state.c[id];
            if (!c || !Nest.isAdult(c)) return;
            const name = c.name || 'Sova';
            // Vánoční tvor (z krmítka) se do lesa stěhuje stejně, zpátky jde do krmítka
            const krm = c.w === 'krmitko';
            const text = krm
                ? `${esc(name)} se přestěhuje do Sovího lesa. Krmítko bude volné pro další Vánoční vejce. Zpátky ${fem(c, 'ji', 'ho')} můžeš vzít, kdykoli bude krmítko prázdné.`
                : `${esc(name)} se přestěhuje do Sovího lesa${Nest.isCreatureSp(c.sp) ? '' : ' k ostatním sovám'}. Hnízdo bude volné pro nové vejce. Zpátky ${fem(c, 'ji', 'ho')} můžeš vzít, kdykoli bude hnízdo prázdné.`;
            dialog('Poslat do Sovího lesa?', `
                <div class="flex flex-col gap-3">
                    <div class="flex items-center gap-3">${thumb(c, 'h-16 w-16 shrink-0', 'stastne')}<p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${text}</p></div>
                    <div class="grid grid-cols-2 gap-2"><button type="button" ${back ? 'data-send-no' : 'data-close'} class="${BTN_SOFT}">Nechat tady</button><button type="button" data-send-yes data-autofocus class="${BTN}">Poslat</button></div>
                </div>`, (event) => {
                if (back && event.target.closest('[data-send-no]')) { back(); return; }
                if (!event.target.closest('[data-send-yes]')) return;
                const result = Nest.sendToForest(load(), id, now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                prof = null;
                deps.closeDialog();
                sound('nest');
                deps.showToast(`${name} je v Sovím lese.`);
                // Sova jde s kamerou po cestě na svou polici (stránka voliéry, kde sedí, a její kartička)
                forestPage = Math.floor(Nest.forest(result.state).indexOf(id) / Nest.PERCHES);
                forestPick = id;
                if (view === 'nest' && root()) travel('forest', { id, sp: Nest.lookOf(c) });
                else if (isHome(view) && root()) switchTo('forest', 1);
                else { view = 'forest'; render(); }
            });
        };
        // Sova v Sovím lese: kdo je zač, a vypuštění do divočiny (natrvalo, až po potvrzení; vzpomínka zůstane, na rozloučenou peříčka)
        // Přestěhovat sovu (forestMove) na větev slot: obsazená větev = výměna. Sova přeskočí na nové místo (FLIP: z původní polohy
        // obloukem na novou), na jinou stránku se jen objeví. Stěhování pokračuje, dokud hráč neklepne na Hotovo.
        // Při přetažení (perchDrag) jde o sovu dragId a let začíná tam, kde ji hráč pustil (dragFrom); stěhování pak skončí
        const movePerch = (slot, dragId = '', dragFrom = null) => {
            const id = dragId || forestMove;
            if (!id || !Number.isInteger(slot)) return;
            const before = new Map([...deps.appContent.querySelectorAll('[data-action="nest-owl"]')].map(el => [el.dataset.id, el.getBoundingClientRect()]));
            const result = Nest.movePerch(load(), id, slot, now());
            if (!result.ok) { deps.showToast(result.reason); if (dragId) { forestMove = ''; render(); } return; }
            if (dragId) forestMove = '';
            if (!result.moved) { if (dragId) render(); return; }
            save(result.state);
            sound('nestPet');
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
                const pages = Nest.forestPages(load()) + 1;
                const to = forestPage + edge;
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
            forestPick = '';
            forestMove = d.id;
            render();
            const ghost = document.createElement('div');
            ghost.className = 'hn-perch-ghost';
            ghost.setAttribute('aria-hidden', 'true');
            ghost.dataset.perchGhost = d.id;
            ghost.innerHTML = `<div class="hn-drag-lift">${img(Nest.owlArt(d.sp, 5), 'h-full w-full object-contain')}</div>`;
            ghost.style.width = `${d.size}px`;
            ghost.style.height = `${d.size}px`;
            document.body.appendChild(ghost);
            d.ghost = ghost;
            const lift = ghost.firstElementChild;
            if (lift.animate) lift.animate(calm() ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'scale(1)' }, { transform: 'scale(1.12) rotate(-6deg)', offset: 0.6 }, { transform: 'scale(1.06) rotate(-4deg)' }], { duration: calm() ? 120 : 240, easing: 'ease-out', fill: 'forwards', id: 'hnPerch-lift' });
            const src = deps.appContent.querySelector(`[data-action="nest-owl"][data-id="${d.id}"]`);
            if (src) src.classList.add('hn-perch-src');
            sound('nestPet');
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
            dragEnded = nowMs();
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
            forestMove = '';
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
                if (!el || !deps.appContent.contains(el) || perchDrag || drag || busy || (typeof event.button === 'number' && event.button > 0)) return;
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
            const overlay = dialog(`Vypustit: ${name}?`, `
                <div data-release-ask class="flex flex-col gap-3">
                    <div class="flex items-center gap-3">${thumb(c, 'h-16 w-16 shrink-0', 'stastne')}
                    <p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(name)} odletí do divočiny natrvalo a už se nevrátí. Vzpomínka na ${fem(c, 'ni', 'něj')} zůstane${feathers ? ` a na rozloučenou ti nechá ${plural(feathers, 'peříčko', 'peříčka', 'peříček')}` : ''}.</p></div>
                    <div class="grid grid-cols-2 gap-2"><button type="button" data-release-no data-autofocus class="${BTN_SOFT}">Nechat v lese</button><button type="button" data-release-yes class="${BTN} !bg-rose-600">Vypustit</button></div>
                </div>`, (event) => {
                if (event.target.closest('[data-release-no]')) { openProfile(id); return; }
                if (!event.target.closest('[data-release-yes]')) return;
                const result = Nest.release(load(), id, today(), now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                prof = null;
                deps.closeDialog();
                save(result.state);
                sound('nest');
                forestPick = '';
                deps.showToast(`${name} ${fem(c, 'odletěla', 'odletěl')} do divočiny.${result.feathers ? ` ${fem(c, 'Nechala', 'Nechal')} ti ${plural(result.feathers, 'peříčko', 'peříčka', 'peříček')}.` : ''}`);
                // Sova vzlétne a zmizí, potom se les překreslí
                const el = deps.appContent.querySelector(`[data-action="nest-owl"][data-id="${id}"]`);
                const done = () => { if (view === 'forest') render(); };
                if (el && el.animate && !calm()) {
                    el.style.pointerEvents = 'none';
                    el.animate([{ transform: 'translate(0, 0) scale(1)', opacity: 1 }, { transform: 'translate(8%, -22%) scale(1.06)', opacity: 0.9, offset: 0.35 }, { transform: 'translate(30%, -120%) scale(0.7)', opacity: 0 }], { duration: 1100, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' }).finished.then(done, done);
                } else done();
            });
            const yes = overlay && overlay.querySelector('[data-release-yes]');
            if (yes) yes.focus({ preventScroll: true });
        };
        // Vložit vejce do prázdného hnízda: výběr ze skladu (i sovička, která čeká u babičky), jinak cesta do Tržnice
        // place: do hnízda (sovy a tvorové), nebo do Vánočního krmítka (jen Vánoční tvor); nabídka jen toho, co tam patří
        const openPickEgg = (place = 'nest') => {
            const state = load();
            const t = today();
            const krm = place === 'krmitko';
            const ids = [...Nest.waiting(state), ...Nest.stored(state)].filter(id => (Nest.placeOf(state.c[id]) === 'krmitko') === krm);
            const rows = ids.map(id => {
                const c = state.c[id];
                const left = c.w === 'sklad' ? Math.max(0, Nest.STORE_DAYS - (Nest.dayNum(t) - Nest.dayNum(c.st || t))) : null;
                return `<button type="button" data-pick="${esc(id)}" class="${ROW}">
                    ${thumb(c, 'hn-egg-pick h-11 w-11 shrink-0')}
                    <span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">${esc(c.hatched ? c.name : Nest.isSuperEgg(c.eg) ? Nest.eggName(c.eg) : Nest.EGG_TIERS[Nest.EGG_SHAPES[c.eg.s].tier])}</span><span class="${Nest.isSuperEgg(c.eg) && !c.hatched ? 'hn-super-text' : 'hn-ink-2'} block text-[11.5px] font-semibold leading-snug">${c.w === 'wait' ? 'Čeká u babičky sovy' : Nest.isSuperEgg(c.eg) ? 'Super vzácné vejce' : `${esc(Nest.EGG_COLORS[c.eg.c])} · ve skladu ještě ${daysText(left)}`}</span></span>
                    <span class="shrink-0 rounded-xl bg-brand-700 px-2.5 py-1.5 text-[12.5px] font-black text-white">Vložit</span>
                </button>`;
            }).join('');
            dialog(krm ? 'Vložit do krmítka' : 'Vložit vejce do hnízda', `
                <div class="flex flex-col gap-2">
                    ${rows || (krm ? '<p data-pick-empty class="hn-panel hn-ink-2 rounded-2xl px-3 py-3 text-[13px] font-semibold leading-snug">Ve skladu není žádné Vánoční vejce. Přináší ho o Vánocích Kvíz dne.</p>' : '<p data-pick-empty class="hn-panel hn-ink-2 rounded-2xl px-3 py-3 text-[13px] font-semibold leading-snug">Sklad je prázdný. Vejce koupíš v Tržnici za peříčka.</p>')}
                    ${krm ? '' : `<button type="button" data-pick-market class="${rows ? BTN_SOFT : BTN} w-full">${img(`${ART}/ikona-trznice.webp`, 'h-6 w-6 object-contain')}Koupit vejce v Tržnici</button>`}
                </div>`, (event) => {
                if (event.target.closest('[data-pick-market]')) { deps.closeDialog(); marketTab = 'vejce'; open('market'); return; }
                const button = event.target.closest('[data-pick]');
                if (!button) return;
                const result = Nest.moveToNest(load(), button.dataset.pick, today(), now(), place);
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                deps.closeDialog();
                view = result.place;
                lastHome = view;
                dropIn = true;
                render();
            });
        };
        // Do kterého hnízda (oddíl 25): vejce ze skladu do kteréhokoli prázdného postaveného hnízda, dospělý z lesa do prázdného
        // (nebo k výměně s dospělým); s jedinou možností rovnou, jinak okno s obrázky míst. from: 'sklad' | 'forest'
        const choosePlace = (id, from, done) => {
            const state = load();
            const c = state.c[id];
            if (!c || Nest.placeOf(c) === 'krmitko') { done(''); return; }
            const list = Nest.builtNests(state).filter(p => (from === 'forest' ? Nest.canBringHome(state, id, p) : !Nest.homeId(state, p)));
            if (list.length <= 1) { done(list[0] || ''); return; }
            // Hnízdo, odkud hráč přišel, je první
            list.sort((a, b) => (b === lastHome) - (a === lastHome));
            const tod = timeOfDay(pragueHour());
            const rows = list.map(p => {
                const other = Nest.homeId(state, p);
                const info = Nest.SITE_INFO[p];
                return `<button type="button" data-place-pick="${p}" class="${ROW}">
                    <span class="hn-place-thumb relative h-12 w-12 shrink-0 overflow-hidden rounded-xl">${img(Nest.sceneArt(p, tod), 'absolute inset-0 h-full w-full object-cover object-[50%_60%]')}</span>
                    <span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">${esc(info.name)}</span><span class="hn-ink-2 block text-[11.5px] font-semibold leading-snug">${other ? esc(`Vymění se s: ${state.c[other].name || 'sova'}`) : 'Volné'}</span></span>
                    <span class="shrink-0 rounded-xl bg-brand-700 px-2.5 py-1.5 text-[12.5px] font-black text-white">${from === 'forest' ? 'Sem' : 'Vložit'}</span>
                </button>`;
            }).join('');
            dialog(from === 'forest' ? `Kam ${c.name ? `půjde ${c.name}` : 'půjde'}?` : 'Do kterého hnízda?', `<div data-place-choice class="flex flex-col gap-2">${rows}</div>`, (event) => {
                const button = event.target.closest('[data-place-pick]');
                if (!button) return;
                deps.closeDialog();
                done(button.dataset.placePick);
            });
        };
        // sleep: k vylíhnutí Mudrlant přidal lampičku a polštářek na první uspání (Nest.hatch)
        // after = po uložení jména (profil tvora se otevře znovu); jinak se okno zavře
        const openName = (id, fresh, sleep = false, after = null) => {
            const state = load();
            const c = state.c[id];
            const suggestion = c && c.name ? c.name : Nest.NAMES[Nest.hash(id) % Nest.NAMES.length];
            const creature = Boolean(c) && Nest.isCreatureSp(c.sp);
            const said = c && c.sp ? Nest.SPECIES[c.sp].say || Nest.SPECIES[c.sp].name.toLowerCase() : '';
            deps.showDialog(fresh ? (creature ? 'Z vejce se vyklubalo mládě!' : 'Vylíhla se sovička!') : (creature ? 'Jméno' : 'Jméno sovičky'), `
                <form class="flex flex-col gap-3">
                    ${fresh && c ? `<div class="flex items-center gap-3">${owlPic(c.sp, 1, 'stastne', 'h-20 w-20 shrink-0')}<p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Je to <b>${esc(said)}</b>!${creature ? ' <b class="hn-super-text">Super vzácný tvor.</b>' : ''} ${esc(Nest.SPECIES[c.sp].fact)}</p></div>` : ''}
                    ${fresh && sleep ? `<p data-hatch-sleep class="flex items-center gap-2 text-[12.5px] font-bold leading-snug text-slate-600 dark:text-slate-300"><span class="flex shrink-0">${Nest.SLEEP_ITEMS.map(item => img(Nest.itemArt(item), 'h-8 w-8 object-contain')).join('')}</span>Mudrlant přidal lampičku a polštářek. Na první uspání za den je potřeba jedno z nich.</p>` : ''}
                    <label class="flex flex-col gap-1 text-[13px] font-bold text-slate-600 dark:text-slate-300">Jak se bude jmenovat?
                        <input id="nest-name" data-autofocus name="name" maxlength="16" autocomplete="off" value="${esc(suggestion)}" class="min-h-[2.75rem] rounded-xl border border-slate-300 bg-white px-3 text-base font-bold text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
                    </label>
                    <button type="submit" class="${BTN} w-full">Uložit jméno</button>
                </form>`, { onSubmit: (event) => {
                const value = event.target.querySelector('#nest-name').value;
                const result = Nest.rename(load(), id, value, now());
                if (result.ok) save(result.state);
                if (after) { render(); after(); return; }
                deps.closeDialog();
                render();
            } });
        };
        // Album sbírky (nest-album.js, nest-binder.js): skutečné sběratelské album, v kapsách karty tvorů hráče (hnízda, les,
        // vzpomínky) v jejich stylu a póze; klepnutí kartu vyjme a zvětší, Karta otevře okno karty (sdílení, styly, leštění).
        // Oddíl 35: kožené album přes celou výšku okna, záložky alb, přeskládání karet přetažením a vlastní alba.
        let albumPage = { sbirka: 0, styly: 0, balicky: 0 };
        const binderKey = (state, id, style) => `${id}|${style}|${Nest.Cards.hash(JSON.stringify([state.c[id], state.pt || '', state.gd || '', today()]))}`;
        const mountBinder = (overlay, kind, items, onOpen, extra = {}) => {
            const scope = overlay && overlay.querySelector(`[data-binder="${kind}"]`);
            if (!scope || !Card || !Binder) return null;
            // ck = karta vejce či fáze (oddíl 30), jinak karta tvora; sb = karta ze Sbírky karet (oddíl 32, bez živého tvora)
            const dataOf = (item) => (item.sb ? Nest.sbCardData(load(), item.sb) : Nest.cardData(load(), item.id, today(), item.ck || ''));
            const draw = (item) => { const data = dataOf(item); return data ? Card.render(data, { style: item.style }) : null; };
            const big = (item, box) => {
                const data = dataOf(item);
                return data ? previewInto(box, { ...data, card: item.style }, item.style, `Sběratelská karta: ${data.name}`) : null;
            };
            const pageKey = extra.pageKey || kind;
            const binder = Binder.mount(scope, { items, draw, big, openText: 'Karta', onOpen, calm, store: kind, page: albumPage[pageKey], icons: (el) => deps.renderIcons(el), ...extra });
            if (binder) scope.addEventListener('click', () => { albumPage[pageKey] = Math.max(0, binder.page()); });
            return binder;
        };
        // Karta ze Sbírky karet v kapse (oddíl 32): klíč mezipaměti ze záznamu karty, ne z tvora
        const sbItem = (state, x) => {
            const e = (state.sb || {})[x.sb] || {};
            const styleName = Card && Card.CARD_STYLES[x.style] ? Card.CARD_STYLES[x.style].name : '';
            const col = e.c && Nest.COLORS[e.c] ? ` ${Nest.COLORS[e.c].name}` : '';
            return {
                ...x, id: '', ck: '', key: `sb|${x.sb}|${x.style}|${Nest.Cards.hash(JSON.stringify([e, state.seed || '']))}`,
                label: `${Nest.SPECIES[e.sp] ? Nest.SPECIES[e.sp].short : ''}${col}: karta ${styleName}. Sbírka karet`,
                attrs: { 'data-collection-card': x.sb, 'data-collection-sp': e.sp || '' }
            };
        };
        // Karta tvora (i karta vejce a fáze) v kapse
        const creatureItem = (state, x) => {
            const c = state.c[x.id];
            const styleName = Card && Card.CARD_STYLES[x.style] ? Card.CARD_STYLES[x.style].name : '';
            // Karta vejce a karty fází (oddíl 30) leží před kartou tvora jako řada vývoje
            if (x.ck) {
                const ev = Nest.extraView(state, x.id, x.ck);
                const who = c.hatched && c.sp ? c.name || Nest.SPECIES[c.sp].short : Nest.eggName(c.eg);
                return {
                    ...x, key: binderKey(state, x.id, `${x.style}|${x.ck}`),
                    label: `${x.ck === 'e' ? `Karta vejce: ${Nest.eggName(c.eg)}` : `${who}, karta fáze ${ev ? ev.phaseName : ''}`}: ${styleName}. ${Album.GROUP_NAMES[x.group]}`,
                    attrs: { 'data-album-card': x.id, 'data-album-ck': x.ck }
                };
            }
            const col = Nest.hasColors(c.sp) && Nest.isAdult(c) ? c.col || 'puvodni' : 'puvodni';
            return {
                ...x, key: binderKey(state, x.id, x.style), shine: Nest.isAdult(c) ? Album.shineOf(Nest.lookOf(c)) : '',
                label: `${c.name || Nest.SPECIES[c.sp].short}, ${Nest.SPECIES[c.sp].short}${col !== 'puvodni' && Nest.COLORS[col] ? ` ${Nest.COLORS[col].name}` : ''}: karta ${styleName}. ${Album.GROUP_NAMES[x.group]}`,
                attrs: { 'data-album-card': x.id, 'data-album-tile': `${c.sp}|${col}` }
            };
        };
        // Záložky: Mí tvorové (karty vychovaných tvorů), Sbírka karet (karty z balíčků, oddíl 32) a vlastní alba (oddíl 35)
        let albumTab = 'tvorove';
        // Velké karty (2 × 2) si hráč volí v nabídce alba; pamatuje si to jen tohle zařízení
        const ALBUM_BIG = 'mudrlant.nestAlbumBig';
        const albumBig = () => { try { return localStorage.getItem(ALBUM_BIG) === '1'; } catch (e) { return false; } };
        const setAlbumBig = (on) => { try { if (on) localStorage.setItem(ALBUM_BIG, '1'); else localStorage.removeItem(ALBUM_BIG); } catch (e) { /* bez úložiště */ } };
        const albumName = (state, tab) => (tab === 'tvorove' ? 'Mí tvorové' : tab === 'sbirka' ? 'Sbírka karet' : (Nest.customAlbums(state).find(a => a.id === tab) || {}).n || 'Album');
        const albumSave = (result) => { if (result.ok) save(result.state); else if (result.reason) toast(result.reason); return result.ok; };
        // Formulář nového alba nebo úpravy vlastního (název a barva desek); card = klíč karty, která se do nového alba hned přidá
        const openAlbumForm = (editId = '', card = '', back = albumTab) => {
            const state = load();
            const a = editId ? Nest.customAlbums(state).find(x => x.id === editId) : null;
            dialog(a ? 'Upravit album' : 'Nové album', Album.formHtml(a ? a.n : '', a ? a.c : Nest.ALBUM_COLOR_IDS[(Nest.customAlbums(state).length + 1) % Nest.ALBUM_COLOR_IDS.length], Boolean(a)), (event) => {
                if (event.target.closest('[data-album-form-back]')) openAlbum(back);
            });
            const overlay = document.getElementById('dialog-overlay');
            const form = overlay && overlay.querySelector('[data-album-form]');
            if (!form) return;
            form.addEventListener('submit', (event) => {
                event.preventDefault();
                event.stopPropagation();
                const name = form.querySelector('#album-name').value;
                const picked = form.querySelector('input[name="color"]:checked');
                const color = picked ? picked.value : '';
                const note = form.querySelector('[data-album-form-note]');
                const result = a ? Nest.editAlbum(load(), a.id, name, color, now()) : Nest.createAlbum(load(), name, color, now());
                if (!result.ok) { if (note) note.textContent = result.reason; return; }
                let next = result.state;
                if (!a && card) { const added = Nest.albumCard(next, result.id, card, true, now()); if (added.ok) next = added.state; }
                save(next);
                toast(a ? 'Album je upravené.' : card ? 'Album je založené a karta je v něm.' : 'Album je založené.');
                openAlbum(a ? a.id : result.id);
            });
        };
        const openAlbumDelete = (id) => {
            const state = load();
            const a = Nest.customAlbums(state).find(x => x.id === id);
            if (!a) { openAlbum('tvorove'); return; }
            dialog('Smazat album', `<div class="flex flex-col gap-3">
                <p class="text-[14px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Opravdu smazat album <b>${esc(a.n)}</b>? Karty zůstanou v Mých tvorech a ve Sbírce karet, zmizí jen tohle album.</p>
                <div class="grid grid-cols-2 gap-2">
                    <button type="button" data-album-keep class="btn-3d-light flex min-h-[2.75rem] items-center justify-center rounded-2xl bg-white px-3 text-sm font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100">Nechat</button>
                    <button type="button" data-album-delete-sure class="btn-3d flex min-h-[2.75rem] items-center justify-center rounded-2xl bg-rose-700 px-3 text-sm font-black text-white">Smazat</button>
                </div>
            </div>`, (event) => {
                if (event.target.closest('[data-album-keep]')) { openAlbum(id); return; }
                if (event.target.closest('[data-album-delete-sure]')) {
                    if (albumSave(Nest.deleteAlbum(load(), id, now()))) toast('Album je smazané. Karty zůstaly ve sbírce.');
                    openAlbum('tvorove');
                }
            });
        };
        const openAlbum = (tab = albumTab) => {
            const before = load();
            albumTab = tab === 'sbirka' || tab === 'tvorove' || Nest.isCustomAlbum(before, tab) ? tab : 'tvorove';
            const fresh = !document.querySelector('#dialog-overlay [data-binder]');
            const state = before;
            const custom = albumTab !== 'tvorove' && albumTab !== 'sbirka';
            const cardStyles = Object.keys(Nest.cardAlbum(state)).length;
            // Album stylů karet: mosazný štítek v záhlaví okna (počet objevených stylů)
            const stylesBtn = `<button type="button" data-card-album-open class="hn-book-styles flex min-h-[2.5rem] items-center gap-1 rounded-full px-2.5 text-[12px] font-black"><i data-lucide="layers" class="h-4 w-4 shrink-0"></i><span>Album stylů</span><b class="tabular-nums">${cardStyles}</b></button>`;
            const overlay = dialog('Album sbírky', `<div class="hn-book-root flex min-h-0 flex-1 flex-col" data-album-on="${esc(albumTab)}">${Album.albumHtml(state, albumTab)}</div>`, (event) => {
                if (event.target.closest('[data-card-album-open]')) { openCardAlbum(); return; }
                if (event.target.closest('[data-album-new]')) { openAlbumForm('', '', albumTab); return; }
                const tabBtn = event.target.closest('[data-album-tab]');
                if (tabBtn && tabBtn.dataset.albumTab !== albumTab) { openAlbum(tabBtn.dataset.albumTab); return; }
                const sheet = overlay.querySelector('[data-album-sheet]');
                if (event.target.closest('[data-album-menu]')) {
                    if (sheet) { sheet.remove(); return; }
                    const holder = document.createElement('div');
                    holder.innerHTML = Album.menuHtml(albumTab, custom, albumBig());
                    overlay.firstElementChild.appendChild(holder.firstElementChild);
                    deps.renderIcons(overlay);
                    const first = overlay.querySelector('[data-album-sheet] [data-album-do]');
                    if (first) first.focus({ preventScroll: true });
                    return;
                }
                const act = event.target.closest('[data-album-do]');
                if (act) {
                    const what = act.dataset.albumDo;
                    if (what === 'close') { if (sheet) sheet.remove(); return; }
                    if (what === 'auto') { if (albumSave(Nest.autoAlbumOrder(load(), albumTab, Album.defaultKeys(load()), now()))) toast('Karty jsou seřazené automaticky.'); albumPage[custom ? `v:${albumTab}` : (albumTab === 'sbirka' ? 'balicky' : 'sbirka')] = 0; openAlbum(albumTab); return; }
                    if (what === 'size') { setAlbumBig(!albumBig()); openAlbum(albumTab); return; }
                    if (what === 'edit') { openAlbumForm(albumTab, '', albumTab); return; }
                    if (what === 'delete') { openAlbumDelete(albumTab); return; }
                }
                if (sheet && !event.target.closest('[data-album-sheet]')) sheet.remove();
            }, stylesBtn);
            if (overlay && overlay.firstElementChild) overlay.firstElementChild.classList.add('hn-book-panel');
            const kind = albumTab === 'sbirka' ? 'balicky' : custom ? 'vlastni' : 'sbirka';
            const list = Album.orderedCards(state, albumTab).map(x => (x.sb ? sbItem(state, x) : creatureItem(state, x)));
            const cover = { title: albumName(state, albumTab), sub: 'Hnízdo · sběratelské album', note: Album.cardsWord(list.length), color: custom ? (Nest.customAlbums(state).find(a => a.id === albumTab) || {}).c : Nest.ALBUM_BUILTIN_COLOR[albumTab] };
            const here = albumTab;
            // Oddíl 33b: karta ze sbírky ve zvětšení › Vyměnit kartu (jen se zapnutými výměnami)
            const cardTrade = tradeApi() && tradeApi().cardOffer ? { sbText: 'Vyměnit kartu', sbIcon: 'repeat' } : {};
            mountBinder(overlay, kind, list, (item) => { if (item.sb) openCardTrade({ ref: `sb:${item.sb}`, back: 'album', album: here }); else showCard(item.id, item.ck || ''); }, {
                ...cardTrade, pageKey: custom ? `v:${here}` : kind, cover, lid: fresh, large: albumBig(), reorder: true,
                storeKeep: custom ? Nest.customAlbums(state).flatMap(a => Album.orderedCards(state, a.id)).map(x => (x.sb ? sbItem(state, x) : creatureItem(state, x)).key) : null,
                onReorder: (items) => { albumSave(Nest.setAlbumOrder(load(), here, items.map(it => it.ak), now())); },
                onDropTab: (item, id) => {
                    const result = Nest.albumCard(load(), id, item.ak, true, now());
                    if (!result.ok) { toast(result.reason); return; }
                    save(result.state);
                    toast(result.same ? `Karta už v albu ${albumName(result.state, id)} je.` : `Karta je v albu ${albumName(result.state, id)}.`);
                },
                zoomExtra: () => Album.zoomExtraHtml(custom),
                onZoomAct: (act, item, zoomEl, close, btn) => {
                    const pickBox = () => zoomEl.querySelector('[data-zoom-pick]');
                    const showPick = () => {
                        const old = pickBox();
                        const holder = document.createElement('div');
                        holder.innerHTML = Album.pickHtml(load(), item.ak);
                        if (old) old.replaceWith(holder.firstElementChild); else zoomEl.appendChild(holder.firstElementChild);
                        deps.renderIcons(zoomEl);
                    };
                    if (act === 'add') { showPick(); return; }
                    if (act === 'done') { const box = pickBox(); if (box) box.remove(); return; }
                    if (act === 'pick') {
                        const id = btn.dataset.pickAlbum;
                        const on = btn.getAttribute('aria-pressed') !== 'true';
                        if (albumSave(Nest.albumCard(load(), id, item.ak, on, now()))) {
                            toast(on ? `Karta je v albu ${albumName(load(), id)}.` : `Karta už v albu ${albumName(load(), id)} není.`);
                            if (id === here) { close(); openAlbum(here); return; }
                        }
                        showPick();
                        return;
                    }
                    if (act === 'new') { close(); openAlbumForm('', item.ak, here); return; }
                    if (act === 'remove' && custom) {
                        if (albumSave(Nest.albumCard(load(), here, item.ak, false, now()))) toast('Karta je vyjmutá z alba. Ve sbírce zůstala.');
                        close();
                        openAlbum(here);
                    }
                }
            });
        };
        // ----- Oddíl 23: výběr parťáka a strážce ze všech sov (Víc › Parťák a strážce); schopnosti a karta jsou v profilu tvora -----
        let helperPage = 0;
        const openHelpers = (role) => {
            const state = load();
            dialog('Parťák a strážce', Skills.helpersHtml(state, today(), role, helperPage, (c, cls) => thumb(c, `${cls} shrink-0`, 'stastne')), (event) => {
                const tab = event.target.closest('[data-helper-tab]');
                if (tab) { helperPage = 0; openHelpers(tab.dataset.helperTab); return; }
                const page = event.target.closest('[data-helper-page]');
                if (page && !page.disabled) { helperPage = Number(page.dataset.helperPage) || 0; openHelpers(role); return; }
                const pick = event.target.closest('[data-helper-pick]');
                if (!pick) return;
                const result = Nest.setHelper(load(), role, pick.dataset.helperPick, today(), now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                openHelpers(role);
            });
        };
        // Fotka a karta (foťák): přepínač nahoře v obou oknech
        const shotTabs = (on, can) => `<div role="tablist" class="hn-tabs grid w-full shrink-0 grid-cols-2 gap-1 rounded-2xl p-1">
            <button type="button" role="tab" data-shot-tab="photo" aria-selected="${on === 'photo'}" class="min-h-[2.5rem] rounded-xl text-[13px] font-black ${on === 'photo' ? 'hn-tab-on' : 'hn-tab'}">Fotka</button>
            <button type="button" role="tab" data-shot-tab="card" aria-selected="${on === 'card'}" ${can ? '' : 'disabled'} class="min-h-[2.5rem] rounded-xl text-[13px] font-black disabled:opacity-50 ${on === 'card' ? 'hn-tab-on' : 'hn-tab'}">Karta</button>
        </div>`;
        let cardNow = null;
        let cardUrls = [];
        const dropUrls = () => { for (const url of cardUrls) { try { URL.revokeObjectURL(url); } catch (e) { /* nic */ } } cardUrls = []; };
        const blobUrl = (canvas) => new Promise(resolve => canvas.toBlob(blob => { const url = blob ? URL.createObjectURL(blob) : ''; if (url) cardUrls.push(url); resolve(url); }, 'image/png'));
        // Náhled karty do okna: nejvzácnější styly se kreslí bez pohyblivých prvků a ty přidají vrstvy nad obrázkem (CardsUi.liveHtml)
        const previewInto = (box, data, style, alt) => Card.render(data, { style, live: true }).then(blobUrl).then(url => {
            if (!box || !box.isConnected || !url) return;
            const def = Card.CARD_STYLES[style];
            box.innerHTML = `<img src="${esc(url)}" alt="${esc(alt)}" data-card-preview data-style="${esc(style)}" class="h-full w-full object-contain" draggable="false">${def && def.live ? CardsUi.liveHtml(def.live) : ''}`;
        });
        // Karta tvora či vejce: u tvora, který je doma, v lese nebo ve skladu, profil na záložce Karty (oddíl 31); u vzpomínky (profil
        // nemá) samostatné okno karty. kind = karta vejce či fáze ('' nebo 'd' = karta za dospělost), style = jiný styl ze sbírky
        const showCard = (id, kind = '', style = '') => {
            const c = load().c[id];
            if (!c) return;
            if (c.w === 'memory') { openCard(id, false, style, kind === 'd' ? '' : kind); return; }
            openProfile(id, { tab: 'k', pick: kind || 'd', style });
        };
        // ----- Profil tvora (oddíl 31, nest-profile.js): jedno okno pro tvora i vejce. Otevře ho jméno nad scénou v hnízdě, klepnutí na
        // sovu i na její kartičku v lese, vejce ve skladu, Karta v albu, foťáku a po odhalení. Šance, Styly a Vyleštit jsou podokna
        // a vracejí se do profilu na záložku Karty. Poslední záložku si profil pamatuje (localStorage, jen v tomhle zařízení). -----
        const PROFILE_TAB = 'mudrlant.nestProfileTab';
        const lastTab = () => { try { const tab = localStorage.getItem(PROFILE_TAB); return Profile.TABS.includes(tab) ? tab : 'o'; } catch (e) { return 'o'; } };
        const keepTab = (tab) => { try { localStorage.setItem(PROFILE_TAB, tab); } catch (e) { /* bez úložiště */ } };
        let prof = null; // { id, tab, pick, style, menu }
        const miniUrls = new Map(); // malé obrázky karet v řadě (klíč = tvor, karta a styl)
        const profileScene = (c) => {
            const tod = timeOfDay(pragueHour());
            if (c.w === 'forest') return lesBg(tod);
            return Nest.sceneArt(Nest.inHome(c) ? c.w : Nest.placeOf(c) === 'krmitko' ? 'krmitko' : 'nest', tod);
        };
        // opts: { tab, pick (karta v řadě), style (karta za dospělost v jiném stylu ze sbírky) }; bez tab poslední záložka
        const openProfile = (id, opts = {}) => {
            const c = load().c[id];
            if (!c || !Profile) return;
            if (c.w === 'memory') { if (opts.tab === 'k') openCard(id, false, opts.style || '', opts.pick && opts.pick !== 'd' ? opts.pick : ''); return; }
            if (opts.tab) keepTab(opts.tab);
            prof = { id, tab: Profile.tabOf(c, opts.tab || lastTab()), pick: opts.pick || '', style: opts.style || '', menu: false };
            drawProfile();
        };
        const drawProfile = () => {
            if (!prof) return;
            const state = load();
            const t = today();
            const id = prof.id;
            const c = state.c[id];
            if (!c || c.w === 'memory') { prof = null; deps.closeDialog(); return; }
            prof.tab = Profile.tabOf(c, prof.tab);
            const data = c.hatched && prof.tab === 'k' ? Nest.cardData(state, id, t) : null;
            const name = Profile.titleOf(state, id, t);
            const html = Profile.profileHtml(state, id, t, {
                tab: prof.tab, pick: prof.pick, style: prof.style, menu: prof.menu, scene: profileScene(c),
                portrait: thumb(c, 'absolute inset-0 h-full w-full', 'stastne'), pic: thumb(c, 'absolute inset-0 h-full w-full', 'stastne'),
                styles: Card ? Card.CARD_STYLES : {}, pose: data ? data.pose : null, fem: data ? data.fem : false, trade: Boolean(tradeApi())
            });
            const aside = c.hatched ? `<button type="button" data-profile-rename aria-label="${esc(`Přejmenovat: ${name}`)}" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full"><i data-lucide="pencil" class="h-4 w-4"></i></button>` : '';
            const overlay = dialog(name, html, onProfile, aside);
            if (prof.tab === 'k') paintProfile(overlay, state, id);
        };
        // Zvětšené prohlížení karty z profilu (ťuknutí na náhled v záložce Karty, hlášení 2. 12. 2026): stejný vzhled a otáčení
        // jako vyjmutá karta v albu (.hn-zoom*, Tilt.zoom), jen bez příletu a s neutrálním tlačítkem Zavřít (žádné „Do alba“).
        // Zobrazuje přesně to, co už je v náhledu nakreslené (obsah se jen zkopíruje), žádné nové vykreslování karty.
        let cardZoom = null;
        const closeCardZoom = () => { if (cardZoom) { cardZoom.remove(); cardZoom = null; } };
        const openCardZoom = (box) => {
            if (!box || !box.querySelector('[data-card-preview]') || !Tilt) return;
            const overlay = typeof document !== 'undefined' && document.getElementById('dialog-overlay');
            if (!overlay) return;
            closeCardZoom();
            const holder = document.createElement('div');
            holder.innerHTML = `<div class="hn-zoom" role="group" aria-label="Sběratelská karta">
                <div class="hn-zoom-dim" data-zoom-close></div>
                <div class="hn-zoom-stage"><div class="hn-zoom-card"><span data-zoom-box class="hn-zoom-face"></span></div></div>
                <div class="hn-zoom-bar"><button type="button" data-zoom-close data-x-back class="btn-3d-light hn-soft flex min-h-[2.75rem] w-full items-center justify-center gap-1.5 rounded-2xl px-3 text-sm font-bold"><i data-lucide="x" class="h-4 w-4"></i>Zavřít</button></div>
            </div>`;
            cardZoom = holder.firstElementChild;
            if (calm()) cardZoom.classList.add('hn-zoom-calm');
            cardZoom.querySelector('[data-zoom-box]').innerHTML = box.innerHTML;
            overlay.appendChild(cardZoom);
            deps.renderIcons(cardZoom);
            Tilt.zoom(cardZoom.querySelector('.hn-zoom-card'), { calm: calm() });
            cardZoom.addEventListener('click', (event) => { event.stopPropagation(); if (event.target.closest('[data-zoom-close]')) closeCardZoom(); });
        };
        // Karty v profilu: velký náhled vybrané karty (tažení přímo tady kartu otáčí jako jinde, ťuknutí bez tažení navíc otevře
        // zvětšené prohlížení výš), statický PNG pro stažení a sdílení, malé obrázky v řadě
        let profileSeq = 0;
        const paintProfile = (overlay, state, id) => {
            const panel = overlay && overlay.querySelector('[data-profile-panel="k"]');
            if (!panel || !Card) return;
            const seq = ++profileSeq;
            const t = today();
            const live = () => seq === profileSeq && panel.isConnected;
            if (cardNow) { try { URL.revokeObjectURL(cardNow.url); } catch (e) { /* nic */ } cardNow = null; }
            dropUrls();
            const box = panel.querySelector('[data-card-box]');
            if (box) {
                const kind = box.dataset.profileKind === 'd' ? '' : box.dataset.profileKind;
                const data = Nest.cardData(state, id, t, kind);
                const styleId = box.dataset.wear;
                const style = Card.CARD_STYLES[styleId];
                if (data && style) {
                    const alt = `Sběratelská karta: ${data.name}`;
                    if (Tilt) Tilt.wrap(box, { calm: calm(), onTap: () => openCardZoom(box) });
                    const failed = () => { if (live() && box.isConnected) box.innerHTML = '<p class="hn-ink-2 px-2 text-center text-[12px] font-bold">Kartu se nepodařilo vytvořit.</p>'; };
                    const ready = (card) => { if (!live()) return; cardNow = card; panel.querySelectorAll('[data-card-do="save"], [data-card-do="share"]').forEach(el => { el.disabled = false; }); };
                    if (style.live) previewInto(box, data, styleId, alt).then(() => Card.prepare(data, { style: styleId })).then(ready, failed);
                    else Card.prepare(data, { style: styleId }).then(card => { ready(card); if (live() && box.isConnected) box.innerHTML = `<img src="${esc(card.url)}" alt="${esc(alt)}" data-card-preview data-style="${esc(card.style)}" class="h-full w-full object-contain" draggable="false">`; }, failed);
                }
            }
            // Malé obrázky karet v řadě postupně (jedno plátno po druhém), zmenšené na šířku miniatury
            (async () => {
                for (const slot of panel.querySelectorAll('[data-card-mini]')) {
                    if (!live()) return;
                    const kind = slot.dataset.cardMini === 'd' ? '' : slot.dataset.cardMini;
                    const data = Nest.cardData(state, id, t, kind);
                    if (!data) continue;
                    const styleId = kind ? Nest.extraView(state, id, kind).style : Card.styleOf(data);
                    const key = binderKey(state, id, `${styleId}|${kind}`);
                    if (!miniUrls.has(key)) {
                        const big = await Card.render(data, { style: styleId });
                        const small = document.createElement('canvas');
                        small.width = 72; small.height = 101;
                        small.getContext('2d').drawImage(big, 0, 0, 72, 101);
                        const url = await new Promise(resolve => small.toBlob(blob => resolve(blob ? URL.createObjectURL(blob) : ''), 'image/png'));
                        if (url) miniUrls.set(key, url);
                    }
                    if (slot.isConnected && miniUrls.has(key)) slot.innerHTML = `<img src="${esc(miniUrls.get(key))}" alt="" class="h-full w-full object-contain" draggable="false">`;
                }
            })().catch(() => {});
        };
        // ----- Výměny mezi hráči (docs/SOVICKA.md oddíl 33): jen když jsou zapnuté (Nest.TRADE_ON, ve vývojářském režimu na zkoušku).
        // Darovat kamarádovi (z profilu › Další, nebo v Burze › Kamarádi › Dárky › Darovat kamarádovi): výběr přítele po stránkách,
        // potvrzení (vzácný dar ještě zaškrtnutím) a odeslání; tvor zmizí až po potvrzení serveru. Dárky (Burza › Kamarádi › Dárky):
        // přijmout, odmítnout, vzít zpět nepřijatý. Kroky začaté v Burze jsou v jejím okně a vrací se do ní. Okna se vejdou bez posouvání.
        const tradeApi = () => (deps.trade && deps.trade.on && deps.trade.on() ? deps.trade : null);
        const GIFT_PAGE = 4;
        const INBOX_PAGE = 2;
        let giftFlow = null; // { id, friends (null = načítá se), page, to, busy, sure, error, burza (začátek v Burze) }
        let inbox = null; // { data (null = načítá se), page, busy (id dárku), error }
        const giftWhat = (c) => (c.hatched ? (c.name || cap(kindWord(c))) : Nest.eggName(c.eg));
        const loading = (text) => `<p data-gift-loading class="hn-ink-2 flex items-center justify-center gap-2 py-6 text-[13px] font-semibold"><i data-lucide="loader" class="h-4 w-4 motion-safe:animate-spin"></i>${esc(text)}</p>`;
        const giftNote = (text, attrs = '') => `<p ${attrs} class="hn-panel hn-ink-2 rounded-2xl px-3 py-3 text-[13px] font-semibold leading-snug">${esc(text)}</p>`;
        const pager = (page, pages, attr) => (pages > 1 ? `<div data-gift-pager class="flex items-center justify-center gap-2">
            <button type="button" ${attr}="${page - 1}" ${page ? '' : 'disabled'} aria-label="Předchozí stránka" class="hn-disc flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
            <span class="hn-ink-2 min-w-[3.5rem] text-center text-[12px] font-black tabular-nums">${page + 1} / ${pages}</span>
            <button type="button" ${attr}="${page + 1}" ${page < pages - 1 ? '' : 'disabled'} aria-label="Další stránka" class="hn-disc flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="chevron-right" class="h-5 w-5"></i></button>
        </div>` : '');
        const notSigned = (title) => dialog(title, `<div class="flex flex-col gap-2">${giftNote('Výměny jdou jen s přihlášeným účtem. Přihlásíš se v Nastavení.', 'data-gift-signin')}<button type="button" data-close class="${BTN_SOFT}">Zavřít</button></div>`, () => {});
        // Okno Burza a jeho kroky: přes celou výšku (src/input.css .hn-burza-panel), v záhlaví peříčka. Kroky začaté v Burze mají
        // u Zpět data-x-back: křížek (i Escape, Zpět na mobilu) vede o krok zpět, z hlavního pohledu Burzu zavře
        const purse = () => { const n = Nest.balance(load()).feathers; return `<span data-burza-purse class="hn-chip flex min-h-[2rem] items-center gap-1 rounded-full py-0.5 pl-1 pr-2.5 text-[13px] font-black tabular-nums">${feather('h-5 w-5')}<span class="sr-only">Peříčka: </span>${n}</span>`; };
        const burzaDialog = (title, body, onClick) => {
            const overlay = dialog(title, body, onClick, purse());
            if (overlay && overlay.firstElementChild) overlay.firstElementChild.classList.add('hn-burza-panel');
            return overlay;
        };
        const flowDialog = (inBurza, title, body, onClick) => (inBurza ? burzaDialog(title, body, onClick) : dialog(title, body, onClick));
        const xb = (inBurza) => (inBurza ? ' data-x-back' : '');
        const giftOpen = () => Boolean(giftFlow) && typeof document !== 'undefined' && Boolean(document.querySelector('#dialog-overlay [data-gift-pick], #dialog-overlay [data-gift-confirm]'));
        const openGift = async (id, opts = {}) => {
            const api = tradeApi();
            const c = load().c[id];
            if (!api || !c) return;
            prof = null;
            if (!api.signed()) { notSigned('Darovat kamarádovi'); return; }
            giftFlow = { id, friends: null, page: 0, to: null, busy: false, sure: false, error: '', burza: Boolean(opts.burza) };
            drawGiftPick();
            let rows = [];
            let error = '';
            try { rows = (await api.friends()) || []; } catch (e) { error = (e && e.message) || 'Přátele se nepodařilo načíst.'; }
            if (!giftFlow || giftFlow.id !== id || !giftOpen()) return;
            giftFlow.friends = rows.filter(row => row && row.status === 'accepted');
            giftFlow.error = error;
            drawGiftPick();
        };
        const drawGiftPick = () => {
            const f = giftFlow;
            const state = load();
            const c = state.c[f.id];
            if (!c) { giftFlow = null; deps.closeDialog(); return; }
            const left = Math.max(0, Nest.GIFT_DAY_MAX - Nest.giftsToday(state, today()));
            const list = f.friends || [];
            const pages = Math.max(1, Math.ceil(list.length / GIFT_PAGE));
            f.page = Math.min(f.page, pages - 1);
            const rows = list.slice(f.page * GIFT_PAGE, (f.page + 1) * GIFT_PAGE).map(p => `<button type="button" data-gift-to="${esc(p.id)}" class="${ROW} !min-h-[3rem]"><span class="relative shrink-0">${deps.trade.avatar ? deps.trade.avatar(p) : ''}</span><span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[14px] font-black leading-tight">${esc(p.display_name)}</span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>`).join('');
            const body = f.friends === null ? loading('Načítám přátele')
                : f.error ? giftNote(f.error, 'data-gift-error')
                    : !list.length ? giftNote('Zatím nemáš žádné přátele. Přidáš je na záložce Soupeři.', 'data-gift-empty')
                        : `<div data-gift-friends class="flex flex-col gap-1.5">${rows}</div>${pager(f.page, pages, 'data-gift-page')}`;
            flowDialog(f.burza, 'Komu darovat?', `<div data-gift-pick="${esc(f.id)}" class="flex flex-col gap-2">
                <div class="flex items-center gap-3">${thumb(c, 'h-12 w-12 shrink-0')}<p class="hn-ink-2 text-[12.5px] font-semibold leading-snug"><b class="hn-ink">${esc(giftWhat(c))}</b> dostane někdo z přátel. Dnes můžeš darovat ještě ${left}×.</p></div>
                ${body}
                <button type="button" data-gift-back${xb(f.burza)} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>
            </div>`, onGift);
        };
        const SPECIAL_NOTE = {
            legend: 'Legendární tvor je ze všech nejvzácnější. Druhý takový se ti nemusí poštěstit.',
            season: 'Sváteční vejce a tvorové přicházejí jen jednou za rok.',
            super: 'Super vzácné vejce ani tvora nejde koupit v Tržnici.'
        };
        const drawGiftConfirm = () => {
            const f = giftFlow;
            const state = load();
            const c = state.c[f.id];
            if (!c || !f.to) { giftFlow = null; deps.closeDialog(); return; }
            const special = Nest.giftSpecial(c);
            const ready = !special || f.sure;
            flowDialog(f.burza, 'Darovat?', `<div data-gift-confirm="${esc(f.id)}" data-gift-special="${special}" class="flex flex-col gap-2">
                <div class="flex items-center gap-3">${thumb(c, 'h-16 w-16 shrink-0')}<p class="hn-ink text-[13.5px] font-semibold leading-snug"><b>${esc(f.to.display_name)}</b> dostane <b>${esc(giftWhat(c))}</b>. U tebe zůstane vzpomínka. Vrátí se, jen když dárek nikdo nepřijme.</p></div>
                ${special ? `<div data-gift-warn class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-2"><p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(SPECIAL_NOTE[special])}</p>
                    <label class="hn-ink flex min-h-[2.75rem] items-center gap-2 text-[13px] font-black"><input type="checkbox" data-gift-sure ${f.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Opravdu chci darovat</label></div>` : ''}
                ${f.error ? giftNote(f.error, 'data-gift-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-gift-back${xb(f.burza)} class="${BTN_SOFT}">Zpět</button><button type="button" data-gift-yes ${ready && !f.busy ? '' : 'disabled'} class="${BTN}"><i data-lucide="${f.busy ? 'loader' : 'send'}" class="h-4 w-4${f.busy ? ' motion-safe:animate-spin' : ''}"></i>${f.busy ? 'Posílám' : 'Darovat'}</button></div>
            </div>`, onGift);
        };
        const sendGift = async () => {
            const f = giftFlow;
            const api = tradeApi();
            if (!f || f.busy || !f.to || !api) return;
            const offer = Nest.prepareGift(load(), f.id, today());
            if (!offer.ok) { f.error = offer.reason; drawGiftConfirm(); return; }
            f.busy = true; f.error = '';
            drawGiftConfirm();
            try {
                const row = await api.send({ to: f.to.id, key: offer.key, creature: f.id });
                // Server dar zapsal: teprve teď tvor zmizí (stejný klíč odeslaný dřív jinde vrátí původní dar a jeho příjemce)
                const out = Nest.giftOut(load(), { id: f.id, key: row.key || offer.key, to: row.to || f.to.display_name }, today(), now());
                if (out.ok && out.changed) save(out.state);
                giftFlow = null;
                if (f.burza) openBurza('friends', { friends: 'gifts' }); else deps.closeDialog();
                deps.showToast(`Dárek je na cestě: ${row.dup ? row.to : f.to.display_name}`);
                render();
            } catch (e) {
                if (!giftFlow) return;
                f.busy = false;
                f.error = (e && e.message) || 'Dárek se nepodařilo poslat. Zkus to znovu.';
                if (giftOpen()) drawGiftConfirm();
            }
        };
        const onGift = (event) => {
            const f = giftFlow;
            if (!f) return;
            const target = event.target;
            if (target.closest('[data-gift-back]')) {
                if (f.to && !f.busy) { f.to = null; f.sure = false; f.error = ''; drawGiftPick(); return; }
                if (!f.to) { giftFlow = null; if (f.burza) backToBurza(); else openProfile(f.id); }
                return;
            }
            const page = target.closest('[data-gift-page]');
            if (page && !page.disabled) { f.page = Math.max(0, Number(page.dataset.giftPage) || 0); drawGiftPick(); return; }
            const to = target.closest('[data-gift-to]');
            if (to) { f.to = (f.friends || []).find(p => p.id === to.dataset.giftTo) || null; f.sure = false; f.error = ''; if (f.to) drawGiftConfirm(); return; }
            const sure = target.closest('[data-gift-sure]');
            if (sure) { f.sure = sure.checked; const yes = sure.closest('[data-gift-confirm]').querySelector('[data-gift-yes]'); if (yes) yes.disabled = !f.sure || f.busy; return; }
            if (target.closest('[data-gift-yes]')) sendGift();
        };
        // Dárky: na cestě ke mně (in) a moje nepřijaté, které si můžu vzít zpět (back: odmítnuté či po 30 dnech nevyzvednuté)
        const inboxItems = (data) => !data ? [] : [
            ...data.in.filter(row => row.status === 'sent').map(row => ({ row, kind: 'in' })),
            ...data.back.filter(row => row.status === 'declined' || row.status === 'expired').map(row => ({ row, kind: 'back' }))
        ].map(item => ({ ...item, view: Nest.giftView(item.row.payload) })).filter(item => item.view);
        // Burza › Kamarádi › Dárky: dárky na cestě ke mně a moje nepřijaté, dole Darovat kamarádovi
        const giftsPart = () => {
            const box = inbox;
            const items = inboxItems(box.data);
            const pages = Math.max(1, Math.ceil(items.length / INBOX_PAGE));
            box.page = Math.min(box.page, pages - 1);
            const card = ({ row, kind, view }) => {
                const busy = box.busy === row.id;
                const line = kind === 'in' ? `Od: ${row.from}` : row.status === 'declined' ? `Nepřijato: ${row.to}` : `Nevyzvednuto: ${row.to}`;
                const buttons = kind === 'in'
                    ? `<button type="button" data-gift-decline="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN_SOFT} !min-h-[2.5rem]">Odmítnout</button><button type="button" data-gift-claim="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN} !min-h-[2.5rem]"><i data-lucide="${busy ? 'loader' : 'check'}" class="h-4 w-4${busy ? ' motion-safe:animate-spin' : ''}"></i>Přijmout</button>`
                    : `<button type="button" data-gift-claim="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN} col-span-2 !min-h-[2.5rem]"><i data-lucide="${busy ? 'loader' : 'undo-2'}" class="h-4 w-4${busy ? ' motion-safe:animate-spin' : ''}"></i>Vzít zpět</button>`;
                return `<div data-gift-item="${esc(row.id)}" data-gift-kind="${kind}" class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
                    <div class="flex items-center gap-2.5">${thumb(view.c, 'h-12 w-12 shrink-0')}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">${esc(view.title)}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc(line)}</span>${view.special ? `<span class="hn-chip mt-0.5 inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-black">${view.special === 'legend' ? 'Legendární' : view.special === 'season' ? 'Sváteční' : 'Super vzácné'}</span>` : ''}</span></div>
                    <div class="grid grid-cols-2 gap-1.5">${buttons}</div>
                </div>`;
            };
            const data = box.data;
            const body = !data && !box.error ? loading('Načítám dárky')
                : box.error ? giftNote(box.error, 'data-gift-error')
                    : !items.length ? BurzaUi.emptyHtml('friends', 'Zatím tu nic není. Dárky od přátel se objeví tady.', 'data-gift-empty')
                        : `<div data-gift-list class="flex flex-col gap-1.5">${items.slice(box.page * INBOX_PAGE, (box.page + 1) * INBOX_PAGE).map(card).join('')}</div>${pager(box.page, pages, 'data-inbox-page')}`;
            const sent = data ? `Dnes darováno ${Math.min(data.today, data.limit)} z ${data.limit}. Tvora z dárku jde darovat dál po ${Nest.GIFT_REGIFT_DAYS} dnech.` : '';
            return {
                body: `<div data-gift-inbox class="flex flex-col gap-1.5">${body}</div>`,
                foot: sent ? `<p data-gift-today class="hn-ink-2 shrink-0 px-1 text-[11.5px] font-semibold leading-snug">${esc(sent)}</p>` : '',
                actions: `<button type="button" data-burza-start="gift" class="${BTN_SOFT} shrink-0"><i data-lucide="send" class="h-4 w-4"></i>Darovat kamarádovi</button>`
            };
        };
        const onInbox = async (event) => {
            const box = inbox;
            const api = tradeApi();
            if (!box || !api) return;
            const target = event.target;
            const page = target.closest('[data-inbox-page]');
            if (page && !page.disabled) { box.page = Math.max(0, Number(page.dataset.inboxPage) || 0); drawBurza(); return; }
            const claim = target.closest('[data-gift-claim]');
            const decline = target.closest('[data-gift-decline]');
            const button = claim || decline;
            if (!button || button.disabled || box.busy || !box.data) return;
            const gid = claim ? claim.dataset.giftClaim : decline.dataset.giftDecline;
            const item = inboxItems(box.data).find(it => it.row.id === gid);
            if (!item) return;
            box.busy = gid;
            drawBurza();
            try {
                if (decline) {
                    await api.decline(gid);
                    deps.showToast('Dárek se vrátí dárci');
                } else {
                    const res = await api.claim(gid);
                    const row = { ...item.row, payload: (res && res.payload) || item.row.payload };
                    const got = item.kind === 'in'
                        ? Nest.giftIn(load(), { id: gid, from: row.from, creature: row.creature, payload: row.payload }, today(), now())
                        : Nest.giftBack(load(), { id: gid, key: row.key, creature: row.creature, payload: row.payload }, today(), now());
                    if (!got.ok) throw new Error(got.reason);
                    save(got.state);
                    const c = got.state.c[got.id];
                    deps.showToast(item.kind === 'in' ? `Dárek je u tebe: ${c && c.hatched ? 'v Sovím lese' : 've skladu vajec'}` : 'Dárek je zpátky u tebe');
                    render();
                    if (item.kind === 'in') box.data.got = [...box.data.got, { ...row, status: 'claimed' }];
                }
                box.data.in = box.data.in.filter(row => row.id !== gid);
                box.data.back = box.data.back.filter(row => row.id !== gid);
            } catch (e) {
                deps.showToast((e && e.message) || 'Zkus to znovu.');
            }
            box.busy = '';
            if (inbox === box && burzaOn()) drawBurza();
        };
        // ----- Výměna dvou tvorů (oddíl 33, za stejným vypínačem): z profilu (Další › Vyměnit s kamarádem) nebo z Burzy (Kamarádi ›
        // Výměny › Nabídnout tvora) výběr přítele, výběr jeho tvora (seznam z jeho Hnízda v účtu) nebo „Ať vybere kamarád“, potvrzení
        // a nabídka; nabídnutý tvor počká v úschově (vzpomínka „Výměna“), dokud kamarád neodpoví. Burza › Kamarádi › Výměny: nabídky
        // pro mě (Vyměnit: vlastní tvor podle přání nebo výběr, potvrzení; Odmítnout) a moje čekající nabídky (Zrušit). Po 4 tvorech
        // a 2 nabídkách na stránce, bez posouvání.
        const TRADE_PAGE = 4;
        let tradeFlow = null; // { id, step: friend | want | confirm, friends, page, to, items (null = načítá), want ('' = vybere kamarád), busy, sure, error, burza }
        let trades = null; // { data, page, busy, error, pick: { row, mine, page, sure, busy, error } }
        const tradeShown = (sel) => typeof document !== 'undefined' && Boolean(document.querySelector(`#dialog-overlay ${sel}`));
        const swapIcon = '<span class="hn-disc flex h-8 w-8 shrink-0 items-center justify-center rounded-full"><i data-lucide="repeat" class="hn-accent h-4 w-4"></i></span>';
        const unknownThumb = (cls) => `<span class="hn-disc ${cls} flex items-center justify-center rounded-full"><i data-lucide="sparkles" class="hn-accent h-6 w-6"></i></span>`;
        // Dvojice Dáš ⇄ Dostaneš (obrázky a jména); c = null: vybere kamarád
        const swapPair = (give, get, getText) => `<div data-trade-pair class="flex items-center justify-center gap-2">
            <div class="flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center">${thumb(give, 'h-14 w-14 shrink-0')}<span class="hn-ink-2 text-[11px] font-black">Dáš</span><span class="hn-ink block w-full wrap-anywhere text-[13px] font-black leading-tight">${esc(giftWhat(give))}</span></div>
            ${swapIcon}
            <div class="flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center">${get ? thumb(get, 'h-14 w-14 shrink-0') : unknownThumb('h-14 w-14 shrink-0')}<span class="hn-ink-2 text-[11px] font-black">Dostaneš</span><span class="hn-ink block w-full wrap-anywhere text-[13px] font-black leading-tight">${esc(get ? giftWhat(get) : getText)}</span></div>
        </div>`;
        const pickGrid = (list, attr) => `<div data-trade-grid class="grid grid-cols-2 gap-1.5">${list.map(({ id, c }) => `<button type="button" ${attr}="${esc(id)}" class="hn-panel flex min-h-[3.5rem] min-w-0 items-center gap-2 rounded-2xl px-2 py-1 text-left">${thumb(c, 'h-11 w-11 shrink-0')}<span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[12.5px] font-black leading-tight">${esc(giftWhat(c))}</span></button>`).join('')}</div>`;
        const openTrade = async (id, opts = {}) => {
            const api = tradeApi();
            const c = load().c[id];
            if (!api || !c) return;
            prof = null;
            if (!api.signed()) { notSigned('Vyměnit s kamarádem'); return; }
            tradeFlow = { id, step: 'friend', friends: null, page: 0, to: null, items: null, want: '', busy: false, sure: false, error: '', burza: Boolean(opts.burza) };
            drawTrade();
            let rows = [];
            let error = '';
            try { rows = (await api.friends()) || []; } catch (e) { error = (e && e.message) || 'Přátele se nepodařilo načíst.'; }
            if (!tradeFlow || tradeFlow.id !== id || !tradeShown('[data-trade-flow]')) return;
            tradeFlow.friends = rows.filter(row => row && row.status === 'accepted');
            tradeFlow.error = error;
            drawTrade();
        };
        const loadTradeItems = async () => {
            const f = tradeFlow;
            const api = tradeApi();
            if (!f || !f.to || !api) return;
            f.items = null; f.error = ''; f.page = 0;
            drawTrade();
            let rows = [];
            let error = '';
            try { rows = (await api.items(f.to.id)) || []; } catch (e) { error = (e && e.message) || 'Tvory kamaráda se nepodařilo načíst.'; }
            if (tradeFlow !== f || f.step !== 'want' || !tradeShown('[data-trade-flow="want"]')) return;
            f.items = rows.map(row => ({ id: row.id, c: (Nest.giftView(row.payload) || {}).c })).filter(row => row.c);
            f.error = error;
            drawTrade();
        };
        const drawTrade = () => {
            const f = tradeFlow;
            const state = load();
            const c = state.c[f.id];
            if (!c) { tradeFlow = null; deps.closeDialog(); return; }
            const back = `<button type="button" data-trade-back${xb(f.burza)} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>`;
            if (f.step === 'friend') {
                const list = f.friends || [];
                const pages = Math.max(1, Math.ceil(list.length / GIFT_PAGE));
                f.page = Math.min(f.page, pages - 1);
                const rows = list.slice(f.page * GIFT_PAGE, (f.page + 1) * GIFT_PAGE).map(p => `<button type="button" data-trade-to="${esc(p.id)}" class="${ROW} !min-h-[3rem]"><span class="relative shrink-0">${deps.trade.avatar ? deps.trade.avatar(p) : ''}</span><span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[14px] font-black leading-tight">${esc(p.display_name)}</span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>`).join('');
                const body = f.friends === null ? loading('Načítám přátele')
                    : f.error ? giftNote(f.error, 'data-trade-error')
                        : !list.length ? giftNote('Zatím nemáš žádné přátele. Přidáš je na záložce Soupeři.', 'data-trade-empty')
                            : `<div data-trade-friends class="flex flex-col gap-1.5">${rows}</div>${pager(f.page, pages, 'data-trade-page')}`;
                flowDialog(f.burza, 'S kým vyměnit?', `<div data-trade-flow="friend" class="flex flex-col gap-2">
                    <div class="flex items-center gap-3">${thumb(c, 'h-12 w-12 shrink-0')}<p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Nabídneš <b class="hn-ink">${esc(giftWhat(c))}</b> a za to dostaneš tvora od někoho z přátel.</p></div>
                    ${body}${back}
                </div>`, onTrade);
                return;
            }
            if (f.step === 'want') {
                const list = f.items || [];
                const pages = Math.max(1, Math.ceil(list.length / TRADE_PAGE));
                f.page = Math.min(f.page, pages - 1);
                const body = f.items === null && !f.error ? loading('Načítám tvory kamaráda')
                    : f.error ? giftNote(f.error, 'data-trade-error')
                        : !list.length ? giftNote('Kamarád teď nemá nic, co jde vyměnit. Nech ho vybrat, až něco bude mít.', 'data-trade-empty')
                            : `${pickGrid(list.slice(f.page * TRADE_PAGE, (f.page + 1) * TRADE_PAGE), 'data-trade-want')}${pager(f.page, pages, 'data-trade-page')}`;
                flowDialog(f.burza, 'Co chceš za to?', `<div data-trade-flow="want" class="flex flex-col gap-2">
                    <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Vejce a dospělí, které <b class="hn-ink">${esc(f.to.display_name)}</b> může vyměnit:</p>
                    ${body}
                    <button type="button" data-trade-want="" class="${BTN_SOFT}"><i data-lucide="sparkles" class="h-4 w-4"></i>Ať vybere kamarád</button>
                    ${back}
                </div>`, onTrade);
                return;
            }
            const get = f.want ? ((f.items || []).find(item => item.id === f.want) || {}).c : null;
            const special = Nest.giftSpecial(c);
            const ready = !special || f.sure;
            flowDialog(f.burza, 'Nabídnout výměnu?', `<div data-trade-flow="confirm" data-trade-confirm="${esc(f.id)}" data-trade-special="${special}" class="flex flex-col gap-2">
                ${swapPair(c, get, 'Vybere kamarád')}
                <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Pro: <b class="hn-ink">${esc(f.to.display_name)}</b>. Než odpoví, nejdéle ${Nest.TRADE_EXPIRE_DAYS} dní, bude ${esc(giftWhat(c))} v úschově. Nabídku jde zrušit v Burze u Kamarádů.</p>
                ${special ? `<div data-trade-warn class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-2"><p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(SPECIAL_NOTE[special])}</p>
                    <label class="hn-ink flex min-h-[2.75rem] items-center gap-2 text-[13px] font-black"><input type="checkbox" data-trade-sure ${f.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Opravdu chci vyměnit</label></div>` : ''}
                ${f.error ? giftNote(f.error, 'data-trade-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-trade-back${xb(f.burza)} class="${BTN_SOFT}">Zpět</button><button type="button" data-trade-yes ${ready && !f.busy ? '' : 'disabled'} class="${BTN}"><i data-lucide="${f.busy ? 'loader' : 'repeat'}" class="h-4 w-4${f.busy ? ' motion-safe:animate-spin' : ''}"></i>${f.busy ? 'Posílám' : 'Nabídnout'}</button></div>
            </div>`, onTrade);
        };
        const sendTrade = async () => {
            const f = tradeFlow;
            const api = tradeApi();
            if (!f || f.busy || !f.to || !api) return;
            const offer = Nest.prepareTrade(load(), f.id, today());
            if (!offer.ok) { f.error = offer.reason; drawTrade(); return; }
            f.busy = true; f.error = '';
            drawTrade();
            try {
                const row = await api.offer({ to: f.to.id, key: offer.key, creature: f.id, want: f.want || '' });
                // Server nabídku zapsal: teprve teď jde tvor do úschovy
                const out = Nest.tradeOut(load(), { id: f.id, key: row.key || offer.key, to: row.to || f.to.display_name }, today(), now());
                if (out.ok && out.changed) save(out.state);
                tradeFlow = null;
                if (f.burza) openBurza('friends', { friends: 'trades' }); else deps.closeDialog();
                deps.showToast(`Nabídka je odeslaná: ${row.dup ? row.to : f.to.display_name}`);
                render();
            } catch (e) {
                if (tradeFlow !== f) return;
                f.busy = false;
                f.error = (e && e.message) || 'Výměnu se nepodařilo nabídnout. Zkus to znovu.';
                if (tradeShown('[data-trade-confirm]')) drawTrade();
            }
        };
        const onTrade = (event) => {
            const f = tradeFlow;
            if (!f) return;
            const target = event.target;
            if (target.closest('[data-trade-back]')) {
                if (f.busy) return;
                f.error = ''; f.sure = false; f.page = 0;
                if (f.step === 'confirm') { f.step = 'want'; drawTrade(); if (f.items === null) loadTradeItems(); return; }
                if (f.step === 'want') { f.step = 'friend'; f.to = null; f.items = null; drawTrade(); return; }
                tradeFlow = null; if (f.burza) backToBurza(); else openProfile(f.id);
                return;
            }
            const page = target.closest('[data-trade-page]');
            if (page && !page.disabled) { f.page = Math.max(0, Number(page.dataset.tradePage) || 0); drawTrade(); return; }
            const to = target.closest('[data-trade-to]');
            if (to) { f.to = (f.friends || []).find(p => p.id === to.dataset.tradeTo) || null; if (f.to) { f.step = 'want'; loadTradeItems(); } return; }
            const want = target.closest('[data-trade-want]');
            if (want) { f.want = want.dataset.tradeWant || ''; f.step = 'confirm'; f.sure = false; f.error = ''; drawTrade(); return; }
            const sure = target.closest('[data-trade-sure]');
            if (sure) { f.sure = sure.checked; const yes = sure.closest('[data-trade-confirm]').querySelector('[data-trade-yes]'); if (yes) yes.disabled = !f.sure || f.busy; return; }
            if (target.closest('[data-trade-yes]')) sendTrade();
        };
        // Burza › Kamarádi › Výměny: in = nabídky pro mě, out = moje čekající nabídky (po srovnání se serverem); tvorové i karty
        // (oddíl 33b) v jednom seznamu, karta má type 'card' a ikonu karet
        const tradeItems = (data) => !data ? [] : [
            ...data.in.filter(row => row.status === 'offered').map(row => ({ row, kind: 'in' })),
            ...data.out.filter(row => row.status === 'offered').map(row => ({ row, kind: 'out' }))
        ].map(item => ({ ...item, type: 'tvor', view: Nest.giftView(item.row.payload) })).filter(item => item.view);
        const cardTradeItems = (data) => !data ? [] : [
            ...data.in.filter(row => row.status === 'offered').map(row => ({ row, kind: 'in' })),
            ...data.out.filter(row => row.status === 'offered').map(row => ({ row, kind: 'out' }))
        ].map(item => ({ ...item, type: 'card', view: Nest.cardTradeView(item.row.payload) })).filter(item => item.view);
        const allTradeItems = (box) => {
            const list = [...tradeItems(box.data), ...cardTradeItems(box.cdata)];
            return [...list.filter(it => it.kind === 'in'), ...list.filter(it => it.kind === 'out')];
        };
        const tradesPart = () => {
            const box = trades;
            const api = tradeApi();
            const state = load();
            const items = allTradeItems(box);
            const pages = Math.max(1, Math.ceil(items.length / INBOX_PAGE));
            box.page = Math.min(box.page, pages - 1);
            const card = (item) => (item.type === 'card' ? cardTradeRow(item, box) : tvorRow(item));
            const tvorRow = ({ row, kind, view }) => {
                const busy = box.busy === row.id;
                const wanted = kind === 'in' ? (row.want && state.c[row.want]) : null;
                const wantName = kind === 'in' && row.want ? (wanted ? giftWhat(wanted) : 'tvor, kterého už nemáš') : '';
                const line = kind === 'in' ? `Od: ${row.from}` : `Pro: ${row.to} · čeká na odpověď`;
                const line2 = kind === 'in' ? (row.want ? `Chce: ${wantName}` : 'Vybereš, co dáš') : (row.want ? 'Chceš konkrétního tvora' : 'Vybere kamarád');
                const buttons = kind === 'in'
                    ? `<button type="button" data-trade-close="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN_SOFT} !min-h-[2.5rem]">Odmítnout</button><button type="button" data-trade-take="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN} !min-h-[2.5rem]"><i data-lucide="repeat" class="h-4 w-4"></i>Vyměnit</button>`
                    : `<button type="button" data-trade-close="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN_SOFT} col-span-2 !min-h-[2.5rem]"><i data-lucide="${busy ? 'loader' : 'undo-2'}" class="h-4 w-4${busy ? ' motion-safe:animate-spin' : ''}"></i>Zrušit nabídku</button>`;
                return `<div data-trade-item="${esc(row.id)}" data-trade-kind="${kind}" data-trade-type="tvor" class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
                    <div class="flex items-center gap-2.5">${thumb(view.c, 'h-12 w-12 shrink-0')}<span class="min-w-0 flex-1"><span class="hn-ink flex items-center gap-1 wrap-anywhere text-[14px] font-black leading-tight">${typeIcon('tvor')}${esc(view.title)}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc(line)}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc(line2)}</span></span>${wanted ? `${swapIcon}${thumb(wanted, 'h-10 w-10 shrink-0')}` : ''}</div>
                    <div class="grid grid-cols-2 gap-1.5">${buttons}</div>
                </div>`;
            };
            const data = box.data;
            const body = !data && !box.error ? loading('Načítám výměny')
                : box.error ? giftNote(box.error, 'data-trade-error')
                    : !items.length ? BurzaUi.emptyHtml('friends', 'Teď tu žádná výměna nečeká. Novou nabídneš tlačítkem dole.', 'data-trade-empty')
                        : `<div data-trade-list class="flex flex-col gap-1.5">${items.slice(box.page * INBOX_PAGE, (box.page + 1) * INBOX_PAGE).map(card).join('')}</div>${pager(box.page, pages, 'data-trades-page')}`;
            const cd = box.cdata;
            const sent = data ? `Dnes nabídnuto: tvorové ${Math.min(data.today, data.limit)} z ${data.limit}${cd ? `, karty ${Math.min(cd.today, cd.limit)} z ${cd.limit}` : ''}. Nabídka platí ${Nest.TRADE_EXPIRE_DAYS} dní.` : '';
            const cards = Boolean(api && api.cardOffer);
            return {
                body: `<div data-trades class="flex flex-col gap-1.5">${body}</div>`,
                foot: sent ? `<p data-trade-today class="hn-ink-2 shrink-0 px-1 text-[11.5px] font-semibold leading-snug">${esc(sent)}</p>` : '',
                actions: `<div class="grid shrink-0 ${cards ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5"><button type="button" data-burza-start="trade" class="${BTN_SOFT} !px-2"><i data-lucide="repeat" class="h-4 w-4 shrink-0"></i>Nabídnout tvora</button>${cards ? `<button type="button" data-burza-start="card" class="${BTN_SOFT} !px-2"><i data-lucide="layers" class="h-4 w-4 shrink-0"></i>Nabídnout kartu</button>` : ''}</div>`
            };
        };
        // Přijetí: výběr vlastního tvora (když kamarád nechal výběr na mně) a potvrzení
        const drawTradePick = () => {
            const box = trades;
            const p = box.pick;
            const state = load();
            const view = Nest.giftView(p.row.payload);
            const back = `<button type="button" data-trade-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>`;
            if (!p.mine) {
                const list = Nest.tradeable(state, today()).map(id => ({ id, c: state.c[id] }));
                const pages = Math.max(1, Math.ceil(list.length / TRADE_PAGE));
                p.page = Math.min(p.page, pages - 1);
                burzaDialog('Co dáš za to?', `<div data-trades data-trade-give-pick class="flex flex-col gap-2">
                    <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Za <b class="hn-ink">${esc(view.title)}</b> od: ${esc(p.row.from)}. Vyber vejce ze skladu nebo dospělého z lesa.</p>
                    ${list.length ? `${pickGrid(list.slice(p.page * TRADE_PAGE, (p.page + 1) * TRADE_PAGE), 'data-trade-give')}${pager(p.page, pages, 'data-trades-page')}` : giftNote('Teď nemáš nic, co jde vyměnit: žádné vejce ve skladu ani dospělého v lese.', 'data-trade-empty')}
                    ${back}
                </div>`, onTrades);
                return;
            }
            const c = state.c[p.mine];
            const special = c ? Nest.giftSpecial(c) : '';
            const ready = Boolean(c) && (!special || p.sure);
            burzaDialog('Vyměnit?', `<div data-trades data-trade-accept="${esc(p.row.id)}" data-trade-special="${special}" class="flex flex-col gap-2">
                ${c ? swapPair(c, view.c, '') : ''}
                <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Od: <b class="hn-ink">${esc(p.row.from)}</b>. ${esc(c ? giftWhat(c) : 'Tvor')} odejde a ve Vzpomínkách zůstane „Výměna“. Vrátit to nejde.</p>
                ${special ? `<div data-trade-warn class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-2"><p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(SPECIAL_NOTE[special])}</p>
                    <label class="hn-ink flex min-h-[2.75rem] items-center gap-2 text-[13px] font-black"><input type="checkbox" data-trade-sure ${p.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Opravdu chci vyměnit</label></div>` : ''}
                ${p.error ? giftNote(p.error, 'data-trade-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-trade-back data-x-back class="${BTN_SOFT}">Zpět</button><button type="button" data-trade-yes ${ready && !p.busy ? '' : 'disabled'} class="${BTN}"><i data-lucide="${p.busy ? 'loader' : 'repeat'}" class="h-4 w-4${p.busy ? ' motion-safe:animate-spin' : ''}"></i>${p.busy ? 'Měním' : 'Vyměnit'}</button></div>
            </div>`, onTrades);
        };
        const acceptTrade = async () => {
            const box = trades;
            const api = tradeApi();
            const p = box && box.pick;
            if (!p || p.busy || !p.mine || !api) return;
            const state = load();
            if (!Nest.tradeable(state, today()).includes(p.mine)) { p.error = Nest.canTrade(state, p.mine, today()).reason || 'Tenhle tvor se teď vyměnit nedá.'; drawTradePick(); return; }
            const key = Nest.tradeKey(state, p.mine);
            p.busy = true; p.error = '';
            drawTradePick();
            try {
                const res = await api.accept({ id: p.row.id, key, creature: p.mine });
                // Server výměnu zapsal: můj tvor odejde, kamarádův přijde (pevné klíče, podruhé nic nepřidají)
                const out = Nest.tradeOut(load(), { id: p.mine, key: res.back_key || key, to: p.row.from }, today(), now());
                const got = Nest.tradeIn(out.ok ? out.state : load(), { id: p.row.id, from: p.row.from, creature: p.row.creature, payload: res.payload || p.row.payload, avoid: res.back_key || key }, today(), now());
                if (!got.ok) throw new Error(got.reason);
                save(got.state);
                const c = got.state.c[got.id];
                deps.showToast(`Vyměněno! ${c && c.hatched ? 'Nový tvor je v Sovím lese' : 'Nové vejce je ve skladu'}`);
                render();
                box.data.in = box.data.in.filter(row => row.id !== p.row.id);
                box.pick = null;
            } catch (e) {
                p.busy = false;
                p.error = (e && e.message) || 'Výměnu se nepodařilo přijmout. Zkus to znovu.';
            }
            if (trades === box && burzaOn()) drawBurza();
        };
        const onTrades = async (event) => {
            const box = trades;
            const api = tradeApi();
            if (!box || !api) return;
            const target = event.target;
            const p = box.pick;
            if (target.closest('[data-trade-back]')) {
                if (p && p.busy) return;
                if (p && p.mine && !p.row.want) { p.mine = ''; p.sure = false; p.error = ''; drawBurza(); return; }
                if (p) box.pick = null;
                drawBurza();
                return;
            }
            const page = target.closest('[data-trades-page]');
            if (page && !page.disabled) { const n = Math.max(0, Number(page.dataset.tradesPage) || 0); if (p) p.page = n; else box.page = n; drawBurza(); return; }
            // Výměna karet (oddíl 33b): přijetí vlastní kartou, odmítnutí a zrušení
            if ((p && p.type === 'card') || target.closest('[data-ctrade-take], [data-ctrade-close]')) { onCardTrades(event, box, api); return; }
            if (p) {
                const give = target.closest('[data-trade-give]');
                if (give) { p.mine = give.dataset.tradeGive; p.sure = false; p.error = ''; drawTradePick(); return; }
                const sure = target.closest('[data-trade-sure]');
                if (sure) { p.sure = sure.checked; const yes = sure.closest('[data-trade-accept]').querySelector('[data-trade-yes]'); if (yes) yes.disabled = !p.sure || p.busy; return; }
                if (target.closest('[data-trade-yes]')) acceptTrade();
                return;
            }
            const take = target.closest('[data-trade-take]');
            if (take && !take.disabled && !box.busy) {
                const item = tradeItems(box.data).find(it => it.row.id === take.dataset.tradeTake);
                if (!item) return;
                if (item.row.want && !load().c[item.row.want]) { deps.showToast('Tvor, kterého kamarád chce, už u tebe není.'); return; }
                box.pick = { row: item.row, mine: item.row.want || '', page: 0, sure: false, busy: false, error: '' };
                drawTradePick();
                return;
            }
            const close = target.closest('[data-trade-close]');
            if (!close || close.disabled || box.busy || !box.data) return;
            const tid = close.dataset.tradeClose;
            const item = tradeItems(box.data).find(it => it.row.id === tid);
            if (!item) return;
            box.busy = tid;
            drawBurza();
            try {
                const res = await api.close(tid);
                if (item.kind === 'out') {
                    const back = Nest.tradeBack(load(), { ...item.row, status: (res && res.status) || 'cancelled' }, today(), now());
                    if (back.ok && back.state !== load()) save(back.state);
                    deps.showToast(`Nabídka je zrušená. ${item.view.title} je zpátky.`);
                    render();
                } else deps.showToast('Nabídka je odmítnutá');
                box.data.in = box.data.in.filter(row => row.id !== tid);
                box.data.out = box.data.out.filter(row => row.id !== tid);
            } catch (e) {
                deps.showToast((e && e.message) || 'Zkus to znovu.');
            }
            box.busy = '';
            if (trades === box && burzaOn()) drawBurza();
        };
        // ----- Výměna karet (docs/SOVICKA.md oddíl 33b, za stejným vypínačem): z Alba (karta ze Sbírky karet ve zvětšení › Vyměnit kartu),
        // z okna Styly karty tvora (Vyměnit kartu › která karta) nebo z Burzy (Kamarádi › Výměny › Nabídnout kartu). Výběr přítele, „Co
        // chceš za to?“ (karty přítele z jeho Hnízda v účtu, po 4) nebo „Ať vybere kamarád“, potvrzení Dáš ⇄ Dostaneš, nabídka. Karta jde
        // do úschovy až po potvrzení serveru. V Burze u Kamarádů jsou karty mezi tvory (ikona karet); přijetí: vlastní karta podle přání
        // nebo výběr, potvrzení.
        let cardFlow = null; // { ref, creature, back: album | styles | burza, step: card | friend | want | confirm, friends, page, to, items, want, busy, sure, error }
        const TYPE_ICON = { card: 'layers', tvor: 'bird' };
        const typeIcon = (type) => `<span data-trade-icon="${type}" role="img" aria-label="${type === 'card' ? 'Karta' : 'Tvor'}" class="flex shrink-0"><i data-lucide="${TYPE_ICON[type]}" class="hn-accent h-3.5 w-3.5"></i></span>`;
        const styleNameOf = (s) => (Card && Card.CARD_STYLES[s] ? Card.CARD_STYLES[s].name : s);
        const cardLook = (v) => v.look || (v.c && v.c !== 'puvodni' ? `${v.sp}~${v.c}` : v.sp);
        // Malá karta: rámeček v barvě vzácnosti stylu a dospělý tvor (bez kreslení celé karty, ať jsou seznamy rychlé)
        const cardThumb = (v, cls = 'h-14 w-10') => `<span data-mcard="${esc(v.s)}" class="hn-mcard hn-tier-${esc(v.t)} ${cls} relative flex shrink-0 items-end justify-center overflow-hidden rounded-md" aria-hidden="true">${img(Nest.owlArt(cardLook(v), 5), 'h-[84%] w-[94%] object-contain')}</span>`;
        const cardName = (v) => `${v.who || v.title}: ${styleNameOf(v.s)}`;
        const cardSub = (v) => `${Nest.Cards.tierName(v.t)}${v.kind === 'kr' ? ` · karta tvora${v.worn ? ', nasazená' : ''}` : v.kind === 'sb' ? ' · ze sbírky' : ''}`;
        // Upozornění u vzácné karty ve výměně (burza má vlastní CARD_NOTE s jinou hranicí vzácnosti)
        const TRADE_CARD_NOTE = { rare: 'Tak vzácná karta padá jen výjimečně. Druhou takovou mít nemusíš.', luxus: 'Luxusní karta je ze všech nejvzácnější. Druhou takovou mít nemusíš.' };
        const cardGrid = (list, attr) => `<div data-trade-grid class="grid grid-cols-2 gap-1.5">${list.map(v => `<button type="button" ${attr}="${esc(v.ref || v.card)}" class="hn-panel flex min-h-[3.75rem] min-w-0 items-center gap-2 rounded-2xl px-2 py-1 text-left">${cardThumb(v, 'h-[3.25rem] w-[2.3rem]')}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[12px] font-black leading-tight">${esc(v.who || v.title)}</span><span class="hn-ink-2 block wrap-anywhere text-[10.5px] font-bold leading-tight">${esc(styleNameOf(v.s))}</span></span></button>`).join('')}</div>`;
        const cardPair = (give, get, getText) => `<div data-trade-pair class="flex items-center justify-center gap-2">
            <div class="flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center">${cardThumb(give, 'h-[4.5rem] w-[3.2rem]')}<span class="hn-ink-2 text-[11px] font-black">Dáš</span><span class="hn-ink block w-full wrap-anywhere text-[12.5px] font-black leading-tight">${esc(cardName(give))}</span></div>
            ${swapIcon}
            <div class="flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center">${get ? cardThumb(get, 'h-[4.5rem] w-[3.2rem]') : unknownThumb('h-14 w-14 shrink-0')}<span class="hn-ink-2 text-[11px] font-black">Dostaneš</span><span class="hn-ink block w-full wrap-anywhere text-[12.5px] font-black leading-tight">${esc(get ? cardName(get) : getText)}</span></div>
        </div>`;
        const cardShown = (sel) => typeof document !== 'undefined' && Boolean(document.querySelector(`#dialog-overlay ${sel}`));
        // opts: { ref (karta), creature (vybrat kartu tohoto tvora), back: 'album' | 'styles', album (záložka alba, kam se vrátit) }
        const openCardTrade = async (opts = {}) => {
            const api = tradeApi();
            if (!api || !api.cardOffer) return;
            if (!api.signed()) { notSigned('Vyměnit kartu'); return; }
            const state = load();
            if (opts.ref) {
                const can = Nest.canCardTrade(state, opts.ref, today());
                if (!can.ok) { deps.showToast(can.reason); return; }
            }
            prof = null;
            const flow = { ref: opts.ref || '', creature: opts.creature || '', back: opts.back || '', album: opts.album || 'sbirka', step: opts.ref ? 'friend' : 'card', friends: null, page: 0, to: null, items: null, want: '', busy: false, sure: false, error: '' };
            cardFlow = flow;
            drawCardTrade();
            let rows = [];
            let error = '';
            try { rows = (await api.friends()) || []; } catch (e) { error = (e && e.message) || 'Přátele se nepodařilo načíst.'; }
            if (cardFlow !== flow) return;
            flow.friends = rows.filter(row => row && row.status === 'accepted');
            flow.error = error;
            if (cardShown('[data-ctrade-flow]')) drawCardTrade();
        };
        const loadCardItems = async () => {
            const f = cardFlow;
            const api = tradeApi();
            if (!f || !f.to || !api) return;
            f.items = null; f.error = ''; f.page = 0;
            drawCardTrade();
            let rows = [];
            let error = '';
            try { rows = (await api.cardItems(f.to.id)) || []; } catch (e) { error = (e && e.message) || 'Karty kamaráda se nepodařilo načíst.'; }
            if (cardFlow !== f || f.step !== 'want' || !cardShown('[data-ctrade-flow="want"]')) return;
            f.items = rows.map(row => { const v = Nest.cardTradeView(row.payload); return v ? { ...v, ref: row.card, card: row.card, who: '' } : null; }).filter(Boolean)
                .sort((a, b) => (Nest.Cards.tierIndex(b.t) - Nest.Cards.tierIndex(a.t)) || (a.ref < b.ref ? -1 : 1));
            f.error = error;
            drawCardTrade();
        };
        const leaveCardTrade = (f) => {
            cardFlow = null;
            if (f.back === 'album') openAlbum(f.album || 'sbirka');
            else if (f.back === 'styles' && f.creature) openStyles(f.creature);
            else if (f.back === 'burza') backToBurza();
            else deps.closeDialog();
        };
        const drawCardTrade = () => {
            const f = cardFlow;
            if (!f) return;
            const state = load();
            const inB = f.back === 'burza';
            const back = `<button type="button" data-ctrade-back${xb(inB)} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>`;
            if (f.step === 'card') {
                const c = state.c[f.creature];
                const list = Nest.cardTradeable(state, today(), 'trade').filter(v => v.kind === 'kr' && v.id === f.creature);
                const pages = Math.max(1, Math.ceil(list.length / TRADE_PAGE));
                f.page = Math.min(f.page, pages - 1);
                const why = c && c.kr ? (Nest.Cards.ownedStyles(c.kr).length < 2 ? 'Poslední kartu tvora vyměnit nejde. Tvor si musí nechat aspoň jednu.' : Nest.canCardTrade(state, `kr:${f.creature}:${Nest.Cards.ownedStyles(c.kr)[0]}`, today()).reason) : 'Tenhle tvor kartu nemá.';
                flowDialog(inB, 'Kterou kartu?', `<div data-ctrade-flow="card" class="flex flex-col gap-2">
                    <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Karty${c ? ` tvora <b class="hn-ink">${esc(c.name || Nest.SPECIES[c.sp].short)}</b>` : ''}, které jde vyměnit. Jedna mu vždycky zůstane.</p>
                    ${list.length ? `${cardGrid(list.slice(f.page * TRADE_PAGE, (f.page + 1) * TRADE_PAGE), 'data-ctrade-card')}${pager(f.page, pages, 'data-ctrade-page')}` : giftNote(why || 'Teď žádnou kartu vyměnit nejde.', 'data-ctrade-empty')}
                    ${back}
                </div>`, onCardTrade);
                return;
            }
            const mine = Nest.cardRefView(state, f.ref);
            if (!mine) { leaveCardTrade(f); return; }
            if (f.step === 'friend') {
                const list = f.friends || [];
                const pages = Math.max(1, Math.ceil(list.length / GIFT_PAGE));
                f.page = Math.min(f.page, pages - 1);
                const rows = list.slice(f.page * GIFT_PAGE, (f.page + 1) * GIFT_PAGE).map(p => `<button type="button" data-ctrade-to="${esc(p.id)}" class="${ROW} !min-h-[3rem]"><span class="relative shrink-0">${deps.trade.avatar ? deps.trade.avatar(p) : ''}</span><span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[14px] font-black leading-tight">${esc(p.display_name)}</span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>`).join('');
                const body = f.friends === null ? loading('Načítám přátele')
                    : f.error ? giftNote(f.error, 'data-ctrade-error')
                        : !list.length ? giftNote('Zatím nemáš žádné přátele. Přidáš je na záložce Soupeři.', 'data-ctrade-empty')
                            : `<div data-ctrade-friends class="flex flex-col gap-1.5">${rows}</div>${pager(f.page, pages, 'data-ctrade-page')}`;
                flowDialog(inB, 'S kým vyměnit kartu?', `<div data-ctrade-flow="friend" class="flex flex-col gap-2">
                    <div class="flex items-center gap-3">${cardThumb(mine, 'h-[3.4rem] w-[2.4rem]')}<p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Nabídneš kartu <b class="hn-ink">${esc(cardName(mine))}</b> a za to dostaneš kartu od někoho z přátel.</p></div>
                    ${body}${back}
                </div>`, onCardTrade);
                return;
            }
            if (f.step === 'want') {
                const list = f.items || [];
                const pages = Math.max(1, Math.ceil(list.length / TRADE_PAGE));
                f.page = Math.min(f.page, pages - 1);
                const body = f.items === null && !f.error ? loading('Načítám karty kamaráda')
                    : f.error ? giftNote(f.error, 'data-ctrade-error')
                        : !list.length ? giftNote('Kamarád teď nemá kartu, kterou jde vyměnit. Nech ho vybrat, až nějakou bude mít.', 'data-ctrade-empty')
                            : `${cardGrid(list.slice(f.page * TRADE_PAGE, (f.page + 1) * TRADE_PAGE), 'data-ctrade-want')}${pager(f.page, pages, 'data-ctrade-page')}`;
                flowDialog(inB, 'Co chceš za to?', `<div data-ctrade-flow="want" class="flex flex-col gap-2">
                    <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Karty, které <b class="hn-ink">${esc(f.to.display_name)}</b> může vyměnit:</p>
                    ${body}
                    <button type="button" data-ctrade-want="" class="${BTN_SOFT}"><i data-lucide="sparkles" class="h-4 w-4"></i>Ať vybere kamarád</button>
                    ${back}
                </div>`, onCardTrade);
                return;
            }
            const get = f.want ? (f.items || []).find(item => item.ref === f.want) : null;
            const special = Nest.tradeCardSpecial(mine);
            const ready = !special || f.sure;
            flowDialog(inB, 'Nabídnout výměnu karty?', `<div data-ctrade-flow="confirm" data-ctrade-confirm="${esc(f.ref)}" data-ctrade-special="${special}" class="flex flex-col gap-2">
                ${cardPair(mine, get, 'Vybere kamarád')}
                <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Pro: <b class="hn-ink">${esc(f.to.display_name)}</b>. Než odpoví, nejdéle ${Nest.TRADE_EXPIRE_DAYS} dní, bude karta v úschově. Karta od kamaráda přibude do Sbírky karet.</p>
                ${special ? `<div data-ctrade-warn class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-2"><p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(TRADE_CARD_NOTE[special])}</p>
                    <label class="hn-ink flex min-h-[2.75rem] items-center gap-2 text-[13px] font-black"><input type="checkbox" data-ctrade-sure ${f.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Opravdu chci vyměnit</label></div>` : ''}
                ${f.error ? giftNote(f.error, 'data-ctrade-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-ctrade-back${xb(inB)} class="${BTN_SOFT}">Zpět</button><button type="button" data-ctrade-yes ${ready && !f.busy ? '' : 'disabled'} class="${BTN}"><i data-lucide="${f.busy ? 'loader' : 'repeat'}" class="h-4 w-4${f.busy ? ' motion-safe:animate-spin' : ''}"></i>${f.busy ? 'Posílám' : 'Nabídnout'}</button></div>
            </div>`, onCardTrade);
        };
        const sendCardTrade = async () => {
            const f = cardFlow;
            const api = tradeApi();
            if (!f || f.busy || !f.to || !api) return;
            const offer = Nest.prepareCardTrade(load(), f.ref, today());
            if (!offer.ok) { f.error = offer.reason; drawCardTrade(); return; }
            f.busy = true; f.error = '';
            drawCardTrade();
            try {
                const row = await api.cardOffer({ to: f.to.id, key: offer.key, card: f.ref, want: f.want || '' });
                // Server nabídku zapsal: teprve teď jde karta do úschovy
                const out = Nest.tradeCardOut(load(), { ref: f.ref, key: row.key || offer.key }, today(), now());
                if (out.ok && out.changed) save(out.state);
                cardFlow = null;
                if (f.back === 'burza') openBurza('friends', { friends: 'trades' }); else deps.closeDialog();
                deps.showToast(`Nabídka karty je odeslaná: ${row.dup ? row.to : f.to.display_name}`);
                render();
            } catch (e) {
                if (cardFlow !== f) return;
                f.busy = false;
                f.error = (e && e.message) || 'Výměnu karty se nepodařilo nabídnout. Zkus to znovu.';
                if (cardShown('[data-ctrade-confirm]')) drawCardTrade();
            }
        };
        const onCardTrade = (event) => {
            const f = cardFlow;
            if (!f) return;
            const target = event.target;
            if (target.closest('[data-ctrade-back]')) {
                if (f.busy) return;
                f.error = ''; f.sure = false; f.page = 0;
                if (f.step === 'confirm') { f.step = 'want'; drawCardTrade(); if (f.items === null) loadCardItems(); return; }
                if (f.step === 'want') { f.step = 'friend'; f.to = null; f.items = null; drawCardTrade(); return; }
                if (f.step === 'friend' && f.creature) { f.step = 'card'; f.ref = ''; drawCardTrade(); return; }
                leaveCardTrade(f);
                return;
            }
            const page = target.closest('[data-ctrade-page]');
            if (page && !page.disabled) { f.page = Math.max(0, Number(page.dataset.ctradePage) || 0); drawCardTrade(); return; }
            const pick = target.closest('[data-ctrade-card]');
            if (pick) { f.ref = pick.dataset.ctradeCard; f.step = 'friend'; f.page = 0; drawCardTrade(); return; }
            const to = target.closest('[data-ctrade-to]');
            if (to) { f.to = (f.friends || []).find(p => p.id === to.dataset.ctradeTo) || null; if (f.to) { f.step = 'want'; loadCardItems(); } return; }
            const want = target.closest('[data-ctrade-want]');
            if (want) { f.want = want.dataset.ctradeWant || ''; f.step = 'confirm'; f.sure = false; f.error = ''; drawCardTrade(); return; }
            const sure = target.closest('[data-ctrade-sure]');
            if (sure) { f.sure = sure.checked; const yes = sure.closest('[data-ctrade-confirm]').querySelector('[data-ctrade-yes]'); if (yes) yes.disabled = !f.sure || f.busy; return; }
            if (target.closest('[data-ctrade-yes]')) sendCardTrade();
        };
        // Řádek výměny karty v Burze u Kamarádů (nabídka pro mě, nebo moje čekající)
        const cardTradeRow = ({ row, kind, view }, box) => {
            const busy = box.busy === row.id;
            const wantView = kind === 'in' && row.want ? Nest.cardRefView(load(), row.want) : null;
            const line = kind === 'in' ? `Od: ${row.from}` : `Pro: ${row.to} · čeká na odpověď`;
            const line2 = kind === 'in' ? (row.want ? `Chce: ${wantView ? cardName(wantView) : 'kartu, kterou už nemáš'}` : 'Vybereš, kterou kartu dáš') : (row.want ? 'Chceš konkrétní kartu' : 'Vybere kamarád');
            const buttons = kind === 'in'
                ? `<button type="button" data-ctrade-close="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN_SOFT} !min-h-[2.5rem]">Odmítnout</button><button type="button" data-ctrade-take="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN} !min-h-[2.5rem]"><i data-lucide="repeat" class="h-4 w-4"></i>Vyměnit</button>`
                : `<button type="button" data-ctrade-close="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN_SOFT} col-span-2 !min-h-[2.5rem]"><i data-lucide="${busy ? 'loader' : 'undo-2'}" class="h-4 w-4${busy ? ' motion-safe:animate-spin' : ''}"></i>Zrušit nabídku</button>`;
            return `<div data-trade-item="${esc(row.id)}" data-trade-kind="${kind}" data-trade-type="card" class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
                <div class="flex items-center gap-2.5">${cardThumb(view, 'h-12 w-[2.15rem]')}<span class="min-w-0 flex-1"><span class="hn-ink flex items-center gap-1 wrap-anywhere text-[14px] font-black leading-tight">${typeIcon('card')}${esc(`${view.title}: ${styleNameOf(view.s)}`)}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc(line)}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc(line2)}</span></span>${wantView ? `${swapIcon}${cardThumb(wantView, 'h-10 w-7')}` : ''}</div>
                <div class="grid grid-cols-2 gap-1.5">${buttons}</div>
            </div>`;
        };
        // Přijetí výměny karty: výběr vlastní karty (když kamarád nechal výběr na mně) a potvrzení
        const drawCardPick = () => {
            const box = trades;
            const p = box.pick;
            const state = load();
            const view = Nest.cardTradeView(p.row.payload);
            const back = `<button type="button" data-trade-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>`;
            if (!p.mine) {
                const list = Nest.cardTradeable(state, today(), 'accept');
                const pages = Math.max(1, Math.ceil(list.length / TRADE_PAGE));
                p.page = Math.min(p.page, pages - 1);
                burzaDialog('Kterou kartu dáš?', `<div data-trades data-ctrade-give-pick class="flex flex-col gap-2">
                    <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Za kartu <b class="hn-ink">${esc(`${view.title}: ${styleNameOf(view.s)}`)}</b> od: ${esc(p.row.from)}. Vyber kartu ze sbírky nebo kartu tvora.</p>
                    ${list.length ? `${cardGrid(list.slice(p.page * TRADE_PAGE, (p.page + 1) * TRADE_PAGE), 'data-ctrade-give')}${pager(p.page, pages, 'data-trades-page')}` : giftNote('Teď nemáš kartu, kterou jde vyměnit. Tvor si musí nechat aspoň jednu kartu.', 'data-ctrade-empty')}
                    ${back}
                </div>`, onTrades);
                return;
            }
            const mine = Nest.cardRefView(state, p.mine);
            const special = Nest.tradeCardSpecial(mine);
            const ready = Boolean(mine) && (!special || p.sure);
            burzaDialog('Vyměnit kartu?', `<div data-trades data-ctrade-accept="${esc(p.row.id)}" data-ctrade-special="${special}" class="flex flex-col gap-2">
                ${mine ? cardPair(mine, view, '') : ''}
                <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Od: <b class="hn-ink">${esc(p.row.from)}</b>. Tvoje karta odejde a karta od kamaráda přibude do Sbírky karet. Vrátit to nejde.</p>
                ${special ? `<div data-ctrade-warn class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-2"><p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(TRADE_CARD_NOTE[special])}</p>
                    <label class="hn-ink flex min-h-[2.75rem] items-center gap-2 text-[13px] font-black"><input type="checkbox" data-ctrade-sure ${p.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Opravdu chci vyměnit</label></div>` : ''}
                ${p.error ? giftNote(p.error, 'data-trade-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-trade-back data-x-back class="${BTN_SOFT}">Zpět</button><button type="button" data-ctrade-yes ${ready && !p.busy ? '' : 'disabled'} class="${BTN}"><i data-lucide="${p.busy ? 'loader' : 'repeat'}" class="h-4 w-4${p.busy ? ' motion-safe:animate-spin' : ''}"></i>${p.busy ? 'Měním' : 'Vyměnit'}</button></div>
            </div>`, onTrades);
        };
        const acceptCardTrade = async (box, api) => {
            const p = box && box.pick;
            if (!p || p.busy || !p.mine || !api) return;
            const state = load();
            const why = Nest.tradeCardCheck(state, p.mine, today(), 'accept');
            if (why) { p.error = why; drawCardPick(); return; }
            const key = Nest.tradeCardKey(state, p.mine);
            p.busy = true; p.error = '';
            drawCardPick();
            try {
                const res = await api.cardAccept({ id: p.row.id, key, card: p.mine });
                // Server výměnu zapsal: moje karta odejde, kamarádova přibude do Sbírky karet (pevné klíče, podruhé nic nepřidají)
                const out = Nest.tradeCardOut(load(), { ref: p.mine, key: res.back_key || key, accept: true }, today(), now());
                const got = Nest.cardIn(out.ok ? out.state : load(), { id: p.row.id, from: p.row.from, payload: res.payload || p.row.payload }, today());
                if (!got.ok) throw new Error(got.reason);
                save(got.state);
                deps.showToast('Vyměněno! Nová karta je ve Sbírce karet v Albu');
                render();
                box.cdata.in = box.cdata.in.filter(row => row.id !== p.row.id);
                box.pick = null;
            } catch (e) {
                p.busy = false;
                p.error = (e && e.message) || 'Výměnu karty se nepodařilo přijmout. Zkus to znovu.';
            }
            if (trades === box && burzaOn()) drawBurza();
        };
        const onCardTrades = async (event, box, api) => {
            const target = event.target;
            const p = box.pick;
            if (p) {
                const give = target.closest('[data-ctrade-give]');
                if (give) { p.mine = give.dataset.ctradeGive; p.sure = false; p.error = ''; drawCardPick(); return; }
                const sure = target.closest('[data-ctrade-sure]');
                if (sure) { p.sure = sure.checked; const yes = sure.closest('[data-ctrade-accept]').querySelector('[data-ctrade-yes]'); if (yes) yes.disabled = !p.sure || p.busy; return; }
                if (target.closest('[data-ctrade-yes]')) acceptCardTrade(box, api);
                return;
            }
            const take = target.closest('[data-ctrade-take]');
            if (take && !take.disabled && !box.busy) {
                const item = cardTradeItems(box.cdata).find(it => it.row.id === take.dataset.ctradeTake);
                if (!item) return;
                if (item.row.want && !Nest.cardRefView(load(), item.row.want)) { deps.showToast('Karta, kterou kamarád chce, už u tebe není.'); return; }
                box.pick = { type: 'card', row: item.row, mine: item.row.want || '', page: 0, sure: false, busy: false, error: '' };
                drawCardPick();
                return;
            }
            const close = target.closest('[data-ctrade-close]');
            if (!close || close.disabled || box.busy || !box.cdata) return;
            const tid = close.dataset.ctradeClose;
            const item = cardTradeItems(box.cdata).find(it => it.row.id === tid);
            if (!item) return;
            box.busy = tid;
            drawBurza();
            try {
                const res = await api.cardClose(tid);
                if (item.kind === 'out') {
                    const back = Nest.cardBack(load(), { ...item.row, status: (res && res.status) || 'cancelled' }, today());
                    if (back.ok && back.fresh) save(back.state);
                    deps.showToast('Nabídka karty je zrušená. Karta je zpátky.');
                    render();
                } else deps.showToast('Nabídka karty je odmítnutá');
                box.cdata.in = box.cdata.in.filter(row => row.id !== tid);
                box.cdata.out = box.cdata.out.filter(row => row.id !== tid);
            } catch (e) {
                deps.showToast((e && e.message) || 'Zkus to znovu.');
            }
            box.busy = '';
            if (trades === box && burzaOn()) drawBurza();
        };
        // ----- Burza (docs/SOVICKA.md oddíl 34, za stejným vypínačem): záložky Nabídky (nabídky všech hráčů po 2, filtr vzácnosti a karet,
        // koupě za pevnou cenu, příhoz do dražby), Moje (moje nabídky, stažení, dražby, do kterých jsem přihodil, Vystavit) a Historie ›
        // Burza (prodeje, koupě, dražby a vrácené nabídky ze serveru, bez sítě z Hnízda) okna Burza (dole). Vystavení (z profilu › Další ›
        // Nabídnout na burze, nebo z Moje): výběr tvora nebo karty, cena (peříčka krokem 10, 100 či 1000 nebo zapsaná, nejvýš 3 druhy věcí),
        // potvrzení s volbou Pevná cena / Dražba. Úschova až po potvrzení serveru, platba až po potvrzení serveru.
        const MARKET_PAGE = 2;
        const CLS_LABEL = { bezne: 'Běžné', vzacne: 'Vzácné', super: 'Super vzácné', season: 'Sváteční', legend: 'Legendární' };
        const CLS_SHORT = [['', 'Vše', 'Všechny nabídky'], ['bezne', 'Běžné', 'Běžné'], ['vzacne', 'Vzác.', 'Vzácné'], ['super', 'Super', 'Super vzácné'], ['season', 'Svátek', 'Sváteční'], ['legend', 'Leg.', 'Legendární'], ['karta', 'Karty', 'Karty']];
        // Návrh ceny podle vzácnosti (hráč ji pak upraví)
        const SUGGEST = { bezne: 40, vzacne: 120, super: 250, season: 300, legend: 400, karta: 30 };
        const ROLE_LABEL = { sold: 'Prodáno', bought: 'Koupeno', won: 'Vyhraná dražba', lost: 'Prohraná dražba', back: 'Vráceno' };
        const CARD_NOTE = { luxus: 'Luxusní karta je ze všech nejvzácnější. Druhou takovou nemusíš získat.', rare: 'Vzácnou kartu není snadné získat znovu.' };
        let market = null; // { cls, page, list, mine, hist, busy, error, down (burza na serveru není), buy: { row, busy, error }, bid: { row, amount, busy, error } }
        let sellFlow = null; // { id, card, from, step: pick | price | confirm, pick: tvor | karta, page, price, fstep, active, mode, days, busy, sure, error }
        const goodName = (id) => (Nest.ITEMS[id] ? Nest.ITEMS[id].name : id);
        const feathersText = (n) => plural(n, 'peříčko', 'peříčka', 'peříček');
        const priceText = (price) => [price.f ? feathersText(price.f) : '', ...Object.entries(price.i || {}).map(([id, n]) => `${goodName(id)} ${n}×`)].filter(Boolean).join(', ');
        const priceChips = (price, attrs = 'data-market-price') => `<ul ${attrs} aria-label="Cena: ${esc(priceText(price))}" class="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">${price.f ? `<li data-price-f="${price.f}" class="hn-ink flex items-center gap-1 text-[13px] font-black tabular-nums">${feather('h-5 w-5')}${price.f}</li>` : ''}${Object.entries(price.i || {}).map(([id, n]) => `<li data-price-i="${esc(id)}" class="hn-ink flex items-center gap-1 text-[13px] font-black tabular-nums">${img(Nest.itemArt(id), 'h-5 w-5 shrink-0 object-contain')}${n}</li>`).join('')}</ul>`;
        const clsChip = (cls) => (CLS_LABEL[cls] ? `<span data-market-cls="${cls}" class="hn-chip inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-black">${esc(CLS_LABEL[cls])}</span>` : '');
        const marketShown = (sel) => typeof document !== 'undefined' && Boolean(document.querySelector(`#dialog-overlay ${sel}`));
        const whenText = (value) => { const t = new Date(value); return Number.isFinite(t.getTime()) ? `${t.getDate()}. ${t.getMonth() + 1}. ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}` : ''; };
        // Karta na burze: obrázek dospělého tvora v barvě karty a štítek se stupněm karty
        const cardPet = (card) => ({ sp: card.sp, hatched: '2000-01-01', adult: '2000-01-01', grown: [], boost: [], gn: 999, col: card.c || 'puvodni', eg: { s: 'ovalne-hladke', c: 'kremova' }, w: 'forest', done: {}, sick: {}, cured: {} });
        const viewThumb = (view, cls) => thumb(view.card ? cardPet(view.card) : view.c, cls);
        const viewChip = (view) => (view.card ? `<span data-market-cls="karta" class="hn-chip inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-black">Karta ${esc(Nest.Cards.tierName(view.tier))}</span>` : clsChip(view.cls));
        const viewName = (view) => (view.card ? `Karta: ${view.title}` : view.title);
        const rowView = (row) => Nest.marketView(row.payload, row.kind);
        const auctionText = (row) => `${row.bid ? `Nejvyšší příhoz ${row.bid}` : 'Zatím bez příhozu'}, konec ${whenText(row.ends_at)}`;
        // Srovnání se serverem (moje nabídky, koupě a příhozy): úschova, prodané (cena), vrácené, koupené a vyhrané, blokované příhozy
        const marketNews = (r) => [r.sold ? `prodáno ${r.sold}` : '', r.won ? `vyhraná dražba ${r.won}` : '', r.bought ? `koupeno ${r.bought}` : '', r.back ? `vráceno ${r.back}` : ''].filter(Boolean);
        const syncMarket = (mine) => {
            if (!mine) return;
            const r = Nest.reconcileMarket(load(), mine, today(), now());
            if (!r.changed) return;
            save(r.state);
            // Nejdřív překreslit (může ohlásit kartu v Albu), pak hláška o burze, ať ji nic nepřepíše
            render();
            const news = marketNews(r);
            if (news.length) deps.showToast(`Burza: ${news.join(', ')}. Vše je v Hnízdě.`);
        };
        // Po otevření Hnízda nebo Sovího lesa: peníze a tvorové z burzy se připíšou hned (nejvýš jednou za minutu, bez čekání na okno Burzy)
        let marketSyncAt = 0;
        const entryMarketSync = async () => {
            const api = tradeApi();
            if (!api || !api.marketMine || !api.signed() || now() - marketSyncAt < 60000) return;
            marketSyncAt = now();
            try { syncMarket(await api.marketMine()); } catch (e) { /* bez sítě to zkusí příště */ }
        };
        // ----- Okno Burza (přání hráče 6. 12. 2026): jedno okno přes celou výšku místo tří ve Víc (Dárky, Výměny, Burza). Záložky
        // Nabídky, Moje, Kamarádi (Výměny | Dárky) a Historie (Burza | Kamarádi), HTML v nest-burza-ui.js. Po otevření se naráz načte
        // burza (moje nabídky se srovnají, pak nabídky všech), výměny tvorů a karet i dárky (se srovnáním se serverem jako dřív v jejich
        // oknech). Kroky (koupě, příhoz, přijetí výměny, výběr k daru či výměně, dar, výměna, vystavení) jsou ve stejném okně, Zpět
        // i křížek vedou o krok zpět. Seznamy jsou po stránkách, okno se vejde bez posouvání.
        let burza = null; // { tab: buy | mine | friends | hist, friends: trades | gifts, hist: market | friends, fpage, pick: { kind: gift | trade | card, page } }
        const HIST_PAGE = 4;
        const burzaOn = () => Boolean(burza) && typeof document !== 'undefined' && Boolean(document.querySelector('#dialog-overlay > .hn-burza-panel'));
        const burzaMain = () => Boolean(burza) && typeof document !== 'undefined' && Boolean(document.querySelector('#dialog-overlay [data-burza-main]'));
        const openBurza = async (tab = 'buy', opts = {}) => {
            const api = tradeApi();
            if (!api) return;
            if (!api.signed()) { notSigned('Burza'); return; }
            prof = null;
            giftFlow = null; tradeFlow = null; cardFlow = null; sellFlow = null;
            const b = { tab: BurzaUi.TAB_IDS.includes(tab) ? tab : 'buy', friends: BurzaUi.subOf('friends', opts.friends), hist: BurzaUi.subOf('hist', opts.hist), fpage: 0, pick: null };
            burza = b;
            market = { cls: '', page: 0, list: null, mine: null, hist: null, busy: '', error: '', down: false, buy: null, bid: null };
            trades = { data: null, cdata: null, page: 0, busy: '', error: '', pick: null };
            inbox = { data: null, page: 0, busy: '', error: '' };
            drawBurza();
            await Promise.all([loadBurzaMarket(b), loadFriends(b)]);
        };
        // Zpět z kroku do Burzy (bez nového načítání); když okno mezitím zmizelo, otevře se znovu
        const backToBurza = (tab = '') => {
            if (!burza || !market || !trades || !inbox) { openBurza(tab || 'friends'); return; }
            if (tab) { burza.tab = tab; burza.pick = null; }
            drawBurza();
        };
        const loadBurzaMarket = async (b) => {
            const api = tradeApi();
            const box = market;
            let mine = null;
            if (api && api.marketMine) { try { mine = await api.marketMine(); } catch (e) { box.error = (e && e.message) || 'Burzu se nepodařilo načíst.'; } } else box.error = 'Burza zatím na serveru není.';
            if (burza !== b || market !== box) return;
            if (box.error) { box.down = true; if (burzaMain()) drawBurza(); return; }
            marketSyncAt = now();
            syncMarket(mine);
            box.mine = mine;
            if (b.tab === 'hist' && b.hist === 'market') await loadHistory(box); else await loadMarketList(box);
        };
        // Výměny tvorů, výměny karet a dárky naráz; srovnání se serverem (úschova, tvorové a karty z hotových výměn, návrat
        // nevyřízených nabídek, odeslané dary zmizí, ztracené přijetí daru se doplní)
        const loadFriends = async (b) => {
            const api = tradeApi();
            const tbox = trades;
            const ibox = inbox;
            if (!api) return;
            let terr = '';
            let ierr = '';
            const [data, cdata, idata] = await Promise.all([
                api.trades ? api.trades().catch((e) => { terr = (e && e.message) || 'Výměny se nepodařilo načíst.'; return null; }) : null,
                api.cardTrades ? api.cardTrades().catch((e) => { terr = terr || (e && e.message) || 'Výměny se nepodařilo načíst.'; return null; }) : null,
                api.inbox ? api.inbox().catch((e) => { ierr = (e && e.message) || 'Dárky se nepodařilo načíst.'; return null; }) : null
            ]);
            if (burza !== b || trades !== tbox || inbox !== ibox) return;
            let changed = false;
            if (data) { const r = Nest.reconcileTrades(load(), data, today(), now()); if (r.changed) { save(r.state); changed = true; } }
            if (cdata) { const r = Nest.reconcileCardTrades(load(), cdata, today(), now()); if (r.changed) { save(r.state); changed = true; } }
            if (idata) { const r = Nest.reconcileGifts(load(), idata, today(), now()); if (r.changed) { save(r.state); changed = true; } }
            if (changed) render();
            tbox.data = data || (cdata ? { in: [], out: [], acc: [], today: 0, open: 0, limit: Nest.TRADE_DAY_MAX } : null);
            tbox.cdata = cdata;
            tbox.error = data || cdata ? '' : (terr || 'Výměny se nepodařilo načíst.');
            ibox.data = idata;
            ibox.error = idata ? '' : (ierr || 'Dárky se nepodařilo načíst.');
            if (burzaMain()) drawBurza();
        };
        // Co čeká: přehozené dražby (Moje), nabídky výměn pro mě, dárky na cestě ke mně a nepřijaté k vrácení (Kamarádi)
        const burzaCounts = () => ({
            mine: market && market.mine ? (market.mine.bids || []).filter(row => !row.leading).length : 0,
            trades: trades ? allTradeItems(trades).filter(item => item.kind === 'in').length : 0,
            gifts: inbox ? inboxItems(inbox.data).length : 0
        });
        const drawBurza = () => {
            const b = burza;
            if (!b || !market || !trades || !inbox) return;
            // Kroky uvnitř okna mají přednost před záložkami
            if (market.buy) { drawMarketBuy(); return; }
            if (market.bid) { drawMarketBid(); return; }
            if (trades.pick) { if (trades.pick.type === 'card') drawCardPick(); else drawTradePick(); return; }
            if (b.pick) { drawBurzaPick(); return; }
            const counts = burzaCounts();
            const part = b.tab === 'friends' ? (b.friends === 'gifts' ? giftsPart() : tradesPart())
                : b.tab === 'hist' && b.hist === 'friends' ? friendHistPart() : marketPart(b.tab);
            const row = b.tab === 'friends' ? BurzaUi.subHtml('friends', b.friends, counts) : b.tab === 'hist' ? BurzaUi.subHtml('hist', b.hist) : (part.row || '');
            burzaDialog('Burza', BurzaUi.frameHtml({ tab: b.tab, row, body: part.body, foot: part.foot || '', actions: part.actions || '', counts: { mine: counts.mine, friends: counts.trades + counts.gifts } }), onBurza);
        };
        // Historie › Kamarádi: dárky a výměny za posledních 60 dní ze stažených dat (nest-burza-ui.js friendHistory)
        const friendHistPart = () => {
            const b = burza;
            const waiting = (!trades.data && !trades.error) || (!inbox.data && !inbox.error);
            const rows = BurzaUi.friendHistory(inbox.data, trades.data, trades.cdata);
            const pages = Math.max(1, Math.ceil(rows.length / HIST_PAGE));
            b.fpage = Math.min(b.fpage, pages - 1);
            const line = (entry) => {
                const card = entry.type === 'karta';
                const view = card ? Nest.cardTradeView(entry.payload) : Nest.giftView(entry.payload);
                const pic = !view ? '' : card ? cardThumb(view, 'h-10 w-7') : thumb(view.c, 'h-10 w-10 shrink-0');
                return BurzaUi.friendRowHtml(entry, pic, !view ? '' : card ? `${view.title}: ${styleNameOf(view.s)}` : view.title);
            };
            const body = waiting && !rows.length ? loading('Načítám historii')
                : trades.error && inbox.error && !rows.length ? giftNote(inbox.error, 'data-friend-error')
                    : !rows.length ? BurzaUi.emptyHtml('hist', 'S kamarády zatím nic neproběhlo. Dárky a výměny se objeví tady.', 'data-friend-empty')
                        : `<div data-friend-list class="flex flex-col gap-1">${rows.slice(b.fpage * HIST_PAGE, (b.fpage + 1) * HIST_PAGE).map(line).join('')}</div>${pager(b.fpage, pages, 'data-friend-page')}`;
            return { body: `<div data-friend-hist-list class="flex flex-col gap-1.5">${body}</div>`, foot: `<p data-friend-foot class="hn-ink-2 shrink-0 px-1 text-[11.5px] font-semibold leading-snug">Dárky a výměny s přáteli za posledních 60 dní.</p>` };
        };
        // Výběr tvora či karty, se kterým začne dar nebo výměna (Kamarádi › Darovat kamarádovi, Nabídnout tvora, Nabídnout kartu)
        const drawBurzaPick = () => {
            const p = burza.pick;
            const state = load();
            const card = p.kind === 'card';
            const list = card ? Nest.cardTradeable(state, today(), 'trade') : Nest.tradeable(state, today()).map(id => ({ id, c: state.c[id] }));
            const pages = Math.max(1, Math.ceil(list.length / TRADE_PAGE));
            p.page = Math.min(p.page, pages - 1);
            const part = list.slice(p.page * TRADE_PAGE, (p.page + 1) * TRADE_PAGE);
            const title = card ? 'Kterou kartu nabídneš?' : p.kind === 'gift' ? 'Co daruješ?' : 'Co nabídneš?';
            const text = card ? 'Kartu ze sbírky nebo kartu tvora. Tvor si vždycky nechá aspoň jednu.' : `Vejce ze skladu nebo dospělého tvora ze Sovího lesa. Pak vybereš, kdo ${p.kind === 'gift' ? 'dárek dostane' : 'dostane nabídku'}.`;
            const empty = card ? 'Teď nemáš kartu, kterou jde vyměnit. Tvor si musí nechat aspoň jednu kartu.' : `Teď nemáš nic, co jde ${p.kind === 'gift' ? 'darovat' : 'vyměnit'}: žádné vejce ve skladu ani dospělého tvora v lese.`;
            burzaDialog(title, `<div data-burza-pick="${p.kind}" class="flex flex-col gap-2">
                <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(text)}</p>
                ${list.length ? `${card ? cardGrid(part, 'data-burza-take') : pickGrid(part, 'data-burza-take')}${pager(p.page, pages, 'data-burza-page')}` : giftNote(empty, 'data-burza-empty')}
                <button type="button" data-burza-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>
            </div>`, onBurza);
        };
        const onBurzaPick = (event) => {
            const b = burza;
            const p = b.pick;
            const target = event.target;
            if (target.closest('[data-burza-back]')) { b.pick = null; drawBurza(); return; }
            const page = target.closest('[data-burza-page]');
            if (page && !page.disabled) { p.page = Math.max(0, Number(page.dataset.burzaPage) || 0); drawBurza(); return; }
            const take = target.closest('[data-burza-take]');
            if (!take) return;
            const id = take.dataset.burzaTake;
            if (p.kind === 'card') { openCardTrade({ ref: id, back: 'burza' }); return; }
            const can = p.kind === 'gift' ? Nest.canGift(load(), id, today()) : Nest.canTrade(load(), id, today());
            if (!can.ok) { deps.showToast(can.reason); return; }
            if (p.kind === 'gift') openGift(id, { burza: true }); else openTrade(id, { burza: true });
        };
        // Přepnutí záložky: Nabídky a Historie › Burza se načtou znovu (čerstvé), ostatní se jen překreslí
        const burzaTab = (id) => {
            const b = burza;
            if (!BurzaUi.TAB_IDS.includes(id) || id === b.tab) return;
            b.tab = id;
            market.page = 0;
            if (id === 'buy' && !market.down) { market.error = ''; loadMarketList(market); return; }
            if (id === 'hist' && b.hist === 'market') { loadHistory(market); return; }
            drawBurza();
        };
        const burzaSub = (id) => {
            const b = burza;
            if (b.tab === 'friends') { const sub = BurzaUi.subOf('friends', id); if (sub !== b.friends) { b.friends = sub; drawBurza(); } return; }
            if (b.tab !== 'hist') return;
            const sub = BurzaUi.subOf('hist', id);
            if (sub === b.hist) return;
            b.hist = sub; b.fpage = 0; market.page = 0;
            if (sub === 'market') loadHistory(market); else drawBurza();
        };
        const onBurza = (event) => {
            const b = burza;
            if (!b || !market || !trades || !inbox) return;
            const target = event.target;
            if (market.buy || market.bid) { onMarket(event); return; }
            if (trades.pick) { onTrades(event); return; }
            if (b.pick) { onBurzaPick(event); return; }
            const tab = target.closest('[data-burza-tab]');
            if (tab) { burzaTab(tab.dataset.burzaTab); return; }
            const sub = target.closest('[data-burza-sub]');
            if (sub) { burzaSub(sub.dataset.burzaSub); return; }
            const start = target.closest('[data-burza-start]');
            if (start && !start.disabled) { b.pick = { kind: start.dataset.burzaStart, page: 0 }; drawBurza(); return; }
            if (b.tab === 'friends') { if (b.friends === 'gifts') onInbox(event); else onTrades(event); return; }
            if (b.tab === 'hist' && b.hist === 'friends') {
                const page = target.closest('[data-friend-page]');
                if (page && !page.disabled) { b.fpage = Math.max(0, Number(page.dataset.friendPage) || 0); drawBurza(); }
                return;
            }
            onMarket(event);
        };
        const loadMarketList = async (box) => {
            const api = tradeApi();
            if (!api) return;
            box.list = null;
            if (burzaMain()) drawBurza();
            let list = null;
            try { list = await api.marketList({ cls: box.cls, page: box.page }); } catch (e) { box.error = (e && e.message) || 'Nabídky se nepodařilo načíst.'; }
            if (market !== box) return;
            box.list = list || { rows: [], total: 0 };
            if (burzaMain()) drawBurza();
        };
        const loadHistory = async (box) => {
            const api = tradeApi();
            if (!api) return;
            box.hist = null;
            if (burzaMain()) drawBurza();
            let hist = null;
            if (api.marketHistory) { try { hist = await api.marketHistory(box.page); } catch (e) { hist = null; } }
            if (market !== box) return;
            // Bez serveru: co je o burze v Hnízdě
            if (!hist) { const rows = Nest.marketHistoryLocal(load()); hist = { rows: rows.slice(box.page * 4, box.page * 4 + 4).map(r => ({ ...r, at: r.d, payload: null })), total: rows.length, size: 4, local: true }; }
            box.hist = hist;
            if (burzaMain()) drawBurza();
        };
        const marketRows = (box) => (box.list ? box.list.rows : []).map(row => ({ row, view: rowView(row) })).filter(item => item.view && Nest.cleanPrice(item.row.price));
        // Moje: moje živé nabídky (tvor z vlastní vzpomínky i se jménem, jinak z kopie na serveru) a dražby, do kterých jsem přihodil
        const myRows = (box) => {
            const state = load();
            const own = (box.mine ? box.mine.mine : []).filter(row => row.status === 'open').map(row => {
                if (row.kind === 'karta') return { row, view: rowView(row) };
                const c = state.c[row.creature] || ((rowView(row) || {}).c);
                return { row, view: c ? { c, title: giftWhat(c), cls: Nest.marketClass(c) } : null };
            });
            const bids = (box.mine && box.mine.bids ? box.mine.bids : []).map(row => ({ row, view: rowView(row), bid: true }));
            return [...own, ...bids].filter(item => item.view);
        };
        // Nabídky, Moje a Historie › Burza: { row (filtr), body, foot, actions }
        const marketPart = (which) => {
            const box = market;
            const state = load();
            const foot = (text) => `<p data-market-foot class="hn-ink-2 shrink-0 px-1 text-[11.5px] font-semibold leading-snug">${esc(text)}</p>`;
            const head = (view, sub, mode) => `<div class="flex items-center gap-2.5"><span class="relative flex shrink-0">${viewThumb(view, 'h-12 w-12 shrink-0')}${BurzaUi.modeIconHtml(mode)}</span><span class="min-w-0 flex-1"><span class="flex flex-wrap items-center gap-x-1.5"><span class="hn-ink wrap-anywhere text-[14px] font-black leading-tight">${esc(viewName(view))}</span>${viewChip(view)}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc(sub)}</span></span></div>`;
            if (which === 'buy') {
                const chips = `<div role="group" aria-label="Vzácnost" class="flex shrink-0 gap-0.5">${CLS_SHORT.map(([id, label, full]) => `<button type="button" data-market-filter="${id}" aria-pressed="${box.cls === id}" aria-label="${esc(full)}" class="${box.cls === id ? 'hn-tab-on' : 'hn-tab hn-burza-chip'} min-h-[2.25rem] min-w-0 flex-1 rounded-xl px-0.5 text-[10.5px] font-black leading-tight">${label}</button>`).join('')}</div>`;
                const items = marketRows(box);
                const pages = Math.max(1, Math.ceil(((box.list && box.list.total) || 0) / MARKET_PAGE));
                const card = ({ row, view }) => `<div data-market-item="${esc(row.id)}" data-market-mode="${row.mode}" class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
                    ${head(view, row.mode === 'auction' ? `Prodává: ${row.seller}. ${auctionText(row)}` : `Prodává: ${row.seller}`, row.mode)}
                    <div class="hn-burza-price flex items-center gap-2 rounded-xl py-1 pl-2 pr-1"><span class="hn-ink-2 shrink-0 text-[10.5px] font-black leading-tight">${row.mode === 'auction' ? 'Příhoz od' : 'Cena'}</span><div class="min-w-0 flex-1">${priceChips(row.mode === 'auction' ? { ...(Nest.cleanPrice(row.price) || {}), f: Nest.minBid(row) } : Nest.cleanPrice(row.price))}</div>${row.mode === 'auction'
                        ? `<button type="button" data-market-bid="${esc(row.id)}" ${box.busy || row.leading ? 'disabled' : ''} class="${BTN} !min-h-[2.5rem] shrink-0"><i data-lucide="${row.leading ? 'crown' : 'hammer'}" class="h-4 w-4"></i>${row.leading ? 'Vedeš' : 'Přihodit'}</button>`
                        : `<button type="button" data-market-take="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN} !min-h-[2.5rem] shrink-0"><i data-lucide="check" class="h-4 w-4"></i>Koupit</button>`}</div>
                </div>`;
                const body = box.error ? giftNote(box.error, 'data-market-error') : box.list === null ? loading('Načítám nabídky')
                    : !items.length ? BurzaUi.emptyHtml('buy', box.cls ? 'Tady teď nikdo nic neprodává.' : 'Na burze teď nikdo nic neprodává. Zkus to později.', 'data-market-empty')
                        : `<div data-market-list class="flex flex-col gap-1.5">${items.map(card).join('')}</div>${pager(box.page, pages, 'data-market-page')}`;
                const held = Nest.heldFeathers(state);
                return { row: chips, body: `<div data-market="buy" class="flex flex-col gap-1.5">${body}</div>`, foot: held ? foot(`V příhozech máš ${feathersText(held)}.`) : '' };
            }
            if (which === 'mine') {
                const items = myRows(box);
                const pages = Math.max(1, Math.ceil(items.length / MARKET_PAGE));
                box.page = Math.min(box.page, pages - 1);
                const card = ({ row, view, bid }) => {
                    const busy = box.busy === row.id;
                    if (bid) {
                        return `<div data-market-item="${esc(row.id)}" data-market-bidrow="${row.leading ? 'lead' : 'out'}" class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
                            ${head(view, `${row.leading ? 'Vedeš' : 'Někdo tě přehodil'}. ${auctionText(row)}`, 'auction')}
                            ${row.leading ? '' : `<button type="button" data-market-bid="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN} !min-h-[2.5rem]"><i data-lucide="hammer" class="h-4 w-4"></i>Přihodit</button>`}
                        </div>`;
                    }
                    const locked = row.mode === 'auction' && row.bids > 0;
                    const sub = row.mode === 'auction' ? `Dražba. ${auctionText(row)}` : `Na burze do ${shortDate(Nest.addDays(String(row.created_at).slice(0, 10), Nest.MARKET_EXPIRE_DAYS))}`;
                    return `<div data-market-item="${esc(row.id)}" data-market-mine class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
                    ${head(view, sub, row.mode)}
                    ${locked ? `<p data-market-locked class="hn-ink-2 px-1 text-[11.5px] font-semibold leading-snug">Dražba s příhozem doběhne do konce.</p>`
                        : `<button type="button" data-market-cancel="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN_SOFT} !min-h-[2.5rem]"><i data-lucide="${busy ? 'loader' : 'undo-2'}" class="h-4 w-4${busy ? ' motion-safe:animate-spin' : ''}"></i>Stáhnout z burzy</button>`}
                </div>`;
                };
                const body = box.error ? giftNote(box.error, 'data-market-error') : box.mine === null ? loading('Načítám tvoje nabídky')
                    : !items.length ? BurzaUi.emptyHtml('mine', 'Na burze teď nic nemáš. Vystavit jde každého tvora i kartu.', 'data-market-empty')
                        : `<div data-market-list class="flex flex-col gap-1.5">${items.slice(box.page * MARKET_PAGE, (box.page + 1) * MARKET_PAGE).map(card).join('')}</div>${pager(box.page, pages, 'data-market-page')}`;
                const m = box.mine;
                return {
                    body: `<div data-market="mine" class="flex flex-col gap-1.5">${body}</div>`,
                    foot: m ? foot(`Dnes vystaveno ${Math.min(m.today, Nest.MARKET_DAY_MAX)} z ${Nest.MARKET_DAY_MAX}, najednou nejvýš ${Nest.MARKET_OPEN_MAX}.`) : '',
                    actions: `<button type="button" data-market-new ${box.mine === null || box.error ? 'disabled' : ''} class="${BTN} shrink-0">${img(BurzaUi.IMG.fixed, 'h-6 w-6 shrink-0 object-contain')}Vystavit tvora nebo kartu</button>`
                };
            }
            const h = box.hist;
            const pages = h ? Math.max(1, Math.ceil(h.total / (h.size || 4))) : 1;
            const line = (r) => {
                const view = r.payload ? rowView(r) : null;
                const price = r.role === 'lost' ? { f: r.my_bid } : (Nest.cleanPrice(r.price) || {});
                const who = r.who ? (r.role === 'sold' ? `, kupující: ${r.who}` : ['bought', 'won'].includes(r.role) ? `, prodávající: ${r.who}` : '') : '';
                return `<div data-market-hist="${r.role}" class="hn-panel flex items-center gap-2.5 rounded-2xl p-2">${view ? BurzaUi.stampHtml(viewThumb(view, 'h-10 w-10 shrink-0'), ['sold', 'bought', 'won'].includes(r.role)) : ''}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[13px] font-black leading-tight">${esc(ROLE_LABEL[r.role])}${view ? `: ${esc(viewName(view))}` : ''}</span><span class="hn-ink-2 block wrap-anywhere text-[11px] font-semibold leading-snug">${esc(r.at ? (String(r.at).length > 10 ? whenText(r.at) : shortDate(r.at)) : '')}${esc(who)}</span></span>${price.f || price.i ? `<span class="shrink-0">${priceChips(price, 'data-market-hist-price')}</span>` : ''}</div>`;
            };
            const body = !h ? loading('Načítám historii') : !h.rows.length ? BurzaUi.emptyHtml('hist', 'Na burze zatím nic neproběhlo.', 'data-market-empty')
                : `<div data-market-list class="flex flex-col gap-1">${h.rows.map(line).join('')}</div>${pager(box.page, pages, 'data-market-page')}`;
            return { body: `<div data-market="hist" class="flex flex-col gap-1.5">${body}</div>`, foot: h && h.local ? foot('Bez spojení se serverem: jen to, co je v Hnízdě.') : '' };
        };
        const arriveText = (view) => (view.card ? 'Karta přijde do Sbírky karet.' : view.kind === 'egg' ? 'Vejce přijde do skladu.' : view.kind === 'mlady' ? 'Mladý tvor přijde do volného hnízda a péče pokračuje.' : 'Tvor přiletí do Sovího lesa.');
        // Koupě: potvrzení s cenou a tím, co hráči zůstane (nebo proč to nejde)
        const drawMarketBuy = () => {
            const box = market;
            const b = box.buy;
            const view = rowView(b.row);
            const price = Nest.cleanPrice(b.row.price);
            const state = load();
            const can = Nest.canBuy(state, b.row, today());
            const bal = Nest.balance(state);
            const missing = [can.missing.f ? feathersText(can.missing.f) : '', ...Object.entries(can.missing.i).map(([id, n]) => `${goodName(id)} ${n}×`)].filter(Boolean).join(', ');
            const note = can.ok ? '' : missing ? `Na tohle zatím nemáš. Chybí: ${missing}.` : can.reason;
            const left = can.ok ? `Zbude ti ${feathersText(bal.feathers - (price.f || 0))}.` : '';
            burzaDialog('Koupit?', `<div data-market data-market-buy="${esc(b.row.id)}" class="flex flex-col gap-2">
                <div class="flex items-center gap-3">${viewThumb(view, 'h-16 w-16 shrink-0')}<span class="min-w-0 flex-1"><span class="flex flex-wrap items-center gap-x-1.5"><b class="hn-ink wrap-anywhere text-[15px] font-black leading-tight">${esc(viewName(view))}</b>${viewChip(view)}</span><span class="hn-ink-2 block text-[12px] font-semibold leading-snug">Prodává: ${esc(b.row.seller)}</span></span></div>
                <div class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-2"><p class="hn-ink-2 text-[11.5px] font-black">Zaplatíš</p>${priceChips(price)}${left ? `<p data-market-left class="hn-ink-2 text-[11.5px] font-semibold leading-snug">${esc(left)}</p>` : ''}</div>
                <p class="hn-ink-2 text-[12px] font-semibold leading-snug">${esc(arriveText(view))}${view.card ? '' : ` Dál prodat, darovat nebo vyměnit půjde po ${Nest.GIFT_REGIFT_DAYS} dnech.`}</p>
                ${note ? giftNote(note, 'data-market-short role="alert"') : ''}
                ${b.error ? giftNote(b.error, 'data-market-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-market-back data-x-back class="${BTN_SOFT}">Zpět</button><button type="button" data-market-yes ${can.ok && !b.busy ? '' : 'disabled'} class="${BTN}"><i data-lucide="${b.busy ? 'loader' : 'check'}" class="h-4 w-4${b.busy ? ' motion-safe:animate-spin' : ''}"></i>${b.busy ? 'Kupuji' : 'Koupit'}</button></div>
            </div>`, onMarket);
        };
        const gotText = (got) => {
            if (got.card) return 'Karta je ve Sbírce karet';
            const c = got.state.c[got.id];
            return !c ? 'Je to v Hnízdě' : !c.hatched ? 'Nové vejce je ve skladu' : c.w === 'forest' ? 'Nový tvor je v Sovím lese' : c.w === 'wait' ? 'Mladý tvor čeká u babičky na volné hnízdo' : 'Mladý tvor je v hnízdě';
        };
        const buyMarket = async () => {
            const box = market;
            const api = tradeApi();
            const b = box && box.buy;
            if (!b || b.busy || !api) return;
            if (!Nest.canBuy(load(), b.row, today()).ok) { drawMarketBuy(); return; }
            b.busy = true; b.error = '';
            drawMarketBuy();
            try {
                const res = await api.marketBuy(b.row.id);
                // Server koupi zapsal: teprve teď se zaplatí (pod id nabídky) a tvor či karta přijde
                const got = Nest.marketBuy(load(), { ...b.row, ...res, price: (res && res.price) || b.row.price, payload: (res && res.payload) || b.row.payload, seller: (res && res.seller) || b.row.seller }, today(), now());
                if (!got.ok) throw new Error(got.reason);
                save(got.state);
                deps.showToast(`Koupeno! ${gotText(got)}`);
                render();
                if (box.mine) box.mine.buys += 1;
                box.buy = null;
                if (market === box && burzaOn()) { drawBurza(); await loadMarketList(box); }
                return;
            } catch (e) {
                b.busy = false;
                b.error = (e && e.message) || 'Koupit se nepodařilo. Zkus to znovu.';
            }
            if (market === box && burzaOn()) drawBurza();
        };
        // Příhoz: nejmenší možný, nebo víc (+10, +100, +1000, zapsané číslo); peříčka se zablokují, dokud hráč vede
        const amountOf = (sel, fallback) => {
            const input = typeof document !== 'undefined' && document.querySelector(`#dialog-overlay ${sel}`);
            const n = input ? Math.floor(Number(input.value)) : NaN;
            return Number.isFinite(n) && n >= 0 ? Math.min(n, Nest.MARKET_F_MAX) : fallback;
        };
        const drawMarketBid = () => {
            const box = market;
            const b = box.bid;
            const view = rowView(b.row);
            const state = load();
            const can = Nest.canBid(state, b.row, b.amount, now());
            const bal = Nest.balance(state);
            burzaDialog('Přihodit', `<div data-market data-market-bidbox="${esc(b.row.id)}" class="flex flex-col gap-2">
                <div class="flex items-center gap-3">${viewThumb(view, 'h-14 w-14 shrink-0')}<span class="min-w-0 flex-1"><span class="flex flex-wrap items-center gap-x-1.5"><b class="hn-ink wrap-anywhere text-[15px] font-black leading-tight">${esc(viewName(view))}</b>${viewChip(view)}</span><span class="hn-ink-2 block text-[12px] font-semibold leading-snug">${esc(auctionText(b.row))}</span></span></div>
                <div class="hn-panel flex flex-col gap-1.5 rounded-2xl px-2 py-2">
                    <label class="hn-ink flex items-center justify-center gap-1.5 text-[15px] font-black">${feather('h-6 w-6')}<input type="number" inputmode="numeric" min="${can.min}" max="${Nest.MARKET_F_MAX}" step="1" data-mkt-amount data-market-amount value="${b.amount}" aria-label="Příhoz v peříčkách" class="hn-soft hn-ink w-32 rounded-xl px-2 py-1 text-center tabular-nums"></label>
                    <div class="grid grid-cols-4 gap-1">${[['min', 'Nejméně'], ['10', '+10'], ['100', '+100'], ['1000', '+1000']].map(([v, label]) => `<button type="button" data-market-add="${v}" class="hn-tab min-h-[2.25rem] rounded-xl px-0.5 text-[11.5px] font-black">${label}</button>`).join('')}</div>
                    ${Nest.cleanPrice(b.row.price) && Nest.cleanPrice(b.row.price).i ? `<p class="hn-ink-2 text-[11px] font-semibold leading-snug">K tomu věci z vyvolávací ceny: ${esc(priceText({ i: Nest.cleanPrice(b.row.price).i }))}.</p>` : ''}
                </div>
                <p class="hn-ink-2 text-[11.5px] font-semibold leading-snug">Příhoz aspoň ${can.min}. Máš ${feathersText(bal.feathers)}. Dokud vedeš, jsou peříčka blokovaná. Když tě někdo přehodí, hned se vrátí. ${esc(arriveText(view))}</p>
                ${!can.ok && b.touched ? giftNote(can.reason, 'data-market-short role="alert"') : ''}
                ${b.error ? giftNote(b.error, 'data-market-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-market-back data-x-back class="${BTN_SOFT}">Zpět</button><button type="button" data-market-bidyes ${b.busy ? 'disabled' : ''} class="${BTN}"><i data-lucide="${b.busy ? 'loader' : 'hammer'}" class="h-4 w-4${b.busy ? ' motion-safe:animate-spin' : ''}"></i>${b.busy ? 'Posílám' : 'Přihodit'}</button></div>
            </div>`, onMarket);
        };
        const bidMarket = async () => {
            const box = market;
            const api = tradeApi();
            const b = box && box.bid;
            if (!b || b.busy || !api || !api.marketBid) return;
            b.amount = amountOf('[data-market-amount]', b.amount);
            b.touched = true;
            const can = Nest.canBid(load(), b.row, b.amount, now());
            if (!can.ok) { drawMarketBid(); return; }
            b.busy = true; b.error = '';
            drawMarketBid();
            try {
                const res = await api.marketBid(b.row.id, b.amount);
                save(Nest.bidHold(load(), { ...b.row, ...res }, b.amount, now()));
                deps.showToast('Přihozeno. Teď vedeš.');
                render();
                box.bid = null;
                if (box.mine) {
                    const row = { ...b.row, ...res, leading: true };
                    box.mine.bids = [row, ...(box.mine.bids || []).filter(r => r.id !== row.id)];
                }
                if (market !== box || !burzaOn()) return;
                drawBurza();
                if (burza && burza.tab === 'buy') await loadMarketList(box);
                return;
            } catch (e) {
                b.busy = false;
                b.error = (e && e.message) || 'Přihodit se nepodařilo. Zkus to znovu.';
            }
            if (market === box && burzaOn()) drawBurza();
        };
        const onMarket = async (event) => {
            const box = market;
            const api = tradeApi();
            if (!box || !api) return;
            const target = event.target;
            if (target.closest('[data-market-back]')) {
                if (box.buy) { if (!box.buy.busy) { box.buy = null; drawBurza(); } return; }
                if (box.bid) { if (!box.bid.busy) { box.bid = null; drawBurza(); } return; }
                return;
            }
            if (box.buy) { if (target.closest('[data-market-yes]')) buyMarket(); return; }
            if (box.bid) {
                const add = target.closest('[data-market-add]');
                if (add) {
                    const min = Nest.minBid(box.bid.row);
                    const cur = amountOf('[data-market-amount]', box.bid.amount);
                    box.bid.amount = add.dataset.marketAdd === 'min' ? min : Math.min(Nest.MARKET_F_MAX, Math.max(cur, min) + Number(add.dataset.marketAdd));
                    box.bid.error = '';
                    drawMarketBid();
                    return;
                }
                if (target.closest('[data-market-bidyes]')) bidMarket();
                return;
            }
            const filter = target.closest('[data-market-filter]');
            if (filter) { box.cls = filter.dataset.marketFilter; box.page = 0; box.error = ''; loadMarketList(box); return; }
            const page = target.closest('[data-market-page]');
            if (page && !page.disabled) { box.page = Math.max(0, Number(page.dataset.marketPage) || 0); if (burza.tab === 'buy') loadMarketList(box); else if (burza.tab === 'hist') loadHistory(box); else drawBurza(); return; }
            const take = target.closest('[data-market-take]');
            if (take && !take.disabled) {
                const item = marketRows(box).find(it => it.row.id === take.dataset.marketTake);
                if (item) { box.buy = { row: item.row, busy: false, error: '' }; drawMarketBuy(); }
                return;
            }
            const bid = target.closest('[data-market-bid]');
            if (bid && !bid.disabled) {
                const item = [...marketRows(box), ...myRows(box)].find(it => it.row.id === bid.dataset.marketBid);
                if (item) { box.bid = { row: item.row, amount: Nest.minBid(item.row), busy: false, error: '', touched: false }; drawMarketBid(); }
                return;
            }
            if (target.closest('[data-market-new]')) { const b = target.closest('[data-market-new]'); if (!b.disabled) openSell('', 'market'); return; }
            const cancel = target.closest('[data-market-cancel]');
            if (!cancel || cancel.disabled || box.busy || !box.mine) return;
            const mid = cancel.dataset.marketCancel;
            const row = box.mine.mine.find(r => r.id === mid);
            if (!row) return;
            box.busy = mid;
            drawBurza();
            try {
                const res = await api.marketCancel(mid);
                // Mezitím se prodala (server vrátil prodanou): srovná se cena a vzpomínka
                if (res && res.status === 'sold') syncMarket({ mine: [{ ...row, ...res }] });
                else {
                    const back = Nest.marketBack(load(), { ...row, ...(res || {}), status: 'cancelled' }, today(), now());
                    if (back.ok && back.state !== load()) save(back.state);
                    const c = row.kind === 'karta' ? null : load().c[row.creature];
                    deps.showToast(row.kind === 'karta' ? 'Nabídka je stažená. Karta je zpátky.' : c && c.w !== 'memory' ? `Nabídka je stažená. ${giftWhat(c)} je zpátky.` : 'Nabídka je stažená.');
                }
                render();
                box.mine.mine = box.mine.mine.filter(r => r.id !== mid);
            } catch (e) {
                deps.showToast((e && e.message) || 'Zkus to znovu.');
            }
            box.busy = '';
            if (market === box && burzaOn()) drawBurza();
        };
        // Vystavení: id = tvor (z profilu), nebo '' = výběr z Moje (tvorové a karty)
        const openSell = (id, from = 'profile') => {
            const api = tradeApi();
            if (!api || !api.marketOffer) return;
            prof = null;
            if (!api.signed()) { notSigned('Nabídnout na burze'); return; }
            sellFlow = { id, card: null, from, step: id ? 'price' : 'pick', pick: 'tvor', page: 0, price: null, fstep: Nest.MARKET_F_STEP, active: '', mode: 'fixed', days: 3, busy: false, sure: false, error: '' };
            if (id) startPrice();
            drawSell();
        };
        const cardSrcAttr = (src) => (src.sb ? `sb|${src.sb}` : `c|${src.c}|${src.s}`);
        const cardSrcOf = (value) => { const v = String(value || ''); if (v.startsWith('sb|')) return { sb: v.slice(3) }; const [, c, s] = v.split('|'); return { c, s }; };
        const sellInfo = (f, state) => {
            if (!f.card) { const c = state.c[f.id]; return c ? { thumbHtml: (cls) => thumb(c, cls), name: giftWhat(c), chip: clsChip(Nest.marketClass(c)), cls: Nest.marketClass(c), special: Nest.giftSpecial(c), c } : null; }
            const item = Nest.marketCardList(state).find(x => cardSrcAttr(x.src) === cardSrcAttr(f.card));
            if (!item) return null;
            const view = { card: { sp: item.sp, s: item.s, c: item.col }, tier: item.t, title: Nest.SPECIES[item.sp].short };
            return { thumbHtml: (cls) => viewThumb(view, cls), name: viewName(view), chip: viewChip(view), cls: 'karta', special: Nest.cardSpecial(item.s), card: true };
        };
        const startPrice = () => {
            const f = sellFlow;
            const state = load();
            const info = sellInfo(f, state);
            const c = info && info.c;
            f.price = { f: Math.min(Nest.MARKET_F_MAX, (SUGGEST[info ? info.cls : 'bezne'] || 40) + (c && c.hatched ? 60 : 0)), i: {} };
            f.active = '';
        };
        const sellBack = () => {
            const f = sellFlow;
            if (f.busy) return;
            f.error = ''; f.sure = false;
            if (f.step === 'confirm') { f.step = 'price'; drawSell(); return; }
            if (f.step === 'price' && f.from === 'market') { f.step = 'pick'; f.id = ''; f.card = null; drawSell(); return; }
            sellFlow = null;
            if (f.from === 'market') backToBurza('mine'); else openProfile(f.id);
        };
        const drawSell = () => {
            const f = sellFlow;
            const state = load();
            const inB = f.from === 'market';
            const back = `<button type="button" data-mkt-back${xb(inB)} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>`;
            if (f.step === 'pick') {
                const tabs = `<div role="tablist" aria-label="Co vystavit" class="hn-tabs grid shrink-0 grid-cols-2 gap-1 rounded-2xl p-1">${[['tvor', 'Tvorové'], ['karta', 'Karty']].map(([id, label]) => `<button type="button" role="tab" data-mkt-picktab="${id}" aria-selected="${f.pick === id}" class="min-h-[2.5rem] rounded-xl px-1 text-[13px] font-black ${f.pick === id ? 'hn-tab-on' : 'hn-tab'}">${label}</button>`).join('')}</div>`;
                let grid;
                let pages = 1;
                if (f.pick === 'tvor') {
                    const list = Nest.marketable(state, today()).map(id => ({ id, c: state.c[id] }));
                    pages = Math.max(1, Math.ceil(list.length / TRADE_PAGE));
                    f.page = Math.min(f.page, pages - 1);
                    grid = list.length ? pickGrid(list.slice(f.page * TRADE_PAGE, (f.page + 1) * TRADE_PAGE), 'data-mkt-pick') : giftNote('Teď nemáš žádného tvora, kterého jde prodat.', 'data-mkt-empty');
                } else {
                    const list = Nest.marketCardList(state);
                    pages = Math.max(1, Math.ceil(list.length / TRADE_PAGE));
                    f.page = Math.min(f.page, pages - 1);
                    const tile = (x) => { const view = { card: { sp: x.sp, s: x.s, c: x.col }, tier: x.t }; return `<button type="button" data-mkt-card="${esc(cardSrcAttr(x.src))}" class="hn-panel flex min-h-[3.5rem] min-w-0 items-center gap-2 rounded-2xl px-2 py-1 text-left">${viewThumb(view, 'h-11 w-11 shrink-0')}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[12px] font-black leading-tight">${esc(x.name || Nest.SPECIES[x.sp].short)}</span><span class="hn-ink-2 block text-[10.5px] font-black leading-tight">${esc(Nest.Cards.tierName(x.t))}${x.src.sb ? ', ze sbírky' : ''}</span></span></button>`; };
                    grid = list.length ? `<div data-trade-grid class="grid grid-cols-2 gap-1.5">${list.slice(f.page * TRADE_PAGE, (f.page + 1) * TRADE_PAGE).map(tile).join('')}</div>` : giftNote('Teď nemáš kartu, kterou jde prodat. Tvor si musí nechat aspoň jednu.', 'data-mkt-empty');
                }
                flowDialog(inB, 'Co vystavit?', `<div data-mkt="pick" class="flex flex-col gap-2">
                    ${tabs}
                    ${grid}${pager(f.page, pages, 'data-mkt-page')}
                    ${back}
                </div>`, onSell);
                return;
            }
            const info = sellInfo(f, state);
            if (!info) { sellFlow = null; deps.closeDialog(); return; }
            const p = f.price;
            const kinds = Object.keys(p.i).filter(id => p.i[id]);
            if (f.step === 'price') {
                const step = (attrs, icon, label, off) => `<button type="button" ${attrs} ${off ? 'disabled' : ''} aria-label="${label}" class="hn-disc flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="${icon}" class="h-5 w-5"></i></button>`;
                const tile = (id) => {
                    const n = p.i[id] || 0;
                    return `<button type="button" data-mkt-good="${esc(id)}" aria-pressed="${f.active === id}" aria-label="${esc(goodName(id))}${n ? `: ${n}` : ''}" class="${f.active === id ? 'hn-tab-on' : 'hn-panel'} relative flex h-11 min-w-0 items-center justify-center rounded-xl">${img(Nest.itemArt(id), 'h-8 w-8 object-contain')}${n ? `<span class="hn-chip absolute -right-0.5 -top-1 rounded-full px-1.5 text-[10.5px] font-black tabular-nums">${n}</span>` : ''}</button>`;
                };
                const g = f.active && Nest.MARKET_GOODS[f.active];
                const active = g ? `<div data-mkt-active="${esc(f.active)}" class="flex items-center gap-2">${step('data-mkt-step="-"', 'minus', 'Méně', !(p.i[f.active] || 0))}<span class="hn-ink flex min-w-0 flex-1 items-center justify-center gap-1.5 text-[13px] font-black">${img(Nest.itemArt(f.active), 'h-6 w-6 shrink-0 object-contain')}<span class="wrap-anywhere leading-tight">${esc(goodName(f.active))}</span><span class="tabular-nums">${p.i[f.active] || 0}×</span></span>${step('data-mkt-step="+"', 'plus', 'Víc', (p.i[f.active] || 0) >= g.max || (!(p.i[f.active]) && kinds.length >= Nest.MARKET_KINDS_MAX))}</div>`
                    : `<p class="hn-ink-2 flex min-h-[2.5rem] items-center justify-center text-center text-[11.5px] font-semibold leading-snug">Klepni na věc a přidej ji k ceně (nejvýš ${Nest.MARKET_KINDS_MAX} druhy).</p>`;
                flowDialog(inB, 'Za kolik?', `<div data-mkt="price" data-mkt-id="${esc(f.id || cardSrcAttr(f.card))}" class="flex flex-col gap-1.5">
                    <div class="flex items-center gap-2.5">${info.thumbHtml('h-10 w-10 shrink-0')}<span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[13.5px] font-black leading-tight">${esc(info.name)}</span>${info.chip}</div>
                    <div class="hn-panel flex flex-col gap-1 rounded-2xl px-2 py-1.5">
                        <div class="flex items-center gap-2">${step('data-mkt-f="-"', 'minus', 'Méně peříček', !p.f)}<label class="hn-ink flex min-w-0 flex-1 items-center justify-center gap-1.5 text-[15px] font-black">${feather('h-6 w-6 shrink-0')}<input type="number" inputmode="numeric" min="0" max="${Nest.MARKET_F_MAX}" step="1" data-mkt-amount data-mkt-feathers="${p.f}" value="${p.f}" aria-label="Peříčka" class="hn-soft hn-ink w-28 min-w-0 rounded-xl px-2 py-1 text-center tabular-nums"></label>${step('data-mkt-f="+"', 'plus', 'Víc peříček', p.f >= Nest.MARKET_F_MAX)}</div>
                        <div role="group" aria-label="Krok" class="grid grid-cols-3 gap-1">${Nest.MARKET_F_STEPS.map(n => `<button type="button" data-mkt-fstep="${n}" aria-pressed="${f.fstep === n}" class="${f.fstep === n ? 'hn-tab-on' : 'hn-tab'} min-h-[2rem] rounded-xl text-[11.5px] font-black">po ${n}</button>`).join('')}</div>
                    </div>
                    <div data-mkt-goods class="grid grid-cols-4 gap-1.5">${Nest.MARKET_GOOD_IDS.map(tile).join('')}</div>
                    ${active}
                    ${f.error ? giftNote(f.error, 'data-mkt-error role="alert"') : ''}
                    <div class="grid grid-cols-2 gap-2"><button type="button" data-mkt-back${xb(inB)} class="${BTN_SOFT}">Zpět</button><button type="button" data-mkt-next class="${BTN}">Dál<i data-lucide="chevron-right" class="h-4 w-4"></i></button></div>
                </div>`, onSell);
                return;
            }
            const special = info.special;
            const ready = !special || f.sure;
            const price = Nest.cleanPrice(p);
            const auction = f.mode === 'auction';
            const what = info.card ? 'Karta bude' : 'Bude';
            const modes = `<div role="group" aria-label="Způsob prodeje" class="hn-tabs grid grid-cols-2 gap-1 rounded-2xl p-1">${[['fixed', 'Pevná cena'], ['auction', 'Dražba']].map(([id, label]) => `<button type="button" data-mkt-mode="${id}" aria-pressed="${f.mode === id}" class="min-h-[2.25rem] rounded-xl text-[12.5px] font-black ${f.mode === id ? 'hn-tab-on' : 'hn-tab'}">${label}</button>`).join('')}</div>`;
            const days = auction ? `<div role="group" aria-label="Délka dražby" class="grid grid-cols-3 gap-1">${Nest.AUCTION_DAYS.map(n => `<button type="button" data-mkt-days="${n}" aria-pressed="${f.days === n}" class="${f.days === n ? 'hn-tab-on' : 'hn-tab'} min-h-[2rem] rounded-xl text-[11.5px] font-black">${plural(n, 'den', 'dny', 'dní')}</button>`).join('')}</div>` : '';
            const text = auction ? `${what} v dražbě ${plural(f.days, 'den', 'dny', 'dní')}. Vyhraje nejvyšší příhoz v peříčkách, věci z ceny k němu. Bez příhozu se vrátí.`
                : `${what} na burze pro všechny hráče, nejdéle ${Nest.MARKET_EXPIRE_DAYS} dní. Mezitím je v úschově, stáhnout jde v Burze v záložce Moje.`;
            flowDialog(inB, 'Vystavit?', `<div data-mkt="confirm" data-mkt-confirm="${esc(f.id || cardSrcAttr(f.card))}" data-mkt-special="${special}" class="flex flex-col gap-1.5">
                <div class="flex items-center gap-3">${info.thumbHtml('h-12 w-12 shrink-0')}<p class="hn-ink text-[12.5px] font-semibold leading-snug"><b>${esc(info.name)}</b>. ${esc(text)}</p></div>
                ${modes}${days}
                <div class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-1.5"><p class="hn-ink-2 text-[11.5px] font-black">${auction ? 'Vyvolávací cena' : 'Cena'}</p>${priceChips(price)}</div>
                ${special ? `<div data-mkt-warn class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-1.5"><p class="hn-ink-2 text-[12px] font-semibold leading-snug">${esc(info.card ? CARD_NOTE[special] : SPECIAL_NOTE[special])}</p>
                    <label class="hn-ink flex min-h-[2.5rem] items-center gap-2 text-[13px] font-black"><input type="checkbox" data-mkt-sure ${f.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Opravdu chci prodat</label></div>` : ''}
                ${f.error ? giftNote(f.error, 'data-mkt-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-mkt-back${xb(inB)} class="${BTN_SOFT}">Zpět</button><button type="button" data-mkt-yes ${ready && !f.busy ? '' : 'disabled'} class="${BTN}"><i data-lucide="${f.busy ? 'loader' : 'tag'}" class="h-4 w-4${f.busy ? ' motion-safe:animate-spin' : ''}"></i>${f.busy ? 'Posílám' : 'Vystavit'}</button></div>
            </div>`, onSell);
        };
        const sendSell = async () => {
            const f = sellFlow;
            const api = tradeApi();
            if (!f || f.busy || !api) return;
            const opts = { mode: f.mode, days: f.days };
            const offer = f.card ? Nest.prepareCardMarket(load(), f.card, today(), f.price, opts) : Nest.prepareMarket(load(), f.id, today(), f.price, opts);
            if (!offer.ok) { f.error = offer.reason; drawSell(); return; }
            f.busy = true; f.error = '';
            drawSell();
            try {
                const body = { key: offer.key, kind: offer.kind, price: offer.price, mode: offer.mode, days: offer.days };
                const row = await api.marketOffer(f.card ? { ...body, card: offer.card } : { ...body, creature: f.id, cls: offer.cls });
                // Server nabídku zapsal: teprve teď jde tvor či karta do úschovy (u ztracené odpovědi vrátí server původní nabídku)
                const r = f.card ? Nest.cardOut(load(), { card: offer.card, key: row.key || offer.key }, today())
                    : Nest.reconcileMarket(load(), { mine: [{ ...row, key: row.key || offer.key, creature: row.creature || f.id, status: row.status || 'open' }] }, today(), now());
                if (r.changed) save(r.state);
                const from = f.from;
                sellFlow = null;
                deps.showToast(offer.mode === 'auction' ? 'Dražba začala' : 'Nabídka je na burze');
                render();
                if (from === 'market') openBurza('mine'); else deps.closeDialog();
            } catch (e) {
                if (sellFlow !== f) return;
                f.busy = false;
                f.error = (e && e.message) || 'Vystavit se nepodařilo. Zkus to znovu.';
                if (marketShown('[data-mkt-confirm]')) drawSell();
            }
        };
        const onSell = (event) => {
            const f = sellFlow;
            if (!f) return;
            const target = event.target;
            if (target.closest('[data-mkt-back]')) { sellBack(); return; }
            const page = target.closest('[data-mkt-page]');
            if (page && !page.disabled) { f.page = Math.max(0, Number(page.dataset.mktPage) || 0); drawSell(); return; }
            const pickTab = target.closest('[data-mkt-picktab]');
            if (pickTab) { f.pick = pickTab.dataset.mktPicktab; f.page = 0; drawSell(); return; }
            const pick = target.closest('[data-mkt-pick]');
            if (pick) {
                const can = Nest.canMarket(load(), pick.dataset.mktPick, today());
                if (!can.ok) { deps.showToast(can.reason); return; }
                f.id = pick.dataset.mktPick; f.card = null; f.step = 'price'; startPrice(); drawSell(); return;
            }
            const cardPick = target.closest('[data-mkt-card]');
            if (cardPick) {
                const src = cardSrcOf(cardPick.dataset.mktCard);
                const can = Nest.canMarketCard(load(), src, today());
                if (!can.ok) { deps.showToast(can.reason); return; }
                f.card = src; f.id = ''; f.step = 'price'; startPrice(); drawSell(); return;
            }
            const p = f.price;
            if (f.step === 'price' && target.matches && target.matches('input')) return;
            if (f.step === 'price') p.f = amountOf('[data-mkt-amount]', p.f);
            const fs = target.closest('[data-mkt-fstep]');
            if (fs) { f.fstep = Number(fs.dataset.mktFstep) || Nest.MARKET_F_STEP; drawSell(); return; }
            const fb = target.closest('[data-mkt-f]');
            if (fb && !fb.disabled) { p.f = Math.max(0, Math.min(Nest.MARKET_F_MAX, p.f + (fb.dataset.mktF === '+' ? 1 : -1) * f.fstep)); f.error = ''; drawSell(); return; }
            const good = target.closest('[data-mkt-good]');
            if (good) {
                const id = good.dataset.mktGood;
                const kinds = Object.keys(p.i).filter(k => p.i[k]);
                f.active = id;
                if (!p.i[id] && kinds.length < Nest.MARKET_KINDS_MAX) p.i[id] = Nest.MARKET_GOODS[id].step;
                else if (!p.i[id]) f.error = `Nejvýš ${Nest.MARKET_KINDS_MAX} druhy věcí. Jinou nejdřív uber.`;
                drawSell();
                return;
            }
            const st = target.closest('[data-mkt-step]');
            if (st && !st.disabled && f.active) {
                const g = Nest.MARKET_GOODS[f.active];
                const n = Math.max(0, Math.min(g.max, (p.i[f.active] || 0) + (st.dataset.mktStep === '+' ? g.step : -g.step)));
                if (n) p.i[f.active] = n; else delete p.i[f.active];
                f.error = '';
                drawSell();
                return;
            }
            const next = target.closest('[data-mkt-next]');
            if (next) {
                if (!Nest.cleanPrice(p)) { f.error = 'Nastav cenu: peříčka nebo aspoň jednu věc.'; drawSell(); return; }
                const can = f.card ? Nest.canMarketCard(load(), f.card, today()) : Nest.canMarket(load(), f.id, today());
                if (!can.ok) { f.error = can.reason; drawSell(); return; }
                f.step = 'confirm'; f.sure = false; f.error = ''; drawSell();
                return;
            }
            const mode = target.closest('[data-mkt-mode]');
            if (mode) { f.mode = mode.dataset.mktMode === 'auction' ? 'auction' : 'fixed'; f.error = ''; drawSell(); return; }
            const days = target.closest('[data-mkt-days]');
            if (days) { f.days = Number(days.dataset.mktDays) || 3; drawSell(); return; }
            const sure = target.closest('[data-mkt-sure]');
            if (sure) { f.sure = sure.checked; const yes = sure.closest('[data-mkt-confirm]').querySelector('[data-mkt-yes]'); if (yes) yes.disabled = !f.sure || f.busy; return; }
            if (target.closest('[data-mkt-yes]')) sendSell();
        };
        const backToProfile = (id, tab = '') => () => openProfile(id, tab ? { tab } : {});
        const onProfile = async (event) => {
            if (!prof) return;
            const id = prof.id;
            const target = event.target;
            if (target.closest('[data-profile-rename]')) { openName(id, false, false, backToProfile(id)); return; }
            if (target.closest('[data-owl-learn]')) { openLearn(id); return; }
            const tab = target.closest('[data-profile-tab]');
            if (tab) {
                if (tab.getAttribute('aria-disabled') === 'true') { deps.showToast('Schopnosti má až vylíhnutý tvor.'); return; }
                prof.tab = tab.dataset.profileTab;
                prof.menu = false;
                keepTab(prof.tab);
                drawProfile();
                return;
            }
            const slot = target.closest('[data-profile-slot]');
            if (slot) { prof.pick = slot.dataset.profileSlot; prof.style = ''; prof.menu = false; drawProfile(); return; }
            const act = target.closest('[data-profile-act]');
            if (act) {
                const what = act.dataset.profileAct;
                if (what === 'more') { prof.menu = !prof.menu; drawProfile(); return; }
                prof.menu = false;
                if (what === 'pt' || what === 'gd') {
                    const st = load();
                    const on = what === 'pt' ? st.pt === id : st.gd === id;
                    const name = st.c[id].name || 'Tvor';
                    const result = Nest.setHelper(st, what, on ? '' : id, today(), now());
                    if (!result.ok) { deps.showToast(result.reason); return; }
                    save(result.state);
                    deps.showToast(on ? (what === 'pt' ? 'Parťákem je zase tvor v hnízdě.' : 'Hnízdo teď nikdo nehlídá.') : what === 'pt' ? `${name} je tvůj parťák v tréninku.` : `${name} je strážce hnízda.`);
                    drawProfile();
                    return;
                }
                if (what === 'perch') {
                    // Přestěhovat: okno se zavře a v lese se ukážou volné větve (sova, kterou hráč stěhuje, svítí)
                    prof = null;
                    deps.closeDialog();
                    forestMove = id;
                    forestPick = id;
                    const slots = Nest.forestSlots(load());
                    const at = Number(Object.keys(slots).find(key => slots[key] === id));
                    if (Number.isFinite(at)) forestPage = Math.floor(at / Nest.PERCHES);
                    if (view === 'forest') render(); else open('forest');
                    return;
                }
                if (what === 'forest') { confirmSend(id, backToProfile(id)); return; }
                if (what === 'nest') {
                    // Ze skladu do hnízda (s více prázdnými hnízdy výběr, kam); když je všude obsazeno, profil zůstane a řekne proč
                    const tryIt = Nest.moveToNest(load(), id, today(), now());
                    if (!tryIt.ok) { deps.showToast(tryIt.reason); return; }
                    prof = null;
                    deps.closeDialog();
                    choosePlace(id, 'sklad', (where) => putEgg(id, where));
                    return;
                }
                return;
            }
            const item = target.closest('[data-profile-menu]');
            if (item) {
                if (item.getAttribute('aria-disabled') === 'true') return;
                const what = item.dataset.profileMenu;
                prof.menu = false;
                if (what === 'bring') { prof = null; deps.closeDialog(); choosePlace(id, 'forest', (where) => bring(id, where)); return; }
                if (what === 'release') { confirmRelease(id); return; }
                if (what === 'sell') { confirmSell(id, backToProfile(id)); return; }
                if (what === 'market') { openSell(id); return; }
                if (what === 'gift') { openGift(id); return; }
                if (what === 'trade') { openTrade(id); return; }
                return;
            }
            const button = target.closest('[data-card-do]');
            if (button) {
                const act = button.dataset.cardDo;
                const panel = target.closest('[data-profile-panel]');
                const kind = panel ? panel.dataset.profilePick || '' : '';
                const ck = kind === 'd' ? '' : kind;
                if (act === 'phase-save') { savePhase(id); return; }
                if (act === 'odds') { openOdds(id, ck); return; }
                if (act === 'styles') { openStyles(id); return; }
                if (act === 'polish') { openPolish(id, '', ck); return; }
                if (!cardNow) return;
                const name = Profile.titleOf(load(), id, today());
                if (act === 'save') { Photo.download(cardNow); deps.showToast('Karta je uložená ve stažených souborech'); return; }
                const how = await Photo.share(cardNow, { title: `${name}: sběratelská karta`, text: 'Moje karta z Hnízda v Mudrlantovi' });
                if (how === 'downloaded') deps.showToast('Sdílení tu nejde, karta je uložená ve stažených souborech');
                else if (how === 'failed') deps.showToast('Kartu se nepodařilo uložit');
                return;
            }
            // Klepnutí jinam zavře nabídku Další
            if (prof.menu && !target.closest('[data-profile-more-menu]')) { prof.menu = false; drawProfile(); }
        };
        // Sběratelská karta vzpomínky: náhled (u nejvzácnějších stylů animovaný), stažení a sdílení statického PNG; u dospělého šance,
        // styly karty a leštění. style = ukázat v jiném stylu ze sbírky (album stylů)
        const openCard = (id, fromPhoto = false, wanted = '', kind = '') => {
            if (kind) { openExtraCard(id, kind); return; }
            const state = load();
            const data = Nest.cardData(state, id, today());
            if (!data || !Card) { deps.showToast('Kartu má jen vylíhnutý tvor.'); return; }
            if (cardNow) { try { URL.revokeObjectURL(cardNow.url); } catch (e) { /* nic */ } cardNow = null; }
            dropUrls();
            const view = Nest.cardView(state, id, today());
            const styleId = Card.styleOf(data, wanted);
            const style = Card.CARD_STYLES[styleId];
            const name = data.name;
            // Karta fáze (oddíl 30): mladý tvor si v každém věku může jednou uložit kartu
            const phase = view && !view.has ? Nest.phaseCardInfo(state, id) : null;
            const phaseRow = !phase || !phase.kind ? '' : phase.have
                ? `<button type="button" data-card-do="phase-open" data-phase-kind="${esc(phase.kind)}" class="${BTN_SOFT} w-full"><i data-lucide="layers" class="h-4 w-4"></i>Ukázat kartu: ${esc(phase.name)}</button>`
                // Od AUTO_PHASE_FROM se karta uloží sama těsně před dorostením (nest.js autoPhaseCard), tlačítko jen dřív
                : today() >= Nest.AUTO_PHASE_FROM ? `<p data-phase-help class="hn-ink-2 text-center text-[11.5px] font-semibold leading-snug">${esc(`Karta ${phase.name.toLowerCase()} se uloží sama těsně předtím, než doroste.`)}</p>`
                : `<div class="flex w-full flex-col gap-1"><button type="button" data-card-do="phase-save" ${phase.can ? '' : 'disabled'} class="${BTN} w-full"><i data-lucide="sparkles" class="h-4 w-4"></i>Uložit kartu: ${esc(phase.name)}</button>
                    <p data-phase-help class="hn-ink-2 text-center text-[11.5px] font-semibold leading-snug">${esc(phase.can ? 'V každém věku si můžeš uložit jednu kartu. Ukáže, jak teď vypadá.' : phase.reason)}</p></div>`;
            const overlay = dialog('Sběratelská karta', `
                <div data-nest-card="${esc(style.id)}" class="flex flex-col items-center gap-2">
                    <div data-card-box class="hn-panel relative flex aspect-[5/7] ${phaseRow ? 'h-[min(40vh,21rem)] short:h-[min(33vh,17rem)]' : 'h-[min(44vh,23rem)] short:h-[min(38vh,20rem)]'} items-center justify-center overflow-hidden hn-card-corners"><i data-lucide="loader" class="h-6 w-6 motion-safe:animate-spin"></i></div>
                    <p class="hn-ink-2 flex flex-wrap items-center justify-center gap-1.5 text-center text-[11.5px] font-bold leading-snug">${CardsUi.chip(style.rarity)}<span>${esc(style.name)} · č. ${esc(data.serial)}</span></p>
                    ${Nest.Cards.poseNote(data.pose, data.fem) ? `<p data-card-pose class="hn-ink text-center text-[12px] font-bold leading-snug">${esc(Nest.Cards.poseNote(data.pose, data.fem))}</p>` : ''}
                    <div class="grid w-full grid-cols-2 gap-2">
                        <button type="button" data-card-do="save" disabled class="${BTN_SOFT}"><i data-lucide="download" class="h-4 w-4"></i>Stáhnout</button>
                        <button type="button" data-card-do="share" disabled class="${BTN}"><i data-lucide="share-2" class="h-4 w-4"></i>Sdílet</button>
                    </div>
                    ${view && view.has ? `<div class="grid w-full grid-cols-3 gap-1.5">
                        <button type="button" data-card-do="odds" class="${BTN_SOFT} !px-1 !text-[12.5px]"><i data-lucide="dices" class="h-4 w-4"></i>Šance</button>
                        <button type="button" data-card-do="styles" class="${BTN_SOFT} !px-1 !text-[12.5px]"><i data-lucide="layers" class="h-4 w-4"></i>Styly ${view.owned.length}</button>
                        <button type="button" data-card-do="polish" class="${BTN_SOFT} !px-1 !text-[12.5px]"><i data-lucide="sparkles" class="h-4 w-4"></i>Vyleštit</button>
                    </div>` : `${phaseRow}<button type="button" data-card-do="odds" class="${BTN_SOFT} w-full"><i data-lucide="dices" class="h-4 w-4"></i>Karta padne v dospělosti: šance</button>`}
                </div>`, async (event) => {
                const button = event.target.closest('[data-card-do]');
                if (!button) return;
                const act = button.dataset.cardDo;
                if (act === 'phase-save') { savePhase(id); return; }
                if (act === 'phase-open') { openExtraCard(id, button.dataset.phaseKind); return; }
                if (act === 'odds') { openOdds(id); return; }
                if (act === 'styles') { openStyles(id); return; }
                if (act === 'polish') { openPolish(id); return; }
                if (!cardNow) return;
                if (act === 'save') { Photo.download(cardNow); deps.showToast('Karta je uložená ve stažených souborech'); return; }
                const how = await Photo.share(cardNow, { title: `${name}: sběratelská karta`, text: 'Moje karta z Hnízda v Mudrlantovi' });
                if (how === 'downloaded') deps.showToast('Sdílení tu nejde, karta je uložená ve stažených souborech');
                else if (how === 'failed') deps.showToast('Kartu se nepodařilo uložit');
            });
            const box = overlay && overlay.querySelector('[data-card-box]');
            // Kartou jde otáčet prstem (nest-tilt.js: rub, hrana, odlesk, dvojklepnutí zpět čelem)
            if (box && Tilt) Tilt.wrap(box, { calm: calm() });
            const failed = () => { const b = overlay && overlay.isConnected && overlay.querySelector('[data-card-box]'); if (b) b.innerHTML = '<p class="hn-ink-2 px-3 text-center text-[13px] font-bold">Kartu se nepodařilo vytvořit.</p>'; };
            // Statický PNG pro sdílení a stažení (u animovaných stylů zvlášť, náhled je bez pohyblivých prvků)
            const ready = (card) => { cardNow = card; if (overlay && overlay.isConnected) overlay.querySelectorAll('[data-card-do="save"], [data-card-do="share"]').forEach(el => { el.disabled = false; }); };
            if (style.live) previewInto(box, data, styleId, `Sběratelská karta: ${name}`).then(() => Card.prepare(data, { style: styleId })).then(ready, failed);
            else Card.prepare(data, { style: styleId }).then(card => { ready(card); const b = overlay && overlay.isConnected && overlay.querySelector('[data-card-box]'); if (b) b.innerHTML = `<img src="${esc(card.url)}" alt="${esc(`Sběratelská karta: ${name}`)}" data-card-preview data-style="${esc(card.style)}" class="h-full w-full object-contain">`; }, failed);
        };
        // Šance a pojistka (otevřeně, pro vzácnost tohoto tvora)
        const openOdds = (id, kind = '') => {
            const view = kind ? Nest.extraView(load(), id, kind) : Nest.cardView(load(), id, today());
            if (!view) return;
            dialog('Jakou kartu může dostat?', `${CardsUi.oddsHtml(view, kind)}<button type="button" data-odds-back class="${BTN_SOFT} mt-2 w-full"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět na kartu</button>`, (event) => { if (event.target.closest('[data-odds-back]')) showCard(id, kind); });
        };
        // ----- Oddíl 30: karta vejce a karty fází -----
        // Název karty navíc pro okna: „Karta vejce“, „Karta fáze Mládě“
        const extraTitle = (ev) => (ev.kind === 'e' ? 'Karta vejce' : `Karta fáze ${ev.phaseName}`);
        // Uložit kartu fáze a hned ji odhalit otočením
        const savePhase = (id) => {
            const result = Nest.savePhaseCard(load(), id, today());
            if (!result.ok) { deps.showToast(result.reason); return; }
            save(result.state);
            openReveal(id, { kind: result.kind });
        };
        // Okno karty vejce či fáze: náhled, stažení, sdílení a šance (styl karty se nemění ani neleští)
        const openExtraCard = (id, kind) => {
            const state = load();
            const data = Nest.cardData(state, id, today(), kind);
            const ev = Nest.extraView(state, id, kind);
            if (!data || !ev || !Card) { deps.showToast('Tahle karta tu není.'); return; }
            if (cardNow) { try { URL.revokeObjectURL(cardNow.url); } catch (e) { /* nic */ } cardNow = null; }
            dropUrls();
            const style = Card.CARD_STYLES[ev.style];
            const c = state.c[id];
            const who = kind === 'e' ? data.name : `${data.name}, ${ev.phaseName.toLowerCase()}`;
            const born = kind === 'e' && data.born ? `<p data-card-born class="hn-ink text-center text-[12px] font-bold leading-snug">${esc(`${data.born.fem ? 'Vylíhla' : 'Vylíhl'} se z něj ${data.born.name}. Karta zůstává jako památka.`)}</p>` : '';
            const overlay = dialog(extraTitle(ev), `
                <div data-nest-card="${esc(style.id)}" data-card-kind="${esc(kind)}" class="flex flex-col items-center gap-2">
                    <div data-card-box class="hn-panel relative flex aspect-[5/7] h-[min(48vh,24rem)] items-center justify-center overflow-hidden hn-card-corners short:h-[min(42vh,21rem)]"><i data-lucide="loader" class="h-6 w-6 motion-safe:animate-spin"></i></div>
                    <p class="hn-ink-2 flex flex-wrap items-center justify-center gap-1.5 text-center text-[11.5px] font-bold leading-snug">${CardsUi.chip(style.rarity)}<span>${esc(style.name)} · ${esc(who)}</span></p>
                    ${born}
                    <div class="grid w-full grid-cols-3 gap-1.5">
                        <button type="button" data-card-do="save" disabled class="${BTN_SOFT} !px-1 !text-[12.5px]"><i data-lucide="download" class="h-4 w-4"></i>Stáhnout</button>
                        <button type="button" data-card-do="share" disabled class="${BTN} !px-1 !text-[12.5px]"><i data-lucide="share-2" class="h-4 w-4"></i>Sdílet</button>
                        <button type="button" data-card-do="odds" class="${BTN_SOFT} !px-1 !text-[12.5px]"><i data-lucide="dices" class="h-4 w-4"></i>Šance</button>
                    </div>
                    <div class="grid w-full ${c && c.hatched && c.sp ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5">
                        <button type="button" data-card-do="polish" class="${BTN_SOFT}"><i data-lucide="sparkles" class="h-4 w-4"></i>Vyleštit</button>
                        ${c && c.hatched && c.sp ? `<button type="button" data-card-do="main" class="${BTN_SOFT}"><i data-lucide="layers" class="h-4 w-4"></i>Karta tvora</button>` : ''}
                    </div>
                </div>`, async (event) => {
                const button = event.target.closest('[data-card-do]');
                if (!button) return;
                const act = button.dataset.cardDo;
                if (act === 'odds') { openOdds(id, kind); return; }
                if (act === 'main') { showCard(id); return; }
                if (act === 'polish') { openPolish(id, '', kind); return; }
                if (!cardNow) return;
                if (act === 'save') { Photo.download(cardNow); deps.showToast('Karta je uložená ve stažených souborech'); return; }
                const how = await Photo.share(cardNow, { title: `${data.name}: sběratelská karta`, text: 'Moje karta z Hnízda v Mudrlantovi' });
                if (how === 'downloaded') deps.showToast('Sdílení tu nejde, karta je uložená ve stažených souborech');
                else if (how === 'failed') deps.showToast('Kartu se nepodařilo uložit');
            });
            const box = overlay && overlay.querySelector('[data-card-box]');
            // Kartou vejce či fáze jde otáčet prstem stejně jako kartou tvora (nest-tilt.js)
            if (box && Tilt) Tilt.wrap(box, { calm: calm() });
            const failed = () => { const b = overlay && overlay.isConnected && overlay.querySelector('[data-card-box]'); if (b) b.innerHTML = '<p class="hn-ink-2 px-3 text-center text-[13px] font-bold">Kartu se nepodařilo vytvořit.</p>'; };
            const ready = (card) => { cardNow = card; if (overlay && overlay.isConnected) overlay.querySelectorAll('[data-card-do="save"], [data-card-do="share"]').forEach(el => { el.disabled = false; }); };
            if (style.live) previewInto(box, data, style.id, `Sběratelská karta: ${data.name}`).then(() => Card.prepare(data, { style: style.id })).then(ready, failed);
            else Card.prepare(data, { style: style.id }).then(card => { ready(card); const b = overlay && overlay.isConnected && overlay.querySelector('[data-card-box]'); if (b) b.innerHTML = `<img src="${esc(card.url)}" alt="${esc(`Sběratelská karta: ${data.name}`)}" data-card-preview data-style="${esc(card.style)}" class="h-full w-full object-contain">`; }, failed);
        };
        // Styly karty: který styl karta nosí (nic se neztratí)
        const openStyles = (id) => {
            const view = Nest.cardView(load(), id, today());
            if (!view || !view.has) return;
            // Oddíl 33b: Vyměnit kartu (jen se zapnutými výměnami; tvor si nechá aspoň jednu kartu)
            const swap = tradeApi() && tradeApi().cardOffer ? `<button type="button" data-styles-trade ${view.owned.length > 1 ? '' : 'disabled'} class="${BTN_SOFT} w-full"><i data-lucide="repeat" class="h-4 w-4"></i>Vyměnit kartu${view.owned.length > 1 ? '' : ': poslední nejde'}</button>` : '';
            dialog('Styly karty', `${CardsUi.stylesHtml(view, Card.CARD_STYLES)}<div class="mt-2 grid ${swap ? 'grid-cols-2' : 'grid-cols-1'} gap-2">${swap}<button type="button" data-styles-back class="${BTN_SOFT} w-full"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět na kartu</button></div>`, (event) => {
                if (event.target.closest('[data-styles-back]')) { showCard(id); return; }
                const tr = event.target.closest('[data-styles-trade]');
                if (tr && !tr.disabled) { openCardTrade({ creature: id, back: 'styles' }); return; }
                const b = event.target.closest('[data-wear-style]');
                if (!b) return;
                const result = Nest.wearCard(load(), id, b.dataset.wearStyle, now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                showCard(id);
            });
        };
        // Leštění: tři styly o stupeň výš na výběr (náhledy karty v každém z nich), peříčka a úkol. kind = karta vejce (e) či fáze
        // (f1–f4): stejná pravidla, vlastní úkol a odpočet (6. 12. 2026); karta vejce se leští vaječnými styly
        let polishPick = '';
        const openPolish = (id, pick = '', kind = '') => {
            const state = load();
            const view = kind ? Nest.extraView(state, id, kind, today()) : Nest.cardView(state, id, today());
            const data = Nest.cardData(state, id, today(), kind);
            if (!view || (!kind && !view.has) || !data) return;
            polishPick = view.polish.options.includes(pick) ? pick : '';
            dropUrls();
            const dev = Boolean(deps.dev && deps.dev());
            const overlay = dialog('Vyleštit kartu', `${CardsUi.polishHtml(view, Card.CARD_STYLES, Nest.balance(state).feathers, polishPick, feather('h-4 w-4'), dev)}<button type="button" data-polish-back class="${BTN_SOFT} mt-2 w-full"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět na kartu</button>`, (event) => {
                if (event.target.closest('[data-polish-back]')) { showCard(id, kind); return; }
                const tile = event.target.closest('[data-polish-pick]');
                if (tile && !tile.disabled) {
                    polishPick = tile.dataset.polishPick;
                    overlay.querySelectorAll('[data-polish-pick]').forEach(el => el.setAttribute('aria-pressed', String(el === tile)));
                    const go = overlay.querySelector('[data-polish-do]'); if (go) go.disabled = !view.polish.can;
                    const devGo = overlay.querySelector('[data-polish-dev]'); if (devGo) devGo.disabled = false;
                    return;
                }
                // Vývojář: vyleštit hned bez peříček, úkolu a čekání (zkouška se zálohou, vrátí ji Vrátit můj postup)
                const devBtn = event.target.closest('[data-polish-dev]');
                if (devBtn && polishPick) {
                    if (deps.devBegin) deps.devBegin();
                    const before = load();
                    const result = kind ? Nest.polishExtra(before, id, kind, polishPick, today(), true) : Nest.devPolish(before, today(), id, polishPick, now());
                    if (!result.ok) { deps.showToast(result.reason); return; }
                    save(result.state);
                    openPolishFx(id, data, result.style, result.tier, kind);
                    return;
                }
                if (!event.target.closest('[data-polish-do]') || !polishPick) return;
                const result = kind ? Nest.polishExtra(load(), id, kind, polishPick, today()) : Nest.polishCard(load(), id, polishPick, today(), now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                openPolishFx(id, data, result.style, result.tier, kind);
            });
            // Náhledy postupně (jedno plátno po druhém), zmenšené na šířku dlaždice
            (async () => {
                for (const style of view.polish.options) {
                    const slot = overlay && overlay.isConnected && overlay.querySelector(`[data-polish-thumb="${style}"]`);
                    if (!slot) return;
                    const big = await Card.render(data, { style });
                    const small = document.createElement('canvas');
                    small.width = 216; small.height = 302;
                    small.getContext('2d').drawImage(big, 0, 0, 216, 302);
                    const url = await blobUrl(small);
                    if (slot.isConnected && url) slot.innerHTML = `<img src="${esc(url)}" alt="" class="h-full w-full object-contain" draggable="false">`;
                }
            })().catch(() => {});
        };
        // Animace leštění: stará karta (data = stav před leštěním) se zaleskne a přetočí na nový styl, záblesk v barvě vzácnosti
        // a jiskry; po animaci jméno stylu a Hotovo (zpět na kartu). Při „omezit pohyb“ se karty jen prolnou.
        const openPolishFx = (id, data, style, tier, kind = '') => {
            dropUrls();
            const overlay = dialog('Vyleštěno', CardsUi.polishFxHtml({ to: tier, style, styles: Card.CARD_STYLES }), (event) => {
                if (event.target.closest('[data-polish-done]')) showCard(id, kind);
            });
            const stage = overlay && overlay.querySelector('[data-polish-stage]');
            if (!stage) return;
            const oldStyle = Card.styleOf(data);
            const name = `Sběratelská karta: ${data.name}`;
            Promise.all([
                previewInto(stage.querySelector('[data-card-old]'), data, oldStyle, name),
                previewInto(stage.querySelector('[data-card-box]'), { ...data, card: style }, style, name)
            ]).catch(() => {}).then(() => {
                if (!stage.isConnected) return;
                const still = calm();
                const flip = () => {
                    if (!stage.isConnected) return;
                    stage.dataset.flipped = '1';
                    const box = stage.closest('[data-card-polishing]');
                    if (box) box.dataset.open = '1';
                    sound(Nest.Cards.tierIndex(tier) >= 5 ? 'nestPet' : 'nest');
                };
                if (still) { setTimeout(flip, 250); return; }
                setTimeout(() => { if (stage.isConnected) stage.dataset.shine = '1'; }, 250);
                setTimeout(flip, 1150);
            });
        };
        // Album stylů karet (jen objevené styly od nejvzácnějších, nest-binder.js): v kapse karta tvora v tom stylu, klepnutí ji vyjme
        const openCardAlbum = () => {
            const state = load();
            const album = Nest.cardAlbum(state);
            const styles = Card ? Card.CARD_STYLES : {};
            const overlay = dialog('Album stylů karet', CardsUi.albumHtml(album, styles, Nest.luxAlbum(state)), (event) => {
                // Oddíl 24: luxusní karta za 50 objevených stylů čeká na tvora
                if (event.target.closest('[data-card-album-lux="ready"]')) openLuxPick();
            });
            if (overlay && overlay.firstElementChild) overlay.firstElementChild.classList.add('hn-book-panel');
            const items = CardsUi.albumStyles(album, styles).map(x => {
                const c = x.id && state.c[x.id];
                const name = styles[x.style] ? styles[x.style].name : x.style;
                // Vaječný styl (oddíl 30) nese karta vejce, jiný styl může nést karta fáze: v kapse ta karta
                const has = c && (!x.ck || (c.ke && c.ke[x.ck]));
                // Styl jen ze Sbírky karet (oddíl 32): v kapse karta ze sbírky
                if (!has && x.sb && state.sb && state.sb[x.sb]) { const it = sbItem(state, x); return { ...it, label: `${name}, ${Nest.Cards.tierName(x.tier)}: ${it.label}`, attrs: { ...it.attrs, 'data-card-album-style': x.style } }; }
                const who = !c ? '' : c.hatched && c.sp ? c.name || Nest.SPECIES[c.sp].short : Nest.eggName(c.eg);
                return {
                    ...x, ck: has ? x.ck : '', back: has ? false : Nest.Cards.backOf(x.tier).cls, key: has ? binderKey(state, x.id, `${x.style}|${x.ck}`) : `rub|${x.style}`,
                    label: `${name}, ${Nest.Cards.tierName(x.tier)}${has ? `: ${who}` : ''}`,
                    attrs: { 'data-card-album-style': x.style, 'data-creature': has ? x.id : '', ...(has && x.ck ? { 'data-album-ck': x.ck } : {}) }
                };
            });
            mountBinder(overlay, 'styly', items, (item) => showCard(item.id, item.ck || '', item.style));
        };
        // Odhalení nové karty (dospělost, milník; nest-reveal.js): karta přiletí rubem, třese se a září v barvě vzácnosti, pak se sama
        // otočí (klepnutí urychlí); jiskry, od Vzácné paprsky, od Legendární dramatičtější otočení, u dvou nejvyšších déšť jisker
        // opts: title a intro z okna Dospělost (pak se karta zapíše jako viděná hned, okno ji ukázalo)
        // opts.demo = styl (vývojář): jen ukázka odhalení v tom stylu, nic se neukládá
        // opts.kind = karta vejce (e) či fáze (f1–f4, oddíl 30): stejné odhalení, zapíše se jako viděná karta navíc
        // opts.lux = klíč luxusní karty mimo los (oddíl 24: lux|album50 za milník alba, lux|bal|… z balíčku karet)
        const openReveal = (id, opts = {}) => {
            const state = load();
            const kind = opts.kind || '';
            const ev = kind ? Nest.extraView(state, id, kind) : null;
            const view = kind ? null : Nest.cardView(state, id, today());
            const data = Nest.cardData(state, id, today(), kind);
            const demo = opts.demo || '';
            const luxKey = opts.lux || '';
            const lux = luxKey && state.c[id] && state.c[id].kr ? (state.c[id].kr.x || []).find(e => e.k === luxKey) : null;
            if (luxKey && !lux) return false;
            if ((kind ? !ev : !view) || !data || !Card || (!demo && !kind && !lux && !view.unseen.length)) return false;
            const roll = demo ? { k: kind || 'd', d: today(), s: demo, t: Nest.Cards.tierOf(demo) } : lux ? { k: 'x', d: lux.d, s: lux.s, t: 'luxus' } : kind ? ev.roll : view.unseen[0];
            const chance = lux ? 0 : kind ? ev.chance : Nest.Cards.chancesFor(view.cls, roll.p ? (roll.p === 2 ? 'epicka' : 'vzacna') : '')[Nest.Cards.tierIndex(roll.t)];
            const note = !lux ? '' : luxKey === Nest.Cards.LUX_ALBUM_KEY ? `Odměna za ${Nest.Cards.LUX_ALBUM} objevených stylů karet.` : 'Luxusní karta z balíčku karet.';
            const see = (st) => (lux ? Nest.seeLux(st, id, luxKey) : kind ? Nest.seeExtra(st, id, kind) : Nest.seeCards(st, id));
            dropUrls();
            if (opts.intro) { const seen = see(state); if (seen.ok) save(seen.state); }
            let fx = null;
            const flipped = () => {
                sound(Nest.Cards.tierIndex(roll.t) >= 5 ? 'nestPet' : 'nest');
                if (demo) return;
                const seen = see(load());
                if (seen.ok) save(seen.state);
            };
            const title = opts.title || (kind === 'e' ? 'Karta vzácného vejce' : kind ? 'Karta fáze' : 'Nová karta');
            const kindText = kind ? extraTitle(ev) : '';
            const overlay = dialog(lux ? 'Luxusní karta' : title, CardsUi.revealHtml({ name: data.name, roll, styles: Card.CARD_STYLES, chance, logo: 'icons/logo.webp', intro: opts.intro || '', kindText, note }), (event) => {
                const flip = event.target.closest('[data-reveal-flip]');
                if (flip) { if (fx) fx.tap(); return; }
                const b = event.target.closest('[data-reveal-do]');
                if (!b) return;
                if (fx) fx.stop();
                if (demo) { openDev('Ukázka odhalení'); return; }
                const seen = see(load());
                if (seen.ok) save(seen.state);
                if (b.dataset.revealDo === 'card' && kind) { showCard(id, kind); return; }
                if (b.dataset.revealDo === 'album' && kind) { openAlbum('tvorove'); return; }
                if (b.dataset.revealDo === 'wear') {
                    const result = Nest.wearCard(load(), id, roll.s, now());
                    if (result.ok) { save(result.state); deps.showToast(`${data.name} teď nosí styl ${Card.CARD_STYLES[roll.s].name}.`); }
                }
                if (b.dataset.revealDo === 'album') { openCardAlbum(); return; }
                if (b.dataset.revealDo === 'card') { showCard(id); return; }
                if (!revealCards()) deps.closeDialog();
            });
            const box = overlay && overlay.querySelector('[data-card-box]');
            const ready = previewInto(box, { ...data, card: roll.s }, roll.s, `Sběratelská karta: ${data.name}`).catch(() => {});
            const stage = overlay && overlay.querySelector('[data-card-reveal]');
            if (stage && Reveal) fx = Reveal.run(stage, { tier: roll.t, calm: calm(), ready, onFlip: flipped });
            // Po dokončení odhalení jde kartou otáčet (nest-tilt.js), během odhalení ne
            if (stage && Tilt) Tilt.reveal(stage, { calm: calm() });
            return true;
        };
        // Neodhalené karty: los za dospělost a za milník se odhalí otočením; první karty po vydání (už dospělí tvorové) jen krátkou
        // zprávou, ať hráče nezahltí řada oken
        const revealCards = () => {
            if (!Card || busy) return false;
            let state = load();
            const quiet = Object.keys(state.c).filter(id => {
                const c = state.c[id];
                const first = c.kr && c.kr.r && c.kr.r[0];
                const unseen = c.kr ? Nest.Cards.unseen(c.kr) : [];
                return unseen.length && first.k === 'g' && unseen.every(r => r.d === first.d && (r.k === 'g' || r.k === 'm'));
            });
            if (quiet.length) {
                for (const id of quiet) { const r = Nest.seeCards(state, id); if (r.ok) state = r.state; }
                save(state);
                deps.showToast(quiet.length === 1 ? 'Tvůj dospělý tvor dostal sběratelskou kartu. Najdeš ji v Albu sbírky.' : 'Tví dospělí tvorové dostali sběratelské karty. Najdeš je v Albu sbírky.');
            }
            const next = Object.keys(state.c).sort().find(id => { const c = state.c[id]; return c.kr && Nest.Cards.unseen(c.kr).length; });
            if (next) return openReveal(next);
            // Oddíl 30: karta vzácného vejce (i vejce, které v hnízdě leželo už před kartami vajec) a uložená karta fáze
            const extra = Nest.extraUnseen(state)[0];
            if (extra) return openReveal(extra.id, { kind: extra.kind });
            // Oddíl 24: luxusní karta z balíčku (při dospělosti) či za milník alba se odhalí stejně; nový milník alba se oslaví jednou
            const lux = Nest.luxUnseen(state)[0];
            if (lux) return openReveal(lux.id, { lux: lux.k });
            const la = Nest.luxAlbum(state);
            return la.ready && !la.told ? openLuxGift() : false;
        };
        // ----- Luxusní karta za 50 objevených stylů (oddíl 24): oslava (jednou), pak výběr dospělého tvora; karta se mu nasadí
        // a odhalí stejně jako Luxusní z losu. Zavřené okno nic nevybere: karta počká v Albu stylů. -----
        const openLuxGift = () => {
            const told = Nest.tellLux(load());
            if (told.ok) save(told.state);
            const overlay = dialog('Luxusní karta', CardsUi.luxGiftHtml({ need: Nest.Cards.LUX_ALBUM, logo: 'icons/logo.webp' }), (event) => {
                if (event.target.closest('[data-lux-choose]')) { openLuxPick(); return; }
                if (event.target.closest('[data-lux-later]')) deps.closeDialog();
            });
            sound('nestPet');
            return Boolean(overlay);
        };
        const openLuxPick = (page = 0, pick = '') => {
            const state = load();
            const la = Nest.luxAlbum(state);
            if (!la.ready) return false;
            const list = Nest.luxTargets(state).map(id => ({ id, name: state.c[id].name || Nest.SPECIES[state.c[id].sp].short, art: thumb(state.c[id], 'h-12 w-12 shrink-0', 'stastne') }));
            const at = pick && !page ? Math.max(0, Math.floor(list.findIndex(x => x.id === pick) / CardsUi.LUX_PER)) : page;
            return Boolean(dialog('Luxusní karta', CardsUi.luxPickHtml({ list, page: at, pick }), (event) => {
                const to = event.target.closest('[data-lux-page-to]');
                if (to && !to.disabled) { openLuxPick(Number(to.dataset.luxPageTo) || 0, pick); return; }
                const who = event.target.closest('[data-lux-who]');
                if (who) { openLuxPick(at, who.dataset.luxWho); return; }
                if (event.target.closest('[data-lux-later]')) { deps.closeDialog(); return; }
                const give = event.target.closest('[data-lux-give]');
                if (!give || give.disabled || !pick) return;
                const result = Nest.useLux(load(), pick, today(), now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                if (isHome(view) && root() && !busy) render();
                if (!openReveal(pick, { lux: la.key })) deps.closeDialog();
            }));
        };
        const openMemories = () => {
            const state = load();
            const ids = Nest.memories(state);
            const END = { flown: 'Odletěla do lesa', cooled: 'Vejce zchladlo', given: 'V dobrých rukou', wild: 'V divočině', gift: 'Darováno', trade: 'Vyměněno', sold: 'Prodáno', burza: 'Na burze' };
            dialog('Vzpomínky', ids.length ? `<div class="grid grid-cols-3 gap-2">${ids.slice(0, 60).map(id => {
                const c = state.c[id];
                return `<div class="hn-panel flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-center">${thumb(c, 'h-12 w-12 grayscale opacity-80')}<span class="hn-ink block w-full wrap-anywhere text-[11px] font-black leading-tight">${esc(c.hatched ? c.name : 'Vejce')}</span><span class="hn-ink-2 block w-full text-[10px] font-semibold leading-tight">${c.end === 'flown' ? fem(c, 'Odletěla do lesa', 'Odletěl do lesa') : c.end === 'gift' && c.kd ? `Darováno: ${esc(c.kd)}` : c.end === 'trade' && c.kd ? `Výměna: ${esc(c.kd)}` : c.end === 'sold' && c.kd ? `Prodáno: ${esc(c.kd)}` : END[c.end] || ''}${c.endDay ? ` · ${shortDate(c.endDay)}` : ''}</span></div>`;
            }).join('')}</div>` : '<p class="text-[13px] font-semibold text-slate-600 dark:text-slate-300">Zatím tu nic není.</p>', null);
        };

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
            const section = (title, body) => `<section class="rounded-xl bg-white p-2 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-800/70 dark:ring-slate-700/70"><h3 class="${DEV_H}">${title}</h3>${body}</section>`;
            const eggForm = `
                <div class="flex gap-1"><select data-dev-field="s" aria-label="Tvar a vzor" class="${DEV_SEL}">${Object.keys(Nest.EGG_SHAPES).map(shape => opt(shape, Nest.EGG_SHAPES[shape].tier === 'super' ? `${Nest.EGG_SHAPES[shape].name} (super → ${Nest.SPECIES[Nest.EGG_SHAPES[shape].sp].short}${Nest.EGG_SHAPES[shape].season ? ', sváteční' : ''})` : `${shape.replace('-', ' ')} (${Nest.EGG_SHAPES[shape].tier === 'vzacne' ? 'vzácné' : 'běžné'})`, devForm.s)).join('')}</select>
                <select data-dev-field="c" aria-label="Barva" class="${DEV_SEL} !flex-none w-[6.5rem]">${Object.entries(Nest.EGG_COLORS).map(([c, label]) => opt(c, label, devForm.c)).join('')}</select></div>
                <div class="mt-1 flex gap-1"><select data-dev-field="sp" aria-label="Druh, který se vylíhne" class="${DEV_SEL}">${opt('', 'Druh: podle vejce', devForm.sp)}${Nest.READY_IDS.map(sp => opt(sp, `${Nest.SPECIES[sp].name}${Nest.isSuperSp(sp) ? ' (super)' : ''}`, devForm.sp)).join('')}</select>
                ${b('data-nest-dev="egg"', 'Do hnízda', '!bg-amber-500 !text-white')}${b('data-nest-dev="egg-store"', 'Do skladu')}</div>`;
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
                <div class="mt-1 flex flex-wrap items-center gap-1"><span class="text-[11px] font-bold text-slate-500">Vánoce:</span>${b('data-nest-dev="egg-xmas"', 'Vánoční vejce do krmítka')}${b(`data-nest-dev="xmas" aria-pressed="${devXmas}"`, devXmas ? 'Ozdoby: zapnuté' : 'Ozdoby: podle data', devXmas ? '!bg-amber-500 !text-white' : '')}</div>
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
            const extraName = (c) => (c.hatched && c.sp ? `${c.name || Nest.SPECIES[c.sp].short} (${Nest.phaseNames(c.sp)[Nest.phaseOf(c)].toLowerCase()})` : `${Nest.eggName(c.eg)} (${c.w === 'sklad' ? 'sklad' : placeName(c)})`);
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
                    ${section('Vejce', eggForm)}
                    ${section(krm ? 'Krmítko a Soví les' : 'Hnízdo a Soví les', placeTools)}
                    ${section('Stavba hnízd', buildTools)}
                    ${section('Fáze', `<div class="flex flex-wrap gap-1">${phases.map(([p, label]) => b(`data-nest-dev="phase" data-value="${p}"`, label, v ? '' : 'opacity-40')).join('')}</div>
                        <div class="mt-1 flex flex-wrap items-center gap-1"><span class="text-[11px] font-bold text-slate-500">Praskliny:</span>${[0, 1, 2, 3].map(n => b(`data-nest-dev="crack" data-value="${n}" aria-pressed="${devCrack === n}"`, String(n), devCrack === n ? '!bg-amber-500 !text-white' : '')).join('')}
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
            }
        };
        const devRun = (button) => {
            const kind = button.dataset.nestDev;
            const value = button.dataset.value;
            if (kind === 'crack') { devCrack = Number(value) || 0; view = here(); render(); openDev(`Praskliny: ${devCrack}`); return; }
            if (kind === 'xmas') { devXmas = !devXmas; view = view || 'nest'; render(); openDev(devXmas ? 'Vánoční ozdoby zapnuté' : 'Vánoční ozdoby podle data'); return; }
            // Karty: vyleštit hned (okno leštění s tlačítkem vývojáře) a ukázka odhalení (nic se neukládá)
            if (kind === 'card-polish') { if (devForm.cardId) openPolish(devForm.cardId); return; }
            if (kind === 'card-reveal') { if (devForm.cardId) openReveal(devForm.cardId, { demo: devForm.reveal, title: 'Ukázka odhalení' }); return; }
            const place = here();
            if (deps.devBegin) deps.devBegin();
            const t = today();
            const state = load();
            const egg = { s: devForm.s, c: devForm.c, sp: devForm.sp };
            let result = null;
            let note = button.textContent.trim();
            if (kind === 'egg') {
                result = Nest.devEgg(state, t, egg, now(), place); devCrack = 0;
                // Vejce Vánočního tvora jde do krmítka: obrazovka se přepne tam
                if (result.ok) { const fresh = Object.keys(result.state.c).find(key => !state.c[key]); if (fresh) view = result.state.c[fresh].w; }
            }
            else if (kind === 'egg-newyear') { result = Nest.devEgg(state, t, { s: Nest.MIDNIGHT_EGG, c: 'kremova', sp: '' }, now()); devCrack = 0; view = 'nest'; }
            else if (kind === 'egg-xmas') { result = Nest.devEgg(state, t, { s: 'vanocni', c: 'kremova', sp: '' }, now()); devCrack = 0; view = 'krmitko'; }
            else if (kind === 'egg-store') result = Nest.devGive(state, t, { eggs: [egg] }, now());
            else if (kind === 'phase') { result = Nest.devPhase(state, t, value === 'ready' ? 'ready' : Number(value), now(), place); devCrack = 0; }
            else if (kind === 'species') result = Nest.devSpecies(state, t, value, now(), place);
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
            else if (kind === 'empty') { result = Nest.devEmpty(state, t, now(), place); devCrack = 0; }
            else if (kind === 'to-forest') result = Nest.devToForest(state, t, now(), place);
            else if (kind === 'from-forest') result = Nest.devFromForest(state, t, now(), place);
            else if (kind === 'warm-add') result = Nest.devGive(state, t, { items: { [Nest.WARM_ITEM]: 5 } }, now());
            else if (kind === 'warm-none') result = Nest.devTake(state, t, Nest.WARM_ITEM, now());
            else if (kind === 'all-items') result = Nest.devGive(state, t, { items: Object.fromEntries(Nest.ITEM_IDS.map(item => [item, 99])) }, now());
            else if (kind === 'build') result = Nest.devBuild(state, t, now());
            else if (kind === 'unbuild') { result = Nest.devUnbuild(state, t, now()); if (result.ok && isHome(view) && !Nest.siteBuilt(result.state, view)) view = 'nest'; }
            else if (kind === 'mats') result = Nest.devGive(state, t, { items: Object.fromEntries(Nest.MATERIALS.map(m => [m, 50])) }, now());
            if (!result || !result.ok) { deps.showToast((result && result.reason) || 'Tohle nejde.'); return; }
            save(result.state);
            // Události (nemoc, odlet, dospělost) ukáže obrazovka až po zavření panelu; tady jen poznámka
            if (result.events && result.events.length) note += ` · ${result.events.map(e => ({ sick: 'nemoc', flown: 'odletěla', cooled: 'vejce zchladlo', adult: 'dospělá (zůstává v hnízdě)', 'new-egg': 'nové vejce do skladu', 'stored-cooled': 'vejce ve skladu vychladlo', 'super-stored': 'super vzácné vejce do skladu' }[e.kind] || e.kind)).join(', ')}`;
            view = view || 'nest';
            render();
            openDev(note);
        };

        // ----- Líhnutí (vrchol hry): 1. vejce se zatřese a postupně praská (praskliny 1–3), 2. vršek skořápky a úlomky odletí,
        // 3. záblesk, jiskry a padající peříčka, 4. holátko se vyklube (s přestřelením), protřepe se a poprvé mrkne, 5. pak jméno.
        // Při „omezit pohyb“ jen prolínání (praskliny, holátko, záblesk), bez třesení a letu. -----
        const hatchNow = () => {
            if (busy) return;
            const state = load();
            const id = hereId(state);
            if (!id || !Nest.hatchReady(state.c[id])) return;
            const result = Nest.hatch(state, today(), '', now(), here());
            if (!result.ok) return;
            busy = true;
            const c = result.state.c[id];
            const stage = deps.appContent.querySelector('[data-nest-stage]');
            const spot = stage && stage.querySelector('[data-nest-creature]');
            const finish = () => { busy = false; save(result.state); render(); openName(id, true, result.sleep); };
            if (!spot) { finish(); return; }
            const still = calm();
            const step = still ? 350 : 700;
            const cracks = spot.querySelectorAll('.hn-crack');
            const shake = spot.querySelector('.hn-shake');
            spot.classList.add('hn-hatching');
            sound('nestHatch');
            [0, 1, 2].forEach(i => setTimeout(() => {
                if (cracks[i]) cracks[i].classList.add('hn-shown');
                if (shake) { shake.classList.remove('hn-shake-go'); void shake.offsetWidth; shake.classList.add('hn-shake-go'); }
            }, step * (i + 1)));
            setTimeout(() => {
                const scale = spot.querySelector('.hn-scale');
                if (!scale) { finish(); return; }
                const colors = EGG_TINTS[c.eg.c] || EGG_TINTS.kremova;
                scale.innerHTML = `
                    <span class="hn-chick absolute inset-0 block">
                        <span class="hn-chick-shake absolute inset-0 block">
                            ${owlCut(c.sp, 1, `
                                ${img(Nest.owlArt(c.sp, 1), 'absolute inset-0 h-full w-full object-contain')}
                                ${img(Nest.owlArt(c.sp, 1, 'zavrene'), 'hn-first-blink absolute inset-0 h-full w-full object-contain')}`)}
                        </span>
                    </span>
                    ${shellCut('spodni', c.eg, 'hn-shell-off')}
                    ${shellCut('vicko', c.eg, 'hn-lid')}`;
                tint(scale);
                const fx = stage.querySelector('[data-nest-fx]');
                if (fx) {
                    fx.innerHTML = `<span class="hn-flash pointer-events-none absolute inset-0"></span>
                        <span class="hn-fxbox hn-fx-hatch absolute left-1/2 top-[5.4%] h-[62%] -translate-x-1/2" data-fx-color="${colors[0]}">
                            ${many(7, i => `<span class="hn-frag hn-c${i} absolute"></span>`)}
                            ${many(10, i => `<span class="hn-spark hn-c${i} absolute"></span>`)}
                            ${many(4, i => `<span class="hn-fall hn-c${i} absolute"><span class="hn-fall-sway block">${feather('h-7 w-7')}</span></span>`)}
                        </span>`;
                    tint(fx);
                }
                setTimeout(finish, still ? 1700 : 3000);
            }, step * 4);
        };

        // ----- Přechod Hnízdo ↔ Soví les (5 s: ikony pozvolna zmizí, let kamery, ikony se vrátí): jeden plynulý pohyb kamery po „světě“ = panoramatu cesta-do-lesa (souřadnice
        // v pixelech panoramatu). Dub (hnizdo-strom-*), panorama a Soví les jsou do světa usazené podle změřených kotev (šablonové
        // porovnání: dutina dubu v panoramatu, police Sovího lesa v panoramatu), takže se při prolínání dutina i police nehnou ani
        // nezmění velikost. Scéna hnízda sedí v dutině, voliéra Sovího lesa na svém místě v panoramatu. Kamera (střed a přiblížení) jde
        // po monotónní kubické křivce přes 4 záběry (hnízdo → dub → cesta → les) s jediným easingem pro celý přechod, všechny vrstvy
        // počítá z téhož průběhu (snímky Web Animations se stejným startem, běží v kompozitoru, jen transform a opacity). Dospělá sova
        // při posílání do lesa (a vzetí do hnízda) cupitá s kamerou po cestě (poskoky, nelétá) až na svou polici či do hnízda.
        // Cílová obrazovka se vykreslí pod vrstvu jednou předem, obrázky se přednačtou a dekódují; klepnutí přechod přeskočí.
        // Při „omezit pohyb“ jen krátké prolnutí. -----
        // Dutina v obrázku dubu (hnizdo-strom-*, 1080 × 1912; soumrak a noc jsou úpravy denního, stejná poloha): střed x, y, šířka, výška otvoru
        const HOLLOW = [0.3309, 0.3622, 0.2207, 0.145];
        // Obrázek hnízda (hnizdo-*, 1080 × 1912) v obrázku dubu: levý horní roh (x, y) a měřítko v podílech obrázku dubu, změřeno
        // šablonovým porovnáním (dutina, mech, kůra kolem). Scéna hnízda se do dubu klade přesně podle něj, ať mech a dutina obou
        // obrázků leží na sobě (jinak se při prolnutí ukážou dvě mechová hnízda nad sebou a sova změní velikost)
        const NEST_IN_OAK = [0.1541, 0.21754, 0.338];
        // Usazení obrázků do světa (panorama 1800 × 1016): levý horní roh a měřítko (px světa na px obrázku), změřeno šablonovým porovnáním
        const WORLD = {
            w: 1800, h: 1016,
            // Dub = zostřený výřez panoramatu (levý okraj, 867 × 1536 px zdroje, docs/OBRAZKY.md č. 1436–1438): stejný strom jako v panoramatu,
            // takže se při prolnutí panorama → dub nic nemění (dřív to byla jiná malba s jinými větvemi)
            oak: { x: 0, y: 0, k: 0.5314, w: 1080, h: 1912 },
            les: { x: 1244, y: 128.5, k: 0.33, w: 1080, h: 1912 }
        };
        const TRIP_MS = 5000;
        // Průběh kamery: sinusový rozjezd i dojezd (rychlost se mění plynule, bez špičky uprostřed)
        const tripEase = (t) => (1 - Math.cos(Math.PI * t)) / 2;
        // Monotónní kubická interpolace (Fritsch–Butland): spojitá rychlost v uzlech a žádné přestřelení za krajní záběr
        const spline = (knots, values) => {
            const n = knots.length;
            const h = knots.slice(1).map((k, i) => k - knots[i]);
            const d = values.slice(1).map((v, i) => (v - values[i]) / h[i]);
            const m = values.map((_, i) => {
                if (i === 0) return d[0];
                if (i === n - 1) return d[n - 2];
                if (d[i - 1] * d[i] <= 0) return 0;
                return 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
            });
            return (u) => {
                let i = 0;
                while (i < n - 2 && u > knots[i + 1]) i++;
                const s = Math.max(0, Math.min(1, (u - knots[i]) / h[i]));
                const s2 = s * s;
                const s3 = s2 * s;
                return (2 * s3 - 3 * s2 + 1) * values[i] + (s3 - 2 * s2 + s) * h[i] * m[i] + (-2 * s3 + 3 * s2) * values[i + 1] + (s3 - s2) * h[i] * m[i + 1];
            };
        };
        // Hladká křivka přes body (Catmull–Rom s nerovnoměrnými uzly): rychlost v uzlech se nikdy nevynuluje, kamera se nezastaví
        const curve = (knots, values) => {
            const n = knots.length;
            const m = values.map((_, i) => {
                if (i === 0) return (values[1] - values[0]) / (knots[1] - knots[0]);
                if (i === n - 1) return (values[n - 1] - values[n - 2]) / (knots[n - 1] - knots[n - 2]);
                return (values[i + 1] - values[i - 1]) / (knots[i + 1] - knots[i - 1]);
            });
            return (u) => {
                let i = 0;
                while (i < n - 2 && u > knots[i + 1]) i++;
                const h = knots[i + 1] - knots[i];
                const s = Math.max(0, Math.min(1, (u - knots[i]) / h));
                const s2 = s * s;
                const s3 = s2 * s;
                return (2 * s3 - 3 * s2 + 1) * values[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * values[i + 1] + (s3 - s2) * h * m[i + 1];
            };
        };
        const ramp = (u, a, b) => Math.max(0, Math.min(1, (u - a) / (b - a)));
        // Měkké prolnutí (bez ostrého začátku a konce)
        const smooth = (v) => v * v * (3 - 2 * v);
        const tripArt = (tod) => [`${ART}/hnizdo-strom-${tod}.webp`, panoBg(tod), lesBg(tod), `${ART}/hnizdo-${tod}.webp`, `${ART}/prechod-kmen.webp`];
        const preloaded = new Map();
        const preloadTrip = () => {
            if (typeof Image === 'undefined') return Promise.resolve(false);
            // Kromě kulis i sovy druhé obrazovky (les ↔ hnízdo), ať se cílová obrazovka pod vrstvou nevykresluje s nenačtenými obrázky
            let owls = [];
            try {
                const state = current();
                const ids = view === 'nest' ? Nest.forest(state).slice(forestPage * Nest.PERCHES, (forestPage + 1) * Nest.PERCHES) : [Nest.nestId(state)];
                owls = ids.filter(id => id && state.c[id] && state.c[id].hatched).map(id => Nest.owlArt(Nest.lookOf(state.c[id]), view === 'nest' ? 5 : Nest.creatureView(state, id, today()).phase || 5));
            } catch (error) { owls = []; }
            const list = [...tripArt(timeOfDay(pragueHour())), ...owls].map(src => {
                if (!preloaded.has(src)) {
                    const image = new Image();
                    image.decoding = 'async';
                    image.src = src;
                    preloaded.set(src, { image, ready: (image.decode ? image.decode() : Promise.resolve()).then(() => true, () => false) });
                }
                return preloaded.get(src).ready;
            });
            return Promise.all(list).then(all => all.every(Boolean));
        };
        let trip = null; // běžící přechod { finish }
        const finishTrip = () => { if (trip) trip.finish(); };
        // Kopie části obrazovky do vrstvy přechodu: bez id, akcí a značek, podle kterých se hledají obrazovky (nejde na ni klepnout)
        const TRIP_STRIP = '.hn-amb, .hn-rim, .hn-sheen, .hn-iris, .hn-glint, .hn-zzz-wrap, .hn-fxbox, .hn-glow, .hn-sparkle, .hn-spark, .hn-heat, .hn-flash, .hn-prsk-ray';
        const GHOST_ATTRS = ['id', 'data-action', 'data-nest-screen', 'data-nest-stage', 'data-nest-swipe', 'data-nest-creature', 'data-forest-box', 'data-forest-wrap', 'data-nest-fx', 'data-nest-feathers', 'data-perch'];
        const stripGhost = (copy) => {
            for (const node of [copy, ...copy.querySelectorAll('*')]) {
                for (const name of GHOST_ATTRS) node.removeAttribute(name);
            }
            copy.setAttribute('aria-hidden', 'true');
            copy.classList.remove('fade-in');
            return copy;
        };
        const ghost = (el, strip = true) => {
            const copy = stripGhost(el.cloneNode(true));
            // Během letu kamery pryč s nejdražšími vrstvami pro grafiku mobilu (prolínání barev, světlušky, paprsky, třpyt): při
            // oddálení nejsou vidět a na telefonu kvůli nim snímky trhaly. Hlavní světlo na sově (.hn-shade) a stín zůstávají.
            if (strip) copy.querySelectorAll(TRIP_STRIP).forEach(node => node.remove());
            return copy;
        };
        const rectIn = (el, base) => { const r = el.getBoundingClientRect(); return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height }; };
        // Vrstva světa: prvek s vlastní velikostí (w × h px), roh vlevo nahoře; do světa ho usadí poloha (x, y) a měřítko k (px světa na px prvku)
        const worldLayer = (el, w, h, place) => {
            el.classList.add('hn-trip-layer', 'absolute', 'left-0', 'top-0');
            el.style.width = `${w}px`;
            el.style.height = `${h}px`;
            return { el, ...place };
        };
        const tf = (x, y, s) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${s.toFixed(5)})`;
        // to = 'forest' | 'nest'; owl = { id, sp } (sova jde s kamerou); hotovo = cílová obrazovka vykreslená a vrstva pryč
        const travel = (to, owl = null) => {
            finishTrip();
            const content = deps.appContent;
            const fromRoot = root();
            const go = () => { view = to; render(); if (to === 'forest') entryMarketSync(); };
            if (typeof document === 'undefined' || !fromRoot || !content.getBoundingClientRect || !document.body.animate) { go(); return; }
            // Vjížděcí animace obrazovky (.fade-in: posun o 10 px zespodu) by posunula měření poloh scény a voliéry, takže by kamera
            // dojela o kus vedle a na konci by se obraz při prolnutí posunul; pod vrstvou přechodu není vidět, proto ji vypneme
            const settleRoot = (scope) => { if (scope) [scope, ...scope.querySelectorAll('.fade-in')].forEach(el => el.classList.remove('fade-in')); };
            settleRoot(fromRoot);
            const base = content.getBoundingClientRect();
            const W = base.width;
            const H = base.height;
            const forward = to === 'forest';
            const fromStage = fromRoot.querySelector('[data-nest-stage]');
            const fromBox = fromRoot.querySelector('[data-forest-box]');
            const owlIn = (scope) => scope && owl && (scope.querySelector(`[data-action="nest-owl"][data-id="${owl.id}"]`) || scope.querySelector('[data-nest-creature] .hn-scale') || scope.querySelector('[data-nest-creature]'));
            const fromOwl = owlIn(fromRoot);
            const fromOwlRect = fromOwl ? rectIn(fromOwl, base) : null;
            const fromStageRect = fromStage ? rectIn(fromStage, base) : null;
            const fromBoxRect = fromBox ? rectIn(fromBox, base) : null;
            const overlay = document.createElement('div');
            overlay.className = 'hn-trip';
            overlay.dataset.nestTrip = calm() ? 'fade' : to;
            overlay.setAttribute('aria-hidden', 'true');
            overlay.style.left = `${base.left}px`;
            overlay.style.top = `${base.top}px`;
            overlay.style.width = `${W}px`;
            overlay.style.height = `${H}px`;
            // Výchozí obrazovka (kopie) nahoře: dokud se nic nehýbe, vypadá vrstva stejně jako obrazovka pod ní
            // Výchozí obrazovka beze změny (jen se rozplyne na místě), ať na začátku nic neproblikne
            const snapshot = ghost(fromRoot, false);
            snapshot.classList.add('absolute', 'inset-0');
            overlay.appendChild(snapshot);
            const anims = [];
            let done = false;
            let frame = 0;
            const end = () => {
                if (done) return;
                done = true;
                if (frame) cancelAnimationFrame(frame);
                anims.forEach(a => { try { a.cancel(); } catch (e) { /* už skončila */ } });
                if (held) held.classList.remove('hn-hold');
                overlay.remove();
                if (trip && trip.overlay === overlay) trip = null;
            };
            let held = null;
            trip = { overlay, finish: end };
            // Klepnutí přechod přeskočí (cíl už je vykreslený pod vrstvou)
            overlay.addEventListener('pointerdown', end);
            document.body.appendChild(overlay);
            go();
            if (calm()) {
                // Omezit pohyb: jen prolnutí staré obrazovky do nové
                const fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: 'ease', fill: 'forwards' });
                anims.push(fade);
                fade.onfinish = end;
                return;
            }
            const newRoot = root();
            settleRoot(newRoot);
            // Cílová obrazovka pod vrstvou stojí (dech, mrkání, rozhlížení) ve stejné chvíli jako její kopie v přechodu; rozběhne se
            // až po doletu, jinak by se při závěrečném prolnutí ukázaly dvě sovy (kopie a skutečná, která se mezitím pohnula)
            if (newRoot) { held = newRoot; held.classList.add('hn-hold'); }
            const toStage = newRoot && newRoot.querySelector('[data-nest-stage]');
            const toBox = newRoot && newRoot.querySelector('[data-forest-box]');
            const toOwl = owlIn(newRoot);
            const nestStage = forward ? fromStage : toStage;
            const forestBox = forward ? toBox : fromBox;
            const stageRect = (forward ? fromStageRect : toStage && rectIn(toStage, base)) || { x: 0, y: 0, w: W, h: H * 0.6 };
            const boxRect = (forward ? toBox && rectIn(toBox, base) : fromBoxRect) || { x: W * 0.15, y: 0, w: W * 0.7, h: H };
            const nestOwl = forward ? fromOwlRect : toOwl && rectIn(toOwl, base);
            const perchOwl = forward ? toOwl && rectIn(toOwl, base) : fromOwlRect;
            const tod = timeOfDay(pragueHour());
            // --- Usazení vrstev do světa ---
            const oak = WORLD.oak;
            const hollow = { x: oak.x + HOLLOW[0] * oak.w * oak.k, y: oak.y + HOLLOW[1] * oak.h * oak.k, w: HOLLOW[2] * oak.w * oak.k, h: HOLLOW[3] * oak.h * oak.k };
            // Scéna hnízda v dutině: pozadí scény (object-cover, object-position 50 % 60 %) leží přesně na své kresbě v obrázku dubu,
            // nezávisle na poměru stran scény na daném telefonu; měkce zakulacený okraj (maska) se prolne do dubu kolem
            const bgS = Math.max(stageRect.w / oak.w, stageRect.h / oak.h);
            const bgX = (stageRect.w - oak.w * bgS) * 0.5;
            const bgY = (stageRect.h - oak.h * bgS) * 0.6;
            const stageK = NEST_IN_OAK[2] * oak.k / bgS;
            const stagePlace = { x: oak.x + NEST_IN_OAK[0] * oak.w * oak.k - bgX * stageK, y: oak.y + NEST_IN_OAK[1] * oak.h * oak.k - bgY * stageK, k: stageK };
            // Voliéra: obrázek sovi-les v boxu jako object-cover, box tedy leží ve světě tam, kde jeho výřez obrázku
            const les = WORLD.les;
            const cover = Math.max(boxRect.w / les.w, boxRect.h / les.h);
            const boxPlace = { x: les.x + (les.w * cover - boxRect.w) / 2 / cover * les.k, y: les.y + (les.h * cover - boxRect.h) / 2 / cover * les.k, k: les.k / cover };
            // --- Záběry kamery: střed (x, y ve světě) a přiblížení z (px obrazovky na px světa) ---
            const shot = (rect, place) => {
                const z = 1 / place.k;
                return { x: place.x - (rect.x - W / 2) / z, y: place.y - (rect.y - H / 2) / z, z };
            };
            const camNest = shot(stageRect, stagePlace);
            const camLes = shot(boxRect, boxPlace);
            // Záběr na dub v místě, kde se dub prolne do panoramatu: celý záběr leží v obou obrázcích (bez okrajů při prolnutí)
            const both = { x0: Math.max(0, oak.x), x1: Math.min(WORLD.w, oak.x + oak.w * oak.k), y0: Math.max(0, oak.y), y1: Math.min(WORLD.h, oak.y + oak.h * oak.k) };
            const oakH = Math.min(both.y1 - both.y0, (both.x1 - both.x0) * H / W) * 0.84;
            const camOak = { x: (both.x0 + both.x1) / 2, y: Math.max(both.y0 + oakH / 2, Math.min(both.y1 - oakH / 2, hollow.y + oakH * 0.1)), z: H / oakH };
            // Záběr kamery vždy celý uvnitř panoramatu (bez okrajů)
            const inside = (c) => {
                const z = Math.max(c.z, H / WORLD.h, W / WORLD.w);
                const hw = W / z / 2;
                const hh = H / z / 2;
                return { x: Math.max(hw, Math.min(WORLD.w - hw, c.x)), y: Math.max(hh, Math.min(WORLD.h - hh, c.y)), z };
            };
            // Les zdálky: stejně velký záběr jako na dub, střed na voliéře
            const lesMid = { x: boxPlace.x + boxRect.w * boxPlace.k / 2, y: boxPlace.y + boxRect.h * boxPlace.k / 2 };
            const camLesWide = inside({ x: lesMid.x, y: lesMid.y, z: camOak.z });
            // Klidný posun do strany (asi pětina obrazovky) během prolnutí: od dubu doprava, k lesu zleva, mírně oddálený
            const DRIFT = 0.2;
            const camOakOn = inside({ x: camOak.x + DRIFT * W / camOak.z, y: camOak.y, z: camOak.z * 0.95 });
            const camLesIn = inside({ x: camLesWide.x - DRIFT * W / camLesWide.z, y: camLesWide.y, z: camLesWide.z * 0.95 });
            // Dvě kamery: A (hnízdo → dub → posun) a B (posun → les zdálky → voliéra); uprostřed se scény prolnou za pohybu.
            // Žádný dlouhý rychlý přejezd přes celé panorama (ten při 60 snímcích za sekundu působil sekaně).
            const KA = [0, 0.45, 0.7];
            const KB = [0.36, 0.62, 1];
            const camera = (knots, shots) => {
                const cx = curve(knots, shots.map(c => c.x));
                const cy = curve(knots, shots.map(c => c.y));
                const cz = curve(knots, shots.map(c => Math.log(c.z)));
                return (u) => ({ x: cx(u), y: cy(u), z: Math.exp(cz(u)) });
            };
            const camA = camera(KA, [camNest, camOak, camOakOn]);
            const camB = camera(KB, [camLesIn, camLesWide, camLes]);
            const clampU = (u, knots) => Math.max(knots[0], Math.min(knots[knots.length - 1], u));
            const toScreen = (c, wx, wy) => [(wx - c.x) * c.z + W / 2, (wy - c.y) * c.z + H / 2];
            const place = (c, p) => { const [x, y] = toScreen(c, p.x, p.y); return tf(x, y, p.k * c.z); };
            // Prolnutí scén: A → B uprostřed (za pohybu obou kamer)
            // Scény se vymění přesně za kmenem v popředí, který právě zakrývá celou obrazovku (bez dvojitého obrazu za pohybu)
            const SWAP = [0.515, 0.545];
            // Kmen v popředí: těsně před kamerou přejede zprava doleva (popředí se při pohybu kamery doprava míjí nejrychleji)
            const TRUNK_U = [0.39, 0.67];
            // --- Vrstvy (odspodu): panorama B, panorama A, dub, scéna hnízda, voliéra, sova; nahoře výchozí obrazovka ---
            // Obrázek vrstvy: přednačtený a dekódovaný prvek (je-li), jinak nový
            const imgLayer = (src, w, h, p, fresh = false) => {
                const box = document.createElement('div');
                const known = preloaded.get(src);
                const image = !fresh && known && !known.image.isConnected ? known.image : new Image();
                image.src = src;
                image.alt = '';
                image.draggable = false;
                image.className = 'absolute inset-0 h-full w-full';
                box.appendChild(image);
                return worldLayer(box, w, h, p);
            };
            const panoB = imgLayer(panoBg(tod), WORLD.w, WORLD.h, { x: 0, y: 0, k: 1 }, true);
            const pano = imgLayer(panoBg(tod), WORLD.w, WORLD.h, { x: 0, y: 0, k: 1 });
            const tree = imgLayer(`${ART}/hnizdo-strom-${tod}.webp`, oak.w, oak.h, { x: oak.x, y: oak.y, k: oak.k });
            const layers = [panoB, pano, tree];
            let stage = null;
            if (nestStage) {
                const copy = ghost(nestStage);
                copy.classList.remove('flex-1', 'shadow-sm', 'ring-1');
                copy.classList.add('h-full', 'w-full');
                if (owl) copy.querySelectorAll('.hn-spot').forEach(el => el.classList.add('opacity-0'));
                // Ovládání ve scéně (Soví les, Víc) do dutiny nepatří
                copy.querySelectorAll('button:not(.hn-spot)').forEach(el => el.remove());
                const box = document.createElement('div');
                box.className = 'hn-trip-stage';
                box.appendChild(copy);
                stage = worldLayer(box, stageRect.w, stageRect.h, stagePlace);
                layers.push(stage);
            }
            let grove = null;
            if (forestBox) {
                const copy = ghost(forestBox);
                copy.classList.add('h-full', 'w-full');
                if (owl) copy.querySelectorAll(`[data-id="${owl.id}"]`).forEach(el => el.classList.add('opacity-0'));
                const box = document.createElement('div');
                box.className = 'hn-trip-grove';
                box.appendChild(copy);
                grove = worldLayer(box, boxRect.w, boxRect.h, boxPlace);
                layers.push(grove);
            }
            layers.forEach(l => overlay.insertBefore(l.el, snapshot));
            tint(overlay);
            // Sova: ve světě A jde z hnízda k patě dubu, ve světě B od kraje lesa na polici; při prolnutí scén se na chvilku
            // rozplyne a objeví (jako kamera). Poskoky v čase, žádné létání.
            let sprite = null;
            let owlAt = null;
            if (owl && nestOwl && perchOwl) {
                const size = Math.max(nestOwl.w, perchOwl.w);
                sprite = document.createElement('div');
                sprite.className = 'hn-trip-owl absolute left-0 top-0';
                sprite.dataset.light = forward ? tod : lesLight(tod);
                sprite.style.width = `${size}px`;
                sprite.style.height = `${size}px`;
                sprite.innerHTML = owlCut(owl.sp, 5, img(Nest.owlArt(owl.sp, 5), 'absolute inset-0 h-full w-full object-contain'));
                tint(sprite);
                overlay.insertBefore(sprite, snapshot);
                const feet = (r, c) => { const z = c.z; return { x: c.x + (r.x + r.w / 2 - W / 2) / z, y: c.y + (r.y + r.w * 0.88 - H / 2) / z, s: r.w / z }; };
                const a = feet(nestOwl, camNest);
                const d = feet(perchOwl, camLes);
                const at = (c, fx, fy, s) => ({ x: c.x + (fx - 0.5) * W / c.z, y: c.y + (fy - 0.5) * H / c.z, s });
                const sMid = (a.s + d.s) / 2 * 1.3;
                const pathA = [a, at(camOak, 0.62, 0.86, sMid), at(camOakOn, 0.74, 0.86, sMid)];
                const pathB = [at(camLesIn, 0.26, 0.86, sMid), at(camLesWide, 0.38, 0.86, sMid), d];
                const owlPath = (knots, pts) => {
                    const ox = curve(knots, pts.map(p => p.x));
                    const oy = curve(knots, pts.map(p => p.y));
                    const os = curve(knots, pts.map(p => Math.log(p.s)));
                    return (u) => ({ x: ox(u), y: oy(u), s: Math.exp(os(u)) });
                };
                const owlA = owlPath(KA, pathA);
                const owlB = owlPath(KB, pathB);
                const hops = 6;
                owlAt = (u, t) => {
                    const inB = u >= (SWAP[0] + SWAP[1]) / 2;
                    const cm = inB ? camB(clampU(u, KB)) : camA(clampU(u, KA));
                    const p = inB ? owlB(clampU(u, KB)) : owlA(clampU(u, KA));
                    // Poskoky: oblouky v čase, na začátku a na konci v klidu, aby sova seděla přesně na místě
                    const phase = ramp(t, 0.08, 0.93);
                    const hop = Math.abs(Math.sin(Math.PI * hops * phase)) * Math.sin(Math.PI * phase) ** 0.35 * p.s * 0.4;
                    const [x, y] = toScreen(cm, p.x, p.y - hop);
                    const k = p.s * cm.z / size;
                    return tf(x - size / 2 * k, y - size * 0.88 * k, k);
                };
            }
            // Kmen: rozmazaný obrázek s průhledným okolím; viditelný kmen zabírá asi 59 % šířky obrázku (sloupce 0,2–0,79)
            const TRUNK_SHARE = 0.59;
            const trunkW = W * 1.35;
            const trunkBoxW = trunkW / TRUNK_SHARE;
            const trunkBoxH = trunkBoxW * 1275 / 720;
            const trunkBox = document.createElement('div');
            trunkBox.innerHTML = img(`${ART}/prechod-kmen.webp`, `hn-trunk-${tod} absolute inset-0 h-full w-full`);
            const trunk = worldLayer(trunkBox, trunkBoxW, trunkBoxH, { x: 0, y: 0, k: 1 });
            overlay.insertBefore(trunk.el, snapshot);
            const trunkAt = (u) => {
                const p = ramp(u, TRUNK_U[0], TRUNK_U[1]);
                const cx = (W + trunkW / 2) - p * (W + trunkW);
                return tf(cx - trunkBoxW * 0.495, H / 2 - trunkBoxH / 2, 1);
            };
            // --- Snímky animace: jeden průběh t (čas 0–1) → u (sinusový rozjezd a dojezd; zpět do hnízda obráceně) ---
            const STEPS = 300;
            // Kamera letí jen v prostřední části přechodu; na začátku a na konci stojí, zatímco mizí a vracejí se ikony
            const CAM_T = [0.17, 0.8];
            const frames = { panoB: [], pano: [], tree: [], stage: [], grove: [], owl: [], trunk: [] };
            for (let i = 0; i <= STEPS; i++) {
                const t = ramp(i / STEPS, CAM_T[0], CAM_T[1]);
                const e = tripEase(t);
                const u = forward ? e : 1 - e;
                const ca = camA(clampU(u, KA));
                const cb = camB(clampU(u, KB));
                const offset = i / STEPS;
                const swap = smooth(ramp(u, SWAP[0], SWAP[1]));
                frames.panoB.push({ offset, transform: place(cb, panoB), opacity: swap });
                frames.pano.push({ offset, transform: place(ca, pano), opacity: 1 - swap });
                frames.tree.push({ offset, transform: place(ca, tree), opacity: 1 - smooth(ramp(u, 0.24, 0.44)) });
                if (stage) frames.stage.push({ offset, transform: place(ca, stage), opacity: 1 - smooth(ramp(u, 0.03, 0.22)) });
                if (grove) frames.grove.push({ offset, transform: place(cb, grove), opacity: smooth(ramp(u, 0.68, 0.9)) });
                frames.trunk.push({ offset, transform: trunkAt(u) });
                if (owlAt) {
                    const fade = u < (SWAP[0] + SWAP[1]) / 2 ? 1 - smooth(ramp(u, SWAP[0] - 0.02, (SWAP[0] + SWAP[1]) / 2)) : smooth(ramp(u, (SWAP[0] + SWAP[1]) / 2, SWAP[1] + 0.02));
                    frames.owl.push({ offset, transform: owlAt(u, t), opacity: fade });
                }
            }
            // Výchozí stav hned (vrstvy pod výchozí obrazovkou), ať se před rozjezdem stihnou vykreslit
            const first = (l, f) => { if (l && f.length) { l.style.transform = f[0].transform; if ('opacity' in f[0]) l.style.opacity = String(f[0].opacity); } };
            first(panoB.el, frames.panoB);
            first(pano.el, frames.pano);
            first(tree.el, frames.tree);
            if (stage) first(stage.el, frames.stage);
            if (grove) first(grove.el, frames.grove);
            if (sprite) first(sprite, frames.owl);
            first(trunk.el, frames.trunk);
            const start = () => {
                if (done) return;
                overlay.dataset.moving = '1';
                const timing = { duration: TRIP_MS, fill: 'both' };
                const list = [[panoB.el, frames.panoB], [pano.el, frames.pano], [tree.el, frames.tree]];
                if (stage) list.push([stage.el, frames.stage]);
                if (grove) list.push([grove.el, frames.grove]);
                if (sprite) list.push([sprite, frames.owl]);
                list.push([trunk.el, frames.trunk]);
                // Výchozí obrazovka se rozplyne v prvních chvílích pohybu, na konci se celá vrstva prolne do cílové obrazovky
                // (delší a měkké prolnutí na začátku i na konci, ať příjezd na cílovou obrazovku nepůsobí jako skok)
                // Ikony a ovládání mizí pozvolna (asi 1,5 s) a stejně pozvolna se na konci vracejí (asi 1,6 s)
                // Nejdřív ikony a ovládání pozvolna zmizí, zatímco scéna stojí (kopie scény pod nimi je na stejném místě), pak letí
                // kamera, a až kamera zastaví, ikony se stejně pozvolna vrátí (cílová obrazovka pod vrstvou sedí na koncový záběr)
                list.push([snapshot, [{ offset: 0, opacity: 1, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }, { offset: CAM_T[0] + 0.06, opacity: 0 }, { offset: 1, opacity: 0 }]]);
                list.push([overlay, [{ offset: 0, opacity: 1 }, { offset: CAM_T[1] - 0.02, opacity: 1, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }, { offset: 1, opacity: 0 }]]);
                const now = document.timeline ? document.timeline.currentTime : null;
                for (const [el, kf] of list) {
                    const a = el.animate(kf, timing);
                    if (now !== null) a.startTime = now;
                    anims.push(a);
                }
                anims[anims.length - 1].onfinish = end;
            };
            // Obrázky přechodu dekódovat předem (přednačtené už při otevření Hnízda), pak dva snímky na vykreslení vrstev a teprve pohyb
            const decodes = [...overlay.querySelectorAll('img')].map(i => (i.decode ? i.decode().catch(() => {}) : null)).filter(Boolean);
            const wait = new Promise(resolve => setTimeout(resolve, 700));
            Promise.race([Promise.all(decodes), wait]).then(() => {
                if (done) return;
                frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { frame = 0; start(); }); });
            });
        };

        // ----- Přechod krmítko ↔ Soví les (switchGhost): obě obrazovky leží vedle sebe a kamera se posune o šířku obrazovky
        // (SWITCH_MS, jeden měkký průběh). Kopie výchozí a cílové obrazovky jsou ve vlastní vrstvě nad obsahem, cíl je pod ní
        // už vykreslený; animuje se jen transform (Web Animations), obrázky cíle se před rozjezdem dekódují. Klepnutí přechod přeskočí,
        // při „omezit pohyb“ se obrazovka vymění hned. Přechod Hnízdo ↔ Soví les (travel) zůstává beze změny.
        // Mezi místy (dub, lípa, skála, krmítko) jezdí switchTo s předem připravenými kopiemi (viz Předem připravená místa).
        // dir: 1 = cíl přijede zprava (krmítko je vpravo od hnízda, les za krmítkem), -1 = zleva.
        const SWITCH_MS = 1400;
        let slide = null; // ukončení běžícího posunu
        const finishSlide = () => { if (slide) slide(); };
        const switchGhost = (to, dir = 1, start0 = 0) => {
            finishSlide();
            finishTrip();
            const content = deps.appContent;
            const fromRoot = root();
            const go = () => { view = to; if (isHome(to)) lastHome = to; render(); };
            if (calm() || typeof document === 'undefined' || !fromRoot || !content.getBoundingClientRect || !document.body.animate) { go(); return; }
            const base = content.getBoundingClientRect();
            const W = base.width;
            const overlay = document.createElement('div');
            overlay.className = 'hn-switch';
            overlay.dataset.nestSwitch = to;
            overlay.setAttribute('aria-hidden', 'true');
            overlay.style.left = `${base.left}px`;
            overlay.style.top = `${base.top}px`;
            overlay.style.width = `${W}px`;
            overlay.style.height = `${base.height}px`;
            // Obě kopie leží přes sebe na stejném místě (obrazovka má třídu relative, ta by přebila absolute a druhá kopie by byla pod první)
            const from = ghost(fromRoot, false);
            from.classList.remove('relative');
            from.classList.add('absolute', 'inset-0');
            overlay.appendChild(from);
            document.body.appendChild(overlay);
            go();
            const next = root();
            if (!next) { overlay.remove(); return; }
            [next, ...next.querySelectorAll('.fade-in')].forEach(el => el.classList.remove('fade-in'));
            const into = ghost(next, false);
            into.classList.remove('relative');
            into.classList.add('absolute', 'inset-0');
            into.style.transform = `translateX(${dir * W + start0}px)`;
            overlay.appendChild(into);
            from.style.transform = `translateX(${start0}px)`;
            const anims = [];
            let done = false;
            let frame = 0;
            const end = () => {
                if (done) return;
                done = true;
                if (frame) cancelAnimationFrame(frame);
                anims.forEach(a => { try { a.cancel(); } catch (e) { /* už skončila */ } });
                overlay.remove();
                if (slide === end) slide = null;
            };
            slide = end;
            overlay.addEventListener('pointerdown', end);
            const start = () => {
                if (done) return;
                overlay.dataset.moving = '1';
                // Po tahu prstem dojede jen zbytek cesty (kratší doba, bez rozjezdu)
                const rest = Math.max(0.15, 1 - Math.abs(start0) / W);
                const timing = start0 ? { duration: Math.round(Math.max(260, 620 * rest)), easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'both' } : { duration: SWITCH_MS, easing: 'cubic-bezier(0.55, 0, 0.25, 1)', fill: 'both' };
                anims.push(from.animate([{ transform: `translateX(${start0}px)` }, { transform: `translateX(${-dir * W}px)` }], timing));
                anims.push(into.animate([{ transform: `translateX(${dir * W + start0}px)` }, { transform: 'translateX(0)' }], timing));
                anims[1].onfinish = end;
            };
            const decodes = [...into.querySelectorAll('img')].map(i => (i.decode ? i.decode().catch(() => {}) : null)).filter(Boolean);
            Promise.race([Promise.all(decodes), new Promise(resolve => setTimeout(resolve, 600))]).then(() => {
                if (done) return;
                frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { frame = 0; start(); }); });
            });
        };

        // ----- Předem připravená místa (oddíl 25, plynulý posun mezi hnízdy) -----
        // Dřív se cílové místo vykreslilo až v okamžiku posunu (celé HTML, ikony, ozdoby, dvě kopie obrazovky, dekódování obrázků):
        // na telefonu to znamenalo zhruba sekundu stání po puštění prstu či klepnutí na cedulku a trhaný rozjezd. Teď se po vykreslení
        // místa v klidu (requestIdleCallback, po jednom místě) postaví kopie ostatních míst do skryté vrstvy .hn-pre nad obsahem:
        // stojí mimo výřez vrstvy, animace v nich stojí (nic se nepřepočítává), obrázky jsou dekódované. Při tahu prstem jde kopie
        // sousedního místa těsně vedle obrazovky za prstem, při posunu se hýbou jen dvě hotové vrstvy (živá obrazovka a kopie cíle,
        // transform na compositoru) a skutečná cílová obrazovka se vykreslí až po doběhnutí, pod kopií, která na ní přesně sedí.
        // Stav hry se přípravou nemění (záložka inventáře, ukazatele potřeb, padající vejce zůstávají, jak byly).
        const PRE_TTL = 5 * 60 * 1000; // starší kopie (jiná denní doba, ozdoby) se postaví znovu
        const PRE_PARK = (W) => `translateX(${-3 * W}px)`;
        let pre = null; // { host, base, at, W, H, left, top, places: Map(místo → kopie) }
        let preBack = null; // { place, el, base }: obrazovka, ze které hráč právě přijel (posun mezi místy)
        let preTimer = 0;
        let preIdle = 0;
        const preCancel = () => {
            if (preTimer) { clearTimeout(preTimer); preTimer = 0; }
            if (preIdle && typeof cancelIdleCallback === 'function') cancelIdleCallback(preIdle);
            preIdle = 0;
        };
        const preDrop = () => { preCancel(); if (pre) { pre.host.remove(); pre = null; } };
        const preHost = () => {
            const r = root();
            if (!r || typeof document === 'undefined' || !document.body || !document.body.animate || !deps.appContent.getBoundingClientRect) return null;
            const box = deps.appContent.getBoundingClientRect();
            if (pre && pre.base === r && nowMs() - pre.at < PRE_TTL && pre.W === box.width && pre.H === box.height && pre.left === box.left && pre.top === box.top) return pre;
            if (pre) { pre.host.remove(); pre = null; }
            const host = document.createElement('div');
            host.className = 'hn-pre';
            host.setAttribute('aria-hidden', 'true');
            host.style.left = `${box.left}px`;
            host.style.top = `${box.top}px`;
            host.style.width = `${box.width}px`;
            host.style.height = `${box.height}px`;
            document.body.appendChild(host);
            pre = { host, base: r, at: nowMs(), W: box.width, H: box.height, left: box.left, top: box.top, places: new Map() };
            return pre;
        };
        // Kopie místa (bez id a akcí, nejde na ni klepnout) v vrstvě .hn-pre; null, když nejde postavit
        const prePlace = (place) => {
            const p = preHost();
            if (!p || !isHome(place)) return null;
            const have = p.places.get(place);
            if (have) return have;
            // Obrazovka, ze které hráč právě přijel (switchTo): stačí ji přesunout, nic se znovu nestaví
            const back = preBack;
            if (back && back.base === p.base && back.place === place) {
                preBack = null;
                const el = stripGhost(back.el);
                el.classList.remove('relative');
                el.classList.add('absolute', 'inset-0');
                el.style.transform = PRE_PARK(p.W);
                el.hnDecoded = true;
                p.host.appendChild(el);
                p.places.set(place, el);
                return el;
            }
            const saved = { view, dropIn, invTab, invOf, levels: { ...levels }, events: pendingEvents.length };
            let html = '';
            try {
                view = place;
                html = place === 'nest' ? nestHtml() : nestHtml(place);
            } catch (error) {
                html = '';
            } finally {
                view = saved.view;
                dropIn = saved.dropIn;
                invTab = saved.invTab;
                invOf = saved.invOf;
                Object.keys(levels).forEach(key => { delete levels[key]; });
                Object.assign(levels, saved.levels);
            }
            const box = document.createElement('div');
            box.innerHTML = html;
            const el = box.firstElementChild;
            if (!el) return null;
            [el, ...el.querySelectorAll('.fade-in')].forEach(node => node.classList.remove('fade-in'));
            el.querySelectorAll('[data-progress]').forEach(bar => { bar.style.width = `${bar.dataset.progress}%`; });
            el.querySelectorAll('[data-scale]').forEach(node => { node.style.setProperty('--hn-scale', node.dataset.scale); });
            // Ukazatele potřeb rovnou na hodnotě (kopie se neplní)
            el.querySelectorAll('[data-fill]').forEach(node => { const value = Number(node.dataset.fill) / 100; node.style.setProperty('--p', value); node.style.setProperty('--p0', value); });
            deps.renderIcons(el);
            tint(el);
            placeScene(el);
            el.classList.remove('relative');
            el.classList.add('absolute', 'inset-0');
            el.style.transform = PRE_PARK(p.W);
            p.host.appendChild(el);
            if (place !== 'nest') fitScene(el);
            fitScene(el, '[data-nest-decor], [data-nest-layer], .hn-amb[data-nest-scene]');
            stripGhost(el);
            const decodes = [...el.querySelectorAll('img')].map(i => (i.decode ? i.decode().catch(() => {}) : null)).filter(Boolean);
            el.hnReady = Promise.all(decodes).then(() => { el.hnDecoded = true; });
            p.places.set(place, el);
            // Příprava mohla dopočítat stav (Nest.settle): události ukázat hned, jako po vykreslení
            if (pendingEvents.length > saved.events) showEvents();
            return el;
        };
        const preOrder = () => {
            const places = shownPlaces(load());
            const i = places.indexOf(here());
            if (i < 0 || places.length < 2) return [];
            const n = places.length;
            const near = [places[(i + 1) % n], places[(i - 1 + n) % n]];
            return [...new Set([...near, ...places.filter(p => p !== here())])];
        };
        // Po vykreslení místa: v klidu postavit kopie ostatních míst (nejdřív sousedů), po jednom místě na jedno volné okno
        const preStep = () => {
            preTimer = 0;
            if (!isHome(view) || !root() || calm()) return;
            if (busy || slide || trip || swipe) { preTimer = setTimeout(preStep, 700); return; }
            const missing = preOrder().find(place => !(pre && pre.base === root() && pre.places.has(place)));
            if (!missing) return;
            const run = () => {
                preIdle = 0;
                if (!isHome(view) || !root() || calm()) return;
                if (busy || slide || trip || swipe) { preTimer = setTimeout(preStep, 700); return; }
                try { prePlace(missing); } catch (error) { /* příprava je jen pro plynulost */ }
                preTimer = setTimeout(preStep, 60);
            };
            if (typeof requestIdleCallback === 'function') preIdle = requestIdleCallback(run, { timeout: 2000 }); else preTimer = setTimeout(run, 50);
        };
        const preSchedule = () => { preCancel(); preTimer = setTimeout(preStep, 900); };

        // ----- Posun mezi místy: živá obrazovka odjede, hotová kopie cíle přijede, pak se cíl vykreslí pod kopií -----
        // drag = { dx, into } po tahu prstem (dojede jen zbytek cesty z posunu dx)
        const switchTo = (to, dir = 1, drag = null) => {
            if (!drag) { finishSlide(); finishTrip(); }
            const wrap = root();
            const x0 = drag ? drag.dx : 0;
            if (!isHome(to) || !isHome(view) || calm() || !wrap || typeof document === 'undefined' || !document.body || !document.body.animate) {
                if (wrap && drag) { wrap.style.transform = ''; wrap.style.willChange = ''; }
                switchGhost(to, dir, calm() ? 0 : x0);
                return;
            }
            finishSlide();
            finishTrip();
            const into = (drag && drag.into && pre && drag.into.parentNode === pre.host) ? drag.into : prePlace(to);
            const p = pre;
            if (!into || !p) {
                if (drag) { wrap.style.transform = ''; wrap.style.willChange = ''; }
                switchGhost(to, dir, x0);
                return;
            }
            const W = p.W;
            const host = p.host;
            p.places.forEach(el => { if (el !== into) el.style.transform = PRE_PARK(W); });
            into.style.transform = `translateX(${dir * W + x0}px)`;
            wrap.style.willChange = 'transform';
            wrap.style.transform = x0 ? `translateX(${x0}px)` : '';
            host.dataset.nestSwitch = to;
            const anims = [];
            let done = false;
            let frame = 0;
            const end = () => {
                if (done) return;
                done = true;
                if (frame) cancelAnimationFrame(frame);
                if (slide === end) slide = null;
                host.removeEventListener('pointerdown', end);
                delete host.dataset.moving;
                // Kopie cíle zůstane přesně na místě, dokud se pod ní nevykreslí skutečná obrazovka (pak zmizí)
                into.style.transform = 'translateX(0)';
                anims.forEach(a => { try { a.cancel(); } catch (e) { /* už skončila */ } });
                if (pre === p) pre = null;
                const fromPlace = here();
                view = to;
                lastHome = to;
                render();
                const next = root();
                if (next) [next, ...next.querySelectorAll('.fade-in')].forEach(el => el.classList.remove('fade-in'));
                // Odjetá obrazovka je hotová kopie místa, odkud hráč přijel: poslouží pro cestu zpátky (přejetí opačným směrem), do vrstvy
                // připravených míst se vloží až v klidu, nebo hned při dalším tahu (prePlace)
                if (next && isHome(view) && !calm() && wrap !== next && fromPlace !== to) {
                    wrap.style.willChange = '';
                    preBack = { place: fromPlace, el: wrap, base: next };
                }
                if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => requestAnimationFrame(() => host.remove()));
                else host.remove();
            };
            slide = end;
            const start = () => {
                if (done) return;
                // Klepnutí během posunu ho dokončí hned
                host.dataset.moving = '1';
                host.addEventListener('pointerdown', end);
                // Po tahu prstem dojede jen zbytek cesty (kratší doba, bez rozjezdu)
                const rest = Math.max(0.15, 1 - Math.abs(x0) / W);
                const timing = x0 ? { duration: Math.round(Math.max(260, 620 * rest)), easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'both' } : { duration: SWITCH_MS, easing: 'cubic-bezier(0.55, 0, 0.25, 1)', fill: 'both' };
                anims.push(wrap.animate([{ transform: `translateX(${x0}px)` }, { transform: `translateX(${-dir * W}px)` }], timing));
                anims.push(into.animate([{ transform: `translateX(${dir * W + x0}px)` }, { transform: 'translateX(0)' }], timing));
                anims[1].onfinish = end;
            };
            // Kopie připravená předem má obrázky dekódované: rozjezd hned (po puštění prstu bez zastavení). Čerstvě postavená
            // počká na dekódování (nejvýš 600 ms) a na jeden snímek, ať se vrstva vykreslí dřív, než se pohne.
            if (into.hnDecoded) { start(); return; }
            Promise.race([into.hnReady || Promise.resolve(), new Promise(resolve => setTimeout(resolve, 600))]).then(() => {
                if (done) return;
                frame = requestAnimationFrame(() => { frame = 0; start(); });
            });
        };
        // ----- Přejetí prstem mezi hnízdy (oddíl 25): na scéně tah doleva = další místo v pořadí teček, doprava = předchozí (dokola).
        // Obrazovka jde za prstem a těsně vedle ní předem připravená kopie sousedního místa (jen transform), po puštění za čtvrtinou
        // šířky (nebo rychlým švihem) dojede switchTo na sousední místo, jinak se obě vrátí. Tah se rozhodne až po 10 px: svisle =
        // posouvání stránky (scéna má touch-action: pan-y), vodorovně = swipe. Netýká se cedulek a tlačítek scény ani tažení věcí
        // z inventáře (začíná pod scénou); z tvora jde přejet také, klepnutí po přejetí se zahodí (pomazlení podržením se pohybem
        // zruší samo). Na kraji pořadí se obrazovka jen pružně pohne. Při „omezit pohyb“ se přepne hned.
        const SWIPE_SKIP = 'button:not([data-nest-creature]), a, input, [data-care-drag], [data-cure-drag], [data-place-switch]';
        let swipe = null;
        const swipeNeighbors = () => {
            const places = shownPlaces(load());
            const i = places.indexOf(here());
            // Dokola: z prvního místa přejetí doprava vede na poslední, z posledního doleva zpátky na první
            if (i < 0 || places.length < 2) return { prev: '', next: '' };
            return { prev: places[(i - 1 + places.length) % places.length], next: places[(i + 1) % places.length] };
        };
        // Kopie sousedního místa vedle obrazovky (dx < 0: další místo zprava, jinak předchozí zleva)
        const swipePeek = (s) => {
            const el = s.dx < 0 ? s.nextEl : s.prevEl;
            const other = s.dx < 0 ? s.prevEl : s.nextEl;
            if (other && other !== el) other.style.transform = PRE_PARK(s.width);
            if (el) el.style.transform = `translateX(${(s.dx < 0 ? s.width : -s.width) + s.dx}px)`;
            return el;
        };
        const swipeEnd = (event, cancel = false) => {
            const s = swipe;
            swipe = null;
            if (!s || !s.on) return;
            const wrap = s.wrap;
            if (s.pointer !== undefined && s.stage.hasPointerCapture && s.stage.hasPointerCapture(s.pointer)) { try { s.stage.releasePointerCapture(s.pointer); } catch (e) { /* nic */ } }
            // Klepnutí, které by po přejetí vzniklo (na tvora), se zahodí
            s.stage.hnSwiped = nowMs();
            const dx = s.dx;
            const W = s.width;
            const fast = Math.abs(s.vx) > 0.6 && Math.abs(dx) > 30;
            const to = dx < 0 ? s.next : s.prev;
            const peek = dx < 0 ? s.nextEl : s.prevEl;
            if (!cancel && to && (Math.abs(dx) > W * 0.25 || fast)) {
                switchTo(to, dx < 0 ? 1 : -1, { dx: calm() ? 0 : dx, into: peek });
                return;
            }
            const reset = () => { wrap.style.transform = ''; wrap.style.willChange = ''; [s.prevEl, s.nextEl].forEach(el => { if (el) el.style.transform = PRE_PARK(W); }); };
            if (calm() || !wrap.animate) { reset(); return; }
            const timing = { duration: 260, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' };
            const back = wrap.animate([{ transform: `translateX(${dx}px)` }, { transform: 'translateX(0)' }], timing);
            wrap.style.transform = '';
            if (peek) {
                const side = dx < 0 ? W : -W;
                peek.animate([{ transform: `translateX(${side + dx}px)` }, { transform: `translateX(${side}px)` }], timing);
                peek.style.transform = `translateX(${side}px)`;
            }
            back.onfinish = () => { if (!swipe && !slide) reset(); };
        };
        if (deps.appContent && deps.appContent.addEventListener) {
            deps.appContent.addEventListener('pointerdown', (event) => {
                swipe = null;
                if (typeof event.button === 'number' && event.button > 0) return;
                const t = event.target && event.target.closest ? event.target : null;
                const stage = t && t.closest('[data-nest-stage][data-nest-swipe]');
                if (!stage || t.closest(SWIPE_SKIP) || busy || slide || !isHome(view)) return;
                const n = swipeNeighbors();
                if (!n.prev && !n.next) return;
                swipe = { stage, wrap: root(), x: event.clientX, y: event.clientY, t: nowMs(), dx: 0, vx: 0, on: false, pointer: event.pointerId, width: (pre && pre.base === root() && pre.W) || (root() && root().getBoundingClientRect().width) || 360, ...n };
            });
            deps.appContent.addEventListener('pointermove', (event) => {
                const s = swipe;
                if (!s || event.pointerId !== s.pointer) return;
                const dx = event.clientX - s.x;
                const dy = event.clientY - s.y;
                if (!s.on) {
                    if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { swipe = null; return; }
                    if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
                    s.on = true;
                    s.x0 = event.clientX;
                    try { s.stage.setPointerCapture(event.pointerId); } catch (e) { /* nic */ }
                    // Kopie sousedů (připravené v klidu; jinak se postaví teď) a obrazovka na vlastní vrstvě po dobu tahu
                    if (!calm()) {
                        preCancel();
                        try { s.prevEl = s.prev ? prePlace(s.prev) : null; s.nextEl = s.next ? prePlace(s.next) : null; } catch (e) { s.prevEl = null; s.nextEl = null; }
                        if (pre) s.width = pre.W;
                        if (s.wrap) s.wrap.style.willChange = 'transform';
                    }
                }
                const now = nowMs();
                s.vx = (dx - s.dx) / Math.max(1, now - s.t);
                s.t = now;
                // Na kraji pořadí (žádné místo tím směrem) jen pružný odpor
                s.dx = (dx < 0 ? s.next : s.prev) ? dx : dx * 0.25;
                if (!calm() && s.wrap) { s.wrap.style.transform = `translateX(${s.dx}px)`; swipePeek(s); }
                if (event.cancelable) event.preventDefault();
            });
            deps.appContent.addEventListener('pointerup', (event) => { if (swipe && event.pointerId === swipe.pointer) swipeEnd(event); });
            deps.appContent.addEventListener('pointercancel', (event) => { if (swipe && event.pointerId === swipe.pointer) swipeEnd(event, true); });
            // Klepnutí hned po přejetí (pustil prst na tvorovi) se nepočítá
            deps.appContent.addEventListener('click', (event) => {
                const stage = event.target && event.target.closest ? event.target.closest('[data-nest-stage]') : null;
                if (stage && stage.hnSwiped && nowMs() - stage.hnSwiped < 400) { stage.hnSwiped = 0; event.stopPropagation(); event.preventDefault(); }
            }, true);
        }
        // Šipky na klávesnici mezi místy (stejně jako přejetí, dokola): → další místo v pořadí teček, ← předchozí. Ne v okně,
        // v textovém poli ani s modifikátorem; jen na obrazovce hnízda či krmítka.
        if (typeof document !== 'undefined' && document.addEventListener) {
            document.addEventListener('keydown', (event) => {
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                if (!isHome(view) || busy || slide || swipe) return;
                const wrap = root();
                if (!wrap || !wrap.dataset || !wrap.dataset.nestScreen || !isHome(wrap.dataset.nestScreen)) return;
                const target = event.target;
                if (target && target.closest && target.closest('input, textarea, select, [contenteditable="true"], [role="slider"]')) return;
                if (['dialog-overlay', 'settings-overlay', 'fact-overlay', 'photo-zoom', 'photo-source', 'place-info', 'play-chooser', 'chest-overlay', 'season-overlay'].some(id => document.getElementById(id)) || document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
                const n = swipeNeighbors();
                const to = event.key === 'ArrowRight' ? n.next : n.prev;
                if (!to) return;
                event.preventDefault();
                if (deps.touch) deps.touch();
                switchTo(to, event.key === 'ArrowRight' ? 1 : -1);
            });
        }
        // Obrázky Vánočního krmítka (pozadí a tvor) se přednačtou, když je hráč v Hnízdě, ať posun nezačne s prázdnou scénou
        const preloadSwitch = () => {
            if (typeof Image === 'undefined' || !root()) return;
            try {
                const state = load();
                if (!Nest.krmitkoShown(state)) return;
                const tod = timeOfDay(pragueHour());
                const list = [Nest.sceneArt('krmitko', tod), Nest.sceneArt('nest', tod)];
                for (const place of Nest.HOMES) {
                    const id = Nest.homeId(state, place);
                    const c = id && state.c[id];
                    if (c) list.push(c.hatched ? Nest.owlArt(Nest.lookOf(c), Nest.phaseOf(c)) : Nest.eggArt(c.eg.s));
                }
                list.forEach(src => { if (!preloaded.has(src)) { const image = new Image(); image.decoding = 'async'; image.src = src; preloaded.set(src, { image, ready: (image.decode ? image.decode() : Promise.resolve()).then(() => true, () => false) }); } });
            } catch (error) { /* přednačtení je jen pro plynulost */ }
        };

        // ----- Navigace -----
        const render = () => {
            // Prázdné Vánoční krmítko se nenabízí (Nest.krmitkoShown): kdo by do něj zamířil (zpět z Tržnice), skončí v hnízdě v dubu
            if (view === 'krmitko' && !Nest.krmitkoShown(load())) { view = 'nest'; lastHome = 'nest'; }
            if (view === 'forest') paint(forestHtml(), 'forest');
            else if (view === 'market') paint(marketHtml(), 'market');
            else if (isHome(view) && view !== 'nest') paint(nestHtml(view), view);
            else paint(nestHtml(), 'nest');
        };
        const open = (name = 'nest') => {
            const state = load();
            if (!Nest.started(state)) {
                if (Nest.offerDue(state, today(), deps.playDays ? deps.playDays() : 0)) { openOffer(); return; }
                if (name === 'nest') { deps.showToast('Hnízdo zatím nemáš. Mudrlant ti brzy něco přinese.'); return; }
            }
            view = name;
            if (isHome(name)) lastHome = name;
            if (deps.touch) deps.touch();
            render();
            entryMarketSync();
        };
        const leave = () => { finishTrip(); finishSlide(); preDrop(); preBack = null; finishPage(); stopLife(); view = null; stopMorph(); busy = false; forestMove = ''; deps.renderHome(); };
        const back = () => { if (morph) { stopMorph(); return; } if (busy) return; if (view === 'forest' && forestMove) { forestMove = ''; render(); return; } if (view === 'forest') { finishPage(); travel('nest'); } else if (view === 'market') { view = lastHome; render(); } else if (isHome(view) && view !== 'nest') switchTo('nest', -1); else leave(); };
        const place = () => ({ icon: 'bird', art: null, text: view === 'forest' ? 'Soví les' : view === 'market' ? 'Tržnice' : view === 'krmitko' ? 'Vánoční krmítko' : isHome(view) && view !== 'nest' ? Nest.SITE_INFO[view].name : 'Hnízdo' });
        // Kam vede řádek na Dnes: tam, kde dnes něco čeká (krmítko, další hnízdo), jinak do hnízda v dubu
        const rowPlace = () => { const row = home(); return row && isHome(row.place) ? row.place : 'nest'; };

        const MINIGAMES = ['retezovka', 'skladacka', 'razeni', 'tajemna'];
        // Záznam z her pro schopnosti (app.js nestNote): správná odpověď (kapky v tématu, Moudrost), dohraná odvážná hra (Odvaha)
        const note = (kind, ctx = {}) => {
            try {
                const state = load();
                const result = Nest.note(state, kind, { today: today(), ...ctx });
                if (result.changed) save(result.state);
                return result.learned;
            } catch (error) { return []; }
        };
        // Nápověda parťáka v tréninku (app.js jen tam, kde Nest.hintAllowed): co umí v tématu, obrázek a použití
        const hint = (topic) => {
            try {
                const info = Nest.hintInfo(load(), topic, today());
                return info ? { ...info, art: Nest.owlArt(info.look, Math.max(1, info.phase)) } : null;
            } catch (error) { return null; }
        };
        const useHint = (topic) => {
            const result = Nest.useHint(load(), topic, today());
            if (result.ok) save(result.state);
            return result;
        };
        // Odměna z dohrané hry (app.js volá na konci hry); vrací udělenou odměnu, nebo null
        const reward = (game, ctx = {}) => {
            try {
                const loaded = load();
                if (!Nest.started(loaded)) return null;
                // Minihry dne se počítají do Hravosti (oddíl 23)
                const noted = MINIGAMES.includes(game) ? Nest.note(loaded, 'minihra', { today: today() }) : null;
                const state = noted && noted.changed ? noted.state : loaded;
                const result = Nest.reward(state, game, { today: today(), seed: deps.seed ? deps.seed() : '', now: now(), ...ctx });
                if (result.state !== loaded) save(result.state);
                if (!result.grant) return null;
                const g = result.grant;
                // Super vzácná a sváteční vejce (result.eggs) oslaví app.js (ctx.celebrate), jinak je ohlásí hláška
                const eggs = (result.eggs || []).map(egg => superNews(result.state, egg));
                const parts = Object.entries(g.i || {}).map(([id, n]) => `${Nest.ITEMS[id].name}${n > 1 ? ` ×${n}` : ''}`);
                if (g.e && !eggs.some(egg => egg.id === g.e)) parts.push('vzácné vejce');
                if (g.f) parts.push(`${g.f} peříček`);
                if (parts.length && !ctx.quiet) {
                    const title = game === 'kviz' ? 'Denní balíček do Hnízda' : 'Do Hnízda';
                    if (!rewardPop(title, g)) { if (deps.showToast) deps.showToast(`${title}: ${parts.join(', ')}`); }
                }
                if (eggs.length && deps.showToast && !ctx.celebrate && !ctx.quiet) deps.showToast(eggs.map(egg => `${egg.title}: ${egg.name}`).join(' · '));
                // Balíček karet za sérii 365 dní (oddíl 32): oslavu ukáže app.js
                const packs = (result.packs || []).map(key => packNews(result.state, key)).filter(Boolean);
                if ((eggs.length || packs.length) && isHome(view) && root() && !busy) render();
                return { ...g, eggs, packs };
            } catch (error) { return null; }
        };
        // Odměna ze hry s ikonkami (přání hráče: hned vidět, co přesně přišlo): malá karta dole nad lištou, věci v ní naskočí jedna po
        // druhé (fronta ikonek s počtem), po chvíli zmizí, klepnutí ji zavře hned. Další odměna nahradí předchozí. Bez DOMu vrací false
        // (pak stačí textová hláška). Žádné inline styly (CSP): zpoždění naskočení přes style.setProperty.
        const POP_MS = 3600;
        let popTimer = 0;
        const rewardPop = (title, g) => {
            if (typeof document === 'undefined' || !document.body) return false;
            const list = Object.entries(g.i || {}).filter(([id]) => Nest.ITEMS[id]).map(([id, n]) => ({ src: Nest.itemArt(id), n, name: Nest.ITEMS[id].name }));
            if (g.e) list.push({ src: `${ART}/vejce-perite.webp`, n: 1, name: 'Vzácné vejce' });
            if (g.f) list.push({ src: `${ART}/pericko.webp`, n: g.f, name: plural(g.f, 'peříčko', 'peříčka', 'peříček'), feather: true });
            if (!list.length) return false;
            const old = document.getElementById('nest-reward-pop');
            if (old) old.remove();
            clearTimeout(popTimer);
            const box = document.createElement('div');
            box.id = 'nest-reward-pop';
            box.setAttribute('role', 'status');
            box.className = 'hn-reward-pop fixed bottom-24 left-1/2 z-[70] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl bg-white/95 px-3 py-2 text-center shadow-xl ring-1 ring-amber-200 dark:bg-slate-800/95 dark:ring-slate-600';
            const shown = list.slice(0, 8);
            box.innerHTML = `<p class="text-xs font-bold text-amber-800 dark:text-amber-200">${esc(title)}</p>
                <div class="mt-1 flex flex-wrap items-end justify-center gap-1.5">${shown.map((x, i) => `<span class="hn-reward-item relative inline-flex h-11 w-11 items-center justify-center" data-pop-i="${i}" title="${esc(x.name)}"><img src="${esc(x.src)}" alt="" draggable="false" class="h-full w-full object-contain">${x.n > 1 ? `<span class="absolute -bottom-0.5 -right-1 rounded-full bg-amber-500 px-1 text-[0.65rem] font-bold leading-4 text-white">×${x.n}</span>` : ''}</span>`).join('')}</div>
                <span class="sr-only">${esc(list.map(x => (x.n > 1 && !x.feather ? `${x.name} ×${x.n}` : x.name)).join(', '))}</span>`;
            box.querySelectorAll('[data-pop-i]').forEach(el => el.style.setProperty('--hn-pop-delay', `${0.12 + Number(el.dataset.popI) * 0.11}s`));
            const close = () => { clearTimeout(popTimer); box.classList.add('hn-reward-pop-out'); setTimeout(() => box.remove(), 260); };
            box.addEventListener('click', close);
            document.body.appendChild(box);
            popTimer = setTimeout(close, POP_MS + shown.length * 110);
            return true;
        };
        // Oslava super vzácného vejce: nadpis podle důvodu (série, štěstí, svátek, lepší věc, turnaj), text s nápovědou, obrázek vejce
        const superNews = (state, egg) => {
            const eg = state.c[egg.id].eg;
            const shape = Nest.EGG_SHAPES[eg.s];
            const [kind, streak] = egg.key && /^(dnes-)?serie\|/.test(egg.key) ? egg.key.split('|') : ['', ''];
            const game = kind === 'dnes-serie' ? 'Dnešních otázek' : 'Kvízu dne';
            // Vzácné vejce za 30 dní série (není super vzácné): jen nadpis a sklad
            if (!Nest.isSuperEgg(eg)) return { id: egg.id, why: egg.why, name: Nest.eggName(eg), title: `Vzácné vejce za ${streak} dní ${game}`, text: `${Nest.eggName(eg)} čeká ve skladu v Hnízdě.`, art: eggImg(eg, 'h-20 w-20 -my-4 shrink-0 drop-shadow-lg') };
            const title = egg.why === 'svatek' ? `${shape.name} k svátkům`
                : streak ? `Super vzácné vejce za ${streak} dní ${game}`
                : 'Super vzácné vejce!';
            // Vánoční vejce jde rovnou do Vánočního krmítka (dospělý obyvatel krmítka se přestěhoval do lesa), s dvěma dečkami
            const moved = egg.moved && state.c[egg.moved] ? state.c[egg.moved] : null;
            const text = egg.place === 'krmitko'
                ? `${shape.name} je ve Vánočním krmítku v Hnízdě, hned vedle hnízda. Mudrlant k němu přidal 2 dečky na zahřátí.${moved ? ` ${moved.name || 'Hýlek'} se ${fem(moved, 'přestěhovala', 'přestěhoval')} do Sovího lesa.` : ''} ${Nest.eggHint(state.c[egg.id])}`
                : Nest.placeOf(state.c[egg.id]) === 'krmitko'
                    ? `${shape.name} čeká ve skladu v Hnízdě, dokud krmítko nebude volné. Nikdy nevychladne. ${Nest.eggHint(state.c[egg.id])}`
                    : `${shape.name} čeká ve skladu v Hnízdě a nikdy nevychladne. ${shape.hint}`;
            return { id: egg.id, why: egg.why, name: shape.name, title, text, art: eggImg(eg, 'h-20 w-20 -my-4 shrink-0 drop-shadow-lg') };
        };

        // Umístění v turnaji (app.js volá po skončení turnaje): vítěz často vzácné vejce do skladu, jinak peříčka; vrací odměnu, nebo null
        const tournament = (ctx = {}) => {
            try {
                const state = load();
                if (!Nest.started(state)) return null;
                const result = Nest.tournamentReward(state, { today: today(), seed: deps.seed ? deps.seed() : '', now: now(), ...ctx });
                if (!result.grant) return null;
                save(result.state);
                const g = result.grant;
                const where = g.place === 1 ? 'Za vítězství v turnaji' : `Za ${g.place}. místo v turnaji`;
                // Vejce oslaví app.js (ctx.celebrate, obrázek vejce v art), jinak stačí hláška
                const eg = g.e ? result.state.c[g.e].eg : null;
                if (deps.showToast && !(g.e && ctx.celebrate)) deps.showToast(g.e ? `${where}: ${g.super ? `super vzácné vejce (${Nest.eggName(eg)})` : 'vzácné vejce'} do skladu v Hnízdě` : `${where}: ${g.f} peříček do Hnízda`);
                if (isHome(view) && root() && !busy) render();
                return { ...g, name: eg ? Nest.eggName(eg) : '', hint: g.super ? Nest.EGG_SHAPES[eg.s].hint : '', art: eg ? eggImg(eg, 'h-20 w-20 -my-4 shrink-0 drop-shadow-lg') : '' };
            } catch (error) { return null; }
        };

        // Truhla Mudrlanta nebo Zlatá truhla (app.js po otevření): tu a tam vejce do skladu v Hnízdě; vrací odměnu, nebo null
        const chest = (ctx = {}) => {
            try {
                const state = load();
                if (!Nest.started(state)) return null;
                const result = Nest.chestReward(state, { today: today(), seed: deps.seed ? deps.seed() : '', now: now(), ...ctx });
                if (!result.grant) return null;
                save(result.state);
                const g = result.grant;
                const eg = g.e ? result.state.c[g.e].eg : null;
                if (isHome(view) && root() && !busy) render();
                return { ...g, name: eg ? Nest.eggName(eg) : '', decoName: g.deco ? Nest.ITEMS[g.deco].name : '', art: eg ? eggImg(eg, 'h-20 w-20 -my-4 shrink-0 drop-shadow-lg') : g.pack && Pack ? Pack.packIcon('zlata', 'h-20 w-[3.6rem] -my-4 shrink-0 drop-shadow-lg') : '' };
            } catch (error) { return null; }
        };

        // Půlnoční výzva (app.js po splněné výzvě): Novoroční vejce jednou za Silvestr do prázdného hnízda, jinak do skladu; vrací odměnu, nebo null
        const midnight = (ctx = {}) => {
            try {
                const result = Nest.midnightReward(load(), { today: today(), now: now(), ...ctx });
                if (!result.grant) return null;
                save(result.state);
                const eg = result.state.c[result.grant.id].eg;
                if (isHome(view) && root() && !busy) render();
                return { ...result.grant, name: Nest.eggName(eg), hint: Nest.eggHint(result.state.c[result.grant.id]), art: eggImg(eg, 'h-20 w-20 -my-4 shrink-0 drop-shadow-lg') };
            } catch (error) { return null; }
        };
        const midnightDone = (season) => { try { return Nest.midnightDone(load(), season); } catch (error) { return false; } };

        // ----- Balíček karet (oddíl 32, nest-pack.js): roztržení obalu, 5 karet rubem nahoru vedle sebe, odhalení klepnutím (nest-reveal.js),
        // volba jednoho tvora (Nest.openPack: vejce do volného hnízda, jinak do skladu). Zavřené okno nic nevybere: balíček počká. -----
        const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
        const packSub = (pv) => {
            const id = pv.key.split('|')[1] || '';
            if (pv.kind === 'mistr') return deps.topicName ? deps.topicName(id) || '' : '';
            if (pv.kind === 'liga' && /^\d{4}-\d{2}$/.test(id)) return `${MONTHS[Number(id.slice(5)) - 1]} ${id.slice(0, 4)}`;
            return '';
        };
        let packFx = [];
        let packUrls = [];
        let packRun = 0;
        const stopPack = () => { packFx.forEach(fx => { if (fx) fx.stop(); }); packFx = []; };
        const dropPackUrls = () => { for (const url of packUrls) { try { URL.revokeObjectURL(url); } catch (e) { /* nic */ } } packUrls = []; };
        const openPack = (key = '') => {
            if (!Pack) return false;
            const pending = Nest.pendingPacks(load());
            const packKey = key && pending.includes(key) ? key : pending[0];
            if (!packKey) return false;
            stopPack();
            dropPackUrls();
            const run = ++packRun;
            const pv = Nest.packView(load(), packKey);
            const arts = pv.cards.map(card => Nest.owlArt(card.sp, 5));
            // Líc = hotová karta ze Sbírky karet (oddíl 32): stejná data jako po otevření (Pack.previewCards, nest.js sbCardData), kreslí
            // ji nest-card.js v jejím stylu. Kreslí se předem (od otevření okna, během roztržení), jedna po druhé s pauzou a ne během tahu
            // prstem; do nakreslení zástupce (tvor na barevném přechodu). Otočení počká na nakreslený líc (nest-reveal.js ready).
            const looks = Pack.previewCards(load(), packKey, today());
            pv.cards.forEach((card, k) => { const d = looks[k]; card.style = d ? d.card : ''; card.serial = d ? d.serial : ''; });
            const urls = [];
            const readyFns = [];
            const readies = pv.cards.map((card, k) => new Promise(resolve => { readyFns[k] = resolve; }));
            const flipped = new Set();
            let phase = 'closed';
            let active = 0;
            let confirm = false;
            let row = null;
            let overlay = null;
            const box = () => overlay && overlay.querySelector('[data-pack], [data-pack-cards], [data-pack-done]');
            const swap = (html) => {
                const old = box();
                if (!old) return null;
                old.insertAdjacentHTML('afterend', html);
                old.remove();
                const fresh = box();
                if (fresh && deps.renderIcons) deps.renderIcons(fresh);
                return fresh;
            };
            const paintChoose = () => {
                const host = overlay && overlay.querySelector('[data-pack-choose]');
                if (!host) return;
                const st = { card: pv.cards[active], flipped: flipped.has(active), all: flipped.size >= pv.cards.length, confirm };
                host.innerHTML = Pack.chooseHtml(st);
                if (deps.renderIcons) deps.renderIcons(host);
                const say = overlay.querySelector('[data-pack-say]');
                if (say) say.textContent = Pack.sayText(st);
                // Štítky pod kartami: vzácnost stylu karty (po otočení) a vzácnost tvora
                const tags = overlay.querySelector('[data-pack-tags]');
                if (tags) tags.innerHTML = Pack.tagsHtml(st.card, st.flipped);
            };
            // Nakreslená karta k-tá na líc (přes zástupce)
            const putFace = (k) => {
                const face = overlay && overlay.querySelector(`[data-pack-slot="${k}"] .hn-pack-face`);
                if (!face || !urls[k] || face.querySelector('[data-pack-face-card]')) return;
                face.insertAdjacentHTML('beforeend', Pack.faceCardHtml(urls[k], pv.cards[k]));
                face.dataset.ready = '';
            };
            // Kreslení karet předem: aktivní (první) karta první, pak další; pauza mezi kartami, během tahu prstem se čeká
            const pausePack = (ms = 0) => new Promise(resolve => (!ms && window.requestIdleCallback ? window.requestIdleCallback(() => resolve(), { timeout: 160 }) : setTimeout(resolve, ms || 16)));
            const live = () => run === packRun && overlay && overlay.isConnected && phase !== 'done';
            const shrinkCard = (big) => new Promise(resolve => {
                const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
                const w = Math.min(big.width, Math.round(Math.min(window.innerWidth || 400, 448) * 0.8 * dpr));
                const small = document.createElement('canvas');
                small.width = w;
                small.height = Math.round(w * big.height / big.width);
                const g = small.getContext('2d');
                g.imageSmoothingQuality = 'high';
                g.drawImage(big, 0, 0, small.width, small.height);
                small.toBlob(blob => resolve(blob || null), 'image/webp', 0.9);
            });
            const prepFaces = async () => {
                for (let k = 0; k < pv.cards.length; k++) {
                    await pausePack();
                    while (live() && overlay.querySelector('[data-pack][data-pack-drag]')) await pausePack(120);
                    if (!live() || !Card || !looks[k]) { readyFns[k](); continue; }
                    try {
                        const blob = await shrinkCard(await Card.render(looks[k], { style: looks[k].card }));
                        if (blob && run === packRun) {
                            const url = URL.createObjectURL(blob);
                            packUrls.push(url);
                            const im = new Image();
                            im.src = url;
                            await im.decode().catch(() => {});
                            urls[k] = url;
                            putFace(k);
                        }
                    } catch (error) { /* zůstane zástupce */ }
                    readyFns[k]();
                }
            };
            // Klepnutí na otočenou kartu ji zvětší (jako v albu: nest-binder.js zoomHtml, otáčení prstem nest-tilt.js, živé vrstvy
            // nejvzácnějších stylů previewInto); Zpět ke kartám, Escape nebo klepnutí vedle ji vrátí
            let zoom = null;
            const zoomKey = (event) => { if (zoom && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeZoom(); } };
            const closeZoom = () => {
                if (!zoom) return;
                const el = zoom;
                zoom = null;
                document.removeEventListener('keydown', zoomKey, true);
                el.classList.add('hn-zoom-out');
                setTimeout(() => el.remove(), calm() ? 10 : 260);
            };
            const zoomCard = (k) => {
                const d = looks[k];
                if (!d || !Binder || !Card || zoom || !overlay) return;
                const label = `Sběratelská karta: ${d.species}, ${Nest.Cards.tierName(Nest.Cards.tierOf(d.card))}`;
                const holder = document.createElement('div');
                holder.innerHTML = Binder.zoomHtml({ key: `balicek|${k}`, label, tier: Nest.Cards.tierOf(d.card) }, '', { text: 'Zpět ke kartám', icon: 'chevron-left' });
                zoom = holder.firstElementChild;
                zoom.dataset.packZoom = String(k);
                if (calm()) zoom.classList.add('hn-zoom-calm');
                overlay.appendChild(zoom);
                if (deps.renderIcons) deps.renderIcons(zoom);
                zoom.addEventListener('click', (event) => { event.stopPropagation(); if (event.target.closest('[data-zoom-close]')) closeZoom(); });
                if (Tilt) Tilt.zoom(zoom.querySelector('[data-zoom-card]'), { calm: calm() });
                const box = zoom.querySelector('[data-zoom-box]');
                if (urls[k]) box.innerHTML = `<img src="${esc(urls[k])}" alt="" class="hn-zoom-low" draggable="false">`;
                Promise.resolve(previewInto(box, d, d.card, `Sběratelská karta: ${d.species}`)).catch(() => {});
                document.addEventListener('keydown', zoomKey, true);
                const focus = zoom.querySelector('[data-zoom-close].btn-3d-light');
                if (focus) focus.focus({ preventScroll: true });
            };
            // Výška řady karet tak, aby se okno vešlo bez posouvání a karta byla co největší (další karta vpravo vykukuje)
            const fitRow = () => {
                if (!row || !row.isConnected || !overlay) return;
                const panel = overlay.firstElementChild;
                let h = Math.max(200, Math.min(Math.round(row.clientWidth * 0.78 * 1.4) + 8, Math.round(window.innerHeight * 0.66), 540));
                row.style.setProperty('--hn-pack-h', `${h}px`);
                const over = panel ? panel.scrollHeight - panel.clientHeight : 0;
                if (over > 0) { h = Math.max(170, h - over); row.style.setProperty('--hn-pack-h', `${h}px`); }
                const slot = row.querySelector(`[data-pack-slot="${active}"]`);
                if (slot) row.scrollLeft = slot.offsetLeft - (row.clientWidth - slot.offsetWidth) / 2;
            };
            let fitWait = 0;
            const onResize = () => {
                if (!row || !row.isConnected) { window.removeEventListener('resize', onResize); return; }
                clearTimeout(fitWait);
                fitWait = setTimeout(fitRow, 150);
            };
            const setActive = (i) => {
                const next = Math.max(0, Math.min(pv.cards.length - 1, i));
                if (next !== active) confirm = false;
                active = next;
                overlay.querySelectorAll('[data-pack-slot]').forEach(slot => { if (Number(slot.dataset.packSlot) === active) slot.dataset.active = ''; else delete slot.dataset.active; });
                overlay.querySelectorAll('[data-pack-dot]').forEach(dot => { const k = Number(dot.dataset.packDot); dot.classList.toggle('hn-pack-dot-on', k === active); dot.classList.toggle('hn-pack-dot-seen', flipped.has(k)); });
                paintChoose();
            };
            // Posun řady tak, aby karta i byla uprostřed (posouvá se jen řada, ne okno)
            const goTo = (i) => {
                const k = Math.max(0, Math.min(pv.cards.length - 1, i));
                const slot = row && row.querySelector(`[data-pack-slot="${k}"]`);
                if (!slot) return;
                const r = row.getBoundingClientRect();
                const b = slot.getBoundingClientRect();
                row.scrollTo({ left: row.scrollLeft + (b.left - r.left) - (row.clientWidth - b.width) / 2, behavior: calm() ? 'auto' : 'smooth' });
                setActive(k);
            };
            const showCards = () => {
                if (!overlay || !overlay.isConnected || phase !== 'tear') return;
                phase = 'cards';
                const host = swap(Pack.cardsHtml(pv, arts, undefined, urls));
                if (!host) return;
                row = host.querySelector('[data-pack-row]');
                fitRow();
                window.addEventListener('resize', onResize);
                // Aktivní karta podle posunu řady (přejetí prstem s přichycením)
                let frame = 0;
                row.addEventListener('scroll', () => {
                    cancelAnimationFrame(frame);
                    frame = requestAnimationFrame(() => {
                        const r = row.getBoundingClientRect();
                        const mid = r.left + r.width / 2;
                        let best = active;
                        let dist = Infinity;
                        row.querySelectorAll('[data-pack-slot]').forEach(slot => { const b = slot.getBoundingClientRect(); const d = Math.abs(b.left + b.width / 2 - mid); if (d < dist) { dist = d; best = Number(slot.dataset.packSlot); } });
                        if (best !== active) setActive(best);
                    });
                }, { passive: true });
                row.addEventListener('keydown', (event) => { if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); goTo(active + (event.key === 'ArrowRight' ? 1 : -1)); } });
                packFx = pv.cards.map((card, i) => {
                    const slot = row.querySelector(`[data-pack-slot="${i}"]`);
                    return Reveal && slot ? Reveal.run(slot, { tier: Pack.backTier(card.tier), calm: calm(), ready: readies[i], onFlip: () => {
                        flipped.add(i);
                        sound(card.tier === 'super' || card.lux ? 'nestPet' : 'nest');
                        const dot = overlay.querySelector(`[data-pack-dot="${i}"]`);
                        if (dot) dot.classList.add('hn-pack-dot-seen');
                        if (i === active) paintChoose();
                    } }) : null;
                });
                setActive(0);
            };
            const tear = () => {
                if (phase !== 'closed') return;
                phase = 'tear';
                const host = overlay.querySelector('[data-pack]');
                if (host) host.dataset.packPhase = 'tear';
                sound('nest');
                setTimeout(showCards, calm() ? 450 : 1450);
            };
            // Roztržení tahem prstem (i myší) přes horní pás obalu (do Pack.TEAR_ZONE výšky), zleva doprava i zprava doleva: trhlina
            // sleduje prst (--hn-crack), pruh se odchlipuje podle ujeté dráhy (--hn-rip), za prstem odletují cáry fólie a telefon
            // krátce zabzučí. Po Pack.TEAR_DONE šířky se pruh utrhne (tear). Puštění dřív vrátí pruh a ukáže nápovědu; tah jinde
            // balíček neotevře. Proměnné jen přes style.setProperty (přísná CSP), cáry jen transform a opacity (src/input.css).
            let swallow = false;
            const bindTear = () => {
                const btn = overlay && overlay.querySelector('[data-pack-tear]');
                const host = overlay && overlay.querySelector('[data-pack]');
                if (!btn || !host) return;
                const bits = host.querySelector('[data-pack-bits]');
                let drag = null;
                const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (error) { /* bez vibrací */ } };
                const setVars = (rip, crack) => { host.style.setProperty('--hn-rip', rip.toFixed(3)); host.style.setProperty('--hn-crack', crack.toFixed(3)); };
                const rnd = (a, b) => a + Math.random() * (b - a);
                const bit = (x, y, dir) => {
                    if (!bits || calm() || bits.childElementCount > 18) return;
                    const el = document.createElement('i');
                    el.style.setProperty('left', `${x.toFixed(1)}px`);
                    el.style.setProperty('top', `${y.toFixed(1)}px`);
                    el.style.setProperty('--hn-dx', `${(rnd(0.3, 2.4) * -dir).toFixed(2)}rem`);
                    el.style.setProperty('--hn-dy', `${rnd(-3.4, -0.8).toFixed(2)}rem`);
                    el.style.setProperty('--hn-r', `${Math.round(rnd(-340, 340))}deg`);
                    el.addEventListener('animationend', () => el.remove(), { once: true });
                    bits.appendChild(el);
                    setTimeout(() => el.remove(), 1200);
                };
                const hintAgain = () => {
                    delete host.dataset.packHint;
                    void host.offsetWidth;
                    host.dataset.packHint = 'again';
                };
                const release = (event, cancel) => {
                    if (!drag || event.pointerId !== drag.id) return;
                    const d = drag;
                    drag = null;
                    delete host.dataset.packDrag;
                    if (phase !== 'closed') return;
                    const moved = Math.hypot(event.clientX - d.x0, event.clientY - d.y0) > 10;
                    if (d.dir || moved || cancel) {
                        // Puštěno před dotržením (nebo tah mimo vršek): pruh se vrátí, nápověda; následné klepnutí nic neotevře
                        swallow = true;
                        setTimeout(() => { swallow = false; }, 400);
                        setVars(0, 0);
                        hintAgain();
                    }
                };
                btn.addEventListener('pointerdown', (event) => {
                    if (phase !== 'closed' || drag || (event.pointerType === 'mouse' && event.button !== 0)) return;
                    const rect = btn.getBoundingClientRect();
                    const zone = (event.clientY - rect.top) / rect.height <= Pack.TEAR_ZONE;
                    drag = { id: event.pointerId, x0: event.clientX, y0: event.clientY, rect, zone, dir: 0, rip: 0, last: 0, buzzed: 0 };
                    try { btn.setPointerCapture(event.pointerId); } catch (error) { /* bez zachycení */ }
                });
                btn.addEventListener('pointermove', (event) => {
                    if (!drag || event.pointerId !== drag.id || !drag.zone || phase !== 'closed') return;
                    const { rect } = drag;
                    const dx = event.clientX - drag.x0;
                    if (!drag.dir) {
                        if (Math.abs(dx) < 8) return;
                        drag.dir = dx > 0 ? 1 : -1;
                        host.dataset.packRip = drag.dir > 0 ? 'r' : 'l';
                        host.dataset.packDrag = '';
                        delete host.dataset.packHint;
                        buzz(8);
                    }
                    const rip = Math.max(0, Math.min(1, drag.dir * dx / rect.width));
                    const at = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
                    drag.rip = Math.max(drag.rip, rip);
                    setVars(rip, drag.dir > 0 ? at : 1 - at);
                    // Cáry za prstem: s každými 4 % ujeté dráhy jeden nebo dva útržky, bzučení po 15 %
                    if (rip - drag.last >= 0.04) {
                        drag.last = rip;
                        const x = at * rect.width;
                        const y = Pack.TEAR_LINE * rect.height;
                        bit(x, y, drag.dir);
                        if (Math.random() < 0.5) bit(x, y, drag.dir);
                        if (rip - drag.buzzed >= 0.15) { drag.buzzed = rip; buzz(6); }
                    }
                    if (rip >= Pack.TEAR_DONE) {
                        const x = at * rect.width;
                        const y = Pack.TEAR_LINE * rect.height;
                        drag = null;
                        delete host.dataset.packDrag;
                        swallow = true;
                        setTimeout(() => { swallow = false; }, 400);
                        for (let k = 0; k < 6; k++) bit(x, y, k % 2 ? 1 : -1);
                        buzz(30);
                        tear();
                    }
                });
                btn.addEventListener('pointerup', (event) => release(event, false));
                btn.addEventListener('pointercancel', (event) => release(event, true));
            };
            const pick = (i) => {
                const result = Nest.openPack(load(), pv.key, i, today(), now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                stopPack();
                closeZoom();
                phase = 'done';
                const c = result.state.c[result.id];
                const where = Nest.SITES.includes(result.place) ? Nest.SITE_INFO[result.place].where : '';
                swap(Pack.doneHtml({ card: pv.cards[i], place: result.place, where, egg: eggImg(c.eg, 'h-24 w-24 shrink-0 drop-shadow-lg'), more: Nest.pendingPacks(result.state).length, lux: result.lux, cards: result.cards || 0 }));
                tint(overlay);
                sound('nest');
                // Scéna pod oknem hned ukáže nové vejce a cedulku s počtem zbylých balíčků (okno jde zavřít i křížkem)
                if (isHome(view) && root() && !busy) render();
            };
            overlay = dialog('Balíček karet', Pack.packHtml(pv, packSub(pv)), (event) => {
                // Klepnutí, Enter a mezerník balíček otevřou; klepnutí po tahu (dotrženém i puštěném dřív) se nepočítá
                if (event.target.closest('[data-pack-tear]')) { if (swallow) { swallow = false; return; } tear(); return; }
                const flip = event.target.closest('[data-reveal-flip]');
                if (flip) {
                    const slot = flip.closest('[data-pack-slot]');
                    const i = slot ? Number(slot.dataset.packSlot) : -1;
                    if (i < 0) return;
                    if (i !== active) { goTo(i); return; }
                    // Otočená karta se klepnutím zvětší; bez nest-reveal.js se karta jen otočí (záloha)
                    if (packFx[i]) { if (!packFx[i].tap() && flipped.has(i)) zoomCard(i); } else if (!flipped.has(i)) { flip.dataset.flipped = '1'; flipped.add(i); paintChoose(); } else zoomCard(i);
                    return;
                }
                const step = event.target.closest('[data-pack-step]');
                if (step) { goTo(active + Number(step.dataset.packStep)); return; }
                if (event.target.closest('[data-pack-cancel]')) { confirm = false; paintChoose(); return; }
                const pickBtn = event.target.closest('[data-pack-pick]');
                if (pickBtn && !pickBtn.disabled) {
                    if (!flipped.has(active)) return;
                    if (!pickBtn.dataset.sure && flipped.size < pv.cards.length) { confirm = true; paintChoose(); return; }
                    pick(active);
                    return;
                }
                if (event.target.closest('[data-pack-next]')) { openPack(); return; }
                // Oddíl 32: všech 5 karet je ve Sbírce karet v Albu
                if (event.target.closest('[data-pack-album]')) { openAlbum('sbirka'); return; }
                if (event.target.closest('[data-pack-close]')) deps.closeDialog();
            });
            if (overlay) overlay.dataset.packKey = packKey;
            bindTear();
            if (overlay) prepFaces();
            return Boolean(overlay);
        };
        const packCount = () => { try { return Nest.pendingPacks(load()).length; } catch (error) { return 0; } };
        const packNews = (state, key) => { const v = Nest.packView(state, key); return v ? { key, title: v.title, kind: v.kind, icon: Pack ? Pack.packIcon(v.kind, 'h-20 w-[3.6rem] -my-4 shrink-0 drop-shadow-lg') : '' } : null; };
        // Balíček za ligovou sezónu s Mistrem nebo za plné mistrovství tématu (app.js); vrací { key, title, kind, icon } nového, nebo null
        const grantPack = (ctx = {}) => {
            try {
                const state = load();
                if (!Nest.started(state)) return null;
                const result = Nest.packReward(state, { today: today(), seed: deps.seed ? deps.seed() : '', now: now(), ...ctx });
                if (!result.pack) return null;
                save(result.state);
                if (isHome(view) && root() && !busy) render();
                return packNews(result.state, result.pack);
            } catch (error) { return null; }
        };
        const actions = {
            'nest-open': () => open(rowPlace()),
            // Neotevřený balíček karet (oddíl 32): cedulka vpravo nahoře ve scéně
            'nest-pack': () => openPack(),
            // Cedulka na scéně: posun k dalšímu místu (zprava), nebo zpátky (zleva) podle pořadí míst Nest.HOMES
            'nest-switch': (button) => { const to = isHome(button.dataset.to) ? button.dataset.to : 'nest'; if (deps.touch) deps.touch(); switchTo(to, placeIndex(to) > placeIndex(here()) ? 1 : -1); },
            'nest-build': () => openBuild(),
            'nest-offer': () => openOffer(),
            // Inventář pod scénou: záložka (bez překreslení scény), karta věci (klepnutí = záloha přetažení), koupě chybějící věci
            'nest-tab': (button) => showTab(button.dataset.tab),
            'nest-use': (button) => useCard(button),
            'nest-buy-item': (button) => { if (buyNow(button.dataset.item)) render(); },
            'nest-pet': (button) => {
                const state = load();
                const id = hereId(state);
                if (!id || held(button)) return;
                if (!state.c[id].hatched) { sound('nestPet'); react('pet'); return; }
                petSave(id);
                if (!petOwl(button)) { sound('nestPet'); react('pet'); }
            },
            'nest-hatch': () => hatchNow(),
            'nest-menu': () => openMenu(),
            'nest-photo': () => openPhoto(),
            'nest-forest': () => { forestPick = ''; if (view === 'nest' && root()) travel('forest'); else if (isHome(view) && root()) switchTo('forest', 1); else open('forest'); },
            'nest-market': (button) => { if (button && button.dataset.tab) marketTab = button.dataset.tab; open('market'); },
            'nest-market-tab': (button) => { marketTab = button.dataset.tab; render(); },
            'nest-market-cat': (button) => { marketCat = button.dataset.cat; render(); },
            'nest-buy': (button) => confirmBuy(button.dataset.item),
            'nest-sell-item': (button) => { sellPick = null; confirmSellItem(button.dataset.item); },
            'nest-sell-page': (button) => { if (button.disabled) return; sellPage = Math.max(0, Number(button.dataset.page) || 0); render(); },
            'nest-buy-egg': (button) => confirmBuyEgg(button.dataset.offer),
            // Ze skladu do hnízda: s více prázdnými hnízdy se hráč vybere, kam (choosePlace), jinak rovnou
            'nest-to-nest': (button) => choosePlace(button.dataset.id, 'sklad', (target) => putEgg(button.dataset.id, target)),
            'nest-sell': (button) => confirmSell(button.dataset.id),
            // Profil tvora: jméno nad scénou v hnízdě, vejce ve skladu (Tržnice)
            'nest-profile': (button) => openProfile(button.dataset.id),
            'nest-sit-end': () => openSit(),
            'nest-owl': (button) => {
                const id = button.dataset.id;
                if (forestMove) { if (id !== forestMove) movePerch(Number(button.dataset.slot)); return; }
                if (held(button)) return;
                // Rychlé další klepnutí na tutéž sovu (do Nest.PET_DECAY jako při hlazení v hnízdě) jen hladí a profil znovu
                // neotvírá; profil otevře jen první klepnutí, nebo klepnutí po delší pauze (hlášení hráče 2. 12. 2026)
                const prevCombo = combos.get(id);
                const tapAt = nowMs();
                const rapid = Boolean(prevCombo && tapAt >= prevCombo.at && tapAt - prevCombo.at <= Nest.PET_DECAY);
                petSave(id);
                // Klepnutí sovu pohladí, vybere (kartička dole s Dárkem a Do hnízda) a otevře její profil; další klepnutí na tutéž sovu
                // už les nepřekreslují (reakce se stupňují), podržení jen hladí
                if (forestPick !== id || !deps.appContent.querySelector('[data-forest-card]')) { forestPick = id; render(); }
                const again = deps.appContent.querySelector(`[data-action="nest-owl"][data-id="${id}"]`);
                if (again) { again.classList.add('hn-picked'); petOwl(again); }
                if (!rapid) openProfile(id);
            },
            'nest-gift': (button) => {
                const result = Nest.claimGift(load(), button.dataset.id, today());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                const g = result.grant || {};
                deps.showToast(`Dárek ze Sovího lesa: ${g.f ? `${g.f} peříček` : Object.keys(g.i || {}).map(id => Nest.ITEMS[id].name).join(', ')}`);
                sound('nest');
                render();
            },
            'nest-home': () => { if (deps.touch) deps.touch(); forestMove = ''; if (view === 'forest') { finishPage(); travel('nest'); } else { view = view === 'market' ? lastHome : 'nest'; render(); } },
            'nest-send': (button) => confirmSend(button.dataset.id),
            'nest-bring': (button) => choosePlace(button.dataset.id, 'forest', (target) => bring(button.dataset.id, target)),
            'nest-pick-egg': (button) => openPickEgg(button && isHome(button.dataset.place) ? button.dataset.place : 'nest'),
            // Kartička vybrané sovy zůstane (rozměry voliéry se při posunu nemění), posun stránky viz turnPage
            'nest-forest-page': (button) => turnPage(Number(button.dataset.dir) < 0 ? -1 : 1),
            'nest-perch': (button) => movePerch(Number(button.dataset.slot)),
            'nest-perch-cancel': () => { forestMove = ''; render(); },
            'nest-memories': () => openMemories(),
            // Kartička vybrané sovy v lese otevře její profil
            'nest-owl-info': (button) => openProfile(button.dataset.id)
        };
        // Vejce (nebo mládě od babičky) ze skladu do hnízda target ('' = první volné)
        const putEgg = (id, target) => {
            const result = Nest.moveToNest(load(), id, today(), now(), target);
            if (!result.ok) { deps.showToast(result.reason); return; }
            save(result.state);
            view = result.place;
            lastHome = view;
            dropIn = true;
            render();
        };
        // Dospělý z lesa domů: sova do hnízda (do dubu cestou s kamerou, jinam posunem), Vánoční tvor do krmítka
        const bring = (id, target) => {
            const result = Nest.bringHome(load(), id, today(), now(), target);
            if (!result.ok) { deps.showToast(result.reason); return; }
            save(result.state);
            sound('nest');
            const c = result.state.c[id];
            forestPick = '';
            // Vánoční tvor se vrací do krmítka (posun obrazovky), sova do hnízda cestou s kamerou
            if (result.place === 'krmitko') {
                deps.showToast(`${c.name || 'Hýlek'} je zpátky v krmítku.`);
                if (view === 'forest' && root()) switchTo('krmitko', -1);
                else { view = 'krmitko'; lastHome = view; render(); }
                return;
            }
            if (result.place !== 'nest') {
                deps.showToast(`${c.name || 'Sova'} je zpátky v hnízdě ${Nest.SITE_INFO[result.place].where}.`);
                if (view === 'forest' && root()) switchTo(result.place, -1);
                else { view = result.place; lastHome = view; render(); }
                return;
            }
            deps.showToast(`${c.name || 'Sova'} je zpátky v hnízdě.`);
            if (view === 'forest' && root()) { finishPage(); travel('nest', { id, sp: Nest.lookOf(c) }); }
            else { view = 'nest'; render(); }
        };
        // Na obrazovce Hnízda se překreslí po změně velikosti (voliéra drží poměr stran)
        if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', () => { if (view === 'forest' && root() && root().dataset.nestScreen === 'forest') fitForest(); else if (isHome(view) && root()) { fitScene(root()); fitScene(root(), '[data-nest-decor], [data-nest-layer]'); } });
        // Nenápadný čip u Režimů na záložce Hrát: hráč, který vejce odmítl, si ho může vzít později (true = ukázat)
        const offerChip = () => {
            try {
                const state = load();
                return !Nest.started(state) && state.offer.n > 0 && !Nest.offerDue(state, today(), deps.playDays ? deps.playDays() : 0);
            } catch (error) { return false; }
        };
        return { open, leave, back, place, home, reward, tournament, chest, midnight, midnightDone, actions, openPack, packCount, grantPack, tint, offerChip, note, hint, useHint, isOpen: () => view !== null, busy: () => busy, calm: () => !busy, view: () => view };
    };

    return { createController, timeOfDay, pragueHour };
});
