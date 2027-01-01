// Karetní duel: karty z alba na hrací ploše (docs/sovicka/85-karetni-duel.md, oddíly 85.10 a 85.28). Karta tvora v duelu je celá
// sběratelská karta, jak ji má hráč v albu (nest-card.js ji kreslí na plátno), symboly duelu přes ni skládá duel-karta-ui.js.
// - Vlastní karta: styl, barva, póza a jméno z Hnízda (Nest.cardData), karta ze Sbírky Nest.sbCardData. Půjčené karty a karty
//   soupeře mají jeden Základní styl podle skupiny (BASE), takže skupina jde poznat i podle barvy karty.
// - Vlastní karta vejce (85.34) je také karta z alba. Vaječné styly mají vejce malé a jméno vysoko, proto se na ploše zvětší (EGG_ZOOM)
//   a eggAt řekne, kde na kartě vejce je. Půjčené a soupeřovo vejce v albu není, má obecný obrázek (duel-karta-ui.js).
// - MISTA: jak vysoko na kartě stojí tvor. Podle toho se v ruce o dvou řadách ukáže ta část karty, kde tvor je. Čísla vychází
//   z měření všech stylů (scripts/duel-karty-mereni.js) a hlídá je tests/duel-karty-alba.test.js. Nový styl karty = nové měření.
// - Kreslení je drahé (desítky až stovky ms na kartu), proto se kreslí do zásoby: na obrazovkách před hrou, po jedné, v klidu, a hra
//   na nic nečeká. Dokud karta není hotová, je na jejím místě obrázek tvora na pozadí skupiny a hotová karta se do něj prolne.
// - Hotové malé karty zůstávají v zařízení ve vlastním oddílu mezipaměti alba (mudrlant-album-duel-v…, nest-binder.js openStore).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(root,
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./nest.js') : root.MudrlantNest,
        isNode ? require('./nest-cards.js') : root.MudrlantNestCards
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelAlba = api;
})(typeof self !== 'undefined' ? self : this, (root, K, Nest, Cards) => {
    'use strict';
    const STORE = 'duel';
    const PX = 400; // šířka uložené malé karty (na ploše má 80 až 90 bodů, v ukázce uprostřed 208)
    const BASE = { sova: 'noc', ptak: 'nebe', plaz: 'louka', bezob: 'les', savec: 'pole', baj: 'hory' };

    // Styly podle toho, o kolik se karta v nízké podobě (ruka o dvou řadách) posune nahoru, v půlkách em (karta má na výšku 28 em)
    const MISTA = {
        1: 'mraz hologram',
        3: 'kolaz linoryt akvarium mozaika chrom zlato stribro platina obsidian perlet ruzovezlato karbon mramor titan diamant lapis damasek cernaperla nefrit',
        4: 'folie znamka geoda',
        5: 'souhvezdi akvarel razba klenot neon alchymie',
        6: 'louka nebe drevo jantar koruna mlhovina zrcadla strom hory more snih pole noc tabule kaleidoskop pavi lucerny opal smaragd ohnostroj zlatylist hranol lava hlubina ledovec koraly fatamorgana cernadira zatmeni supernova prstence kometa med krajka lak tapiserie hedvabi poklad ostrovy hodinar houby knihovna cukrarna karneval gejzir kanon zrcadleni levandule priliv lastura oaza bubliny pyramida zapad kamennykruh labyrint vily dul jezero reka plaz poust ostrov zahrada sad vinice mokrad skaly jeskyne dest duha mlha svitani soumrak jaro leto podzim zima',
        7: 'cokolada les papir modrotisk ubrus origami lidovy intarzie terakota sgrafito filigran malachit atlantida chram tresne portal',
        8: 'stanice',
        10: 'vikingove',
        11: 'vysivka vitraz porcelan svetr javor fjord svetlusky kristaly palac orchideje zlatyles snezitko balony duhovymost ohnivekvety vlna avalon pirati hrad olymp tisicnoci ponorka expres pravek stinohra sklarna pohlednice jizdenka recept krizovka obalka milimetr negativ vodovky klenotnice mesicnipalac',
        12: 'bourka vodopad carodej vzducholod observator benatky korunystromu zenzahrada divadlo tus herbar lekniny kintsugi secese freska astrolab terarium hracistrojek keramika kuze prouti macrame kovani kachle pernik batika plst oblazky vosk quilling pisek rezba smalt kalendar noty karton nastenka fotoalbum samolepky krida knofliky prosivani dzinovina puzzle kostky zivly',
        13: 'polarni',
        15: 'kronika'
    };
    const PLACE = Object.fromEntries(Object.entries(MISTA).flatMap(([up, ids]) => ids.split(' ').map(id => [id, Number(up)])));
    // Styly s tvorem u kraje karty: v nízké podobě by ho zakryla cena a čísla, proto je karta větší a posunutá [zvětšení, vlevo, nahoru v em]
    const LOW = { list: [1.2, 0, -8.7], sesit: [1.3, 0, -7.8], noviny: [1.6, 0, -18.3], mapa: [1.5, -10, -8.5], pas: [1.6, 0, -5.1] };
    // Dva styly mají vlastní jméno karty tak nízko, že by ho proužek rozřízl: karta je na ploše o trochu větší a proužek ho zakryje celé
    const ZOOM = { geoda: 1.085, jantar: 1.05 };
    // Vaječné styly mají všechny stejnou kostru (nest-card-eggs.js): vejce uprostřed, pod ním panel se jménem. Zvětšená karta ukáže vejce
    // s kusem hnízda, jméno schová celé pod proužek a v nízké podobě v ruce pod okraj [zvětšení, vlevo, nahoru, nahoru v nízké podobě v em]
    const EGG_ZOOM = [1.5, -5.4, -7.5, -13];
    const upOf = (style) => (Cards.isEggStyle(style) ? 'e' : LOW[style] ? 0 : PLACE[style] === undefined ? 6 : PLACE[style]);
    // Pravidla pro src/input.css (test hlídá, že tam jsou stejná čísla jako tady)
    const LOW_AT = ':is(.du-hand[data-rows="2"], .dv-low)'; // ruka o dvou řadách a mřížky před hrou (duel-mrizka-ui.js)
    const cssRules = () => [
        ...Object.keys(MISTA).map(up => `${LOW_AT} [data-up="${up}"] > .dk-alb { top: ${-up / 2}em; }`),
        ...Object.entries(LOW).map(([id, [zoom, left, top]]) => `${LOW_AT} [data-style="${id}"] > .dk-alb { left: ${left}em; top: ${top}em; width: ${Math.round(zoom * 100)}%; }`),
        ...Object.entries(ZOOM).map(([id, zoom]) => `[data-style="${id}"] > .dk-alb { transform: scale(${zoom}); transform-origin: 50% 0; }`),
        `[data-up="e"] > :is(.dk-alb, .dk-crack) { left: ${EGG_ZOOM[1]}em; top: ${EGG_ZOOM[2]}em; width: ${EGG_ZOOM[0] * 100}%; }`,
        `${LOW_AT} [data-up="e"] > :is(.dk-alb, .dk-crack) { top: ${EGG_ZOOM[3]}em; }`
    ];

    // --- Která karta to je: styl a klíč mezipaměti ---
    const groupOf = (id) => (K.SPECIES[id] ? K.SPECIES[id].g : '');
    const isEgg = (card) => Boolean(card && K.EGGS[card.id]);
    // Tvor má kartu z alba vždy (vlastní, nebo základní podobu druhu), vejce jen vlastní
    const isAlbum = (card) => Boolean(card && (K.SPECIES[card.id] || (isEgg(card) && (card.alb || card.data))));
    // Styl z dat karty stejně jako nest-card.js styleOf (tady bez plátna, ať to jde i v Node)
    const styleFor = (d) => (d.ck === 'e' ? (Cards.isStyle(d.card) ? d.card : Cards.EGG_STYLE_IDS[0]) : Cards.isCardStyle(d.card) ? d.card : d.adult === false ? Cards.previewStyle(d.id) : Cards.legacyStyle(d.tier, d.color ? d.color.tier : 'bezne'));
    const ownData = (state, card, today) => {
        if (isEgg(card)) return card.src === 'album' && state.c && state.c[card.ref] ? Nest.cardData(state, card.ref, today, 'e') : null;
        const d = card.src === 'sbirka' ? Nest.sbCardData(state, card.ref) : card.src === 'tvor' && state.c && state.c[card.ref] ? Nest.cardData(state, card.ref, today) : null;
        return d && d.sp === card.id ? d : null;
    };
    // Podpis vlastní karty „styl.otisk dat“ (jako klíč alba): nese ho karta v balíčku (card.alb) a změní se, jen když se změní karta
    const signOf = (state, card, today) => { const d = state ? ownData(state, card, today) : null; return d ? `${styleFor(d)}.${Cards.hash(JSON.stringify(d))}` : ''; };
    // Vzhled vlastní karty z Hnízda: look (druh~barva) a alb (podpis). Engine je jen nese s kartou, na sílu vliv nemají
    const withLook = (state, card, today) => {
        const out = { ...card };
        if (card.src === 'tvor' && state && state.c && state.c[card.ref]) {
            out.look = Nest.lookOf(state.c[card.ref], card.phase || null);
        } else if (card.src === 'sbirka' && state && state.sb && state.sb[card.ref]) {
            const e = state.sb[card.ref];
            if (e.c && e.c !== 'puvodni') out.look = `${card.id}~${e.c}`;
        }
        const alb = ['tvor', 'sbirka', 'album'].includes(card.src) ? signOf(state, card, today) : '';
        if (alb) out.alb = alb;
        return out;
    };
    const styleOf = (card) => (card.alb ? String(card.alb).split('.')[0] : BASE[groupOf(card.id)] || 'les');
    const young = (card) => (card.phase && card.phase < 5 ? card.phase : 0);
    // Karta soupeře (98.14): styl, barva a jméno přijdou se zahranou kartou, odkaz do jeho Hnízda ne (duel-server.js foeCard). Kreslí se z nich,
    // proto má vlastní klíč: na telefonu se dvěma účty se nesmí uložit místo úplné karty majitele
    const isFoes = (card) => Boolean(card.alb && card.ref === undefined && !card.data);
    const keyOf = (card) => (card.alb ? `${card.id}|${card.alb}${isFoes(card) ? '|soupere' : ''}` : [card.look || card.id, young(card) || '', styleOf(card), ...Nest.rankMark(card.id)].join('|'));
    const tierOf = (card) => Cards.tierOf(styleOf(card));

    // --- Data pro kreslení ---
    let env = { state: () => null, today: () => '', busy: () => false };
    const connect = (next) => { env = { ...env, ...next }; };
    // Základní podoba druhu: karta jako ze Sbírky, bez živého tvora
    const baseData = (card) => {
        if (!K.SPECIES[card.id]) return null;
        const style = styleOf(card);
        const [sp, c] = String(card.look || card.id).split('~');
        const today = env.today() || '2026-01-01';
        const base = Nest.sbCardData({ seed: 'duel', sb: { [`duel|${sp}`]: { sp, ...(c ? { c } : {}), s: Cards.isCardStyle(style) ? style : 'les', d: today } } }, `duel|${sp}`);
        const d = base && isFoes(card) && card.src === 'tvor' && card.name ? { ...base, name: card.name } : base;
        const phase = young(card);
        return d && phase ? { ...d, phase, adult: false, art: Nest.owlArt(card.look || card.id, phase), eyes: '', wink: '', wings: '' } : d;
    };
    // data = karta má podklad s sebou (Hnízdo, kde může jít i o cizího tvora z Burzy, duel-profil-ui.js)
    const dataOf = (card) => { if (card.data) return card.data; const state = card.alb && card.ref !== undefined ? env.state() : null; return (state && ownData(state, card, env.today())) || baseData(card); };
    const draw = (card) => { const Card = root.MudrlantNestCard; const d = Card ? dataOf(card) : null; return d ? Card.render(d, { style: styleOf(card) }) : Promise.resolve(null); };

    // Kde na vlastní kartě vejce je jeho obrys [vlevo, nahoře, vpravo, dole] v podílech karty: místo vejce ve stylu (draw.egg) a změřený
    // obrys obrázku vejce (nest-lihnuti-ui.js). Karta vejce v běžném stylu (asi desetina) místo nezná, tam se praská obecný obrázek
    const eggAt = (card) => {
        const Card = root.MudrlantNestCard;
        const Shape = root.MudrlantNestLihnutiUi;
        const style = Card && isEgg(card) && isAlbum(card) ? Card.CARD_STYLES[styleOf(card)] : null;
        const at = style && style.draw.egg;
        const d = at && Shape ? dataOf(card) : null;
        if (!d) return null;
        const [x0, y0, x1, y1] = Shape.boxOf(d.art).map(v => (v / Shape.SIZE) * at.egg);
        const [left, top] = [at.cx - at.egg / 2, at.ny - at.egg * 0.906];
        return [(left + x0) / Card.W, (top + y0) / Card.H, (left + x1) / Card.W, (top + y1) / Card.H];
    };

    // --- Zásoba hotových malých karet ---
    const urls = new Map(); // klíč → adresa obrázku
    const known = new Set(); // klíče, které už čekají, kreslí se, nebo se nepovedly
    const queue = [];
    let working = false;
    const sleep = (n) => new Promise(resolve => setTimeout(resolve, n));
    const idle = () => new Promise(resolve => (root.requestIdleCallback ? root.requestIdleCallback(() => resolve(), { timeout: 500 }) : setTimeout(resolve, 30)));
    // Kreslí se jen v klidu: ne při animaci hry
    const calm = async () => { while (env.busy()) await sleep(90); await idle(); if (env.busy()) await calm(); };
    let store = null;
    const Binder = () => root.MudrlantNestBinder;
    const openStore = () => { if (!store) store = Binder() ? Binder().openStore(STORE) : Promise.resolve(null); return store; };
    const fromStore = (key) => openStore().then(c => (c ? c.match(Binder().storeUrl(key)) : null)).then(res => (res ? res.blob() : null)).catch(() => null);
    const toStore = (key, blob) => openStore().then(c => c && c.put(Binder().storeUrl(key), new Response(blob, { headers: { 'Content-Type': 'image/webp' } }))).catch(() => {});
    const shrink = (big) => new Promise(resolve => {
        const small = root.document.createElement('canvas');
        small.width = PX;
        small.height = Math.round(PX * 1.4);
        const g = small.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(big, 0, 0, small.width, small.height);
        small.toBlob(blob => resolve(blob || null), 'image/webp', 0.86);
    });
    // Hotová karta se prolne všude, kde právě je její místo (data-alb), a příští vykreslení plochy ji už má rovnou
    const ready = async (key, blob) => {
        const url = root.URL.createObjectURL(blob);
        const probe = new root.Image();
        probe.src = url;
        try { await probe.decode(); } catch (e) { /* ukáže se, až ji prohlížeč načte */ }
        urls.set(key, url);
        root.document.querySelectorAll('[data-alb]').forEach(el => {
            if (el.dataset.alb !== key || el.querySelector('.dk-alb')) return;
            const im = new root.Image();
            im.alt = '';
            im.draggable = false;
            im.className = 'dk-alb dk-alb-in';
            im.src = url;
            const win = el.querySelector('.dk-win');
            el.insertBefore(im, win ? win.nextSibling : el.firstChild);
        });
    };
    const make = async ({ key, card }, rest = async () => {}) => {
        try {
            await rest();
            const big = await draw(card);
            const blob = big ? await shrink(big) : null;
            if (blob) { toStore(key, blob); await ready(key, blob); }
        } catch (e) { /* zůstane náhradní obrázek */ }
    };
    const work = async () => {
        if (working) return;
        working = true;
        while (queue.length) await make(queue.shift(), calm);
        working = false;
    };
    // Připravit karty (v pořadí, v jakém budou potřeba): uložené se načtou hned, zbytek se kreslí po jedné. first = před ostatní,
    // now = hned a mimo pořadí i během přehrávání (tvor z vejce, který se za chvíli ukáže velký)
    const prepare = async (cards, { first = false, now = false } = {}) => {
        if (!root.document || !root.MudrlantNestCard) return;
        const want = [];
        for (const card of cards || []) {
            if (!isAlbum(card)) continue;
            const key = keyOf(card);
            if (urls.has(key)) continue;
            if (known.has(key)) {
                const at = first || now ? queue.findIndex(x => x.key === key) : -1;
                if (at >= 0 && now) want.push(...queue.splice(at, 1)); else if (at > 0) queue.unshift(...queue.splice(at, 1));
                continue;
            }
            known.add(key);
            want.push({ key, card });
        }
        const blobs = await Promise.all(want.map(x => fromStore(x.key)));
        const missing = [];
        await Promise.all(want.map((x, i) => (blobs[i] ? ready(x.key, blobs[i]) : missing.push(x))));
        if (now) { await Promise.all(missing.map(x => make(x))); return; }
        if (first) queue.unshift(...missing); else queue.push(...missing);
        work();
    };
    // Úklid uložených karet: zůstanou základní podoby druhů a karty, které hráč může do duelu vzít teď (keep = karty)
    const tidy = (keep = []) => openStore().then(c => {
        if (!c) return null;
        const own = new Set(keep.filter(isAlbum).map(keyOf));
        const bases = new Set(K.SPECIES_IDS.map(id => keyOf({ id })));
        return c.keys().then(reqs => Promise.all(reqs.filter(req => { const key = decodeURIComponent(req.url.split('/__album/')[1] || ''); return !own.has(key) && !bases.has(key); }).map(req => c.delete(req))));
    }).catch(() => {});

    // --- Velká karta: jako vyjmutá karta v albu, jde s ní otáčet (nest-tilt.js) ---
    // box = [data-dk-zoom] z duel-karta-ui.js detail: hned ukazuje malou kartu, plná se dokreslí a vymění
    const zoom = async (box, card, { calm: still = false } = {}) => {
        if (!box || !isAlbum(card)) return null;
        const Tilt = root.MudrlantNestTilt;
        const spin = Tilt ? Tilt.wrap(box, { calm: still, tip: false }) : null;
        await sleep(60); // okno se nejdřív ukáže
        let big = null;
        try { big = await draw(card); } catch (e) { return spin; }
        if (!big || !box.isConnected) return spin;
        big.className = 'dk-zoom-full';
        box.querySelectorAll('.dk-win, .dk-alb').forEach(el => el.remove());
        box.insertBefore(big, box.firstChild);
        return spin;
    };

    return { STORE, PX, BASE, PLACE, LOW, ZOOM, EGG_ZOOM, upOf, cssRules, isAlbum, eggAt, styleFor, ownData, signOf, withLook, styleOf, keyOf, tierOf, dataOf, connect, prepare, tidy, zoom, urlOf: (card) => urls.get(keyOf(card)) || '', waiting: () => queue.length + (working ? 1 : 0) };
});
