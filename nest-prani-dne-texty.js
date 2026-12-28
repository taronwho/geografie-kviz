// Hnízdo: texty Přání dne (logika v nest-prani-dne.js, docs/sovicka/137-prani-dne.md). Jen texty a jejich skládání, bez DOMu.
// Zápis v textech:
// - {Potkala|Potkal} = tvar podle pohlaví tvora (vlevo samička, vpravo sameček),
// - [c4], [c6], [c7] = název předmětu ve 4., 6. a 7. pádě i s předložkou (TVARY),
// - [v] [r] [o] = co se s hračkou dělá: sloveso, zvratné „si“ nebo „se“ a zbytek (hrát, si, s papírovým drakem).
// Pravidla (hlídá tests/nest-prani-dne.test.js): hráč nemá v textech rod (ani „šli jsme“), nic nekončí třemi tečkami, texty nejmenují
// žádného tvora ze hry (hráč ho ještě nemusel objevit), přání se vejde do bubliny (PRANI_MAX).
// Kdo dýchá pod vodou (nest-skupiny.js isWaterSp), má výlet pod hladinou místo procházky: PRANI_VODA, DIKY_VODA, zážitky s kde: 'voda'
// a hračky bez pole sucho.
// Nové jídlo nebo hračka = řádek v TVARY. Id procházek a pohádek se ukládají u hráče (state.pdt), proto se nemění ani nepoužívají znovu.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPraniDneTexty = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const PRANI_MAX = 60;
    const PROCHAZKA_MAX = 160;
    const POHADKA_MAX = 380;

    // Tvary předmětů: c4 (dostat koho co), c6 (zdálo se mi o kom o čem), c7 (s kým s čím); hra = co se s hračkou dělá, když nejde
    // jen „hrát si s“. Jídlo má všechny tři pády, hračka c4 a c7. sucho = hračka do vody nepatří, tvor pod vodou si ji nepřeje
    const TVARY = {
        // Jídlo
        brouci: { c4: 'misku s brouky', c6: 'o misce s brouky', c7: 's miskou brouků' },
        zizalky: { c4: 'žížalky', c6: 'o žížalkách', c7: 'se žížalkami' },
        'mysi-susenka': { c4: 'myší sušenku', c6: 'o myší sušence', c7: 's myší sušenkou' },
        rybicka: { c4: 'rybičku', c6: 'o rybičce', c7: 's rybičkou' },
        seminka: { c4: 'semínka', c6: 'o semínkách', c7: 'se semínky' },
        olejnicka: { c4: 'olejničku', c6: 'o olejničce', c7: 's olejničkou' },
        papricka: { c4: 'pálivou papričku', c6: 'o pálivé papričce', c7: 's pálivou papričkou' },
        datle: { c4: 'datle', c6: 'o datlích', c7: 's datlemi' },
        maso: { c4: 'masíčko', c6: 'o masíčku', c7: 's masíčkem' },
        pampeliska: { c4: 'pampelišku', c6: 'o pampelišce', c7: 's pampeliškou' },
        // Jídlo, které teprve přibude (oddíl 135.3)
        losos: { c4: 'lososa', c6: 'o lososovi', c7: 's lososem' },
        sardinky: { c4: 'sardinky', c6: 'o sardinkách', c7: 'se sardinkami' },
        'krabi-klepeto': { c4: 'krabí klepeto', c6: 'o krabím klepetu', c7: 's krabím klepetem' },
        'susene-maso': { c4: 'sušené maso', c6: 'o sušeném mase', c7: 'se sušeným masem' },
        larvy: { c4: 'larvy', c6: 'o larvách', c7: 's larvami' },
        kobylky: { c4: 'kobylky', c6: 'o kobylkách', c7: 's kobylkami' },
        houby: { c4: 'houby', c6: 'o houbách', c7: 's houbami' },
        repa: { c4: 'řepu', c6: 'o řepě', c7: 's řepou' },
        hrozny: { c4: 'hrozny', c6: 'o hroznech', c7: 's hrozny' },
        jahody: { c4: 'jahody', c6: 'o jahodách', c7: 's jahodami' },
        'orechovy-kolac': { c4: 'ořechový koláč', c6: 'o ořechovém koláči', c7: 's ořechovým koláčem' },
        'plastev-medu': { c4: 'plástev medu', c6: 'o plástvi medu', c7: 's pláství medu' },
        // Hračky
        klubicko: { c4: 'klubíčko', c7: 's klubíčkem' },
        'pericko-na-proutku': { c4: 'peříčko na proutku', c7: 's peříčkem na proutku' },
        zvonecek: { c4: 'zvoneček', c7: 'se zvonečkem', hra: ['cinkat', '', 'zvonečkem'] },
        siska: { c4: 'šišku', c7: 'se šiškou' },
        zrcatko: { c4: 'zrcátko', c7: 'se zrcátkem', hra: ['dívat', 'se', 'do zrcátka'] },
        bubliny: { c4: 'bubliny', c7: 's bublinami', hra: ['chytat', '', 'bubliny'] },
        'micek-z-peri': { c4: 'míček z peří', c7: 's míčkem z peří' },
        // Hračky, které teprve přibudou (oddíl 135.3)
        houpacka: { c4: 'houpačku', c7: 's houpačkou', hra: ['houpat', 'se', 'na houpačce'], sucho: true },
        tunel: { c4: 'tunel', c7: 's tunelem', hra: ['prolézat', '', 'tunelem'] },
        'papirovy-drak': { c4: 'papírového draka', c7: 's papírovým drakem', sucho: true },
        'schovany-poklad': { c4: 'schovaný poklad', c7: 'se schovaným pokladem', hra: ['hledat', '', 'schovaný poklad'] },
        'duhovy-hranol': { c4: 'duhový hranol', c7: 's duhovým hranolem', hra: ['chytat', '', 'duhu z hranolu'] },
        'pohadkova-knizka': { c4: 'pohádkovou knížku', c7: 's pohádkovou knížkou', hra: ['prohlížet', 'si', 'pohádkovou knížku'], sucho: true },
        bubinek: { c4: 'bubínek', c7: 's bubínkem', hra: ['bubnovat', '', 'na bubínek'] },
        loutka: { c4: 'loutku', c7: 's loutkou' },
        'dreveny-stit': { c4: 'dřevěný štít', c7: 's dřevěným štítem' },
        'stan-z-vetvi': { c4: 'stan z větví', c7: 'se stanem z větví', hra: ['schovávat', 'se', 've stanu z větví'] },
        'doktorsky-kufrik': { c4: 'doktorský kufřík', c7: 's doktorským kufříkem' },
        'plysovy-medvidek': { c4: 'plyšového medvídka', c7: 's plyšovým medvídkem', hra: ['mazlit', 'se', 's plyšovým medvídkem'] }
    };

    // Co tvor řekne v bublině
    const PRANI = {
        jidlo: [
            'Dnes mám chuť na [c4].',
            'Dáš mi dnes [c4]?',
            'V noci se mi zdálo [c6]. Mňam!',
            'Od rána myslím na [c4].',
            'Nejradši bych dnes {měla|měl} [c4].',
            '{Dala|Dal} bych si [c4], prosím.',
            'Den [c7] je hned hezčí.',
            'Co takhle dnes [c4]?'
        ],
        hracka: [
            'Dnes bych [r] {chtěla|chtěl} [v] [o].',
            'Půjdeme [r] dnes [v] [o]?',
            'Mám chuť [v] [r] [o].',
            'Nachystáš mi dnes [c4]?',
            'Nejvíc se dnes těším na [c4].',
            'V hlavě mám dnes jen [c4].',
            'Dnešek je jako stvořený na [c4].'
        ],
        prochazka: [
            'Vezmeš mě dnes na procházku?',
            '{Ráda|Rád} bych se dnes {podívala|podíval} ven.',
            'Co asi dnes najdeme venku?',
            'Dnes mě to táhne ven. Půjdeš se mnou?',
            'Projdeme se dnes kousek?',
            'Venku se něco děje. Půjdeme to prozkoumat?',
            'Stačí mi jen jedno kolečko kolem domu.',
            'Kudy půjdeme dnes? Nechám to na tobě.'
        ],
        pohadka: [
            'Povíš mi dnes pohádku na dobrou noc?',
            'Dnes bych {chtěla|chtěl} usnout s pohádkou.',
            'Mám chuť na pohádku. Třeba úplně malou.',
            'Přečteš mi dnes něco před spaním?',
            'Znáš nějakou pohádku, kterou ještě neznám?',
            'Dnes se mi bude dobře poslouchat.',
            'Večer si lehnu brzy. Bude pohádka?',
            'Pohádku, prosím. Usnu až po konci, slibuju.'
        ],
        mazleni: [
            'Pomazlíš se dnes se mnou?',
            'Dnes mám náladu na mazlení.',
            'Potřebuju dnes pořádně pohladit.',
            'Chvilka mazlení a budu {šťastná|šťastný}.',
            'Máš volnou ruku? Moje hlava by se pod ni vešla.',
            'Dnes stačí málo. Podrbat a chvíli zůstat.',
            'Kdo mě dnes pohladí? Hlásíš se?'
        ],
        fotka: [
            'Dnes mi to sluší. Vyfotíš mě?',
            'Úsměv mám připravený. Uděláš mi fotku?',
            '{Chtěla|Chtěl} bych dnes mít hezkou fotku.',
            'Budu dnes chvíli stát hezky. Vyfotíš mě?',
            'Tahle chvíle by chtěla fotku.',
            'Dnes mi drží všechno, jak má. Rychle, foť!'
        ]
    };
    // Kdo dýchá pod vodou: místo procházky výlet pod hladinou, ostatní věty jsou stejné
    const PRANI_VODA = {
        prochazka: [
            'Vezmeš mě dnes na výlet pod hladinou?',
            '{Ráda|Rád} bych se dnes kousek {proplavala|proplaval}.',
            'Co asi dnes najdeme u dna?',
            'Dnes mě to táhne dál než obvykle. Vyrazíme spolu?',
            'Proplaveme se dnes kousek?',
            'Pod hladinou se něco děje. Půjdeme to prozkoumat?',
            'Stačí mi jen jedno malé kolečko ve vodě.',
            'Kam poplaveme dnes? Nechám to na tobě.'
        ]
    };
    const DIKY_VODA = {
        prochazka: ['Pod hladinou bylo krásně. Děkuju!', 'Tolik věcí za jeden výlet!', 'Tuhle cestu si budu pamatovat.']
    };
    // Poděkování za splněné přání: pro všechny druhy a zvlášť podle druhu
    const DIKY = {
        vse: [
            'Děkuju! Přesně tohle jsem si {přála|přál}.',
            'To mi udělalo velkou radost!',
            'Dnes je moc hezký den. Děkuju!',
            'Tohle si budu pamatovat.'
        ],
        jidlo: ['Mňam! Přesně na tohle jsem {měla|měl} chuť.', 'Ani drobek nezbyl. Děkuju!', 'Tak dobrou svačinu jsem dlouho {neměla|neměl}.'],
        hracka: ['To byla ale hra! Děkuju!', 'Ještě teď se směju.', 'Tohle mě baví ze všeho nejvíc.'],
        prochazka: ['Venku bylo krásně. Děkuju!', 'Tolik věcí za jednu procházku!', 'Tuhle cestu si budu pamatovat.'],
        pohadka: ['Ta se mi líbila. Dobrou noc!', 'Teď se mi bude něco hezkého zdát.', 'Děkuju. Už se mi zavírají oči.'],
        mazleni: ['Takhle je mi nejlíp.', 'Ještě chvilku. Tak, a je to.', 'Je mi jako v peřince.'],
        fotka: ['Ukaž! To jsem {celá|celý} já.', 'Tahle fotka patří na zeď.', 'Vyšel mi i úsměv. Děkuju!']
    };
    // Dnes už splnit nejde (snědlo se něco jiného, tvor právě dospěl): vlídně, bez výčitky
    const ZITRA = ['Dnes už nic nepotřebuju. Zítra si zase něco vymyslím.', 'Nevadí, dnes to bylo hezké i tak. Zítra mám jiný nápad.'];
    const CHYBI = 'Tahle věc teď doma není. Nic se neděje, zítra přijde jiné přání.';

    // Procházky: t = zážitek s jedním skutečným údajem o přírodě u nás, m = měsíce (chybí = po celý rok), ne = druhy, na které nesedí
    // (zatím žádný). kde: 'voda' = jen pro toho, kdo dýchá pod vodou, 'vse' = pro všechny, chybí = na souši
    const JARO_LETO = [4, 5, 6, 7, 8, 9];
    const ZIMA = [12, 1, 2];
    const PROCHAZKY = [
        { id: 'jezek', m: [4, 5, 6, 7, 8, 9, 10], t: 'Pod keřem funěl ježek. Na zádech má několik tisíc bodlin a každá je vlastně přeměněný chlup.' },
        { id: 'krtina', t: 'Na louce přibyla čerstvá krtina. Krtek má srst, která leží na obě strany, takže chodbou proběhne i pozpátku.' },
        { id: 'veverka-zasoby', m: [9, 10, 11], t: 'Veverka si zahrabávala oříšek. Všechny skrýše už nenajde a z některých oříšků vyrostou nové keře.' },
        { id: 'veverka-ocas', t: 'Nad cestou skákala veverka z větve na větev. Huňatým ocasem při tom drží rovnováhu.' },
        { id: 'netopyr', m: [5, 6, 7, 8, 9], t: 'Za šera kolem proletěl netopýr. Ve tmě se neztratí, cestu pozná podle ozvěny vlastního hlasu.' },
        { id: 'mravenec', m: JARO_LETO, t: 'Mravenec táhl kus stébla, který byl větší než on. Unese mnohem víc, než kolik sám váží.' },
        { id: 'borova-siska', t: '{Našla|Našel} jsem borovou šišku. Za sucha se otevře a za vlhka zase zavře, takže pozná počasí.' },
        { id: 'parez', t: 'Na kraji lesa stál pařez. Když se spočítají kroužky ve dřevě, vyjde, kolik let strom rostl.' },
        { id: 'lisejnik', t: 'Na kůře rostl šedozelený lišejník. Je to houba, která žije společně s řasou nebo sinicí.' },
        { id: 'mech', t: 'Mech byl měkký jako peřina. Pravé kořeny nemá, vodu pije rovnou lístky.' },
        { id: 'ropucha', m: JARO_LETO, t: 'Pod prknem seděla ropucha. Bradavice z ní nikdo nedostane, to je jen stará pověra.' },
        { id: 'briza', t: 'Kmen břízy svítil už z dálky. Bílá kůra odráží slunce, a tak se strom v zimě tolik nepřehřívá.' },
        { id: 'kopriva', m: JARO_LETO, t: 'Kopřivě jsem se radši {vyhnula|vyhnul}. Má duté chloupky, které se po dotyku ulomí jako sklo a pálí.' },
        { id: 'pampeliska', m: [5, 6], t: 'Přes louku letělo chmýří z pampelišek. Každé semínko visí pod vlastním padáčkem.' },
        { id: 'babi-leto', m: [9, 10], t: 'Vzduchem pluly stříbrné nitky. To cestují malí pavoučci, každý si upřede vlákno a nese ho vítr.' },
        { id: 'vlocka', m: ZIMA, t: 'Zblízka jsem si {prohlédla|prohlédl} sněhovou vločku. Měla šest cípů, protože tak se voda skládá do ledu.' },
        { id: 'stopy-zajice', m: ZIMA, t: 'Ve sněhu vedly stopy zajíce. Velké zadní nohy se otisknou vpředu a malé přední až za nimi.' },
        { id: 'zamrzly-rybnik', kde: 'vse', m: ZIMA, t: 'Rybník zamrzl jen nahoře. Led je lehčí než voda, a tak plave a ryby pod ním zimu v klidu přečkají.' },
        { id: 'ticho-snehu', m: ZIMA, t: 'Napadl sníh a všechno ztichlo. Čerstvý sníh je plný vzduchu a pohlcuje zvuky.' },
        { id: 'snezenka', m: [2, 3], t: 'Kvetla první sněženka. Sílu si na to od loňska šetřila v cibulce pod zemí.' },
        { id: 'liska-kere', m: [2, 3], t: 'Líska kvetla dřív, než měla listy. Včely k tomu nepotřebuje, pyl jí roznese vítr.' },
        { id: 'skrivan', m: [3, 4, 5, 6], t: 'Vysoko nad polem zpíval skřivan. Umí zpívat přímo za letu a vydrží to i několik minut.' },
        { id: 'kukacka', m: [5, 6], t: 'Z lesa se ozvala kukačka. Vejce klade do cizích hnízd a mláďata jí vychovají jiní ptáci.' },
        { id: 'cmelak', m: [3, 4, 5, 6, 7, 8, 9], t: 'Kolem zabručel čmelák. Létá i za chladna, protože se před startem zahřeje chvěním svalů.' },
        { id: 'vceli-tanec', m: [4, 5, 6, 7, 8], t: 'Včely nosily nektar do úlu. Kde kvetou ty nejlepší květy, řeknou ostatním tancem.' },
        { id: 'zlutasek', m: [3, 4], t: 'Kolem proletěl žluťásek. Celou zimu přečkal jako dospělý motýl, schovaný mezi listy.' },
        { id: 'motyl', m: [5, 6, 7, 8], t: 'Na květ usedl motýl. Chuť pozná i nohama, takže hned ví, na co si sedl.' },
        { id: 'cvrcek', m: [5, 6, 7], t: 'V trávě vrzal cvrček. Na křídla hraje jen sameček, samička poslouchá.' },
        { id: 'bourka', m: [5, 6, 7, 8], t: 'V dálce se zablesklo a hrom přišel za tři vteřiny. Bouřka tedy byla asi kilometr daleko.' },
        { id: 'duha', m: JARO_LETO, t: 'Po dešti vyšla duha. Vždycky stojí na opačné straně oblohy, než svítí slunce.' },
        { id: 'rosa', m: [4, 5, 6, 7, 8, 9, 10], t: 'Ráno byla tráva plná rosy. Z nebe nepadá, vzniká až na stéblech, když v noci vychladnou.' },
        { id: 'mlha', m: [9, 10, 11, 12, 1, 2], t: 'V mlze nebylo vidět ani na druhý strom. Mlha je vlastně mrak, který leží na zemi.' },
        { id: 'podhoubi', m: [8, 9, 10], t: 'V lese rostla houba. Většina z ní je schovaná v zemi, je to síť jemných vláken jménem podhoubí.' },
        { id: 'zalud', m: [9, 10, 11], t: '{Našla|Našel} jsem žalud. Dub, ze kterého spadl, začal mít žaludy až po desítkách let.' },
        { id: 'zloute-listi', m: [10, 11], t: 'Listí zežloutlo. Žlutá v něm byla celé léto, jen ji schovávala zelená.' },
        { id: 'javor', m: [9, 10], t: 'Z javoru padala semínka s křidélkem. Točí se jako vrtulka, a tak je vítr odnese dál od stromu.' },
        { id: 'zajic', t: 'Na mezi seděl zajíc. Noru nemá, odpočívá v mělkém důlku, kterému se říká pekáč.' },
        { id: 'srnec', m: [11, 12], t: 'Na kraji pole stál srnec bez parůžků. Na podzim mu spadnou a přes zimu rostou nové.' },
        { id: 'srnce', m: [5, 6], t: 'V trávě tiše leželo srnče. Opuštěné není, srna se k němu vrací, a tak se má nechat v klidu ležet.' },
        { id: 'vydra', t: 'U potoka byly stopy vydry. Mezi prsty má plovací blány a nozdry umí pod vodou zavřít.' },
        { id: 'bobr', kde: 'vse', t: 'U řeky ležel strom, který pokácel bobr. Přední zuby má oranžové, protože je v nich železo.' },
        { id: 'liska-snih', m: ZIMA, t: 'Liška stála ve sněhu a nakláněla hlavu. Slyší pod ním i myšku, kterou vůbec nevidí.' },
        { id: 'jezevec', t: 'Cesta vedla kolem jezevčí nory. Jezevci nory dědí a v jedné můžou bydlet celé generace.' },
        { id: 'kapradina', m: [6, 7, 8, 9], t: 'Kapradina měla na rubu listů hnědé tečky. Jsou v nich výtrusy, protože kapradina nikdy nekvete.' },
        { id: 'kaminky', kde: 'vse', t: 'V potoce ležely hladké kulaté kamínky. Obrousila je voda, jak je po dně valila jeden o druhý.' },
        { id: 'polarka', t: 'Cestou domů byla tma a svítila Polárka. Stojí skoro na místě a ostatní hvězdy se točí kolem ní.' },
        { id: 'mesic', kde: 'vse', t: 'Na cestu nám svítil Měsíc. Vlastní světlo nemá, jen odráží sluneční.' },
        { id: 'padajici-hvezda', t: 'Na nebi se mihla padající hvězda. Byl to jen kousíček z vesmíru, který vysoko ve vzduchu shořel.' },
        { id: 'ctyrlistek', m: [5, 6, 7, 8, 9], t: '{Hledala|Hledal} jsem čtyřlístek. Jetel mívá tři lístky a čtyři má jen jeden z několika tisíc.' },
        { id: 'slunecnice', m: [7, 8], t: 'U cesty kvetlo pole slunečnic. Mladé se otáčejí za sluncem, dospělé už koukají jen na východ.' },
        { id: 'sipky', m: [9, 10, 11, 12], t: 'Na keři červenaly šípky. Vitaminu C mají mnohem víc než citron.' },
        { id: 'lipa', m: [6, 7], t: 'Lípa kvetla a celá hučela včelami. Je to náš národní strom a z květů se vaří čaj.' },
        { id: 'smrk-jedle', t: 'Už poznám smrk od jedle. Smrku šišky visí dolů, jedli stojí na větvích jako svíčky.' },
        { id: 'modrin', m: [10, 11], t: 'Modřín byl celý zlatý. Z našich původních jehličnanů jen on na zimu opadá.' },
        { id: 'rorys', m: [5, 6, 7], t: 'Nad střechami pískali rorýsi. Umějí spát i za letu a na zem skoro nikdy nesedají.' },
        { id: 'jinovatka', m: ZIMA, t: 'Větve byly celé bílé, a přitom nesněžilo. Jinovatka vyroste z vlhkého vzduchu, když pořádně mrzne.' },
        { id: 'jezek-spi', m: ZIMA, t: 'Kolem hromady listí radši po špičkách. Může v ní spát ježek a ten chce mít až do jara klid.' },
        { id: 'pulci', kde: 'vse', m: [4, 5, 6], t: 'V tůni se hemžili pulci. Zpočátku dýchají žábrami jako ryby, plíce jim narostou později.' },
        { id: 'mrak', t: 'Nad námi plul bílý mrak. Vypadá jako pírko, ale voda v něm může vážit stovky tun.' },
        { id: 'ozvena', t: '{Zavolala|Zavolal} jsem na skálu a ona odpověděla. Ozvěna je zvuk, který se odrazil a vrátil.' },
        { id: 'netopyri-spi', m: [11, 12, 1, 2, 3], t: 'Ve staré štole zimovali netopýři. Drápky se jim na stropě samy zaklesnou, takže visí bez námahy.' },
        { id: 'sedmikraska', m: JARO_LETO, t: 'Sedmikráska se k večeru zavřela. Ráno se zase otevře, jako by taky chodila spát.' },
        { id: 'kapka', kde: 'vse', m: [4, 5, 6, 7, 8, 9, 10], t: 'Začalo pršet a bylo to prima. Velká dešťová kapka nemá tvar slzy, spíš housky s plochým spodkem.' },
        // Pod hladinou
        { id: 'skeble', kde: 'voda', t: 'Na dně ležela velká škeble. Za den přefiltruje i desítky litrů vody a pomáhá ji tak čistit.' },
        { id: 'chrostik', kde: 'voda', t: 'Po dně se šoural domeček z písku. Bydlí v něm larva chrostíka a zrnka slepila vlastním hedvábím.' },
        { id: 'hejno', kde: 'voda', t: 'Kolem proplulo hejno rybek a žádná nevrazila do druhé. Pohyb vody cítí čárou, kterou mají na bocích.' },
        { id: 'zvuk-ve-vode', kde: 'voda', t: 'Pod vodou bylo slyšet i to, co je daleko. Zvuk se tu šíří víc než čtyřikrát rychleji než ve vzduchu.' },
        { id: 'cervena-ve-vode', kde: 'voda', t: 'Čím hlouběji, tím míň bylo vidět červenou. Čistá voda ji pohltí jako první a modrá dosvítí nejdál.' },
        { id: 'rakosi', kde: 'voda', t: 'V rákosí bylo klidno. Rákos pomáhá čistit vodu, a tak se sází i do kořenových čistíren.' },
        { id: 'rybka-spi', kde: 'voda', t: 'U dna spala malá rybka s otevřenýma očima. Zavřít je nemůže, protože nemá víčka.' },
        { id: 'supina', kde: 'voda', t: 'Na dně se leskla rybí šupina. Kroužky na ní prozradí, kolik bylo rybě let, podobně jako u stromu.' },
        { id: 'svetly-kruh', kde: 'voda', t: 'Při pohledu vzhůru byla celá obloha v jednom světlém kruhu. Okolo něj se hladina leskla jako zrcadlo.' },
        { id: 'led-shora', kde: 'voda', m: ZIMA, t: 'Nahoře byl led, ale u dna bylo tepleji. Voda je nejtěžší asi při 4 stupních, a tak se ta teplejší drží dole.' },
        { id: 'skokan', kde: 'voda', m: ZIMA, t: 'U dna odpočíval skokan. Přes zimu mu stačí kyslík, který nasává kůží přímo z vody.' },
        { id: 'bruslarka', kde: 'voda', m: [4, 5, 6, 7, 8, 9, 10], t: 'Po hladině běhala bruslařka a ani si nenamočila břicho. Povrch vody ji unese jako napnutá blanka.' },
        { id: 'plovatka', kde: 'voda', m: [4, 5, 6, 7, 8, 9, 10], t: 'Pod hladinou lezla plovatka vzhůru nohama. Drží se zespodu povrchu vody, jako by to byl strop.' },
        { id: 'uhor', kde: 'voda', m: [4, 5, 6, 7, 8, 9, 10], t: 'Kolem se mihl úhoř. Narodil se v Sargasovém moři a do řeky připlaval přes celý oceán.' },
        { id: 'potapnik', kde: 'voda', m: [3, 4, 5, 6, 7, 8, 9, 10], t: 'Kolem plaval brouk potápník. Vzduch si nosí s sebou, bublinu má schovanou pod krovkami.' },
        { id: 'vodouch', kde: 'voda', m: [4, 5, 6, 7, 8, 9, 10], t: 'Mezi rostlinami visel stříbrný zvon. Upředl si ho pavouk vodouch, naplnil ho vzduchem a bydlí v něm.' },
        { id: 'perloocky', kde: 'voda', m: [4, 5, 6, 7, 8, 9, 10], t: 'Voda byla plná drobných perlooček. Jsou skoro průhledné, takže jim je pod lupou vidět i tlukoucí srdce.' },
        { id: 'bublinky', kde: 'voda', m: JARO_LETO, t: 'Na rostlinách pod vodou se ve slunci třpytily bublinky. Je v nich kyslík, který rostliny na světle vyrábějí.' },
        { id: 'leknin', kde: 'voda', m: [5, 6, 7, 8, 9], t: 'Nad hlavou plavaly listy leknínu. Vzduch nabírají shora a dutými stonky ho posílají až do bahna ke kořenům.' },
        { id: 'jepice', kde: 'voda', m: [5, 6, 7, 8], t: 'Nad vodou tančily jepice. Dospělé žijí jen hodiny nebo pár dnů, jejich larvy pod vodou třeba i celý rok.' },
        { id: 'rak-krunyr', kde: 'voda', m: [5, 6, 7, 8, 9], t: 'Pod kamenem se schovával rak. Jak roste, svléká starý krunýř a nový mu pak ještě několik dní tvrdne.' }
    ];

    // Pohádky před spaním: n = název, t = pohádka (3 až 5 vět). Všechny jsou původní, napsané pro Mudrlanta
    const POHADKY = [
        { id: 'ponozka', n: 'Ponožka na cestách', t: 'Na šňůře visela ponožka, která chtěla vidět moře. Jednou v noci se nechala odvát větrem až na cizí balkon. Moře tam nebylo, ale stál tam lavor s vodou a v něm plaval kolíček. Tvrdil, že je kapitán. Do rána spolu třikrát obepluli celý svět.' },
        { id: 'hodiny', n: 'Hodiny, které se styděly', t: 'Kuchyňské hodiny se styděly odbíjet dvanáctou, připadalo jim to moc dlouhé. Vždycky odbily tři a zbytek zašeptaly do skříně. Skříň si ty údery schovávala mezi hrnky. A když hodiny jednou ochraptěly, otevřela dvířka a celý týden odbíjela za ně.' },
        { id: 'mrak-bedrich', n: 'Mrak Bedřich', t: 'Mrak Bedřich neuměl pršet. Ostatní mraky mu radily, ať myslí na něco smutného, ale Bedřich si pokaždé vzpomněl na knedlíky. Rozesmál se tak, že mu slzy tekly po celém břiše. Dole konečně zapršelo a rybník se tomu smál ještě v úterý.' },
        { id: 'knoflik', n: 'Knoflík a klíčová dírka', t: 'Knoflík si spletl klíčovou dírku s knoflíkovou a proklouzl dveřmi. Za nimi byl pokoj, kde všichni spali v kabátech, protože nevěděli, jak se zapíná pyžamo. Knoflík jim to ukázal. Od té doby tam má vlastní křeslo a budí se až v poledne.' },
        { id: 'pocitani', n: 'Jak ježek počítal do usnutí', t: 'Ježek nemohl usnout, a tak začal počítat svoje bodliny. U tří set se spletl a musel začít znovu. U pěti set ho polechtala tráva a začínal zase. „Kolik jich máš?“ zeptala se k ránu myška. „Akorát do jara,“ řekl ježek a usnul.' },
        { id: 'polevka', n: 'Polévka pro vítr', t: 'Vítr měl hlad, ale každé jídlo hned odfoukl. Babička z kopce mu uvařila polévku a řekla, ať fouká pomalu, že je horká. Vítr foukal tak opatrně, že se nepohnulo ani stéblo. Pak dojedl, usnul a na kopci bylo poprvé slyšet cvrčky.' },
        { id: 'papuce', n: 'Papuč z Měsíce', t: 'Měsíc jednou v noci zakopl o komín a ztratil papuč. Spadla na zahradu a svítila tam mezi dýněmi. Dýně ji vydávaly za svou mladší sestru a učily ji kulatět. Když si pro ni Měsíc přišel, bylo mu líto je rozdělit. Chodí teď po obloze jednou nohou bos, a proto není nikdy slyšet.' },
        { id: 'rukavice', n: 'Levá rukavice', t: 'Levá rukavice ztratila na zastávce tu pravou. Smutnila skoro celé odpoledne, pak potkala hrnek bez ouška. Byl tak horký, že ho nikdo nechtěl držet. Rukavice ho vzala kolem pasu a od té doby jsou spolu, on hřeje a ona drží.' },
        { id: 'kapka-hasic', n: 'Nejmenší hasič', t: 'Kapka rosy chtěla být hasičem a jahody se jí smály. Jednou večer ale vyskočila z ohně jiskra a mířila rovnou do mechu. Kapka se rozběhla po listu, skočila a bylo po jiskře. Ráno dostala přilbu ze žaludu. Nosí ji trochu nakřivo.' },
        { id: 'stiny', n: 'Škola pro stíny', t: 'Za stodolou mají stíny školu a učí se tam být dlouhé. Nejmenší stín patřil hrášku a nešlo mu to ani za nic. Učitel poradil, ať počká na večer. Hrášek se rozkutálel proti slunci a jeho stín přešel dvůr, plot i souseda. Dostal jedničku a od souseda bonbon.' },
        { id: 'vytah', n: 'Výtah, který se bál výšek', t: 'V jednom domě bydlel výtah, který se bál výšek. Do pátého patra jezdil se zavřenýma dveřma a pískal si, aby to nebylo znát. Paní ze čtvrtého mu dovnitř pověsila obrázek sklepa. Teď se cestou nahoru dívá na brambory a je mu dobře.' },
        { id: 'lahev', n: 'Dopis v lahvi', t: 'K bobrovi připlula lahev a v ní lístek: Pošlete prosím nový konec pohádky, ten náš už známe. Bobr chvíli přemýšlel a připsal: Nakonec se všichni vykoupali. Lahev hodil zpátky do vody. Za týden přišla promočená odpověď: Výborné, právě se utíráme.' },
        { id: 'destnik', n: 'Deštník pana Aleše', t: 'Deštník pana Aleše nesnášel déšť a při první kapce se vždycky zavřel. Pan Aleš ho proto začal nosit jen za hezkého počasí. V jeho stínu seděli čtyři mravenci, jedna housenka a kus melounu. Deštník všem vyprávěl, že konečně našel práci v oboru.' },
        { id: 'lamparova-hvezda', n: 'Kdo rozsvěcí hvězdy', t: 'Hvězdy rozsvěcí lampář, který jezdí na kole a má hodně dlouhou tyč. Jednou mu spadl řetěz a zůstal stát přímo nad naší zahradou. Celé nebe čekalo potmě, svítila jen jedna hvězda, aby viděl na ruce. Od té doby ji rozsvěcí jako první.' },
        { id: 'zima-v-kapse', n: 'Zima v kapse', t: 'Kabát našel na jaře v kapse kousek zimy. Byl malý, bílý a bál se tepla. Kabát kapsu zapnul a celé léto si s ním šeptal ve skříni. V prosinci ho pustil na dvůr a ráno tam bylo sněhu po kolena.' },
        { id: 'ctvrta-zidle', n: 'Čtvrtá židle', t: 'U stolu stály tři židle a čtvrtá bydlela v komoře. Nosili ji jen k návštěvám, a tak si myslela, že je královna. Ostatní jí to nevymlouvaly. Když ji jednou zase přinesli, všichni se před ní sehnuli až k zemi. Hledali hadr na prach.' },
        { id: 'posta', n: 'Ospalá pošta', t: 'Pošťák usnul na lavičce a dopisy se rozhodly, že se doručí samy. Pohled z hor šel pěšky, účet za elektřinu se loudal a milostný dopis dvakrát zabloudil. Když se pošťák vzbudil, zbyl v brašně jediný lístek. Stálo na něm: Spěte dál, jde nám to.' },
        { id: 'studna', n: 'Myška a studna', t: 'Myška zavolala do studny: „Je tam někdo?“ Ze studny se ozvalo totéž. Myška usoudila, že tam dole také někdo někoho hledá, a spustila mu na provázku kousek sýra. Ráno byl provázek prázdný a ze studny se ozvalo spokojené krknutí. A to už ozvěna nebyla.' },
        { id: 'hrnec', n: 'Zpívající hrnec', t: 'Modrý hrnec uměl jedinou písničku a zpíval ji, jen když se v něm vařily brambory. Jednou do něj dali nudle a on zapomněl slova. Poklička mu napovídala tak horlivě, až nadskakovala. Celý dům pak měl k večeři nudle s refrénem.' },
        { id: 'sedmy-schod', n: 'Sedmý schod', t: 'Na starých schodech vrzal jen ten sedmý a ostatní mu radily, ať mlčí. Jednou v noci šel dolů kluk pro vodu, všude byla tma a on se ztratil v počítání. „Vrz,“ řekl sedmý schod. „Aha, ještě šest,“ řekl kluk a šel dál najisto.' },
        { id: 'snehulak', n: 'Sněhulák na dovolené', t: 'Sněhulák si koupil lístek k moři. Průvodčí mu přinesl větrák, kbelík a tři nanuky. V tunelu bylo příjemně, za tunelem už o něco míň, a tak sněhulák vystoupil na horách, kde bylo moře mlhy. Domů poslal fotku. Je celá bílá a všichni říkají, že mu to sluší.' },
        { id: 'zavod', n: 'Nejpomalejší závod', t: 'Pařez a kámen se vsadili, kdo bude dřív u potoka. Vyrazili na jaře. V létě kolem nich vyrostly jahody a v zimě si dali přestávku. Závod trvá už sto let a oba tvrdí, že vedou. Potok jim fandí a potichu se posouvá blíž.' },
        { id: 'klice', n: 'Kde spí klíče', t: 'Klíče od domu se každý večer ztratily a všichni je hledali. Pod gaučem, v botách, jednou i v pečené buchtě. Nakonec je našli v cukřence, kde spaly na kostce cukru jako na polštáři. Teď mají u dveří háček. A do cukřenky se nastěhoval ovladač.' },
        { id: 'mala-tma', n: 'Malá tma', t: 'Pod postelí bydlela malá tma a bála se, že ji někdo rozsvítí. Jednou tam nakoukla holčička s baterkou, obě se lekly a baterka zhasla. „Ty jsi ale měkká,“ řekla holčička. „Ty taky,“ řekla tma. A protože už bylo pozdě, usnuly každá na své straně postele.' },
        { id: 'sikmy-dort', n: 'Šikmý dort', t: 'V cukrárně stál dort, který si nikdo nekoupil, protože byl šikmý. V noci se o něj opřela unavená lžička a zjistila, že se na něm výborně leží. Do rána tam spaly všechny. Cukrář napsal na cedulku Dort s ložnicí a prodal ho dřív, než uvařil kávu.' },
        { id: 'lodicka', n: 'Lodička z novin', t: 'Lodička z novin věděla všechno, co se stalo v úterý. Plula po řece a vyprávěla rybám výsledky hokeje a předpověď počasí. Pak začalo pršet, lodička se rozmočila a zprávy se jí pomíchaly. Ryby dodnes věří, že jižní oblačnost vyhrála pět ku dvěma.' },
        { id: 'krtek-bryle', n: 'Krtek a sluneční brýle', t: 'Krtek si koupil sluneční brýle a kamarádi se divili, na co mu v zemi budou. Nasadil si je, lehl si do chodby a řekl: „Teď je tu tma schválně.“ Všem se to moc líbilo. Od té doby si brýle půjčují a v podzemí je pořád jako u moře.' },
        { id: 'hruska', n: 'Hruška, která nechtěla spadnout', t: 'Všechny hrušky už ležely v trávě, jen jedna se držela větve. Prý ještě nedočetla oblohu. Vítr jí obracel stránky a mraky šly pěkně po řádcích. V říjnu dočetla a skočila dolů. „Dopadlo to dobře,“ řekla ostatním, „a bude druhý díl.“' },
        { id: 'kaminek', n: 'Kamínek v botě', t: 'Kamínek bydlel v botě a myslel si, že ji řídí. Když zatlačil vlevo, bota zakulhala vlevo. Jednou ho vysypali na cestu, on se rozhlédl a uviděl kopce, řeku a celou silnici. „Tudy jsem nás vezl?“ podivil se. Bota se pro něj vrátila, bez řidiče nechtěla jet.' }
    ];

    // Tvar podle pohlaví tvora
    const rod = (text, masc) => String(text).replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (all, fem, male) => (masc ? male : fem));
    // Přání s předmětem: doplní tvary z TVARY; '' = předmět tvary nemá
    const hraOf = (tvary) => tvary.hra || ['hrát', 'si', tvary.c7];
    const prani = (veta, { item = '', masc = false } = {}) => {
        let text = rod(veta, masc);
        if (/\[/.test(text)) {
            const tvary = TVARY[item];
            if (!tvary) return '';
            const [v, r, o] = hraOf(tvary);
            const slova = { c4: tvary.c4, c6: tvary.c6 || '', c7: tvary.c7, v, r, o };
            text = text.replace(/\[([a-z0-9]+)\]/g, (all, key) => slova[key] || '');
        }
        return text.replace(/\s+/g, ' ').replace(/\s+([.?!,])/g, '$1').trim();
    };
    // Věta číslo v pro druh přání a předmět; '' = do bubliny se nevejde, nebo pro předmět nejde říct
    const listOf = (kind, voda) => (voda && PRANI_VODA[kind]) || PRANI[kind] || [];
    const veta = (kind, v, ctx) => {
        const list = listOf(kind, ctx.voda);
        const text = list[v] ? prani(list[v], ctx) : '';
        return text.length <= PRANI_MAX ? text : '';
    };
    // Čísla vět, které pro druh přání a předmět říct jdou
    const vety = (kind, ctx) => listOf(kind, ctx.voda).map((x, v) => v).filter(v => veta(kind, v, ctx));
    const diky = (kind, masc, voda = false) => [...((voda && DIKY_VODA[kind]) || DIKY[kind] || []), ...DIKY.vse].map(text => rod(text, masc));
    // Zážitky z procházky, voda = výlet pod hladinou
    const zazitky = (voda) => PROCHAZKY.filter(one => one.kde === 'vse' || (one.kde === 'voda') === Boolean(voda));

    return { CHYBI, DIKY, DIKY_VODA, POHADKA_MAX, POHADKY, PRANI, PRANI_MAX, PRANI_VODA, PROCHAZKA_MAX, PROCHAZKY, TVARY, ZITRA, diky, prani, rod, veta, vety, zazitky };
});
