// Čistý den: tapeta na telefon s hráčovými tvory (odměna za čistou neděli). Plátno 1170 × 2532 (portrét telefonu) nebo width × height:
// pozadí domova či místa z Hnízda (nest.js sceneArt, výřez cover jako na obrazovce: na šířku na střed, na výšku poloha 60 %),
// horní třetina zůstane klidná (hodiny a oznámení na zamčené obrazovce), 1 až 6 tvorů ve spodních dvou třetinách nohama na zemi
// a dole malý podpis „Mudrlant · Čistý den 21. 12. 2026“ se stínem (čitelný na světlém i tmavém pozadí).
// Tvorové stojí jako na skupinové fotce: největší (podle fáze) uprostřed a vpředu na předním okraji pelíšku či mechu, ostatní do
// stran usazení v pelíšku (nohy v 60 % výšky pozadí jako .hn-spot, ve speciálním domově níž o DomovyUi.bedPx a vodorovně o bedX),
// nejvzdálenější o kousek výš a menší. Přední okraj pelíšku (vrstva domova, krmítka, nebo pruh pozadí s měkkým horním okrajem
// v hnízdě) kryje nohy usazených, přední řada stojí před ním. Tvor s ocasem pod nohama sedí níž (Nest.SPECIES[…].sink), sousedé
// se překryjí nejvýš trochu (OVERLAP šířky těla), větší vpředu. Obrázky stejné jako ve scéně: tělo Nest.owlArt(druh~barva, fáze)
// a šťastné oči (výraz stastne); chybějící obrázek tvora přeskočí (zbylí se rozestaví znovu), chybějící barvu nahradí původní.
// Vejce (fáze 0) se nekreslí. layout() je čistá funkce bez plátna (tests/cisty-den-tapeta.test.js), make() kreslí a vrátí PNG,
// download() tapetu uloží (odkaz s download, na iOS a v nainstalované aplikaci systémové sdílení souboru, jinak nová karta).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.CistyDenTapeta = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const NODE = typeof module === 'object' && module.exports;
    // Moduly Hnízda až při použití (v prohlížeči globály, v Node require), ať nezáleží na pořadí načtení
    const dep = (name, file) => root[name] || (NODE ? require(file) : null);
    const Nest = () => dep('MudrlantNest', './nest.js');
    const DomovyUi = () => dep('MudrlantNestDomovyUi', './nest-domovy-ui.js');

    const W = 1170;
    const H = 2532;
    const MAX_CREATURES = 6;
    const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
    // Pozadí scén Hnízda (hnizdo-*, lipa-*, skala-*, krmitko-*, domov-*-<doba>.webp): rozměr, ve kterém se počítají polohy (soubory domovů
    // jsou menší, 768 × 1360 ve stejném poměru stran)
    const BG = { w: 1080, h: 1912 };
    // Nohy tvora ve scéně: 60 % výšky pozadí (nest-ui.js fitScene, src/input.css .hn-spot, v krmítku stejně)
    const FEET = 0.6;
    // Přední okraj mechu v hnízdech (stejně jako nest-ui.js FRONT_AT, podíl pozadí x, y, šířka, výška) a v krmítku (nest-photo.js
    // KRM_FRONT, pixely pozadí); domov má vlastní vrstvu podle DomovyUi.frontBox
    const FRONT_AT = { nest: [0.3, 0.585, 0.4, 0.06], lipa: [0.3, 0.585, 0.4, 0.06], skala: [0.27, 0.6, 0.46, 0.06] };
    const KRM_FRONT = [330, 1029, 776, 1223];
    // Velikost podle fáze (Nest.SCALES: holátko 0,5 až dospělý 1)
    const SCALES = [1, 0.5, 0.62, 0.74, 0.87, 1];
    // Tělo v obrázku tvora 512 × 512 (podíl strany): nohy v 88 %, temeno nejvýš ve 4 % (změřené obrázky fází 1–5 mají 2–14 %),
    // šířka těla asi 70 % (15–85 %)
    const BODY = { feet: 0.88, head: 0.04, w: 0.7 };
    // Sousedé se smí překrýt nejvýš o tolik šířky užšího těla; když je místa dost, rozestoupí se nejvýš na mezeru GAP
    const OVERLAP = 0.18;
    const GAP = 0.06;
    // Kde se stojí vedle pelíšku (podíl výšky pozadí), když to není přední okraj pelíšku: v krmítku na prkénku pod hnízdem
    const FLOOR = { krmitko: 0.675 };
    // Klidná horní třetina (+ kousek rezervy), okraje po stranách, největší tvor nejvýš 72 % šířky plátna
    const CALM = 1 / 3;
    const CALM_GAP = 0.012;
    const SIDE = 0.04;
    const MAX_SIZE = 0.72;
    const FEET_MAX = 0.8;

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const size = (v, def) => (Number.isFinite(Number(v)) && Number(v) >= 200 ? Math.min(6000, Math.round(Number(v))) : def);
    const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

    // Místo tapety: id domova, hnízdo ('nest', i 'dub'), lípa, skála nebo krmítko; jinak domov prvního tvora (Nest.homeOf)
    const homeFor = (home, creatures) => {
        const N = Nest();
        const homes = ((N && N.HOMES) || ['nest']).filter(place => !(N && N.isTajne && N.isTajne(place)));
        const id = home === 'dub' ? 'nest' : home;
        if (id && homes.includes(id)) return id;
        const first = (Array.isArray(creatures) ? creatures : []).find(c => c && c.species);
        const own = first && N && typeof N.homeOf === 'function' ? N.homeOf(first.species) : 'nest';
        return homes.includes(own) ? own : 'nest';
    };
    // Pelíšek místa: posun nohou dolů (px pozadí) a do strany a přední okraj (podíl pozadí; layer = vlastní vrstva, jinak pruh pozadí)
    const spotOf = (place) => {
        const N = Nest();
        const D = DomovyUi();
        const domov = Boolean(N && N.isDomov && N.isDomov(place));
        const ready = domov && N.domovArtReady && N.domovArtReady(place);
        if (domov && ready && D) return { bed: D.bedPx(place) || 0, bedX: D.bedX(place) || 0, bedY: D.bedY(place) || 0, front: D.frontBox(place), layer: true };
        if (place === 'krmitko') {
            const [x0, y0, x1, y1] = KRM_FRONT;
            return { bed: 0, bedX: 0, front: [x0 / BG.w, y0 / BG.h, (x1 - x0) / BG.w, (y1 - y0) / BG.h], layer: true };
        }
        // Domov bez obrázků má skalní výklenek (Nest.sceneArt), tedy i skalní přední okraj
        return { bed: 0, bedX: 0, front: FRONT_AT[domov ? 'skala' : place] || FRONT_AT.nest, layer: false };
    };
    const sinkFor = (sp, phase) => {
        const N = Nest();
        const list = N && N.SPECIES && N.SPECIES[sp] && N.SPECIES[sp].sink;
        return Array.isArray(list) ? clamp(Number(list[phase]) || 0, 0, 0.4) : 0;
    };
    // Platní tvorové (druh, fáze 1–5, bez fáze dospělý; vejce s fází 0 ne), nejvýš šest; index = pořadí ve vstupu
    const phaseOf = (c) => (c.phase === null || c.phase === undefined || c.phase === '' || !Number.isFinite(Number(c.phase)) ? 5 : Math.round(Number(c.phase)));
    const normalize = (creatures) => (Array.isArray(creatures) ? creatures : [])
        .map((c, index) => ({ c, index }))
        .filter(({ c }) => c && typeof c.species === 'string' && c.species && phaseOf(c) >= 1)
        .slice(0, MAX_CREATURES)
        .map(({ c, index }) => ({ index, species: c.species, phase: Math.min(5, phaseOf(c)), color: c.color || '', name: c.name || '', bbox: c.bbox || null }));

    // Rozvržení (čisté): kam pozadí, kde stojí tvorové (pořadí kreslení), přední okraj pelíšku a podpis. home = místo (null = domov
    // prvního tvora); tvor může mít bbox [vlevo, temeno, vpravo, spodek] obrysu v podílu obrázku (make() ho změří), jinak BODY.
    const layout = (creatures, w = W, h = H, home = 'nest') => {
        const cw = size(w, W);
        const ch = size(h, H);
        const place = homeFor(home, creatures);
        // Pozadí přes celé plátno (cover): vodorovně na střed, svisle poloha 60 % jako na obrazovce (důležitá část dole)
        const k = Math.max(cw / BG.w, ch / BG.h);
        const bg = { w: BG.w * k, h: BG.h * k };
        bg.x = (cw - bg.w) * 0.5;
        bg.y = (ch - bg.h) * 0.6;
        const spot = spotOf(place);
        const fx = (px) => bg.x + px * k;
        const fy = (py) => bg.y + py * k;
        const [ax, ay, aw, ah] = spot.front;
        const front = { x: bg.x + ax * bg.w, y: bg.y + ay * bg.h, w: aw * bg.w, h: ah * bg.h, layer: spot.layer, src: [ax * BG.w, ay * BG.h, aw * BG.w, ah * BG.h] };
        // Usazený tvor má nohy v pelíšku (dospělý o bed níž, menší úměrně velikosti). Přední řada stojí na předním okraji pelíšku
        // (lip), stejně tak tvor vedle pelíšku (floor: kde je vedle pelíšku zem, v krmítku prkénko níž než hnízdo).
                const lip = fy((ay + ah * 0.75) * BG.h);
        const floor = has(FLOOR, place) ? fy(FLOOR[place] * BG.h) : lip;
        // Pelíšek: tvor v něm sedí, jen když má nohy (prostředních 40 % těla) ve vnitřních třech čtvrtinách předního okraje
        const pel = { cx: front.x + front.w / 2, half: front.w / 2 * 0.75 };
        const calm = ch * (CALM + CALM_GAP);
        // Na široké tapetě by vysoko položený pelíšek (zídka) vyšel do klidné třetiny, tvor pak stojí o kousek níž
        const ground = Math.max(fy(BG.h * FEET + (spot.bedY || 0)), calm + cw * 0.05);
        const list = normalize(creatures);
        const n = list.length;
        // Největší uprostřed, pak střídavě vpravo a vlevo; rank = vzdálenost od středu (0 uprostřed). Od tří tvorů stojí střed vpředu.
        const sorted = [...list].sort((a, b) => b.phase - a.phase || a.index - b.index);
        const mid = (n - 1) / 2;
        const slots = [...Array(n).keys()].sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || b - a);
        const row = Array(n);
        sorted.forEach((c, i) => { row[slots[i]] = c; });
        const items = row.map((c, p) => {
            const rank = Math.round(Math.abs(p - mid) - (n % 2 ? 0 : 0.5));
            const box = Array.isArray(c.bbox) && c.bbox.length === 4 && c.bbox.every(Number.isFinite) && c.bbox[2] > c.bbox[0] ? c.bbox : [0.5 - BODY.w / 2, BODY.head, 0.5 + BODY.w / 2, BODY.feet];
            const ahead = n >= 3 && rank === 0;
            const scale = SCALES[c.phase] || 1;
            return { ...c, rank, ahead, seated: !ahead, scale, unit: scale * (1 - 0.06 * rank), sink: sinkFor(c.species, c.phase), l: clamp(box[0], 0, 0.5), t: clamp(box[1], 0, 0.6), r: clamp(box[2], 0.5, 1) };
        });
        const usable = cw * (1 - 2 * SIDE);
        const lo = cw * SIDE;
        const hi = cw * (1 - SIDE);
        // Velikost a rozestup podle toho, kde kdo stojí: nejmenší z mezí (temeno pod klidnou třetinou, skupina do šířky, největší
        // tvor nejvýš MAX_SIZE šířky); sousedé těsně s překryvem OVERLAP užšího těla, volné místo se rozdělí (nejdřív bez překryvu,
        // pak malá mezera GAP) a skupina stojí na středu pelíšku (bedX), celá na plátně
        const arrange = () => {
            // Na široké tapetě (na šířku) by přední okraj mohl klesnout až k podpisu: nohy nejvýš v FEET_MAX výšky plátna
            items.forEach(it => { it.feet = Math.min(ch * FEET_MAX, it.ahead || !it.seated ? (it.ahead ? lip : floor) : ground + spot.bed * k * it.scale); });
            const ext = (it, s) => ({ left: (0.5 - it.l) * s, right: (it.r - 0.5) * s, bw: (it.r - it.l) * s });
            const jointOf = (a, b, sa, sb) => {
                const A = ext(a, sa);
                const B = ext(b, sb);
                const narrow = Math.min(A.bw, B.bw);
                return { d: A.right + B.left - OVERLAP * narrow, room: (OVERLAP + GAP) * narrow };
            };
            let spanUnit = n ? ext(items[0], items[0].unit).left + ext(items[n - 1], items[n - 1].unit).right : 1;
            for (let i = 1; i < n; i++) spanUnit += jointOf(items[i - 1], items[i], items[i - 1].unit, items[i].unit).d;
            const bounds = [usable / Math.max(spanUnit, 1e-6)];
            for (const it of items) {
                bounds.push((it.feet - calm) / Math.max(1e-6, (BODY.feet - it.sink - it.t) * it.unit));
                bounds.push(cw * MAX_SIZE / it.unit);
            }
            const base = Math.max(cw * 0.05, Math.min(...bounds));
            items.forEach(it => { it.size = base * it.unit; });
            const joints = [];
            for (let i = 1; i < n; i++) joints.push(jointOf(items[i - 1], items[i], items[i - 1].size, items[i].size));
            const tight = n ? ext(items[0], items[0].size).left + joints.reduce((sum, j) => sum + j.d, 0) + ext(items[n - 1], items[n - 1].size).right : 0;
            const extra = joints.length ? Math.max(0, usable - tight) / joints.length : 0;
            let x = 0;
            const centers = items.map((it, i) => (i ? (x += joints[i - 1].d + Math.min(extra, joints[i - 1].room)) : 0));
            const left = n ? ext(items[0], items[0].size).left : 0;
            const span = n ? left + centers[n - 1] + ext(items[n - 1], items[n - 1].size).right : 0;
            const start = clamp(fx(BG.w / 2 + spot.bedX) - span / 2, lo, Math.max(lo, hi - span)) + left;
            items.forEach((it, i) => { it.cx = start + centers[i]; });
        };
        // Napřed všichni (kromě středu vpředu) usazení v pelíšku; kdo pak stojí mimo pelíšek, postaví se vedle něj a vše se přepočítá
        arrange();
        let moved = false;
        items.forEach(it => { if (it.seated && Math.abs(it.cx - pel.cx) + 0.2 * (it.r - it.l) * it.size > pel.half) { it.seated = false; moved = true; } });
        if (moved) arrange();
        items.forEach(it => {
            it.x = it.cx - it.size / 2;
            it.y = it.feet - BODY.feet * it.size + it.sink * it.size;
            // Tělo (kontrola v testech): obrys od temene po nohy
            const top = it.y + it.t * it.size;
            it.body = { x: it.x + it.l * it.size, y: top, w: (it.r - it.l) * it.size, h: it.feet - top };
        });
        // Pořadí kreslení: usazení odzadu (výš dřív, menší dřív); pak přední okraj; pak přední řada a tvorové vedle pelíšku
        const byDepth = (a, b) => a.feet - b.feet || a.size - b.size || a.index - b.index;
        const order = [...items.filter(it => it.seated).sort(byDepth), ...items.filter(it => !it.seated).sort(byDepth)];
        const out = order.map(it => ({
            index: it.index, species: it.species, phase: it.phase, color: it.color, name: it.name, front: !it.seated,
            x: it.x, y: it.y, size: it.size, cx: it.cx, feet: it.feet, sink: it.sink, body: it.body,
            shadow: { x: it.cx, y: it.feet - it.size * 0.01, rx: it.size * 0.24, ry: it.size * 0.045 }
        }));
        const text = Math.round(clamp(cw * 0.03, 22, 64));
        return {
            w: cw, h: ch, k, place, bg, ground, lip, floor, calm: ch * CALM, front, creatures: out,
            signature: { x: cw / 2, y: ch - Math.max(ch * 0.045, text * 2.6), size: text }
        };
    };

    // ----- Kreslení -----
    const canvasOf = (w, h) => {
        const cw = Math.max(1, Math.round(w));
        const ch = Math.max(1, Math.round(h));
        if (typeof root.OffscreenCanvas === 'function') {
            try {
                const c = new root.OffscreenCanvas(cw, ch);
                if (c.getContext('2d')) return c;
            } catch (error) { /* starší prohlížeč: obyčejné plátno */ }
        }
        const c = root.document.createElement('canvas');
        c.width = cw;
        c.height = ch;
        return c;
    };
    // Obrázek přes Image a decode(); nenačtený nebo poškozený = null (kreslení ho přeskočí)
    const loadImage = (src) => new Promise(resolve => {
        if (!src || typeof root.Image !== 'function') { resolve(null); return; }
        const image = new root.Image();
        image.decoding = 'async';
        const fail = () => resolve(null);
        image.onerror = fail;
        image.src = src;
        if (typeof image.decode === 'function') image.decode().then(() => resolve(image), fail);
        else image.onload = () => resolve(image);
    });
    const lookFor = (c) => (c.color && c.color !== 'puvodni' ? `${c.species}~${c.color}` : c.species);
    // Tělo a šťastné oči; barva bez obrázku (nebo nenačtená) spadne na původní obrázek druhu
    const creatureImages = async (c) => {
        const N = Nest();
        const looks = [...new Set([lookFor(c), c.species])];
        for (const look of looks) {
            const body = await loadImage(N.owlArt(look, c.phase));
            if (body) return { body, eyes: await loadImage(N.owlArt(look, c.phase, 'stastne')) };
        }
        return null;
    };
    // Obrys tvora v obrázku [vlevo, temeno, vpravo, spodek] (podíl strany, alfa nad 40 v obrázku zmenšeném na 128 px); bez dat null
    const outline = (image) => {
        try {
            const N = 128;
            const c = canvasOf(N, N);
            const g = c.getContext('2d');
            g.drawImage(image, 0, 0, N, N);
            const data = g.getImageData(0, 0, N, N).data;
            let l = N; let t = N; let r = -1; let b = -1;
            for (let y = 0; y < N; y++) {
                for (let x = 0; x < N; x++) {
                    if (data[(y * N + x) * 4 + 3] <= 40) continue;
                    if (x < l) l = x;
                    if (x > r) r = x;
                    if (y < t) t = y;
                    if (y > b) b = y;
                }
            }
            return r < l ? null : [l / N, t / N, (r + 1) / N, (b + 1) / N];
        } catch (error) {
            return null;
        }
    };
    // Adresa přední vrstvy s výřezem jako ve scéně (nest-domovy-ui.js frontSrc): starý soubor z mezipaměti se nevtěsná do nového výřezu
    const frontSrc = (place, tod) => {
        const N = Nest();
        const D = DomovyUi();
        if (N.isDomov(place) && N.domovArtReady(place)) return D && D.frontSrc ? D.frontSrc(place, tod) : N.domovFront(place, tod);
        return place === 'krmitko' ? `${N.ART}/krmitko-${tod}-predek.webp?v=${KRM_FRONT.join('-')}` : '';
    };
    const TODS = ['den', 'soumrak', 'noc'];
    const dateText = (day) => {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ''));
        return m ? `${Number(m[3])}. ${Number(m[2])}. ${m[1]}` : '';
    };
    const signatureText = (day) => ['Mudrlant · Čistý den', dateText(day)].filter(Boolean).join(' ');

    const draw = (ctx, L, images, day) => {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        if (images.bg) ctx.drawImage(images.bg, L.bg.x, L.bg.y, L.bg.w, L.bg.h);
        else {
            // Bez pozadí (nenačetlo se): klidný lesní přechod
            const g = ctx.createLinearGradient(0, 0, 0, L.h);
            g.addColorStop(0, '#9cc9a4');
            g.addColorStop(1, '#3f6b3a');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, L.w, L.h);
        }
        const creature = (it) => {
            const img = images.creatures[it.index];
            ctx.save();
            ctx.fillStyle = 'rgba(20, 12, 4, 0.26)';
            ctx.beginPath();
            ctx.ellipse(it.shadow.x, it.shadow.y, it.shadow.rx, it.shadow.ry, 0, 0, 2 * Math.PI);
            ctx.fill();
            ctx.restore();
            ctx.drawImage(img.body, it.x, it.y, it.size, it.size);
            if (img.eyes) ctx.drawImage(img.eyes, it.x, it.y, it.size, it.size);
        };
        L.creatures.filter(it => !it.front).forEach(creature);
        // Přední okraj pelíšku přes nohy usazených tvorů
        const f = L.front;
        if (f.layer) {
            if (images.front) ctx.drawImage(images.front, f.x, f.y, f.w, f.h);
        } else if (images.bg) {
            const strip = canvasOf(f.w, f.h);
            const sctx = strip.getContext('2d');
            const [sx, sy, sw, sh] = f.src;
            sctx.drawImage(images.bg, sx, sy, sw, sh, 0, 0, strip.width, strip.height);
            sctx.globalCompositeOperation = 'destination-in';
            const fade = sctx.createLinearGradient(0, 0, 0, strip.height);
            fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
            fade.addColorStop(0.45, 'rgba(0, 0, 0, 1)');
            sctx.fillStyle = fade;
            sctx.fillRect(0, 0, strip.width, strip.height);
            ctx.drawImage(strip, f.x, f.y, f.w, f.h);
        }
        L.creatures.filter(it => it.front).forEach(creature);
        // Podpis: malý, bílý na měkkém tmavém závoji a se stínem (čte se na světlém písku i v noci)
        const s = L.signature;
        const text = signatureText(day);
        ctx.save();
        ctx.font = `700 ${s.size}px ${FONT}`;
        const rx = ctx.measureText(text).width * 0.62;
        const ry = s.size * 1.25;
        const cy = s.y - s.size * 0.36;
        ctx.translate(s.x, cy);
        ctx.scale(1, ry / rx);
        const veil = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        veil.addColorStop(0, 'rgba(0, 0, 0, 0.3)');
        veil.addColorStop(0.6, 'rgba(0, 0, 0, 0.18)');
        veil.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = veil;
        ctx.fillRect(-rx, -rx, 2 * rx, 2 * rx);
        ctx.restore();
        ctx.save();
        ctx.font = `700 ${s.size}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
        ctx.shadowOffsetY = Math.max(1, s.size * 0.06);
        for (const blur of [s.size * 0.45, s.size * 0.15]) {
            ctx.shadowBlur = blur;
            ctx.fillText(text, s.x, s.y);
        }
        ctx.restore();
    };
    const toPng = (canvas) => (typeof canvas.convertToBlob === 'function'
        ? canvas.convertToBlob({ type: 'image/png' })
        : new Promise((resolve, reject) => canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('PNG se nepodařilo vytvořit'))), 'image/png')));

    // Co se opravdu nakreslilo (pro kontrolu; poslední make())
    let last = null;
    // Tapeta: { creatures: [{ species, phase, color, name }], home, day: 'RRRR-MM-DD', width, height, tod } → Promise<Blob> (PNG)
    const make = async ({ creatures = [], home = null, day = '', width = W, height = H, tod = 'den' } = {}) => {
        const N = Nest();
        const place = homeFor(home, creatures);
        const time = TODS.includes(tod) ? tod : 'den';
        const list = normalize(creatures);
        const [bgImage, front, loaded] = await Promise.all([
            loadImage(N.sceneArt(place, time)).then(img => img || loadImage(N.sceneArt('nest', time))),
            loadImage(frontSrc(place, time)),
            Promise.all(list.map(creatureImages))
        ]);
        // Tvor bez obrázku se přeskočí a ostatní se rozestaví znovu; obrys těla podle obrázku (těsnější rozestup, větší tvorové)
        const ok = list.filter((c, i) => loaded[i]).map(c => ({ ...c, bbox: outline(loaded[list.indexOf(c)].body) }));
        const L = layout(ok, width, height, place);
        const byIndex = {};
        ok.forEach((c, i) => { byIndex[i] = loaded[list.findIndex(x => x.index === c.index)]; });
        const canvas = canvasOf(L.w, L.h);
        draw(canvas.getContext('2d'), L, { bg: bgImage, front, creatures: byIndex }, day);
        last = { place, tod: time, day, w: L.w, h: L.h, drawn: L.creatures.map(it => ({ ...it, index: ok[it.index].index })), skipped: list.filter((c, i) => !loaded[i]).map(c => c.index), bg: Boolean(bgImage), front: Boolean(front) };
        return toPng(canvas);
    };

    const fileName = (day) => `mudrlant-tapeta-${/^\d{4}-\d{2}-\d{2}$/.test(String(day || '')) ? day : (last && last.day) || new Date().toISOString().slice(0, 10)}.png`;
    // iPhone a iPad (i iPadOS, který se hlásí jako Mac s dotykem) a nainstalovaná aplikace: odkaz s download tam nefunguje spolehlivě
    const isApple = () => {
        const nav = root.navigator || {};
        return /iPad|iPhone|iPod/.test(nav.userAgent || '') || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
    };
    const isStandalone = () => Boolean((root.matchMedia && root.matchMedia('(display-mode: standalone)').matches) || (root.navigator && root.navigator.standalone));
    // Uložení tapety; vrací 'downloaded', 'shared', 'aborted', 'opened' nebo 'failed'. Volat přímo z kliknutí (sdílení potřebuje gesto).
    const download = async (blob, name) => {
        const file = name || fileName();
        const nav = root.navigator;
        if (!blob) return 'failed';
        if (isApple() || isStandalone()) {
            let shared = null;
            try { shared = new root.File([blob], file, { type: 'image/png' }); } catch (error) { shared = null; }
            const files = shared ? [shared] : null;
            if (files && nav && typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files })) {
                try {
                    await nav.share({ files });
                    return 'shared';
                } catch (error) {
                    if (error && error.name === 'AbortError') return 'aborted';
                }
            }
            const url = root.URL.createObjectURL(blob);
            const tab = root.open ? root.open(url, '_blank') : null;
            root.setTimeout(() => root.URL.revokeObjectURL(url), 60000);
            if (tab) return 'opened';
        }
        try {
            const url = root.URL.createObjectURL(blob);
            const link = root.document.createElement('a');
            link.href = url;
            link.download = file;
            root.document.body.appendChild(link);
            link.click();
            link.remove();
            root.setTimeout(() => root.URL.revokeObjectURL(url), 60000);
            return 'downloaded';
        } catch (error) {
            return 'failed';
        }
    };

    return { W, H, MAX_CREATURES, BG, FEET, CALM, OVERLAP, layout, make, download, fileName, signatureText, homeFor, lastDrawn: () => last };
});
