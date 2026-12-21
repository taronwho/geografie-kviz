// Hnízdo: speciální domovy tvorů (docs/sovicka/72-specialni-domovy.md), část logiky nest.js. Tabulka domovů (kdo v nich bydlí,
// kdo v nich může bydlet jako host, oblíbená péče, živé prostředí) a pravidla: získání domova, kam jde vejce a mládě, stěhování
// tvora z hnízda do domova, host v domově a oblíbená péče jednou denně.
// Tabulka je statická (nest.js ji potřebuje hned na začátku pro HOMES, homeOf a kindOf), create(ctx) dává logiku; nest.js ji volá
// na místě, kde je stavba hnízd, a výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu a bez sítě; v Node přes require,
// v prohlížeči se načte před nest.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestDomovy = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // --- Domovy (přání hráče 21. 12. 2026) ---
    // Každý speciální tvor (všichni, kdo nejsou sova ani běžný či vzácný pták, a všichni super vzácní a legendární tvorové) bydlí
    // ve svém domově místo hnízda na stromě. Domov sdílí jen tvorové, u kterých je to opravdu jasné (dinosauři), jinak má každý
    // svůj. Nový domov = nový řádek: id (c.w tvora, klíč ozdob a obrázků icons/hnizdo/domov-<id>-<doba>.webp), name, short (cedulka),
    // where (kde je: „v jezírku“), to (kam: „do jezírka“), text (popis prázdného domova), sp (druhy ze SPECIES, které tu bydlí),
    // hosts (běžní a vzácní tvorové, kteří se sem hodí víc než do hnízda na stromě; jen když hráč domov už má), plan (plánovaní
    // tvorové z docs/sovicka/58-planovani-tvorove.md, jen přehled), care (oblíbená péče: label na kartě, icon z icons.js, text po
    // splnění) a amb (živé prostředí, nest-domovy-ui.js). Vánoční krmítko (hýl) je domov, který už byl; oblíbenou péči má v CARE_EXTRA.
    const DOMOVY = {
        pravek: {
            name: 'Pravěká mýtina', short: 'Mýtina', where: 'na pravěké mýtině', to: 'na pravěkou mýtinu',
            text: 'Mýtina s přesličkami a obřími kapradinami, jaké rostly v době dinosaurů.',
            sp: ['raptor', 'pterodaktyl'], hosts: [], plan: ['triceratops', 'stegosaurus', 'brachiosaurus', 'archaeopteryx'],
            care: { label: 'Schovat se v kapradí', icon: 'leaf', text: 'Kapradiny jsou vyšší než mládě samo. Schovávaná v nich je nejlepší hra.' },
            amb: ['pollen', 'mist']
        },
        jezirko: {
            name: 'Jezírko', short: 'Jezírko', where: 'v jezírku', to: 'do jezírka',
            text: 'Klidné jezírko s lekníny, rákosím a průzračnou vodou.',
            sp: ['axolotl'], hosts: ['kachna', 'labut', 'lednacek'], plan: ['rosnička', 'mlok skvrnitý', 'kapr koi', 'vážka'],
            care: { label: 'Zaplavat si', icon: 'waves', text: 'Voda v jezírku je čistá a chladivá. Mezi lekníny se plave nejlíp.' },
            amb: ['ripple', 'pollen']
        },
        prales: {
            name: 'Deštný prales', short: 'Prales', where: 'v deštném pralese', to: 'do deštného pralesa',
            text: 'Teplý a vlhký prales s lianami a listy velkými jako deštník.',
            sp: ['chameleon'], hosts: ['tukan', 'ara', 'kakadu', 'kolibrik'], plan: ['leguán', 'bazilišek zelený'],
            care: { label: 'Osvěžit se v dešti', icon: 'droplets', text: 'Teplé kapky z listů osvěží. V deštném pralese prší skoro každý den.' },
            amb: ['drop', 'mist']
        },
        zidka: {
            name: 'Kamenná zídka', short: 'Zídka', where: 'na kamenné zídce', to: 'na kamennou zídku',
            text: 'Slunná zídka z plochých kamenů s mateřídouškou ve spárách.',
            sp: ['jesterka'], hosts: [], plan: ['užovka'],
            care: { label: 'Vyhřát se na kameni', icon: 'sun', text: 'Kámen nahřátý od slunce hřeje do bříška. Plazi se tak zahřívají, protože sami teplo nevyrábějí.' },
            amb: ['dust']
        },
        dvorek: {
            name: 'Selský dvorek', short: 'Dvorek', where: 'na selském dvorku', to: 'na selský dvorek',
            text: 'Dvorek s plaňkovým plotem, slámou a starou pumpou.',
            sp: ['slepice'], hosts: ['husa'], plan: ['zlatá husa'],
            care: { label: 'Pozobat zrní', icon: 'sprout', text: 'Na dvorku se vždycky najde pár zrníček. A po jídle koupel v prachu.' },
            amb: ['dust']
        },
        louka: {
            name: 'Rozkvetlá louka', short: 'Louka', where: 'na rozkvetlé louce', to: 'na rozkvetlou louku',
            text: 'Louka plná kopretin, zvonků a jetele.',
            sp: ['beruska'], hosts: [], plan: ['světluška'],
            care: { label: 'Prolézt se po květech', icon: 'flower-2', text: 'Z květu na květ. Na louce voní jetel a bzučí čmeláci.' },
            amb: ['pollen']
        },
        dilna: {
            name: 'Dílna', short: 'Dílna', where: 'v dílně', to: 'do dílny',
            text: 'Útulná dílna s ponkem, ozubenými kolečky a lampou.',
            sp: ['robot'], hosts: [], plan: ['origami ptáček', 'křišťálový ptáček'],
            care: { label: 'Vyleštit se', icon: 'sparkles', text: 'Měkký hadřík a kapka oleje. Všechno se blýská jako nové.' },
            amb: ['glint', 'dust']
        },
        hrad: {
            name: 'Hradní zřícenina', short: 'Zřícenina', where: 'na hradní zřícenině', to: 'na hradní zříceninu',
            text: 'Stará hradní zřícenina s břečťanem na hradbách.',
            sp: ['kokatrice'], hosts: [], plan: ['bazilišek (bájný)'],
            care: { label: 'Hlídat z hradeb', icon: 'castle', text: 'Z hradeb je vidět daleko do kraje. Stráž je důležitá práce.' },
            amb: ['mist', 'dust']
        },
        ohen: {
            name: 'Ohnivé hnízdo na skále', short: 'Ohnivé hnízdo', where: 'v ohnivém hnízdě', to: 'do ohnivého hnízda',
            text: 'Hnízdo z vonných větviček na vysoké skále, ve kterém tiše plápolají plamínky.',
            sp: ['fenix'], hosts: [], plan: ['raroh'],
            care: { label: 'Ohřát se v plamíncích', icon: 'flame', text: 'Plamínky hřejí, ale nepálí. Bájnému ptákovi dodávají sílu.' },
            amb: ['ember']
        },
        sopka: {
            name: 'Sopečná jeskyně', short: 'Sopka', where: 'v sopečné jeskyni', to: 'do sopečné jeskyně',
            text: 'Jeskyně pod sopkou, kde ve skulinách žhnou uhlíky.',
            sp: ['salamandra'], hosts: [], plan: [],
            care: { label: 'Vyhřát se u uhlíků', icon: 'flame', text: 'Žhavé uhlíky příjemně hřejí. Podle starých pověstí salamandře oheň neublíží.' },
            amb: ['ember']
        },
        sluj: {
            name: 'Dračí sluj s pokladem', short: 'Sluj', where: 'v dračí sluji', to: 'do dračí sluje',
            text: 'Skalní sluj s hromádkou zlatých mincí a drahokamů.',
            sp: ['dracek'], hosts: [], plan: [],
            care: { label: 'Přepočítat poklad', icon: 'gem', text: 'Mince cinkají a drahokamy se třpytí. Draci v pohádkách svůj poklad rádi přepočítávají.' },
            amb: ['glint', 'ember']
        },
        stit: {
            name: 'Skalní štít ve vichru', short: 'Štít', where: 'na skalním štítu', to: 'na skalní štít',
            text: 'Vysoký skalní štít, kolem kterého fičí vítr.',
            sp: ['wyverna'], hosts: [], plan: [],
            care: { label: 'Proletět se ve vichru', icon: 'feather', text: 'Silný vítr nese křídla vysoko nad skály.' },
            amb: ['snow', 'mist']
        },
        horska: {
            name: 'Horská louka pod hradem', short: 'Horská louka', where: 'na horské louce', to: 'na horskou louku',
            text: 'Horská louka s rozkvetlým hořcem, nad kterou stojí starý hrad.',
            sp: ['hipogryf'], hosts: [], plan: [],
            care: { label: 'Proběhnout se po louce', icon: 'mountain', text: 'Na horské louce je dost místa na cval i na rozběh ke vzletu.' },
            amb: ['pollen']
        },
        oaza: {
            name: 'Pouštní oáza se zříceninou', short: 'Oáza', where: 'v pouštní oáze', to: 'do pouštní oázy',
            text: 'Oáza s palmami a studánkou u staré zříceniny v poušti.',
            sp: ['amfisbaena'], hosts: [], plan: [],
            care: { label: 'Zchladit se ve stínu', icon: 'palmtree', text: 'Ve stínu palem u studánky je příjemně, i když poušť kolem pálí.' },
            amb: ['dust', 'ripple']
        },
        savana: {
            name: 'Savana s akácií', short: 'Savana', where: 'na savaně', to: 'na savanu',
            text: 'Široká travnatá savana s deštníkovitou akácií.',
            sp: ['pstros'], hosts: [], plan: [],
            care: { label: 'Proběhnout se savanou', icon: 'footprints', text: 'Po savaně se běží daleko. Dospělý pštros uběhne až 70 kilometrů za hodinu.' },
            amb: ['dust']
        },
        potok: {
            name: 'Australský potok s norou', short: 'Potok', where: 'u australského potoka', to: 'k australskému potoku',
            text: 'Potok s norou v břehu mezi blahovičníky.',
            sp: ['ptakopysk'], hosts: [], plan: [],
            care: { label: 'Zalovit v potoce', icon: 'fish', text: 'Na dně potoka je spousta drobné havěti. Ptakopysk pod vodou zavírá oči a kořist hledá zobákem.' },
            amb: ['ripple']
        },
        laguna: {
            name: 'Písečná pláž', short: 'Pláž', where: 'na písečné pláži', to: 'na písečnou pláž',
            text: 'Teplá písečná pláž s mušlemi a mělkou lagunou.',
            sp: ['zelvicka'], hosts: ['pelikan', 'plamenak'], plan: [],
            care: { label: 'Zabrouzdat si v mělčině', icon: 'shell', text: 'Teplá mělká voda a jemný písek. Mezi mušlemi je vždycky co objevovat.' },
            amb: ['ripple', 'glint']
        },
        kra: {
            name: 'Ledová kra', short: 'Kra', where: 'na ledové kře', to: 'na ledovou kru',
            text: 'Velká ledová kra uprostřed studeného moře.',
            sp: ['tucnak'], hosts: [], plan: [],
            care: { label: 'Sklouznout se po ledu', icon: 'mountain-snow', text: 'Po bříšku to po ledu jede nejrychleji. Tučňáci tak opravdu cestují.' },
            amb: ['snow', 'glint']
        },
        utes: {
            name: 'Útes nad oceánem', short: 'Útes', where: 'na útesu nad oceánem', to: 'na útes nad oceánem',
            text: 'Strmý útes nad oceánem, kde hnízdí mořští ptáci.',
            sp: ['albatros'], hosts: ['papuchalk'], plan: [],
            care: { label: 'Zaplachtit ve větru', icon: 'bird', text: 'Vítr od oceánu nese křídla skoro bez mávnutí.' },
            amb: ['mist']
        },
        nebesa: {
            name: 'Nebeský chrám v oblacích', short: 'Nebeský chrám', where: 'v nebeském chrámu', to: 'do nebeského chrámu',
            text: 'Zlatý chrám vysoko v oblacích.',
            sp: ['noh'], hosts: [], plan: [],
            care: { label: 'Vznést se nad oblaka', icon: 'star', text: 'Nad oblaky svítí slunce, i když dole prší.' },
            amb: ['mist', 'glint']
        },
        lotos: {
            name: 'Lotosová zahrada', short: 'Lotosy', where: 'v lotosové zahradě', to: 'do lotosové zahrady',
            text: 'Tichá zahrada s rybníčkem plným lotosových květů.',
            sp: ['naga'], hosts: [], plan: [],
            care: { label: 'Odpočinout mezi lotosy', icon: 'moon', text: 'Lotosové květy se ráno otevírají a odpoledne zavírají. Mezi nimi je ticho a klid.' },
            amb: ['ripple', 'pollen']
        },
        nora: {
            name: 'Krystalová nora', short: 'Nora', where: 'v krystalové noře', to: 'do krystalové nory',
            text: 'Nora hluboko pod zemí, kde ze stěn rostou třpytivé krystaly.',
            sp: ['krtnik'], hosts: [], plan: [],
            care: { label: 'Zahrabat se do hlíny', icon: 'pickaxe', text: 'Měkká hlína se hrabe skoro sama. Krystaly ve stěnách se při tom třpytí.' },
            amb: ['glint']
        }
    };
    const DOMOV_IDS = Object.keys(DOMOVY);
    // Oblíbená péče v místě, které už bylo: Vánoční krmítko je domov hýla (SPECIES.hyl.home)
    const CARE_EXTRA = {
        krmitko: { label: 'Pochutnat si na semínkách', icon: 'sprout', text: 'V krmítku jsou semínka a jeřabiny. Hýl má silný zobák a semínka louská snadno.' }
    };
    // Druh → domov (speciální tvor) a druh → domovy, kam se hodí jako host
    const SP_DOMOV = {};
    const HOST_DOMOVY = {};
    for (const id of DOMOV_IDS) {
        for (const sp of DOMOVY[id].sp) SP_DOMOV[sp] = id;
        for (const sp of DOMOVY[id].hosts) (HOST_DOMOVY[sp] = HOST_DOMOVY[sp] || []).push(id);
    }
    const domovOf = (sp) => SP_DOMOV[sp] || '';
    const hostDomovy = (sp) => HOST_DOMOVY[sp] || [];
    const isDomov = (place) => Object.prototype.hasOwnProperty.call(DOMOVY, place);
    // Obrázky domovů (icons/hnizdo/domov-<id>-<den|soumrak|noc>.webp a -predek.webp, docs/obrazky) dělá jiný agent. Domov s hotovými
    // obrázky se zapíše sem; do té doby scéna používá skalní výklenek (skala-<doba>.webp) a jeho přední okraj.
    const ART_READY = [];
    const ART_DIR = 'icons/hnizdo';
    const domovArt = (place, tod) => `${ART_DIR}/domov-${place}-${tod}.webp`;
    const domovFront = (place, tod) => `${ART_DIR}/domov-${place}-${tod}-predek.webp`;
    // Od kterého dne se speciální tvor sám stěhuje z hnízda do volného domova a super vzácné vejce za hry jde rovnou do domova
    // (den nasazení); dřívější dny (i testy s dřívějšími daty) se chovají jako dřív
    const DOMOVY_FROM = '2026-12-21';
    // Odměna za oblíbenou péči (jednou denně, jako úklid)
    const CARE_FEATHERS = 2;

    const create = (ctx) => {
        const { HOMES, NESTS, homeId, isAdult, kindOf, placeOf } = ctx;
        // Získané domovy: hráč má (nebo měl) speciálního tvora ze skupiny domova se známým druhem: super vzácné vejce, mládě,
        // dospělého v lese i vzpomínku. Domov se nestaví a nezmizí (záznamy tvorů v Hnízdě zůstávají i jako vzpomínky).
        const ownedDomovy = (state) => {
            const out = new Set();
            for (const c of Object.values((state && state.c) || {})) if (c && SP_DOMOV[c.sp]) out.add(SP_DOMOV[c.sp]);
            return out;
        };
        const domovOwned = (state, place) => ownedDomovy(state).has(place);
        // Host: běžný či vzácný tvor se známým druhem, který se do domova hodí (DOMOVY[…].hosts)
        const isHost = (c, place) => Boolean(c && c.sp) && hostDomovy(c.sp).includes(place);
        // Smí tvor na místě zůstat (nest.js resolveNest)? Ve svém místě (hnízdo, krmítko, vlastní domov) vždy, host ve svém domově
        // a speciální tvor i v hnízdě na stromě: vyrostl tam dřív, než domovy byly, nebo se vylíhl ze vzácného vejce při plném domově
        const canStay = (c, place) => {
            const kind = placeOf(c);
            const site = kindOf(place);
            return site === kind || (site === 'nest' && isDomov(kind)) || (isDomov(place) && kind === 'nest' && isHost(c, place));
        };
        // Může tvor na místo nově přijít (vejce ze skladu, mládě od babičky, návrat z lesa)? Do hnízda jen ten, kdo bydlí v hnízdech,
        // do domova jeho speciální tvor a host jen do domova, který hráč už získal
        const canPlace = (state, c, place) => {
            const kind = placeOf(c);
            if (!HOMES.includes(place)) return false;
            if (kindOf(place) === kind) return true;
            return isDomov(place) && kind === 'nest' && isHost(c, place) && domovOwned(state, place);
        };
        // Volné získané domovy, kam se tvor hodí jako host (v pořadí tabulky)
        const guestHomes = (state, c) => hostDomovy(c && c.sp).filter(place => domovOwned(state, place) && !homeId(state, place));
        // Domov, kam tvor přednostně jde, když přichází (vejce do Hnízda, mládě, vylíhnutí v hnízdě): speciální tvor do svého domova,
        // host do volného získaného domova (přání hráče 21. 12. 2026: vejce jde primárně do správného domova). Obsazený = ''.
        const preferredDomov = (state, c) => {
            const own = placeOf(c);
            if (isDomov(own)) return homeId(state, own) ? '' : own;
            return guestHomes(state, c)[0] || '';
        };
        // Speciální tvor (vejce nebo mládě) v hnízdě na stromě se přestěhuje do svého domova, jakmile je volný (od DOMOVY_FROM).
        // Dospělý zůstane, odkud ho hráč pošle do Sovího lesa. Na každý domov nejvýš jeden; pořadí podle míst a id, ať dvě zařízení
        // rozhodnou stejně (sloučení pak vezme novější přesun, nic se nezdvojí). Host se sám nestěhuje (jen při příchodu a vylíhnutí),
        // takže ho hráč může nechat v hnízdě.
        const settleDomovy = (state, today, now, events) => {
            if (!today || today < DOMOVY_FROM) return;
            const ids = Object.keys(state.c).filter(id => NESTS.includes(state.c[id].w))
                .sort((a, b) => NESTS.indexOf(state.c[a].w) - NESTS.indexOf(state.c[b].w) || (a < b ? -1 : 1));
            for (const id of ids) {
                const c = state.c[id];
                const to = placeOf(c);
                if (!isDomov(to) || isAdult(c) || homeId(state, to)) continue;
                const from = c.w;
                c.w = to; c.at = now;
                events.push({ kind: 'domov-move', id, from, to });
            }
        };
        // Vylíhnutí v hnízdě na stromě (druh vzácného a běžného vejce je až teď známý): mládě se hned přestěhuje do volného domova,
        // speciální tvor do svého (od DOMOVY_FROM), host do získaného. Vrací místo, kam šlo, jinak ''.
        const hatchHome = (state, id, today, now) => {
            const c = state.c[id];
            if (!c || !NESTS.includes(c.w)) return '';
            if (isDomov(placeOf(c)) && (!today || today < DOMOVY_FROM)) return '';
            const to = preferredDomov(state, c);
            if (!to) return '';
            c.w = to; c.at = now;
            return to;
        };
        // Přestěhování na přání hráče: vejce se známým druhem nebo mládě hosta mezi hnízdem a volným získaným domovem, speciální
        // tvor z hnízda do svého volného domova. Dospělý zůstává, kde je. Vrací chybu, nebo ''.
        const moveHome = (state, id, place, now) => {
            const c = state.c[id];
            if (!c || !HOMES.includes(c.w) || isAdult(c)) return 'Tohle nejde.';
            if (c.w === place) return 'Tady už bydlí.';
            if (!canPlace(state, c, place)) return isDomov(place) ? `Sem se nehodí. ${DOMOVY[place].name} je pro jiné tvory.` : 'Sem se nehodí.';
            if (homeId(state, place)) return isDomov(place) ? `${DOMOVY[place].name}: tady už někdo bydlí.` : 'Hnízdo je obsazené.';
            c.w = place; c.at = now;
            return '';
        };
        // Oblíbená péče (jednou denně, CARE_FEATHERS peříček): mladý vylíhnutý tvor ve svém domově nebo host v domově, hýl v krmítku
        const careOf = (c) => {
            if (!c || !c.hatched || isAdult(c)) return null;
            if (isDomov(c.w) && (placeOf(c) === c.w || isHost(c, c.w))) return DOMOVY[c.w].care;
            return CARE_EXTRA[c.w] && placeOf(c) === c.w ? CARE_EXTRA[c.w] : null;
        };
        return { ownedDomovy, domovOwned, isHost, canStay, canPlace, guestHomes, preferredDomov, settleDomovy, hatchHome, moveHome, careOf };
    };
    return {
        DOMOVY, DOMOV_IDS, CARE_EXTRA, SP_DOMOV, HOST_DOMOVY, ART_READY, DOMOVY_FROM, CARE_FEATHERS,
        domovOf, hostDomovy, isDomov, domovArt, domovFront, create
    };
});
