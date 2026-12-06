// Hnízdo (sovička z vejce, docs/SOVICKA.md): čistá logika bez DOMu a bez sítě. Obrazovky má nest-ui.js, napojení na hry app.js.
// Stav v zařízení (mudrlant.hnizdo) a v účtu přes bonus-sync.js (část „hnizdo“, slučuje merge níže, sovička se nikdy neztratí).
//
// Čas se počítá jen z pražských dnů (klíče RRRR-MM-DD), žádný běžící časovač: potřeba klesne o 25 za každý den bez péče, dny hlídání
// (babička sova) se nepočítají. Růst počítá jen dny, kdy je „Co dnes potřebuje“ celé hotové a sovička není nemocná.
// Fáze: vejce 7 dní, holátko 7, mládě 14, mladá sova 21, dospívající 21, pak dospělá (zůstane v hnízdě, dokud ji hráč nepošle do Sovího
// lesa; nic nepotřebuje a nikdy neodletí; z lesa se dá vzít zpátky do prázdného hnízda). Vánoční hýlek roste rychleji (SPECIES.hyl.grow:
// vejce 3 dny, fáze 4/5/5/5, dospělý za 22 dní péče), ostatní druhy podle GROW. První uspání za den potřebuje lampičku nebo polštářek,
// pohrát si a uspat jde pak znovu, kolikrát hráč chce (jen pro radost, bez odměn; docs/SOVICKA.md oddíl 17). Vejce hřeje pletená dečka (1 denně, denní balíček
// za Kvíz dne ji s vejcem v hnízdě dá vždy). Nemoc přijde po 5 dnech bez dané potřeby a vyléčí ji jen její lék (nebo lékárnička); 14 dní
// bez péče = vejce zchladne / sovička odletí do lesa (vzpomínka zůstane, nové běžné vejce do skladu). Hnízdo samo vejce nikdy nedostane:
// vejce do něj vloží hráč (ze skladu nebo z Tržnice), jen první vejce od Mudrlanta jde rovnou do hnízda, když ho hráč přijme.
// Vánoční krmítko (c.w = 'krmitko', docs/SOVICKA.md oddíl 16) je hnízdo navíc jen pro Vánočního tvora (hýlek z Vánočního vejce):
// stejná péče a pravidla jako v hnízdě, Vánoční vejce jde rovnou tam (deliverEgg).
//
// Předměty a peříčka: co hra dala (odměny, péče, dárky, prodej), je v g pod pevným klíčem (den|hra…) – obsah je ze semínka hráče,
// dne a hry, takže se nedá „přehodit“ a dvě zařízení ho po sloučení nezapočítají dvakrát. Co hráč utratil nebo spotřeboval, je v dev
// po zařízeních jako jen rostoucí počítadla (sloučení = maximum). Zůstatek = součet g − součet dev (u předmětů + koupené).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNest = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    // Karty tvorů (nest-cards.js, docs/SOVICKA.md oddíl 24): vzácnosti stylů, šance, pojistka, leštění a sloučení záznamu c.kr
    const Cards = typeof module === 'object' && module.exports ? require('./nest-cards.js') : root.MudrlantNestCards;
    const KEY = 'mudrlant.hnizdo';
    // Verze 2: vejce hřeje dečka (starým uložením s vejcem v hnízdě settle jednou dá 2 dečky), dospělá zůstává v hnízdě
    // Verze 3: první uspání za den potřebuje lampičku nebo polštářek (starým uložením s mladým tvorem settle jednou dá oboje)
    // Verze 4: barvy tvorů (dospělý super vzácný tvor bez barvy, který dospěl dřív, dostane původní barvu, nic se nezmění)
    // Verze 5: potřeby navíc, oblíbené věci a výzdoba (docs/SOVICKA.md oddíl 22): jen nová nepovinná pole (c.fv, c.ln, dz, dzAt),
    // nic se nepřepočítává; potřeby navíc nikdy nezpůsobí nemoc ani nezastaví růst, takže starší uložení nic nezaskočí
    // Verze 6: schopnosti (docs/SOVICKA.md oddíl 23). Tvor vylíhnutý dřív dostane vlastnosti dopočítané z dnů péče a hráčova hraní
    // (bez historie 2 pírka všude), znamení a sériové číslo; obor podle hráčových témat. Nová pole jsou nepovinná, nic se nebere.
    // Verze 7: další hnízda ze stavby (docs/SOVICKA.md oddíl 25): nové nepovinné pole bd (postavené etapy) a materiál jako předměty
    // v odměnách; nic se nepřepočítává, kdo hnízdo ještě nestaví, nepozná změnu
    // Verze 8: barevné formy sov (oddíl 27)
    // Verze 9: karty vzácných vajec a karty fází (docs/SOVICKA.md oddíl 30): nové nepovinné pole c.ke. Vzácné a super vzácné vejce, které
    // už v hnízdě (či v krmítku) leží, dostane kartu při příštím usazení (settleCards), tedy při příštím otevření Hnízda; nic se nebere
    const VERSION = 9;
    const ART = 'icons/hnizdo';
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const ID = /^[a-z0-9-]{1,40}$/;
    const GKEY = /^[a-z0-9|:-]{1,90}$/;
    const DEV = /^[a-z0-9]{4,24}$/;

    // --- Druhy, fáze, potřeby, nemoci, předměty, povahy, vejce ---
    // tier: z běžného vejce se líhnou běžnější druhy, ze vzácného vzácnější (druh je překvapení, vejce napoví jen vzácnost)
    const SPECIES = {
        sycek: { name: 'Sýček obecný', short: 'Sýček', tier: 'bezne', fact: 'Malá sova s velkýma žlutýma očima. Žije v sadech a u vesnic, loví i za soumraku.' },
        pustik: { name: 'Puštík obecný', short: 'Puštík', tier: 'bezne', fact: 'Nejčastější sova českých lesů a parků. V noci se ozývá známým „hú-hú“.' },
        palena: { name: 'Sova pálená', short: 'Sova pálená', tier: 'bezne', fact: 'Má srdčitý bílý obličej a loví hlavně myši. Hnízdí ve stodolách a věžích kostelů.' },
        kalous: { name: 'Kalous ušatý', short: 'Kalous', tier: 'bezne', fact: 'Dlouhá pérová ouška a oranžové oči. V zimě nocují kalousi ve skupinách i v městských parcích.' },
        pustovka: { name: 'Kalous pustovka', short: 'Pustovka', tier: 'bezne', fact: 'Sova otevřené krajiny s černě „nalíčenýma“ očima. Loví i ve dne nízkým letem nad loukami.' },
        vyrecek: { name: 'Výreček malý', short: 'Výreček', tier: 'bezne', fact: 'Drobná sova zbarvená jako kůra stromu. Ozývá se tichým pískavým „tjú“ a na zimu odlétá do Afriky.' },
        kulisek: { name: 'Kulíšek nejmenší', short: 'Kulíšek', tier: 'bezne', fact: 'Nejmenší evropská sova, velká asi jako vrabec. Žije v horských jehličnatých lesích.' },
        rousny: { name: 'Sýc rousný', short: 'Sýc rousný', tier: 'vzacne', fact: 'Má překvapený výraz a nohy porostlé peřím až po drápky. Hnízdí v dutinách po datlech.' },
        belavy: { name: 'Puštík bělavý', short: 'Puštík bělavý', tier: 'vzacne', fact: 'Velký světlý puštík severských lesů. U hnízda dokáže být velmi odvážný.' },
        krahujova: { name: 'Sovice krahujová', short: 'Sovice krahujová', tier: 'vzacne', fact: 'Dlouhým ocasem a pruhovanou hrudí připomíná jestřába. Loví i za bílého dne.' },
        snezna: { name: 'Sovice sněžná', short: 'Sovice sněžná', tier: 'vzacne', fact: 'Sněhově bílá sova arktické tundry. Za polárního dne loví i ve světle.' },
        bradaty: { name: 'Puštík bradatý', short: 'Puštík bradatý', tier: 'vzacne', fact: 'Obrovský obličej s kruhy a černá „bradka“. Myši slyší i pod vrstvou sněhu.' },
        vyr: { name: 'Výr velký', short: 'Výr', tier: 'vzacne', fact: 'Největší sova Evropy s oranžovýma očima a velkými oušky. Jeho hluboké „hú-ó“ je slyšet daleko.' },
        // Další skuteční ptáci ze vzácných vajec (docs/SOVICKA.md oddíl 29, každý údaj ze dvou zdrojů): dvě sovy jako ostatní sovy a tři
        // ptáci, kteří nejsou sovy (bird: texty, fáze a hlášky jako u tvorů, g rod, wings křídla). Skutečné barevné formy nemají; paint:
        // od 1. 12. 2026 pohádkové barvy jako super tvorové (rozhodnutí hráče, PAINT_CHANCE), fakt o skutečném zbarvení zůstane. ready: false = obrázky ještě nejsou (vygenerují se po obnově kreditů 28. 12. 2026, docs/OBRAZKY.md oddíl 59):
        // z vajec nepadá, ve vývojářských nástrojích není a do Alba se nedostane (hráč ho nemůže mít).
        blakiston: { paint: true, name: 'Výr Blakistonův', short: 'Výr Blakistonův', tier: 'vzacne', fact: 'Největší sova světa: váží až 4,6 kilogramu a rozpětí křídel má skoro 2 metry. Žije u řek na Dálném východě, v Japonsku a Rusku, a loví hlavně ryby. Pro rybu se vrhne z břehu do mělké vody, nebo do ní rovnou vejde.' },
        trpaslici: { paint: true, name: 'Kulíšek trpasličí', short: 'Kulíšek trpasličí', tier: 'vzacne', fact: 'Nejmenší sova světa: měří asi 14 centimetrů a váží kolem 40 gramů. Hnízdí na pouštích na jihu USA a v Mexiku, často v dutinách, které do obřích kaktusů saguaro vyklovali datlové. Anglicky se jmenuje elf owl, sova skřítek.' },
        lednacek: { paint: true, name: 'Ledňáček říční', short: 'Ledňáček', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Žije i u nás u čistých řek a rybníků. Číhá na větvi nad vodou a pro rybičku skočí střemhlav, hlavou napřed. Modré peří nebarví barvivo: dělá ho drobounká stavba pírek, která odráží hlavně modré světlo.' },
        tukan: { paint: true, name: 'Tukan obrovský', short: 'Tukan', tier: 'vzacne', bird: true, g: 'm', wings: true, ready: false, fact: 'Největší tukan, žije v Jižní Americe. Jeho obří oranžový zobák je uvnitř dutý a lehký. Když je horko, odvádí z těla teplo, a ve spánku si ho tukan schová pod křídlo.' },
        plamenak: { paint: true, name: 'Plameňák růžový', short: 'Plameňák', tier: 'vzacne', bird: true, g: 'm', wings: true, ready: false, fact: 'Mláďata plameňáků jsou šedá. Růžový je plameňák z potravy: drobní korýši a řasy, které cedí zobákem z vody, obsahují karotenoidy, oranžová barviva jako v mrkvi.' },
        // Super vzácní tvorové (docs/SOVICKA.md, kolo 5): líhnou se jen ze svého tematického (nebo svátečního) vejce, nikdy z Tržnice.
        // kind: pohádkový / pravěký tvor (štítek v okně), g: rod (texty „vyrostl“ / „vyrostla“), wings: snímek protřepání křídel
        // (bez křídel se protřepe kódem jako holátko), say: jak zní v „Je to …!“ (jinak name malými písmeny)
        dracek: { name: 'Dráček', short: 'Dráček', tier: 'super', kind: 'pohadka', g: 'm', wings: true, fact: 'Pohádkový tvor: skuteční draci nikdy nežili. Největší žijící ještěr, varan komodský, se ale komodský drak opravdu jmenuje.' },
        // sink: o kolik (podíl boxu) tvora ve scéně posunout dolů, když mu pod nohama visí dlouhý ocas (fénix od fáze 3 má nohy asi
        // v 70 % obrázku a ocas až dole): nohy pak sedí na mechu či bidýlku a ocas leží přes okraj, nevznáší se
        fenix: { name: 'Fénix', short: 'Fénix', tier: 'super', kind: 'pohadka', g: 'm', wings: true, sink: [0, 0, 0, 0.17, 0.19, 0.2], fact: 'Bájný pták ze starých pověstí: když zestárne, shoří a z popela vstane znovu mladý. Ve skutečnosti nikdy nežil.' },
        axolotl: { name: 'Axolotl mexický', short: 'Axolotl', tier: 'super', g: 'm', wings: false, fact: 'Mexický mlok, který celý život zůstává napůl mládětem s péřovitými žábrami. Ztracenou nohu si umí nechat znovu dorůst.' },
        tucnak: { name: 'Tučňák císařský', short: 'Tučňák', tier: 'super', g: 'm', wings: true, fact: 'Hnízdí uprostřed antarktické zimy. Vejce asi dva měsíce zahřívá sameček na nohou pod kožní řasou.' },
        robot: { name: 'Robot Šroubek', short: 'Robot Šroubek', say: 'robot Šroubek', tier: 'super', kind: 'pohadka', g: 'm', wings: false, fact: 'Vymyšlený pohádkový robot. Slovo robot vymyslel malíř Josef Čapek pro hru svého bratra Karla Čapka R.U.R. z roku 1920.' },
        raptor: { name: 'Velociraptor', short: 'Raptor', tier: 'super', kind: 'pravek', g: 'm', wings: false, fact: 'Dinosaurus, který žil asi před 75 miliony let na území dnešního Mongolska. Byl velký asi jako krocan a měl peří.' },
        pterodaktyl: { name: 'Pterodaktyl', short: 'Pterodaktyl', tier: 'super', kind: 'pravek', g: 'm', wings: true, fact: 'Pravěký létající plaz, ne dinosaurus. Křídlo z kožní blány měl napjaté na jediném, hodně dlouhém prstu.' },
        albatros: { name: 'Albatros stěhovavý', short: 'Albatros', tier: 'super', g: 'm', wings: true, fact: 'Má největší rozpětí křídel ze všech žijících ptáků, až 3,5 metru. Nad mořem umí plachtit celé hodiny skoro bez mávnutí.' },
        slepice: { name: 'Slepice domácí', short: 'Slepice', tier: 'super', g: 'f', wings: true, fact: 'Pochází z kura bankivského z lesů jihovýchodní Asie. Koupe se v prachu, aby měla čisté peří.' },
        pstros: { name: 'Pštros dvouprstý', short: 'Pštros', tier: 'super', g: 'm', wings: true, fact: 'Největší žijící pták, snáší i největší vejce. Létat neumí, ale běží rychlostí až 70 km/h.' },
        ptakopysk: { name: 'Ptakopysk podivný', short: 'Ptakopysk', tier: 'super', g: 'm', wings: false, fact: 'Savec, který klade vejce. Mláďata pijí mléko, které matce vytéká přímo z kůže na břiše.' },
        // Vánoční tvor (docs/SOVICKA.md oddíl 16): líhne se jen z Vánočního vejce (sváteční, season) a bydlí ve vlastním hnízdě navíc,
        // ve Vánočním krmítku (home); z Sovího lesa se vrací tam, ne do hnízda. Kresba je sameček (červené bříško).
        // grow: roste rychleji než ostatní (vejce 3 dny tepla, pak fáze po 4, 5, 5 a 5 dnech péče = dospělý za 22 dní), ať ho hráč
        // vychová během Vánoc (vejce přichází od 1. 12., Vánoce končí 6. 1.)
        hyl: { name: 'Hýl obecný', short: 'Hýlek', say: 'hýlek', tier: 'super', season: 'vanoce', home: 'krmitko', g: 'm', wings: true, grow: [0, 3, 7, 12, 17, 22], fact: 'V zimě k nám hýli přilétají ze severu a rádi chodí ke krmítkům. Sameček má červené bříško, samička šedorůžové. Hnízdí v hustých smrcích a jejich vejce jsou světle modrozelená s tmavými tečkami.' },
        // Novoroční tvor (docs/SOVICKA.md oddíl 21): líhne se jen z Novoročního vejce za Půlnoční výzvu (midnight.js, jednou za Silvestr,
        // midnightReward) a bydlí v hnízdě jako ostatní. Na krunýři čtyřlístek, dospělá drží v tlapce prskavku.
        // Obrázky docs/OBRAZKY.md oddíl 51 (vygenerované 30. 11. 2026).
        zelvicka: { name: 'Želvička pro štěstí', short: 'Želvička', say: 'želvička', tier: 'super', season: 'novyrok', g: 'f', wings: false, fact: 'Želvy kladou kožovitá vejce do písku nebo do hlíny a mláďata se po vylíhnutí vyhrabou na svět sama. Některé želvy se dožívají přes sto let, a proto jsou v mnoha zemích symbolem štěstí a dlouhého života. Čtyřlístek je vzácný: najdeš ho jen mezi tisíci obyčejnými trojlístky jetele.' },
        // Legendární tvorové (docs/SOVICKA.md oddíl 28, obrázky docs/OBRAZKY.md oddíl 56): pohádkoví, z vlastních vajec, která padají
        // ještě mnohem vzácněji než ostatní super vejce (SUPER_EGGS legend, LEGEND_CHANCE)
        noh: { name: 'Pták Noh', short: 'Pták Noh', say: 'pták Noh', tier: 'super', kind: 'pohadka', g: 'm', wings: true, fact: 'Pohádkový obří pták z Tisíce a jedné noci: námořník Sindibád se k jeho noze přivázal turbanem a pták ho odnesl z pustého ostrova. Ve skutečnosti nikdy nežil. Pověst možná vznikla podle vyhynulého ptáka z Madagaskaru, který snášel vejce velká jako meloun.' },
        hipogryf: { name: 'Hipogryf', short: 'Hipogryf', tier: 'super', kind: 'pohadka', g: 'm', wings: true, fact: 'Bájný tvor napůl orel a napůl kůň. Proslavil ho italský básník Ludovico Ariosto v rytířském eposu Zuřivý Roland z roku 1516: rytíři na něm létali přes moře až do dalekých zemí. Ve skutečnosti nikdy nežil.' }
    };
    const SPECIES_IDS = Object.keys(SPECIES);
    // Sovy = druhy bez super vzácnosti (bezne, vzacne); od 1. 12. 2026 mají barevné formy (docs/SOVICKA.md oddíl 27, OWL_FORMS)
    const OWL_IDS = SPECIES_IDS.filter(sp => SPECIES[sp].tier !== 'super');
    // Fáze 0 = vejce; GROW[i] = celkový počet dnů růstu, kdy fáze i začíná (dospělá = 70); druh může mít vlastní (SPECIES[…].grow,
    // growOf). Vejce zná druh jen u super vzácných vajec (c.sp od vzniku), běžné vejce se líhne podle GROW.
    const PHASES = ['Vejce', 'Holátko', 'Mládě', 'Mladá sova', 'Dospívající', 'Dospělá'];
    // Fáze super vzácných tvorů (nejsou to sovy): poslední podle rodu tvora (dospělý / dospělá)
    const CREATURE_PHASES = ['Vejce', 'Mláďátko', 'Mládě', 'Odrostlé mládě', 'Dospívající', 'Dospělý'];
    const isSuperSp = (sp) => Boolean(SPECIES[sp]) && SPECIES[sp].tier === 'super';
    // Pták, který není sova (oddíl 29): ledňáček, tukan, plameňák. Texty, fáze a hlášky jako tvor (isCreatureSp), pohádkové barvy (isPaintSp).
    const isBirdSp = (sp) => Boolean(SPECIES[sp] && SPECIES[sp].bird);
    const isCreatureSp = (sp) => isSuperSp(sp) || isBirdSp(sp);
    // Druh má obrázky a může se vylíhnout (ready: false = zatím ne, oddíl 29)
    const isReadySp = (sp) => Boolean(SPECIES[sp]) && SPECIES[sp].ready !== false;
    const READY_IDS = SPECIES_IDS.filter(isReadySp);
    // Pták ze vzácného vejce s pohádkovými barvami (oddíl 29, paint): skutečné formy nemá, ve hře ale dostane barvy jako super tvor
    const isPaintSp = (sp) => Boolean(SPECIES[sp] && SPECIES[sp].paint);
    // Fáze ptáků, kteří nejsou sovy (holátko jako u sov, dál jako tvorové)
    const BIRD_PHASES = ['Vejce', 'Holátko', 'Mládě', 'Odrostlé mládě', 'Dospívající', 'Dospělý'];
    const phaseNames = (sp) => (isBirdSp(sp) ? BIRD_PHASES : isSuperSp(sp) ? CREATURE_PHASES.map((name, i) => (i === 5 && SPECIES[sp].g === 'f' ? 'Dospělá' : name)) : PHASES);
    const GROW = [0, 7, 14, 28, 49, 70];
    const growOf = (sp) => (SPECIES[sp] && SPECIES[sp].grow) || GROW;
    const SCALES = [1, 0.5, 0.62, 0.74, 0.87, 1];
    const EXPRESSIONS = ['base', 'zavrene', 'stastne', 'smutne', 'velke'];
    const NEEDS = {
        hlad: { label: 'Hlad', action: 'Nakrmit', done: 'Nakrmeno', icon: 'utensils' },
        cistota: { label: 'Čistota', action: 'Vykoupat', done: 'Vykoupáno', icon: 'droplets' },
        nalada: { label: 'Nálada', action: 'Pohrát', done: 'Pohráno', icon: 'heart' },
        odpocinek: { label: 'Odpočinek', action: 'Uspat', done: 'Vyspáno', icon: 'moon' },
        teplo: { label: 'Teplo', action: 'Zahřát', done: 'Zahřáto', icon: 'flame' },
        // Miska s vodou: od verze 6 pátá povinná potřeba (dřív bonus v záložce Navíc); robot místo vody dostává olejíček (needView, waterOf)
        voda: { label: 'Žízeň', action: 'Napojit', done: 'Napojeno', icon: 'waves' }
    };
    // Potřeby navíc (docs/SOVICKA.md oddíl 22): jen pro vylíhnutého mladého tvora v hnízdě či krmítku, nikdy nejsou v „Co dnes
    // potřebuje“, nezastaví růst a nezpůsobí nemoc. Za splnění peříčka a radost. every = po kolika dnech od posledního splnění se
    // objeví znovu, winter = jen v zimě (prosinec až únor, pražský den). Logika je v oddílu „Potřeby navíc“ níže (extrasOf, careExtra, learn).
    const EXTRA_NEEDS = {
        uceni: { label: 'Učení', action: 'Učit se', done: 'Naučeno', icon: 'graduation-cap', every: 2, feathers: 2 },
        uklid: { label: 'Úklid', action: 'Uklidit', done: 'Uklizeno', icon: 'brush', every: 4, feathers: 2 },
        zima: { label: 'Zima', action: 'Zahřát', done: 'V teple', icon: 'thermometer', every: 1, winter: true, feathers: 1 }
    };
    const OWL_NEEDS = ['hlad', 'cistota', 'nalada', 'odpocinek', 'voda'];
    // Potřeby, které jdou splnit i bez předmětu (mazlení); za předmět je peříčko navíc. Vejce zahřeje jen dečka (WARM_ITEM), první
    // uspání za den jen lampička nebo polštářek (od 30. 11. 2026, docs/SOVICKA.md oddíl 17).
    const FREE_NEEDS = ['nalada', 'voda'];
    // Potřeby, které jdou po splnění zopakovat ještě ten den, kolikrát hráč chce (pohrát si, uspat): jen pro radost, zdarma a bez
    // předmětu, peříček a růstu (nic se nedá „vyfarmit“)
    const REPEAT_NEEDS = ['nalada', 'odpocinek'];
    // Předměty na uspání (první uspání za den); Mudrlant je dá k vylíhnutí (SLEEP_START) a denní balíček za Kvíz dne, když žádný není
    const SLEEP_ITEMS = ['lampicka', 'polstarek'];
    const SLEEP_START = { lampicka: 1, polstarek: 1 };
    const WARM_ITEM = 'decka';
    const WARM_START = 2;
    const ILLS = {
        bricho: { name: 'Bolení bříška', need: 'hlad', cure: 'bylinkovy-caj', sign: 'Drží se za bříško a nechce jíst.' },
        peri: { name: 'Svědění peří', need: 'cistota', cure: 'levandulova-koupel', sign: 'Škrábe se a peří má rozčepýřené.' },
        stesk: { name: 'Stesk', need: 'nalada', cure: 'hudebni-skrinka', sign: 'Sedí zády a smutně kouká.' },
        vycerpani: { name: 'Vyčerpání', need: 'odpocinek', cure: 'decka', sign: 'Klimbá a má kruhy pod očima.' },
        ryma: { name: 'Rýma', need: 'teplo', cure: 'caj-s-medem', sign: 'Kýchá a potřebuje teplo.' },
        // Žízeň (od verze 6): 5 dní bez misky s vodou (robot bez olejíčku); lék je minerálka, lékárnička taky
        zizen: { name: 'Žízeň', need: 'voda', cure: 'mineralka', sign: 'Má sucho v krku a nechce si hrát.' },
        // Paraziti (od PARASITE_FROM): hnízdo PARASITE_AFTER dní bez úklidu (potřeba navíc uklid, do té doby jen bonus bez postihu)
        paraziti: { name: 'Paraziti', need: 'uklid', cure: 'vonave-bylinky', sign: 'Pořád se drbe, hnízdo je plné nepořádku a něco v něm leze.' }
    };
    // Dlouho nevymetené hnízdo: od DIRTY_AFTER dní bez úklidu je nepořádku hodně (jen vzhled, varování), od PARASITE_AFTER dní
    // tvor chytí parazity. Počítá se od úklidu, vylíhnutí, posledního vyléčení parazitů a nejdřív od PARASITE_FROM (nic zpětně).
    const PARASITE_FROM = '2026-12-07';
    const DIRTY_AFTER = 14;
    const PARASITE_AFTER = 20;
    // Úrovně nepořádku na pohled (dny bez úklidu): 4 = trochu (úklid čeká), 7 = víc, 14 = hodně, 20 = zanesené (paraziti)
    const MESS_LEVELS = [4, 7, DIRTY_AFTER, PARASITE_AFTER];
    // Prahy dnů bez péče (oddíl 5 návrhu)
    const SICK_AFTER = 5;
    const END_AFTER = 14;
    const ITEMS = {
        brouci: { name: 'Miska s brouky', need: 'hlad', tier: 'basic', price: 6 },
        zizalky: { name: 'Žížalky', need: 'hlad', tier: 'basic', price: 6 },
        'mysi-susenka': { name: 'Myší sušenka', need: 'hlad', tier: 'basic', price: 9, bonus: 1 },
        // Barevné pamlsky (docs/SOVICKA.md oddíl 19): nakrmí jako jiné jídlo a u super vzácného tvora od mláděte po
        // dospívajícího se den s pamlskem započítá do barvy, která se ustálí v dospělosti (tone: k jakým barvám COLORS táhne, podíly).
        // Sovám jen chutnají. Počítá se nejvýš jeden pamlsek za den (krmí se jednou denně), vzácné a třpytivé barvy jen mírně podpoří.
        boruvky: { name: 'Borůvková kulička', need: 'hlad', tier: 'basic', price: 8, tone: { pulnocni: 0.5, levandulova: 0.5 }, note: 'Barevný pamlsek: k modré a fialové.', fact: 'Borůvky barví modrofialové barvivo antokyan. Stejná skupina barviv dává barvu i ostružinám, červenému zelí nebo fialkám.' },
        koprivy: { name: 'Kopřivová kulička', need: 'hlad', tier: 'basic', price: 8, tone: { mechova: 1 }, note: 'Barevný pamlsek: k mechově zelené.', fact: 'Kopřivy jsou plné zeleného chlorofylu. Dřív se z nich barvila látka nazelenalo a dodnes se přidávají do čajů i polévek.' },
        krevetky: { name: 'Krevetková kulička', need: 'hlad', tier: 'basic', price: 8, tone: { koralova: 1 }, note: 'Barevný pamlsek: k růžové a korálové.', fact: 'Plameňáci se rodí šedí. Růžoví jsou z potravy: drobní korýši a řasy obsahují karotenoidy, oranžová barviva jako v mrkvi, a ta se ukládají do peří.' },
        orisky: { name: 'Oříšková kulička', need: 'hlad', tier: 'basic', price: 8, tone: { puvodni: 1 }, note: 'Barevný pamlsek: drží přirozenou barvu.', fact: 'Skořápky vlašských ořechů obsahují hnědé barvivo juglon. Dřív se jimi barvila vlna a dřevo do hněda.' },
        // Šest dalších barevných pamlsků (přání hráče 30. 11. 2026), každý k jedné nové běžné barvě
        kukurice: { name: 'Kukuřičná kulička', need: 'hlad', tier: 'basic', price: 8, tone: { slunecna: 1 }, note: 'Barevný pamlsek: k slunečně žluté.', fact: 'Žlutá kukuřice obsahuje karotenoidy, žlutá a oranžová barviva. Slepice krmené kukuřicí snášejí vejce se sytě žlutým žloutkem a chovatelé kanárů dávají ptákům karotenoidy, aby měli sytější peří.' },
        mrkev: { name: 'Mrkvová kulička', need: 'hlad', tier: 'basic', price: 8, tone: { mandarinkova: 1 }, note: 'Barevný pamlsek: k mandarinkově oranžové.', fact: 'Mrkev je oranžová díky betakarotenu. Karotenoidy z potravy barví i lososy: jejich maso je růžovooranžové, protože jedí drobné korýše, kteří tato barviva obsahují.' },
        rasy: { name: 'Řasová kulička', need: 'hlad', tier: 'basic', price: 8, tone: { tyrkysova: 1 }, note: 'Barevný pamlsek: k tyrkysové.', fact: 'Spirulina je drobná modrozelená sinice, které se říká řasa. Její modré barvivo se přidává do cukrovinek. Plameňáci malí ji spásají v afrických jezerech a karotenoidy z ní jim barví peří do růžova, skoro jako ohnivému fénixovi.' },
        maliny: { name: 'Malinová kulička', need: 'hlad', tier: 'basic', price: 8, tone: { ruzova: 1 }, note: 'Barevný pamlsek: k růžové.', fact: 'Maliny barví antokyany, stejná skupina barviv jako u borůvek. Antokyany mění barvu podle kyselosti: šťáva z červeného zelí s octem zrůžoví a se sodou zmodrá až zezelená.' },
        // Kaštanová kulička nahradila Kakaovou (1. 12. 2026): kakao je skutečným zvířatům jedovaté. Starší uložení s kakaem se převede
        // (RENAMED_ITEMS), nic se neztratí
        kastany: { name: 'Kaštanová kulička', need: 'hlad', tier: 'basic', price: 8, tone: { cokoladova: 1 }, note: 'Barevný pamlsek: k čokoládově hnědé.', fact: 'Jedlé kaštany rostou na kaštanovníku setém v ostnatých slupkách a v zimě se prodávají pražené na vánočních trzích. Pozor: koňské kaštany z jírovce maďalu jsou jiný strom a jíst se nedají.' },
        mak: { name: 'Maková kulička', need: 'hlad', tier: 'basic', price: 8, tone: { popelava: 1 }, note: 'Barevný pamlsek: k popelavě šedé.', fact: 'Modrý mák má drobná šedomodrá semínka, jedna makovice jich ukrývá stovky. Česko patří k největším pěstitelům máku na světě, proto u nás nechybí na koláčích ani v buchtách.' },
        koupel: { name: 'Koupel', need: 'cistota', tier: 'basic', price: 7 },
        hrebinek: { name: 'Hřebínek', need: 'cistota', tier: 'basic', price: 7 },
        klubicko: { name: 'Klubíčko', need: 'nalada', tier: 'basic', price: 6 },
        'pericko-na-proutku': { name: 'Peříčko na proutku', need: 'nalada', tier: 'basic', price: 6 },
        zvonecek: { name: 'Zvoneček', need: 'nalada', tier: 'basic', price: 6 },
        lampicka: { name: 'Lampička', need: 'odpocinek', tier: 'basic', price: 6 },
        polstarek: { name: 'Mechový polštářek', need: 'odpocinek', tier: 'basic', price: 6 },
        'bylinkovy-caj': { name: 'Bylinkový čaj', cure: 'bricho', tier: 'lek', price: 12 },
        'levandulova-koupel': { name: 'Levandulová koupel', cure: 'peri', tier: 'lek', price: 12 },
        'hudebni-skrinka': { name: 'Hudební skříňka', cure: 'stesk', tier: 'lek', price: 12 },
        decka: { name: 'Pletená dečka', need: 'teplo', cure: 'vycerpani', tier: 'lek', price: 12, note: 'Zahřeje vejce, vyléčí vyčerpání.' },
        'caj-s-medem': { name: 'Čaj s medem', cure: 'ryma', tier: 'lek', price: 12 },
        mineralka: { name: 'Čerstvá voda s minerály', cure: 'zizen', tier: 'lek', price: 12, note: 'Vyléčí žízeň.' },
        // Lék na parazity: skutečné sýkorky modřinky a špačci si do hnízda nosí čerstvé voňavé bylinky (ochrana hnízda před parazity)
        'vonave-bylinky': { name: 'Kytička z bylinek', cure: 'paraziti', tier: 'lek', price: 12, note: 'Vyžene parazity z hnízda. Sýkorky a špačci si do hnízda nosí čerstvé voňavé bylinky, třeba levanduli nebo řebříček. Vědci zkoumají, jestli tak odhánějí drobné parazity, jako jsou blechy a roztoči.' },
        lekarnicka: { name: 'Lékárnička', cure: '*', tier: 'better', note: 'Vyléčí jakoukoli nemoc.' },
        'zlaty-pamlsek': { name: 'Zlatý pamlsek', boost: 'owl', tier: 'better', note: 'Sovička vyroste o den navíc.' },
        vitaminy: { name: 'Vitamíny', boost: 'owl', tier: 'better', note: 'Sovička vyroste o den navíc.' },
        'teply-kamen': { name: 'Teplý kámen', boost: 'egg', tier: 'better', note: 'Vejce se vylíhne o den dřív.' },
        'pomocnik-babicka-sova': { name: 'Hlídací babička sova', sit: true, tier: 'better', note: 'Pohlídá sovičku až 14 dní navíc.' },
        // --- Oddíl 22 (docs/SOVICKA.md): jídlo a hračky podle druhu, péče podle druhu, šála na zimu a výzdoba hnízda ---
        // likes = jak to zní v „má nejradši …“ (FAVS); only = jen pro tyto druhy (jinde se karta neukáže, v Tržnici je to napsané);
        // keep = nespotřebuje se (šála, výzdoba); deco = pozice, kam ozdoba jde (DECO_SLOTS); obrázky icons/hnizdo/predmet-<id>.webp
        // (docs/OBRAZKY.md oddíl 52, vlaječky široké přes celou dutinu)
        rybicka: { name: 'Rybička', need: 'hlad', tier: 'basic', price: 7, likes: 'rybičky' },
        seminka: { name: 'Semínka', need: 'hlad', tier: 'basic', price: 6, likes: 'semínka' },
        olejnicka: { name: 'Olejnička', need: 'hlad', tier: 'basic', price: 7, only: ['robot'], likes: 'olejničku' },
        papricka: { name: 'Pálivá paprička', need: 'hlad', tier: 'basic', price: 7, likes: 'pálivé papričky' },
        datle: { name: 'Datle', need: 'hlad', tier: 'basic', price: 7, likes: 'datle' },
        maso: { name: 'Masíčko', need: 'hlad', tier: 'basic', price: 7, likes: 'masíčko' },
        pampeliska: { name: 'Pampeliška', need: 'hlad', tier: 'basic', price: 6, likes: 'pampelišky' },
        siska: { name: 'Šiška', need: 'nalada', tier: 'basic', price: 6, likes: 'šišku' },
        zrcatko: { name: 'Zrcátko', need: 'nalada', tier: 'basic', price: 6, likes: 'zrcátko' },
        bubliny: { name: 'Bubliny', need: 'nalada', tier: 'basic', price: 6, likes: 'bubliny' },
        'micek-z-peri': { name: 'Míček z peří', need: 'nalada', tier: 'basic', price: 6, likes: 'míček z peří' },
        'piskova-koupel': { name: 'Písková koupel', need: 'cistota', tier: 'basic', price: 7, only: ['slepice', 'pstros'], likes: 'koupel v písku' },
        'snehova-koupel': { name: 'Sněhová koupel', need: 'cistota', tier: 'basic', price: 7, only: ['tucnak'], likes: 'koupel ve sněhu' },
        lestidlo: { name: 'Leštidlo', need: 'cistota', tier: 'basic', price: 7, only: ['robot'], likes: 'leštění' },
        sala: { name: 'Pletená šála', need: 'zima', tier: 'vybava', keep: true, price: 15, note: 'Hřeje v zimě, nespotřebuje se.' },
        venecek: { name: 'Věneček', deco: ['vlevo', 'vpravo'], tier: 'deco', keep: true, price: 25, note: 'Věneček z lučních kvítí.' },
        kaminky: { name: 'Kamínky', deco: ['mech-l', 'mech-r'], tier: 'deco', keep: true, price: 20, note: 'Hladké kamínky z potoka.' },
        lucernicka: { name: 'Lucernička', deco: ['vlevo', 'vpravo'], tier: 'deco', keep: true, price: 30, note: 'Malá lucernička se světýlkem.' },
        vlajecka: { name: 'Vlaječky', deco: ['nahore'], tier: 'deco', keep: true, price: 25, note: 'Řada barevných vlaječek.' },
        // Tematická výzdoba (5. 12. 2026, docs/OBRAZKY.md oddíl 63): sezónní ozdoby jsou v Tržnici jen ve své sezóně (season: od–do,
        // MM-DD, i přes Nový rok); celoroční kdykoli. Jinak je občas přinese Truhla Mudrlanta (CHEST_DECO), i mimo sezónu.
        'pernikove-srdce': { name: 'Perníkové srdce', deco: ['vlevo', 'vpravo'], tier: 'deco', keep: true, price: 25, season: ['11-25', '01-06'], note: 'Perníkové srdíčko s polevou na stužce. V Tržnici o Vánocích.' },
        sisky: { name: 'Šišky s mašlí', deco: ['mech-l', 'mech-r'], tier: 'deco', keep: true, price: 20, season: ['11-25', '01-06'], note: 'Dvě šišky s červenou mašlí a cesmínou. V Tržnici o Vánocích.' },
        hvezdicky: { name: 'Hvězdičky', deco: ['nahore'], tier: 'deco', keep: true, price: 30, season: ['11-25', '01-06'], note: 'Řada zlatých papírových hvězdiček. V Tržnici o Vánocích.' },
        'zvonek-zlaty': { name: 'Zlatý zvonek', deco: ['vlevo', 'vpravo'], tier: 'deco', keep: true, price: 30, season: ['11-25', '01-06'], note: 'Lesklý zvonek s mašlí. V Tržnici o Vánocích.' },
        dyne: { name: 'Dýně', deco: ['mech-l', 'mech-r'], tier: 'deco', keep: true, price: 20, season: ['09-15', '11-15'], note: 'Malá oranžová dýně. V Tržnici na podzim.' },
        listi: { name: 'Girlanda z listí', deco: ['nahore'], tier: 'deco', keep: true, price: 25, season: ['09-15', '11-15'], note: 'Barevné podzimní listí na provázku. V Tržnici na podzim.' },
        kraslice: { name: 'Kraslice', deco: ['mech-l', 'mech-r'], tier: 'deco', keep: true, price: 25, season: ['03-01', '04-30'], note: 'Malované velikonoční vajíčko na mechu. V Tržnici na jaře.' },
        musle: { name: 'Mušle', deco: ['mech-l', 'mech-r'], tier: 'deco', keep: true, price: 20, season: ['06-01', '08-31'], note: 'Mušle z mořské pláže. V Tržnici v létě.' },
        hribek: { name: 'Hříbek', deco: ['mech-l', 'mech-r'], tier: 'deco', keep: true, price: 20, note: 'Hnědý hříbek s dubovým lístkem. Jen na ozdobu, nejí se.' },
        lampion: { name: 'Lampion', deco: ['vlevo', 'vpravo'], tier: 'deco', keep: true, price: 30, note: 'Červený papírový lampion.' },
        // --- Oddíl 25 (docs/SOVICKA.md): materiál na stavbu dalších hnízd (MATERIALS, STAGES); nekupuje se, dávají ho hry, péče, Soví les
        // a strážce, nejvýš MAT_DAY_CAP kusů denně. Spotřebuje se stavbou (balance odečte postavené etapy state.bd).
        vetvicky: { name: 'Větvičky', mat: true, tier: 'mat', note: 'Na kostru nového hnízda.' },
        mech: { name: 'Mech', mat: true, tier: 'mat', note: 'Na měkkou výplň nového hnízda.' },
        vlna: { name: 'Chomáček vlny', mat: true, tier: 'mat', note: 'Na teplou výstelku nového hnízda.' }
    };
    const ITEM_IDS = Object.keys(ITEMS);
    // Předměty s novým id (staré id → nové): uložení ze starších verzí a z jiných zařízení se při načtení převedou (parse)
    const RENAMED_ITEMS = { kakao: 'kastany' };
    const itemArt = (id) => (id === 'pomocnik-babicka-sova' ? `${ART}/${id}.webp` : `${ART}/predmet-${id}.webp`);
    // Strop běžných předmětů (součet); co je nad ním, promění se v peříčka
    const COMMON_CAP = 30;
    // Povaha: name a text v ženském rodě (sovy, slepice), nameM a textM v mužském (dráček, hýlek, ptakopysk…); personality() vrátí
    // tvar podle rodu tvora (SPECIES[…].g)
    const PERSONALITIES = [
        { id: 'zvidava', name: 'Zvídavá', text: 'Všechno chce prozkoumat.', nameM: 'Zvídavý', textM: 'Všechno chce prozkoumat.' },
        { id: 'mazliva', name: 'Mazlivá', text: 'Nejradši se mazlí.', nameM: 'Mazlivý', textM: 'Nejradši se mazlí.' },
        { id: 'hrava', name: 'Hravá', text: 'Pořád by si hrála.', nameM: 'Hravý', textM: 'Pořád by si hrál.' },
        { id: 'klidna', name: 'Klidná', text: 'Nic ji nerozhodí.', nameM: 'Klidný', textM: 'Nic ho nerozhodí.' },
        { id: 'statecna', name: 'Statečná', text: 'Ničeho se nebojí.', nameM: 'Statečný', textM: 'Ničeho se nebojí.' },
        { id: 'mlsna', name: 'Mlsná', text: 'Ráda ochutná něco dobrého.', nameM: 'Mlsný', textM: 'Rád ochutná něco dobrého.' },
        { id: 'ospala', name: 'Ospalá', text: 'Nejlíp se jí spí v teple.', nameM: 'Ospalý', textM: 'Nejlíp se mu spí v teple.' },
        { id: 'vesela', name: 'Veselá', text: 'Pořád má dobrou náladu.', nameM: 'Veselý', textM: 'Pořád má dobrou náladu.' }
    ];
    const PERSONALITY_FROM = 3;
    // Vejce: 9 obrázků (tvar a vzor, vzor = vzácnost) × barvy (barva vejce druh ani peří sovy neurčuje; u super vzácného tvora jen přitáhne podobnou barvu v dospělosti, viz COLORS)
    const EGG_SHAPES = {
        'ovalne-hladke': { tier: 'bezne' }, 'kulate-hladke': { tier: 'bezne' }, 'velke-hladke': { tier: 'bezne' }, 'protahle-hladke': { tier: 'bezne' },
        'ovalne-kropenate': { tier: 'vzacne' }, 'kulate-kropenate': { tier: 'vzacne' }, 'velke-kropenate': { tier: 'vzacne' },
        'ovalne-pruhovane': { tier: 'vzacne' }, 'ovalne-mramorovane': { tier: 'vzacne' }
    };
    // Super vzácná vejce: každé má vlastní obrázek (bez přebarvení) a vždy se z něj vylíhne jeho tvor (sp, hráč ho do vylíhnutí nezná). Sváteční
    // vejce (season) jsou jen v daném období. fx = barva úlomků při líhnutí; hint = popis vejce
    // v hnízdě: jen vejce, nikdy tvor (co se vylíhne, je překvapení); tone = jak vejce vypadá (EGG_COLORS): táhne tvora při ustálení
    // barvy k podobné barvě (COLORS, colorWeights; super vejce má jinak eg.c vždy kremova).
    const SUPER_EGGS = {
        supinate: { sp: 'dracek', tone: 'zelena', name: 'Šupinaté vejce', hint: 'Šupiny a zlaté skvrnky.', fx: '#3fa45a' },
        ohnive: { sp: 'fenix', tone: 'zlata', name: 'Ohnivé vejce', hint: 'Plameny na skořápce.', fx: '#f08a2c' },
        vodni: { sp: 'axolotl', tone: 'ruzova', name: 'Vodní vejce', hint: 'Průsvitné jako rosol, s bublinkami.', fx: '#f2a3bd' },
        ledove: { sp: 'tucnak', tone: 'modra', name: 'Ledové vejce', hint: 'Studené a ojíněné.', fx: '#a9dcf2' },
        kovove: { sp: 'robot', tone: 'seda', name: 'Kovové vejce', hint: 'Nýty a šroubek.', fx: '#a7b6c6' },
        otisky: { sp: 'raptor', tone: 'seda', name: 'Vejce s otisky', hint: 'Kámen s otisky tříprstých stop.', fx: '#a39a8d' },
        zkamenele: { sp: 'pterodaktyl', tone: 'hneda', name: 'Zkamenělé vejce', hint: 'Zkamenělá kapradina a amonit.', fx: '#d9a86a' },
        nebeske: { sp: 'albatros', tone: 'modra', name: 'Nebeské vejce', hint: 'Obláčky a vítr.', fx: '#9fd0f0' },
        zlate: { sp: 'slepice', tone: 'zlata', name: 'Zlaté vejce', hint: 'Zlaté jako z pohádky.', fx: '#f0c040' },
        obri: { sp: 'pstros', tone: 'kremova', name: 'Obří vejce', hint: 'Obří a těžké.', fx: '#efe3c4' },
        ricni: { sp: 'ptakopysk', tone: 'hneda', name: 'Říční vejce', hint: 'Měkké jako kůže, s vlnkami řeky.', fx: '#b98d62' },
        // Vánoční vejce od Vánoc 2026 vylíhne hýlka (dřív tučňáka: vejce, která už vznikla, mají druh uložený v c.sp a líhnou se dál
        // podle něj); jde rovnou do Vánočního krmítka (deliverEgg)
        vanocni: { sp: 'hyl', tone: 'zelena', name: 'Vánoční vejce', hint: 'Modrozelené s tečkami a zlatou stužkou.', fx: '#8ccfc6', season: 'vanoce' },
        velikonocni: { sp: 'slepice', tone: 'ruzova', name: 'Velikonoční vejce', hint: 'Malovaná kraslice.', fx: '#ef6a3a', season: 'velikonoce' },
        halloweenske: { sp: 'dracek', tone: 'fialova', name: 'Halloweenské vejce', hint: 'Dýně a netopýři.', fx: '#8a55c4', season: 'halloween' },
        // Novoroční vejce: jen za Půlnoční výzvu (31. 12. od 18:00 do 1. 1., midnightReward), jednou za Silvestr; jde do hnízda, je-li
        // prázdné, jinak do skladu (i nad limit)
        novorocni: { sp: 'zelvicka', tone: 'zelena', name: 'Novoroční vejce', hint: 'Kožovité, zelenozlaté, posázené malými čtyřlístky.', fx: '#7cc46a', season: 'novyrok' },
        // Legendární vejce (legend, docs/SOVICKA.md oddíl 28): padají jako ostatní super vejce, ale jen v LEGEND_CHANCE případů (superPick)
        balvanove: { sp: 'noh', tone: 'seda', name: 'Balvanové vejce', hint: 'Obří a těžké jako balvan, protkané zlatými žilkami.', fx: '#c9a227', legend: true },
        perite: { sp: 'hipogryf', tone: 'modra', name: 'Peřité vejce', hint: 'Stříbřité, celé posázené jemnými peříčky.', fx: '#c9cfe6', legend: true }
    };
    for (const [id, egg] of Object.entries(SUPER_EGGS)) EGG_SHAPES[id] = { tier: 'super', ...egg };
    const SUPER_SHAPES = Object.keys(SUPER_EGGS);
    // Legendární vejce (pták Noh, hipogryf): super vejce je legendární jen v 6 % případů, každé z nich tedy asi ve 3 % (ostatní
    // celoroční super vejce každé asi v 8,5 %), tj. asi třikrát vzácněji; Kvíz dne tak dá legendární vejce asi jednou za 9 let hraní
    const LEGEND_CHANCE = 0.06;
    const isSuperEgg = (eg) => Boolean(eg) && has(EGG_SHAPES, eg.s) && EGG_SHAPES[eg.s].tier === 'super';
    // Kde tvor bydlí (c.w): hnízdo, nebo Vánoční krmítko – hnízdo navíc jen pro Vánočního tvora (SPECIES[…].home). Vejce zná svůj druh
    // už od vzniku (c.sp), takže i vejce ví, kam patří.
    // Pořadí míst zleva doprava (posun obrazovky do strany, nest-ui.js switchTo): hnízdo v dubu, další hnízda ze stavby (docs/SOVICKA.md
    // oddíl 25: lípa u potoka, skalní výklenek), Vánoční krmítko. Ve stavěném hnízdě může bydlet kdokoli, kdo bydlí v hnízdě, jen když
    // je postavené (builtHomes); krmítko je jen pro Vánočního tvora.
    const HOMES = ['nest', 'lipa', 'skala', 'krmitko'];
    const SITES = ['lipa', 'skala'];
    const NESTS = ['nest', ...SITES];
    const homeOf = (sp) => (SPECIES[sp] && SPECIES[sp].home) || 'nest';
    // Druh místa, kde tvor bydlí: 'nest' (kterékoli hnízdo), nebo 'krmitko'
    const placeOf = (c) => homeOf(c && c.sp);
    const kindOf = (place) => (place === 'krmitko' ? 'krmitko' : 'nest');
    // Popis super vejce (jen jak vypadá, tvora neprozradí; i vejce, které vzniklo dřív s jiným tvorem, popisuje samo sebe)
    const eggHint = (c) => {
        const shape = c && EGG_SHAPES[c.eg.s];
        return shape && shape.tier === 'super' ? shape.hint : '';
    };
    const EGG_COLORS = {
        kremova: 'Krémové', modra: 'Modré', zelena: 'Zelené', ruzova: 'Růžové', fialova: 'Fialové', hneda: 'Hnědé', zlata: 'Zlatavé', seda: 'Šedé'
    };
    // --- Barvy tvorů (docs/SOVICKA.md oddíl 19, obrázky scripts/hnizdo-barvy.py): super vzácní tvorové; sovy od 1. 12. 2026 své skutečné
    // barevné formy a Měsíční (oddíl 27, OWL_FORMS níže) ---
    // Barva se ustálí, když tvor dospěje (settle, rollColor), a pak se nemění; dospívající (fáze 4) má nádech barvy, ke které se kloní
    // (lean). Šance: běžné asi 70 %, vzácné 25 %, třpytivé 5 % (COLOR_CHANCE); mezi běžnými táhne barva vejce (EGG_LEAN, u super vejce
    // jeho tone) a barevné pamlsky (ITEMS[…].tone, c.tr). Vzácné a třpytivé pamlsky jen mírně podpoří (TREAT_RARE, TREAT_SHINY).
    // Jméno je přídavné jméno k slovu barva (Barva: Půlnoční), takže sedí ke každému tvorovi; loc = „v … barvě“.
    // Vzory (tier 'vzor', only: druhy) mají vlastní obrázky (docs/OBRAZKY.md oddíl 50, od 30. 11. 2026 vygenerované) a padají spolu
    // s třpytivou barvou (super vzácné). Nový vzor bez obrázků dostane ready: false: pak se nenabízí a do alba se nepočítá.
    const COLORS = {
        puvodni: { name: 'Původní', loc: 'původní', tier: 'bezne', hex: '' },
        pulnocni: { name: 'Půlnoční', loc: 'půlnoční', tier: 'bezne', hex: '#3d4f9c', lean: 'do půlnoční modři' },
        mechova: { name: 'Mechová', loc: 'mechové', tier: 'bezne', hex: '#5e7f3f', lean: 'do mechově zelené' },
        koralova: { name: 'Korálová', loc: 'korálové', tier: 'bezne', hex: '#ef8a7a', lean: 'do korálově růžové' },
        levandulova: { name: 'Levandulová', loc: 'levandulové', tier: 'bezne', hex: '#a68bd4', lean: 'do levandulově fialové' },
        slunecna: { name: 'Slunečná', loc: 'slunečné', tier: 'bezne', hex: '#f2c62e', lean: 'do slunečně žluté' },
        mandarinkova: { name: 'Mandarinková', loc: 'mandarinkové', tier: 'bezne', hex: '#f08a24', lean: 'do mandarinkově oranžové' },
        tyrkysova: { name: 'Tyrkysová', loc: 'tyrkysové', tier: 'bezne', hex: '#2fb5b0', lean: 'do tyrkysové' },
        ruzova: { name: 'Růžová', loc: 'růžové', tier: 'bezne', hex: '#f07fb2', lean: 'do růžové' },
        cokoladova: { name: 'Čokoládová', loc: 'čokoládové', tier: 'bezne', hex: '#6e4429', lean: 'do čokoládově hnědé' },
        popelava: { name: 'Popelavá', loc: 'popelavé', tier: 'bezne', hex: '#a9aeb5', lean: 'do popelavě stříbrné' },
        rubinova: { name: 'Rubínová', loc: 'rubínové', tier: 'vzacne', hex: '#a3203d' },
        ledova: { name: 'Ledová', loc: 'ledové', tier: 'vzacne', hex: '#b9dcea' },
        zlata: { name: 'Zlatá třpytivá', loc: 'zlaté třpytivé', tier: 'trpytiva', hex: '#e2b236' },
        kostliva: { name: 'Kostlivá', loc: 'kostlivé', tier: 'vzor', only: ['dracek'], hex: '#2b2b33' },
        duhova: { name: 'Duhová', loc: 'duhové', tier: 'vzor', only: ['fenix'], hex: '#8a6cf0' },
        hvezdna: { name: 'Hvězdná', loc: 'hvězdné', tier: 'vzor', only: ['axolotl'], hex: '#2d3a7a' },
        // Legendární tvorové (oddíl 28): noun = jméno je celé označení tvora („Je z něj Hvězdný jezdec!“, ne „… jezdec hipogryf“)
        bourkova: { name: 'Bouřková', loc: 'bouřkové', tier: 'vzor', only: ['noh'], hex: '#2f4a7a' },
        jezdec: { name: 'Hvězdný jezdec', loc: 'hvězdného jezdce', tier: 'vzor', only: ['hipogryf'], hex: '#1f2a5c', noun: true },
        // Sovy (docs/SOVICKA.md oddíl 27, výzkum se zdroji): skutečné barevné formy (tier 'forma') jen u druhů, které je v přírodě
        // mají (only, váhy OWL_FORMS), a vymyšlená Měsíční (stříbřitě bílá, třpytivá, 1,5 %) pro všechny sovy. owl: super tvorům se
        // nenabízí. Původní = jak sova vypadala dosud (puštík a výreček v přechodné šedohnědé formě, sova pálená světlá, bělavý světlý).
        seda: { name: 'Šedá', loc: 'šedé', tier: 'forma', owl: true, only: ['pustik', 'vyrecek'], hex: '#8f9295', lean: 'do šeda' },
        rezava: { name: 'Rezavá', loc: 'rezavé', tier: 'forma', owl: true, only: ['pustik', 'vyrecek'], hex: '#a65b2e', lean: 'do rezava' },
        tmavoprsa: { name: 'Tmavoprsá', loc: 'tmavoprsé', tier: 'forma', owl: true, only: ['palena'], hex: '#d6a464', lean: 'do okrova' },
        tmava: { name: 'Tmavá', loc: 'tmavé', tier: 'forma', owl: true, only: ['belavy'], hex: '#5e4838', lean: 'do kávově hněda' },
        mesicni: { name: 'Měsíční', loc: 'měsíční', tier: 'trpytiva', owl: true, only: OWL_IDS, hex: '#dde4ee' }
    };
    // Pohádkové barvy ptáků ze vzácných vajec (oddíl 29, paint): běžné, vzácné a třpytivé barvy super tvorů a k tomu Měsíční. Vzácné
    // vejce je mnohem běžnější než super vejce (Tržnice za 350 peříček, z her 1 : 6), proto nižší šance: vzácná 15 % (super 25 %),
    // třpytivá 3 % (super 5 %), mezi třpytivými Zlatá a Měsíční rovným dílem, takže Měsíční zůstává asi 1,5 % jako dosud. Mezi běžnými
    // má Původní (skutečné zbarvení) váhu navíc PAINT_NATURAL, ať zůstane nejčastější; barva vejce a pamlsky táhnou jako u super tvorů.
    const PAINT_CHANCE = { trpytiva: 0.03, vzacne: 0.15 };
    const PAINT_NATURAL = 3;
    // Skutečné zbarvení (pravdivá věta k pohádkové barvě, každý údaj ze dvou zdrojů, docs/SOVICKA.md oddíl 29)
    const PAINT_REAL = {
        blakiston: 'Skutečný výr Blakistonův je hnědý s tmavým čárkováním a má žluté oči.',
        trpaslici: 'Skutečný kulíšek trpasličí je šedohnědý se světlými skvrnkami a bílým obočím.',
        lednacek: 'Skutečný ledňáček září modře a oranžově, a proto se mu říká létající drahokam.',
        tukan: 'Skutečný tukan je černobílý s obřím oranžovým zobákem.',
        plamenak: 'Skutečný plameňák je růžový z potravy a jeho mláďata jsou šedá.'
    };
    // Mudrlant k pamlsku, který ptákovi postrčí pohádkovou barvu (poctivě, jak je to ve skutečnosti)
    const PAINT_TREAT_FACT = 'Ve skutečnosti barvu peří tomuhle ptákovi určují geny a stavba pírek a jídlem se nezmění. Pohádkové barvy jsou jen ve hře.';
    const PAINT_TREAT_FACTS = { plamenak: 'Plameňák je opravdu růžový z potravy, karotenoidů z korýšů a řas. Jiné pohádkové barvy než růžovou mu ale jídlo dát nemůže, ty jsou jen ve hře.' };
    const COLOR_IDS = Object.keys(COLORS);
    const COLOR_TIERS = { bezne: 'běžná', vzacne: 'vzácná', trpytiva: 'třpytivá', vzor: 'výjimečný vzor', forma: 'přirozená forma' };
    // Barevné formy sov (oddíl 27): váhy podle skutečné četnosti, kde je známá. Puštík: Zvářal 2013 (Zprávy MOS 71), 527 dospělých
    // na Zlínsku: šedá 44 %, šedohnědá a hnědá 21 % (Původní), rezavohnědá až rezavočervená 35 %. Výreček: Parejo a kol. 2018
    // (Španělsko): šedá 33 %, přechodná 37 % (Původní), hnědá 30 %. Sova pálená: světlá (západní T. a. alba) a tmavoprsá (u nás
    // T. a. guttata), obě běžné, rovnoměrně. Puštík bělavý: tmavá forma u poddruhu macroura asi 12 % (vzorek 522 ptáků). Ostatní
    // sovy formy nemají (jen Původní a Měsíční).
    const OWL_FORMS = {
        pustik: { puvodni: 21, seda: 44, rezava: 35 },
        vyrecek: { puvodni: 37, seda: 33, rezava: 30 },
        palena: { puvodni: 50, tmavoprsa: 50 },
        belavy: { puvodni: 88, tmava: 12 }
    };
    // Měsíční (vymyšlená, třpytivá) padá sově s šancí 1,5 %, pamlsky ji neovlivní
    const OWL_MOON = 0.015;
    // Pamlsky u sov jen mírně táhnou k formě (ve skutečnosti formu určují geny, Mudrlant to řekne, OWL_TREAT_FACT): Kaštanová
    // (k čokoládové) k rezavé a tmavé formě, Maková (k popelavé) k šedé, Oříšková (drží původní) k Původní. d dnů přidá k váze
    // formy (v procentech) OWL_PULL · d / (d + TREAT_HALF): 40 dnů Kaštanové dá puštíkovi rezavou asi v 48 % místo 35 %.
    const OWL_TONE = { cokoladova: ['rezava', 'tmavoprsa', 'tmava'], popelava: ['seda'], puvodni: ['puvodni'] };
    const OWL_PULL = 30;
    const OWL_TREAT_FACT = 'Ve skutečnosti barevnou formu sovy určují geny od rodičů a jídlem se změnit nedá. Ve hře pamlsek jen trochu postrčí, jakou formu sova dostane.';
    // Pravdivé věty o formách (oddíl 27, každý údaj ze dvou zdrojů): druh|forma, u druhů bez forem druh|puvodni
    const FORM_FACTS = {
        'pustik|puvodni': 'Šedohnědý puštík je přechod mezi šedou a rezavou formou. U nás ho má asi pětina puštíků.',
        'pustik|seda': 'Puštíci mají šedou a rezavou formu. U nás je šedá nejčastější, na Zlínsku ji měli asi čtyři puštíci z deseti.',
        'pustik|rezava': 'Rezavá forma puštíka je teple rezavohnědá. U nás ji má asi třetina puštíků, v Británii převládá.',
        'vyrecek|puvodni': 'Výrečci mají šedou, rezavou a přechodnou hnědošedou formu. Přechodnou má asi třetina výrečků.',
        'vyrecek|seda': 'Šedá forma výrečka má peří šedé jako kůra stromů. Má ji asi třetina výrečků.',
        'vyrecek|rezava': 'Rezavá forma výrečka má v peří víc rezavého barviva. V Itálii takových výrečků za posledních sto let přibylo.',
        'palena|puvodni': 'Sova pálená se světlou, skoro bílou hrudí žije hlavně v západní a jižní Evropě.',
        'palena|tmavoprsa': 'Sova pálená s okrovou až rezavou hrudí žije ve střední Evropě, i u nás. Samice bývají tmavší než samci.',
        'belavy|puvodni': 'Většina puštíků bělavých je světlá, šedobílá s hnědou kresbou.',
        'belavy|tmava': 'Tmavá, kávově hnědá forma puštíka bělavého žije hlavně v Karpatech a na Balkáně. Má ji asi jeden puštík z deseti.',
        'sycek|puvodni': 'Sýčci barevné formy nemají. Každý má ale trochu jinou kresbu skvrn na křídlech.',
        'kalous|puvodni': 'Kalousi barevné formy nemají. Samice bývají o něco tmavší a rezavější než samci.',
        'pustovka|puvodni': 'Pustovky barevné formy nemají, zbarvení je ale proměnlivé: od slámově plavého po teple hnědé.',
        'kulisek|puvodni': 'Kulíšci barevné formy nemají. Bývají od rezavě hnědých po šedavě hnědé.',
        'rousny|puvodni': 'Sýci rousní barevné formy nemají a samec se samicí vypadají stejně. Mláďata jsou celá čokoládově hnědá.',
        'krahujova|puvodni': 'Sovice krahujové barevné formy nemají, samec i samice jsou zbarvení stejně.',
        'snezna|puvodni': 'Sovice sněžné barevné formy nemají. Samci bývají bělejší, samice a mladé sovy mají víc tmavých skvrn.',
        'bradaty|puvodni': 'Puštíci bradatí barevné formy nemají, samec i samice jsou stejně šedí.',
        'vyr|puvodni': 'Výři barevné formy nemají. Výři ze Sibiře jsou ale mnohem světlejší než naši.',
        // Oddíl 28: noví ptáci barevné formy nemají (žádný ze zdrojů je neuvádí)
        'blakiston|puvodni': 'Výři Blakistonovi barevné formy nemají. Samice je asi o čtvrtinu těžší než sameček.',
        'trpaslici|puvodni': 'Kulíšci trpasličí barevné formy nemají. Samečka od samičky poznáš spíš podle hlasu: sameček umí víc různých tónů.',
        'lednacek|puvodni': 'Ledňáčci barevné formy nemají. Samička má ale spodní polovinu zobáku oranžovočervenou, sameček má zobák skoro celý černý.',
        'tukan|puvodni': 'Tukani obrovští barevné formy nemají. Mladí tukani mají kratší a bledší zobák než dospělí.',
        'plamenak|puvodni': 'Plameňáci barevné formy nemají. Jak moc jsou růžoví, záleží na potravě: v zoo jim do krmení přidávají barviva, jinak by vybledli.',
        'lednacek|mesicni': 'Měsíční ledňáček je vymyšlený, jen ve hře. Skutečný ledňáček září modře a oranžově, a proto se mu říká létající drahokam.',
        'tukan|mesicni': 'Měsíční tukan je vymyšlený, jen ve hře. Skutečný tukan je černobílý s obřím oranžovým zobákem.',
        'plamenak|mesicni': 'Měsíční plameňák je vymyšlený, jen ve hře. Skutečně bledý bývá plameňák, kterému v potravě chybí karotenoidy.',
        mesicni: 'Měsíční sova je vymyšlená, jen ve hře. Skutečné sovy jsou zbarvené tak, aby splynuly s kůrou, listím nebo sněhem.'
    };
    // Pohádková barva ptáka ze vzácného vejce (oddíl 29): že je jen ve hře, a skutečné zbarvení
    const formFact = (sp, col) => (col === 'mesicni' ? FORM_FACTS[`${sp}|mesicni`] || FORM_FACTS.mesicni
        : isPaintSp(sp) && col !== 'puvodni' && COLORS[col] ? `${COLORS[col].name} barva je pohádková, jen ve hře. ${PAINT_REAL[sp]}` : FORM_FACTS[`${sp}|${col}`] || '');
    const COLOR_CHANCE = { trpytiva: 0.05, vzacne: 0.25 };
    const TREAT_RARE = 0.05;
    const TREAT_SHINY = 0.01;
    // Barva vejce → běžná barva, ke které tvora táhne (krémové k původní; od 30. 11. 2026 hnědé k čokoládové, šedé k popelavé,
    // růžové k růžové a zlatavé ke slunečné). S 11 běžnými barvami je tah vejce i pamlsků silnější, aby měl pořád znát.
    const EGG_LEAN = { kremova: 'puvodni', hneda: 'cokoladova', modra: 'pulnocni', seda: 'popelava', zelena: 'mechova', ruzova: 'ruzova', zlata: 'slunecna', fialova: 'levandulova' };
    const EGG_PULL = 4;
    // Pamlsky: d dnů s pamlskem dané barvy přidá k její váze TREAT_PULL · d / (d + TREAT_HALF) (roste, ale nikdy nevynutí)
    const TREAT_PULL = 30;
    const TREAT_HALF = 10;
    // Fáze, kdy se pamlsek počítá do barvy: mládě až dospívající
    const TREAT_PHASES = [2, 3, 4];
    // Šance na barevný pamlsek v Kvízu dne a Dnešních otázkách, když roste super vzácný tvor (reward)
    const TREAT_CHANCE = 0.5;
    const EGG_TIERS = { bezne: 'Běžné vejce', vzacne: 'Vzácné vejce', super: 'Super vzácné vejce' };
    const EGG_PRICE = { bezne: 80, vzacne: 350 };
    const STORE_MAX = 5;
    // Nejvyšší číslo větve v Sovím lese (100 stránek po 6 větvích)
    const MAX_PERCH = 600;
    const STORE_DAYS = 60;
    const STORE_COOL_FEATHERS = 10;
    // Hlídání: 2× za kalendářní rok zdarma, další s babičkou sovou; každé nejvýš 14 dní
    const SIT_FREE = 2;
    const SIT_DAYS = 14;
    // Lepší věci: šance na každou odměnu, nejvýš jedna denně, pojistka po 20 dnech
    const BETTER_CHANCE = 0.035;
    const PITY_DAYS = 20;
    const BETTER_POOL = [['zlaty-pamlsek', 3], ['vitaminy', 3], ['teply-kamen', 2], ['lekarnicka', 2], ['pomocnik-babicka-sova', 1], ['vejce', 1]];
    // Nabídka prvního vejce: po 3 dnech hraní; „Teď ne“ = znovu za týden, nejvýš 3×
    const OFFER_AFTER_DAYS = 3;
    const OFFER_MAX = 3;
    const OFFER_GAP = 7;
    // Super vzácná vejce (docs/SOVICKA.md, oddíl Super vzácní tvorové): vzácné vejce z her (lepší věc) a vejce za turnaj je s touto
    // šancí super vzácné; Kvíz dne má navíc šanci 1 : 200 každý den; série Kvízu dne 100 a 365 dní dá super vejce jistě (jednou).
    // Sváteční vejce jen v období svátku (seasonOf): každý Kvíz dne v období s šancí SEASON_CHANCE, nejpozději 7. dohraný Kvíz dne
    // v období, nejvýš jedno za svátek. Super vzácná vejce sklad přijme i nad limit a nevychladnou v něm (jsou moc vzácná, aby se ztratila).
    const SUPER_FROM_RARE = 1 / 6;
    const SUPER_DAILY = 1 / 200;
    const TOURNAMENT_SUPER = { 1: 0.25, 2: 0.15, 3: 0.1 };
    const STREAK_EGGS = [100, 365];
    // Za 30 dní série vzácné vejce (s malou šancí super vzácné); Kvíz dne (klíče serie|…) i Dnešní otázky (dnes-serie|…) zvlášť
    const STREAK_RARE = 30;
    const STREAK_RARE_SUPER = 0.02;
    const SEASON_CHANCE = 0.25;
    const SEASON_PITY = 7;
    const NAMES = ['Pírko', 'Hůhů', 'Mžourek', 'Chmýří', 'Bambulka', 'Kulička', 'Sovinka', 'Puntík', 'Hvězdička', 'Lískáček', 'Mechulka', 'Šiška'];
    const MAX_GRANTS = 600;
    const MAX_DEVICES = 12;

    // --- Pomocné: dny, náhoda ze semínka, kopie ---
    const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
    const isDay = (value) => typeof value === 'string' && DAY.test(value);
    const num = (value, max = 1e9) => (Number.isFinite(value) && value > 0 ? Math.min(max, Math.floor(value)) : 0);
    const dayNum = (key) => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
    const dayKey = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
    const addDays = (key, n) => dayKey(dayNum(key) + n);
    const maxDay = (...days) => days.filter(isDay).sort().pop() || '';
    const minDay = (...days) => days.filter(isDay).sort()[0] || '';
    const clone = (value) => JSON.parse(JSON.stringify(value));
    // Velikonoční neděle (gregoriánský kalendář, anonymní algoritmus) jako RRRR-MM-DD
    const easter = (year) => {
        const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
        const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
        const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
        const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
        return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    };
    // Sváteční období (pražský den): Vánoce 1. 12. – 6. 1., Velikonoce 13 dní před Velikonoční nedělí až Velikonoční pondělí,
    // Halloween 20. 10. – 2. 11. Vrací { id, key (svátek a rok, kdy začal), from, to, egg } nebo null.
    const SEASONS = { vanoce: 'vanocni', velikonoce: 'velikonocni', halloween: 'halloweenske' };
    const seasonOf = (day) => {
        if (!isDay(day)) return null;
        const year = Number(day.slice(0, 4));
        const md = day.slice(5);
        const out = (id, start, from, to) => ({ id, key: `${id}-${start}`, from, to, egg: SEASONS[id] });
        if (md >= '12-01') return out('vanoce', year, `${year}-12-01`, `${year + 1}-01-06`);
        if (md <= '01-06') return out('vanoce', year - 1, `${year - 1}-12-01`, `${year}-01-06`);
        if (md >= '10-20' && md <= '11-02') return out('halloween', year, `${year}-10-20`, `${year}-11-02`);
        const sunday = easter(year);
        const from = addDays(sunday, -13);
        const to = addDays(sunday, 1);
        if (day >= from && day <= to) return out('velikonoce', year, from, to);
        return null;
    };
    // FNV-1a + promíchání (stejné číslo na všech zařízeních)
    const hash = (text) => {
        let h = 2166136261;
        for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
        h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
        return h >>> 0;
    };
    const rand = (seed, key) => hash(`${seed}|${key}`) / 4294967296;
    const pickWeighted = (list, r) => {
        const total = list.reduce((sum, [, w]) => sum + w, 0);
        let at = r * total;
        for (const [id, w] of list) { if (at < w) return id; at -= w; }
        return list[list.length - 1][0];
    };
    const makeId = (prefix = 'd') => {
        let text = '';
        try {
            const random = new Uint8Array(8);
            (typeof crypto !== 'undefined' && crypto.getRandomValues ? crypto : require('node:crypto').webcrypto).getRandomValues(random);
            text = Array.from(random, value => (value % 36).toString(36)).join('');
        } catch (e) { text = Math.random().toString(36).slice(2, 10); }
        return `${prefix}${Date.now().toString(36)}${text}`.slice(0, 20);
    };
    const cleanName = (text) => (typeof text === 'string' ? text.replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16) : '');

    // --- Stav: prázdný a vyčištěný (data ze zařízení i z účtu se berou jako cizí vstup) ---
    const emptyState = (me = '') => ({ v: VERSION, seed: '', start: '', offer: { n: 0, next: '' }, c: {}, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me, play: { d: '', n: 0 } });
    const cleanDayMap = (raw, keys) => {
        const out = {};
        if (isObject(raw)) for (const key of keys) if (isDay(raw[key])) out[key] = raw[key];
        return out;
    };
    const cleanDays = (list, max) => (Array.isArray(list) ? [...new Set(list.filter(isDay))].sort().slice(-max) : []);
    const TREAT_IDS = Object.keys(ITEMS).filter(id => ITEMS[id].tone);
    const cleanTreats = (raw) => {
        const out = {};
        if (isObject(raw)) for (const day of Object.keys(raw).filter(isDay).sort().slice(-120)) {
            const id = RENAMED_ITEMS[raw[day]] || raw[day];
            if (TREAT_IDS.includes(id)) out[day] = id;
        }
        return out;
    };
    // Album sbírky (state.al): klíč druh|barva → den, kdy ho hráč poprvé měl (barva dospělého tvora; sova má jen původní, počítá se
    // od vylíhnutí), a druh → den, kdy se poprvé vylíhl. Zůstane, i když tvor odejde (výměna mezi hráči bude moci přidat klíče později).
    const ALBUM_KEY = /^[a-z]{2,20}(\|[a-z]{2,20})?$/;
    const cleanAlbum = (raw) => {
        const out = {};
        if (isObject(raw)) for (const [key, day] of Object.entries(raw)) {
            if (!ALBUM_KEY.test(key) || !isDay(day)) continue;
            const [sp, col] = key.split('|');
            if (SPECIES_IDS.includes(sp) && (!col || COLOR_IDS.includes(col))) out[key] = day;
        }
        return out;
    };
    const ALL_NEEDS = [...Object.keys(NEEDS), ...Object.keys(EXTRA_NEEDS)];
    // Oddíl 33: klíč dárku (id tvora a otisk) a jméno kamaráda u dárku (přezdívka z profilu, 2–24 znaků)
    const GIFT_KEY = /^[a-z0-9-]{1,60}$/;
    const cleanGiftName = (text) => (typeof text === 'string' ? text.replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24) : '');
    const ILL_IDS = Object.keys(ILLS);
    const WHERE = [...HOMES, 'sklad', 'forest', 'wait', 'memory'];
    // 'gift' = darovaný kamarádovi (oddíl 33, výměny mezi hráči): vzpomínka zůstane, tvor je u kamaráda; 'trade' = nabídnutý
    // nebo vyměněný s kamarádem (oddíl 33, výměna dvou tvorů); 'sold' = prodaný (dřív hře za peříčka a materiál, prodej hře je od
    // 6. 12. 2026 zrušený, vzpomínky zůstávají; teď na burze jinému hráči, kd = kupující); 'burza' = vystavený na burze (oddíl 34, úschova)
    const ENDS = ['', 'flown', 'cooled', 'given', 'wild', 'gift', 'trade', 'sold', 'burza'];
    // Konce, které sloučení zařízení nevrátí (tvor je pryč i tam, kde se o tom ještě neví); ožije jen tvor, který potom znovu přišel
    // (dárek nebo výměna: dr) nebo se vrátil z nevyřízené výměny (tz), a to s novějším přesunem
    const GONE_ENDS = ['gift', 'trade', 'sold', 'burza'];
    const cleanCreature = (raw) => {
        if (!isObject(raw)) return null;
        const eg = isObject(raw.eg) ? raw.eg : {};
        const got = isDay(raw.got) ? raw.got : '';
        if (!got) return null;
        const out = {
            eg: { s: has(EGG_SHAPES, eg.s) ? eg.s : 'ovalne-hladke', c: has(EGG_COLORS, eg.c) ? eg.c : 'kremova' },
            sp: SPECIES_IDS.includes(raw.sp) ? raw.sp : '',
            got, hatched: isDay(raw.hatched) ? raw.hatched : '', st: isDay(raw.st) ? raw.st : '',
            grown: cleanDays(raw.grown, 120), gn: num(raw.gn, 1000), boost: cleanDays(raw.boost, 120),
            done: cleanDayMap(raw.done, ALL_NEEDS), sick: cleanDayMap(raw.sick, ILL_IDS), cured: cleanDayMap(raw.cured, ILL_IDS),
            name: cleanName(raw.name), nameAt: num(raw.nameAt, 1e13), pet: isDay(raw.pet) ? raw.pet : '',
            w: WHERE.includes(raw.w) ? raw.w : 'sklad', at: num(raw.at, 1e13), adult: isDay(raw.adult) ? raw.adult : '',
            end: ENDS.includes(raw.end) ? raw.end : '', endDay: isDay(raw.endDay) ? raw.endDay : '', endCare: isDay(raw.endCare) ? raw.endCare : '',
            pe: Number.isInteger(raw.pe) && raw.pe >= 0 && raw.pe < MAX_PERCH ? raw.pe : -1, peAt: num(raw.peAt, 1e13)
        };
        // Barva (jen když je): tr = dny s barevným pamlskem (den → pamlsek), col = ustálená barva dospělého tvora
        const tr = cleanTreats(raw.tr);
        if (Object.keys(tr).length) out.tr = tr;
        if (COLOR_IDS.includes(raw.col)) out.col = raw.col;
        // Oddíl 26: ps = poslední fáze, kterou hráč u tvora viděl (proměna do další fáze se ukáže jednou). Starší uložení bez ps
        // dostane fázi, kterou tvor má teď (bez proměny); vejce ps nemá
        if (out.hatched) out.ps = Number.isInteger(raw.ps) && raw.ps >= 1 && raw.ps <= 5 ? raw.ps : phaseOf(out);
        // Oddíl 22: fv = objevené oblíbené věci (potřeba → den objevu), ln = co se naučil (den → věta)
        const fv = cleanDayMap(raw.fv, FAV_NEEDS);
        if (Object.keys(fv).length) out.fv = fv;
        const ln = cleanLearned(raw.ln);
        if (Object.keys(ln).length) out.ln = ln;
        // Oddíl 23 (schopnosti): sk = jiskry po dnech, sb = jiskry dopočítané starším tvorům, skd = od kdy se jiskry počítají po dnech,
        // pk = pírka, která tvor už měl (nikdy neklesnou), kp = kapky v tématech, ob = obory (sloty), lt = téma naučené věty (den → téma),
        // zn = znamení ('zadne' = bez), no = sériové číslo, card = styl sběratelské karty (nest-card.js; chybí = podle vzácnosti)
        const sk = cleanSparks(raw.sk);
        if (Object.keys(sk).length) out.sk = sk;
        const sb = cleanTraitNums(raw.sb, 9999);
        if (Object.keys(sb).length) out.sb = sb;
        if (isDay(raw.skd)) out.skd = raw.skd;
        const pk = cleanTraitNums(raw.pk, TRAIT_MAX);
        if (Object.keys(pk).length) out.pk = pk;
        const kp = cleanDrops(raw.kp);
        if (Object.keys(kp).length) out.kp = kp;
        const ob = cleanObory(raw.ob);
        if (ob.length) out.ob = ob;
        const lt = cleanDayTopics(raw.lt, out.ln);
        if (Object.keys(lt).length) out.lt = lt;
        if (SIGN_IDS.includes(raw.zn) || raw.zn === 'zadne') out.zn = raw.zn;
        if (typeof raw.no === 'string' && SERIAL_RE.test(raw.no)) out.no = raw.no;
        if (typeof raw.card === 'string' && CARD_ID.test(raw.card)) out.card = raw.card;
        // Oddíl 24: kr = karta tvora (styly, losy, leštění, úkol, viděné losy, čas volby stylu; nest-cards.js clean)
        const kr = Cards.clean(raw.kr);
        if (kr) out.kr = kr;
        fixMarketCard(out);
        fixWorn(out);
        // Oddíl 30: ke = karty navíc (karta vzácného vejce e, karty fází f1–f4; nest-cards.js cleanExtras)
        const ke = Cards.cleanExtras(raw.ke);
        if (ke) out.ke = ke;
        // Oddíl 26: mw = body moudrosti (dospělý v lese), mwd = den posledního učení v lese
        if (num(raw.mw, WISDOM_CAP)) out.mw = num(raw.mw, WISDOM_CAP);
        if (isDay(raw.mwd)) out.mwd = raw.mwd;
        // Oddíl 32: tvor z balíčku karet (ve skladu nevychladne)
        if (raw.bal === 1) out.bal = 1;
        // Oddíl 33 (výměny): dr = den, kdy tvor přišel jako dárek (pak ho 30 dní nejde darovat dál), od = od koho, gk = klíč dárku,
        // kterým ho hráč daroval (vzpomínka s end 'gift'), kd = komu
        if (isDay(raw.dr)) out.dr = raw.dr;
        const od = cleanGiftName(raw.od);
        if (od) out.od = od;
        if (typeof raw.gk === 'string' && GIFT_KEY.test(raw.gk)) out.gk = raw.gk;
        const kd = cleanGiftName(raw.kd);
        if (kd) out.kd = kd;
        // Oddíl 33 (výměna dvou tvorů): tz = den, kdy se tvor vrátil ze zrušené, odmítnuté či propadlé nabídky výměny
        if (isDay(raw.tz)) out.tz = raw.tz;
        // Oddíl 34 (burza): mk = den, kdy hráč tvora vystavil na burzu
        if (isDay(raw.mk)) out.mk = raw.mk;
        return out;
    };
    const cleanCounts = (raw, max = 1e6) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const id of ITEM_IDS) if (num(raw[id], max)) out[id] = num(raw[id], max);
        // Přejmenované předměty: počty pod starým id (zásoba, nákupy, spotřeba, odměny) se přičtou k novému
        for (const [old, id] of Object.entries(RENAMED_ITEMS)) if (num(raw[old], max)) out[id] = Math.min(max, (out[id] || 0) + num(raw[old], max));
        return out;
    };
    const cleanGrant = (raw) => {
        if (!isObject(raw) || !isDay(raw.d)) return null;
        const out = { d: raw.d };
        // Strop jako burza (oddíl 34, verze 2: cena bez horního limitu, jen technická mez)
        const items = cleanCounts(raw.i, 9999);
        if (Object.keys(items).length) out.i = items;
        if (num(raw.f, 1000000)) out.f = num(raw.f, 1000000);
        if (raw.b === 1) out.b = 1;
        if (typeof raw.e === 'string' && ID.test(raw.e)) out.e = raw.e;
        return out;
    };
    const cleanBz = (raw) => {
        const out = {};
        if (isObject(raw)) for (const [key, value] of Object.entries(raw).slice(0, 5000)) { if (!/^[a-z0-9-]{8,64}$/.test(key)) continue; const g = cleanGrant(value); if (g && (g.f || g.i)) out[key] = { d: g.d, ...(g.f ? { f: g.f } : {}), ...(g.i ? { i: g.i } : {}) }; }
        return out;
    };
    const parse = (raw) => {
        const v = isObject(raw) ? raw : {};
        const state = emptyState(typeof v.me === 'string' && DEV.test(v.me) ? v.me : '');
        state.v = Math.max(1, Math.min(VERSION, num(v.v, 100) || 1));
        state.seed = typeof v.seed === 'string' && /^[a-z0-9]{4,24}$/.test(v.seed) ? v.seed : '';
        state.start = isDay(v.start) ? v.start : '';
        if (isObject(v.offer)) state.offer = { n: num(v.offer.n, 10), next: isDay(v.offer.next) ? v.offer.next : '' };
        if (isObject(v.c)) for (const [id, raw] of Object.entries(v.c)) { if (!ID.test(id)) continue; const c = cleanCreature(raw); if (c) state.c[id] = c; }
        if (isObject(v.x)) for (const [id, day] of Object.entries(v.x)) if (ID.test(id) && isDay(day)) { state.x[id] = day; delete state.c[id]; }
        if (isObject(v.g)) for (const [key, raw] of Object.entries(v.g)) { if (!GKEY.test(key)) continue; const grant = cleanGrant(raw); if (grant) state.g[key] = grant; }
        if (isObject(v.dev)) {
            for (const [id, raw] of Object.entries(v.dev).slice(0, MAX_DEVICES * 2)) {
                if (!DEV.test(id) || !isObject(raw)) continue;
                state.dev[id] = { f: num(raw.f), b: cleanCounts(raw.b), u: cleanCounts(raw.u) };
            }
        }
        if (isObject(v.sits)) for (const [from, raw] of Object.entries(v.sits)) if (isDay(from) && isObject(raw) && isDay(raw.to) && raw.to >= from) state.sits[from] = { to: raw.to, i: raw.i === 1 ? 1 : 0 };
        if (isObject(v.base)) state.base = { before: isDay(v.base.before) ? v.base.before : '', f: num(v.base.f), i: cleanCounts(v.base.i), better: isDay(v.base.better) ? v.base.better : '' };
        if (isObject(v.play) && isDay(v.play.d)) state.play = { d: v.play.d, n: num(v.play.n, 1000) };
        const al = cleanAlbum(v.al);
        if (Object.keys(al).length) state.al = al;
        // Oddíl 24: ka = album stylů karet (styl → den, kdy ho hráč poprvé měl); zůstane, i když tvor odejde
        const ka = Cards.cleanAlbum(v.ka);
        if (Object.keys(ka).length) state.ka = ka;
        // Výzdoba (oddíl 22): místo|pozice → ozdoba, dzAt = kdy hráč výzdobu naposledy změnil (sloučení: novější vyhrává)
        const dz = cleanDecor(v.dz);
        if (Object.keys(dz).length) state.dz = dz;
        if (num(v.dzAt, 1e13)) state.dzAt = num(v.dzAt, 1e13);
        // Oddíl 23: záznam her po dnech (act), parťák a strážce (pt, gd s časem a dnem volby), dnešní nápovědy parťáka (np),
        // hráčova témata a hraní (pf) a den posledního dárku strážce (tl)
        const act = cleanAct(v.act);
        if (Object.keys(act).length) state.act = act;
        for (const role of ['pt', 'gd']) {
            if (typeof v[role] === 'string' && ROLE_ID.test(v[role])) state[role] = v[role];
            if (num(v[`${role}At`], 1e13)) state[`${role}At`] = num(v[`${role}At`], 1e13);
            if (isDay(v[`${role}d`])) state[`${role}d`] = v[`${role}d`];
        }
        if (isObject(v.np) && isDay(v.np.d)) {
            const u = {};
            if (isObject(v.np.u)) for (const id of TOPIC_IDS) if (num(v.np.u[id], 9)) u[id] = num(v.np.u[id], 9);
            state.np = { d: v.np.d, u };
        }
        const pf = cleanProfile(v.pf);
        if (pf) state.pf = pf;
        if (isDay(v.tl)) state.tl = v.tl;
        // Oddíl 25: postavené etapy hnízd (místo|etapa → den)
        const bd = cleanBuild(v.bd);
        if (Object.keys(bd).length) state.bd = bd;
        // Oddíl 32: balíčky karet (klíč odměny → den, karty, kdy a co hráč vybral)
        const bal = cleanPacks(v.bal);
        if (Object.keys(bal).length) state.bal = bal;
        // Oddíl 32: Sbírka karet (klíč balíčku#pořadí → druh, styl, forma, den)
        const sb = cleanCollection(v.sb);
        if (Object.keys(sb).length) state.sb = sb;
        // Oddíl 33b: karty ze Sbírky karet v úschově výměny nebo vyměněné (klíč nabídky → { r klíč karty, d den, b vrátila se, a dal ji
        // hráč při přijetí })
        const kx = cleanKx(v.kx);
        if (Object.keys(kx).length) state.kx = kx;
        // Oddíl 24: luxusní karta za milník Alba stylů (klíč → den udělení, n ohlášená, u den použití, id tvora, s styl)
        const lx = cleanLux(v.lx);
        if (Object.keys(lx).length) state.lx = lx;
        // Oddíl 34: platby za koupě na burze (id nabídky → { d, f, i }); balance je odečte
        const bz = cleanBz(v.bz);
        if (Object.keys(bz).length) state.bz = bz;
        // Oddíl 36: vyrovnání zásoby po souběžném prodeji či spotřebě téhož kusu na dvou zařízeních
        const sf = cleanCounts(v.sf);
        if (Object.keys(sf).length) state.sf = sf;
        // Oddíl 34 (verze 2): karty ze Sbírky karet na burze (klíč karty → { k klíč nabídky, d, z návrat, p prodej }) a blokované
        // příhozy v dražbách (snímek ze serveru)
        const sbb = cleanSbb(v.sbb);
        if (Object.keys(sbb).length) state.sbb = sbb;
        const bh = cleanHolds(v.bh);
        if (bh && (Object.keys(bh.m).length || bh.t)) state.bh = bh;
        // Oddíl 35: pořadí karet v albech a vlastní alba
        const ab = cleanAlbums(v.ab);
        if (Object.keys(ab).length) state.ab = ab;
        noteFates(state);
        return state;
    };
    // Do účtu bez místních polí (id zařízení, dnešní počítadlo tréninku)
    const forAccount = (state) => { const out = clone(parse(state)); delete out.me; delete out.play; return out; };
    const isEmpty = (state) => !Object.keys(state.c).length && !state.offer.n && !Object.keys(state.g).length;

    // --- Čas: dny hlídání se nepočítají ---
    const sitList = (state) => Object.entries(state.sits).map(([from, sit]) => [from, sit.to]);
    const inSit = (state, day) => sitList(state).some(([from, to]) => from <= day && day <= to);
    const effDays = (state, from, to) => {
        if (!isDay(from) || !isDay(to) || to <= from) return 0;
        const sits = sitList(state).map(([a, b]) => [dayNum(a), dayNum(b)]);
        const start = dayNum(from);
        const end = Math.min(dayNum(to), start + 4000);
        let count = 0;
        for (let d = start + 1; d <= end; d++) if (!sits.some(([a, b]) => a <= d && d <= b)) count++;
        return count;
    };
    // Den, kdy od „from“ uplyne n dnů mimo hlídání
    const addEff = (state, from, n) => {
        const sits = sitList(state).map(([a, b]) => [dayNum(a), dayNum(b)]);
        let d = dayNum(from);
        let left = n;
        for (let guard = 0; left > 0 && guard < 5000; guard++) { d++; if (!sits.some(([a, b]) => a <= d && d <= b)) left--; }
        return dayKey(d);
    };
    const activeSit = (state, today) => {
        const found = sitList(state).find(([from, to]) => from <= today && today <= to);
        return found ? { from: found[0], to: found[1], item: state.sits[found[0]].i === 1 } : null;
    };

    // --- Sovička: růst, fáze, potřeby, nemoci ---
    // gn = dny růstu bez seznamu dnů (dospělá v lese, nebo nastavené ve vývojářském režimu); dny péče a urychlovače se přičítají
    const growth = (c) => c.gn + c.grown.length + c.boost.length;
    const phaseOf = (c) => {
        if (!c.hatched) return 0;
        const g = growth(c);
        const grow = growOf(c.sp);
        let phase = 1;
        for (let i = 1; i < grow.length; i++) if (g >= grow[i]) phase = i;
        return phase;
    };
    const hatchReady = (c) => !c.hatched && growth(c) >= growOf(c.sp)[1];
    const isAdult = (c) => Boolean(c && c.hatched) && phaseOf(c) >= 5;
    // Velikost podle věku: od měřítka fáze plynule k další (dospělá 1)
    const scaleOf = (c) => {
        const phase = phaseOf(c);
        if (phase === 0 || phase === 5) return SCALES[phase];
        const g = growth(c);
        const grow = growOf(c.sp);
        const part = Math.min(1, (g - grow[phase]) / (grow[phase + 1] - grow[phase]));
        return Math.round((SCALES[phase] + (SCALES[phase + 1] - SCALES[phase]) * part) * 100) / 100;
    };
    const phaseInfo = (c) => {
        const phase = phaseOf(c);
        const g = growth(c);
        const names = phaseNames(c.sp);
        const grow = growOf(c.sp);
        if (phase === 0) {
            const left = Math.max(0, grow[1] - g);
            return { phase, name: names[0], left, pct: Math.min(100, Math.round(g / grow[1] * 100)), next: names[1], scale: 1 };
        }
        if (phase === 5) return { phase, name: names[5], left: 0, pct: 100, next: '', scale: 1 };
        const span = grow[phase + 1] - grow[phase];
        return { phase, name: names[phase], left: grow[phase + 1] - g, pct: Math.round((g - grow[phase]) / span * 100), next: names[phase + 1], scale: scaleOf(c) };
    };
    // Péči potřebuje tvor v hnízdě, v krmítku a mladý tvor, který čeká u babičky sovy (po návratu do hnízda)
    const inHome = (c) => Boolean(c) && HOMES.includes(c.w);
    const needsOf = (c) => (!inHome(c) && c.w !== 'wait' ? [] : !c.hatched ? ['teplo'] : phaseOf(c) >= 5 ? [] : OWL_NEEDS);
    // Holátko bez odpočinku (tepla v hnízdě) a vejce bez tepla dostanou rýmu, jinak nemoc podle potřeby
    const illFor = (c, need) => (need === 'teplo' || (need === 'odpocinek' && phaseOf(c) === 1) ? 'ryma' : ILL_IDS.find(id => ILLS[id].need === need));
    const startOf = (c) => maxDay(c.got, c.hatched);
    // (potřeby navíc z oddílu 22 se do péče nepočítají: pravidla zanedbání a odletu se nemění)
    const lastCare = (c) => maxDay(startOf(c), ...Object.entries(c.done).filter(([need]) => has(NEEDS, need)).map(([, day]) => day));
    const needDays = (state, c, need, today) => effDays(state, maxDay(c.done[need], startOf(c)), today);
    const needView = (state, c, today) => needsOf(c).map(need => {
        const days = needDays(state, c, need, today);
        return { id: need, ...NEEDS[need], ...(need === 'voda' ? WATER_NEED(c.sp) : {}), days, level: Math.max(0, 100 - 25 * days), today: c.done[need] === today };
    });
    const dirtFrom = (c) => maxDay(PARASITE_FROM, c.done.uklid, c.hatched, c.cured.paraziti);
    // Kolik dní se hnízdo neuklidilo (pro paraziti a silnou vrstvu nepořádku); 0 před PARASITE_FROM
    const dirtDays = (state, c, today) => (c && c.hatched && today > PARASITE_FROM ? effDays(state, dirtFrom(c), today) : 0);
    // Úroveň nepořádku 1–4 (když úklid čeká, aspoň 1); dirty = hodně (od DIRTY_AFTER dní)
    const messInfo = (state, c, today) => {
        const days = dirtDays(state, c, today);
        return { dirty: days >= DIRTY_AFTER, mess: Math.max(1, MESS_LEVELS.filter(n => days >= n).length) };
    };
    const sickList = (c) => ILL_IDS.filter(id => c.sick[id] && c.sick[id] > (c.cured[id] || '')).map(id => ({ id, ...ILLS[id], since: c.sick[id] }));
    const neglect = (state, c, today) => effDays(state, lastCare(c), today);
    // Rod tvora pro texty: sovy (bez g) a slepice ženský, ostatní super vzácní tvorové mužský
    const isMasc = (c) => Boolean(c && SPECIES[c.sp] && SPECIES[c.sp].g === 'm');
    const personality = (c, id) => {
        if (phaseOf(c) < PERSONALITY_FROM) return null;
        const p = PERSONALITIES[hash(`${id}|povaha`) % PERSONALITIES.length];
        return isMasc(c) ? { id: p.id, name: p.nameM, text: p.textM } : { id: p.id, name: p.name, text: p.text };
    };
    // Kdo je v hnízdě (place 'nest'), nebo ve Vánočním krmítku ('krmitko'); v každém nejvýš jeden (resolveNest)
    const homeId = (state, place = 'nest') => Object.keys(state.c).find(id => state.c[id].w === place) || '';
    const nestId = (state) => homeId(state, 'nest');
    const krmitkoId = (state) => homeId(state, 'krmitko');
    const checklist = (state, c, today) => {
        const needs = needView(state, c, today);
        return { total: needs.length, done: needs.filter(need => need.today).length, needs };
    };
    // Výraz sovičky: nemoc nebo zanedbání smutné, hladová velké oči, hotovo šťastné (ve dne spí)
    const mood = (state, c, today) => {
        if (!c) return { id: 'none', text: '' };
        if (!c.hatched) {
            const left = neglect(state, c, today);
            if (sickList(c).length) return { id: 'sick', expr: 'base', text: 'Vejce má rýmu' };
            if (left >= 3) return { id: 'cold', expr: 'base', text: 'Vejce chladne' };
            return { id: 'ok', expr: 'base', text: hatchReady(c) ? 'Už se líhne!' : 'Vejce je v teple' };
        }
        // Texty podle rodu tvora (sovy a slepice ženský, ostatní tvorové mužský)
        const f = (fem, masc) => (SPECIES[c.sp] && SPECIES[c.sp].g === 'm' ? masc : fem);
        if (phaseOf(c) >= 5) return { id: 'adult', expr: 'base', text: f('Je spokojená', 'Je spokojený') };
        const sick = sickList(c);
        if (sick.length) return { id: 'sick', expr: 'smutne', text: `${f('Nemocná', 'Nemocný')}: ${sick[0].name}` };
        const left = neglect(state, c, today);
        if (left >= 8) return { id: 'weak', expr: 'smutne', text: f('Je velmi slabá', 'Je velmi slabý') };
        if (left >= 3) return { id: 'sad', expr: 'smutne', text: f('Je smutná', 'Je smutný') };
        const list = checklist(state, c, today);
        if (list.total && list.done === list.total) return { id: 'happy', expr: 'stastne', text: f('Je spokojená', 'Je spokojený') };
        const hungry = list.needs.find(need => need.id === 'hlad' && !need.today);
        if (hungry && hungry.days >= 1) return { id: 'hungry', expr: 'velke', text: 'Má hlad' };
        return { id: 'ok', expr: 'base', text: 'Čeká na péči' };
    };
    // Varování podle dnů bez péče (oddíl 5 návrhu): null = vše v pořádku
    const warning = (state, c, today) => {
        if (!c || !inHome(c) || phaseOf(c) >= 5) return null;
        const left = neglect(state, c, today);
        const egg = !c.hatched;
        // Sovička, nebo super vzácný tvor jménem druhu (hýlek, dráček…) a v jeho rodu
        const sp = isCreatureSp(c.sp) ? SPECIES[c.sp] : null;
        const who = sp ? sp.say || sp.short.toLowerCase() : 'sovička';
        const Who = who.charAt(0).toUpperCase() + who.slice(1);
        const f = (fem, masc) => (sp && sp.g === 'm' ? masc : fem);
        if (left >= 8) return { level: 3, text: egg ? 'Poslední varování: vejce skoro vychladlo. Zahřej ho, ať se vylíhne.' : `Poslední varování: ${who} je velmi ${f('slabá', 'slabý')} a sedí ${f('schoulená', 'schoulený')}. Postarej se o ${f('ni', 'něj')}, ať neodletí.` };
        if (left >= 5) return { level: 2, text: egg ? 'Vejce dlouho nikdo nezahřál.' : `${Who} je dlouho bez péče.` };
        if (left >= 3) return { level: 1, text: egg ? 'Vejce chladne a líhnutí stojí.' : `${Who} je ${f('smutná', 'smutný')} a neroste.` };
        return null;
    };

    // --- Zůstatky ---
    // Zásoba bez blokovaných příhozů, bez ořezání na nulu: { feathers, items } (items i se zápornými počty). state.sf = vyrovnání
    // zásoby (oddíl 36): když tentýž poslední kus prodají nebo spotřebují dvě zařízení naráz, po sloučení by počet klesl pod nulu
    // a dluh by sežral další odměny; sloučení ho proto vyrovná (settleStock), už vyplacená peříčka zůstanou.
    const stockOf = (state) => {
        const items = { ...state.base.i };
        let feathers = state.base.f;
        for (const grant of Object.values(state.g)) {
            feathers += grant.f || 0;
            for (const [id, n] of Object.entries(grant.i || {})) items[id] = (items[id] || 0) + n;
        }
        for (const dev of Object.values(state.dev)) {
            feathers -= dev.f;
            for (const [id, n] of Object.entries(dev.b)) items[id] = (items[id] || 0) + n;
            for (const [id, n] of Object.entries(dev.u)) items[id] = (items[id] || 0) - n;
        }
        // Postavené etapy hnízd (oddíl 25) spotřebovaly materiál: počítá se z etap, ne po zařízeních, takže stejná etapa postavená
        // na dvou zařízeních se po sloučení nezaplatí dvakrát
        for (const key of Object.keys(state.bd || {})) for (const [id, n] of Object.entries(stageNeed(key))) items[id] = (items[id] || 0) - n;
        // Oddíl 34: zaplacené koupě na burze (jedna platba pod id nabídky, i po sloučení zařízení) a blokované příhozy v dražbách,
        // ve kterých hráč vede (dokud se z nich nestane platba)
        for (const pay of Object.values(state.bz || {})) {
            feathers -= pay.f || 0;
            for (const [id, n] of Object.entries(pay.i || {})) items[id] = (items[id] || 0) - n;
        }
        for (const [id, n] of Object.entries(state.sf || {})) items[id] = (items[id] || 0) + n;
        return { feathers, items };
    };
    // Vyrovnání zásoby po sloučení: co by bylo pod nulou, se doplní do state.sf (sloučení bere u každé věci větší vyrovnání, takže
    // dvě zařízení, která vyrovnala tentýž dluh, ho po dalším sloučení nevyrovnají dvakrát)
    const settleStock = (state) => {
        const { items } = stockOf(state);
        for (const [id, n] of Object.entries(items)) {
            if (n >= 0 || !has(ITEMS, id)) continue;
            state.sf = { ...(state.sf || {}), [id]: ((state.sf || {})[id] || 0) - n };
        }
        return state;
    };
    const balance = (state) => {
        const stock = stockOf(state);
        const items = stock.items;
        let feathers = stock.feathers;
        for (const [mid, hold] of Object.entries((state.bh && state.bh.m) || {})) {
            if (state.bz && has(state.bz, mid)) continue;
            feathers -= hold.f || 0;
            for (const [id, n] of Object.entries(hold.i || {})) items[id] = (items[id] || 0) - n;
        }
        for (const id of Object.keys(items)) if (items[id] <= 0) delete items[id];
        return { feathers: Math.max(0, feathers), items };
    };
    const commonCount = (items) => Object.entries(items).filter(([id]) => ITEMS[id].tier === 'basic').reduce((sum, [, n]) => sum + n, 0);
    const ensureDevice = (state) => {
        if (!state.me) state.me = makeId('d').replace(/[^a-z0-9]/g, '').slice(0, 20);
        if (!state.dev[state.me]) state.dev[state.me] = { f: 0, b: {}, u: {} };
        return state.dev[state.me];
    };
    const ensureSeed = (state) => { if (!state.seed) state.seed = makeId('s').replace(/[^a-z0-9]/g, '').slice(0, 16); return state.seed; };
    const useItem = (state, id) => { const dev = ensureDevice(state); dev.u[id] = (dev.u[id] || 0) + 1; };
    const spend = (state, feathers) => { const dev = ensureDevice(state); dev.f += feathers; };
    // Zapíše odměnu pod klíčem (jen jednou); běžné předměty nad stropem se promění v peříčka
    const grant = (state, key, day, content) => {
        if (has(state.g, key) || (state.base.before && day < state.base.before)) return null;
        const out = { d: day };
        let feathers = content.f || 0;
        const items = {};
        let common = commonCount(balance(state).items);
        for (const [id, n] of Object.entries(content.i || {})) {
            for (let k = 0; k < n; k++) {
                if (ITEMS[id].tier === 'basic' && common >= COMMON_CAP) { feathers += 1; continue; }
                if (ITEMS[id].tier === 'basic') common++;
                items[id] = (items[id] || 0) + 1;
            }
        }
        if (Object.keys(items).length) out.i = items;
        if (feathers) out.f = feathers;
        if (content.b) out.b = 1;
        if (content.e) out.e = content.e;
        state.g[key] = out;
        trimGrants(state);
        return out;
    };
    // Nejstarší odměny (nad MAX_GRANTS, starší 150 dnů) se sečtou do base; sloučení bere base s pozdější hranicí
    const trimGrants = (state) => {
        const keys = Object.keys(state.g);
        if (keys.length <= MAX_GRANTS) return;
        const newest = keys.map(key => state.g[key].d).sort().pop();
        const before = addDays(newest, -150);
        for (const key of keys) {
            const g = state.g[key];
            if (g.d >= before) continue;
            state.base.f += g.f || 0;
            for (const [id, n] of Object.entries(g.i || {})) state.base.i[id] = (state.base.i[id] || 0) + n;
            if (g.b) state.base.better = maxDay(state.base.better, g.d);
            delete state.g[key];
        }
        state.base.before = maxDay(state.base.before, before);
    };
    const lastBetter = (state) => maxDay(state.base.better, state.start, ...Object.values(state.g).filter(g => g.b).map(g => g.d));

    // --- Vejce ---
    const eggSpec = (seed, key, tier) => {
        const shapes = Object.keys(EGG_SHAPES).filter(id => EGG_SHAPES[id].tier === tier);
        const colors = Object.keys(EGG_COLORS);
        return { s: shapes[Math.floor(rand(seed, `${key}|tvar`) * shapes.length)], c: colors[Math.floor(rand(seed, `${key}|barva`) * colors.length)] };
    };
    const newCreature = (eg, day, w, now) => ({ eg, sp: isSuperEgg(eg) ? EGG_SHAPES[eg.s].sp : '', got: day, hatched: '', st: w === 'sklad' ? day : '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w, at: now, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 });
    const addCreature = (state, id, creature) => { if (has(state.c, id) || has(state.x, id)) return false; state.c[id] = creature; return true; };
    const stored = (state) => Object.keys(state.c).filter(id => state.c[id].w === 'sklad').sort((a, b) => (state.c[a].st < state.c[b].st ? -1 : 1));
    const waiting = (state) => Object.keys(state.c).filter(id => state.c[id].w === 'wait');
    const eggTier = (c) => EGG_SHAPES[c.eg.s].tier;
    // Super vzácné vejce: tvor, kterého hráč ještě nemá (ani ve vzpomínkách), aby šla sbírka dokončit; když má všechny, kterýkoli.
    // Sváteční vejce se tu nevybírají (jsou jen ve svém období). Ze semínka a stavu, takže stejné na všech zařízeních.
    // Nejdřív los, jestli je vejce legendární (LEGEND_CHANCE), pak tvor z té skupiny.
    const superPick = (state, seed, key) => {
        const legend = rand(seed, `${key}|legenda`) < LEGEND_CHANCE;
        const list = SUPER_SHAPES.filter(id => !EGG_SHAPES[id].season && Boolean(EGG_SHAPES[id].legend) === legend);
        const had = new Set(Object.values(state.c).map(c => c.sp || (isSuperEgg(c.eg) ? EGG_SHAPES[c.eg.s].sp : '')));
        const missing = list.filter(id => !had.has(EGG_SHAPES[id].sp));
        const pool = missing.length ? missing : list;
        return pool[hash(`${seed}|${key}|tvor`) % pool.length];
    };
    // Super vzácné vejce do skladu (i nad limit, nikdy nevychladne); shape = konkrétní vejce (sváteční), jinak superPick
    const addSuperEgg = (state, seed, eggId, today, now, shape = '') => {
        const s = shape || superPick(state, seed, eggId);
        return addCreature(state, eggId, newCreature({ s, c: 'kremova' }, today, 'sklad', now)) ? eggId : '';
    };
    const eggName = (eg) => (isSuperEgg(eg) ? EGG_SHAPES[eg.s].name : `${EGG_COLORS[eg.c] || EGG_COLORS.kremova} ${EGG_TIERS[EGG_SHAPES[eg.s] ? EGG_SHAPES[eg.s].tier : 'bezne'].toLowerCase()}`);
    // Překvapení při líhnutí: z vzácného vejce s malou šancí super vzácný tvor, z běžného super vzácný nebo vzácný (sváteční ani legendární ne)
    const SURPRISE_SUPER = { vzacne: 0.003, bezne: 0.0005 };
    const SURPRISE_RARE = 0.003;
    const surpriseSuper = () => SUPER_SHAPES.filter(id => !EGG_SHAPES[id].season && !EGG_SHAPES[id].legend).map(id => EGG_SHAPES[id].sp).filter(sp => READY_IDS.includes(sp));
    const speciesFor = (seed, id, tier = 'bezne') => {
        const roll = rand(seed, `${id}|prekvapeni`);
        const supers = surpriseSuper();
        if (supers.length && roll < (SURPRISE_SUPER[tier] || 0)) return supers[hash(`${seed}|${id}|prekvapeni|druh`) % supers.length];
        if (tier === 'bezne' && roll < SURPRISE_SUPER.bezne + SURPRISE_RARE) tier = 'vzacne';
        const pool = READY_IDS.filter(sp => SPECIES[sp].tier === tier);
        const list = pool.length ? pool : READY_IDS;
        return list[hash(`${seed}|${id}|druh`) % list.length];
    };

    // --- Barvy tvorů (COLORS): váhy, ustálení v dospělosti, nádech dospívajícího, album ---
    // Barvy mají super vzácní tvorové a od 1. 12. 2026 i sovy (oddíl 27): sova jen Původní, své skutečné formy a Měsíční
    const isOwlSp = (sp) => OWL_IDS.includes(sp);
    const hasColors = (sp) => isSuperSp(sp) || isOwlSp(sp);
    const colorReady = (id, sp) => has(COLORS, id) && COLORS[id].ready !== false && (!COLORS[id].only || COLORS[id].only.includes(sp));
    const formsOf = (sp) => Object.keys(OWL_FORMS[sp] || {}).filter(id => id !== 'puvodni');
    const colorsFor = (sp) => (isPaintSp(sp) ? COLOR_IDS.filter(id => ['bezne', 'vzacne', 'trpytiva'].includes(COLORS[id].tier) && (!COLORS[id].owl || id === 'mesicni') && colorReady(id, sp))
        : isOwlSp(sp) ? ['puvodni', ...formsOf(sp), 'mesicni'] : hasColors(sp) ? COLOR_IDS.filter(id => !COLORS[id].owl && colorReady(id, sp)) : ['puvodni']);
    // Pamlsek, který barvu tvora opravdu postrčí: super tvorovi každý barevný, sově jen ten, který táhne k některé její formě
    const treatWorks = (itemId, sp) => {
        const item = ITEMS[itemId];
        if (!item || !item.tone || !hasColors(sp)) return false;
        if (!isOwlSp(sp) || isPaintSp(sp)) return true;
        const forms = Object.keys(OWL_FORMS[sp] || {});
        return Object.keys(item.tone).some(tone => (OWL_TONE[tone] || []).some(id => forms.includes(id)));
    };
    const treatsFor = (sp) => TREAT_IDS.filter(id => treatWorks(id, sp));
    // Co pamlsek udělá tvorovi (okno krmení, karta v Tržnici): barvu postrčí jen od mláděte po dospívajícího
    const treatNote = (c, itemId) => {
        const item = ITEMS[itemId];
        if (!c || !c.hatched || !hasColors(c.sp)) return 'Barevný pamlsek, téhle sově jen chutná.';
        if (!treatWorks(itemId, c.sp)) return isBirdSp(c.sp) ? `Tenhle ${SPECIES[c.sp].short.toLowerCase()} barevné formy nemá, pamlsek mu jen chutná.` : isOwlSp(c.sp) ? (formsOf(c.sp).length ? 'Barvu téhle sovy nepostrčí, jen jí chutná.' : 'Tahle sova barevné formy nemá, pamlsek jí jen chutná.') : 'Barevný pamlsek, teď jen chutná.';
        if (!TREAT_PHASES.includes(phaseOf(c))) return phaseOf(c) < 2 ? 'Barvu postrčí až mláděti. Teď jen chutná.' : 'Barva je ustálená, teď jen chutná.';
        if (!isOwlSp(c.sp)) return item.note;
        if (isPaintSp(c.sp)) return `${item.note.replace(/\.$/, '')}, pohádková barva jen ve hře.`;
        const forms = Object.keys(item.tone).flatMap(tone => OWL_TONE[tone] || []).filter(id => has(OWL_FORMS[c.sp], id));
        return `Barevný pamlsek: sově trochu postrčí ${forms.map(id => COLORS[id].name.toLowerCase().replace(/á$/, 'ou')).join(' a ')} formu.`;
    };
    // Fakt od Mudrlanta, když se pamlsek započítal: u sovy poctivě, že formu určují geny
    const treatFact = (itemId, sp) => (isPaintSp(sp) ? PAINT_TREAT_FACTS[sp] || PAINT_TREAT_FACT : isOwlSp(sp) ? OWL_TREAT_FACT : ITEMS[itemId] ? ITEMS[itemId].fact : '');
    const COMMON_COLORS = COLOR_IDS.filter(id => COLORS[id].tier === 'bezne');
    // Barva vejce, jak vypadá: super vejce podle obrázku (tone), běžné podle přebarvení
    const eggTone = (eg) => (isSuperEgg(eg) ? EGG_SHAPES[eg.s].tone || 'kremova' : eg.c);
    // Dny s barevným pamlskem po barvách (pamlsek se dvěma barvami dá každé polovinu)
    const treatDays = (c) => {
        const out = {};
        for (const item of Object.values(c.tr || {})) for (const [col, part] of Object.entries(ITEMS[item].tone)) out[col] = (out[col] || 0) + part;
        return out;
    };
    // Váhy běžných barev: každá 1, barva vejce +EGG_PULL, pamlsky podle počtu dnů. Sova: váhy forem podle skutečné četnosti
    // (OWL_FORMS, druh bez forem jen Původní), pamlsky přidají OWL_PULL · d / (d + TREAT_HALF); barva vejce sovu netáhne.
    const colorWeights = (c) => {
        const days = treatDays(c);
        if (isOwlSp(c.sp) && !isPaintSp(c.sp)) {
            return Object.entries(OWL_FORMS[c.sp] || { puvodni: 1 }).map(([id, w]) => {
                const d = Object.entries(OWL_TONE).reduce((sum, [tone, list]) => sum + (list.includes(id) ? days[tone] || 0 : 0), 0);
                return [id, w + (d ? OWL_PULL * d / (d + TREAT_HALF) : 0)];
            });
        }
        const lean = EGG_LEAN[eggTone(c.eg)] || 'puvodni';
        const natural = isPaintSp(c.sp) ? PAINT_NATURAL : 0;
        return COMMON_COLORS.map(id => [id, 1 + (id === 'puvodni' ? natural : 0) + (id === lean ? EGG_PULL : 0) + (days[id] ? TREAT_PULL * days[id] / (days[id] + TREAT_HALF) : 0)]);
    };
    // K jaké barvě se tvor kloní (nejvyšší váha; při shodě dřív v COLORS, původní první)
    const leanOf = (c) => colorWeights(c).reduce((best, item) => (item[1] > best[1] + 1e-9 ? item : best))[0];
    // Šance na vzácnou a třpytivou barvu (pamlsky je jen mírně zvednou)
    const colorChances = (c) => {
        if (isOwlSp(c.sp) && !isPaintSp(c.sp)) return { trpytiva: OWL_MOON, vzacne: 0 };
        const n = Object.keys(c.tr || {}).length;
        const base = isPaintSp(c.sp) ? PAINT_CHANCE : COLOR_CHANCE;
        return { trpytiva: base.trpytiva + Math.min(TREAT_SHINY, n * 0.001), vzacne: base.vzacne + Math.min(TREAT_RARE, n * 0.004) };
    };
    // Ustálená barva ze semínka hráče a tvora (stejná na všech zařízeních): třpytivá (a hotové vzory druhu), vzácná, nebo běžná podle vah
    const rollColor = (seed, id, c) => {
        if (!hasColors(c.sp)) return 'puvodni';
        const chance = colorChances(c);
        const r = rand(seed, `${id}|barva`);
        // Sova: Měsíční, jinak forma podle vah (skutečná četnost a pamlsky)
        if (isOwlSp(c.sp) && !isPaintSp(c.sp)) return r < chance.trpytiva ? 'mesicni' : pickWeighted(colorWeights(c), rand(seed, `${id}|barva|forma`));
        const ready = colorsFor(c.sp);
        const pick = (list, key) => list[Math.floor(rand(seed, `${id}|barva|${key}`) * list.length)];
        const shiny = ready.filter(col => COLORS[col].tier === 'trpytiva' || COLORS[col].tier === 'vzor');
        const rare = ready.filter(col => COLORS[col].tier === 'vzacne');
        if (r < chance.trpytiva && shiny.length) return pick(shiny, 'trpyt');
        if (r < chance.trpytiva + chance.vzacne && rare.length) return pick(rare, 'vzacna');
        return pickWeighted(colorWeights(c), rand(seed, `${id}|barva|bezna`));
    };
    // Oddíl 26: osud barvy rostoucího tvora (od mláděte po dospívajícího) = barva, kterou by dostal, kdyby dospěl teď (rollColor ze
    // semínka a id; pamlsky ho můžou ještě změnit). Počítá se při načtení a ustálení (noteFates) a pamatuje se jen v paměti (WeakMap
    // podle objektu tvora, neukládá se), takže lookOf a colorInfo stačí tvor sám. Tvor bez zapsaného osudu (jiná kopie stavu) se
    // chová jako dřív: nádech běžné barvy, ke které se kloní.
    const FATES = new WeakMap();
    const fateOf = (c) => (c && typeof c === 'object' && FATES.has(c) ? FATES.get(c) : '');
    const noteFates = (state) => {
        if (!state || !isObject(state.c) || !state.seed) return state;
        for (const [id, c] of Object.entries(state.c)) if (c && c.hatched && hasColors(c.sp)) FATES.set(c, c.col || rollColor(state.seed, id, c));
        return state;
    };
    // Barva, jak tvor vypadá: dospělý ustálenou (dospělý bez ní původní); mladší od mláděte nádech (síla podle fáze dělají obrázky,
    // scripts/hnizdo-barvy.py): míří-li ke vzácné barvě, její jemný nádech, jinak běžná barva, ke které se kloní. Holátko původní.
    // phase = jiná fáze než teď (vzhled před proměnou, oddíl 26)
    const colorOf = (c, phase = null) => {
        if (!c || !c.hatched || !hasColors(c.sp)) return 'puvodni';
        const p = phase === null ? phaseOf(c) : phase;
        if (p >= 5) return c.col || (phase === null ? 'puvodni' : fateOf(c) || leanOf(c));
        if (p < 2) return 'puvodni';
        const fate = fateOf(c);
        // Sova (oddíl 27): nádech formy, ke které míří (osud); k Měsíční jen zajiskření, bez zapsaného osudu původní
        if (isOwlSp(c.sp) && !isPaintSp(c.sp)) return fate && COLORS[fate].tier === 'forma' ? fate : 'puvodni';
        return fate && COLORS[fate] && COLORS[fate].tier === 'vzacne' ? fate : leanOf(c);
    };
    // Míří tvor k třpytivé barvě či vzoru? (jen mladší od mláděte: občas tajemně zajiskří, nic víc neprozradí)
    const omenOf = (c, phase = null) => {
        const fate = fateOf(c);
        const p = phase === null ? (c && c.hatched ? phaseOf(c) : 0) : phase;
        return Boolean(fate) && p >= 2 && p <= 4 && ['trpytiva', 'vzor'].includes(COLORS[fate].tier);
    };
    // Vzhled pro obrázky: druh, nebo druh~barva (owlArt, wingArt, maskArt); u mladšího jde o nádech (obrázky fází 2–4). Třetí část
    // ~jiskra = tajemné zajiskření (omenOf; obrázky ho ignorují, nest-album.js sparkle ho nakreslí)
    const lookOf = (c, phase = null) => {
        const sp = (c && c.sp) || 'sycek';
        const col = colorOf(c, phase);
        if (omenOf(c, phase)) return `${sp}~${col}~jiskra`;
        return col === 'puvodni' ? sp : `${sp}~${col}`;
    };
    const parseLook = (look) => { const [sp, col, omen] = String(look).split('~'); return { sp, col: col && has(COLORS, col) ? col : '', omen: omen === 'jiskra' }; };
    // Co o barvě říct v info o tvorovi: { col, name, tier, text, lean } (text tajemně naznačí, kam to směřuje)
    const colorInfo = (c) => {
        if (!c || !c.hatched || !hasColors(c.sp)) return null;
        const phase = phaseOf(c);
        if (phase >= 5) {
            const col = c.col || 'puvodni';
            return { col, name: COLORS[col].name, tier: COLORS[col].tier, text: '', lean: '', fact: isOwlSp(c.sp) ? formFact(c.sp, col) : '' };
        }
        // Pták s pohádkovými barvami (oddíl 29): jako super tvor, jen poctivě, že skutečné formy nemá a barvy jsou pohádkové
        const paint = isPaintSp(c.sp) ? 'Ve skutečnosti barevné formy nemá, ve hře se ale může zbarvit do pohádkové barvy. ' : '';
        // Sova (oddíl 27): druh bez forem to řekne rovnou, jinak nádech formy, ke které míří; k Měsíční jen „Něco se v ní chystá.“
        if (isOwlSp(c.sp) && !paint) {
            const omen = omenOf(c) ? ` Něco se v ${isMasc(c) ? 'něm' : 'ní'} chystá.` : '';
            const look = colorOf(c);
            const kind = isBirdSp(c.sp) ? 'ptáka' : 'sovy';
            let text;
            if (!formsOf(c.sp).length) text = phase <= 1 ? `Tenhle druh ${kind} barevné formy nemá. Kdo ví, co přinese dospělost.` : `Tenhle druh ${kind} barevné formy nemá.`;
            else if (phase <= 1) text = 'Barevnou formu prozradí až dospělost. Od mláděte ji můžou trochu postrčit barevné pamlsky.';
            else if (look !== 'puvodni') text = `${phase < 4 ? 'Už má jemný nádech' : 'Pomalu se barví'} ${COLORS[look].lean}. Forma se ustálí v dospělosti.`;
            else text = 'Zatím drží svou původní barvu. Forma se ustálí v dospělosti.';
            return { col: '', name: '', tier: '', text: text + omen, lean: look !== 'puvodni' ? look : '', fact: '' };
        }
        const lean = leanOf(c);
        const treats = Object.keys(c.tr || {}).length;
        // Oddíl 26: nádech je vidět už od mláděte; míří-li ke vzácné barvě, text jen naznačí zvláštní nádech, k třpytivé či vzoru
        // přidá větu „Něco se v něm chystá.“ (nic přesně neprozradí)
        const fate = fateOf(c);
        const rare = phase >= 2 && fate && COLORS[fate] && COLORS[fate].tier === 'vzacne';
        const omen = omenOf(c) ? ` Něco se v ${isMasc(c) ? 'něm' : 'ní'} chystá.` : '';
        let text;
        if (phase <= 1) text = 'Barvu prozradí až dospělost. Od mláděte ji můžou postrčit barevné pamlsky.';
        else if (rare) text = phase < 4 ? 'Barva se teprve ukáže. Má zvláštní jemný nádech, kdo ví, co z něj bude.' : 'Barví se do zvláštního odstínu. Ustálí se v dospělosti.';
        else if (phase < 4) text = lean !== 'puvodni' ? `Barva se teprve ukáže. Už má jemný nádech, možná se zbarví ${COLORS[lean].lean}.` : 'Barva se teprve ukáže. Postrčit ji můžou barevné pamlsky.';
        else text = lean === 'puvodni' ? 'Zatím drží svou původní barvu. Kdo ví, třeba se v dospělosti zatřpytí…' : `Pomalu se barví ${COLORS[lean].lean}. Ustálí se v dospělosti, vzácná barva ale může všechno změnit.`;
        return { col: '', name: '', tier: '', text: paint + text + omen, lean: rare ? '' : lean, fact: '' };
    };
    // Oddíl 26: proměna do další fáze. Tvor, který od posledního pohledu hráče povyrostl (c.ps < fáze), se ve scéně promění
    // (nest-promena.js): { id, from, to, steps } (steps = fáze od viděné po dnešní, i když povyrostl o víc fází), jinak null.
    // markGrown zapíše, že hráč proměnu viděl (sloučení bere vyšší ps, takže se nezopakuje na jiném zařízení).
    const growStep = (state, id) => {
        const c = state && state.c && state.c[id];
        if (!c || !c.hatched || !c.ps) return null;
        const to = phaseOf(c);
        if (c.ps >= to) return null;
        return { id, from: c.ps, to, steps: Array.from({ length: to - c.ps + 1 }, (_, i) => c.ps + i) };
    };
    const markGrown = (input, id) => {
        const state = clone(input);
        const c = state.c[id];
        if (!c || !c.hatched) return fail(input, 'Tvor tu není.');
        c.ps = phaseOf(c);
        return { state, ok: true };
    };
    // Album: co hráč už měl (state.al a tvorové v c, i ve vzpomínkách). Druh se odhalí vylíhnutím, barva (u sov forma) dospělostí;
    // sovy z doby před formami (oddíl 27) mají v state.al druh|puvodni od vylíhnutí.
    // Vrací { list: [{ sp, seen, colors: [{ id, got }] }], have, total } (vzory bez obrázků se nepočítají ani neukazují).
    const albumKeys = (state) => {
        const out = { ...(state.al || {}) };
        const put = (key, day) => { if (isDay(day) && (!out[key] || day < out[key])) out[key] = day; };
        for (const c of Object.values(state.c)) {
            if (!c.hatched || !c.sp) continue;
            put(c.sp, c.hatched);
            if (!hasColors(c.sp)) put(`${c.sp}|puvodni`, c.hatched);
            else if (phaseOf(c) >= 5 || c.col) put(`${c.sp}|${c.col || 'puvodni'}`, c.adult || c.hatched);
        }
        return out;
    };
    const album = (state) => {
        const keys = albumKeys(state);
        const list = SPECIES_IDS.map(sp => ({ sp, seen: keys[sp] || '', colors: colorsFor(sp).map(id => ({ id, got: keys[`${sp}|${id}`] || '' })) }));
        const total = list.reduce((sum, item) => sum + item.colors.length, 0);
        const have = list.reduce((sum, item) => sum + item.colors.filter(col => col.got).length, 0);
        return { list, have, total };
    };
    // Zapíše album do stavu (settle), ať zůstane i po odchodu tvora
    const keepAlbum = (state) => {
        const keys = albumKeys(state);
        if (!Object.keys(keys).length) return;
        state.al = keys;
    };

    // --- Usazení stavu k dnešku: nemoci, dospělost, odlet, vychladlé vejce ve skladu ---
    // Vrací { state, events } (události ukáže nest-ui.js jako laskavé okno). Do hnízda se tu nikdy nic nepřidá.
    const settle = (input, today, now = Date.now()) => {
        const state = clone(input);
        const events = [];
        // Starší uložení (verze 1): vejce v hnízdě se dřív zahřívalo zdarma, teď potřebuje dečku, tak jednou 2 dečky (pevný klíč,
        // dvě zařízení je nedají dvakrát)
        if (state.v < 2) {
            const id = nestId(state);
            if (id && !state.c[id].hatched && !has(state.g, 'start|decky')) grant(state, 'mig2|decky', today, { i: { [WARM_ITEM]: WARM_START } });
        }
        // Verze 3: uspání dřív bylo zdarma, teď první uspání za den potřebuje lampičku nebo polštářek. Kdo má mladého tvora (v hnízdě,
        // v krmítku, u babičky), dostane jednou oboje (pevný klíč, dvě zařízení je nesečtou), ať ho změna pravidla nezaskočí a den
        // změny se nepočítá jako vynechané uspání.
        if (state.v < 3 && Object.values(state.c).some(c => c.hatched && !isAdult(c) && (inHome(c) || c.w === 'wait')) && grant(state, 'mig3|spanek', today, { i: SLEEP_START })) events.push({ kind: 'sleep-items' });
        // Verze 4: barvy tvorů. Super vzácný tvor, který dospěl dřív, zůstane, jak ho hráč zná (původní barva); mladší se zbarví v dospělosti.
        if (state.v < 4) for (const c of Object.values(state.c)) if (c.hatched && hasColors(c.sp) && !c.col && (c.adult || growth(c) >= growOf(c.sp)[5])) c.col = 'puvodni';
        // Verze 8 (oddíl 27): barevné formy sov. Sova, která už dospěla, zůstane, jak ji hráč zná (původní); mladší dostane formu v dospělosti.
        if (state.v < 8) for (const c of Object.values(state.c)) if (c.hatched && isOwlSp(c.sp) && !c.col && (c.adult || growth(c) >= growOf(c.sp)[5])) c.col = 'puvodni';
        // Verze 5 (oddíl 22): nic se nepřepočítává, nová pole jsou nepovinná a potřeby navíc nikdy nic nezhorší
        // Verze 6 (oddíl 23): tvorové vylíhnutí dřív dostanou schopnosti dopočítané z historie (settleSkills, migrateSkills)
        const migrate = state.v < 6;
        // Verze 6: miska s vodou je pátá povinná potřeba. Voda se nepočítá zpětně: dostane den poslední dosavadní péče, takže den
        // přechodu nikoho nepotrestá (žádná nemoc, smutek ani odlet navíc) a dosavadní růst platí dál
        if (migrate) for (const c of Object.values(state.c)) if (c.hatched) c.done.voda = maxDay(startOf(c), ...['hlad', 'cistota', 'nalada', 'odpocinek'].map(n => c.done[n]));
        if (state.v < VERSION) state.v = VERSION;
        // Jiskry za uplynulé dny péče se rozdělí dřív, než dospělost dny péče uzavře
        for (const [id, c] of Object.entries(state.c)) if (c.hatched) { ensureSkills(state, id, c, today, migrate); settleSparks(state, id, c, today); }
        // V zimě dá Mudrlant jednou šálu (nespotřebuje se), když je komu zima; pevný klíč, dvě zařízení ji nesečtou. Bez okna: šála
        // čeká v záložce Navíc s popiskem „Dárek od Mudrlanta“
        if (isWinter(today) && Object.values(state.c).some(winterNeed)) grant(state, 'zima|sala', today, { i: { sala: 1 } });
        for (const [id, c] of Object.entries(state.c)) {
            // Barva se ustálí, jakmile tvor dospěje (kdekoli, i po sloučení nebo ve vývojářském režimu); pak se už nemění
            // Sova, která dospěla dřív (má adult, i z jiného zařízení se starší verzí), si nechá svůj vzhled (oddíl 27)
            if (c.hatched && hasColors(c.sp) && !c.col && growth(c) >= growOf(c.sp)[5]) c.col = isOwlSp(c.sp) && c.adult ? 'puvodni' : rollColor(ensureSeed(state), id, c);
            if (c.w === 'sklad' && c.st && !isSuperEgg(c.eg) && !fromPack(c) && !c.dr && dayNum(today) - dayNum(c.st) >= STORE_DAYS) {
                grant(state, `chlad|${id}`, today, { f: STORE_COOL_FEATHERS });
                delete state.c[id];
                state.x[id] = today;
                events.push({ kind: 'stored-cooled', id, feathers: STORE_COOL_FEATHERS });
                continue;
            }
            if (!inHome(c)) continue;
            // Při hlídání a u vejce, které se už líhne (čeká jen na hráče), se nic nezhorší
            if (inSit(state, today) || hatchReady(c)) continue;
            // Nemoc: 5 dnů bez potřeby (od péče nebo posledního vyléčení)
            for (const need of needsOf(c)) {
                const kind = illFor(c, need);
                const from = maxDay(c.done[need], startOf(c), c.cured[kind]);
                const day = addEff(state, from, SICK_AFTER);
                if (day <= today && (c.sick[kind] || '') < day) { c.sick[kind] = day; events.push({ kind: 'sick', id, ill: kind }); }
            }
            // Paraziti: mladý vylíhnutý tvor v hnízdě, které se PARASITE_AFTER dní neuklidilo
            if (c.hatched && growth(c) < growOf(c.sp)[5]) {
                const day = addEff(state, dirtFrom(c), PARASITE_AFTER);
                if (day <= today && (c.sick.paraziti || '') < day) { c.sick.paraziti = day; events.push({ kind: 'sick', id, ill: 'paraziti' }); }
            }
            // Dospělá zůstane v hnízdě, dokud ji hráč nepošle do Sovího lesa; nic nepotřebuje a nikdy neodletí
            if (c.hatched && growth(c) >= growOf(c.sp)[5]) {
                if (!c.adult) {
                    c.adult = today; c.gn = growth(c); c.grown = []; c.boost = []; c.sick = {}; c.cured = {};
                    events.push({ kind: 'adult', id });
                }
                continue;
            }
            const left = neglect(state, c, today);
            if (left >= END_AFTER && !c.hatched && isSuperEgg(c.eg)) {
                // Super vzácné vejce nevychladne ani v hnízdě: Mudrlant ho uklidí do skladu (teplo, které už mělo, mu zůstane)
                c.w = 'sklad'; c.st = today; c.at = now;
                events.push({ kind: 'super-stored', id });
                continue;
            }
            if (left >= END_AFTER) {
                c.w = 'memory'; c.at = now; c.end = c.hatched ? 'flown' : 'cooled'; c.endCare = lastCare(c); c.endDay = addEff(state, c.endCare, END_AFTER);
                events.push({ kind: c.end, id });
                // Mudrlant dá nové běžné vejce do skladu (pevné id, ať ho dvě zařízení nedají dvakrát). Hnízdo zůstane prázdné, vejce do něj
                // vloží hráč. Plný sklad ho přijme i nad limit (limit brání jen nákupu a vzácnému vejci z her), nic se neztratí.
                const eggId = `${id}-n`.slice(-40);
                if (addCreature(state, eggId, newCreature(eggSpec(ensureSeed(state), eggId, 'bezne'), today, 'sklad', now))) events.push({ kind: 'new-egg', id: eggId, where: 'sklad' });
            }
        }
        resolveNest(state, today, now);
        keepAlbum(state);
        settleSkills(state, today, events, migrate);
        settleCards(state, today);
        // Oddíl 26: kam barva rostoucího super tvora míří (nádech, nápověda); semínko se založí hned, ať se osud nemění
        if (Object.values(state.c).some(c => c.hatched && hasColors(c.sp) && !c.col)) ensureSeed(state);
        noteFates(state);
        return { state, events };
    };
    // Nejvýš jedna sovička v hnízdě a jeden tvor ve Vánočním krmítku (po sloučení dvou zařízení): zůstane ten, kdo potřebuje péči a je
    // dál (dospělý ustoupí, nic nepotřebuje); vejce jde do skladu, mladý tvor čeká u babičky, dospělý do Sovího lesa. Kdo do místa
    // nepatří (v krmítku bydlí jen Vánoční tvor a ten jen tam), uhne stejně; běžná hra to nedovolí, jen poškozený či cizí stav.
    const moveAside = (c, today, now) => {
        c.at = now;
        if (!c.hatched) { c.w = 'sklad'; c.st = today; } else if (isAdult(c)) { c.w = 'forest'; c.adult = c.adult || today; } else c.w = 'wait';
    };
    const resolveNest = (state, today, now) => {
        for (const place of HOMES) {
            const here = () => Object.keys(state.c).filter(id => state.c[id].w === place);
            // (do nepostaveného hnízda nikdo nepatří: poškozený stav, nebo starší zařízení bez stavby)
            for (const id of here()) if (placeOf(state.c[id]) !== kindOf(place) || !siteBuilt(state, place)) moveAside(state.c[id], today, now);
            const ids = here();
            if (ids.length <= 1) continue;
            const rank = (c) => (isAdult(c) ? -1 : growth(c));
            ids.sort((a, b) => rank(state.c[b]) - rank(state.c[a]) || (lastCare(state.c[b]) > lastCare(state.c[a]) ? 1 : lastCare(state.c[b]) < lastCare(state.c[a]) ? -1 : a < b ? -1 : 1));
            for (const id of ids.slice(1)) moveAside(state.c[id], today, now);
        }
    };

    // --- Péče ---
    // Den se počítá do růstu, když je seznam hotový, sovička je zdravá a nehlídá babička
    const settleDay = (state, id, today) => {
        const c = state.c[id];
        const list = checklist(state, c, today);
        if (!list.total || list.done < list.total || sickList(c).length || c.grown.includes(today)) return false;
        if (!c.hatched && growth(c) >= growOf(c.sp)[1]) return false;
        autoPhaseCard(state, id, today);
        c.grown.push(today);
        grant(state, `k|${id}|${today}`, today, { f: 2 });
        return true;
    };
    const fail = (state, reason) => ({ state, ok: false, reason });
    // place: 'nest' (hnízdo), nebo 'krmitko' (Vánoční krmítko); péče, léky, urychlovače i líhnutí fungují v obou stejně
    const emptyText = (place) => (place === 'krmitko' ? 'Krmítko je prázdné.' : 'Hnízdo je prázdné.');
    const care = (input, today, need, itemId = null, now = Date.now(), place = 'nest') => {
        const state = clone(input);
        const id = homeId(state, place);
        const c = id ? state.c[id] : null;
        if (!c) return fail(input, emptyText(place));
        if (inSit(state, today)) return fail(input, 'Teď hlídá babička sova.');
        if (!needsOf(c).includes(need)) return fail(input, 'Tohle teď nepotřebuje.');
        if (c.done[need] === today) {
            if (!REPEAT_NEEDS.includes(need)) return fail(input, 'Na dnes už hotovo.');
            // Znovu ještě ten den (pohrát si, uspat): jen pro radost, předmět se nespotřebuje a nic se nepřičte (stav beze změny)
            if (itemId && (!ITEMS[itemId] || ITEMS[itemId].need !== need)) return fail(input, 'Tenhle předmět se sem nehodí.');
            if (itemId && !(balance(state).items[itemId] > 0)) return fail(input, 'Tenhle předmět nemáš.');
            // (do dne se hraní a uspání pro radost zapíše zvlášť: nest-ui.js zavolá note 'znovu' / 'spanek', stav péče se tu nemění)
            return { state: input, ok: true, repeat: true, grew: false, events: [] };
        }
        if (itemId) {
            if (!ITEMS[itemId] || ITEMS[itemId].need !== need) return fail(input, 'Tenhle předmět se sem nehodí.');
            if (!fitsSpecies(itemId, c.sp)) return fail(input, onlyText(itemId));
            if (!(balance(state).items[itemId] > 0)) return fail(input, 'Tenhle předmět nemáš.');
            useItem(state, itemId);
        } else if (!FREE_NEEDS.includes(need)) return fail(input, need === 'teplo' ? 'Vejce zahřeje pletená dečka.' : need === 'odpocinek' ? 'Na uspání potřebuješ lampičku nebo polštářek.' : 'Potřebuješ předmět.');
        // Den péče (oddíl 23): první péče dne se počítá do Pouta
        const firstCare = !Object.entries(c.done).some(([n, day]) => has(NEEDS, n) && day === today);
        c.done[need] = today;
        // Barevný pamlsek: den se počítá do barvy jen super vzácnému tvorovi od mláděte po dospívajícího, nejvýš jeden za den
        const treat = Boolean(itemId && treatWorks(itemId, c.sp) && TREAT_PHASES.includes(phaseOf(c)) && !(c.tr && c.tr[today]));
        if (treat) c.tr = { ...(c.tr || {}), [today]: itemId };
        // Oblíbená věc druhu (FAVS, oddíl 22): peříčko navíc a radost; poprvé se objeví (c.fv), pak ji karta ukáže se srdíčkem
        const fav = Boolean(itemId) && favOf(c.sp, need) === itemId;
        const found = fav && !(c.fv && c.fv[need]);
        if (found) c.fv = { ...(c.fv || {}), [need]: today };
        grant(state, `p|${id}|${today}|${need}`, today, { f: 1 + (itemId ? 1 + (ITEMS[itemId].bonus || 0) : 0) + (fav ? FAV_BONUS : 0) });
        if (firstCare) addAct(state, today, 'p', ACT_POINTS.pece[1]);
        if (fav && need === 'hlad') addAct(state, today, 'p', ACT_POINTS.jidlo[1]);
        if (fav && need === 'nalada') addAct(state, today, 'h', ACT_POINTS.hracka[1]);
        const grew = settleDay(state, id, today);
        // Celý dnešní seznam hotový: jednou denně kus materiálu na stavbu (oddíl 25)
        const list = checklist(state, c, today);
        const mats = list.total && list.done === list.total ? careMats(state, today) : null;
        const after = settle(state, today, now);
        return { state: after.state, ok: true, grew, events: after.events, treat, fav, found, mats };
    };
    const cure = (input, today, itemId, now = Date.now(), place = 'nest') => {
        const state = clone(input);
        const id = homeId(state, place);
        const c = id ? state.c[id] : null;
        const item = ITEMS[itemId];
        if (!c || !item || !item.cure) return fail(input, 'Tohle není lék.');
        const sick = sickList(c);
        const targets = item.cure === '*' ? sick : sick.filter(ill => ill.id === item.cure);
        if (!targets.length) return fail(input, 'Tenhle lék teď nepotřebuje.');
        if (!(balance(state).items[itemId] > 0)) return fail(input, 'Tenhle lék nemáš.');
        useItem(state, itemId);
        for (const ill of targets) c.cured[ill.id] = maxDay(today, c.sick[ill.id]);
        addAct(state, today, 'p', ACT_POINTS.lek[1]);
        settleDay(state, id, today);
        return { state: settle(state, today, now).state, ok: true, cured: targets.map(ill => ill.id) };
    };
    const boost = (input, today, itemId, now = Date.now(), place = 'nest') => {
        const state = clone(input);
        const id = homeId(state, place);
        const c = id ? state.c[id] : null;
        const item = ITEMS[itemId];
        if (!c || !item || !item.boost) return fail(input, 'Tohle není urychlovač.');
        if (item.boost === 'egg' ? c.hatched || hatchReady(c) : !c.hatched || phaseOf(c) >= 5) return fail(input, item.boost === 'egg' ? 'Teplý kámen pomůže jen vejci.' : isCreatureSp(c.sp) ? 'Tohle pomůže jen vylíhnutému mláděti.' : 'Tohle pomůže jen vylíhnuté sovičce.');
        if (c.boost.includes(today)) return fail(input, isMasc(c) ? 'Dnes už dostal jeden urychlovač.' : 'Dnes už dostala jeden urychlovač.');
        if (sickList(c).length) return fail(input, isMasc(c) ? 'Nejdřív ho vyléč.' : 'Nejdřív ji vyléč.');
        if (!(balance(state).items[itemId] > 0)) return fail(input, 'Tenhle předmět nemáš.');
        useItem(state, itemId);
        autoPhaseCard(state, id, today);
        c.boost.push(today);
        const after = settle(state, today, now);
        return { state: after.state, ok: true, events: after.events };
    };
    const hatch = (input, today, name, now = Date.now(), place = 'nest') => {
        const state = clone(input);
        const id = homeId(state, place);
        const c = id ? state.c[id] : null;
        if (!c || !hatchReady(c)) return fail(input, 'Vejce se ještě nelíhne.');
        c.hatched = today;
        c.sp = c.sp || (isSuperEgg(c.eg) ? EGG_SHAPES[c.eg.s].sp : speciesFor(ensureSeed(state), id, eggTier(c)));
        c.name = cleanName(name) || NAMES[hash(id) % NAMES.length];
        c.nameAt = now;
        // Líhnutí má vlastní animaci: holátko hráč právě vidí (oddíl 26)
        c.ps = 1;
        // Holátko začíná s potřebami ze včerejška (dnes čeká celý seznam, nic není nízko)
        for (const need of OWL_NEEDS) c.done[need] = addDays(today, -1);
        // K vylíhnutí Mudrlant přidá lampičku a polštářek na první uspání (pevný klíč podle tvora, dvě zařízení je nesečtou)
        const gift = grant(state, `spanek|${id}`, today, { i: SLEEP_START });
        // Schopnosti (oddíl 23): 4 vlastnosti po pírku, jiskry ode dneška, znamení dne vylíhnutí a sériové číslo
        ensureSkills(state, id, c, today, false);
        return { state, ok: true, id, sleep: Boolean(gift), sign: signOf(c) };
    };
    const rename = (input, id, name, now = Date.now()) => {
        const state = clone(input);
        const c = state.c[id];
        const clean = cleanName(name);
        if (!c || !c.hatched || !clean) return fail(input, 'Jméno nejde uložit.');
        c.name = clean;
        c.nameAt = now;
        return { state, ok: true };
    };
    const pet = (input, id, today) => {
        const state = clone(input);
        const c = state.c[id];
        if (!c || !c.hatched) return fail(input, '');
        // První pomazlení dne se počítá do Pouta (oddíl 23)
        if (c.pet !== today) addAct(state, today, 'p', ACT_POINTS.mazleni[1]);
        c.pet = today;
        return { state, ok: true };
    };

    // --- Reakce na pohlazení (nest-ui.js, v hnízdě i v Sovím lese) ---
    // Klepnutí do PET_DECAY ms od předchozího na tutéž sovu navýší počítadlo, jinak se začíná znovu od 1. Reakce se stupňuje:
    // 1 srdíčka (vždy, i u zvídavé); 2–3 radost (větší shluk srdíček, šťastné oči, zavrtění, občas protřepání křídel); 4–7 rozjařená (noty, piruetka,
    // „Hú!“ s načepýřením – jiný tvor vlastní hláška z PET_CALLS, sp = druh –, protřepání křídel, tanec); od PET_GRUMPY klepnutí za sebou otrávená (spirálky v očích, „Hmpf!“, na chvíli
    // otočí hlavu). Dlouhé podržení = spokojeně přivře oči (vrnící srdíčka, i ve spánku), spící sova jen pootevře jedno oko a zabručí.
    // Vzácně (PET_SURPRISE, od druhého klepnutí) překvapení: upustí pírko, kýchne, zatancuje. Povaha (od fáze PERSONALITY_FROM) mění váhy: zvídavá se víc rozhlíží,
    // veselá víc tančí, hravá víc točí piruetky, statečná se víc čepýří, klidná a mazlivá snesou víc klepnutí. Opakování stejné reakce
    // hned po sobě se vyhýbá. rnd = náhoda 0–1 (testy podstrčí řadu čísel). Vrací { id, tier (0 zvláštní, 1–4 stupeň), bubble }.
    const PET_DECAY = 1500;
    const PET_GRUMPY = 8;
    const PET_SURPRISE = 0.06;
    const PET_REACTIONS = ['srdicka', 'radost', 'rozhled', 'noty', 'piruet', 'hu', 'kridla', 'tanec', 'otravena', 'mazleni', 'rozespala', 'pirko', 'kychnuti'];
    const PET_POOLS = {
        2: { radost: 4, kridla: 1.2, rozhled: 0.6 },
        3: { noty: 2, piruet: 2, hu: 2, kridla: 2.2, tanec: 1, rozhled: 0.6 },
        surprise: { pirko: 1, kychnuti: 1, tanec: 1 }
    };
    const PET_BIAS = {
        zvidava: { rozhled: 3 }, vesela: { tanec: 3, noty: 1 }, hrava: { piruet: 2, tanec: 1 }, statecna: { kridla: 2, hu: 1 },
        klidna: { radost: 2, piruet: -1.5 }, mazliva: { radost: 2 }, mlsna: { hu: 1 }, ospala: { radost: 1, piruet: -1 }
    };
    const PET_GRUMPY_EXTRA = { mazliva: 3, klidna: 2 };
    // Zvolání při rozjaření (reakce „hu“): sovy houkají, ostatní tvorové mají vlastní krátké hlášky (žádný tvor kromě sov nehouká)
    const PET_CALLS = {
        sova: ['Hú!', 'Hú-hú!'],
        dracek: ['Fff!', 'Pfff, jiskra!', 'Grrr!', 'Uf, to hřeje!'],
        fenix: ['Fíí!', 'Žhnu!', 'Plápol!', 'Fíu-fíu!'],
        axolotl: ['Blub!', 'Blub-blub!', 'Šplouch!', 'Bublinka!'],
        tucnak: ['Kvak-kvak!', 'Klouzačka!', 'Brr, zima!', 'Ťap-ťap!'],
        robot: ['Píp-píp!', 'Bzzz!', 'Píp-bup!', 'Cvak-cvak!'],
        raptor: ['Rrrr!', 'Rawr!', 'Ťap-ťap!', 'Skřek!'],
        pterodaktyl: ['Kraa!', 'Kra-kra!', 'Vžum!', 'Šup nahoru!'],
        albatros: ['Kjá!', 'Kjá-kjá!', 'Fiuu!', 'Vlnka!'],
        slepice: ['Kokoko!', 'Kokodák!', 'Ko?', 'Pí-pí!'],
        pstros: ['Bum-bum!', 'Frrr!', 'Hop!', 'Cupity!'],
        ptakopysk: ['Šplouch!', 'Plesk!', 'Mlask!', 'Čvach!'],
        hyl: ['Tý-tý!', 'Pjů!', 'Dý-dý!', 'Čiv!'],
        zelvicka: ['Ťap-ťap!', 'Pomaloučku!', 'Hodně štěstí!', 'Prsk-prsk!'],
        // Oddíl 28: ledňáček píská ostré „tít“, tukan kváká a chrčí jako žába a ťuká zobákem o větev, plameňák troubí jako husa
        lednacek: ['Tít!', 'Tít-tít!', 'Žbluňk!', 'Šup pro rybku!'],
        tukan: ['Krrrk!', 'Kvrr-kvrr!', 'Ťuk-ťuk!', 'Hrrk!'],
        plamenak: ['Ga-ga!', 'Gák!', 'Na jedné noze!', 'Čvach-čvach!'],
        noh: ['Krííí!', 'Šup do mraků!', 'Fíí-ú!', 'Mávnu a letím!'],
        hipogryf: ['Íhahá!', 'Klap-klap!', 'Krííí!', 'Cval do oblak!']
    };
    const petCall = (sp, rnd = Math.random) => {
        const list = PET_CALLS[isCreatureSp(sp) ? sp : 'sova'] || PET_CALLS.sova;
        return list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
    };
    const petCombo = (prev, now) => (prev && now >= prev.at && now - prev.at <= PET_DECAY ? { n: prev.n + 1, at: now } : { n: 1, at: now });
    const petPick = (weights, rnd, avoid) => {
        let list = Object.entries(weights).filter(([, w]) => w > 0);
        if (list.length > 1) list = list.filter(([id]) => id !== avoid);
        let roll = rnd() * list.reduce((sum, [, w]) => sum + w, 0);
        for (const [id, w] of list) if ((roll -= w) < 0) return id;
        return list[list.length - 1][0];
    };
    // traits (oddíl 23): vlastnosti tvora drobně mění reakce: Hravost 4–5 víc tančí a točí piruetky, Odvaha 4–5 se víc čepýří a houká,
    // Pouto 4–5 snese víc klepnutí, Moudrost 4–5 občas řekne naučenou větu (say: true; bublinu ukáže nest-ui.js)
    const traitBias = (traits) => {
        const out = {};
        const up = (v) => (v >= 5 ? 2 : v >= 4 ? 1 : 0);
        if (traits) {
            for (const id of ['tanec', 'piruet']) out[id] = up(traits.h);
            for (const id of ['kridla', 'hu']) out[id] = up(traits.o);
            out.rozhled = up(traits.m) / 2;
        }
        return out;
    };
    const petReaction = ({ n = 1, hold = false, asleep = false, phase = 5, pers = '', last = '', sp = '', traits = null, rnd = Math.random } = {}) => {
        const p = phase >= PERSONALITY_FROM ? pers : '';
        const personal = PET_BIAS[p] || {};
        const extra = traitBias(traits);
        const bias = Object.fromEntries([...new Set([...Object.keys(personal), ...Object.keys(extra)])].map(id => [id, (personal[id] || 0) + (extra[id] || 0)]));
        const weigh = (pool) => Object.fromEntries(Object.entries(pool).map(([id, w]) => [id, w + (bias[id] || 0)]));
        const bubble = (id) => {
            if (id === 'hu') return p === 'mlsna' && rnd() < 0.5 ? 'Mňam?' : petCall(sp, rnd);
            if (id === 'otravena') return 'Hmpf!';
            if (id === 'kychnuti') return 'Hepčí!';
            if (id === 'rozhled') return '?';
            if (id === 'rozespala') return rnd() < 0.5 ? 'Mhm…' : 'Chrr…';
            return '';
        };
        const out = (id, tier, say = false) => ({ id, tier, bubble: bubble(id), ...(say ? { say: true } : {}) });
        if (hold) return out('mazleni', 0);
        if (asleep) return out('rozespala', 0);
        if (n >= PET_GRUMPY + (PET_GRUMPY_EXTRA[p] || 0) + (traits ? Math.max(0, traits.p - 3) : 0)) return out('otravena', 4);
        if (n <= 1) return out('srdicka', 1);
        if (rnd() < PET_SURPRISE) return out(petPick(weigh(PET_POOLS.surprise), rnd, last), 0);
        const tier = n <= 3 ? 2 : 3;
        const pick = petPick(weigh(PET_POOLS[tier]), rnd, last);
        return out(pick, tier, Boolean(traits) && traits.m >= 4 && tier === 2 && rnd() < (traits.m >= 5 ? 0.2 : 0.12));
    };

    // --- Odměny z her (napojení v app.js: jedno volání na konci hry) ---
    // game: kviz (Kvíz dne → denní balíček), dnes (Dnešní otázky, od 3 témat), retezovka, tajemna, razeni, skladacka, trenink (každá 5. odpověď
    // nebo dohraný režim, nejvýš 3× denně). ctx: { today, count (dnes: témat), seed (hráč; jinak semínko hnízda) }
    const GAME_ITEMS = {
        retezovka: [['klubicko', 2], ['pericko-na-proutku', 2], ['zvonecek', 1]],
        tajemna: [['lampicka', 2], ['polstarek', 2]],
        razeni: [['hrebinek', 2], ['koupel', 2]],
        skladacka: [['klubicko', 1], ['zvonecek', 1], ['koupel', 2]],
        basic: [['brouci', 3], ['zizalky', 3], ['koupel', 2], ['hrebinek', 1], ['klubicko', 1], ['pericko-na-proutku', 1], ['zvonecek', 1], ['lampicka', 1], ['polstarek', 1]],
        food: [['brouci', 5], ['zizalky', 5], ['mysi-susenka', 2]]
    };
    const GAMES = ['kviz', 'dnes', 'retezovka', 'tajemna', 'razeni', 'skladacka', 'trenink', 'vyzva'];
    // Výzvy, zápasy ligy a turnaje: za každou dohranou (nejvýš VYZVA_MAX denně) peříčka a kus materiálu na stavbu hnízda
    const VYZVA_MAX = 3;
    const VYZVA_FEATHERS = 3;
    const TRAINING_STEP = 5;
    const TRAINING_MAX = 3;
    const started = (state) => Boolean(Object.keys(state.c).length);
    const eggInNest = (state) => { const id = nestId(state); return Boolean(id) && !state.c[id].hatched; };
    // Kolik vajec se zahřívá (hnízdo a Vánoční krmítko): každé potřebuje denně dečku
    const eggsInHomes = (state) => HOMES.filter(place => { const id = homeId(state, place); return Boolean(id) && !state.c[id].hatched; }).length;
    const WARM_CHANCE = 0.35;
    const reward = (input, game, ctx = {}) => {
        const today = ctx.today;
        if (!GAMES.includes(game) || !isDay(today)) return { state: input, grant: null };
        const state = clone(input);
        if (!started(state)) return { state: input, grant: null };
        const seed = ctx.seed || ensureSeed(state);
        let key = `${today}|${game}`;
        if (game === 'dnes' && !(num(ctx.count) >= 3)) return { state: input, grant: null };
        if (game === 'trenink') {
            if (state.play.d !== today) state.play = { d: today, n: 0 };
            state.play.n += 1;
            const step = state.play.n / TRAINING_STEP;
            if (!Number.isInteger(step) || step > TRAINING_MAX) return { state, grant: null };
            key = `${today}|trenink${step}`;
        }
        if (game === 'vyzva') {
            let n = 1;
            while (n <= VYZVA_MAX && has(state.g, `${today}|vyzva${n}`)) n += 1;
            if (n > VYZVA_MAX) return { state: input, grant: null };
            key = `${today}|vyzva${n}`;
            const content = { i: {}, f: VYZVA_FEATHERS };
            addMats(state, content, today, [matPick(seed, key, 'hra')]);
            const out = grant(state, key, today, content);
            return { state, grant: out ? { key, game, ...out } : null, eggs: [] };
        }
        if (has(state.g, key)) return { state, grant: null };
        const content = { i: {} };
        const add = (id) => { content.i[id] = (content.i[id] || 0) + 1; };
        if (game === 'kviz') {
            // Denní balíček: hlavně krmení; nemocné sovičce i lék, který chybí (nikdy nezůstane bez léku)
            add(pickWeighted(GAME_ITEMS.food, rand(seed, `${key}|1`)));
            add(pickWeighted(GAME_ITEMS.food, rand(seed, `${key}|2`)));
            if (rand(seed, `${key}|3`) < 0.3) add(rand(seed, `${key}|4`) < 0.6 ? 'koupel' : 'hrebinek');
            // (v hnízdě i ve Vánočním krmítku: každý nemocný tvor potřebuje svůj lék, lékárnička vyléčí kohokoli)
            const items = balance(state).items;
            const cures = {};
            for (const place of HOMES) {
                const id = homeId(state, place);
                if (id) for (const ill of sickList(state.c[id])) cures[ill.cure] = (cures[ill.cure] || 0) + 1;
            }
            for (const [cureId, n] of Object.entries(cures)) for (let k = items[cureId] || 0; k < n && !(items.lekarnicka > 0); k++) add(cureId);
            // Mladý tvor v hnízdě i v krmítku potřebuje denně uspat: když lampička ani polštářek v zásobě nejsou, balíček jeden dá
            const sleepy = HOMES.filter(place => { const id = homeId(state, place); return Boolean(id) && needsOf(state.c[id]).includes('odpocinek'); }).length;
            const pillows = SLEEP_ITEMS.reduce((sum, id) => sum + (items[id] || 0), 0);
            for (let k = pillows; k < sleepy; k++) add(SLEEP_ITEMS[rand(seed, `${key}|spanek${k}`) < 0.5 ? 0 : 1]);
            // S vejcem v hnízdě vždy dečka na další zahřátí (stačí hrát jen Kvíz dne); s vejcem i v krmítku dvě
            for (let n = eggsInHomes(state); n > 0; n--) add(WARM_ITEM);
        } else if (game === 'dnes') {
            add(pickWeighted(GAME_ITEMS.food, rand(seed, `${key}|1`)));
            add(pickWeighted(GAME_ITEMS.basic, rand(seed, `${key}|2`)));
        } else {
            add(pickWeighted(GAME_ITEMS[game] || GAME_ITEMS.basic, rand(seed, `${key}|1`)));
        }
        // Barevný pamlsek: Kvíz dne a Dnešní otázky ho dají s poloviční šancí, když v hnízdě nebo krmítku roste super vzácný tvor,
        // jehož barvu pamlsek ještě ovlivní (mládě až dospívající)
        // (od oddílu 27 i sova s barevnými formami: pak jen pamlsky, které její formu postrčí)
        const colorful = HOMES.map(place => homeId(state, place)).map(id => id && state.c[id]).find(c => Boolean(c) && c.hatched && TREAT_PHASES.includes(phaseOf(c)) && treatsFor(c.sp).length);
        const treatPool = colorful ? treatsFor(colorful.sp) : [];
        if ((game === 'kviz' || game === 'dnes') && colorful && rand(seed, `${key}|pamlsek`) < TREAT_CHANCE) add(treatPool[Math.floor(rand(seed, `${key}|pamlsek|co`) * treatPool.length)]);
        // Jídlo, hračka či péče podle druhu (oddíl 22): Kvíz dne a Dnešní otázky občas dají věc, která se hodí mladému tvorovi doma
        if (game === 'kviz' || game === 'dnes') {
            const young = HOMES.map(place => homeId(state, place)).map(id => id && state.c[id]).find(c => c && c.hatched && !isAdult(c));
            const pool = young ? SPECIES_ITEMS.filter(id => fitsSpecies(id, young.sp)) : [];
            if (pool.length && rand(seed, `${key}|druh`) < SPECIES_ITEM_CHANCE) add(pool[Math.floor(rand(seed, `${key}|druh|co`) * pool.length)]);
        }
        // Materiál na stavbu dalšího hnízda (oddíl 25): Kvíz dne větvičky a kus navíc, ostatní hry kus, vše až po denní strop
        addMats(state, content, today, game === 'kviz' ? ['vetvicky', matPick(seed, key, 'kviz')] : [matPick(seed, key, 'hra')]);
        // Ostatní hry dají s vejcem v hnízdě dečku občas (Dnešní otázky častěji)
        if (game !== 'kviz' && eggsInHomes(state) && rand(seed, `${key}|decka`) < (game === 'dnes' ? 0.6 : WARM_CHANCE)) add(WARM_ITEM);
        // Lepší věc: malá šance, nejvýš jedna denně, po 20 dnech jistě
        const betterToday = Object.values(state.g).some(g => g.b && g.d === today);
        const pity = dayNum(today) - dayNum(lastBetter(state) || today) >= PITY_DAYS;
        if (!betterToday && (pity || rand(seed, `${key}|lepsi`) < BETTER_CHANCE)) {
            content.b = 1;
            const better = pickWeighted(BETTER_POOL, rand(seed, `${key}|co`));
            if (better === 'vejce') {
                const eggId = `g-${hash(`${seed}|${key}`).toString(36)}`;
                // Vzácné vejce je s šancí SUPER_FROM_RARE super vzácné (to sklad přijme vždy)
                if (rand(seed, `${key}|super`) < SUPER_FROM_RARE && addSuperEgg(state, seed, eggId, today, ctx.now || Date.now())) content.e = eggId;
                else if (stored(state).length < STORE_MAX && addCreature(state, eggId, newCreature(eggSpec(seed, eggId, 'vzacne'), today, 'sklad', ctx.now || Date.now()))) content.e = eggId;
                else content.f = 40;
            } else add(better);
        }
        const out = grant(state, key, today, content);
        const eggs = out && out.e && isSuperEgg(state.c[out.e].eg) ? [{ key, id: out.e, why: 'lepsi' }] : [];
        if (game === 'kviz' && out) eggs.push(...quizEggs(state, seed, today, ctx));
        if (game === 'dnes' && out && ctx.streak) eggs.push(...streakEggs(state, seed, today, ctx.streak, 'dnes-serie', ctx.now || Date.now()));
        // Nové balíčky karet (oddíl 32: série 365 dní)
        const packs = pendingPacks(state).filter(k => !hasPack(input, k));
        return { state, grant: out ? { key, game, ...out } : null, eggs, packs };
    };
    // Vejce za sérii (prefix 'serie' = Kvíz dne, 'dnes-serie' = Dnešní otázky): 30 dní vzácné (STREAK_RARE_SUPER super), 100 a 365 super
    // vzácné. Každé jen jednou (klíč odměny); vzácné při plném skladu počká na příští den. Vrací [{ key, id, why }].
    const streakEggs = (state, seed, today, streak, prefix, now) => {
        const days = num(streak, 100000);
        const eggs = [];
        const key = (n) => `${prefix}|${n}`;
        const eggId = (n) => `${prefix === 'serie' ? 's' : 'd'}-${n}-${hash(`${seed}|${prefix}|${n}`).toString(36)}`;
        if (days >= STREAK_RARE && !has(state.g, key(STREAK_RARE))) {
            const id = eggId(STREAK_RARE);
            const ok = rand(seed, `${key(STREAK_RARE)}|super`) < STREAK_RARE_SUPER ? addSuperEgg(state, seed, id, today, now)
                : stored(state).length < STORE_MAX && addCreature(state, id, newCreature(eggSpec(seed, id, 'vzacne'), today, 'sklad', now));
            if (ok) { grant(state, key(STREAK_RARE), today, { e: id }); eggs.push({ key: key(STREAK_RARE), id, why: 'serie' }); }
        }
        // Oddíl 32: za 365 dní navíc balíček karet (Kvíz dne i Dnešní otázky zvlášť, každý jednou)
        if (days >= 365) addPack(state, seed, key(365), today);
        for (const n of STREAK_EGGS) {
            if (days < n || has(state.g, key(n))) continue;
            const id = eggId(n);
            if (!addSuperEgg(state, seed, id, today, now)) continue;
            const home = deliverEgg(state, id, today, now);
            grant(state, key(n), today, placeOf(state.c[id]) === 'krmitko' ? { e: id, i: { [WARM_ITEM]: WARM_START } } : { e: id });
            eggs.push({ key: key(n), id, why: 'serie', place: home.place, moved: home.moved });
        }
        return eggs;
    };
    // Super vzácná a sváteční vejce za Kvíz dne (každé pod vlastním klíčem odměny, takže jen jednou i na více zařízeních):
    // série 100 a 365 dní (ctx.streak z app.js), šance 1 : 200 každý den a sváteční vejce v období svátku. Vrací [{ key, id, why }].
    const quizEggs = (state, seed, today, ctx) => {
        const now = ctx.now || Date.now();
        const eggs = [];
        const give = (key, eggId, why, shape = '') => {
            if (has(state.g, key) || !addSuperEgg(state, seed, eggId, today, now, shape)) return;
            // Vánoční vejce jde rovnou do Vánočního krmítka (deliverEgg) a Mudrlant k němu přidá 2 dečky na první zahřátí
            const home = deliverEgg(state, eggId, today, now);
            grant(state, key, today, placeOf(state.c[eggId]) === 'krmitko' ? { e: eggId, i: { [WARM_ITEM]: WARM_START } } : { e: eggId });
            eggs.push({ key, id: eggId, why, place: home.place, moved: home.moved });
        };
        eggs.push(...streakEggs(state, seed, today, ctx.streak, 'serie', now));
        if (rand(seed, `${today}|super`) < SUPER_DAILY) give(`${today}|super`, `u-${hash(`${seed}|${today}|super`).toString(36)}`, 'stesti');
        const season = seasonOf(today);
        if (season && !has(state.g, `svatek|${season.key}`)) {
            // Dohrané Kvízy dne v období (klíče denních balíčků); 7. z nich vejce dá jistě
            const played = Object.keys(state.g).filter(k => /^\d{4}-\d{2}-\d{2}\|kviz$/.test(k) && k.slice(0, 10) >= season.from && k.slice(0, 10) <= today).length;
            if (played >= SEASON_PITY || rand(seed, `${today}|svatek`) < SEASON_CHANCE) give(`svatek|${season.key}`, `v-${season.key}-${hash(`${seed}|${season.key}`).toString(36)}`.slice(0, 40), 'svatek', season.egg);
        }
        return eggs;
    };

    // Nové vejce Vánočního tvora jde rovnou do Vánočního krmítka (hnízdo navíc: hráč ho vychovává vedle hnízda). Dospělý obyvatel
    // krmítka se přestěhuje do Sovího lesa (nic nepotřebuje, nikdy neodletí); vejce nebo mládě, o které se hráč v krmítku stará, zůstane
    // a nové vejce počká ve skladu (nikdy nevychladne). Vrací { place: 'krmitko' | 'sklad', moved: id dospělého, který šel do lesa }.
    const deliverEgg = (state, id, today, now) => {
        const c = state.c[id];
        if (!c || c.w !== 'sklad' || placeOf(c) !== 'krmitko') return { place: c ? c.w : '', moved: '' };
        const cur = krmitkoId(state);
        if (cur && !isAdult(state.c[cur])) return { place: 'sklad', moved: '' };
        if (cur) { const o = state.c[cur]; o.w = 'forest'; o.at = now; o.pe = -1; o.peAt = now; o.adult = o.adult || today; }
        c.w = 'krmitko'; c.st = ''; c.at = now;
        return { place: 'krmitko', moved: cur };
    };

    // --- Turnaj: vítěz často dostane vzácné vejce (app.js volá po skončení turnaje; klíč turnaje, takže jen jednou i na více zařízeních) ---
    // ctx: { today, id (turnaj), place (1.–3. místo), seed (hráč), now }. Bez vejce (nebo s plným skladem) peříčka.
    const TOURNAMENT_EGG = { 1: 0.8, 2: 0.35, 3: 0.2 };
    const TOURNAMENT_FEATHERS = { 1: 30, 2: 20, 3: 15 };
    const tournamentReward = (input, ctx = {}) => {
        const today = ctx.today;
        const place = num(ctx.place, 1000);
        const tid = String(ctx.id || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
        if (!isDay(today) || !tid || !has(TOURNAMENT_EGG, place) || !started(input)) return { state: input, grant: null };
        const key = `turnaj|${tid}`;
        if (has(input.g, key)) return { state: input, grant: null };
        const state = clone(input);
        const seed = ctx.seed || ensureSeed(state);
        const content = {};
        if (rand(seed, `${key}|vejce`) < TOURNAMENT_EGG[place]) {
            const eggId = `t-${hash(`${seed}|${key}`).toString(36)}`;
            // Vejce za umístění je někdy super vzácné (vítěz nejčastěji)
            if (rand(seed, `${key}|super`) < TOURNAMENT_SUPER[place] && addSuperEgg(state, seed, eggId, today, ctx.now || Date.now())) content.e = eggId;
            else if (stored(state).length < STORE_MAX && addCreature(state, eggId, newCreature(eggSpec(seed, eggId, 'vzacne'), today, 'sklad', ctx.now || Date.now()))) content.e = eggId;
            else content.f = 40;
        } else content.f = TOURNAMENT_FEATHERS[place];
        const out = grant(state, key, today, content);
        return out ? { state, grant: { key, place, ...out, super: Boolean(out.e && isSuperEgg(state.c[out.e].eg)) } } : { state: input, grant: null };
    };

    // --- Truhly (app.js po otevření): Truhla Mudrlanta a Zlatá truhla tu a tam dají vejce do skladu v Hnízdě ---
    // ctx: { today, id (týden truhly nebo pořadí zlaté), gold, seed, now }. Klíč truhla|… nebo zlata|…, takže jen jednou i na více zařízeních.
    // Vejce je běžné, někdy vzácné, výjimečně super vzácné; bez vejce nic, s plným skladem peříčka.
    const CHEST_EGG = { truhla: 0.25, zlata: 0.35 };
    // Když vejce nepadne: šance na ozdobu, kterou hráč ještě nemá
    const CHEST_DECO = { truhla: 0.15, zlata: 0.3 };
    const CHEST_RARE = { truhla: 0.2, zlata: 0.6 };
    const CHEST_SUPER = { truhla: 0.01, zlata: 0.03 };
    const chestReward = (input, ctx = {}) => {
        const today = ctx.today;
        const kind = ctx.gold ? 'zlata' : 'truhla';
        const cid = String(ctx.id || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
        if (!isDay(today) || !cid || !started(input)) return { state: input, grant: null };
        const key = `${kind}|${cid}`;
        if (has(input.g, key)) return { state: input, grant: null };
        const state = clone(input);
        const seed = ctx.seed || ensureSeed(state);
        if (rand(seed, `${key}|vejce`) >= CHEST_EGG[kind]) {
            // Bez vejce: tu a tam ozdoba do hnízda, kterou hráč ještě nemá (i mimo sezónu)
            const have = balance(state).items;
            const missing = DECO_IDS.filter(id => !(have[id] > 0));
            if (!missing.length || rand(seed, `${key}|ozdoba`) >= CHEST_DECO[kind]) {
                // Zlatá truhla místo ničeho občas balíček karet (oddíl 32); klíč truhly v odměnách i v balíčcích, takže jen jednou
                if (kind !== 'zlata' || rand(seed, `${key}|balicek`) >= CHEST_PACK || !addPack(state, seed, key, today)) return { state: input, grant: null };
                const got = grant(state, key, today, {});
                return got ? { state, grant: { key, ...got, pack: key } } : { state: input, grant: null };
            }
            const deco = missing[Math.floor(rand(seed, `${key}|ktera`) * missing.length)];
            const got = grant(state, key, today, { i: { [deco]: 1 } });
            return got ? { state, grant: { key, ...got, deco } } : { state: input, grant: null };
        }
        const content = {};
        const now = ctx.now || Date.now();
        const eggId = `h-${hash(`${seed}|${key}`).toString(36)}`;
        const roll = rand(seed, `${key}|druh`);
        if (roll < CHEST_SUPER[kind] && addSuperEgg(state, seed, eggId, today, now)) content.e = eggId;
        else if (stored(state).length < STORE_MAX && addCreature(state, eggId, newCreature(eggSpec(seed, eggId, roll < CHEST_SUPER[kind] + CHEST_RARE[kind] ? 'vzacne' : 'bezne'), today, 'sklad', now))) content.e = eggId;
        else content.f = 20;
        const out = grant(state, key, today, content);
        return out ? { state, grant: { key, ...out, super: Boolean(out.e && isSuperEgg(state.c[out.e].eg)) } } : { state: input, grant: null };
    };

    // --- Balíček karet (docs/SOVICKA.md oddíl 32): 5 karet tvorů rubem nahoru, hráč si jednu vybere a dostane vejce toho tvora ---
    // Za ligovou sezónu s Mistrem (liga|RRRR-MM), plné mistrovství tématu (mistr|téma), 365 dní série Kvízu dne (serie|365) a Dnešních
    // otázek (dnes-serie|365) a občas ze Zlaté truhly (zlata|n…). Neotevřené balíčky čekají ve stavu (state.bal: klíč → { d, c, o, p }),
    // otevřít jdou v Hnízdě. Karty (druhy) se losují ze semínka a klíče při udělení a uloží se, takže se nedají přelosovat; každý klíč jen
    // jednou (bal se nikdy nezkracuje jako odměny g). Vybraný tvor: vejce s daným druhem do volného hnízda (s 2 dečkami na zahřátí),
    // jinak do skladu, kde nikdy nevychladne a neroste, dokud pro něj hráč neudělá místo (c.bal = 1, i nad limit skladu).
    const PACK_SIZE = 5;
    const PACK_ODDS = [['bezne', 0.6], ['vzacne', 0.32], ['super', 0.08]];
    const PACK_TIERS = ['bezne', 'vzacne', 'super'];
    const PACK_KINDS = {
        liga: 'Za Mistra v ligové sezóně',
        mistr: 'Za plné mistrovství tématu',
        serie: 'Za 365 dní Kvízu dne',
        'dnes-serie': 'Za 365 dní Dnešních otázek',
        zlata: 'Ze Zlaté truhly'
    };
    // Série 365 dní: balíček s jistým super vzácným tvorem; ostatní aspoň jeden vzácný
    const PACK_MIN = { serie: 'super', 'dnes-serie': 'super' };
    // Zlatá truhla: když by jinak nedala nic, s touto šancí balíček (asi 5 % všech zlatých truhel)
    const CHEST_PACK = 0.1;
    const PACK_MAX = 200;
    const PKEY = /^(liga|mistr|serie|dnes-serie|zlata)\|[a-z0-9-]{1,40}$/;
    const packKind = (key) => String(key).split('|')[0];
    // Druhy, které můžou padnout: hotové obrázky; super jen celoroční (ne sváteční), legendární jen s LEGEND_CHANCE
    const packPool = (tier, legend = false) => (tier === 'super'
        ? SUPER_SHAPES.filter(id => !EGG_SHAPES[id].season && Boolean(EGG_SHAPES[id].legend) === legend).map(id => EGG_SHAPES[id].sp).filter(sp => READY_IDS.includes(sp))
        : READY_IDS.filter(sp => SPECIES[sp].tier === tier && !isSuperSp(sp)));
    const packTier = (sp) => (SPECIES[sp] ? (SPECIES[sp].tier === 'super' ? 'super' : SPECIES[sp].tier === 'vzacne' ? 'vzacne' : 'bezne') : 'bezne');
    // Pět různých druhů: vzácnost losem (PACK_ODDS), u super tvora přednost těm, které hráč ještě nemá; pojistka PACK_MIN
    const packCards = (state, seed, key) => {
        const had = new Set(Object.values(state.c).map(c => c.sp || (isSuperEgg(c.eg) ? EGG_SHAPES[c.eg.s].sp : '')));
        const tiers = Array.from({ length: PACK_SIZE }, (_, k) => pickWeighted(PACK_ODDS, rand(seed, `${key}|balicek|${k}`)));
        const min = PACK_MIN[packKind(key)] || 'vzacne';
        if (!tiers.some(t => PACK_TIERS.indexOf(t) >= PACK_TIERS.indexOf(min))) tiers[hash(`${seed}|${key}|pojistka`) % PACK_SIZE] = min;
        const cards = [];
        tiers.forEach((tier, k) => {
            const legend = tier === 'super' && rand(seed, `${key}|balicek|${k}|legenda`) < LEGEND_CHANCE;
            const all = packPool(tier, legend).length ? packPool(tier, legend) : packPool(tier);
            const free = all.filter(sp => !cards.includes(sp));
            const fresh = tier === 'super' ? free.filter(sp => !had.has(sp)) : [];
            const pool = fresh.length ? fresh : free.length ? free : all;
            cards.push(pool[hash(`${seed}|${key}|balicek|${k}|druh`) % pool.length]);
        });
        return cards;
    };
    const cleanPacks = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        const list = Object.entries(raw).filter(([key, p]) => PKEY.test(key) && isObject(p) && isDay(p.d) && Array.isArray(p.c) && p.c.length === PACK_SIZE && p.c.every(sp => SPECIES_IDS.includes(sp)));
        for (const [key, p] of list.sort((a, b) => (a[1].d < b[1].d ? 1 : -1)).slice(0, PACK_MAX)) {
            const pack = { d: p.d, c: p.c.slice() };
            // x = luxusní karty v balíčku (pořadí karty → luxusní styl, oddíl 24); los při udělení, uloží se
            const x = {};
            if (isObject(p.x)) for (const [k, style] of Object.entries(p.x)) if (/^[0-4]$/.test(k) && Cards.isCardStyle(style) && Cards.tierOf(style) === 'luxus') x[k] = style;
            if (Object.keys(x).length) pack.x = x;
            if (isDay(p.o) && Number.isInteger(p.p) && p.p >= 0 && p.p < PACK_SIZE) { pack.o = p.o; pack.p = p.p; }
            out[key] = pack;
        }
        return out;
    };
    // Sloučení: klíče z obou zařízení; otevřený vyhrává nad neotevřeným, dva otevřené = dřívější (pak menší volba), jinak stejně všude
    const mergePacks = (a, b) => {
        const out = {};
        for (const key of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
            const list = [a && a[key], b && b[key]].filter(Boolean).sort((x, y) => (Boolean(y.o) - Boolean(x.o)) || (x.o && y.o && (x.o < y.o ? -1 : x.o > y.o ? 1 : x.p - y.p)) || (JSON.stringify(x) < JSON.stringify(y) ? -1 : 1));
            out[key] = clone(list[0]);
        }
        return out;
    };
    const packId = (seed, key) => `k-${hash(`${seed}|bal|${key}`).toString(36)}`;
    const hasPack = (state, key) => Boolean(state.bal && has(state.bal, key));
    // Zapíše nový balíček (jen jednou na klíč); vrací true, když přibyl
    const addPack = (state, seed, key, today) => {
        if (!PKEY.test(key) || hasPack(state, key)) return false;
        state.bal = state.bal || {};
        state.bal[key] = { d: today, c: packCards(state, seed, key) };
        // Výjimečná luxusní karta (oddíl 24): každá karta s šancí Cards.LUX_PACK, ze semínka a klíče balíčku
        const x = {};
        for (let k = 0; k < PACK_SIZE; k++) { const style = Cards.packLux(seed, key, k); if (style) x[k] = style; }
        if (Object.keys(x).length) state.bal[key].x = x;
        return true;
    };
    const pendingPacks = (state) => Object.keys(state.bal || {}).filter(key => !state.bal[key].o).sort((a, b) => (state.bal[a].d < state.bal[b].d ? -1 : state.bal[a].d > state.bal[b].d ? 1 : a < b ? -1 : 1));
    // Balíček za ligovou sezónu nebo mistrovství tématu (app.js); kind 'liga' (id = RRRR-MM) nebo 'mistr' (id = téma).
    // Jen s rozehraným Hnízdem (jinak app.js zkusí znovu později, podmínka trvá). Vrací { state, pack: klíč | '' }.
    const packReward = (input, ctx = {}) => {
        const today = ctx.today;
        const id = String(ctx.id || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
        const kind = ['liga', 'mistr'].includes(ctx.kind) ? ctx.kind : '';
        if (!isDay(today) || !kind || !id || !started(input)) return { state: input, pack: '' };
        const key = `${kind}|${id}`;
        if (hasPack(input, key)) return { state: input, pack: '' };
        const state = clone(input);
        const seed = ctx.seed || ensureSeed(state);
        return addPack(state, seed, key, today) ? { state, pack: key } : { state: input, pack: '' };
    };
    const packView = (state, key) => {
        const p = state.bal && state.bal[key];
        if (!p) return null;
        const kind = packKind(key);
        const topic = kind === 'mistr' ? key.split('|')[1] : '';
        return {
            key, kind, topic, title: PACK_KINDS[kind] || 'Balíček karet', got: p.d, opened: Boolean(p.o), pick: p.o ? p.p : -1,
            cards: p.c.map((sp, k) => ({ sp, lux: (p.x && p.x[k]) || '', tier: packTier(sp), name: SPECIES[sp].name, short: SPECIES[sp].short, legend: SUPER_SHAPES.some(id => EGG_SHAPES[id].sp === sp && EGG_SHAPES[id].legend) }))
        };
    };
    // Vejce vybraného tvora: super tvor ze svého (celoročního) vejce, ostatní z vejce své vzácnosti s druhem napevno
    const packEgg = (seed, id, sp) => {
        const tier = packTier(sp);
        if (tier === 'super') {
            const shape = SUPER_SHAPES.find(s => EGG_SHAPES[s].sp === sp && !EGG_SHAPES[s].season) || SUPER_SHAPES.find(s => EGG_SHAPES[s].sp === sp);
            return { s: shape, c: 'kremova' };
        }
        return eggSpec(seed, id, tier);
    };
    // Otevření: hráč vybral kartu pick (0–4). Vrací { state, ok, id, place ('nest' | další hnízdo | 'sklad'), sp }.
    const openPack = (input, key, pick, today, now = Date.now()) => {
        const p = input.bal && input.bal[key];
        if (!p || !isDay(today)) return fail(input, 'Balíček tu není.');
        if (p.o) return fail(input, 'Balíček už je otevřený.');
        if (!Number.isInteger(pick) || pick < 0 || pick >= PACK_SIZE) return fail(input, 'Vyber jednu kartu.');
        const state = clone(input);
        const seed = ensureSeed(state);
        ensureDevice(state);
        const id = packId(seed, key);
        const sp = p.c[pick];
        const c = newCreature(packEgg(seed, id, sp), today, 'sklad', now);
        c.sp = sp;
        c.bal = 1;
        if (!addCreature(state, id, c)) return fail(input, 'Balíček už je otevřený.');
        const free = freeHome(state, kindOf(homeOf(sp)));
        if (free) { c.w = free; c.st = ''; grant(state, `bal|${key}`, today, { i: { [WARM_ITEM]: WARM_START } }); }
        state.start = state.start || today;
        state.bal[key] = { ...p, o: today, p: pick };
        // Všech 5 karet jde do Sbírky karet (oddíl 32)
        fillCollection(state);
        return { state, ok: true, id, place: free || 'sklad', sp, lux: (p.x && p.x[pick]) || '', cards: PACK_SIZE };
    };
    // Tvor z balíčku, který čeká ve skladu, ještě nevychladne: c.bal (i u starších záznamů, které vznikly z balíčku)
    const fromPack = (c) => Boolean(c && c.bal);

    // --- Sbírka karet (oddíl 32, přání hráče 6. 12. 2026): otevřený balíček dá všech 5 karet do sbírky jako hotové karty dospělé
    // podoby druhu (bez živého tvora); vejce si hráč dál vybírá jako dosud. state.sb: klíč `<klíč balíčku>#<pořadí karty>` →
    // { sp druh, s styl, c forma sovy (jen když není Původní), d den otevření }. Styl losuje Cards.packCardRoll (šance podle vzácnosti
    // tvora jako u běžných karet, bez pojistky; luxusní karta balíčku bal.x je ve sbírce rovnou luxusní). Forma: sova s barevnými
    // formami podle skutečné četnosti (OWL_FORMS, bez vymyšlené Měsíční), ostatní druhy v původní barvě. Karty se uloží (nezmění je
    // pozdější změna tabulek); balíčky otevřené před sbírkou se doplní zpětně při usazení stejným losem. Sloučení: klíče z obou zařízení,
    // stejný klíč = dřívější den, pak menší zápis (ze semínka je stejný). Strop jako u balíčků (PACK_MAX × PACK_SIZE).
    // Oddíl 34 (verze 2): karta koupená na burze má klíč burza|<id nabídky> (barva tvora a póza karty jdou s ní). Oddíl 33b: karta
    // z výměny s kamarádem má klíč vymk|<id výměny>#0 (z: 1 = z výměny, od = od koho, o = póza karty, jak ji kamarád měl; barva c
    // jak ji měl tvor, viz tradeColorOk)
    const SB_KEY = /^((liga|mistr|serie|dnes-serie|zlata)\|[a-z0-9-]{1,40}#[0-4]|burza\|[0-9a-f-]{36}|vymk\|[a-z0-9-]{8,64}#0)$/;
    const SB_MAX = PACK_MAX * PACK_SIZE;
    const sbForm = (seed, key, k, sp) => (OWL_FORMS[sp] && !isPaintSp(sp) ? pickWeighted(Object.entries(OWL_FORMS[sp]), rand(seed, `${key}|sbirka|${k}|forma`)) : 'puvodni');
    // Karty otevřeného balíčku p: [[klíč, záznam]]
    const packCollection = (seed, key, p) => (p && p.o ? p.c.map((sp, k) => {
        const c = sbForm(seed, key, k, sp);
        const roll = Cards.packCardRoll(seed, key, k, Cards.classOf(packTier(sp), COLORS[c].tier), (p.x && p.x[k]) || '');
        return [`${key}#${k}`, { sp, s: roll.s, ...(c !== 'puvodni' ? { c } : {}), d: p.o }];
    }) : []);
    const cleanCollection = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        const list = Object.entries(raw).filter(([key, e]) => SB_KEY.test(key) && isObject(e) && SPECIES_IDS.includes(e.sp) && Cards.isCardStyle(e.s) && isDay(e.d));
        for (const [key, e] of list.sort((a, b) => (a[1].d < b[1].d ? 1 : a[1].d > b[1].d ? -1 : a[0] < b[0] ? -1 : 1)).slice(0, SB_MAX)) {
            // Karta z burzy (burza|<id>) nese barvu tvora a pózu karty prodávajícího; karta z výměny (vymk|<id>#0, z: 1) navíc od koho
            const fromMarket = key.startsWith('burza|');
            const z = e.z === 1 && key.startsWith('vymk|');
            const c = (formsOf(e.sp).includes(e.c) && !isPaintSp(e.sp)) || (fromMarket && e.c !== 'puvodni' && colorsFor(e.sp).includes(e.c)) || (z && tradeColorOk(e.sp, e.c)) ? e.c : '';
            const od = z ? cleanGiftName(e.od) : '';
            const o = fromMarket || z ? Cards.cleanPose(e.o) : null;
            out[key] = { sp: e.sp, s: e.s, ...(c ? { c } : {}), ...(o && Object.keys(o).length ? { o } : {}), d: e.d, ...(z ? { z: 1 } : {}), ...(od ? { od } : {}) };
        }
        return out;
    };
    // Barva karty z výměny (karta tvora nese barvu tvora): jen barva, kterou druh opravdu může mít
    const tradeColorOk = (sp, c) => Boolean(c) && c !== 'puvodni' && hasColors(sp) && has(COLORS, c)
        && (isOwlSp(sp) && !isPaintSp(sp) ? formsOf(sp).includes(c) || COLORS[c].tier === 'trpytiva' : COLORS[c].tier !== 'forma');
    const mergeCollection = (a, b) => {
        const out = {};
        for (const key of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
            const list = [a && a[key], b && b[key]].filter(Boolean).sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : JSON.stringify(x) < JSON.stringify(y) ? -1 : 1));
            out[key] = clone(list[0]);
        }
        return cleanCollection(out);
    };
    // Doplní karty všech otevřených balíčků, které ve sbírce ještě nejsou (i zpětně); vrací, kolik jich přibylo
    const fillCollection = (state) => {
        if (!state.bal || !Object.values(state.bal).some(p => p.o)) return 0;
        const seed = ensureSeed(state);
        let n = 0;
        for (const [key, p] of Object.entries(state.bal)) {
            for (const [k, e] of packCollection(seed, key, p)) {
                if (state.sb && has(state.sb, k)) continue;
                state.sb = state.sb || {};
                state.sb[k] = e;
                n++;
            }
        }
        if (n) state.sb = cleanCollection(state.sb);
        return n;
    };
    // Karty ve sbírce od nejvzácnějšího stylu, pak od nejvzácnějšího druhu, pak podle druhu a stylu:
    // [{ key, sp, s, t (vzácnost stylu), c (forma), d }]
    const SB_SP_TIER = { super: 2, vzacne: 1 };
    // Karty ze sbírky na burze (oddíl 34, state.sbb): v úschově nebo prodané ve sbírce nejsou, vrácené ano
    const cleanSbb = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const [key, e] of Object.entries(raw).slice(0, SB_MAX + 200)) {
            if (!SB_KEY.test(key) || !isObject(e) || typeof e.k !== 'string' || !GIFT_KEY.test(e.k) || !isDay(e.d)) continue;
            out[key] = { k: e.k, d: e.d, ...(isDay(e.z) ? { z: e.z } : isDay(e.p) ? { p: e.p } : {}) };
        }
        return out;
    };
    const mergeSbb = (a, b) => {
        const out = {};
        for (const key of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
            const list = [a && a[key], b && b[key]].filter(Boolean);
            const later = list.sort((x, y) => (x.d < y.d ? 1 : x.d > y.d ? -1 : x.k < y.k ? -1 : 1))[0];
            const same = list.filter(e => e.k === later.k);
            const z = maxDay(...same.map(e => e.z));
            const p = maxDay(...same.map(e => e.p));
            out[key] = { k: later.k, d: minDay(...same.map(e => e.d)), ...(z ? { z } : p ? { p } : {}) };
        }
        return cleanSbb(out);
    };
    const collectionList = (state) => Object.entries(state.sb || {}).filter(([key, e]) => SPECIES[e.sp] && Cards.isCardStyle(e.s) && !sbHidden(state, key))
        .map(([key, e]) => ({ key, sp: e.sp, s: e.s, t: Cards.tierOf(e.s), c: e.c || 'puvodni', d: e.d }))
        .sort((a, b) => (Cards.tierIndex(b.t) - Cards.tierIndex(a.t)) || ((SB_SP_TIER[SPECIES[b.sp].tier] || 0) - (SB_SP_TIER[SPECIES[a.sp].tier] || 0))
            || (SPECIES_IDS.indexOf(a.sp) - SPECIES_IDS.indexOf(b.sp)) || (Cards.styleNo(a.s) - Cards.styleNo(b.s)) || (a.key < b.key ? -1 : 1));

    // --- Oddíl 35: pořadí karet v albu a vlastní alba (přání hráče 6. 12. 2026, docs/SOVICKA.md oddíl 35) ---
    // Hráč si karty v albu přeskládá přetažením a může si založit vlastní alba s názvem a barvou kůže. Vlastní album je jen výběr
    // (odkazy na karty), karta se nekopíruje a může být ve více albech. state.ab = {
    //   o: { tvorove | sbirka: { k: [klíče karet v pořadí], t: čas úpravy } }   vlastní pořadí vestavěných alb (prázdné k = automaticky),
    //   v: { <id alba>: { n název, c barva kůže, k: [klíče karet], t čas úpravy, z čas založení } },
    //   x: { <id alba>: čas smazání } }   náhrobky smazaných alb, ať se po sloučení zařízení nevrátí.
    // Klíč karty: t:<id tvora> (karta tvora), t:<id tvora>:<e|f1–f4> (karta vejce či fáze, oddíl 30), b:<klíč sbírky> (Sbírka karet).
    // Sloučení zařízení: pořadí i každé album podle novější úpravy, smazání vyhrává nad starší úpravou. Karty, které už nejsou
    // (tvor předaný, karta ze sbírky ořezaná), se při zobrazení vynechají a při další úpravě alba zmizí ze stavu.
    const ALBUM_CARD_KEY = /^(t:[a-z0-9-]{1,40}(:(e|f[1-4]))?|b:((liga|mistr|serie|dnes-serie|zlata)\|[a-z0-9-]{1,40}#[0-4]|burza\|[0-9a-f-]{36}|vymk\|[a-z0-9-]{8,64}#0))$/;
    const ALBUM_ID = /^a[a-z0-9]{3,23}$/;
    const ALBUM_TABS = ['tvorove', 'sbirka'];
    const ALBUM_MAX = 10;
    const ALBUM_CARDS = 300;
    const ALBUM_ORDER_MAX = 3000;
    const ALBUM_NAME_MAX = 24;
    const ALBUM_TOMBS = 60;
    // Barvy kůže desek (src/input.css .hn-book-<barva>); první je výchozí
    const ALBUM_COLORS = { zelena: 'Lahvově zelená', vinova: 'Vínová', modra: 'Půlnoční modrá', hneda: 'Oříšková', medova: 'Medová', svestkova: 'Švestková' };
    const ALBUM_COLOR_IDS = Object.keys(ALBUM_COLORS);
    // Barva vestavěných alb
    const ALBUM_BUILTIN_COLOR = { tvorove: 'zelena', sbirka: 'vinova' };
    const cleanAlbumName = (text) => (typeof text === 'string' ? text.replace(/[^\p{L}\p{N} .,'!?&()-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, ALBUM_NAME_MAX).trim() : '');
    const cleanAlbumKeys = (raw, max) => {
        if (!Array.isArray(raw)) return [];
        const seen = new Set();
        for (const key of raw.slice(0, max * 2)) {
            if (typeof key !== 'string' || !ALBUM_CARD_KEY.test(key) || seen.has(key)) continue;
            seen.add(key);
            if (seen.size >= max) break;
        }
        return [...seen];
    };
    const cleanAlbums = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        const o = {};
        if (isObject(raw.o)) for (const tab of ALBUM_TABS) {
            const e = raw.o[tab];
            if (isObject(e) && num(e.t, 1e13)) o[tab] = { k: cleanAlbumKeys(e.k, ALBUM_ORDER_MAX), t: num(e.t, 1e13) };
        }
        const x = {};
        if (isObject(raw.x)) {
            Object.entries(raw.x).filter(([id, t]) => ALBUM_ID.test(id) && num(t, 1e13)).sort((p, q) => q[1] - p[1]).slice(0, ALBUM_TOMBS).forEach(([id, t]) => { x[id] = num(t, 1e13); });
        }
        const v = {};
        if (isObject(raw.v)) {
            const list = Object.entries(raw.v).filter(([id, a]) => ALBUM_ID.test(id) && isObject(a) && cleanAlbumName(a.n) && num(a.t, 1e13) && !(x[id] >= num(a.t, 1e13)));
            list.sort((p, q) => ((num(p[1].z, 1e13) || num(p[1].t, 1e13)) - (num(q[1].z, 1e13) || num(q[1].t, 1e13))) || (p[0] < q[0] ? -1 : 1));
            for (const [id, a] of list.slice(0, ALBUM_MAX)) {
                v[id] = { n: cleanAlbumName(a.n), c: ALBUM_COLOR_IDS.includes(a.c) ? a.c : ALBUM_COLOR_IDS[0], k: cleanAlbumKeys(a.k, ALBUM_CARDS), t: num(a.t, 1e13), z: num(a.z, 1e13) || num(a.t, 1e13) };
            }
        }
        if (Object.keys(o).length) out.o = o;
        if (Object.keys(v).length) out.v = v;
        if (Object.keys(x).length) out.x = x;
        return out;
    };
    const mergeAlbums = (a, b) => {
        const A = a || {};
        const B = b || {};
        const out = { o: {}, v: {}, x: { ...(B.x || {}) } };
        for (const [id, t] of Object.entries(A.x || {})) out.x[id] = Math.max(out.x[id] || 0, t);
        for (const tab of ALBUM_TABS) {
            const p = A.o && A.o[tab];
            const q = B.o && B.o[tab];
            const win = p && q ? (q.t > p.t ? q : p) : p || q;
            if (win) out.o[tab] = clone(win);
        }
        for (const id of new Set([...Object.keys(A.v || {}), ...Object.keys(B.v || {})])) {
            const p = A.v && A.v[id];
            const q = B.v && B.v[id];
            const win = p && q ? (q.t > p.t || (q.t === p.t && JSON.stringify(q) > JSON.stringify(p)) ? q : p) : p || q;
            if (!(out.x[id] >= win.t)) out.v[id] = clone(win);
        }
        return cleanAlbums(out);
    };
    // Vlastní alba v pořadí záložek (podle založení): [{ id, n, c, k, t, z }]
    const customAlbums = (state) => Object.entries((state.ab && state.ab.v) || {}).map(([id, a]) => ({ id, ...a })).sort((p, q) => (p.z - q.z) || (p.id < q.id ? -1 : 1));
    const isCustomAlbum = (state, id) => Boolean(state.ab && state.ab.v && has(state.ab.v, id));
    // Klíč karty v albu podle místa karty: tvor (id, ck) nebo Sbírka karet (sb)
    const albumCardKey = (item) => (item && item.sb ? `b:${item.sb}` : item && item.id ? `t:${item.id}${item.ck ? `:${item.ck}` : ''}` : '');
    // Existuje karta ještě? (tvor ve stavu, záznam ve sbírce)
    const albumKeyLive = (state, key) => (key.startsWith('b:') ? Boolean(state.sb && has(state.sb, key.slice(2))) : Boolean(state.c[key.split(':')[1]]));
    const ownerOf = (key) => (key.startsWith('t:') ? key.split(':')[1] : '');
    // Pořadí karet: uložené pořadí (bez karet, které už nejsou), nové karty za poslední kartu téhož tvora (řada vývoje zůstane
    // pohromadě), jinak na konec v automatickém pořadí. defaults = klíče v automatickém pořadí. Prázdné uložené pořadí = automaticky.
    const arrange = (defaults, saved) => {
        if (!saved || !saved.length) return [...defaults];
        const live = new Set(defaults);
        const out = saved.filter(key => live.has(key));
        const placed = new Set(out);
        for (const key of defaults) {
            if (placed.has(key)) continue;
            const owner = ownerOf(key);
            let at = -1;
            if (owner) for (let i = out.length - 1; i >= 0; i--) if (ownerOf(out[i]) === owner) { at = i; break; }
            if (at >= 0) out.splice(at + 1, 0, key); else out.push(key);
            placed.add(key);
        }
        return out;
    };
    // Pořadí karet alba: vestavěné (tvorove, sbirka) z automatického pořadí defaults, vlastní album = jeho karty, které ještě existují
    const albumOrder = (state, tab, defaults = []) => {
        if (ALBUM_TABS.includes(tab)) return arrange(defaults, state.ab && state.ab.o && state.ab.o[tab] ? state.ab.o[tab].k : []);
        const a = state.ab && state.ab.v && state.ab.v[tab];
        return a ? a.k.filter(key => albumKeyLive(state, key)) : [];
    };
    const albumsWith = (state, key) => customAlbums(state).filter(a => a.k.includes(key)).map(a => a.id);
    const ensureAb = (state) => { state.ab = state.ab || {}; return state.ab; };
    const albumDone = (state) => { const ab = cleanAlbums(state.ab); if (Object.keys(ab).length) state.ab = ab; else delete state.ab; return state; };
    // Přeskládání: keys = nové pořadí (celé album, jak ho hráč vidí)
    const setAlbumOrder = (input, tab, keys, now = Date.now()) => {
        const state = parse(input);
        const list = cleanAlbumKeys(keys, ALBUM_ORDER_MAX).filter(key => albumKeyLive(state, key));
        if (ALBUM_TABS.includes(tab)) {
            const ab = ensureAb(state);
            ab.o = ab.o || {};
            ab.o[tab] = { k: list, t: now };
        } else {
            if (!isCustomAlbum(state, tab)) return { state, ok: false, reason: 'Album už není.' };
            const a = state.ab.v[tab];
            const mine = new Set(a.k);
            a.k = [...list.filter(key => mine.has(key)), ...a.k.filter(key => !list.includes(key) && albumKeyLive(state, key))];
            a.t = now;
        }
        return { state: albumDone(state), ok: true };
    };
    // Seřadit automaticky: vestavěné album zapomene vlastní pořadí; vlastní album se seřadí podle automatického pořadí defaults
    const autoAlbumOrder = (input, tab, defaults = [], now = Date.now()) => {
        const state = parse(input);
        if (ALBUM_TABS.includes(tab)) {
            const ab = ensureAb(state);
            ab.o = ab.o || {};
            ab.o[tab] = { k: [], t: now };
            return { state: albumDone(state), ok: true };
        }
        if (!isCustomAlbum(state, tab)) return { state, ok: false, reason: 'Album už není.' };
        const a = state.ab.v[tab];
        const rank = new Map(defaults.map((key, i) => [key, i]));
        a.k = a.k.filter(key => albumKeyLive(state, key)).sort((p, q) => (rank.has(p) ? rank.get(p) : 1e9) - (rank.has(q) ? rank.get(q) : 1e9));
        a.t = now;
        return { state: albumDone(state), ok: true };
    };
    const createAlbum = (input, name, color, now = Date.now()) => {
        const state = parse(input);
        const n = cleanAlbumName(name);
        if (!n) return { state, ok: false, reason: 'Napiš název alba.' };
        if (customAlbums(state).length >= ALBUM_MAX) return { state, ok: false, reason: `Vlastních alb může být nejvýš ${ALBUM_MAX}.` };
        const ab = ensureAb(state);
        ab.v = ab.v || {};
        let id = `a${now.toString(36)}${(hash(`${state.me}|${state.seed}|${now}`) % 46656).toString(36)}`.slice(0, 24);
        while (has(ab.v, id) || (ab.x && has(ab.x, id))) id = `${id.slice(0, 22)}${(hash(id) % 36).toString(36)}`;
        ab.v[id] = { n, c: ALBUM_COLOR_IDS.includes(color) ? color : ALBUM_COLOR_IDS[0], k: [], t: now, z: now };
        return { state: albumDone(state), ok: true, id };
    };
    const editAlbum = (input, id, name, color, now = Date.now()) => {
        const state = parse(input);
        if (!isCustomAlbum(state, id)) return { state, ok: false, reason: 'Album už není.' };
        const n = cleanAlbumName(name);
        if (!n) return { state, ok: false, reason: 'Napiš název alba.' };
        const a = state.ab.v[id];
        a.n = n;
        if (ALBUM_COLOR_IDS.includes(color)) a.c = color;
        a.t = now;
        return { state: albumDone(state), ok: true };
    };
    // Smazání alba: karty zůstanou v Mých tvorech a ve Sbírce karet (album je jen výběr)
    const deleteAlbum = (input, id, now = Date.now()) => {
        const state = parse(input);
        if (!isCustomAlbum(state, id)) return { state, ok: false, reason: 'Album už není.' };
        delete state.ab.v[id];
        state.ab.x = { ...(state.ab.x || {}), [id]: now };
        return { state: albumDone(state), ok: true };
    };
    // Přidat kartu do vlastního alba (na konec) nebo ji z něj vyjmout (on = false)
    const albumCard = (input, id, key, on = true, now = Date.now()) => {
        const state = parse(input);
        if (!isCustomAlbum(state, id)) return { state, ok: false, reason: 'Album už není.' };
        if (typeof key !== 'string' || !ALBUM_CARD_KEY.test(key) || (on && !albumKeyLive(state, key))) return { state, ok: false, reason: 'Tuhle kartu do alba dát nejde.' };
        const a = state.ab.v[id];
        const live = a.k.filter(k => albumKeyLive(state, k));
        if (on && live.includes(key)) return { state, ok: true, same: true };
        if (on && live.length >= ALBUM_CARDS) return { state, ok: false, reason: `V jednom albu může být nejvýš ${ALBUM_CARDS} karet.` };
        a.k = on ? [...live, key] : live.filter(k => k !== key);
        a.t = now;
        return { state: albumDone(state), ok: true };
    };

    // --- Půlnoční výzva (midnight.js, napojení app.js): Novoroční vejce jednou za Silvestr ---
    // Klíč odměny pulnoc|<rok Silvestra>, takže jen jednou i na více zařízeních (sloučení bere klíče odměn). ctx: { today, season (rok,
    // kdy byl Silvestr), now }. Vejce jde do prázdného hnízda a Mudrlant k němu přidá 2 dečky na první zahřátí; jinak čeká ve skladu
    // (i nad limit, nikdy nevychladne). Kdo Hnízdo ještě nemá, s Novoročním vejcem ho začne. Vrací { state, grant } (grant null = nic).
    const MIDNIGHT_EGG = 'novorocni';
    const midnightKey = (season) => `pulnoc|${season}`;
    const midnightDone = (state, season) => has(state.g, midnightKey(season));
    const midnightReward = (input, ctx = {}) => {
        const today = ctx.today;
        const season = num(ctx.season, 9999);
        if (!isDay(today) || season < 2000) return { state: input, grant: null };
        const key = midnightKey(season);
        if (has(input.g, key)) return { state: input, grant: null };
        const state = clone(input);
        const seed = ensureSeed(state);
        ensureDevice(state);
        const now = ctx.now || Date.now();
        const eggId = `p-${season}-${hash(`${seed}|${key}`).toString(36)}`.slice(0, 40);
        if (!addSuperEgg(state, seed, eggId, today, now, MIDNIGHT_EGG)) return { state: input, grant: null };
        const free = started(input) ? freeHome(state, 'nest') : 'nest';
        const toNest = Boolean(free);
        if (toNest) { state.c[eggId].w = free; state.c[eggId].st = ''; }
        state.start = state.start || today;
        const out = grant(state, key, today, toNest ? { e: eggId, i: { [WARM_ITEM]: WARM_START } } : { e: eggId });
        if (!out) return { state: input, grant: null };
        return { state, grant: { key, ...out, id: eggId, place: toNest ? free : 'sklad' } };
    };

    // --- První vejce od Mudrlanta ---
    const offerDue = (state, today, playDays) => !started(state) && state.offer.n < OFFER_MAX && num(playDays) >= OFFER_AFTER_DAYS && (!state.offer.next || today >= state.offer.next);
    const acceptOffer = (input, today, now = Date.now()) => {
        const state = clone(input);
        const seed = ensureSeed(state);
        ensureDevice(state);
        if (!addCreature(state, 'e-prvni', newCreature(eggSpec(seed, 'e-prvni', 'bezne'), today, 'nest', now))) return fail(input, 'Vejce už máš.');
        state.start = state.start || today;
        // Na první dny 2 dečky (další dá Kvíz dne)
        grant(state, 'start|decky', today, { i: { [WARM_ITEM]: WARM_START } });
        return { state, ok: true };
    };
    const declineOffer = (input, today) => {
        const state = clone(input);
        state.offer = { n: state.offer.n + 1, next: addDays(today, OFFER_GAP) };
        return { state, ok: true, last: state.offer.n >= OFFER_MAX };
    };

    // --- Hlídání babičkou sovou ---
    const sitsThisYear = (state, today) => Object.entries(state.sits).filter(([from, sit]) => from.slice(0, 4) === today.slice(0, 4) && !sit.i).length;
    const sitInfo = (state, today) => {
        const active = activeSit(state, today);
        const freeLeft = Math.max(0, SIT_FREE - sitsThisYear(state, today));
        return { active, freeLeft, items: balance(state).items['pomocnik-babicka-sova'] || 0, days: SIT_DAYS };
    };
    const startSit = (input, today, days = SIT_DAYS) => {
        const state = clone(input);
        if (activeSit(state, today)) return fail(input, 'Babička sova už hlídá.');
        if (has(state.sits, today)) return fail(input, 'Dnes už hlídání skončilo, další jde zítra.');
        const info = sitInfo(state, today);
        const useBabicka = info.freeLeft <= 0;
        if (useBabicka && !info.items) return fail(input, 'Hlídání zdarma letos došlo. Další s babičkou sovou.');
        if (useBabicka) useItem(state, 'pomocnik-babicka-sova');
        const length = Math.max(1, Math.min(SIT_DAYS, Math.floor(days) || SIT_DAYS));
        state.sits[today] = { to: addDays(today, length - 1), i: useBabicka ? 1 : 0 };
        return { state, ok: true, item: useBabicka };
    };
    // Předčasný konec: hlídání skončí včera (dnešek se už počítá jako běžný den)
    const endSit = (input, today) => {
        const state = clone(input);
        const active = activeSit(state, today);
        if (!active) return fail(input, 'Nikdo nehlídá.');
        if (active.from === today) delete state.sits[today];
        else state.sits[active.from].to = addDays(today, -1);
        // Potřeby se po návratu počítají ode dneška (hlídání je „pohlídalo“), v hnízdě i v krmítku
        for (const place of HOMES) {
            const id = homeId(state, place);
            if (id) for (const need of needsOf(state.c[id])) state.c[id].done[need] = maxDay(state.c[id].done[need], addDays(today, -1));
        }
        return { state, ok: true };
    };

    // --- Tržnice, sklad vajec, předání do dobrých rukou ---
    const MARKET_ITEMS = ITEM_IDS.filter(id => ITEMS[id].price);
    // Sezónní zboží (season [od, do] jako MM-DD, může jít přes Nový rok): v Tržnici jen v sezóně; bez dne vždy
    const inSeason = (id, today) => {
        const sn = ITEMS[id] && ITEMS[id].season;
        if (!sn || !isDay(today)) return true;
        const md = today.slice(5);
        return sn[0] <= sn[1] ? md >= sn[0] && md <= sn[1] : md >= sn[0] || md <= sn[1];
    };
    const marketItems = (today) => MARKET_ITEMS.filter(id => inSeason(id, today));
    const marketEggs = (state, today) => {
        const seed = state.seed || 'trh';
        return ['bezne', 'bezne', 'vzacne'].map((tier, i) => {
            const id = `t-${today}-${i}`;
            return { id, tier, price: EGG_PRICE[tier], eg: eggSpec(seed, id, tier), sold: has(state.c, id) || has(state.x, id) };
        });
    };
    const buyItem = (input, itemId, today = '') => {
        const item = ITEMS[itemId];
        if (!item || !item.price) return fail(input, 'Tohle se neprodává.');
        if (!inSeason(itemId, today)) return fail(input, 'Tohle je v Tržnici jen ve své sezóně.');
        const state = clone(input);
        const bal = balance(state);
        if (bal.feathers < item.price) return fail(input, 'Nemáš dost peříček.');
        if (item.tier === 'basic' && commonCount(bal.items) >= COMMON_CAP) return fail(input, 'Zásoba je plná.');
        // Šála a výzdoba se nespotřebují: stačí jednou
        if (item.keep && bal.items[itemId] > 0) return fail(input, 'Tohle už máš.');
        spend(state, item.price);
        const dev = ensureDevice(state);
        dev.b[itemId] = (dev.b[itemId] || 0) + 1;
        return { state, ok: true };
    };
    // target (oddíl 25): hnízdo, kam vejce dát, je-li prázdné a postavené (jinak první prázdné, jinak sklad)
    const buyEgg = (input, today, offerId, now = Date.now(), target = '') => {
        const offer = marketEggs(input, today).find(item => item.id === offerId);
        if (!offer || offer.sold) return fail(input, 'Tohle vejce už je pryč.');
        const state = clone(input);
        if (balance(state).feathers < offer.price) return fail(input, 'Nemáš dost peříček.');
        // Do prázdného hnízda (s více hnízdy do prvního prázdného), jinak do skladu
        const free = NESTS.includes(target) && siteBuilt(state, target) && !homeId(state, target) ? target : freeHome(state, 'nest');
        const toNest = Boolean(free);
        if (!toNest && stored(state).length >= STORE_MAX) return fail(input, `Sklad je plný (${STORE_MAX} vajec).`);
        spend(state, offer.price);
        addCreature(state, offerId, newCreature(offer.eg, today, toNest ? free : 'sklad', now));
        state.start = state.start || today;
        return { state, ok: true, toNest, place: toNest ? free : 'sklad' };
    };
    // Vejce ze skladu do hnízda (v hnízdě může být jen nevylíhnuté vejce, to se vymění do skladu) a čekající sovička zpět do hnízda.
    // Vánoční tvor (vejce i mládě) jde do Vánočního krmítka se stejnými pravidly; vrací i place, kam šel.
    // target (oddíl 25): do kterého hnízda; bez něj první prázdné postavené hnízdo (jinak hnízdo v dubu s dosavadními pravidly výměny)
    const moveToNest = (input, id, today, now = Date.now(), target = '') => {
        const state = clone(input);
        const c = state.c[id];
        if (!c || (c.w !== 'sklad' && c.w !== 'wait')) return fail(input, 'Tohle nejde.');
        const kind = placeOf(c);
        const place = HOMES.includes(target) ? target : freeHome(state, kind) || kind;
        if (kindOf(place) !== kind) return fail(input, kind === 'krmitko' ? 'Tenhle tvor bydlí ve Vánočním krmítku.' : 'V krmítku bydlí jen Vánoční tvor.');
        if (!siteBuilt(state, place)) return fail(input, 'Tohle hnízdo ještě není postavené.');
        const current = homeId(state, place);
        if (current) {
            const other = state.c[current];
            if (place === 'krmitko') {
                if (isAdult(other)) return fail(input, 'V krmítku bydlí dospělý hýlek. Nejdřív ho pošli do Sovího lesa.');
                if (other.hatched) return fail(input, 'V krmítku už je mládě.');
            } else {
                const sp = isCreatureSp(other.sp) ? SPECIES[other.sp] : null;
                const who = sp ? sp.say || sp.short.toLowerCase() : '';
                if (isAdult(other)) return fail(input, sp ? `V hnízdě ${isMasc(other) ? `bydlí dospělý ${who}. Nejdřív ho` : `bydlí dospělá ${who}. Nejdřív ji`} pošli do Sovího lesa.` : 'V hnízdě je dospělá sova. Nejdřív ji pošli do Sovího lesa.');
                if (other.hatched) return fail(input, sp ? 'V hnízdě už je mládě.' : 'V hnízdě už je sovička.');
            }
            other.w = 'sklad'; other.st = today; other.at = now;
        }
        if (c.w === 'wait') for (const need of needsOf({ ...c, w: place })) c.done[need] = maxDay(c.done[need], addDays(today, -1));
        else c.got = maxDay(c.got, addDays(today, -1));
        c.w = place; c.st = ''; c.at = now;
        // Oddíl 30: vzácné a super vzácné vejce dostane kartu hned, jak leží v hnízdě (ne až při dalším usazení)
        if (!c.hatched && EGG_CARD_TIERS.includes(eggTier(c)) && !(c.ke && c.ke.e)) rollExtraCard(state, id, 'e', today);
        return { state, ok: true, place };
    };
    // Dospělá z hnízda do Sovího lesa (hnízdo pak zůstane prázdné) a zpátky do prázdného hnízda (nebo výměnou za dospělou v hnízdě)
    const sendToForest = (input, id, now = Date.now()) => {
        const state = clone(input);
        const c = state.c[id];
        if (!c || !inHome(c) || !isAdult(c)) return fail(input, c && isCreatureSp(c.sp) ? 'Do Sovího lesa může jen dospělý tvor.' : 'Do Sovího lesa může jen dospělá sova.');
        c.w = 'forest'; c.at = now; c.pe = -1; c.peAt = now;
        return { state, ok: true };
    };
    // Z lesa domů: sova do hnízda, Vánoční tvor do Vánočního krmítka (id = kdo jde domů; bez id se ptá na hnízdo). S více hnízdy
    // (oddíl 25) do prvního prázdného, jinak do prvního, kde sedí dospělý (vymění se); place = konkrétní místo
    const homeFor = (state, id = '', place = '') => {
        const kind = id && state.c[id] ? placeOf(state.c[id]) : 'nest';
        const places = (place ? [place] : kind === 'krmitko' ? ['krmitko'] : builtNests(state)).filter(p => HOMES.includes(p) && kindOf(p) === kind && siteBuilt(state, p));
        return places.find(p => !homeId(state, p)) || places.find(p => isAdult(state.c[homeId(state, p)])) || '';
    };
    const canBringHome = (state, id = '', place = '') => Boolean(homeFor(state, id, place));
    const bringHome = (input, id, today, now = Date.now(), target = '') => {
        const state = clone(input);
        const c = state.c[id];
        if (!c || c.w !== 'forest') return fail(input, 'Tahle sova v lese není.');
        const place = homeFor(state, id, target);
        if (!place) return fail(input, placeOf(c) === 'krmitko' ? 'Krmítko není prázdné.' : 'Hnízdo není prázdné.');
        const current = homeId(state, place);
        if (current) { state.c[current].w = 'forest'; state.c[current].at = now; state.c[current].pe = -1; state.c[current].peAt = now; }
        c.w = place; c.at = now; c.adult = c.adult || today; c.pe = -1; c.peAt = now;
        return { state, ok: true, swapped: current, place };
    };
    const sellPrice = (c) => {
        const tier = eggTier(c);
        if (!c.hatched) return tier === 'super' ? 150 : tier === 'vzacne' ? 60 : 20;
        return 20 + 10 * phaseOf(c) + (tier === 'super' ? 100 : tier === 'vzacne' ? 40 : 0);
    };
    const canSell = (c) => Boolean(c) && (c.w === 'sklad' || c.w === 'wait' || (inHome(c) && phaseOf(c) < 5));
    const sell = (input, id, today, now = Date.now()) => {
        const state = clone(input);
        const c = state.c[id];
        if (!canSell(c)) return fail(input, 'Tohle nejde předat.');
        const price = sellPrice(c);
        grant(state, `prodej|${id}`, today, { f: price });
        c.w = 'memory'; c.end = 'given'; c.endDay = today; c.endCare = lastCare(c); c.at = now; c.st = '';
        return { state, ok: true, feathers: price };
    };

    // Vypuštění do divočiny: dospělá sova z lesa odletí natrvalo (vzpomínka zůstane), na rozloučenou nechá pár peříček
    const RELEASE_FEATHERS = { bezne: 15, vzacne: 30, super: 60 };
    const release = (input, id, today, now = Date.now()) => {
        const state = clone(input);
        const c = state.c[id];
        if (!c || c.w !== 'forest') return fail(input, 'Tahle sova v lese není.');
        const out = grant(state, `divocina|${id}`, today, { f: RELEASE_FEATHERS[eggTier(c)] });
        c.w = 'memory'; c.end = 'wild'; c.endDay = today; c.endCare = lastCare(c); c.at = now; c.st = '';
        return { state, ok: true, feathers: out ? out.f || 0 : 0 };
    };

    // --- Prodej předmětů v Tržnici (docs/SOVICKA.md oddíl 36, bez serveru): cokoli ze zásoby za SELL_RATE nákupní ceny (zaokrouhleně,
    // aspoň 1 peříčko), takže koupit a hned prodat se nevyplatí. Věci, které se koupit nedají, mají hodnotu SELL_VALUE (lepší věci
    // z odměn), materiál na stavbu MAT_SELL za kus. Předmět ubere počítadlo spotřeby zařízení (dev.u, jako použití), peříčka jsou
    // odměna pod jedinečným klíčem trhp|<zařízení>|<čas> (sloučení zařízení ji vezme jednou, nic se nezdvojí). Ozdoba, která visí
    // v hnízdě či krmítku (state.dz), se neprodá, dokud ji hráč nesundá.
    const SELL_RATE = 0.7;
    const SELL_VALUE = { lekarnicka: 25, 'zlaty-pamlsek': 20, vitaminy: 20, 'teply-kamen': 20, 'pomocnik-babicka-sova': 40 };
    const MAT_SELL = 2;
    const SELL_MAX = 99;
    const itemSellPrice = (id) => {
        const item = has(ITEMS, id) ? ITEMS[id] : null;
        if (!item) return 0;
        if (item.mat) return MAT_SELL;
        const value = item.price || SELL_VALUE[id] || 0;
        return value ? Math.max(1, Math.round(value * SELL_RATE)) : 0;
    };
    const decoPlaced = (state, id) => Object.values(state.dz || {}).includes(id);
    const SELL_TIERS = ['basic', 'lek', 'better', 'vybava', 'deco', 'mat'];
    // Co jde prodat: [{ id, n (kolik má), price (za kus), placed (ozdoba visí) }] v pořadí jídlo a péče, léky, lepší věci, výbava,
    // výzdoba, materiál
    const sellList = (state) => {
        const items = balance(state).items;
        return ITEM_IDS.filter(id => items[id] > 0 && itemSellPrice(id) > 0)
            .sort((a, b) => SELL_TIERS.indexOf(ITEMS[a].tier) - SELL_TIERS.indexOf(ITEMS[b].tier) || ITEM_IDS.indexOf(a) - ITEM_IDS.indexOf(b))
            .map(id => ({ id, n: items[id], price: itemSellPrice(id), placed: decoPlaced(state, id) }));
    };
    // opts.takeDown = ozdobu, která visí, při prodeji sundat (okno prodeje to řekne předem)
    const sellItem = (input, itemId, count, today, now = Date.now(), opts = {}) => {
        const price = itemSellPrice(itemId);
        if (!price) return fail(input, 'Tohle se prodat nedá.');
        const have = balance(input).items[itemId] || 0;
        const n = Math.floor(Number(count));
        if (!have) return fail(input, 'Tohle v zásobě nemáš.');
        if (!Number.isFinite(n) || n < 1 || n > Math.min(have, SELL_MAX)) return fail(input, 'Tolik kusů nemáš.');
        if (decoPlaced(input, itemId) && !opts.takeDown) return fail(input, 'Ozdoba visí v hnízdě. Nejdřív ji sundej (Víc, Výzdoba).');
        const state = clone(input);
        if (decoPlaced(state, itemId)) {
            const dz = Object.fromEntries(Object.entries(state.dz).filter(([, id]) => id !== itemId));
            if (Object.keys(dz).length) state.dz = dz; else delete state.dz;
            state.dzAt = now;
        }
        const dev = ensureDevice(state);
        const stamp = Math.max(0, Math.floor(now)).toString(36);
        let key = `trhp|${state.me}|${stamp}`;
        for (let k = 1; has(state.g, key); k++) key = `trhp|${state.me}|${stamp}-${k}`;
        const out = grant(state, key, today, { f: price * n });
        if (!out) return fail(input, 'Teď to nejde. Zkus to znovu.');
        dev.u[itemId] = (dev.u[itemId] || 0) + n;
        return { state, ok: true, feathers: price * n, n, key };
    };

    // --- Výměny mezi hráči (docs/SOVICKA.md oddíl 33): dar vejce nebo dospělého tvora kamarádovi. Za vypínačem TRADE_ON (vypnuto,
    // dokud na serveru nejsou tabulka nest_gifts a funkce nest_gift_*; ve vývojářském režimu jde zapnout na zkoušku). Tady jen čisté
    // funkce: co poslat (prepareGift), odebrání po potvrzení serveru (giftOut), přijetí dárku pod pevným klíčem (giftIn), návrat
    // nepřijatého dárku (giftBack) a srovnání se seznamem ze serveru (reconcileGifts). Síť a okna má nest-ui.js.
    const TRADE_ON = false;
    // Limity: kolik dárků denně (hlídá i server), kolik dní nejde dál darovat, co hráč dostal, a za kolik dní se nepřijatý dárek vrátí
    const GIFT_DAY_MAX = 3;
    const GIFT_REGIFT_DAYS = 30;
    const GIFT_EXPIRE_DAYS = 30;
    const GIFT_PAYLOAD_V = 1;
    const GIFT_ID = /^[a-z0-9-]{8,64}$/;
    // Darovat jde vejce ve skladu a dospělého tvora ze Sovího lesa (mladý tvor potřebuje péči, v hnízdě se nepředává)
    const giftKind = (c) => (!c ? '' : !c.hatched && c.w === 'sklad' ? 'egg' : c.hatched && c.w === 'forest' && isAdult(c) ? 'tvor' : '');
    // Vzácnost, kvůli které se dar potvrzuje ještě jednou: legendární, sváteční, nebo super vzácné vejce či tvor; '' = běžný dar
    const LEGEND_SP = Object.values(SUPER_EGGS).filter(egg => egg.legend).map(egg => egg.sp);
    const giftSpecial = (c) => {
        if (!c) return '';
        if (isLegendEgg(c.eg) || LEGEND_SP.includes(c.sp)) return 'legend';
        if ((isSuperEgg(c.eg) && EGG_SHAPES[c.eg.s].season) || (SPECIES[c.sp] && SPECIES[c.sp].season)) return 'season';
        if (isSuperEgg(c.eg) || isSuperSp(c.sp)) return 'super';
        return '';
    };
    // Kolik dárků hráč dnes daroval (podle vzpomínek; přesný počet a limit hlídá server)
    const giftsToday = (state, today) => Object.values(state.c).filter(c => c.end === 'gift' && c.endDay === today).length;
    const shortDay = (day) => { const [, m, d] = day.split('-').map(Number); return `${d}. ${m}.`; };
    // mode 'trade' = nabídka výměny dvou tvorů (stejná pravidla, jiná slova a vlastní denní limit), 'accept' = tvor, kterého hráč
    // dává při přijetí výměny (bez denního limitu)
    const giftCheck = (state, id, today, mode = 'gift') => {
        const c = state.c[id];
        const verb = mode === 'gift' ? 'Darovat' : mode === 'market' ? 'Prodat' : 'Vyměnit';
        const low = verb.toLowerCase();
        if (!c || c.w === 'memory') return 'Tenhle tvor tu už není.';
        if (!isReadySp(c.sp || 'sycek')) return `Tenhle tvor se zatím ${low} nedá.`;
        // Oddíl 34 (verze 2): na burzu jde každý tvor (vejce, mladý tvor z hnízda či krmítka, dospělý); dar a výměna dál jen vejce
        // ze skladu a dospělý z lesa
        if (mode !== 'market' && !giftKind(c)) {
            if (!c.hatched) return `${verb} jde vejce ze skladu.`;
            return isAdult(c) ? `${verb} jde tvor ze Sovího lesa. Nejdřív ho pošli do lesa.` : `Mladý tvor potřebuje tvou péči. ${verb} jde až dospělý tvor ze Sovího lesa.`;
        }
        if (cardEscrow(c).length) return 'Karta tohoto tvora je na burze. Nejdřív ji stáhni z burzy.';
        if (c.dr && dayNum(today) - dayNum(c.dr) < GIFT_REGIFT_DAYS) return `${mode === 'gift' ? 'Dárek od kamaráda jde darovat dál' : mode === 'market' ? 'Tvora od jiného hráče jde prodat' : 'Tvora od kamaráda jde vyměnit'} až od ${shortDay(addDays(c.dr, GIFT_REGIFT_DAYS))}`;
        if (mode === 'accept') return '';
        if (mode === 'market') return marketLimits(state, today);
        if (mode === 'trade') { if (tradesToday(state, today) >= TRADE_DAY_MAX) return `Dnes už jsou nabídnuté všechny ${TRADE_DAY_MAX} výměny. Další zítra.`; }
        else if (giftsToday(state, today) >= GIFT_DAY_MAX) return `Dnes jsou rozdané všechny ${GIFT_DAY_MAX} dárky. Další zítra.`;
        return '';
    };
    const canGift = (state, id, today) => { const why = giftCheck(state, id, today); return { ok: !why, reason: why }; };
    // Klíč dárku: id tvora a otisk ze semínka a dne, kdy ho hráč dostal (stejný na všech zařízeních po sloučení, ať server dar
    // nezapíše dvakrát; tvor, který se jako dárek vrátil, dostane nový)
    const giftKey = (state, id) => {
        const c = state.c[id];
        return `${String(id).slice(0, 40)}-${hash(`${state.seed || 'vymena'}|${id}|${(c && (c.dr || c.got)) || ''}`).toString(36)}`;
    };
    // Co se pošle: kopie tvora bez péče, nemocí, místa a údajů o darech (příjemce ji vyčistí jako cizí vstup, cleanCreature);
    // dospělému se dny růstu sečtou do gn
    const giftSnapshot = (c) => {
        const out = clone(c);
        for (const key of ['dr', 'od', 'gk', 'kd', 'tz', 'mk', 'st', 'pet']) delete out[key];
        if (c.hatched) { out.gn = Math.min(1000, growth(c)); out.grown = []; out.boost = []; }
        out.done = {}; out.sick = {}; out.cured = {};
        out.w = c.hatched ? 'forest' : 'sklad'; out.at = 0; out.pe = -1; out.peAt = 0; out.end = ''; out.endDay = ''; out.endCare = '';
        return out;
    };
    // Nabídka daru pro server: { ok, key, creature, kind, special, payload } nebo { ok: false, reason }
    const prepareGift = (state, id, today) => {
        const why = giftCheck(state, id, today);
        if (why) return { ok: false, reason: why };
        const c = state.c[id];
        return { ok: true, key: giftKey(state, id), creature: id, kind: giftKind(c), special: giftSpecial(c), payload: { v: GIFT_PAYLOAD_V, c: giftSnapshot(c) } };
    };
    // Po potvrzení serveru: tvor u odesílatele zmizí, zůstane vzpomínka „Darováno“. Bez potvrzení serveru se nevolá. Opakované
    // volání se stejným klíčem nic nezmění. gift = { id (tvor), key, to (jméno kamaráda) }
    const sendOut = (input, gift, today, now, end) => {
        const c = input.c[gift && gift.id];
        if (!c) return fail(input, 'Tenhle tvor tu už není.');
        if (c.end === end && (!gift.key || !c.gk || c.gk === gift.key)) return { state: input, ok: true, changed: false };
        if (c.w === 'memory') return fail(input, 'Tenhle tvor tu už není.');
        const state = clone(input);
        const out = state.c[gift.id];
        out.w = 'memory'; out.end = end; out.endDay = today; out.endCare = lastCare(out); out.at = now; out.st = ''; out.pe = -1;
        if (gift.key && GIFT_KEY.test(gift.key)) out.gk = gift.key;
        const kd = cleanGiftName(gift.to);
        if (kd) out.kd = kd;
        for (const role of ['pt', 'gd']) if (state[role] === gift.id) { state[role] = ''; state[`${role}At`] = now; }
        return { state, ok: true, changed: true };
    };
    const giftOut = (input, gift, today, now = Date.now()) => sendOut(input, gift, today, now, 'gift');
    // Tvor z dárku (payload ze serveru, cizí vstup): jen vejce, nebo dospělý (z burzy i mladý tvor, young); null = neplatný
    const giftCreature = (payload, young = false) => {
        if (!isObject(payload) || payload.v !== GIFT_PAYLOAD_V) return null;
        const c = cleanCreature(payload.c);
        if (!c || !isReadySp(c.sp || 'sycek')) return null;
        if (c.hatched && !c.sp) return null;
        if (c.hatched && !young && !(growth(c) >= growOf(c.sp)[5])) return null;
        for (const key of ['dr', 'od', 'gk', 'kd', 'tz', 'mk']) delete c[key];
        c.end = ''; c.endDay = ''; c.endCare = '';
        return c;
    };
    // Náhled dárku do schránky: { c, kind, special, title }; null = neplatný dárek
    const giftView = (payload) => {
        const c = giftCreature(payload);
        if (!c) return null;
        return { c, kind: c.hatched ? 'tvor' : 'egg', special: giftSpecial(c), title: c.hatched ? (c.name || SPECIES[c.sp].short) : eggName(c.eg) };
    };
    // Kam přijde tvor z dárku, výměny či burzy, nebo vrácený z úschovy: vejce do skladu, dospělý do Sovího lesa, mladý tvor (oddíl 34,
    // verze 2) do volného hnízda (Vánoční tvor do krmítka), jinak čeká u babičky sovy. Mladému tvorovi se péče počítá od včerejška, ať
    // nepřijde hladový ani zanedbaný; nemoci a dosavadní péče jdou s ním
    const arrive = (state, c, today) => {
        if (!c.hatched) { c.w = 'sklad'; c.st = today; return; }
        c.st = '';
        if (isAdult(c)) { c.w = 'forest'; return; }
        c.w = freeHome(state, placeOf(c)) || 'wait';
        for (const need of OWL_NEEDS) c.done[need] = maxDay(c.done[need], addDays(today, -1));
    };
    // Id přijatého tvora: původní, je-li volné (nebo jde o vlastní darovanou vzpomínku, ta se vrací), jinak odvozené z id dárku
    // (stejné na všech zařízeních, takže se tvor po sloučení nezdvojí)
    // (avoid = klíč vlastní nabídky v téže výměně: ta vzpomínka zůstane a tvor dostane odvozené id)
    const incomingId = (state, id, giftId, avoid = '') => {
        const mine = state.c[id];
        if (ID.test(id) && !has(state.x, id) && (!mine || (mine.w === 'memory' && ['gift', 'trade'].includes(mine.end) && !(avoid && mine.gk === avoid)))) return id;
        return `${String(id).replace(/[^a-z0-9-]/g, '').slice(0, 30) || 'dar'}-${hash(`dar|${giftId}`).toString(36)}`;
    };
    // Přijetí dárku (až po potvrzení serveru, nest_gift_claim). gift = { id (id dárku na serveru), from (jméno), creature (původní id),
    // payload }. Pevný klíč vym|<id dárku>: podruhé (druhé zařízení, ztracená odpověď) nic nepřidá. Vejce jde do skladu (i nad limit,
    // nevychladne), dospělý do Sovího lesa. Vrací { state, ok, id, fresh }
    const giftIn = (input, gift, today, now = Date.now()) => receive(input, gift, today, now, 'vym', '');
    // Společné přijetí dárku, tvora z výměny i z burzy: prefix klíče odměny ('vym' dárek, 'vymt' výměna, 'burzak' koupě na burze)
    const RECEIVE_WORDS = { vym: ['Neplatný dárek.', 'Dárek se nepodařilo přečíst.'], vymt: ['Neplatná výměna.', 'Výměnu se nepodařilo přečíst.'], burzak: ['Neplatná nabídka.', 'Nabídku se nepodařilo přečíst.'] };
    const receive = (input, gift, today, now, prefix, avoid) => {
        const gid = String((gift && gift.id) || '').toLowerCase();
        const what = RECEIVE_WORDS[prefix] || RECEIVE_WORDS.vymt;
        if (!GIFT_ID.test(gid)) return fail(input, what[0]);
        const key = `${prefix}|${gid}`;
        const cid = incomingId(input, String(gift.creature || 'dar'), prefix === 'vym' ? gid : `${prefix}-${gid}`, avoid);
        if (has(input.g, key)) return { state: input, ok: true, id: cid, fresh: false };
        const c = giftCreature(gift.payload, Boolean(gift.young));
        if (!c) return fail(input, what[1]);
        const state = clone(input);
        const old = state.c[cid];
        delete state.c[cid];
        arrive(state, c, today);
        c.at = now; c.pe = -1; c.peAt = now; c.dr = today;
        const od = cleanGiftName(gift.from);
        if (od) c.od = od;
        // Vlastní tvor se vrací: zůstane mu všechno, co měl (karty, moudrost, objevy), z dárku se přidá, co mezitím získal u kamaráda
        const out = old ? { ...mergeCreature({ ...old, end: '', at: 0 }, c), w: c.w, at: now, pe: -1, peAt: now, end: '', endDay: '', endCare: '', st: c.st, dr: today, done: c.done } : c;
        delete out.gk; delete out.kd; delete out.od;
        if (od) out.od = od;
        state.c[cid] = out;
        grant(state, key, today, {});
        return { state, ok: true, id: cid, fresh: true };
    };
    // Nepřijatý dárek (odmítnutý, nebo po GIFT_EXPIRE_DAYS dnech) se vrací odesílateli: vzpomínka „Darováno“ s klíčem dárku ožije.
    // gift = { id, key, creature, payload }; pevný klíč vymz|<id dárku>
    const giftBack = (input, gift, today, now = Date.now()) => {
        const gid = String((gift && gift.id) || '').toLowerCase();
        if (!GIFT_ID.test(gid)) return fail(input, 'Neplatný dárek.');
        const key = `vymz|${gid}`;
        if (has(input.g, key)) return { state: input, ok: true, id: gift.creature, fresh: false };
        const c = input.c[gift.creature];
        if (c && c.end === 'gift' && (!gift.key || !c.gk || c.gk === gift.key)) {
            const state = clone(input);
            const out = state.c[gift.creature];
            out.w = out.hatched ? 'forest' : 'sklad'; out.end = ''; out.endDay = ''; out.endCare = ''; out.at = now; out.pe = -1; out.peAt = now;
            if (!out.hatched) out.st = today;
            out.tz = today;
            delete out.gk; delete out.kd;
            grant(state, key, today, {});
            return { state, ok: true, id: gift.creature, fresh: true };
        }
        // Tvor je u odesílatele zpátky (jiné zařízení už ho vrátilo): jen se zapíše klíč
        if (c && c.w !== 'memory') { const state = clone(input); grant(state, key, today, {}); return { state, ok: true, id: gift.creature, fresh: false }; }
        // Vzpomínka chybí: tvor se vrátí z kopie v dárku
        const back = giftIn(input, { id: gid, creature: gift.creature, payload: gift.payload, from: '' }, today, now);
        if (!back.ok) return back;
        const state = back.fresh ? back.state : clone(back.state);
        delete state.g[`vym|${gid}`];
        if (state.c[back.id]) { delete state.c[back.id].dr; state.c[back.id].tz = today; }
        grant(state, key, today, {});
        return { state, ok: true, id: back.id, fresh: true };
    };
    // Srovnání se seznamem ze serveru (nest_gift_inbox): out = moje odeslané dary (tvor zmizí i na zařízení, kde se o daru neví),
    // got = dárky, které jsem přijal (přijetí prošlo, ale odpověď se ztratila), back = vrácené, které jsem si vzal zpět.
    // Řádek: { id, key, creature, to, from, payload, status }. Vrací { state, changed, got: [id nově přidaných tvorů] }
    const reconcileGifts = (input, data, today, now = Date.now()) => {
        let state = input;
        let changed = false;
        const got = [];
        const list = (name) => (isObject(data) && Array.isArray(data[name]) ? data[name].slice(0, 200) : []);
        for (const row of list('out')) {
            if (!isObject(row) || row.status === 'returned') continue;
            const c = state.c[row.creature];
            // Tvor, který se mi mezitím vrátil jako nový dárek, má jiný klíč: starý odeslaný dar se ho netýká
            if (!c || c.w === 'memory' || (row.key && giftKey(state, row.creature) !== row.key)) continue;
            const r = giftOut(state, { id: row.creature, key: row.key, to: row.to }, today, now);
            if (r.ok && r.changed) { state = r.state; changed = true; }
        }
        for (const row of list('got')) {
            if (!isObject(row)) continue;
            const r = giftIn(state, row, today, now);
            if (r.ok && r.fresh) { state = r.state; changed = true; got.push(r.id); }
        }
        for (const row of list('back')) {
            if (!isObject(row) || row.status !== 'returned') continue;
            const r = giftBack(state, row, today, now);
            if (r.ok && r.state !== state) { state = r.state; changed = true; }
        }
        return { state, changed, got };
    };

    // --- Výměna dvou tvorů (oddíl 33, za vypínačem TRADE_ON): hráč A nabídne vejce ze skladu nebo dospělého z lesa a buď si řekne
    // o konkrétního tvora kamaráda B (seznam z Hnízda B uloženého v účtu), nebo nechá výběr na B. Nabídnutý tvor u A hned zmizí
    // (vzpomínka end 'trade' s klíčem nabídky, „úschova“), aby ho nešlo mezitím darovat, prodat ani nabídnout dvakrát. B přijme
    // tak, že vybere svého tvora; server obě strany zapíše v jedné transakci (nest_trade_accept). Obě aplikace pak tvory srovnají
    // podle seznamu ze serveru (reconcileTrades): přijetí pod pevným klíčem vymt|<id výměny>, návrat nevyřízené nabídky (zrušená,
    // odmítnutá, po TRADE_EXPIRE_DAYS dnech propadlá) pod klíčem vymtz|<id výměny>. Stejná pravidla jako dar (jen přátelé, 30 dní
    // nejde dál, vzácné s potvrzením).
    const TRADE_DAY_MAX = 3;
    const TRADE_EXPIRE_DAYS = 7;
    const TRADE_OPEN_MAX = 5;
    const tradesToday = (state, today) => Object.values(state.c).filter(c => c.end === 'trade' && c.endDay === today).length;
    const canTrade = (state, id, today) => { const why = giftCheck(state, id, today, 'trade'); return { ok: !why, reason: why }; };
    // Klíč nabídky (a klíč tvora, kterého B dává): jiný otisk než u daru, stejný na všech zařízeních
    const tradeKey = (state, id) => {
        const c = state.c[id];
        return `${String(id).slice(0, 40)}-t${hash(`vymt|${state.seed || 'vymena'}|${id}|${(c && (c.dr || c.got)) || ''}|${(c && c.tz) || ''}`).toString(36)}`;
    };
    const prepareTrade = (state, id, today) => {
        const why = giftCheck(state, id, today, 'trade');
        if (why) return { ok: false, reason: why };
        const c = state.c[id];
        return { ok: true, key: tradeKey(state, id), creature: id, kind: giftKind(c), special: giftSpecial(c), payload: { v: GIFT_PAYLOAD_V, c: giftSnapshot(c) } };
    };
    // Tvor odchází do výměny (nabídka A po potvrzení serveru, nebo tvor B po přijetí): vzpomínka end 'trade' s klíčem a jménem kamaráda
    const tradeOut = (input, item, today, now = Date.now()) => sendOut(input, item, today, now, 'trade');
    // Tvor z výměny přichází (pevný klíč vymt|<id výměny>): trade = { id (výměna), from (jméno), creature (původní id), payload,
    // avoid (klíč mého tvora v téže výměně) }
    const tradeIn = (input, trade, today, now = Date.now()) => receive(input, trade, today, now, 'vymt', String((trade && trade.avoid) || ''));
    // Nevyřízená nabídka se vrací (zrušená, odmítnutá, propadlá): vzpomínka s klíčem nabídky ožije, tz = den návratu. Pevný klíč
    // vymtz|<id výměny>. trade = { id, key, creature, payload }
    const tradeBack = (input, trade, today, now = Date.now()) => comeBack(input, trade, today, now, 'vymtz', 'trade');
    // Návrat z úschovy (výměna: prefix vymtz, konec trade; burza: burzaz, burza)
    const comeBack = (input, trade, today, now, prefix, end) => {
        const tid = String((trade && trade.id) || '').toLowerCase();
        if (!GIFT_ID.test(tid)) return fail(input, end === 'trade' ? 'Neplatná výměna.' : 'Neplatná nabídka.');
        const key = `${prefix}|${tid}`;
        if (has(input.g, key)) return { state: input, ok: true, id: trade.creature, fresh: false };
        const c = input.c[trade.creature];
        const state = clone(input);
        if (c && c.end === end && (!trade.key || !c.gk || c.gk === trade.key)) {
            const out = state.c[trade.creature];
            out.w = 'memory';
            arrive(state, out, today);
            out.end = ''; out.endDay = ''; out.endCare = ''; out.at = now; out.pe = -1; out.peAt = now; out.tz = today;
            delete out.gk; delete out.kd;
            grant(state, key, today, {});
            return { state, ok: true, id: trade.creature, fresh: true };
        }
        // Tvor je zpátky jinak (jiné zařízení), nebo je to už jiný příběh (další nabídka, prodej): jen se zapíše klíč
        if (c) { grant(state, key, today, {}); return { state, ok: true, id: trade.creature, fresh: false }; }
        // Vzpomínka chybí úplně: tvor se vrátí z kopie v nabídce
        const cr = giftCreature(trade.payload, end === 'burza');
        const cid = String(trade.creature || '');
        if (!cr || !ID.test(cid) || has(state.x, cid)) return fail(input, end === 'trade' ? 'Výměnu se nepodařilo přečíst.' : 'Nabídku se nepodařilo přečíst.');
        arrive(state, cr, today);
        cr.at = now; cr.pe = -1; cr.peAt = now; cr.tz = today;
        state.c[cid] = cr;
        grant(state, key, today, {});
        return { state, ok: true, id: cid, fresh: true };
    };
    const TRADE_OPEN = ['offered', 'accepted'];
    const TRADE_BACK = ['declined', 'cancelled', 'expired'];
    // Srovnání se serverem (nest_trade_inbox): out = moje nabídky (úschova, po přijetí tvor od kamaráda, nevyřízené zpět), acc = výměny,
    // které jsem přijal (můj tvor pryč, kamarádův u mě). Řádek: { id, key, creature, from, to, payload, status, want, back_key,
    // back_creature, back_payload }. Vrací { state, changed, got: [id nově přidaných tvorů] }
    const reconcileTrades = (input, data, today, now = Date.now()) => {
        let state = input;
        let changed = false;
        const got = [];
        const list = (name) => (isObject(data) && Array.isArray(data[name]) ? data[name].slice(0, 200) : []);
        const take = (r, isNew = false) => { if (r.ok && r.state !== state) { state = r.state; changed = true; if (isNew && r.fresh) got.push(r.id); } };
        const leave = (id, key, to) => {
            const c = state.c[id];
            if (!c || c.w === 'memory' || (key && tradeKey(state, id) !== key)) return;
            take(sendOut(state, { id, key, to }, today, now, 'trade'));
        };
        for (const row of list('out')) {
            if (!isObject(row)) continue;
            if (TRADE_OPEN.includes(row.status)) leave(row.creature, row.key, row.to);
            if (row.status === 'accepted' && row.back_payload) take(tradeIn(state, { id: row.id, from: row.to, creature: row.back_creature, payload: row.back_payload, avoid: row.key }, today, now), true);
            if (TRADE_BACK.includes(row.status)) take(tradeBack(state, row, today, now));
        }
        for (const row of list('acc')) {
            if (!isObject(row) || row.status !== 'accepted') continue;
            leave(row.back_creature, row.back_key, row.from);
            take(tradeIn(state, { id: row.id, from: row.from, creature: row.creature, payload: row.payload, avoid: row.back_key }, today, now), true);
        }
        return { state, changed, got };
    };
    // Co může hráč dát při přijetí výměny: vejce ze skladu a dospělí z lesa, kteří projdou pravidly (id v pořadí lesa a skladu)
    const tradeable = (state, today) => [...forest(state), ...stored(state)].filter(id => !giftCheck(state, id, today, 'accept'));

    // --- Výměna karet (docs/SOVICKA.md oddíl 33b, za vypínačem TRADE_ON): hráč nabídne příteli kartu za kartu. Karta je karta ze Sbírky
    // karet (state.sb, odkaz sb:<klíč>) nebo jeden styl karty živého tvora (c.kr.s, odkaz kr:<id tvora>:<styl>). Postup jako výměna
    // tvorů: nabídnutá karta jde po potvrzení serveru do úschovy (sbírka: state.kx[<klíč nabídky>], karta tvora: c.kr.g), po přijetí
    // zůstane pryč, po odmítnutí, zrušení či propadnutí (7 dní) se vrátí (b: 1, pevný klíč vymkz|<id výměny>). Přijatá karta jde vždy do
    // Sbírky karet příjemce pod klíčem vymk|<id výměny>#0 (z: 1, původ „Z výměny“, pevný klíč odměny vymk|<id výměny>). Tvor si nechá
    // aspoň jednu kartu; když odejde nasazená, nasadí se nejvzácnější zbylá. Obsah karty bere server z Hnízda v účtu (blok 59).
    const CARD_TRADE_DAY_MAX = 3;
    const CARD_TRADE_OPEN_MAX = 5;
    const CARD_REGIFT_DAYS = 30;
    const CARD_REF = /^(sb:((liga|mistr|serie|dnes-serie|zlata)\|[a-z0-9-]{1,40}#[0-4]|burza\|[0-9a-f-]{36}|vymk\|[a-z0-9-]{8,64}#0)|kr:[a-z0-9-]{1,40}:[a-z0-9-]{2,24})$/;
    const KX_MAX = 400;
    const cleanKx = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        const list = Object.entries(raw).filter(([k, e]) => GIFT_KEY.test(k) && isObject(e) && typeof e.r === 'string' && SB_KEY.test(e.r) && isDay(e.d));
        for (const [k, e] of list.sort((a, b) => (a[1].d < b[1].d ? 1 : a[1].d > b[1].d ? -1 : a[0] < b[0] ? -1 : 1)).slice(0, KX_MAX)) {
            out[k] = { r: e.r, d: e.d, ...(e.b === 1 ? { b: 1 } : {}), ...(e.a === 1 ? { a: 1 } : {}) };
        }
        return out;
    };
    const mergeKx = (a, b) => {
        const out = clone(b || {});
        for (const [k, e] of Object.entries(a || {})) {
            if (!out[k]) out[k] = clone(e);
            else if (e.b === 1) out[k].b = 1;
        }
        return cleanKx(out);
    };
    // Úschova karet (výměna i burza se navzájem vidí): karta ze sbírky ve výměně (state.kx bez návratu b) nebo na burze či prodaná
    // (state.sbb bez návratu z); styl karty tvora ve výměně (c.kr.g bez b) nebo na burze či prodaný (c.kr.b bez z). Karta v jedné
    // úschově nejde nabídnout do druhé a ve sbírce ani v albu není vidět.
    const sbInTrade = (state, key) => Object.values(state.kx || {}).some(e => e.r === key && !e.b);
    const sbOnMarket = (state, key) => Boolean(state.sbb && state.sbb[key] && !state.sbb[key].z);
    const sbHidden = (state, key) => sbInTrade(state, key) || sbOnMarket(state, key);
    const styleInTrade = (c, s) => Boolean(c && c.kr && (c.kr.g || []).some(e => !e.b && e.s === s) && !(c.kr.s || {})[s]);
    const styleOnMarket = (c, s) => Boolean(c && c.kr && Cards.marketCards(c.kr).some(e => e.s === s) && !(c.kr.s || {})[s]);
    // Nasazený styl, který odešel výměnou: nasadí se nejvzácnější zbylý (stejně jako po sloučení luxusní karty)
    const fixWorn = (c) => {
        if (!c || !c.card || !c.kr || !(c.kr.g || []).some(e => !e.b && e.s === c.card) || (c.kr.s || {})[c.card]) return;
        const owned = Cards.ownedStyles(c.kr);
        const best = owned.sort((p, q) => (Cards.tierIndex(Cards.tierOf(q)) - Cards.tierIndex(Cards.tierOf(p))) || Cards.styleNo(p) - Cards.styleNo(q))[0];
        if (best) c.card = best; else delete c.card;
    };
    const parseRef = (ref) => {
        const text = String(ref || '');
        if (!CARD_REF.test(text)) return null;
        if (text.startsWith('sb:')) return { kind: 'sb', key: text.slice(3) };
        const [, id, style] = text.split(':');
        return { kind: 'kr', id, s: style };
    };
    // Náhled karty: { ref, kind, sp, s, c (barva), t (vzácnost stylu), title, who (jméno tvora u karty tvora), worn, day, z } nebo null
    const cardRefView = (state, ref) => {
        const p = parseRef(ref);
        if (!p) return null;
        if (p.kind === 'sb') {
            const e = state.sb && has(state.sb, p.key) ? state.sb[p.key] : null;
            if (!e || !SPECIES[e.sp] || !Cards.isCardStyle(e.s) || sbHidden(state, p.key)) return null;
            return { ref, kind: 'sb', sp: e.sp, s: e.s, c: e.c || 'puvodni', t: Cards.tierOf(e.s), title: SPECIES[e.sp].short, who: '', worn: false, day: e.d, z: Boolean(e.z) };
        }
        const c = state.c[p.id];
        if (!c || !c.hatched || !c.sp || !SPECIES[c.sp] || c.w === 'memory' || !c.kr || !(c.kr.s || {})[p.s]) return null;
        return { ref, kind: 'kr', id: p.id, sp: c.sp, s: p.s, c: hasColors(c.sp) ? c.col || 'puvodni' : 'puvodni', t: Cards.tierOf(p.s), title: SPECIES[c.sp].short, who: c.name || SPECIES[c.sp].short, worn: (c.card || '') === p.s, day: c.kr.s[p.s], z: false };
    };
    // Vzácná karta (potvrzení zaškrtnutím): od Legendární výš, luxusní zvlášť
    const tradeCardSpecial = (view) => (!view ? '' : view.t === 'luxus' ? 'luxus' : Cards.tierIndex(view.t) >= Cards.tierIndex('legendarni') ? 'rare' : '');
    const cardTradesToday = (state, today) => Object.values(state.kx || {}).filter(e => e.d === today && !e.a).length
        + Object.values(state.c).reduce((n, c) => n + ((c.kr && c.kr.g) || []).filter(e => e.d === today && !e.a).length, 0);
    // mode 'trade' = nabídka (s denním limitem), 'accept' = karta, kterou hráč dává při přijetí
    const tradeCardCheck = (state, ref, today, mode = 'trade') => {
        const p = parseRef(ref);
        if (p && (p.kind === 'sb' ? sbOnMarket(state, p.key) : styleOnMarket(state.c[p.id], p.s))) return 'Tahle karta je na burze. Vyměnit ji jde až po stažení z burzy.';
        const v = cardRefView(state, ref);
        if (!v) return 'Tuhle kartu už nemáš.';
        if (v.kind === 'kr' && Cards.ownedStyles(state.c[v.id].kr).length < 2) return 'Poslední kartu tvora vyměnit nejde. Tvor si musí nechat aspoň jednu.';
        if (v.z && dayNum(today) - dayNum(v.day) < CARD_REGIFT_DAYS) return `Kartu z výměny jde vyměnit až od ${shortDay(addDays(v.day, CARD_REGIFT_DAYS))}`;
        if (mode === 'trade' && cardTradesToday(state, today) >= CARD_TRADE_DAY_MAX) return `Dnes už jsou nabídnuté všechny ${CARD_TRADE_DAY_MAX} výměny karet. Další zítra.`;
        return '';
    };
    const canCardTrade = (state, ref, today) => { const why = tradeCardCheck(state, ref, today); return { ok: !why, reason: why }; };
    // Kolikrát se karta už vrátila z úschovy (nová nabídka téže karty má nový klíč)
    const cardReturns = (state, p) => (p.kind === 'sb' ? Object.values(state.kx || {}).filter(e => e.r === p.key && e.b).length
        : ((state.c[p.id] && state.c[p.id].kr && state.c[p.id].kr.g) || []).filter(e => e.s === p.s && e.b).length);
    // Klíč nabídky (i klíč karty, kterou dává příjemce): stejný na všech zařízeních po sloučení
    const tradeCardKey = (state, ref) => {
        const p = parseRef(ref);
        const v = cardRefView(state, ref);
        return `${String(ref).replace(/[^a-z0-9-]/g, '-').slice(0, 30)}-k${hash(`vymk|${state.seed || 'vymena'}|${ref}|${(v && v.day) || ''}|${p ? cardReturns(state, p) : 0}`).toString(36)}`;
    };
    const prepareCardTrade = (state, ref, today) => {
        const why = tradeCardCheck(state, ref, today);
        if (why) return { ok: false, reason: why };
        const view = cardRefView(state, ref);
        return { ok: true, key: tradeCardKey(state, ref), card: ref, special: tradeCardSpecial(view), view };
    };
    // Karta odchází (nabídka po potvrzení serveru, nebo karta příjemce po přijetí): úschova pod klíčem nabídky. item = { ref, key, day,
    // accept (dal ji při přijetí) }. Opakované volání se stejným klíčem nic nezmění.
    const tradeCardOut = (input, item, today, now = Date.now()) => {
        const p = parseRef(item && item.ref);
        const key = String((item && item.key) || '');
        if (!p || !GIFT_KEY.test(key)) return fail(input, 'Neplatná výměna.');
        const day = isDay(item.day) ? item.day : today;
        const flag = item.accept ? { a: 1 } : {};
        if (p.kind === 'sb') {
            if (input.kx && input.kx[key]) return { state: input, ok: true, changed: false };
            const state = clone(input);
            state.kx = cleanKx({ ...(state.kx || {}), [key]: { r: p.key, d: day, ...flag } });
            return { state, ok: true, changed: true };
        }
        const c = input.c[p.id];
        if (!c || !c.kr) return { state: input, ok: true, changed: false };
        if ((c.kr.g || []).some(e => e.k === key)) return { state: input, ok: true, changed: false };
        const state = clone(input);
        const t = state.c[p.id];
        const worn = t.card === p.s;
        t.kr = Cards.clean({ ...t.kr, g: [...(t.kr.g || []), { k: key, s: p.s, d: day, ...flag }], ...(worn ? { wa: now } : {}) });
        fixWorn(t);
        return { state, ok: true, changed: true };
    };
    // Nevyřízená nabídka se vrací (odmítnutá, zrušená, propadlá): pevný klíč vymkz|<id výměny>. trade = { id, key, card }
    const cardBack = (input, trade, today) => {
        const tid = String((trade && trade.id) || '').toLowerCase();
        const p = parseRef(trade && trade.card);
        const key = String((trade && trade.key) || '');
        if (!GIFT_ID.test(tid) || !p || !GIFT_KEY.test(key)) return fail(input, 'Neplatná výměna.');
        const gkey = `vymkz|${tid}`;
        if (has(input.g, gkey)) return { state: input, ok: true, fresh: false };
        const state = clone(input);
        if (p.kind === 'sb') {
            const e = (state.kx || {})[key];
            state.kx = cleanKx({ ...(state.kx || {}), [key]: { r: p.key, d: e ? e.d : today, b: 1, ...(e && e.a ? { a: 1 } : {}) } });
        } else if (state.c[p.id] && state.c[p.id].kr) {
            const t = state.c[p.id];
            const g = (t.kr.g || []).some(e => e.k === key) ? t.kr.g.map(e => (e.k === key ? { ...e, b: 1 } : e)) : [...(t.kr.g || []), { k: key, s: p.s, d: today, b: 1 }];
            t.kr = Cards.clean({ ...t.kr, g });
        }
        grant(state, gkey, today, {});
        return { state, ok: true, fresh: true };
    };
    // Karta z payloadu (server ji bere z Hnízda v účtu, tady cizí vstup): { sp, s, c, o } nebo null
    const cardPayload = (payload) => {
        if (!isObject(payload) || payload.v !== GIFT_PAYLOAD_V || !SPECIES_IDS.includes(payload.sp) || !Cards.isCardStyle(payload.s)) return null;
        const o = Cards.cleanPose(payload.o);
        const c = tradeColorOk(payload.sp, payload.c) || (formsOf(payload.sp).includes(payload.c) && !isPaintSp(payload.sp)) ? payload.c : 'puvodni';
        return { sp: payload.sp, s: payload.s, c, ...(o && Object.keys(o).length ? { o } : {}) };
    };
    // Náhled karty z výměny pro okna: { sp, s, c, t, title, look } nebo null
    const cardTradeView = (payload) => {
        const e = cardPayload(payload);
        if (!e) return null;
        return { ...e, t: Cards.tierOf(e.s), title: SPECIES[e.sp].short, look: e.c === 'puvodni' ? e.sp : `${e.sp}~${e.c}` };
    };
    // Přijatá karta do Sbírky karet (až po potvrzení serveru): trade = { id (výměna), from (jméno), payload }; pevný klíč vymk|<id>
    const cardIn = (input, trade, today) => {
        const tid = String((trade && trade.id) || '').toLowerCase();
        if (!GIFT_ID.test(tid)) return fail(input, 'Neplatná výměna.');
        const key = `vymk|${tid}`;
        const sbKey = `${key}#0`;
        if (has(input.g, key)) return { state: input, ok: true, key: sbKey, fresh: false };
        const e = cardPayload(trade.payload);
        if (!e) return fail(input, 'Kartu se nepodařilo přečíst.');
        const state = clone(input);
        const od = cleanGiftName(trade.from);
        state.sb = cleanCollection({ ...(state.sb || {}), [sbKey]: { sp: e.sp, s: e.s, ...(e.c !== 'puvodni' ? { c: e.c } : {}), d: today, z: 1, ...(od ? { od } : {}), ...(e.o ? { o: e.o } : {}) } });
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [e.s]: minDay((state.ka || {})[e.s], today) });
        grant(state, key, today, {});
        return { state, ok: true, key: sbKey, fresh: true };
    };
    const dayOfStamp = (text) => (typeof text === 'string' && isDay(text.slice(0, 10)) ? text.slice(0, 10) : '');
    // Srovnání se serverem (nest_card_inbox): out = moje nabídky (úschova i na zařízení, které o nabídce neví; po přijetí karta od
    // kamaráda; nevyřízené zpět), acc = výměny, které jsem přijal (moje karta pryč, kamarádova u mě). Řádek: { id, key, card, from, to,
    // payload, status, want, back_key, back_card, back_payload, created_at, done_at }. Vrací { state, changed, got: [klíče nových karet] }
    const reconcileCardTrades = (input, data, today, now = Date.now()) => {
        let state = input;
        let changed = false;
        const got = [];
        const list = (name) => (isObject(data) && Array.isArray(data[name]) ? data[name].slice(0, 200) : []);
        const take = (r, isNew = false) => { if (r.ok && r.state !== state) { state = r.state; changed = true; if (isNew && r.fresh) got.push(r.key); } };
        for (const row of list('out')) {
            if (!isObject(row)) continue;
            if (TRADE_OPEN.includes(row.status) && !has(state.g, `vymkz|${String(row.id || '').toLowerCase()}`)) take(tradeCardOut(state, { ref: row.card, key: row.key, day: dayOfStamp(row.created_at) }, today, now));
            if (row.status === 'accepted' && row.back_payload) take(cardIn(state, { id: row.id, from: row.to, payload: row.back_payload }, today), true);
            if (TRADE_BACK.includes(row.status)) take(cardBack(state, row, today));
        }
        for (const row of list('acc')) {
            if (!isObject(row) || row.status !== 'accepted') continue;
            take(tradeCardOut(state, { ref: row.back_card, key: row.back_key, day: dayOfStamp(row.done_at) || dayOfStamp(row.created_at), accept: true }, today, now));
            take(cardIn(state, { id: row.id, from: row.from, payload: row.payload }, today), true);
        }
        return { state, changed, got };
    };
    // Karty, které hráč může dát (nabídka i přijetí): sbírka a karty živých tvorů, od nejvzácnějšího stylu; mode jako tradeCardCheck
    const cardTradeable = (state, today, mode = 'accept') => {
        const refs = [
            ...Object.keys(state.sb || {}).map(key => `sb:${key}`),
            ...Object.keys(state.c).sort().flatMap(id => Cards.ownedStyles(state.c[id].kr).map(st => `kr:${id}:${st}`))
        ].filter(ref => CARD_REF.test(ref) && !tradeCardCheck(state, ref, today, mode));
        return refs.map(ref => cardRefView(state, ref)).filter(Boolean)
            .sort((a, b) => (Cards.tierIndex(b.t) - Cards.tierIndex(a.t)) || (a.kind === b.kind ? 0 : a.kind === 'kr' ? -1 : 1) || (Cards.styleNo(a.s) - Cards.styleNo(b.s)) || (a.ref < b.ref ? -1 : 1));
    };

    // --- Burza (docs/SOVICKA.md oddíl 34, verze 2, za vypínačem TRADE_ON): hráč vystaví kteréhokoli svého tvora (vejce, mladého tvora
    // z hnízda či krmítka i dospělého; tvor jde se všemi kartami), jednotlivou kartu tvora (styl z c.kr, tvor si nechá aspoň jednu) nebo
    // kartu ze Sbírky karet (state.sb). Prodává se za pevnou cenu, nebo v dražbě (vyvolávací cena, délka 1, 3 nebo 7 dní, příhozy
    // v peříčkách). Vystavená věc je v úschově: tvor jako vzpomínka end 'burza' s klíčem nabídky, karta tvora v c.kr.b, karta ze sbírky
    // v state.sbb. Prodáno: tvor end 'sold' (kd = kupující), karta zůstane schovaná (p = den prodeje), cena pod klíčem burza|<id nabídky>.
    // Stažená, propadlá nebo dražba bez příhozu: návrat pod klíčem burzaz|<id>. Kupující platí až po potvrzení serveru (state.bz[<id>],
    // balance ji odečte), tvor či karta přijde pod klíčem burzak|<id>. Příhozy v dražbách, ve kterých hráč vede, blokují peříčka
    // (state.bh: snímek ze serveru, novější vyhrává), dokud ho někdo nepřehodí nebo dražba neskončí. Server ověří zůstatek z Hnízda
    // v účtu minus platby, které v účtu ještě nejsou, a minus blokované příhozy (nest_market_wallet).
    const MARKET_DAY_MAX = 3;
    const MARKET_OPEN_MAX = 5;
    const MARKET_BUY_DAY_MAX = 5;
    const MARKET_EXPIRE_DAYS = 14;
    // Cena: peříčka bez horního limitu (jen technická mez proti přetečení MARKET_F_MAX), krokovač po 10, 100 nebo 1000 (MARKET_F_STEPS)
    // nebo zadání čísla; k tomu nejvýš MARKET_KINDS_MAX druhů věcí, každá nejvýš MARKET_N_MAX kusů. Prázdná cena nejde.
    const MARKET_F_MAX = 1000000;
    const MARKET_F_STEP = 10;
    const MARKET_F_STEPS = [10, 100, 1000];
    const MARKET_N_MAX = 9999;
    const MARKET_KINDS_MAX = 3;
    const MARKET_GOODS = {
        vetvicky: { step: 5, max: MARKET_N_MAX }, mech: { step: 5, max: MARKET_N_MAX }, vlna: { step: 5, max: MARKET_N_MAX },
        lekarnicka: { step: 1, max: MARKET_N_MAX }, 'zlaty-pamlsek': { step: 1, max: MARKET_N_MAX }, vitaminy: { step: 1, max: MARKET_N_MAX },
        'teply-kamen': { step: 1, max: MARKET_N_MAX }, 'pomocnik-babicka-sova': { step: 1, max: MARKET_N_MAX }
    };
    const MARKET_GOOD_IDS = Object.keys(MARKET_GOODS);
    // Vzácnost na burze (filtr a štítek); 'karta' = karta (vzácnost stylu ukáže štítek karty)
    const MARKET_CLASSES = ['bezne', 'vzacne', 'super', 'season', 'legend', 'karta'];
    // Druh položky: vejce, dospělý tvor, mladý tvor (kupující potřebuje volné hnízdo), karta
    const MARKET_KINDS = ['egg', 'tvor', 'mlady', 'karta'];
    // Dražba: délka ve dnech, vyvolávací cena aspoň AUCTION_START_MIN peříček, příhoz aspoň o 5 % (nejméně o 10) nad nejvyšší,
    // příhoz v posledních 5 minutách prodlouží dražbu na 5 minut od příhozu (nejvýš o 24 hodin po původním konci)
    const AUCTION_DAYS = [1, 3, 7];
    const AUCTION_START_MIN = 10;
    const AUCTION_STEP_MIN = 10;
    const AUCTION_STEP_PCT = 5;
    const AUCTION_SNIPE_MIN = 5;
    const AUCTION_EXTEND_H = 24;
    const marketClass = (c) => (c ? giftSpecial(c) || eggTier(c) : '');
    const marketKind = (c) => (!c ? '' : !c.hatched ? 'egg' : isAdult(c) ? 'tvor' : 'mlady');
    // Cena z aplikace i ze serveru (cizí vstup): { f, i } v mezích, nebo null (prázdná či neplatná)
    const cleanPrice = (raw) => {
        if (!isObject(raw)) return null;
        const f = raw.f === undefined ? 0 : raw.f;
        if (!Number.isInteger(f) || f < 0 || f > MARKET_F_MAX) return null;
        const i = {};
        if (raw.i !== undefined && !isObject(raw.i)) return null;
        for (const [id, n] of Object.entries(raw.i || {})) {
            if (!has(MARKET_GOODS, id) || !Number.isInteger(n) || n < 0 || n > MARKET_GOODS[id].max) return null;
            if (n) i[id] = n;
        }
        if (Object.keys(i).length > MARKET_KINDS_MAX || (!f && !Object.keys(i).length)) return null;
        const out = {};
        if (f) out.f = f;
        if (Object.keys(i).length) out.i = i;
        return out;
    };
    // Prodejní režim: { mode: 'fixed' } nebo { mode: 'auction', days }
    const cleanMode = (opts) => (isObject(opts) && opts.mode === 'auction' ? { mode: 'auction', days: AUCTION_DAYS.includes(opts.days) ? opts.days : 3 } : { mode: 'fixed', days: 0 });
    // Nejmenší další příhoz: bez příhozu vyvolávací cena, jinak nejvyšší + 5 % (aspoň o 10)
    const auctionStep = (bid) => Math.max(AUCTION_STEP_MIN, Math.ceil(bid * AUCTION_STEP_PCT / 100));
    const minBid = (row) => {
        const bid = isObject(row) && Number.isInteger(row.bid) && row.bid > 0 ? row.bid : 0;
        const start = (cleanPrice(row && row.price) || {}).f || 0;
        return Math.min(MARKET_F_MAX, bid ? bid + auctionStep(bid) : Math.max(start, AUCTION_START_MIN));
    };
    // Má hráč na cenu? { ok, missing: { f, i } } (zůstatek je už bez blokovaných příhozů)
    const marketAfford = (state, price) => {
        const p = cleanPrice(price);
        if (!p) return { ok: false, missing: { f: 0, i: {} } };
        const bal = balance(state);
        const missing = { f: Math.max(0, (p.f || 0) - bal.feathers), i: {} };
        for (const [id, n] of Object.entries(p.i || {})) if ((bal.items[id] || 0) < n) missing.i[id] = n - (bal.items[id] || 0);
        return { ok: !missing.f && !Object.keys(missing.i).length, missing };
    };
    // Karty v úschově (záznam b bez prodeje a návratu) u tvora a karta ze sbírky na burze nebo prodaná
    const cardEscrow = (c) => Cards.marketCards(c && c.kr).filter(e => !e.p);
    const marketEntries = (state) => [
        ...Object.values(state.c).filter(c => ['burza', 'sold'].includes(c.end) && c.mk).map(c => ({ d: c.mk, open: c.end === 'burza' })),
        ...Object.values(state.c).flatMap(c => Cards.marketCards(c.kr).map(e => ({ d: e.d, open: !e.p }))),
        ...Object.values(state.sbb || {}).filter(e => !e.z).map(e => ({ d: e.d, open: !e.p }))
    ];
    // Kolik nabídek je otevřených a kolik jich hráč dnes vystavil (tvorové i karty; přesně hlídá server)
    const marketOpen = (state) => marketEntries(state).filter(e => e.open).length;
    const marketsToday = (state, today) => marketEntries(state).filter(e => e.d === today).length;
    const marketBuysToday = (state, today) => Object.values(state.bz || {}).filter(p => p.d === today).length;
    const marketLimits = (state, today) => {
        if (marketOpen(state) >= MARKET_OPEN_MAX) return `Na burze už je ${MARKET_OPEN_MAX} tvých nabídek. Počkej na prodej, nebo některou stáhni.`;
        if (marketsToday(state, today) >= MARKET_DAY_MAX) return `Dnes už jsou na burze všechny ${MARKET_DAY_MAX} nové nabídky. Další zítra.`;
        return '';
    };
    const canMarket = (state, id, today) => { const why = giftCheck(state, id, today, 'market'); return { ok: !why, reason: why }; };
    // Tvorové, které jde vystavit (bez ohledu na denní limit): v hnízdech a krmítku, u babičky, v lese, ve skladu
    const marketable = (state, today) => {
        const limit = marketLimits(state, today);
        const home = Object.keys(state.c).filter(id => inHome(state.c[id])).sort((a, b) => HOMES.indexOf(state.c[a].w) - HOMES.indexOf(state.c[b].w));
        return [...home, ...waiting(state), ...forest(state), ...stored(state)].filter(id => { const why = giftCheck(state, id, today, 'market'); return !why || why === limit; });
    };
    // Klíč nabídky: stejný na všech zařízeních po sloučení (semínko, id, den příchodu a návratu, počet stažených nabídek), ať server
    // nabídku ze ztracené odpovědi nezapíše dvakrát; tvor stažený z burzy dostane nový
    const marketReturns = (state) => Object.keys(state.g).filter(key => key.startsWith('burzaz|')).length;
    const marketKey = (state, id) => {
        const c = state.c[id];
        return `${String(id).slice(0, 40)}-b${hash(`burza|${state.seed || 'burza'}|${id}|${(c && (c.dr || c.got)) || ''}|${(c && c.tz) || ''}|${marketReturns(state)}`).toString(36)}`;
    };
    // Nabídka tvora pro server: { ok, key, creature, kind, cls, special, price, mode, days } nebo { ok: false, reason }
    const prepareMarket = (state, id, today, price, opts = {}) => {
        const why = giftCheck(state, id, today, 'market');
        if (why) return { ok: false, reason: why };
        const p = cleanPrice(price);
        if (!p) return { ok: false, reason: 'Nastav cenu: peříčka nebo aspoň jednu věc.' };
        const m = cleanMode(opts);
        if (m.mode === 'auction' && (p.f || 0) < AUCTION_START_MIN) return { ok: false, reason: `Dražba začíná aspoň na ${AUCTION_START_MIN} peříčkách.` };
        const c = state.c[id];
        return { ok: true, key: marketKey(state, id), creature: id, kind: marketKind(c), cls: marketClass(c), special: giftSpecial(c), price: p, ...m };
    };
    // Po potvrzení serveru: tvor jde do úschovy (vzpomínka „Na burze“), mk = den vystavení; mladý tvor tím uvolní hnízdo
    const marketOut = (input, item, today, now = Date.now()) => {
        const r = sendOut(input, { id: item && item.id, key: item && item.key, to: '' }, today, now, 'burza');
        if (r.ok && r.changed) r.state.c[item.id].mk = today;
        return r;
    };

    // --- Karty na burze: src = { c: id tvora, s: styl } (karta tvora) nebo { sb: klíč ve Sbírce karet } ---
    // Karta, kterou je potřeba potvrdit zaškrtnutím: Luxusní, nebo od Vzácné výš
    const cardSpecial = (style) => (!Cards.isCardStyle(style) ? '' : Cards.tierOf(style) === 'luxus' ? 'luxus' : Cards.tierIndex(Cards.tierOf(style)) >= Cards.tierIndex('vzacna') ? 'rare' : '');
    const cleanCardSrc = (src) => (!isObject(src) ? null : typeof src.sb === 'string' && SB_KEY.test(src.sb) ? { sb: src.sb }
        : typeof src.c === 'string' && ID.test(src.c) && Cards.isCardStyle(src.s) ? { c: src.c, s: src.s } : null);
    // Karty, které jdou prodat: [{ src, sp, s, t, col, name }] (karty tvorů, kteří mají aspoň 2 karty, a Sbírka karet), od nejvzácnější
    const marketCardList = (state) => {
        const out = [];
        for (const [id, c] of Object.entries(state.c)) {
            if (c.w === 'memory' || !c.hatched || !c.sp || !c.kr || !c.kr.s || Object.keys(c.kr.s).length < 2) continue;
            for (const s of Object.keys(c.kr.s)) out.push({ src: { c: id, s }, sp: c.sp, s, t: Cards.tierOf(s), col: c.col || 'puvodni', name: c.name || '' });
        }
        for (const x of collectionList(state)) out.push({ src: { sb: x.key }, sp: x.sp, s: x.s, t: x.t, col: x.c, name: '' });
        return out.sort((a, b) => (Cards.tierIndex(b.t) - Cards.tierIndex(a.t)) || (Cards.styleNo(a.s) - Cards.styleNo(b.s)) || (JSON.stringify(a.src) < JSON.stringify(b.src) ? -1 : 1));
    };
    const cardCheck = (state, rawSrc, today) => {
        const src = cleanCardSrc(rawSrc);
        if (!src) return 'Tahle karta tu není.';
        if (src.sb) {
            if (state.sb && state.sb[src.sb] && sbInTrade(state, src.sb)) return 'Tahle karta je ve výměně s kamarádem. Na burzu ji teď dát nejde.';
            if (!state.sb || !state.sb[src.sb] || sbHidden(state, src.sb)) return 'Tahle karta už ve sbírce není.';
        } else {
            const c = state.c[src.c];
            if (!c || c.w === 'memory') return 'Tenhle tvor tu už není.';
            if (styleInTrade(c, src.s)) return 'Tahle karta je ve výměně s kamarádem. Na burzu ji teď dát nejde.';
            if (!c.kr || !c.kr.s || !c.kr.s[src.s]) return 'Tahle karta už u tvora není.';
            if (Object.keys(c.kr.s).length < 2) return 'Tvor si musí nechat aspoň jednu kartu. Poslední kartu prodat nejde.';
        }
        return marketLimits(state, today);
    };
    const canMarketCard = (state, src, today) => { const why = cardCheck(state, src, today); return { ok: !why, reason: why }; };
    const cardKey = (state, rawSrc) => {
        const src = cleanCardSrc(rawSrc) || {};
        const base = src.sb ? 'sb' : String(src.c || 'karta').slice(0, 30);
        return `${base}-k${hash(`karta|${state.seed || 'burza'}|${src.c || ''}|${src.s || ''}|${src.sb || ''}|${marketReturns(state)}`).toString(36)}`;
    };
    // Údaje karty: { sp, s, c (barva), o (póza) } z tvora nebo ze sbírky
    const cardInfo = (state, src) => {
        if (src.sb) { const e = state.sb[src.sb]; return { sp: e.sp, s: e.s, ...(e.c ? { c: e.c } : {}), ...(e.o ? { o: e.o } : {}) }; }
        const c = state.c[src.c];
        return { sp: c.sp, s: src.s, ...(c.col && c.col !== 'puvodni' ? { c: c.col } : {}), ...(c.kr && c.kr.o ? { o: c.kr.o } : {}) };
    };
    // Nabídka karty pro server: { ok, key, card, kind 'karta', cls 'karta', tier, special, price, mode, days, info }
    const prepareCardMarket = (state, rawSrc, today, price, opts = {}) => {
        const why = cardCheck(state, rawSrc, today);
        if (why) return { ok: false, reason: why };
        const p = cleanPrice(price);
        if (!p) return { ok: false, reason: 'Nastav cenu: peříčka nebo aspoň jednu věc.' };
        const m = cleanMode(opts);
        if (m.mode === 'auction' && (p.f || 0) < AUCTION_START_MIN) return { ok: false, reason: `Dražba začíná aspoň na ${AUCTION_START_MIN} peříčkách.` };
        const src = cleanCardSrc(rawSrc);
        const info = cardInfo(state, src);
        return { ok: true, key: cardKey(state, src), card: src, kind: 'karta', cls: 'karta', tier: Cards.tierOf(info.s), special: cardSpecial(info.s), price: p, info, ...m };
    };
    // Nasazená karta, která odešla na burzu: nasadí se nejvzácnější zbylá
    const rarestStyle = (styles) => styles.sort((p, q) => (Cards.tierIndex(Cards.tierOf(q)) - Cards.tierIndex(Cards.tierOf(p))) || Cards.styleNo(p) - Cards.styleNo(q))[0] || '';
    const fixMarketCard = (c) => {
        if (!c || !c.card || !c.kr || (c.kr.s || {})[c.card] || !Cards.marketCards(c.kr).some(e => e.s === c.card)) return;
        const best = rarestStyle(Object.keys(c.kr.s || {}));
        if (best) c.card = best;
    };
    // Úschova karty po potvrzení serveru (podruhé se stejným klíčem nic); mark = { p } prodaná, { z } vrácená
    const cardMark = (input, rawSrc, key, today, mark = {}) => {
        const src = cleanCardSrc(rawSrc);
        if (!src || !GIFT_KEY.test(String(key || ''))) return { state: input, ok: false, changed: false, reason: 'Neplatná nabídka.' };
        if (src.sb) {
            const old = (input.sbb || {})[src.sb];
            // Novější nabídka téže karty (vrácená a znovu vystavená): starší záznam ji nepřepíše
            if (old && old.k !== key && (old.d || '') > today) return { state: input, ok: true, changed: false };
            const next = old && old.k === key ? { ...old } : { k: key, d: today };
            if (mark.p && !next.z) next.p = next.p || mark.p;
            if (mark.z && !next.p) next.z = next.z || mark.z;
            if (old && JSON.stringify(old) === JSON.stringify(next)) return { state: input, ok: true, changed: false };
            if (!old && mark.z) return { state: input, ok: true, changed: false };
            const state = clone(input);
            state.sbb = { ...(state.sbb || {}), [src.sb]: next };
            return { state, ok: true, changed: true };
        }
        const c = input.c[src.c];
        if (!c) return { state: input, ok: true, changed: false };
        const list = (c.kr && c.kr.b) || [];
        const old = list.find(e => e.k === key);
        if (!old && mark.z) return { state: input, ok: true, changed: false };
        const next = old ? { ...old } : { k: key, s: src.s, d: today, ...((c.kr && c.kr.s && c.kr.s[src.s]) ? { sd: c.kr.s[src.s] } : {}) };
        if (mark.p && !next.z) next.p = next.p || mark.p;
        if (mark.z && !next.p) next.z = next.z || mark.z;
        if (old && JSON.stringify(old) === JSON.stringify(next)) return { state: input, ok: true, changed: false };
        const state = clone(input);
        const t = state.c[src.c];
        t.kr = Cards.clean({ ...(t.kr || {}), b: [...list.filter(e => e.k !== key), next] });
        fixMarketCard(t);
        return { state, ok: true, changed: true };
    };
    const cardOut = (input, item, today) => cardMark(input, item && item.card, item && item.key, today);

    // Čas řádku ze serveru v ms (0 = neznámý)
    const rowTime = (value) => { const t = Date.parse(String(value || '')); return Number.isFinite(t) ? t : 0; };
    // Tvor pod stejným id přišel nebo se vrátil až po události na serveru (jiný příběh): nabídky se netýká
    const cameBack = (c, at) => Boolean(c) && Boolean(c.dr || c.tz) && at > 0 && c.at > at;
    // Prodáno: tvor zůstane vzpomínkou „Prodáno: kupující“ (i na zařízení, kde o nabídce nevěděli), karta zůstane schovaná, a cena
    // přijde pod klíčem burza|<id nabídky>. row = { id, key, kind, creature, card, price, buyer, created_at }
    const marketSold = (input, row, today, now = Date.now()) => {
        const mid = String((row && row.id) || '').toLowerCase();
        if (!GIFT_ID.test(mid)) return fail(input, 'Neplatná nabídka.');
        const price = cleanPrice(row.price);
        if (!price) return fail(input, 'Nabídku se nepodařilo přečíst.');
        const key = `burza|${mid}`;
        if (row.kind === 'karta') {
            const marked = cardMark(input, row.card, row.key, today, { p: today });
            if (has(input.g, key)) return { state: marked.state, ok: true, changed: marked.changed };
            const state = marked.changed ? marked.state : clone(input);
            grant(state, key, today, price);
            return { state, ok: true, changed: true };
        }
        const c = input.c[row.creature];
        const mine = Boolean(c) && (c.end === 'burza' ? !row.key || !c.gk || c.gk === row.key : c.w !== 'memory' && !cameBack(c, rowTime(row.created_at)));
        if (has(input.g, key) && !mine) return { state: input, ok: true, changed: false };
        const state = clone(input);
        if (mine) {
            const out = state.c[row.creature];
            if (out.end !== 'burza') out.endCare = lastCare(out);
            out.w = 'memory'; out.end = 'sold'; out.endDay = today; out.at = now; out.st = ''; out.pe = -1;
            if (row.key && GIFT_KEY.test(row.key)) out.gk = row.key;
            const kd = cleanGiftName(row.buyer);
            if (kd) out.kd = kd;
            for (const role of ['pt', 'gd']) if (state[role] === row.creature) { state[role] = ''; state[`${role}At`] = now; }
        }
        grant(state, key, today, price);
        return { state, ok: true, changed: true };
    };
    // Stažená, propadlá nebo dražba bez příhozu: tvor se vrátí (tz = den návratu; mladý tvor do volného hnízda, jinak čeká u babičky),
    // karta se vrátí ke tvorovi či do sbírky. Pevný klíč burzaz|<id nabídky>
    const marketBack = (input, row, today, now = Date.now()) => {
        if (row && row.kind === 'karta') {
            const mid = String(row.id || '').toLowerCase();
            if (!GIFT_ID.test(mid)) return fail(input, 'Neplatná nabídka.');
            const key = `burzaz|${mid}`;
            const marked = cardMark(input, row.card, row.key, today, { z: today });
            if (has(input.g, key)) return { state: marked.state, ok: true, id: '', fresh: false };
            const state = marked.changed ? marked.state : clone(input);
            grant(state, key, today, {});
            return { state, ok: true, id: '', fresh: true };
        }
        return comeBack(input, row, today, now, 'burzaz', 'burza');
    };
    // Karta z burzy do Sbírky karet (cizí vstup): { sp, s, c, o } nebo null
    const cardFromPayload = (payload) => {
        if (!isObject(payload) || payload.v !== GIFT_PAYLOAD_V || !isObject(payload.k)) return null;
        const k = payload.k;
        if (!isReadySp(k.sp) || !Cards.isCardStyle(k.s)) return null;
        const out = { sp: k.sp, s: k.s };
        if (typeof k.c === 'string' && k.c !== 'puvodni' && colorsFor(k.sp).includes(k.c)) out.c = k.c;
        const o = Cards.cleanPose(k.o);
        if (o && Object.keys(o).length) out.o = o;
        return out;
    };
    // Koupě nebo vyhraná dražba (až po potvrzení serveru): platba do state.bz[<id nabídky>] a tvor pod klíčem burzak|<id nabídky> (vejce
    // do skladu, dospělý do lesa, mladý tvor do volného hnízda, jinak čeká u babičky; dr = dnes, od = prodávající), karta do Sbírky karet
    // pod klíčem burza|<id>. Podruhé nic. row = { id, kind, mode, creature, payload, price, seller }
    const marketBuy = (input, row, today, now = Date.now()) => {
        const mid = String((row && row.id) || '').toLowerCase();
        if (!GIFT_ID.test(mid)) return fail(input, 'Neplatná nabídka.');
        const price = cleanPrice(row.price);
        if (!price) return fail(input, 'Nabídku se nepodařilo přečíst.');
        let got;
        if (row.kind === 'karta') {
            const key = `burzak|${mid}`;
            if (has(input.g, key)) got = { state: input, ok: true, id: '', fresh: false };
            else {
                const card = cardFromPayload(row.payload);
                if (!card) return fail(input, 'Kartu se nepodařilo přečíst.');
                const state = clone(input);
                state.sb = { ...(state.sb || {}), [`burza|${mid}`]: { ...card, d: today } };
                state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [card.s]: minDay((state.ka || {})[card.s], today) });
                grant(state, key, today, {});
                got = { state, ok: true, id: '', fresh: true, card: `burza|${mid}` };
            }
        } else {
            // Jméno od cizího hráče se nepřebírá (nový majitel tvora pojmenuje sám)
            const payload = isObject(row.payload) && isObject(row.payload.c) ? { ...row.payload, c: { ...row.payload.c, name: '', nameAt: 0 } } : row.payload;
            got = receive(input, { id: mid, from: row.seller, creature: row.creature, payload, young: true }, today, now, 'burzak', '');
        }
        if (!got.ok) return got;
        if (has(got.state.bz || {}, mid)) return got;
        const state = got.fresh ? got.state : clone(got.state);
        state.bz = { ...(state.bz || {}), [mid]: { d: today, ...price } };
        if (state.bh && state.bh.m && state.bh.m[mid]) { const m = { ...state.bh.m }; delete m[mid]; state.bh = { ...state.bh, m }; }
        return { ...got, state, ok: true };
    };
    // Blokované příhozy (state.bh = { t čas snímku, m: { id dražby: { f, i } } }): snímek ze serveru nebo po vlastním příhozu
    const cleanHolds = (raw) => {
        if (!isObject(raw) || !isObject(raw.m)) return null;
        const m = {};
        for (const [id, h] of Object.entries(raw.m).slice(0, 100)) {
            if (!GIFT_ID.test(id) || !isObject(h)) continue;
            const f = num(h.f, MARKET_F_MAX);
            const i = cleanCounts(h.i, MARKET_N_MAX);
            if (f || Object.keys(i).length) m[id] = { ...(f ? { f } : {}), ...(Object.keys(i).length ? { i } : {}) };
        }
        return { t: num(raw.t, 1e13), m };
    };
    const holdsOf = (state) => Object.entries((state.bh && state.bh.m) || {}).filter(([id]) => !has(state.bz || {}, id)).map(([id, h]) => ({ id, ...h }));
    const heldFeathers = (state) => holdsOf(state).reduce((sum, h) => sum + (h.f || 0), 0);
    // Snímek příhozů, ve kterých hráč vede (ze serveru): starší snímek nic nepřepíše
    const setHolds = (input, rows, now = Date.now()) => {
        if (!Array.isArray(rows)) return { state: input, changed: false };
        const m = {};
        for (const row of rows.slice(0, 100)) {
            if (!isObject(row) || !row.leading || row.status !== 'open') continue;
            const id = String(row.id || '').toLowerCase();
            const f = Number.isInteger(row.bid) ? row.bid : 0;
            const p = cleanPrice(row.price) || {};
            if (GIFT_ID.test(id) && f > 0) m[id] = { f: Math.min(f, MARKET_F_MAX), ...(p.i ? { i: p.i } : {}) };
        }
        const old = input.bh || { t: 0, m: {} };
        if (old.t > now) return { state: input, changed: false };
        if (JSON.stringify(old.m) === JSON.stringify(m) && (input.bh || !Object.keys(m).length)) return { state: input, changed: false };
        const state = clone(input);
        state.bh = { t: now, m };
        return { state, changed: true };
    };
    // Vlastní příhoz potvrzený serverem: peříčka (a věci z vyvolávací ceny) se zablokují
    const bidHold = (input, row, amount, now = Date.now()) => {
        const id = String((row && row.id) || '').toLowerCase();
        if (!GIFT_ID.test(id) || !Number.isInteger(amount) || amount <= 0) return input;
        const state = clone(input);
        const p = cleanPrice(row.price) || {};
        state.bh = { t: Math.max(now, (state.bh && state.bh.t) || 0), m: { ...((state.bh && state.bh.m) || {}), [id]: { f: Math.min(amount, MARKET_F_MAX), ...(p.i ? { i: p.i } : {}) } } };
        return state;
    };
    // Mladý tvor potřebuje u kupujícího volné místo (hnízdo, Vánoční tvor krmítko)
    const canHouse = (state, c) => !c || !c.hatched || isAdult(c) || Boolean(freeHome(state, placeOf(c)));
    const houseReason = (c) => (placeOf(c) === 'krmitko' ? 'Mladý tvor potřebuje volné Vánoční krmítko. Teď v něm někdo bydlí.' : 'Mladý tvor potřebuje volné hnízdo. Teď jsou všechna obsazená.');
    // Může hráč koupit (pevná cena)? { ok, reason, missing }
    const canBuy = (state, row, today) => {
        const price = cleanPrice(row && row.price);
        if (!price) return { ok: false, reason: 'Nabídku se nepodařilo přečíst.', missing: { f: 0, i: {} } };
        const view = marketView(row.payload, row.kind);
        if (view && view.kind === 'mlady' && !canHouse(state, view.c)) return { ok: false, reason: houseReason(view.c), house: true, missing: { f: 0, i: {} } };
        if (marketBuysToday(state, today) >= MARKET_BUY_DAY_MAX) return { ok: false, reason: `Dnes už je koupených všech ${MARKET_BUY_DAY_MAX} nabídek. Další zítra.`, missing: { f: 0, i: {} } };
        const can = marketAfford(state, price);
        return { ok: can.ok, reason: can.ok ? '' : 'Na tohle zatím nemáš.', missing: can.missing };
    };
    // Může hráč přihodit? { ok, reason, min, missing }
    const canBid = (state, row, amount, now = Date.now()) => {
        const min = minBid(row);
        const none = { f: 0, i: {} };
        if (!isObject(row) || row.mode !== 'auction') return { ok: false, reason: 'Tohle není dražba.', min, missing: none };
        if (row.mine) return { ok: false, reason: 'Do vlastní dražby přihodit nejde.', min, missing: none };
        if (row.status !== 'open' || (rowTime(row.ends_at) && rowTime(row.ends_at) <= now)) return { ok: false, reason: 'Dražba už skončila.', min, missing: none };
        if (row.leading) return { ok: false, reason: 'Teď vedeš. Přihodit půjde, až tě někdo přehodí.', min, missing: none };
        const view = marketView(row.payload, row.kind);
        if (view && view.kind === 'mlady' && !canHouse(state, view.c)) return { ok: false, reason: houseReason(view.c), house: true, min, missing: none };
        if (!Number.isInteger(amount) || amount < min) return { ok: false, reason: `Příhoz musí být aspoň ${min} peříček.`, min, missing: none };
        if (amount > MARKET_F_MAX) return { ok: false, reason: 'Tolik peříček přihodit nejde.', min, missing: none };
        const p = cleanPrice(row.price) || {};
        const can = marketAfford(state, { f: amount, ...(p.i ? { i: p.i } : {}) });
        if (!can.ok) return { ok: false, reason: 'Na takový příhoz nemáš.', min, missing: can.missing };
        return { ok: true, reason: '', min, missing: none };
    };
    // Srovnání se serverem (nest_market_mine): mine = moje nabídky (open: úschova i na zařízení, které o nabídce neví; sold: cena
    // a vzpomínka; cancelled či expired: návrat), bought = moje koupě a vyhrané dražby (platba a tvor či karta), bids = dražby,
    // do kterých jsem přihodil (snímek blokovaných příhozů). Vrací { state, changed, got: [nově přidaní tvorové], sold, back, bought, won }
    const reconcileMarket = (input, data, today, now = Date.now()) => {
        let state = input;
        let changed = false;
        const got = [];
        const sum = { sold: 0, back: 0, bought: 0, won: 0 };
        const list = (name) => (isObject(data) && Array.isArray(data[name]) ? data[name].slice(0, 500) : []);
        for (const row of list('mine')) {
            if (!isObject(row)) continue;
            let r = null;
            const paid = has(state.g, `burza|${String(row.id || '').toLowerCase()}`);
            if (row.status === 'open') {
                if (row.kind === 'karta') r = cardMark(state, row.card, row.key, today);
                else {
                    const c = state.c[row.creature];
                    if (!c || c.w === 'memory' || cameBack(c, rowTime(row.created_at))) continue;
                    r = marketOut(state, { id: row.creature, key: row.key }, today, now);
                }
            } else if (row.status === 'sold') {
                r = marketSold(state, row, today, now);
                if (r.ok && !paid && has(r.state.g, `burza|${String(row.id).toLowerCase()}`)) sum.sold++;
            } else if (row.status === 'cancelled' || row.status === 'expired') {
                r = marketBack(state, row, today, now);
                if (r.ok && r.fresh) sum.back++;
            }
            if (r && r.ok && r.state !== state) { state = r.state; changed = true; }
        }
        for (const row of list('bought')) {
            if (!isObject(row)) continue;
            const r = marketBuy(state, row, today, now);
            if (r.ok && r.state !== state) { state = r.state; changed = true; if (r.fresh) { if (r.id) got.push(r.id); if (row.mode === 'auction') sum.won++; else sum.bought++; } }
        }
        if (isObject(data) && Array.isArray(data.bids)) {
            const r = setHolds(state, data.bids, now);
            if (r.changed) { state = r.state; changed = true; }
        }
        return { state, changed, got, ...sum };
    };
    // Náhled nabídky z burzy (cizí vstup): { c, kind, cls, special, title } bez jména od hráče (jen druh nebo název vejce), u karty
    // { card: { sp, s, c, o }, kind 'karta', cls 'karta', tier, special, title }; null = neplatná
    const marketView = (payload, kind = '') => {
        if (kind === 'karta') {
            const card = cardFromPayload(payload);
            if (!card) return null;
            return { card, kind: 'karta', cls: 'karta', tier: Cards.tierOf(card.s), special: cardSpecial(card.s), title: SPECIES[card.sp].short };
        }
        const c = giftCreature(payload, true);
        if (!c) return null;
        return { c, kind: marketKind(c), cls: marketClass(c), special: giftSpecial(c), title: c.hatched ? SPECIES[c.sp].short : eggName(c.eg) };
    };
    // Co je o burze v Hnízdě (když server neodpovídá): prodeje (burza|), návraty (burzaz|) a koupě (bz), nejnovější první
    const marketHistoryLocal = (state) => [
        ...Object.entries(state.g).filter(([key]) => key.startsWith('burza|')).map(([key, g]) => ({ id: key.slice(6), role: 'sold', d: g.d, price: { ...(g.f ? { f: g.f } : {}), ...(g.i ? { i: g.i } : {}) } })),
        ...Object.entries(state.g).filter(([key]) => key.startsWith('burzaz|')).map(([key, g]) => ({ id: key.slice(7), role: 'back', d: g.d, price: {} })),
        ...Object.entries(state.bz || {}).map(([id, p]) => ({ id, role: 'bought', d: p.d, price: { ...(p.f ? { f: p.f } : {}), ...(p.i ? { i: p.i } : {}) } }))
    ].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : a.id < b.id ? -1 : 1));

    // --- Soví les: dospělé sovy, pohlazení a dárky ---
    const PERCHES = 6;
    const forest = (state) => Object.keys(state.c).filter(id => state.c[id].w === 'forest').sort((a, b) => (state.c[a].at - state.c[b].at) || (a < b ? -1 : 1));
    // Větve v lese: { číslo větve: id }. Sova s vybranou větví (pe ≥ 0) sedí na ní (o stejnou větev z dvou zařízení rozhodne novější
    // stěhování), ostatní v pořadí příletu na první volné. Větve 0–5 jsou 1. stránka, 6–11 druhá…
    const forestSlots = (state) => {
        const ids = forest(state);
        const slots = {};
        const placed = ids.filter(id => state.c[id].pe >= 0).sort((a, b) => (state.c[b].peAt - state.c[a].peAt) || (a < b ? -1 : 1));
        const seated = new Set();
        for (const id of placed) { const p = state.c[id].pe; if (!has(slots, p)) { slots[p] = id; seated.add(id); } }
        let next = 0;
        for (const id of ids) {
            if (seated.has(id)) continue;
            while (has(slots, next)) next++;
            slots[next] = id;
        }
        return slots;
    };
    const forestPages = (state) => Math.max(1, Math.ceil((Math.max(-1, ...Object.keys(forestSlots(state)).map(Number)) + 1) / PERCHES));
    // Přestěhovat sovu na jinou větev (i na jinou stránku); obsazenou větev si sovy vymění. Při prvním stěhování se ostatním sovám
    // jejich větve zapamatují (peAt 0), ať se nic samo nepřeskupí, když se nějaká větev uvolní.
    const movePerch = (input, id, slot, now = Date.now()) => {
        const c = input.c[id];
        if (!c || c.w !== 'forest') return fail(input, 'Tahle sova v lese není.');
        if (!Number.isInteger(slot) || slot < 0 || slot >= MAX_PERCH) return fail(input, 'Tahle větev neexistuje.');
        const slots = forestSlots(input);
        const from = Number(Object.keys(slots).find(key => slots[key] === id));
        if (from === slot) return { state: input, ok: true, moved: false, swapped: '' };
        const state = clone(input);
        for (const [key, other] of Object.entries(slots)) if (state.c[other].pe < 0) { state.c[other].pe = Number(key); state.c[other].peAt = 0; }
        const other = slots[slot] || '';
        state.c[id].pe = slot; state.c[id].peAt = now;
        if (other) { state.c[other].pe = from; state.c[other].peAt = now; }
        return { state, ok: true, moved: true, swapped: other };
    };
    const memories = (state) => Object.keys(state.c).filter(id => state.c[id].w === 'memory').sort((a, b) => (state.c[b].endDay > state.c[a].endDay ? 1 : -1));
    const giftReady = (state, id, today) => {
        const c = state.c[id];
        if (!c || c.w !== 'forest' || has(state.g, `dar|${id}|${today}`)) return false;
        // Moudrý obyvatel lesa (oddíl 26, úroveň 5 a 8) nosí dárek častěji
        return rand(state.seed || 'les', `dar|${id}|${today}`) < wisdomGiftChance(c);
    };
    const claimGift = (input, id, today) => {
        if (!giftReady(input, id, today)) return fail(input, 'Dárek dnes není.');
        const state = clone(input);
        const seed = state.seed || 'les';
        const key = `dar|${id}|${today}`;
        const r = rand(seed, `${key}|co`);
        const content = r < 0.7 ? { f: 3 + Math.floor(rand(seed, `${key}|kolik`) * 4) } : { i: { [pickWeighted(GAME_ITEMS.basic, rand(seed, `${key}|predmet`))]: 1 } };
        // Obyvatel lesa přinese i kousek materiálu na stavbu (hlavně vlnu), dokud se staví (oddíl 25)
        addMats(state, content, today, [matPick(seed, key, 'les')], 'les');
        const out = grant(state, key, today, content);
        state.c[id].pet = today;
        return { state, ok: true, grant: out };
    };

    // --- Sloučení dvou stavů (zařízení a účet): nic se neztratí ---
    const unionDays = (a, b, max) => [...new Set([...a, ...b])].sort().slice(-max);
    const maxMap = (a, b) => { const out = { ...a }; for (const [k, v] of Object.entries(b)) out[k] = maxDay(out[k], v); return out; };
    const mergeCreature = (x, y) => {
        const newer = y.at > x.at ? y : x;
        const out = {
            eg: !isSuperEgg(x.eg) && isSuperEgg(y.eg) ? y.eg : x.eg, sp: x.sp || y.sp, got: minDay(x.got, y.got), hatched: minDay(x.hatched, y.hatched), st: newer.st,
            grown: unionDays(x.grown, y.grown, 120), gn: Math.max(x.gn, y.gn), boost: unionDays(x.boost, y.boost, 120),
            done: maxMap(x.done, y.done), sick: maxMap(x.sick, y.sick), cured: maxMap(x.cured, y.cured),
            name: y.nameAt > x.nameAt ? y.name : x.name || y.name, nameAt: Math.max(x.nameAt, y.nameAt), pet: maxDay(x.pet, y.pet),
            w: y.at === x.at && [x.w, y.w].includes('sklad') && HOMES.includes(x.w === 'sklad' ? y.w : x.w) ? (x.w === 'sklad' ? y.w : x.w) : newer.w, at: newer.at, adult: minDay(x.adult, y.adult), end: newer.end, endDay: newer.endDay, endCare: newer.endCare,
            pe: y.peAt > x.peAt ? y.pe : x.pe, peAt: Math.max(x.peAt, y.peAt)
        };
        // Pamlsky: sjednocené dny (stejný den z obou zařízení: ten dřív v abecedě, ať je výsledek všude stejný); barva: kdo ji má
        const tr = { ...(y.tr || {}), ...(x.tr || {}) };
        for (const [day, item] of Object.entries(y.tr || {})) if (item < tr[day]) tr[day] = item;
        if (Object.keys(tr).length) out.tr = cleanTreats(tr);
        const col = [x.col, y.col].filter(Boolean).sort()[0];
        if (col) out.col = col;
        // Oddíl 26: viděná fáze z kteréhokoli zařízení (proměnu, kterou hráč už viděl jinde, nezopakuje)
        const ps = Math.max(x.ps || 0, y.ps || 0);
        if (out.hatched && ps) out.ps = ps;
        // Oddíl 22: objevené oblíbené věci (dřívější den objevu) a naučené věty (sjednocené dny; stejný den ta dřív v abecedě)
        const fv = { ...(y.fv || {}) };
        for (const [need, day] of Object.entries(x.fv || {})) fv[need] = minDay(fv[need], day);
        if (Object.keys(fv).length) out.fv = fv;
        const ln = { ...(y.ln || {}) };
        for (const [day, text] of Object.entries(x.ln || {})) if (!ln[day] || text < ln[day]) ln[day] = text;
        const learned = cleanLearned(ln);
        if (Object.keys(learned).length) out.ln = learned;
        // Oddíl 23: nic se neztratí ani nesníží. Jiskry po dnech sjednocené (stejný den s různou vlastností dostane obě písmena),
        // dopočítané jiskry, pírka a kapky na maximum, obory sjednocené v pořadí slotů, znamení a číslo z kteréhokoli zařízení
        const sk = { ...(x.sk || {}) };
        for (const [day, v] of Object.entries(y.sk || {})) {
            const a = sk[day] || '';
            sk[day] = a === '*' || !a ? v : v === '*' ? a : TRAITS.filter(t => a.includes(t) || v.includes(t)).join('') || '-';
        }
        if (Object.keys(sk).length) out.sk = cleanSparks(sk);
        const skd = maxDay(x.skd, y.skd);
        if (skd) out.skd = skd;
        for (const [key, max] of [['sb', 9999], ['pk', TRAIT_MAX]]) {
            const m = cleanTraitNums(Object.fromEntries(TRAITS.map(t => [t, Math.max((x[key] && x[key][t]) || 0, (y[key] && y[key][t]) || 0)])), max);
            if (Object.keys(m).length) out[key] = m;
        }
        const kp = cleanDrops(Object.fromEntries(TOPIC_IDS.map(t => [t, Math.max((x.kp && x.kp[t]) || 0, (y.kp && y.kp[t]) || 0)])));
        if (Object.keys(kp).length) out.kp = kp;
        const ob = cleanObory([...(x.ob || []), ...(y.ob || [])]);
        if (ob.length) out.ob = ob;
        const lt = cleanDayTopics({ ...(y.lt || {}), ...(x.lt || {}) }, out.ln);
        if (Object.keys(lt).length) out.lt = lt;
        const zn = [x.zn, y.zn].filter(Boolean).sort((a, b) => (a === 'zadne') - (b === 'zadne') || (a < b ? -1 : a > b ? 1 : 0))[0];
        if (zn) out.zn = zn;
        const no = [x.no, y.no].filter(Boolean).sort()[0];
        if (no) out.no = no;
        // Nasazený styl karty: z novější volby (kr.wa), jinak ten dřív v abecedě; karta tvora (nest-cards.js merge) nic neztratí
        const wx = (x.kr && x.kr.wa) || 0;
        const wy = (y.kr && y.kr.wa) || 0;
        const card = wx !== wy ? (wy > wx ? y.card || x.card : x.card || y.card) : [x.card, y.card].filter(Boolean).sort()[0];
        if (card) out.card = card;
        const kr = Cards.merge(x.kr, y.kr);
        if (kr) out.kr = kr;
        fixMarketCard(out);
        fixWorn(out);
        // Karty vejce a fází (oddíl 30): každá jednou, viděná na kterémkoli zařízení = viděná
        const ke = Cards.mergeExtras(x.ke, y.ke);
        if (ke) out.ke = ke;
        // Oddíl 26: body moudrosti a den učení na maximum (dárky za úrovně mají pevný klíč, takže se nezdvojí)
        const mw = Math.max(x.mw || 0, y.mw || 0);
        if (mw) out.mw = mw;
        const mwd = maxDay(x.mwd, y.mwd);
        if (mwd) out.mwd = mwd;
        if (x.bal || y.bal) out.bal = 1;
        // Oddíl 33: darovaný tvor je pryč i na zařízení, kde se o něm ještě neví (dar potvrdil server). Vrátí se jen tím, že znovu
        // přijde jako dárek (dr a novější at než darování)
        const dr = maxDay(x.dr, y.dr);
        if (dr) out.dr = dr;
        const od = (y.dr || '') > (x.dr || '') ? y.od || x.od : x.od || y.od;
        if (od) out.od = od;
        const tz = maxDay(x.tz, y.tz);
        if (tz) out.tz = tz;
        const mk = maxDay(x.mk, y.mk);
        if (mk) out.mk = mk;
        // Oddíl 33 a 34: darovaný, vyměněný i prodaný tvor zůstane pryč (novější z obou konců)
        const gave = [x, y].filter(item => GONE_ENDS.includes(item.end)).sort((a, b) => b.at - a.at)[0];
        if (gave) {
            const other = gave === x ? y : x;
            if (GONE_ENDS.includes(other.end) || !((other.dr || other.tz) && other.at > gave.at)) {
                out.w = 'memory'; out.end = gave.end; out.endDay = gave.endDay; out.endCare = gave.endCare; out.at = Math.max(out.at, gave.at);
                if (gave.gk) out.gk = gave.gk; else delete out.gk;
                if (gave.kd) out.kd = gave.kd;
            }
        }
        // Odlétla na jednom zařízení, ale na druhém se o ni někdo staral později: je zpátky (odlet se případně spočítá znovu)
        if (out.w === 'memory' && (out.end === 'flown' || out.end === 'cooled') && lastCare(out) > out.endCare) {
            const alive = [x, y].find(item => item.w !== 'memory');
            out.w = alive ? alive.w : placeOf(out); out.end = ''; out.endDay = ''; out.endCare = '';
        }
        // Dospělá zůstane dospělá, i kdyby druhé zařízení mělo starší stav; kde je (hnízdo, nebo les), rozhodne novější přesun.
        // Dny péče, za které tvor ještě nedostal jiskru, se nezahodí: '*' = rozhodne se podle záznamu her (settle)
        if (out.gn >= growOf(out.sp)[5] && out.hatched) {
            const open = out.grown.filter(day => day >= maxDay(out.hatched, out.skd) && !(out.sk && out.sk[day]));
            if (open.length) out.sk = cleanSparks({ ...(out.sk || {}), ...Object.fromEntries(open.map(day => [day, '*'])) });
            out.grown = []; out.boost = []; out.sick = {}; out.cured = {};
        }
        return out;
    };
    const merge = (left, right, today = '', now = Date.now()) => {
        const a = parse(left);
        const b = parse(right);
        const out = emptyState(a.me);
        out.play = a.play;
        // Verze: nejstarší z rozehraných stavů (migrace v settle se pak udělá jednou, pod pevným klíčem)
        out.v = Math.min(VERSION, ...[a, b].filter(started).map(s => s.v));
        out.seed = [a.seed, b.seed].filter(Boolean).sort()[0] || '';
        out.start = minDay(a.start, b.start);
        out.offer = { n: Math.max(a.offer.n, b.offer.n), next: maxDay(a.offer.next, b.offer.next) };
        out.x = { ...b.x, ...a.x };
        for (const id of new Set([...Object.keys(a.c), ...Object.keys(b.c)])) {
            if (has(out.x, id)) continue;
            out.c[id] = a.c[id] && b.c[id] ? mergeCreature(a.c[id], b.c[id]) : clone(a.c[id] || b.c[id]);
        }
        // Odměny: pozdější hranice base vyhrává (její base už obsahuje starší odměny)
        const [first, second] = b.base.before > a.base.before ? [b, a] : [a, b];
        out.base = clone(first.base);
        out.base.better = maxDay(a.base.better, b.base.better);
        for (const source of [first, second]) {
            for (const [key, g] of Object.entries(source.g)) {
                if (out.base.before && g.d < out.base.before) continue;
                if (!has(out.g, key) || JSON.stringify(g) > JSON.stringify(out.g[key])) out.g[key] = clone(g);
            }
        }
        for (const source of [a, b]) {
            for (const [id, dev] of Object.entries(source.dev)) {
                const mine = out.dev[id] || { f: 0, b: {}, u: {} };
                const mx = (p, q) => { const r = { ...p }; for (const [k, v] of Object.entries(q)) r[k] = Math.max(r[k] || 0, v); return r; };
                out.dev[id] = { f: Math.max(mine.f, dev.f), b: mx(mine.b, dev.b), u: mx(mine.u, dev.u) };
            }
        }
        for (const source of [a, b]) {
            for (const [from, sit] of Object.entries(source.sits)) {
                const mine = out.sits[from];
                out.sits[from] = mine ? { to: minDay(mine.to, sit.to), i: Math.max(mine.i, sit.i) } : { ...sit };
            }
        }
        const al = { ...(b.al || {}) };
        for (const [key, day] of Object.entries(a.al || {})) al[key] = minDay(al[key], day);
        if (Object.keys(al).length) out.al = al;
        const ka = { ...(b.ka || {}) };
        for (const [key, day] of Object.entries(a.ka || {})) ka[key] = minDay(ka[key], day);
        if (Object.keys(ka).length) out.ka = ka;
        // Výzdoba: celá z novějšího stavu (tam ji hráč naposledy upravil)
        const dzFrom = (b.dzAt || 0) > (a.dzAt || 0) ? b : a;
        if (dzFrom.dz) out.dz = clone(dzFrom.dz);
        if (dzFrom.dzAt) out.dzAt = dzFrom.dzAt;
        // Oddíl 23: záznam her po dnech na maximum, parťák a strážce z novější volby, dnešní nápovědy na maximum (nikdy víc nápověd),
        // hráčův profil z kteréhokoli zařízení, den posledního dárku strážce pozdější
        const act = { ...(b.act || {}) };
        for (const [day, row] of Object.entries(a.act || {})) act[day] = Object.fromEntries(TRAITS.map(t => [t, Math.max(row[t] || 0, (act[day] && act[day][t]) || 0)]));
        const cleanedAct = cleanAct(act);
        if (Object.keys(cleanedAct).length) out.act = cleanedAct;
        for (const role of ['pt', 'gd']) {
            const from = (b[`${role}At`] || 0) > (a[`${role}At`] || 0) ? b : a;
            if (from[role] !== undefined) out[role] = from[role];
            if (from[`${role}At`]) out[`${role}At`] = from[`${role}At`];
            if (from[`${role}d`]) out[`${role}d`] = from[`${role}d`];
        }
        if (a.np || b.np) {
            const day = maxDay(a.np && a.np.d, b.np && b.np.d);
            const u = {};
            for (const src of [a.np, b.np]) if (src && src.d === day) for (const [t, n] of Object.entries(src.u)) u[t] = Math.max(u[t] || 0, n);
            out.np = { d: day, u };
        }
        if (a.pf || b.pf) out.pf = clone(a.pf || b.pf);
        const tl = maxDay(a.tl, b.tl);
        if (tl) out.tl = tl;
        // Oddíl 25: postavené etapy z obou zařízení (dřívější den); materiál za etapu se počítá z etap, takže jen jednou
        const bd = { ...(b.bd || {}) };
        for (const [key, day] of Object.entries(a.bd || {})) bd[key] = minDay(bd[key], day);
        if (Object.keys(bd).length) out.bd = bd;
        // Oddíl 32: balíčky z obou zařízení (každý klíč jednou); když se tentýž balíček otevřel na dvou zařízeních různě, vejce
        // (stejné id) dostane druh podle vítězné volby, dokud se nevylíhne
        const bal = mergePacks(a.bal, b.bal);
        if (Object.keys(bal).length) out.bal = bal;
        for (const [key, p] of Object.entries(bal)) {
            const c = p.o && out.seed ? out.c[packId(out.seed, key)] : null;
            if (c && !c.hatched && c.sp !== p.c[p.p]) { c.sp = p.c[p.p]; c.eg = packEgg(out.seed, packId(out.seed, key), c.sp); }
        }
        // Oddíl 32: Sbírka karet z obou zařízení (klíč balíčku#pořadí jednou, nic se nezdvojí)
        const sb = mergeCollection(a.sb, b.sb);
        if (Object.keys(sb).length) out.sb = sb;
        // Oddíl 33b: karty v úschově a vyměněné z obou zařízení (návrat platí, kde se stal)
        const kx = mergeKx(a.kx, b.kx);
        if (Object.keys(kx).length) out.kx = kx;
        // Oddíl 24: luxusní karta za milník alba jen jednou (použitá na dvou zařízeních různě: platí dřívější, pak menší id tvora)
        const lx = mergeLux(a.lx, b.lx);
        if (Object.keys(lx).length) { out.lx = lx; luxReconcile(out); }
        // Oddíl 34: platby za koupě na burze podle id nabídky (stejná platba ze dvou zařízení jen jednou)
        const bz = { ...(b.bz || {}) };
        for (const [key, pay] of Object.entries(a.bz || {})) if (!bz[key] || JSON.stringify(pay) > JSON.stringify(bz[key])) bz[key] = clone(pay);
        if (Object.keys(bz).length) out.bz = bz;
        // Oddíl 36: vyrovnání zásoby z obou zařízení (u každé věci větší), pak doplnit, co by po sloučení bylo pod nulou (tentýž
        // poslední kus prodaný či spotřebovaný na dvou zařízeních); vyplacená peříčka zůstanou
        const sf = { ...(b.sf || {}) };
        for (const [id, n] of Object.entries(a.sf || {})) sf[id] = Math.max(sf[id] || 0, n);
        if (Object.keys(sf).length) out.sf = sf;
        // Oddíl 34 (verze 2): karty ze sbírky na burze podle klíče karty (návrat a prodej z kteréhokoli zařízení platí), příhozy
        // z novějšího snímku
        const sbb = mergeSbb(a.sbb, b.sbb);
        if (Object.keys(sbb).length) out.sbb = sbb;
        const bh = [a.bh, b.bh].filter(Boolean).sort((p, q) => q.t - p.t)[0];
        if (bh) out.bh = clone(bh);
        // Oddíl 35: pořadí v albech a vlastní alba podle novější úpravy, smazání vyhrává nad starší úpravou
        const ab = mergeAlbums(a.ab, b.ab);
        if (Object.keys(ab).length) out.ab = ab;
        settleStock(out);
        trimGrants(out);
        resolveNest(out, today || maxDay(...Object.values(out.c).map(c => c.got)) || '2000-01-01', now);
        return out;
    };

    // --- Vývojářský režim (nest-ui.js panel Vývojář, jen se zkušebním postupem v app.js: stav se před zkouškou zazálohuje
    // a do účtu se nesynchronizuje). Každá funkce vrací { state, ok } jako ostatní a na konci stav usadí k dnešku. ---
    const DEV_NEGLECT = [[0, 'V pořádku'], [3, 'Smutná'], [5, 'Nemocná'], [8, 'Poslední varování'], [13, 'Hrozí odlet'], [14, 'Odletí']];
    const devDone = (state, today, now) => { const after = settle(state, today, now); return { state: after.state, ok: true, events: after.events }; };
    // place: s kým nástroj pracuje – hnízdo ('nest'), nebo Vánoční krmítko ('krmitko'); panel ho bere z obrazovky, ze které se otevřel
    const devNest = (state, place = 'nest') => { const id = homeId(state, place); return id ? [id, state.c[id]] : [null, null]; };
    // Libovolné vejce do hnízda (co v hnízdě bylo, uhne jako u devEmpty: vejce do skladu, dospělá do lesa, mladá sovička k babičce);
    // sp = druh, který se vylíhne ('' = náhodně podle vejce). Vejce Vánočního tvora (Vánoční vejce, hýlek) jde do Vánočního krmítka.
    // place (oddíl 25): do kterého postaveného hnízda (panel ho bere z obrazovky); jiný druh bydlení jde na své místo
    const devEgg = (input, today, { s: shape = 'ovalne-hladke', c: color = 'kremova', sp = '' } = {}, now = Date.now(), place = '') => {
        const state = clone(input);
        const id = `dev-${now.toString(36)}`;
        const egg = newCreature({ s: has(EGG_SHAPES, shape) ? shape : 'ovalne-hladke', c: has(EGG_COLORS, color) ? color : 'kremova' }, today, 'nest', now);
        if (SPECIES_IDS.includes(sp)) egg.sp = sp;
        egg.w = HOMES.includes(place) && kindOf(place) === placeOf(egg) && siteBuilt(state, place) ? place : placeOf(egg);
        const [, old] = devNest(state, egg.w);
        if (old) { old.at = now; if (!old.hatched) { old.w = 'sklad'; old.st = today; } else if (isAdult(old)) old.w = 'forest'; else old.w = 'wait'; }
        state.c[id] = egg;
        ensureSeed(state);
        ensureDevice(state);
        state.start = state.start || today;
        return devDone(state, today, now);
    };
    // Fáze: 0 vejce, 'ready' vejce k líhnutí, 1–4 sovička, 5 dospělá (zůstane v hnízdě); potřeby se splní dnešním dnem
    const devPhase = (input, today, phase, now = Date.now(), place = 'nest') => {
        const state = clone(input);
        const [id, c] = devNest(state, place);
        if (!c) return fail(input, emptyText(place));
        c.grown = []; c.boost = []; c.sick = {}; c.cured = {};
        if (phase === 0 || phase === 'ready') {
            c.hatched = '';
            c.gn = phase === 'ready' ? growOf(c.sp)[1] : 0;
            c.done = { teplo: today };
            c.adult = '';
            delete c.ps;
        } else {
            const p = Math.max(1, Math.min(5, Number(phase) || 1));
            if (!c.hatched) { c.hatched = today; c.sp = c.sp || (isSuperEgg(c.eg) ? EGG_SHAPES[c.eg.s].sp : speciesFor(ensureSeed(state), id, eggTier(c))); }
            if (!c.name) { c.name = NAMES[hash(id) % NAMES.length]; c.nameAt = now; }
            c.gn = growOf(c.sp)[p];
            c.done = Object.fromEntries(OWL_NEEDS.map(need => [need, today]));
            if (p < 5) c.adult = '';
            // Proměna (oddíl 26): směrem nahoru se ukáže z poslední viděné fáze, dolů nic
            c.ps = Math.min(c.ps || p, p);
        }
        c.got = minDay(c.got, c.hatched || c.got);
        return devDone(state, today, now);
    };
    const devSpecies = (input, today, sp, now = Date.now(), place = 'nest') => {
        const state = clone(input);
        const [, c] = devNest(state, place);
        if (!c || !SPECIES_IDS.includes(sp)) return fail(input, 'Tohle nejde.');
        if (homeOf(sp) !== place) return fail(input, place === 'krmitko' ? 'V krmítku bydlí jen Vánoční tvor.' : 'Tenhle tvor bydlí ve Vánočním krmítku.');
        c.sp = sp;
        return devDone(state, today, now);
    };
    // Nemoc hned (kind), nebo 'cure' = vyléčit vše
    const devSick = (input, today, kind, now = Date.now(), place = 'nest') => {
        const state = clone(input);
        const [, c] = devNest(state, place);
        if (!c) return fail(input, emptyText(place));
        if (kind === 'cure') { for (const ill of ILL_IDS) if (c.sick[ill]) c.cured[ill] = maxDay(today, c.sick[ill]); }
        else if (ILL_IDS.includes(kind)) { c.sick[kind] = today; delete c.cured[kind]; }
        else return fail(input, 'Taková nemoc není.');
        return devDone(state, today, now);
    };
    // Potřeba na úroveň (0–100 po 25): poslední péče před tolika dny, kolik je potřeba na úroveň
    const devNeed = (input, today, need, level, now = Date.now(), place = 'nest') => {
        const state = clone(input);
        const [, c] = devNest(state, place);
        if (!c || !needsOf(c).includes(need)) return fail(input, 'Tohle teď nepotřebuje.');
        const days = Math.max(0, Math.min(4, Math.round((100 - Number(level)) / 25)));
        const day = addDays(today, -days);
        c.done[need] = day;
        if (c.got > day) c.got = day;
        if (c.hatched > day) c.hatched = day;
        return devDone(state, today, now);
    };
    // Zanedbání: poslední péče o všechno před N dny (5 = nemoci, 13 = hrozí odlet, 14 = odletí / vejce zchladne)
    const devNeglect = (input, today, days, now = Date.now(), place = 'nest') => {
        const state = clone(input);
        const [, c] = devNest(state, place);
        if (!c) return fail(input, emptyText(place));
        const day = addDays(today, -Math.max(0, Math.floor(days)));
        for (const need of needsOf(c)) c.done[need] = day;
        if (c.got > day) c.got = day;
        if (c.hatched > day) c.hatched = day;
        c.sick = {}; c.cured = {};
        state.sits = {};
        return devDone(state, today, now);
    };
    // +1 den: všechny dny stavu se posunou o den zpět (jako by den uběhl); care = ten den byla celá péče (a růst, je-li zdravá)
    const shiftDays = (state, n) => {
        const shift = (day) => (isDay(day) ? addDays(day, n) : day);
        const shiftMap = (map) => Object.fromEntries(Object.entries(map).map(([k, v]) => [k, shift(v)]));
        for (const c of Object.values(state.c)) {
            for (const key of ['got', 'hatched', 'st', 'pet', 'endDay', 'endCare']) c[key] = shift(c[key]);
            c.grown = c.grown.map(shift); c.boost = c.boost.map(shift);
            c.done = shiftMap(c.done); c.sick = shiftMap(c.sick); c.cured = shiftMap(c.cured);
            // Oddíl 23: jiskry po dnech a začátek počítání
            if (c.sk) c.sk = Object.fromEntries(Object.entries(c.sk).map(([day, v]) => [shift(day), v]));
            if (c.skd) c.skd = shift(c.skd);
        }
        if (state.act) state.act = Object.fromEntries(Object.entries(state.act).map(([day, row]) => [shift(day), row]));
        for (const key of ['ptd', 'gdd', 'tl']) if (state[key]) state[key] = shift(state[key]);
        state.sits = Object.fromEntries(Object.entries(state.sits).map(([from, sit]) => [shift(from), { ...sit, to: shift(sit.to) }]));
        state.offer.next = shift(state.offer.next);
    };
    // (s péčí v hnízdě i ve Vánočním krmítku: den, kdy hráč udělal všechno)
    const devDay = (input, today, care = true, now = Date.now()) => {
        const state = clone(input);
        shiftDays(state, -1);
        const yesterday = addDays(today, -1);
        for (const place of HOMES) {
            const [, c] = devNest(state, place);
            if (!c || !care) continue;
            for (const need of needsOf(c)) c.done[need] = yesterday;
            if (!sickList(c).length && !hatchReady(c) && phaseOf(c) < 5 && !c.grown.includes(yesterday)) c.grown.push(yesterday);
        }
        return devDone(state, today, now);
    };
    // Dorůst do další fáze (vejce: připravené k líhnutí)
    const devGrow = (input, today, now = Date.now(), place = 'nest') => {
        const [, c] = devNest(input, place);
        if (!c) return fail(input, emptyText(place));
        if (!c.hatched) return devPhase(input, today, 'ready', now, place);
        return devPhase(input, today, Math.min(5, phaseOf(c) + 1), now, place);
    };
    // Barva tvora doma (vývojář): kterákoli barva či vzor, které druh má (colorsFor, i Zlatá třpytivá a vzory). Dospělému se nastaví
    // hned; mladý s adult: true rovnou dospěje v té barvě (jako devPhase 5). Karta a album zůstanou (styl karty se nemění).
    const devColor = (input, today, col, now = Date.now(), place = 'nest', adult = false) => {
        const [id, c0] = devNest(input, place);
        if (!c0 || !c0.hatched) return fail(input, 'Barvu má jen vylíhnutý tvor.');
        if (!colorsFor(c0.sp).includes(col)) return fail(input, 'Tuhle barvu tenhle tvor mít nemůže.');
        if (!isAdult(c0) && !adult) return fail(input, 'Barva se ustálí v dospělosti.');
        let state = clone(input);
        if (!isAdult(c0)) {
            const grown = devPhase(state, today, 5, now, place);
            if (!grown.ok) return grown;
            state = grown.state;
        }
        state.c[id].col = col;
        return devDone(state, today, now);
    };
    // Styl karty libovolnému vylíhnutému tvorovi (vývojář): přidá styl do sbírky karty a nasadí ho; tvor bez karty dostane los
    // za dospělost s tímto stylem (už viděný, okno odhalení se neukáže). Album stylů se doplní.
    const devCard = (input, today, id, style, now = Date.now()) => {
        const c0 = input.c[id];
        if (!c0 || !c0.hatched || !c0.sp || c0.w === 'memory') return fail(input, 'Kartu má jen vylíhnutý tvor.');
        if (!has(Cards.STYLE_TIER, style)) return fail(input, 'Takový styl není.');
        const state = clone(input);
        const c = state.c[id];
        const kr = { ...(c.kr || {}) };
        kr.s = { ...(kr.s || {}), [style]: minDay((kr.s || {})[style], today) };
        if (!kr.r || !kr.r.length) { kr.r = [{ k: 'd', d: today, s: style, t: Cards.tierOf(style) }]; kr.v = 1; }
        kr.wa = now;
        c.kr = Cards.clean(kr);
        c.card = style;
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [style]: minDay((state.ka || {})[style], today) });
        return devDone(state, today, now);
    };
    // Póza karty (vývojář): oči, moment, zrcadlení, větší, náklon; tvor bez karty ji dostane s první kartou
    const devPose = (input, today, id, pose, now = Date.now()) => {
        const c0 = input.c[id];
        if (!c0 || !c0.kr || !c0.kr.r) return fail(input, 'Tenhle tvor ještě nemá kartu.');
        const state = clone(input);
        const o = Cards.cleanPose(pose) || {};
        if (o.a === 'k' && !hasWings(c0.sp)) return fail(input, 'Tenhle tvor křídla nemá.');
        state.c[id].kr = Cards.clean({ ...state.c[id].kr, o });
        return devDone(state, today, now);
    };
    // Vyleštit hned (vývojář): bez peříček, úkolu a čekání, stejný výběr ze tří stylů jako při běžném leštění
    const devPolish = (input, today, id, style, now = Date.now()) => {
        const c = input.c[id];
        if (!c || !c.hatched) return fail(input, 'Tvor tu není.');
        const info = Cards.polishInfo(ensureSeedView(input), id, c, today, Infinity);
        if (!info.to) return fail(input, info.reason);
        if (!info.options.includes(style)) return fail(input, 'Tenhle styl teď vybrat nejde.');
        const state = clone(input);
        const t = state.c[id];
        t.kr = Cards.clean({ ...t.kr, l: [...(t.kr.l || []), { d: today, s: style, t: info.to }], s: { ...(t.kr.s || {}), [style]: minDay((t.kr.s || {})[style], today) }, wa: now });
        t.card = style;
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [style]: minDay((state.ka || {})[style], today) });
        return { state, ok: true, style, tier: info.to, cost: 0 };
    };
    // Předměty v libovolném počtu (i nad strop), peříčka a vejce do skladu (i nad 5)
    const devGive = (input, today, { items = {}, feathers = 0, eggs = [] } = {}, now = Date.now()) => {
        const state = clone(input);
        const out = { d: today };
        const clean = cleanCounts(items, 100000);
        if (Object.keys(clean).length) out.i = clean;
        if (num(feathers, 1e6)) out.f = num(feathers, 1e6);
        let key = `dev|${now.toString(36)}`;
        for (let i = 2; has(state.g, key); i++) key = `dev|${now.toString(36)}-${i}`;
        if (out.i || out.f) state.g[key] = out;
        eggs.forEach((eg, i) => {
            const id = `dev-${now.toString(36)}-${i}`;
            const egg = newCreature({ s: has(EGG_SHAPES, eg.s) ? eg.s : 'ovalne-hladke', c: has(EGG_COLORS, eg.c) ? eg.c : 'kremova' }, today, 'sklad', now);
            if (SPECIES_IDS.includes(eg.sp)) egg.sp = eg.sp;
            state.c[id] = egg;
        });
        ensureDevice(state);
        return devDone(state, today, now);
    };

    // Prázdné hnízdo: co v něm je, nezmizí (vejce do skladu, dospělá do Sovího lesa, mladá sovička čeká u babičky)
    const devEmpty = (input, today, now = Date.now(), place = 'nest') => {
        const state = clone(input);
        const [id, c] = devNest(state, place);
        if (!c) return fail(input, place === 'krmitko' ? 'Krmítko už je prázdné.' : 'Hnízdo už je prázdné.');
        c.at = now;
        if (!c.hatched) { c.w = 'sklad'; c.st = today; } else if (isAdult(c)) c.w = 'forest'; else c.w = 'wait';
        void id;
        return devDone(state, today, now);
    };
    // Dospělá z hnízda do lesa a první (nejstarší) sova z lesa do hnízda
    const devToForest = (input, today, now = Date.now(), place = 'nest') => {
        const [id] = devNest(input, place);
        const result = id ? sendToForest(input, id, now) : fail(input, place === 'krmitko' ? 'V krmítku není dospělý tvor.' : 'V hnízdě není dospělá sova.');
        return result.ok ? devDone(result.state, today, now) : result;
    };
    // První (nejstarší) obyvatel lesa, který bydlí v place (sova do hnízda, Vánoční tvor do krmítka)
    const devFromForest = (input, today, now = Date.now(), place = 'nest') => {
        const id = forest(input).find(f => placeOf(input.c[f]) === kindOf(place));
        const result = id ? bringHome(input, id, today, now, place) : fail(input, place === 'krmitko' ? 'V lese není Vánoční tvor.' : 'Soví les je prázdný.');
        return result.ok ? devDone(result.state, today, now) : result;
    };
    // Stavba (oddíl 25): postavit rozestavěné hnízdo celé hned (všechny zbylé etapy bez materiálu), nebo ho zbourat ('' = poslední
    // postavené), ať jde vyzkoušet víc hnízd i stavba od začátku; tvor ze zbouraného hnízda uhne (resolveNest), nic se neztratí
    const devBuild = (input, today, now = Date.now()) => {
        const site = buildSite(input);
        if (!site) return fail(input, 'Všechna hnízda už stojí.');
        const state = clone(input);
        const bd = { ...(state.bd || {}) };
        for (let n = 1; n <= STAGE_COUNT; n++) bd[`${site}|${n}`] = bd[`${site}|${n}`] || today;
        // Materiál za etapy dostane zkouška zdarma: stejný počet se připíše vývojářskou odměnou, ať zůstatek nespadne pod nulu
        for (let n = stagesDone(state, site) + 1; n <= STAGE_COUNT; n++) state.g[`dev|stavba|${site}|${n}`] = { d: today, i: { ...STAGES[site][n - 1].need } };
        state.bd = bd;
        return devDone(state, today, now);
    };
    const devUnbuild = (input, today, now = Date.now()) => {
        const site = [...SITES].reverse().find(p => stagesDone(input, p) > 0);
        if (!site) return fail(input, 'Žádné hnízdo se nestaví.');
        const state = clone(input);
        for (let n = 1; n <= STAGE_COUNT; n++) { delete state.bd[`${site}|${n}`]; delete state.g[`dev|stavba|${site}|${n}`]; }
        if (!Object.keys(state.bd).length) delete state.bd;
        return devDone(state, today, now);
    };
    // Odebrat všechny kusy předmětu (např. bez dečky, ať jde vyzkoušet vejce bez tepla)
    const devTake = (input, today, itemId, now = Date.now()) => {
        const state = clone(input);
        const n = balance(state).items[itemId] || 0;
        if (!n) return fail(input, 'Tenhle předmět v zásobě není.');
        const dev = ensureDevice(state);
        dev.u[itemId] = (dev.u[itemId] || 0) + n;
        return devDone(state, today, now);
    };

    // Zkušební režim (app.js devApply): stav Hnízda se zazálohuje při prvním vývojářském nástroji a Vrátit můj postup / Ukončit zkoušku ho
    // vrátí. storage = localStorage (nebo cokoli s getItem, setItem, removeItem); 'null' v záloze = Hnízdo před zkouškou nebylo
    const DEV_BACKUP_KEY = 'mudrlant.dev.backup.hnizdo';
    const devBackup = (storage) => { if (storage.getItem(DEV_BACKUP_KEY) === null) storage.setItem(DEV_BACKUP_KEY, storage.getItem(KEY) ?? 'null'); };
    const devRestore = (storage) => {
        const saved = storage.getItem(DEV_BACKUP_KEY);
        if (saved === null) return false;
        if (saved === 'null') storage.removeItem(KEY); else storage.setItem(KEY, saved);
        storage.removeItem(DEV_BACKUP_KEY);
        return true;
    };

    // --- Oddíl 22 (docs/SOVICKA.md): oblíbené věci, potřeby navíc (voda, učení, úklid, zima) a výzdoba hnízda ---
    // Oblíbené věci podle druhu: hlad (jídlo), nalada (hračka), u některých i cistota (písková či sněhová koupel, leštidlo). Oblíbená věc
    // dá peříčko navíc a radost, poprvé se „objeví“ (c.fv) a Mudrlant řekne pravdivý fakt o tom, co druh jí (fact). Druh bez řádku
    // (třeba nový tvor) oblíbené věci nemá, jinak se nic nemění: nový tvor = jeden řádek tady.
    const FAV_NEEDS = ['hlad', 'nalada', 'cistota'];
    const FAV_BONUS = 1;
    const FAVS = {
        sycek: { hlad: 'brouci', nalada: 'micek-z-peri', fact: 'Sýček loví hodně velkého hmyzu a žížal, nejen myši. Často je sbírá přímo na zemi.' },
        pustik: { hlad: 'mysi-susenka', nalada: 'siska', fact: 'Puštík spolkne myš celou. Chlupy a kůstky, které nestráví, pak vyvrhne jako takzvaný vývržek.' },
        palena: { hlad: 'mysi-susenka', nalada: 'klubicko', fact: 'Rodina sov pálených uloví za rok i několik tisíc myší a hrabošů. Proto je lidé rádi vídají ve stodolách.' },
        kalous: { hlad: 'mysi-susenka', nalada: 'pericko-na-proutku', fact: 'Kalous ušatý loví skoro jen hraboše. Když je hrabošů hodně, vyvede i víc mláďat.' },
        pustovka: { hlad: 'mysi-susenka', nalada: 'zrcatko', fact: 'Kalous pustovka loví hraboše nízkým letem nad loukou a nad kořistí se umí na chvilku zastavit ve vzduchu.' },
        vyrecek: { hlad: 'brouci', nalada: 'zvonecek', fact: 'Výreček malý loví hlavně velký hmyz: kobylky, cvrčky a můry. Proto na zimu odlétá do Afriky, kde hmyzu nechybí.' },
        kulisek: { hlad: 'mysi-susenka', nalada: 'siska', fact: 'Kulíšek nejmenší si na zimu dělá zásoby: ulovené myšky schovává do dutin stromů.' },
        rousny: { hlad: 'mysi-susenka', nalada: 'bubliny', fact: 'Sýc rousný si v zimě ukládá myšky do dutin. Když zmrznou, rozmrazí je vlastním tělem, jako když sedí na vejcích.' },
        belavy: { hlad: 'mysi-susenka', nalada: 'micek-z-peri', fact: 'Puštík bělavý loví hlavně hraboše, ale zvládne i větší kořist, třeba mladého zajíce.' },
        krahujova: { hlad: 'mysi-susenka', nalada: 'zvonecek', fact: 'Sovice krahujová loví hlavně ve dne. Číhá na špičce stromu a na hraboše se vrhne jako dravec.' },
        snezna: { hlad: 'mysi-susenka', nalada: 'bubliny', fact: 'Sovice sněžná loví v tundře lumíky. Jedna sova jich za rok sní i přes tisíc.' },
        bradaty: { hlad: 'mysi-susenka', nalada: 'klubicko', fact: 'Puštík bradatý slyší hraboše pod sněhem a pro kořist prorazí sníh hluboký skoro půl metru.' },
        vyr: { hlad: 'mysi-susenka', nalada: 'siska', fact: 'Výr velký je nejsilnější sova Evropy. Uloví i ježka a jeho bodlin se nebojí.' },
        blakiston: { hlad: 'rybicka', nalada: 'bubliny', fact: 'Výr Blakistonův loví hlavně ryby, třeba lososy, pstruhy a štiky. V zimě číhá u míst, kde řeka nezamrzla.' },
        trpaslici: { hlad: 'brouci', nalada: 'zvonecek', fact: 'Kulíšek trpasličí jí hlavně hmyz: můry, cvrčky a brouky. Uloví i štíra.' },
        lednacek: { hlad: 'rybicka', nalada: 'bubliny', fact: 'Ledňáček loví malé rybky. Rybku omráčí úderem o větev a spolkne ji vždycky hlavou napřed.' },
        tukan: { hlad: 'boruvky', nalada: 'micek-z-peri', fact: 'Tukan obrovský jí hlavně šťavnaté ovoce, občas i hmyz, vejce nebo malou ještěrku.' },
        plamenak: { hlad: 'krevetky', nalada: 'zrcatko', fact: 'Plameňák jí s hlavou dolů: zobákem cedí z vody drobné korýše a řasy. Karotenoidy z nich mu barví peří do růžova.' },
        dracek: { hlad: 'papricka', nalada: 'zvonecek', fact: 'Pálivost papriček dělá látka kapsaicin. Savce pálí, ale ptáci ji necítí, a tak semínka papriček roznášejí dál.' },
        fenix: { hlad: 'datle', nalada: 'zrcatko', fact: 'Řecké slovo phoinix znamená fénix i datlová palma. Podle starořímského básníka Ovidia se fénix živil kapkami kadidla.' },
        axolotl: { hlad: 'zizalky', nalada: 'bubliny', fact: 'Axolotl nemá ostré zuby. Žížalu nebo larvu nasaje i s vodou jako vysavač a spolkne ji vcelku.' },
        tucnak: { hlad: 'rybicka', nalada: 'klubicko', cistota: 'snehova-koupel', fact: 'Tučňák císařský se za rybami a olihněmi potápí až do hloubky přes 500 metrů.' },
        robot: { hlad: 'olejnicka', nalada: 'zrcatko', cistota: 'lestidlo', fact: 'Stroje se mažou olejem, aby se kovové díly netřely a nerezavěly. Skutečný robot ale nejí, energii má z baterie.' },
        raptor: { hlad: 'maso', nalada: 'micek-z-peri', fact: 'Slavná zkamenělina z Mongolska ukazuje velociraptora v souboji s protoceratopsem. Oba je při tom zasypal písek.' },
        pterodaktyl: { hlad: 'rybicka', nalada: 'pericko-na-proutku', fact: 'Pterodaktyl měl dlouhý zobák s drobnými zuby a nejspíš lovil malé rybky a korýše na mělčinách.' },
        albatros: { hlad: 'rybicka', nalada: 'pericko-na-proutku', fact: 'Albatros loví hlavně olihně a ryby u hladiny. Za potravou umí za pár dní přeletět tisíce kilometrů.' },
        slepice: { hlad: 'seminka', nalada: 'zrcatko', cistota: 'piskova-koupel', fact: 'Slepice nemá zuby. Zrní jí rozemele svalnatý žaludek, ve kterém má spolknuté drobné kamínky.' },
        pstros: { hlad: 'seminka', nalada: 'micek-z-peri', cistota: 'piskova-koupel', fact: 'Pštros jí hlavně rostliny a semena. Zuby nemá, a tak polyká kamínky, které mu v žaludku drtí potravu.' },
        ptakopysk: { hlad: 'krevetky', nalada: 'bubliny', fact: 'Ptakopysk loví pod vodou se zavřenýma očima. Krevetky a larvy najde zobákem, který cítí slabé elektrické signály jejich svalů.' },
        hyl: { hlad: 'seminka', nalada: 'siska', fact: 'Hýl louská semínka krátkým silným zobákem. Na jaře rád ozobává i pupeny ovocných stromů.' },
        zelvicka: { hlad: 'pampeliska', nalada: 'siska', fact: 'Suchozemské želvy jsou hlavně býložravé: rády spásají listy a květy pampelišek, jetel i jahody. Zuby nemají, jídlo ukusují ostrým rohovitým zobákem.' },
        noh: { hlad: 'datle', nalada: 'micek-z-peri', fact: 'Datle rostou na datlovníku, palmě z pouští Arábie a severní Afriky, kde se pěstuje už tisíce let. Jsou tak sladké a výživné, že se jim říká chléb pouště.' },
        hipogryf: { hlad: 'pampeliska', nalada: 'zvonecek', fact: 'Koně jsou býložravci a pampelišky jim chutnají. Na pastvě se pasou i 15 hodin denně, protože tráva má málo živin.' }
    };
    const favOf = (sp, need) => (FAVS[sp] && FAVS[sp][need]) || '';
    // Jak věc zní v „má nejradši …“ (nové věci mají ITEMS[…].likes, starší tady)
    const LIKES = { brouci: 'brouky', zizalky: 'žížalky', 'mysi-susenka': 'myší sušenky', krevetky: 'krevetkové kuličky', klubicko: 'klubíčko', 'pericko-na-proutku': 'peříčko na proutku', zvonecek: 'zvoneček' };
    const likesOf = (id) => (ITEMS[id] && (ITEMS[id].likes || LIKES[id])) || (ITEMS[id] ? ITEMS[id].name.toLowerCase() : '');
    // Co o oblíbených věcech hráč už ví: { hlad: 'rybicka', … } jen pro objevené (karta pak ukáže srdíčko „oblíbené“)
    const favsKnown = (c) => Object.fromEntries(FAV_NEEDS.filter(need => c && c.fv && c.fv[need] && favOf(c.sp, need)).map(need => [need, favOf(c.sp, need)]));
    // Věc jen pro některé druhy (ITEMS[…].only): olejnička a leštidlo pro robota, písková koupel pro slepici a pštrosa…
    const fitsSpecies = (itemId, sp) => !ITEMS[itemId] || !ITEMS[itemId].only || ITEMS[itemId].only.includes(sp);
    const ONLY_FOR = { robot: 'robota Šroubka', slepice: 'slepici', pstros: 'pštrosa', tucnak: 'tučňáka' };
    const onlyText = (itemId) => `${ITEMS[itemId].name} je jen pro ${ITEMS[itemId].only.map(sp => ONLY_FOR[sp] || SPECIES[sp].short.toLowerCase()).join(' a ')}.`;
    // Věci podle druhu, které občas přidá Kvíz dne a Dnešní otázky (jen ty, které se mladému tvorovi doma hodí)
    const SPECIES_ITEMS = ['rybicka', 'seminka', 'olejnicka', 'papricka', 'datle', 'maso', 'pampeliska', 'siska', 'zrcatko', 'bubliny', 'micek-z-peri', 'piskova-koupel', 'snehova-koupel', 'lestidlo'];
    const SPECIES_ITEM_CHANCE = 0.3;

    // Potřeby navíc (EXTRA_NEEDS): voda každý den, učení nejdřív 2 dny po posledním (asi 3× týdně), úklid po 4 dnech, v zimě teplo.
    // Jen mladý vylíhnutý tvor doma (ne vejce, ne dospělý, ne při hlídání). Nikdy se nepočítají do péče, růstu ani nemocí.
    const isWinter = (day) => isDay(day) && ['12', '01', '02'].includes(day.slice(5, 7));
    const youngAtHome = (c) => Boolean(c) && inHome(c) && Boolean(c.hatched) && !isAdult(c);
    // Tučňák zimu miluje (výjimka s hláškou), ostatním mladým tvorům doma je v zimě zima
    const WINTER_LOVER = 'tucnak';
    const WINTER_JOKE = 'Tučňák zimu miluje! Doma v Antarktidě mrzne i na minus 40 stupňů. Tučňáci se zahřívají v hloučku a střídají se, kdo stojí uprostřed.';
    const winterNeed = (c) => youngAtHome(c) && c.sp !== WINTER_LOVER;
    const WINTER_ITEMS = ['sala', 'decka'];
    // Miska s vodou podle druhu: jméno karty a fakt; null = nepije (robot by rezavěl)
    const WATER = {
        tucnak: { name: 'Ledová voda', fact: 'Tučňáci umí pít i slanou mořskou vodu. Sůl z těla vylučují žlázou nad očima.' },
        albatros: { name: 'Miska s vodou', fact: 'Albatros pije i mořskou vodu. Sůl navíc vylučuje žlázou a ta mu pak kape ze zobáku.' },
        axolotl: { name: 'Čerstvá voda', fact: 'Axolotl žije celý život ve vodě. Potřebuje čistou a chladnou vodu, v teplé mu není dobře.' },
        ptakopysk: { name: 'Čerstvá voda', fact: 'Ptakopysk tráví ve vodě velkou část dne a pod hladinou vydrží asi dvě minuty.' },
        robot: { name: 'Olejíček', fact: 'Robot nepije vodu, rezavěl by. Kapka oleje do kloubů je pro něj jako doušek vody: všechno pak jde hladce.' }
    };
    const waterOf = (sp) => (has(WATER, sp) ? WATER[sp] : { name: 'Miska s vodou', fact: '' });
    // Robot má místo vody olejíček (stejná potřeba voda, jen jiné texty)
    const WATER_NEED = (sp) => (sp === 'robot' ? { label: 'Olej', action: 'Namazat', done: 'Namazáno', icon: 'droplets' } : {});
    const extraDue = (state, c, id, today) => {
        const x = EXTRA_NEEDS[id];
        if (x.winter && (!isWinter(today) || !winterNeed(c))) return false;
        // Učení a úklid se počítají od vylíhnutí (první den po vylíhnutí ne), voda a zima hned
        const last = maxDay(c.done[id], x.every > 1 ? c.hatched : '');
        return !last || effDays(state, last, today) >= x.every;
    };
    // Seznam potřeb navíc pro tvora dnes: [{ id, label, action, done, icon, today, … }] (dnes splněné i ty, které dnes čekají)
    const extrasOf = (state, c, today) => {
        if (!youngAtHome(c) || inSit(state, today)) return [];
        return Object.keys(EXTRA_NEEDS).filter(id => c.done[id] === today || extraDue(state, c, id, today)).map(id => ({
            id, ...EXTRA_NEEDS[id], today: c.done[id] === today, ...(id === 'uklid' ? messInfo(state, c, today) : {})
        }));
    };
    const winterJoke = (c, today) => (isWinter(today) && youngAtHome(c) && c.sp === WINTER_LOVER ? WINTER_JOKE : '');
    const extraStart = (input, today, need, place) => {
        const state = clone(input);
        const id = homeId(state, place);
        const c = id ? state.c[id] : null;
        if (!c) return { error: emptyText(place) };
        if (inSit(state, today)) return { error: 'Teď hlídá babička sova.' };
        const x = extrasOf(state, c, today).find(e => e.id === need);
        if (!x) return { error: 'Tohle teď nepotřebuje.' };
        if (x.today) return { error: 'Na dnes už hotovo.' };
        return { state, id, c };
    };
    // Voda, úklid (zdarma) a zima (pletená šála se nespotřebuje, dečka ano); učení jde přes learn (správná odpověď)
    const careExtra = (input, today, need, itemId = null, now = Date.now(), place = 'nest') => {
        if (!has(EXTRA_NEEDS, need) || need === 'uceni') return fail(input, 'Tohle teď nepotřebuje.');
        const start = extraStart(input, today, need, place);
        if (start.error) return fail(input, start.error);
        const { state, id, c } = start;
        if (need === 'zima') {
            if (!itemId) return fail(input, 'Zahřeje pletená šála nebo dečka.');
            if (!WINTER_ITEMS.includes(itemId)) return fail(input, 'Tenhle předmět se sem nehodí.');
            if (!(balance(state).items[itemId] > 0)) return fail(input, 'Tenhle předmět nemáš.');
            if (!ITEMS[itemId].keep) useItem(state, itemId);
        } else if (itemId) return fail(input, 'Tohle jde bez předmětu.');
        c.done[need] = today;
        grant(state, `p|${id}|${today}|${need}`, today, { f: EXTRA_NEEDS[need].feathers });
        return { state: settle(state, today, now).state, ok: true, fact: '' };
    };
    // Naučená věta (správná odpověď na otázku z kvízu): uloží se k tvorovi (c.ln, den → věta, posledních LEARN_KEEP) a tvor ji občas řekne
    const LEARN_KEEP = 12;
    const WISDOM_CAP = 9999;
    const LEARN_MAX = 220;
    const cleanFact = (text) => {
        const clean = typeof text === 'string' ? text.replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim() : '';
        return clean.length >= 3 && clean.length <= LEARN_MAX ? clean : '';
    };
    const cleanLearned = (raw) => {
        const out = {};
        if (isObject(raw)) for (const day of Object.keys(raw).filter(isDay).sort().slice(-LEARN_KEEP)) { const text = cleanFact(raw[day]); if (text) out[day] = text; }
        return out;
    };
    const learn = (input, today, fact, now = Date.now(), place = 'nest', topic = '') => {
        const text = cleanFact(fact);
        if (!text) return fail(input, 'Tohle si zapamatovat nejde.');
        const start = extraStart(input, today, 'uceni', place);
        if (start.error) return fail(input, start.error);
        const { state, id, c } = start;
        c.done.uceni = today;
        c.ln = cleanLearned({ ...(c.ln || {}), [today]: text });
        // Téma věty (oddíl 23: karta ukáže větu z oboru) a správná odpověď se počítá do Moudrosti
        const lt = { ...(c.lt || {}) };
        if (TOPIC_IDS.includes(topic)) lt[today] = topic; else delete lt[today];
        c.lt = cleanDayTopics(lt, c.ln);
        if (!Object.keys(c.lt).length) delete c.lt;
        addAct(state, today, 'm', 1);
        grant(state, `p|${id}|${today}|uceni`, today, { f: EXTRA_NEEDS.uceni.feathers });
        return { state: settle(state, today, now).state, ok: true };
    };
    // Co tvor umí říct (od nejnovějšího)
    const learnedFacts = (c) => Object.keys((c && c.ln) || {}).sort().reverse().map(day => c.ln[day]);
    // Záložní otázky, když se otázka z kvízu nepřipraví (bez sítě): pravdivé, o přírodě a tvorech z Hnízda. choices[0] je správná.
    const LEARN_BANK = [
        { q: 'Který pták má největší rozpětí křídel?', choices: ['Albatros stěhovavý', 'Čáp bílý', 'Orel skalní', 'Labuť velká'], fact: 'Albatros stěhovavý má rozpětí křídel až 3,5 metru.' },
        { q: 'Který savec klade vejce?', choices: ['Ptakopysk', 'Bobr', 'Vydra', 'Ježek'], fact: 'Ptakopysk je savec, a přesto klade vejce.' },
        { q: 'Kde hnízdí tučňák císařský?', choices: ['V Antarktidě', 'V Arktidě', 'Na Sahaře', 'V Alpách'], fact: 'Tučňák císařský hnízdí v Antarktidě, a to uprostřed zimy.' },
        { q: 'Která sova je nejmenší v Evropě?', choices: ['Kulíšek nejmenší', 'Výr velký', 'Puštík obecný', 'Sova pálená'], fact: 'Kulíšek nejmenší je velký asi jako vrabec.' },
        { q: 'Kdo vymyslel slovo robot?', choices: ['Josef Čapek', 'Jan Neruda', 'Alois Jirásek', 'Bedřich Smetana'], fact: 'Slovo robot vymyslel Josef Čapek pro hru svého bratra Karla R.U.R.' },
        { q: 'Který pták je největší na světě?', choices: ['Pštros dvouprstý', 'Kondor andský', 'Čáp bílý', 'Labuť velká'], fact: 'Pštros dvouprstý je největší žijící pták a běží až 70 km/h.' },
        { q: 'Z kterého ptáka pochází slepice domácí?', choices: ['Z kura bankivského', 'Z bažanta obecného', 'Z krocana divokého', 'Z páva korunkatého'], fact: 'Slepice domácí pochází z kura bankivského z lesů jihovýchodní Asie.' },
        { q: 'Čím dýchá axolotl?', choices: ['Žábrami i plícemi', 'Jen plícemi', 'Jen kůží', 'Průduchy na hřbetě'], fact: 'Axolotl má péřovité žábry, ale umí dýchat i plícemi a kůží.' }
    ];
    // Záložní otázka ze semínka a dne (try = kolikátá dnes, ať „Jiná otázka“ dá jinou); možnosti zamíchané stejně na všech zařízeních
    const learnQuestion = (seed, day, tries = 0) => {
        const base = LEARN_BANK[hash(`${seed}|${day}|uceni`) % LEARN_BANK.length];
        const item = LEARN_BANK[(LEARN_BANK.indexOf(base) + tries) % LEARN_BANK.length];
        const order = item.choices.map((label, i) => [label, i === 0, rand(seed, `${day}|${tries}|${label}`)]).sort((a, b) => a[2] - b[2]);
        return { title: item.q, choices: order.map(([label, correct]) => ({ label, correct })), fact: item.fact };
    };

    // Úroveň moudrosti (docs/SOVICKA.md oddíl 26): dospělý tvor v Sovím lese se dál učí stejnou otázkou z kvízu jako mládě
    // (správná odpověď = naučená věta v c.ln). Každá správná odpověď = 1 bod moudrosti (c.mw), nejvýš jedna za den a tvora
    // (c.mwd = den posledního učení), takže se nedá farmit. Úrovně 1–10 podle WISDOM_XP (rostoucí rozestupy); úroveň 1 má každý
    // dospělý. Při dosažení úrovně 2–10 dá tvor jednou dárek (WISDOM_REWARDS, klíč moud|tvor|úroveň, takže ani po sloučení dvou
    // zařízení nikdy dvakrát) a od úrovně 5 a 8 nosí v lese dárek častěji (giftReady). Sloučení: body i den učení na maximum.
    const WISDOM_XP = [0, 2, 5, 9, 14, 20, 27, 35, 44, 54];
    const WISDOM_MAX = WISDOM_XP.length;
    // Sudé úrovně peříčka, liché předmět z Tržnice (běžný předmět nad stropem se promění v peříčko) a k němu 2 peříčka
    const WISDOM_REWARDS = { 2: { f: 3 }, 3: { f: 2, item: true }, 4: { f: 5 }, 5: { f: 2, item: true }, 6: { f: 8 }, 7: { f: 2, item: true }, 8: { f: 10 }, 9: { f: 2, item: true }, 10: { f: 20, item: true } };
    const WISDOM_GIFT = [[8, 0.35], [5, 0.3]];
    const wisdomLevel = (xp) => { let level = 1; while (level < WISDOM_MAX && xp >= WISDOM_XP[level]) level++; return level; };
    // { xp, level, max, from, next (body na další úroveň, null = nejvyšší), left (kolik ještě), reward (co dá další úroveň) }
    const wisdomOf = (c) => {
        const xp = (c && c.mw) || 0;
        const level = wisdomLevel(xp);
        const max = level >= WISDOM_MAX;
        return { xp, level, max: WISDOM_MAX, top: max, from: WISDOM_XP[level - 1], next: max ? null : WISDOM_XP[level], left: max ? 0 : WISDOM_XP[level] - xp, reward: max ? null : WISDOM_REWARDS[level + 1] || null, day: (c && c.mwd) || '' };
    };
    const wisdomGiftChance = (c) => { const level = wisdomLevel((c && c.mw) || 0); const hit = WISDOM_GIFT.find(([min]) => level >= min); return hit ? hit[1] : 0.25; };
    // Může se dnes učit: dospělý tvor v lese, který se dnes ještě neučil
    const wisdomReady = (state, id, today) => {
        const c = state && state.c[id];
        return Boolean(c) && c.w === 'forest' && isAdult(c) && c.mwd !== today;
    };
    const wisdomContent = (seed, id, level) => {
        const r = WISDOM_REWARDS[level];
        if (!r) return null;
        const content = { f: r.f || 0 };
        if (r.item) content.i = { [pickWeighted(GAME_ITEMS.basic, rand(seed, `moud|${id}|${level}|predmet`))]: 1 };
        return content;
    };
    // Správná odpověď dospělého v lese: +1 bod, věta do c.ln (jako u mláděte), při nové úrovni jednou dárek
    const learnWisdom = (input, id, today, fact, now = Date.now(), topic = '') => {
        const text = cleanFact(fact);
        if (!text) return fail(input, 'Tohle si zapamatovat nejde.');
        const c0 = input.c[id];
        if (!c0 || c0.w !== 'forest' || !isAdult(c0)) return fail(input, 'Učit se v lese může jen dospělý tvor.');
        if (c0.mwd === today) return fail(input, 'Na dnes je naučeno. Další otázka přijde zítra.');
        const state = clone(input);
        const c = state.c[id];
        const before = wisdomLevel(c.mw || 0);
        c.mw = Math.min(WISDOM_CAP, (c.mw || 0) + 1);
        c.mwd = today;
        c.ln = cleanLearned({ ...(c.ln || {}), [today]: text });
        const lt = { ...(c.lt || {}) };
        if (TOPIC_IDS.includes(topic)) lt[today] = topic; else delete lt[today];
        c.lt = cleanDayTopics(lt, c.ln);
        if (!Object.keys(c.lt).length) delete c.lt;
        addAct(state, today, 'm', 1);
        const level = wisdomLevel(c.mw);
        let gift = null;
        for (let n = before + 1; n <= level; n++) {
            const content = wisdomContent(ensureSeed(state), id, n);
            const out = content ? grant(state, `moud|${id}|${n}`, today, content) : null;
            if (out) gift = gift ? { f: (gift.f || 0) + (out.f || 0), i: { ...(gift.i || {}), ...(out.i || {}) } } : out;
        }
        return { state: settle(state, today, now).state, ok: true, level, up: level > before, gift };
    };

    // Výzdoba hnízda (a krmítka): ozdoby z Tržnice (ITEMS[…].deco = pozice, kam se hodí), kupují se jednou a nespotřebují se.
    // state.dz = { 'nest|vlevo': 'venecek', … }: každá pozice nejvýš jedna ozdoba, každá ozdoba v jednom místě nejvýš jednou.
    // Pozice jsou na okrajích dutiny (nest-ui.js DECO_AT), nikdy přes tvora ani přes ovládání.
    const DECO_SLOTS = ['nahore', 'vlevo', 'vpravo', 'mech-l', 'mech-r'];
    const DECO_IDS = ITEM_IDS.filter(id => ITEMS[id].deco);
    const cleanDecor = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const [key, deco] of Object.entries(raw)) {
            const [place, slot] = key.split('|');
            if (!HOMES.includes(place) || !DECO_SLOTS.includes(slot) || !DECO_IDS.includes(deco) || !ITEMS[deco].deco.includes(slot)) continue;
            if (Object.entries(out).some(([k, d]) => d === deco && k.startsWith(`${place}|`))) continue;
            out[key] = deco;
        }
        return out;
    };
    // Ozdoby v místě, které hráč opravdu má: [{ slot, id }]
    const decorOf = (state, place = 'nest') => {
        const items = balance(state).items;
        return Object.entries(state.dz || {}).filter(([key, id]) => key.startsWith(`${place}|`) && items[id] > 0).map(([key, id]) => ({ slot: key.split('|')[1], id }));
    };
    // Umístit ozdobu (slot) nebo ji sundat (slot ''); ozdoba z jiné pozice v tomtéž místě se přesune, co na pozici bylo, se sundá
    const placeDeco = (input, place, decoId, slot, now = Date.now()) => {
        if (!HOMES.includes(place) || !DECO_IDS.includes(decoId)) return fail(input, 'Tohle není ozdoba.');
        if (slot && !ITEMS[decoId].deco.includes(slot)) return fail(input, 'Sem se tahle ozdoba nehodí.');
        if (!(balance(input).items[decoId] > 0)) return fail(input, 'Tuhle ozdobu nemáš.');
        const state = clone(input);
        const dz = { ...(state.dz || {}) };
        for (const key of Object.keys(dz)) if (key.startsWith(`${place}|`) && dz[key] === decoId) delete dz[key];
        if (slot) dz[`${place}|${slot}`] = decoId;
        state.dz = dz;
        if (!Object.keys(dz).length) delete state.dz;
        state.dzAt = now;
        return { state, ok: true };
    };

    // --- Oddíl 23 (docs/SOVICKA.md): schopnosti tvorů – vlastnosti, obory, nápověda parťáka, talent a strážce, znamení, sériové číslo ---
    // Vše je jen bonus: nic nikdy neklesá, vynechaný den nic nebere a v soutěžích nic nepůsobí (nápověda parťáka jen v tréninku a 1× v Kvízu dne za bod méně, hintAllowed).
    // Vlastnosti (TRAITS): Moudrost, Odvaha, Hravost, Pouto, každá 1–5 pírek. Den s hotovou péčí (c.grown) dá tvorovi jiskry
    // (c.sk: den → písmena vlastností, '-' = den bez jiskry): jiskru ze hry podle toho, co hráč ten den hrál nejvíc (state.act, sparkTrait,
    // jen Moudrost, Odvaha, Hravost; den bez her žádnou), a jiskru Pouta za péči (poutoDay: každý POUTO_EVERY. den s péčí, nebo den
    // s velkou péčí: mazlení, oblíbené jídlo, lék). Nehraní tedy nic nedává (oddíl 23, změna 1. 12. 2026).
    // Pírko navíc za každých SPARK_COST jisker, povaha přidá 1 své vlastnosti, strop TRAIT_MAX a součet TRAITS_CAP. c.pk je nejvyšší
    // stav, který tvor už měl (podlaha, ani sloučení zařízení ho nesníží). Dospělý roste pomalu dál: 1 jiskra týdně jako parťák či strážce.
    const TRAITS = ['m', 'o', 'h', 'p'];
    const TRAIT_INFO = {
        m: { name: 'Moudrost', icon: 'book-open', grows: 'Roste, když správně odpovídáš v kvízu.' },
        o: { name: 'Odvaha', icon: 'shield', grows: 'Roste, když dohraješ soutěž, třeba Bleskovku.' },
        h: { name: 'Hravost', icon: 'puzzle', grows: 'Roste, když hraješ minihry nebo si s ním hraješ.' },
        p: { name: 'Pouto', icon: 'heart', grows: 'Roste, když se o tvora staráš a mazlíš se s ním.' }
    };
    const SPARK_COST = 6;
    const TRAIT_MAX = 5;
    const TRAITS_CAP = 16;
    const ROLE_SPARK_DAYS = 7;
    // Pouto: jiskra každý 5. den s hotovou péčí, nebo den s velkou péčí (aspoň POUTO_CARE bodů péče: první péče 1, mazlení 2,
    // oblíbené jídlo 1, lék 2, uspání pro radost 1), nejvýš jedna za den
    const POUTO_EVERY = 5;
    const POUTO_CARE = 4;
    const GAME_TRAITS = ['m', 'o', 'h'];
    // Povaha přidá pírko své vlastnosti a při shodě dne rozhodne, kam jiskra půjde
    const PERS_TRAIT = { zvidava: 'm', klidna: 'm', statecna: 'o', hrava: 'h', vesela: 'h', mazliva: 'p', mlsna: 'p', ospala: 'p' };
    // Záznam dne (state.act[den] = { m, o, h, p }): m = správné odpovědi v klidných hrách (Kvíz dne, Dnešní otázky, trénink, Učení),
    // o = dohrané odvážné hry (Bleskovka, Přežití, Boss, výzva, turnaj, Dobývání, Půlnoční výzva), h a p = body za hraní a péči
    const ACT_KEEP = 21;
    const ACT_CAP = { m: 1000, o: 100, h: 200, p: 200 };
    const ACT_POINTS = { minihra: ['h', 3], hracka: ['h', 1], znovu: ['h', 1], pece: ['p', 1], mazleni: ['p', 2], jidlo: ['p', 1], lek: ['p', 2], spanek: ['p', 1] };
    const cleanTraitNums = (raw, max) => {
        const out = {};
        if (isObject(raw)) for (const t of TRAITS) if (num(raw[t], max)) out[t] = num(raw[t], max);
        return out;
    };
    const cleanAct = (raw) => {
        const out = {};
        if (isObject(raw)) for (const day of Object.keys(raw).filter(isDay).sort().slice(-ACT_KEEP)) {
            const row = {};
            if (isObject(raw[day])) for (const t of TRAITS) if (num(raw[day][t], ACT_CAP[t])) row[t] = num(raw[day][t], ACT_CAP[t]);
            if (Object.keys(row).length) out[day] = row;
        }
        return out;
    };
    // Jiskry po dnech: písmena vlastností (po sloučení dvou zařízení může mít den i víc), '*' = den s péčí, o kterém se rozhodne podle
    // záznamu, '-' = den s péčí bez jiskry (nehrálo se a nebyl den Pouta)
    const SPARK_RE = /^(?:\*|-|[mohp]{1,4})$/;
    const cleanSparks = (raw) => {
        const out = {};
        if (isObject(raw)) for (const day of Object.keys(raw).filter(isDay).sort().slice(-400)) if (typeof raw[day] === 'string' && SPARK_RE.test(raw[day])) out[day] = raw[day];
        return out;
    };
    const addAct = (state, day, trait, n = 1) => {
        const act = state.act || {};
        const row = { ...(act[day] || {}) };
        row[trait] = Math.min(ACT_CAP[trait], (row[trait] || 0) + n);
        state.act = cleanAct({ ...act, [day]: row });
    };
    // Body dne: správná odpověď půl bodu, dohraná odvážná hra 5 bodů, hraní a péče podle ACT_POINTS
    const actScores = (a) => ({ m: (a.m || 0) / 2, o: (a.o || 0) * 5, h: a.h || 0, p: a.p || 0 });
    // Jiskra ze hry: Moudrost, Odvaha, nebo Hravost podle bodů dne; při shodě povaha, jinak ze semínka dne. Den bez her: ''.
    const sparkTrait = (a, pers, day) => {
        if (!a) return '';
        const s = actScores(a);
        const best = Math.max(...GAME_TRAITS.map(t => s[t]));
        if (best <= 0) return '';
        const tied = GAME_TRAITS.filter(t => s[t] >= best - 1e-9);
        if (tied.length === 1) return tied[0];
        const own = PERS_TRAIT[pers];
        if (own && tied.includes(own)) return own;
        return tied[hash(`${day}|jiskra`) % tied.length];
    };
    const persOf = (c, id) => { const p = personality(c, id); return p ? p.id : ''; };
    // Dny s hotovou péčí, za které tvor jiskru ještě nedostal (od vylíhnutí a od začátku počítání po dnech, skd)
    const sparkStart = (c) => maxDay(c.hatched, c.skd);
    const pendingSparkDays = (c) => c.grown.filter(day => day >= sparkStart(c) && !(c.sk && c.sk[day]));
    // Den Pouta: kolikátý den s péčí to je (od začátku počítání; dnešek jako by péče byla hotová), nebo velká péče v záznamu dne
    const poutoDay = (c, a, day) => {
        const nth = c.grown.filter(d => d >= sparkStart(c) && d < day).length + 1;
        return nth % POUTO_EVERY === 0 || Boolean(a && (a.p || 0) >= POUTO_CARE);
    };
    // Jiskry dne s péčí: jiskra ze hry a jiskra Pouta ('-' = žádná)
    const sparkLetters = (state, c, pers, day) => {
        const a = (state.act || {})[day];
        return (sparkTrait(a, pers, day) + (poutoDay(c, a, day) ? 'p' : '')) || '-';
    };
    const addLetters = (out, letters) => { for (const t of letters) if (has(out, t)) out[t] += 1; };
    // Počty jisker po vlastnostech; act = záznam her (state.act), today = dnešní den se počítá jen „naoko“ (provisional)
    const sparkCounts = (state, c, id, today = '', provisional = true) => {
        const out = { m: 0, o: 0, h: 0, p: 0 };
        for (const t of TRAITS) out[t] += (c.sb && c.sb[t]) || 0;
        const pers = persOf(c, id);
        const start = sparkStart(c);
        for (const [day, letters] of Object.entries(c.sk || {})) {
            if (day < start || (today && day >= today && !provisional)) continue;
            addLetters(out, letters === '*' ? sparkLetters(state, c, pers, day) : letters);
        }
        if (provisional) for (const day of pendingSparkDays(c)) if (!today || day <= today) addLetters(out, sparkLetters(state, c, pers, day));
        return out;
    };
    // Pírka 1–5: základ 1, za každých SPARK_COST jisker jedno, povaha +1; nejvýš TRAIT_MAX a součet TRAITS_CAP. Nikdy pod podlahu c.pk
    // (co tvor už měl); nad strop součtu se pírka přidávají v pořadí: vlastnost povahy, pak podle počtu jisker.
    const traitsFrom = (counts, c, id) => {
        const own = PERS_TRAIT[persOf(c, id)] || '';
        const raw = Object.fromEntries(TRAITS.map(t => [t, Math.min(TRAIT_MAX, 1 + Math.floor(counts[t] / SPARK_COST) + (t === own ? 1 : 0))]));
        const out = Object.fromEntries(TRAITS.map(t => [t, Math.max(1, Math.min(TRAIT_MAX, (c.pk && c.pk[t]) || 1))]));
        const order = [...TRAITS].sort((a, b) => (b === own) - (a === own) || counts[b] - counts[a] || TRAITS.indexOf(a) - TRAITS.indexOf(b));
        const sum = () => TRAITS.reduce((s, t) => s + out[t], 0);
        for (const t of order) while (out[t] < raw[t] && sum() < TRAITS_CAP) out[t] += 1;
        return out;
    };
    const traitsOf = (state, c, id, today = '') => (c && c.hatched ? traitsFrom(sparkCounts(state, c, id, today, true), c, id) : null);
    // Co dnes poroste, když bude péče hotová (okno Schopnosti): písmena vlastností, '' = zatím nic
    const todaySpark = (state, c, id, today) => (c && c.hatched && !isAdult(c) ? sparkLetters(state, c, persOf(c, id), today).replace('-', '') : '');

    // Obory: kapky za správné odpovědi (c.kp: téma → kapky) tvorovi doma a parťákovi; sloty se ustálí podle kapek (c.ob, pořadí slotů).
    // 1. obor v dospívání (fáze 4), 2. v dospělosti, sova 3. po SLOT3_DROPS kapkách. Úroveň v tématu: ★ Učeň, ★★ Znalec, ★★★ Mistr.
    const TOPIC_NAMES = {
        zemepis: 'Zeměpis', vlajky: 'Vlajky a znaky', historie: 'Historie', mytologie: 'Mytologie', biologie: 'Biologie', geologie: 'Geologie',
        chemie: 'Chemie', fyzika: 'Fyzika', umeni: 'Výtvarné umění', architektura: 'Architektura', hudba: 'Hudba', literatura: 'Literatura',
        film: 'Film', sport: 'Sport a hry', technika: 'Technika a vynálezy', jidlo: 'Jídlo a pití'
    };
    const TOPIC_IDS = Object.keys(TOPIC_NAMES);
    const OBOR_LEVELS = [{ from: 0, stars: 1, name: 'Učeň' }, { from: 150, stars: 2, name: 'Znalec' }, { from: 500, stars: 3, name: 'Mistr' }];
    const SLOT3_DROPS = 300;
    const DROP_MAX = 99999;
    // Naučená věta při kapce: občas (šance ze semínka), nejvýš jedna za den a tvora (c.ln je den → věta, c.lt den → téma)
    const LEARN_DROP_CHANCE = 0.03;
    const cleanDrops = (raw) => {
        const out = {};
        if (isObject(raw)) for (const id of TOPIC_IDS) if (num(raw[id], DROP_MAX)) out[id] = num(raw[id], DROP_MAX);
        return out;
    };
    const cleanObory = (raw) => (Array.isArray(raw) ? [...new Set(raw.filter(id => TOPIC_IDS.includes(id)))].slice(0, 3) : []);
    const cleanDayTopics = (raw, ln) => {
        const out = {};
        if (isObject(raw)) for (const [day, topic] of Object.entries(raw)) if (isDay(day) && TOPIC_IDS.includes(topic) && ln && ln[day]) out[day] = topic;
        return out;
    };
    const dropsTotal = (c) => Object.values(c.kp || {}).reduce((s, n) => s + n, 0);
    const oborLevel = (drops) => OBOR_LEVELS.filter(l => drops >= l.from).pop();
    // Kolik slotů tvor má: dospívající 1, dospělý 2, dospělá sova po SLOT3_DROPS kapkách 3
    const slotsOf = (c) => {
        if (!c || !c.hatched) return 0;
        const phase = phaseOf(c);
        if (phase < 4) return 0;
        if (phase < 5) return 1;
        return !isSuperSp(c.sp) && dropsTotal(c) >= SLOT3_DROPS ? 3 : 2;
    };
    // Obory tvora: [{ topic, name, drops, stars, level, next }] v pořadí slotů
    const oboryOf = (c) => (c && c.ob ? c.ob : []).map(topic => {
        const drops = (c.kp && c.kp[topic]) || 0;
        const level = oborLevel(drops);
        const next = OBOR_LEVELS.find(l => l.from > drops);
        return { topic, name: TOPIC_NAMES[topic], drops, stars: level.stars, level: level.name, next: next ? next.from : 0 };
    });
    // Další obor do volného slotu: téma s nejvíc kapkami (aspoň jedna); bez kapek podle hráčových témat (state.pf.t)
    const nextObor = (state, c) => {
        const taken = new Set(c.ob || []);
        const byDrops = TOPIC_IDS.filter(t => !taken.has(t) && (c.kp && c.kp[t]) > 0).sort((a, b) => c.kp[b] - c.kp[a] || TOPIC_IDS.indexOf(a) - TOPIC_IDS.indexOf(b));
        if (byDrops.length) return byDrops[0];
        const pf = (state.pf && state.pf.t) || {};
        const byPlayer = TOPIC_IDS.filter(t => !taken.has(t) && pf[t] > 0).sort((a, b) => pf[b] - pf[a] || TOPIC_IDS.indexOf(a) - TOPIC_IDS.indexOf(b));
        return byPlayer[0] || '';
    };
    const settleObory = (state, id, c, events) => {
        const slots = slotsOf(c);
        while ((c.ob || []).length < slots) {
            const topic = nextObor(state, c);
            if (!topic) break;
            c.ob = [...(c.ob || []), topic];
            events.push({ kind: 'obor', id, topic, slot: c.ob.length });
        }
    };

    // Parťák (nápověda v oboru) a strážce hnízda (talent): state.pt / state.gd = id dospělého z lesa (ptAt, gdAt = kdy se zvolil, ptd, gdd
    // = den). Bez zvoleného je parťákem tvor doma. Jen jeden parťák a jeden strážce; tentýž dospělý smí být obojím.
    const ROLE_ID = /^[a-z0-9-]{1,40}$/;
    const validHelper = (state, id) => Boolean(id) && Boolean(state.c[id]) && state.c[id].w === 'forest' && isAdult(state.c[id]);
    const partnerId = (state) => {
        if (validHelper(state, state.pt)) return state.pt;
        for (const place of HOMES) { const id = homeId(state, place); if (id && state.c[id].hatched) return id; }
        return '';
    };
    const guardianId = (state) => (validHelper(state, state.gd) ? state.gd : '');
    const setHelper = (input, role, id, today, now = Date.now()) => {
        if (role !== 'pt' && role !== 'gd') return fail(input, 'Tohle nejde.');
        if (id && !validHelper(input, id)) return fail(input, role === 'pt' ? 'Parťákem může být jen dospělý tvor ze Sovího lesa.' : 'Strážcem může být jen dospělý tvor ze Sovího lesa.');
        const state = clone(input);
        state[role] = id || '';
        state[`${role}At`] = now;
        state[`${role}d`] = id ? today : '';
        return { state, ok: true };
    };

    // Nápověda parťáka: v otázce z tématu jeho oboru odebere jednu špatnou možnost, každý obor tolikrát denně, kolik má hvězdiček.
    // Smí JEN tam, kde to dovolí hintAllowed: whitelist (výčet povolených míst), nikdy ne výčet zakázaných. Trénink a procvičování
    // (včetně procvičování z Učení) ano; Kvíz dne jen jednou za kvíz (HINT_LIMITS, where.used = kolikrát už v tomto kvízu pomohl,
    // nezávisle na denním počtu v tréninku, state.np se nemění); Dnešní otázky, výzvy, turnaj, liga, Boss týdne, Bleskovka, Přežití,
    // Půlnoční výzva, Tajemná otázka, Jednohubka, Dobývání a každý budoucí režim ne, dokud ho sem někdo výslovně nepřidá
    // (tests/nest-schopnosti.test.js). Otázka s pomocí parťáka je vždy za bod méně (v Kvízu dne hlídá DailyQuiz.partnerAllowed).
    const HINT_PLACES = { practice: ['topic', 'mix', 'collection', 'obor', 'mistakes', 'review'], quiz: ['kviz-dne'] };
    const HINT_LIMITS = { quiz: 1 };
    const hintAllowed = (where = {}) => {
        if (!where || where.screen !== 'round' || typeof where.mode !== 'string' || !has(HINT_PLACES, where.mode) || !HINT_PLACES[where.mode].includes(where.pool)) return false;
        if (where.daily || where.challenge || where.timed || where.ranked) return false;
        // Kvíz dne: jen s příznakem kvízu a do limitu; jinde příznak kvízu zakazuje
        if (where.mode === 'quiz') return where.quiz === true && Number.isInteger(where.used) && where.used >= 0 && where.used < HINT_LIMITS.quiz;
        return !where.quiz;
    };
    const hintUsed = (state, topic, today) => (state.np && state.np.d === today && state.np.u[topic]) || 0;
    // Co parťák v tématu umí: { id, name, topic, stars, left } (left = kolikrát ještě dnes), jinak null
    const hintInfo = (state, topic, today) => {
        const id = partnerId(state);
        const c = id ? state.c[id] : null;
        const obor = c ? oboryOf(c).find(o => o.topic === topic) : null;
        if (!obor) return null;
        return { id, name: c.name || SPECIES[c.sp].short, fem: !isMasc(c), topic, stars: obor.stars, left: Math.max(0, obor.stars - hintUsed(state, topic, today)), look: lookOf(c), phase: phaseOf(c) };
    };
    const useHint = (input, topic, today) => {
        const info = hintInfo(input, topic, today);
        if (!info || !info.left) return fail(input, info ? 'Parťák už dnes v tomhle tématu pomohl.' : 'Tohle téma parťák neumí.');
        const state = clone(input);
        const used = state.np && state.np.d === today ? state.np.u : {};
        state.np = { d: today, u: { ...used, [topic]: (used[topic] || 0) + 1 } };
        return { state, ok: true, left: info.left - 1, id: info.id, name: info.name };
    };

    // Talent druhu: působí, když je dospělý strážcem hnízda (state.gd) a doma je mládě nebo vejce. Jen dárek do zásoby (předmět
    // nebo peříčka) pod pevným klíčem talent|…, nikdy v kvízu; nemoci, tolerance ani pravidla péče se nemění. Úroveň podle Pouta
    // strážce: ★ (1–2 pírka) jednou za 7 dní, ★★ (3–4) za 5 dní, ★★★ (5) za 4 dny (every = pevný rytmus vzácnějšího dárku).
    // Jeden společný rytmus pro všechny strážce (vyměnit strážce nezrychlí dárky). egg = jen s vejcem doma, jednou za vejce.
    const TALENT_EVERY = { 1: 7, 2: 5, 3: 4 };
    const TALENTS = {
        sycek: { name: 'Soumračná lovkyně', text: 'Za soumraku najde mláděti žížalky.', gift: { i: { zizalky: 1 } } },
        pustik: { name: 'Noční hlídka', text: 'Pohlídá mláděti spánek a přinese mechový polštářek.', gift: { i: { polstarek: 1 } } },
        palena: { name: 'Lovkyně myší', text: 'Uloví pro mládě myší sušenku.', gift: { i: { 'mysi-susenka': 1 } } },
        kalous: { name: 'Hřejivý hlouček', text: 'Kalousi nocují v hloučku. Přinese pletenou dečku na zahřátí.', gift: { i: { decka: 1 } } },
        pustovka: { name: 'Luční lovkyně', text: 'Z louky přinese mláděti peříčko na proutku na hraní.', gift: { i: { 'pericko-na-proutku': 1 } } },
        vyrecek: { name: 'Lovkyně hmyzu', text: 'Nachytá cvrčky a kobylky: přinese misku s brouky.', gift: { i: { brouci: 1 } } },
        kulisek: { name: 'Pískací koncert', text: 'Zapíská mláděti písničku a přinese zvoneček na hraní.', gift: { i: { zvonecek: 1 } } },
        rousny: { name: 'Rozmrazovačka', text: 'Zmrzlou zásobu rozmrazí vlastním tělem: přinese myší sušenku.', gift: { i: { 'mysi-susenka': 1 } } },
        belavy: { name: 'Odvážná ochránkyně', text: 'U hnízda se ničeho nebojí. Přinese lampičku na dobrou noc.', gift: { i: { lampicka: 1 } } },
        krahujova: { name: 'Denní lovkyně', text: 'Loví i ve dne jako jestřáb: přinese misku s brouky.', gift: { i: { brouci: 1 } } },
        snezna: { name: 'Sněhová čistotka', text: 'Sněhově bílá sova ví, jak zůstat čistá. Přinese mláděti koupel.', gift: { i: { koupel: 1 } } },
        bradaty: { name: 'Bystré uši', text: 'Slyší i myš pod sněhem. Najde ztracené klubíčko na hraní.', gift: { i: { klubicko: 1 } } },
        vyr: { name: 'Pán noci', text: 'Největší sova Evropy má velká pírka. Nechá mláděti 4 peříčka.', gift: { f: 4 } },
        blakiston: { name: 'Rybář u řeky', text: 'Číhá na břehu, kde řeka nezamrzla, a uloví mláděti rybičku.', gift: { i: { rybicka: 1 } } },
        trpaslici: { name: 'Lovec v kaktusu', text: 'Za soumraku nachytá můry a cvrčky: přinese misku s brouky.', gift: { i: { brouci: 1 } } },
        lednacek: { name: 'Střemhlavý skok', text: 'Skočí z větve do vody a uloví mláděti rybičku.', gift: { i: { rybicka: 1 } } },
        tukan: { name: 'Dlouhý zobák', text: 'Dlouhým zobákem dosáhne na ovoce i na konci tenkých větví. Přinese borůvkovou kuličku.', gift: { i: { boruvky: 1 } } },
        plamenak: { name: 'Cedič z laguny', text: 'Nacedí zobákem z vody krevetky: přinese krevetkovou kuličku.', gift: { i: { krevetky: 1 } } },
        dracek: { name: 'Teplý dech', text: 'Dýchne do hnízda a přidá pletenou dečku na zahřátí.', gift: { i: { decka: 1 } } },
        fenix: { name: 'Z popela', text: 'Jednou za měsíc přinese lékárničku, která vyléčí jakoukoli nemoc.', gift: { i: { lekarnicka: 1 } }, every: 30 },
        axolotl: { name: 'Dorůstání', text: 'Jednou za dva týdny přinese vitamíny: mládě vyroste o den navíc.', gift: { i: { vitaminy: 1 } }, every: 14 },
        tucnak: { name: 'Otužilec', text: 'Koupel ve studené vodě mu nevadí. Přinese mláděti koupel.', gift: { i: { koupel: 1 } } },
        robot: { name: 'Opravář', text: 'Spraví rozbitou hračku: přinese zvoneček na hraní.', gift: { i: { zvonecek: 1 } } },
        raptor: { name: 'Rychlé nohy', text: 'Doběhne z lesa s dárkem: 3 peříčka a klubíčko.', gift: { f: 3, i: { klubicko: 1 } } },
        pterodaktyl: { name: 'Rybář z mělčin', text: 'Prolétne nad vodou a přinese mláděti rybičku.', gift: { i: { rybicka: 1 } } },
        albatros: { name: 'Dalekoletec', text: 'Z dalekých letů nad mořem přinese 4 peříčka.', gift: { f: 4 } },
        slepice: { name: 'Kvočna', text: 'Jednou za vejce přinese teplý kámen: vejce se vylíhne o den dřív.', gift: { i: { 'teply-kamen': 1 } }, egg: true },
        pstros: { name: 'Obří krok', text: 'Doběhne pro semínka pro mládě.', gift: { i: { seminka: 1 } } },
        ptakopysk: { name: 'Noční potápěč', text: 'Pod vodou najde krevetky: přinese krevetkovou kuličku.', gift: { i: { krevetky: 1 } } },
        hyl: { name: 'Zimní zpěváček', text: 'Ze smrku přinese mláděti šišku na hraní.', gift: { i: { siska: 1 } } },
        zelvicka: { name: 'Pro štěstí', text: 'Najde čtyřlístek pro štěstí a s ním 6 peříček.', gift: { f: 6 } },
        noh: { name: 'Z dalekých ostrovů', text: 'Přiletí z dalekých ostrovů s datlemi a 3 peříčky.', gift: { f: 3, i: { datle: 1 } } },
        hipogryf: { name: 'Cval oblaky', text: 'Docválá z oblak s pampeliškou a 3 peříčky.', gift: { f: 3, i: { pampeliska: 1 } } }
    };
    const talentStars = (pouto) => (pouto >= 5 ? 3 : pouto >= 3 ? 2 : 1);
    // Talent tvora: { name, text, stars, every } (every = po kolika dnech dárek, když je strážcem)
    const talentOf = (state, c, id, today = '') => {
        const t = c && TALENTS[c.sp];
        if (!t) return null;
        const traits = traitsOf(state, c, id, today) || { p: 1 };
        const stars = talentStars(traits.p);
        return { name: t.name, text: t.text, stars, every: t.every || TALENT_EVERY[stars], egg: Boolean(t.egg) };
    };
    const lastTalent = (state) => maxDay(state.tl, ...Object.keys(state.g).filter(key => key.startsWith('talent|')).map(key => state.g[key].d));
    // Komu strážce pomáhá: mládě (nebo vejce) doma, ne při hlídání babičkou
    const guarded = (state, today) => (inSit(state, today) ? [] : HOMES.map(place => homeId(state, place)).filter(id => id && !isAdult(state.c[id])));
    const settleTalent = (state, today, events) => {
        const gid = guardianId(state);
        if (!gid) return;
        const g = state.c[gid];
        const talent = talentOf(state, g, gid, today);
        const kids = guarded(state, today);
        if (!talent || !kids.length) return;
        const egg = kids.find(id => !state.c[id].hatched && !hatchReady(state.c[id]));
        if (talent.egg && !egg) return;
        const last = lastTalent(state);
        if (last && dayNum(today) - dayNum(last) < talent.every) return;
        const key = talent.egg ? `talent|${egg}`.slice(0, 90) : `talent|${today}`;
        if (has(state.g, key)) return;
        // Strážce k dárku přinese i chomáček vlny na stavbu (oddíl 25)
        const gift = clone(TALENTS[g.sp].gift);
        addMats(state, gift, today, ['vlna'], 'strazce');
        const out = grant(state, key, today, gift);
        if (!out) return;
        state.tl = today;
        events.push({ kind: 'talent', id: gid, items: out.i || {}, feathers: out.f || 0 });
    };

    // Znamení z líhnutí (jen ozdoba, nic nedělá): úplněk (pražský den, kdy nastal úplněk), sváteční (Vánoce, Silvestr, Velikonoce),
    // prvorozený (první vylíhnutý tvor hráče), jubilant (10., 25., 50. a 100. tvor), náhodná ze semínka: hvězdné pírko 3 %, leváček 5 %.
    // Ustálí se při vylíhnutí (c.zn, 'zadne' = bez znamení) a už se nemění.
    const SIGNS = {
        prvorozeny: { name: 'Prvorozený', nameF: 'Prvorozená', text: 'První tvor, který se u tebe vylíhl.', icon: 'crown' },
        jubilant: { name: 'Jubilant', nameF: 'Jubilantka', text: 'Kulaté číslo: 10., 25., 50. nebo 100. tvor ve sbírce.', icon: 'medal' },
        svatecni: { name: 'Sváteční', nameF: 'Sváteční', text: 'Vylíhl se o svátcích: o Vánocích, na Silvestra nebo o Velikonocích.', textF: 'Vylíhla se o svátcích: o Vánocích, na Silvestra nebo o Velikonocích.', icon: 'star' },
        uplnek: { name: 'Znamení úplňku', nameF: 'Znamení úplňku', text: 'Vylíhl se za úplňku. V noci jemně svítí.', textF: 'Vylíhla se za úplňku. V noci jemně svítí.', icon: 'moon' },
        hvezdne: { name: 'Hvězdné pírko', nameF: 'Hvězdné pírko', text: 'Vzácné hvězdné pírko, má ho jen málokdo.', icon: 'sparkles' },
        levacek: { name: 'Leváček', nameF: 'Levačka', text: 'Všechno bere do levé tlapky či levého křídla.', icon: 'hand' }
    };
    const SIGN_IDS = Object.keys(SIGNS);
    const JUBILEES = [10, 25, 50, 100];
    // Úplněk: okamžik podle Meeuse (Astronomical Algorithms, kap. 49, hlavní periodické členy; přesnost na minuty), k = číslo lunace od 2000
    const fullMoonAt = (k) => {
        const kk = k + 0.5;
        const T = kk / 1236.85;
        const rad = Math.PI / 180;
        const E = 1 - 0.002516 * T - 0.0000074 * T * T;
        const M = (2.5534 + 29.1053567 * kk - 0.0000014 * T * T - 0.00000011 * T ** 3) * rad;
        const Mp = (201.5643 + 385.81693528 * kk + 0.0107582 * T * T + 0.00001238 * T ** 3 - 0.000000058 * T ** 4) * rad;
        const F = (160.7108 + 390.67050284 * kk - 0.0016118 * T * T - 0.00000227 * T ** 3 + 0.000000011 * T ** 4) * rad;
        const Om = (124.7746 - 1.56375588 * kk + 0.0020672 * T * T + 0.00000215 * T ** 3) * rad;
        const s = Math.sin;
        const jde = 2451550.09766 + 29.530588861 * kk + 0.00015437 * T * T - 0.00000015 * T ** 3 + 0.00000000073 * T ** 4
            - 0.40614 * s(Mp) + 0.17302 * E * s(M) + 0.01614 * s(2 * Mp) + 0.01043 * s(2 * F) + 0.00734 * E * s(Mp - M) - 0.00515 * E * s(Mp + M)
            + 0.00209 * E * E * s(2 * M) - 0.00111 * s(Mp - 2 * F) - 0.00057 * s(Mp + 2 * F) + 0.00056 * E * s(2 * Mp + M) - 0.00042 * s(3 * Mp)
            + 0.00042 * E * s(M + 2 * F) + 0.00038 * E * s(M - 2 * F) - 0.00024 * E * s(2 * Mp - M) - 0.00017 * s(Om) - 0.00007 * s(Mp + 2 * M)
            + 0.00004 * s(2 * Mp - 2 * F) + 0.00004 * s(3 * M) + 0.00003 * s(Mp + M - 2 * F) + 0.00003 * s(2 * Mp + 2 * F) - 0.00003 * s(Mp + M + 2 * F)
            + 0.00003 * s(Mp - M + 2 * F) - 0.00002 * s(Mp - M - 2 * F) - 0.00002 * s(3 * Mp + M) + 0.00002 * s(4 * Mp);
        // JDE je terestrický čas; rozdíl proti UTC (asi minuta) je pro den zanedbatelný
        return Math.round((jde - 2440587.5) * 86400000);
    };
    // Pražský den okamžiku (SEČ, letní čas od poslední neděle v březnu do poslední neděle v říjnu, přepnutí v 1:00 UTC)
    const lastSunday = (y, m) => { const d = new Date(Date.UTC(y, m + 1, 0)); return d.getUTCDate() - d.getUTCDay(); };
    const pragueDayOf = (ms) => {
        const y = new Date(ms).getUTCFullYear();
        const summer = ms >= Date.UTC(y, 2, lastSunday(y, 2), 1) && ms < Date.UTC(y, 9, lastSunday(y, 9), 1);
        return new Date(ms + (summer ? 2 : 1) * 3600000).toISOString().slice(0, 10);
    };
    // Okamžik nejbližšího úplňku ke dni (ms UTC) a zda nastal v ten pražský den
    const fullMoonNear = (day) => {
        // (lunace 0 = nov 6. 1. 2000 v 18:14 UTC, tj. 10 962,6 dne od 1. 1. 1970)
        const lunation = Math.round((dayNum(day) + 0.5 - 10962.59766) / 29.530588861 - 0.5);
        const at = (dayNum(day) + 0.5) * 86400000;
        return [lunation - 1, lunation, lunation + 1].map(fullMoonAt).sort((a, b) => Math.abs(a - at) - Math.abs(b - at))[0];
    };
    const isFullMoon = (day) => isDay(day) && pragueDayOf(fullMoonNear(day)) === day;
    const isHolidayDay = (day) => {
        if (!isDay(day)) return false;
        const md = day.slice(5);
        if (['12-24', '12-25', '12-26', '12-31'].includes(md)) return true;
        const sunday = easter(Number(day.slice(0, 4)));
        return day >= addDays(sunday, -2) && day <= addDays(sunday, 1);
    };
    // Pořadí vylíhnutých tvorů (den vylíhnutí, pak id): 1 = prvorozený
    const hatchOrder = (state) => Object.keys(state.c).filter(id => state.c[id].hatched).sort((a, b) => (state.c[a].hatched < state.c[b].hatched ? -1 : state.c[a].hatched > state.c[b].hatched ? 1 : a < b ? -1 : 1));
    const ordinalOf = (state, id) => hatchOrder(state).indexOf(id) + 1;
    const signFor = (state, id, c) => {
        const n = ordinalOf(state, id);
        if (n === 1) return 'prvorozeny';
        if (JUBILEES.includes(n)) return 'jubilant';
        if (isHolidayDay(c.hatched)) return 'svatecni';
        if (isFullMoon(c.hatched)) return 'uplnek';
        const r = rand(ensureSeed(state), `${id}|znameni`);
        return r < 0.03 ? 'hvezdne' : r < 0.08 ? 'levacek' : 'zadne';
    };
    const signOf = (c) => {
        if (!c || !SIGN_IDS.includes(c.zn)) return null;
        const s = SIGNS[c.zn];
        const f = !isMasc(c);
        return { id: c.zn, name: f ? s.nameF : s.name, text: f && s.textF ? s.textF : s.text, icon: s.icon };
    };

    // Sériové číslo KÓD-RR-XXXX: kód druhu, rok vylíhnutí a 4 znaky z hashe semínka hráče a id tvora (bez 0, O, 1 a I). Uloží se
    // k tvorovi (c.no) a už se nemění (ani po budoucí výměně mezi hráči, ani když se později změní semínko).
    const SERIAL_ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    const SERIAL_RE = /^[A-Z]{3}-\d{2}-[2-9A-HJ-NP-Z]{4}$/;
    const SPECIES_CODE = {
        sycek: 'SYC', pustik: 'PUS', palena: 'PAL', kalous: 'KAL', pustovka: 'PUV', vyrecek: 'VYK', kulisek: 'KUL', rousny: 'ROU', belavy: 'BEL',
        krahujova: 'KRA', snezna: 'SNE', bradaty: 'BRA', vyr: 'VYR', blakiston: 'BLK', trpaslici: 'TRP', lednacek: 'LED', tukan: 'TUK', plamenak: 'PLA', dracek: 'DRA', fenix: 'FNX', axolotl: 'AXO', tucnak: 'TUC', robot: 'ROB',
        raptor: 'RAP', pterodaktyl: 'PTE', albatros: 'ALB', slepice: 'SLE', pstros: 'PST', ptakopysk: 'PTK', hyl: 'HYL', zelvicka: 'ZEL', noh: 'NOH', hipogryf: 'HIP'
    };
    const serialOf = (seed, id, c) => {
        let h = hash(`${seed}|${id}|cislo`);
        let tail = '';
        for (let i = 0; i < 4; i++) { tail += SERIAL_ABC[h % SERIAL_ABC.length]; h = Math.floor(h / SERIAL_ABC.length); }
        return `${SPECIES_CODE[c.sp] || 'TVR'}-${(c.hatched || '2000').slice(2, 4)}-${tail}`;
    };
    // Styl sběratelské karty (nest-card.js CARD_STYLES): c.card, padá a leští se podle nest-cards.js (oddíl 24), jinak podle vzácnosti
    const CARD_ID = /^[a-z0-9-]{2,24}$/;

    // Hráčova témata a hry (state.pf, nest-ui.js z app.js): t = správné odpovědi po tématech, a = váhy vlastností z dosavadního hraní.
    // Jen pro tvory vylíhnuté před schopnostmi (dopočet) a pro obor, ke kterému tvor ještě nemá kapky.
    const cleanProfile = (raw) => {
        if (!isObject(raw)) return null;
        const t = {};
        if (isObject(raw.t)) for (const id of TOPIC_IDS) if (num(raw.t[id], 1e7)) t[id] = num(raw.t[id], 1e7);
        const a = cleanTraitNums(raw.a, 1e7);
        return Object.keys(t).length || Object.keys(a).length ? { t, a } : null;
    };
    const setProfile = (input, profile) => {
        const pf = cleanProfile(profile);
        if (!pf || JSON.stringify(pf) === JSON.stringify(input.pf || null)) return input;
        return { ...input, pf };
    };
    // Rozdělí n jisker podle vah (30 % rovným dílem, 70 % podle vah), metodou největších zbytků; stejné na všech zařízeních
    const splitSparks = (n, weights) => {
        const sum = TRAITS.reduce((s, t) => s + (weights[t] || 0), 0);
        const share = Object.fromEntries(TRAITS.map(t => [t, 0.3 / 4 + 0.7 * (sum ? (weights[t] || 0) / sum : 0.25)]));
        const exact = TRAITS.map(t => [t, n * share[t]]);
        const out = Object.fromEntries(exact.map(([t, v]) => [t, Math.floor(v)]));
        let left = n - TRAITS.reduce((s, t) => s + out[t], 0);
        for (const [t] of [...exact].sort((a, b) => (b[1] % 1) - (a[1] % 1) || TRAITS.indexOf(a[0]) - TRAITS.indexOf(b[0]))) { if (left <= 0) break; out[t] += 1; left -= 1; }
        return out;
    };
    // Tvor vylíhnutý před schopnostmi (verze 6): jiskry za dny péče se dopočítají podle hráčova dosavadního hraní (pf.a) a stop tvora
    // (naučené věty → Moudrost, objevené oblíbené věci a vyléčené nemoci → Pouto). Bez historie péče má všude 2 pírka (podlaha c.pk).
    const migrateSkills = (state, id, c, today) => {
        const youngDays = c.grown.filter(day => day >= c.hatched && day < today).length;
        const care = isAdult(c) ? Math.max(0, growth(c) - growOf(c.sp)[1] - c.boost.length) : youngDays;
        const w = { ...((state.pf && state.pf.a) || {}) };
        w.m = (w.m || 0) + Object.keys(c.ln || {}).length * 2;
        w.p = (w.p || 0) + Object.keys(c.fv || {}).length * 2 + Object.keys(c.cured || {}).length * 2;
        if (care >= SPARK_COST) c.sb = Object.fromEntries(Object.entries(splitSparks(care, w)).filter(([, v]) => v > 0));
        else c.pk = { m: 2, o: 2, h: 2, p: 2 };
        c.skd = today;
    };
    // Tvor bez schopností (vylíhl se dřív, ve vývojářském režimu nebo na starší verzi): doplní začátek počítání, znamení a číslo
    const ensureSkills = (state, id, c, today, migrate) => {
        if (!c.hatched) return;
        if (!c.skd) { if (migrate) migrateSkills(state, id, c, today); else c.skd = c.hatched; }
        if (!c.zn) c.zn = signFor(state, id, c);
        if (!c.no) c.no = serialOf(ensureSeed(state), id, c);
    };
    // Jiskry za uplynulé dny s péčí (dnešek se rozhodne zítra; dnes jen když tvor právě dospívá a dny péče se uzavírají)
    const settleSparks = (state, id, c, today) => {
        const closing = !isAdult(c) && growth(c) >= growOf(c.sp)[5];
        const days = pendingSparkDays(c).filter(day => day < today || closing);
        if (!days.length && !(c.sk && Object.values(c.sk).includes('*'))) return;
        const sk = { ...(c.sk || {}) };
        const pers = persOf(c, id);
        for (const day of days) sk[day] = sparkLetters(state, c, pers, day);
        for (const [day, v] of Object.entries(sk)) if (v === '*' && day < today) sk[day] = sparkLetters(state, c, pers, day);
        c.sk = cleanSparks(sk);
    };
    // Dospělý parťák či strážce: nejvýš jedna jiskra za ROLE_SPARK_DAYS dní, v den, kdy hráč hrál (state.act; Pouto dospělého už neroste)
    const settleRoleSparks = (state, today) => {
        for (const [id, since] of [[partnerId(state), state.ptd], [guardianId(state), state.gdd]]) {
            const c = id && state.c[id];
            if (!c || !isAdult(c) || !isDay(since)) continue;
            const pers = persOf(c, id);
            const sk = { ...(c.sk || {}) };
            for (const day of Object.keys(state.act || {}).sort()) {
                if (day < since || day >= today || day < sparkStart(c)) continue;
                const last = Object.keys(sk).filter(d => d <= day).sort().pop();
                if (last && dayNum(day) - dayNum(last) < ROLE_SPARK_DAYS) continue;
                const game = sparkTrait(state.act[day], pers, day);
                if (game) sk[day] = game;
            }
            c.sk = cleanSparks(sk);
        }
    };
    // Podlaha pírek: co tvor ukázal (bez dnešní jiskry „naoko“), už nikdy neklesne
    const settleFloor = (state, id, c, today) => {
        const now = traitsFrom(sparkCounts(state, c, id, today, false), c, id);
        if (TRAITS.some(t => now[t] > ((c.pk && c.pk[t]) || 1))) c.pk = Object.fromEntries(TRAITS.map(t => [t, Math.max(now[t], (c.pk && c.pk[t]) || 1)]));
    };
    const settleSkills = (state, today, events, migrate) => {
        for (const [id, c] of Object.entries(state.c)) {
            if (!c.hatched) continue;
            ensureSkills(state, id, c, today, migrate);
            settleSparks(state, id, c, today);
        }
        settleRoleSparks(state, today);
        for (const [id, c] of Object.entries(state.c)) {
            if (!c.hatched || c.w === 'memory') continue;
            settleObory(state, id, c, events);
            settleFloor(state, id, c, today);
        }
        settleTalent(state, today, events);
    };
    // Kdo se učí s hráčem (kapky): vylíhnutý tvor doma a dospělý parťák z lesa
    const learners = (state) => [...new Set([...HOMES.map(place => homeId(state, place)).filter(id => id && state.c[id].hatched), validHelper(state, state.pt) ? state.pt : ''].filter(Boolean))];
    // Záznam z her (app.js přes nest-ui.js note): 'answer' { topic, correct, calm (klidná hra → Moudrost), fact (věta k zapamatování) },
    // 'odvaha' (dohraná odvážná hra), 'minihra' (Řetězovka, Skládačka, Řazení dne, Tajemná otázka). Bez Hnízda nic.
    // Den úkolu k leštění do všech karet navíc tvora či vejce (c.ke)
    const questDay = (c, today) => {
        if (!c.ke) return;
        const ke = { ...c.ke };
        for (const kind of Cards.EXTRA_KINDS) if (ke[kind] && !(ke[kind].q || []).includes(today)) ke[kind] = { ...ke[kind], q: [...(ke[kind].q || []), today] };
        c.ke = Cards.cleanExtras(ke);
    };
    const note = (input, kind, ctx = {}) => {
        const today = ctx.today;
        const none = { state: input, changed: false, learned: [] };
        if (!isDay(today) || !started(input)) return none;
        if (kind === 'answer' && !ctx.correct) return none;
        const state = clone(input);
        const learned = [];
        if (kind === 'answer') {
            const topic = TOPIC_IDS.includes(ctx.topic) ? ctx.topic : '';
            const who = topic ? learners(state) : [];
            // Vejce s kartou, které leží v hnízdě (i v krmítku): den se správnou odpovědí se počítá do úkolu k leštění karty vejce
            const eggs = HOMES.map(place => homeId(state, place)).filter(id => id && !state.c[id].hatched && state.c[id].ke && state.c[id].ke.e);
            if (!ctx.calm && !who.length && !eggs.length) return none;
            if (ctx.calm) addAct(state, today, 'm', 1);
            for (const id of eggs) questDay(state.c[id], today);
            const fact = cleanFact(ctx.fact);
            for (const id of who) {
                const c = state.c[id];
                c.kp = { ...(c.kp || {}), [topic]: Math.min(DROP_MAX, ((c.kp && c.kp[topic]) || 0) + 1) };
                // Oddíl 24: den se správnou odpovědí s tvorem (doma nebo parťák) se počítá do úkolu k leštění karty
                if (c.kr && c.kr.r && !(c.kr.q || []).includes(today)) c.kr = Cards.clean({ ...c.kr, q: [...(c.kr.q || []), today] });
                // Karty vejce a fází mají úkol každá svůj (počítá se od jejich losu či posledního leštění), den platí pro všechny
                questDay(c, today);
                if (fact && !(c.ln && c.ln[today]) && rand(ensureSeed(state), `${id}|${today}|veta|${dropsTotal(c)}`) < LEARN_DROP_CHANCE) {
                    c.ln = cleanLearned({ ...(c.ln || {}), [today]: fact });
                    c.lt = cleanDayTopics({ ...(c.lt || {}), [today]: topic }, c.ln);
                    learned.push({ id, fact, topic });
                }
            }
        } else if (kind === 'odvaha') addAct(state, today, 'o', 1);
        else if (has(ACT_POINTS, kind)) addAct(state, today, ACT_POINTS[kind][0], ACT_POINTS[kind][1]);
        else return none;
        return { state, changed: true, learned };
    };
    // Naučená věta pro kartu a info: nejnovější z tématu nejlepšího oboru, jinak nejnovější vůbec
    const sentenceOf = (c) => {
        const days = Object.keys((c && c.ln) || {}).sort().reverse();
        if (!days.length) return null;
        const best = oboryOf(c).sort((a, b) => b.stars - a.stars || b.drops - a.drops)[0];
        const day = (best && days.find(d => c.lt && c.lt[d] === best.topic)) || days[0];
        return { text: c.ln[day], topic: (c.lt && c.lt[day]) || '', day };
    };
    // Přehled schopností pro obrazovky: vlastnosti, dnešní jiskra, talent, obory, věty, znamení, číslo, role (parťák, strážce)
    const skillsView = (state, id, today) => {
        const c = state.c[id];
        if (!c || !c.hatched) return null;
        const traits = traitsOf(state, c, id, today);
        return {
            traits, total: TRAITS.reduce((s, t) => s + traits[t], 0), spark: todaySpark(state, c, id, today), talent: talentOf(state, c, id, today),
            obory: oboryOf(c), slots: slotsOf(c), drops: dropsTotal(c), sentence: sentenceOf(c), learned: Object.keys(c.ln || {}).length, sign: signOf(c),
            serial: c.no || serialOf(state.seed || 'semeno', id, c), partner: partnerId(state) === id, guardian: guardianId(state) === id, helper: c.w === 'forest' && isAdult(c),
            ordinal: ordinalOf(state, id), wisdom: isAdult(c) ? wisdomOf(c) : null
        };
    };
    // Latinské jméno druhu na kartu (pohádkoví tvorové a Želvička pro štěstí ho nemají)
    const LATIN = {
        sycek: 'Athene noctua', pustik: 'Strix aluco', palena: 'Tyto alba', kalous: 'Asio otus', pustovka: 'Asio flammeus', vyrecek: 'Otus scops',
        kulisek: 'Glaucidium passerinum', rousny: 'Aegolius funereus', belavy: 'Strix uralensis', krahujova: 'Surnia ulula', snezna: 'Bubo scandiacus',
        bradaty: 'Strix nebulosa', vyr: 'Bubo bubo', blakiston: 'Ketupa blakistoni', trpaslici: 'Micrathene whitneyi', lednacek: 'Alcedo atthis',
        tukan: 'Ramphastos toco', plamenak: 'Phoenicopterus roseus', axolotl: 'Ambystoma mexicanum', tucnak: 'Aptenodytes forsteri', raptor: 'Velociraptor mongoliensis',
        pterodaktyl: 'Pterodactylus antiquus', albatros: 'Diomedea exulans', slepice: 'Gallus gallus domesticus', pstros: 'Struthio camelus',
        ptakopysk: 'Ornithorhynchus anatinus', hyl: 'Pyrrhula pyrrhula'
    };
    // Data sběratelské karty (nest-card.js kreslí): vše skutečné z tvora, nic vymyšleného
    // Póza karty: uložená u karty (c.kr.o), jinak spočítaná ze semínka (mládě s náhledem karty)
    const hasWings = (sp) => !(SPECIES[sp] && SPECIES[sp].wings === false);
    const cardPose = (state, id, c) => (c.kr && c.kr.o) || Cards.poseOf(state.seed || 'semeno', id, hasWings(c.sp));
    // kind = '' karta tvora, 'e' karta vejce (i nevylíhnutého), 'f1'–'f4' karta fáze (oddíl 30)
    const cardData = (state, id, today, kind = '') => {
        const c = state.c[id];
        if (kind === 'e') return eggCardData(state, id, c);
        if (!c || !c.hatched || !c.sp) return null;
        if (kind) return phaseCardData(state, id, c, today, kind);
        const sk = skillsView(state, id, today);
        const sp = SPECIES[c.sp];
        const phase = phaseOf(c);
        const adult = phase >= 5;
        const col = adult && hasColors(c.sp) ? c.col || 'puvodni' : '';
        const pers = personality(c, id);
        const best = [...sk.obory].sort((a, b) => b.stars - a.stars || b.drops - a.drops)[0] || null;
        const favs = favsKnown(c);
        const pose = cardPose(state, id, c);
        const posed = { pose, expr: Cards.poseExpr(pose) };
        return {
            id, name: c.name || sp.short, sp: c.sp, species: sp.name, short: sp.short, latin: LATIN[c.sp] || '', kind: sp.kind || '', fem: !isMasc(c),
            tier: sp.tier, phase, phaseName: phaseNames(c.sp)[phase], adult, look: lookOf(c), art: owlArt(lookOf(c), Math.max(1, phase)),
            // Póza karty (oddíl 24, c.kr.o): výraz přes tělo (otevřené oči = žádný), křídla, zrcadlení, větší, náklon
            pose: posed.pose, eyes: posed.expr ? owlArt(lookOf(c), Math.max(1, phase), posed.expr === 'mrk' ? 'zavrene' : posed.expr) : '',
            // Mrknutí: vrstva -mrk je jedno pootevřené oko, které se klade přes zavřené oči (scripts/hnizdo-art.py WINK), ne přes tělo
            wink: posed.expr === 'mrk' ? owlArt(lookOf(c), Math.max(1, phase), 'mrk') : '', wings: posed.pose.a === 'k' ? wingArt(lookOf(c), Math.max(1, phase)) : '',
            color: col ? { id: col, name: COLORS[col].name, tier: COLORS[col].tier, hex: COLORS[col].hex, loc: COLORS[col].loc } : null,
            hatched: c.hatched, serial: sk.serial, ordinal: sk.ordinal, personality: pers ? pers.name : '', persText: pers ? pers.text : '',
            traits: sk.traits, talent: sk.talent, obor: best, obory: sk.obory, sentence: sk.sentence, fact: sp.fact, sign: sk.sign,
            egg: eggName(c.eg), favs: Object.values(favs).map(likesOf), card: CARD_ID.test(c.card || '') ? c.card : '', ck: '',
            // Oddíl 26: úroveň moudrosti (0 = dospělý se v lese ještě neučil; karta pak odznak nekreslí)
            wisdom: adult && c.mw ? wisdomLevel(c.mw) : 0
        };
    };
    // Barvy přebarvení vejce (vrstvy -skorapka a -vzor, stejné jako .hn-tint v nest-ui.js): [skořápka, vzor]
    const EGG_TINTS = {
        kremova: ['#f3e3c2', '#b0794a'], modra: ['#9cc5e8', '#2f5d9a'], zelena: ['#b3d897', '#4a7d3a'], ruzova: ['#f2b6c6', '#b04a6e'],
        fialova: ['#c8b0e6', '#6a4a9a'], hneda: ['#c9a27a', '#6a4428'], zlata: ['#f0cf72', '#a8741a'], seda: ['#c9c9cd', '#565a62']
    };
    const EGG_LOOK = { ovalne: 'Oválné', kulate: 'Kulaté', velke: 'Velké', protahle: 'Protáhlé' };
    const EGG_PATTERN = { kropenate: 'kropenaté', pruhovane: 'pruhované', mramorovane: 'mramorované', hladke: 'hladké' };
    // Karta vejce (oddíl 30): stejná data jako karta tvora (ať ji umí nakreslit každý styl), jen o vejci. Druh se neprozradí, dokud se
    // nevylíhne; pak karta zůstane jako památka a řekne, kdo se z vejce vylíhl.
    const eggCardData = (state, id, c) => {
        const roll = c && c.ke && c.ke.e;
        if (!roll) return null;
        const shape = EGG_SHAPES[c.eg.s];
        const tier = shape.tier;
        const legend = isLegendEgg(c.eg);
        const [look, pattern] = c.eg.s.split('-');
        const tierWord = legend ? 'Legendární vejce' : EGG_TIERS[tier];
        const fact = tier === 'super' ? shape.hint : `${EGG_LOOK[look] || 'Oválné'} a ${EGG_PATTERN[pattern] || 'kropenaté'}. Co se z něj vylíhne, je překvapení.`;
        const colors = EGG_TINTS[c.eg.c] || EGG_TINTS.kremova;
        const base = `${ART}/vejce-${artEgg(c.eg.s)}`;
        const tints = tier === 'super' ? [] : [{ mask: `${base}-skorapka.webp`, color: colors[0] }, { mask: `${base}-vzor.webp`, color: colors[1] }];
        let h = hash(`${ensureSeedView(state)}|${id}|vejce`);
        let tail = '';
        for (let i = 0; i < 4; i++) { tail += SERIAL_ABC[h % SERIAL_ABC.length]; h = Math.floor(h / SERIAL_ABC.length); }
        const sp = c.hatched && c.sp ? SPECIES[c.sp] : null;
        return {
            id, ck: 'e', name: eggName(c.eg), species: tierWord, short: 'Vejce', latin: '', kind: '', fem: false, tier: tier === 'super' ? 'super' : 'vzacne',
            tierWord, legend, phase: 0, phaseName: 'Vejce', adult: false, look: '', art: eggArt(c.eg.s), cut: `${base}-scena.webp`, tints, pose: {}, eyes: '', wink: '', wings: '',
            color: null, hatched: roll.d, serial: `VEJ-${roll.d.slice(2, 4)}-${tail}`, ordinal: ordinalOf(state, id) || hatchOrder(state).length + 1,
            personality: '', persText: '', traits: { m: 0, o: 0, h: 0, p: 0 }, talent: null, obor: null, obory: [], sentence: null, fact, sign: null,
            egg: eggName(c.eg), favs: [], card: Cards.extraStyle(roll),
            born: sp ? { name: c.name || sp.short, species: sp.name, day: c.hatched, fem: !isMasc(c) } : null
        };
    };
    // Karta fáze (oddíl 30): tvor v té fázi (obrázek fáze s nádechem barvy, jaký v ní měl), s pózou karty; ostatní údaje jako karta tvora
    const phaseCardData = (state, id, c, today, kind) => {
        const roll = c.ke && c.ke[kind];
        if (!roll) return null;
        const base = cardData(state, id, today);
        const phase = Number(kind.slice(1));
        const look = lookOf(c, phase);
        const pose = roll.o || {};
        const expr = Cards.poseExpr(pose);
        return {
            ...base, ck: kind, phase, phaseName: phaseNames(c.sp)[phase], adult: false, look, art: owlArt(look, phase), color: null, pose,
            eyes: expr ? owlArt(look, phase, expr === 'mrk' ? 'zavrene' : expr) : '', wink: expr === 'mrk' ? owlArt(look, phase, 'mrk') : '',
            wings: pose.a === 'k' ? wingArt(look, phase) : '', card: Cards.extraStyle(roll)
        };
    };

    // Karta ze Sbírky karet (oddíl 32, ck 'b'): dospělá podoba druhu ve formě a stylu z balíčku, bez živého tvora. Jen skutečné údaje
    // o druhu (jméno druhu, latinsky, fakt, talent druhu); vlastnosti, povaha a obor nejsou (žádný tvor je nezažil). Póza ze semínka
    // a klíče karty, sériové číslo KÓD-RR-XXXX ze semínka a klíče, LIST Č. = pořadí karty ve sbírce podle dne.
    const sbCardData = (state, key) => {
        const e = state.sb && has(state.sb, key) ? state.sb[key] : null;
        if (!e || !SPECIES[e.sp] || !Cards.isCardStyle(e.s) || sbHidden(state, key)) return null;
        const sp = SPECIES[e.sp];
        const col = e.c && has(COLORS, e.c) ? e.c : 'puvodni';
        const look = col === 'puvodni' ? e.sp : `${e.sp}~${col}`;
        const seed = ensureSeedView(state);
        // Karta z burzy si nese pózu z karty prodávajícího (oddíl 34)
        const pose = e.o ? { ...e.o } : Cards.poseOf(seed, `sb|${key}`, hasWings(e.sp));
        const expr = Cards.poseExpr(pose);
        const market = key.startsWith('burza|');
        let h = hash(`${seed}|${key}|sbirka|cislo`);
        let tail = '';
        for (let i = 0; i < 4; i++) { tail += SERIAL_ABC[h % SERIAL_ABC.length]; h = Math.floor(h / SERIAL_ABC.length); }
        const order = Object.keys(state.sb).sort((a, b) => (state.sb[a].d < state.sb[b].d ? -1 : state.sb[a].d > state.sb[b].d ? 1 : a < b ? -1 : 1));
        const t = TALENTS[e.sp];
        return {
            id: `sb|${key}`, sb: key, ck: 'b', name: sp.short, sp: e.sp, species: sp.name, short: sp.short, latin: LATIN[e.sp] || '', kind: sp.kind || '', fem: sp.g !== 'm',
            tier: sp.tier, phase: 5, phaseName: phaseNames(e.sp)[5], adult: true, look, art: owlArt(look, 5),
            pose, eyes: expr ? owlArt(look, 5, expr === 'mrk' ? 'zavrene' : expr) : '', wink: expr === 'mrk' ? owlArt(look, 5, 'mrk') : '', wings: pose.a === 'k' ? wingArt(look, 5) : '',
            color: hasColors(e.sp) ? { id: col, name: COLORS[col].name, tier: COLORS[col].tier, hex: COLORS[col].hex, loc: COLORS[col].loc } : null,
            hatched: e.d, serial: `${SPECIES_CODE[e.sp] || 'TVR'}-${e.d.slice(2, 4)}-${tail}`, ordinal: order.indexOf(key) + 1,
            personality: '', persText: '', traits: { m: 0, o: 0, h: 0, p: 0 }, talent: t ? { name: t.name, text: t.text, stars: talentStars(0) } : null, obor: null, obory: [],
            sentence: null, fact: sp.fact, sign: null, egg: market ? 'Burza' : e.z ? 'Z výměny' : 'Balíček karet', from: market ? 'burza' : e.z ? 'vymena' : 'balicek', favs: [], card: e.s, wisdom: 0,
            // Karta z výměny s kamarádem (oddíl 33b): od = přezdívka kamaráda
            ...(e.z ? { trade: true, od: e.od || '' } : {})
        };
    };

    // --- Oddíl 25 (docs/SOVICKA.md): další hnízda ze stavby ---
    // Hráč sbírá materiál (větvičky, mech, chomáčky vlny) z her, péče, Sovího lesa a od strážce, nejvýš MAT_DAY_CAP kusů denně (strop
    // proti farmení), a staví po třech etapách nejdřív hnízdo v dutině staré lípy u potoka, pak ve skalním výklenku. V každém hnízdě
    // bydlí jeden tvor (vejce nebo rostoucí tvor, i dospělý), takže hráč vychovává víc tvorů naráz; Vánoční krmítko zůstává jen pro
    // Vánočního tvora. Postavené etapy jsou v state.bd (místo|etapa → den), materiál za ně odečte balance (ne po zařízeních), sloučení
    // etapy sjednotí: co jedno zařízení postavilo, stojí, a nic se nezaplatí dvakrát. Spočítané tempo (simulace v tests/nest-stavba.test.js;
    // běžné hraní = Kvíz dne, péče a jedna až dvě další hry denně): lípa za 66–91 dní (2–3 měsíce), skála celkem za 145–189 dní
    // (5–6 měsíců); kdo hraje hodně, narazí na strop her (5 kusů denně) a má lípu nejdřív asi za 2 měsíce, skálu za 4; jen Kvíz dne
    // a péče: lípa asi za 4 měsíce, skála za 8.
    const SITE_INFO = {
        nest: { name: 'Hnízdo v dubu', short: 'Dub', where: 'v dubu', place: 'Dutina starého dubu' },
        lipa: { name: 'Hnízdo v lípě', short: 'Lípa', where: 'v lípě', place: 'Dutina staré lípy u potoka', text: 'Stará lípa u potoka má velkou dutinu s měkkým mechem. Lípy se dožívají i přes tisíc let a v dutinách starých stromů hnízdí sovy, datli i netopýři.' },
        skala: { name: 'Hnízdo ve skále', short: 'Skála', where: 've skále', place: 'Skalní výklenek', text: 'Chráněný výklenek vysoko v pískovcové skále. Na skalních římsách hnízdí třeba výr velký nebo sokol stěhovavý: dravci se k nim nedostanou.' },
        krmitko: { name: 'Vánoční krmítko', short: 'Krmítko', where: 'v krmítku', place: 'Vánoční krmítko' }
    };
    const MATERIALS = ['vetvicky', 'mech', 'vlna'];
    const STAGES = {
        lipa: [
            { id: 'kostra', name: 'Kostra z větviček', text: 'Větvičky propletené do pevného věnce.', need: { vetvicky: 80, mech: 20 } },
            { id: 'vypln', name: 'Mechová výplň', text: 'Měkký mech vyplní mezery a drží teplo.', need: { vetvicky: 40, mech: 60 } },
            { id: 'vystelka', name: 'Teplá výstelka', text: 'Chomáčky vlny jako peřinka pro vejce i mládě.', need: { vetvicky: 20, mech: 30, vlna: 40 } }
        ],
        skala: [
            { id: 'kostra', name: 'Kostra z větviček', text: 'Silné větvičky zapřené o skálu, ať hnízdo nesjede.', need: { vetvicky: 90, mech: 25 } },
            { id: 'vypln', name: 'Mechová výplň', text: 'Mech utěsní hnízdo proti větru od údolí.', need: { vetvicky: 50, mech: 75 } },
            { id: 'vystelka', name: 'Teplá výstelka', text: 'Chomáčky vlny, aby na studeném kameni nikomu nebyla zima.', need: { vetvicky: 20, mech: 30, vlna: 50 } }
        ]
    };
    const STAGE_COUNT = 3;
    const MAT_DAY_CAP = 5;
    // Šance na druh materiálu podle zdroje (váhy): Kvíz dne dává vždy větvičky a k nim jeden kus navíc, další hry jeden kus, hotová
    // péče (celé „Co dnes potřebuje“ u kteréhokoli tvora, jednou denně) mech nebo vlnu, dárek ze Sovího lesa hlavně vlnu, strážce vlnu
    const MAT_ODDS = {
        kviz: [['vetvicky', 45], ['mech', 30], ['vlna', 25]],
        hra: [['vetvicky', 40], ['mech', 35], ['vlna', 25]],
        pece: [['mech', 70], ['vlna', 30]],
        les: [['vlna', 60], ['mech', 40]]
    };
    const BUILD_KEY = /^(lipa|skala)\|[1-3]$/;
    const stageNeed = (key) => { if (!BUILD_KEY.test(key)) return {}; const [site, n] = key.split('|'); return STAGES[site][Number(n) - 1].need; };
    const cleanBuild = (raw) => {
        const out = {};
        if (isObject(raw)) for (const [key, day] of Object.entries(raw)) if (BUILD_KEY.test(key) && isDay(day)) out[key] = day;
        return out;
    };
    // Kolik etap místa stojí (po sobě od první), postavené hnízdo, postavená hnízda v pořadí a místo, které se právě staví (null = vše stojí)
    const stagesDone = (state, site) => { let n = 0; while (n < STAGE_COUNT && state.bd && state.bd[`${site}|${n + 1}`]) n++; return n; };
    const siteBuilt = (state, place) => !SITES.includes(place) || stagesDone(state, place) >= STAGE_COUNT;
    const builtNests = (state) => NESTS.filter(place => siteBuilt(state, place));
    const buildSite = (state) => SITES.find(site => stagesDone(state, site) < STAGE_COUNT) || null;
    const building = (state) => started(state) && Boolean(buildSite(state));
    // První volné postavené místo pro tvora daného druhu bydlení ('nest' = kterékoli hnízdo v pořadí, 'krmitko'); '' = žádné
    const freeHome = (state, kind = 'nest') => (kind === 'krmitko' ? (homeId(state, 'krmitko') ? '' : 'krmitko') : builtNests(state).find(place => !homeId(state, place)) || '');
    // Materiál, který dnes už daly hry (odměny her mají klíč den|hra; péče, les a strážce mají vlastní jednou denně či řidčeji),
    // a přidání materiálu do obsahu odměny až po strop (jen dokud je co stavět). source: 'hra' (strop MAT_DAY_CAP), 'pece', 'les'
    // (jednou denně: jen první dárek dne z lesa) a 'strazce' (dárek strážce, nejvýš jednou za 4 dny)
    const MAT_SOURCE_CAP = { hra: MAT_DAY_CAP, pece: 1, les: 1, strazce: 1 };
    const matCount = (g) => (g.i ? MATERIALS.reduce((n, id) => n + (g.i[id] || 0), 0) : 0);
    const matsOn = (state, day, source = 'hra') => Object.entries(state.g).filter(([key, g]) => g.d === day && (source === 'hra' ? key.startsWith(`${day}|`) && !key.includes('|mat|')
        : source === 'pece' ? key === `${day}|mat|pece` : source === 'les' ? key.startsWith('dar|') : key.startsWith('talent|'))).reduce((sum, [, g]) => sum + matCount(g), 0);
    const matsToday = (state, day) => Object.values(state.g).filter(g => g.d === day).reduce((sum, g) => sum + matCount(g), 0);
    const addMats = (state, content, day, list, source = 'hra') => {
        if (!building(state)) return 0;
        let room = MAT_SOURCE_CAP[source] - matsOn(state, day, source) - MATERIALS.reduce((n, id) => n + ((content.i && content.i[id]) || 0), 0);
        let added = 0;
        for (const id of list) {
            if (room <= 0) break;
            content.i = content.i || {};
            content.i[id] = (content.i[id] || 0) + 1;
            room--; added++;
        }
        return added;
    };
    const matPick = (seed, key, source) => pickWeighted(MAT_ODDS[source], rand(seed, `${key}|mat|${source}`));
    // Hotová péče (celý dnešní seznam u kteréhokoli tvora doma): jednou denně kus mechu nebo vlny pod pevným klíčem
    const careMats = (state, today) => {
        const key = `${today}|mat|pece`;
        if (has(state.g, key) || !building(state)) return null;
        const content = {};
        if (!addMats(state, content, today, [matPick(ensureSeed(state), key, 'pece')], 'pece')) return null;
        const out = grant(state, key, today, content);
        return out ? out.i || null : null;
    };
    // Přehled stavby pro okno Stavba hnízda: místo, etapy (hotové s dnem), co má hráč, co chybí na další etapu, postup v procentech
    // (postavené etapy + materiál, který na rozestavěnou etapu už je, z celku), dnešní materiál a strop
    const buildInfo = (state, today = '') => {
        const items = balance(state).items;
        const have = Object.fromEntries(MATERIALS.map(id => [id, items[id] || 0]));
        const day = isDay(today) ? { got: matsOn(state, today), cap: MAT_DAY_CAP, all: matsToday(state, today) } : null;
        const site = buildSite(state);
        if (!site) return { site: null, done: true, built: builtNests(state), have, day };
        const stage = stagesDone(state, site);
        const stages = STAGES[site].map((st, i) => ({ ...st, n: i + 1, done: i < stage, day: (state.bd && state.bd[`${site}|${i + 1}`]) || '' }));
        const current = stages[stage];
        const missing = Object.fromEntries(MATERIALS.map(id => [id, Math.max(0, (current.need[id] || 0) - have[id])]));
        const sum = (need) => Object.values(need).reduce((n, k) => n + k, 0);
        const total = stages.reduce((n, st) => n + sum(st.need), 0);
        const got = stages.slice(0, stage).reduce((n, st) => n + sum(st.need), 0) + MATERIALS.reduce((n, id) => n + Math.min(have[id], current.need[id] || 0), 0);
        return {
            site, info: SITE_INFO[site], index: SITES.indexOf(site) + 2, stage, stages, current, have, missing, can: MATERIALS.every(id => !missing[id]),
            pct: Math.min(100, Math.floor(got / total * 100)), built: builtNests(state), day, done: false
        };
    };
    // Postavit další etapu rozestavěného hnízda (materiál se odečte z etapy, balance); třetí etapa hnízdo dokončí
    const buildStage = (input, today, now = Date.now()) => {
        if (!started(input) || !isDay(today)) return fail(input, 'Hnízdo zatím nemáš.');
        const info = buildInfo(input);
        if (!info.site) return fail(input, 'Všechna hnízda už stojí.');
        if (!info.can) return fail(input, 'Na tuhle etapu ještě chybí materiál.');
        const state = clone(input);
        state.bd = { ...(state.bd || {}), [`${info.site}|${info.stage + 1}`]: today };
        ensureDevice(state);
        void now;
        return { state, ok: true, site: info.site, stage: info.stage + 1, done: info.stage + 1 >= STAGE_COUNT };
    };
    // --- Oddíl 24: karty tvorů (padání, milník, leštění, album; pravidla a tabulky v nest-cards.js) ---
    // Vzácnost tvora pro tabulku šancí: druh a u super tvora ustálená barva
    const cardClass = (c) => Cards.classOf(SPECIES[c.sp] ? SPECIES[c.sp].tier : 'bezne', c.col && COLORS[c.col] ? COLORS[c.col].tier : '');
    // Milník pro druhý los: Pouto 5, nebo obor na stupni Mistr (★★★)
    const cardMilestone = (state, c, id, today) => (traitsOf(state, c, id, today).p >= TRAIT_MAX) || oboryOf(c).some(o => o.stars >= 3);
    const rollCard = (state, id, kind, today) => {
        const c = state.c[id];
        const pity = Cards.pityOf(state.c);
        const roll = Cards.roll(ensureSeed(state), id, kind, cardClass(c), pity.floor, today);
        const kr = { ...(c.kr || {}) };
        kr.r = [...(kr.r || []), roll];
        kr.s = { ...(kr.s || {}), [roll.s]: minDay((kr.s || {})[roll.s], today) };
        if (kind === 'g') {
            // První karta po vydání: dosavadní výchozí styl (který hráč už viděl a sdílel) zůstane ve sbírce; nasadí se vyšší z obou
            const legacy = Cards.legacyStyle(SPECIES[c.sp].tier, c.col && COLORS[c.col] ? COLORS[c.col].tier : '');
            kr.s[legacy] = minDay(kr.s[legacy], today);
            const keep = CARD_ID.test(c.card || '') && kr.s[c.card] ? c.card : legacy;
            c.card = Cards.tierIndex(roll.t) > Cards.tierIndex(Cards.tierOf(keep)) ? roll.s : keep;
        } else if (kind === 'd') c.card = roll.s;
        c.kr = Cards.clean(kr);
        return roll;
    };
    // Karta padne jednou, když tvor dospěje (ve stejném usazení, kdy se ustálí barva). Dospělý, který kartu ještě nemá a dospěl
    // dřív (než karty existovaly, nebo na jiném zařízení před vydáním), dostane jeden los se stejnými pravidly (druh 'g') a jeho
    // dosavadní výchozí styl mu zůstane. Druhý los za milník nejvýš jednou. Vzpomínky se nelosují.
    const settleCards = (state, today) => {
        // Oddíl 32: karty z balíčků otevřených před Sbírkou karet se doplní zpětně (stejný los)
        fillCollection(state);
        // Oddíl 30: vzácné a super vzácné vejce dostane kartu, jakmile leží v hnízdě či v krmítku (i vejce z doby před kartami vajec)
        for (const id of Object.keys(state.c).sort()) {
            const c = state.c[id];
            if (c.hatched || !inHome(c) || !EGG_CARD_TIERS.includes(eggTier(c)) || (c.ke && c.ke.e)) continue;
            rollExtraCard(state, id, 'e', today);
        }
        for (const id of Object.keys(state.c).sort()) {
            const c = state.c[id];
            if (!c.hatched || !c.sp || c.w === 'memory' || !isAdult(c)) continue;
            const kinds = ((c.kr && c.kr.r) || []).map(r => r.k);
            if (!kinds.includes('d') && !kinds.includes('g')) {
                // Los bez okna události: nest-ui.js odhalí každý neviděný los (Cards.unseen, c.kr.v) otočením karty
                const kind = c.adult === today ? 'd' : 'g';
                rollCard(state, id, kind, today);
                // Dospělý z doby před kartami, který milník už má, dostane i druhý los hned (obojí se pak oznámí jen krátce)
                if (kind === 'g' && cardMilestone(state, c, id, today)) rollCard(state, id, 'm', today);
            } else if (!kinds.includes('m') && cardMilestone(state, c, id, today)) rollCard(state, id, 'm', today);
        }
        // Póza karty se ustálí u každé karty (i u dřívějších, zpětně ze semínka) a už se nemění
        for (const id of Object.keys(state.c)) {
            const c = state.c[id];
            if (c.kr && c.kr.r && c.kr.r.length && !c.kr.o) c.kr = Cards.clean({ ...c.kr, o: Cards.poseOf(ensureSeed(state), id, hasWings(c.sp)) });
        }
        const ka = { ...(state.ka || {}) };
        for (const c of Object.values(state.c)) for (const [style, day] of Object.entries((c.kr && c.kr.s) || {})) ka[style] = minDay(ka[style], day);
        for (const c of Object.values(state.c)) for (const x of Cards.extraList(c.ke)) for (const [style, day] of Cards.extraStyles(x)) ka[style] = minDay(ka[style], day);
        // Oddíl 32: styly karet ze Sbírky karet jsou taky objevené (Album stylů, milník luxusní karty)
        for (const e of Object.values(state.sb || {})) ka[e.s] = minDay(ka[e.s], e.d);
        if (Object.keys(ka).length) state.ka = Cards.cleanAlbum(ka);
        settleLux(state, today);
    };
    // Přehled karty tvora pro okna: nasazený styl, sbírka stylů, losy, neviděné losy, šance (podle vzácnosti tvora a pojistky),
    // pojistka a leštění
    const cardView = (state, id, today) => {
        const c = state.c[id];
        if (!c || !c.hatched || !c.sp) return null;
        const kr = c.kr || {};
        const pity = Cards.pityOf(state.c);
        const cls = cardClass(c);
        const owned = Object.keys(kr.s || {}).sort((a, b) => Cards.STYLE_NO[a] - Cards.STYLE_NO[b]);
        return {
            id, has: Boolean(kr.r && kr.r.length), card: CARD_ID.test(c.card || '') ? c.card : '', owned, rolls: kr.r || [], unseen: Cards.unseen(kr), cls, className: isBirdSp(c.sp) && cls === 'sovaVzacna' ? 'Vzácný pták' : Cards.CLASSES[cls].name,
            chances: Cards.chancesFor(cls), pityChances: Cards.chancesFor(cls, pity.floor), pity, milestone: !(kr.r || []).some(r => r.k === 'm'),
            polish: Cards.polishInfo(ensureSeedView(state), id, c, today, balance(state).feathers), polished: kr.l || []
        };
    };
    const ensureSeedView = (state) => state.seed || 'semeno';
    // Hráč viděl odhalení všech losů tvora
    const seeCards = (input, id) => {
        const c = input.c[id];
        if (!c || !c.kr || !c.kr.r) return { state: input, ok: false };
        if ((c.kr.v || 0) >= c.kr.r.length) return { state: input, ok: true };
        const state = clone(input);
        state.c[id].kr = Cards.clean({ ...state.c[id].kr, v: state.c[id].kr.r.length });
        return { state, ok: true };
    };
    // Nasadit kartě jiný styl ze sbírky (nic se neztratí, jen se mění vzhled)
    const wearCard = (input, id, style, now = Date.now()) => {
        const c = input.c[id];
        if (!c || !c.kr || !c.kr.s || !c.kr.s[style]) return fail(input, 'Tenhle styl karta ještě nemá.');
        const state = clone(input);
        state.c[id].card = style;
        state.c[id].kr = Cards.clean({ ...state.c[id].kr, wa: now });
        return { state, ok: true };
    };
    // Vyleštit kartu o stupeň: peříčka a splněný úkol, nejvýš jednou za 7 dní, hráč vybere jeden ze tří stylů (jistý výsledek)
    const polishCard = (input, id, style, today, now = Date.now()) => {
        const c = input.c[id];
        if (!c || !c.hatched) return fail(input, 'Tvor tu není.');
        const info = Cards.polishInfo(ensureSeedView(input), id, c, today, balance(input).feathers);
        if (!info.can) return fail(input, info.reason);
        if (!info.options.includes(style)) return fail(input, 'Tenhle styl teď vybrat nejde.');
        const state = clone(input);
        spend(state, info.cost);
        const t = state.c[id];
        t.kr = Cards.clean({ ...t.kr, l: [...(t.kr.l || []), { d: today, s: style, t: info.to }], s: { ...(t.kr.s || {}), [style]: minDay((t.kr.s || {})[style], today) }, wa: now });
        t.card = style;
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [style]: minDay((state.ka || {})[style], today) });
        return { state, ok: true, style, tier: info.to, cost: info.cost };
    };
    // Album stylů karet hráče: styl → { day, id, ck } (u kterého tvora a na které jeho kartě ho hráč poprvé měl)
    // Oddíl 32: styl, který hráč má jen ve Sbírce karet, nese karta ze sbírky (sb = její klíč; dřívější den, pak menší klíč)
    const cardAlbum = (state) => {
        const out = Cards.albumOf(state.c, state.ka || {});
        const list = Object.entries(state.sb || {}).filter(([key, e]) => Cards.isCardStyle(e.s) && !sbHidden(state, key)).sort((a, b) => (a[1].d < b[1].d ? -1 : a[1].d > b[1].d ? 1 : a[0] < b[0] ? -1 : 1));
        for (const [key, e] of list) {
            const mine = out[e.s];
            if (!mine) out[e.s] = { day: e.d, id: '', ck: '', sb: key };
            else if (!mine.id && !mine.sb) { mine.sb = key; mine.day = minDay(mine.day, e.d); }
        }
        return out;
    };

    // --- Oddíl 24: další cesty k Luxusní kartě (6. 12. 2026, rozhodnutí majitele) ---
    // 1) Milník Alba stylů: za 50 objevených neluxusních stylů (Cards.albumLuxCount, i vaječné styly) jednou luxusní karta. Udělí se při
    //    usazení (state.lx['lux|album50'] = { d }), hráč ji pak dá jednomu dospělému tvorovi podle svého výběru (useLux); styl je ze
    //    semínka a klíče, přednostně luxusní styl, který ještě nemá. Na tvorovi je jako c.kr.x { k, d, s } a nasadí se.
    // 2) Balíček karet: každá karta s šancí 1 % nese luxusní styl (bal.x, los při udělení); vybraný tvor dostane luxusní kartu, až
    //    dospěje (klíč lux|bal|<klíč balíčku>), vedle běžné karty za dospělost. Obojí se odhalí stejně jako Luxusní z losu.
    const LUX_REC_KEY = /^lux\|album\d{1,4}$/;
    const cleanLux = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const [key, r] of Object.entries(raw)) {
            if (!LUX_REC_KEY.test(key) || !isObject(r) || !isDay(r.d)) continue;
            const rec = { d: r.d };
            if (r.n === 1) rec.n = 1;
            if (isDay(r.u) && typeof r.id === 'string' && LUX_ID.test(r.id) && Cards.isCardStyle(r.s) && Cards.tierOf(r.s) === 'luxus') { rec.u = r.u; rec.id = r.id; rec.s = r.s; rec.n = 1; }
            out[key] = rec;
        }
        return out;
    };
    const LUX_ID = /^[A-Za-z0-9_-]{1,60}$/;
    // Sloučení: použitá vyhrává nad nepoužitou, dvě použité = dřívější den, pak menší id tvora; ohlášená na kterémkoli zařízení = ohlášená
    const mergeLux = (a, b) => {
        const out = {};
        for (const key of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
            const list = [a && a[key], b && b[key]].filter(Boolean);
            const used = list.filter(r => r.u).sort((x, y) => (x.u < y.u ? -1 : x.u > y.u ? 1 : x.id < y.id ? -1 : x.id > y.id ? 1 : x.s < y.s ? -1 : 1));
            const rec = used.length ? clone(used[0]) : {};
            rec.d = list.map(r => r.d).sort()[0];
            if (list.some(r => r.n === 1)) rec.n = 1;
            out[key] = rec;
        }
        return out;
    };
    // Po sloučení: luxusní karta za milník zůstane jen u tvora, kterému ji dalo vítězné zařízení (u ostatních zmizí i ze sbírky stylů,
    // pokud ji karta nemá i odjinud, a nasadí se nejvzácnější zbylý styl). Tvor, který přišel jako dárek (dr), si svou nechá.
    const luxReconcile = (state) => {
        for (const [id, c] of Object.entries(state.c)) {
            const x = (c.kr && c.kr.x) || [];
            const drop = x.filter(e => LUX_REC_KEY.test(e.k) && !c.dr && state.lx && state.lx[e.k] && state.lx[e.k].u && state.lx[e.k].id !== id);
            if (!drop.length) continue;
            const keep = x.filter(e => !drop.includes(e));
            const s = { ...(c.kr.s || {}) };
            for (const e of drop) if (!keep.some(k => k.s === e.s) && !(c.kr.r || []).some(r => r.s === e.s) && !(c.kr.l || []).some(l => l.s === e.s)) delete s[e.s];
            const kr = { ...c.kr, x: keep, s };
            if (!keep.length) delete kr.x;
            c.kr = Cards.clean(kr);
            if (c.kr && c.card && !(c.kr.s || {})[c.card]) {
                const owned = Object.keys(c.kr.s || {});
                c.card = owned.sort((p, q) => (Cards.tierIndex(Cards.tierOf(q)) - Cards.tierIndex(Cards.tierOf(p))) || Cards.styleNo(p) - Cards.styleNo(q))[0] || c.card;
            }
        }
    };
    // Komu jde luxusní karta dát: vylíhnutý dospělý tvor (doma i v lese), ne vzpomínka
    const luxTarget = (c) => Boolean(c && c.hatched && c.sp && c.w !== 'memory' && isAdult(c));
    const luxTargets = (state) => Object.keys(state.c).filter(id => luxTarget(state.c[id])).sort((a, b) => ((state.c[a].hatched || '') < (state.c[b].hatched || '') ? -1 : (state.c[a].hatched || '') > (state.c[b].hatched || '') ? 1 : a < b ? -1 : 1));
    // Milník alba pro okno: { key, count (neluxusní objevené styly), need, got (udělená), used, id, s, ready (čeká na použití), told }
    const luxAlbum = (state) => {
        const key = Cards.LUX_ALBUM_KEY;
        const rec = (state.lx && state.lx[key]) || null;
        return { key, count: Cards.albumLuxCount(cardAlbum(state)), need: Cards.LUX_ALBUM, got: Boolean(rec), used: Boolean(rec && rec.u), id: (rec && rec.id) || '', s: (rec && rec.s) || '', ready: Boolean(rec && !rec.u), told: Boolean(rec && rec.n) };
    };
    // Usazení: udělení milníku (jednou) a luxusní karta z balíčku dospělému tvorovi z balíčku (k běžné kartě za dospělost)
    const settleLux = (state, today) => {
        const key = Cards.LUX_ALBUM_KEY;
        if (!(state.lx && state.lx[key]) && Cards.albumLuxCount(cardAlbum(state)) >= Cards.LUX_ALBUM) state.lx = { ...(state.lx || {}), [key]: { d: today } };
        if (!state.bal || !state.seed) return;
        for (const [pk, p] of Object.entries(state.bal)) {
            if (!p.o || !p.x || !p.x[p.p]) continue;
            const id = packId(state.seed, pk);
            const c = state.c[id];
            const k = `lux|bal|${pk}`;
            if (!c || !c.hatched || c.sp !== p.c[p.p] || c.w === 'memory' || !isAdult(c) || !c.kr || !(c.kr.r || []).length || (c.kr.x || []).some(e => e.k === k)) continue;
            c.kr = Cards.clean({ ...c.kr, x: [...(c.kr.x || []), { k, d: today, s: p.x[p.p] }] });
            c.card = p.x[p.p];
            state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [p.x[p.p]]: minDay((state.ka || {})[p.x[p.p]], today) });
        }
    };
    // Hráč viděl oslavu milníku (okno se ukáže jen jednou)
    const tellLux = (input, key = Cards.LUX_ALBUM_KEY) => {
        const rec = input.lx && input.lx[key];
        if (!rec || rec.n) return { state: input, ok: Boolean(rec) };
        const state = clone(input);
        state.lx[key] = { ...rec, n: 1 };
        return { state, ok: true };
    };
    // Použít luxusní kartu za milník: tvor ji dostane a nasadí; vrací { state, ok, style }
    const useLux = (input, id, today, now = Date.now(), key = Cards.LUX_ALBUM_KEY) => {
        const rec = input.lx && input.lx[key];
        if (!rec) return fail(input, 'Luxusní kartu zatím nemáš.');
        if (rec.u) return fail(input, 'Luxusní karta už je použitá.');
        if (!isDay(today) || !luxTarget(input.c[id])) return fail(input, 'Luxusní kartu dostane jen dospělý tvor.');
        const state = clone(input);
        const seed = ensureSeed(state);
        const owned = Object.keys(cardAlbum(state)).filter(s => Cards.tierOf(s) === 'luxus');
        const style = Cards.luxStyle(seed, key, owned);
        const c = state.c[id];
        c.kr = Cards.clean({ ...(c.kr || {}), x: [...((c.kr && c.kr.x) || []), { k: key, d: today, s: style }], wa: now });
        c.card = style;
        state.lx[key] = { ...rec, u: today, id, s: style, n: 1 };
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [style]: minDay((state.ka || {})[style], today) });
        ensureDevice(state);
        return { state, ok: true, style };
    };
    // Neodhalené luxusní karty: [{ id, k, s, d }]
    const luxUnseen = (state) => Object.keys(state.c).sort().flatMap(id => Cards.luxUnseen(state.c[id].kr).map(e => ({ id, ...e })));
    const seeLux = (input, id, key) => {
        const c = input.c[id];
        if (!c || !c.kr || !(c.kr.x || []).some(e => e.k === key)) return { state: input, ok: false };
        const state = clone(input);
        state.c[id].kr = Cards.clean({ ...c.kr, x: c.kr.x.map(e => (e.k === key ? { ...e, v: 1 } : e)) });
        return { state, ok: true };
    };

    // --- Oddíl 30 (docs/SOVICKA.md): karty vzácných vajec a karty fází ---
    // Karta vejce: vzácné a super vzácné vejce (i legendární) ji dostane, jakmile leží v hnízdě; po vylíhnutí zůstane jako památka.
    // Karta fáze: v každé fázi před dospělostí (1 holátko či mláďátko, 2 mládě, 3 mladá sova či odrostlé mládě, 4 dospívající) si ji hráč
    // může jednou uložit (savePhaseCard). Styl se losuje jako u ostatních karet (stejné šance, pojistka, Mega vzácná); karta vejce
    // většinou z vaječných stylů (nest-cards.js rollExtra). Losy jsou ze semínka hráče a id tvora, takže stejné na všech zařízeních.
    const EGG_CARD_TIERS = ['vzacne', 'super'];
    const PHASE_KINDS = ['f1', 'f2', 'f3', 'f4'];
    const isLegendEgg = (eg) => isSuperEgg(eg) && Boolean(EGG_SHAPES[eg.s].legend);
    const eggCardClass = (c) => Cards.eggClass(eggTier(c), isLegendEgg(c.eg));
    const extraClass = (c, kind) => (kind === 'e' ? eggCardClass(c) : cardClass(c));
    // Šance karty navíc (v %, pořadí TIERS) podle vzácnosti vejce či tvora; floor = pojistka, která pomohla
    const extraChances = (c, kind, floor = '') => (kind === 'e' ? Cards.eggChances(eggCardClass(c), floor) : Cards.chancesFor(cardClass(c), floor));
    const rollExtraCard = (state, id, kind, today) => {
        const c = state.c[id];
        const pity = Cards.pityOf(state.c);
        const roll = Cards.rollExtra(ensureSeed(state), id, kind, extraClass(c, kind), pity.floor, today);
        // Póza tvora na kartě fáze (vejce pózu nemá): křídla až od mláděte, kdy je tvor má
        if (kind !== 'e') roll.o = Cards.poseOf(ensureSeed(state), `${id}|${kind}`, hasWings(c.sp) && Number(kind.slice(1)) >= 2);
        c.ke = Cards.cleanExtras({ ...(c.ke || {}), [kind]: roll });
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [roll.s]: minDay((state.ka || {})[roll.s], today) });
        return c.ke[kind];
    };
    // Karta fáze teď: { phase, kind, name (název fáze), have (už uložená), can, reason }
    const phaseCardInfo = (state, id) => {
        const c = state.c[id];
        if (!c || !c.hatched || !c.sp) return { can: false, phase: 0, kind: '', name: '', have: false, reason: 'Kartu fáze má jen vylíhnutý tvor.' };
        const phase = phaseOf(c);
        if (phase < 1 || phase > 4) return { can: false, phase, kind: '', name: phaseNames(c.sp)[phase] || '', have: false, reason: 'Dospělý tvor má svou kartu za dospělost.' };
        const kind = `f${phase}`;
        const have = Boolean(c.ke && c.ke[kind]);
        const here = inHome(c) || c.w === 'wait';
        const reason = have ? 'Kartu téhle fáze už máš.' : here ? '' : 'Kartu jde uložit, jen když je tvor doma.';
        return { can: !reason, phase, kind, name: phaseNames(c.sp)[phase], have, reason };
    };
    // Karta fáze se od AUTO_PHASE_FROM uloží sama těsně předtím, než tvor doroste do další fáze (poslední den fáze, před přírůstkem
    // růstu): volá se z settleDay a z urychlovače. Odhalí ji nest-ui.js otočením jako ostatní nové karty (extraUnseen).
    const AUTO_PHASE_FROM = '2026-12-07';
    const autoPhaseCard = (state, id, today) => {
        const c = state.c[id];
        if (!c || !isDay(today) || today < AUTO_PHASE_FROM) return false;
        const info = phaseCardInfo(state, id);
        if (!info.can || growth(c) + 1 < growOf(c.sp)[info.phase + 1]) return false;
        rollExtraCard(state, id, info.kind, today);
        return true;
    };
    // Uložit kartu fáze (jednou za fázi): los stylu, odhalí se otočením jako ostatní karty
    const savePhaseCard = (input, id, today) => {
        if (!isDay(today)) return fail(input, 'Chybí den.');
        const info = phaseCardInfo(input, id);
        if (!info.can) return fail(input, info.reason);
        const state = clone(input);
        const roll = rollExtraCard(state, id, info.kind, today);
        return { state, ok: true, kind: info.kind, roll };
    };
    // Neodhalené karty navíc: [{ id, kind }] (nest-ui.js je odhalí otočením jako kartu za dospělost)
    const extraUnseen = (state) => {
        const out = [];
        for (const id of Object.keys(state.c).sort()) for (const x of Cards.extraList(state.c[id].ke)) if (!x.v) out.push({ id, kind: x.k });
        return out;
    };
    const seeExtra = (input, id, kind) => {
        const c = input.c[id];
        if (!c || !c.ke || !c.ke[kind]) return { state: input, ok: false };
        if (c.ke[kind].v) return { state: input, ok: true };
        const state = clone(input);
        state.c[id].ke = Cards.cleanExtras({ ...state.c[id].ke, [kind]: { ...state.c[id].ke[kind], v: 1 } });
        return { state, ok: true };
    };
    // Přehled karty navíc pro okna: { kind, roll, chance (šance na její vzácnost), chances, className, phaseName }
    const extraView = (state, id, kind, today = '') => {
        const c = state.c[id];
        const roll = c && c.ke && c.ke[kind];
        if (!roll) return null;
        const chances = extraChances(c, kind, roll.p ? (roll.p === 2 ? 'epicka' : 'vzacna') : '');
        const cls = extraClass(c, kind);
        const style = Cards.extraStyle(roll);
        return {
            id, kind, roll: { k: kind, ...roll }, chance: chances[Cards.tierIndex(roll.t)], chances: extraChances(c, kind), cls,
            // style a tier = co karta nosí (po leštění vzácnější styl), polish = leštění (egg = vejce ještě v hnízdě, jiný text úkolu)
            style, tier: Cards.tierOf(style), polished: roll.l || [],
            polish: { ...Cards.polishExtraInfo(ensureSeedView(state), id, kind, roll, today || '', balance(state).feathers), egg: kind === 'e' && !c.hatched },
            className: kind === 'e' ? Cards.EGG_CLASS_NAME[cls] : isBirdSp(c.sp) && cls === 'sovaVzacna' ? 'Vzácný pták' : Cards.CLASSES[cls].name,
            phaseName: kind === 'e' ? 'Vejce' : phaseNames(c.sp)[Number(kind.slice(1))]
        };
    };
    // Vyleštit kartu vejce nebo fáze o stupeň (6. 12. 2026, přání hráče): stejná pravidla jako u karty tvora, karta nosí nový styl.
    // dev = vývojář bez peříček, úkolu a čekání
    const polishExtra = (input, id, kind, style, today, dev = false) => {
        const c = input.c[id];
        const x = c && c.ke && c.ke[kind];
        if (!x || !isDay(today)) return fail(input, 'Tahle karta tu není.');
        const info = Cards.polishExtraInfo(ensureSeedView(input), id, kind, x, today, dev ? Infinity : balance(input).feathers);
        if (dev ? !info.to : !info.can) return fail(input, info.reason);
        if (!info.options.includes(style)) return fail(input, 'Tenhle styl teď vybrat nejde.');
        const state = clone(input);
        if (!dev) spend(state, info.cost);
        const t = state.c[id];
        t.ke = Cards.cleanExtras({ ...t.ke, [kind]: { ...t.ke[kind], l: [...(t.ke[kind].l || []), { d: today, s: style, t: info.to }] } });
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [style]: minDay((state.ka || {})[style], today) });
        return { state, ok: true, style, tier: info.to, cost: dev ? 0 : info.cost };
    };
    // Karta vejce nebo fáze libovolnému tvorovi (vývojář): style = konkrétní styl (vaječný jen u vejce), jinak los. Neviděná, takže
    // se hned odhalí otočením.
    const devExtraCard = (input, today, id, kind, style = '', now = Date.now()) => {
        const c0 = input.c[id];
        if (!c0 || c0.w === 'memory') return fail(input, 'Tvor tu není.');
        if (!Cards.EXTRA_KINDS.includes(kind)) return fail(input, 'Taková karta není.');
        if (kind !== 'e' && !c0.hatched) return fail(input, 'Kartu fáze má jen vylíhnutý tvor.');
        if (style && !(kind === 'e' ? Cards.isStyle(style) : Cards.isCardStyle(style))) return fail(input, 'Takový styl tu nejde.');
        const state = clone(input);
        const c = state.c[id];
        const ke = { ...(c.ke || {}) };
        delete ke[kind];
        c.ke = Cards.cleanExtras(ke);
        if (!c.ke) delete c.ke;
        const roll = rollExtraCard(state, id, kind, today);
        if (style) {
            c.ke[kind] = { ...roll, s: style, t: Cards.tierOf(style) };
            delete c.ke[kind].p;
            state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [style]: minDay((state.ka || {})[style], today) });
        }
        return devDone(state, today, now);
    };

    // --- Přehled pro obrazovky a řádek na záložce Dnes ---
    const creatureView = (state, id, today) => {
        const c = state.c[id];
        if (!c) return null;
        const info = phaseInfo(c);
        const pers = personality(c, id);
        return {
            id, c, phase: info.phase, phaseName: info.name, info, scale: info.scale, species: c.sp ? SPECIES[c.sp] : null,
            name: c.name || (c.hatched ? (c.sp && isCreatureSp(c.sp) ? SPECIES[c.sp].short : 'Sovička') : eggName(c.eg)),
            personality: pers, egg: { ...c.eg, tier: eggTier(c) }, hatchReady: hatchReady(c), adult: isAdult(c),
            sick: sickList(c), mood: mood(state, c, today), warning: warning(state, c, today),
            list: inHome(c) ? checklist(state, c, today) : { total: 0, done: 0, needs: [] }, place: c.w, hint: eggHint(c),
            // Oddíl 22: potřeby navíc (nepovinné) a co o oblíbených věcech hráč už ví
            extras: extrasOf(state, c, today), favs: favsKnown(c),
            // Oddíl 23: schopnosti (vlastnosti, talent, obory, věty, znamení, číslo, role)
            skills: skillsView(state, id, today)
        };
    };
    // Řádek na Dnes: hnízdo a k němu tvor ve Vánočním krmítku (krmitko: jeho přehled, nebo null)
    const homeView = (state, today, playDays) => {
        if (offerDue(state, today, playDays)) return { kind: 'offer' };
        if (!started(state)) return null;
        const id = nestId(state);
        const kid = krmitkoId(state);
        const krmitko = kid ? creatureView(state, kid, today) : null;
        // Oddíl 25: všechna postavená hnízda a krmítko (s tvorem, nebo prázdná hnízda) v pořadí míst; others = tvorové v lípě a ve skále
        const homes = HOMES.filter(place => (place === 'krmitko' ? Boolean(kid) : siteBuilt(state, place))).map(place => {
            const hid = homeId(state, place);
            return { place, id: hid, view: hid ? creatureView(state, hid, today) : null };
        });
        const others = homes.filter(h => SITES.includes(h.place) && h.view);
        const extra = { homes, others, empty: homes.filter(h => h.place !== 'krmitko' && !h.view).map(h => h.place) };
        if (!id) return { kind: 'empty', stored: stored(state).length + waiting(state).length, forest: forest(state).length, krmitko, sit: activeSit(state, today), ...extra };
        const view = creatureView(state, id, today);
        return { kind: 'nest', view, sit: activeSit(state, today), krmitko, ...extra };
    };
    // Vánoční krmítko je vidět (cedulka v Hnízdě, přejetí prstem, tečky, řádek na Dnes), jen když v něm je tvor nebo vejce. Hýlek
    // v Sovím lese se vrací tlačítkem Do krmítka v lese, Vánoční vejce ze skladu přes sklad. Ozdoby (sníh, světýlka) jen o Vánocích (1. 12.–6. 1.).
    const krmitkoShown = (state) => Object.values(state.c).some(c => placeOf(c) === 'krmitko' && c.w === 'krmitko');
    const isChristmas = (day) => { const season = seasonOf(day); return Boolean(season) && season.id === 'vanoce'; };
    // Obrázky: tělo sovy podle druhu, fáze a výrazu; vejce podle tvaru (barvu doplní třída nest-ui.js)
    // Místo druhu jde dát i vzhled druh~barva (lookOf): dospělý (fáze 5) v barvě má obrázky v icons/hnizdo/barvy (scripts/hnizdo-barvy.py),
    // mládě až dospívající (fáze 2–4) jen nádech běžné či vzácné barvy; jinde (a u barvy bez obrázku) původní obrázek
    const colorPath = (look, phase) => {
        const { sp: own, col } = parseLook(look);
        const sp = artSp(own);
        const p = Math.max(1, Math.min(5, phase));
        // Nádech mladších (oddíl 26): fáze 2–4 mají obrázky běžných a vzácných barev (vzácné slaběji), třpytivá a vzory jen dospělý
        const ok = col && col !== 'puvodni' && colorsFor(sp).includes(col) && (p === 5 || (p >= 2 && p <= 4 && ['bezne', 'vzacne', 'forma'].includes(COLORS[col].tier)));
        return { sp, p, col: ok ? col : '' };
    };
    // Druh, jehož obrázky se kreslí: tvor, který ještě nemá vlastní obrázky, může dostat zástupné (SPECIES[…].stand: druh), vejce stejně
    // (SUPER_EGGS[…].stand: jiné vejce); tak hrála Novoroční želvička před dodáním obrázků. Teď žádný druh ani vejce stand nemá.
    const artSp = (sp) => (SPECIES[sp] && SPECIES[sp].stand) || sp;
    const artEgg = (shape) => (EGG_SHAPES[shape] && EGG_SHAPES[shape].stand) || shape;
    const owlArt = (look, phase, expr = 'base') => {
        const { sp, p, col } = colorPath(look, phase);
        const tail = `${expr && expr !== 'base' ? `-${expr}` : ''}`;
        return col ? `${ART}/barvy/hnizdo-${sp}-${p}${tail}-${col}.webp` : `${ART}/hnizdo-${sp}-${p}${tail}.webp`;
    };
    // Snímek protřepání křídel (vrstva jen s křídly a vlastní maska scény, scripts/hnizdo-art.py): od fáze mládě; holátko má jen chmýří ('')
    // Posun tvora ve scéně dolů v procentech boxu (0 = nohy na spodku obrázku); nest-ui.js třída hn-sink-<n>
    const sinkOf = (look, phase) => { const sp = parseLook(look).sp; return Math.round(((SPECIES[sp] && SPECIES[sp].sink) || [])[Math.max(0, Math.min(5, phase))] * 100 || 0); };
    // Prskavka v tlapce (docs/SOVICKA.md oddíl 21): hrot v obrázku dospělého tvora (x, y v podílu 0–1). Statické jiskry jsou z obrázků
    // odstraněné (scripts/hnizdo-art.py SPARKLERS, zbyla tyčinka a malá záře), jiskřičky animuje nest-album.js sparkler (src/input.css
    // .hn-prsk-<druh> má stejnou polohu, hlídá tests/nest.test.js) a fotka z foťáku je nakreslí staticky (nest-photo.js).
    const SPARKLER = { zelvicka: [0.82, 0.466] };
    const sparklerOf = (look, phase) => { const sp = parseLook(look).sp; return phase >= 5 && has(SPARKLER, sp) ? SPARKLER[sp] : null; };
    const wingArt = (look, phase) => {
        const { sp, p, col } = colorPath(look, phase);
        if (phase < 2 || (SPECIES[sp] && SPECIES[sp].wings === false)) return '';
        return col ? `${ART}/barvy/hnizdo-${sp}-${p}-kridla-${col}.webp` : `${ART}/hnizdo-${sp}-${p}-kridla.webp`;
    };
    // Maska scény k obrázku tvora (i přebarvenému: tvar je stejný, maska se bere z původního obrázku) a k vejci či skořápce
    const maskArt = (src) => String(src).replace(/\/barvy\/(hnizdo-[a-z]+-[1-5](?:-kridla)?)(?:-(?:zavrene|stastne|smutne|velke|mrk))?-[a-z]+\.webp$/, '/$1.webp').replace(/\.webp$/, '-scena.webp');
    // Skořápky při líhnutí: super vzácné vejce má vlastní (z jeho obrázku, scripts/hnizdo-art.py), ostatní obecné přebarvené
    const shellArt = (eg, part) => (isSuperEgg(eg) ? `${ART}/skorapka-${artEgg(eg.s)}-${part}.webp` : `${ART}/skorapka-${part}.webp`);
    const eggArt = (shape) => `${ART}/vejce-${artEgg(shape)}.webp`;
    // Pozadí scény podle místa a denní doby: hnízdo v dubu, nebo Vánoční krmítko
    // (oddíl 25: lípa u potoka lipa-*, skalní výklenek skala-*)
    const sceneArt = (place, tod) => `${ART}/${place === 'krmitko' ? 'krmitko' : SITES.includes(place) ? place : 'hnizdo'}-${tod}.webp`;

    return {
        KEY, VERSION, ART, SPECIES, SPECIES_IDS, PHASES, GROW, growOf, SCALES, EXPRESSIONS, NEEDS, OWL_NEEDS, FREE_NEEDS, REPEAT_NEEDS, SLEEP_ITEMS, SLEEP_START, WARM_ITEM, WARM_START, ILLS, ITEMS, ITEM_IDS, RENAMED_ITEMS, PERSONALITIES, PERSONALITY_FROM,
        EGG_SHAPES, EGG_COLORS, EGG_TIERS, EGG_PRICE, STORE_MAX, STORE_DAYS, SIT_FREE, SIT_DAYS, COMMON_CAP, BETTER_CHANCE, PITY_DAYS, SICK_AFTER, END_AFTER, PARASITE_FROM, DIRTY_AFTER, PARASITE_AFTER, MESS_LEVELS, dirtDays, messInfo,
        OFFER_AFTER_DAYS, OFFER_MAX, OFFER_GAP, NAMES, GAMES, SURPRISE_SUPER, SURPRISE_RARE, VYZVA_MAX, VYZVA_FEATHERS, PERCHES, MARKET_ITEMS, inSeason, marketItems, CHEST_DECO,
        dayNum, dayKey, addDays, hash, rand, emptyState, parse, forAccount, isEmpty, effDays, addEff, inSit, activeSit,
        growth, phaseOf, phaseInfo, scaleOf, hatchReady, isAdult, eggInNest, waiting, sendToForest, bringHome, canBringHome, release, RELEASE_FEATHERS, tournamentReward, chestReward, CHEST_EGG, forestSlots, forestPages, movePerch, MAX_PERCH, TOURNAMENT_EGG, devEmpty, devToForest, devFromForest, devTake, needsOf, needView, checklist, sickList, neglect, lastCare, personality, isMasc, mood, warning, nestId, stored, forest, memories,
        balance, commonCount, settle, care, cure, boost, hatch, rename, pet, reward, offerDue, acceptOffer, declineOffer,
        sitInfo, startSit, endSit, marketEggs, buyItem, buyEgg, moveToNest, sellPrice, canSell, sell, giftReady, claimGift,
        merge, creatureView, homeView, owlArt, eggArt, itemArt, wingArt, sinkOf, SPARKLER, sparklerOf, cleanName, started, PET_DECAY, PET_GRUMPY, PET_REACTIONS, PET_CALLS, petCall, petCombo, petReaction,
        DEV_NEGLECT, DEV_BACKUP_KEY, devBackup, devRestore, devEgg, speciesFor, devPhase, devSpecies, devSick, devNeed, devNeglect, devDay, devGrow, devColor, devCard, devPolish, devPose, devGive,
        CREATURE_PHASES, BIRD_PHASES, phaseNames, isSuperSp, isBirdSp, isCreatureSp, isReadySp, READY_IDS, SUPER_EGGS, SUPER_SHAPES, isSuperEgg, superPick, LEGEND_CHANCE, eggName, shellArt, SUPER_FROM_RARE, SUPER_DAILY, TOURNAMENT_SUPER,
        STREAK_EGGS, STREAK_RARE, STREAK_RARE_SUPER, streakEggs, SEASON_CHANCE, SEASON_PITY, SEASONS, seasonOf, easter,
        MIDNIGHT_EGG, midnightKey, midnightDone, midnightReward,
        // Oddíl 32: balíček karet
        PACK_SIZE, PACK_ODDS, PACK_KINDS, PACK_MIN, CHEST_PACK, packCards, packTier, packPool, pendingPacks, packReward, packView, openPack, packId, hasPack, fromPack, SB_KEY, SB_MAX, sbForm, packCollection, cleanCollection, mergeCollection, fillCollection, collectionList, sbCardData,
        HOMES, homeOf, placeOf, homeId, krmitkoId, inHome, deliverEgg, eggsInHomes, krmitkoShown, isChristmas, eggHint, sceneArt,
        // Oddíl 25: další hnízda ze stavby
        SITES, NESTS, SITE_INFO, MATERIALS, STAGES, STAGE_COUNT, MAT_DAY_CAP, MAT_ODDS, kindOf, stagesDone, siteBuilt, builtNests, buildSite, building, freeHome,
        homeFor, matsOn, matsToday, addMats, careMats, buildInfo, buildStage, devBuild, devUnbuild, stageNeed, MAT_SOURCE_CAP,
        COLORS, COLOR_IDS, COLOR_TIERS, COLOR_CHANCE, COMMON_COLORS, EGG_LEAN, TREAT_IDS, TREAT_PHASES, TREAT_CHANCE, TREAT_PULL, TREAT_HALF, EGG_PULL,
        hasColors, isOwlSp, isPaintSp, PAINT_CHANCE, PAINT_NATURAL, PAINT_REAL, PAINT_TREAT_FACT, PAINT_TREAT_FACTS, OWL_IDS, OWL_FORMS, OWL_MOON, OWL_TONE, OWL_PULL, OWL_TREAT_FACT, FORM_FACTS, formFact, formsOf, treatWorks, treatsFor, treatNote, treatFact, artSp, artEgg, colorReady, colorsFor, eggTone, colorWeights, leanOf, colorChances, rollColor, colorOf, lookOf, parseLook, colorInfo, fateOf, noteFates, omenOf, growStep, markGrown, album, albumKeys, maskArt,
        // Oddíl 22: oblíbené věci, potřeby navíc, učení a výzdoba
        EXTRA_NEEDS, FAV_NEEDS, FAV_BONUS, FAVS, favOf, likesOf, favsKnown, fitsSpecies, onlyText, SPECIES_ITEMS, SPECIES_ITEM_CHANCE, isWinter, winterNeed, winterJoke, WINTER_ITEMS,
        WATER, waterOf, extrasOf, careExtra, learn, learnedFacts, cleanFact, LEARN_BANK, LEARN_KEEP, learnQuestion, DECO_SLOTS, DECO_IDS, decorOf, placeDeco,
        // Oddíl 23: schopnosti
        TRAITS, TRAIT_INFO, POUTO_EVERY, POUTO_CARE, sparkLetters, poutoDay, SPARK_COST, TRAIT_MAX, TRAITS_CAP, PERS_TRAIT, ACT_POINTS, ACT_KEEP, sparkTrait, actScores, sparkCounts, traitsOf, traitsFrom, todaySpark,
        TOPIC_NAMES, TOPIC_IDS, OBOR_LEVELS, SLOT3_DROPS, oboryOf, slotsOf, oborLevel, dropsTotal, nextObor, LEARN_DROP_CHANCE,
        partnerId, guardianId, setHelper, validHelper, HINT_PLACES, HINT_LIMITS, hintAllowed, hintInfo, useHint,
        TALENTS, TALENT_EVERY, talentOf, talentStars, lastTalent, SIGNS, SIGN_IDS, signOf, signFor, isFullMoon, fullMoonAt, fullMoonNear, pragueDayOf, isHolidayDay,
        hatchOrder, ordinalOf, SERIAL_ABC, SERIAL_RE, SPECIES_CODE, serialOf, CARD_ID, setProfile, splitSparks, note, sentenceOf, skillsView, LATIN, cardData, traitBias,
        Cards, cardClass, cardView, seeCards, wearCard, polishCard, polishExtra, cardAlbum, settleCards,
        cleanLux, mergeLux, luxAlbum, luxTargets, useLux, tellLux, luxUnseen, seeLux,
        EGG_TINTS, EGG_CARD_TIERS, PHASE_KINDS, eggCardClass, extraChances, phaseCardInfo, savePhaseCard, autoPhaseCard, AUTO_PHASE_FROM, extraUnseen, seeExtra, extraView, devExtraCard,
        // Oddíl 26: úroveň moudrosti dospělých v lese
        WISDOM_XP, WISDOM_MAX, WISDOM_REWARDS, WISDOM_GIFT, wisdomLevel, wisdomOf, wisdomReady, wisdomGiftChance, learnWisdom,
        // Oddíl 33: výměny mezi hráči (za vypínačem TRADE_ON)
        TRADE_ON, GIFT_DAY_MAX, GIFT_REGIFT_DAYS, GIFT_EXPIRE_DAYS, giftKind, giftSpecial, giftsToday, canGift, giftKey, prepareGift, giftOut, giftCreature, giftView, giftIn, giftBack, reconcileGifts,
        TRADE_DAY_MAX, TRADE_EXPIRE_DAYS, TRADE_OPEN_MAX, tradesToday, canTrade, tradeKey, prepareTrade, tradeOut, tradeIn, tradeBack, reconcileTrades, tradeable,
        CARD_TRADE_DAY_MAX, CARD_TRADE_OPEN_MAX, CARD_REGIFT_DAYS, CARD_REF, sbInTrade, sbOnMarket, styleInTrade, styleOnMarket, parseRef, cardRefView, tradeCardSpecial, cardTradesToday, tradeCardCheck, canCardTrade,
        tradeCardKey, prepareCardTrade, tradeCardOut, cardBack, cardPayload, cardTradeView, cardIn, reconcileCardTrades, cardTradeable,
        SELL_RATE, SELL_VALUE, MAT_SELL, SELL_MAX, itemSellPrice, decoPlaced, sellList, sellItem, stockOf, settleStock,
        // Oddíl 34: burza (za stejným vypínačem; prodej hře je zrušený, vzpomínky „Prodáno“ a odměny prodat|<id> zůstávají)
        MARKET_DAY_MAX, MARKET_OPEN_MAX, MARKET_BUY_DAY_MAX, MARKET_EXPIRE_DAYS, MARKET_F_MAX, MARKET_F_STEP, MARKET_KINDS_MAX, MARKET_GOODS, MARKET_GOOD_IDS, MARKET_CLASSES,
        marketClass, cleanPrice, marketAfford, marketOpen, marketsToday, marketBuysToday, canMarket, marketKey, prepareMarket, marketOut, marketSold, marketBack, marketBuy, reconcileMarket, marketView,
        // Oddíl 34, verze 2: každý tvor, karty, dražby, blokované příhozy, historie
        MARKET_F_STEPS, MARKET_N_MAX, MARKET_KINDS, AUCTION_DAYS, AUCTION_START_MIN, AUCTION_STEP_MIN, AUCTION_STEP_PCT, AUCTION_SNIPE_MIN, AUCTION_EXTEND_H,
        marketKind, cleanMode, auctionStep, minBid, cardEscrow, sbHidden, marketLimits, cardSpecial, cleanCardSrc, marketCardList, canMarketCard, cardKey, cardInfo,
        prepareCardMarket, cardOut, cardMark, cardFromPayload, cleanSbb, mergeSbb, cleanHolds, holdsOf, heldFeathers, setHolds, bidHold, canHouse, houseReason, canBuy, canBid,
        marketHistoryLocal, arrive, marketable,
        // Oddíl 35: pořadí karet v albu a vlastní alba
        ALBUM_CARD_KEY, ALBUM_MAX, ALBUM_CARDS, ALBUM_NAME_MAX, ALBUM_COLORS, ALBUM_COLOR_IDS, ALBUM_BUILTIN_COLOR, cleanAlbumName, cleanAlbums, mergeAlbums, customAlbums, isCustomAlbum,
        albumCardKey, albumKeyLive, arrange, albumOrder, albumsWith, setAlbumOrder, autoAlbumOrder, createAlbum, editAlbum, deleteAlbum, albumCard
    };
});
