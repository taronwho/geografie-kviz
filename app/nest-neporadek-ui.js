// Hnízdo: nepořádek podle tvora a místa (docs/sovicka/90-neporadek.md, obrázky docs/obrazky/94-neporadek.md), část ovladače
// nest-ui.js. Ve scéně leží vždy dva pásy po čtyřech kouscích: co napadalo v místě (neporadek-misto-*) a co zanechal tvor
// (neporadek-tvor-*). Každé místo má i vlastní název karty, nástroj a hlášku po úklidu, úklid odnese kousky z téhle scény.
// Kdy úklid čeká, úrovně a paraziti jsou v nest.js (EXTRA_NEEDS.uklid, messInfo), tady je jen vzhled a texty.
// Nový druh: řádek v MESS_SP. Nový domov: řádek v MESS_PLACE a obrázek branding/hnizdo/neporadek-misto-<domov>.png
// (scripts/hnizdo-art.py). Do té doby platí rozumná záloha (messGroup, messPlace). Úplnost hlídá tests/nest-neporadek.test.js.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestNeporadekUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const node = typeof module === 'object' && module.exports;
    const Domovy = node ? require('./nest-domovy.js') : root.MudrlantNestDomovy;
    const DomovyUi = node ? require('./nest-domovy-ui.js') : root.MudrlantNestDomovyUi;

    // --- Co po sobě zanechá tvor: skupina → druhy (nest.js SPECIES), obrázek icons/hnizdo/neporadek-tvor-<skupina>.webp ---
    const GROUPS = {
        // chomáčky prachového peří a pruhovaná pírka
        sova: ['sycek', 'pustik', 'palena', 'kalous', 'pustovka', 'vyrecek', 'kulisek', 'rousny', 'belavy', 'krahujova', 'snezna', 'bradaty', 'vyr',
            'blakiston', 'trpaslici', 'kralici', 'virginsky', 'brylaty', 'americky'],
        // pírka a slupky slunečnicových semínek
        ptak: ['sykora', 'kos', 'vrabec', 'vlastovka', 'kachna', 'mandarinka', 'kvesal', 'mandelik', 'husa', 'labut', 'kivi', 'pav', 'kolibrik', 'kakadu', 'ara', 'tukan', 'slepice',
            'pstros', 'dodo', 'hyl', 'cervenka', 'stehlik', 'sojka', 'straka', 'strakapoud', 'holub', 'brhlik', 'postolka', 'havran', 'krkavec', 'cikavac',
            'drozd', 'cetie', 'emu', 'tinama', 'sokol', 'kulik', 'vlhovec', 'dudek', 'vlha', 'modrinka', 'kejhal', 'penkava', 'parukarka', 'mlynarik', 'zvonek', 'cizek', 'dlask', 'krivka', 'brkoslav', 'kralicek', 'kane', 'orel', 'zluva', 'spacek', 'strizlik'],
        // pírko, rybí kostra, krunýř krevety a rybí šupina
        rybar: ['cap', 'lednacek', 'papuchalk', 'pelikan', 'plamenak', 'albatros', 'tucnak', 'chobotnice', 'alkoun', 'tlustozoby', 'konik', 'bennu'],
        // svlečená kůže a šupiny
        plaz: ['chameleon', 'jesterka', 'zelvicka', 'naga', 'amfisbaena', 'uzovka', 'varan', 'gekon', 'agama', 'leguan', 'kareta', 'lochneska', 'hydra', 'bazilisek', 'cinskydrak'],
        // průsvitné kousky svlečené kůže
        mlok: ['axolotl', 'salamandra', 'mlok', 'strasna', 'dvoubarva', 'barvirska', 'trojbarva', 'rohatka', 'rosnicka', 'krevetka'],
        // šupiny a prachová pírka
        pravek: ['raptor', 'pterodaktyl', 'triceratops', 'stegosaurus', 'brachiosaurus', 'archaeopteryx'],
        // ohryzané lístky a drobečky
        hmyz: ['beruska', 'svetluska', 'rohac', 'rumenice', 'tesarik', 'golias', 'vazka', 'jednorozec', 'koi', 'origami', 'cheprer', 'motyl'],
        // ohryzané lístky a stříbrné stopy slizu
        snek: ['snek'],
        // kousky pavučiny
        pavouk: ['tarantule'],
        // vločky popela a zlaté jiskry
        fenix: ['fenix'],
        // žhavé uhlíky a dračí šupiny
        drak: ['dracek', 'wyverna'],
        // šroubek, matka a kapky oleje
        robot: ['robot'],
        // zlatá duhová pírka a zlaté chmýří
        bajny: ['noh', 'hipogryf', 'kokatrice', 'garuda', 'aruna', 'yatagarasu', 'ohnivak'],
        // zelené ostny s kuličkou
        krtnik: ['krtnik'],
        // chomáčky srsti a krunýře malých raků
        ptakopysk: ['ptakopysk'],
        // vypadlé ostny, chomáček srsti a rozhrabaná hlína
        jezura: ['jezura', 'pchanku']
    };
    const MESS_SP = Object.fromEntries(Object.entries(GROUPS).flatMap(([group, list]) => list.map(sp => [sp, group])));
    // Druh bez řádku v MESS_SP: podle příznaků druhu, pak podle sousedů ve stejném domově (když jsou všichni z jedné skupiny), sova (jediná nemá
    // údaj o křídlech) a jinak ohryzané lístky s drobečky, které sedí ke každému zvířeti
    const messGroup = (sp, info) => {
        if (MESS_SP[sp]) return MESS_SP[sp];
        const s = info || {};
        if (s.bird) return 'ptak';
        if (s.reptile) return 'plaz';
        if (s.fish) return 'hmyz';
        if (s.kind === 'pravek') return 'pravek';
        const home = Domovy.domovOf(sp);
        const near = home ? [...new Set(Domovy.DOMOVY[home].sp.map(other => MESS_SP[other]).filter(Boolean))] : [];
        if (near.length === 1) return near[0];
        if (s.kind === 'pohadka') return s.wings ? 'bajny' : 'drak';
        return info && s.wings === undefined ? 'sova' : 'hmyz';
    };

    // --- Místo: čára pelíšku, posun do strany, karta, nástroj a hláška po úklidu ---
    // y = čára pelíšku v pixelech pozadí (1080 × 1912): výška nohou tvora ve fázi 3, nebo horní okraj přední vrstvy, když je výš. Řada
    // nepořádku leží těsně pod ní, vždy před tvorem i před předním okrajem pelíšku. x = o kolik px je pelíšek mimo střed,
    // s = zmenšení řad pro užší pelíšek, ať krajní kousky nevisí vedle něj.
    // Vánoční krmítko má řadu níž na prkénku pod hnízdem (přání hráče 13. 12. 2026) a more = vyšší stupně také na prkénku před
    // hnízdem (za ním by je hnízdo uřízlo a kousky by visely na jablku).
    const BROOM = 'predmet-kostet';
    const RAKE = 'predmet-hrabicky';
    const NET = 'predmet-sitko';
    const SHOVEL = 'predmet-lopatka';
    const MESS_PLACE = {
        nest: { y: 1147, s: 0.94, name: 'Vymést hnízdo', tool: BROOM, done: 'Hnízdo je vymetené a nastlané čistým mechem.' },
        lipa: { y: 1147, s: 0.94, name: 'Vymést hnízdo', tool: BROOM, done: 'Hnízdo je vymetené a nastlané čistým mechem.' },
        skala: { y: 1147, s: 0.82, name: 'Vymést hnízdo', tool: BROOM, done: 'Hnízdo je vymetené a nastlané čistými větvičkami.' },
        krmitko: { y: 1267, more: [['misto', 0, 58, 280, true], ['tvor', 196, 66, 270, true], ['tvor', -130, 44, 260, false], ['misto', 120, 46, 260, false]], name: 'Vymést krmítko', tool: BROOM, done: 'Krmítko je vymetené a hnízdo nastlané čistým mechem.' },
        pravek: { y: 1199, x: 15, name: 'Vymést hnízdo', tool: BROOM, done: 'Hnízdo je vymetené a nastlané čerstvým kapradím.' },
        jezirko: { y: 1147, x: 40, name: 'Uklidit leknín', tool: NET, done: 'List leknínu je čistý a voda kolem průzračná.' },
        prales: { y: 1157, name: 'Uklidit větev', tool: BROOM, done: 'Mechový polštář na větvi je zase čistý.' },
        zidka: { y: 1015, name: 'Omést kámen', tool: BROOM, done: 'Plochý kámen je ometený a hřeje na slunci.' },
        dvorek: { y: 1182, x: -18, s: 0.86, name: 'Vymést kurník', tool: BROOM, done: 'Kurník je vymetený a v hnízdě je čerstvá sláma.' },
        louka: { y: 1147, name: 'Uklidit list', tool: BROOM, done: 'List lopuchu je čistý a voní loukou.' },
        dilna: { y: 1077, s: 0.9, name: 'Zamést dílnu', tool: BROOM, done: 'Dílna je zametená a polštář vyklepaný.' },
        hrad: { y: 1147, s: 0.82, name: 'Vymést hnízdo', tool: BROOM, done: 'Hnízdo na hradbě je vymetené a nastlané čistou slámou.' },
        ohen: { y: 1110, x: 14, name: 'Vymést hnízdo', tool: BROOM, done: 'Ohnivé hnízdo je vymetené a voní skořicí.' },
        sopka: { y: 1155, x: 18, s: 0.9, name: 'Vymést jeskyni', tool: BROOM, done: 'Teplé oblázky jsou ometené od popela.' },
        sluj: { y: 1170, name: 'Uklidit poklad', tool: BROOM, done: 'Mince jsou srovnané a poklad se zase leskne.' },
        stit: { y: 1184, name: 'Vymést hnízdo', tool: BROOM, done: 'Hnízdo je vymetené a nastlané čerstvým vřesem.' },
        horska: { y: 1032, x: 12, name: 'Vymést hnízdo', tool: BROOM, done: 'Hnízdo je vymetené a nastlané čerstvým senem.' },
        oaza: { y: 1184, name: 'Uhrabat písek', tool: RAKE, done: 'Písek v oáze je uhrabaný do hladka.' },
        savana: { y: 1162, x: 15, name: 'Uhrabat písek', tool: RAKE, done: 'Důlek v písku je uhrabaný a nastlaný suchou trávou.' },
        potok: { y: 1157, x: 60, name: 'Uklidit břeh', tool: BROOM, done: 'Pelíšek na břehu je čistý a nastlaný listím.' },
        laguna: { y: 1156, name: 'Uklidit pláž', tool: RAKE, done: 'Písek na pláži je uhrabaný do hladka.' },
        kra: { y: 1147, name: 'Odházet sníh', tool: SHOVEL, done: 'Sněhový důlek je čistý a nadýchaný.' },
        utes: { y: 1146, x: 8, s: 0.94, name: 'Vymést hnízdo', tool: BROOM, done: 'Hnízdo na útesu je vymetené a nastlané suchou trávou.' },
        nebesa: { y: 1205, x: 8, name: 'Zamést terasu', tool: BROOM, done: 'Terasa je zametená a hnízdo ze stuh čisté.' },
        lotos: { y: 1090, s: 0.92, name: 'Uklidit květ', tool: NET, done: 'Lotosový květ je čistý a voda kolem průzračná.' },
        nora: { y: 1185, name: 'Vymést noru', tool: BROOM, done: 'Nora je vymetená a mechový pelíšek čistý.' },
        kmen: { y: 1140, name: 'Uklidit kmen', tool: BROOM, done: 'Vršek kmene je ometený od pilin a kůry.' },
        haj: { y: 1156, name: 'Uklidit háj', tool: BROOM, done: 'Pelíšek pod blahovičníky je čistý a voní eukalyptem.' },
        usvit: { y: 1223, x: 8, name: 'Vymést hnízdo', tool: BROOM, done: 'Hnízdo nad oblaky je vymetené a nastlané květy.' },
        vcelin: { y: 1201, x: 20, s: 0.9, name: 'Omést pařez', tool: BROOM, done: 'Pařez je ometený a hnízdo voní levandulí.' },
        jezero: { y: 1190, x: 14, name: 'Vyčistit tůňku', tool: NET, done: 'Voda v tůňce je zase čistá a průzračná.' },
        paseka: { y: 1197, x: 8, name: 'Uklidit paseku', tool: BROOM, done: 'Mechový pelíšek na pasece je čistý a voní květinami.' },
        svatyne: { y: 1251, x: 27, name: 'Omést svatyni', tool: BROOM, done: 'Kamenný oltář je ometený a hnízdo voní podzimním listím.' },
        tun: { y: 1186, x: 30, name: 'Vyčistit dno', tool: NET, done: 'Oblázky na dně jsou čisté a voda průzračná.' },
        tundra: { y: 1140, x: -8, name: 'Vymést důlek', tool: BROOM, done: 'Důlek na kopečku je čistý a suchý.' },
        koruna: { y: 1204, x: 12, art: 'nest', name: 'Vymést hnízdo', tool: BROOM, done: 'Hnízdo ve větvích je vymetené a nastlané suchou trávou.' },
        sad: { y: 1156, name: 'Vymést pelíšek', tool: BROOM, done: 'Proutěný pelíšek je čistý a nastlaný čerstvým jetelem.' },
        vodopad: { y: 1192, x: 8, name: 'Omést ostrůvek', tool: BROOM, done: 'Mechový ostrůvek je ometený a zelený.' },
        mauricius: { y: 1176, x: 10, name: 'Vymést hnízdo', tool: BROOM, done: 'Hnízdo z palmových listů je čisté a suché.' },
        hvezdnykruh: { y: 1196, name: 'Omést kruh', tool: BROOM, done: 'Kamenný kruh je ometený a mech uprostřed zase čistý.' },
        pahorek: { y: 1227, name: 'Vymést hnízdo', tool: BROOM, done: 'Hnízdo na pahorku je vymetené a nastlané suchou trávou.' },
        duny: { y: 1189, name: 'Uhrabat písek', tool: RAKE, done: 'Písek v důlku je uhrabaný a hladký.' },
        ctyrlistky: { y: 1228, x: 10, name: 'Vymést pelíšek', tool: BROOM, done: 'Pelíšek z jetele je čistý a nastlaný suchou trávou.' },
        skaly: { y: 1154, x: 10, name: 'Omést skálu', tool: BROOM, done: 'Skála je ometená a kameny zase hřejí.' },
        obsidian: { y: 1139, name: 'Vymést pelíšek', tool: BROOM, done: 'Mechový pelíšek je čistý a kamínky kolem se lesknou.' },
        bazina: { y: 1156, name: 'Uklidit mech', tool: BROOM, done: 'Rákosový ostrůvek je čistý a mech zase načechraný.' },
        zeland: { y: 1161, x: 10, name: 'Uhrabat listí', tool: RAKE, done: 'Listí před norou je uhrabané a načechrané.' }
    };
    // Místo bez řádku (nový domov): čára podle usazení tvora (nest-domovy-ui.js BED_*), nepořádek ze skalního výklenku a obecné texty
    const BASE_Y = 1147;
    // Tajemné hnízdo (jen mládě, které tu čeká na svůj domov): mechový pelíšek má nepořádek dubu
    const TAJNE_MESS = { y: BASE_Y + DomovyUi.bedY('tajne1') + Math.round(DomovyUi.bedPx('tajne1') * 0.74), art: 'nest', name: 'Vymést hnízdo', tool: BROOM, done: 'Mechový pelíšek je vymetený a čistý.' };
    const TUNKA_MESS = { x: DomovyUi.bedX('tajne21'), y: BASE_Y + DomovyUi.bedY('tajne21') + Math.round(DomovyUi.bedPx('tajne21') * 0.74), art: 'tun', name: 'Vyčistit tůňku', tool: NET, done: 'Voda v tůňce je zase čistá a průzračná.' };
    const messPlace = (place) => MESS_PLACE[place] || (DomovyUi.isTajne(place) ? (DomovyUi.isTunka(place) ? TUNKA_MESS : TAJNE_MESS) : null) || {
        y: BASE_Y + DomovyUi.bedY(place) + Math.round(DomovyUi.bedPx(place) * 0.74), x: DomovyUi.bedX(place), art: 'skala',
        name: 'Uklidit', tool: BROOM, done: 'Všude je zase čisto.'
    };
    // Karta v záložce Uklidit: název a nástroj podle místa
    const messCard = (place) => { const p = messPlace(place); return { name: p.name, art: p.tool }; };
    const messDone = (place) => messPlace(place).done;

    // --- Rozmístění ve scéně (souřadnice pozadí v px, x od středu pelíšku) ---
    const BG = DomovyUi.BG || { w: 1080, h: 1912 };
    // [co, posun středu x, spodek pod čárou pelíšku, šířka, převrácený]. Pás místa vlevo, pás tvora vpravo a o kousek níž, sotva se
    // dotýkají, ať žádný kousek není schovaný. Pásy se lehce naklánějí doprostřed (hn-mess-l, hn-mess-r), takže řada kopíruje
    // oblouk předního okraje pelíšku a neleží jako podle pravítka.
    const FRONT_ROW = [['misto', -154, 28, 310, false], ['tvor', 154, 32, 310, false]];
    // Vyšší stupně přidají za tvora (před pozadím) další pásy: 2 místo, 3 i tvor, 4 oba ještě jednou menší
    const BACK_ROWS = [['misto', -152, -28, 290, true], ['tvor', 152, -32, 290, true], ['tvor', -128, -62, 250, false], ['misto', 128, -66, 250, false]];
    const BACK_COUNT = [0, 0, 1, 2, 4];
    const TOOL = 210;  // nástroj při úklidu (strana čtverce)
    const SWEEP_MS = 2200; // jak dlouho úklid trvá (nest-pece-ui.js FX_TIME.sweep)
    const RATIO = 4;   // box pásu 4 : 1, pás (3,7 až 7,3 : 1) v něm sedí spodkem na čáře (.hn-mess: object-position 50 % 100 %)

    const messSrc = (Nest, ART, what, place, sp) => `${ART}/neporadek-${what === 'misto' ? `misto-${messPlace(place).art || place}` : `tvor-${messGroup(sp, Nest.SPECIES[sp])}`}.webp`;
    // Obrázky nepořádku místa a tvora a nástroj na úklid (stahování předem, nest-predem.js)
    const messArt = (Nest, ART, place, sp) => [...['misto', 'tvor'].map(what => messSrc(Nest, ART, what, place, sp)), `${ART}/${messPlace(place).tool}.webp`];

    // Nepořádek jednou pro nest-ui.js: { Nest, ART, at } (at = data-at="x,y,šířka,výška", usadí ho fitScene a placeScene)
    const create = ({ Nest, ART, at }) => {
        const src = (what, place, sp) => messSrc(Nest, ART, what, place, sp);
        const strip = (place, sp, level) => ([what, dx0, dy0, w0, flip]) => {
            const p = messPlace(place);
            const [dx, dy, w] = [dx0 * (p.s || 1), dy0 < 0 ? dy0 * (p.s || 1) : dy0, w0 * (p.s || 1)];
            const h = w / RATIO;
            const cls = `hn-mess ${dx < 0 ? 'hn-mess-l' : 'hn-mess-r'}${flip ? ' hn-mess-flip' : ''}${level >= 4 ? ' hn-mess-grime' : ''} absolute object-contain`;
            return `<img src="${src(what, place, sp)}" alt="" draggable="false" data-mess="${what}" class="${cls}" ${at((BG.w / 2 + (p.x || 0) + dx - w / 2) / BG.w, (p.y + dy - h) / BG.h, w / BG.w, h / BG.h)}>`;
        };
        const layer = (name, attrs, rows, place, level, sp) => `<div data-nest-layer="${name}"${attrs} data-mess-place="${place}" data-mess-sp="${messGroup(sp, Nest.SPECIES[sp])}" aria-hidden="true" class="hn-amb pointer-events-none absolute left-0 top-0 h-full w-full">${rows.map(strip(place, sp, level)).join('')}</div>`;
        // Úklid: kousky ze scény odletí a nástroj místa přejede přes řadu. take(okno): vrstvy nepořádku před překreslením (kopie
        // i s polohou), play(efekty, kopie, místo): řadu vepředu přidá do vrstvy efektů, kterou nest-pece-ui.js react po FX_TIME.sweep
        // uklidí, pásy zezadu vrátí za tvora (jinak by mu na chvíli skočily před břicho) a po stejné době je odebere.
        // Pohyb je v src/input.css (hn-swept*), při „omezit pohyb“ se neukáže nic.
        const take = (scope) => (scope ? [...scope.querySelectorAll('[data-nest-stage] [data-nest-layer^="neporadek"]')].map(el => el.cloneNode(true)) : []);
        const play = (fx, layers, place) => {
            if (!fx || !layers.length) return;
            const p = messPlace(place);
            const stage = fx.parentElement;
            const body = stage && [...stage.children].find(el => el.matches('[data-nest-creature]') || el.querySelector('[data-nest-creature]'));
            layers.forEach(layer => {
                const behind = layer.dataset.nestLayer === 'neporadek-vzadu';
                for (const name of ['data-nest-layer', 'data-nest-mess', 'data-nest-dirty']) layer.removeAttribute(name);
                layer.classList.remove('hn-amb');
                layer.classList.add('hn-swept');
                if (behind && body) {
                    stage.insertBefore(layer, body);
                    setTimeout(() => layer.remove(), SWEEP_MS);
                } else fx.append(layer);
            });
            const tool = document.createElement('img');
            tool.src = `${ART}/${p.tool}.webp`;
            tool.alt = '';
            tool.draggable = false;
            tool.className = 'hn-swept-tool absolute object-contain';
            tool.style.left = `${(BG.w / 2 + (p.x || 0) - TOOL / 2) / BG.w * 100}%`;
            tool.style.top = `${(p.y + 44 - TOOL) / BG.h * 100}%`;
            tool.style.width = `${TOOL / BG.w * 100}%`;
            tool.style.height = `${TOOL / BG.h * 100}%`;
            layers[layers.length - 1].append(tool);
        };
        const extra = (rows, level) => rows.slice(0, BACK_COUNT[Math.min(4, Math.max(1, level))]);
        const rowsBehind = (place, level) => (messPlace(place).more ? [] : extra(BACK_ROWS, level).reverse());
        const rowsFront = (place, level) => [...FRONT_ROW, ...extra(messPlace(place).more || [], level)].sort((a, b) => a[2] - b[2]);
        return {
            // Za tvorem (od 2. stupně)
            back: (place, level, sp) => { const rows = rowsBehind(place, level); return rows.length ? layer('neporadek-vzadu', '', rows, place, level, sp) : ''; },
            // Před tvorem a předním okrajem pelíšku
            front: (place, level, sp) => layer('neporadek', ` data-nest-mess="${level}"${level >= 3 ? ' data-nest-dirty' : ''}`, rowsFront(place, level), place, level, sp),
            card: messCard,
            done: messDone,
            take, play
        };
    };

    return { BACK_COUNT, BACK_ROWS, FRONT_ROW, GROUPS, MESS_PLACE, MESS_SP, create, messArt, messCard, messDone, messGroup, messPlace };
});
