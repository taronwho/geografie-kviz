// Otázky pro Učení v Hnízdě (docs/sovicka/128-uceni-otazky.md): ručně psaná sada, hra ji má hned po ruce bez sítě a bez čekání.
// Jeden řádek = jedna otázka: id|otázka|správná|špatná|špatná|špatná|fakt. Pravidla (hlídá tests/nest-uceni.test.js):
// - id je stálé (paměť hráče mudrlant.nestLearn), nové otázky dostanou další číslo v tématu, smazané id se znovu nepoužije
// - otázka jedna věta do 80 znaků, možnosti do 28 znaků a jen jedna správná, fakt celá pravdivá věta, která dává smysl i bez otázky
//   (tvor ji říká v bublině a má ji na kartě), nejvýš 200 znaků, bez středníků a bez tří teček
// - topic = obor z nest.js TOPIC_NAMES (karta tvora ukáže větu z jeho oboru)
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestUceniOtazky = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const THEMES = [
        { id: 'pt', name: 'Ptáci', topic: 'biologie', lines: `
pt1|Který pták má největší rozpětí křídel?|Albatros stěhovavý|Čáp bílý|Orel skalní|Labuť velká|Albatros stěhovavý má rozpětí křídel až 3,5 metru a umí plachtit dlouhé hodiny, aniž by jimi mávl.
pt2|Který pták je největší na světě?|Pštros|Emu|Kondor|Tučňák císařský|Pštros je největší žijící pták. Létat neumí, zato běží až 70 kilometrů za hodinu.
pt3|Který pták je nejmenší na světě?|Kolibřík|Střízlík|Vrabec|Rorýs|Nejmenší pták světa je kolibřík z Kuby. Váží asi dva gramy, tedy méně než korunová mince.
pt4|Který pták je nejmenší v Česku?|Králíček|Vlaštovka|Červenka|Sýkora|Králíček váží jen kolem šesti gramů, skoro stejně jako jeden list kancelářského papíru.
pt5|Odkud mají plameňáci růžovou barvu?|Z potravy|Ze slunce|Od vylíhnutí|Z horké vody|Plameňáci se líhnou šedí a zrůžoví až díky barvivům z řas a drobných korýšů, které jedí.
pt6|Jak plameňák nejčastěji odpočívá?|Na jedné noze|Vleže na zádech|Zavěšený na větvi|Schovaný v noře|Plameňák vydrží stát na jedné noze celé hodiny. Kloub se mu přitom drží skoro sám, takže ho to nestojí sílu.
pt7|Která sova má srdčitý bílý obličej?|Sova pálená|Výr velký|Kalous ušatý|Sýček obecný|Sova pálená slyší tak dobře, že chytí myš i v úplné tmě, jen podle šramocení.
pt8|Která sova je nejmenší v Evropě?|Kulíšek|Výr|Puštík|Kalous|Kulíšek nejmenší je jen o málo větší než vrabec, a přesto si troufne na ptáka skoro stejně velkého, jako je sám.
pt9|O kolik stupňů umí sova otočit hlavu?|Asi o 270|Asi o 45|Asi o 90|Přesně o 360|Sova otočí hlavu asi o 270 stupňů, protože očima v důlcích skoro nepohne. Má k tomu 14 krčních obratlů, dvakrát víc než člověk.
pt10|Co sovám pomáhá létat skoro neslyšně?|Třásně na okraji per|Zavřený zobák|Krátké nohy|Velké oči|Sovy mají na okraji per jemné třásně, které tiší šum vzduchu. Myš je proto uslyší, až když je pozdě.
pt11|Kde hnízdí tučňák císařský?|V Antarktidě|V Arktidě|V Grónsku|Na Aljašce|Tučňák císařský hnízdí uprostřed antarktické zimy. Vejce zahřívá táta na nohou asi dva měsíce a celou tu dobu nic nejí.
pt12|K čemu tučňák používá křídla?|K plavání|K letu|K hrabání sněhu|Ke stavbě hnízda|Tučňák pod vodou mává křídly, jako by letěl. Nejrychlejší druh plave přes 30 kilometrů za hodinu.
pt13|Kam klade vejce kukačka?|Do cizích hnízd|Do písku u řeky|Do dutiny stromu|Na střechy domů|Kukačka klade vejce do hnízd jiných ptáků. Drobní pěstouni pak krmí mládě i několikrát větší, než jsou sami.
pt14|Který pták má jazyk obtočený kolem lebky?|Datel|Drozd|Skřivan|Havran|Datel má tak dlouhý jazyk, že se mu v klidu obtáčí zezadu kolem lebky. Vytahuje jím larvy z děr ve dřevě.
pt15|Který pták podle starého vyprávění nosí děti?|Čáp|Volavka|Jeřáb|Labuť|Čáp prý nosí děti, ale skoro nemá hlas. S ostatními čápy se proto dorozumívá hlasitým klapáním zobáku.
pt16|Kam na zimu odlétají naši čápi?|Do Afriky|Do Skandinávie|Do Jižní Ameriky|Na Sibiř|Čápi letí do Afriky oklikou kolem Středozemního moře, protože nad mořem nejsou teplé proudy vzduchu, které by je nesly.
pt17|Z čeho si staví hnízdo vlaštovka?|Z bláta|Z mořských řas|Z kamínků|Z listů kaštanu|Na jedno hnízdo nanosí vlaštovky v zobáku kolem tisíce hrudek bláta.
pt18|Který pták umí spát i za letu?|Rorýs|Kos|Vrabec|Slavík|Rorýs tráví ve vzduchu skoro celý život. Za letu jí, pije i spí a přistává hlavně kvůli hnízdění.
pt19|Které zvíře je nejrychlejší na světě?|Sokol stěhovavý|Gepard|Mečoun|Antilopa|Sokol stěhovavý letí při útoku střemhlav i přes 300 kilometrů za hodinu, skoro třikrát rychleji, než běží gepard.
pt20|Který pták umí létat pozpátku?|Kolibřík|Vlaštovka|Čáp|Orel|Kolibřík mávne křídly i padesátkrát za sekundu, a proto umí viset na místě i couvat.
pt21|Který pták letí každý rok z Arktidy až k Antarktidě?|Rybák dlouhoocasý|Labuť velká|Volavka popelavá|Husa velká|Rybák dlouhoocasý zažije každý rok dvě léta a nalétá přitom i přes 70 tisíc kilometrů.
pt22|Koho pokládají čerstvě vylíhlá housata za mámu?|Prvního, koho uvidí|Nejhlasitějšího ptáka|Nejbližší strom|Každou bílou věc|Housata si oblíbí prvního, koho po vylíhnutí uvidí. Vědci Konradu Lorenzovi proto chodila všude v patách.
pt23|Jakou barvu má barvivo v modrých pavích perech?|Hnědou|Modrou|Žlutou|Červenou|Paví pera mají jen hnědé barvivo. Modrou a zelenou vytváří světlo, které se láme na jejich jemné stavbě.
pt24|Který z těchto ptáků umí napodobit lidskou řeč?|Papoušek|Tučňák|Pštros|Volavka|Papoušek nemá hlasivky jako člověk. Slova tvoří zvláštním ústrojím dole u průdušek a pomáhá si tlustým jazykem.
pt25|Který pták sází duby tím, že zapomíná na žaludy?|Sojka|Sýkora|Skřivan|Konipas|Sojka si na podzim schová do země tisíce žaludů. Na část zapomene a z nich vyrostou nové duby.
pt26|Který pták leze po kmeni i hlavou dolů?|Brhlík|Datel|Strakapoud|Žluna|Brhlík leze hlavou dolů stejně jistě jako nahoru. Vchod do hnízda si zmenší blátem, aby dovnitř nevlezl nikdo větší.
pt27|Co udělá pštros, když se lekne?|Uteče|Strčí hlavu do písku|Vyletí na strom|Skočí do vody|Pštros hlavu do písku nestrká. Uteče, nebo si lehne s krkem u země a z dálky vypadá jako keř.
pt28|Kolik slepičích vajec váží stejně jako jedno pštrosí?|Asi 24|Asi 3|Asi 8|Asi 200|Pštrosí vejce váží asi jeden a půl kilogramu a unese i dospělého člověka, který se na něj opatrně postaví.
pt29|Který pták je symbolem moudrosti?|Sova|Papoušek|Páv|Kohout|Sova patřila řecké bohyni moudrosti Athéně a dodnes je na řecké minci jednoho eura.
pt30|Který pták je symbolem míru?|Holubice|Labuť|Orel|Vlaštovka|Holubici míru proslavil malíř Pablo Picasso, když ji nakreslil na plakát mírového kongresu v Paříži.
pt31|Čím krmí holubi čerstvě vylíhlá mláďata?|Kašičkou z volete|Žížalami|Drobnými rybkami|Mravenci|Holubí mléko je výživná kašička z volete. Umí ji vytvořit holubí máma i táta.
pt32|Jakou práci dělali holubi lidem po staletí?|Nosili zprávy|Hlídali domy|Chytali myši|Budili vesnici|Poštovní holub najde domů i ze stovek kilometrů. Pomáhá mu slunce, čich i magnetické pole Země.
pt33|Co husám přináší let ve tvaru písmene V?|Úsporu sil|Teplejší peří|Lepší sluch|Větší hlad|Husa vpředu rozráží vzduch a ostatní se nesou na proudu od jejích křídel. Ve vedení se proto střídají.
pt34|Čím se živí sup?|Mršinami|Ovocem|Žábami|Semínky|Sup má v žaludku tak silnou kyselinu, že mu nevadí ani zkažené maso. Uklízí tak přírodu a nemoci se méně šíří.
pt35|Který nelétavý pták hledá žížaly čichem?|Kivi|Pštros|Tučňák|Emu|Kivi z Nového Zélandu má nosní otvory až na špičce zobáku. Snáší obrovské vejce, které váží asi pětinu toho co samice.
pt36|Kolik vody se vejde do vaku pod zobákem pelikána?|Asi kbelík|Asi lžička|Asi hrnek|Asi celá vana|Pelikán nabere do vaku i s rybou kolem deseti litrů vody. Vodu pak vypustí a rybu spolkne.
pt37|Z kterého ptáka pochází slepice domácí?|Z kura bankivského|Z bažanta obecného|Z krocana divokého|Z páva korunkatého|Slepice domácí pochází z kura bankivského, pestrého ptáka z lesů jihovýchodní Asie.
pt38|Za jak dlouho se ze slepičího vejce vylíhne kuře?|Asi za 3 týdny|Asi za 3 dny|Asi za 3 měsíce|Asi za půl roku|Kuře se líhne po 21 dnech. Den předem už ve skořápce pípá a slepice mu odpovídá.
pt39|Čím kuře při líhnutí nalomí skořápku?|Vaječným zubem|Drápem|Křídlem|Ocasem|Kuře má na zobáku malý vaječný zub. Pár dní po vylíhnutí mu odpadne, protože už ho nepotřebuje.
pt40|Kudy se k mláděti ve vejci dostane vzduch?|Póry ve skořápce|Dírkou na špičce|Pupeční šňůrou|Nijak, nedýchá|Slepičí skořápka má tisíce drobných pórů, kterými proudí dovnitř čerstvý vzduch.
pt41|Který z našich ptáků se v pokusu poznal v zrcadle?|Straka|Vrabec|Slepice|Bažant|Straka se v pokusu poznala v zrcadle. Lesklé věci nekrade, spíš se jich bojí.
pt42|Kteří ptáci si umí vyrobit háček z klacíku?|Vrány|Kachny|Slepice|Labutě|Vrány z Nové Kaledonie si klacíky samy tvarují do háčku a vytahují jimi larvy ze dřeva.
pt43|Který pták často zpívá uprostřed noci?|Slavík|Vrabec|Stehlík|Pěnkava|Slavík zná i přes sto různých slok a ve městě zpívá hlasitěji, aby přehlušil auta.
pt44|Který pták zpívá při stoupání vysoko nad polem?|Skřivan|Datel|Kos|Kukačka|Skřivan vystoupá při zpěvu i sto metrů vysoko a vydrží zpívat několik minut bez přestávky.
pt45|Čím si kachna maže peří, aby nepromoklo?|Tukem|Blátem|Slinami|Pylem|Kachna má u ocasu žlázu s tukem a zobákem si ho roztírá po peří. Voda jí pak steče po zádech.
pt46|Čím je nejlepší krmit ptáky na krmítku?|Slunečnicí|Chlebem|Solenými buráky|Sušenkami|Ptákům v zimě prospějí slunečnicová semínka a lůj. Chléb a solené jídlo jim škodí.
pt47|Proč mají ptáci mnoho kostí dutých?|Aby byli lehčí|Aby lépe slyšeli|Aby nemrzli|Aby rychleji rostli|Fregatka má rozpětí křídel přes dva metry, ale celá její kostra váží méně než její peří.
pt48|Kolik prstů má pštros na jedné noze?|Dva|Tři|Čtyři|Pět|Pštros má na každé noze jen dva prsty, jako jediný pták na světě. Kopnutím se ubrání i lvovi.
pt49|Který pták zdobí loubí modrými věcmi, aby se zalíbil?|Lemčík|Racek|Drozd|Špaček|Lemčík z Austrálie sbírá modrá víčka, brčka a pírka a vyzdobí jimi loubí, kterým láká samičku.
pt50|Který dravec je v Česku největší?|Orel mořský|Jestřáb lesní|Káně lesní|Poštolka obecná|Orel mořský má rozpětí křídel až dva a půl metru. V Česku kdysi vymizel, ale dnes tu zase hnízdí.
pt51|Který dravec se umí třepotat na místě nad polem?|Poštolka|Sup|Výr|Orel mořský|Poštolka drží při třepotavém letu hlavu skoro bez hnutí, i když fouká vítr. Tak nepřehlédne ani malou myš.
pt52|Podle kterého ptáka tvarovali příď rychlovlaku?|Podle ledňáčka|Podle kachny|Podle sovy|Podle holuba|Příď japonského rychlovlaku se podobá zobáku ledňáčka. Vlak díky ní vyjíždí z tunelů bez rány.
pt53|Na kterém ostrově žil vyhynulý pták dodo?|Na Mauriciu|Na Islandu|Na Krétě|Na Srí Lance|Dodo, česky dronte mauricijský, byl příbuzný holubů. Neuměl létat a vážil přes deset kilogramů.
pt54|Která sova je bílá a žije na dalekém severu?|Sovice sněžná|Puštík obecný|Výr velký|Kalous ušatý|Hedvika z Harryho Pottera je sovice sněžná. Ve filmu ji hráli samečci, protože bývají bělejší než samičky.
pt55|Co najdeš v sovím vývržku?|Kosti a srst|Semínka|Mořský písek|Kousky kůry|Sova polkne myš celou a kosti se srstí pak vykašle v úhledném válečku, kterému se říká vývržek.
pt56|Který pták má vějířovitou chocholku a volá hup hup?|Dudek|Čáp|Kavka|Havran|Dudek chocholatý chytá brouky dlouhým zahnutým zobákem. Je to národní pták Izraele.
pt57|Který pták má zkřížený zobák na vybírání šišek?|Křivka|Sýkora|Pěnkava|Kulíšek|Křivka hnízdí klidně i v lednu, protože v zimě je v šiškách nejvíc semínek.
pt58|Kteří tvorové jsou předky dnešních ptáků?|Dinosauři|Netopýři|Hadi|Žáby|Ptáci jsou potomci dinosaurů. Slepice je proto bližší příbuzná tyranosaura než krokodýl.
pt59|Co znamená, když ptáci pelichají?|Vyměňují si peří|Hledají potravu|Stavějí hnízdo|Učí se létat|Ptačí pero se neumí opravit, a tak ho pták asi jednou za rok vymění za nové, jedno po druhém.
` },
        { id: 'pl', name: 'Plazi a obojživelníci', topic: 'biologie', lines: `
pl1|Čím had čichá?|Jazykem|Ocasem|Kůží|Zuby|Had kmitá rozeklaným jazykem a sbírá jím pachy ze vzduchu. Podle dvou špiček pozná, ze které strany pach přichází.
pl2|Co udělá ještěrka, když ji chytíš za ocásek?|Odhodí ho|Začne pískat|Nafoukne se|Zčervená|Ještěrka v nebezpečí odhodí ocásek, který se chvíli mrská a plete lovce. Časem jí doroste nový, jen o něco kratší.
pl3|Který had je v české přírodě jedovatý?|Zmije obecná|Užovka obojková|Užovka stromová|Užovka hladká|Zmije má na hřbetě tmavou klikatou čáru a svislé zorničky. Před člověkem radši uteče a kousne, jen když ji někdo vyděsí.
pl4|Podle čeho poznáš užovku obojkovou?|Podle žlutých půlměsíců|Podle červeného ocasu|Podle modrých očí|Podle růžku na nose|Užovka obojková má za hlavou dva žluté půlměsíce. Výborně plave a v ohrožení předstírá, že je mrtvá.
pl5|Kam klade vejce mořská želva?|Do písku na pláži|Na mořské dno|Do korálů|Na chaluhy|Samice karety se k hnízdění vrací na pláž, kde se sama vylíhla. Najde ji i podle magnetického pole Země.
pl6|Co určuje, zda se z vajec želv vylíhnou kluci, nebo holky?|Teplota písku|Fáze Měsíce|Velikost vejce|Barva skořápky|V teplejším písku se líhnou hlavně želví samičky, v chladnějším hlavně samečci.
pl7|Z čeho má želva krunýř?|Z kostí a rohoviny|Ze skořápky vejce|Z vápence z moře|Z tvrdého dřeva|Krunýř je srostlý s páteří a žebry želvy, a proto z něj nemůže nikdy vylézt.
pl8|Jaký věk může mít obří želva z ostrovů?|I přes 150 let|Nejvýš 30 let|Nejvýš 50 let|I přes 1000 let|Obří želva Jonathan z ostrova Svatá Helena se podle odhadu vylíhla kolem roku 1832, dřív než do Brna přijel první parní vlak.
pl9|Který plaz umí každým okem koukat jinam?|Chameleon|Krokodýl|Želva|Užovka|Chameleon vidí naráz dopředu i dozadu. Když najde kořist, zamíří na ni obě oči a vystřelí jazyk.
pl10|Co chameleon barvami nejvíc ukazuje?|Náladu|Věk|Hlad|Roční období|Chameleon nemění barvu hlavně kvůli schovávání. Barvami dává najevo náladu a také se jimi ohřívá nebo chladí.
pl11|Co krokodýlovi dorůstá po celý život?|Zuby|Nohy|Oči|Uši|Krokodýl za život vystřídá tisíce zubů. Za každý, který ztratí, mu naroste nový.
pl12|Jak krokodýlice nosí mláďata do vody?|V tlamě|Na zádech|Na ocase|Ve vaku|Krokodýlice slyší mláďata pípat už ve vejcích, pomůže jim z hnízda a opatrně je v tlamě odnese do vody.
pl13|Který ještěr je největší na světě?|Varan komodský|Leguán zelený|Gekon obrovský|Agama vousatá|Varan komodský z Indonésie měří až tři metry a mrtvou kořist ucítí na několik kilometrů.
pl14|Díky čemu gekon leze po skle a stropě?|Díky chloupkům na prstech|Díky lepidlu z tlamy|Díky malým drápkům|Díky vodě na nohou|Gekon má na prstech miliony drobounkých chloupků, které se přichytí ke všemu. Lepidlo k tomu nepotřebuje.
pl15|Který had je nejdelší na světě?|Krajta mřížkovaná|Zmije obecná|Kobra indická|Užovka stromová|Krajta mřížkovaná z jihovýchodní Asie měří i přes šest metrů, víc než velké osobní auto.
pl16|Jak had spolkne kořist větší než jeho hlava?|Roztáhne čelisti|Rozkouše ji|Rozpustí ji ve vodě|Roztrhá ji drápy|Had má spodní čelist ze dvou částí spojených pružným vazem, a tak se mu tlama roztáhne neuvěřitelně široko.
pl17|Co had několikrát do roka svléká?|Kůži|Zuby|Žebra|Oční víčka|Had si svlékne kůži vcelku jako ponožku. Nová pod ní je lesklá a barevnější.
pl18|Čím chřestýš varuje, ať k němu nikdo nechodí?|Chřastítkem na ocase|Hlasitým houkáním|Tlesknutím|Svícením očí|Chřastítko chřestýše je z rohovinových článků. Po každém svlékání přibude jeden nový.
pl19|Co se líhne z žabích vajíček?|Pulci|Malé žabky|Larvy s křídly|Rybky|Pulec dýchá žábrami a má ocásek. Když mu narostou nohy, ocásek se vstřebá a z vody vyleze malá žabka.
pl20|Čím žáby kromě plic dýchají?|Kůží|Očima|Drápky|Jazykem|Žába dýchá i kůží, a proto ji musí mít pořád vlhkou. V zimě tak vydrží odpočívat na dně rybníka.
pl21|Které zvíře má černou kůži s jasně žlutými skvrnami?|Mlok|Ropucha|Skokan|Slepýš|Žluté skvrny mloka říkají: pozor, jsem jedovatý. Každý mlok je má jiné, stejně jako lidé otisky prstů.
pl22|Co umí axolotl, když přijde o nohu?|Nechá si narůst novou|Chodí po ocase|Změní se v rybu|Zahrabe se navždy|Axolotlovi doroste nejen noha, ale i kus srdce nebo míchy. Vědci od něj chtějí odkoukat, jak hojit lidi.
pl23|Ve kterém státě žije axolotl ve volné přírodě?|V Mexiku|V Austrálii|V Japonsku|V Egyptě|Axolotl žije volně jen v kanálech jezera Xochimilco na kraji hlavního města Mexika.
pl24|Čím se slepýš liší od hada?|Má oční víčka|Má dvě hlavy|Má jedovaté zuby|Má šupiny|Slepýš není had, ale beznohý ještěr. Na rozdíl od hadů umí mrkat a odhodit ocásek.
pl25|Co dělají žáby, aby je bylo slyšet přes celý rybník?|Nafukují vaky|Pleskají ocasem|Dupou do bahna|Skřípou zuby|Rosnička nafoukne pod bradou vak skoro tak velký, jako je sama, a její kvákání se nese i kilometr daleko.
pl26|Která česká žába umí lézt po stromech?|Rosnička|Ropucha|Skokan|Kuňka|Rosnička má na prstech přísavky. Dřív ji lidé chovali ve sklenici, protože věřili, že předpovídá počasí.
pl27|Je pravda, že ropucha dělá bradavice?|Ne, je to pověra|Ano, vždycky|Jen v létě|Jen velká ropucha|Bradavice u lidí způsobuje virus, ne ropucha. Hrbolky na její kůži jsou žlázy, které ji chrání před lovci.
pl28|Jak se plazi zahřívají?|Vyhřívají se na slunci|Třesou se zimou|Pijí teplou vodu|Pěstují si zimní srst|Ještěrka se ráno nejdřív vyhřeje na kameni a teprve pak umí rychle běhat. Protože teplo bere ze slunce, stačí jí málo jídla.
pl29|Co má axolotl po stranách hlavy?|Žábry|Uši|Rohy|Ploutve|Axolotl si nechá žábry po celý život, protože nikdy úplně nedospěje. Většině ostatních mloků v dospělosti zmizí.
` },
        { id: 'hm', name: 'Hmyz, pavouci a plži', topic: 'biologie', lines: `
hm1|Kolik nohou má hmyz?|Šest|Čtyři|Osm|Deset|Dospělý hmyz má šest nohou. Pavouk jich má osm, a proto mezi hmyz nepatří.
hm2|Kolik očí má většina pavouků?|Osm|Dvě|Čtyři|Dvanáct|Většina pavouků má osm očí, a přesto vidí špatně. Víc než na oči spoléhají na chvění pavučiny.
hm3|Co včela řekne ostatním tancem?|Kde jsou květy|Kolik je hodin|Že bude pršet|Kde je matka|Včela tančí v úlu osmičku. Směr a délka tance ukazují ostatním, kterým směrem a jak daleko jsou květy.
hm4|Kolik medu udělá jedna včela za celý život?|Zlomek lžičky|Celou sklenici|Velký hrnek|Plný kbelík|Jedna včela za život vyrobí jen asi dvanáctinu čajové lžičky medu. Na sklenici je potřeba práce celého úlu.
hm5|Jaký tvar mají buňky včelí plástve?|Šestiúhelník|Čtverec|Trojúhelník|Kruh|Šestiúhelníky k sobě přesně sedí bez mezer. Včely tak na stavbu spotřebují co nejméně vosku.
hm6|Kdo ve včelím úlu klade vajíčka?|Matka|Trubec|Dělnice|Strážkyně|Včelí matka naklade v létě i dva tisíce vajíček za den. Dohromady váží víc než ona sama.
hm7|Čím motýl ochutnává?|Nohama|Křídly|Očima|Zadečkem|Babočka pozná nohama, jestli přistála na něčem sladkém. Teprve pak rozvine sosák a pije.
hm8|Co se stane z housenky, než je z ní motýl?|Kukla|Vajíčko|Pavouk|Brouk|Tělo housenky se v kukle z velké části rozpustí a poskládá se z něj úplně jiný tvor s křídly.
hm9|Který motýl často přečká zimu ve sklepě nebo na půdě?|Babočka paví oko|Bělásek zelný|Otakárek ovocný|Lišaj smrtihlav|Babočka paví oko v nebezpečí rychle roztáhne křídla a velká oka na nich ptáka vylekají.
hm10|Který motýl cestuje přes celou Severní Ameriku?|Monarcha|Bělásek|Modrásek|Můra|Monarcha letí na zimu tisíce kilometrů do Mexika. Zpátky na sever se vrátí až jeho potomci.
hm11|Čím svítí světluška?|Zadečkem|Očima|Tykadly|Křídly|Světlo světlušky skoro vůbec nehřeje. Blikáním si samečci a samičky říkají, kde jsou.
hm12|Kolik teček má naše nejznámější beruška?|Sedm|Jednu|Tři|Třináct|Sedm teček má slunéčko sedmitečné. Tečky neukazují věk, beruška jich má celý život stejně.
hm13|Čím se živí beruška?|Mšicemi|Medem|Trávou|Dřevem|Jedna beruška za život spořádá tisíce mšic, a proto ji zahradníci mají rádi.
hm14|Kolikanásobek své váhy unese mravenec?|I desetinásobek|Nejvýš polovinu|Nejvýš dvojnásobek|I tisícinásobek|Mravenec unese i desetinásobek své váhy. Kdyby to uměl člověk, zvedl by nad hlavu malé auto.
hm15|Co mravenci chovají místo krav?|Mšice|Berušky|Žížaly|Komáry|Mravenci hlídají mšice před beruškami a za odměnu od nich dostávají sladkou medovici.
hm16|Proč nás štípe komáří samička?|Kvůli vajíčkům|Ze zlosti|Kvůli spánku|Z obrany|Krev pijí jen komáří samičky, protože ji potřebují na vajíčka. Samečci se živí nektarem.
hm17|Co nám dává housenka bource morušového?|Hedvábí|Vlnu|Bavlnu|Len|Jeden zámotek bource morušového je z jediného vlákna, které může být dlouhé skoro kilometr.
hm18|Z čeho je pavučina?|Z bílkoviny|Ze skla|Z cukru|Z vosku|Pavoučí vlákno je na svou váhu pevnější než ocel, a přitom se umí natáhnout.
hm19|Proč se pavouk nepřilepí do vlastní sítě?|Chodí po suchých vláknech|Má na nohách ponožky z vosku|Přeletí ji na křídlech|Síť lepí jen v dešti|Pavouk křižák dělá lepivá jen některá vlákna. Po těch ostatních chodí jako po cestičkách.
hm20|Čím cvrček cvrliká?|Křídly|Ústy|Nohama o zem|Tykadly|Cvrček tře jedno křídlo o druhé. Čím je tepleji, tím cvrliká rychleji.
hm21|Jak dlouho žije dospělá jepice?|Hodiny až dny|Asi rok|Asi pět let|Asi měsíc|Dospělá jepice nemá ani funkční ústa, protože nestihne jíst. Jako larva přitom žije ve vodě i několik let.
hm22|Čím hlemýžď strouhá listy?|Drsným jazykem|Krunýřem|Tykadly|Drápky|Hlemýžď má na jazyku tisíce drobných zoubků, kterými listy strouhá jako na struhadle.
hm23|Kde má hlemýžď oči?|Na špičkách tykadel|Na zadním okraji ulity|Na spodku nohy|Nemá vůbec žádné|Hlemýžď má oči na dvou delších tykadlech a umí je zatáhnout dovnitř jako prst rukavice.
hm24|Čím prospívá žížala zahradě?|Kypří půdu|Opyluje květy|Chytá mšice|Plaší krtky|Žížaly dělají v zemi chodbičky pro vzduch a vodu a z listí vyrobí to nejlepší hnojivo.
hm25|Který brouk má kusadla jako paroží?|Roháč|Chrobák|Chroust|Slunéčko|Roháč obecný je náš největší brouk. Jeho larva žije v tlejícím dubovém dřevě i pět let.
hm26|Podle čeho najde chrobák v noci cestu?|Podle Mléčné dráhy|Podle ozvěny|Podle barvy trávy|Podle zpěvu ptáků|Africký chrobák valí kuličku trusu rovně podle světlého pásu hvězd na obloze. Byl to první hmyz, u kterého na to vědci přišli.
hm27|Který hmyz umí otočit hlavou a podívat se přes rameno?|Kudlanka|Beruška|Mravenec|Chroust|Kudlanka nábožná žije i u nás na teplých stráních. Číhá se složenýma nohama, jako by se modlila.
hm28|Kde žijí larvy vážky?|Ve vodě|V písku|V plástvi|Pod kůrou|Larva vážky loví ve vodě i malé pulce. Dospělá vážka pak chytá komáry přímo za letu.
hm29|Který hmyz staví hnízda z papíru?|Vosy|Včely|Motýli|Cvrčci|Vosa žvýká dřevo a slinami z něj dělá papírovou kaši. Z ní staví plástve i obal hnízda.
hm30|Co se stane včele medonosné, když bodne člověka?|Přijde o žihadlo|Narostou jí dvě nová|Usne na týden|Nic|Včelí žihadlo má háčky a v kůži člověka uvízne. Vosa má žihadlo hladké, a může proto bodnout víckrát.
hm31|Kolik nohou má stonožka?|Desítky až stovky|Vždy přesně sto|Vždy osm|Vždy dvacet|Stonožky mají podle druhu 15 až 191 párů nohou. Ten počet je vždycky lichý, a tak rovných sto nemá žádná.
hm32|Kdo opyluje nejvíc ovocných stromů?|Včely|Mravenci|Pavouci|Komáři|Bez včel a dalšího hmyzu by bylo mnohem méně jablek, třešní i mandlí.
hm33|Co pomáhá čmelákovi létat i v chladu?|Huňatý kožíšek|Tlustá ulita|Černé nohy|Dlouhá tykadla|Čmelák se před letem zahřeje třesením svalů. Díky kožíšku létá i ráno, kdy je včelám ještě zima.
` },
        { id: 'sa', name: 'Savci', topic: 'biologie', lines: `
sa1|Který savec klade vejce?|Ptakopysk|Bobr|Vydra|Ježek|Ptakopysk vypadal na první pohled tak divně, že ho vědci v Evropě nejdřív měli za slepený žert.
sa2|Který savec umí doopravdy létat?|Netopýr|Veverka|Lasička|Plch|Netopýr je jediný savec, který umí opravdu létat. Létající veverky jen plachtí ze stromu na strom.
sa3|Jak se netopýr vyzná ve tmě?|Podle ozvěny|Podle vůně|Podle hvězd|Podle hmatu|Netopýr vydává hlas tak vysoký, že ho člověk neslyší, a podle ozvěny pozná i letícího komára.
sa4|Které zvíře je největší na světě?|Plejtvák obrovský|Slon africký|Žralok bílý|Žirafa|Plejtvák obrovský je větší než kterýkoli známý dinosaurus. Jen jeho jazyk váží přes dvě tuny.
sa5|Které suchozemské zvíře je nejtěžší?|Slon africký|Nosorožec|Hroch|Žirafa|Slon africký váží až šest tun a chobotem umí zvednout kládu i jediný burák.
sa6|Kolik krčních obratlů má žirafa?|Sedm|Dvacet|Čtrnáct|Třicet|Žirafa má sedm krčních obratlů, stejně jako člověk nebo myš. Každý z nich ale měří kolem 25 centimetrů.
sa7|Které zvíře běhá nejrychleji?|Gepard|Lev|Zajíc|Kůň|Gepard se rozběhne na stovku za pár sekund, ale tak rychle vydrží běžet jen několik set metrů.
sa8|Co má velbloud v hrbu?|Tuk|Vodu|Mléko|Vzduch|V hrbu je zásoba tuku, ne vody. Když velbloud dlouho nejí, hrb mu ochabne a převalí se na stranu.
sa9|Kolik hrbů má dromedár?|Jeden|Dva|Tři|Žádný|Dromedár má jeden hrb a velbloud dvouhrbý dva. Dromedár umí vypít přes sto litrů vody za čtvrt hodiny.
sa10|Jakou barvu má kůže ledního medvěda?|Černou|Bílou|Růžovou|Hnědou|Lední medvěd má pod bílou srstí černou kůži. Jeho chlupy jsou průhledné a bílé se jen zdají.
sa11|Kde žije lední medvěd?|V Arktidě|V Antarktidě|V Himálaji|V Patagonii|Lední medvěd žije na severu a tučňák na jihu, a tak se nikdy nepotkají, leda v zoologické zahradě.
sa12|Co jí panda velká?|Bambus|Ryby|Med|Ořechy|Panda jí bambus i dvanáct hodin denně, protože je málo výživný a musí ho být hodně.
sa13|Čím se živí koala?|Eukalyptem|Bambusem|Kokosy|Kaktusy|Koala spí i dvacet hodin denně. Listy eukalyptu jsou těžko stravitelné a dávají málo síly.
sa14|Co má klokaní máma na břiše?|Vak|Hrb|Bodliny|Krunýř|Čerstvě narozený klokánek je velký jako fazole. Do vaku si vyleze sám a roste v něm mnoho měsíců.
sa15|Čím klokan při skákání drží rovnováhu?|Ocasem|Ušima|Jazykem|Tlapkami|Klokan se o silný ocas opírá i při pomalé chůzi, používá ho vlastně jako pátou nohu.
sa16|Na kolik částí se dělí žaludek krávy?|Na čtyři|Na dvě|Na tři|Na šest|Kráva má jeden žaludek se čtyřmi částmi. Trávu v něm nakvasí, vrátí do tlamy a znovu přežvýká.
sa17|Proč si kočka tře tváře o nohy lidí?|Nechává na nich pach|Bolí ji zuby|Čistí si vousky|Je jí horko|Kočka má na tvářích pachové žlázy. Když se o tebe otře, říká ostatním kočkám, že k ní patříš.
sa18|K čemu má kočka hmatové vousky?|Změří jimi mezeru|Slyší jimi|Loví jimi myši|Ochutnává jimi|Kočka vousky pozná, jestli se protáhne úzkou škvírou, a ucítí i slabý závan vzduchu.
sa19|Kolik hodin denně prospí kočka?|Asi 12 až 16|Asi 2 až 4|Asi 6 až 8|Asi 22 až 24|Kočka prospí víc než polovinu dne. Její předkové totiž šetřili síly na krátký a rychlý lov.
sa20|Který smysl mají psi mnohem lepší než lidé?|Čich|Chuť|Hmat|Vidění barev|Pes má v nose přes sto milionů čichových buněk, člověk jen pár milionů. Vyčenichá i nemoc nebo ztraceného člověka.
sa21|Čím se pes nejvíc ochlazuje?|Vyplazeným jazykem|Mokrou srstí|Zavřenýma očima|Mácháním ocasu|Pes se potí jen na tlapkách. Teplo odvádí hlavně tak, že rychle dýchá s vyplazeným jazykem.
sa22|Od kterého zvířete pochází pes?|Od vlka|Od lišky|Od šakala|Od hyeny|Pes byl prvním zvířetem, které se přidalo k lidem. Žije s nimi už přes patnáct tisíc let.
sa23|Co má každý pes jiné, jako lidé otisky prstů?|Vzor na čumáku|Barvu jazyka|Tvar drápů|Počet zubů|Každý pes má na čumáku jiný vzor rýh, podobně jako má každý člověk jiné otisky prstů.
sa24|Co staví bobr z kmenů a větví?|Hráz|Most|Věž|Plot|Bobr přehradí potok hrází, aby měl vchod do svého domku pořád pod vodou. Nejdelší známá hráz je v Kanadě a měří asi 800 metrů.
sa25|Čím bobr pokácí strom?|Zuby|Ocasem|Drápy|Hlavou|Bobří zuby jsou oranžové, protože je v nich železo. Dorůstají celý život, a tak je bobr musí pořád brousit.
sa26|Co dělá ježek v zimě?|Spí|Staví iglú|Letí na jih|Loví ryby|Ježkovi se při zimním spánku zpomalí srdce z asi 190 tepů za minutu na pouhých dvacet.
sa27|Co ježkovi nikdy nedávej pít?|Mléko|Vodu|Dešťovou vodu|Vodu z potoka|Ježek mléko špatně tráví a může po něm onemocnět. Prospěje mu miska čisté vody.
sa28|Kolik bodlin má dospělý ježek?|Několik tisíc|Asi padesát|Asi dvě stě|Přes milion|Ježek má pět až osm tisíc bodlin. Jsou to ztvrdlé chlupy, uvnitř duté, a proto lehké.
sa29|Co dělá veverka s oříšky na zimu?|Zakopává je|Suší je na slunci|Louská je do zásoby|Nosí je v uších|Veverka zimu neprospí. Schované oříšky hledá čichem, a ty zapomenuté na jaře vyklíčí.
sa30|Který český savec hloubí chodby pod loukou?|Krtek|Lasice|Kuna|Veverka|Krtek vykope za hodinu i několik metrů chodby. Má sametovou srst, která se dá uhladit dopředu i dozadu.
sa31|Co jí krtek nejraději?|Žížaly|Mrkev|Kořínky|Obilí|Krtek zeleninu nejí, loví žížaly a larvy. Žížaly si ukládá živé do spíže pod zemí.
sa32|Které naše zvíře má v zimě bílou srst a černou špičku ocasu?|Hranostaj|Jezevec|Vydra|Plch|Hranostaj je v létě hnědý a na zimu zbělá, jen špička ocasu mu zůstane černá. Z jeho kožešiny se šily královské pláště.
sa33|Která šelma se vrátila do českých lesů?|Vlk|Tygr|Puma|Hyena|Vlky u nás lidé kdysi vyhubili a dnes se sem sami vracejí. Smečka je vlastně rodina, rodiče a jejich mláďata.
sa34|Která kočka žije volně na Šumavě a v Beskydech?|Rys|Puma|Serval|Gepard|Rys má na uších černé štětičky a uslyší i myš vzdálenou desítky metrů.
sa35|Co jelen každý rok shodí?|Paroží|Rohy|Kopyta|Zuby|Jelenovi naroste každý rok nové paroží, a to rychlostí i přes centimetr za den. Rohy krav a koz neodpadávají.
sa36|Jak se jmenuje samec srnky?|Srnec|Jelen|Daněk|Kamzík|Srna není jelenova manželka. Srnec a jelen jsou dva různé druhy zvířat.
sa37|Čím slon pije?|Nabere vodu chobotem|Namočí si uši|Vodu nepotřebuje|Pije jen déšť|Slon chobotem nepije jako brčkem. Nasaje do něj několik litrů vody a stříkne si je do tlamy.
sa38|K čemu slon mává velkýma ušima?|Aby se ochladil|Aby se vznesl|Aby zahnal lva|Aby lépe viděl|Uši slona jsou protkané žilkami. Když jimi mává, krev v nich se ochladí a s ní i celý slon.
sa39|Čeho se skutečně bojí sloni?|Včel|Myší|Motýlů|Žab|Sloni se vyhýbají včelám. V Africe proto lidé chrání pole plotem z úlů.
sa40|Jaké pruhy má zebra?|Každá jiné|Všechny stejné|Jen svislé|Jen na nohách|Každá zebra má jiný vzor pruhů. Pruhy hlavně matou ovády, takže na zebře skoro nepřistanou.
sa41|Který savec má roh z rohoviny jako naše nehty?|Nosorožec|Jelen|Slon|Mrož|Roh nosorožce je z keratinu, stejné látky, ze které máme nehty a vlasy.
sa42|Kde tráví hroch většinu dne?|Ve vodě|Na stromě|V noře|Na skále|Hroch se ve vodě schovává před sluncem a v noci vychází na pastvu. Plavat vlastně neumí, chodí po dně.
sa43|Co dělá lenochod asi jednou za týden?|Sleze ze stromu|Vykoupe se|Zpívá|Oholí se|Lenochod sleze ze stromu asi jednou za týden, jen aby si došel na záchod. V srsti mu rostou zelené řasy.
sa44|Kdo ve lví smečce nejčastěji loví?|Lvice|Lvíčata|Nejstarší lev|Nikdo, jedí trávu|Lvice loví společně a umějí kořist obklíčit. Lev svým řevem hlídá území a slyšet je i osm kilometrů daleko.
sa45|Který lidoop je člověku nejpříbuznější?|Šimpanz|Gorila|Orangutan|Gibon|Šimpanz má s člověkem společnou většinu genů. Umí si vyrobit klacík na lovení termitů.
sa46|Kde žijí ve volné přírodě lemuři?|Na Madagaskaru|V Austrálii|V Indii|V Brazílii|Všichni lemuři pocházejí z Madagaskaru. Lemur kata si ráno sedne čelem ke slunci a nahřívá si břicho jako při józe.
sa47|Jak spí delfín, aby se neutopil?|Jen půlkou mozku|Na břehu|Vůbec nespí|Na zádech|Delfínovi spí vždy jen polovina mozku. Druhá hlídá, aby se včas vynořil a nadechl.
sa48|Čím volá delfín svého kamaráda?|Zvláštním písknutím|Plesknutím ocasu|Blikáním očí|Bublinou z nosu|Každý delfín má vlastní písknutí, které funguje jako jméno. Ostatní ho podle něj volají.
sa49|Která velryba má dlouhý kel jako jednorožec?|Narval|Vorvaň|Keporkak|Kosatka|Kel narvala je zub, který roste ven skrz pysk. Dřív se prodával jako roh jednorožce.
sa50|Který z těchto savců se potápí nejhlouběji?|Vorvaň|Delfín|Vydra|Lachtan|Vorvaň se potápí i přes kilometr hluboko za krakaticemi a vydrží pod vodou asi hodinu.
sa51|Proč velryba vyfukuje gejzír?|Vydechuje|Umývá se|Loví ryby|Zdraví ostatní|Velryba dýchá plícemi jako my. Gejzír není proud vody, ale teplý dech, který se na vzduchu srazí v páru.
sa52|Co dělají surikaty, když ostatní hledají jídlo?|Jedna drží hlídku|Všechny spí|Zpívají|Staví věž|Hlídač surikat stojí na zadních a tiše popiskuje, že je klid. Při nebezpečí spustí poplach.
sa53|Které zvíře má trus ve tvaru kostek?|Vombat|Klokan|Koala|Ovce|Vombat má trus ve tvaru kostek. Hromádky kladené na kameny se tak neskutálejí a značí jeho území.
sa54|Jak se brání malý pásovec z Brazílie?|Svine se do koule|Vystříkne barvu|Vyleze na strom|Začne štěkat|Pásovec třípásý se svine tak pevně, že ho neotevře skoro žádná šelma. Byl i maskotem fotbalového mistrovství světa.
` },
        { id: 'mo', name: 'Život ve vodě', topic: 'biologie', lines: `
mo1|Kolik srdcí má chobotnice?|Tři|Jedno|Dvě|Osm|Chobotnice má tři srdce a modrou krev. Když plave, hlavní srdce se jí zastaví, a proto radši leze.
mo2|Kolik ramen má chobotnice?|Osm|Šest|Deset|Dvanáct|Většinu nervových buněk má chobotnice v ramenech, a tak každé z nich umí trochu myslet samo.
mo3|Co vypustí chobotnice, když se lekne?|Inkoust|Bubliny|Elektřinu|Písek|Oblak inkoustu lovce splete a chobotnice zatím uplave. Navíc mu na chvíli otupí čich.
mo4|U které ryby nosí mláďata ve vaku tatínek?|U mořského koníka|U mořského ďasa|U žraloka bílého|U pstruha potočního|U mořských koníků se o vajíčka stará samec. Nosí je ve vaku a malé koníky pak sám porodí.
mo5|Které z těchto zvířat není ryba?|Delfín|Žralok|Úhoř|Tuňák|Delfín je savec, dýchá vzduch a mláďata krmí mlékem. Ocasem mává nahoru a dolů, ryby do stran.
mo6|Z čeho má žralok kostru?|Z chrupavky|Z kostí|Z rohoviny|Z vápence|Žralok nemá v těle ani jednu pravou kost. Jeho kostra je z chrupavky, jakou máme v uchu.
mo7|Která ryba je největší na světě?|Žralok obrovský|Žralok bílý|Manta|Sumec velký|Žralok obrovský měří i přes dvanáct metrů, ale živí se drobným planktonem a lidem neublíží.
mo8|Co dýchají ryby pod vodou?|Kyslík z vody|Bublinky ze dna|Nic, zadrží dech|Vzduch ze zásoby|Ryba žene vodu přes žábry, které z ní vytáhnou rozpuštěný kyslík.
mo9|Podle čeho se pozná věk kapra?|Podle šupin|Podle očí|Podle zubů|Podle ocasu|Na rybí šupině přibývají kroužky jako letokruhy na stromě, v zimě husté a v létě řídké.
mo10|Která oranžová ryba s bílými pruhy je hrdinou filmu Hledá se Nemo?|Klaun očkatý|Bodlok|Skalára|Neonka|Klaun žije mezi žahavými chapadly sasanky. Chrání ho vrstva slizu a on za to sasanku brání.
mo11|Co je mořský korál?|Živočich|Rostlina|Kámen|Houba|Korálový útes staví miliony drobných živočichů. Ten největší u Austrálie je vidět i z oběžné dráhy.
mo12|Co medúze v těle chybí?|Mozek|Chapadla|Ústa|Žaludek|Medúza nemá mozek, srdce ani kosti. Přesto plave v mořích už přes 500 milionů let.
mo13|Co udělá mořská hvězdice, když přijde o rameno?|Doroste jí nové|Změní se v ježka|Přestane plavat|Uschne|Hvězdice nemá mozek ani krev a po dně chodí na stovkách malých přísavných nožek.
mo14|Kde vzniká perla?|V perlorodce|V korálu|V sopce|V rybí jikře|Perlorodka obaluje perletí cokoli, co ji uvnitř dráždí. Jedna perla jí trvá i několik let.
mo15|Jak krab obvykle chodí?|Do strany|Pozpátku|Jen dopředu|Po špičkách ocasu|Krabovi se nohy ohýbají do stran, takže bokem utíká mnohem rychleji než rovně.
mo16|Kde bydlí rak poustevníček?|V prázdné ulitě|V ptačím hnízdě|V bublině|Pod kůrou|Když poustevníčkovi začne být ulita těsná, přestěhuje se do větší. Někdy se jich přitom vystřídá celá řada.
mo17|Která ryba umí dát silnou elektrickou ránu?|Paúhoř|Kapr|Pstruh|Losos|Paúhoř z Amazonie dá ránu i přes 600 voltů, víc než dvojnásobek napětí v zásuvce.
mo18|Kam se losos vrací naklást jikry?|Do rodné řeky|Do hlubin moře|K rovníku|Do teplých jezer|Losos pozná rodnou řeku podle vůně vody. Cestou proti proudu přeskakuje i vodopády.
mo19|Která ryba se v ohrožení nafoukne jako balon?|Čtverzubec|Candát|Štika|Sardinka|Čtverzubec polkne spoustu vody a naráz je z něj pichlavá koule, kterou skoro nikdo nespolkne.
mo20|Která česká ryba má dlouhé vousy a je největší?|Sumec|Lipan|Pstruh|Okoun|Sumec velký dorůstá přes dva metry. Vousy v kalné vodě ochutnává a hmatá.
mo21|Co jí většina velkých velryb?|Drobný kril|Žraloky|Mořské řasy|Želvy|Plejtvák spolkne za den i několik tun krilu, korýšů menších než malíček.
mo22|Co někdy drží mořské vydry, když spí na hladině?|Tlapku kamarádky|Kus ledu|Rybí ocas|Vlastní uši|Vydry mořské se při spaní někdy drží za tlapky nebo se zabalí do chaluh, aby je proud neodnesl.
mo23|Na čem chodí mořský ježek?|Na přísavných nožkách|Na ploutvích po stranách|Na ocase|Na drápcích|Ježovka se pohybuje na tenkých přísavných nožkách mezi ostny a zuby má naspodu těla.
mo24|Který mořský tvor má oči velké jako talíř?|Krakatice obrovská|Delfín skákavý|Lachtan hřivnatý|Rejnok ostnatý|Krakatice obrovská má oči velké skoro jako fotbalový míč, aby v hlubině zahlédla vorvaně.
` },
        { id: 'pr', name: 'Pravěk', topic: 'biologie', lines: `
pr1|Co ukončilo dobu dinosaurů?|Dopad planetky|Velká povodeň|Lidští lovci|Hladoví savci|Planetka velká asi deset kilometrů dopadla před 66 miliony let do dnešního Mexika. Z dinosaurů přežili jen předci dnešních ptáků.
pr2|Který dinosaurus měl na hlavě tři rohy?|Triceratops|Stegosaurus|Diplodocus|Velociraptor|Triceratops měl jednu z největších hlav mezi suchozemskými zvířaty, i s límcem měřila přes dva metry.
pr3|Jak velký byl ve skutečnosti velociraptor?|Asi jako krocan|Jako dospělý kůň|Jako autobus|Jako myš|Velociraptor byl velký asi jako krocan a měl peří. Ve filmu Jurský park ho udělali mnohem větší.
pr4|Co znamená slovo dinosaurus?|Strašný ještěr|Velká noha|Starý drak|Ptačí bratr|Slovo dinosaurus vymyslel anglický vědec Richard Owen v 19. století z řeckých slov pro strašného ještěra.
pr5|Který dinosaurus měl na zádech velké kostěné desky?|Stegosaurus|Tyranosaurus|Triceratops|Diplodocus|Stegosaurus vážil několik tun, ale mozek měl velký jen asi jako citron.
pr6|Potkali se někdy dinosauři s lidmi?|Ne, nikdy|Ano, v Africe|Ano, v době ledové|Ano, v Egyptě|Mezi posledními velkými dinosaury a prvními lidmi je víc než 60 milionů let.
pr7|Ve kterém městě uchovávají sošku Věstonické venuše?|V Brně|V Praze|V Ostravě|V Plzni|Věstonická venuše je asi 29 tisíc let stará a patří k nejstarším věcem z pálené hlíny na světě.
pr8|Kdo byl mamut?|Chlupatý příbuzný slona|Obří medvěd|Vousatý nosorožec|Předek koně|Poslední mamuti žili na Wrangelově ostrově ještě v době, kdy v Egyptě už stály pyramidy.
pr9|Kde najdeš v Čechách nejvíc zkamenělých trilobitů?|Mezi Prahou a Plzní|Na Šumavě|V Jeseníkách|U Hodonína|Trilobiti žili v pravěkém moři, které bývalo i v místech dnešních Čech. Vypadali trochu jako velké stínky.
pr10|Co je jantar?|Zkamenělá pryskyřice|Žlutý druh skla|Vyhlazená kost|Ztuhlý med|V jantaru bývá uvězněný hmyz starý miliony let. Nejvíc jantaru se nachází u Baltského moře.
pr11|Čím kreslili lidé v pravěkých jeskyních?|Hlinkou a uhlím|Inkoustem|Olejovými barvami|Křídou a voskem|V jeskyni Lascaux ve Francii jsou koně a býci namalovaní asi před 17 tisíci lety.
pr12|Jak dlouhý byl zub tyranosaura i s kořenem?|Jako dlouhé pravítko|Jako tenká zápalka|Jako celý deštník|Jako školní guma|Zub tyranosaura měřil i s kořenem až 30 centimetrů a tyranosaurus jím drtil i kosti.
` },
        { id: 'ro', name: 'Stromy, rostliny a houby', topic: 'biologie', lines: `
ro1|Jak poznáš věk poraženého stromu?|Podle letokruhů|Podle počtu listů|Podle barvy kůry|Podle vůně|Každý rok přibude stromu jeden letokruh. Široký znamená dobrý rok, úzký sucho nebo chlad.
ro2|Díky čemu jsou listy zelené?|Díky chlorofylu|Díky mechu|Díky dešti|Díky modré obloze|Zelené barvivo chlorofyl chytá sluneční světlo a rostlina si s jeho pomocí vyrábí cukr z vody a vzduchu.
ro3|Proč listy na podzim zežloutnou?|Zmizí z nich zelená|Zmoknou v dešti|Zapráší se od cest|Obalí je žlutý pyl|Žlutá barviva jsou v listu celé léto. Ukážou se, až když z něj na podzim zmizí zelené.
ro4|Který český jehličnan na zimu opadá?|Modřín|Smrk|Borovice|Jedle|Modřín na podzim zezlátne a jehličí shodí. Na jaře mu naroste nové, světle zelené a měkoučké.
ro5|Co vyroste z žaludu?|Dub|Buk|Lípa|Javor|Dub může růst i tisíc let. Než mu narostou první žaludy, trvá to několik desítek let.
ro6|Kterému stromu patří bukvice?|Buku|Dubu|Borovici|Bříze|Bukvice jsou trojhranné oříšky. V roce, kdy se jich urodí hodně, mají v lese hostinu myši, ptáci i divočáci.
ro7|Který strom má bílou kůru?|Bříza|Dub|Smrk|Třešeň|Bílá kůra chrání břízu před sluncem, aby v zimě nepopraskala. Na jaře z břízy teče sladká míza.
ro8|Který strom je českým národním symbolem?|Lípa|Dub|Jabloň|Smrk|Lipové ratolesti jsou i na prezidentské vlajce. Z lipových květů se vaří voňavý čaj.
ro9|Který strom je nejvyšší na světě?|Sekvoj vždyzelená|Baobab|Smrk ztepilý|Kaštan jedlý|Nejvyšší sekvoj v Kalifornii měří přes 115 metrů, skoro dvakrát tolik co Petřínská rozhledna.
ro10|Který strom roste v Africe a ukládá vodu v kmeni?|Baobab|Topol|Lípa|Borovice|Baobab má v tlustém kmeni zásobu tisíců litrů vody a vypadá, jako by rostl kořeny vzhůru.
ro11|Která rostlina roste nejrychleji?|Bambus|Kaktus|Mrkev|Kopřiva|Některé bambusy vyrostou skoro o metr za jediný den. Bambus přitom není strom, ale tráva.
ro12|Proč má kaktus trny místo listů?|Aby šetřil vodou|Aby byl hezčí|Aby chytal ryby|Aby byl těžší|Trny kaktusu jsou přeměněné listy. Nevypařuje se z nich voda a ještě ho chrání před okousáním.
ro13|Která masožravá rostlina zaklapne listy jako past?|Mucholapka|Rosnatka|Láčkovka|Kopřiva|Mucholapka počítá doteky. Sklapne, až když se moucha dotkne citlivých chloupků dvakrát krátce po sobě.
ro14|Za čím se otáčí mladá slunečnice?|Za sluncem|Za větrem|Za Měsícem|Za včelami|Mladá slunečnice se otáčí za sluncem od východu na západ. Rozkvetlá už zůstane stát čelem k východu.
ro15|Čím pálí kopřiva?|Žahavými chloupky|Horkými listy|Trny na kořeni|Elektřinou|Chloupky kopřivy jsou křehké jako sklo a píchnou do kůže pálivou šťávu. Spařená kopřiva už nepálí.
ro16|Která červená houba s bílými tečkami je jedovatá?|Muchomůrka|Hřib|Liška|Bedla|Bílé tečky muchomůrky jsou zbytky plachetky, do které byla mladá houba zabalená. Déšť je umí i smýt.
ro17|Čím se živí houby v lese?|Spadaným listím a dřevem|Slunečním světlem|Drobnými broučky|Jen čistou vodou|Houba není rostlina ani zvíře. Její hlavní tělo je podhoubí pod zemí, plodnice je jako jablko na stromě.
ro18|Který kvítek kvete ještě na sněhu?|Sněženka|Kopretina|Vlčí mák|Pampeliška|Sněženka si v cibulce nese zásoby z minulého roku, a proto může vykvést dřív než ostatní.
ro19|Co vznikne z odkvetlé pampelišky?|Chmýří|Bobule|Šiška|Lusk|Každé chmýříčko pampelišky je padáček s jedním semínkem. Ve větru doletí i na druhý konec louky.
ro20|Kolik lístků má jetel, který prý nosí štěstí?|Čtyři|Tři|Dva|Osm|Čtyřlístek je vzácná odchylka. Připadá zhruba jeden na několik tisíc obyčejných trojlístků.
ro21|Která květina stála kdysi v Holandsku tolik co dům?|Tulipán|Růže|Karafiát|Kopretina|V 17. století stála v Nizozemsku cibulka vzácného tulipánu tolik co dům. Pak ceny za pár dní spadly.
ro22|Co je na jahodě skutečným plodem?|Malé nažky na povrchu|Červená dužina|Zelená stopka|Bílý střed|Jahoda je z botaniky vlastně zdužnatělé květní lůžko. Pravé plody jsou ty drobné nažky na povrchu.
ro23|Co je rajče podle botaniky?|Bobule|Kořen|List|Hlíza|Rajče je botanicky bobule, stejně jako borůvka nebo banán. V kuchyni mu ale říkáme zelenina.
ro24|Kterou část rostliny jíme, když chroupeme mrkev?|Kořen|Květ|Stonek|Semínko|Mrkev si do kořene ukládá zásoby na zimu. Původně bývala fialová nebo žlutá, oranžovou vyšlechtili lidé.
ro25|Co jsou brambory?|Hlízy pod zemí|Kořeny|Plody ze stromu|Semena|Brambora je hlíza, tedy zásobárna z podzemního stonku. Zelené brambory se nejedí, mají v sobě jed.
ro26|Odkud k nám přišly brambory, rajčata a kukuřice?|Z Ameriky|Z Číny|Z Afriky|Z Ruska|Brambory, rajčata, kukuřici, papriku i kakao poznala Evropa až po Kolumbových cestách.
ro27|Co dávají stromy do vzduchu a my to dýcháme?|Kyslík|Kouř|Helium|Písek|Stromy a další rostliny vyrábějí kyslík. Zhruba polovinu kyslíku na Zemi ale vyrobí drobné řasy v moři.
ro28|Kde je velký sklad semen z celého světa?|Na Špicberkách|Na Sahaře|Na Havaji|V Alpách|Na Špicberkách je hluboko ve skále uložený víc než milion vzorků semen, kdyby některá plodina ze světa zmizela.
ro29|Kde na kakaovníku rostou plody?|Přímo na kmeni|Na kořenech|Ve vodě|Pod listím na zemi|Plody kakaovníku rostou přímo na kmeni a v jednom bývá třicet až padesát bobů.
ro30|Z čeho se vyrábí papír?|Ze dřeva|Z písku|Z vlny|Ze slámy a hlíny|Z jednoho průměrného stromu je zhruba deset tisíc listů papíru, a proto má smysl papír třídit.
ro31|Kdo v lese dělá z listí novou půdu?|Houby a žížaly|Srny a zajíci|Ptáci a veverky|Motýli a vosy|V hrsti lesní půdy žije víc drobných tvorů, než je lidí na celé Zemi.
ro32|Která bylina přitahuje kočky?|Šanta|Máta|Kopr|Petržel|Šanta kočičí většinu koček rozdivočí, válejí se v ní a předou. Zhruba třetině koček je ale úplně jedno.
ro33|Který strom dává kaštany, ze kterých děti dělají zvířátka?|Jírovec|Dub|Buk|Ořešák|Jírovec maďal pochází z hor na Balkáně. S jedlým kaštanem není blízce příbuzný, jen má podobné plody.
` },
        { id: 'te', name: 'Lidské tělo', topic: 'biologie', lines: `
te1|Kolik zubů má dospělý člověk i se zuby moudrosti?|32|20|24|40|Děti mají jen 20 mléčných zubů. Zubní sklovina je nejtvrdší látka v celém lidském těle.
te2|Který sval pracuje celý život bez odpočinku?|Srdce|Biceps|Jazyk|Lýtko|Srdce udeří asi stotisíckrát za den a za život zvládne přes dvě miliardy úderů.
te3|Kde je v těle nejmenší kost?|V uchu|V nose|V malíčku|V krku|Nejmenší kost se jmenuje třmínek a měří jen asi tři milimetry. Přenáší zvuk dovnitř ucha.
te4|Která kost je v těle nejdelší?|Stehenní|Pažní|Lýtková|Klíční|Stehenní kost měří asi čtvrtinu výšky člověka a unese víc než stejně tlustý kus betonu.
te5|Kdo má víc kostí?|Miminko|Dospělý|Babička|Všichni stejně|Miminko má kolem 300 kostí a kůstek. Některé postupně srostou, a tak jich dospělý má jen 206.
te6|Který orgán je největší?|Kůže|Játra|Plíce|Žaludek|Kůže dospělého by rozložená zabrala skoro dva metry čtvereční, tedy asi jako velká deka.
te7|Jak dlouhé je tenké střevo?|Několik metrů|Asi 30 centimetrů|Asi 1 metr|Asi 50 metrů|Tenké střevo je složené do mnoha kliček, jinak by se do břicha nevešlo. Uvnitř má samé záhyby, aby stihlo vstřebat jídlo.
te8|Které prsty mají nejrychleji rostoucí nehty?|Prostředníky|Palce|Malíčky|Všechny stejně|Nehty na rukou rostou asi tři milimetry za měsíc, na nohou mnohem pomaleji.
te9|Který orgán spotřebuje v klidu asi pětinu energie?|Mozek|Žaludek|Oko|Kůže|Mozek váží jen kolem 1,4 kilogramu, ale spotřebuje zhruba pětinu všeho, co sníme.
te10|Co v oku určuje jeho barvu?|Duhovka|Čočka|Sítnice|Bělmo|Všechny modré oči mají málo barviva. Modré se jen zdají, podobně jako obloha.
te11|Kudy vstupuje do oka světlo?|Zornicí|Bělmem|Víčkem|Duhovkou|Zornice se ve tmě roztáhne a na světle stáhne. Zvětší se i při pohledu na někoho, koho má člověk rád.
te12|Co krev nabere v plicích a roznese po celém těle?|Kyslík|Zvuk|Světlo|Vápník z kostí|Červené krvinky vozí kyslík po celém těle. Jedna ho oběhne zhruba za minutu.
te13|Jakou barvu má krev bez kyslíku?|Tmavě červenou|Modrou|Zelenou|Bílou|Modrá krev v žilách je jen klam. Krev je vždycky červená, modře vypadají žíly přes kůži.
te14|Který smysl sídlí hlavně v jazyku?|Chuť|Zrak|Sluch|Hmat|Jazyk rozezná sladké, slané, kyselé, hořké a umami. Celou vůni jídla ale poznává nos.
te15|Proč při rýmě jídlo tolik nechutná?|Nefunguje čich|Bolí zuby|Ztuhne jazyk|Zmenší se žaludek|Většinu chuti jídla ve skutečnosti tvoří vůně. Zkus si při ochutnávání jablka zacpat nos.
te16|Co způsobuje škytavku?|Stažení bránice|Prasklá bublina|Studené nohy|Rychlé mrkání|Při škytavce se bránice sama prudce stáhne a hlasivky se zaklapnou. Škytají i miminka v bříšku.
te17|Kolik času prospí člověk za život?|Asi třetinu|Asi desetinu|Asi polovinu|Asi dvě třetiny|Mozek ve spánku nespí. Třídí zážitky a ukládá si, co se přes den naučil.
te18|Kdy mozek ukládá nejvíc z toho, co se naučil?|Ve spánku|Při jídle|Při běhu|Při zívání|Kdo se po učení dobře vyspí, pamatuje si víc než ten, kdo celou noc ponocoval.
te19|Co se stane, když vidíš někoho zívat?|Často zívneš taky|Začneš kýchat|Usneš|Přestaneš slyšet|Zívání je nakažlivé. Od svého člověka ho umí chytit dokonce i pes.
te20|Kterou rukou píše většina lidí?|Pravou|Levou|Oběma|Každý den jinou|Zhruba každý desátý člověk je levák. Levákem byl nejspíš i Leonardo da Vinci.
te21|Jaká je běžná teplota lidského těla?|Kolem 37 °C|Kolem 30 °C|Kolem 42 °C|Kolem 25 °C|Tělesná teplota se během dne mění, nejnižší bývá nad ránem a nejvyšší večer.
te22|Co tělu pomáhá, když má člověk horečku?|Bojovat s nemocí|Růst do výšky|Lépe vidět|Déle spát|Horečka není nemoc, ale obrana. Při vyšší teplotě se virům a bakteriím hůř daří.
te23|Krev které skupiny může při transfuzi dostat skoro každý?|Nula|AB|A|B|Krev skupiny 0 bez Rh faktoru se dává v nouzi, když není čas zjistit skupinu zraněného.
te24|Který český lékař popsal čtyři krevní skupiny?|Jan Janský|Jan Jesenius|Jan Evangelista Purkyně|Jaroslav Heyrovský|Jan Janský popsal roku 1907 čtyři krevní skupiny. Dárci krve dnes dostávají medaili s jeho jménem.
te25|Co mají jiné i jednovaječná dvojčata?|Otisky prstů|Barvu očí|Barvu vlasů|Krevní skupinu|Otisky prstů vznikají už před narozením a zůstanou stejné po celý život.
te26|Kolik vody je asi v těle dospělého člověka?|Přes polovinu váhy|Jen desetina váhy|Asi čtvrtina váhy|Skoro žádná|V dospělém člověku je kolem čtyřiceti litrů vody. Nejvíc jí mají v těle miminka.
te27|Co je v plicích na konci průdušek?|Plicní sklípky|Malé vločky|Šlachy|Chrupavky|V plicích jsou stovky milionů sklípků. Rozložené by zabraly podlahu velkého bytu.
te28|Kde se tvoří nové krvinky?|V kostní dřeni|V srdci|V žaludku|V plicích|Každou sekundu vznikne v kostní dřeni přes dva miliony nových červených krvinek.
te29|Co způsobuje, že nám kručí v břiše?|Přelévání šťáv a vzduchu|Hlasitý tlukot srdce|Rychlý růst kostí|Praskání páteře|V břiše kručí, když žaludek a střeva přelévají vzduch a šťávy. Ozývá se to nejvíc, když jsou prázdná.
te30|Který vitamin si kůže vyrobí na slunci?|D|C|A|B12|Vitamin D potřebují kosti. V zimě je u nás slunce málo, a tak ho lidé doplňují třeba rybami.
te31|Kde jsou v těle ledviny?|Vzadu u páteře|Nad srdcem|V krku|Za kolenem|Ledviny přefiltrují všechnu krev mnohokrát za den. Člověku stačí k životu i jedna.
te32|Která část těla nemá žádné cévy?|Rohovka oka|Ucho|Palec|Jazyk|Rohovka si bere kyslík přímo ze vzduchu. Díky tomu je průhledná a dá se dobře transplantovat.
te33|Proč nebolí stříhání vlasů?|Nemají nervy|Jsou moc tenké|Nůžky jsou studené|Jsou mokré|Vlas je nad kůží neživý, žije jen jeho kořínek. Za měsíc vlasy povyrostou asi o centimetr.
te34|Kolik vlasů denně běžně vypadne?|Asi 50 až 100|Žádný|Asi 2 až 5|Asi 5000|Na hlavě je kolem sto tisíc vlasů a každý vydrží několik let. Pak ho vystřídá nový.
te35|Který prst se umí postavit proti ostatním?|Palec|Malíček|Prsteníček|Ukazováček|Díky palci, který stojí proti ostatním prstům, udržíme tužku, jehlu i míč.
te36|Co se stane s výškou člověka přes den?|Trochu se zmenší|Vůbec se nezmění|Vyroste o 10 cm|Zmenší se o půlku|Ráno je člověk asi o centimetr vyšší než večer. Ploténky v páteři se ve dne stlačí a v noci zase nasají vodu.
te37|Kde má člověk rovnovážné ústrojí?|V uchu|V patě|V oku|V břiše|V uchu máme kanálky s tekutinou. Když se dlouho točíš, tekutina se točí dál, a proto se ti motá hlava.
te38|Kolik svalů má člověk?|Přes 600|Asi 50|Asi 100|Asi 5000|Člověk má přes 600 svalů a skoro všechny jsou po dvou, jeden vlevo a druhý vpravo. Jen v obličeji jich je kolem čtyřiceti.
` },
        { id: 've', name: 'Vesmír', topic: 'fyzika', lines: `
ve1|Která planeta je největší ve sluneční soustavě?|Jupiter|Saturn|Země|Neptun|Do Jupiteru by se vešlo přes tisíc Zemí. Jeho rudá skvrna je obří bouře, která trvá skoro dvě stě let.
ve2|Která planeta je nejblíž Slunci?|Merkur|Venuše|Mars|Země|Na Merkuru je ve dne přes 400 stupňů a v noci mrzne až minus 180, protože tam není vzduch, který by teplo udržel.
ve3|Na které planetě je největší horko?|Na Venuši|Na Merkuru|Na Marsu|Na Jupiteru|Na Venuši je přes 460 stupňů ve dne i v noci. Hustá atmosféra drží teplo jako poklička.
ve4|Které planetě se říká rudá?|Marsu|Neptunu|Uranu|Merkuru|Mars je červený od rzi. V jeho prachu a kamenech je hodně železa.
ve5|Která planeta má nejnápadnější prstence?|Saturn|Mars|Venuše|Země|Saturnovy prstence jsou z kusů ledu a kamení. Některé jsou jako zrnko písku, jiné velké jako dům.
ve6|Co je Slunce?|Hvězda|Planeta|Kometa|Měsíc|Slunce je obyčejná hvězda. Vypadá velké jen proto, že jsou ostatní hvězdy mnohem dál.
ve7|Jak dlouho k nám letí světlo ze Slunce?|Asi 8 minut|Asi 8 sekund|Asi 8 hodin|Asi 8 dní|Kdyby Slunce najednou zhaslo, zjistili bychom to až za osm minut.
ve8|Kolikrát větší průměr než Země má Slunce?|Asi 109krát|Asi 10krát|Asi 2krát|Asi 10 000krát|Do Slunce by se vešlo přes milion Zemí. Samo tvoří skoro všechnu hmotu sluneční soustavy.
ve9|Co způsobuje na Zemi střídání dne a noci?|Země se otáčí|Slunce zhasíná|Měsíc svítí|Země se kývá|Země se otočí kolem dokola za 24 hodin. Lidé v Česku se přitom řítí rychlostí přes tisíc kilometrů za hodinu.
ve10|Proč máme léto a zimu?|Zemská osa je nakloněná|Slunce slábne|Země se zastaví|Měsíc nás zastíní|Když se k Slunci naklání naše polokoule, máme léto. V Austrálii je v tu dobu zima.
ve11|Za jak dlouho oběhne Země kolem Slunce?|Za rok|Za den|Za měsíc|Za sto let|Oběh Země kolem Slunce trvá 365 dní a necelých šest hodin. Proto má skoro každý čtvrtý rok o den navíc.
ve12|Kdo jako první vstoupil na Měsíc?|Neil Armstrong|Jurij Gagarin|Buzz Aldrin|John Glenn|Stopy astronautů na Měsíci vydrží miliony let, protože tam nefouká vítr ani neprší.
ve13|Kdo byl prvním člověkem ve vesmíru?|Jurij Gagarin|Neil Armstrong|Vladimír Remek|Albert Einstein|Jurij Gagarin obletěl v roce 1961 celou Zemi za 108 minut. Domů se vrátil na padáku.
ve14|Který Čech letěl do vesmíru jako první?|Vladimír Remek|František Běhounek|Emil Holub|Jan Kašpar|Vladimír Remek letěl do vesmíru roku 1978 jako první člověk, který nebyl z USA ani ze Sovětského svazu.
ve15|Která zvířata jako první obletěla Zemi a vrátila se?|Psi|Kočky|Opice|Slepice|Fenky Bělka a Strelka obletěly Zemi v roce 1960. Strelka pak měla šest štěňat a jedno dostala dcera amerického prezidenta.
ve16|Proč vidíme z Měsíce pořád stejnou stranu?|Otočí se jednou za oběh|Vůbec se neotáčí|Druhá strana je průhledná|Zakrývá ho Slunce|Měsíc se kolem své osy otočí přesně za tu dobu, za jakou oběhne Zemi. Proto k nám ukazuje stále stejnou tvář.
ve17|Co na Zemi způsobuje příliv a odliv?|Hlavně Měsíc|Velryby|Vítr|Teplota vody|Měsíc přitahuje vodu v mořích. V kanadském zálivu Fundy se hladina zvedá až o šestnáct metrů.
ve18|Jak se jmenuje naše galaxie?|Mléčná dráha|Velký vůz|Andromeda|Orion|V Mléčné dráze je víc než sto miliard hvězd. Slunce obíhá její střed a jeden oběh mu trvá přes 200 milionů let.
ve19|Co je padající hvězda?|Zrnko z vesmíru|Hvězda, která zhasla|Ztracená družice|Odlesk Měsíce|Meteor bývá velký jen jako zrnko písku. Září, protože se vysoko nad námi prudce zahřeje.
ve20|Co má kometa, když se přiblíží ke Slunci?|Ohon|Prstence|Měsíc|Bouři|Kometa je špinavá koule ledu. Její ohon míří vždycky od Slunce, ať letí kamkoli.
ve21|Kterým směrem ukazuje Polárka?|Na sever|Na jih|Na východ|Na západ|Polárka stojí na obloze skoro na místě, a tak námořníkům po staletí ukazovala sever.
ve22|Ke kterému souhvězdí patří Velký vůz?|K Velké medvědici|K Malému medvědovi|K Velkému psu|K Severní koruně|Velký vůz je zadek a ocas Velké medvědice. Od jeho zadních kol se dá najít Polárka.
ve23|Proč je ve vesmíru ticho?|Není tam vzduch|Nic se tam nehýbe|Je tam moc tma|Je tam moc zima|Zvuk potřebuje něco, čím se šíří, třeba vzduch. Ve vesmíru by nikdo neslyšel ani výbuch.
ve24|Jak se astronauti pohybují po vesmírné stanici?|Vznášejí se|Jezdí na kolečkách|Skáčou jako klokani|Chodí jako doma|Astronauti se na stanici vznášejí, protože pořád volně padají kolem Země. Západ slunce vidí šestnáctkrát denně.
ve25|Jak spí astronauti na vesmírné stanici?|V pytlích u stěny|Na zemi|V houpací síti venku|Nespí vůbec|Astronaut se ve spacím pytli připne ke stěně. Jinak by se ve spánku vznášel a do něčeho narazil.
ve26|Jak dlouho trval let astronautů na Měsíc?|Asi 3 dny|Asi 3 hodiny|Asi 3 týdny|Asi 3 roky|Apollo 11 letělo k Měsíci přes tři dny. Autem by stejná cesta trvala skoro půl roku.
ve27|Která planeta se otáčí jakoby vleže na boku?|Uran|Mars|Země|Venuše|Uran je tak nakloněný, že se po své dráze skoro kutálí. Každý jeho pól má čtyřicet let světlo a čtyřicet let tmu.
ve28|Které těleso přestalo být v roce 2006 planetou?|Pluto|Neptun|Mars|Uran|O Plutu jako trpasličí planetě rozhodli astronomové v Praze. Na povrchu má světlou skvrnu ve tvaru srdce.
ve29|Co je černá díra?|Místo s obří přitažlivostí|Tunel do jiné galaxie|Stín velké planety|Planeta bez světla|Z černé díry neunikne ani světlo. Vznikne třeba tehdy, když se zhroutí obří hvězda.
ve30|Kdy je v noci na obloze vidět celý Měsíc?|Při úplňku|Při novu|V první čtvrti|Při zatmění Slunce|Mezi dvěma úplňky uplyne asi 29 a půl dne. Odtud se vzala i délka měsíce v kalendáři.
ve31|Co se stane při zatmění Slunce?|Zakryje ho Měsíc|Na chvíli zhasne|Zakryjí ho mraky|Zastíní ho Mars|Při úplném zatmění Slunce se ve dne setmí, ochladí a ptáci přestanou zpívat. Trvá jen pár minut.
ve32|Který dalekohled létá ve vesmíru?|Hubbleův|Galileův|Perkův|Tychonův|Hubbleův dalekohled obíhá Zemi od roku 1990. Nad vzduchem vidí hvězdy ostřeji než ze země.
ve33|Který vědec tvrdil, že Země obíhá kolem Slunce?|Mikuláš Koperník|Ptolemaios|Aristoteles|Hippokratés|Mikuláš Koperník vydal svou knihu až ke konci života. Do té doby si většina lidí myslela, že je Země uprostřed.
ve34|Kolik měsíců má Země?|Jeden|Dva|Čtyři|Žádný|Měsíc se od nás každý rok vzdálí skoro o čtyři centimetry, asi o tolik, o kolik vyrostou nehty.
` },
        { id: 'po', name: 'Počasí a Země', topic: 'geologie', lines: `
po1|Kde vzniká blesk?|V bouřkovém mraku|V jádru Země|Na vrcholcích hor|Na dně moře|Blesk zahřeje vzduch kolem sebe asi na 30 tisíc stupňů, to je mnohem víc, než má povrch Slunce.
po2|Proč vidíme blesk dřív, než slyšíme hrom?|Světlo je rychlejší|Hrom čeká na déšť|Hrom letí oklikou|Oči jsou blíž než uši|Mezi bleskem a hromem počítej vteřiny. Každé tři znamenají, že je bouřka asi kilometr daleko.
po3|Kolik barev se obvykle počítá v duze?|Sedm|Tři|Pět|Dvanáct|Duha je ve skutečnosti celý kruh. Ze země vidíme jen oblouk, z letadla se dá zahlédnout celá.
po4|Co je potřeba, aby vznikla duha?|Slunce a kapky vody|Sníh a mlha|Vítr a prach|Blesk a hrom|Duhu uvidíš, jen když máš slunce za zády. Kapky rozloží bílé světlo na barvy.
po5|Proč je obloha modrá?|Světlo se v ní rozptýlí|Odráží se v ní moře|Vesmír je modrý|Barví ji pára z oceánu|Vzduch rozhazuje modré světlo do všech stran víc než červené. Při západu k nám dorazí hlavně červené.
po6|Kolik cípů má sněhová vločka?|Šest|Pět|Sedm|Osm|Šesticípý tvar vločky dělají molekuly vody, které se v ledu skládají do šestiúhelníků.
po7|Co je mlha?|Mrak u země|Studený kouř|Vodní prach z moře|Pára z trávy|Mlha je obyčejný mrak, který leží na zemi. Kdo jde na horách mlhou, prochází se vlastně v oblacích.
po8|Který mrak přináší bouřky?|Kumulonimbus|Cirrus|Stratus|Mlha|Kumulonimbus vypadá jako kovadlina a může být vysoký i přes deset kilometrů.
po9|Co dělá kapalina v teploměru, když se oteplí?|Roztáhne se|Vypaří se|Zezelená|Ztuhne|Anders Celsius měl teploměr původně obráceně: voda u něj vřela při nule a mrzla při stovce.
po10|Co měří barometr?|Tlak vzduchu|Teplotu|Rychlost větru|Množství deště|Když barometr ukáže, že tlak vzduchu klesá, blíží se většinou horší počasí.
po11|Při kolika stupních mrzne čistá voda?|Při 0 °C|Při 10 °C|Při minus 20 °C|Při 100 °C|Slaná mořská voda mrzne až kolem minus dvou stupňů. Proto se v zimě silnice solí.
po12|Co se stane s vodou, když zmrzne?|Zvětší objem|Zmenší objem|Ztěžkne|Zmizí|Led je lehčí než voda, a proto na ní plave. Díky tomu ryby pod ledem přežijí zimu.
po13|Která z těchto pouští je nejsušší?|Atacama|Sahara|Gobi|Kalahari|V poušti Atacama v Chile jsou místa, kde nepršelo i celé desítky let.
po14|Kde na Zemi naměřili největší mráz?|V Antarktidě|Na Sibiři|V Grónsku|Na Aljašce|V Antarktidě naměřili na stanici Vostok skoro minus devadesát stupňů. Je tam přitom sucho jako na poušti.
po15|Co je polární záře?|Světlo vysoko ve vzduchu|Odraz velkého města|Záře hořící sopky|Světlo Měsíce v ledu|Polární záři rozsvítí částice ze Slunce, když narazí do vzduchu vysoko nad Zemí. Zelenou barvu dělá kyslík.
po16|Co je tornádo?|Prudce rotující vítr|Obrovská mořská vlna|Hustá pouštní mlha|Vír v hluboké řece|Tornádo vypadá jako trychtýř spuštěný z mraku. V nejsilnějších fouká vítr přes 300 kilometrů za hodinu.
po17|Co teče z vulkánu při výbuchu?|Láva|Rtuť|Horké bláto z moře|Ropa|Roztavené hornině pod zemí se říká magma, a teprve když vyteče ven, je to láva. Mívá kolem tisíce stupňů.
po18|Která česká hora bývala sopkou?|Říp|Sněžka|Praděd|Lysá hora|Říp je zbytek dávné sopky. Kámen v něm obsahuje magnetit, který na vrcholu mate střelku kompasu.
po19|Co nejčastěji způsobí zemětřesení?|Pohyb zemských desek|Silný vítr v horách|Prudká letní bouřka|Tání ledovců|Zemské desky se posouvají asi tak rychle, jak rostou nehty. Když se zaseknou a pak pohnou, země se zatřese.
po20|Co je tsunami?|Obří mořská vlna|Horký vítr|Písečná bouře|Japonský deštník|Tsunami vzniká nejčastěji po zemětřesení pod mořem a na širém moři letí rychle jako dopravní letadlo.
po21|Kolik povrchu Země pokrývá voda?|Skoro tři čtvrtiny|Asi polovinu|Asi čtvrtinu|Asi desetinu|Voda pokrývá asi 71 procent Země, ale pitné je z ní jen nepatrný zlomek.
po22|Jak vznikne krápník?|Kapáním vody v jeskyni|Mrznutím bláta|Otiskem kořenů|Stavbou netopýrů|Krápník roste ze stropu dolů a pod ním druhý odspodu. Za sto let přibude často jen centimetr.
po23|Který kámen plave na vodě?|Pemza|Žula|Mramor|Křemen|Pemza je ztuhlá sopečná pěna plná bublin. Lidé si s ní brousí ztvrdlou kůži na patách.
po24|Co je nejtvrdší přírodní materiál?|Diamant|Žula|Železo|Zlato|Diamant je ze stejného prvku jako tuha v tužce, z uhlíku. Jen jsou v něm atomy jinak poskládané.
po25|Ze kterého kamene je písek na pláži nejčastěji?|Z křemene|Z uhlí|Z čediče|Ze soli|Písek vzniká, když vítr a voda miliony let drolí skály. Zrnko písku může být starší než dinosauři.
po26|Který český drahokam je tmavě červený?|Granát|Smaragd|Safír|Akvamarín|Český granát se těží hlavně v Českém středohoří. Celou soupravu šperků z něj měla i Ulrika, do které se zamiloval básník Goethe.
po27|Který zelený kámen vznikl dopadem meteoritu?|Vltavín|Smaragd|Malachit|Jantar|Vltavín je přírodní sklo. Vznikl před skoro 15 miliony let, když v Německu dopadl velký meteorit.
po28|Kde na Zemi je nejhlubší místo v moři?|V Mariánském příkopu|U pobřeží Kréty|V Baltském moři|Pod Severním pólem|Mariánský příkop je hluboký skoro jedenáct kilometrů. Celý Mount Everest by v něm zmizel.
po29|Co je oko hurikánu?|Klidné místo uprostřed|Nejsilnější vítr|První mrak|Blesk v moři|V oku hurikánu je skoro bezvětří a může tam svítit slunce. Nejhorší vítr je těsně kolem něj.
po30|Podle čeho dostává jméno vítr?|Podle toho, odkud vane|Podle toho, kam vane|Podle barvy mraků|Podle dne v týdnu|Severní vítr vane od severu, a proto u nás většinou přináší chlad.
` },
        { id: 'ze', name: 'Svět', topic: 'zemepis', lines: `
ze1|Který oceán je největší?|Tichý|Atlantský|Indický|Severní ledový|Do Tichého oceánu by se vešly všechny světadíly dohromady. Jméno mu dal mořeplavec Magalhães, protože ho zastihl klidný.
ze2|Která hora je nejvyšší na světě?|Mount Everest|K2|Mont Blanc|Kilimandžáro|Mount Everest měří 8 849 metrů a pořád trochu roste, protože se do sebe tlačí dvě zemské desky.
ze3|Který stát má největší rozlohu?|Rusko|Kanada|Čína|USA|Rusko zabírá jedenáct časových pásem. Když na jednom konci vstávají, na druhém jdou spát.
ze4|Který stát je nejmenší na světě?|Vatikán|Monako|San Marino|Lichtenštejnsko|Vatikán má rozlohu asi jako 60 fotbalových hřišť a celý leží uvnitř Říma.
ze5|Jaké je hlavní město Austrálie?|Canberra|Sydney|Melbourne|Perth|Canberra vznikla jako kompromis, protože se o titul hlavního města hádaly Sydney a Melbourne.
ze6|Jaké je hlavní město Kanady?|Ottawa|Toronto|Montreal|Vancouver|V Ottawě v zimě zamrzne kanál Rideau a lidé po něm bruslí do práce i do školy.
ze7|Jaké je hlavní město Turecka?|Ankara|Istanbul|Antalya|Izmir|Ankara je hlavním městem od roku 1923. Istanbul je větší a leží na dvou světadílech zároveň.
ze8|Jaké je hlavní město Brazílie?|Brasília|Rio de Janeiro|São Paulo|Salvador|Brasílii postavili za pár let uprostřed vnitrozemí. Z výšky půdorys centra připomíná letadlo.
ze9|Jaké je hlavní město Švýcarska?|Bern|Curych|Ženeva|Basilej|Bern má ve znaku medvěda a skuteční medvědi v něm žijí ve výběhu u řeky.
ze10|Jaké je hlavní město Maroka?|Rabat|Casablanca|Marrákeš|Fes|Rabat leží u Atlantského oceánu. Casablanca, kterou zná každý z filmu, je větší, ale hlavní není.
ze11|Které město leží na dvou světadílech?|Istanbul|Atény|Káhira|Moskva|Istanbulem prochází průliv Bospor. Na jednom břehu je Evropa a na druhém Asie.
ze12|Které město má místo ulic hlavně kanály?|Benátky|Milán|Vídeň|Madrid|Benátky stojí na víc než stovce ostrůvků a na milionech dřevěných kůlů zaražených do dna.
ze13|Která řeka teče přes Káhiru?|Nil|Eufrat|Niger|Amazonka|Nil je dlouhý víc než 6 600 kilometrů. Bez jeho vody by v Egyptě byla skoro jen poušť.
ze14|Která řeka nese nejvíc vody na světě?|Amazonka|Nil|Dunaj|Volha|Amazonka nese víc vody než několik dalších největších řek dohromady. Žijí v ní i růžoví delfíni.
ze15|Která řeka protéká čtyřmi hlavními městy?|Dunaj|Rýn|Labe|Visla|Dunaj protéká Vídní, Bratislavou, Budapeští a Bělehradem. Víc hlavních měst nemá žádná řeka.
ze16|Která řeka teče Londýnem?|Temže|Seina|Rýn|Tibera|Temže v Londýně stoupá a klesá s přílivem i o sedm metrů, i když je moře ještě daleko.
ze17|Která poušť je největší horkou pouští světa?|Sahara|Gobi|Kalahari|Atacama|Sahara je skoro tak velká jako celé USA. Kdysi byla zelená a žili v ní hroši.
ze18|Který stát má na vlajce javorový list?|Kanada|Rakousko|Finsko|Libanon|Kanaďané z javorů získávají sladký sirup. Na jeden litr je potřeba kolem čtyřiceti litrů mízy.
ze19|Který stát má na vlajce červený kruh na bílém poli?|Japonsko|Čína|Jižní Korea|Vietnam|Červený kruh na japonské vlajce je Slunce. Japonci své zemi říkají země vycházejícího slunce.
ze20|Který stát má jako jediný vlajku, která není čtyřúhelník?|Nepál|Indie|Maroko|Peru|Vlajka Nepálu je ze dvou trojúhelníků nad sebou, které připomínají i vrcholy Himálaje.
ze21|Ve kterém státě stojí pyramidy v Gíze?|V Egyptě|V Mexiku|V Řecku|V Iráku|Cheopsova pyramida byla skoro čtyři tisíce let nejvyšší stavbou, jakou lidé postavili.
ze22|Ve kterém státě najdeš Machu Picchu?|V Peru|V Mexiku|V Chile|V Argentině|Machu Picchu postavili Inkové vysoko v Andách bez kola a bez železných nástrojů.
ze23|Ve kterém městě stojí Tádž Mahal?|V Ágře|V Dillí|V Bombaji|V Kalkatě|Tádž Mahal dal postavit indický císař jako památník své milované ženě. Bílý mramor se podle světla mění.
ze24|Ve kterém městě stojí na hoře Corcovado obří socha Krista?|V Riu de Janeiru|V Buenos Aires|V Mexiku|V Barceloně|Socha Krista nad Riem je vysoká 30 metrů a blesk ji zasáhne několikrát za rok.
ze25|Kde stojí socha Svobody?|V New Yorku|V Chicagu|V Londýně|V Bostonu|Sochu Svobody darovali Američanům Francouzi. Připlula po moři rozebraná ve více než 200 bednách.
ze26|Ve kterém městě je Eiffelova věž?|V Paříži|V Lyonu|V Bruselu|V Marseille|Eiffelova věž v horku povyroste až o patnáct centimetrů, protože se železo teplem roztáhne.
ze27|Která země vypadá na mapě jako bota?|Itálie|Španělsko|Norsko|Řecko|Italská bota jako by kopala do ostrova Sicílie. Na něm je Etna, nejvyšší činná sopka Evropy.
ze28|Kde jsou slavné fjordy?|V Norsku|V Polsku|V Itálii|V Maďarsku|Norské fjordy vyhloubily ledovce a pak je zalilo moře. Nejdelší z nich měří přes 200 kilometrů.
ze29|Který ostrov má gejzíry a sopky a leží v Atlantiku?|Island|Malta|Srí Lanka|Kréta|Na Islandu ohřívají domy i chodníky horkou vodou ze země. Slovo gejzír pochází právě odtud.
ze30|Který ostrov je největší na světě?|Grónsko|Madagaskar|Island|Nová Guinea|Většinu Grónska pokrývá led silný i tři kilometry. Žije tam méně lidí než ve Zlíně.
ze31|Která dvojice světadílů leží na jedné velké pevnině?|Evropa a Asie|Afrika a Austrálie|Asie a Antarktida|Evropa a Austrálie|Evropa a Asie spolu tvoří Eurasii, největší pevninu světa. Hranici mezi nimi tvoří třeba pohoří Ural.
ze32|Které hlavní město leží nejblíž Praze?|Vídeň|Berlín|Bratislava|Varšava|Z Prahy do Vídně je to vzdušnou čarou jen asi 250 kilometrů, do Berlína asi 280.
ze33|Která dvě hlavní města jsou si v Evropě velmi blízko?|Vídeň a Bratislava|Praha a Varšava|Paříž a Madrid|Řím a Atény|Mezi Vídní a Bratislavou je asi 55 kilometrů a jezdí mezi nimi i lodě po Dunaji.
ze34|Jakým jazykem se mluví v Brazílii?|Portugalsky|Španělsky|Brazilsky|Anglicky|V Brazílii se mluví portugalsky, protože ji kdysi osídlili Portugalci. Většina sousedů mluví španělsky.
ze35|Čím se platí v Japonsku?|Jeny|Dolary|Rupiemi|Librami|Japonská pětijenová mince má uprostřed dírku a nosí se pro štěstí.
ze36|Čím se platí ve Velké Británii?|Librami|Eury|Dolary|Franky|Anglická libra se kdysi dělila na 20 šilinků a jeden šilink na 12 pencí.
ze37|Kdo jsou původní obyvatelé Nového Zélandu?|Maorové|Aztékové|Inuité|Zuluové|Maorové připluli na Nový Zéland na velkých kánoích. Jejich bojový tanec haka znáš z ragby.
ze38|Která země vyváží nejvíc kávy?|Brazílie|Finsko|Itálie|Egypt|Skoro třetina všech kávových zrn na světě pochází z Brazílie.
ze39|Kde leží pohoří Himálaj?|V Asii|V Africe|V Evropě|V Jižní Americe|V Himálaji je deset ze čtrnácti nejvyšších hor světa. Jméno znamená v sanskrtu příbytek sněhu.
ze40|Kde jsou Andy?|V Jižní Americe|V Asii|V Africe|V Austrálii|Andy jsou nejdelší pohoří na souši, táhnou se podél celé Jižní Ameriky asi sedm tisíc kilometrů.
ze41|Která hora je nejvyšší v Africe?|Kilimandžáro|Etna|Olymp|Elbrus|Kilimandžáro stojí skoro na rovníku, a přesto má na vrcholu sníh a led.
ze42|Který průplav spojuje Středozemní a Rudé moře?|Suezský|Panamský|Korintský|Kielský|Bez Suezského průplavu by lodě z Asie do Evropy musely obeplout celou Afriku.
ze43|Ve které vodě se skoro nedá potopit?|V Mrtvém moři|V Baltu|V Balatonu|V Bajkalu|Mrtvé moře je skoro desetkrát slanější než oceán, a tak tě nadnáší jako korek.
ze44|Které jezero je nejhlubší na světě?|Bajkal|Balaton|Ženevské|Viktoriino|Bajkal je hluboký přes 1 600 metrů a žijí v něm tuleni, i když je moře přes tisíc kilometrů daleko.
ze45|Která země je známá větrnými mlýny a zčásti leží níž než moře?|Nizozemsko|Švýcarsko|Rakousko|Albánie|Asi čtvrtina Nizozemska leží níž než moře. Před vodou ji chrání hráze a duny.
ze46|Který stát tvoří tisíce ostrovů včetně Jávy a Bali?|Indonésie|Indie|Austrálie|Thajsko|Indonésie má přes 17 tisíc ostrovů a víc než sto činných sopek.
ze47|Která řeka vyhloubila Grand Canyon?|Colorado|Mississippi|Amazonka|Missouri|Grand Canyon je místy hluboký přes 1 800 metrů. Řeka ho hloubila miliony let.
ze48|Ve kterém ročním období slaví Vánoce v Austrálii?|V létě|V zimě|Na podzim|Na jaře|Austrálie leží na jižní polokouli. V prosinci je tam horko a Santa tam někdy přijede na surfu.
ze49|Kudy vede rovník?|V půli mezi póly|Přes sever Evropy|Těsně kolem pólu|Přes Londýn|Na rovníku trvá den i noc po celý rok skoro přesně dvanáct hodin.
ze50|Který světadíl leží kolem jižního pólu?|Antarktida|Austrálie|Afrika|Asie|V Antarktidě nikdo nežije natrvalo, jen se tam střídají vědci. Česká stanice tam nese jméno Gregora Mendela.
` },
        { id: 'ce', name: 'Česko', topic: 'zemepis', lines: `
ce1|Která hora je nejvyšší v Česku?|Sněžka|Praděd|Lysá hora|Klínovec|Sněžka měří 1 603 metrů. Přes její vrchol vede hranice a na polské straně stojí budova jako tři talíře.
ce2|Která řeka je v Česku nejdelší?|Vltava|Labe|Morava|Ohře|Vltava měří přes 430 kilometrů. U Mělníka se vlévá do Labe, i když je tam delší než ono.
ce3|Kde pramení Vltava?|Na Šumavě|V Krkonoších|V Beskydech|V Jeseníkách|Teplá Vltava pramení na svahu Černé hory na Šumavě ve výšce přes 1 170 metrů.
ce4|Kde pramení Labe?|V Krkonoších|Na Šumavě|V Krušných horách|V Orlických horách|Pramen Labe v Krkonoších zdobí znaky měst, kterými řeka protéká cestou až do Severního moře.
ce5|Který rybník je v Česku největší?|Rožmberk|Svět|Bezdrev|Máchovo jezero|Rybník Rožmberk postavil v 16. století Jakub Krčín. Jeho hráz pomohla ochránit kraj i při velkých povodních.
ce6|Které město je v Česku druhé největší?|Brno|Ostrava|Plzeň|Olomouc|V Brně bijí poledne už v jedenáct hodin, na památku toho, jak město odolalo Švédům.
ce7|Čím je známá Plzeň?|Pivem|Vínem|Porcelánem|Perníkem|Světlý ležák uvařili poprvé v Plzni roku 1842. Dnes se podle něj vaří většina piv na světě.
ce8|Které město proslavil perník?|Pardubice|Ostrava|Liberec|Zlín|Pardubice jsou známé perníkem i Velkou pardubickou, jedním z nejtěžších dostihů v Evropě.
ce9|Ve kterém městě začala sláva Baťových bot?|Ve Zlíně|V Brně|V Ostravě|V Jihlavě|Baťův mrakodrap ve Zlíně měří přes sedmdesát metrů a kancelář šéfa v něm jezdila nahoru a dolů jako výtah.
ce10|Kde se koná filmový festival s cenou Křišťálový glóbus?|V Karlových Varech|V Praze|Ve Zlíně|V Mariánských Lázních|Karlovarským pramenům se říká zřídla. Nejslavnější z nich, Vřídlo, tryská až dvanáct metrů vysoko.
ce11|Jak se jmenuje nejstarší most v Praze?|Karlův|Čechův|Palackého|Mánesův|Na Karlově mostě stojí třicet soch a sousoší. Dlouho se mu říkalo jen Kamenný nebo Pražský most.
ce12|Kdo se na pražském orloji objeví každou celou hodinu?|Apoštolové|Čerti|Čeští králové|Trpaslíci|Pražský orloj ukazuje čas už od roku 1410 a patří k nejstarším orlojům, které na světě ještě jdou.
ce13|Kde jsou uložené české korunovační klenoty?|Na Pražském hradě|Na Karlštejně|Na Vyšehradě|V Národním muzeu|Dveře ke korunovačním klenotům mají sedm zámků a klíče k nim drží sedm různých lidí.
ce14|Který hrad nechal Karel IV. postavit pro klenoty?|Karlštejn|Křivoklát|Pernštejn|Bezděz|Stěny kaple svatého Kříže na Karlštejně jsou vykládané broušenými drahokamy a zlatem.
ce15|Kde najdeš propast Macocha?|V Moravském krasu|V Českém ráji|Na Šumavě|V Krkonoších|Macocha je hluboká přes 138 metrů a na jejím dně teče podzemní říčka Punkva.
ce16|Kde stojí Pravčická brána?|V Českém Švýcarsku|V Českém ráji|V Jeseníkách|Na Vysočině|Pravčická brána je největší přírodní pískovcový most v Evropě, široký je přes 26 metrů.
ce17|Co najdeš v Adršpachu?|Pískovcové skály|Mořskou pláž|Sopečný kráter|Ledovec|Skály v Adršpachu vznikly na dně pravěkého moře. Jmenují se třeba Milenci nebo Homole cukru.
ce18|Kde jsou proslulé dvě věže Trosky?|V Českém ráji|Na Šumavě|Na Moravě u Znojma|V Krušných horách|Hrad Trosky stojí na dvou sopečných komínech. Vyšší věži se říká Panna a nižší Baba.
ce19|Který český národní park je největší?|Šumava|Krkonoše|Podyjí|České Švýcarsko|Na Šumavě roste i Boubínský prales a v tichých lesích tam žije vzácný tetřev hlušec.
ce20|Které zvíře má Česko ve znaku?|Lva|Sokola|Medvěda|Draka|Český lev má dva ocasy. Moravu ve velkém znaku zastupuje kostkovaná orlice a Slezsko černá.
ce21|Jaké barvy má česká vlajka?|Bílou, červenou a modrou|Bílou, zelenou a modrou|Žlutou, červenou a černou|Bílou, zelenou a červenou|Modrý klín přibyl na vlajce v roce 1920, aby se nepletla s vlajkou Polska.
ce22|Jak začíná česká hymna?|Kde domov můj|Čechy krásné|Nad Tatrou sa blýska|Ach synku, synku|Kde domov můj je píseň z divadelní hry Fidlovačka. Hudbu složil František Škroup.
ce23|Kdo napsal slova české hymny?|Josef Kajetán Tyl|Karel Hynek Mácha|Jan Neruda|Božena Němcová|Tyl napsal hymnu jako obyčejnou písničku do divadla. V původní hře ji zpíval slepý houslista Mareš.
ce24|Která památka v Kutné Hoře je zasvěcená patronce horníků?|Chrám svaté Barbory|Chrám svatého Víta|Kostel svaté Ludmily|Kostel svatého Mikuláše|Kutná Hora zbohatla na stříbře. Razily se tam pražské groše, kterými se platilo po celé Evropě.
ce25|Které české město má zámek s medvědy v příkopu?|Český Krumlov|Telč|Litomyšl|Kroměříž|Medvědi v Krumlově připomínají italský rod Orsini, za jehož příbuzné se Rožmberkové vydávali. Orsa je italsky medvědice.
ce26|U kterého města se zvedá Ještěd?|U Liberce|U Olomouce|U Tábora|U Chebu|Hotel s vysílačem na Ještědu navázal tvarem na vrchol hory. Architekt Karel Hubáček za něj dostal světovou cenu.
ce27|Kde pěstují u nás nejvíc vína?|Na jižní Moravě|V Krkonoších|Na Šumavě|Na Ostravsku|Na jižní Moravě je přes devadesát procent českých vinic. Révu tam prý dovezli už staří Římané.
ce28|Kterou plodinou je známý Žatec?|Chmelem|Mákem|Cibulí|Kukuřicí|Žatecký chmel dává pivu jemnou hořkost. Popínavá rostlina vyroste i přes sedm metrů vysoko.
ce29|Co se na jaře staví uprostřed vesnice?|Májka|Sněhulák|Strašák|Betlém|Májka je vysoký ozdobený kmen. Chlapci ji hlídají, aby ji v noci neporazili kluci ze sousední vesnice.
ce30|Který průvod masek chodí vesnicí na konci zimy?|Masopust|Dožínky|Posvícení|Hody|Masopust je veselí před půstem. Masky z Hlinecka jsou na seznamu UNESCO a patří k nim i kobyla, kominík nebo slaměný.
ce31|Kdo podle pověsti přivedl Čechy na horu Říp?|Praotec Čech|Kníže Krok|Bruncvík|Svatý Václav|Praotec Čech prý z Řípu ukázal na zemi, která oplývá mlékem a strdím. Strdí znamená med.
ce32|Která kněžna podle pověsti předpověděla slávu Prahy?|Libuše|Drahomíra|Ludmila|Eliška|Libuše si podle pověsti vzala Přemysla Oráče. Našli ho, jak oře se dvěma strakatými voly.
ce33|Kdo spí podle pověsti v hoře Blaník?|Rytíři|Obři|Draci|Trpaslíci|Blaničtí rytíři prý vyjedou, až bude české zemi nejhůř. V čele pojede svatý Václav na bílém koni.
ce34|Která přehrada u nás zadržuje nejvíc vody?|Orlík|Slapy|Vranov|Nechranice|Orlík na Vltavě zadrží přes 700 milionů metrů krychlových vody. Voda tu sahá skoro až k zámku.
ce35|Čím se proslavil Jablonec nad Nisou?|Bižuterií|Perníkem|Rybníky|Tvarůžky|Skleněné korálky a šperky z Jablonce se vozí do celého světa. Razí se tam i české mince.
ce36|Odkud pocházejí tvarůžky?|Z Olomoucka|Z Karlových Varů|Ze Šumavy|Z Ostravy|Olomoucké tvarůžky se dnes vyrábějí v Lošticích. Mají výraznou vůni a skoro žádný tuk.
ce37|Které české město leží na soutoku Labe a Vltavy?|Mělník|Kolín|Děčín|Ústí nad Labem|Z mělnického zámku je vidět soutok i vinice. Révu sem nechal z Burgundska přivézt už Karel IV.
ce38|Co nejraději sbírají Češi v lesích?|Houby|Mušle|Kaštany|Lanýže|Houbařů je v Česku tolik, že za rok nasbírají desítky tisíc tun hub. V mnoha zemích lidé houby v lese vůbec nesbírají.
ce39|Kdo je patronem české země?|Svatý Václav|Svatý Mikuláš|Svatý Martin|Svatý Valentýn|Svátek svatého Václava je 28. září a slaví se jako Den české státnosti. Jeho socha na koni stojí v Praze.
ce40|Ve kterém městě stojí vila Tugendhat?|V Brně|V Praze|V Ostravě|V Opavě|Velké okno vily Tugendhat umí celé zajet do podlahy. Jednu stěnu má z vzácného kamene onyxu.
ce41|Které z těchto měst leží nejvíc na východě?|Ostrava|Plzeň|Praha|Liberec|V Ostravě se dá sfárat do hornického muzea a vylézt na starou vysokou pec v Dolních Vítkovicích.
ce42|Kterou barvu u nás pěší turistické značky nemají?|Fialovou|Červenou|Modrou|Žlutou|Česko má přes 40 tisíc kilometrů značených cest. Pěší trasy se značí červeně, modře, zeleně a žlutě.
` },
        { id: 'hi', name: 'Historie', topic: 'historie', lines: `
hi1|Kdo dal postavit Velkou čínskou zeď?|Čínští císaři|Mongolové|Japonci|Římané|Velkou čínskou zeď stavěli a opravovali přes dva tisíce let. Pouhým okem z Měsíce vidět není, to je pověra.
hi2|Kdo byl pochovaný v egyptských pyramidách?|Faraoni|Gladiátoři|Kupci|Otroci|Do Cheopsovy pyramidy dali stavitelé přes dva miliony kamenných kvádrů.
hi3|Jakou hlavu měla egyptská bohyně Bastet?|Kočičí|Sokolí|Šakalí|Krokodýlí|Egypťané uctívali bohyni Bastet s kočičí hlavou. Kočky jim taky chránily zásoby obilí před myšmi.
hi4|Jakému písmu se říká hieroglyfy?|Egyptskému|Římskému|Čínskému|Řeckému|Hieroglyfy rozluštil Francouz Champollion díky Rosettské desce, na které byl tentýž text třemi písmy.
hi5|Čím psali lidé ve starém Egyptě na papyrus?|Perem z rákosu|Tužkou|Bílou křídou|Husím brkem|Papyrus se vyráběl z rostliny, která roste na břehu Nilu. Odtud pochází i slovo papír.
hi6|Kde vznikly olympijské hry?|V Řecku|V Římě|V Egyptě|Ve Francii|První známé olympijské hry byly v roce 776 před naším letopočtem. Závodilo se v jediném běhu.
hi7|Co se dělo v římském Koloseu?|Zápasy gladiátorů|Volby císaře|Trhy s ovocem|Zkoušky z latiny|Koloseum pojalo kolem 50 tisíc diváků a mělo i plátěnou střechu, která je chránila před sluncem.
hi8|Jakým jazykem mluvili staří Římané?|Latinsky|Řecky|Italsky|Španělsky|Z latiny vznikla italština, francouzština i španělština. Lékaři a botanici ji používají dodnes.
hi9|Který vojevůdce přešel Alpy se slony?|Hannibal|Napoleon|Caesar|Alexandr Veliký|Hannibal z Kartága vedl přes zasněžené Alpy desítky slonů, aby překvapil Řím.
hi10|Které město zasypal roku 79 Vesuv?|Pompeje|Řím|Neapol|Benátky|V Pompejích se pod popelem dochovaly malby, chléb v peci i nápis: pozor, pes.
hi11|Kdo jezdil na dlouhých lodích s dračí hlavou?|Vikingové|Římané|Egypťané|Indiáni|Vikingové dopluli do Ameriky asi pět set let před Kolumbem. Rohy na helmách ale nenosili.
hi12|Kdo doplul roku 1492 do Ameriky?|Kryštof Kolumbus|Marco Polo|James Cook|Vasco da Gama|Kolumbus hledal cestu do Indie a do smrti věřil, že ji našel. Proto se původním obyvatelům říkalo indiáni.
hi13|Čí výprava jako první obeplula svět?|Magalhãesova|Kolumbova|Cookova|Drakeova|S Magalhãesem vyplulo pět lodí. Kolem celého světa doplula jen jedna, Victoria, a cesta jí trvala skoro tři roky.
hi14|Kdo cestoval z Benátek až do Číny?|Marco Polo|Emil Holub|Kryštof Kolumbus|Leonardo da Vinci|Marco Polo strávil na cestách čtyřiadvacet let. Své příběhy pak nadiktoval spoluvězni.
hi15|Který český cestovatel zkoumal jih Afriky?|Emil Holub|Jan Žižka|Karel Čapek|František Křižík|Emil Holub vystavil svou africkou sbírku v Praze i ve Vídni a mnoho věcí pak rozdal školám a muzeím.
hi16|Kteří dva Čechoslováci projeli svět v autě Tatra?|Hanzelka a Zikmund|Voskovec a Werich|Laurin a Klement|Svěrák a Uhlíř|Hanzelka a Zikmund vyjeli v roce 1947 a v Tatře 87 projeli Afriku i Latinskou Ameriku.
hi17|Kdo založil pražskou univerzitu?|Karel IV.|Rudolf II.|Václav IV.|Přemysl Otakar II.|Univerzita Karlova z roku 1348 je nejstarší ve střední Evropě. Tehdy se tam učilo latinsky.
hi18|Který císař zval na Pražský hrad alchymisty a hvězdáře?|Rudolf II.|Karel IV.|Josef II.|František Josef I.|Císař Rudolf II. choval v Praze lvy a tygry a sbíral obrazy, hodiny a podivuhodné kameny.
hi19|Kdo vedl husity do bitev?|Jan Žižka|Jan Hus|Jiří z Poděbrad|Albrecht z Valdštejna|Jan Žižka velel, i když oslepl. Jeho vojáci bránili vozovou hradbu a sám prý neprohrál jedinou bitvu.
hi20|Kdo přišel s háčky a čárkami v češtině?|Jan Hus|Karel Čapek|Josef Jungmann|Karel IV.|Spis, který místo spřežek zavádí nad písmena tečky, se připisuje Janu Husovi. Z teček jsou dnešní háčky.
hi21|Který český král chtěl mír pro celou Evropu?|Jiří z Poděbrad|Jan Lucemburský|Václav II.|Rudolf II.|Jiří z Poděbrad poslal v 15. století po Evropě posly s návrhem smlouvy, aby spolu králové neválčili.
hi22|Kterému panovníkovi se říká Otec vlasti?|Karlu IV.|Josefu II.|Přemyslu Otakarovi I.|Jiřímu z Poděbrad|Karel IV. mluvil pěti jazyky a podle zkoumání kostí měřil přes 170 centimetrů, na svou dobu dost.
hi23|Která císařovna zavedla povinnou školu pro děti?|Marie Terezie|Zita|Alžběta Bavorská|Kateřina Veliká|Od roku 1774 měly v českých zemích chodit do školy všechny děti, i dívky. Marie Terezie jich sama měla šestnáct.
hi24|Co se stalo při pražské defenestraci roku 1618?|Vyhodili pány z okna|Shořelo divadlo|Vybrali krále|Postavili hrad|Z okna Pražského hradu vyhodili dva místodržící a písaře. Všichni tři přežili.
hi25|Kdo roku 1805 zvítězil v bitvě u Slavkova?|Napoleon|Ruský car|Rakouský císař|Turecký sultán|U Slavkova nedaleko Brna stáli proti Napoleonovi ruský car a rakouský císař. Proto se jí říká bitva tří císařů.
hi26|Kdo byl prvním československým prezidentem?|T. G. Masaryk|Edvard Beneš|Václav Havel|Emil Hácha|Prezident Masaryk přijal jméno Garrigue po své ženě Charlottě, Američance.
hi27|Ve kterém roce vzniklo Československo?|1918|1938|1948|1968|Československo vzniklo 28. října 1918. Dodnes je to státní svátek.
hi28|Čemu se říká sametová revoluce?|Změně v listopadu 1989|Módě ze sametu|Stávce krejčích|Vzniku republiky|Lidé v listopadu 1989 na náměstích cinkali klíči na znamení, že starému režimu odzvonilo.
hi29|Kdo se stal prezidentem na konci roku 1989?|Václav Havel|Alexander Dubček|Václav Klaus|Ludvík Svoboda|Václav Havel psal divadelní hry. První dny na Hradě prý jezdil po dlouhých chodbách na koloběžce.
hi30|Co spojovalo starou Čínu s Evropou?|Hedvábná stezka|Jantarová stezka|Suezský průplav|Orient expres|Po Hedvábné stezce putovalo na velbloudech hedvábí, koření i papír. Cesta trvala i víc než rok.
hi31|Co hledali středověcí alchymisté?|Kámen mudrců|Kořen štěstí|Studnu přání|Černou perlu|Kámen mudrců měl měnit olovo ve zlato. Jeden alchymista při hledání zlata přišel na to, jak v Evropě vyrobit porcelán.
hi32|Čím se ve středověku psalo na pergamen?|Husím brkem|Plnicím perem|Tužkou|Křídou|Pergamen je z jemné kůže. Na jednu velkou knihu bylo potřeba celé stádo telat nebo ovcí.
hi33|Kdo nosil brnění a sloužil svému pánovi?|Rytíř|Mnich|Kupec|Písař|Celé plátové brnění vážilo kolem 25 kilogramů. Rytíř v něm uměl běhat i sám nasednout na koně.
hi34|Kdo byl samuraj?|Japonský válečník|Čínský kuchař|Indický princ|Mongolský pastýř|Samuraj nosil dva meče, dlouhý a krátký. Kromě boje se učil i psát básně.
hi35|Kdo byli Aztékové?|Obyvatelé Mexika|Obyvatelé Indie|Římští vojáci|Polární lovci|Aztékové pili hořkou čokoládu s chilli a kakaovými boby se u nich dalo platit.
hi36|Který francouzský král si říkal Král Slunce?|Ludvík XIV.|Napoleon|Karel Veliký|František I.|Ludvík XIV. vládl přes 72 let, déle než kterýkoli jiný evropský král. Nechal si postavit zámek Versailles.
hi37|Která královna vládla Británii v 19. století skoro 64 let?|Viktorie|Alžběta I.|Anna|Marie Stuartovna|Podle královny Viktorie se jmenují vodopády, jezero i celá doba, viktoriánská Anglie.
hi38|Ve které zemi začala průmyslová revoluce?|V Británii|V Číně|V Rusku|V Řecku|V Británii začaly stroje poháněné párou příst a tkát za stovky lidí. Kolem továren vyrostla velká města.
hi39|Která slavná loď narazila roku 1912 na ledovec?|Titanic|Santa María|Mayflower|Bounty|Titanic měřil 269 metrů, víc než dvě fotbalová hřiště za sebou. Jeho vrak leží skoro čtyři kilometry hluboko.
hi40|Co rozdělovalo Berlín od roku 1961?|Zeď|Řeka|Průplav|Les|Berlínská zeď padla v listopadu 1989. Její pomalované kousky dnes najdeš v muzeích po celém světě.
` },
        { id: 'vy', name: 'Vynálezy a věda', topic: 'technika', lines: `
vy1|Kdo vymyslel slovo robot?|Josef Čapek|Jan Neruda|Alois Jirásek|Jules Verne|Slovo robot poradil Josef Čapek svému bratrovi Karlovi pro divadelní hru R.U.R. Vzniklo ze slova robota.
vy2|Kdo vynalezl měkké kontaktní čočky?|Otto Wichterle|Jan Janský|Josef Ressel|Emil Škoda|První čočky odlil Otto Wichterle o Vánocích doma na strojku z dětské stavebnice Merkur.
vy3|Kdo vynalezl lodní šroub?|Josef Ressel|František Křižík|Prokop Diviš|Emil Kolben|Josef Ressel, rodák z Chrudimi, pracoval jako lesník a lodní šroub zkoušel v přístavu Terst.
vy4|Který Čech postavil jeden z prvních bleskosvodů?|Prokop Diviš|Josef Ressel|Jan Perner|Karel Klíč|Kněz Prokop Diviš postavil svůj bleskosvod v Příměticích u Znojma roku 1754.
vy5|Který český vynálezce zdokonalil obloukovou lampu?|František Křižík|Josef Ressel|Prokop Diviš|Otto Wichterle|František Křižík postavil i první elektrickou tramvaj v Praze a světelnou fontánu na Výstavišti.
vy6|Co poprvé vyrobili v Dačicích?|Kostkový cukr|Zubní kartáček|Kapesník|Žvýkačku|Kostky cukru vymyslel ředitel cukrovaru Jakub Kryštof Rad. Jeho žena se totiž prý zranila při sekání cukrové homole.
vy7|Kdo vynalezl telefon a nechal si ho patentovat?|Alexander Graham Bell|Thomas Alva Edison|Nikola Tesla|Samuel Morse|První věta do telefonu zněla: pane Watsone, přijďte sem, chci vás vidět.
vy8|Kdo vynalezl fonograf, první přístroj na záznam zvuku?|Thomas Alva Edison|Guglielmo Marconi|James Watt|Alfred Nobel|Edison do fonografu nejdřív zarecitoval dětskou říkanku o Mary a jehňátku.
vy9|Kdo vynalezl dynamit?|Alfred Nobel|Albert Einstein|Louis Pasteur|Isaac Newton|Alfred Nobel odkázal svůj majetek na ceny pro ty, kdo nejvíc prospěli lidstvu. Předávají se každý rok v prosinci.
vy10|Kdo vylepšil parní stroj tak, že poháněl továrny?|James Watt|Isaac Newton|Karl Benz|George Eastman|Podle Jamese Watta se jmenuje jednotka výkonu. Najdeš ji na každé žárovce a varné konvici.
vy11|Kdo jako první řídil letadlo s motorem?|Bratři Wrightové|Bratři Grimmové|Bratři Čapkové|Bratři Montgolfierové|První motorový let trval roku 1903 jen dvanáct sekund a letadlo uletělo 37 metrů.
vy12|V čem vzlétli úplně první lidé, roku 1783 v Paříži?|V horkovzdušném balonu|Ve vzducholodi s vrtulí|V letadle z plátna|V raketě|Balon bratří Montgolfierů si napřed vyzkoušeli ovce, kachna a kohout. Všichni přistáli v pořádku.
vy13|Který český letec letěl roku 1911 z Pardubic do Prahy?|Jan Kašpar|František Křižík|Emil Holub|Vladimír Remek|Jan Kašpar přistál po hodině a půl v Chuchli. Jeho letadlo visí v Národním technickém muzeu.
vy14|Kdo zavedl v Evropě knihtisk?|Johannes Gutenberg|Martin Luther|Mikuláš Koperník|Johann Sebastian Bach|Gutenberg skládal stránku z kovových písmenek. Dřív se každá kniha musela opsat rukou.
vy15|Kde vznikl papír, porcelán i střelný prach?|V Číně|V Řecku|V Egyptě|Ve Španělsku|Číňané vynalezli i kompas. Střelným prachem nejdřív plnili ohňostroje.
vy16|Co vynalezl Samuel Morse pro posílání zpráv?|Abecedu teček a čárek|Poštovní známku|Mobilní telefon|Tajný inkoust|Nejkratší znak v Morseově abecedě má písmeno E, jen jednu tečku, protože je v angličtině nejčastější.
vy17|Který signál v morseovce volá o pomoc?|SOS|OKO|ABC|TAM|SOS jsou tři tečky, tři čárky a tři tečky. Vybrali ho proto, že se snadno pozná.
vy18|Kdo sestrojil první automobil na benzin?|Karl Benz|Henry Ford|Enzo Ferrari|James Watt|Bertha Benzová vyjela s manželovým autem na první delší výlet na světě a benzin dokupovala v lékárně.
vy19|Která česká automobilka začínala výrobou jízdních kol?|Škoda|Tatra|Avia|Praga|Václav Laurin a Václav Klement začali v Mladé Boleslavi opravovat a vyrábět jízdní kola. Auta přišla až později.
vy20|Kdo objevil penicilin?|Alexander Fleming|Louis Pasteur|Robert Koch|Marie Curie|Flemingovi se v misce s bakteriemi usadila plíseň a bakterie kolem ní zmizely. Tak začala antibiotika.
vy21|Co se děje s mlékem při pasterizaci?|Krátce se zahřeje|Zmrazí se na kost|Osladí se cukrem|Stlačí se do kostky|Pasterizace se jmenuje po Louisi Pasteurovi. Přišel na to, že teplo zničí bakterie, a vymyslel i očkování proti vzteklině.
vy22|Která vědkyně dostala dvě Nobelovy ceny?|Marie Curie-Skłodowská|Ada Lovelace|Florence Nightingale|Jane Goodall|Marie Curie-Skłodowská objevila polonium a radium. Její sešity jsou radioaktivní dodnes.
vy23|Kdo podle vyprávění přišel na gravitaci díky jablku?|Isaac Newton|Galileo Galilei|Albert Einstein|Archimédes|Potomci jabloně, pod kterou Newton přemýšlel, rostou i v dnešních botanických zahradách.
vy24|Který vědec prý vyskočil z vany a volal heuréka?|Archimédes|Sokrates|Pythagoras|Aristoteles|Archimédes pochopil, že ponořené těleso vytlačí vodu podle svého objemu. Heuréka znamená: našel jsem.
vy25|Který vědec je známý vzorcem E = mc²?|Albert Einstein|Isaac Newton|Niels Bohr|Nikola Tesla|Albert Einstein nerad nosil ponožky. Říkal, že se v nich na palci stejně vždycky udělá díra.
vy26|Co zkoumal Gregor Mendel v Brně na hrachu?|Dědičnost|Hnojení půdy|Rychlost klíčení|Škůdce rostlin|Mendel vypěstoval tisíce rostlin hrachu a zjistil, jak se vlastnosti předávají z rodičů na děti.
vy27|Kdo sestavil tabulku chemických prvků?|Dmitrij Mendělejev|Alfred Nobel|Jaroslav Heyrovský|Alessandro Volta|Mendělejev nechal v tabulce prázdná místa pro prvky, které ještě nikdo neznal. Později se opravdu našly.
vy28|Který Čech získal Nobelovu cenu za chemii?|Jaroslav Heyrovský|Jaroslav Seifert|Otto Wichterle|Karel Čapek|Heyrovský vynalezl polarografii, která ukáže, co všechno je rozpuštěné v kapalině.
vy29|Čím se inspiroval vynálezce suchého zipu?|Lopuchem v srsti psa|Pavučinou v koutě|Rybí šupinou|Kočičím jazykem|Švýcar George de Mestral se na chlupaté kuličky lopuchu podíval mikroskopem a uviděl na nich drobné háčky.
vy30|Co je střelka v kompasu?|Malý magnet|Zlatý drátek|Kousek mědi|Skleněná jehla|Střelka kompasu je malý magnet. Otáčí se podle Země, která se sama chová jako obří magnet.
vy31|Co znamená zkratka LED na žárovce?|Svítivá dioda|Lehká elektrická deska|Lampa s energií dne|Ledové světlo|LED žárovka spotřebuje zhruba osmkrát méně elektřiny než stará žárovka s vláknem.
vy32|Co znamenají písmena www na začátku adresy?|Celosvětová síť|Velký webový server|Web pro všechny|Wi-Fi|Web vymyslel v roce 1989 Angličan Tim Berners-Lee ve švýcarské laboratoři, aby si vědci mohli sdílet texty.
vy33|Který hlodavec dal jméno věci u počítače?|Myš|Křeček|Potkan|Veverka|První počítačová myš z roku 1964 byla ze dřeva a měla jedno tlačítko.
vy34|Jak se jmenuje zápis čísel jen z jedniček a nul?|Dvojková soustava|Desítková soustava|Morseova abeceda|Římské číslice|Počítač ukládá všechno jako jedničky a nuly, i fotky a písničky. Osm takových míst je jeden bajt.
` },
        { id: 'ci', name: 'Čísla a jednotky', topic: 'fyzika', lines: `
ci1|Kolik je tucet?|Dvanáct|Deset|Dvacet|Šest|Dvanáctka se skvěle dělí na poloviny, třetiny i čtvrtiny. Proto se vejce i talíře počítaly na tucty.
ci2|Kolik je kopa?|Šedesát|Sto|Čtyřicet|Dvanáct|Kopa je pět tuctů. Na kopy se dřív počítala vejce a na trhu se to tak občas říká dodnes.
ci3|Kolik je mandel?|Patnáct|Deset|Dvacet|Padesát|Čtyři mandele dají jednu kopu. Na mandele se kdysi počítaly snopy obilí na poli.
ci4|Kolik je veletucet?|144|24|100|1 000|Veletucet je dvanáct tuctů. Prodávaly se na něj třeba tužky a knoflíky.
ci5|Kolik sekund má jedna hodina?|3 600|60|600|36 000|Hodina má šedesát minut kvůli starým Babyloňanům, kteří počítali po šedesáti.
ci6|Kolik dní má přestupný rok?|366|365|364|360|Přestupný den je 29. února. Kdo se tehdy narodí, má narozeniny v kalendáři jednou za čtyři roky.
ci7|Který měsíc má nejméně dní?|Únor|Duben|Listopad|Červen|Únor býval u starých Římanů poslední měsíc roku, a tak na něj zbylo nejméně dní.
ci8|Kolik stěn má krychle?|Šest|Čtyři|Osm|Dvanáct|Na hrací kostce dávají protilehlé strany dohromady vždycky sedm.
ci9|Kolik nul má milion?|Šest|Pět|Sedm|Devět|Jeden Američan opravdu napočítal nahlas do milionu. Trvalo mu to 89 dní, skoro celé léto.
ci10|Kolik stupňů má pravý úhel?|90|45|100|180|Když napneš provaz do trojúhelníku se stranami 3, 4 a 5 metrů, vznikne přesný pravý úhel. Hodí se to třeba na stavbě.
ci11|Kolik stupňů mají dohromady úhly trojúhelníku?|180|90|270|360|Když trojúhelníku utrhneš rohy a přiložíš je k sobě, vznikne rovná čára.
ci12|Kolik je přibližně číslo pí?|3,14|1,41|2,72|6,28|Číslo pí má za čárkou nekonečně mnoho číslic. Svátek má 14. března, protože se v Americe píše 3/14.
ci13|Které číslo je jediné sudé prvočíslo?|2|4|6|1|Prvočíslo se dá dělit jen jedničkou a samo sebou. Prvočísla nikdy nekončí, vždycky existuje větší.
ci14|Jak se římsky napíše padesát?|L|C|D|X|Římané neměli číslici pro nulu. Nula k nám přišla z Indie přes arabské učence.
ci15|Jak se římsky napíše číslo devět?|IX|XI|VIV|IXX|Menší římská číslice před větší se odečítá. Na starých hodinách ale často bývá čtyřka jako IIII.
ci16|Kolik váží litr vody?|Jeden kilogram|Dva kilogramy|Půl kilogramu|Pět kilogramů|Litr vody váží kilogram, protože se podle něj kilogram kdysi určil. Voda v plné vaně váží jako dva dospělí lidé.
ci17|Kolik metrů má kilometr?|1 000|100|500|10 000|Slovo kilo znamená tisíc. Metr kdysi určili jako desetimiliontinu cesty od pólu k rovníku.
ci18|Kolik gramů je dvacet deka?|200|20|2 000|2|Deka se říká hlavně ve střední Evropě. Ve Francii nebo v Anglii by v obchodě nerozuměli.
ci19|Kolik má metrák kilogramů?|100|10|50|1 000|Dospělý kůň váží kolem pěti metráků a slon africký i šedesát.
ci20|V čem se udává rychlost lodí?|V uzlech|V loktech|V barelech|V karátech|Námořníci kdysi pouštěli do vody provaz s uzly a počítali, kolik jich proběhne rukama.
ci21|V čem se udává hmotnost diamantů?|V karátech|V uzlech|V palcích|V decibelech|Karát je pětina gramu. Jméno má po semínku rohovníku, kterým se kdysi drahokamy vážily.
ci22|Čím se měří síla zvuku?|Decibely|Kilogramy|Metry|Litry|Šepot má kolem 30 decibelů a rockový koncert přes sto. Delší hluk nad 85 decibelů už sluchu škodí.
ci23|Kolik centimetrů měří palec na úhlopříčce televize?|Asi 2,5|Asi 1|Asi 5|Asi 10|Palec je přesně 2,54 centimetru. Mezi starými mírami podle těla byla i stopa, loket a sáh.
ci24|Co je rychlejší než všechno ostatní?|Světlo|Zvuk|Raketa|Vítr|Světlo oběhne za jedinou sekundu Zemi víc než sedmkrát.
ci25|Kolik kilometrů uletí zvuk za tři sekundy?|Asi jeden|Asi deset|Asi sto|Asi pět|Ve vodě letí zvuk čtyřikrát rychleji než ve vzduchu a slábne pomaleji. Velryby se proto slyší na obrovskou dálku.
ci26|Co ve vzduchoprázdnu dopadne dřív, peříčko, nebo kladivo?|Obojí naráz|Kladivo|Peříčko|Nic, vznášejí se|Astronaut David Scott pustil na Měsíci najednou kladivo a peříčko. Dopadly ve stejnou chvíli.
ci27|Co přitahuje magnet?|Železo|Zlato|Dřevo|Hliník|Když magnet rozlomíš, získáš dva menší magnety a každý bude mít zase severní a jižní pól.
ci28|Co je tekutý kov ve starých teploměrech?|Rtuť|Olovo|Stříbro|Cín|Rtuť je jediný kov, který je za běžné teploty tekutý. Je jedovatá, a tak se dnes do teploměrů nedává.
ci29|Který kov na vzduchu zezelená?|Měď|Zlato|Hliník|Olovo|Socha Svobody je z mědi. Původně byla hnědá a zezelenala za několik desítek let.
ci30|Co je v bublinách perlivé vody?|Oxid uhličitý|Kyslík|Helium|Dusík|Bublinky v perlivé vodě jsou oxid uhličitý. Stejný plyn vydechujeme i my a v těstě na buchty ho dělá droždí.
ci31|Čím se plní balonky, které odletí?|Heliem|Kyslíkem|Oxidem uhličitým|Vodní párou|Helium je lehčí než vzduch. Hodně ho je ve Slunci a jméno má právě po něm, řecky helios.
ci32|Kterého plynu je ve vzduchu nejvíc?|Dusíku|Kyslíku|Helia|Vodíku|Dusíku je ve vzduchu 78 procent a kyslíku 21. Z pytlíku brambůrků tě taky ofoukne dusík.
ci33|Jakou značku má zlato v chemii?|Au|Zl|Ag|Go|Zlato je tak kujné, že z jednoho gramu jde vytepat plátek větší než půl metru čtverečního.
ci34|Co je z chemického pohledu H₂O?|Voda|Sůl|Cukr|Vzduch|V jedné kapce vody je víc molekul než zrnek písku na velké pláži.
ci35|Proč plave velká loď ze železa?|Je uvnitř dutá|Je natřená voskem|Drží ji magnety|Má plachty|Loď plave, dokud vytlačí tolik vody, kolik sama váží. Plná koule ze železa by se potopila hned.
` },
        { id: 'um', name: 'Umění a stavby', topic: 'umeni', lines: `
um1|Kdo namaloval obraz Mona Lisa?|Leonardo da Vinci|Michelangelo|Raffael|Rembrandt|Mona Lisa visí v pařížském Louvru. Nemá skoro žádné obočí a je menší, než většina lidí čeká.
um2|Kdo namaloval Slunečnice a Hvězdnou noc?|Vincent van Gogh|Claude Monet|Pablo Picasso|Paul Cézanne|Vincent van Gogh za života prodal jen pár obrazů. Dnes patří k nejdražším na světě.
um3|Kdo vyzdobil strop Sixtinské kaple?|Michelangelo|Leonardo da Vinci|Donatello|Caravaggio|Michelangelo maloval strop Sixtinské kaple čtyři roky ve stoje s hlavou zakloněnou dozadu.
um4|Který malíř je známý kubismem a obrazem Guernica?|Pablo Picasso|Salvador Dalí|Henri Matisse|Edvard Munch|Picasso uměl kreslit dřív, než pořádně mluvil. Jeho první slovo prý bylo tužka.
um5|Který český malíř maloval plakáty se secesními dívkami?|Alfons Mucha|Josef Lada|Mikoláš Aleš|Max Švabinský|Mucha se proslavil přes noc plakátem pro herečku Sarah Bernhardt. Namaloval i první československé známky.
um6|Kdo nakreslil kocoura Mikeše a obrázky ke Švejkovi?|Josef Lada|Alfons Mucha|Ondřej Sekora|Zdeněk Miler|Josef Lada od dětství viděl jen na jedno oko, a přesto se stal jedním z nejmilejších českých malířů.
um7|Kdo nakreslil Krtečka?|Zdeněk Miler|Adolf Born|Josef Lada|Jiří Trnka|Zdeněk Miler prý na krtka přišel, když v lese zakopl o krtinu. Krtečkovi půjčily hlas malířovy dcery.
um8|Kdo namaloval vodní lekníny ve své zahradě?|Claude Monet|Vincent van Gogh|Paul Gauguin|Andy Warhol|Monet maloval lekníny skoro třicet let ve své zahradě v Giverny, i když už špatně viděl.
um9|Kdo namaloval obraz Výkřik?|Edvard Munch|Gustav Klimt|Pablo Picasso|Claude Monet|Munch namaloval Výkřik ve více verzích. Napadl ho při západu slunce u fjordu v Oslu.
um10|Kdo namaloval Polibek plný zlata?|Gustav Klimt|Alfons Mucha|Salvador Dalí|Rembrandt|Gustav Klimt používal na obrazy opravdové plátky zlata. Jeho táta byl rytec zlata.
um11|Který malíř maloval roztékající se hodiny?|Salvador Dalí|Rembrandt|Claude Monet|Josef Lada|Tekoucí hodiny Dalího prý napadly, když se díval na sýr rozteklý na slunci.
um12|Které barvy smícháš, aby vznikla zelená?|Modrou a žlutou|Červenou a žlutou|Modrou a červenou|Bílou a červenou|Lidské oko rozliší víc odstínů zelené než kterékoli jiné barvy.
um13|Které barvy smícháš, aby vznikla oranžová?|Červenou a žlutou|Modrou a žlutou|Červenou a modrou|Zelenou a bílou|Slovo oranžová je podle pomeranče. Francouzsky se pomeranč řekne orange.
um14|Kdo vytesal sochu Davida ve Florencii?|Michelangelo|Auguste Rodin|Antonio Canova|Leonardo da Vinci|David je vysoký přes pět metrů a je z jednoho kusu mramoru, který předtím jiní sochaři pokazili.
um15|Kdo vytvořil sochu svatého Václava v Praze?|Josef Václav Myslbek|František Bílek|Auguste Rodin|Olbram Zoubek|Myslbek pracoval na soše svatého Václava přes třicet let. Koni byl předlohou hřebec Ardo.
um16|Co je mozaika?|Obraz z malých kousků|Socha z hlíny|Malba na hedvábí|Tištěný plakát|Mozaika z kamínků vydrží tisíce let. Římané jimi zdobili podlahy a u vchodu mívali i obrázek psa.
um17|Co je freska?|Malba do vlhké omítky|Obraz z barevného písku|Socha vytesaná z ledu|Kresba měkkou tužkou|Malíř fresky musí být rychlý. Barva se spojí s omítkou jen dřív, než uschne.
um18|Jak se jmenuje umění skládání z papíru?|Origami|Ikebana|Karate|Haiku|Kdo podle japonské tradice poskládá tisíc papírových jeřábů, tomu se splní přání.
um19|Kterému domu v Praze se přezdívá Ginger a Fred?|Tančící dům|Obecní dům|Petschkův palác|Veletržní palác|Tančící dům dostal přezdívku Ginger a Fred podle slavné taneční dvojice z filmů.
um20|Kdo navrhl barcelonský chrám Sagrada Família?|Antoni Gaudí|Gustave Eiffel|Le Corbusier|Jan Kaplický|Sagradu Famílii začali stavět roku 1882. Sloupy uvnitř se větví jako stromy v lese.
um21|Ve kterém městě stojí nejslavnější šikmá věž?|V Pise|V Římě|V Benátkách|V Miláně|Věž v Pise se začala naklánět už při stavbě, protože stojí na měkké půdě. Nahoru vede skoro 300 schodů.
um22|Který stavební sloh má lomené oblouky a vysoká okna?|Gotika|Baroko|Renesance|Románský sloh|Gotické katedrály mají chrliče v podobě příšer. Z tlam jim teče dešťová voda ze střechy.
` },
        { id: 'hu', name: 'Hudba', topic: 'hudba', lines: `
hu1|Kdo složil Mou vlast s Vltavou?|Bedřich Smetana|Antonín Dvořák|Leoš Janáček|Bohuslav Martinů|Smetana skládal Mou vlast, když už vůbec neslyšel. Hudbu si jen představoval v hlavě.
hu2|Kdo složil operu Rusalka?|Antonín Dvořák|Bedřich Smetana|Leoš Janáček|Zdeněk Fibich|Dvořák miloval lokomotivy a holuby. Na pražské nádraží chodil opisovat čísla vlaků.
hu3|Který skladatel byl zázračné dítě a psal už v pěti letech?|W. A. Mozart|Antonio Vivaldi|Richard Wagner|Johann Strauss|Mozart měl Prahu rád a operu Don Giovanni tu poprvé uvedl roku 1787 ve Stavovském divadle.
hu4|Kdo složil Devátou symfonii s Ódou na radost?|Ludwig van Beethoven|Johann Sebastian Bach|Joseph Haydn|Franz Schubert|Beethoven byl při premiéře Deváté úplně hluchý. K potlesku publika ho museli otočit.
hu5|Kdo složil Čtvero ročních dob?|Antonio Vivaldi|Wolfgang Amadeus Mozart|Giuseppe Verdi|Georg Friedrich Händel|Vivaldi byl kněz a kvůli barvě vlasů se mu říkalo Zrzavý kněz. V Jaru jsou slyšet ptáci i bouřka.
hu6|Kdo napsal balet Labutí jezero a Louskáčka?|Petr Iljič Čajkovskij|Frédéric Chopin|Giuseppe Verdi|Igor Stravinskij|V Louskáčkovi hraje nástroj celesta, který zní jako zvonečky. Čajkovskij ho tajně objednal z Paříže.
hu7|Který skladatel sbíral moravské písničky a napsal Její pastorkyňu?|Leoš Janáček|Bedřich Smetana|Josef Suk|Jaroslav Ježek|Janáček si do not zapisoval i mluvu lidí na ulici. Jeho Liška Bystrouška vznikla podle obrázků v novinách.
hu8|Kolik strun má obyčejná kytara?|Šest|Čtyři|Pět|Osm|Kytarové struny bývaly ze zvířecích střev, dnes jsou z nylonu nebo kovu.
hu9|Kolik strun mají housle?|Čtyři|Tři|Pět|Šest|Smyčec houslí má žíně z koňského ocasu. Bez natření kalafunou by na strunách skoro nezněl.
hu10|Kolik kláves má obvykle klavír?|88|64|100|76|Z klavírních kláves je 52 bílých a 36 černých. Struny uvnitř táhnou silou mnoha tun.
hu11|Který nástroj má klávesy i píšťaly?|Varhany|Klavír|Harfa|Buben|Největší píšťaly varhan měří i deset metrů a jejich hluboký tón člověk spíš cítí, než slyší.
hu12|Mezi které nástroje patří trubka?|Mezi žestě|Mezi bicí|Mezi smyčcové|Mezi klávesové|Trubka je z mosazného plechu a je chytře stočená. Rozvinutá by měřila skoro jeden a půl metru.
hu13|Který smyčcový nástroj je největší a hraje nejhlouběji?|Kontrabas|Housle|Viola|Violoncello|Kontrabas je větší než člověk a hraje se na něj ve stoje. V jazzu se na něj hlavně brnká.
hu14|Na co se hraje paličkami?|Na buben|Na flétnu|Na harfu|Na trubku|Buben je jeden z nejstarších nástrojů. V Africe se jím posílaly zprávy na velkou dálku.
hu15|Který hudební nástroj proslavil strakonický Švanda?|Dudy|Housle|Cimbál|Kytara|Švanda dudák je hrdina hry od Josefa Kajetána Tyla. Dudy mají měch, takže hrají i při nádechu.
hu16|Která stupnice se na klavíru hraje jen na bílých klávesách?|C dur|D dur|A dur|E dur|Černé klávesy na klavíru hrají tóny mezi bílými. Jsou seskupené po dvou a po třech, aby se v nich prsty vyznaly.
hu17|Co znamená v notách slovo forte?|Silně|Tiše|Pomalu|Rychle|Klavír se původně jmenoval pianoforte, protože uměl hrát tiše i silně podle toho, jak silně se stiskne klávesa.
hu18|Kolik čar má notová osnova?|Pět|Čtyři|Šest|Sedm|Noty na linkách zavedl v 11. století mnich Guido z Arezza. Do té doby se písně učily hlavně po sluchu.
hu19|Kdo řídí orchestr taktovkou?|Dirigent|Skladatel|Klavírista|Ředitel divadla|Dirigent sám nevydá ani hlásku. Rukama ukazuje, kdo má začít, jak rychle a jak nahlas.
hu20|Která kapela zpívala Yellow Submarine?|The Beatles|Queen|ABBA|The Rolling Stones|Členové Beatles byli čtyři kluci z Liverpoolu. Žádný z nich prý neuměl pořádně číst noty.
hu21|Který zpěvák byl hlasem skupiny Queen?|Freddie Mercury|Elvis Presley|John Lennon|David Bowie|Freddie Mercury měl čtyři zuby navíc a věřil, že mu dělají větší hlas.
hu22|Kdo dostal přezdívku král rokenrolu?|Elvis Presley|Michael Jackson|Chuck Berry|Bob Dylan|Elvis dostal svou první kytaru jako malý kluk, i když si prý původně přál kolo.
hu23|Který český zpěvák nazpíval Včelku Máju?|Karel Gott|Waldemar Matuška|Václav Neckář|Jiří Korn|Karel Gott nazpíval písničku o Máje česky i německy a v Německu ji zná skoro každý.
hu24|Ve které zemi vznikl tanec valčík?|V Rakousku|Ve Španělsku|V Brazílii|V Rusku|Valčík se zdál ve své době neslušný, protože se při něm tanečníci drželi zblízka.
hu25|Odkud pochází tanec polka?|Z Čech|Z Polska|Z Maďarska|Z Itálie|Polka vznikla v Čechách v 19. století a rychle se tančila v Paříži i v Americe.
hu26|Který tanec k nám přišel z Argentiny?|Tango|Polka|Valčík|Čardáš|Tango se zrodilo v přístavech Buenos Aires. Doprovází ho nástroj podobný harmonice, bandoneon.
hu27|Jak se jmenuje nejvyšší ženský hlas?|Soprán|Alt|Bas|Tenor|Dobrá sopranistka přezpívá celý orchestr bez mikrofonu.
hu28|Jak se jmenuje nejhlubší mužský hlas?|Bas|Tenor|Baryton|Alt|Bas zpívá v opeře často krále, čerty nebo vodníky. Vodník v Rusalce je taky bas.
hu29|Která koleda poprvé zazněla v rakouské vesničce Oberndorf?|Tichá noc|Rolničky|Narodil se Kristus Pán|Půjdem spolu do Betléma|Tichou noc zazpívali poprvé o Vánocích 1818 jen s kytarou. Dnes má verze ve stovkách jazyků.
hu30|Kdo složil Českou mši vánoční Hej mistře?|Jakub Jan Ryba|Bedřich Smetana|Antonín Dvořák|Karel Hašler|Jakub Jan Ryba byl učitel v Rožmitále. V jeho mši jdou k jesličkám čeští pastýři.
` },
        { id: 'kn', name: 'Knihy a pohádky', topic: 'literatura', lines: `
kn1|Kdo napsal knihu Babička?|Božena Němcová|Karolina Světlá|Eliška Krásnohorská|Magdalena Rettigová|Babička Boženy Němcové vyšla ve stovkách vydání. Její autorka je i na pětisetkorunové bankovce.
kn2|Kdo napsal Osudy dobrého vojáka Švejka?|Jaroslav Hašek|Karel Čapek|Karel Poláček|Jan Neruda|Švejk je nejpřekládanější česká kniha. Hašek ji nedopsal, poslední část diktoval v posteli v Lipnici.
kn3|Kdo napsal Dášeňku čili život štěněte?|Karel Čapek|Josef Lada|Jan Karafiát|Ondřej Sekora|Dášeňka byla skutečné štěně foxteriéra. Karel Čapek ji sám kreslil i fotografoval.
kn4|Který ilustrátor vymyslel Ferdu Mravence?|Ondřej Sekora|Zdeněk Miler|Josef Lada|Adolf Born|Ondřej Sekora byl i sportovní novinář a do Česka přinesl ragby.
kn5|Kdo napsal Broučky?|Jan Karafiát|Josef Václav Sládek|Karel Čapek|Eduard Petiška|Broučky napsal evangelický farář Jan Karafiát. Dlouho se nikdo nedozvěděl, kdo je autorem.
kn6|Kdo sbíral pohádky jako Dlouhý, Široký a Bystrozraký?|Karel Jaromír Erben|Jan Werich|Jules Verne|Alois Jirásek|Erben sbíral pohádky a písně po celých Čechách a napsal i Kytici s Polednicí a Vodníkem.
kn7|Kdo napsal Malou mořskou vílu a Sněhovou královnu?|Hans Christian Andersen|Bratři Grimmové|Charles Perrault|Oscar Wilde|Andersen byl syn ševce z Dánska. V Kodani dnes sedí na kameni socha malé mořské víly.
kn8|Kdo sebral pohádky o Karkulce, Jeníčkovi a Mařence?|Bratři Grimmové|Bratři Čapkové|Bratři Mrštíkové|Bratři Wrightové|Bratři Grimmové byli jazykovědci. Vedle pohádek začali psát i obrovský německý slovník.
kn9|Kdo je Pipi Dlouhá punčocha?|Nejsilnější holka|Zlá čarodějnice|Princezna z hradu|Kouzelná veverka|Pipi vymyslela Astrid Lindgrenová pro svou nemocnou dceru. Pipi uzvedne nad hlavu i koně.
kn10|Kdo napsal Harryho Pottera?|J. K. Rowlingová|Astrid Lindgrenová|C. S. Lewis|J. R. R. Tolkien|Rukopis prvního Harryho Pottera odmítla řada nakladatelů. Příběh autorku napadl ve zpožděném vlaku.
kn11|Kdo napsal Hobita a Pána prstenů?|J. R. R. Tolkien|C. S. Lewis|George R. R. Martin|Roald Dahl|Tolkien byl profesor jazyků a pro elfy vymyslel celou řeč i s gramatikou. Hobita začal psát na prázdnou stránku v písemce.
kn12|Kdo napsal Dvacet tisíc mil pod mořem?|Jules Verne|Daniel Defoe|Mark Twain|Jack London|Jules Verne popsal ponorku Nautilus dřív, než takové ponorky existovaly.
kn13|Kdo napsal Robinsona Crusoe?|Daniel Defoe|Jonathan Swift|Robert Louis Stevenson|Charles Dickens|Robinson má předobraz ve skutečném námořníkovi, který žil sám na ostrově přes čtyři roky.
kn14|Jak se jmenoval Robinsonův přítel z ostrova?|Pátek|Pondělí|Neděle|Čtvrtek|Robinson Crusoe pojmenoval svého přítele Pátek podle dne, kdy ho zachránil.
kn15|Kdo napsal Malého prince?|A. de Saint-Exupéry|Jules Verne|Victor Hugo|Alexandre Dumas|Autor Malého prince byl pilot a obrázky do knihy maloval sám vodovými barvami.
kn16|Které zvíře si Malý princ ochočil?|Lišku|Beránka|Slona|Papouška|Malému princi prozradila liška tajemství: správně vidíme jen srdcem.
kn17|Kdo napsal Romea a Julii?|William Shakespeare|Friedrich Schiller|Homér|Oscar Wilde|Shakespeare napsal kolem 37 her a přidal do angličtiny stovky nových slov.
kn18|Ve kterém městě se odehrává Romeo a Julie?|Ve Veroně|V Římě|V Benátkách|V Paříži|Ve Veroně ukazují Juliin balkon a lidé z celého světa tam Julii píšou dopisy. Dobrovolníci na ně odpovídají.
kn19|Kdo napsal příběhy Rychlých šípů?|Jaroslav Foglar|Karel Čapek|Eduard Petiška|Bohumil Hrabal|Ježek v kleci je skutečný hlavolam. Foglar ho proslavil tak, že se prodává dodnes.
kn20|Který detektiv bydlí na Baker Street 221B?|Sherlock Holmes|Hercule Poirot|Poručík Columbo|Slečna Marplová|Holmese vymyslel lékař Arthur Conan Doyle. Lidé mu na Baker Street posílají dopisy dodnes.
kn21|Kdo vymyslel detektiva Hercula Poirota?|Agatha Christie|Arthur Conan Doyle|Jules Verne|Karel Čapek|Agatha Christie patří k nejprodávanějším spisovatelům všech dob, prodalo se přes miliardu jejích knih.
kn22|Který medvídek miluje med a kamarádí s Prasátkem?|Medvídek Pú|Medvídek Paddington|Medvěd Balú|Míša Kulička|Medvídek Pú se anglicky jmenuje Winnie-the-Pooh po medvědici Winnie z londýnské zoo. Vymyslel ho otec malého Kryštofa Robina.
kn23|Jaké zvíře je Balú z Knihy džunglí?|Medvěd|Tygr|Panter|Had|Jméno Balú je z hindštiny a znamená prostě medvěd. Mauglího vychovali vlci.
kn24|Kolik trpaslíků potkala Sněhurka?|Sedm|Šest|Osm|Dvanáct|V pohádce bratří Grimmů trpaslíci jména nemají. Dřímala a ostatní známe až z filmu Walta Disneye.
kn25|Kolik bylo loupežníků v pohádce o Alibabovi?|Čtyřicet|Sedm|Dvanáct|Sto|Alibaba otevřel jeskyni slovy: Sezame, otevři se. Jeho příběh se řadí k pohádkám Tisíce a jedné noci.
kn26|Kdo vyprávěl králi 1001 nocí?|Šeherezáda|Popelka|Jasmína|Kleopatra|Šeherezáda každou noc přestala vyprávět v nejlepším, aby král chtěl slyšet pokračování.
kn27|Co ztratila Popelka na schodech?|Střevíček|Korunku|Prsten|Rukavičku|Pohádku o Popelce znají lidé na celém světě ve stovkách podob. V české verzi jí pomáhají tři oříšky.
kn28|Kdo nechtěl nikdy vyrůst a létal do Země Nezemě?|Petr Pan|Malý princ|Pinocchio|Aladin|Autor Petra Pana věnoval práva na příběh londýnské dětské nemocnici, a tak jí Petr pomáhá dodnes.
kn29|Co se stalo Pinocchiovi, když lhal?|Vyrostl mu nos|Zčervenal|Zkameněl|Vyrostly mu parohy|Příběh o Pinocchiovi napsal Ital Carlo Collodi a vycházel nejdřív na pokračování v dětských novinách.
kn30|Kam spadla Alenka za bílým králíkem?|Do říše divů|Do Země Oz|Do moře|Do Narnie|Alenku vymyslel matematik Lewis Carroll při projížďce na loďce, když vyprávěl třem sestrám.
kn31|Které zvíře nepatří k brémským muzikantům?|Medvěd|Osel|Kohout|Kočka|Brémští muzikanti jsou osel, pes, kočka a kohout. Kdo jejich soše v Brémách podrží nohy osla, má prý štěstí.
kn32|Kde má Baba Jaga chaloupku?|Na kuří nožce|Na stromě|Pod vodou|V oblacích|Baba Jaga z ruských pohádek nelétá na koštěti, ale v hmoždíři.
kn33|Kdo je v českých pohádkách mokrý a sbírá dušičky?|Vodník|Čert|Hejkal|Krakonoš|Vodníkovi podle pověstí pořád kape voda ze šosu. Dušičky schovává pod hrníčky s pokličkou.
kn34|Kdo hlídá podle pověstí Krkonoše?|Krakonoš|Hejkal|Vodník|Praotec Čech|Krakonoš umí měnit počasí i svou podobu. Říká se mu také Rýbrcoul, to jméno má z němčiny.
kn35|Kdo podle pověsti oživil Golema?|Rabín Löw|Rudolf II.|Mistr Hanuš|Faust|Golem byl podle pověsti obr z hlíny. Ožil, když mu rabín vložil do úst kouzelný šém.
kn36|Která kniha je na světě nejpřekládanější?|Bible|Malý princ|Harry Potter|Pinocchio|Celá Bible je přeložená do víc než 700 jazyků. Malý princ má přes 500 překladů.
kn37|Který Čech získal Nobelovu cenu za literaturu?|Jaroslav Seifert|Karel Čapek|Milan Kundera|Bohumil Hrabal|Básník Jaroslav Seifert dostal Nobelovu cenu v roce 1984. Karel Čapek byl navržený několikrát, ale nezískal ji.
kn38|Kdo napsal Máj, který začíná slovy o večeru a lásce?|Karel Hynek Mácha|Jan Neruda|Karel Jaromír Erben|Fráňa Šrámek|Mácha rád chodil pěšky po hradech. Do Benátek došel z Prahy z velké části po svých.
kn39|Kdo napsal Povídky malostranské?|Jan Neruda|Karel Čapek|Jaroslav Hašek|Jakub Arbes|Podle Jana Nerudy si prý příjmení zvolil i chilský básník Pablo Neruda, který dostal Nobelovu cenu.
kn40|Kdo stvořil Muminky?|Tove Janssonová|Astrid Lindgrenová|Selma Lagerlöfová|Beatrix Potterová|Muminky kreslila finská malířka Tove Janssonová. Ve Finsku mají na ostrově vlastní Muminí svět.
` },
        { id: 'fi', name: 'Film', topic: 'film', lines: `
fi1|V jakém ročním období se odehrává film Tři oříšky pro Popelku?|V zimě|Na jaře|V létě|Na podzim|Popelka se měla původně točit v létě. V Norsku ji vysílají na Štědrý den každý rok.
fi2|Kdo režíroval Kolju, film oceněný Oscarem?|Jan Svěrák|Miloš Forman|Jiří Menzel|Věra Chytilová|Kolja dostal Oscara v roce 1997. Hlavní roli hrál režisérův táta Zdeněk Svěrák.
fi3|Který český režisér natočil v USA film Amadeus?|Miloš Forman|Jiří Menzel|Jan Svěrák|Karel Zeman|Amadeus dostal osm Oscarů. Vídeň v něm hraje z velké části Praha a Kroměříž.
fi4|Kdo natočil Ostře sledované vlaky?|Jiří Menzel|Jan Svěrák|Karel Zeman|Martin Frič|Ostře sledované vlaky podle knihy Bohumila Hrabala dostaly Oscara, když bylo režisérovi teprve třicet.
fi5|Kdo natočil filmovou Cestu do pravěku s dinosaury?|Karel Zeman|Jiří Trnka|Břetislav Pojar|Miloš Forman|Cesta do pravěku vznikla v roce 1955 bez počítačů. Zeman pohyboval loutkami a modely po kouskách.
fi6|Kdo jsou Pat a Mat?|Dva nešikovní kutilové|Dva popletení detektivové|Dva zvědaví kosmonauti|Dva mlsní kuchaři|V českém originálu Pat a Mat nepromluví ani slovo. Rozumějí jim proto děti po celém světě.
fi7|Kdo v čepici z novin zve děti v televizi k pohádce?|Večerníček|Krteček|Křemílek|Spejbl|Večerníček chodí po schodech na obrazovce od roku 1965. Nakreslil ho Radek Pilař.
fi8|S kým bydlel Křemílek na mechu a kapradí?|S Vochomůrkou|S Rumcajsem|S Krtečkem|S Hurvínkem|Křemílek a Vochomůrka bydlí v pařezové chaloupce. Vyprávěla o nich Jiřina Bohdalová.
fi9|U kterého města žil v lese loupežník Rumcajs?|U Jičína|U Písku|U Zlína|U Chebu|Rumcajs byl původně švec. V lese Řáholci u Jičína žil s Mankou a malým Cipískem.
fi10|Jak se jmenuje syn Spejbla?|Hurvínek|Vašek|Cipísek|Jája|Spejbla vymyslel loutkář Josef Skupa v Plzni. Hurvínek k němu přibyl o pár let později.
fi11|Jak se jmenuje sněhulák z filmu Ledové království?|Olaf|Sven|Kristoff|Hans|Olaf miluje objetí a touží po létě. Příběh vychází volně z Andersenovy Sněhové královny.
fi12|Kdo je v pohádce Lví král Simbův kamarád prasátko?|Pumba|Timon|Rafiki|Zazu|Jméno Simba znamená ve svahilštině lev. Hakuna matata zase žádné starosti.
fi13|Jaké zvíře vaří ve filmu Ratatouille?|Krysa|Kočka|Myš|Prase|Ratatouille je ve skutečnosti francouzské jídlo z dušené zeleniny, lilku, cukety a rajčat.
fi14|Jak se jmenuje kovboj z filmu Příběh hraček?|Woody|Buzz|Andy|Rex|Příběh hraček z roku 1995 byl prvním celovečerním filmem, který celý vznikl v počítači.
fi15|Která myš je nejslavnější postavou Walta Disneye?|Mickey Mouse|Jerry|Stuart Little|Rémy|Mickey se měl původně jmenovat Mortimer. Hlas mu první roky propůjčoval sám Disney.
fi16|Kdo pořád honí myšáka Jerryho?|Tom|Garfield|Mikeš|Silvestr|Kocour Tom a myš Jerry dostali dohromady sedm Oscarů, i když skoro nepromluví.
fi17|Kdo hrál tuláka s hůlkou a buřinkou v němých filmech?|Charlie Chaplin|Buster Keaton|Vlasta Burian|Oliver Hardy|Chaplin si své filmy sám psal, režíroval i k nim skládal hudbu.
fi18|Která cena se uděluje v Hollywoodu za nejlepší filmy?|Oscar|Grammy|Zlatý míč|Nobelova cena|Soška Oscara měří 34 centimetrů, váží skoro čtyři kilogramy a je pokrytá zlatem.
fi19|Kdo jako první promítl film na plátno v Paříži?|Bratři Lumièrové|Bratři Wrightové|Bratři Grimmové|Bratři Marxové|Bratři Lumièrové poprvé veřejně promítali v prosinci 1895. Proslavil je záběr vlaku, který přijíždí do stanice.
fi20|Kolik obrázků za sekundu obvykle ukazuje film v kině?|24|5|10|100|Filmové obrázky se střídají tak rychle, že je mozek spojí a vidí plynulý pohyb.
fi21|Jak se jmenuje malý zelený mistr ve Hvězdných válkách?|Yoda|Chewbacca|Han Solo|Darth Vader|Yodovi je ve filmu 900 let. Obličej mu prý vymodelovali i podle Alberta Einsteina.
fi22|Který film vypráví o parku s oživenými dinosaury?|Jurský park|King Kong|Godzilla|Avatar|Řev tyranosaura v Jurském parku smíchali zvukaři ze slona, tygra a aligátora.
fi23|Na které lodi se plaví filmový kapitán Jack Sparrow?|Na Černé perle|Na Titaniku|Na Nautilu|Na Bounty|Sparrow znamená anglicky vrabec. Piráti ve skutečnosti pásku přes oko nosili jen málokdy.
` },
        { id: 'ba', name: 'Báje', topic: 'mytologie', lines: `
ba1|Kdo byl nejvyšší z řeckých bohů?|Zeus|Poseidon|Hermes|Apollón|Zeus vládl z hory Olymp a házel blesky. Olymp opravdu stojí a je nejvyšší horou Řecka.
ba2|Který bůh vládl moři a nosil trojzubec?|Poseidon|Zeus|Hádes|Árés|Římané Poseidonovi říkali Neptun. Podle něj se jmenuje nejvzdálenější planeta sluneční soustavy.
ba3|Kdo ulétl z Kréty na křídlech z peří a vosku?|Daidalos a Ikaros|Romulus a Remus|Kastor a Polydeukés|Orfeus a Eurydika|Ikaros letěl moc blízko Slunce a vosk na křídlech se mu rozpustil. Táta ho přitom varoval.
ba4|Kdo byl v krétském labyrintu?|Mínotauros|Kyklop|Sfinga|Kerberos|Théseus našel cestu z labyrintu díky klubku nitě od princezny Ariadny.
ba5|Kolik očí měl Kyklop?|Jedno|Tři|Dvě|Sto|K bájím o Kyklopovi možná přispěly lebky pravěkých slonů. Otvor po chobotu vypadá jako velké oko.
ba6|Co měla Medúza místo vlasů?|Hady|Plameny|Větve|Vlny|Kdo se na Medúzu podíval, zkameněl. Perseus ji proto porazil, když sledoval jen její odraz ve štítu.
ba7|Kolik úkolů musel splnit Hérakles?|Dvanáct|Tři|Sedm|Sto|K úkolům Hérakla patřilo přivést tříhlavého psa Kerbera i vyčistit chlévy, které nikdo třicet let neuklidil.
ba8|Díky čemu dobyli Řekové Tróju?|Díky dřevěnému koni|Díky tajnému tunelu|Díky kouzelné písni|Díky ochočenému drakovi|Řekové se schovali do obřího dřevěného koně a Trójané si ho sami přivezli do města.
ba9|Komu trvala cesta z Tróje domů deset let?|Odysseovi|Achilleovi|Perseovi|Ikarovi|Odysseus se nechal přivázat ke stěžni, aby mohl poslouchat zpěv Sirén a nepodlehl mu.
ba10|Kde měl Achilles jediné zranitelné místo?|Na patě|Na loktu|Na krku|Na koleni|Achilla prý máma namočila do řeky nesmrtelnosti a držela ho přitom za patu.
ba11|Kdo podle bájí vstane z vlastního popela?|Pták fénix|Jednorožec|Drak|Pegas|Fénix žije podle bájí celá staletí. Pak si postaví hnízdo z koření, shoří v něm a narodí se znovu.
ba12|Jaké zvíře je Pegas?|Okřídlený kůň|Lev s hadím ocasem|Mořský had|Dvouhlavý pes|Pegas byl podle bájí tak divoký, že ho hrdina zkrotil jen zlatou uzdou. Na nebi má svoje souhvězdí.
ba13|Který severský bůh má kladivo?|Thór|Ódin|Loki|Balder|Podle Thóra se anglicky jmenuje čtvrtek, Thursday. Hromy prý vznikaly, když házel kladivem.
ba14|Kdo je napůl člověk a napůl kůň?|Kentaur|Mínotauros|Satyr|Gryf|Moudrý kentaur Cheirón vychoval podle bájí i hrdinu Achilla.
ba15|Jaké zvíře vychovalo Romula a Rema?|Vlčice|Medvědice|Lvice|Kobyla|Romulus podle pověsti založil Řím. Vlčice s dvojčaty je dodnes symbolem města.
ba16|Jakou hlavu má egyptský bůh Hor?|Sokolí|Šakalí|Kočičí|Krokodýlí|Horovo oko si Egypťané malovali na lodě, aby je chránilo a našly cestu domů.
ba17|Které bájné zvíře je národním zvířetem Skotska?|Jednorožec|Gryf|Drak|Bazilišek|Jednorožec ve skotském znaku má kolem krku zlatou korunu a řetěz. Věřilo se, že ho nikdo neumí zkrotit.
ba18|Kde prý žije Lochnesská příšera?|Ve Skotsku|V Irsku|V Norsku|Na Islandu|V jezeře Loch Ness je tolik vody, že by se do něj vešla všechna jezera Anglie a Walesu dohromady.
` },
        { id: 'sp', name: 'Sport a hry', topic: 'sport', lines: `
sp1|Kolik hráčů má na hřišti jeden fotbalový tým?|Jedenáct|Deset|Devět|Dvanáct|Fotbalový míč z klasických dílků se skládá z dvanácti pětiúhelníků a dvaceti šestiúhelníků.
sp2|Kolik hokejistů jednoho týmu je na ledě i s brankářem?|Šest|Pět|Sedm|Osm|Hokejový puk se před zápasem mrazí, aby po ledě lépe klouzal a tolik neskákal.
sp3|Kolik minut trvá fotbalový zápas bez přestávky?|90|60|80|120|Fotbalista za jeden zápas naběhá kolem deseti kilometrů.
sp4|Kolik kilometrů měří maraton?|Asi 42|Asi 10|Asi 21|Asi 100|Maraton se běhá na památku posla, který prý běžel z Marathonu do Athén s dobrou zprávou.
sp5|Kolik kruhů je v olympijském znaku?|Pět|Čtyři|Šest|Sedm|Pět kruhů znamená pět částí světa. Z jejich barev a z bílé se daly složit vlajky všech tehdejších států.
sp6|Jak často se konají letní olympijské hry?|Jednou za čtyři roky|Každý rok|Jednou za dva roky|Jednou za deset let|Olympijský oheň zapalují v řecké Olympii zrcadlem od slunce a pak ho běžci nesou až na místo her.
sp7|Kde se konaly první novodobé olympijské hry?|V Athénách|V Paříži|V Londýně|V Římě|Olympijské hry obnovil Pierre de Coubertin. Vítězové v Athénách roku 1896 dostávali stříbrné medaile, ne zlaté.
sp8|Který český běžec vyhrál v Helsinkách tři zlaté medaile?|Emil Zátopek|Roman Šebrle|Jan Železný|Josef Masopust|Emil Zátopek v Helsinkách 1952 vyhrál i maraton, který do té doby nikdy neběžel.
sp9|Ve kterém sportu vynikl Jan Železný?|V hodu oštěpem|Ve skoku vysokém|V plavání|V cyklistice|Jan Železný vyhrál tři olympiády a hodil oštěpem 98,48 metru, skoro na délku fotbalového hřiště.
sp10|Která česká gymnastka získala sedm olympijských zlatých?|Věra Čáslavská|Martina Navrátilová|Dana Zátopková|Ester Ledecká|Věra Čáslavská cvičila na olympiádě v Mexiku i na mexickou lidovou píseň a místní si ji zamilovali.
sp11|V čem vyhrála Ester Ledecká v roce 2018 dvě zlaté?|V lyžování a snowboardu|V bruslení a lyžování|V běhu a střelbě|V plavání a skocích|Ester Ledecká jako první na světě vyhrála na jedné olympiádě závod na lyžích i na snowboardu.
sp12|Kde čeští hokejisté vyhráli olympiádu roku 1998?|V Naganu|V Turíně|V Lillehammeru|V Calgary|V Naganu chytal Dominik Hašek tak skvěle, že ho v semifinále nepřekonal ani jeden kanadský nájezd.
sp13|Jaké číslo dresu proslavil Jaromír Jágr?|68|10|87|99|Jaromír Jágr nosí číslo 68 na památku roku 1968, kdy do země přijely cizí tanky.
sp14|Čím proslul fotbalista Antonín Panenka?|Penaltou do středu brány|Gólem hlavou z půlky|Nejrychlejším během|Zlatou kopačkou|Panenkův kop ve finále mistrovství Evropy 1976 napodobují fotbalisté na celém světě.
sp15|Ve kterém sportu se hraje o Wimbledon?|V tenise|V golfu|V kriketu|V badmintonu|Ve Wimbledonu musí mít hráči bílé oblečení a diváci tam tradičně jedí jahody se smetanou.
sp16|Který bod následuje v tenise po patnácti a třiceti?|Čtyřicet|Padesát|Šedesát|Čtyřicet pět|Tenisové body prý vznikly podle ciferníku hodin. Stav čtyřicet na čtyřicet se jmenuje shoda.
sp17|Která figura v šachu je nejdůležitější?|Král|Dáma|Věž|Jezdec|Slova šach mat pocházejí z perštiny a znamenají přibližně: král je bezmocný.
sp18|Která šachová figura umí přeskočit jiné?|Jezdec|Střelec|Věž|Dáma|Jezdec skáče do písmene L a umí obejít celou šachovnici tak, že na každé pole šlápne právě jednou.
sp19|Kolik polí má šachovnice?|64|36|81|100|Možných šachových partií je víc než atomů v celém vesmíru, který dokážeme vidět.
sp20|Co patří do biatlonu spolu s během na lyžích?|Střelba|Skok|Bruslení|Šerm|Biatlonista se musí po prudkém běhu zklidnit, aby se strefil do terče na padesát metrů daleko.
sp21|Kdo první vystoupil na Mount Everest spolu s Tenzingem?|Edmund Hillary|Reinhold Messner|Roald Amundsen|Robert Scott|Hillary a Tenzing Norgay stáli na vrcholu Mount Everestu v roce 1953. Hillary byl původně včelař.
sp22|Kdo jako první dorazil na jižní pól?|Roald Amundsen|Robert Scott|Ernest Shackleton|James Cook|Amundsen jel na jižní pól roku 1911 na lyžích a se psím spřežením, a proto byl rychlejší než Scott.
sp23|Ve kterém sportu se jezdí Tour de France?|V cyklistice|V motorismu|V běhu|V dostizích|Vedoucí závodník na Tour de France má žlutý dres. Nejlepší vrchař nosí bílý s červenými puntíky.
sp24|Jakou barvu má pás úplného začátečníka v judu?|Bílou|Černou|Zelenou|Hnědou|Judo znamená jemná cesta. Zápasník využívá sílu soupeře proti němu samému.
sp25|Ze které země pochází sumo?|Z Japonska|Z Číny|Z Koreje|Z Mongolska|Zápasník suma prohraje, když se země dotkne čímkoli jiným než chodidlem, nebo když vyjde z kruhu. Před zápasem hází na ring sůl.
sp26|Kolik kuželek stojí na bowlingu?|Deset|Devět|Osm|Dvanáct|V klasických kuželkách se hraje na devět kuželek, v bowlingu na deset. Shodit všechny naráz je strike.
sp27|Jak vysoko visí basketbalový koš?|Přes tři metry|Asi dva metry|Asi čtyři metry|Asi pět metrů|Basketbal vymyslel učitel tělocviku James Naismith a první koše byly od broskví.
sp28|Který hráč ve fotbale smí chytat míč rukama?|Brankář|Útočník|Obránce|Kapitán|Brankář smí míč chytat rukama jen ve svém pokutovém území, jinde platí stejná pravidla jako pro ostatní.
sp29|Která hra se hraje s košíčkem z peří?|Badminton|Tenis|Baseball|Golf|Badmintonový košíček letí po smeči i přes 400 kilometrů za hodinu, rychleji než závodní auto.
sp30|Který plavecký způsob je nejrychlejší?|Kraul|Prsa|Znak|Motýlek|Kraulem plavali lidé na ostrovech v Tichém oceánu dávno předtím, než ho poznala Evropa.
sp31|Co se v curlingu posouvá po ledě?|Kámen|Puk|Kruh|Míč|Kámen na curling váží skoro dvacet kilogramů. Hráči před ním zametají led, aby dojel dál.
` },
        { id: 'ji', name: 'Jídlo', topic: 'jidlo', lines: `
ji1|Z čeho se dělá čokoláda?|Z kakaových bobů|Z kávových zrn|Z karobu a medu|Z lískových oříšků|Čokoláda byla skoro celou svou historii nápoj. Tabulky se jedí teprve od 19. století.
ji2|Z čeho je tofu?|Ze sóji|Z rýže|Z kokosu|Z brambor|Tofu se vyrábí podobně jako sýr. Sójové mléko se srazí a vylisuje do kostky.
ji3|Z čeho je tradiční mozzarella?|Z buvolího mléka|Z kozího mléka|Z ovčího mléka|Z mandlí|Mozzarella se jmenuje podle italského slova pro ukrajování. Čerstvá vydrží jen pár dní.
ji4|Které koření je nejdražší na světě?|Šafrán|Skořice|Vanilka|Pepř|Šafrán jsou tenounké blizny z květu krokusu. Na jeden kilogram jich je potřeba přes sto tisíc květů.
ji5|Co je skořice?|Kůra stromu|Mletý kořen|Sušený květ|Semínko|Skořice je kůra skořicovníku, která se při sušení sama stočí do trubičky.
ji6|Co je hřebíček, který voní v perníku?|Sušené poupě|Kůra|Kořen|Malý oříšek|Hřebíček je nerozvitý květ stromu z indonéských ostrovů. Kvůli němu kdysi lodě obeplouvaly svět.
ji7|Co je rozinka?|Sušený hrozen|Sušená višeň|Sušená borůvka|Sušený rybíz|Na jeden kilogram rozinek padnou asi čtyři kilogramy hroznů.
ji8|Ze kterého ovoce se suší křížaly?|Z jablek|Z meruněk|Z třešní|Z borůvek|Jablko plave na vodě, protože asi čtvrtinu jeho objemu tvoří vzduch.
ji9|Co způsobí, že při krájení cibule slzíme?|Štiplavý plyn|Studená šťáva|Barva slupky|Kapka octa|Cibule při řezu vypustí plyn, který dráždí oči. Pomůže ostrý nůž nebo chvilka v lednici.
ji10|Proč pálí chilli paprička?|Kvůli kapsaicinu|Kvůli soli|Kvůli cukru|Kvůli kofeinu|Pálivost papriček necítí ptáci. Klidně je zobou a semínka roznášejí po okolí.
ji11|Co uklidní pálení chilli v puse nejlépe?|Mléko|Voda|Limonáda|Horký čaj|Pálivá látka z chilli se ve vodě nerozpustí, ale v tuku a mléce ano. Proto pomůže i jogurt.
ji12|Která země vymyslela pizzu?|Itálie|Řecko|USA|Francie|Pizza Margherita má barvy italské vlajky: červená rajčata, bílou mozzarellu a zelenou bazalku.
ji13|Odkud je sushi?|Z Japonska|Z Číny|Z Vietnamu|Z Indie|Slovo sushi neznamená rybu, ale ochucenou rýži. Sushi klidně může být i jen se zeleninou.
ji14|Čím je slavná maďarská kuchyně?|Paprikou|Rýží|Olivami|Tofu|Maďarský guláš je původně polévka pastevců. Tomu, co jíme s knedlíkem, Maďaři říkají pörkölt.
ji15|Z čeho se vaří pivo?|Z ječmene a chmele|Z hroznů a cukru|Z jablek a skořice|Z brambor a mrkve|Slad je naklíčené a usušené obilí, nejčastěji ječmen. Kvasnice pak z cukru udělají bublinky.
ji16|Z čeho se dělá víno?|Z hroznů|Ze švestek|Z chmele|Z rýže|Bílé víno se dá vyrobit i z modrých hroznů. Barva je totiž jen ve slupkách.
ji17|Co dělá v těstě droždí?|Nafukuje ho|Osoluje ho|Barví ho|Ochlazuje ho|Droždí jsou živé houby. Jedí cukr a vypouštějí bublinky, díky kterým těsto kyne.
ji18|Která houba se jí jako pochoutka a hledají ji psi?|Lanýž|Žampion|Hlíva|Liška|Lanýž roste pod zemí a voní tak silně, že ho pes najde i půl metru hluboko.
ji19|Proč se dřív do lodí nakládaly citrony?|Kvůli vitaminu C|Kvůli barvě|Kvůli vůni plachet|Jako závaží|Námořníci bez ovoce onemocněli kurdějemi. Citrony, pomeranče i kysané zelí je zachránily.
ji20|Který ořech je ve skutečnosti luštěnina?|Arašíd|Mandle|Lískový ořech|Vlašský ořech|Arašíd je příbuzný hrachu a dozrává pod zemí. Rostlina po odkvětu zatlačí lusk do hlíny.
ji21|Co je popcorn?|Puklé kukuřičné zrno|Nafouklá rýže|Pražený hrách|Kousek pěny|V zrnu popcornu je kapka vody. Zahřeje se na páru a zrno vybuchne a obrátí se naruby.
ji22|Co jedí na Štědrý den tradičně Češi?|Kapra se salátem|Krocana s nádivkou|Tresku s hráškem|Husu s nudlemi|Kapří šupina v peněžence má přinést peníze. Kapři se u nás chovají v rybnících už od středověku.
ji23|Z čeho je knedlík ke svíčkové?|Z mouky|Z rýže|Z kukuřice|Z tvarohu|Houskový knedlík se dřív krájel nití, aby zůstal nadýchaný. Do těsta patří kousky housky.
ji24|Co se dává do bramboráku, aby voněl?|Majoránka|Skořice|Bazalka|Vanilka|Majoránku znali už staří Řekové a věřili, že nosí štěstí. V Česku patří hlavně do bramboráku a zabijačky.
ji25|Z čeho se vyrábí tvaroh?|Z mléka|Z mouky|Z vajec|Ze sádla|Tvaroh vznikne, když se mléko srazí a odkape z něj syrovátka. Z té se dělají i nápoje pro sportovce.
ji26|Co je základem hummusu?|Cizrna|Čočka|Hrách|Fazole|Cizrna je luštěnina, kterou lidé pěstují přes devět tisíc let. Hummus se jí hlavně na Blízkém východě.
ji27|Z čeho se dělají těstoviny?|Z pšenice|Z brambor|Ze sóji|Z ovsa|V Itálii se tvary těstovin jmenují podle věcí: farfalle jsou motýlci a orecchiette ouška.
ji28|Z kolika druhů rostlin je zelený a černý čaj?|Z jednoho|Ze dvou|Z pěti|Z deseti|Zelený i černý čaj se dělá z listů čajovníku. Černý se jen nechá na vzduchu ztmavnout.
ji29|Které jídlo se samo skoro nikdy nezkazí?|Med|Mléko|Chléb|Máslo|V egyptských hrobkách prý našli med starý tři tisíce let, a pořád se dal jíst.
ji30|Kterou část rostliny jíme, když jíme květák?|Květ|Kořen|List|Plod|Květák a brokolice jsou vlastně nerozkvetlé kytice. Oba patří ke stejnému druhu jako zelí.
ji31|Kde roste vanilka?|Na orchideji|Na palmě|Pod zemí|Na kaktusu|Vanilka je lusk popínavé orchideje. Květ se otevře jen na jeden den a mimo Mexiko ho opylují lidé ručně.
ji32|Který dort má jméno po vídeňském cukráři?|Sachr|Pražský dort|Medovník|Marlenka|Sachrův dort prý vymyslel roku 1832 šestnáctiletý učeň Franz Sacher, protože hlavní cukrář zrovna onemocněl.
` },
        { id: 'ja', name: 'Jazyk a přísloví', topic: 'literatura', lines: `
ja1|Co znamená rčení mít obě ruce levé?|Být nešikovný|Být levák|Být silný|Být lakomý|Leváci bývají šikovní stejně jako praváci. Rčení vzniklo proto, že většinu lidí levá ruka moc neposlouchá.
ja2|Co znamená rčení dělat z komára velblouda?|Přehánět|Lhát o zvířatech|Být trpělivý|Dobře kreslit|V jiných jazycích dělají místo velblouda slona, třeba v němčině a ruštině.
ja3|Co znamená rčení kupovat zajíce v pytli?|Brát něco naslepo|Chodit na lov|Být bohatý|Šetřit na zimu|Angličané v pytli nekupují zajíce, ale prase, a Němci kočku.
ja4|Jak končí přísloví „Bez práce nejsou“?|Koláče|Peníze|Přátelé|Prázdniny|Koláče z přísloví jsou odměna za práci. Angličané místo toho říkají, že bez bolesti není výsledek.
ja5|Jak končí přísloví „Kdo jinému jámu kopá“?|Sám do ní padá|Ten je horník|Ten má lopatu|Brzy se unaví|O jámě, do které spadne ten, kdo ji vykopal, se píše už v Bibli.
ja6|Jak končí přísloví „Jablko nepadá daleko“?|Od stromu|Od koše|Od zahrady|Od hlavy|Přísloví říká, že děti bývají podobné rodičům. Jabloň ale ze semínka skoro nikdy nemá stejná jablka.
ja7|Jak končí přísloví „Jedna vlaštovka“?|Jaro nedělá|Létá sama|Hnízdo nestaví|Mráz přivolá|Vlaštovky se k nám vracejí z Afriky v dubnu. První z nich ještě občas zažije sníh.
ja8|Jak končí přísloví „Ranní ptáče“?|Dál doskáče|Dlouho spí|Krásně zpívá|Žížalu nechá|V angličtině ranní ptáče chytí žížalu. Kos opravdu začíná zpívat dávno před východem slunce.
ja9|Co znamená nosit dříví do lesa?|Dělat něco zbytečného|Pomáhat hajnému|Topit v kamnech|Stavět krmelec|Staří Řekové říkali místo dříví do lesa: nosit sovy do Athén. Sov tam totiž bylo dost.
ja10|Co znamená rčení házet flintu do žita?|Vzdát to|Začít bojovat|Jít na lov|Zasít obilí|Rčení připomíná vojáka, který odhodí zbraň do obilí a uteče. Dnes to říkáme tomu, kdo to moc brzy vzdává.
ja11|Co znamená rčení mít máslo na hlavě?|Mít něco na svědomí|Mít mastné vlasy|Být bohatý|Být ospalý|Kdo má podle rčení máslo na hlavě, neměl by chodit na slunce. Rozteklo by se a prozradilo ho.
ja12|Co znamená rčení chodit kolem horké kaše?|Mluvit vyhýbavě|Mít velký hlad|Dobře vařit|Bát se ohně|Kolem horké kaše chodí v rčení kocour, protože se chce najíst, ale bojí se, že se spálí.
ja13|Co znamená, když se někdo směje pod vousy?|Směje se potají|Má dlouhé vousy|Směje se nahlas|Neumí se smát|Pod vousy se dřív opravdu dal úsměv schovat, a tak to říkáme i o lidech, kteří vousy nemají.
ja14|Co má podle přísloví krátké nohy?|Lež|Jezevčík|Strach|Štěstí|Lež má krátké nohy, protože daleko neuteče a pravda ji brzy dohoní.
ja15|Co podle přísloví léčí všechny rány?|Čas|Med|Smích|Spánek|Drobná odřenina se zahojí asi za týden. Nová kůže pod strupem roste od krajů doprostřed.
ja16|Které písmeno v češtině nemá skoro žádný jiný jazyk?|Ř|Š|Č|Ž|Hlásku ř se české děti učí vyslovit často až jako poslední. Cizincům dá obrovskou práci.
ja17|Co znamená „Strč prst skrz krk“?|Je to jazykolam|Je to nadávka|Je to rada lékaře|Je to zaklínadlo|Ve větě „Strč prst skrz krk“ není jediná samohláska, a cizinci ji obdivují.
ja18|Kolik pádů má čeština?|Sedm|Čtyři|Pět|Šest|Němčina má pády čtyři, finština patnáct a angličtina skoro žádné.
ja19|Která slova se čtou zepředu i zezadu stejně?|Palindromy|Synonyma|Zkratky|Přezdívky|Palindrom je třeba slovo krk nebo oko, ale i celá věta: kobyla má malý bok.
ja20|Co jsou synonyma?|Slova stejného významu|Slova opačného významu|Slova bez samohlásek|Slova z cizí řeči|Čeština má na jednu věc někdy desítky slov. Zkus vymyslet, kolika způsoby jde říct, že někdo jde.
ja21|Odkud máme slova pyžamo a džungle?|Z Indie|Z Finska|Ze Španělska|Z Číny|Pyžamo znamenalo původně volné kalhoty. Do Evropy ho přivezli Angličané z Indie.
ja22|Ze kterého jazyka pochází slovo tsunami?|Z japonštiny|Z čínštiny|Z arabštiny|Z italštiny|Japonsky znamená tsunami vlna v přístavu. Rybáři ji totiž na otevřeném moři ani nepostřehli.
ja23|Jak se řekne děkuji německy?|Danke|Merci|Grazie|Gracias|Němčina umí spojit slova do jednoho obrovského. Jedno z nejdelších mělo přes šedesát písmen.
ja24|Jak se řekne dobrý den francouzsky?|Bonjour|Buongiorno|Guten Tag|Buenos días|Francouzsky se mluví i v části Kanady, Belgie a Švýcarska a ve velkém kusu Afriky.
ja25|Co znamená italské ciao?|Ahoj|Prosím|Dobrou chuť|Pozor|Ciao se říká při setkání i při loučení. Vzniklo z benátského pozdravu tvůj služebník.
ja26|Odkud pochází pozdrav ahoj?|Od námořníků|Od horníků|Od rytířů|Od kuchařů|Ahoj se volalo mezi loděmi. V Čechách, kde moře není, ho rozšířili vodáci a trampové.
ja27|Který jazyk má nejvíc rodilých mluvčích?|Čínština|Angličtina|Španělština|Francouzština|Čínské písmo má desítky tisíc znaků. Na čtení novin jich stačí znát asi tři tisíce.
ja28|Kterému jazyku je čeština nejpodobnější?|Slovenštině|Němčině|Maďarštině|Rumunštině|Češi a Slováci si rozumějí bez překladatele. Pozor ale na slovo chudý, slovensky znamená hubený.
ja29|Kterou abecedou se píše ruština?|Azbukou|Latinkou|Hieroglyfy|Runami|Azbuka má jméno po prvních písmenech az a buky, stejně jako abeceda po a, b, c a d.
ja30|Kdo přinesl na Velkou Moravu písmo?|Cyril a Metoděj|Praotec Čech a Lech|Karel IV. a Hus|Kašpar a Melichar|Písmo hlaholice vymyslel Cyril, aby se dal zapsat jazyk Slovanů. Přišli s Metodějem v roce 863.
ja31|Jakým písmem čtou nevidomí?|Braillovým|Morseovým|Hebrejským|Klínovým|Louis Braille vymyslel písmo z vypouklých bodů, když mu bylo patnáct let. Každé písmeno má nejvýš šest bodů.
ja32|Jak se dorozumívají neslyšící?|Znakovým jazykem|Morseovkou|Pískáním|Barevnými vlajkami|Znakových jazyků je na světě přes tři sta. Český se liší i od slovenského a má vlastní pravidla.
ja33|Co znamená rčení být pod psa?|Být špatný|Být věrný|Být rychlý|Být hlídaný|Když je počasí pod psa, je hnusně. Anglicky místo toho padají z nebe kočky a psi.
ja34|Podle čeho se jmenuje měsíc říjen?|Podle jelení říje|Podle starého boha|Podle řeky|Podle ryb|České názvy měsíců jsou z přírody. V říjnu troubí jeleni a v listopadu padá listí.
ja35|Odkud má jméno středa?|Je uprostřed týdne|Podle středníku|Podle starého krále|Podle střely|Neděle se jmenuje podle toho, že se nedělá. Pátek je pátý a čtvrtek čtvrtý den.
ja36|Co je pranostika?|Lidová předpověď počasí|Stará večerní modlitba|Slovo z cizího jazyka|Nápoj z lesních bylin|Pranostika „Medardova kápě, čtyřicet dní kape“ vychází jen někdy, ale začátek léta u nás bývá deštivý.
` }
    ];
    // Řádky se rozdělí až při prvním použití (start aplikace jen načte text): [{ id, theme, topic, q, choices (první je správná), fact }]
    let list = null;
    const all = () => {
        if (!list) list = THEMES.flatMap(theme => theme.lines.split('\n').filter(Boolean).map(line => {
            const [id, q, right, a, b, c, fact] = line.split('|');
            return { id, theme: theme.id, topic: theme.topic, q, choices: [right, a, b, c], fact };
        }));
        return list;
    };
    return { all, themes: () => THEMES.map(({ id, name, topic }) => ({ id, name, topic })) };
});
