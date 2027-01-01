// Hnízdo: praskání vejce a líhnutí (docs/sovicka/76-praskani-a-lihnuti.md). Praskliny (tři vrstvy) a obecné skořápky jsou nakreslené
// na oválném vejci (ovalne-hladke). Hra je natáhne na změřený obrys vejce (OBRYS, scripts/vejce-obrys.py) a praskliny navíc ořízne
// maskou scény vejce, takže na menším, užším či nepravidelném vejci nic nepřesáhne okraj. Super vzácná vejce mají vlastní skořápky
// vyříznuté z vejce (Nest.shellArt), ty se nenatahují. Vlastní skořápky má i realistické vejce (oddíl 82), nabarvenému na nich zůstane
// nátěr. Líhnutí krok za krokem: vejce se zatřese a postupně praská, pak se vymění za holátko ve spodní skořápce a odlétající vršek
// (úlomky, jiskry, záblesk, peříčka), holátko vyskočí, spodní skořápka se sesune a zmizí, holátko poprvé mrkne. Holátko má od výměny
// svou velikost a místo jako po vykreslení (Nest.scaleOf, pelíšek domova), takže po líhnutí nic neposkočí. Obrázky holátka a skořápek
// se načtou už při klepnutí, ať se při výměně neobjeví pozdě.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestLihnutiUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Obrys vejce [x0, y0, x1, y1] v pixelech rámu 512 × 512 (maska scény vejce) a obdélníky vrstev prasklin 1–3 (na oválném vejci)
    // OBRYS-START (scripts/vejce-obrys.py, neupravovat ručně)
    const OBRYS = {
        'achatove': [119, 110, 393, 455],
        'ametystove': [120, 109, 391, 455],
        'balvanove': [109, 54, 403, 450],
        'bismutove': [124, 108, 388, 455],
        'bodlinkove': [113, 80, 399, 449],
        'bozske1': [125, 111, 387, 453],
        'bozske2': [125, 110, 388, 454],
        'bozske3': [124, 109, 388, 454],
        'bukove': [176, 82, 336, 448],
        'celadonove': [120, 110, 392, 453],
        'dubove': [151, 83, 361, 448],
        'dvojhlave': [119, 86, 393, 452],
        'ebenove': [120, 110, 392, 455],
        'erbovni': [108, 83, 404, 451],
        'fajansove': [125, 111, 387, 453],
        'filigranove': [123, 113, 390, 452],
        'goliasovo': [135, 109, 377, 449],
        'halloweenske': [115, 83, 397, 450],
        'hlubinne': [126, 112, 385, 450],
        'hrbolate': [113, 78, 399, 450],
        'jantarove': [177, 83, 336, 447],
        'kokon': [124, 194, 388, 450],
        'kovove': [116, 85, 396, 450],
        'kulate-hladke': [106, 84, 407, 447],
        'kulate-hvezdne': [114, 107, 399, 450],
        'kulate-kropenate': [104, 75, 408, 447],
        'kulate-mesicni': [131, 134, 381, 450],
        'kulate-mramorovane': [122, 105, 390, 451],
        'kulate-pruhovane': [123, 124, 389, 451],
        'kulate-puntikate': [113, 101, 398, 451],
        'lakove': [126, 115, 385, 449],
        'lazuritove': [122, 112, 390, 452],
        'ledove': [113, 86, 399, 451],
        'magmaticke': [106, 85, 406, 450],
        'malachitove': [123, 112, 389, 453],
        'nebeske': [114, 91, 398, 449],
        'nefritove': [110, 62, 402, 448],
        'novorocni': [116, 85, 396, 450],
        'obri': [97, 46, 415, 451],
        'obsidianove': [125, 108, 387, 455],
        'ohnive': [117, 84, 395, 449],
        'opalove': [124, 102, 388, 448],
        'otisky': [112, 86, 399, 450],
        'ovalne-girlandove': [122, 95, 390, 451],
        'ovalne-hladke': [114, 83, 398, 446],
        'ovalne-hvezdickove': [131, 124, 381, 451],
        'ovalne-klikate': [124, 102, 388, 451],
        'ovalne-kosoctverne': [126, 113, 386, 452],
        'ovalne-krajkove': [120, 92, 392, 452],
        'ovalne-kropenate': [108, 56, 403, 449],
        'ovalne-krystalove': [117, 97, 396, 451],
        'ovalne-kvetinove': [120, 95, 392, 451],
        'ovalne-listkove': [141, 144, 370, 452],
        'ovalne-mramorovane': [111, 76, 401, 451],
        'ovalne-mrazive': [119, 93, 393, 452],
        'ovalne-pavi': [136, 138, 376, 451],
        'ovalne-perlove': [133, 129, 379, 451],
        'ovalne-pruhovane': [102, 61, 408, 448],
        'ovalne-spiralove': [116, 72, 396, 451],
        'ovalne-vejirove': [131, 117, 381, 452],
        'ovalne-vitrazove': [121, 102, 391, 451],
        'ovalne-vlnkovane': [121, 93, 391, 451],
        'perite': [115, 81, 397, 451],
        'prirodni-agama': [143, 123, 369, 452],
        'prirodni-alkoun': [154, 122, 358, 451],
        'prirodni-americky': [116, 122, 397, 452],
        'prirodni-ara': [126, 122, 385, 452],
        'prirodni-barvirska': [126, 171, 386, 452],
        'prirodni-belavy': [117, 122, 395, 452],
        'prirodni-beruska': [183, 135, 329, 452],
        'prirodni-blakiston': [125, 122, 388, 452],
        'prirodni-bradaty': [124, 122, 387, 451],
        'prirodni-brhlik': [131, 122, 381, 451],
        'prirodni-brkoslav': [132, 124, 381, 450],
        'prirodni-brylaty': [120, 123, 392, 451],
        'prirodni-cap': [135, 122, 377, 452],
        'prirodni-cervenka': [136, 127, 376, 446],
        'prirodni-cetie': [135, 130, 377, 444],
        'prirodni-chameleon': [145, 122, 368, 452],
        'prirodni-chobotnice': [197, 116, 316, 452],
        'prirodni-cizek': [132, 124, 381, 450],
        'prirodni-dlask': [131, 124, 381, 450],
        'prirodni-drozd': [132, 122, 380, 451],
        'prirodni-dudek': [141, 122, 371, 451],
        'prirodni-dvoubarva': [126, 171, 387, 452],
        'prirodni-emu': [143, 123, 369, 451],
        'prirodni-gekon': [166, 122, 346, 452],
        'prirodni-golias': [141, 131, 371, 450],
        'prirodni-havran': [137, 123, 375, 452],
        'prirodni-holub': [135, 122, 376, 452],
        'prirodni-husa': [143, 122, 369, 452],
        'prirodni-jesterka': [148, 122, 364, 452],
        'prirodni-kachna': [136, 122, 376, 451],
        'prirodni-kakadu': [139, 122, 374, 451],
        'prirodni-kalous': [123, 122, 388, 452],
        'prirodni-kane': [118, 109, 395, 454],
        'prirodni-kareta': [111, 156, 401, 452],
        'prirodni-kivi': [148, 122, 364, 451],
        'prirodni-koi': [115, 162, 396, 448],
        'prirodni-kolibrik': [147, 122, 366, 452],
        'prirodni-konik': [143, 124, 368, 451],
        'prirodni-kos': [135, 122, 377, 452],
        'prirodni-krahujova': [127, 122, 384, 452],
        'prirodni-kralicek': [131, 124, 382, 450],
        'prirodni-kralici': [119, 123, 393, 451],
        'prirodni-krivka': [131, 124, 382, 450],
        'prirodni-krkavec': [142, 122, 370, 451],
        'prirodni-kulik': [145, 124, 367, 451],
        'prirodni-kulisek': [125, 122, 388, 452],
        'prirodni-kvesal': [118, 122, 394, 452],
        'prirodni-labut': [145, 122, 366, 452],
        'prirodni-lednacek': [114, 122, 399, 452],
        'prirodni-leguan': [139, 108, 374, 454],
        'prirodni-mandarinka': [133, 122, 379, 452],
        'prirodni-mandelik': [117, 122, 395, 452],
        'prirodni-mlok': [126, 171, 387, 451],
        'prirodni-mlynarik': [130, 126, 382, 448],
        'prirodni-modrinka': [131, 126, 381, 448],
        'prirodni-orel': [118, 108, 395, 454],
        'prirodni-palena': [127, 123, 384, 451],
        'prirodni-papuchalk': [140, 122, 373, 452],
        'prirodni-parukarka': [129, 126, 383, 448],
        'prirodni-pav': [133, 122, 379, 452],
        'prirodni-pelikan': [150, 122, 362, 452],
        'prirodni-penkava': [128, 122, 384, 452],
        'prirodni-plamenak': [154, 122, 358, 452],
        'prirodni-postolka': [128, 128, 384, 446],
        'prirodni-pustik': [121, 123, 391, 451],
        'prirodni-pustovka': [127, 122, 385, 452],
        'prirodni-rohac': [125, 122, 388, 452],
        'prirodni-rohatka': [125, 171, 387, 452],
        'prirodni-rosnicka': [125, 172, 387, 452],
        'prirodni-rousny': [121, 123, 391, 451],
        'prirodni-rumenice': [141, 156, 370, 452],
        'prirodni-snek': [124, 184, 388, 452],
        'prirodni-snezna': [125, 122, 386, 452],
        'prirodni-sojka': [136, 126, 375, 448],
        'prirodni-sokol': [130, 128, 381, 445],
        'prirodni-spacek': [138, 98, 375, 454],
        'prirodni-stehlik': [130, 122, 383, 451],
        'prirodni-straka': [139, 123, 374, 452],
        'prirodni-strakapoud': [130, 122, 382, 452],
        'prirodni-strasna': [125, 172, 387, 452],
        'prirodni-strizlik': [129, 96, 383, 454],
        'prirodni-svetluska': [138, 172, 374, 452],
        'prirodni-sycek': [117, 122, 395, 452],
        'prirodni-sykora': [129, 123, 384, 451],
        'prirodni-tarantule': [115, 165, 396, 452],
        'prirodni-tesarik': [179, 132, 333, 452],
        'prirodni-tinama': [126, 122, 387, 452],
        'prirodni-tlustozoby': [153, 124, 359, 450],
        'prirodni-trojbarva': [125, 171, 387, 452],
        'prirodni-trpaslici': [114, 122, 398, 452],
        'prirodni-tukan': [133, 123, 379, 452],
        'prirodni-uzovka': [166, 126, 346, 448],
        'prirodni-varan': [160, 122, 352, 452],
        'prirodni-vazka': [196, 116, 316, 451],
        'prirodni-virginsky': [116, 122, 397, 452],
        'prirodni-vlastovka': [142, 127, 371, 447],
        'prirodni-vlha': [121, 123, 391, 452],
        'prirodni-vlhovec': [137, 122, 376, 452],
        'prirodni-vrabec': [137, 122, 375, 452],
        'prirodni-vyr': [121, 123, 392, 451],
        'prirodni-vyrecek': [112, 122, 400, 452],
        'prirodni-zluva': [131, 98, 382, 454],
        'prirodni-zvonek': [131, 124, 381, 450],
        'protahle-hladke': [114, 65, 398, 447],
        'protahle-kropenate': [142, 100, 370, 451],
        'protahle-mramorovane': [163, 112, 349, 452],
        'protahle-plamenove': [138, 82, 374, 450],
        'protahle-pruhovane': [127, 101, 385, 450],
        'ricni': [123, 80, 389, 448],
        'rozetove': [122, 108, 390, 456],
        'rumenicove': [176, 82, 336, 448],
        'safirove': [96, 42, 416, 448],
        'slunecni': [114, 76, 398, 446],
        'sneci': [117, 166, 395, 449],
        'supinate': [114, 84, 398, 449],
        'svetelkujici': [120, 161, 392, 449],
        'turmalinove': [121, 110, 390, 454],
        'uhlove': [124, 93, 387, 449],
        'vanocni': [120, 84, 392, 451],
        'vazci': [176, 82, 336, 447],
        'veku': [112, 73, 400, 446],
        'velikonocni': [117, 89, 395, 450],
        'velke-hladke': [102, 55, 408, 448],
        'velke-kropenate': [94, 58, 413, 451],
        'velke-mandalove': [111, 73, 402, 451],
        'velke-mramorovane': [100, 64, 412, 452],
        'velke-pruhovane': [107, 92, 404, 452],
        'velke-srdickove': [129, 130, 384, 452],
        'vodni': [116, 82, 397, 447],
        'zkamenele': [117, 83, 395, 450],
        'zlate': [114, 78, 398, 450]
    };
    const PRASKLINY = [[238, 111, 296, 199], [123, 132, 360, 287], [132, 94, 379, 261]];
    // OBRYS-KONEC
    const SIZE = 512;
    const BASE = 'ovalne-hladke';
    // Vejce ve scéně má měřítko 0,6 kolem nohou (88 % boxu, nest-ui.js .hn-scale)
    const EGG_SCALE = 0.6;
    const FEET = 0.88;
    // Obrázek vejce (Nest.eggArt) → klíč v OBRYS: icons/hnizdo/vejce-<klíč>.webp
    const keyOf = (src) => String(src).replace(/^.*\/vejce-/, '').replace(/\.webp$/, '');
    const boxOf = (src) => OBRYS[keyOf(src)] || OBRYS[BASE];
    // Měřítko přírodního vejce (realistická vejce, oddíl 82): obrázky mají vejce různě velká, hra je srovná na plochu oválného vejce
    // (velikost podle skutečného vejce pak přidá Nest.realSize)
    const sizeOf = (src) => {
        const r = OBRYS[BASE];
        const t = boxOf(src);
        const k = Math.sqrt(((r[2] - r[0]) * (r[3] - r[1])) / ((t[2] - t[0]) * (t[3] - t[1])));
        return Math.min(1.45, Math.max(0.8, k));
    };
    // Natažení z oválného vejce na obrys vejce: x, y posun (podíl rámu), sx, sy měřítko (počátek v levém horním rohu)
    const SPICATA = { 'prirodni-alkoun': 0.94, 'prirodni-konik': 0.97, 'prirodni-kulik': 0.97 };
    const fitOf = (src) => {
        const r = OBRYS[BASE];
        const t = boxOf(src);
        // Špičatá vejce: praskliny o kousek menší, ať je nahoře neusekne obrys (zmenšené ke středu spodku vejce)
        const q = SPICATA[keyOf(src)] || 1;
        const sx = (t[2] - t[0]) / (r[2] - r[0]) * q;
        const sy = (t[3] - t[1]) / (r[3] - r[1]) * q;
        return { x: ((t[0] + t[2]) / 2 - (r[0] + r[2]) / 2 * sx) / SIZE, y: (t[3] - r[3] * sy) / SIZE, sx, sy };
    };
    const num = (value) => String(Math.round(value * 10000) / 10000);
    const fitAttr = (fit) => [fit.x * 100, fit.y * 100, fit.sx, fit.sy].map(num).join(',');
    // Obdélník v rámu po natažení (praskliny na obrysu vejce)
    const fitBox = (box, fit) => [box[0] * fit.sx + fit.x * SIZE, box[1] * fit.sy + fit.y * SIZE, box[2] * fit.sx + fit.x * SIZE, box[3] * fit.sy + fit.y * SIZE];
    // Odkud se rozletí úlomky a jiskry (podíl boxu tvora): střed vejce na šířku, čtvrtina výšky od vršku (kde praskne vršek)
    const burstOf = (src) => {
        const t = boxOf(src);
        const at = (v) => FEET + EGG_SCALE * (v / SIZE - FEET);
        return { x: 0.5 + EGG_SCALE * ((t[0] + t[2]) / 2 / SIZE - 0.5), y: at(t[1] + (t[3] - t[1]) * 0.25) };
    };
    // Proměnné natažení z data-fit (CSP: přes style.setProperty, ne inline styl); volá nest-ui.js tint()
    const applyFit = (scope) => {
        if (!scope) return;
        scope.querySelectorAll('[data-fit]').forEach(el => {
            const [x, y, sx, sy] = el.dataset.fit.split(',');
            el.style.setProperty('--hn-fx', `${x}%`);
            el.style.setProperty('--hn-fy', `${y}%`);
            el.style.setProperty('--hn-fsx', sx);
            el.style.setProperty('--hn-fsy', sy);
        });
        scope.querySelectorAll('[data-lom]').forEach(el => { el.style.setProperty('clip-path', `polygon(${el.dataset.lom})`); });
    };
    const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
    const create = ({ ART, Nest, cut, eggCoat, img, esc, sceneMask, tinted, tint, feather, EGG_TINTS }) => {
        const fitWrap = (src, inner) => `<span class="hn-fit absolute inset-0 block" data-fit="${esc(fitAttr(fitOf(src)))}">${inner}</span>`;
        // Praskliny na vejci: tři vrstvy natažené na obrys vejce v masce scény vejce (data-nest-cracks: Foťák je nefotí, nest-photo.js)
        const cracksHtml = (eg, shown = 0) => {
            const src = Nest.lookArt(eg);
            const layers = [1, 2, 3].map(n => img(`${ART}/vejce-praskliny-${n}-vrstva.webp`, `hn-crack hn-crack-${n}${n <= shown ? ' hn-shown' : ''} absolute inset-0 h-full w-full object-contain opacity-0`)).join('');
            return `<span data-nest-cracks class="absolute inset-0">${cut(sceneMask(src), fitWrap(src, layers), false)}</span>`;
        };
        // Vejce s vlastními skořápkami (vyříznuté z vejce): super vzácné a realistické
        const ownShell = (eg) => Nest.isSuperEgg(eg) || Boolean(Nest.realOf(eg));
        // Nátěr na skořápce nabarveného realistického vejce: jen na její vnější straně pod (vršek nad) zubatou hranou zlomu
        const coatHtml = (part, eg) => (eg.o ? `<span class="absolute inset-0 block" data-lom="${Nest.Nater.lomOf(eg.o, part).map(p => `${p[0]}% ${p[1]}%`).join(', ')}">${eggCoat(eg)}</span>` : '');
        // Spodní skořápka a vršek po líhnutí: vlastní (super vzácné a realistické vejce), nebo obecné natažené na obrys vejce
        const shellHtml = (part, eg, cls) => {
            if (ownShell(eg)) return cut(sceneMask(Nest.shellArt(eg, part)), img(Nest.shellArt(eg, part), 'absolute inset-0 h-full w-full object-contain') + coatHtml(part, eg), true, cls);
            return `<span class="${cls} absolute inset-0 block">${fitWrap(Nest.lookArt(eg), cut(`${ART}/skorapka-${part}-scena.webp`, tinted(`${ART}/skorapka-${part}`, eg, 'absolute inset-0 h-full w-full'), true))}</span>`;
        };
        // Obrázky, které se ukážou při výměně vejce za holátko (načtou se při klepnutí)
        const artOf = (c, look) => {
            const owl = Nest.owlArt(look, 1);
            const eg = Nest.eggLook(c);
            const shells = ownShell(eg)
                ? ['spodni', 'vicko'].flatMap(part => [Nest.shellArt(eg, part), sceneMask(Nest.shellArt(eg, part))])
                : ['spodni', 'vicko'].flatMap(part => ['', '-skorapka', '-scena'].map(end => `${ART}/skorapka-${part}${end}.webp`));
            return [owl, Nest.owlArt(look, 1, 'zavrene'), sceneMask(owl), ...shells, `${ART}/pericko.webp`];
        };
        const preload = (list) => Promise.all(list.map(src => new Promise(resolve => {
            if (typeof Image === 'undefined') { resolve(); return; }
            const image = new Image();
            image.onload = image.onerror = () => resolve();
            image.src = src;
            if (image.decode) image.decode().then(resolve, resolve);
        })));
        // Líhnutí na obrazovce: stage a spot (vejce), c = tvor po vylíhnutí, still = omezit pohyb, done = konec (uložit, jméno),
        // sound(část) = zvuk k ději: 'prasklina', 'vylihnuti' a 'mlade' (první hlas)
        const play = ({ stage, spot, c, still, sound, done }) => {
            const step = still ? 350 : 700;
            const look = Nest.lookOf(c);
            const ready = preload(artOf(c, look));
            const cracks = spot.querySelectorAll('.hn-crack');
            const shake = spot.querySelector('.hn-shake');
            spot.classList.add('hn-hatching');
            [0, 1, 2].forEach(i => setTimeout(() => {
                if (cracks[i]) cracks[i].classList.add('hn-shown');
                if (sound) sound('prasklina');
                if (shake) { shake.classList.remove('hn-shake-go'); void shake.offsetWidth; shake.classList.add('hn-shake-go'); }
            }, step * (i + 1)));
            const swap = () => {
                const scale = spot.querySelector('.hn-scale');
                if (!scale || !scale.isConnected) { done(); return; }
                if (sound) { sound('vylihnuti'); setTimeout(() => { if (scale.isConnected) sound('mlade'); }, still ? 700 : 1500); }
                // Velikost holátka jako po vykreslení (uvnitř měřítka vejce) a posun v pelíšku domova (--hn-bed podle velikosti, nest-ui.js fitScene).
                // Výskok (.hn-chick, hnChickPop) je v jednotkách boxu vejce, holátko v něm sedí tak vysoko, že mu hlava kouká nad zadní okraj skořápky
                const egK = Number(scale.dataset.scale) || EGG_SCALE;
                const k = Nest.scaleOf(c);
                // Tvor s ocasem pod nohama sedí níž, tvor mimo střed obrázku se posune do strany jako po vykreslení (Nest.placeCls)
                const place = Nest.placeCls(look, 1).trim();
                const owl = Nest.owlArt(look, 1);
                scale.innerHTML = `
                    <span class="hn-chick absolute inset-0 block">
                        <span class="hn-chick-size absolute inset-0 block">
                            <span class="hn-chick-shake absolute inset-0 block">
                                ${cut(sceneMask(owl), `${img(owl, 'absolute inset-0 h-full w-full object-contain')}${img(Nest.owlArt(look, 1, 'zavrene'), 'hn-first-blink absolute inset-0 h-full w-full object-contain')}`, true, place)}
                            </span>
                        </span>
                    </span>
                    ${shellHtml('spodni', Nest.eggLook(c), 'hn-shell-off')}
                    ${shellHtml('vicko', Nest.eggLook(c), 'hn-lid')}`;
                const size = scale.querySelector('.hn-chick-size');
                size.style.setProperty('--hn-chick', num(k / egK));
                size.style.setProperty('--hn-chick-dy', num((k - egK) / egK));
                tint(scale);
                applyFit(scale);
                // Stín pod holátkem se zmenší na jeho velikost (přechod v src/input.css .hn-hatching .hn-shadow)
                const shade = spot.querySelector(':scope > .hn-shadow');
                if (shade) shade.style.setProperty('--hn-scale', num(k));
                const fx = stage.querySelector('[data-nest-fx]');
                if (fx) {
                    const colors = EGG_TINTS[c.eg.c] || EGG_TINTS.kremova;
                    const burst = burstOf(Nest.lookArt(Nest.eggLook(c)));
                    fx.innerHTML = `<span class="hn-flash pointer-events-none absolute inset-0"></span>
                        <span class="hn-fxbox hn-fx-hatch absolute left-1/2 top-[5.4%] h-[62%] -translate-x-1/2" data-scale="${egK}" data-fx-color="${esc(colors[0])}">
                            ${many(7, i => `<span class="hn-frag hn-c${i} absolute"></span>`)}
                            ${many(10, i => `<span class="hn-hatch-spark hn-c${i} absolute"></span>`)}
                            ${many(4, i => `<span class="hn-fall hn-c${i} absolute"><span class="hn-fall-sway block">${feather('h-7 w-7')}</span></span>`)}
                        </span>`;
                    const box = fx.querySelector('.hn-fxbox');
                    box.style.setProperty('--hn-scale', String(egK));
                    box.style.setProperty('--hn-hx', `${num(burst.x * 100)}%`);
                    box.style.setProperty('--hn-hy', `${num(burst.y * 100)}%`);
                    tint(fx);
                }
                setTimeout(done, still ? 1700 : 3000);
            };
            // Výměna za holátko po třetí prasklině; když obrázky ještě nejsou načtené, počká na ně nejvýš 1,5 s
            setTimeout(() => {
                let swapped = false;
                const once = () => { if (!swapped) { swapped = true; swap(); } };
                ready.then(once);
                setTimeout(once, 1500);
            }, step * 4);
        };
        return { cracksHtml, shellHtml, play, artOf };
    };
    return { OBRYS, PRASKLINY, SIZE, BASE, EGG_SCALE, keyOf, boxOf, sizeOf, fitOf, fitAttr, fitBox, burstOf, applyFit, create };
});
