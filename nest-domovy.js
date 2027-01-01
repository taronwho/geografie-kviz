// Hnízdo: speciální domovy tvorů (docs/sovicka/72-specialni-domovy.md), část logiky nest.js. Tabulka domovů (kdo v nich bydlí,
// kdo v nich může bydlet jako host, oblíbená péče, živé prostředí) a pravidla: získání domova, kam jde vejce a mládě, stěhování
// tvora z hnízda do domova, host v domově a oblíbená péče jednou denně.
// Tabulka je statická (nest.js ji potřebuje hned na začátku pro HOMES, homeOf a kindOf), create(ctx) dává logiku; nest.js ji volá
// na místě, kde je stavba hnízd, a výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu a bez sítě; v Node přes require,
// v prohlížeči se načte před nest.js.
(function (root, factory) {
    const node = typeof module === 'object' && module.exports;
    const api = factory(node ? require('./nest-domov-stavba.js') : root.MudrlantNestDomovStavba);
    if (node) module.exports = api;
    else root.MudrlantNestDomovy = api;
})(typeof self !== 'undefined' ? self : this, (Stavba) => {
    'use strict';
    // --- Domovy (přání hráče 21. 12. 2026) ---
    // Každý speciální tvor (všichni, kdo nejsou sova ani běžný či vzácný pták, a všichni super vzácní a legendární tvorové) bydlí
    // ve svém domově místo hnízda na stromě. Domov sdílí jen tvorové, u kterých je to opravdu jasné (dinosauři), jinak má každý
    // svůj. Nový domov = nový řádek: id (c.w tvora, klíč ozdob a obrázků icons/hnizdo/domov-<id>-<doba>.webp), name, short (cedulka),
    // where (kde je: „v jezírku“), to (kam: „do jezírka“), text (popis prázdného domova), sp (druhy ze SPECIES, které tu bydlí),
    // hosts (běžní a vzácní tvorové, kteří se sem hodí víc než do hnízda na stromě; jen když hráč domov už má), plan (plánovaní
    // tvorové z docs/sovicka/58-planovani-tvorove.md, jen přehled), care (oblíbená péče: label na kartě, icon z icons.js, text po
    // splnění, guest = péče hosta podle toho, co jeho druh opravdu dělá: vlastní text vždy, label a icon, když se název domácího
    // tvora k hostovi nehodí). Klíč péče i odměna jsou pro všechny stejné, server název nezná. Scénu (živé prostředí, přední okraj pelíšku, místa ozdob)
    // má nest-domovy-ui.js podle obrázků (docs/obrazky/87-specialni-domovy.md).
    // Vánoční krmítko (hýl) je domov, který už byl; oblíbenou péči má v CARE_EXTRA.
    const DOMOVY = {
        pravek: {
            name: 'Pravěká mýtina', short: 'Mýtina', where: 'na pravěké mýtině', to: 'na pravěkou mýtinu',
            text: 'Mýtina s obřími kapradinami, přesličkami a vodopádem, jako v době dinosaurů.',
            sp: ['raptor', 'pterodaktyl', 'triceratops', 'stegosaurus', 'brachiosaurus', 'archaeopteryx'], hosts: [], plan: [],
            care: { label: 'Schovat se v kapradí', icon: 'leaf', text: 'Kapradiny jsou vyšší než mládě samo. Schovávaná v nich je nejlepší hra.' }
        },
        jezirko: {
            name: 'Lesní jezírko', short: 'Jezírko', where: 'v lesním jezírku', to: 'do lesního jezírka',
            text: 'Klidné lesní jezírko s lekníny, orobincem a vrbou nad vodou.',
            sp: ['axolotl', 'vazka', 'mlok', 'rosnicka'], hosts: ['kachna', 'labut', 'lednacek', 'cetie', 'vlhovec', 'mandarinka'], plan: [],
            care: { label: 'Zaplavat si', icon: 'waves', text: 'Voda v jezírku je čistá a chladivá. Mezi lekníny se plave nejlíp.',
                guest: {
                    kachna: { text: 'Hlava pod vodou, ocásek nahoře. Kachna divoká tak sbírá potravu z mělkého dna.' },
                    labut: { text: 'Dlouhým krkem labuť dosáhne na vodní rostliny hluboko pod hladinou. Potápět se kvůli tomu nemusí.' },
                    lednacek: { label: 'Zalovit z větve', icon: 'fish', text: 'Ledňáček číhá na větvi nad vodou. Pro rybku se vrhne střemhlav a hned se s ní vrací zpátky.' },
                    cetie: { label: 'Zazpívat z rákosí', icon: 'bird', text: 'Z hustého rákosí u břehu se ozve hlasitý výbušný popěvek. Cetie je skvěle slyšet, ale málokdy vidět.' },
                    vlhovec: { label: 'Hlídat z orobince', icon: 'eye', text: 'Sameček vlhovce se usadí vysoko na stéble orobince a červenými křídly dává najevo, že tahle rákosina je jeho.' },
                    mandarinka: { text: 'Mandarinka se nejraději drží u břehu pod větvemi. Mláďata k vodě skáčou z dutiny vysoko ve stromě a nic se jim nestane.' }
                } }
        },
        prales: {
            name: 'Deštný prales', short: 'Prales', where: 'v deštném pralese', to: 'do deštného pralesa',
            text: 'Mechem obrostlá větev v pralese plném lian, orchidejí a listů velkých jako deštník.',
            sp: ['chameleon', 'leguan', 'tarantule', 'golias', 'strasna', 'dvoubarva', 'barvirska', 'trojbarva', 'rohatka'], hosts: ['tukan', 'ara', 'kakadu', 'kolibrik', 'brylaty', 'tinama', 'kvesal'], plan: ['bazilišek zelený'],
            care: { label: 'Osvěžit se v dešti', icon: 'droplets', text: 'Teplé kapky z listů osvěží. V deštném pralese prší skoro každý den.',
                guest: {
                    tukan: { label: 'Utrhnout si plod', icon: 'leaf', text: 'Dlouhým zobákem tukan dosáhne i na plody na tenkých větvičkách, které by ho neunesly.' },
                    ara: { label: 'Rozlousknout ořech', icon: 'sprout', text: 'Křup. Silným zobákem ara rozlouskne i tvrdé ořechy a semena.' },
                    kakadu: { text: 'Kakadu v dešti načechrá peří a roztáhne křídla. Taková sprcha peří pěkně umyje.' },
                    kolibrik: { label: 'Napít se nektaru', icon: 'flower-2', text: 'Kolibřík se u květu zastaví ve vzduchu a sladký nektar nabírá dlouhým jazykem.' },
                    brylaty: { label: 'Zdřímnout si v listí', icon: 'moon', text: 'Přes den puštík brýlatý odpočívá schovaný v hustém listí. Na lov se vydává až po setmění.' },
                    tinama: { label: 'Sbírat plody pod listím', icon: 'leaf', text: 'Tinama větší tiše našlapuje po zemi v šeru pralesa a zobá spadané plody i semena.' },
                    kvesal: { text: 'Kvesal žije v horských pralesích, kde se mezi stromy převaluje mlha. Drobný déšť mu na zeleném peří dělá třpytivé kapky.' }
                } }
        },
        zidka: {
            name: 'Kamenná zídka', short: 'Zídka', where: 'na kamenné zídce', to: 'na kamennou zídku',
            text: 'Slunná zídka z plochých kamenů s mateřídouškou a zvonky.',
            sp: ['jesterka', 'uzovka'], hosts: ['cervenka'], plan: [],
            care: { label: 'Vyhřát se na kameni', icon: 'sun', text: 'Kámen nahřátý od slunce hřeje do bříška. Plazi se tak zahřívají, protože sami teplo nevyrábějí.',
                guest: { cervenka: { text: 'Kámen nahřátý od slunce hřeje do bříška. Do výklenku mezi kameny si červenka staví i hnízdo.' } } }
        },
        dvorek: {
            name: 'Kurník', short: 'Kurník', where: 'v kurníku', to: 'do kurníku',
            text: 'Útulný kurník se slaměným hnízdem na bedýnce a sluncem z okénka.',
            sp: ['slepice'], hosts: ['husa'], plan: ['zlatá husa'],
            care: { label: 'Pozobat zrní', icon: 'sprout', text: 'V kurníku se vždycky najde pár zrníček. A po jídle koupel v prachu.',
                guest: { husa: { label: 'Popást se na trávě', icon: 'leaf', text: 'Husy se pasou na trávě skoro jako ovečky. Nejradši mají mladou a krátkou.' } } }
        },
        louka: {
            name: 'Rozkvetlá louka', short: 'Louka', where: 'na rozkvetlé louce', to: 'na rozkvetlou louku',
            text: 'Louka s kopretinami, zvonky a velkým listem lopuchu.',
            sp: ['beruska', 'svetluska', 'snek', 'rumenice'], hosts: ['stehlik'], plan: [],
            care: { label: 'Prolézt se po květech', icon: 'flower-2', text: 'Z květu na květ. Na louce voní jetel a bzučí čmeláci.',
                guest: { stehlik: { label: 'Poletovat mezi květy', text: 'Z květu na květ. Bodlák na kraji louky je pro stehlíka plný semínek.' } } }
        },
        dilna: {
            name: 'Vynálezcova dílna', short: 'Dílna', where: 've vynálezcově dílně', to: 'do vynálezcovy dílny',
            text: 'Dílna s ponkem, ozubenými koly, lampou a papírovými jeřáby.',
            sp: ['robot', 'origami'], hosts: [], plan: ['křišťálový ptáček'],
            care: { label: 'Vyleštit se', icon: 'sparkles', text: 'Měkký hadřík a kapka oleje. Všechno se blýská jako nové.' }
        },
        hrad: {
            name: 'Hradní zřícenina', short: 'Zřícenina', where: 'na hradní zřícenině', to: 'na hradní zříceninu',
            text: 'Stará hradní zřícenina s cimbuřím a praporkem na věži.',
            sp: ['kokatrice', 'bazilisek'], hosts: ['postolka', 'pav'], plan: [],
            care: { label: 'Hlídat z hradeb', icon: 'castle', text: 'Z hradeb je vidět daleko do kraje. Stráž je důležitá práce.',
                guest: { postolka: { label: 'Vyhlížet hraboše', icon: 'eye', text: 'Poštolka se třepotá na místě ve vzduchu a hledá v trávě hraboše. Ve starých zdech ráda i hnízdí.' },
                    pav: { label: 'Vyletět na hradby', icon: 'feather', text: 'Páv korunkatý hledá jídlo na zemi, ale nocuje vysoko. Na noc vyletí na strom nebo na zeď.' } } }
        },
        ohen: {
            name: 'Ohnivé hnízdo na skále', short: 'Ohnivé hnízdo', where: 'v ohnivém hnízdě', to: 'do ohnivého hnízda',
            text: 'Hnízdo z vonných větviček na skále nad mraky, ve kterém tiše plápolají plamínky.',
            sp: ['fenix'], hosts: [], plan: ['raroh'],
            care: { label: 'Ohřát se v plamíncích', icon: 'flame', text: 'Plamínky hřejí, ale nepálí. Bájnému ptákovi dodávají sílu.' }
        },
        sopka: {
            name: 'Sopečná jeskyně', short: 'Sopka', where: 'v sopečné jeskyni', to: 'do sopečné jeskyně',
            text: 'Jeskyně pod sopkou, kde ve skulinách žhne láva.',
            sp: ['salamandra'], hosts: [], plan: [],
            care: { label: 'Vyhřát se u lávy', icon: 'flame', text: 'Teplé oblázky a žhnoucí láva příjemně hřejí. Podle starých pověstí salamandře oheň neublíží.' }
        },
        sluj: {
            name: 'Dračí sluj s pokladem', short: 'Sluj', where: 'v dračí sluji', to: 'do dračí sluje',
            text: 'Skalní sluj s hromádkou zlatých mincí a drahokamů.',
            sp: ['dracek'], hosts: [], plan: [],
            care: { label: 'Přepočítat poklad', icon: 'gem', text: 'Mince cinkají a drahokamy se třpytí. Draci v pohádkách svůj poklad rádi přepočítávají.' }
        },
        stit: {
            name: 'Skalní štít ve vichru', short: 'Štít', where: 'na skalním štítu', to: 'na skalní štít',
            text: 'Vysoký skalní štít nad mraky, kolem kterého fičí vítr.',
            sp: ['wyverna'], hosts: ['sokol'], plan: [],
            care: { label: 'Proletět se ve vichru', icon: 'feather', text: 'Silný vítr nese křídla vysoko nad skály.',
                guest: { sokol: { label: 'Rozhlédnout se z útesu', icon: 'eye', text: 'Z vysoké skalní římsy má sokol stěhovavý rozhled po celé obloze a může vyrazit do střemhlavého letu.' } } }
        },
        horska: {
            name: 'Horská louka pod hradem', short: 'Horská louka', where: 'na horské louce', to: 'na horskou louku',
            text: 'Horská louka s hořcem a kvítím, nad kterou stojí starý hrad.',
            sp: ['hipogryf'], hosts: ['kulik'], plan: [],
            care: { label: 'Proběhnout se po louce', icon: 'mountain', text: 'Na horské louce je dost místa na cval i na rozběh ke vzletu.',
                guest: { kulik: { label: 'Poslouchat na louce', icon: 'footprints', text: 'Kulík zlatý popoběhne po horské louce, na chvíli ztuhne a naslouchá, kde se v mechu pohnul brouček.' } } }
        },
        oaza: {
            name: 'Pouštní oáza', short: 'Oáza', where: 'v pouštní oáze', to: 'do pouštní oázy',
            text: 'Oáza s palmami a jezírkem u starého zdobeného sloupu v poušti.',
            sp: ['amfisbaena', 'bennu'], hosts: [], plan: [],
            care: { label: 'Zchladit se ve stínu', icon: 'palmtree', text: 'Ve stínu palem u jezírka je příjemně, i když poušť kolem pálí.' }
        },
        savana: {
            name: 'Savana s akácií', short: 'Savana', where: 'na savaně', to: 'na savanu',
            text: 'Široká travnatá savana s deštníkovitou akácií.',
            sp: ['pstros'], hosts: ['kralici', 'mandelik'], plan: [],
            care: { label: 'Proběhnout se savanou', icon: 'footprints', text: 'Po savaně se běží daleko. Dospělý pštros uběhne až 70 kilometrů za hodinu.',
                guest: { kralici: { text: 'Po savaně se běží daleko. Sýček králičí má dlouhé nohy a běhá po zemi i ve dne.' },
                    mandelik: { label: 'Předvést let', icon: 'bird', text: 'Mandelík vyletí nad akácii, složí křídla a padá dolů. Přitom se převaluje ze strany na stranu.' } } }
        },
        potok: {
            name: 'Australský potok s norou', short: 'Potok', where: 'u australského potoka', to: 'k australskému potoku',
            text: 'Potok s norou v břehu mezi blahovičníky a kvetoucími akáciemi.',
            // Varan krajkový a ježura tu bydleli jen krátce (schéma 97), od 22. 12. 2026 mají Blahovičníkový háj (MOVED)
            sp: ['ptakopysk'], hosts: [], plan: [],
            care: { label: 'Zalovit v potoce', icon: 'fish', text: 'Na dně potoka je spousta drobné havěti. Ptakopysk pod vodou zavírá oči a kořist hledá zobákem.' }
        },
        laguna: {
            name: 'Písečná pláž', short: 'Pláž', where: 'na písečné pláži', to: 'na písečnou pláž',
            text: 'Teplá písečná pláž s mušlemi, hvězdicemi a palmou.',
            // Želvička tu bydlela do 30. 12. 2026, pak dostala Čtyřlístkovou louku (MOVED)
            sp: ['kareta', 'chobotnice', 'konik'], hosts: ['pelikan', 'plamenak'], plan: [],
            care: { label: 'Zabrouzdat si v mělčině', icon: 'shell', text: 'Teplá mělká voda a jemný písek. Mezi mušlemi je vždycky co objevovat.',
                guest: {
                    pelikan: { label: 'Nabrat ryby do vaku', icon: 'fish', text: 'Pelikán nabere ryby do vaku pod zobákem jako do síťky. Vodu nechá vytéct a rybu spolkne.' },
                    plamenak: { text: 'Plameňák brodí na dlouhých nohách. Zobákem obráceným vzhůru cedí z vody drobné korýše a řasy.' }
                } }
        },
        kra: {
            name: 'Ledová kra', short: 'Kra', where: 'na ledové kře', to: 'na ledovou kru',
            text: 'Ledová kra se zídkou z ledových kvádrů uprostřed studeného moře.',
            sp: ['tucnak'], hosts: [], plan: [],
            care: { label: 'Sklouznout se po ledu', icon: 'mountain-snow', text: 'Po bříšku to po ledu jede nejrychleji. Tučňáci tak opravdu cestují.' }
        },
        utes: {
            name: 'Mořský útes', short: 'Útes', where: 'na mořském útesu', to: 'na mořský útes',
            text: 'Travnatá římsa na strmém útesu nad mořem, kde hnízdí mořští ptáci.',
            sp: ['albatros'], hosts: ['papuchalk', 'alkoun', 'tlustozoby'], plan: [],
            care: { label: 'Zaplachtit ve větru', icon: 'bird', text: 'Vítr od oceánu nese křídla skoro bez mávnutí.',
                guest: {
                    papuchalk: { label: 'Vyhrabat si noru', icon: 'pickaxe', text: 'Papuchalk si zobákem a nohama hrabe noru v trávě nad mořem. Bezpečně v ní hnízdí.' },
                    alkoun: { label: 'Ponořit se do vln', icon: 'waves', text: 'Alkoun úzkozobý se ze strmého útesu vrhá rovnou do moře a pod vodou kormidluje křídly za malými rybkami.' },
                    tlustozoby: { label: 'Ponořit se do vln', icon: 'waves', art: 'zazitek-alkoun', text: 'Mládě alkouna tlustozobého skočí z útesu dřív, než umí létat. Tatínek na něj volá zdola z vody.' }
                } }
        },
        nebesa: {
            name: 'Nebeská terasa', short: 'Nebesa', where: 'na nebeské terase', to: 'na nebeskou terasu',
            text: 'Mramorová terasa vysoko v oblacích se stužkami a lampiony.',
            sp: ['noh'], hosts: [], plan: [],
            care: { label: 'Vznést se nad oblaka', icon: 'star', text: 'Nad oblaky svítí slunce, i když dole prší.' }
        },
        lotos: {
            name: 'Lotosová zahrada', short: 'Lotosy', where: 'v lotosové zahradě', to: 'do lotosové zahrady',
            text: 'Tichá zahrada s jezírkem plným lotosů, pavilonem a kamennými lucernami.',
            sp: ['naga'], hosts: [], plan: [],
            care: { label: 'Odpočinout mezi lotosy', icon: 'moon', text: 'Lotosové květy se ráno otevírají a odpoledne zavírají. Mezi nimi je ticho a klid.' }
        },
        nora: {
            name: 'Krystalová nora', short: 'Nora', where: 'v krystalové noře', to: 'do krystalové nory',
            text: 'Nora hluboko pod zemí, kde ze stěn rostou svítící krystaly a houby.',
            sp: ['krtnik'], hosts: [], plan: [],
            care: { label: 'Zahrabat se do hlíny', icon: 'pickaxe', text: 'Měkká hlína se hrabe skoro sama. Krystaly ve stěnách se při tom třpytí.' }
        },
        // Brouci, jejichž larvy žijí v tlejícím dřevě (přání hráče 22. 12. 2026: tesařík zapadl do sena na horské louce): larva leží
        // na ploché odkryté dřevině nahoře, dospělý brouk sedí na stejném místě. Obecný starý listnatý strom (tesařík buk, roháč dub).
        kmen: {
            name: 'Starý kmen', short: 'Kmen', where: 've starém kmeni', to: 'do starého kmene',
            text: 'Zlomený kmen starého listnatého stromu s měkkým tlejícím dřevem, mechem a choroši.',
            sp: ['tesarik', 'rohac'], hosts: ['strakapoud', 'brhlik', 'dudek'], plan: [],
            care: { label: 'Zavrtat se do trouchu', icon: 'bug', text: 'Měkké tlející dřevo je pro larvy brouků domov i spíž. Larvy roháče v něm rostou i několik let.',
                guest: {
                    strakapoud: { label: 'Oťukat kůru', icon: 'trees', text: 'Ťuk, ťuk do kůry. V měkkém tlejícím dřevě najde strakapoud larvy brouků.' },
                    brhlik: { label: 'Prohlédnout dutinu', icon: 'house', text: 'Ve starém kmeni bývá dutina jako stvořená pro brhlíka. Vchod si zmenší blátem.' },
                    dudek: { label: 'Hledat larvy v trouchu', text: 'V měkkém trouchu nahmatá dudek dlouhým zobákem tučné larvy. V dutinách starých stromů také hnízdí.' }
                } }
        },
        // Varan krajkový a ježura (rozhodnutí hráče 22. 12. 2026: nový domov pro oba): suchý blahovičníkový les východní Austrálie.
        // Ježura v termitištích hledá potravu a samice varana krajkového do nich klade vejce.
        haj: {
            name: 'Blahovičníkový háj', short: 'Háj', where: 'v blahovičníkovém háji', to: 'do blahovičníkového háje',
            text: 'Suchý australský háj s vysokými blahovičníky, pruhy loupané kůry a termitištěm z červené hlíny.',
            sp: ['varan', 'jezura'], hosts: ['emu'], plan: [],
            care: { label: 'Prozkoumat termitiště', icon: 'pickaxe', text: 'Ježura v termitišti chytá termity dlouhým lepkavým jazykem. Samice varana do něj klade vejce, protože uvnitř je stálé teplo.',
                guest: { emu: { label: 'Proběhnout se hájem', icon: 'footprints', text: 'Emu má dlouhé silné nohy a v řídkém blahovičníkovém háji uběhne dlouhé kilometry za potravou a vodou.' } } }
        },
        // Tři bájní ptáci (25. 12. 2026, oddíl 120): Garuda a Aruna jsou bratři, bydlí na jednom štítu, cikavac u úlů, kam létá pro med
        usvit: {
            name: 'Štít nad oblaky', short: 'Úsvit', where: 'na štítu nad oblaky', to: 'na štít nad oblaky',
            text: 'Skalní římsa vysoko v Himálaji, nad mořem mraků, s praporky a kvetoucími pěnišníky.',
            sp: ['garuda', 'aruna'], hosts: [], plan: [],
            care: { label: 'Počkat na východ slunce', icon: 'sun', text: 'Chce to trpělivost. Nejdřív zrůžoví vrcholky, pak mraky a nakonec vyjde slunce.' }
        },
        vcelin: {
            name: 'Kvetoucí včelín', short: 'Včelín', where: 've včelíně', to: 'do včelína',
            text: 'Zahrada s úly pod akáty, plná jetele a levandule.',
            sp: ['cikavac'], hosts: [], plan: [],
            care: { label: 'Ochutnat med', icon: 'flower-2', text: 'Akátový med je světlý a dlouho zůstane tekutý. Lesní je tmavý a voní po pryskyřici.' }
        },
        // Lochneska a jednorožec (25. 12. 2026, oddíl 121)
        jezero: {
            name: 'Zátoka u jezera', short: 'Jezero', where: 'u jezera', to: 'k jezeru',
            text: 'Skalní tůňka na břehu skotského jezera, s vřesem, mlhou nad vodou a starým hradem v dálce.',
            sp: ['lochneska'], hosts: [], plan: [],
            care: { label: 'Dívat se na hladinu', icon: 'waves', text: 'Voda je tmavá od rašeliny. Po hladině běží kruhy a nikdo neví, kdo je udělal.' }
        },
        paseka: {
            name: 'Kouzelná paseka', short: 'Paseka', where: 'na pasece', to: 'na paseku',
            text: 'Mýtina ve starém lese, kde mezi stromy padá světlo na mech a zvonky.',
            sp: ['jednorozec'], hosts: [], plan: [],
            care: { label: 'Poslouchat les', icon: 'leaf', text: 'Potůček zurčí, zvonky se kývou a mezi stromy se něco zatřpytí.' }
        },
        // Legendární Yatagarasu (27. 12. 2026, oddíl 147): japonská horská svatyně s bránou torii, javory a kamenným oltářem
        svatyne: {
            name: 'Sluneční svatyně', short: 'Svatyně', where: 've sluneční svatyni', to: 'do sluneční svatyně',
            text: 'Tichá horská svatyně s rumělkovou bránou torii, podzimními javory a kamenným oltářem v ranním slunci.',
            sp: ['yatagarasu'], hosts: [], plan: [],
            care: { label: 'Pozdravit ranní slunce', icon: 'sun', text: 'První paprsky rozzáří kamenný oltář a červené javorové listí. Podle japonských bájí tudy prolétá posel bohyně slunce.' },
        },
        // Kapr koi a krevetka (28. 12. 2026, oddíl 150): pohled pod hladinu, aby ryba neležela na suchu
        tun: {
            name: 'Podvodní zahrada', short: 'Pod vodou', where: 'v podvodní zahradě', to: 'do podvodní zahrady',
            text: 'Dno čisté tůně s oblázky a vodními rostlinami. Shora sem mezi listy leknínů padá světlo.',
            sp: ['koi', 'krevetka'], hosts: [], plan: [],
            care: { label: 'Prohledat oblázky', icon: 'fish', text: 'Mezi oblázky se vždycky něco najde. Kapr koi tam hledá potravu vousky, krevetka spásá řasy z kamenů.' }
        },
        // Domovy jen pro běžné a vzácné ptáky ze země (29. 12. 2026, oddíl 164): nikdo speciální tu nebydlí (sp prázdné), hráč je získá stavbou
        tundra: {
            name: 'Severská tundra', short: 'Tundra', where: 'v severské tundře', to: 'do severské tundry',
            text: 'Širá krajina bez stromů, s mechem, nízkou trávou a suchým kopečkem, ze kterého je vidět daleko kolem.',
            sp: [], hosts: ['snezna', 'kulik', 'pustovka'], plan: [],
            care: { label: 'Rozhlédnout se z kopečku', icon: 'eye', text: 'Stromy v tundře nerostou, a tak je i z malého kopečku vidět daleko.',
                guest: {
                    snezna: { text: 'Sovice sněžná loví i za světla. Z kopečku hlídá, kde se v trávě pohne lumík.' },
                    kulik: { label: 'Poslouchat v mechu', icon: 'footprints', text: 'Kulík zlatý kousek popoběhne, na chvíli ztuhne a naslouchá, kde se v mechu pohnul brouček.' },
                    pustovka: { label: 'Proletět se nízko', icon: 'feather', text: 'Kalous pustovka létá nízko nad trávou a hledá hraboše. Často i za světla.' }
                } }
        },
        zeland: {
            name: 'Novozélandský les', short: 'Zéland', where: 'v novozélandském lese', to: 'do novozélandského lesa',
            text: 'Vlhký les plný stromových kapradin, s norou mezi kořeny starého stromu.',
            sp: [], hosts: ['kivi'], plan: [],
            care: { label: 'Čenichat v listí', icon: 'leaf', text: 'V listí na zemi se vždycky něco hýbe.',
                guest: { kivi: { text: 'Kivi má nozdry až na špičce zobáku. V noci jím čenichá v listí po žížalách.' } } }
        },
        // Hnízdo ve větvích (29. 12. 2026, oddíl 171): postaví se už pro vejce. Druhy, kterým patří, bydlí dál i v dubu, v lípě a ve skále
        koruna: {
            name: 'Hnízdo ve větvích', short: 'Větve', where: 'v hnízdě ve větvích', to: 'do hnízda ve větvích',
            text: 'Hnízdo z proutků v koruně stromu, s listím kolem a výhledem do krajiny.',
            sp: [], hosts: ['kos', 'stehlik', 'sojka', 'straka', 'holub', 'havran', 'krkavec', 'drozd', 'kolibrik', 'cetie', 'penkava', 'mlynarik', 'zvonek', 'cizek', 'dlask', 'krivka', 'brkoslav', 'kralicek', 'kane', 'orel', 'zluva', 'spacek', 'strizlik'], plan: [],
            care: { label: 'Houpat se ve větru', icon: 'leaf', text: 'Větve se pomalu houpou a listí šumí.',
                guest: {
                    kos: { text: 'Větve se houpou a kos k tomu zpívá. Nejradši ráno a večer, z nejvyššího místa v okolí.' },
                    stehlik: { text: 'Stehlík se udrží i na tenkém stonku. Houpání ve větru mu vůbec nevadí.' },
                    sojka: { text: 'Sojka z větví hlídá celý les. Když někdo jde, hlasitě na něj upozorní.' },
                    straka: { text: 'Straka na větvi drží rovnováhu dlouhým ocasem.' },
                    holub: { text: 'Holub sedí ve větvích a houká. Jeho hlas je slyšet daleko.' },
                    havran: { text: 'Havran má rád společnost. Z koruny stromu volá na ostatní.' },
                    krkavec: { text: 'Krkavec si rád hraje ve větru. Umí letět i chvíli břichem nahoru.' },
                    drozd: { text: 'Drozd zpívá na větvi ještě před východem slunce.' },
                    kolibrik: { text: 'Kolibřík si sedne na nejtenčí větvičku. Váží jen asi tři gramy.' },
                    cetie: { text: 'Cetie se schová v listí a hlasitě zazpívá. Vidět není.' },
                    penkava: { text: 'Pěnkava si splétá úhledné miskovité hnízdo z mechu a lišejníků přímo v rozsoše větví.' },
                    mlynarik: { text: 'Mlynařík si z mechu, lišejníků a pavučin splétá kulaté hnízdo přímo mezi větvičkami a uvnitř ho vystýlá pírky.' },
                    zvonek: { text: 'Zvonek se houpe na větvičce a spokojeně cvrčí svým typickým táhlým tónem.' },
                    cizek: { text: 'Čížek se obratně věší i hlavou dolů na šišky a vybírá z nich drobná semínka.' },
                    dlask: { text: 'Dlask si z větve vyhlíží zralé třešně a šípky. Silným zobákem snadno rozlouskne i tvrdou pecku.' },
                    krivka: { text: 'Křivka se ve větru drží na smrkové větvi a zkříženým zobákem zručně vylupuje semínka ze šišek.' },
                    brkoslav: { text: 'Brkoslav se načepýří s chocholkou a z větve vyhlíží červené jeřabiny a šípky.' },
                    kralicek: { text: 'Králíček poskakuje mezi smrkovými jehličkami a při houpání jen zavibruje zlatou korunkou.' },
                    kane: { text: 'Káně se klidně houpe na nejvyšší větvi a ostrým zrakem sleduje louku dole.' },
                    orel: { text: 'Orel mořský roztáhne mohutná křídla do větru a pyšně ukáže bílý ocas.' },
                    zluva: { text: 'Žluva má i vlastní hnízdo zavěšené mezi větvemi jako houpací síť. Houpání je pro ni jako doma.' },
                    spacek: { text: 'Špaček se na větvi houpe a předvádí, které ptačí hlasy už se naučil.' },
                    strizlik: { text: 'Střízlík vztyčí ocásek, nadechne se a zpívá tak hlasitě, že je slyšet přes celý les.' }
                } }
        },
        // Bažina (29. 12. 2026, oddíl 177): podle Pausania vyrostla lernská Hydra pod platanem u pramene
        bazina: {
            name: 'Bažina u platanu', short: 'Bažina', where: 'v bažině', to: 'do bažiny',
            text: 'Mokřina plná rákosu u starého platanu, mezi jehož kořeny vyvěrá pramen.',
            sp: ['hydra'], hosts: [], plan: [],
            care: { label: 'Poslouchat rákosí', icon: 'waves', text: 'Rákos šustí, z kořenů platanu zurčí pramen a ve vodě něco žbluňklo.' }
        },
        // Tři domovy pětice legendárních tvorů (29. 12. 2026, oddíl 178): popis neprozradí, kdo tu bydlí
        sad: {
            name: 'Sad se zlatými jablky', short: 'Sad', where: 'v sadu', to: 'do sadu',
            text: 'Starý jabloňový sad s vyřezávaným plotem, kde zrají zlatá jablka.',
            sp: ['ohnivak'], hosts: [], plan: [],
            care: { label: 'Sesbírat jablka', icon: 'apple', text: 'Do košíku padají zlatá jablka a celý sad voní medem.' }
        },
        vodopad: {
            name: 'Vodopád v soutěsce', short: 'Vodopád', where: 'u vodopádu', to: 'k vodopádu',
            text: 'Mechový ostrůvek pod vodopádem mezi skalami s borovicemi a bambusem.',
            sp: ['cinskydrak'], hosts: [], plan: [],
            care: { label: 'Chytat vodní tříšť', icon: 'waves', text: 'Vodopád hučí, drobné kapky létají vzduchem a dělají malou duhu.' }
        },
        mauricius: {
            name: 'Ostrovní les', short: 'Ostrovní les', where: 'v ostrovním lese', to: 'do ostrovního lesa',
            text: 'Pobřežní les s ebeny a palmami na ostrově Mauricius, za ním se modrá laguna.',
            sp: ['dodo'], hosts: [], plan: [],
            care: { label: 'Lehnout si pod palmu', icon: 'palmtree', text: 'Pod palmovými vějíři je stín a od laguny fouká slaný vítr.' }
        },
        // Domovy božských tvorů (30. 12. 2026, oddíl 180): každý má svůj a vejce sem jde rovnou (ownHomeEgg)
        hvezdnykruh: {
            name: 'Hvězdný kruh', short: 'Hvězdný kruh', where: 've Hvězdném kruhu', to: 'do Hvězdného kruhu',
            text: 'Kruh z kamenů vysoko nad mraky. Na okolních skalách svítí souhvězdí.',
            sp: ['pchanku'], hosts: [], plan: [],
            care: { label: 'Dívat se na hvězdy', icon: 'star', text: 'Na kamenech se jedno po druhém rozsvěcují souhvězdí.' }
        },
        pahorek: {
            name: 'První pahorek', short: 'První pahorek', where: 'na prvním pahorku', to: 'na první pahorek',
            text: 'Ostrůvek země uprostřed klidné vody. Kolem roste papyrus a kvetou modré lotosy.',
            sp: ['kejhal'], hosts: [], plan: [],
            care: { label: 'Dívat se na lotosy', icon: 'flower-2', text: 'Modré lotosy se otevírají do světla a z vody se zvedá mlha.' }
        },
        duny: {
            name: 'Zlaté duny', short: 'Zlaté duny', where: 've Zlatých dunách', to: 'do Zlatých dun',
            text: 'Písečný důlek mezi dunami. V písku se lesknou modré kameny se zlatými žilkami.',
            sp: ['cheprer'], hosts: [], plan: [],
            care: { label: 'Vyhřívat se v písku', icon: 'sun', text: 'Písek je teplý od slunce a vítr v něm kreslí vlnky.' }
        },
        // Domov tvora z Novoročního vejce (30. 12. 2026, oddíl 186): vejce sem jde rovnou, zadarmo a jen ono (LUCKY)
        ctyrlistky: {
            name: 'Čtyřlístková louka', short: 'Čtyřlístky', where: 'na čtyřlístkové louce', to: 'na čtyřlístkovou louku',
            text: 'Louka plná jetele s lampiony na provázku. V noci nad ní září ohňostroj.',
            sp: ['zelvicka'], hosts: [], plan: [],
            care: { label: 'Hledat čtyřlístek', icon: 'clover', text: 'Jetel má většinou tři lístky. Čtyřlístek se najde jen občas, a proto se říká, že nosí štěstí.' }
        },
        // Domov Obsidiánového motýla (30. 12. 2026, oddíl 188): popis neprozradí, kdo tu bydlí
        obsidian: {
            name: 'Obsidiánová jeskyně', short: 'Obsidián', where: 'v obsidiánové jeskyni', to: 'do obsidiánové jeskyně',
            text: 'Teplá jeskyně v úbočí sopky. Ze stěn rostou černé kameny lesklé jako sklo.',
            sp: ['motyl'], hosts: [], plan: [],
            care: { label: 'Dívat se do kamene', icon: 'gem', text: 'V hladkém černém kameni se jako v zrcadle leskne žhavá láva.' }
        },
        // Domov gekona a agamy (30. 12. 2026, oddíl 193)
        skaly: {
            name: 'Vyhřáté skály', short: 'Skály', where: 'na vyhřátých skálách', to: 'na vyhřáté skály',
            text: 'Suchá krajina s plochými kameny, trsy trávy a teplým pískem. Kameny hřejí ještě dlouho po západu slunce.',
            sp: ['gekon', 'agama'], hosts: [], plan: [],
            care: { label: 'Zahřát se na skále', icon: 'sun', text: 'Skála se přes den nahřeje od slunce a teplo pak pomalu vydává. Plazi na ní leží, protože sami teplo nevyrábějí.' }
        }
    };
    const DOMOV_IDS = Object.keys(DOMOVY);
    // Druhy, které dřív bydlely jinde (druh → dřívější domov). Tvor, který tam ještě bydlí (vejce, mládě i dospělý), se sám přestěhuje
    // do nového domova, jakmile je volný (settleDomovy), do té doby smí zůstat (canStay). Nikdo nic neztratí: tvor jen změní místo w,
    // ozdoby dřívějšího domova se do nového zkopírují (předměty se nespotřebují), oblíbená péče má stejný klíč (jednou denně dál platí).
    // 22. 12. 2026: tesařík z horské louky a roháč z rozkvetlé louky do starého kmene, varan a ježura od potoka do blahovičníkového háje.
    // 30. 12. 2026: želvička z písečné pláže na čtyřlístkovou louku.
    const MOVED = { tesarik: 'horska', rohac: 'louka', varan: 'potok', jezura: 'potok', zelvicka: 'laguna' };
    const movedFrom = (sp) => MOVED[sp] || '';
    // Oblíbená péče v místě, které už bylo: Vánoční krmítko je domov hýla (SPECIES.hyl.home)
    const CARE_EXTRA = {
        krmitko: { label: 'Pochutnat si na semínkách', icon: 'sprout', art: 'predmet-seminka', text: 'V krmítku jsou semínka a jeřabiny. Hýl má silný zobák a semínka louská snadno.' }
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
    // Domov, do kterého jde rovnou i vejce: Novoroční vejce na Čtyřlístkovou louku (oddíl 186, jako Vánoční do krmítka). Pozná se podle
    // vzhledu vejce, takže místo neprozradí víc než vejce samo. Všechna ostatní vejce s daným druhem jdou do Tajemného hnízda.
    const LUCKY = 'ctyrlistky';
    const luckyEgg = (c) => Boolean(c) && !c.hatched && Boolean(c.eg) && c.eg.s === 'novorocni' && domovOf(c.sp) === LUCKY;
    // Vejce, které jde rovnou do svého domova: Novoroční na louku a božské do domova svého tvora (přání uživatele 30. 12. 2026). Božské
    // vejce je odměna za známý cíl, náhoda v něm není. Vrací id domova, nebo ''
    const ownHomeEgg = (c) => (luckyEgg(c) ? LUCKY : c && !c.hatched && c.eg && /^bozske\d+$/.test(c.eg.s) ? domovOf(c.sp) : '');
    const isDomov = (place) => Object.prototype.hasOwnProperty.call(DOMOVY, place);
    // Tajemné hnízdo (přání hráče 23. 12. 2026: vylíhnutí musí být vždy překvapení): tady se zahřívá každé vejce, u kterého je předem
    // dané, kdo se vylíhne. Domov by druh prozradil, proto se ukáže až při líhnutí (docs/sovicka/72-specialni-domovy.md). Míst je
    // tolik co domovů, takže jde zahřívat aspoň tolik vajec naráz jako dřív; pořadí je podle příchodu, o druhu neříká nic. Hráč vidí
    // jen ta, kde něco leží, a všechna se jmenují stejně.
    const TAJNE_IDS = DOMOV_IDS.map((_, i) => `tajne${i + 1}`);
    const isTajne = (place) => TAJNE_IDS.includes(place);
    // Prostředí pro vejce (přání uživatele 29. 12. 2026: „ať se nevyvíjí ve hnízdě ve stromě třeba vejce mořského koníka, které by mělo být
    // ve vodě“, oddíl 164): vejce, které podle vzhledu na strom nepatří, se zahřívá v Tajemném hnízdě na zemi, nebo v Tajemné tůňce. Hráč pozná
    // jen prostředí, kdo se vylíhne, ne. Tůňka = místa 21 až 30 (starší verze aplikace jich zná 30, v účtu se ukládá jen číslo tj).
    const TUNKA_IDS = TAJNE_IDS.slice(20, 30);
    const ZEM_IDS = TAJNE_IDS.filter(id => !TUNKA_IDS.includes(id));
    const isTunka = (place) => TUNKA_IDS.includes(place);
    // Druhy, jejichž vejce nebo jikry leží ve vodě (axolotl, mlok a vážka ve sladké, chobotnice a koník v moři)
    const WATER_SP = ['axolotl', 'mlok', 'vazka', 'rohatka', 'rosnicka', 'koi', 'krevetka', 'chobotnice', 'konik', 'lochneska', 'hydra', 'cinskydrak'];
    const inWater = (sp) => WATER_SP.includes(sp);
    // Pták ze země a od vody, který nemá domov zadarmo: hráč mu ho postaví (nest-domov-stavba.js)
    // Hnízdo ve větvích se nepočítá: kdo do něj patří, má na stromě být a v dubu mu nic nechybí (oddíl 171)
    const { CROWN, crownEgg } = Stavba;
    const isGroundBird = (sp) => !SP_DOMOV[sp] && Stavba.homesFor(sp).some(id => id !== CROWN);
    // Nepatří na strom: speciální tvor s vlastním domovem a pták ze země a od vody
    const offTree = (sp) => Boolean(SP_DOMOV[sp]) || isGroundBird(sp);
    const TUNKA = {
        name: 'Tajemná tůňka', short: 'Tůňka', where: 'v Tajemné tůňce', to: 'do Tajemné tůňky', from: 'z Tajemné tůňky',
        text: 'Mělká tůňka v mlze s oblázkovým dnem. Kdo se tu vylíhne a kde bude bydlet, ukáže až líhnutí.'
    };
    const TAJNE = {
        name: 'Tajemné hnízdo', short: 'Tajemné', where: 'v Tajemném hnízdě', to: 'do Tajemného hnízda', from: 'z Tajemného hnízda',
        text: 'Tichá mýtina v mlze s měkkým mechovým pelíškem. Kdo se tu vylíhne a kde bude bydlet, ukáže až líhnutí.'
    };
    const tajneInfo = (place) => (isTunka(place) ? TUNKA : TAJNE);
    // V účtu na serveru má tvor z Tajemného hnízda dosavadní místo a k němu tj = číslo místa: vejce sklad, mládě u babičky, dospělý les.
    // Starší verze aplikace i server (nabídka na Burzu, volné místo pro koupené mládě) mu tak rozumějí, domov se nikde nezapíše
    // a čas přesunu se nemění, takže po sloučení se vejce v téhle verzi vrátí na své místo se vší péčí.
    const TAJNE_OUT = ['sklad', 'wait', 'forest'];
    const tajneIn = (w, tj) => (TAJNE_OUT.includes(w) && Number.isInteger(tj) && tj >= 1 && tj <= TAJNE_IDS.length ? TAJNE_IDS[tj - 1] : w);
    const tajneOut = (c, adult) => {
        const n = TAJNE_IDS.indexOf(c.w) + 1;
        if (!n) return c;
        c.w = !c.hatched ? 'sklad' : adult ? 'forest' : 'wait';
        c.tj = n;
        return c;
    };
    // Obrázky domovů (icons/hnizdo/domov-<id>-<den|soumrak|noc>.webp a -predek.webp, docs/obrazky/87-specialni-domovy.md) jsou
    // od 21. 12. 2026 hotové pro všech 22 tehdejších domovů, starý kmen (23.) a blahovičníkový háj (24.) od 22. 12. 2026, podvodní zahrada (29.) od 28. 12. 2026, tundra, novozélandský les a hnízdo ve větvích (30. až 32.) bažina (33.), sad, vodopád a ostrovní les (34. až 36.) od 29. 12. 2026. Nový domov bez obrázků se sem nezapíše a do té doby má skalní výklenek
    // (skala-<doba>.webp) a jeho přední okraj.
    const ART_READY = [...DOMOV_IDS];
    const ART_DIR = 'icons/hnizdo';
    // Scéna Tajemného hnízda je jen jedna pro všechna místa (docs/obrazky/109-tajemne-hnizdo.md), Tajemná tůňka má druhou
    // (docs/obrazky/130-tajemna-tunka.md): klíč obrázků a tabulek vzhledu
    const artKey = (place) => (isTunka(place) ? 'tunka' : isTajne(place) ? 'tajne' : place);
    // Překreslené pozadí má novou adresu, ať se z mezipaměti obrázků nesejde staré pozadí s novou přední vrstvou
    const ART_V = { jezero: 'tunka' };
    const domovArt = (place, tod) => `${ART_DIR}/domov-${artKey(place)}-${tod}.webp${ART_V[place] ? `?v=${ART_V[place]}` : ''}`;
    const domovFront = (place, tod) => `${ART_DIR}/domov-${artKey(place)}-${tod}-predek.webp`;
    const artReady = (place) => isTajne(place) || ART_READY.includes(place);
    // Od kterého dne se speciální tvor sám stěhuje z hnízda do volného domova a super vzácné vejce za hry jde rovnou do domova
    // (den nasazení); dřívější dny (i testy s dřívějšími daty) se chovají jako dřív
    const DOMOVY_FROM = '2026-12-21';
    // Odměna za oblíbenou péči (jednou denně, jako úklid)
    const CARE_FEATHERS = 2;

    const create = (ctx) => {
        const { bump, EGG_SHAPES, HOMES, NESTS, freeHome, homeId, isAdult, isSuperEgg, kindOf, placeOf } = ctx;
        // Získané domovy: hráč má (nebo měl) vylíhnutého speciálního tvora ze skupiny domova: mládě, dospělého v lese i vzpomínku.
        // Vejce domov nedá (prozradilo by, kdo se vylíhne). Deset domovů pro ptáky ze země a od vody jde i postavit (nest-domov-stavba.js,
        // oddíl 164). Domov nezmizí (záznamy tvorů v Hnízdě zůstávají i jako vzpomínky, postavené kroky taky).
        const ownedDomovy = (state) => {
            const out = new Set();
            for (const c of Object.values((state && state.c) || {})) if (c && c.hatched && SP_DOMOV[c.sp]) out.add(SP_DOMOV[c.sp]);
            for (const id of Stavba.STAVBY_IDS) if (Stavba.homeBuilt(state, id)) out.add(id);
            return out;
        };
        const domovOwned = (state, place) => ownedDomovy(state).has(place);
        // Vejce do Tajemného hnízda, nikdy podle toho, kdo se z něj vylíhne: super vzácné a legendární (pozná se podle vzhledu, jen Vánoční
        // vejce patří do Vánočního krmítka a Novoroční na Čtyřlístkovou louku) a každé přijaté či vrácené vejce s předem daným druhem (dárek, výměna, Burza: c.dr, c.tz), i soví. Vejce od
        // vlastního páru a z balíčku karet (druh hráč zná) jen u speciálního tvora, ostatní do hnízda na stromě jako dosud. Běžné
        // a vzácné vejce ze hry a z Tržnice svůj druh nezná (c.sp je prázdné) a jde podle vzhledu: skutečné vejce druhu, který na strom
        // nepatří (c.re.s, oddíl 82), do Tajemného hnízda nebo tůňky, ostatní na strom. Vzhled hráč vidí tak jako tak, kukaččí vejce taky.
        const lookSp = (c) => (c.re ? c.re.s : isSuperEgg(c.eg) ? (EGG_SHAPES[c.eg.s] || {}).sp : '') || '';
        const secretEgg = (c) => Boolean(c) && !c.hatched && (isSuperEgg(c.eg) ? placeOf(c) !== 'krmitko' && !ownHomeEgg(c)
            : (Boolean(c.re) && offTree(c.re.s)) || (Boolean(c.sp) && (Boolean(c.dr || c.tz) || isDomov(placeOf(c)))));
        // Druh místa, kam patří: vejce 'tajne', 'krmitko', nebo 'nest', vylíhnutý tvor svůj domov, krmítko, nebo hnízdo (placeOf)
        const kindFor = (c) => (secretEgg(c) ? 'tajne' : placeOf(c));
        // Tajemná místa podle prostředí: vejce podle vzhledu (vejce bez skutečného vzhledu na zem, nic neprozradí), mládě podle druhu
        const tajneSlots = (c) => (c && inWater(c.hatched ? c.sp : lookSp(c)) ? TUNKA_IDS : ZEM_IDS);
        const freeTajne = (state, c) => tajneSlots(c).find(place => !homeId(state, place)) || '';
        // Mladý pták ze země a od vody: na strom nejde, čeká v Tajemném hnízdě, než mu hráč postaví domov
        const grounded = (c) => Boolean(c && c.hatched) && !isAdult(c) && isGroundBird(c.sp);
        // Vejce, které leží v domově (verze do 23. 12. 2026, starší zařízení), se ocitne v Tajemném hnízdě se vší péčí: jen změní místo,
        // čas přesunu zůstane, ať sloučení se starší verzí vejce nestěhuje tam a zpět. Dvě vejce na jednom místě si místo rozdělí.
        const seatEggs = (state) => {
            const order = (a, b) => (state.c[a].at - state.c[b].at) || (a < b ? -1 : 1);
            const ids = Object.keys(state.c).filter(id => isTajne(state.c[id].w) || (!state.c[id].hatched && isDomov(state.c[id].w) && !(state.c[id].w === CROWN && crownEgg(state.c[id])) && ownHomeEgg(state.c[id]) !== state.c[id].w)).sort(order);
            const taken = new Set();
            const rest = [];
            for (const id of ids) { const w = state.c[id].w; if (isTajne(w) && !taken.has(w)) taken.add(w); else rest.push(id); }
            for (const id of rest) {
                const c = state.c[id];
                const free = [...tajneSlots(c), ...TAJNE_IDS].find(place => !taken.has(place));
                if (free) { c.w = free; c.st = ''; taken.add(free); } else { c.w = c.hatched ? 'wait' : 'sklad'; c.st = ''; }
            }
            return state;
        };
        // Host: běžný či vzácný tvor se známým druhem, který se do domova hodí (DOMOVY[…].hosts)
        const isHost = (c, place) => Boolean(c && c.sp) && hostDomovy(c.sp).includes(place);
        // Smí tvor na místě zůstat (nest.js resolveNest)? Ve svém místě (hnízdo, krmítko, vlastní domov) vždy, host ve svém domově
        // a speciální tvor i v hnízdě na stromě: vyrostl tam dřív, než domovy byly, nebo se vylíhl ze vzácného vejce při plném domově.
        // Přestěhovaný druh (MOVED) i ve svém dřívějším domově, dokud je nový obsazený.
        const canStay = (c, place) => {
            // V Tajemném hnízdě každý: vejce i mládě, které tu čeká, až se uvolní jeho domov. V domově jen vylíhnutý tvor, v hnízdě
            // ve větvích i vejce, které tam podle vzhledu patří
            if (isTajne(place)) return true;
            if (place === CROWN && crownEgg(c)) return true;
            if (ownHomeEgg(c) === place) return true;
            if (c && !c.hatched && isDomov(place)) return false;
            const kind = placeOf(c);
            const site = kindOf(place);
            return site === kind || (site === 'nest' && isDomov(kind)) || (isDomov(place) && kind === 'nest' && isHost(c, place))
                || (isDomov(place) && Boolean(c) && movedFrom(c.sp) === place);
        };
        // Může tvor na místo nově přijít (vejce ze skladu, mládě od babičky, návrat z lesa)? Do hnízda jen ten, kdo bydlí v hnízdech,
        // do domova jeho speciální tvor a host jen do domova, který hráč už získal
        const canPlace = (state, c, place) => {
            if (!HOMES.includes(place)) return false;
            // Vejce do Tajemného hnízda, do krmítka, nebo na strom, do domova nikdy; mládě se do Tajemného hnízda nestěhuje, jen se v něm líhne
            // (a jen do prostředí, kam patří); mladý pták ze země tam počká, než mu hráč postaví domov, a na strom nejde
            if (isTajne(place) && !tajneSlots(c).includes(place)) return false;
            if (crownEgg(c)) {
                // Hnízdo ve větvích stojí a je volné: vejce jde jen tam
                if (place === CROWN) return domovOwned(state, CROWN);
                if (crownFree(state)) return false;
            }
            if (c && !c.hatched) return kindOf(place) === kindFor(c) || (isTajne(place) && hostEgg(state, c));
            if (isTajne(place)) return grounded(c) && !preferredDomov(state, c);
            const kind = placeOf(c);
            if (kindOf(place) === kind) return !grounded(c);
            return isDomov(place) && kind === 'nest' && isHost(c, place) && domovOwned(state, place);
        };
        const crownFree = (state) => domovOwned(state, CROWN) && !homeId(state, CROWN);
        // Volné získané domovy, kam se tvor hodí jako host (hnízdo ve větvích první, jinak v pořadí tabulky)
        const guestHomes = (state, c) => hostDomovy(c && c.sp).filter(place => domovOwned(state, place) && !homeId(state, place)).sort((a, b) => Number(b === CROWN) - Number(a === CROWN));
        // Vejce hosta od vlastního páru či z balíčku (druh hráč zná): když by host měl volný domov, zahřívá se v Tajemném hnízdě a hnízdo
        // na stromě zůstane volné (stejný počet vajec naráz jako dřív, kdy vejce šlo rovnou do domova)
        const hostEgg = (state, c) => Boolean(c) && !c.hatched && !secretEgg(c) && guestHomes(state, c).some(place => place !== CROWN);
        // Kam jde vejce: volné hnízdo ve větvích (jen vejce, které tam podle vzhledu patří), Tajemné hnízdo, krmítko, nebo volné hnízdo
        // na stromě; '' = nikam (sklad)
        const eggPlace = (state, c) => {
            if (crownEgg(c) && crownFree(state)) return CROWN;
            const kind = kindFor(c);
            return kind === 'tajne' || hostEgg(state, c) ? freeTajne(state, c) : freeHome(state, kind);
        };
        // Domov, kam vylíhnutý tvor přednostně jde, když přichází (mládě, vylíhnutí v hnízdě): speciální tvor do svého domova,
        // host do volného získaného domova. Obsazený = ''.
        const preferredDomov = (state, c) => {
            if (c && !c.hatched) return '';
            const own = placeOf(c);
            if (isDomov(own)) return homeId(state, own) ? '' : own;
            return guestHomes(state, c)[0] || '';
        };
        // Kam jde mládě nebo dospělý, když přichází (dárek, Burza, od babičky, z lesa): domov, mladý pták ze země jinak do Tajemného
        // hnízda, ostatní na své místo; '' = nikam
        const bornPlace = (state, c) => preferredDomov(state, c) || (grounded(c) ? freeTajne(state, c) : freeHome(state, placeOf(c)));
        // Přestěhovaný druh (MOVED, tesařík a roháč do starého kmene): kdo bydlí v dřívějším domově (mládě i dospělý), se přestěhuje
        // do nového, jakmile je volný. Napřed mláďata (potřebují péči), pak dospělí, jinak podle id, ať dvě zařízení rozhodnou
        // stejně (sloučení pak vezme novější přesun). Ozdoby dřívějšího domova se zkopírují do nového, když v něm ještě žádné nejsou.
        // Běží při každém usazení (načtení stavu), bez data: do dřívějšího domova už žádný nový tvor tohoto druhu nepřijde.
        const settleMoved = (state, events) => {
            const ids = Object.keys(state.c).filter(id => { const c = state.c[id]; return c.hatched && isDomov(c.w) && movedFrom(c.sp) === c.w && placeOf(c) !== c.w; })
                .sort((a, b) => Number(isAdult(state.c[a])) - Number(isAdult(state.c[b])) || (a < b ? -1 : 1));
            for (const id of ids) {
                const c = state.c[id];
                const to = placeOf(c);
                if (!isDomov(to) || homeId(state, to)) continue;
                const from = c.w;
                c.w = to; c.at = bump(c.at);
                const dz = state.dz || {};
                if (!Object.keys(dz).some(key => key.startsWith(`${to}|`))) {
                    const copy = Object.entries(dz).filter(([key]) => key.startsWith(`${from}|`));
                    if (copy.length) {
                        state.dz = { ...dz, ...Object.fromEntries(copy.map(([key, deco]) => [`${to}|${key.slice(from.length + 1)}`, deco])) };
                        state.dzAt = bump(state.dzAt);
                    }
                }
                events.push({ kind: 'domov-move', id, from, to });
            }
        };
        // Speciální mládě v hnízdě na stromě nebo v Tajemném hnízdě (vylíhlo se, když byl domov obsazený) se přestěhuje do svého domova,
        // jakmile je volný (od DOMOVY_FROM). Vejce, které na strom nepatří (starší uložení), se přestěhuje do Tajemného hnízda.
        // Dospělý zůstane, odkud ho hráč pošle do Sovího lesa. Na každý domov nejvýš jeden; pořadí podle míst a id, ať dvě zařízení
        // rozhodnou stejně (sloučení pak vezme novější přesun, nic se nezdvojí). Host se sám nestěhuje (jen při příchodu a vylíhnutí),
        // takže ho hráč může nechat v hnízdě.
        const settleDomovy = (state, today, events) => {
            settleMoved(state, events);
            if (!today || today < DOMOVY_FROM) return;
            const places = [...NESTS, ...TAJNE_IDS];
            const ids = Object.keys(state.c).filter(id => places.includes(state.c[id].w))
                .sort((a, b) => places.indexOf(state.c[a].w) - places.indexOf(state.c[b].w) || (a < b ? -1 : 1));
            for (const id of ids) {
                const c = state.c[id];
                const from = c.w;
                let to = '';
                // Vejce, které patří do hnízda ve větvích, se tam přestěhuje, jakmile hnízdo stojí a je volné. Péče mu zůstane
                if (crownEgg(c) && crownFree(state)) to = CROWN;
                // Novoroční a božské vejce z Tajemného hnízda nebo ze stromu (starší verze) jde do svého domova, jakmile je volný
                else if (ownHomeEgg(c)) to = homeId(state, ownHomeEgg(c)) ? '' : ownHomeEgg(c);
                else if (!c.hatched) to = NESTS.includes(from) && secretEgg(c) ? freeTajne(state, c) : '';
                else if (!isAdult(c) && (isDomov(placeOf(c)) || (isTajne(from) && placeOf(c) === 'krmitko')) && !homeId(state, placeOf(c))) to = placeOf(c);
                else if (grounded(c)) to = guestHomes(state, c)[0] || (NESTS.includes(from) ? freeTajne(state, c) : '');
                // Vodní vejce ze starší verze leží v Tajemném hnízdě na zemi: přesune se do tůňky (a naopak)
                if (!to && isTajne(from) && !tajneSlots(c).includes(from)) to = freeTajne(state, c);
                if (!to) continue;
                c.w = to; c.at = bump(c.at);
                events.push({ kind: 'domov-move', id, from, to });
            }
        };
        // Vylíhnutí: teprve teď se ukáže, kdo to je a kde bydlí. Z Tajemného hnízda jde mládě rovnou do svého domova (dospělý obyvatel
        // ustoupí do Sovího lesa, nic nepotřebuje), host do volného získaného domova a ostatní do volného hnízda na stromě. Je-li v domově
        // mládě, zůstane nové mládě v Tajemném hnízdě, dokud se domov neuvolní (settleDomovy). Z hnízda na stromě (druh vzácného
        // a běžného vejce) jde mládě do volného domova jako dosud: speciální tvor do svého (od DOMOVY_FROM), host do získaného.
        // Vrací { place: kam šlo ('' = zůstalo), left: id dospělého, který ustoupil, wait: obsazený domov, na který čeká, fresh: nový domov }
        const hatchHome = (state, id, today, now) => {
            const out = { place: '', left: '', wait: '', fresh: false };
            const c = state.c[id];
            if (!c || !(NESTS.includes(c.w) || isTajne(c.w) || c.w === CROWN)) return out;
            // Hnízdo ve větvích: kdo tam patří, zůstane. Jiný tvor (kukaččí vejce) jde jako z Tajemného hnízda do svého domova nebo do
            // volného hnízda na stromě, a není-li kam, počká v Tajemném hnízdě
            const crown = c.w === CROWN;
            if (crown && isHost(c, CROWN)) return out;
            const hidden = crown || isTajne(c.w);
            const own = placeOf(c);
            if (!hidden && isDomov(own) && (!today || today < DOMOVY_FROM)) return out;
            const go = (place) => { c.w = place; c.at = bump(c.at, now); out.place = place; };
            const aside = (cur) => { const o = state.c[cur]; o.w = 'forest'; o.at = bump(o.at, now); o.pe = -1; o.peAt = bump(o.peAt, now); o.adult = o.adult || today; out.left = cur; };
            // Pták ze země a od vody (oddíl 164): do postaveného domova (dospělý ustoupí do lesa), jinak počká v Tajemném hnízdě, než se domov
            // uvolní nebo postaví. Na stromě nezůstane, ani když tam jeho vejce ze starší verze leželo.
            if (grounded(c)) {
                const homes = hostDomovy(c.sp).filter(place => domovOwned(state, place));
                const to = homes.find(place => !homeId(state, place)) || homes.find(place => isAdult(state.c[homeId(state, place)]));
                if (to) { const cur = homeId(state, to); if (cur) aside(cur); go(to); return out; }
                out.wait = homes[0] || '';
                if (!isTajne(c.w)) { const free = freeTajne(state, c); if (free) go(free); }
                return out;
            }
            if (isDomov(own)) out.fresh = !Object.keys(state.c).some(other => other !== id && state.c[other].hatched && SP_DOMOV[state.c[other].sp] === own) && !Stavba.homeBuilt(state, own);
            if (hidden && own !== 'nest') {
                const cur = homeId(state, own);
                if (cur && !isAdult(state.c[cur])) { out.wait = own; if (crown) go(freeTajne(state, c)); return out; }
                if (cur) aside(cur);
                go(own);
                return out;
            }
            const to = preferredDomov(state, c) || (hidden ? freeHome(state, 'nest') : '') || (crown ? freeTajne(state, c) : '');
            if (to) go(to); else if (isDomov(own)) out.wait = own;
            return out;
        };
        // Přestěhování na přání hráče: mládě hosta mezi hnízdem a volným získaným domovem, speciální tvor z hnízda do svého volného
        // domova, mládě z Tajemného hnízda do volného hnízda na stromě. Vejce a dospělý zůstávají, kde jsou. Vrací chybu, nebo ''.
        const moveHome = (state, id, place, now) => {
            const c = state.c[id];
            if (!c || !HOMES.includes(c.w) || isAdult(c)) return 'Tohle nejde.';
            if (!c.hatched) return 'Vejce potřebuje klid. Přestěhovat se může až mládě.';
            if (c.w === place) return 'Tady už bydlí.';
            if (!canPlace(state, c, place)) return isDomov(place) ? `Sem se nehodí. ${DOMOVY[place].name} je pro jiné tvory.` : 'Sem se nehodí.';
            if (homeId(state, place)) return isDomov(place) ? `${DOMOVY[place].name}: tady už někdo bydlí.` : 'Hnízdo je obsazené.';
            c.w = place; c.at = bump(c.at, now);
            return '';
        };
        // Oblíbená péče (jednou denně, CARE_FEATHERS peříček): mladý vylíhnutý tvor ve svém domově nebo host v domově, hýl v krmítku
        const careOf = (c) => {
            if (!c || !c.hatched || isAdult(c)) return null;
            if (isDomov(c.w) && (placeOf(c) === c.w || isHost(c, c.w))) {
                const { guest, ...care } = DOMOVY[c.w].care;
                const own = (guest && guest[c.sp]) || {};
                // Obrázek zážitku (docs/obrazky/131-ikony-zazitku.md): host s vlastním názvem má svůj, ostatní obrázek domova
                return { ...care, art: `zazitek-${own.label && own.icon ? c.sp : c.w}`, ...own };
            }
            return CARE_EXTRA[c.w] && placeOf(c) === c.w ? CARE_EXTRA[c.w] : null;
        };
        return { ownedDomovy, domovOwned, isHost, bornPlace, canStay, canPlace, guestHomes, preferredDomov, secretEgg, grounded, kindFor, freeTajne, tajneSlots, seatEggs, eggPlace, settleDomovy, settleMoved, hatchHome, moveHome, careOf };
    };
    return {
        CROWN, crownEgg, LUCKY, luckyEgg, ownHomeEgg, DOMOVY, DOMOV_IDS, TAJNE, TAJNE_IDS, TUNKA, TUNKA_IDS, WATER_SP, isGroundBird, isTunka, offTree, tajneInfo, CARE_EXTRA, SP_DOMOV, HOST_DOMOVY, MOVED, ART_READY, DOMOVY_FROM, CARE_FEATHERS,
        domovOf, hostDomovy, isDomov, isTajne, tajneIn, tajneOut, movedFrom, artKey, artReady, domovArt, domovFront, create
    };
});
