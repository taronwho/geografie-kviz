// Hnízdo: nové předměty (docs/sovicka/138-nove-predmety.md, schváleno hráčem 27. 12. 2026), data pro nest.js. Druhá várka jídla, hraček,
// péče, spánku a výzdoby k tabulce ITEMS v nest.js, Bylinka zapomnění, Zlatý glóbus za celou vitrínu nálezů, druhá oblíbená jídla
// (FAVS2) a zásobníky věcí za hry (GAME_ITEMS, SPECIES_ITEMS). Pole předmětu jsou stejná jako v ITEMS, navíc:
// - not = druhy, které věc nejedí (Nest.fitsSpecies): jen kde by to šlo přímo proti přírodě,
// - stands = ozdoba na mechu stojí (jinak leží), forget = Bylinka zapomnění (nest-vychova.js forgetVychova),
// - bound = patří jen hráči: nekoupí se, neprodá, nedá do dárku ani do výměny a server o ní neví (není v ITEM_IDS).
// Co jídlo a hračka posílí, je v nest-vychova.js (FOOD_BODY, TOY_SKILL), tvary slov pro přání dne v nest-prani-dne-texty.js (TVARY).
// Obrázky icons/hnizdo/predmet-<id>.webp (docs/obrazky/127-nove-predmety.md). Čistá data bez DOMu a bez sítě.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPredmety = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Kdo co nejí. Schválně jen jasné případy: přísní býložravci bez masa, ryb a hmyzu, dravci bez zobáku i bez chuti na rostliny bez
    // plodů a robot bez všeho (jí jen olej). Ptáci ochutnají skoro cokoli, stejně jako dnes semínka a datle.
    const ROBOT = ['robot'];
    const BYLOZRAVCI = ['zelvicka', 'husa', 'snek', 'rohac', 'tesarik', 'golias', 'jednorozec', 'triceratops', 'stegosaurus', 'brachiosaurus'];
    const MASOZRAVCI = ['tarantule', 'vazka', 'uzovka', 'gekon', 'hydra', 'bazilisek', 'axolotl', 'konik', 'mlok', 'strasna', 'dvoubarva', 'barvirska', 'trojbarva', 'rohatka', 'rosnicka', 'chobotnice', 'jezura', 'ptakopysk', 'archaeopteryx', 'raptor', 'pterodaktyl'];
    const maso = (item) => ({ need: 'hlad', tier: 'basic', not: [...BYLOZRAVCI, ...ROBOT], ...item });
    const rostliny = (item) => ({ need: 'hlad', tier: 'basic', not: [...MASOZRAVCI, ...ROBOT], ...item });
    const hracka = (item) => ({ need: 'nalada', tier: 'basic', price: 6, ...item });
    const ozdoba = (item) => ({ tier: 'deco', keep: true, ...item });
    const NA_STRANY = ['vlevo', 'vpravo'];
    const NA_MECH = ['mech-l', 'mech-r'];

    const ITEMS = {
        // Jídlo na útok
        losos: maso({ name: 'Losos', price: 8, likes: 'lososa', note: 'Plátek růžového lososa.' }),
        sardinky: maso({ name: 'Sardinky', price: 7, likes: 'sardinky', note: 'Stříbrné rybky v otevřené plechovce.' }),
        'krabi-klepeto': maso({ name: 'Krabí klepeto', price: 8, likes: 'krabí klepeto', note: 'Tvrdé klepeto a uvnitř jemné maso.' }),
        'susene-maso': maso({ name: 'Sušené maso', price: 7, likes: 'sušené maso', note: 'Voňavé proužky masa sušeného na vzduchu.' }),
        larvy: maso({ name: 'Larvy', price: 6, likes: 'larvy', note: 'Miska tučných larev. Rodiče jimi krmí ptáčata.' }),
        kobylky: maso({ name: 'Kobylky', price: 6, likes: 'kobylky', note: 'Zelené kobylky z louky na lístku.' }),
        // Jídlo na výdrž
        houby: rostliny({ name: 'Houby', price: 6, likes: 'houby', note: 'Hrst jedlých hub z lesa.' }),
        repa: rostliny({ name: 'Řepa', price: 6, likes: 'řepu', note: 'Sladká řepa rovnou z pole.' }),
        hrozny: rostliny({ name: 'Hrozny', price: 6, likes: 'hrozny', note: 'Trs zralých hroznů.' }),
        jahody: rostliny({ name: 'Jahody', price: 7, likes: 'jahody', note: 'Košík voňavých jahod.' }),
        'orechovy-kolac': rostliny({ name: 'Ořechový koláč', price: 8, likes: 'ořechový koláč', note: 'Malý koláč plný oříšků.' }),
        'plastev-medu': rostliny({ name: 'Plástev medu', price: 8, likes: 'plástev medu', note: 'Kousek plástve, ze které teče med.' }),
        // Hračky
        houpacka: hracka({ name: 'Houpačka', likes: 'houpačku', note: 'Houpačka na pevné větvi.' }),
        tunel: hracka({ name: 'Tunel', likes: 'tunel', note: 'Tunel z proutí a listí na prolézání.' }),
        'papirovy-drak': hracka({ name: 'Papírový drak', likes: 'papírového draka', note: 'Barevný drak na provázku, za kterým se dá honit.' }),
        'schovany-poklad': hracka({ name: 'Schovaný poklad', likes: 'schovaný poklad', note: 'Drobnost schovaná v listí. Kdo ji najde první?' }),
        'duhovy-hranol': hracka({ name: 'Duhový hranol', likes: 'duhový hranol', note: 'Rozloží světlo na barvy a hází po hnízdě duhy.' }),
        'pohadkova-knizka': hracka({ name: 'Pohádková knížka', likes: 'pohádkovou knížku', note: 'Knížka s obrázky a tichými příběhy.' }),
        bubinek: hracka({ name: 'Bubínek', likes: 'bubínek', note: 'Malý bubínek na ťukání do rytmu.' }),
        loutka: hracka({ name: 'Loutka', likes: 'loutku', note: 'Loutka na malé divadlo.' }),
        'dreveny-stit': hracka({ name: 'Dřevěný štít', likes: 'dřevěný štít', note: 'Malý štít z lipového dřeva na hru na rytíře.' }),
        'stan-z-vetvi': hracka({ name: 'Stan z větví', likes: 'stan z větví', note: 'Úkryt z větví a listí, do kterého se nikdo nedostane.' }),
        'doktorsky-kufrik': hracka({ name: 'Doktorský kufřík', likes: 'doktorský kufřík', note: 'Kufřík s obvazem a náplastmi na hru na lékaře.' }),
        'plysovy-medvidek': hracka({ name: 'Plyšový medvídek', likes: 'plyšového medvídka', note: 'Měkký medvídek, který se vždycky nechá ošetřit.' }),
        // Koupání a spánek
        'pena-do-koupele': { name: 'Pěna do koupele', need: 'cistota', tier: 'basic', price: 7, note: 'Hromada voňavé pěny do vlažné vody.' },
        kartac: { name: 'Kartáč', need: 'cistota', tier: 'basic', price: 7, note: 'Měkký kartáč na peří, srst i šupiny.' },
        'kapradinova-perinka': { name: 'Kapradinová peřinka', need: 'odpocinek', tier: 'basic', price: 6, note: 'Peřinka z měkkého kapradí. První uspání za den potřebuje jednu věc na spaní.' },
        'ukolebavka-v-musli': { name: 'Ukolébavka v mušli', need: 'odpocinek', tier: 'basic', price: 6, note: 'Mušle, ve které tiše šumí moře. První uspání za den potřebuje jednu věc na spaní.' },
        // Výzdoba
        zvonkohra: ozdoba({ name: 'Zvonkohra z mušlí', deco: NA_STRANY, price: 30, note: 'Zvonkohra z mušlí na provázcích.' }),
        'ptaci-budka': ozdoba({ name: 'Ptačí budka', deco: NA_STRANY, price: 30, note: 'Malá dřevěná budka se stříškou.' }),
        vetrnik: ozdoba({ name: 'Větrník', deco: NA_MECH, price: 25, stands: true, note: 'Barevný papírový větrník na dřívku.' }),
        levandule: ozdoba({ name: 'Květináč s levandulí', deco: NA_MECH, price: 25, stands: true, note: 'Hliněný květináč s voňavou levandulí.' }),
        mohylka: ozdoba({ name: 'Kamenná mohylka', deco: NA_MECH, price: 20, stands: true, note: 'Věžička z plochých kamenů. V horách ukazují podobné mohylky cestu.' }),
        snehulak: ozdoba({ name: 'Sněhulák', deco: NA_MECH, price: 25, stands: true, season: ['12-01', '02-29'], note: 'Malý sněhulák s mrkvovým nosem. V Tržnici v zimě.' }),
        'kvetinovy-venec': ozdoba({ name: 'Květinový věnec', deco: NA_STRANY, price: 25, note: 'Velký věnec z rozkvetlých růží a sedmikrásek.' }),
        // Bylinka zapomnění: dospělý si výchovu vybere znovu (nest-vychova.js forgetVychova, spotřebuje se až s hotovou volbou)
        'bylinka-zapomneni': { name: 'Bylinka zapomnění', forget: true, tier: 'better', price: 120, note: 'Dospělý tvor zapomene, co se naučil, a ty mu vybereš výchovu znovu: útok nebo výdrž a jednu schopnost.' },
        // Odměna za celou vitrínu nálezů (nest-nalezy.js), nejde koupit ani předat
        'zlaty-globus': ozdoba({ name: 'Zlatý glóbus', deco: NA_MECH, stands: true, bound: true, note: 'Mudrlantův dar za plnou vitrínu nálezů. Koupit se nedá, má ho jen ten, kdo našel všechny.' })
    };

    // Druhé oblíbené jídlo (dnešní FAVS v nest.js se nemění): jen kde sedí skutečnosti, s vlastním pravdivým faktem. Objev se pamatuje
    // v c.fv pod klíčem hlad2
    const FAVS2 = {
        sycek: { id: 'kobylky', fact: 'Sýček si v létě přilepší kobylkami a cvrčky. Rád je loví i pěšky, rychlými skoky po trávě.' },
        vyrecek: { id: 'kobylky', fact: 'Výreček malý nosí mláďatům hlavně velké kobylky. Na teplých stráních jich v létě najde spoustu.' },
        kralici: { id: 'kobylky', fact: 'Sýček králičí umí na svých dlouhých nohách běhat. Kobylku klidně dohoní po zemi.' },
        americky: { id: 'kobylky', fact: 'Výreček americký loví v teplých nocích i kobylky a cvrčky. Prozradí je jejich cvrkání.' },
        trpaslici: { id: 'kobylky', fact: 'Kulíšek trpasličí váží jen asi 40 gramů, a tak je pro něj i jedna kobylka pořádná večeře.' },
        cap: { id: 'kobylky', fact: 'Čápi zimují v Africe a tam rádi sledují hejna sarančat, příbuzných kobylek.' },
        postolka: { id: 'kobylky', fact: 'Když je hrabošů málo, poštolka si přilepší velkým hmyzem, třeba kobylkami.' },
        emu: { id: 'kobylky', fact: 'Emu v létě spořádá spoustu hmyzu: kobylky, cvrčky i housenky.' },
        chameleon: { id: 'kobylky', fact: 'Chameleon umí otáčet každým okem zvlášť. Jakmile zahlédne kobylku, zaměří na ni obě a vystřelí jazyk.' },
        jesterka: { id: 'kobylky', fact: 'Ještěrka obecná loví na sluníčku kobylky, cvrčky, brouky a pavouky.' },
        gekon: { id: 'kobylky', fact: 'Gekon leopardí má nejradši živou kořist. Kobylku nejdřív pozoruje, zavrtí ocasem a pak po ní skočí.' },
        agama: { id: 'jahody', fact: 'Agama vousatá je všežravec. K hmyzu si ráda dá květy a sladké plody.' },
        archaeopteryx: { id: 'kobylky', fact: 'Kobylky žily už za dob archaeopteryxe. Zkameněly ve stejném bavorském vápenci, ve kterém se našel i on.' },
        brylaty: { id: 'krabi-klepeto', fact: 'V mangrovech u moře loví puštík brýlatý i kraby.' },
        chobotnice: { id: 'krabi-klepeto', fact: 'Chobotnice má mezi rameny tvrdý zobák, podobný papouščímu. Poradí si s ním i s krunýřem kraba.' },
        sykora: { id: 'larvy', fact: 'Pár sýkor koňader přinese mláďatům za den i několik set housenek. Housenky jsou larvy motýlů.' },
        strakapoud: { id: 'larvy', fact: 'Strakapoud vysekává larvy brouků ze starých a nemocných stromů. Lepkavý jazyk vysune daleko před zobák.' },
        havran: { id: 'larvy', fact: 'Havrani rádi chodí po čerstvě zoraném poli za traktorem: v obrácené půdě je larev nejvíc.' },
        modrinka: { id: 'larvy', fact: 'Sýkora modřinka dokáže viset hlavou dolů na tenké větvičce a sbírat housenky a larvy z pupenů.' },
        penkava: { id: 'larvy', fact: 'Dospělá pěnkava obecná zobe hlavně semínka, ale mláďata v hnízdě krmí téměř výhradně housenkami a larvami.' },
        parukarka: { id: 'larvy', fact: 'Sýkora parukářka pátrá v jehličí smrků a borovic po housenkách, larvách a drobných pavoucích a na zimu si dělá zásoby semen.' },
        mlynarik: { id: 'larvy', fact: 'Mlynařík dlouhoocasý obratně sbírá mšice, vajíčka hmyzu a drobné housenky a larvy z tenkých větviček.' },
        zvonek: { id: 'larvy', fact: 'Dospělý zvonek zelený zobe hlavně semínka, ale mláďata v hnízdě přikrmuje i drobnými housenkami a larvami.' },
        cizek: { id: 'larvy', fact: 'Čížek lesní si v zimě pochutnává na semínkách olší a bříz, ale na jaře krmí mláďata mšicemi a drobnými larvami.' },
        dlask: { id: 'larvy', fact: 'Dlask tlustozobý umí rozlousknout i tvrdé pecky třešní, ale mláďata krmí převážně housenkami, larvami a chrousty.' },
        krivka: { id: 'larvy', fact: 'Křivka obecná vybírá semena ze smrkových šišek, ale v době hnízdění přidává mláďatům i mšice a drobné larvy.' },
        brkoslav: { id: 'larvy', fact: 'Brkoslav severní v zimě miluje jeřabiny a šípky, ale v létě chytá za letu i spoustu hmyzu a larev.' },
        kralicek: { id: 'larvy', fact: 'Králíček obecný potřebuje denně obrovské množství potravy a ze smrkových větviček neustále vybírá drobné larvy a pavoučky.' },
        kane: { id: 'kobylky', fact: 'Káně lesní v létě chodí po posečených loukách pěšky a sbírá kobylky a jiný velký hmyz.' },
        orel: { id: 'losos', fact: 'Orel mořský si na řekách a u moře troufne i na velkou rybu, třeba na lososa.' },
        leguan: { id: 'jahody', fact: 'Leguán zelený jí hlavně listy a květy, ale sladké měkké ovoce si nenechá ujít.' },
        rosnicka: { id: 'larvy', fact: 'Rosnička zelená loví na listech a větvičkách i housenky. Kořist chytí lepkavým jazykem a do tlamy si ji přidrží předníma nohama.' },
        zluva: { id: 'larvy', fact: 'Žluva hajní sbírá v korunách stromů housenky a krmí jimi i mláďata.' },
        spacek: { id: 'larvy', fact: 'Špaček obecný zapíchne zobák do trávníku, rozevře ho a z dírky vytáhne larvu.' },
        strizlik: { id: 'larvy', fact: 'Střízlík obecný tenkým zobáčkem vybírá drobné larvy ze spadaného listí a ze škvír v kůře.' },
        kulik: { id: 'larvy', fact: 'Kulík zlatý vytahuje z vlhké půdy larvy tiplic. Popoběhne, zastaví se, podívá se a klovne.' },
        dudek: { id: 'larvy', fact: 'Dudek chocholatý dlouhým zahnutým zobákem vytahuje ze země larvy brouků a krtonožky.' },
        vlha: { id: 'kobylky', fact: 'Vlha pestrá chytá velký hmyz v letu. Včele nebo vose nejdřív o větvičku odstraní žihadlo a teprve pak ji spolkne.' },
        kivi: { id: 'larvy', fact: 'Kivi zapíchne dlouhý zobák hluboko do půdy a vytáhne kromě žížal i larvy brouků a cikád.' },
        axolotl: { id: 'larvy', fact: 'Axolotl ve svém mexickém jezeře chytá larvy vodního hmyzu, červy a drobné korýše.' },
        koi: { id: 'larvy', fact: 'Kapr nasaje bahno ze dna, larvy hmyzu si v tlamě vybere a zbytek vyplivne. Voda se za ním proto kalí.' },
        ptakopysk: { id: 'larvy', fact: 'Ptakopysk sbírá ze dna larvy hmyzu, schová si je do lícních toreb a rozžvýká je až na hladině.' },
        krtnik: { id: 'larvy', fact: 'Krtek hledá ve svých chodbách kromě žížal i larvy hmyzu, třeba ponravy chroustů.' },
        kos: { id: 'jahody', fact: 'Kosi mají rádi zralé jahody. Zahrádkáři je proto před nimi schovávají pod síť.' },
        zelvicka: { id: 'jahody', fact: 'Drobná zrníčka na jahodě jsou její skutečné plody, nažky. Suchozemským želvám chutná, ale jen jako mlsek.' },
        drozd: { id: 'hrozny', fact: 'Drozd stěhovavý má rád sladké bobule. V Americe i kvůli němu vinaři zakrývají hrozny sítěmi.' },
        triceratops: { id: 'hrozny', fact: 'Příbuzní vinné révy rostli už za dob triceratopse. V Indii se našla jejich semínka stará 66 milionů let.' },
        husa: { id: 'repa', fact: 'Divoké husy na podzim navštěvují sklizená pole a dojídají na nich zbytky cukrové řepy.' },
        sojka: { id: 'orechovy-kolac', fact: 'Sojka si na podzim schová tisíce žaludů a oříšků. Z těch, které nenajde, můžou vyrůst stromy.' },
        ara: { id: 'orechovy-kolac', fact: 'Ara ararauna rozlouskne zobákem i tvrdé palmové ořechy, na které by bylo potřeba kladivo.' },
        kakadu: { id: 'orechovy-kolac', fact: 'Kakadu si jídlo přidržuje nohou jako rukou. Většina z nich přitom dává přednost levé.' },
        krkavec: { id: 'susene-maso', fact: 'Krkavec si zbytky masa schovává na horší časy. Dává pozor, jestli se přitom nedívá jiný krkavec.' },
        alkoun: { id: 'sardinky', fact: 'Alkoun loví malé hejnové ryby, třeba sledě a šproty. Sardinka je jejich blízká příbuzná.' },
        tlustozoby: { id: 'sardinky', fact: 'Rodiče nosí mláděti na útes vždycky jen jednu rybu. Drží ji v zobáku podélně, ocasem ven.' },
        kvesal: { id: 'hrozny', fact: 'Kvesal plody polyká celé a pecky pak vyvrhne. Pomáhá tak lesu růst na nových místech.' },
        mandelik: { id: 'kobylky', fact: 'Když savana hoří, mandelík čeká poblíž na větvi a loví hmyz, který před ohněm utíká.' },
        mandarinka: { id: 'larvy', fact: 'Malé mandarinky se živí hlavně drobnými vodními živočichy. Matka je k vodě odvede hned, jak vyskočí z dutiny.' },
        papuchalk: { id: 'sardinky', fact: 'Papuchalk nosí mláďatům malé tučné rybky, třeba šproty. Sardinka je podobně výživná.' },
        tucnak: { id: 'sardinky', fact: 'Sardinky loví třeba tučňák brýlový, který žije v Africe. V ledové Antarktidě sardinky nejsou, tučňák císařský tam chytá jiné malé ryby.' },
        blakiston: { id: 'losos', fact: 'Výr Blakistonův žije na Hokkaidu a na ruském Dálném východě u řek, kterými táhnou lososi.' },
        lochneska: { id: 'losos', fact: 'Jezerem Loch Ness proplouvají skuteční lososi: táhnou z moře do řek, kde se sami vylíhli.' },
        cikavac: { id: 'plastev-medu', fact: 'Podle srbských pověstí čikavac v noci vysává med z cizích úlů a nosí ho svému pánovi.' },
        konik: { id: 'larvy', fact: 'Mořský koník nasává z planktonu i drobné larvy krabů a dalších korýšů.' },
        mlok: { id: 'larvy', fact: 'Mlok skvrnitý je pomalý lovec. Larvy brouků v tlejícím listí a dřevě mu ale neutečou.' },
        barvirska: { id: 'larvy', fact: 'Pulci pralesničky barvířské rostou v tůňkách v dutinách stromů a loví v nich i larvy komárů.' },
        dvoubarva: { id: 'larvy', fact: 'Pralesnička dvoubarevná loví drobný hmyz a jeho larvy. Sameček nosí pulce na zádech do vody.' },
        trojbarva: { id: 'larvy', fact: 'Pralesnička trojbarvá měří jen asi dva a půl centimetru, a tak loví samou drobnou kořist, třeba malé larvy.' },
        strasna: { id: 'kobylky', fact: 'Pralesnička strašná si na tak malou žábu troufne na velkou kořist. V teráriích jí i cvrčky, příbuzné kobylek.' },
        rohatka: { id: 'kobylky', fact: 'Rohatka Boieova má obrovskou tlamu. Sedí bez hnutí a počká si, až kobylka doskočí až k ní.' },
        yatagarasu: { id: 'hrozny', fact: 'Vrány v Japonsku si rády přilepší ovocem. Pěstitelé před nimi hrozny chrání sítěmi.' }
    };

    // --- Věci za hry (nest.js reward, nest-les.js, nest-par.js, nest-duel-odmeny.js) ---
    // [předmět, váha]. Nové věci se dělí o místo se starými: jídlo, koupání, hračky a spaní mají v basic stejný podíl jako dřív
    // (6 : 3 : 3 : 2) a průměrná cena věci zůstává (hlídá tests/nest-predmety.test.js), takže odměny jsou pestřejší, ne větší.
    const NOVE_HRACKY = [['houpacka', 1], ['tunel', 1], ['papirovy-drak', 1], ['schovany-poklad', 1], ['duhovy-hranol', 1], ['pohadkova-knizka', 1], ['bubinek', 1], ['loutka', 1],
        ['dreveny-stit', 1], ['stan-z-vetvi', 1], ['doktorsky-kufrik', 1], ['plysovy-medvidek', 1]];
    const GAME_ITEMS = {
        retezovka: [['klubicko', 4], ['pericko-na-proutku', 4], ['zvonecek', 2], ...NOVE_HRACKY],
        tajemna: [['lampicka', 4], ['polstarek', 4], ['kapradinova-perinka', 2], ['ukolebavka-v-musli', 2]],
        razeni: [['hrebinek', 4], ['koupel', 4], ['pena-do-koupele', 2], ['kartac', 2]],
        vahy: [['zvonecek', 3], ['bubinek', 1], ['loutka', 1], ['hrebinek', 1], ['kartac', 1], ['polstarek', 1]],
        'hadej-co': [['lampicka', 3], ['ukolebavka-v-musli', 1], ['klubicko', 1], ['duhovy-hranol', 1], ['zvonecek', 1], ['schovany-poklad', 1]],
        'hadej-kde': [['pericko-na-proutku', 3], ['papirovy-drak', 1], ['koupel', 1], ['pena-do-koupele', 1], ['polstarek', 1], ['kapradinova-perinka', 1]],
        skladacka: [['klubicko', 1], ['tunel', 1], ['zvonecek', 1], ['pohadkova-knizka', 1], ['koupel', 2], ['kartac', 1], ['pena-do-koupele', 1]],
        basic: [
            ['brouci', 14], ['zizalky', 14], ['larvy', 3], ['kobylky', 3], ['houby', 3], ['repa', 3], ['hrozny', 3], ['sardinky', 1], ['susene-maso', 1], ['jahody', 1], ['losos', 1], ['orechovy-kolac', 1],
            ['koupel', 12], ['hrebinek', 6], ['pena-do-koupele', 3], ['kartac', 3],
            ['klubicko', 4], ['pericko-na-proutku', 4], ['zvonecek', 4], ...NOVE_HRACKY,
            ['lampicka', 6], ['polstarek', 6], ['kapradinova-perinka', 2], ['ukolebavka-v-musli', 2]
        ],
        food: [
            ['brouci', 6], ['zizalky', 6], ['mysi-susenka', 3], ['larvy', 2], ['kobylky', 2], ['houby', 2], ['repa', 2], ['hrozny', 2],
            ['sardinky', 1], ['susene-maso', 1], ['jahody', 1], ['losos', 1], ['krabi-klepeto', 1], ['orechovy-kolac', 1], ['plastev-medu', 1]
        ]
    };
    // Věci podle druhu, které občas přidá Kvíz dne a Dnešní otázky (jen ty, které se mladému tvorovi doma hodí)
    const SPECIES_ITEMS = [
        'rybicka', 'seminka', 'olejnicka', 'papricka', 'datle', 'maso', 'pampeliska', 'siska', 'zrcatko', 'bubliny', 'micek-z-peri', 'piskova-koupel', 'snehova-koupel', 'lestidlo',
        ...Object.keys(ITEMS).filter(id => ITEMS[id].need === 'hlad' || ITEMS[id].need === 'nalada')
    ];
    return { BYLOZRAVCI, FAVS2, GAME_ITEMS, ITEMS, MASOZRAVCI, SPECIES_ITEMS };
});
