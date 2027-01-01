// Hnízdo (sovička z vejce, docs/SOVICKA.md): čistá logika bez DOMu a bez sítě. Obrazovky má nest-ui.js, napojení na hry app.js.
// Stav v zařízení (mudrlant.hnizdo) a v účtu přes bonus-sync.js (část „hnizdo“, slučuje merge níže, sovička se nikdy neztratí).
//
// Čas se počítá jen z pražských dnů (klíče RRRR-MM-DD), žádný běžící časovač: potřeba klesne o 25 za každý den bez péče, dny hlídání
// (babička sova) se nepočítají. Růst počítá jen dny, kdy je „Co dnes potřebuje“ celé hotové a sovička není nemocná.
// Fáze: vejce 7 dní, holátko 7, mládě 14, mladá sova 21, dospívající 21, pak dospělá (zůstane v hnízdě, dokud ji hráč nepošle do Sovího
// lesa; nic nepotřebuje a nikdy neodletí; z lesa se dá vzít zpátky do prázdného hnízda). Vánoční hýlek a želvička z Novoročního vejce rostou rychleji (SPECIES.hyl.grow:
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
    // Části logiky po tématech (každá má create(ctx) a volá se níž na místě, kde kód dřív byl; výstupy jsou dál v API Nest.*):
    // karty a sbírka (nest-karty.js), Tržnice (nest-trznice.js), Soví les (nest-les.js), výměny a Burza (nest-vymeny.js),
    // balíčky karet od Mudrlanta (nest-balicky.js), stavba dalších hnízd (nest-stavba.js), páry v lese, rodokmen a návštěvy rodičů
    // (nest-par.js), upozornění při problému (nest-upozorneni.js), rodné jméno a zvykání na nové jméno (nest-jmeno.js), obaly dárků (nest-obaly.js)
    const Karty = typeof module === 'object' && module.exports ? require('./nest-karty.js') : root.MudrlantNestKarty;
    const Trznice = typeof module === 'object' && module.exports ? require('./nest-trznice.js') : root.MudrlantNestTrznice;
    const Kraje = typeof module === 'object' && module.exports ? require('./nest-kraje.js') : root.MudrlantNestKraje;
    const Les = typeof module === 'object' && module.exports ? require('./nest-les.js') : root.MudrlantNestLes;
    const Vymeny = typeof module === 'object' && module.exports ? require('./nest-vymeny.js') : root.MudrlantNestVymeny;
    // Výměna čehokoliv mezi přáteli: balíček za balíček (nest-smena.js, docs/sovicka/44-vymena-cehokoliv.md)
    const Smena = typeof module === 'object' && module.exports ? require('./nest-smena.js') : root.MudrlantNestSmena;
    // Karty a role po sloučení dvou zařízení (nest-spojeni.js, docs/sovicka/109-karty-a-ochrana-serie.md)
    const Spojeni = typeof module === 'object' && module.exports ? require('./nest-spojeni.js') : root.MudrlantNestSpojeni;
    // Pořadí přesunů tvora mezi hráči podle času serveru (nest-presuny.js, docs/sovicka/104-kontrola-vymen.md)
    const Presuny = typeof module === 'object' && module.exports ? require('./nest-presuny.js') : root.MudrlantNestPresuny;
    // Sázka o peříčka ve výzvě: úschova vkladu, výhra a prohra (nest-sazky.js, docs/sovicka/55-sazka-o-pericka.md)
    const Sazky = typeof module === 'object' && module.exports ? require('./nest-sazky.js') : root.MudrlantNestSazky;
    // Sčítání starých odměn (nest-odmeny.js, docs/sovicka/103-kontrola-hnizda.md)
    const Odmeny = typeof module === 'object' && module.exports ? require('./nest-odmeny.js') : root.MudrlantNestOdmeny;
    // Hlídání babičkou sovou a vejce ve skladu během něj (nest-hlidani.js, docs/sovicka/107-hlidani-sklad-datum.md)
    const Hlidani = typeof module === 'object' && module.exports ? require('./nest-hlidani.js') : root.MudrlantNestHlidani;
    // Vejce za sérii Kvízu dne a Dnešních otázek, i to, které čeká na místo ve skladu (nest-serie.js, oddíl 107)
    const Serie = typeof module === 'object' && module.exports ? require('./nest-serie.js') : root.MudrlantNestSerie;
    // Odměny za Karetní duel: peříčka a materiál za hru, milníky za výhry (nest-duel-odmeny.js, docs/sovicka/114-odmeny-za-duel.md)
    const DuelOdmeny = typeof module === 'object' && module.exports ? require('./nest-duel-odmeny.js') : root.MudrlantNestDuelOdmeny;
    const DobyvaniOdmeny = typeof module === 'object' && module.exports ? require('./nest-dobyvani-odmeny.js') : root.MudrlantNestDobyvaniOdmeny;
    // Čistý den: peříčka za čistý den do Hnízda (nest-cisty.js, docs/sovicka/77-cisty-den.md)
    const Cisty = typeof module === 'object' && module.exports ? require('./nest-cisty.js') : root.MudrlantNestCisty;
    // Balíčky karet od Mudrlanta: na Burze a v dárku, šance v balíčku (nest-balicky.js)
    const Balicky = typeof module === 'object' && module.exports ? require('./nest-balicky.js') : root.MudrlantNestBalicky;
    // Dárek a nabídky od Mudrlanta: přijetí mladého tvora a karty ze schránky, obsah pro formulář správce (nest-mudrlant.js)
    const Mudrlant = typeof module === 'object' && module.exports ? require('./nest-mudrlant.js') : root.MudrlantNestMudrlant;
    // Ochrana série a pomůcky v dárku od Mudrlanta: druhy, stropy, obrázky a věty (nest-pomucky.js, docs/sovicka/34b-mudrlant.md)
    const Pomucky = typeof module === 'object' && module.exports ? require('./nest-pomucky.js') : root.MudrlantNestPomucky;
    // Obaly dárků od Mudrlanta: seznam, obrázek, obal podle dne (nest-obaly.js, docs/sovicka/34c-rozbaleni-darku.md)
    const Obaly = typeof module === 'object' && module.exports ? require('./nest-obaly.js') : root.MudrlantNestObaly;
    const Stavba = typeof module === 'object' && module.exports ? require('./nest-stavba.js') : root.MudrlantNestStavba;
    // Speciální domovy tvorů (docs/sovicka/72-specialni-domovy.md): statická tabulka hned pro HOMES, homeOf a kindOf, logika create(ctx)
    const Zima = typeof module === 'object' && module.exports ? require('./nest-zima.js') : root.MudrlantNestZima;
    const Domovy = typeof module === 'object' && module.exports ? require('./nest-domovy.js') : root.MudrlantNestDomovy;
    // Rychlá stavba domova pro ptáky, kteří nehnízdí na stromě (docs/sovicka/164-stavba-domova.md)
    const DomovStavba = typeof module === 'object' && module.exports ? require('./nest-domov-stavba.js') : root.MudrlantNestDomovStavba;
    const Par = typeof module === 'object' && module.exports ? require('./nest-par.js') : root.MudrlantNestPar;
    const Upozorneni = typeof module === 'object' && module.exports ? require('./nest-upozorneni.js') : root.MudrlantNestUpozorneni;
    // Rodné jméno a zvykání dospělého na nové jméno (nest-jmeno.js, docs/sovicka/41-rodne-jmeno.md)
    const Jmeno = typeof module === 'object' && module.exports ? require('./nest-jmeno.js') : root.MudrlantNestJmeno;
    // Jednorázové nápovědy (průvodce při první návštěvě, karta K čemu jsou) synchronizované přes účet (nest-napovedy.js, oddíl 42)
    const Napovedy = typeof module === 'object' && module.exports ? require('./nest-napovedy.js') : root.MudrlantNestNapovedy;
    // Talent a péče, které jdou vidět: postup k další hvězdičce, věta, dnešní péče a oznámení „Talent zesílil“ (nest-talent.js, oddíl 23)
    const Talent = typeof module === 'object' && module.exports ? require('./nest-talent.js') : root.MudrlantNestTalent;
    // Strážce a hravé sovy, které jdou vidět: Odvaha (paraziti, nepořádek, nemoc), Hravost (hraní s mládětem, nálezy v lese), oznámení
    // nové dovednosti (nest-strazce.js, docs/sovicka/47-schopnosti-k-necemu.md)
    const Strazce = typeof module === 'object' && module.exports ? require('./nest-strazce.js') : root.MudrlantNestStrazce;
    // Chytrý parťák a jedna Moudrost: rada v tréninku, pomoc mimo obor, učení v lese jako jiskry Moudrosti (nest-partak.js, oddíl 47)
    const Partak = typeof module === 'object' && module.exports ? require('./nest-partak.js') : root.MudrlantNestPartak;
    // Pouto dospělého parťáka: roste za hraní, nejvýš jednou za 7 dní (nest-pouto.js, docs/sovicka/85-karetni-duel.md 85.21)
    const Pouto = typeof module === 'object' && module.exports ? require('./nest-pouto.js') : root.MudrlantNestPouto;
    // Druhá várka předmětů, druhá oblíbená jídla a zásobníky věcí za hry (nest-predmety.js, docs/sovicka/138-nove-predmety.md)
    const Predmety = typeof module === 'object' && module.exports ? require('./nest-predmety.js') : root.MudrlantNestPredmety;
    // Vitrína nálezů: co tvorové sami přinesou domů (nest-nalezy.js, docs/sovicka/138-nove-predmety.md)
    const Nalezy = typeof module === 'object' && module.exports ? require('./nest-nalezy.js') : root.MudrlantNestNalezy;
    // Výchova: jídlo posílí útok nebo výdrž a hraní schopnost do Karetního duelu (nest-vychova.js, docs/sovicka/135-vychova-a-predmety.md)
    const Vychova = typeof module === 'object' && module.exports ? require('./nest-vychova.js') : root.MudrlantNestVychova;
    // Přání dne: každý den si jeden tvor doma přeje drobnost k běžné péči (nest-prani-dne.js, docs/sovicka/137-prani-dne.md)
    const PraniDne = typeof module === 'object' && module.exports ? require('./nest-prani-dne.js') : root.MudrlantNestPraniDne;
    // Nátěr realistického vejce: obrys druhu zůstává, mění se barva a vzor (nest-nater.js)
    const Nater = typeof module === 'object' && module.exports ? require('./nest-nater.js') : root.MudrlantNestNater;
    // Vejce, které potřebuje trpělivost: volba před líhnutím (nest-zrani.js, oddíl 120)
    const Zrani = typeof module === 'object' && module.exports ? require('./nest-zrani.js') : root.MudrlantNestZrani;
    // Božská vejce za pevné cíle: hvězdy za správné odpovědi místo zahřívání (nest-bozske.js, docs/sovicka/180-bozska-vejce.md)
    const Bozske = typeof module === 'object' && module.exports ? require('./nest-bozske.js') : root.MudrlantNestBozske;
    const Vzory = typeof module === 'object' && module.exports ? require('./nest-vzory.js') : root.MudrlantNestVzory;
    // Péče a nemoci podle skupiny tvora: s peřím, bez peří a pod vodou (nest-skupiny.js, oddíl 150)
    const Skupiny = typeof module === 'object' && module.exports ? require('./nest-skupiny.js') : root.MudrlantNestSkupiny;
    // Realistická vejce: skutečné vejce druhu, nátěr při převzetí, přemalování, kukaččí vejce a atlas vajec (nest-realvejce.js, oddíl 82)
    const RealVejce = typeof module === 'object' && module.exports ? require('./nest-realvejce.js') : root.MudrlantNestRealVejce;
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
    // Verze 10 (24. 12. 2026, docs/sovicka/19-barvy-a-album.md, Verze uložení v účtu): jednou opraví barvu tvorovi, kterému starší
    // verze po synchronizaci zapsala původní místo vylosované (upgradeCreatures)
    const VERSION = 10;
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
        // Čtyři běžné sovy ze světa (22. 12. 2026, schéma 99, docs/sovicka/91-nove-sovy.md, obrázky docs/obrazky/98-nove-sovy.md):
        // stejná pravidla jako ostatní běžné sovy, dělí se s nimi o běžné vejce. Výreček americký má i přirozenou šedou formu.
        kralici: { name: 'Sýček králičí', short: 'Sýček králičí', tier: 'bezne', fact: 'Malá sova na dlouhých nohách z amerických plání. Bydlí pod zemí v noře, často po psounech, a venku běhá i ve dne. Když někdo leze do nory, mláďata zasyčí jako chřestýš.' },
        virginsky: { name: 'Výr virginský', short: 'Výr virginský', tier: 'bezne', fact: 'Silná sova s velkými oušky ze Severní, Střední i Jižní Ameriky. Patří k mála lovcům, kteří si troufnou i na skunka. Ouška jsou jen pera, opravdové uši má schované v peří.' },
        brylaty: { name: 'Puštík brýlatý', short: 'Puštík brýlatý', tier: 'bezne', fact: 'Sova z tropických lesů od Mexika po Argentinu s bílými brýlemi kolem očí. Mláďata vypadají obráceně: jsou celá bílá s tmavou maskou. Místo houkání jako by klepal, v Brazílii se mu proto říká klepající sova.' },
        americky: { name: 'Výreček americký', short: 'Výreček americký', tier: 'bezne', fact: 'Malá ouškatá sova z východu Severní Ameriky, bydlí i v parcích a zahradách. Bývá rezavá, nebo šedá. V Texasu nosí do hnízda živé hady slepany, kteří v něm vyjídají larvy hmyzu.' },
        // Běžní ptáci z běžných vajec (docs/SOVICKA.md oddíl 61, obrázky docs/OBRAZKY.md oddíl 78, Gemini, 20. 12. 2026): skuteční ptáci,
        // kteří nejsou sovy (bird), s pohádkovými barvami jako vzácní ptáci (paint). Dělí se o běžné vejce se sovami, šance na vzácné
        // a super vzácné vejce se nemění.
        sykora: { paint: true, name: 'Sýkora koňadra', short: 'Sýkora', tier: 'bezne', bird: true, g: 'f', wings: true, sink: [0, 0.03, 0, 0, 0.02, 0.03], fact: 'Naše nejhojnější sýkora s černou hlavou, bílými tvářemi a žlutým bříškem. Na jaře se ozývá zvonivým „ci-ci-be“. Hnízdí v dutinách stromů i v budkách a v zimě ráda chodí na krmítko.' },
        kos: { paint: true, name: 'Kos černý', short: 'Kos', tier: 'bezne', bird: true, g: 'm', wings: true, sink: [0, 0, 0.04, 0, 0.05, 0.03], dx: [0, 0, 0, 0, 0, 0.05], fact: 'Sameček je celý černý se žlutooranžovým zobákem a kroužkem kolem oka, samička je hnědá. Kosi dřív žili jen v lesích, dnes zpívají na střechách a anténách ve městech a na trávníku hledají žížaly.' },
        vrabec: { paint: true, name: 'Vrabec domácí', short: 'Vrabec', tier: 'bezne', bird: true, g: 'm', wings: true, sink: [0, 0, 0.04, 0, 0.05, 0.03], fact: 'Žije skoro všude, kde bydlí lidé, a hnízdí ve škvírách pod střechami. Sameček má šedé temeno a černou náprsenku, samička je nenápadně hnědá. Vrabci se rádi koupou v prachu.' },
        cap: { paint: true, name: 'Čáp bílý', short: 'Čáp', tier: 'bezne', bird: true, g: 'm', wings: true, fact: 'Na zimu odlétá až do Afriky a na jaře se vrací do svého hnízda na komíně nebo na sloupu. Hnízdo každý rok přistavuje, takže staré hnízdo může vážit i stovky kilogramů. Dospělý čáp skoro nemá hlas, místo zpěvu klape zobákem.' },
        vlastovka: { paint: true, name: 'Vlaštovka obecná', short: 'Vlaštovka', tier: 'bezne', bird: true, g: 'f', wings: true, sink: [0, 0, 0, 0, 0.04, 0], dx: [0, 0.04, 0, 0, 0, -0.07], fact: 'Má dlouhý vidličkovitý ocas a rezavé hrdlo. Hnízdo si lepí z bláta uvnitř stájí a chlévů, hmyz loví jen v letu a na zimu odlétá do Afriky.' },
        kachna: { paint: true, name: 'Kachna divoká', short: 'Kachna', tier: 'bezne', bird: true, g: 'f', wings: true, fact: 'Nejběžnější divoká kachna. Kačer má lesklou zelenou hlavu a bílý obojek, samička je hnědě kropenatá. Peří si maže tukem ze žlázy u ocasu, a proto jí voda steče po zádech.' },
        // Osm dalších běžných ptáků (22. 12. 2026, schéma 100, docs/sovicka/92-novi-bezni-ptaci.md, obrázky docs/obrazky/99-novi-bezni-ptaci.md):
        // stejná pravidla jako šest ptáků výš, dělí se s nimi a s běžnými sovami o běžné vejce, šance na vzácné a super vzácné vejce se nemění.
        cervenka: { paint: true, name: 'Červenka obecná', short: 'Červenka', tier: 'bezne', bird: true, g: 'f', wings: true, fact: 'Malý ptáček s oranžovou tváří a hrudí. Zpívá i v zimě a své území si hlídá celý rok, u červenek zpívá sameček i samička. Mláďata jsou hnědá a kropenatá, oranžová náprsenka jim naroste až později.' },
        stehlik: { paint: true, name: 'Stehlík obecný', short: 'Stehlík', tier: 'bezne', bird: true, g: 'm', wings: true, dx: [0, 0, 0, -0.04, 0, 0], fact: 'Špičatým zobákem vytahuje semínka z bodláků a štětek. Dospělý stehlík má červenou masku a na černých křídlech široký žlutý pruh. Mladému se červená objeví až později.' },
        sojka: { paint: true, name: 'Sojka obecná', short: 'Sojka', tier: 'bezne', bird: true, g: 'f', wings: true, fact: 'Na podzim si schová do země tisíce žaludů. Z těch, na které zapomene, vyrostou nové duby. Na křídle má pole s modrými proužky a umí napodobit hlasy jiných ptáků.' },
        straka: { paint: true, name: 'Straka obecná', short: 'Straka', tier: 'bezne', bird: true, g: 'f', wings: true, dx: [0, 0, 0, 0, 0, -0.07], fact: 'V pokusu se poznala v zrcadle, to dokáže jen málo zvířat. Lesklé věci přitom nekrade, spíš se jich bojí. Černé peří se jí na slunci leskne modře a zeleně.' },
        strakapoud: { paint: true, name: 'Strakapoud velký', short: 'Strakapoud', tier: 'bezne', bird: true, g: 'm', wings: true, sink: [0, 0, 0, 0, 0.04, 0], fact: 'Bubnuje zobákem do suché větve, někdy víc než desetkrát za sekundu. Tak hlásí, že je tu doma. Mladí strakapoudi mají červené celé temeno, dospělý sameček jen skvrnu v týle.' },
        holub: { paint: true, name: 'Holub hřivnáč', short: 'Holub', tier: 'bezne', bird: true, g: 'm', wings: true, fact: 'Náš největší holub. Dospělý se pozná podle bílé skvrny na krku a bílého pruhu v křídle. Oba rodiče krmí holátka holubím mlékem, výživnou kašičkou, která vzniká ve voleti.' },
        brhlik: { paint: true, name: 'Brhlík lesní', short: 'Brhlík', tier: 'bezne', bird: true, g: 'm', wings: true, fact: 'Leze po kmeni i hlavou dolů, to strakapoud neumí. Hnízdí v dutinách a vchod si zmenší blátem, aby se dovnitř nedostal nikdo větší. Na zimu si schovává semínka do skulin v kůře.' },
        postolka: { paint: true, name: 'Poštolka obecná', short: 'Poštolka', tier: 'bezne', bird: true, g: 'f', wings: true, fact: 'Malý dravec, který se umí třepotat na místě ve vzduchu a hlavu přitom držet skoro bez hnutí. Hnízdí i na věžích a zdech. Sameček má šedomodrou hlavu a ocas, samička je hnědá a pruhovaná.' },
        // Havran polní (24. 12. 2026, schéma 108, docs/obrazky/111-havran-krkavec-kareta-chobotnice.md): běžný pták
        havran: { paint: true, name: 'Havran polní', short: 'Havran', tier: 'bezne', bird: true, g: 'm', wings: true, fact: 'Chytrý společenský pták, který hnízdí ve velkých koloniích v korunách stromů. Dospělého havrana poznáš podle světlé lysiny kolem kořene špičatého zobáku a huňatého peří na horní části nohou. Mladí havrani mají u zobáku ještě černé peří.' },
        rousny: { name: 'Sýc rousný', short: 'Sýc rousný', tier: 'vzacne', fact: 'Má překvapený výraz a nohy porostlé peřím až po drápky. Hnízdí v dutinách po datlech.' },
        belavy: { name: 'Puštík bělavý', short: 'Puštík bělavý', tier: 'vzacne', sink: [0, 0, 0, 0, 0.03, 0], fact: 'Velký světlý puštík severských lesů. U hnízda dokáže být velmi odvážný.' },
        krahujova: { name: 'Sovice krahujová', short: 'Sovice krahujová', tier: 'vzacne', fact: 'Dlouhým ocasem a pruhovanou hrudí připomíná jestřába. Loví i za bílého dne.' },
        snezna: { name: 'Sovice sněžná', short: 'Sovice sněžná', tier: 'vzacne', fact: 'Sněhově bílá sova arktické tundry. Za polárního dne loví i ve světle.' },
        bradaty: { name: 'Puštík bradatý', short: 'Puštík bradatý', tier: 'vzacne', fact: 'Obrovský obličej s kruhy a černá „bradka“. Myši slyší i pod vrstvou sněhu.' },
        vyr: { name: 'Výr velký', short: 'Výr', tier: 'vzacne', fact: 'Největší sova Evropy s oranžovýma očima a velkými oušky. Její hluboké „hú-ó“ je slyšet daleko.' },
        // Další skuteční ptáci ze vzácných vajec (docs/SOVICKA.md oddíl 29, každý údaj ze dvou zdrojů): dvě sovy jako ostatní sovy a tři
        // ptáci, kteří nejsou sovy (bird: texty, fáze a hlášky jako u tvorů, g rod, wings křídla). Skutečné barevné formy nemají; paint:
        // od 1. 12. 2026 pohádkové barvy jako super tvorové (rozhodnutí hráče, PAINT_CHANCE), fakt o skutečném zbarvení zůstane. Obrázky
        // docs/OBRAZKY.md oddíl 59 (tukan a plameňák od 20. 12. 2026 z Gemini, schéma 81). Druh bez obrázků by dostal ready: false (isReadySp).
        blakiston: { paint: true, name: 'Výr Blakistonův', short: 'Výr Blakistonův', tier: 'vzacne', fact: 'Největší sova světa: váží až 4,6 kilogramu a rozpětí křídel má skoro 2 metry. Žije u řek na Dálném východě, v Japonsku a Rusku, a loví hlavně ryby. Pro rybu se vrhne z břehu do mělké vody, nebo do ní rovnou vejde.' },
        trpaslici: { paint: true, name: 'Kulíšek trpasličí', short: 'Kulíšek trpasličí', tier: 'vzacne', fact: 'Nejmenší sova světa: měří asi 14 centimetrů a váží kolem 40 gramů. Hnízdí na pouštích na jihu USA a v Mexiku, často v dutinách, které do obřích kaktusů saguaro vyklovali datlové. Anglicky se jmenuje elf owl, sova skřítek.' },
        lednacek: { paint: true, name: 'Ledňáček říční', short: 'Ledňáček', tier: 'vzacne', bird: true, g: 'm', wings: true, sink: [0, 0, 0.05, 0.03, 0.04, 0.02], fact: 'Žije i u nás u čistých řek a rybníků. Číhá na větvi nad vodou a pro rybičku skočí střemhlav, hlavou napřed. Modré peří nebarví barvivo: dělá ho drobounká stavba pírek, která odráží hlavně modré světlo.' },
        tukan: { paint: true, name: 'Tukan obrovský', short: 'Tukan', tier: 'vzacne', bird: true, g: 'm', wings: true, sink: [0, 0, 0.1, 0.1, 0.1, 0.13], fact: 'Největší tukan, žije v Jižní Americe. Jeho obří oranžový zobák je uvnitř dutý a lehký. Když je horko, tukan se zobákem ochlazuje, a ve spánku si ho schová pod křídlo.' },
        plamenak: { paint: true, name: 'Plameňák růžový', short: 'Plameňák', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Mláďata plameňáků jsou šedá. Růžový je plameňák z potravy: drobní korýši a řasy, které cedí zobákem z vody, obsahují karotenoidy, oranžová barviva jako v mrkvi.' },
        // 9 dalších skutečných ptáků ze vzácných vajec (20. 12. 2026, schéma 83)
        papuchalk: { paint: true, name: 'Papuchalk severní', short: 'Papuchalk', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Severský mořský pták z Atlantiku. Pestře pruhovaný zobák má jen v době hnízdění, na zimu jeho vnější barevné destičky odpadnou a zobák zešedne. V zobáku unese i víc než deset rybiček najednou.' },
        kivi: { paint: true, name: 'Kivi jižní', short: 'Kivi', tier: 'vzacne', bird: true, g: 'm', wings: false, dx: [0, 0, 0.04, 0.06, 0.04, 0.06], fact: 'Nelétavý noční pták z Nového Zélandu. Křídla má tak drobná, že v peří nejsou skoro vidět. Jako jediný pták má nosní otvory až na špičce dlouhého zobáku, takže hledá potravu i čichem.' },
        pav: { paint: true, name: 'Páv korunkatý', short: 'Páv', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Nádherný vějíř pávů netvoří skutečný ocas, ale prodloužená horní ocasní pera. Oka na nich nehrají barvami kvůli barvivu, ale díky drobné stavbě pírek, která láme světlo.' },
        kolibrik: { paint: true, name: 'Kolibřík rubínový', short: 'Kolibřík', tier: 'vzacne', bird: true, g: 'm', wings: true, sink: [0, 0.06, 0.06, 0.11, 0.14, 0.11], dx: [0, 0, -0.04, 0, 0, 0], fact: 'Maličký americký pták, který dokáže viset na místě i couvat ve vzduchu. Křídly mávne až padesátkrát za vteřinu a živí se hlavně nektarem z květů a drobným hmyzem.' },
        husa: { paint: true, name: 'Husa landeská', short: 'Husa', tier: 'bezne', bird: true, g: 'f', wings: true, fact: 'Šedé plemeno domácí husy z francouzského kraje Landes. Jejím předkem je divoká husa velká, která bývá i víc než o polovinu lehčí než velké domácí husy.' },
        labut: { paint: true, name: 'Labuť velká', short: 'Labuť', tier: 'bezne', bird: true, g: 'f', wings: true, fact: 'Jeden z nejtěžších létajících ptáků. Mláďata jsou zpočátku šedohnědá a bílé peří získají až postupně, což inspirovalo pohádku o ošklivém káčátku.' },
        pelikan: { paint: true, name: 'Pelikán bílý', short: 'Pelikán', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Pod dlouhým zobákem má pružný kožní vak, který slouží jako podběrák na ryby. Při lovu se často spojuje do hejna a společně nahání rybky k mělčině.' },
        kakadu: { paint: true, name: 'Kakadu žlutočečelatý', short: 'Kakadu', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Bílý papoušek z Austrálie a Nové Guineje s výraznou žlutou chocholkou. Chocholku vztyčí, když je nadšený nebo zvědavý anebo když se chce ukázat. Dožívá se vysokého věku.' },
        ara: { paint: true, name: 'Ara ararauna', short: 'Ara', tier: 'vzacne', bird: true, g: 'm', wings: true, sink: [0, 0, 0, 0.06, 0.07, 0.07], dx: [0, 0, -0.04, 0, 0, 0], fact: 'Pestrý jihoamerický papoušek s modrými zády a zlatým bříškem. Silným zobákem snadno rozlouskne i tvrdé ořechy a žije v párech často po celý život.' },
        // Krkavec velký (24. 12. 2026, schéma 108): vzácný pták
        krkavec: { paint: true, name: 'Krkavec velký', short: 'Krkavec', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Největší pěvec světa s rozpětím křídel přes metr a čtvrt. Patří mezi nejchytřejší ptáky: dokáže řešit složité úkoly, používat nástroje i hrát si ve větru. Od havrana ho poznáš podle mohutného zobáku porostlého štětinami a rozčepýřeného peří na hrdle.' },
        // 8 vzácných ptáků s pestrými přírodními vejci (25. 12. 2026, schéma 119, docs/obrazky/117-osm-ptaku-pestra-vejce.md)
        alkoun: { paint: true, name: 'Alkoun úzkozobý', short: 'Alkoun', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Mořský pták severních útesů, který pod vodou doslova létá křídly a potopí se i hlouběji než sto metrů. Nestaví žádné hnízdo: samice klade jediné hruškovité vejce přímo na holou skalní římsu.' },
        tlustozoby: { paint: true, name: 'Alkoun tlustozobý', short: 'Tlustozobý', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Pták arktických útesů s krátkým silným zobákem, podél kterého vede bílá linka. Hnízdí v obrovských koloniích. Mládě asi ve třech týdnech skočí z útesu do moře a tatínek se o ně na vodě ještě několik týdnů stará.' },
        // Tři vzácní ptáci (30. 12. 2026, schéma 140, docs/sovicka/193-gekon-a-agama.md): kvesal i mandarinka jsou nakreslení jako sameček
        kvesal: { paint: true, name: 'Kvesal chocholatý', short: 'Kvesal', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Pták z horských mlžných lesů Střední Ameriky a státní symbol Guatemaly, kde se po něm jmenují i peníze. Samečkovi rostou nad ocasem závojová pera dlouhá i přes půl metru. Závojová pera nad ocasem dorůstají kvesalovi celé tři roky.' },
        mandelik: { paint: true, name: 'Mandelík fialovoprsý', short: 'Mandelík', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Pestrý pták afrických savan. Když se předvádí, vyletí vysoko nad stromy, složí křídla a padá dolů. Přitom se převaluje ze strany na stranu a hlasitě křičí. Sameček i samička vypadají stejně.' },
        mandarinka: { paint: true, name: 'Kachnička mandarinská', short: 'Mandarinka', tier: 'vzacne', bird: true, g: 'f', wings: true, fact: 'Kachnička z východní Asie, která hnízdí v dutinách stromů. Sameček má na zádech dvě oranžová pera zdvižená jako plachty. V Číně je pár mandarinek symbolem věrné lásky.' },
        drozd: { paint: true, name: 'Drozd stěhovavý', short: 'Drozd', tier: 'bezne', bird: true, g: 'm', wings: true, fact: 'Nejznámější severoamerický pěvec s cihlově oranžovou hrudí a žlutým zobákem. Často poskakuje po trávnících a poslouchá žížaly pod zemí. Proslavil se čistě tyrkysovými vejci bez jediné tečky.' },
        cetie: { paint: true, name: 'Cetie jižní', short: 'Cetie', tier: 'vzacne', bird: true, g: 'f', wings: true, fact: 'Nenápadný hnědý rákosní pěvec s širokým vztyčeným ocasem, kterého mnohem spíš uslyšíš, než uvidíš: z hustého křoví u vody se ozývá pronikavým výbušným zpěvem. Snáší sytě cihlově červená vejce.' },
        emu: { paint: true, name: 'Emu hnědý', short: 'Emu', tier: 'vzacne', bird: true, g: 'm', wings: false, fact: 'Po pštrosovi druhý největší pták na světě. Pochází z Austrálie. Neumí létat, ale dokáže běžet rychlostí až padesát kilometrů za hodinu. Na jeho obrovských tmavozelených vejcích sedí výhradně samec.' },
        tinama: { paint: true, name: 'Tinama větší', short: 'Tinama', tier: 'vzacne', bird: true, g: 'f', wings: true, fact: 'Plachý pralesní pták Střední a Jižní Ameriky, který se raději skrývá v podrostu a létá jen v nouzi. Snáší nápadná, zářivě tyrkysová vejce, tak lesklá, že vypadají jako glazovaný porcelán.' },
        sokol: { paint: true, name: 'Sokol stěhovavý', short: 'Sokol', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Nejrychlejší živočich na planetě: při střemhlavém letu za kořistí přesáhne rychlost tři sta kilometrů za hodinu. Hnízdí na vysokých skalních římsách i věžích měst a poznáš ho podle černé helmy a výrazného vousu pod okem.' },
        kulik: { paint: true, name: 'Kulík zlatý', short: 'Kulík', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Severský bahňák vřesovišť a tundry, který na jaře obléká zlatě skvrnitý svatební šat s černou hrudí a ostrým bílým pruhem. Při tahu uletí tisíce kilometrů a snáší čtyři hruškovitá okrová vejce špičkami k sobě.' },
        vlhovec: { paint: true, name: 'Vlhovec červenokřídlý', short: 'Vlhovec', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Severoamerický obyvatel mokřadů a rákosin. Samce bezpečně poznáš podle sametově černého peří a zářivě šarlatové skvrny se žlutým lemem na křídle, kterou hrdě ukazuje při obhajobě svého území.' },
        dudek: { paint: true, name: 'Dudek chocholatý', short: 'Dudek', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Pestrý pták pastvin a starých sadů, u nás vzácný a nejčastější na jižní Moravě. Chocholku rozevře do vějíře, když přistane nebo se vyleká. Dlouhým zahnutým zobákem vytahuje ze země krtonožky a larvy, hnízdí v dutinách.' },
        vlha: { paint: true, name: 'Vlha pestrá', short: 'Vlha', tier: 'vzacne', bird: true, g: 'f', wings: true, sink: [0, 0, 0, 0.03, 0.03, 0.06], fact: 'Jeden z nejpestřejších ptáků Evropy, který v létě hnízdí i na jižní Moravě. Má tyrkysové břicho, žluté hrdlo s černým límcem a kaštanový hřbet. Hnízdo si vyhrabává jako hlubokou noru v hlinitých a písčitých stěnách.' },
        modrinka: { paint: true, name: 'Sýkora modřinka', short: 'Modřinka', tier: 'bezne', bird: true, g: 'f', wings: true, sink: [0, 0, 0, 0.04, 0.03, 0.04], fact: 'Drobná a neobyčejně obratná sýkora, která u nás žije po celý rok v parcích, sadech i lesích. Poznáš ji podle kobaltově modré čepičky, bílých tváří s tmavým proužkem přes oko a žlutého bříška. Často visí hlavou dolů na špičkách tenkých větviček.' },
        penkava: { paint: true, name: 'Pěnkava obecná', short: 'Pěnkava', tier: 'bezne', bird: true, g: 'f', wings: true, sink: [0, 0, 0, 0.04, 0.04, 0.04], fact: 'Nejpočetnější pták v Česku: ozývá se znělým voláním „pink pink“ i veselým jarním trylkem skoro v každém lese, parku i zahradě. Samec má modrošedou hlavu a cihlově růžovou hruď, na křídlech vynikají dva bílé pruhy.' },
        parukarka: { paint: true, name: 'Sýkora parukářka', short: 'Parukářka', tier: 'bezne', bird: true, g: 'f', wings: true, fact: 'Obyvatelka našich jehličnatých lesů, kterou si nespleteš díky vysoké, špičaté a černobíle kropenaté chocholce. Je velmi čilá, často se ozývá drnčivým „cirr-r-r“ a hnízdo si vytesává v tlejícím dřevě starých stromů.' },
        mlynarik: { paint: true, name: 'Mlynařík dlouhoocasý', short: 'Mlynařík', tier: 'bezne', bird: true, g: 'm', wings: true, fact: 'Maličký načechraný ptáček podobný bílé, růžově šmrncnuté kuličce s mimořádně dlouhým stupňovitým ocasem. Mimo hnízdění létá v družných hejnech a na jaře si splétá kulovité mechové hnízdo pokryté lišejníkem a pavučinami.' },
        zvonek: { paint: true, name: 'Zvonek zelený', short: 'Zvonek', tier: 'bezne', bird: true, g: 'm', wings: true, fact: 'Zavalitý olivově zelený pěvec se zářivě žlutým lemem na složených křídlech a bocích vykrojeného ocasu. Ozývá se typickým táhlým „džüüü“ a často navštěvuje krmítka, kde silným zobákem louská slunečnicová semínka.' },
        cizek: { paint: true, name: 'Čížek lesní', short: 'Čížek', tier: 'bezne', bird: true, g: 'm', wings: true, fact: 'Drobný neposedný žlutozelený pěvec s černou čepičkou a malou skvrnkou pod zobákem. Často se věší i hlavou dolů na jehličnany, olše a břízy, aby ze šištiček a jehněd vybral drobná semínka.' },
        dlask: { paint: true, name: 'Dlask tlustozobý', short: 'Dlask', tier: 'bezne', bird: true, g: 'm', wings: true, fact: 'Největší z našich pěnkavovitých ptáků s nápadně mohutným ocelově šedomodrým zobákem. Zobákem dokáže bez námahy rozlousknout tvrdé pecky třešní a švestek, ale je plachý a většinou se drží vysoko v korunách stromů.' },
        krivka: { paint: true, name: 'Křivka obecná', short: 'Křivka', tier: 'bezne', bird: true, g: 'f', wings: true, fact: 'Typický obyvatel smrkových lesů se zkříženými špičkami zobáku, kterými jako kleštěmi rozevírá šišky a vybírá semínka. Když je úroda šišek velká, dokáže hnízdit klidně uprostřed zimy.' },
        brkoslav: { paint: true, name: 'Brkoslav severní', short: 'Brkoslav', tier: 'bezne', bird: true, g: 'm', wings: true, fact: 'Elegantní severský pěvec s výraznou chocholkou, černou maskou, žlutým koncem ocasu a červenými voskovými špičkami na křídlech. K nám přilétá v zimě ve velkých hejnech na jeřabiny a šípky.' },
        kralicek: { paint: true, name: 'Králíček obecný', short: 'Králíček', tier: 'bezne', bird: true, g: 'm', wings: true, fact: 'Nejmenší pták Evropy, váží jen kolem pěti gramů, asi jako kostka cukru. Na temeni má zářivý zlatožlutý proužek lemovaný černou linkou a téměř neustále poletuje mezi smrkovými větvičkami.' },
        kane: { paint: true, name: 'Káně lesní', short: 'Káně', tier: 'vzacne', bird: true, g: 'f', wings: true, fact: 'Náš nejběžnější dravec. Často pomalu krouží vysoko nad loukami a poli nebo tiše sedí na kůlu u cesty a vyhlíží hraboše. Má silně proměnlivé hnědé až světlé zbarvení.' },
        orel: { paint: true, name: 'Orel mořský', short: 'Orel', tier: 'vzacne', bird: true, g: 'm', wings: true, fact: 'Největší dravec České republiky s rozpětím křídel přes dva metry. Dospělý pták má nápadný mohutný žlutý zobák a čistě bílý klínovitý ocas. Hnízdí u rybníků a velkých řek.' },
        leguan: { paint: true, name: 'Leguán zelený', short: 'Leguán', tier: 'vzacne', reptile: true, g: 'm', wings: false, fact: 'Velký stromový ještěr z tropických pralesů Ameriky s výrazným hřebenem na zádech, kožním lalokem pod bradou a velkou kulatou šupinou na tváři. Živí se hlavně listy a ovocem.' },
        rosnicka: { paint: true, name: 'Rosnička zelená', short: 'Rosnička', say: 'rosnička', tier: 'vzacne', reptile: true, g: 'f', wings: false, fact: 'Drobná jasně zelená žabka s přísavkami na špičkách prstů, díky kterým snadno šplhá po listech a větvích. Samečci za jarních večerů hlasitě skřehotají u rybníků a tůní.' },
        zluva: { paint: true, name: 'Žluva hajní', short: 'Žluva', tier: 'bezne', bird: true, g: 'f', wings: true, fact: 'Zlatožlutý samec se v koruně stromu ztratí mezi listím prosvíceným sluncem, zato jeho flétnový hvizd „dylióliju“ poznáš hned. K nám přilétá z Afriky až na přelomu dubna a května.' },
        spacek: { paint: true, name: 'Špaček obecný', short: 'Špaček', tier: 'bezne', bird: true, g: 'm', wings: true, fact: 'Umí napodobit hlasy jiných ptáků i zvuky strojů. Na podzim se špačci slétají do obrovských hejn, která se na večerní obloze vlní jako mrak kouře.' },
        strizlik: { paint: true, name: 'Střízlík obecný', short: 'Střízlík', tier: 'bezne', bird: true, g: 'm', wings: true, fact: 'Váží kolem devíti gramů, a přesto je jedním z nejhlasitějších ptáků Evropy. Sameček postaví několik kulovitých hnízd a samička si vybere jedno, které se jí líbí.' },
        // Vzácný plaz ze vzácného vejce (docs/SOVICKA.md oddíl 56, docs/OBRAZKY.md oddíl 74): první vzácný tvor, který není sova ani pták.
        // Fáze CREATURE_PHASES, texty a hlášky jako tvor, bez křídel. Pohádkové barvy jako vzácní ptáci (paint) a pro původní barvu navíc
        // mění odstín a sytost podle nálady (moodCol, stejně jako skutečný chameleon díky drobným krystalkům v kůži).
        chameleon: { paint: true, moodCol: true, name: 'Chameleon pardálí', short: 'Chameleon', tier: 'vzacne', reptile: true, g: 'm', wings: false, fact: 'Pestrobarevný chameleon ze severu a východu Madagaskaru. Barvu mění během pár minut hlavně podle nálady, tepla a stresu, ne jen jako maskování: dělají to drobné krystalky v buňkách kůže, které odrážejí různé barvy světla. Každým okem umí hýbat zvlášť a hmyz chytá dlouhým lepkavým jazykem.' },
        // Ještěrka obecná (docs/SOVICKA.md oddíl 57, docs/OBRAZKY.md oddíl 75, běžná od 1. 1. 2027, oddíl 184): plaz, ženský rod, bez křídel, pohádkové barvy.
        jesterka: { paint: true, name: 'Ještěrka obecná', short: 'Ještěrka', tier: 'bezne', reptile: true, g: 'f', wings: false, dx: [0, 0, 0, -0.04, -0.04, -0.04], fact: 'Naše nejběžnější ještěrka: žije na slunných loukách, mezích a stráních. Sameček bývá na jaře jasně zelený, samička spíš hnědá. V nebezpečí umí pustit ocas, který jí pak znovu doroste.' },
        // Dva další vzácní plazi (22. 12. 2026, schéma 97, docs/obrazky/97-uzovka-varan-jezura.md): užovka stromová (had, na zídce vedle
        // ještěrky) a varan krajkový (Austrálie, od schématu 98 v blahovičníkovém háji). Bez křídel, pohádkové barvy jako ještěrka.
        uzovka: { paint: true, name: 'Užovka stromová', short: 'Užovka', tier: 'vzacne', reptile: true, g: 'f', wings: false, fact: 'Nejvzácnější had Česka, žije jen na pár teplých místech, třeba v Poohří a v Podyjí. Bývá dlouhá přes metr, výborně šplhá po stromech a není jedovatá. Právě užovka stromová se ovíjí kolem hole řeckého boha lékařství Asklépia, která je dodnes znakem lékařů.' },
        varan: { paint: true, name: 'Varan krajkový', short: 'Varan', tier: 'vzacne', reptile: true, g: 'm', wings: false, dx: [0, 0, 0, 0, 0, -0.04], fact: 'Velký ještěr z východní Austrálie, dorůstá až dvou metrů. Ostrými drápy vyšplhá na strom a vybírá ptačí hnízda. Vejce klade do termitiště: termiti díru zalepí a uvnitř je celou dobu teplo.' },
        // Kareta obrovská (24. 12. 2026, schéma 108): vzácný mořský plaz (Písečná pláž)
        kareta: { paint: true, name: 'Kareta obrovská', short: 'Kareta', say: 'kareta', tier: 'vzacne', reptile: true, g: 'f', wings: false, fact: 'Velká mořská želva teplých oceánů, která dokáže urazit tisíce kilometrů. Samička se po letech vrací naklást kulatá kožovitá vejce přesně na tu písečnou pláž, na které se sama vylíhla. Dospělé karety se živí hlavně mořskou trávou a řasami.' },
        // Dva plazi z Vyhřátých skal (30. 12. 2026, schéma 139, docs/sovicka/193-gekon-a-agama.md): domov skaly, bez křídel, pohádkové barvy.
        gekon: { paint: true, name: 'Gekon leopardí', short: 'Gekon', tier: 'vzacne', reptile: true, g: 'm', wings: false, fact: 'Noční ještěr ze skalnatých suchých krajin Pákistánu, Afghánistánu a okolních zemí. Na rozdíl od většiny gekonů má pohyblivá víčka, takže umí mrkat. V tlustém ocase si ukládá zásoby a v nebezpečí ho odhodí. Potom mu doroste nový.' },
        agama: { paint: true, name: 'Agama vousatá', short: 'Agama', tier: 'vzacne', reptile: true, g: 'f', wings: false, fact: 'Ještěr ze suchého vnitrozemí Austrálie. Když se cítí ohrožená, nafoukne ostnatý vous pod bradou a ten ztmavne. Menší agama na setkání s větší odpovídá pomalým máváním přední nohy, jako by zdravila.' },
        // Super vzácní tvorové (docs/SOVICKA.md, kolo 5): líhnou se jen ze svého tematického (nebo svátečního) vejce, nikdy z Tržnice.
        // kind: pohádkový / pravěký tvor (štítek v okně), g: rod (texty „vyrostl“ / „vyrostla“), wings: snímek protřepání křídel
        // (bez křídel se protřepe kódem jako holátko), say: jak zní v „Je to …!“ (jinak name malými písmeny)
        dracek: { name: 'Dráček', short: 'Dráček', tier: 'super', kind: 'pohadka', g: 'm', wings: true, fact: 'Pohádkový tvor: skuteční draci nikdy nežili. Největšímu žijícímu ještěrovi, varanu komodskému, se ale opravdu říká komodský drak.' },
        // sink: o kolik (podíl boxu) tvora ve scéně posunout dolů, když mu pod nohama visí dlouhý ocas (fénix od fáze 3 má nohy asi
        // v 70 % obrázku a ocas až dole): nohy pak sedí na mechu či bidýlku a ocas leží přes okraj, nevznáší se. Od 21. 12. 2026 i tukan,
        // kolibřík, ara, ledňáček, vlaštovka, sýkora, kos, vrabec a puštík bělavý: sink fáze = (spodek samolepky − spodek nižší nohy) / 512
        // v obrázku hnizdo-<druh>-<fáze>.webp, od 2 % (barvy, výrazy a křídla mají stejný rámec), docs/sovicka/18-opravy-a-prani.md
        // dx: o kolik (podíl boxu) tvora posunout vodorovně (kladné doprava), když v obrázku nestojí uprostřed: střed opory (nohou)
        // a trupu má sedět na středu pelíšku a stínu. Posun = (256 − (střed nohou + střed trupu) / 2) / 512 obrázku, jen od 3,5 %
        // (asi 5 % šířky pelíšku), zaokrouhleno na celé procento (přání hráče 21. 12. 2026), docs/sovicka/18-opravy-a-prani.md
        fenix: { name: 'Fénix', short: 'Fénix', tier: 'super', kind: 'pohadka', g: 'm', wings: true, sink: [0, 0, 0, 0.17, 0.19, 0.2], fact: 'Bájný pták ze starých pověstí: když zestárne, shoří a z popela vstane znovu mladý. Ve skutečnosti nikdy nežil.' },
        axolotl: { name: 'Axolotl mexický', short: 'Axolotl', tier: 'super', water: true, g: 'm', wings: false, fact: 'Mexický mlok, který celý život zůstává napůl mládětem s péřovitými žábrami. Ztracenou nohu si umí nechat znovu dorůst.' },
        tucnak: { name: 'Tučňák císařský', short: 'Tučňák', tier: 'super', g: 'm', wings: true, fact: 'Hnízdí uprostřed antarktické zimy. Vejce asi dva měsíce zahřívá sameček na nohou pod kožní řasou.' },
        robot: { name: 'Robot Šroubek', short: 'Robot Šroubek', say: 'robot Šroubek', tier: 'super', kind: 'pohadka', g: 'm', wings: false, fact: 'Vymyšlený pohádkový robot. Slovo robot vymyslel malíř Josef Čapek pro hru svého bratra Karla Čapka R.U.R. z roku 1920.' },
        raptor: { name: 'Velociraptor', short: 'Raptor', tier: 'super', kind: 'pravek', g: 'm', wings: false, dx: [0, 0.05, 0.04, 0.05, 0.06, 0.05], fact: 'Dinosaurus, který žil asi před 75 miliony let na území dnešního Mongolska. Byl velký asi jako krocan a měl peří.' },
        pterodaktyl: { name: 'Pterodaktyl', short: 'Pterodaktyl', tier: 'super', kind: 'pravek', g: 'm', wings: true, dx: [0, 0, 0, 0, 0, 0.04], fact: 'Pravěký létající plaz, ne dinosaurus. Křídlo z kožní blány měl napjaté na jediném, hodně dlouhém prstu.' },
        albatros: { name: 'Albatros stěhovavý', short: 'Albatros', tier: 'super', g: 'm', wings: true, fact: 'Má největší rozpětí křídel ze všech žijících ptáků, až 3,5 metru. Nad mořem umí plachtit celé hodiny skoro bez mávnutí.' },
        slepice: { name: 'Slepice domácí', short: 'Slepice', tier: 'super', g: 'f', wings: true, fact: 'Pochází z kura bankivského z lesů jihovýchodní Asie. Koupe se v prachu, aby měla čisté peří.' },
        pstros: { name: 'Pštros dvouprstý', short: 'Pštros', tier: 'super', g: 'm', wings: true, dx: [0, 0, 0, 0, 0, 0.05], fact: 'Největší žijící pták, snáší i největší vejce. Létat neumí, ale běží rychlostí až 70 km/h.' },
        ptakopysk: { name: 'Ptakopysk podivný', short: 'Ptakopysk', tier: 'super', g: 'm', wings: false, fact: 'Savec, který klade vejce. Mláďata pijí mléko, které matce vytéká přímo z kůže na břiše.' },
        // Vánoční tvor (docs/SOVICKA.md oddíl 16): líhne se jen z Vánočního vejce (sváteční, season) a bydlí ve vlastním hnízdě navíc,
        // ve Vánočním krmítku (home); z Sovího lesa se vrací tam, ne do hnízda. Kresba je sameček (červené bříško).
        // grow: roste rychleji než ostatní (vejce 3 dny tepla, pak fáze po 4, 5, 5 a 5 dnech péče = dospělý za 22 dní), ať ho hráč
        // vychová během Vánoc (vejce přichází od 1. 12., Vánoce končí 6. 1.)
        hyl: { name: 'Hýl obecný', short: 'Hýlek', say: 'hýlek', tier: 'super', season: 'vanoce', home: 'krmitko', g: 'm', wings: true, grow: [0, 3, 7, 12, 17, 22], fact: 'V zimě k nám hýli přilétají ze severu a rádi chodí ke krmítkům. Sameček má červené bříško, samička šedorůžové. Hnízdí v hustých smrcích a jejich vejce jsou světle modrozelená s tmavými tečkami.' },
        // Novoroční tvor (docs/SOVICKA.md oddíl 21): líhne se jen z Novoročního vejce za Půlnoční výzvu (midnight.js, jednou za Silvestr,
        // midnightReward) a bydlí v hnízdě jako ostatní. Na krunýři čtyřlístek, dospělá drží v tlapce prskavku.
        // Obrázky docs/OBRAZKY.md oddíl 51 (vygenerované 30. 11. 2026).
        zelvicka: { name: 'Želvička pro štěstí', short: 'Želvička', say: 'želvička', tier: 'super', season: 'novyrok', g: 'f', wings: false, grow: [0, 3, 7, 12, 17, 22], lag: 4, fact: 'Želvy kladou kožovitá vejce do písku nebo do hlíny a mláďata se po vylíhnutí vyhrabou na svět sama. Některé želvy se dožívají přes sto let, a proto jsou v mnoha zemích symbolem štěstí a dlouhého života. Čtyřlístek je vzácný: najdeš ho jen mezi tisíci obyčejnými trojlístky jetele.' },
        // Legendární tvorové (docs/SOVICKA.md oddíl 28, obrázky docs/OBRAZKY.md oddíl 56): pohádkoví, z vlastních vajec, která padají
        // ještě mnohem vzácněji než ostatní super vejce (SUPER_EGGS legend, LEGEND_CHANCE)
        noh: { name: 'Pták Noh', short: 'Pták Noh', say: 'pták Noh', tier: 'super', kind: 'pohadka', g: 'm', wings: true, fact: 'Pohádkový obří pták z Tisíce a jedné noci: námořník Sindibád se k jeho noze přivázal turbanem a pták ho odnesl z pustého ostrova. Ve skutečnosti nikdy nežil. Pověst možná vznikla podle vyhynulého ptáka z Madagaskaru, který snášel vejce velká jako meloun.' },
        hipogryf: { name: 'Hipogryf', short: 'Hipogryf', tier: 'super', kind: 'pohadka', g: 'm', wings: true, dx: [0, 0, 0, 0.04, 0, 0], fact: 'Bájný tvor napůl orel a napůl kůň. Proslavil ho italský básník Ludovico Ariosto v rytířském eposu Zuřivý Roland z roku 1516: rytíři na něm létali přes moře až do dalekých zemí. Ve skutečnosti nikdy nežil.' },
        // Krtník (oddíl 28, obrázky docs/OBRAZKY.md oddíl 73, Gemini): pohádkový tvor z románu Borise Viana Červená tráva (L'Herbe rouge,
        // 1950, ve francouzském originálu ouapiti). Vejce kniha nepopisuje: Hrbolaté vejce vychází z kamene se čtvercovou dírkou, pod kterým
        // krtník bydlí, z jeho kulatých bodlin a z červené trávy
        krtnik: { name: 'Krtník', short: 'Krtník', tier: 'super', kind: 'pohadka', g: 'm', wings: false, fact: 'Pohádkový tvor z románu Borise Viana Červená tráva z roku 1950, ve francouzském originálu ouapiti. Je zelený, má kulaté bodliny, a když ho hodíš do vody, udělá plop. Bydlí pod kamenem se čtvercovou dírkou a vyleze přesně na čtvrté pípnutí. Ve skutečnosti nikdy nežil.' },
        // Beruška / slunéčko sedmitečné (docs/SOVICKA.md oddíl 59, obrázky docs/OBRAZKY.md oddíl 76, Gemini Batch), od 24. 12. 2026
        // ze vzácného vejce jako ostatní bezobratlí (bug, docs/sovicka/97-bezobratli-vzacni.md):
        // věrná proměna přes 5 fází (malá larva → větší larva → kukla → čerstvá žlutá bez teček → dospělá červená se 7 tečkami).
        beruska: { paint: true, name: 'Slunéčko sedmitečné', short: 'Beruška', say: 'beruška', tier: 'vzacne', bug: true, g: 'f', wings: false, fact: 'Náš nejznámější brouk, lidově beruška. Z drobného žlutého vajíčka se vylíhne larva podobná maličkému tmavému krokodýlkovi, pak se zakuklí a čerstvě vylíhnutá beruška je zpočátku žlutooranžová bez teček. Počet teček neprozradí stáří berušky, ale její druh.' },
        // Legendární Nága (docs/SOVICKA.md oddíl 60, obrázky docs/OBRAZKY.md oddíl 77, Gemini Batch):
        // bájný had s korunkou z indické a jihovýchodní asijské mytologie, čistě zvířecí podoba, z Nefritového vejce.
        naga: { name: 'Nága', short: 'Nága', say: 'nága', tier: 'super', kind: 'pohadka', g: 'f', wings: false, fact: 'Bájná vodní bytost z klasické indické a jihovýchodní asijské mytologie, zobrazovaná jako ušlechtilý had s korunkou a kobřím límcem. V pověstech střeží prameny, řeky a poklady. Ve skutečnosti nikdy nežila.' },
        // 4 noví legendární tvorové (20. 12. 2026, schéma 88, Gemini Batch)
        salamandra: { name: 'Ohnivá salamandra', short: 'Salamandra', say: 'salamandra', tier: 'super', kind: 'pohadka', g: 'f', wings: false, dx: [0, 0, -0.04, 0, 0, -0.04], fact: 'Bájný mlok ze středověkých bestiářů, o kterém se věřilo, že dokáže žít uprostřed plamenů a chladit oheň. Ve skutečnosti žije jen obyčejný mlok skvrnitý, který má rád vlhko a stín.' },
        kokatrice: { name: 'Kokatrice', short: 'Kokatrice', say: 'kokatrice', tier: 'super', kind: 'pohadka', g: 'f', wings: true, dx: [0, 0, 0, 0, 0, 0.05], fact: 'Středověký bájný tvor s hlavou, hřebenem a křídly kohouta a dlouhým hadím ocasem. V erbech symbolizoval ostražitost a statečnost. Ve skutečnosti nikdy nežil.' },
        wyverna: { name: 'Wyverna', short: 'Wyverna', say: 'wyverna', tier: 'super', kind: 'pohadka', g: 'f', wings: true, fact: 'Ušlechtilý okřídlený drak z evropských středověkých erbů, často s oštěpovým hrotem na konci ocasu. V heraldice znamená sílu a ochranu. Ve skutečnosti nikdy nežil.' },
        amfisbaena: { name: 'Amfisbaena', short: 'Amfisbaena', say: 'amfisbaena', tier: 'super', kind: 'pohadka', g: 'f', wings: true, fact: 'Prastarý bájný tvor z antických a středověkých bestiářů: má dvě hlavy, jednu vpředu a druhou na konci ocasu, a často se zobrazuje s křídly a silnými nohama. Ve skutečnosti nikdy nežil.' },
        // Tři bájní ptáci (25. 12. 2026, schéma 115, docs/sovicka/120-garuda-aruna-cikavac.md). Garuda a Aruna jsou z jednoho Vejce věků:
        // kdo ho nechá dozrát, dočká se Garudy, kdo mu pomůže ven hned, najde Arunu (nest-zrani.js). Garuda je pro hinduisty i buddhisty
        // posvátný, proto pták z rodu Garudů, čistě zvířecí podoba a uctivý text.
        garuda: { name: 'Pták z rodu garudů', short: 'Garuda', say: 'Garuda', tier: 'super', kind: 'pohadka', g: 'm', wings: true, fact: 'Obří sluneční pták z indických bájí, kterého ctí hinduisté i buddhisté. Podle Mahábháraty se líhl celá staletí a na svět přišel zářivý jako oheň. V buddhistických příbězích jsou garudové celý rod obřích ptáků. Garudu mají ve státním znaku Indonésie i Thajsko.' },
        aruna: { name: 'Aruna, pták úsvitu', short: 'Aruna', say: 'Aruna', tier: 'super', kind: 'pohadka', g: 'm', wings: true, fact: 'V indických bájích netrpělivá Vinatá po pěti stech letech rozbila jedno ze dvou vajec. Vylíhl se z něj Aruna, který ještě neměl dorostlé nohy. Stal se vozatajem Slunce a jeho záře jsou ranní červánky. Arunova matka Vinatá nechala své druhé vejce v klidu dozrát.' },
        cikavac: { name: 'Cikavac', short: 'Cikavac', say: 'cikavac', tier: 'super', kind: 'pohadka', g: 'm', wings: true, fact: 'Bájný pták ze srbských pověstí s dlouhým zobákem a vakem jako pelikán. Líhl se z vejce černé slepice, které člověk nosil čtyřicet dní v podpaží. V noci nosil cikavac svému pánovi med z cizích úlů. Ve skutečnosti nikdy nežil.' },
        // Lochneska a jednorožec (25. 12. 2026, schéma 118, docs/sovicka/121-lochneska-jednorozec.md): první tvorové s třemi vzory
        lochneska: { name: 'Lochneská příšera', short: 'Lochneska', say: 'Lochneska', tier: 'super', kind: 'pohadka', g: 'f', wings: false, fact: 'Bájná obyvatelka skotského jezera Loch Ness, říká se jí Nessie. Slavná je od roku 1933. Nejznámější snímek z roku 1934 byl podvrh: krk s hlavou stál na hračkové ponorce. Skutečnou příšeru v jezeře nikdo nenašel.' },
        jednorozec: { name: 'Jednorožec', short: 'Jednorožec', say: 'jednorožec', tier: 'super', kind: 'pohadka', g: 'm', wings: false, fact: 'Bájný kůň s jedním rohem na čele. Ve středověku lidé věřili, že jeho roh očistí vodu od jedu, a místo něj kupovali kly narvalů. Jednorožec je národní zvíře Skotska. Ve skutečnosti nikdy nežil.' },
        // 8 bezobratlých (21. 12. 2026, schéma 93, Gemini Batch): do 24. 12. 2026 super vzácní z vlastních vajec, teď ze vzácného vejce
        // s pohádkovými barvami (bug, docs/sovicka/97-bezobratli-vzacni.md). Anax imperator je česky šídlo královské.
        vazka: { paint: true, name: 'Šídlo královské', short: 'Vážka', say: 'vážka', tier: 'vzacne', bug: true, g: 'f', wings: true, fact: 'Jedna z našich největších a nejobratnějších vážek. Jako larva žije pod vodou i dva roky a teprve pak se promění v bleskurychlého letce. Šídlo umí létat i pozpátku a složené oči mu zabírají skoro celou hlavu.' },
        svetluska: { paint: true, name: 'Světluška větší', short: 'Světluška', say: 'světluška', tier: 'vzacne', bug: true, g: 'f', wings: false, fact: 'Brouk známý svým jemným studeným světlem na konci zadečku, které vytváří chemická látka luciferin. Zářit dokážou už její larvy i malá kulatá vajíčka.' },
        tarantule: { paint: true, name: 'Sklípkan barevný', short: 'Tarantule', say: 'tarantule', tier: 'vzacne', bug: true, g: 'f', wings: false, fact: 'Stromový pavouk z karibského ostrova Martinik, proslulý zářivým tyrkysovým, purpurovým a oranžovým zbarvením. Svá vajíčka chrání v měkkém kulatém hedvábném kokonu.' },
        rohac: { paint: true, name: 'Roháč obecný', short: 'Roháč', say: 'roháč', tier: 'vzacne', bug: true, g: 'm', wings: false, fact: 'Největší brouk Evropy. Výrazné „parohy“ samečků jsou ve skutečnosti zvětšená kusadla, kterými se při soubojích snaží soupeře jen zvednout a shodit z větve. Jeho ponravy se vyvíjejí několik let v trouchnivějícím dubovém dřevě.' },
        snek: { paint: true, name: 'Hlemýžď zahradní', short: 'Šnek', say: 'šnek', tier: 'bezne', bug: true, g: 'm', wings: false, fact: 'Náš největší suchozemský plž. Na špičkách dvou delších tykadel má oči a kratšími hmatá kolem sebe. Do vlhké hlíny klade dokonale kulatá perleťově bílá vajíčka.' },
        rumenice: { paint: true, name: 'Ruměnice pospolná', short: 'Ruměnice', say: 'ruměnice', tier: 'bezne', bug: true, g: 'f', wings: false, fact: 'Nápadná červeno-černá ploštice, která se ráda vyhřívá na slunci v celých skupinkách u lípy. Její jasné barvy varují ptáky, že nechutná dobře.' },
        tesarik: { paint: true, name: 'Tesařík alpský', short: 'Tesařík', say: 'tesařík', tier: 'vzacne', bug: true, g: 'm', wings: false, fact: 'Vzácný modrošedý brouk s černými sametovými páskami a mimořádně dlouhými pruhovanými tykadly. Jeho larvy žijí ve starém bukovém dřevě a u nás je přísně chráněný.' },
        golias: { paint: true, name: 'Goliáš obrovský', short: 'Goliáš', say: 'goliáš', tier: 'vzacne', bug: true, g: 'm', wings: false, fact: 'Jeden z nejtěžších a největších brouků světa, který žije v afrických pralesích. Poznáš ho podle černobíle pruhovaného štítu a vínových krovek lemovaných bílou barvou.' },
        // Chobotnice karibská (24. 12. 2026, schéma 108): vzácný mořský bezobratlý (Písečná pláž)
        chobotnice: { paint: true, name: 'Chobotnice karibská', short: 'Chobotnice', say: 'chobotnice', tier: 'vzacne', bug: true, water: true, g: 'f', wings: false, fact: 'Chytrý hlavonožec z korálových útesů Karibiku se třemi srdci a modrou krví. Během zlomku vteřiny dokáže změnit barvu i povrch kůže, aby splynula s okolím. Samička pečlivě hlídá a ovívá hrozny svých průsvitných vajíček až do vylíhnutí.' },
        // Super vzácná ježura (22. 12. 2026, schéma 97, docs/obrazky/97-uzovka-varan-jezura.md): po ptakopyskovi, z Bodlinkového vejce
        jezura: { name: 'Ježura australská', short: 'Ježura', say: 'ježura', tier: 'super', g: 'f', wings: false, fact: 'Spolu s ptakopyskem patří k posledním savcům, kteří kladou vejce. Samička si jediné vejce nosí ve vaku na břiše a mládě se vylíhne asi za deset dní. V nebezpečí se svine do klubíčka z bodlin, nebo se bleskově zahrabe.' },
        // Mořský koník, mlok skvrnitý, 5 jedovatých/rohatých žab a legendární Yatagarasu (27. 12. 2026, schéma 121, docs/sovicka/147-konik-mlok-yatagarasu-zaby.md)
        konik: { paint: true, name: 'Mořský koník', short: 'Mořský koník', say: 'mořský koník', tier: 'vzacne', reptile: true, water: true, g: 'm', wings: false, fact: 'Drobná mořská ryba v krunýřku z kostěných destiček. Plave vzpřímeně a chápavým ocasem se přidržuje chaluh. Samička klade oranžové jikry do břišního vaku samečka, který je hlídá až do vylíhnutí mláďat.' },
        mlok: { paint: true, name: 'Mlok skvrnitý', short: 'Mlok', say: 'mlok', tier: 'vzacne', reptile: true, g: 'm', wings: false, fact: 'Ocasatý obojživelník z vlhkých listnatých lesů a lesních potůčků. Vajíčka nosí samice v sobě a do potůčku klade rovnou larvy se žábrami, které později vylezou na souš. Jasně žluté skvrny na černé kůži varují dravce před jedovatým sekretem.' },
        strasna: { paint: true, name: 'Pralesnička strašná', short: 'Pralesnička strašná', say: 'pralesnička strašná', tier: 'vzacne', reptile: true, g: 'f', wings: false, fact: 'Zlatě žlutá žabka z deštných pralesů Kolumbie, jedna z nejjedovatějších žab na světě. Vajíčka klade do spadaného listí a vylíhlé pulce odnese sameček na zádech do vody. Jed v přírodě získává nejspíš z drobných broučků, které loví.' },
        dvoubarva: { paint: true, name: 'Pralesnička dvoubarevná', short: 'Pralesnička dvoubarevná', say: 'pralesnička dvoubarevná', tier: 'vzacne', reptile: true, g: 'f', wings: false, fact: 'Pestrá jedovatá žabka z kolumbijských pralesů se žlutooranžovým hřbetem a tmavýma zadníma nohama. Vajíčka klade na vlhké listí v podrostu a vylíhlé pulce odnese sameček na zádech do tůňky.' },
        barvirska: { paint: true, name: 'Pralesnička barvířská', short: 'Pralesnička barvířská', say: 'pralesnička barvířská', tier: 'vzacne', reptile: true, g: 'f', wings: false, fact: 'Jedna z největších pralesniček Jižní Ameriky, proslulá zářivou kombinací černé, žluté a kobaltově modré. Z vajíček na vlhkých listech se líhnou pulci, o které pečují rodiče. Její pestré barvy varují dravce.' },
        trojbarva: { paint: true, name: 'Pralesnička trojbarvá', short: 'Pralesnička trojbarvá', say: 'pralesnička trojbarvá', tier: 'vzacne', reptile: true, g: 'f', wings: false, fact: 'Drobná ekvádorská pralesnička s vínově červenou kůží a jasnými žlutozelenými pruhy. Samička klade vajíčka do vlhkého spadaného listí a sameček po vylíhnutí nosí pulce na zádech do vody.' },
        rohatka: { paint: true, name: 'Rohatka Boieova', short: 'Rohatka', say: 'rohatka', tier: 'vzacne', reptile: true, g: 'f', wings: false, fact: 'Žába z brazilského pobřežního pralesa s výraznými kožními růžky nad očima, která se umí dokonale schovat mezi spadané listí. Vajíčka klade do lesních tůněk a líhnou se z nich malí pulci. Jméno připomíná přírodovědce Heinricha Boieho.' },
        yatagarasu: { name: 'Yatagarasu', short: 'Yatagarasu', say: 'Yatagarasu', tier: 'super', kind: 'pohadka', g: 'm', wings: true, fact: 'Posvátný třínohý krkavec z japonských mýtů, posel bohyně slunce Amaterasu a nebeský průvodce. Tři nohy podle tradice symbolizují nebe, zemi a člověka. Ve skutečnosti nikdy nežil.' },
        // Čtyři pravěcí tvorové do pravěké mýtiny (28. 12. 2026, oddíl 150, docs/obrazky/126-ryba-kreveta-dinosauri.md)
        triceratops: { name: 'Triceratops', short: 'Triceratops', tier: 'super', kind: 'pravek', g: 'm', wings: false, fact: 'Dinosaurus, jehož jméno znamená „tvář se třemi rohy“. Dva rohy nad očima měřily asi metr. Byl dlouhý asi 9 metrů, jedl rostliny a žil na samém konci doby dinosaurů, před 68 až 66 miliony let.' },
        stegosaurus: { name: 'Stegosaurus', short: 'Stegosaurus', tier: 'super', kind: 'pravek', g: 'm', wings: false, fact: 'Dinosaurus se dvěma řadami kostěných desek na zádech a čtyřmi ostny na ocase. Vážil několik tun, ale mozek měl velký asi jako švestka. Spásal nízké rostliny, třeba kapradiny.' },
        brachiosaurus: { name: 'Brachiosaurus', short: 'Brachiosaurus', tier: 'super', kind: 'pravek', g: 'm', wings: false, fact: 'Obří dinosaurus, jehož jméno znamená „pažní ještěr“: přední nohy měl delší než zadní. Byl dlouhý asi 22 metrů a listí okusoval i v korunách vysokých stromů. Žil před víc než 145 miliony let.' },
        archaeopteryx: { name: 'Archaeopteryx', short: 'Archaeopteryx', tier: 'super', kind: 'pravek', g: 'm', wings: true, fact: 'Pravěký opeřenec velký asi jako havran. Křídla a peří měl jako pták, ale k tomu zuby, na křídlech drápy a dlouhý kostěný ocas. Jeho jméno znamená „starobylé křídlo“ a zkameněliny se našly v Německu.' },
        // Dva tvorové pod vodu (28. 12. 2026, oddíl 150): ryba (fish, skupina jako plaz či bezobratlý) a super vzácná sladkovodní krevetka.
        // water = dýchá pod vodou, texty péče a nemocí podle toho (nest-skupiny.js). Bydlí spolu v podvodní zahradě.
        koi: { paint: true, name: 'Kapr koi', short: 'Kapr koi', tier: 'vzacne', fish: true, water: true, g: 'm', wings: false, fact: 'Pestrobarevný kapr, kterého vyšlechtili v Japonsku. Říká se mu tam nišikigoi, brokátový kapr. Dožívá se desítek let, pozná, kdo ho krmí, a naučí se brát jídlo z ruky.' },
        krevetka: { name: 'Krevetka sladkovodní', short: 'Krevetka', say: 'krevetka', tier: 'super', bug: true, water: true, g: 'f', wings: false, fact: 'Drobná krevetka z potoků a jezírek východní Asie, měří 3 až 4 centimetry. Samička nosí vajíčka pod zadečkem a ovívá je nožkami. Vylíhnou se z nich rovnou hotové malé krevetky.' },
        // Hydra a bazilišek (29. 12. 2026, schéma 131, docs/sovicka/177-hydra-bazilisek.md): Hydra bydlí v bažině, bájný bazilišek na zřícenině
        hydra: { name: 'Hydra', short: 'Hydra', say: 'hydra', tier: 'super', kind: 'pohadka', g: 'f', wings: false, fact: 'Mnohohlavý vodní had z řeckých bájí, který žil v bažinách u Lerny. Kolik měl hlav, vypráví každý jinak: nejčastěji devět, někde i padesát nebo sto. Ve skutečnosti nikdy nežil.' },
        bazilisek: { name: 'Bazilišek', short: 'Bazilišek', say: 'bazilišek', tier: 'super', kind: 'pohadka', g: 'm', wings: false, fact: 'Král hadů ze středověkých knih o zvířatech. Jeho jméno znamená v řečtině „malý král“ a na hlavě nosí něco jako korunku. Lidé věřili, že jeho pohled je smrtící a že se bojí lasičky. Ve skutečnosti nikdy nežil.' },
        // Pětice legendárních tvorů (29. 12. 2026, schéma 132, docs/sovicka/178-pet-legendarnich.md): sad, vodopád a ostrovní les jsou nové domovy,
        // Bennu bydlí v oáze a origami ptáček v dílně. Dodo je skutečný vyhynulý pták, proto nemá kind
        ohnivak: { name: 'Pták Ohnivák', short: 'Ohnivák', say: 'pták Ohnivák', tier: 'super', kind: 'pohadka', g: 'm', wings: true, dx: [0, 0, 0, -0.1, -0.14, -0.14], fact: 'Pták ze slovanských pohádek, kterému září zlaté peří. V pohádce Karla Jaromíra Erbena Pták Ohnivák a liška Ryška chodí do královské zahrady na zlatá jablka. Ve skutečnosti nikdy nežil.' },
        cinskydrak: { name: 'Čínský drak', short: 'Čínský drak', say: 'čínský drak', tier: 'super', kind: 'pohadka', g: 'm', wings: false, fact: 'Dlouhý drak z čínských bájí. Létá i bez křídel, patří k vodě a dešti a nosí štěstí. Podle pověsti se v draka promění kapr, který na Žluté řece přeskočí vodopád zvaný Dračí brána. Ve skutečnosti nikdy nežil.' },
        bennu: { name: 'Bennu', short: 'Bennu', say: 'Bennu', tier: 'super', kind: 'pohadka', g: 'm', wings: true, fact: 'Pták z bájí starého Egypta. Malíři ho kreslili jako šedou volavku se dvěma dlouhými pery na hlavě. Možná právě podle něj vznikla pověst o fénixovi. Ve skutečnosti nikdy nežil.' },
        dodo: { name: 'Blboun nejapný', short: 'Dodo', say: 'dodo', tier: 'super', g: 'm', wings: false, fact: 'Velký nelétavý pták z ostrova Mauricius, říká se mu dodo nebo dronte mauricijský. Patří mezi holuby. Naposledy ho lidé spolehlivě viděli kolem roku 1662 a dnes je vyhynulý.' },
        origami: { name: 'Origami ptáček', short: 'Origami ptáček', say: 'origami ptáček', tier: 'super', kind: 'pohadka', g: 'm', wings: false, fact: 'Vymyšlený pohádkový ptáček složený z papíru. Origami je japonské umění skládat papír bez stříhání. Nejstarší známá kniha o skládání papíru pro radost vyšla v Japonsku roku 1797 a učí skládat jeřáby.' },
        // Božští tvorové (30. 12. 2026, docs/sovicka/180-bozska-vejce.md): jen z vejce za splněný cíl (SUPER_EGGS divine), jediný vzhled,
        // společný domov Hvězdný kruh. grow: vejce 21 hvězd, pak stejně dlouho jako ostatní (o 14 víc než GROW)
        pchanku: { name: 'Pchan-ku', short: 'Pchan-ku', say: 'Pchan-ku', tier: 'super', kind: 'pohadka', divine: true, g: 'm', wings: false, grow: [0, 21, 28, 42, 63, 84], fact: 'Obr z čínských bájí o vzniku světa. Na začátku byl jen chaos podobný vejci a v něm vyrostl Pchan-ku. Osmnáct tisíc let pak rostl a odděloval nebe od země. V Číně má dodnes chrámy.' },
        kejhal: { name: 'Velký Kejhal', short: 'Kejhal', say: 'Velký Kejhal', tier: 'super', kind: 'pohadka', divine: true, g: 'm', wings: true, grow: [0, 21, 28, 42, 63, 84], fact: 'Husa z bájí starého Egypta. O jejím vejci píšou Texty rakví i Kniha mrtvých a badatelé ho vykládají jako vejce slunce. Jméno má podle hlasitého kejhání.' },
        cheprer: { name: 'Cheprer', short: 'Cheprer', say: 'Cheprer', tier: 'super', kind: 'pohadka', divine: true, g: 'm', wings: true, wingsFrom: 4, grow: [0, 21, 28, 42, 63, 84], fact: 'Skarabeus z bájí starého Egypta, který představuje ranní slunce. Brouk valí po zemi kuličku a Egypťanům připomínal slunce putující po obloze. Nosili proto amulety skarabů, třeba z modrého lazuritu.' },
        // Obsidiánový motýl (30. 12. 2026, schéma 139, docs/sovicka/188-obsidianovy-motyl.md): housenka a kukla křídla nemají
        motyl: { name: 'Obsidiánový motýl', short: 'Obsidiánový motýl', say: 'motýl', tier: 'super', kind: 'pohadka', bug: true, g: 'm', wings: true, wingsFrom: 4, fact: 'Motýl z aztéckých bájí, pojmenovaný podle obsidiánu. Z tohoto černého sopečného skla dělali Aztékové ostré čepele. Ve skutečnosti nikdy nežil.' }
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
    // Vzácný plaz (oddíl 56): chameleon pardálí. Texty, fáze a hlášky jako tvor (CREATURE_PHASES), pohádkové barvy a změna barvy podle nálady.
    const isReptileSp = (sp) => Boolean(SPECIES[sp] && SPECIES[sp].reptile);
    const isMoodColSp = (sp) => Boolean(SPECIES[sp] && SPECIES[sp].moodCol);
    // Bezobratlý (docs/sovicka/97-bezobratli-vzacni.md): brouci, vážka, sklípkan a hlemýžď. Texty, fáze a hlášky jako tvor (CREATURE_PHASES)
    const isBugSp = (sp) => Boolean(SPECIES[sp] && SPECIES[sp].bug);
    // Ryba (oddíl 150): kapr koi. Texty, fáze a hlášky jako tvor (CREATURE_PHASES), pohádkové barvy
    const isFishSp = (sp) => Boolean(SPECIES[sp] && SPECIES[sp].fish);
    const isCreatureSp = (sp) => isSuperSp(sp) || isBirdSp(sp) || isReptileSp(sp) || isBugSp(sp) || isFishSp(sp);
    // Bezobratlí byli do dne BUG_FROM super vzácní. Tvor, který se vylíhl dřív nebo je ze super vejce, a karta z té doby mají jeho výhody
    // dál (třída karet, barvy, dárky): wasSuper = druh, jaký byl v daný den, rankOf = vzácnost konkrétního tvora
    const BUG_FROM = '2026-12-24';
    const wasSuper = (sp, day) => isSuperSp(sp) || (isBugSp(sp) && Boolean(day) && day < BUG_FROM);
    // Šest vzácných druhů je od COMMON_FROM běžných (docs/sovicka/184-presun-vzacnosti.md). Tvor, vejce i karta z doby před tím dnem
    // zůstanou vzácné: tierOn = vzácnost druhu v daný den, tierFits = vejce téhle vzácnosti druh smí skrývat (i vejce z doby před přesunem)
    const COMMON_FROM = '2027-01-01';
    const NOW_COMMON = ['husa', 'labut', 'drozd', 'jesterka', 'snek', 'rumenice'];
    const wasRare = (sp, day) => NOW_COMMON.includes(sp) && Boolean(day) && day < COMMON_FROM;
    const tierOn = (sp, day) => (!SPECIES[sp] ? 'bezne' : wasSuper(sp, day) ? 'super' : wasRare(sp, day) ? 'vzacne' : SPECIES[sp].tier);
    const tierFits = (sp, tier) => Boolean(SPECIES[sp]) && (SPECIES[sp].tier === tier || (tier === 'vzacne' && NOW_COMMON.includes(sp)));
    const rankOf = (c) => {
        if (!c || !SPECIES[c.sp]) return 'bezne';
        if (isBugSp(c.sp) && isSuperEgg(c.eg)) return 'super';
        const tier = tierOn(c.sp, c.hatched);
        return tier === 'bezne' && NOW_COMMON.includes(c.sp) && c.eg && EGG_SHAPES[c.eg.s] && eggTier(c) === 'vzacne' ? 'vzacne' : tier;
    };
    // Druh má obrázky a může se vylíhnout (ready: false = zatím ne, oddíl 29)
    const isReadySp = (sp) => Boolean(SPECIES[sp]) && SPECIES[sp].ready !== false;
    const READY_IDS = SPECIES_IDS.filter(isReadySp);
    // Pták ze vzácného vejce s pohádkovými barvami (oddíl 29, paint): skutečné formy nemá, ve hře ale dostane barvy jako super tvor
    const isPaintSp = (sp) => Boolean(SPECIES[sp] && SPECIES[sp].paint);
    // Fáze ptáků, kteří nejsou sovy (holátko jako u sov, dál jako tvorové)
    const BIRD_PHASES = ['Vejce', 'Holátko', 'Mládě', 'Odrostlé mládě', 'Dospívající', 'Dospělý'];
    const basePhases = (sp) => (isBirdSp(sp) ? BIRD_PHASES : (isSuperSp(sp) || isReptileSp(sp) || isBugSp(sp) || isFishSp(sp)) ? CREATURE_PHASES.map((name, i) => (i === 5 && SPECIES[sp].g === 'f' ? 'Dospělá' : name)) : PHASES);
    // Larva, kukla, pulec, káčátko: druhy, které dospívají jinak, mají vlastní názvy fází 1 až 4 (nest-skupiny.js FAZE)
    const phaseNames = (sp) => {
        const base = basePhases(sp);
        const own = Skupiny.FAZE[sp];
        return own ? [base[0], ...own, base[5]] : base;
    };
    // Názvy fází konkrétního tvora: dospělost podle jeho pohlaví („Dospělý“ u samečka sovy, „Dospělá“ u samičky dráčka)
    const phaseNamesOf = (c) => {
        // Vejce jen podle vzhledu (super vzácné „Mláďátko“, ostatní „Holátko“): podle druhu by napovědělo, kdo se vylíhne
        if (c && !c.hatched) return isSuperEgg(c.eg) ? CREATURE_PHASES : PHASES;
        const names = phaseNames(c && c.sp);
        if (!c || !c.sp) return names;
        const adult = isMasc(c) ? 'Dospělý' : 'Dospělá';
        return names[5] === adult ? names : names.map((name, i) => (i === 5 ? adult : name));
    };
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
        // Miska s vodou: od verze 6 pátá povinná potřeba (dřív bonus mezi potřebami navíc); robot místo vody dostává olejíček (needView, waterOf)
        voda: { label: 'Žízeň', action: 'Napojit', done: 'Napojeno', icon: 'waves' }
    };
    // Potřeby navíc (docs/SOVICKA.md oddíl 22): jen pro vylíhnutého mladého tvora v hnízdě či krmítku, nikdy nejsou v „Co dnes
    // potřebuje“, nezastaví růst a nezpůsobí nemoc. Za splnění peříčka a radost. every = po kolika dnech od posledního splnění se
    // objeví znovu, winter = jen v zimě (prosinec až únor, pražský den). Logika je v oddílu „Potřeby navíc“ níže (extrasOf, careExtra, learn).
    const EXTRA_NEEDS = {
        uceni: { label: 'Učení', action: 'Učit se', done: 'Naučeno', icon: 'graduation-cap', every: 2, feathers: 2 },
        uklid: { label: 'Úklid', action: 'Uklidit', done: 'Uklizeno', icon: 'brush', every: 4, feathers: 2 },
        zima: { label: 'Zima', action: 'Zahřát', done: 'V teple', icon: 'thermometer', every: 1, winter: true, feathers: 1 },
        // Oblíbená péče v domově (docs/sovicka/72-specialni-domovy.md, nest-domovy.js careOf): mladý tvor ve svém domově nebo host
        // v domově, hýl v krmítku. Název a ikonu dá domov (zaplavat si, vyhřát se u uhlíků), jednou denně zdarma
        domov: { label: 'Oblíbené', action: 'Užít si', done: 'Hotovo', icon: 'house', every: 1, home: true, feathers: Domovy.CARE_FEATHERS }
    };
    // Pořadí tlačítek: uspání až nakonec (přání uživatele 29. 12. 2026)
    const OWL_NEEDS = ['hlad', 'cistota', 'nalada', 'voda', 'odpocinek'];
    // Potřeby, které jdou splnit i bez předmětu (mazlení); za předmět je peříčko navíc. Vejce zahřeje jen dečka (WARM_ITEM), první
    // uspání za den jen lampička nebo polštářek (od 30. 11. 2026, docs/SOVICKA.md oddíl 17).
    const FREE_NEEDS = ['nalada', 'voda'];
    // Potřeby, které jdou po splnění zopakovat ještě ten den, kolikrát hráč chce (pohrát si, uspat): jen pro radost, zdarma a bez
    // předmětu, peříček a růstu (nic se nedá „vyfarmit“)
    const REPEAT_NEEDS = ['nalada', 'odpocinek'];
    // Lampička a polštářek: Mudrlant je dá k vylíhnutí (SLEEP_START) a denní balíček za Kvíz dne, když v zásobě není nic na spaní.
    // Na první uspání za den stačí kterákoli věc s need: 'odpocinek' (od 27. 12. 2026 i peřinka a ukolébavka, oddíl 138)
    const SLEEP_ITEMS = ['lampicka', 'polstarek'];
    const SLEEP_START = { lampicka: 1, polstarek: 1 };
    const WARM_ITEM = 'decka';
    const WARM_START = 2;
    // acc = 4. pád do účinku léku („Na rýmu“). Znění pro tvory bez peří a pod vodou má nest-skupiny.js (illOf)
    const ILLS = {
        bricho: { name: 'Bolení bříška', acc: 'bolení bříška', need: 'hlad', cure: 'bylinkovy-caj', sign: 'Drží se za bříško a nechce jíst.' },
        peri: { name: 'Svědění peří', acc: 'svědění peří', need: 'cistota', cure: 'levandulova-koupel', sign: 'Škrábe se a peří má rozčepýřené.' },
        stesk: { name: 'Stesk', acc: 'stesk', need: 'nalada', cure: 'hudebni-skrinka', sign: 'Sedí zády a smutně kouká.' },
        vycerpani: { name: 'Vyčerpání', acc: 'vyčerpání', need: 'odpocinek', cure: 'decka', sign: 'Klimbá a má kruhy pod očima.' },
        ryma: { name: 'Rýma', acc: 'rýmu', need: 'teplo', cure: 'caj-s-medem', sign: 'Kýchá a potřebuje teplo.' },
        // Žízeň (od verze 6): 5 dní bez misky s vodou (robot bez olejíčku); lék je minerálka, lékárnička taky
        zizen: { name: 'Žízeň', acc: 'žízeň', need: 'voda', cure: 'mineralka', sign: 'Má sucho v krku a nechce si hrát.' },
        // Paraziti (od PARASITE_FROM): hnízdo PARASITE_AFTER dní bez úklidu (potřeba navíc uklid, do té doby jen bonus bez postihu)
        paraziti: { name: 'Paraziti', acc: 'parazity', need: 'uklid', cure: 'vonave-bylinky', sign: 'Pořád se drbe, všude je plno nepořádku a něco v něm leze.' }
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
        brouci: { name: 'Miska s brouky', need: 'hlad', tier: 'basic', price: 6, note: 'Miska křupavých brouků. Sovy je loví i v přírodě.' },
        zizalky: { name: 'Žížalky', need: 'hlad', tier: 'basic', price: 6, note: 'Čerstvé žížalky, oblíbená ptačí svačina.' },
        'mysi-susenka': { name: 'Myší sušenka', need: 'hlad', tier: 'basic', price: 9, bonus: 1, note: 'Sušenka ve tvaru myšky, sytá dobrota.' },
        // Barevné pamlsky (docs/SOVICKA.md oddíl 19): nakrmí jako jiné jídlo a u super vzácného tvora od mláděte po
        // dospívajícího se den s pamlskem započítá do barvy, která se ustálí v dospělosti (tone: k jakým barvám COLORS táhne, podíly).
        // Sovám jen chutnají. Počítá se nejvýš jeden pamlsek za den (krmí se jednou denně), vzácné a třpytivé barvy jen mírně podpoří.
        boruvky: { name: 'Borůvková kulička', need: 'hlad', tier: 'basic', price: 8, tone: { pulnocni: 0.5, levandulova: 0.5 }, note: 'Barevný pamlsek: k modré a fialové.', fact: 'Borůvky barví modrofialové barvivo antokyan. Stejná skupina barviv dává barvu i ostružinám, červenému zelí nebo fialkám.' },
        koprivy: { name: 'Kopřivová kulička', need: 'hlad', tier: 'basic', price: 8, tone: { mechova: 1 }, note: 'Barevný pamlsek: k mechově zelené.', fact: 'Kopřivy jsou plné zeleného chlorofylu. Dřív se z nich barvila látka nazelenalo a dodnes se přidávají do čajů i polévek.' },
        krevetky: { name: 'Krevetková kulička', need: 'hlad', tier: 'basic', price: 8, tone: { koralova: 1 }, note: 'Barevný pamlsek: k růžové a korálové.', fact: 'Plameňáci se rodí šedí. Růžoví jsou z potravy: drobní korýši a řasy obsahují karotenoidy, oranžová barviva jako v mrkvi, a ta se ukládají do peří.' },
        orisky: { name: 'Oříšková kulička', need: 'hlad', tier: 'basic', price: 8, tone: { puvodni: 1 }, note: 'Barevný pamlsek: drží přirozenou barvu.', fact: 'Skořápky vlašských ořechů obsahují hnědé barvivo juglon. Dřív se jimi barvila vlna a dřevo do hněda.' },
        // Šest dalších barevných pamlsků (přání hráče 30. 11. 2026), každý k jedné nové běžné barvě
        kukurice: { name: 'Kukuřičná kulička', need: 'hlad', tier: 'basic', price: 8, tone: { slunecna: 1 }, note: 'Barevný pamlsek: ke slunečně žluté.', fact: 'Žlutá kukuřice obsahuje karotenoidy, žlutá a oranžová barviva. Slepice krmené kukuřicí snášejí vejce se sytě žlutým žloutkem a chovatelé kanárů dávají ptákům karotenoidy, aby měli sytější peří.' },
        mrkev: { name: 'Mrkvová kulička', need: 'hlad', tier: 'basic', price: 8, tone: { mandarinkova: 1 }, note: 'Barevný pamlsek: k mandarinkově oranžové.', fact: 'Mrkev je oranžová díky betakarotenu. Karotenoidy z potravy barví i lososy: jejich maso je růžovooranžové, protože jedí drobné korýše, kteří tato barviva obsahují.' },
        rasy: { name: 'Řasová kulička', need: 'hlad', tier: 'basic', price: 8, tone: { tyrkysova: 1 }, note: 'Barevný pamlsek: k tyrkysové.', fact: 'Spirulina je drobná modrozelená sinice, které se říká řasa. Její modré barvivo se přidává do cukrovinek. Plameňáci malí ji spásají v afrických jezerech a karotenoidy z ní jim barví peří do růžova, skoro jako ohnivému fénixovi.' },
        maliny: { name: 'Malinová kulička', need: 'hlad', tier: 'basic', price: 8, tone: { ruzova: 1 }, note: 'Barevný pamlsek: k růžové.', fact: 'Maliny barví antokyany, stejná skupina barviv jako u borůvek. Antokyany mění barvu podle kyselosti: šťáva z červeného zelí s octem zrůžoví a se sodou zmodrá až zezelená.' },
        // Kaštanová kulička nahradila Kakaovou (1. 12. 2026): kakao je skutečným zvířatům jedovaté. Starší uložení s kakaem se převede
        // (RENAMED_ITEMS), nic se neztratí
        kastany: { name: 'Kaštanová kulička', need: 'hlad', tier: 'basic', price: 8, tone: { cokoladova: 1 }, note: 'Barevný pamlsek: k čokoládově hnědé.', fact: 'Jedlé kaštany rostou na kaštanovníku setém v ostnatých slupkách a v zimě se prodávají pražené na vánočních trzích. Pozor: koňské kaštany z jírovce maďalu jsou jiný strom a jíst se nedají.' },
        mak: { name: 'Maková kulička', need: 'hlad', tier: 'basic', price: 8, tone: { popelava: 1 }, note: 'Barevný pamlsek: k popelavě šedé.', fact: 'Modrý mák má drobná šedomodrá semínka, jedna makovice jich ukrývá stovky. Česko patří k největším pěstitelům máku na světě, proto u nás nechybí na koláčích ani v buchtách.' },
        koupel: { name: 'Koupel', need: 'cistota', tier: 'basic', price: 7, note: 'Miska vlažné vody na koupání.' },
        hrebinek: { name: 'Hřebínek', need: 'cistota', tier: 'basic', price: 7, note: 'Učeše peří i srst a vyčistí šupiny.' },
        klubicko: { name: 'Klubíčko', need: 'nalada', tier: 'basic', price: 6, note: 'Klubíčko vlny na kutálení a honičku.' },
        'pericko-na-proutku': { name: 'Peříčko na proutku', need: 'nalada', tier: 'basic', price: 6, note: 'Peříčko na proutku, za kterým se dá skákat.' },
        zvonecek: { name: 'Zvoneček', need: 'nalada', tier: 'basic', price: 6, note: 'Cinká, když se do něj ťukne.' },
        lampicka: { name: 'Lampička', need: 'odpocinek', tier: 'basic', price: 6, note: 'Tlumené světýlko na dobrou noc. První uspání za den potřebuje jednu věc na spaní.' },
        polstarek: { name: 'Mechový polštářek', need: 'odpocinek', tier: 'basic', price: 6, note: 'Měkký polštářek z mechu. První uspání za den potřebuje jednu věc na spaní.' },
        'bylinkovy-caj': { name: 'Bylinkový čaj', cure: 'bricho', tier: 'lek', price: 12, note: 'Teplý bylinkový čaj, vyléčí bolení bříška.' },
        'levandulova-koupel': { name: 'Levandulová koupel', cure: 'peri', tier: 'lek', price: 12, note: 'Koupel s levandulí, vyléčí svědění.' },
        'hudebni-skrinka': { name: 'Hudební skříňka', cure: 'stesk', tier: 'lek', price: 12, note: 'Hraje veselou melodii, vyléčí stesk.' },
        decka: { name: 'Pletená dečka', need: 'teplo', cure: 'vycerpani', tier: 'lek', price: 12, note: 'Zahřeje vejce, vyléčí vyčerpání.' },
        'caj-s-medem': { name: 'Čaj s medem', cure: 'ryma', tier: 'lek', price: 12, note: 'Teplý čaj s medem, vyléčí rýmu.' },
        mineralka: { name: 'Čerstvá voda s minerály', cure: 'zizen', tier: 'lek', price: 12, note: 'Vyléčí žízeň a kalnou vodu.' },
        // Lék na parazity: skutečné sýkorky modřinky a špačci si do hnízda nosí čerstvé voňavé bylinky (ochrana hnízda před parazity)
        'vonave-bylinky': { name: 'Kytička z bylinek', cure: 'paraziti', tier: 'lek', price: 12, note: 'Vyžene parazity z hnízda. Sýkorky a špačci si do hnízda nosí čerstvé voňavé bylinky, třeba levanduli nebo řebříček. Vědci zkoumají, jestli tak odhánějí drobné parazity, jako jsou blechy a roztoči.' },
        // Lékárnička a posilovače: vzácné věci z odměn (BETTER_POOL) a od 11. 12. 2026 i v Tržnici za 80 peříček (přání hráče). Prodej
        // dál podle SELL_VALUE (nest-trznice.js), posilovač jde dát jen jeden za den (boost)
        lekarnicka: { name: 'Lékárnička', cure: '*', tier: 'better', price: 80, note: 'Vyléčí jakoukoli nemoc.' },
        'zlaty-pamlsek': { name: 'Zlatý pamlsek', boost: 'owl', tier: 'better', price: 80, note: 'Mládě vyroste o den navíc, takže dospěje o den dřív. Jen jeden posilovač za den.' },
        vitaminy: { name: 'Vitamíny', boost: 'owl', tier: 'better', price: 80, note: 'Mládě vyroste o den navíc, takže dospěje o den dřív. Jen jeden posilovač za den.' },
        'teply-kamen': { name: 'Teplý kámen', boost: 'egg', tier: 'better', price: 80, note: 'Vejce se vylíhne o den dřív. Jen jeden posilovač za den.' },
        'pomocnik-babicka-sova': { name: 'Hlídací babička sova', sit: true, tier: 'better', note: 'Pohlídá sovičku až 14 dní navíc.' },
        // --- Oddíl 22 (docs/SOVICKA.md): jídlo a hračky podle druhu, péče podle druhu, šála na zimu a výzdoba hnízda ---
        // likes = jak to zní v „má nejradši …“ (FAVS); only = jen pro tyto druhy (jinde se karta neukáže, v Tržnici je to napsané);
        // keep = nespotřebuje se (šála, výzdoba); deco = pozice, kam ozdoba jde (DECO_SLOTS); obrázky icons/hnizdo/predmet-<id>.webp
        // (docs/OBRAZKY.md oddíl 52, vlaječky široké přes celou dutinu)
        rybicka: { name: 'Rybička', need: 'hlad', tier: 'basic', price: 7, likes: 'rybičky', note: 'Čerstvá rybička k snědku.' },
        seminka: { name: 'Semínka', need: 'hlad', tier: 'basic', price: 6, likes: 'semínka', note: 'Hrst výživných semínek.' },
        olejnicka: { name: 'Olejnička', need: 'hlad', tier: 'basic', price: 7, only: ['robot'], likes: 'olejničku', note: 'Kapka oleje na promazání kloubů.' },
        papricka: { name: 'Pálivá paprička', need: 'hlad', tier: 'basic', price: 7, likes: 'pálivé papričky', note: 'Pálivá paprička pro odvážné mlsouny.' },
        datle: { name: 'Datle', need: 'hlad', tier: 'basic', price: 7, likes: 'datle', note: 'Sladké sušené datle.' },
        maso: { name: 'Masíčko', need: 'hlad', tier: 'basic', price: 7, likes: 'masíčko', note: 'Kousek masíčka na posilněnou.' },
        pampeliska: { name: 'Pampeliška', need: 'hlad', tier: 'basic', price: 6, likes: 'pampelišky', note: 'Žlutý květ pampelišky k snědku.' },
        siska: { name: 'Šiška', need: 'nalada', tier: 'basic', price: 6, likes: 'šišku', note: 'Šiška na kutálení a ozobávání.' },
        zrcatko: { name: 'Zrcátko', need: 'nalada', tier: 'basic', price: 6, likes: 'zrcátko', note: 'Zrcátko, ve kterém se dá zkoumat vlastní odraz.' },
        bubliny: { name: 'Bubliny', need: 'nalada', tier: 'basic', price: 6, likes: 'bubliny', note: 'Mýdlové bubliny na chytání.' },
        'micek-z-peri': { name: 'Míček z peří', need: 'nalada', tier: 'basic', price: 6, likes: 'míček z peří', note: 'Lehký míček z peří na pinkání.' },
        'piskova-koupel': { name: 'Písková koupel', need: 'cistota', tier: 'basic', price: 7, only: ['slepice', 'pstros'], likes: 'koupel v písku', note: 'Koupel v jemném písku vyčistí peří.' },
        'snehova-koupel': { name: 'Sněhová koupel', need: 'cistota', tier: 'basic', price: 7, only: ['tucnak'], likes: 'koupel ve sněhu', note: 'Koupel v čerstvém sněhu osvěží peří.' },
        lestidlo: { name: 'Leštidlo', need: 'cistota', tier: 'basic', price: 7, only: ['robot'], likes: 'leštění', note: 'Vyleští kovové tělo do lesku.' },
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
        vlna: { name: 'Chomáček vlny', mat: true, tier: 'mat', note: 'Na teplou výstelku nového hnízda.' },
        // --- Oddíl 164: materiál na domovy pro ptáky, kteří nehnízdí na stromě (nest-domov-stavba.js). bound: patří jen hráči (nekoupí se,
        // neprodá ani nevymění, server o něm neví), hry a péče dají jen kus, který na domov právě chybí
        hlina: { name: 'Hlína', mat: true, tier: 'mat', bound: true, note: 'Na stavbu domova pro ptáky.' },
        oblazky: { name: 'Oblázky', mat: true, tier: 'mat', bound: true, note: 'Kulaté kameny z potoka. Na stavbu domova pro ptáky, kteří nehnízdí na stromě.' },
        'sucha-trava': { name: 'Suchá tráva', mat: true, tier: 'mat', bound: true, note: 'Měkká a hřeje. Na stavbu domova pro ptáky.' },
        'spadane-listi': { name: 'Spadané listí', mat: true, tier: 'mat', bound: true, note: 'Na stavbu domova pro ptáky, kteří nehnízdí na stromě.' },
        orobinec: { name: 'Orobinec', mat: true, tier: 'mat', bound: true, note: 'Vysoká rostlina od vody s hnědými palicemi. Často se plete s rákosem. Na stavbu domova pro ptáky, kteří nehnízdí na stromě.' },
        kapradi: { name: 'Kapradí', mat: true, tier: 'mat', bound: true, note: 'Na stavbu domova pro ptáky, kteří nehnízdí na stromě.' },
        proutky: { name: 'Vrbové proutky', mat: true, tier: 'mat', bound: true, note: 'Tenké a ohebné. Na základ hnízda ve větvích.' },
        // --- Oddíl 138: druhá várka jídla, hraček, péče a výzdoby, Bylinka zapomnění a Zlatý glóbus (nest-predmety.js)
        ...Predmety.ITEMS
    };
    // Předměty, se kterými se obchoduje a které zná server (nest_admin_item_ids). Bez věcí, které patří jen hráči (bound: Zlatý glóbus za
    // plnou vitrínu nálezů, počítá ho stockOf, a materiál na domovy, oddíl 164): Burza, výměny a dárky dostanou jen TRADE_ITEMS, takže takovou věc ani neznají
    const ITEM_IDS = Object.keys(ITEMS).filter(id => !ITEMS[id].bound);
    const TRADE_ITEMS = Object.fromEntries(ITEM_IDS.map(id => [id, ITEMS[id]]));
    // Co může být v odměnách a zásobě uloženého Hnízda: předměty pro obchod a materiál na domovy
    const COUNT_IDS = [...ITEM_IDS, ...DomovStavba.HOME_MATS];
    // Předměty s novým id (staré id → nové): uložení ze starších verzí a z jiných zařízení se při načtení převedou (parse)
    const RENAMED_ITEMS = { kakao: 'kastany' };
    const itemArt = (id) => (id === 'pomocnik-babicka-sova' ? `${ART}/${id}.webp` : `${ART}/predmet-${id}.webp`);
    // Strop běžných předmětů (součet); co je nad ním, promění se v peříčka. Od 27. 12. 2026 90 (běžných věcí je 62 místo 34, oddíl 138;
    // předtím 60 a 30, oddíl 40); uložené odměny se nepřepočítávají, platí pro nové odměny a nákupy
    const COMMON_CAP = 90;
    // Povaha: name a text v ženském rodě, nameM a textM v mužském; personality() vrátí tvar podle pohlaví tvora (isMasc)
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
        'ovalne-pruhovane': { tier: 'vzacne' }, 'ovalne-mramorovane': { tier: 'vzacne' },
        // Dalších 16 vzácných vajec (docs/sovicka/62-vzacna-vejce.md, schéma 84): nové tvary a vzory, vzácné vejce se losuje mezi všemi
        'protahle-kropenate': { tier: 'vzacne' }, 'kulate-pruhovane': { tier: 'vzacne' }, 'velke-pruhovane': { tier: 'vzacne' }, 'protahle-pruhovane': { tier: 'vzacne' },
        'kulate-mramorovane': { tier: 'vzacne' }, 'velke-mramorovane': { tier: 'vzacne' }, 'protahle-mramorovane': { tier: 'vzacne' }, 'ovalne-vlnkovane': { tier: 'vzacne' },
        'kulate-puntikate': { tier: 'vzacne' }, 'ovalne-klikate': { tier: 'vzacne' }, 'ovalne-hvezdickove': { tier: 'vzacne' }, 'ovalne-kvetinove': { tier: 'vzacne' },
        'ovalne-listkove': { tier: 'vzacne' }, 'ovalne-kosoctverne': { tier: 'vzacne' }, 'ovalne-spiralove': { tier: 'vzacne' }, 'velke-srdickove': { tier: 'vzacne' },
        // Dalších 12 ozdobných vzácných vajec (docs/sovicka/63-ozdobna-vejce.md, schéma 85): krystaly, mráz, perly, krajka, vitráž a další
        'ovalne-krystalove': { tier: 'vzacne' }, 'ovalne-mrazive': { tier: 'vzacne' }, 'ovalne-perlove': { tier: 'vzacne' },
        'ovalne-krajkove': { tier: 'vzacne' }, 'ovalne-vitrazove': { tier: 'vzacne' }, 'kulate-hvezdne': { tier: 'vzacne' },
        'ovalne-pavi': { tier: 'vzacne' }, 'velke-mandalove': { tier: 'vzacne' }, 'ovalne-girlandove': { tier: 'vzacne' },
        'ovalne-vejirove': { tier: 'vzacne' }, 'protahle-plamenove': { tier: 'vzacne' }, 'kulate-mesicni': { tier: 'vzacne' },
        // Vzory v plných barvách ze sbírky vzorů (oddíl 195, nest-vzory.js; vzor: true = v losech vajec nejsou)
        ...Vzory.SHAPES
    };
    // Super vzácná vejce: každé má vlastní obrázek (bez přebarvení) a vždy se z něj vylíhne jeho tvor (sp, hráč ho do vylíhnutí nezná). Sváteční
    // vejce (season) jsou jen v daném období. fx = barva úlomků při líhnutí; hint = popis vejce
    // v hnízdě: jen vejce, nikdy tvor (co se vylíhne, je překvapení); tone = jak vejce vypadá (EGG_COLORS): táhne tvora při ustálení
    // barvy k podobné barvě (COLORS, colorWeights; super vejce má jinak eg.c vždy kremova).
    const SUPER_EGGS = {
        supinate: { sp: 'dracek', tone: 'zelena', name: 'Šupinaté vejce', hint: 'Smaragdové šupiny ve zlatě.', fx: '#2fae62', legend: true },
        ohnive: { sp: 'fenix', tone: 'zlata', name: 'Ohnivé vejce', hint: 'Plameny a zlatá očka v rudém smaltu.', fx: '#f0702c', legend: true },
        vodni: { sp: 'axolotl', tone: 'ruzova', name: 'Vodní vejce', hint: 'Průsvitné jako rosol, s bublinkami a lekníny.', fx: '#f2a3bd' },
        ledove: { sp: 'tucnak', tone: 'modra', name: 'Ledové vejce', hint: 'Broušený led se stříbrnou vločkou.', fx: '#6cc4f5' },
        kovove: { sp: 'robot', tone: 'seda', name: 'Kovové vejce', hint: 'Ocel, měď a svítící soukolí za sklem.', fx: '#d9823c' },
        otisky: { sp: 'raptor', tone: 'seda', name: 'Vejce s otisky', hint: 'Tmavý kámen se žhnoucími tříprstými stopami.', fx: '#f29a2e' },
        zkamenele: { sp: 'pterodaktyl', tone: 'hneda', name: 'Zkamenělé vejce', hint: 'Tyrkysový kámen se zlatým amonitem a kapradinou.', fx: '#d9a441' },
        nebeske: { sp: 'albatros', tone: 'modra', name: 'Nebeské vejce', hint: 'Perleťové mraky, vítr a slunce nad mořem.', fx: '#f0b49a' },
        zlate: { sp: 'slepice', tone: 'zlata', name: 'Zlaté vejce', hint: 'Zlaté jako z pohádky, se srdcem z rubínu.', fx: '#f0c040' },
        obri: { sp: 'pstros', tone: 'kremova', name: 'Obří vejce', hint: 'Obří a těžké, zdobené zlatým sluncem.', fx: '#efe3c4' },
        ricni: { sp: 'ptakopysk', tone: 'hneda', name: 'Říční vejce', hint: 'Tmavé jako říční dno, protéká jím opálová řeka.', fx: '#4fc7b8' },
        // Vánoční vejce od Vánoc 2026 vylíhne hýlka (dřív tučňáka: vejce, která už vznikla, mají druh uložený v c.sp a líhnou se dál
        // podle něj); jde rovnou do Vánočního krmítka (deliverEgg)
        vanocni: { sp: 'hyl', tone: 'zelena', name: 'Vánoční vejce', hint: 'Ledově modré s vločkami, zlatou mašlí a cesmínou.', fx: '#8ccfc6', season: 'vanoce' },
        velikonocni: { sp: 'slepice', tone: 'ruzova', name: 'Velikonoční vejce', hint: 'Vínová kraslice se zlatým květem.', fx: '#e8a02e', season: 'velikonoce' },
        halloweenske: { sp: 'dracek', tone: 'fialova', name: 'Halloweenské vejce', hint: 'Měsíc, netopýři a svítící dýně.', fx: '#8a55c4', season: 'halloween', legend: true },
        // Novoroční vejce: jen za Půlnoční výzvu (31. 12. od 18:00 do 1. 1., midnightReward), jednou za Silvestr; jde do hnízda, je-li
        // prázdné, jinak do skladu (i nad limit)
        novorocni: { sp: 'zelvicka', tone: 'zelena', name: 'Novoroční vejce', hint: 'Zlatý ohňostroj nad smaragdovými čtyřlístky.', fx: '#3fa86a', season: 'novyrok' },
        // Legendární vejce (legend, docs/SOVICKA.md oddíl 28): padají jako ostatní super vejce, ale jen v LEGEND_CHANCE případů (superPick)
        balvanove: { sp: 'noh', tone: 'seda', name: 'Balvanové vejce', hint: 'Těžký balvan se zlatými žilami a krystaly uvnitř.', fx: '#d9a227', legend: true },
        perite: { sp: 'hipogryf', tone: 'modra', name: 'Peřité vejce', hint: 'Stříbrná pera ovinutá kolem hvězdné noci.', fx: '#b3b8ea', legend: true },
        hrbolate: { sp: 'krtnik', tone: 'zelena', name: 'Hrbolaté vejce', hint: 'Šedozelené s kulatými hrbolky a čtvercovou dírkou.', fx: '#6fae5c', legend: true },
        // Jantarové vejce (beruška, docs/SOVICKA.md oddíl 59): protáhlý souměrný žlutooranžový elipsoid jako skutečné vajíčko slunéčka
        jantarove: { sp: 'beruska', tone: 'zlata', name: 'Jantarové vejce', hint: 'Protáhlé, hladké a lesklé jako kapka medu.', fx: '#f2a830' },
        // Nefritové vejce (legendární Nága, docs/SOVICKA.md oddíl 60): leštěný smaragdový nefrit se zlatými žilkami
        nefritove: { sp: 'naga', tone: 'zelena', name: 'Nefritové vejce', hint: 'Smaragdový nefrit se zlatým lotosem a rubínem.', fx: '#2ea894', legend: true },
        magmaticke: { sp: 'salamandra', tone: 'hneda', name: 'Magmatické vejce', hint: 'Černý obsidián, kterým protéká láva.', fx: '#f2701d', legend: true },
        erbovni: { sp: 'kokatrice', tone: 'zlata', name: 'Erbovní vejce', hint: 'Bronzový erb se zlatými křídly a smaragdovým štítem.', fx: '#c9932b', legend: true },
        safirove: { sp: 'wyverna', tone: 'modra', name: 'Safírové vejce', hint: 'Modrozelené dračí šupiny lemované zlatými žebry.', fx: '#1f7a9c', legend: true },
        dvojhlave: { sp: 'amfisbaena', tone: 'zelena', name: 'Zrcadlové vejce', hint: 'Smalt a perleť, spojené zlatým pásem dvou hadů.', fx: '#2e9e6e', legend: true },
        // Vejce věků (Garuda, nebo Aruna): alt = kdo se vylíhne, když mu hráč pomůže ven dřív, než dozraje (nest-zrani.js)
        veku: { sp: 'garuda', alt: 'aruna', tone: 'zlata', name: 'Vejce věků', hint: 'Rubínový smalt, nad kterým vychází zlaté slunce.', fx: '#e0a12a', legend: true },
        uhlove: { sp: 'cikavac', tone: 'seda', name: 'Uhlové vejce', hint: 'Černé jako uhel, s jantarovou řekou uvnitř.', fx: '#e09a2b', legend: true },
        hlubinne: { sp: 'lochneska', tone: 'modra', name: 'Hlubinné vejce', hint: 'Hluboký tyrkysový lesk, zlatá spirála a perly.', fx: '#1fa79a', legend: true },
        opalove: { sp: 'jednorozec', tone: 'ruzova', name: 'Opálové vejce', hint: 'Duhový opál se zlatými větvičkami a květy.', fx: '#e6b9d8', legend: true },
        vazci: { sp: 'vazka', tone: 'zlata', name: 'Vážčí vajíčko', hint: 'Protáhlé, hladké a průsvitné jako jantarové zrnko rýže.', fx: '#47b8c9' },
        svetelkujici: { sp: 'svetluska', tone: 'zlata', name: 'Světélkující vejce', hint: 'Téměř dokonale kulaté a krémové, s jemným nazelenalým jasem uvnitř.', fx: '#d4e157' },
        kokon: { sp: 'tarantule', tone: 'kremova', name: 'Pavoučí kokon', hint: 'Měkký kulatý bílý kokon jemně spletený z hedvábných vláken.', fx: '#9b59b6' },
        dubove: { sp: 'rohac', tone: 'kremova', name: 'Dubové vajíčko', hint: 'Hladké, baculatě oválné a slonovinově bílé jako perlička ze dřeva.', fx: '#8c3b2f' },
        sneci: { sp: 'snek', tone: 'kremova', name: 'Šnečí vajíčko', hint: 'Dokonale kulaté a poloprůsvitné jako drobná matná perla.', fx: '#c9a678' },
        rumenicove: { sp: 'rumenice', tone: 'ruzova', name: 'Ruměnicové vajíčko', hint: 'Hladký souměrný oválek v jemném krémově růžovém odstínu.', fx: '#e04f3e' },
        bukove: { sp: 'tesarik', tone: 'kremova', name: 'Bukové vajíčko', hint: 'Štíhlé, vřetenovité a matně máslově krémové.', fx: '#6c9db8' },
        goliasovo: { sp: 'golias', tone: 'zlata', name: 'Goliášovo vejce', hint: 'Pevné, baculaté a krémově žlutavé s jemným voskovým leskem.', fx: '#7d2c36' },
        // Bodlinkové vejce (ježura, 22. 12. 2026): skutečné vejce je kožovité, krémové a velké jen jako lískový oříšek
        bodlinkove: { sp: 'jezura', tone: 'kremova', name: 'Bodlinkové vejce', hint: 'Tmavé leštěné dřevo s řadami bodlinek a jantarovou cestou.', fx: '#f0a030' },
        // Sluneční vejce (legendární Yatagarasu, 27. 12. 2026): tmavý obsidián se zlatým slunečním znamením
        slunecni: { sp: 'yatagarasu', tone: 'zlata', name: 'Sluneční vejce', hint: 'Tmavý obsidián se zlatými švy a zářícím slunečním znakem.', fx: '#e6b234', legend: true },
        // Hydra a bazilišek (29. 12. 2026, oddíl 177): vejce nic neprozradí, ani hlavy, ani korunu
        bismutove: { sp: 'hydra', tone: 'fialova', name: 'Bismutové vejce', hint: 'Duhově lesklé schůdky bismutu.', fx: '#7a4fd0', legend: true },
        rozetove: { sp: 'bazilisek', tone: 'modra', name: 'Rozetové vejce', hint: 'Barevná rozeta z okna katedrály.', fx: '#e0a83a', legend: true },
        // Pětice (29. 12. 2026, oddíl 178): vejce ukazuje jen materiál a řemeslo, ne tvora
        filigranove: { sp: 'ohnivak', tone: 'fialova', name: 'Filigránové vejce', hint: 'Stříbrná krajka na malinovém smaltu.', fx: '#b0406f', legend: true },
        celadonove: { sp: 'cinskydrak', tone: 'zelena', name: 'Seladonové vejce', hint: 'Zelený porcelán s vyřezanou pivoňkou.', fx: '#8fc0a4', legend: true },
        fajansove: { sp: 'bennu', tone: 'modra', name: 'Fajánsové vejce', hint: 'Tyrkysová fajáns s lekníny a korálky.', fx: '#2fb5ad', legend: true },
        ebenove: { sp: 'dodo', tone: 'seda', name: 'Ebenové vejce', hint: 'Černé ebenové dřevo vykládané perletí.', fx: '#d9cfe0', legend: true },
        lakove: { sp: 'origami', tone: 'zlata', name: 'Lakové vejce', hint: 'Rumělkový lak s krajinou malovanou zlatem.', fx: '#d0432a', legend: true },
        // Obsidiánový motýl (30. 12. 2026, oddíl 188): jen leštěný kámen, tvora neprozradí
        obsidianove: { sp: 'motyl', tone: 'seda', name: 'Obsidiánové vejce', hint: 'Hladké, černé a lesklé jako zrcadlo.', fx: '#8d6fe0', legend: true },
        // Pět vajec z leštěných kamenů (28. 12. 2026, oddíl 150): hladký ovál, zlatá výzdoba uvnitř obrysu, nic nenapoví pravěk ani vodu
        achatove: { sp: 'triceratops', tone: 'ruzova', name: 'Achátové vejce', hint: 'Leštěný achát s proužky v barvách západu slunce.', fx: '#e8835a' },
        malachitove: { sp: 'stegosaurus', tone: 'zelena', name: 'Malachitové vejce', hint: 'Zelené kruhy malachitu protkané zlatem.', fx: '#2f9e6b' },
        ametystove: { sp: 'brachiosaurus', tone: 'fialova', name: 'Ametystové vejce', hint: 'Fialový ametyst, ve kterém svítí mlhovina plná hvězd.', fx: '#8d5fd3' },
        lazuritove: { sp: 'archaeopteryx', tone: 'modra', name: 'Lazuritové vejce', hint: 'Noční modř lazuritu se zlatým souhvězdím.', fx: '#3a62c4' },
        turmalinove: { sp: 'krevetka', tone: 'ruzova', name: 'Turmalínové vejce', hint: 'Růžovozelený turmalín se srdcem ve zlaté krajce.', fx: '#e0486e' },
        // Božská vejce (divine, oddíl 180): v žádném losování, jen za splněný cíl (nest-bozske.js)
        bozske1: { sp: 'pchanku', tone: 'fialova', name: 'Vejce chaosu', hint: 'Černobílé víry a řeka světla.', fx: '#6d5bd0', divine: true },
        bozske2: { sp: 'kejhal', tone: 'zlata', name: 'Vejce úsvitu', hint: 'Slunce vychází nad mořem.', fx: '#f0b13c', divine: true },
        bozske3: { sp: 'cheprer', tone: 'modra', name: 'Vejce Nilu', hint: 'Tmavě modrý lazurit se zlatem.', fx: '#2f63c8', divine: true }
    };
    // old: starší vejce, jehož tvor už super vzácný není (bezobratlí, wasSuper). Nikde nepadá, ale kdo ho má, má ho dál super vzácné:
    // stejný obrázek, jméno, cena i líhnutí. LIVE_SUPER = vejce, která opravdu padají
    for (const [id, egg] of Object.entries(SUPER_EGGS)) EGG_SHAPES[id] = { tier: 'super', ...egg, ...(isSuperSp(egg.sp) ? {} : { old: true }) };
    const SUPER_SHAPES = Object.keys(SUPER_EGGS);
    const LIVE_SUPER = SUPER_SHAPES.filter(id => !EGG_SHAPES[id].old && !EGG_SHAPES[id].divine);
    // Legendární tvor = druh z legendárního vejce. Vzácnost ve hře má dál super, liší se jen označení (karty, balíček, dárky, Burza)
    const LEGEND_SP = [...new Set(Object.values(SUPER_EGGS).filter(egg => egg.legend).flatMap(egg => [egg.sp, egg.alt].filter(Boolean)))];
    const isLegendSp = (sp) => LEGEND_SP.includes(sp);
    // Značka do klíčů uložených obrázků karet u druhů, kterým se na kartě změnilo slovo vzácnosti (ostatní karty se znovu nekreslí)
    const rankMark = (sp) => (SPECIES[sp] && SPECIES[sp].divine ? ['bozsky'] : isLegendSp(sp) ? ['legend'] : isBugSp(sp) ? ['bezob'] : NOW_COMMON.includes(sp) ? ['bezny'] : []);
    // Legendární vejce (pták Noh, hipogryf, krtník, Nága): super vejce je legendární v 6 % případů, bez ohledu na počet legendárních vajec
    // (pravidlo uživatele z 19. 12. 2026: celková šance skupiny zůstává, nový tvor si ji dělí s ostatními). Každé ze čtyř tedy asi v 1,5 %;
    // Kvíz dne dá legendární vejce asi jednou za 9 let hraní.
    const LEGEND_CHANCE = 0.06;
    const isSuperEgg = (eg) => Boolean(eg) && has(EGG_SHAPES, eg.s) && EGG_SHAPES[eg.s].tier === 'super';
    // Kde tvor bydlí (c.w): hnízdo, Vánoční krmítko (jen Vánoční tvor, SPECIES[…].home), nebo speciální domov (docs/sovicka/
    // 72-specialni-domovy.md, nest-domovy.js: každý speciální tvor má svůj, třeba Jezírko nebo Sopečnou jeskyni). Super vzácné vejce
    // zná svůj druh už od vzniku (c.sp), takže i vejce ví, kam patří.
    // Vejce, u kterého je předem dané, kdo se vylíhne, se zahřívá v Tajemném hnízdě (tajne1, tajne2 a dál, až za ostatními místy) a domov
    // se ukáže až při líhnutí, ať je vylíhnutí vždy překvapení (nest-domovy.js secretEgg).
    // Pořadí míst zleva doprava (posun obrazovky do strany, nest-ui.js switchTo): hnízdo v dubu, další hnízda ze stavby (docs/SOVICKA.md
    // oddíl 25: lípa u potoka, skalní výklenek), Vánoční krmítko a domovy v pořadí tabulky. Ve stavěném hnízdě může bydlet kdokoli, kdo
    // bydlí v hnízdě, jen když je postavené (builtHomes); krmítko je jen pro Vánočního tvora, domov pro jeho tvory a hosty.
    const HOMES = ['nest', 'lipa', 'skala', 'krmitko', ...Domovy.DOMOV_IDS, ...Domovy.TAJNE_IDS];
    const SITES = ['lipa', 'skala'];
    const NESTS = ['nest', ...SITES];
    const DOMOV_IDS = Domovy.DOMOV_IDS;
    const { isDomov, isTajne, TAJNE_IDS } = Domovy;
    const homeOf = (sp) => (SPECIES[sp] && SPECIES[sp].home) || Domovy.domovOf(sp) || 'nest';
    // Druh místa, kde tvor bydlí: 'nest' (kterékoli hnízdo), 'krmitko', nebo id domova
    const placeOf = (c) => homeOf(c && c.sp);
    const kindOf = (place) => (place === 'krmitko' || isDomov(place) ? place : isTajne(place) ? 'tajne' : 'nest');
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
    // Kdo tvora krmí jedním pamlskem každý den, tomu barvu skoro jistě určí on (TREAT_SURE, treatColor).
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
        // Krtník: růžovočervený jako vosk, bodliny zakončené voskovými korálky (kvítky „jako kuličky voňavého vosku“ z Červené trávy)
        voskova: { name: 'Vosková', loc: 'voskové', tier: 'vzor', only: ['krtnik'], hex: '#c45a5a' },
        // Beruška: dva vzácné vzory dospělé (oddíl 59) — kosmická se zlatými tečkami a vitrážová drahokamová
        zlatotecka: { name: 'Zlatotečková', loc: 'zlatotečkové', tier: 'vzor', only: ['beruska'], hex: '#1c2c5b' },
        vitrazova: { name: 'Vitrážová', loc: 'vitrážové', tier: 'vzor', only: ['beruska'], hex: '#7e3f98' },
        // Legendární Nága (oddíl 60): obsidiánově noční šupiny se zářícími nefritovými znaky a zlatou
        chramova: { name: 'Chrámová', loc: 'chrámové', tier: 'vzor', only: ['naga'], hex: '#14233d' },
        solarna: { name: 'Solární', loc: 'solární', tier: 'vzor', only: ['salamandra'], hex: '#4db6e5' },
        kralovska: { name: 'Královská', loc: 'královské', tier: 'vzor', only: ['kokatrice'], hex: '#4a2b5e' },
        astralni: { name: 'Astrální', loc: 'astrální', tier: 'vzor', only: ['wyverna'], hex: '#23244a' },
        // Garuda jako tepané zlato s drahokamy, Aruna v perleti úsvitu, cikavac s kresbou medové plástve (docs/obrazky/113-garuda-aruna-cikavac.md)
        zlatotepana: { name: 'Zlatotepaná', loc: 'zlatotepané', tier: 'vzor', only: ['garuda'], hex: '#d4a02a' },
        perletova: { name: 'Perleťová', loc: 'perleťové', tier: 'vzor', only: ['aruna'], hex: '#e9d3e6' },
        medova: { name: 'Medová', loc: 'medové', tier: 'vzor', only: ['cikavac'], hex: '#e2a024' },
        // Lochneska a jednorožec mají každý tři vzory: šance na vzor je stejná jako u ostatních, jen se dělí mezi ně (docs/obrazky/115)
        severska: { name: 'Polární záře', loc: 'polární záře', tier: 'vzor', only: ['lochneska'], hex: '#2fd0a8', noun: true },
        tartanova: { name: 'Skotský tartan', loc: 'skotského tartanu', tier: 'vzor', only: ['lochneska'], hex: '#2f5a45', noun: true },
        keltska: { name: 'Keltský poklad', loc: 'keltského pokladu', tier: 'vzor', only: ['lochneska'], hex: '#2a4a9c', noun: true },
        opalova: { name: 'Opálová', loc: 'opálové', tier: 'vzor', only: ['jednorozec'], hex: '#f0c9dc' },
        hvezdnata: { name: 'Hvězdná noc', loc: 'hvězdné noci', tier: 'vzor', only: ['jednorozec'], hex: '#4a3f94', noun: true },
        kvetova: { name: 'Růžová zahrada', loc: 'růžové zahrady', tier: 'vzor', only: ['jednorozec'], hex: '#e0776f', noun: true },
        porcelanova: { name: 'Porcelánová', loc: 'porcelánové', tier: 'vzor', only: ['amfisbaena'], hex: '#e8e4da' },
        // Super vzácní tvorové, kteří vzor neměli (22. 12. 2026, docs/obrazky/93-vzory-super-tvoru.md): pterodaktyl jako dráček
        // z chladnoucí lávy, tučňák s polární září, robot jako stará plechová hračka, raptor v peří bažanta, albatros s vlnou
        // jako japonský dřevořez, slepice jako kraslice, pštros se žirafími skvrnami, ptakopysk svítící jako jeho srst v UV světle,
        // hýl jako zdobený perník a želvička s krunýřem paprsčité želvy z Madagaskaru
        sopecna: { name: 'Sopečná', loc: 'sopečné', tier: 'vzor', only: ['pterodaktyl'], hex: '#c4461c' },
        polarni: { name: 'Polární', loc: 'polární', tier: 'vzor', only: ['tucnak'], hex: '#2fc79a' },
        plechova: { name: 'Plechová', loc: 'plechové', tier: 'vzor', only: ['robot'], hex: '#d2382f' },
        bazanti: { name: 'Bažantí', loc: 'bažantí', tier: 'vzor', only: ['raptor'], hex: '#b5652b' },
        pribojova: { name: 'Příbojová', loc: 'příbojové', tier: 'vzor', only: ['albatros'], hex: '#1f5f9e' },
        kraslicova: { name: 'Kraslicová', loc: 'kraslicové', tier: 'vzor', only: ['slepice'], hex: '#c42b2b' },
        zirafi: { name: 'Žirafí', loc: 'žirafí', tier: 'vzor', only: ['pstros'], hex: '#c98a3e' },
        svitiva: { name: 'Svítivá', loc: 'svítivé', tier: 'vzor', only: ['ptakopysk'], hex: '#36d6b8' },
        pernikova: { name: 'Perníková', loc: 'perníkové', tier: 'vzor', only: ['hyl'], hex: '#a8622f' },
        paprscita: { name: 'Paprsčitá', loc: 'paprsčité', tier: 'vzor', only: ['zelvicka'], hex: '#e0a92a' },
        // Ježura s bodlinami jako pastelky, každá jiná (rozhodnutí hráče 22. 12. 2026, docs/obrazky/100-blahovicnikovy-haj.md)
        pastelkova: { name: 'Pastelková', loc: 'pastelkové', tier: 'vzor', only: ['jezura'], hex: '#e8743b' },
        // Yatagarasu se zlatými švy japonského kintsugi a zářícím sluncem na hrudi (27. 12. 2026, docs/obrazky/125-konik-mlok-yatagarasu-zaby.md)
        kintsugi: { name: 'Zlatý kintsugi', loc: 'zlatého kintsugi', tier: 'vzor', only: ['yatagarasu'], hex: '#c89b2d', noun: true },
        // Hydra jako červenofigurová váza s meandrem, bazilišek jako iniciála ve středověkém rukopisu (29. 12. 2026, oddíl 177)
        anticka: { name: 'Antická váza', loc: 'antické vázy', tier: 'vzor', only: ['hydra'], hex: '#c4622d', noun: true },
        iluminovana: { name: 'Iluminovaná', loc: 'iluminované', tier: 'vzor', only: ['bazilisek'], hex: '#1f4aa0' },
        // Pětice (29. 12. 2026, oddíl 178): chochlomská malba, hedvábný brokát, malba na papyru, barevné země z Chamarelu a vzorovaný papír čijogami
        chochloma: { name: 'Chochlomská', loc: 'chochlomské', tier: 'vzor', only: ['ohnivak'], hex: '#a8231c' },
        brokatova: { name: 'Brokátová', loc: 'brokátové', tier: 'vzor', only: ['cinskydrak'], hex: '#0f7a55' },
        papyrusova: { name: 'Papyrusová', loc: 'papyrusové', tier: 'vzor', only: ['bennu'], hex: '#d3b06a' },
        sedmibarevna: { name: 'Sedmibarevná', loc: 'sedmibarevné', tier: 'vzor', only: ['dodo'], hex: '#b5533c' },
        cijogami: { name: 'Papír čijogami', loc: 'papíru čijogami', tier: 'vzor', only: ['origami'], hex: '#a3182a', noun: true },
        // Obsidiánový motýl malovaný jako alebrije, pestré dřevěné sošky z mexické Oaxacy (30. 12. 2026, oddíl 188)
        alebrije: { name: 'Alebrije', loc: 'alebrije', tier: 'vzor', only: ['motyl'], hex: '#e0368c', noun: true },
        // Pravěcí tvorové (28. 12. 2026, oddíl 150): triceratops jako mozaika z barevných kamínků, stegosaurus s deskami z podzimního
        // listí, brachiosaurus porostlý mechem a kapradím jako kus pralesa, archaeopteryx s peřím z broušených drahokamů
        mozaikova: { name: 'Mozaiková', loc: 'mozaikové', tier: 'vzor', only: ['triceratops'], hex: '#2f8fae' },
        podzimni: { name: 'Podzimní', loc: 'podzimní', tier: 'vzor', only: ['stegosaurus'], hex: '#d2691e' },
        pralesni: { name: 'Pralesní', loc: 'pralesní', tier: 'vzor', only: ['brachiosaurus'], hex: '#3f7d4a' },
        drahokamova: { name: 'Drahokamová', loc: 'drahokamové', tier: 'vzor', only: ['archaeopteryx'], hex: '#1f9e8f' },
        // Krevetka s články krunýře jako křídla motýla (28. 12. 2026, oddíl 150)
        motyli: { name: 'Motýlí', loc: 'motýlí', tier: 'vzor', only: ['krevetka'], hex: '#2a6fd6' },
        // Sovy (docs/SOVICKA.md oddíl 27, výzkum se zdroji): skutečné barevné formy (tier 'forma') jen u druhů, které je v přírodě
        // mají (only, váhy OWL_FORMS), a vymyšlená Měsíční (stříbřitě bílá, třpytivá, 1,5 %) pro všechny sovy. owl: super tvorům se
        // nenabízí. Původní = jak sova vypadala dosud (puštík a výreček v přechodné šedohnědé formě, sova pálená světlá, bělavý světlý, výreček americký rezavý).
        seda: { name: 'Šedá', loc: 'šedé', tier: 'forma', owl: true, only: ['pustik', 'vyrecek', 'americky'], hex: '#8f9295', lean: 'do šeda' },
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
        tukan: 'Skutečný tukan je černo-bílý s obřím oranžovým zobákem.',
        plamenak: 'Skutečný plameňák je růžový z potravy a jeho mláďata jsou šedá.',
        papuchalk: 'Skutečný papuchalk je černo-bílý s pestře pruhovaným oranžovožlutým zobákem.',
        kivi: 'Skutečný kivi má nenápadné hnědé huňaté peří a dlouhý světlý zobák.',
        pav: 'Skutečný páv má modrý krk a zelený vějíř z ocasních per se zářivými oky.',
        kolibrik: 'Skutečný kolibřík rubínový je smaragdově zelený s lesklým červeným hrdlem.',
        husa: 'Skutečná husa landeská je šedá s oranžovým zobákem a nohama.',
        labut: 'Skutečná labuť velká je sněhově bílá s oranžovým zobákem a černým hrbolem.',
        pelikan: 'Skutečný pelikán bílý je smetanově bílý s tmavými konci křídel a žlutým vakem.',
        kakadu: 'Skutečný kakadu žlutočečelatý je bílý se žlutou chocholkou.',
        ara: 'Skutečný ara ararauna je modrý s jasně žlutým bříškem a zeleným čelem.',
        chameleon: 'Skutečný chameleon pardálí je tyrkysově zelený s oranžovočervenými pruhy a barvu mění podle nálady pomocí drobných krystalků v kůži.',
        jesterka: 'Skutečná ještěrka obecná má u samečka jasně zelené boky, u samičky hnědé a na zádech hnědý pruh se světlými čárkami.',
        uzovka: 'Skutečná užovka stromová je olivově hnědá s drobnými bílými tečkami a má žlutavé bříško.',
        varan: 'Skutečný varan krajkový je tmavě modrošedý s krémovými tečkami a pruhy, které vypadají jako krajka.',
        gekon: 'Skutečný gekon leopardí je žlutý s tmavými skvrnami. Mláďata mají místo skvrn široké tmavé pruhy.',
        agama: 'Skutečná agama vousatá je písková, hnědá nebo načervenalá, podle barvy půdy, na které žije.',
        beruska: 'Skutečná beruška je červená se sedmi černými tečkami a na černém štítu má dvě bílé skvrny.',
        vazka: 'Skutečné šídlo královské má zelenou hruď a modrý zadeček s tmavým pruhem, samička ho mívá zelený.',
        svetluska: 'Skutečná samička světlušky je hnědá, bez křídel a na konci zadečku zeleně svítí.',
        tarantule: 'Skutečný sklípkan barevný má zelenomodrou hlavohruď, červený zadeček a nohy s růžovým leskem.',
        rohac: 'Skutečný roháč má černou hlavu a štít a kaštanově hnědé krovky, sameček i kusadla.',
        snek: 'Skutečný hlemýžď má krémově hnědou ulitu s tmavšími pruhy a světlé šedohnědé tělo.',
        rumenice: 'Skutečná ruměnice je červená s černou kresbou a na zádech má dvě velké černé tečky.',
        tesarik: 'Skutečný tesařík alpský je modrošedý s černými sametovými skvrnami a má pruhovaná tykadla.',
        golias: 'Skutečný goliáš má černý štít s bílými pruhy a vínově hnědé krovky.',
        sykora: 'Skutečná sýkora koňadra má černou hlavu, bílé tváře, olivově zelená záda a žluté bříško s černým proužkem.',
        kos: 'Sameček skutečného kosa je celý černý se žlutooranžovým zobákem, samička je hnědá.',
        vrabec: 'Skutečný vrabec domácí je hnědý a šedý a sameček má černou náprsenku.',
        cap: 'Skutečný čáp bílý je bílý s černými letkami a má červený zobák i nohy.',
        vlastovka: 'Skutečná vlaštovka je nahoře tmavě modrá s kovovým leskem, má rezavé hrdlo a světlé bříško.',
        kachna: 'Skutečný kačer kachny divoké má lesklou zelenou hlavu a bílý obojek, samička je hnědě kropenatá.',
        cervenka: 'Skutečná červenka má oranžovou tvář a hruď s modrošedým lemem, olivově hnědá záda a bílé bříško.',
        stehlik: 'Skutečný stehlík má červenou masku, bílé tváře a na černých křídlech široký žlutý pruh.',
        sojka: 'Skutečná sojka je růžovohnědá s modrým pruhovaným polem na křídle a černým vousem.',
        straka: 'Skutečná straka je černo-bílá, křídla se lesknou modře a dlouhý ocas zeleně a fialově.',
        strakapoud: 'Skutečný strakapoud velký je černo-bílý s červeným podocasím a sameček má červenou skvrnu i v týle.',
        holub: 'Skutečný hřivnáč je šedomodrý s vínově růžovou hrudí, bílou skvrnou na krku a bílým pruhem v křídle.',
        brhlik: 'Skutečný brhlík má modrošedá záda, černý pruh přes oko a oranžové bříško.',
        postolka: 'Skutečný sameček poštolky má šedomodrou hlavu a ocas a rezavá záda s černými skvrnami, samička je hnědá a pruhovaná.',
        havran: 'Skutečný havran polní je celý černý s modrofialovým leskem a světlou lysinou kolem zobáku.',
        krkavec: 'Skutečný krkavec velký je celý uhlově černý s jemným modrým až fialovým leskem.',
        alkoun: 'Skutečný alkoun úzkozobý má tmavě hnědočerná záda i hlavu a čistě bílé břicho.',
        tlustozoby: 'Skutečný alkoun tlustozobý má černou hlavu a záda, bílé břicho a bílou linku na krátkém silném zobáku.',
        kvesal: 'Skutečný sameček kvesala je smaragdově zelený s červeným břichem a dlouhými závojovými pery. Samička je méně výrazná a dlouhá pera nemá.',
        mandelik: 'Skutečný mandelík fialovoprsý má fialovou hruď, tyrkysové břicho, zelené temeno a křídla ve dvou odstínech modré.',
        mandarinka: 'Skutečný sameček mandarinky má červený zobák, oranžové licousy, fialovou hruď a na zádech dvě oranžové plachty. Samička je šedohnědá.',
        drozd: 'Skutečný drozd stěhovavý má tmavě šedá záda a hlavu, bílý kroužek kolem oka, žlutý zobák a cihlově oranžovou hruď.',
        cetie: 'Skutečná cetie jižní má teplé kaštanově hnědé peří na hřbetě a širokém ocasu a světlé krémové bříško.',
        emu: 'Skutečný emu hnědý má huňaté šedohnědé splývavé peří a jemně modrošedou kůži po stranách krku.',
        tinama: 'Skutečná tinama větší má olivově hnědé vlnkované peří a rezavě kaštanovou čepičku na hlavě.',
        sokol: 'Skutečný sokol stěhovavý má modrošedá záda, černou helmu s vousem, bílé tváře a jemně pruhovanou hruď.',
        kulik: 'Skutečný kulík zlatý má ve svatebním šatu záda kropenatá zlatou a černou, černé břicho a výrazný bílý pruh po stranách.',
        vlhovec: 'Skutečný samec vlhovce červenokřídlého je leskle černý se zářivě červenou a žlutě lemovanou skvrnou na křídle.',
        dudek: 'Skutečný dudek chocholatý má skořicové peří, vějířovitou chocholku s černými špičkami a pruhovaná křídla.',
        vlha: 'Skutečná vlha pestrá má tyrkysové břicho, zářivě žluté hrdlo s černým proužkem, kaštanové temeno a zlatozelená křídla.',
        modrinka: 'Skutečná sýkora modřinka má kobaltově modrou čepičku, křídla i ocas, bílé tváře s tmavým proužkem přes oko a citrónově žluté břicho.',
        penkava: 'Skutečný samec pěnkavy obecné má modrošedé temeno, rezavě růžovou hruď a dva nápadné bílé pruhy na tmavých křídlech.',
        parukarka: 'Skutečná sýkora parukářka má vysokou špičatou černobíle tečkovanou chocholku, bílé tváře s černým obojkem a šedohnědá záda.',
        mlynarik: 'Skutečný mlynařík dlouhoocasý má kulaté načechrané tělíčko, čistě bílou hlavu, růžovohnědá ramena i boky a velmi dlouhý černobílý ocas.',
        zvonek: 'Skutečný samec zvonka zeleného je olivově zelený se zářivě žlutým lemem křídel a boků ocasu.',
        cizek: 'Skutečný samec čížka lesního je žlutozelený s černou čepičkou, jasně žlutým pruhem v křídle a čárkovanými boky.',
        dlask: 'Skutečný dlask tlustozobý má mohutný ocelově šedý zobák, skořicovou hlavu, černou bradičku a bílé pole na modročerném křídle.',
        krivka: 'Skutečný samec křivky obecné je cihlově červený s tmavými křídly a zkříženými špičkami zobáku.',
        brkoslav: 'Skutečný brkoslav severní má hedvábně béžové peří, chocholku, černou masku, žlutý konec ocasu a červené špičky letek.',
        kralicek: 'Skutečný králíček obecný je olivově zelený se zlatožlutým proužkem na temeni a dvěma bílými páskami v křídle.',
        kane: 'Skutečná káně lesní má proměnlivé hnědé peří se světlejší pruhovanou hrudí, tmavě zakončený zobák se žlutým ozobím a žluté nohy.',
        orel: 'Skutečný orel mořský je tmavohnědý se světlejší hlavou, velkým žlutým zobákem, holými žlutými běháky a bílým klínovitým ocasem.',
        leguan: 'Skutečný leguán zelený má zelené šupiny, řadu měkkých trnů na zádech a tmavě pruhovaný dlouhý ocas.',
        rosnicka: 'Skutečná rosnička zelená má hladkou jasně zelenou kůži, krémové bříško a tmavý proužek od nosu přes oko až k boku.',
        zluva: 'Skutečný samec žluvy hajní je zlatožlutý s černými křídly, černým ocasem a červeným zobákem.',
        spacek: 'Skutečný špaček obecný je černý s fialovým a zeleným leskem a v zimě je celý posetý světlými tečkami.',
        strizlik: 'Skutečný střízlík obecný je hnědý s jemnými tmavými proužky, světlým obočím a krátkým ocáskem vztyčeným nahoru.',
        kareta: 'Skutečná kareta obrovská má olivově hnědý až jantarově žíhaný krunýř a světlé břicho.',
        chobotnice: 'Skutečná chobotnice karibská bývá nejčastěji modrozelená s hnědavým mramorováním, umí ale měnit barvu podle okolí.',
        konik: 'Skutečný mořský koník bývá hnědavý, žlutooranžový až červenohnědý a umí odstín přizpůsobit chaluhám kolem sebe.',
        mlok: 'Skutečný mlok skvrnitý je leskle černý s jasně žlutými až oranžovými skvrnami.',
        strasna: 'Skutečná pralesnička strašná má zářivě žlutou až zlatavou kůži, někdy se světle nazelenalým nebo oranžovým odstínem.',
        dvoubarva: 'Skutečná pralesnička dvoubarevná má zářivě žlutooranžová záda a tmavě modročerné zadní nohy.',
        barvirska: 'Skutečná pralesnička barvířská je černá se zářivě žlutými pruhy a má kobaltově modré nohy s tmavými tečkami.',
        trojbarva: 'Skutečná pralesnička trojbarvá má tmavě vínově červenou kůži se světle žlutozelenými podélnými pruhy.',
        rohatka: 'Skutečná rohatka Boieova je hnědá, okrová a olivová, takže dokonale splývá se spadaným pralesním listím.',
        koi: 'Skutečný kapr koi bývá bílý, červený, oranžový, žlutý, černý i modrošedý a každý má jiné skvrny.'
    };
    // Mudrlant k pamlsku, který ptákovi postrčí pohádkovou barvu (poctivě, jak je to ve skutečnosti)
    const PAINT_TREAT_FACT = 'Ve skutečnosti barvu peří tomuhle ptákovi určují geny a stavba pírek a jídlo ji nezmění. Pohádkové barvy jsou jen ve hře.';
    const PAINT_TREAT_FACTS = {
        plamenak: 'Plameňák je opravdu růžový z potravy, karotenoidů z korýšů a řas. Jiné pohádkové barvy než růžovou mu ale jídlo dát nemůže, ty jsou jen ve hře.',
        chameleon: 'Skutečný chameleon mění barvu podle nálady, tepla a světla díky drobným krystalkům v kůži, ne podle jídla. Pohádkové barvy jsou jen ve hře.',
        jesterka: 'Skutečné ještěrce barvu kůže určují geny, věk a u samečků i roční období, jídlo ji nezmění. Pohádkové barvy jsou jen ve hře.',
        uzovka: 'Skutečné užovce barvu šupin určují geny a věk, jídlo ji nezmění. Pohádkové barvy jsou jen ve hře.',
        varan: 'Skutečnému varanovi barvu šupin určují geny a věk, jídlo ji nezmění. Pohádkové barvy jsou jen ve hře.',
        gekon: 'Skutečnému gekonovi určují barvu kůže geny a věk, jídlo ji nezmění. Pohádkové barvy jsou jen ve hře.',
        agama: 'Skutečná agama umí trochu zesvětlat a ztmavnout podle tepla, jídlo jí ale barvu nezmění. Pohádkové barvy jsou jen ve hře.',
        beruska: 'Skutečná beruška vyleze z kukly žlutavá, tečky se objeví až potom a červená sílí postupně. Pohádkové barvy jsou jen ve hře.',
        vazka: 'Skutečné šídlo se po proměně vybarvuje samo několik dní, jídlem barvu nezmění. Pohádkové barvy jsou jen ve hře.',
        svetluska: 'Skutečné světlušce jídlo barvu nezmění, dospělá už skoro nic nejí a žije ze zásob larvy. Pohádkové barvy jsou jen ve hře.',
        tarantule: 'Skutečný sklípkan mění barvu s věkem, když se svléká, ne podle jídla. Pohádkové barvy jsou jen ve hře.',
        rohac: 'Podle toho, kolik toho snědla larva, je skutečný roháč větší, nebo menší. Barvu mu ale jídlo nezmění, pohádkové barvy jsou jen ve hře.',
        snek: 'Skutečný hlemýžď potřebuje z potravy hlavně vápník na ulitu. Pohádkové barvy mu jídlo dát nemůže, ty jsou jen ve hře.',
        rumenice: 'Skutečná ruměnice saje hlavně semena lípy a slézu a její varovná červená se jídlem nezmění. Pohádkové barvy jsou jen ve hře.',
        tesarik: 'Skutečného tesaříka barví drobné modrošedé chloupky na krovkách a jídlo jeho barvu nezmění. Pohádkové barvy jsou jen ve hře.',
        golias: 'Kresbu skutečného goliáše jídlo nezmění. Pohádkové barvy jsou jen ve hře.',
        havran: 'Skutečnému havranovi barvu peří určují geny, jídlo ji nezmění. Pohádkové barvy jsou jen ve hře.',
        krkavec: 'Skutečnému krkavci barvu peří určují geny, jídlo ji nezmění. Pohádkové barvy jsou jen ve hře.',
        alkoun: 'Skutečnému alkounovi barvu peří určují geny a roční období, jídlo ji nezmění. Pohádkové barvy jsou jen ve hře.',
        tlustozoby: 'Skutečnému alkounovi tlustozobému barvu peří určují geny a roční období, jídlo ji nezmění. Pohádkové barvy jsou jen ve hře.',
        kvesal: 'Skutečné peří kvesala samo zelené barvivo nemá. Září díky drobné stavbě pírek a jídlo ho nezmění. Pohádkové barvy jsou jen ve hře.',
        mandelik: 'Skutečnému mandelíkovi určují barvu peří geny a věk, jídlo ji nezmění. Pohádkové barvy jsou jen ve hře.',
        mandarinka: 'Skutečný sameček mandarinky po hnízdění přepelichá a skoro se nedá poznat od samičky. Jídlo mu barvu nezmění. Pohádkové barvy jsou jen ve hře.',
        drozd: 'Skutečnému drozdovi barvu peří určují geny a barviva z potravy, pamlsky ve hře jsou jen pohádkové kouzlo.',
        cetie: 'Skutečná cetie má nenápadné hnědé peří, které ji v rákosí ukryje. Pohádkové barvy jsou jen ve hře.',
        emu: 'Skutečnému emu barvu peří určují geny a věk, mláďata jsou pruhovaná. Pohádkové barvy jsou jen ve hře.',
        tinama: 'Skutečnou tinamu v pralese chrání olivově hnědé maskovací peří. Pohádkové barvy jsou jen ve hře.',
        sokol: 'Skutečnému sokolovi barvu peří určují geny a věk: mláďata jsou hnědá, dospělí břidlicově šedí. Pohádkové barvy jsou jen ve hře.',
        kulik: 'Skutečný kulík mění peří podle ročního období, jídlem se nepřebarví. Pohádkové barvy jsou jen ve hře.',
        vlhovec: 'Červené skvrny na křídlech samce vlhovce tvoří karotenoidy z potravy, ostatní barvy tady jsou jen kouzlo hry.',
        dudek: 'Skutečný dudek má vždy skořicové peří a černobíle pruhovaná křídla, jídlem se nepřebarví. Pohádkové barvy jsou jen ve hře.',
        vlha: 'Duhové peří skutečné vlhy pestré určují geny a věk (mláďata jsou zelenější), jídlo ho nezmění. Pohádkové barvy jsou jen ve hře.',
        modrinka: 'Skutečná sýkora modřinka má modrou čepičku a křídla, bílé tváře a žluté bříško, jídlem se nepřebarví. Pohádkové barvy jsou jen ve hře.',
        penkava: 'Skutečný samec pěnkavy obecné má modrošedou čepičku a růžovohnědou hruď, samička je nenápadně olivově hnědá. Pohádkové barvy jsou jen ve hře.',
        parukarka: 'Skutečná sýkora parukářka má vždy šedohnědý hřbet, bílé tváře a černobíle skvrnitou chocholku. Pohádkové barvy jsou jen ve hře.',
        mlynarik: 'Skutečný mlynařík dlouhoocasý má vždy bílou hlavu, jemně narůžovělé boky a dlouhý černobílý ocas, jídlem se nepřebarví. Pohádkové barvy jsou jen ve hře.',
        zvonek: 'Skutečný samec zvonka zeleného je olivově zelený se žlutým lemem křídel, samička je tlumenější šedozelená. Pohádkové barvy jsou jen ve hře.',
        cizek: 'Skutečný samec čížka lesního má černou čepičku a jasně žlutou hruď, samička je šedozelená s výraznějším čárkováním. Pohádkové barvy jsou jen ve hře.',
        dlask: 'Skutečný samec dlaska tlustozobého má skořicovou hlavu, šedý límec a ocelový zobák, samička je o něco matnější. Pohádkové barvy jsou jen ve hře.',
        krivka: 'Skutečný samec křivky obecné je cihlově červený, samička olivově zelená se žlutavým kostřecem. Pohádkové barvy jsou jen ve hře.',
        brkoslav: 'Skutečný brkoslav severní má chocholku, černou masku, žlutý konec ocasu a červené voskové kapky na křídlech. Pohádkové barvy jsou jen ve hře.',
        kralicek: 'Skutečný sameček králíčka obecného má na temeni oranžovožlutý proužek, samička čistě žlutý. Pohádkové barvy jsou jen ve hře.',
        kane: 'Skutečná káně lesní bývá od téměř bílé až po tmavě čokoládovou, ale všechny odstíny jsou přírodní. Pohádkové barvy jsou jen ve hře.',
        orel: 'Skutečný orel mořský má hnědé peří, které u dospělých na hlavě světlá, a bílý ocas. Pohádkové barvy jsou jen ve hře.',
        leguan: 'Skutečný leguán zelený může mít v přírodě i namodralý nebo oranžový nádech, ale pestré pohádkové barvy jsou jen ve hře.',
        rosnicka: 'Skutečná rosnička zelená dovede mírně měnit odstín zelené podle teploty a světla. Pohádkové barvy jsou jen ve hře.',
        zluva: 'Skutečný samec žluvy hajní je zlatožlutý s černými křídly, samička je zelenavá. Pohádkové barvy jsou jen ve hře.',
        spacek: 'Skutečný špaček obecný je černý, na slunci se leskne fialově a zeleně. Pohádkové barvy jsou jen ve hře.',
        strizlik: 'Skutečný střízlík obecný je celý hnědý se světlým obočím, sameček i samička vypadají stejně. Pohádkové barvy jsou jen ve hře.',
        kareta: 'Skutečné karetě barvu krunýře určují geny a věk, jídlo ji nezmění. Pohádkové barvy jsou jen ve hře.',
        chobotnice: 'Skutečná chobotnice umí měnit barvu kůže podle okolí a nálady, ne jídlem. Pohádkové barvy jsou jen ve hře.',
        konik: 'Skutečný mořský koník přizpůsobuje odstín chaluhám kolem sebe, ne podle jídla. Pohádkové barvy jsou jen ve hře.',
        mlok: 'Skutečnému mlokovi skvrnitému tvar i barvu skvrn určují geny a zůstávají mu celý život. Pohádkové barvy jsou jen ve hře.',
        strasna: 'Pralesnička strašná má z drobných broučků jen jed, její varovnou barvu určují geny. Pohádkové barvy jsou jen ve hře.',
        dvoubarva: 'Pralesničce dvoubarevné barvu kůže určují geny, jídlo ji nezmění. Pohádkové barvy jsou jen ve hře.',
        barvirska: 'Pralesnička barvířská má v přírodě desítky různých oblastních forem, ale tu svou má každá žabka od genů. Pohádkové barvy jsou jen ve hře.',
        trojbarva: 'Pralesničce trojbarvé dávají její červenou barvu a pruhy geny, ne jídlo. Pohádkové barvy jsou jen ve hře.',
        rohatka: 'Maskovací barvy má rohatka Boieova od genů. Díky nim splyne se spadaným listím. Pohádkové barvy jsou jen ve hře.',
        koi: 'Červenou barvu skutečnému kaprovi koi opravdu posílí jídlo s karotenoidy, třeba řasa spirulina. Ostatní pohádkové barvy jsou jen ve hře.'
    };
    const COLOR_IDS = Object.keys(COLORS);
    const COLOR_TIERS = { bezne: 'běžná', vzacne: 'vzácná', trpytiva: 'třpytivá', vzor: 'výjimečný vzor', forma: 'přirozená forma' };
    // Barevné formy sov (oddíl 27): váhy podle skutečné četnosti, kde je známá. Puštík: Zvářal 2013 (Zprávy MOS 71), 527 dospělých
    // na Zlínsku: šedá 44 %, šedohnědá a hnědá 21 % (Původní), rezavohnědá až rezavočervená 35 %. Výreček: Parejo a kol. 2018
    // (Španělsko): šedá 33 %, přechodná 37 % (Původní), hnědá 30 %. Sova pálená: světlá (západní T. a. alba) a tmavoprsá (u nás
    // T. a. guttata), obě běžné, rovnoměrně. Puštík bělavý: tmavá forma u poddruhu macroura asi 12 % (vzorek 522 ptáků). Výreček
    // americký: rezavá (Původní) asi 39 %, zbytek šedá (oddíl 91). Ostatní sovy formy nemají (jen Původní a Měsíční).
    const OWL_FORMS = {
        pustik: { puvodni: 21, seda: 44, rezava: 35 },
        vyrecek: { puvodni: 37, seda: 33, rezava: 30 },
        palena: { puvodni: 50, tmavoprsa: 50 },
        belavy: { puvodni: 88, tmava: 12 },
        americky: { puvodni: 39, seda: 61 }
    };
    // Měsíční (vymyšlená, třpytivá) padá sově v běžném losu s šancí 1,5 %
    const OWL_MOON = 0.015;
    // Pamlsky u sov (ve skutečnosti formu určují geny, Mudrlant to řekne, OWL_TREAT_FACT): jeden každý den formu určí jako barvu u
    // ostatních (treatColor), občasný nebo střídaný jen mírně táhne v běžném losu. Kaštanová
    // (k čokoládové) k rezavé a tmavé formě, Maková (k popelavé) k šedé, Oříšková (drží původní) k Původní. d dnů přidá k váze
    // formy (v procentech) OWL_PULL · d / (d + TREAT_HALF): 40 dnů Kaštanové dá puštíkovi rezavou asi v 48 % místo 35 %.
    const OWL_TONE = { cokoladova: ['rezava', 'tmavoprsa', 'tmava'], popelava: ['seda'], puvodni: ['puvodni'] };
    const OWL_PULL = 30;
    const OWL_TREAT_FACT = 'Ve skutečnosti barevnou formu sovy určují geny od rodičů a jídlem se změnit nedá. Ve hře ji ale určí hlavně pamlsky.';
    // Pravdivé věty o formách (oddíl 27, každý údaj ze dvou zdrojů): druh|forma, u druhů bez forem druh|puvodni
    const FORM_FACTS = {
        'pustik|puvodni': 'Šedohnědý puštík je přechod mezi šedou a rezavou formou. U nás takhle vypadá asi pětina puštíků.',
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
        'kralici|puvodni': 'Sýčci králičí barevné formy nemají. Sameček bývá světlejší než samička, protože hlídá před norou a peří mu vybělí slunce.',
        'virginsky|puvodni': 'Výři virginští barevné formy nemají, zbarvení se ale mění podle kraje: na dalekém severu jsou světlí a vybledlí, u Tichého oceánu tmavě hnědí.',
        'brylaty|puvodni': 'Puštíci brýlatí barevné formy nemají. Z bílého mláděte je ale tmavá sova až po několika letech, v zoo to trvalo až pět let.',
        'americky|puvodni': 'Výrečci američtí mají rezavou a šedou formu. Rezavou mají asi čtyři z deseti, nejvíc jich žije v Tennessee a v Illinois.',
        'americky|seda': 'Šedá forma výrečka amerického splyne s kůrou stromu a je častější než rezavá. Tuhou zimu přežívá líp.',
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
        'tukan|mesicni': 'Měsíční tukan je vymyšlený, jen ve hře. Skutečný tukan je černo-bílý s obřím oranžovým zobákem.',
        'plamenak|mesicni': 'Měsíční plameňák je vymyšlený, jen ve hře. Skutečně bledý bývá plameňák, kterému v potravě chybí karotenoidy.',
        'papuchalk|puvodni': 'Papuchalkové barevné formy nemají. V zimě ale barevný kryt zobáku shodí a jejich zobák je pak menší a šedý.',
        'papuchalk|mesicni': 'Měsíční papuchalk je vymyšlený, jen ve hře. Skutečný papuchalk má v létě pestrý pruhovaný zobák a bílé bříško.',
        'kivi|puvodni': 'Kivi barevné formy nemají, jejich nenápadné hnědé peří jim pomáhá splynout s lesní půdou v noci.',
        'kivi|mesicni': 'Měsíční kivi je vymyšlený, jen ve hře. Skutečný kivi má huňaté hnědé peří a dlouhý světlý zobák.',
        'pav|puvodni': 'Skutečný páv korunkatý může být v chovech vzácně i čistě bílý, ale ve hře má kromě původní i pohádkové barvy.',
        'pav|mesicni': 'Měsíční páv je vymyšlený, jen ve hře. Skutečný páv má modrý krk a smaragdový vějíř s oky.',
        'kolibrik|puvodni': 'Kolibříci barevné formy nemají. Lesk jejich peří se ale mění podle toho, pod jakým úhlem na něj dopadá slunce.',
        'kolibrik|mesicni': 'Měsíční kolibřík je vymyšlený, jen ve hře. Skutečný kolibřík rubínový září zeleně s červeným hrdlem.',
        'husa|puvodni': 'Husa landeská je šedá podobně jako její divoký předek, husa velká. Bílé husy vyšlechtil až člověk.',
        'husa|mesicni': 'Měsíční husa je vymyšlená, jen ve hře. Skutečná husa landeská je šedá s oranžovým zobákem.',
        'labut|puvodni': 'Dospělé labutě velké jsou sněhově bílé. Mláďata jsou zpočátku šedohnědá a teprve postupně zbělají.',
        'labut|mesicni': 'Měsíční labuť je vymyšlená, jen ve hře. Skutečná labuť velká je bílá s oranžovým zobákem a černým hrbolem.',
        'pelikan|puvodni': 'Pelikáni bílí barevné formy nemají. V době hnízdění mívá jejich peří jemný růžový nádech.',
        'pelikan|mesicni': 'Měsíční pelikán je vymyšlený, jen ve hře. Skutečný pelikán bílý má tmavé konce křídel a žlutý vak pod zobákem.',
        'kakadu|puvodni': 'Kakadu žlutočečelatí barevné formy nemají. Jsou celí bílí s výraznou žlutou chocholkou.',
        'kakadu|mesicni': 'Měsíční kakadu je vymyšlený, jen ve hře. Skutečný kakadu žlutočečelatý je bílý se žlutou chocholkou.',
        'ara|puvodni': 'Arové ararauna barevné formy nemají, samec i samice mají stejné modré a žluté peří.',
        'ara|mesicni': 'Měsíční ara je vymyšlený, jen ve hře. Skutečný ara ararauna je modrý se zlatým bříškem a zeleným čelem.',
        'chameleon|puvodni': 'Chameleon pardálí přirozeně mění sytost a odstín své kůže podle nálady: klidný je tyrkysový, spokojený září jasnými barvami, ve stresu tmavne a ve spánku bledne.',
        'chameleon|mesicni': 'Měsíční chameleon je vymyšlený, jen ve hře. Skutečný chameleon pardálí je pestrý a ve spánku přirozeně bledne do jemných odstínů.',
        'jesterka|puvodni': 'Ještěrky obecné nemají v přírodě pohádkové barvy. Sameček je ale na jaře mnohem zelenější než po zbytek roku a samička bývá hnědá.',
        'jesterka|mesicni': 'Měsíční ještěrka je vymyšlená, jen ve hře. Skutečná ještěrka obecná má zelené nebo hnědé zbarvení, aby se mohla skrýt v trávě.',
        'uzovka|puvodni': 'Užovky stromové barevné formy skoro nemají, jen výjimečně se vylíhne celá tmavá. Mláďata mají za hlavou žluté skvrny.',
        'uzovka|mesicni': 'Měsíční užovka je vymyšlená, jen ve hře. Skutečná užovka stromová je olivově hnědá, aby ve větvích nebyla vidět.',
        'varan|puvodni': 'Varan krajkový má dvě přirozené podoby: tečkovanou a takzvanou Bellovu se širokými žlutými a tmavými pruhy.',
        'varan|mesicni': 'Měsíční varan je vymyšlený, jen ve hře. Skutečný varan krajkový je tmavě modrošedý s krémovou kresbou.',
        'gekon|puvodni': 'Gekoni leopardí mají v přírodě žlutou až pískovou kůži. U chovatelů se rodí i bílí, oranžoví nebo úplně beze skvrn.',
        'gekon|mesicni': 'Měsíční gekon je vymyšlený, jen ve hře. Skutečný gekon leopardí je žlutý s tmavými skvrnami, aby mezi kameny nebyl vidět.',
        'agama|puvodni': 'Agamy vousaté bývají pískové, hnědé i cihlově červené. Ráno jsou tmavší, aby se na slunci rychleji zahřály.',
        'agama|mesicni': 'Měsíční agama je vymyšlená, jen ve hře. Skutečná agama vousatá má barvu písku a půdy kolem sebe.',
        // Bezobratlí (docs/sovicka/97-bezobratli-vzacni.md)
        'beruska|puvodni': 'Slunéčka sedmitečná barevné formy nemají. Jiné druhy slunéček ale bývají žluté, oranžové i celé černé.',
        'beruska|mesicni': 'Měsíční beruška je vymyšlená, jen ve hře. Skutečná beruška je červená, aby ptáky varovala, že nechutná dobře.',
        'vazka|puvodni': 'Šídla královská barevné formy nemají. Sameček má ale zadeček modrý a samička většinou zelený.',
        'vazka|mesicni': 'Měsíční vážka je vymyšlená, jen ve hře. Skutečné šídlo královské je zelené a modré.',
        'svetluska|puvodni': 'Světlušky barevné formy nemají. Sameček a samička ale vypadají úplně jinak: sameček má křídla, samička ne.',
        'svetluska|mesicni': 'Měsíční světluška je vymyšlená, jen ve hře. Skutečná světluška je hnědá a její světlo je nazelenalé.',
        'tarantule|puvodni': 'Tenhle sklípkan barevné formy nemá. Mláďata jsou ale celá modrá a pestré barvy dospělých získají až postupným svlékáním.',
        'tarantule|mesicni': 'Měsíční tarantule je vymyšlená, jen ve hře. Skutečný sklípkan barevný hraje zelenou, modrou a červenou.',
        'rohac|puvodni': 'Roháči barevné formy nemají. Krovky a kusadla samečků ale bývají od kaštanově hnědých po skoro černé.',
        'rohac|mesicni': 'Měsíční roháč je vymyšlený, jen ve hře. Skutečný roháč má černou hlavu a kaštanově hnědé krovky.',
        'snek|puvodni': 'Hlemýždi zahradní mají ulitu od krémové po hnědou a pruhy na ní bývají různě výrazné.',
        'snek|mesicni': 'Měsíční šnek je vymyšlený, jen ve hře. Skutečný hlemýžď má krémově hnědou ulitu s tmavšími pruhy.',
        'rumenice|puvodni': 'Ruměnice barevné formy nemají. Liší se ale křídly: většina je má zkrácená a létat neumí.',
        'rumenice|mesicni': 'Měsíční ruměnice je vymyšlená, jen ve hře. Skutečná ruměnice je červená s černou kresbou.',
        'tesarik|puvodni': 'Tesaříci alpští barevné formy nemají. Skvrny na krovkách má ale každý trochu jiné a vědci je podle nich poznávají.',
        'tesarik|mesicni': 'Měsíční tesařík je vymyšlený, jen ve hře. Skutečný tesařík alpský je modrošedý s černými skvrnami.',
        'golias|puvodni': 'Goliáši mají víc přirozených podob: krovky bývají celé vínově hnědé, nebo i z velké části bílé.',
        'golias|mesicni': 'Měsíční goliáš je vymyšlený, jen ve hře. Skutečný goliáš má bíle pruhovaný štít a vínově hnědé krovky.',
        // Oddíl 61: běžní ptáci barevné formy nemají
        'sykora|puvodni': 'Sýkory koňadry barevné formy nemají. Sameček má ale černý proužek na bříšku širší než samička.',
        'kos|puvodni': 'Kosi barevné formy nemají. Občas se ale vylíhne kos s bílými skvrnami v peří, kterému v nich chybí barvivo.',
        'vrabec|puvodni': 'Vrabci domácí barevné formy nemají. Sameček a samička se ale liší: sameček má černou náprsenku, samička ne.',
        'cap|puvodni': 'Čápi bílí barevné formy nemají. Mladí čápi mají zobák tmavý a do červena se jim zbarví až s věkem.',
        'vlastovka|puvodni': 'Vlaštovky barevné formy nemají. Samička má jen o něco kratší krajní ocasní pera než sameček.',
        'kachna|puvodni': 'Kachny divoké barevné formy nemají. Kačer ale v létě na pár týdnů přepeří do hnědého a vypadá skoro jako samička.',
        'sykora|mesicni': 'Měsíční sýkora je vymyšlená, jen ve hře. Skutečná sýkora koňadra má žluté bříško a černou hlavu s bílými tvářemi.',
        'kos|mesicni': 'Měsíční kos je vymyšlený, jen ve hře. Sameček skutečného kosa je celý černý se žlutooranžovým zobákem.',
        'vrabec|mesicni': 'Měsíční vrabec je vymyšlený, jen ve hře. Skutečný vrabec domácí je hnědý a šedý.',
        'cap|mesicni': 'Měsíční čáp je vymyšlený, jen ve hře. Skutečný čáp bílý je bílý s černými letkami.',
        'vlastovka|mesicni': 'Měsíční vlaštovka je vymyšlená, jen ve hře. Skutečná vlaštovka je tmavě modrá s rezavým hrdlem.',
        'kachna|mesicni': 'Měsíční kachna je vymyšlená, jen ve hře. Skutečná kachna divoká je hnědě kropenatá, kačer má zelenou hlavu.',
        // Osm dalších běžných ptáků (docs/sovicka/92-novi-bezni-ptaci.md)
        'cervenka|puvodni': 'Červenky barevné formy nemají. Sameček a samička vypadají skoro stejně, jen mláďata jsou hnědá a kropenatá.',
        'stehlik|puvodni': 'Stehlíci barevné formy nemají. Mladý stehlík má ale hlavu šedohnědou, červená maska se mu objeví až později.',
        'sojka|puvodni': 'Sojky barevné formy nemají. Modré pole na křídle má každá, sameček i samička vypadají skoro stejně.',
        'straka|puvodni': 'Straky barevné formy nemají. Černé peří se jim ale na slunci leskne modře, zeleně i fialově.',
        'strakapoud|puvodni': 'Strakapoudi barevné formy nemají. Sameček se ale pozná podle červené skvrny v týle, samička ji nemá.',
        'holub|puvodni': 'Hřivnáči barevné formy nemají. Mladý hřivnáč ještě nemá bílou skvrnu na krku, objeví se mu až s věkem.',
        'brhlik|puvodni': 'Brhlíci barevné formy nemají. Na severu Evropy mají ale bříško skoro bílé, u nás oranžové.',
        'postolka|puvodni': 'Poštolky barevné formy nemají. Sameček a samička se ale liší: sameček má šedomodrou hlavu, samička hnědou.',
        'cervenka|mesicni': 'Měsíční červenka je vymyšlená, jen ve hře. Skutečná červenka má oranžovou tvář a hruď.',
        'stehlik|mesicni': 'Měsíční stehlík je vymyšlený, jen ve hře. Skutečný stehlík má červenou masku a žlutý pruh na křídle.',
        'sojka|mesicni': 'Měsíční sojka je vymyšlená, jen ve hře. Skutečná sojka je růžovohnědá s modrým polem na křídle.',
        'straka|mesicni': 'Měsíční straka je vymyšlená, jen ve hře. Skutečná straka je černo-bílá s modrým leskem.',
        'strakapoud|mesicni': 'Měsíční strakapoud je vymyšlený, jen ve hře. Skutečný strakapoud velký je černo-bílý s červeným podocasím.',
        'holub|mesicni': 'Měsíční hřivnáč je vymyšlený, jen ve hře. Skutečný hřivnáč je šedomodrý s bílou skvrnou na krku.',
        'brhlik|mesicni': 'Měsíční brhlík je vymyšlený, jen ve hře. Skutečný brhlík má modrošedá záda a oranžové bříško.',
        'postolka|mesicni': 'Měsíční poštolka je vymyšlená, jen ve hře. Skutečná poštolka má rezavá záda s černými skvrnami.',
        'havran|puvodni': 'Havrani polní barevné formy nemají. Mladí havrani ale ještě nemají světlou lysinu u zobáku, ta se objeví až později.',
        'havran|mesicni': 'Měsíční havran je vymyšlený, jen ve hře. Skutečný havran polní je černý s modrofialovým leskem.',
        'krkavec|puvodni': 'Krkavci velcí barevné formy nemají, jen vzácně se narodí jedinec s bílými pery.',
        'krkavec|mesicni': 'Měsíční krkavec je vymyšlený, jen ve hře. Skutečný krkavec velký je celý uhlově černý.',
        'kareta|puvodni': 'Karety obrovské mění zbarvení s věkem: čerstvě vylíhlá mláďata jsou černá s bílým lemem, dospělé mají olivově hnědý krunýř.',
        'kareta|mesicni': 'Měsíční kareta je vymyšlená, jen ve hře. Skutečná kareta obrovská má olivově hnědý krunýř.',
        'chobotnice|puvodni': 'Chobotnice karibská nemá pevné barevné formy, protože barvu kůže dokáže měnit během vteřiny.',
        'chobotnice|mesicni': 'Měsíční chobotnice je vymyšlená, jen ve hře. Skutečná chobotnice karibská je nejčastěji modrozelená.',
        'konik|puvodni': 'Mořští koníci mění odstín kůže podle okolních chaluh a korálů, aby je dravci přehlédli.',
        'konik|mesicni': 'Měsíční mořský koník je vymyšlený, jen ve hře. Skutečný mořský koník bývá žlutohnědý až oranžový.',
        'mlok|puvodni': 'Každý mlok skvrnitý má jedinečný vzor žlutých skvrn, podle kterého ho vědci poznají celý život.',
        'mlok|mesicni': 'Měsíční mlok je vymyšlený, jen ve hře. Skutečný mlok skvrnitý je leskle černý se žlutými skvrnami.',
        'strasna|puvodni': 'Pralesnička strašná se v přírodě vyskytuje nejčastěji zlatožlutá, ale v některých oblastech i mátově zelená či oranžová.',
        'strasna|mesicni': 'Měsíční pralesnička strašná je vymyšlená, jen ve hře. Skutečná pralesnička strašná je zářivě žlutá.',
        'dvoubarva|puvodni': 'Pralesnička dvoubarevná má nápadné varovné zbarvení: oranžovožlutý hřbet a tmavé zadní nohy.',
        'dvoubarva|mesicni': 'Měsíční pralesnička dvoubarevná je vymyšlená, jen ve hře. Skutečná je žlutooranžová s tmavýma nohama.',
        'barvirska|puvodni': 'Pralesnička barvířská má v pralesích Jižní Ameriky desítky oblastních forem lišících se kresbou žluté, černé a modré.',
        'barvirska|mesicni': 'Měsíční pralesnička barvířská je vymyšlená, jen ve hře. Skutečná kombinuje černou, žlutou a kobaltově modrou.',
        'trojbarva|puvodni': 'Pralesnička trojbarvá je vínově červená s nápadnými žlutozelenými pruhy, které varují dravce.',
        'trojbarva|mesicni': 'Měsíční pralesnička trojbarvá je vymyšlená, jen ve hře. Skutečná je vínově červená se světlými pruhy.',
        'rohatka|puvodni': 'Rohatky Boieovy mívají různě hnědé, okrové až olivové vzory, díky nimž dokonale splynou s pralesním listím.',
        'rosnicka|puvodni': 'Rosnička zelená bývá nejčastěji jasně zelená, podle teploty a podkladu ale umí zešednout i zhnědnout.',
        'rosnicka|mesicni': 'Měsíční rosnička je vymyšlená, jen ve hře. Skutečná rosnička zelená je zelená jako list.',
        'rohatka|mesicni': 'Měsíční rohatka je vymyšlená, jen ve hře. Skutečná rohatka Boieova je hnědá jako suchý list.',
        'koi|puvodni': 'Chovatelé třídí kapry koi podle barev a skvrn. Ke známým patří kohaku, bílý s červenými skvrnami.',
        'koi|mesicni': 'Měsíční kapr koi je vymyšlený, jen ve hře. Skutečný kapr koi bývá bílý, červený, žlutý i černý.',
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
    // Pamlsky v běžném losu: d dnů s pamlskem dané barvy přidá k její váze TREAT_PULL · d / (d + TREAT_HALF)
    const TREAT_PULL = 30;
    const TREAT_HALF = 10;
    // Poctivé krmení jedním pamlskem (přání hráče 23. 12. 2026): kdo tvora od mláděte po dospívajícího krmí jen jím, má se zbarvit
    // podle něj asi v 95 % případů. Před běžným losem proto barvu určí pamlsek s šancí TREAT_SURE · (podíl dnů / TREAT_FULL)², nejvýš
    // TREAT_SURE (zbylých 8 % jde běžným losem, který tu barvu dá asi ve dvou pětinách). Podíl = dny s tím pamlskem ze všech dnů,
    // kdy tvor rostl nebo pamlsek dostal, počítá se aspoň z TREAT_DAYS. Pár vynechaných dnů nevadí, střídání pamlsků šanci drobí
    // a vzácné barvy tak zůstávají hlavně tvorům, které hráč jednou barvou nekrmí.
    const TREAT_SURE = 0.92;
    const TREAT_FULL = 0.9;
    const TREAT_DAYS = 5;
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
    // Nabídka prvního vejce až po nějaké době hraní, ať Hnízdo neodradí toho, kdo přišel na kvíz (přání uživatele 28. 12. 2026): po 15
    // zodpovězených otázkách, a kdo hraje jen hry bez otázek (Váhy, Řetězovka), po 3 dnech hraní;
    // „Teď ne“ = znovu za týden, nejvýš 3×
    const OFFER_AFTER_ANSWERS = 15;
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
    // Za každých 30 dní série vzácné vejce (s malou šancí super vzácné); Kvíz dne (klíče serie|…) i Dnešní otázky (dnes-serie|…) zvlášť
    const STREAK_RARE = 30;
    const STREAK_RARE_SUPER = 0.02;
    const SEASON_CHANCE = 0.25;
    const SEASON_PITY = 7;
    // Návrhy jmen (NAMES = sovy, nameFor a namesFor podle druhu) jsou v nest-jmeno.js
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
    // Čas změny (at, nameAt, peAt a další, podle kterých se při sloučení zařízení pozná novější změna): nikdy dřív než předchozí, takže
    // skutečná změna platí i po srovnání hodin, které šly napřed. Bez now (samočinná změna při usazení) jen o 1 víc: cokoli, co hráč
    // mezitím udělal na jiném zařízení, má přednost (docs/sovicka/103-kontrola-hnizda.md)
    const bump = (prev, now = 0) => Math.max(now, (prev || 0) + 1);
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
    // Oddíl 139: dochovaní tvorové (state.dch): druh → první den, kdy v hráčově hnízdě dospěl. Zůstává, i když tvor odejde
    const cleanRaised = (raw) => Object.fromEntries(Object.entries(isObject(raw) ? raw : {}).filter(([sp, day]) => SPECIES_IDS.includes(sp) && isDay(day)));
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
    // Texty nemocí, potřeb, zimy a odchodu podle skupiny tvora (nest-skupiny.js)
    const { groupOf: careGroup, illOf, isFeathered, isWaterSp, needOf, partWord, winterWhy } = Skupiny.create({ ILLS, SPECIES });
    const WHERE = [...HOMES, 'sklad', 'forest', 'wait', 'memory'];
    // 'gift' = darovaný kamarádovi (oddíl 33, výměny mezi hráči): vzpomínka zůstane, tvor je u kamaráda; 'trade' = nabídnutý
    // nebo vyměněný s kamarádem (oddíl 33, výměna dvou tvorů); 'sold' = prodaný (dřív hře za peříčka a materiál, prodej hře je od
    // 6. 12. 2026 zrušený, vzpomínky zůstávají; teď na burze jinému hráči, kd = kupující); 'burza' = vystavený na burze (oddíl 34, úschova)
    const ENDS = ['', 'flown', 'cooled', 'given', 'wild', 'gift', 'trade', 'sold', 'burza'];
    // Konce, které sloučení zařízení nevrátí (tvor je pryč i tam, kde se o tom ještě neví); ožije jen tvor, který potom znovu přišel
    // nebo se vrátil z nabídky (nest-presuny.js mergePresun)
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
            w: WHERE.includes(raw.w) ? Domovy.tajneIn(raw.w, raw.tj) : 'sklad', at: num(raw.at, 1e13), adult: isDay(raw.adult) ? raw.adult : '',
            end: ENDS.includes(raw.end) ? raw.end : '', endDay: isDay(raw.endDay) ? raw.endDay : '', endCare: isDay(raw.endCare) ? raw.endCare : '',
            pe: Number.isInteger(raw.pe) && raw.pe >= 0 && raw.pe < MAX_PERCH ? raw.pe : -1, peAt: num(raw.peAt, 1e13)
        };
        // Barva (jen když je): tr = dny s barevným pamlskem (den → pamlsek), col = ustálená barva dospělého tvora
        const tr = cleanTreats(raw.tr);
        if (Object.keys(tr).length) out.tr = tr;
        if (COLOR_IDS.includes(raw.col)) out.col = raw.col;
        // Oddíl 82: realistické vejce (neplatné re se zahodí)
        const re = cleanReal(raw.re, out.eg);
        if (re) out.re = re;
        // Oddíl 120: zr = den, kdy hráč nechal Vejce věků dozrát
        cleanZr(raw, out);
        // Oddíl 26: ps = poslední fáze, kterou hráč u tvora viděl (proměna do další fáze se ukáže jednou). Starší uložení bez ps
        // dostane fázi, kterou tvor má teď (bez proměny); vejce ps nemá
        if (out.hatched) out.ps = Number.isInteger(raw.ps) && raw.ps >= 1 && raw.ps <= 5 ? raw.ps : phaseOf(out);
        // Oddíl 22: fv = objevené oblíbené věci (potřeba → den objevu), ln = co se naučil (den → věta)
        const fv = cleanDayMap(raw.fv, FAV_KEYS);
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
        // Blok 72 (oddíl 53): dk = styl karty v dospělosti vybraný Mudrlantem, dokud karta dospělosti nepadla
        if (Cards.isCardStyle(raw.dk) && !adultCardRoll(out.kr)) out.dk = raw.dk;
        // Schéma 120 (oddíl 143): dp = póza karty v dospělosti vybraná Mudrlantem ({} = obyčejná póza), taky jen do té doby
        if (isObject(raw.dp) && !adultCardRoll(out.kr)) out.dp = Cards.cleanPose(raw.dp);
        fixMarketCard(out);
        fixWorn(out);
        // Oddíl 30: ke = karty navíc (karta vzácného vejce e, karty fází f1–f4; nest-cards.js cleanExtras)
        const ke = Cards.cleanExtras(raw.ke);
        if (ke) out.ke = ke;
        // Oddíl 26: mw = body moudrosti (dospělý v lese), mwd = den posledního učení v lese
        if (num(raw.mw, WISDOM_CAP)) out.mw = num(raw.mw, WISDOM_CAP);
        if (isDay(raw.mwd)) out.mwd = raw.mwd;
        // Oddíl 47: pz = otázky, ve kterých se parťák spletl (příště je ví), mn = oznámená Moudrost 4 či 5 (nest-partak.js cleanPartak)
        cleanPartak(raw, out);
        // vl = den, od kterého se vejci v hnízdě počítá zahřívání (vložení ze skladu). got je den, kdy ho hráč dostal, a ten se nemění
        if (!out.hatched && isDay(raw.vl)) out.vl = raw.vl;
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
        // Oddíl 104: tk = čas serveru, kdy tvor naposledy odešel k jinému hráči, vrátil se nebo přišel (nest-presuny.js)
        cleanPresun(raw, out);
        // Oddíl 34 (burza): mk = den, kdy hráč tvora vystavil na burzu
        if (isDay(raw.mk)) out.mk = raw.mk;
        // Oddíl 37 (páry): pr = partner a den vzniku páru, vj = den posledního vejce či adopce, rd = rodokmen vejce z páru a adopce
        cleanPar(raw, out);
        // Oddíl 41: rn = rodné jméno, nz = zvykání dospělého na nové jméno (nest-jmeno.js cleanJmeno)
        cleanJmeno(raw, out);
        // Oddíl 23: tn = nejvyšší oznámená úroveň talentu mláděte (nest-talent.js cleanTalent)
        cleanTalent(raw, out);
        // Body péče po dnech, každý tvor svoje (nest-talent.js cleanCare)
        cleanCare(raw, out);
        // Oddíl 47: sv = oznámené dovednosti strážce (o3, o5, h3, h5 → den), hs = den hraní strážce s mládětem (nest-strazce.js)
        cleanStrazce(raw, out);
        // Oddíl 85.21: pp = Pouto parťáka, jiskry na rozpracované pírko a pírka navíc (nest-pouto.js cleanPouto)
        cleanPouto(raw, out);
        // Oddíl 135: vc = dny jídla a hraček, vy = ustálená výchova (nest-vychova.js cleanVychova)
        cleanVychova(raw, out);
        return out;
    };
    const cleanCounts = (raw, max = 1e6) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const id of COUNT_IDS) if (num(raw[id], max)) out[id] = num(raw[id], max);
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
        // Vejce z domova do Tajemného hnízda (uložení před 23. 12. 2026, starší zařízení)
        seatEggs(state);
        if (isObject(v.x)) for (const [id, day] of Object.entries(v.x)) if (ID.test(id) && isDay(day)) { state.x[id] = day; delete state.c[id]; }
        if (isObject(v.g)) for (const [key, raw] of Object.entries(v.g)) { if (!GKEY.test(key)) continue; const grant = cleanGrant(raw); if (grant) state.g[key] = grant; }
        if (isObject(v.dev)) {
            for (const [id, raw] of Object.entries(v.dev).slice(0, MAX_DEVICES * 2)) {
                if (!DEV.test(id) || !isObject(raw)) continue;
                state.dev[id] = { f: num(raw.f), b: cleanCounts(raw.b), u: cleanCounts(raw.u) };
            }
        }
        if (isObject(v.sits)) for (const [from, raw] of Object.entries(v.sits)) if (isDay(from) && isObject(raw) && isDay(raw.to) && raw.to >= addDays(from, -1)) state.sits[from] = { to: raw.to, i: raw.i === 1 ? 1 : 0 };
        if (isObject(v.base)) state.base = { before: isDay(v.base.before) ? v.base.before : '', ...cleanMark(v.base.u, isDay(v.base.before) ? v.base.before : ''), f: num(v.base.f), i: cleanCounts(v.base.i), better: isDay(v.base.better) ? v.base.better : '' };
        if (isObject(v.play) && isDay(v.play.d)) state.play = { d: v.play.d, n: num(v.play.n, 1000) };
        const al = cleanAlbum(v.al);
        if (Object.keys(al).length) state.al = al;
        // Oddíl 139: dch = kdo u hráče dospěl (druh → první den)
        const dch = cleanRaised(v.dch);
        if (Object.keys(dch).length) state.dch = dch;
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
        // Oddíl 47: dny hlídání statečného strážce (sg), den posledního hraní strážce (sh) a poslední zprávy strážce (sz)
        cleanStrazceState(v, state);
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
        // Oddíl 44: úschova peříček a předmětů ve výměně čehokoliv (id výměny → { d, o, f, i, z })
        const vb = cleanVb(v.vb);
        if (Object.keys(vb).length) state.vb = vb;
        // Oddíl 55: sázky o peříčka ve výzvě (kód výzvy → { d, f vklad, l prohra, z den uvolnění })
        const vs = cleanVs(v.vs);
        if (Object.keys(vs).length) state.vs = vs;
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
        // Oddíl 38: data problémů pro upozornění ze serveru (nest-upozorneni.js; přepočítá je každé uložení do účtu, sloučení je nebere)
        const up = cleanAlerts(v.up);
        if (up.length) state.up = up;
        // Oddíl 42: jednorázové nápovědy (id → den, kdy je hráč viděl; nest-napovedy.js)
        const nap = cleanNap(v.nap);
        if (Object.keys(nap).length) state.nap = nap;
        // Oddíl 114: výhry v duelu pro milníky (den → čísla her, nest-duel-odmeny.js)
        const dv = cleanWins(v.dv);
        if (Object.keys(dv).length) state.dv = dv;
        // Oddíl 137: přání dne a viděné zážitky a pohádky (nest-prani-dne.js)
        cleanPraniDne(v, state);
        // Oddíl 138: vitrína nálezů (nest-nalezy.js)
        cleanNalezy(v.nl, state);
        // Obnova Hnízda v účtu (rs = čas obnovy v ms): stav s novější obnovou při sloučení vyhraje celý (merge), takže opravené Hnízdo
        // z účtu nahradí starší stav v zařízení a nic z něj se zpátky nepřimíchá
        const rs = Math.floor(Number(v.rs));
        if (Number.isFinite(rs) && rs > 0 && rs < 9e15) state.rs = rs;
        noteFates(state);
        return state;
    };
    // Stopy zkoušky (vývojářský režim, app.js devApply): tvorové z nástrojů mají id dev-…, dárky z nástrojů klíč dev|… a stavba
    // z nástroje dárek dev|stavba|místo|krok. Do účtu nic z toho nepatří, ani kdyby se zkušební Hnízdo do synchronizace dostalo:
    // pryč jsou tvorové dev-…, dárky z nástrojů, dárky za péči o tvory dev-… (klíč obsahuje |dev-…), stavby z nástroje a parťák dev-…
    const DEV_ID = /^dev-/;
    const withoutTrial = (state) => {
        for (const id of Object.keys(state.c)) if (DEV_ID.test(id)) delete state.c[id];
        const built = new Set();
        for (const key of Object.keys(state.g)) {
            const m = /^dev\|stavba\|(.+)$/.exec(key);
            if (m) built.add(m[1]);
            if (key.startsWith('dev|') || /\|dev-/.test(key)) delete state.g[key];
        }
        if (state.bd) { for (const key of built) delete state.bd[key]; if (!Object.keys(state.bd).length) delete state.bd; }
        for (const role of ['pt', 'gd']) if (typeof state[role] === 'string' && DEV_ID.test(state[role])) { delete state[role]; delete state[`${role}At`]; delete state[`${role}d`]; }
        dropPraniDne(state, id => DEV_ID.test(id));
        dropNalezy(state, id => DEV_ID.test(id));
        return state;
    };
    // Do účtu bez místních polí (id zařízení, dnešní počítadlo tréninku) a bez stop zkoušky
    // (Tajemné hnízdo se do účtu píše jako dosavadní místo s číslem tj, ať mu rozumí starší verze i server; parse ho vrátí)
    const forAccount = (state) => {
        const out = withoutTrial(clone(parse(state)));
        delete out.me; delete out.play;
        for (const c of Object.values(out.c)) Domovy.tajneOut(c, isAdult(c));
        return out;
    };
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
    // Druh s rychlým růstem, který má vlastní vejce (želvička), v cizím vejci (dárek s předem daným druhem) neprozradí líhnutí za 3 dny:
    // takové vejce potřebuje běžných 7 dní a dny navíc se mláděti nepočítají, takže žádnou fázi nepřeskočí (oddíl 186)
    const hideLag = (c) => { const sp = c.sp ? SPECIES[c.sp] : null; return sp && sp.lag && (EGG_SHAPES[(c.eg || {}).s] || {}).sp !== c.sp ? sp.lag : 0; };
    // Po vylíhnutí náskok dní z cizího vejce postupně ubývá, takže dospělost přijde stejný den jako u vlastního vejce (server zná jen ji)
    const lagLeft = (c, days) => { const lag = c.hatched ? hideLag(c) : 0; if (!lag) return 0; const [, first, , , , adult] = growOf(c.sp); const from = first + lag;
        return Math.max(0, lag - Math.floor(Math.max(0, days - from) * lag / (adult - from))); };
    const growth = (c) => { const days = c.gn + c.grown.length + c.boost.length; return days - lagLeft(c, days); };
    const phaseOf = (c) => {
        if (!c.hatched) return 0;
        const g = growth(c);
        const grow = growOf(c.sp);
        let phase = 1;
        for (let i = 1; i < grow.length; i++) if (g >= grow[i]) phase = i;
        return phase;
    };
    // Vejce, které potřebuje trpělivost (nest-zrani.js, oddíl 120): volba před líhnutím a dny navíc
    const { ZRANI, ZRANI_TEXTS, bornSp, cleanZr, eggAlt, eggAsks, eggSps, hatchAt, mergeZr, ripen, ripening } = Zrani.create({
        clone, EGG_SHAPES, fail: (...args) => fail(...args), growOf, growth, hideLag, homeId: (...args) => homeId(...args), isDay, minDay
    });
    const hatchReady = (c) => !c.hatched && growth(c) >= hatchAt(c);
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
        const names = phaseNamesOf(c);
        const grow = growOf(c.sp);
        if (phase === 0) {
            const need = hatchAt(c);
            const left = Math.max(0, need - g);
            return { phase, name: names[0], left, pct: Math.min(100, Math.round(g / need * 100)), next: names[1], scale: 1 };
        }
        if (phase === 5) return { phase, name: names[5], left: 0, pct: 100, next: '', scale: 1 };
        const span = grow[phase + 1] - grow[phase];
        return { phase, name: names[phase], left: grow[phase + 1] - g, pct: Math.round((g - grow[phase]) / span * 100), next: names[phase + 1], scale: scaleOf(c) };
    };
    // Péči potřebuje tvor v hnízdě, v krmítku a mladý tvor, který čeká u babičky sovy (po návratu do hnízda)
    const inHome = (c) => Boolean(c) && HOMES.includes(c.w);
    const needsOf = (c) => (!inHome(c) && c.w !== 'wait' ? [] : !c.hatched ? (isDivineEgg(c.eg) ? [] : ['teplo']) : phaseOf(c) >= 5 ? [] : OWL_NEEDS);
    // Holátko bez odpočinku (tepla v hnízdě) dostane rýmu, jinak nemoc podle potřeby. Vejce neonemocní (oddíl 51): bez tepla
    // jen chladne (warning) a nakonec vychladne (END_AFTER)
    const illFor = (c, need) => (need === 'teplo' || (need === 'odpocinek' && phaseOf(c) === 1) ? 'ryma' : ILL_IDS.find(id => ILLS[id].need === need));
    // Od kdy se péče počítá: den líhnutí, u vejce den vložení do hnízda (vl), ne den, kdy ho hráč dostal (ve skladu mohlo ležet týdny)
    const startOf = (c) => maxDay(c.got, c.hatched, c.vl);
    // (potřeby navíc z oddílu 22 se do péče nepočítají: pravidla zanedbání a odletu se nemění)
    const lastCare = (c) => maxDay(startOf(c), ...Object.entries(c.done).filter(([need]) => has(NEEDS, need)).map(([, day]) => day));
    // Oddíl 47: Náladu může za hráče splnit hravý strážce (guardPlayDay, c.hs); do péče hráče (lastCare, odlet) se nepočítá
    // Po hlídání se potřeby i zanedbání počítají od jeho posledního dne (sitRest, nest-hlidani.js)
    const needDays = (state, c, need, today) => effDays(state, maxDay(c.done[need], startOf(c), guardPlayDay(c, need), sitRest(state, c, today)), today);
    const needView = (state, c, today) => needsOf(c).map(need => {
        const days = needDays(state, c, need, today);
        const guard = c.done[need] !== today && guardPlayDay(c, need) === today;
        return { id: need, ...NEEDS[need], ...needOf(need, c.sp), days, level: Math.max(0, 100 - 25 * days), today: c.done[need] === today || guard, ...(guard ? { guard } : {}) };
    });
    const dirtFrom = (c) => maxDay(PARASITE_FROM, c.done.uklid, c.hatched, c.cured.paraziti);
    // Kolik dní se hnízdo neuklidilo (pro paraziti a silnou vrstvu nepořádku); 0 před PARASITE_FROM. Dny, kdy hlídal statečný
    // strážce, se počítají napůl (oddíl 47, guardDirt)
    const dirtDays = (state, c, today) => (c && c.hatched && today > PARASITE_FROM ? guardDirt(state, dirtFrom(c), today) : 0);
    // Úroveň nepořádku 1–4 (když úklid čeká, aspoň 1); dirty = hodně (od DIRTY_AFTER dní)
    const messInfo = (state, c, today) => {
        const days = dirtDays(state, c, today);
        return { dirty: days >= DIRTY_AFTER, mess: Math.max(1, MESS_LEVELS.filter(n => days >= n).length) };
    };
    const sickList = (c) => ILL_IDS.filter(id => c.sick[id] && c.sick[id] > (c.cured[id] || '')).map(id => ({ id, ...illOf(id, c.sp), since: c.sick[id] }));
    // (božské vejce se nezahřívá, takže nikdy nechladne)
    const neglect = (state, c, today) => (!c.hatched && isDivineEgg(c.eg) ? 0 : effDays(state, maxDay(lastCare(c), sitRest(state, c, today)), today));
    // Pohlaví vylíhnutého tvora (oddíl 37): 'm', 'f', nebo '' (vejce, tvor bez druhu). Jediný zdroj pravdy pro ♂/♀ (sexOf v nest-par.js)
    // i pro rod textů o tvorovi (isMasc). Slepice je vždy samička a hýl sameček (podle obrázků), ostatní podle sériového čísla c.no
    // (vzniká při vylíhnutí, ensureSkills, a cestuje s tvorem i při daru). Tvor bez c.no (jen před prvním settle) se dopočítá ze
    // semínka a id jako v ensureSkills; bez id nejde určit ('').
    const FIXED_SEX = { slepice: 'f', hyl: 'm', pchanku: 'm', kejhal: 'm', cheprer: 'm', kvesal: 'm', mandarinka: 'm' };
    const creatureSex = (c, seed, id) => {
        if (!c || !c.hatched || !c.sp) return '';
        if (has(FIXED_SEX, c.sp)) return FIXED_SEX[c.sp];
        const no = c.no || (id ? serialOf(seed || 'semeno', id, c) : '');
        return no ? (hash(`pohlavi|${no}`) % 2 ? 'm' : 'f') : '';
    };
    // Mluvnický rod názvu druhu (sova, sovička, slepice, želvička ženský; dráček, hýlek, ledňáček mužský): jen pro shodu s podstatným
    // jménem druhu ve větě („dospělá sova“, „bydlí dospělý dráček“), nikdy pro texty o samotném tvorovi
    const nounMasc = (c) => Boolean(c && SPECIES[c.sp] && SPECIES[c.sp].g === 'm');
    // Rod textů o tvorovi (on/ona, ho/ji, dostal/dostala, zvídavý/zvídavá) = jeho pohlaví. Vejce a tvor, jehož pohlaví nejde určit,
    // jako dosud podle rodu druhu. state a id jsou nepovinné (jen pro tvora, který ještě nemá c.no).
    const isMasc = (c, state, id) => {
        const sex = creatureSex(c, state && state.seed, id);
        return sex ? sex === 'm' : nounMasc(c);
    };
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
            if (left >= 3) return { id: 'cold', expr: 'base', text: 'Vejce chladne' };
            return { id: 'ok', expr: 'base', text: eggAsks(c) ? 'Vejce se chvěje' : hatchReady(c) ? 'Už se líhne!' : ripening(c) ? ZRANI_TEXTS.mood : isDivineEgg(c.eg) ? 'Vejce čeká na hvězdy' : 'Vejce je v teple' };
        }
        // Texty podle pohlaví tvora (isMasc)
        const f = (fem, masc) => (isMasc(c) ? masc : fem);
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
        // Sovička, nebo super vzácný tvor jménem druhu (hýlek, dráček…): podmětem je název druhu, proto shoda podle rodu druhu
        const sp = isCreatureSp(c.sp) ? SPECIES[c.sp] : null;
        const who = sp ? sp.say || sp.short.toLowerCase() : 'sovička';
        const Who = who.charAt(0).toUpperCase() + who.slice(1);
        const f = (fem, masc) => (sp && sp.g === 'm' ? masc : fem);
        if (left >= 8) return { level: 3, text: egg ? 'Poslední varování: vejce skoro vychladlo. Zahřej ho, ať se vylíhne.' : `Poslední varování: ${who} je velmi ${f('slabá', 'slabý')} a sedí ${f('schoulená', 'schoulený')}. Postarej se o ${f('ni', 'něj')}, ať ne${partWord(c.sp, 'ted')}.` };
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
        // (poloviční klíč „místo|ka“ prvního kroku etapy vedle hraničního „místo|k“ nestojí nic, stageNeed)
        for (const key of Object.keys(state.bd || {})) for (const [id, n] of Object.entries(stageNeed(key, state.bd))) items[id] = (items[id] || 0) - n;
        // Oddíl 34: zaplacené koupě na burze (jedna platba pod id nabídky, i po sloučení zařízení) a blokované příhozy v dražbách,
        // ve kterých hráč vede (dokud se z nich nestane platba)
        for (const pay of Object.values(state.bz || {})) {
            feathers -= pay.f || 0;
            for (const [id, n] of Object.entries(pay.i || {})) items[id] = (items[id] || 0) - n;
        }
        // Oddíl 44: peříčka a předměty ve výměně čehokoliv (nabídnuté i dané; vrácené ne)
        const held = vbHeld(state);
        feathers -= held.f;
        for (const [id, n] of Object.entries(held.i)) items[id] = (items[id] || 0) - n;
        // Oddíl 55: peříčka v sázkách ve výzvě (nevyrovnané vklady a prohry)
        feathers -= vsHeld(state);
        for (const [id, n] of Object.entries(state.sf || {})) items[id] = (items[id] || 0) + n;
        // Oddíl 138: Zlatý glóbus má každý, kdo má celou vitrínu nálezů (počítá se z ní, takže po sloučení zařízení je pořád jeden)
        if (nalezyDone(state)) items[NALEZY_REWARD] = 1;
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
    // Sčítání starých odměn do base a jejich sloučení (nest-odmeny.js)
    const { cleanMark, foldGrants, grantDay, inBase, mergeGrants } = Odmeny.create({ addDays, clone, has, isDay, maxDay, minDay });
    // Zapíše odměnu pod klíčem (jen jednou); běžné předměty nad stropem se promění v peříčka
    const grant = (state, key, day, content) => {
        if (has(state.g, key) || inBase(state, key, day)) return null;
        const out = { d: grantDay(state, key, day) };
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
        return out;
    };
    const lastBetter = (state) => maxDay(state.base.better, state.start, ...Object.values(state.g).filter(g => g.b).map(g => g.d));

    // --- Vejce ---
    const eggSpec = (seed, key, tier) => {
        const shapes = Object.keys(EGG_SHAPES).filter(id => EGG_SHAPES[id].tier === tier && !EGG_SHAPES[id].vzor);
        const colors = Object.keys(EGG_COLORS);
        return { s: shapes[Math.floor(rand(seed, `${key}|tvar`) * shapes.length)], c: colors[Math.floor(rand(seed, `${key}|barva`) * colors.length)] };
    };
    const newCreature = (eg, day, w, now) => ({ eg, sp: isSuperEgg(eg) ? EGG_SHAPES[eg.s].sp : '', got: day, hatched: '', st: w === 'sklad' ? day : '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w, at: now, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...(HOMES.includes(w) ? { vl: day } : {}) });
    // Vejce, které přibylo samo při usazení (od páru, náhradní za odlétlého tvora), má čas 1: dvě zařízení ho dají pod stejným id a to
    // pozdější ho nesmí vzít zpátky do skladu z hnízda, kam ho hráč mezitím vložil
    const AUTO_AT = 1;
    // Nové běžné či vzácné vejce dostane realistický vzhled (realAttach, nest-realvejce.js)
    const addCreature = (state, id, creature) => { if (has(state.c, id) || has(state.x, id)) return false; realAttach(state, id, creature); state.c[id] = creature; return true; };
    const stored = (state) => Object.keys(state.c).filter(id => state.c[id].w === 'sklad').sort((a, b) => (state.c[a].st < state.c[b].st ? -1 : 1));
    const waiting = (state) => Object.keys(state.c).filter(id => state.c[id].w === 'wait');
    // Vzácnost vejce: u realistického vejce z re (nátěr může mít vzor jiné vzácnosti), jinak z tvaru
    const eggTier = (c) => (c.re ? c.re.t : EGG_SHAPES[c.eg.s].tier);
    // Vzácnost vejce slovy: legendární vejce má vlastní označení
    const eggTierName = (c) => (isDivineEgg(c.eg) ? Bozske.TEXTS.tier : isLegendEgg(c.eg) ? 'Legendární vejce' : EGG_TIERS[eggTier(c)]);
    // Super vzácné vejce: tvor, kterého hráč ještě nemá (ani ve vzpomínkách), aby šla sbírka dokončit; když má všechny, kterýkoli.
    // Sváteční vejce se tu nevybírají (jsou jen ve svém období). Ze semínka a stavu, takže stejné na všech zařízeních.
    // Nejdřív los, jestli je vejce legendární (LEGEND_CHANCE), pak tvor z té skupiny.
    const superPick = (state, seed, key) => {
        const legend = rand(seed, `${key}|legenda`) < LEGEND_CHANCE;
        const list = LIVE_SUPER.filter(id => !EGG_SHAPES[id].season && Boolean(EGG_SHAPES[id].legend) === legend);
        // (Vejce věků chybí, dokud z něj hráč nemá oba tvory; dokud leží nevylíhnuté, další nepřijde)
        const had = new Set(Object.values(state.c).flatMap(c => (!c.hatched && isSuperEgg(c.eg) ? eggSps(c.eg.s) : [c.sp])));
        const missing = list.filter(id => !eggSps(id).every(sp => had.has(sp)));
        const pool = missing.length ? missing : list;
        return pool[hash(`${seed}|${key}|tvor`) % pool.length];
    };
    // Super vzácné vejce do skladu (i nad limit, nikdy nevychladne); shape = konkrétní vejce (sváteční), jinak superPick
    const addSuperEgg = (state, seed, eggId, today, now, shape = '') => {
        const s = shape || superPick(state, seed, eggId);
        return addCreature(state, eggId, newCreature({ s, c: 'kremova' }, today, 'sklad', now)) ? eggId : '';
    };
    // Jméno vejce: x = tvor (realistické vejce: „Přírodní běžné vejce“ či barva nátěru a vzácnost z re), nebo jen vzhled eg
    const eggName = (x) => {
        const eg = x && isObject(x.eg) ? x.eg : x;
        if (x && x.re && !isSuperEgg(eg)) return realName(x);
        return isSuperEgg(eg) ? EGG_SHAPES[eg.s].name : `${EGG_COLORS[eg.c] || EGG_COLORS.kremova} ${EGG_TIERS[EGG_SHAPES[eg.s] ? EGG_SHAPES[eg.s].tier : 'bezne'].toLowerCase()}`;
    };
    // Překvapení při líhnutí: z vzácného vejce s malou šancí super vzácný tvor, z běžného super vzácný nebo vzácný (sváteční ani legendární ne)
    const SURPRISE_SUPER = { vzacne: 0.003, bezne: 0.0005 };
    const SURPRISE_RARE = 0.003;
    const surpriseSuper = () => LIVE_SUPER.filter(id => !EGG_SHAPES[id].season && !EGG_SHAPES[id].legend).map(id => EGG_SHAPES[id].sp).filter(sp => READY_IDS.includes(sp));
    const speciesFor = (seed, id, tier = 'bezne') => {
        const roll = rand(seed, `${id}|prekvapeni`);
        const supers = surpriseSuper();
        if (supers.length && roll < (SURPRISE_SUPER[tier] || 0)) return supers[hash(`${seed}|${id}|prekvapeni|druh`) % supers.length];
        if (tier === 'bezne' && roll < SURPRISE_SUPER.bezne + SURPRISE_RARE) tier = 'vzacne';
        const pool = READY_IDS.filter(sp => SPECIES[sp].tier === tier);
        const list = pool.length ? pool : READY_IDS;
        return list[hash(`${seed}|${id}|druh`) % list.length];
    };
    // Sbírka vzorů na vejce (oddíl 195)
    const { ownsPattern, ownedPatterns, buyPattern, topicPatterns, chestPattern, givePattern, settlePatterns } = Vzory.create({ balance, clone, fail: (...args) => fail(...args), grant, has, isSuperEgg, patternOf: Nater.patternOf, rand, spend });
    // Realistická vejce (docs/sovicka/82-realisticka-vejce.md; nest-realvejce.js): vznik re, nátěr, přemalování, kukaččí vejce, atlas
    const {
        REAL_FROM, REAL_EGGS, REAL_IDS, REAL_GROUPS, REAL_SIZE, REAL_TEXTS, REPAINT_PRICE, EGG_PULL_LATE,
        realOk, realBase, realAttach, cleanReal, mergeReal, isNatural, eggLook, realSize, realFact, realOffers, realFree, realPending, realSeen, realPick, repaintPrice,
        repaintShapes, patternFree, realRepaint, realHatch, realLean, realIn, realAtlas, eggAtlas, realName
    } = RealVejce.create({ balance, clone, EGG_COLORS, EGG_SHAPES, EGG_TIERS, ensureSeed, fail: (...args) => fail(...args), has, hash, isObject, isCream: Nater.isCream, isSuperEgg, offTree: Domovy.offTree, crownSp: (sp) => DomovStavba.homesFor(sp).includes(DomovStavba.CROWN), ownsPattern, patternIds: Vzory.PATTERN_IDS, patternOf: Nater.patternOf, rand, READY_IDS, SPECIES, speciesFor, spend, tierFits, wasSuper });
    // Druh při líhnutí: vlastní druh vejce (pár, balíček, super vejce), u realistického vejce druh podle vzhledu nebo kukaččí vejce, jinak los
    const hatchSpecies = (state, id, c) => {
        // Vejce věků: podle toho, jestli dozrálo (nest-zrani.js). Druh v c.sp do vylíhnutí nerozhoduje
        if (eggAlt(c)) return { sp: bornSp(c), cuckoo: false };
        if (c.sp) return { sp: c.sp, cuckoo: false };
        if (isSuperEgg(c.eg)) return { sp: EGG_SHAPES[c.eg.s].sp, cuckoo: false };
        if (c.re) return realHatch(ensureSeed(state), id, c);
        return { sp: speciesFor(ensureSeed(state), id, eggTier(c)), cuckoo: false };
    };

    // --- Barvy tvorů (COLORS): váhy, ustálení v dospělosti, nádech dospívajícího, album ---
    // Barvy mají super vzácní tvorové a od 1. 12. 2026 i sovy (oddíl 27): sova jen Původní, své skutečné formy a Měsíční
    const isOwlSp = (sp) => OWL_IDS.includes(sp);
    const hasColors = (sp) => isSuperSp(sp) || isOwlSp(sp);
    const colorReady = (id, sp) => has(COLORS, id) && COLORS[id].ready !== false && (!COLORS[id].only || COLORS[id].only.includes(sp));
    const formsOf = (sp) => Object.keys(OWL_FORMS[sp] || {}).filter(id => id !== 'puvodni');
    // Druh s pohádkovými barvami: barvy super tvorů, Měsíční a vlastní vzor (only), pokud nějaký má (beruška)
    const colorsFor = (sp) => (SPECIES[sp] && SPECIES[sp].divine ? ['puvodni'] : isPaintSp(sp) ? COLOR_IDS.filter(id => COLORS[id].tier !== 'forma' && (!COLORS[id].owl || id === 'mesicni') && colorReady(id, sp))
        : isOwlSp(sp) ? ['puvodni', ...formsOf(sp), 'mesicni'] : hasColors(sp) ? COLOR_IDS.filter(id => !COLORS[id].owl && colorReady(id, sp)) : ['puvodni']);
    // Barva dospělého předem zvolená u vejce či mladého tvora (dárek a nabídka od Mudrlanta, oddíl 34b): přebije losování i pamlsky,
    // ukáže se ale až v dospělosti (album, karta a vzácnost karty ji do té doby neznají, nádech od mláděte k ní míří). '' = žádná
    // Bere i surový obsah dárku či nabídky (payload.c bez seznamů grown a boost), proto se fáze počítá z doplněné kopie
    // (skutečné vejce od Mudrlanta c.re.f má druh v re.s, protože c.sp by ho prozradilo)
    const presetCol = (c) => (c && c.col && has(COLORS, c.col) && hasColors(c.sp || (EGG_SHAPES[c.eg && c.eg.s] || {}).sp || (c.re && c.re.f ? c.re.s : ''))
        && !isAdult({ ...c, gn: Number(c.gn) || 0, grown: Array.isArray(c.grown) ? c.grown : [], boost: Array.isArray(c.boost) ? c.boost : [] }) ? c.col : '');
    // Karta v dospělosti předem zvolená u vejce či mladého tvora (blok 72, oddíl 53): styl karty, která v dospělosti padne místo losu
    // (c.dk). Platí jen, dokud karta dospělosti (los d či g) nepadla. Bere i surový obsah dárku či nabídky. '' = žádná
    // Barva zvolená předem, kterou vylíhnutý druh nemá (vzor druhého tvora z Vejce věků): místo ní jeho vlastní vzor
    const fitCol = (c) => {
        if (!c.col || !c.sp || colorsFor(c.sp).includes(c.col)) return;
        const own = COLOR_IDS.find(id => COLORS[id].tier === 'vzor' && (COLORS[id].only || []).includes(c.sp));
        if (own && COLORS[c.col] && COLORS[c.col].tier === 'vzor') c.col = own; else delete c.col;
    };
    const adultCardRoll = (kr) => Boolean(kr && Array.isArray(kr.r) && kr.r.some(roll => roll && (roll.k === 'd' || roll.k === 'g')));
    const presetCard = (c) => (c && typeof c === 'object' && Cards.isCardStyle(c.dk) && !adultCardRoll(c.kr) ? c.dk : '');
    // Póza té karty (schéma 120, oddíl 143, c.dp): { e, a, f, z, t } jako u karty, {} = obyčejná póza, null = žádná předem zvolená
    // (padne ze semínka jako ve hře). Křídla jen u druhu, který je má (vejce mohlo druh dostat až líhnutím).
    const presetPose = (c) => {
        const o = c && typeof c === 'object' && isObject(c.dp) && !adultCardRoll(c.kr) ? Cards.cleanPose(c.dp) : null;
        if (o && o.a === 'k' && c.sp && !hasWings(c.sp)) delete o.a;
        return o;
    };
    // Pamlsek, který barvu tvora opravdu postrčí: super tvorovi každý barevný, sově jen ten, který táhne k některé její formě
    const treatWorks = (itemId, sp) => {
        const item = ITEMS[itemId];
        if (!item || !item.tone || !hasColors(sp)) return false;
        if (SPECIES[sp] && SPECIES[sp].divine) return false;
        return !isOwlSp(sp) || isPaintSp(sp) || treatTargets(itemId, sp).length > 0;
    };
    // Barvy, ke kterým pamlsek tvora táhne: super tvor a pták s pohádkovými barvami podle tone, sova jen formy, které její druh má
    const treatTargets = (itemId, sp) => {
        const tones = Object.keys(ITEMS[itemId].tone);
        return isOwlSp(sp) && !isPaintSp(sp) ? tones.flatMap(tone => OWL_TONE[tone] || []).filter(id => has(OWL_FORMS[sp] || {}, id)) : tones.filter(id => colorsFor(sp).includes(id));
    };
    const treatsFor = (sp) => TREAT_IDS.filter(id => treatWorks(id, sp));
    // Co pamlsek udělá tvorovi (okno krmení, karta v Tržnici): barvu postrčí jen od mláděte po dospívajícího
    const treatNote = (c, itemId) => {
        const item = ITEMS[itemId];
        if (!c || !c.hatched || !hasColors(c.sp)) return 'Barevný pamlsek, téhle sově jen chutná.';
        if (!treatWorks(itemId, c.sp)) return isBirdSp(c.sp) ? `Tenhle ${SPECIES[c.sp].short.toLowerCase()} barevné formy nemá, pamlsek mu jen chutná.` : isOwlSp(c.sp) ? (formsOf(c.sp).length ? 'Barvu téhle sovy neovlivní, jen jí chutná.' : 'Tahle sova barevné formy nemá, pamlsek jí jen chutná.') : 'Barevný pamlsek, teď jen chutná.';
        if (!TREAT_PHASES.includes(phaseOf(c))) return phaseOf(c) < 2 ? 'Barvu ovlivní až mláděti. Teď jen chutná.' : 'Barva je ustálená, teď jen chutná.';
        // Barvu dospělého předem zvolil Mudrlant (oddíl 34b, presetCol): pamlsek ji nezmění
        if (presetCol(c)) return 'Barvu už vybral Mudrlant, teď jen chutná.';
        if (!isOwlSp(c.sp)) return item.note;
        if (isPaintSp(c.sp)) return `${item.note.replace(/\.$/, '')}, pohádková barva jen ve hře.`;
        return `Barevný pamlsek: sovu táhne k ${treatTargets(itemId, c.sp).map(id => COLORS[id].name.toLowerCase().replace(/á$/, 'é')).join(' a ')} formě.`;
    };
    // Fakt od Mudrlanta, když se pamlsek započítal: u sovy poctivě, že formu určují geny
    const treatFact = (itemId, sp) => (isPaintSp(sp) ? PAINT_TREAT_FACTS[sp] || PAINT_TREAT_FACT : isOwlSp(sp) ? OWL_TREAT_FACT : ITEMS[itemId] ? ITEMS[itemId].fact : '');
    // Klíč viděného faktu (nap, nest-napovedy.js): fakt v bublině jen poprvé pro každý druh věci, pak už jen v Zásobě. U sovy a
    // pohádkově barevného ptáka je fakt o druhu, ne o věci, proto klíč podle něj; miska s vodou podle druhu (waterOf)
    const factKey = (itemId, sp) => (itemId === 'voda' ? (has(SPECIES, sp) ? `fakt:voda-${sp}` : '') : isPaintSp(sp) ? `fakt:barva-${has(PAINT_TREAT_FACTS, sp) ? sp : 'ptak'}` : isOwlSp(sp) ? 'fakt:sova' : has(ITEMS, itemId) ? `fakt:${itemId}` : '');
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
        // Realistické vejce (oddíl 82): přírodní táhne k Původní, nátěr k barvě nátěru, pozdější nátěr či umytí polovinou síly
        const real = realLean(c, EGG_PULL);
        const lean = EGG_LEAN[real ? real.tone : eggTone(c.eg)] || 'puvodni';
        const pull = real ? real.pull : EGG_PULL;
        const natural = isPaintSp(c.sp) && rankOf(c) !== 'super' ? PAINT_NATURAL : 0;
        return COMMON_COLORS.map(id => [id, 1 + (id === 'puvodni' ? natural : 0) + (id === lean ? pull : 0) + (days[id] ? TREAT_PULL * days[id] / (days[id] + TREAT_HALF) : 0)]);
    };
    // K jaké barvě se tvor kloní (nejvyšší váha; při shodě dřív v COLORS, původní první)
    const leanOf = (c) => colorWeights(c).reduce((best, item) => (item[1] > best[1] + 1e-9 ? item : best))[0];
    // Šance na vzácnou a třpytivou barvu v běžném losu (pamlsky je jen mírně zvednou)
    const colorChances = (c) => {
        if (isOwlSp(c.sp) && !isPaintSp(c.sp)) return { trpytiva: OWL_MOON, vzacne: 0 };
        const n = Object.keys(c.tr || {}).length;
        const base = isPaintSp(c.sp) && rankOf(c) !== 'super' ? PAINT_CHANCE : COLOR_CHANCE;
        return { trpytiva: base.trpytiva + Math.min(TREAT_SHINY, n * 0.001), vzacne: base.vzacne + Math.min(TREAT_RARE, n * 0.004) };
    };
    // Pamlsky, které můžou barvu určit (TREAT_SURE): [{ item, p }] od nejčastějšího. Dny růstu od mláděte se berou z c.grown (den, kdy
    // tvor rostl jako mládě až dospívající), dny s pamlskem z c.tr. Tvor od jiného hráče má starší růst jen v c.gn, ten se nepočítá.
    const treatShares = (c) => {
        const tr = Object.entries(c.tr || {}).filter(([, item]) => treatWorks(item, c.sp));
        if (!tr.length) return [];
        const grown = Array.isArray(c.grown) ? c.grown : [];
        const boost = Array.isArray(c.boost) ? c.boost : [];
        const from = growOf(c.sp)[TREAT_PHASES[0]];
        const base = Number(c.gn) || 0;
        const days = new Set(Object.keys(c.tr));
        for (const day of grown) if (base + grown.filter(d => d < day).length + boost.filter(d => d < day).length >= from) days.add(day);
        const count = {};
        for (const [, item] of tr) count[item] = (count[item] || 0) + 1;
        const all = Math.max(TREAT_DAYS, days.size);
        return Object.entries(count).map(([item, n]) => ({ item, p: TREAT_SURE * Math.min(1, n / all / TREAT_FULL) ** 2 })).sort((a, b) => b.p - a.p || (a.item < b.item ? -1 : 1));
    };
    // Barva, kterou určil pamlsek ('' = rozhodne běžný los); pamlsek se dvěma barvami (Borůvková) dá jednu z nich
    const treatColor = (seed, id, c) => {
        let r = rand(seed, `${id}|barva|pamlsek`);
        for (const { item, p } of treatShares(c)) {
            const list = treatTargets(item, c.sp);
            if (r < p) return list[Math.floor(rand(seed, `${id}|barva|pamlsek|ktera`) * list.length)];
            r -= p;
        }
        return '';
    };
    // Ustálená barva ze semínka hráče a tvora (stejná na všech zařízeních): podle poctivého krmení jedním pamlskem (i u mláděte z páru),
    // jinak běžný los
    const rollColor = (seed, id, c) => (hasColors(c.sp) && !isDivineSp(c.sp) && treatColor(seed, id, c)) || drawColor(seed, id, c);
    // Běžný los: po rodičích, třpytivá (a hotové vzory druhu), vzácná, nebo běžná podle vah
    const drawColor = (seed, id, c) => {
        if (!hasColors(c.sp) || isDivineSp(c.sp)) return 'puvodni';
        // Oddíl 37: mládě z páru dostane většinou barvu po jednom z rodičů (parColor, '' = běžné losování)
        const kin = parColor(seed, id, c);
        if (kin) return kin;
        const chance = colorChances(c);
        const r = rand(seed, `${id}|barva`);
        // Sova: Měsíční, jinak forma podle vah (skutečná četnost a pamlsky)
        if (isOwlSp(c.sp) && !isPaintSp(c.sp)) return r < chance.trpytiva ? 'mesicni' : pickWeighted(colorWeights(c), rand(seed, `${id}|barva|forma`));
        const ready = colorsFor(c.sp);
        const pick = (list, key) => list[Math.floor(rand(seed, `${id}|barva|${key}`) * list.length)];
        const shiny = ready.filter(col => COLORS[col].tier === 'trpytiva' || COLORS[col].tier === 'vzor');
        const rare = ready.filter(col => COLORS[col].tier === 'vzacne');
        if (r < chance.trpytiva && shiny.length) {
            // Víc vzorů druhu (Lochneska, jednorožec) se dělí o stejnou šanci, jakou má jediný vzor ostatních
            const vzory = shiny.filter(col => COLORS[col].tier === 'vzor');
            if (vzory.length < 2) return pick(shiny, 'trpyt');
            return rand(seed, `${id}|barva|trpyt`) < 0.5 ? pick(shiny.filter(col => !vzory.includes(col)), 'trpyt-zlata') : pick(vzory, 'trpyt-vzor');
        }
        if (r < chance.trpytiva + chance.vzacne && rare.length) return pick(rare, 'vzacna');
        return pickWeighted(colorWeights(c), rand(seed, `${id}|barva|bezna`));
    };
    // Oddíl 26: osud barvy rostoucího tvora (od mláděte po dospívajícího) = barva, kterou by dostal, kdyby dospěl teď (rollColor ze
    // semínka a id; pamlsky ho můžou ještě změnit). Počítá se při načtení a ustálení (noteFates) a pamatuje se jen v paměti (WeakMap
    // podle objektu tvora, neukládá se), takže lookOf a colorInfo stačí tvor sám. Tvor bez zapsaného osudu (jiná kopie stavu) se
    // chová jako dřív: nádech běžné barvy, ke které se kloní.
    const FATES = new WeakMap();
    // Předem zvolená barva dospělého (presetCol, oddíl 34b) je osud sama, i když noteFates ještě neproběhlo
    const fateOf = (c) => presetCol(c) || (c && typeof c === 'object' && FATES.has(c) ? FATES.get(c) : '');
    const noteFates = (state) => {
        if (!state || !isObject(state.c) || !state.seed) return state;
        for (const [id, c] of Object.entries(state.c)) if (c && c.hatched && hasColors(c.sp)) FATES.set(c, c.col || rollColor(state.seed, id, c));
        return state;
    };
    // Barva, jak tvor vypadá: dospělý ustálenou (dospělý bez ní původní); mladší od mláděte nádech (síla podle fáze dělají obrázky,
    // scripts/hnizdo-barvy.py): míří-li ke vzácné barvě, její jemný nádech, jinak běžná barva, ke které se kloní. Holátko původní.
    // phase = jiná fáze než teď (vzhled před proměnou, oddíl 26)
    // Běžná barva, ke které se kloní podle osudu: určil-li barvu hlavní pamlsek, ta jeho (Borůvková má dvě), jinak leanOf
    const leanLook = (c) => {
        const fate = fateOf(c);
        const [main] = fate ? treatShares(c) : [];
        return main && main.p > 0.3 && treatTargets(main.item, c.sp).includes(fate) ? fate : leanOf(c);
    };
    const colorOf = (c, phase = null) => {
        if (!c || !c.hatched || !hasColors(c.sp)) return 'puvodni';
        const p = phase === null ? phaseOf(c) : phase;
        if (p >= 5) return c.col || (phase === null ? 'puvodni' : fateOf(c) || leanOf(c));
        if (p < 2) return 'puvodni';
        const fate = fateOf(c);
        // Sova (oddíl 27): nádech formy, ke které míří (osud); k Měsíční jen zajiskření, bez zapsaného osudu původní
        if (isOwlSp(c.sp) && !isPaintSp(c.sp)) return fate && COLORS[fate].tier === 'forma' ? fate : 'puvodni';
        // Předem zvolená barva (presetCol): běžná a vzácná dají nádech rovnou k ní, třpytivá a vzor jen zajiskří; pamlsky nic nezmění
        const set = presetCol(c);
        if (set) return ['bezne', 'vzacne'].includes(COLORS[set].tier) ? set : 'puvodni';
        return fate && COLORS[fate] && COLORS[fate].tier === 'vzacne' ? fate : leanLook(c);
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
    // Co o barvě říct v info o tvorovi: { col, name, tier, text, lean } (text tajemně naznačí, kam to směřuje). Předem zvolenou barvu
    // (presetCol) neprozradí, jen řekne, že ji pamlsky nezmění
    const SET_TEXT = 'Barvu vybral Mudrlant, pamlsky ji nezmění.';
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
            else if (phase <= 1) text = presetCol(c) ? 'Barevnou formu vybral Mudrlant a prozradí ji až dospělost. Pamlsky ji nezmění.' : 'Barevnou formu prozradí až dospělost. Od mláděte ji skoro jistě určí stejný barevný pamlsek každý den.';
            else if (look !== 'puvodni') text = `${phase < 4 ? 'Už má jemný nádech' : 'Pomalu se barví'} ${COLORS[look].lean}. Forma se ustálí v dospělosti.`;
            else text = 'Zatím drží svou původní barvu. Forma se ustálí v dospělosti.';
            return { col: '', name: '', tier: '', text: text + omen, lean: look !== 'puvodni' ? look : '', fact: '' };
        }
        // Předem zvolená barva: nádech i text míří k ní (jako colorOf; vzácná a třpytivá dál tajemně)
        const set = presetCol(c);
        const lean = set ? (COLORS[set].tier === 'bezne' ? set : 'puvodni') : leanLook(c);
        const treats = Object.keys(c.tr || {}).length;
        // Oddíl 26: nádech je vidět už od mláděte; míří-li ke vzácné barvě, text jen naznačí zvláštní nádech, k třpytivé či vzoru
        // přidá větu „Něco se v něm chystá.“ (nic přesně neprozradí)
        const fate = fateOf(c);
        const rare = phase >= 2 && fate && COLORS[fate] && COLORS[fate].tier === 'vzacne';
        const omen = omenOf(c) ? ` Něco se v ${isMasc(c) ? 'něm' : 'ní'} chystá.` : '';
        let text;
        if (phase <= 1) text = set ? 'Barvu vybral Mudrlant a prozradí ji až dospělost. Pamlsky ji nezmění.' : 'Barvu prozradí až dospělost. Od mláděte ji skoro jistě určí stejný barevný pamlsek každý den.';
        else if (rare && set) text = `${phase < 4 ? 'Barva se teprve ukáže. Má zvláštní jemný nádech.' : 'Barví se do zvláštního odstínu.'} ${SET_TEXT}`;
        else if (rare) text = phase < 4 ? 'Barva se teprve ukáže. Má zvláštní jemný nádech, kdo ví, co z něj bude.' : 'Barví se do zvláštního odstínu. Ustálí se v dospělosti.';
        else if (set) text = `${lean === 'puvodni' ? (phase < 4 ? 'Barva se teprve ukáže.' : 'Zatím drží svou původní barvu.') : `${phase < 4 ? 'Už má jemný nádech' : 'Pomalu se barví'} ${COLORS[lean].lean}.`} ${SET_TEXT}`;
        else if (phase < 4) text = lean !== 'puvodni' ? `Barva se teprve ukáže. Už má jemný nádech, možná se zbarví ${COLORS[lean].lean}.` : 'Barva se teprve ukáže. Skoro jistě ji určí stejný barevný pamlsek každý den.';
        else text = lean === 'puvodni' ? 'Zatím drží svou původní barvu. Kdo ví, třeba se v dospělosti zatřpytí.' : `Pomalu se barví ${COLORS[lean].lean}. Ustálí se v dospělosti, vzácná barva ale může všechno změnit.`;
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
            // Barva až v dospělosti: předem zvolená barva vejce či mladého tvora (presetCol) se do alba nepočítá dřív
            else if (phaseOf(c) >= 5) put(`${c.sp}|${c.col || 'puvodni'}`, c.adult || c.hatched);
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
    // Oddíl 139: kdo u hráče dospěl. Tvor, který přišel už dospělý (dárek, výměna, Burza), má den dospění nejpozději v den příchodu
    // a nepočítá se. Tvorové ze zkoušky (dev-) také ne. Zpětně se doplní ze všech, kdo u hráče jsou nebo na ně má vzpomínku
    const raised = (state) => {
        const out = { ...(state.dch || {}) };
        for (const [id, c] of Object.entries(state.c)) {
            if (DEV_ID.test(id) || !c.sp || !c.hatched || !isDay(c.adult) || !isDay(c.got) || c.adult <= c.got) continue;
            if (!out[c.sp] || c.adult < out[c.sp]) out[c.sp] = c.adult;
        }
        return out;
    };
    const keepRaised = (state) => { const keys = raised(state); if (Object.keys(keys).length) state.dch = keys; };
    const { DIVINE_IDS, DIVINE_STARS, DIVINE_TEXTS, divineCard, divineGoals, divineNews, divineWaits, isDivine, isDivineEgg, isDivineSp, lightStars, settleDivine, starsOf } = Bozske.create({
        addCreature, AUTO_AT, EGG_SHAPES, eggPlace: (...args) => eggPlace(...args), grant, growOf, growth, has, isBugSp, isFeathered, isSuperSp, newCreature, raised, SPECIES, wasSuper
    });
    // Správná odpověď v kterékoli hře: hvězda dne na božských vejcích. Vrací { state, ids } (ids prázdné = beze změny)
    const divineStar = (input, today) => {
        if (!divineWaits(input, today)) return { state: input, ids: [] };
        const state = clone(input);
        return { ids: lightStars(state, today), state };
    };

    // Převod tvorů ze starší verze uložení. Volá ho settle a před sloučením i merge na starší stranu, může tedy proběhnout víckrát
    // (účet zůstával od listopadu ve verzi 1, viz merge). Proto se drží dne, kdy změna přišla, a co už tvor má, nechá být:
    // verze 4: barvy (30. 11. 2026): kdo dospěl dřív, zůstane, jak ho hráč zná (původní), kdo dospěl potom, dostane vylosovanou v settle
    // verze 8: formy sov (1. 12. 2026) stejně
    // verze 6: miska s vodou se nepočítá zpětně: tvor dostane den poslední dosavadní péče, den přechodu tak nikoho nepotrestá.
    //           Jen poprvé: převedený tvor už má i schopnosti z verze 6 (c.skd, ensureSkills)
    // verze 10: tvor, který dospěl po zavedení barev a má původní, i když mu losování dává jinou, dostane tu vylosovanou. Losování je
    // ze semínka vždy stejné, takže kdo má původní právem, tomu zůstane. Tvora od někoho jiného (c.dr) se oprava netýká.
    const COLORS_FROM = '2026-11-30';
    const FORMS_FROM = '2026-12-01';
    const adultBefore = (c, day) => (c.adult ? c.adult <= day : growth(c) >= growOf(c.sp)[5] && !c.grown.length && !c.boost.length);
    const upgradeCreatures = (state) => {
        if (state.v >= VERSION) return;
        for (const [id, c] of Object.entries(state.c)) {
            if (!c.hatched) continue;
            if (state.v < 4 && hasColors(c.sp) && !c.col && adultBefore(c, COLORS_FROM)) c.col = 'puvodni';
            if (state.v < 8 && isOwlSp(c.sp) && !c.col && adultBefore(c, FORMS_FROM)) c.col = 'puvodni';
            if (state.v < 6 && !c.skd) c.done.voda = maxDay(startOf(c), ...['hlad', 'cistota', 'nalada', 'odpocinek'].map(n => c.done[n]));
            if (state.v < 10 && state.seed && c.col === 'puvodni' && hasColors(c.sp) && c.adult > FORMS_FROM && !c.dr) c.col = drawColor(state.seed, id, { ...c, col: '' });
        }
    };

    // Vejce, které ve skladu nikdy nevychladne: super vzácné, z balíčku karet, přijaté od jiného hráče či Mudrlanta a od páru z lesa
    const storeKeeps = (c) => isSuperEgg(c.eg) || fromPack(c) || Boolean(c.dr) || keepsWarm(c);

    // Oprava z 24. 12. 2026 (oddíl 102): do té doby den vložení do hnízda přepsala synchronizace s účtem zpátky na den, kdy hráč vejce
    // dostal, takže vejce, které leželo ve skladu přes END_AFTER dní, zchladlo hned po vložení. Vejci v hnízdě bez vl (vložila ho starší
    // verze) se den vložení doplní z času posledního přesunu (at). Vejce zchladlé ve starší verzi (vzpomínka bez vl) se do COLD_FIX_UNTIL
    // vrátí do skladu: jestli zchladlo chybou, nebo po právu, se už nepozná. Co zchladne v nové verzi, vl má a vzpomínkou zůstane
    const COLD_FIX_UNTIL = '2027-01-15';
    const fixColdEgg = (c, id, today, now, events) => {
        if (c.hatched || c.vl) return;
        if (inHome(c)) {
            const moved = c.at > 1e12 && now >= c.at ? addDays(today, -Math.min(400, Math.floor((now - c.at) / 86400000))) : '';
            c.vl = maxDay(lastCare(c), moved);
        } else if (c.w === 'memory' && c.end === 'cooled' && today <= COLD_FIX_UNTIL) {
            c.w = 'sklad'; c.st = today; c.at = bump(c.at); c.end = ''; c.endDay = ''; c.endCare = '';
            events.push({ kind: 'egg-back', id });
        }
    };

    // --- Usazení stavu k dnešku: nemoci, dospělost, odlet, vychladlé vejce ve skladu ---
    // Vrací { state, events } (události ukáže nest-ui.js jako laskavé okno). Do hnízda se tu nikdy nic nepřidá.
    const settle = (input, today, now = Date.now()) => {
        const state = clone(input);
        const events = [];
        foldGrants(state, today);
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
        // Verze 4, 6 (voda), 8 a 10: převod tvorů ze starší verze (upgradeCreatures)
        upgradeCreatures(state);
        // Verze 5 (oddíl 22): nic se nepřepočítává, nová pole jsou nepovinná a potřeby navíc nikdy nic nezhorší
        // Verze 6 (oddíl 23): tvorové vylíhnutí dřív dostanou schopnosti dopočítané z historie (settleSkills, migrateSkills)
        const migrate = state.v < 6;
        if (state.v < VERSION) state.v = VERSION;
        // Oddíl 109: parťák a strážce mimo les, cizí luxusní karta a karty fází, které přeskočil až sloučený růst (dřív, než dospělost
        // dny péče uzavře)
        settleRoles(state, today);
        settleForeignLux(state);
        settlePhaseCards(state, today, events);
        // Jiskry za uplynulé dny péče se rozdělí dřív, než dospělost dny péče uzavře
        for (const [id, c] of Object.entries(state.c)) if (c.hatched) { ensureSkills(state, id, c, today, migrate); settleSparks(state, id, c, today); }
        // V zimě dá Mudrlant jednou šálu (nespotřebuje se), když je komu zima; pevný klíč, dvě zařízení ji nesečtou. Bez okna: šála
        // čeká v záložce Zahřát s popiskem „Dárek od Mudrlanta“
        if (isWinter(today) && Object.values(state.c).some(winterCold)) grant(state, 'zima|sala', today, { i: { sala: 1 } });
        // Oddíl 47 (nest-strazce.js): nové dovednosti, zápis dnů hlídání a hraní strážce s mládětem ještě před nemocemi; guardMap =
        // dny hlídání statečného strážce, guardSeen = co zařídil a kdy (zpráva nejvýš jednou denně)
        settleStrazce(state, today, events);
        const guardMap = guardDays(state, today);
        const guardSeen = new Map();
        for (const [id, c] of Object.entries(state.c)) {
            fixColdEgg(c, id, today, now, events);
            // Vylíhnutý tvor ve skladu vajec (sloučení zařízení do 24. 12. 2026, oddíl 104): dospělý do lesa, mladý do hnízda nebo k babičce
            if (c.hatched && c.w === 'sklad') { arrive(state, c, today); c.at = bump(c.at); }
            // Barva se ustálí, jakmile tvor dospěje (kdekoli, i po sloučení nebo ve vývojářském režimu); pak se už nemění
            // Sova, která dospěla dřív (má adult, i z jiného zařízení se starší verzí), si nechá svůj vzhled (oddíl 27)
            if (c.hatched && hasColors(c.sp) && !c.col && growth(c) >= growOf(c.sp)[5]) c.col = isOwlSp(c.sp) && c.adult ? 'puvodni' : rollColor(ensureSeed(state), id, c);
            if (storeOver(state, c, today)) {
                grant(state, `chlad|${id}`, today, { f: STORE_COOL_FEATHERS });
                delete state.c[id];
                state.x[id] = today;
                events.push({ kind: 'stored-cooled', id, feathers: STORE_COOL_FEATHERS });
                continue;
            }
            // Oddíl 51: vejce neonemocní; nemoc, kterou vejce dostalo dřív (i na jiném zařízení), se vyléčí sama
            if (!c.hatched) for (const ill of ILL_IDS) if (c.sick[ill] && c.sick[ill] > (c.cured[ill] || '')) c.cured[ill] = c.sick[ill];
            if (!inHome(c)) continue;
            // Při hlídání a u vejce, které se už líhne (čeká jen na hráče), se nic nezhorší
            if (inSit(state, today) || hatchReady(c)) continue;
            // Nemoc: 5 dnů bez potřeby (od péče nebo posledního vyléčení), jen u vylíhnutého tvora (oddíl 51)
            // (oddíl 47: hraní strážce splní Náladu, statečný strážce s Odvahou 5 oddálí nemoc o den, guardSick)
            const rest = sitRest(state, c, today);
            if (c.hatched) for (const need of needsOf(c)) {
                const kind = illFor(c, need);
                const from = maxDay(c.done[need], startOf(c), c.cured[kind], guardPlayDay(c, need), rest);
                const { day, plain } = guardSick(state, from, today, guardMap);
                if (day <= today && (c.sick[kind] || '') < day) { c.sick[kind] = day; events.push({ kind: 'sick', id, ill: kind }); }
                else if (plain <= today && (c.sick[kind] || '') < plain) noteGuard(guardSeen, 'nemoc', plain);
            }
            // Paraziti: mladý vylíhnutý tvor v hnízdě, které se PARASITE_AFTER dní neuklidilo (oddíl 47: statečný strážce je zažene
            // a dny, kdy hlídal, se počítají napůl, guardParasite)
            if (c.hatched && growth(c) < growOf(c.sp)[5]) {
                const { day, plain } = guardParasite(state, dirtFrom(c), today, guardMap);
                if (day <= today && (c.sick.paraziti || '') < day) { c.sick.paraziti = day; events.push({ kind: 'sick', id, ill: 'paraziti' }); }
                else if (plain <= today && (c.sick.paraziti || '') < plain) noteGuard(guardSeen, 'paraziti', plain);
                noteGuard(guardSeen, 'neporadek', guardMessDay(state, c, today, guardMap));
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
                c.w = 'sklad'; c.st = today; c.at = bump(c.at);
                events.push({ kind: 'super-stored', id });
                continue;
            }
            if (left >= END_AFTER) {
                c.w = 'memory'; c.at = bump(c.at); c.end = c.hatched ? 'flown' : 'cooled'; c.endCare = maxDay(lastCare(c), rest); c.endDay = addEff(state, c.endCare, END_AFTER);
                events.push({ kind: c.end, id });
                // Mudrlant dá nové běžné vejce do skladu (pevné id, ať ho dvě zařízení nedají dvakrát). Hnízdo zůstane prázdné, vejce do něj
                // vloží hráč. Plný sklad ho přijme i nad limit (limit brání jen nákupu a vzácnému vejci z her), nic se neztratí.
                const eggId = `${id}-n`.slice(-40);
                if (addCreature(state, eggId, newCreature(eggSpec(ensureSeed(state), eggId, 'bezne'), today, 'sklad', AUTO_AT))) events.push({ kind: 'new-egg', id: eggId, where: 'sklad' });
            }
        }
        // Vzácné vejce za sérii, které čekalo na místo ve skladu, a milníky za výhry v duelu (i ty, které dosáhlo až sloučení)
        settleStreak(state, today, events);
        settleDuel(state, today, events);
        rankConquest(state);
        // Oddíl 47: krátká zpráva, co strážce zařídil (nejvýš jednou denně)
        strazceNews(state, today, events, guardSeen);
        // Oddíl 41: rodné jméno v den dospění, přepnutí jména po zvykání (nest-jmeno.js)
        settleJmena(state, today, events);
        resolveNest(state, today);
        // Speciální tvor v hnízdě na stromě se přestěhuje do svého volného domova (nest-domovy.js, docs/sovicka/72-specialni-domovy.md)
        settleDomovy(state, today, events);
        keepAlbum(state);
        keepRaised(state);
        // Oddíl 180: božské vejce za splněný cíl
        settleDivine(state, today);
        // Oddíl 195: vzory z vajec, která hráč měl před sbírkou vzorů
        settlePatterns(state, today);
        settleSkills(state, today, events, migrate);
        // Oddíl 37: páry v lese, vejce od páru a adopce (po schopnostech: pohlaví bere sériové číslo, Pouto jiskry)
        settlePairs(state, today, events);
        settleCards(state, today);
        // Oddíl 26: kam barva rostoucího super tvora míří (nádech, nápověda); semínko se založí hned, ať se osud nemění
        if (Object.values(state.c).some(c => c.hatched && hasColors(c.sp) && !c.col)) ensureSeed(state);
        noteFates(state);
        // Oddíl 137: přání dne, až když je jasné, kdo je doma a zdravý
        settlePraniDne(state, today);
        // Oddíl 138: nálezy s dnem v budoucnosti (zařízení mělo hodiny napřed) nesmí zastavit další
        settleNalezy(state, today);
        return { state, events };
    };
    // Nejvýš jedna sovička v hnízdě a jeden tvor ve Vánočním krmítku či domově (po sloučení dvou zařízení): zůstane ten, kdo potřebuje péči a je
    // dál (dospělý ustoupí, nic nepotřebuje); vejce jde do skladu, mladý tvor čeká u babičky, dospělý do Sovího lesa. Kdo do místa
    // nepatří (v krmítku bydlí jen Vánoční tvor a ten jen tam), uhne stejně; běžná hra to nedovolí, jen poškozený či cizí stav.
    const moveAside = (c, today) => {
        c.at = bump(c.at);
        if (!c.hatched) { c.w = 'sklad'; c.st = today; } else if (isAdult(c)) { c.w = 'forest'; c.adult = c.adult || today; } else c.w = 'wait';
    };
    // Vejce ležící v domově či dvě na jednom místě se rozsadí po Tajemných hnízdech (nest-domovy.js seatEggs). Mládě, které o svůj domov
    // přišlo sloučením (na dvou zařízeních se do něj vylíhli dva), počká v Tajemném hnízdě, kde o něj hráč může dál pečovat.
    const resolveNest = (state, today) => {
        seatEggs(state);
        for (const place of HOMES) {
            const here = () => Object.keys(state.c).filter(id => state.c[id].w === place);
            // (do nepostaveného hnízda nikdo nepatří: poškozený stav, nebo starší zařízení bez stavby; kdo smí kde bydlet, nest-domovy.js
            // canStay: i speciální tvor v hnízdě na stromě a host v domově)
            for (const id of here()) if (!canStay(state.c[id], place) || !siteBuilt(state, place)) moveAside(state.c[id], today);
            const ids = here();
            if (ids.length <= 1) continue;
            const rank = (c) => (isAdult(c) ? -1 : growth(c));
            ids.sort((a, b) => rank(state.c[b]) - rank(state.c[a]) || (lastCare(state.c[b]) > lastCare(state.c[a]) ? 1 : lastCare(state.c[b]) < lastCare(state.c[a]) ? -1 : a < b ? -1 : 1));
            for (const id of ids.slice(1)) {
                const c = state.c[id];
                // Z hnízda ve větvích napřed do volného hnízda na stromě, vejce i mládě
                const free = place === DomovStavba.CROWN && !isAdult(c) ? freeHome(state, 'nest') || freeTajne(state, c)
                    : isDomov(place) && c.hatched && !isAdult(c) ? freeTajne(state, c) : '';
                if (free) { c.w = free; c.at = bump(c.at); } else moveAside(c, today);
            }
        }
    };

    // --- Péče ---
    // Den se počítá do růstu, když je seznam hotový, sovička je zdravá a nehlídá babička
    const settleDay = (state, id, today) => {
        const c = state.c[id];
        const list = checklist(state, c, today);
        if (!list.total || list.done < list.total || sickList(c).length || c.grown.includes(today)) return false;
        if (!c.hatched && growth(c) >= hatchAt(c)) return false;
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
        // (Náladu, kterou dnes splnil hravý strážce, může hráč splnit i sám jako obvykle: peříčka a Pouto o nic nepřijde; oddíl 47)
        if (c.done[need] === today) {
            if (!REPEAT_NEEDS.includes(need)) return fail(input, 'Na dnes už hotovo.');
            // Znovu ještě ten den (pohrát si, uspat): jen pro radost, předmět se nespotřebuje a nic se nepřičte (stav beze změny)
            if (itemId && (!ITEMS[itemId] || ITEMS[itemId].need !== need)) return fail(input, 'Tenhle předmět se sem nehodí.');
            if (itemId && !(balance(state).items[itemId] > 0)) return fail(input, 'Tenhle předmět nemáš.');
            // (do dne se hraní a uspání pro radost zapíše zvlášť: nest-ui.js zavolá note 'znovu' / 'spanek', stav péče se tu nemění.
            // Jen přání dne se splní i teď, když si hráč s tvorem předtím hrál s něčím jiným: oddíl 137)
            const prani = carePraniDne(state, today, id, itemId);
            return { state: prani ? state : input, ok: true, repeat: true, grew: false, events: [], prani };
        }
        if (itemId) {
            if (!ITEMS[itemId] || ITEMS[itemId].need !== need) return fail(input, 'Tenhle předmět se sem nehodí.');
            if (!fitsSpecies(itemId, c.sp)) return fail(input, onlyText(itemId, c.sp));
            if (!(balance(state).items[itemId] > 0)) return fail(input, 'Tenhle předmět nemáš.');
            useItem(state, itemId);
        } else if (!FREE_NEEDS.includes(need)) return fail(input, need === 'teplo' ? 'Vejce zahřeje pletená dečka.' : need === 'odpocinek' ? 'Na uspání potřebuješ věc na spaní, třeba lampičku.' : 'Potřebuješ předmět.');
        // Oddíl 137: přání dne se určí ještě před první péčí dne
        settlePraniDne(state, today);
        // Den péče (oddíl 23): první péče dne se počítá do Pouta
        const firstCare = !Object.entries(c.done).some(([n, day]) => has(NEEDS, n) && day === today);
        c.done[need] = today;
        // Oddíl 135: jídlo a hračka tvora učí (taught = { t } nebo { s }, null = nic)
        const taught = noteVychova(c, need, itemId, today);
        // Barevný pamlsek: den se počítá do barvy jen super vzácnému tvorovi od mláděte po dospívajícího, nejvýš jeden za den
        const treat = Boolean(itemId && treatWorks(itemId, c.sp) && TREAT_PHASES.includes(phaseOf(c)) && !(c.tr && c.tr[today]));
        if (treat) c.tr = { ...(c.tr || {}), [today]: itemId };
        // Oblíbená věc druhu (FAVS, oddíl 22): peříčko navíc a radost; poprvé se objeví (c.fv), pak ji karta ukáže se srdíčkem
        // (druhé oblíbené jídlo má v c.fv vlastní klíč hlad2, oddíl 138; krmí se jednou denně, takže i peříčko navíc je nejvýš jedno)
        const favKey = itemId ? favKeyOf(c.sp, need, itemId) : '';
        const fav = Boolean(favKey);
        const found = fav && !(c.fv && c.fv[favKey]);
        if (found) c.fv = { ...(c.fv || {}), [favKey]: today };
        grant(state, `p|${id}|${today}|${need}`, today, { f: 1 + (itemId ? 1 + (ITEMS[itemId].bonus || 0) : 0) + (fav ? FAV_BONUS : 0) });
        if (firstCare) addCare(c, today, ACT_POINTS.pece[1]);
        if (fav && need === 'hlad') addCare(c, today, ACT_POINTS.jidlo[1]);
        if (fav && need === 'nalada') addAct(state, today, 'h', ACT_POINTS.hracka[1]);
        const grew = settleDay(state, id, today);
        // Celý dnešní seznam hotový: jednou denně kus materiálu na stavbu (oddíl 25)
        const list = checklist(state, c, today);
        // (a kus na domov, který se staví pro ptáka ze země, oddíl 164)
        const mats = list.total && list.done === list.total ? joinCounts(careMats(state, today), homeDrop(state, today, 'pece')) : null;
        const prani = carePraniDne(state, today, id, itemId);
        // Oddíl 138: za den péče může některý tvor doma přinést nález do vitríny (nalez = { id, c, done } nebo null)
        const nalez = noteNalezy(state, today, id);
        const after = settle(state, today, now);
        return { state: after.state, ok: true, grew, events: after.events, treat, fav, found, mats, taught, prani, nalez };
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
        addCare(c, today, ACT_POINTS.lek[1]);
        settleDay(state, id, today);
        return { state: settle(state, today, now).state, ok: true, cured: targets.map(ill => ill.id) };
    };
    const boost = (input, today, itemId, now = Date.now(), place = 'nest') => {
        const state = clone(input);
        const id = homeId(state, place);
        const c = id ? state.c[id] : null;
        const item = ITEMS[itemId];
        if (!c || !item || !item.boost) return fail(input, 'Tohle není posilovač.');
        if (!c.hatched && isDivineEgg(c.eg)) return fail(input, Bozske.TEXTS.warm);
        if (item.boost === 'egg' ? c.hatched || hatchReady(c) : !c.hatched || phaseOf(c) >= 5) return fail(input, item.boost === 'egg' ? 'Teplý kámen pomůže jen vejci.' : isCreatureSp(c.sp) ? 'Tohle pomůže jen vylíhnutému mláděti.' : 'Tohle pomůže jen vylíhnuté sovičce.');
        if (c.boost.includes(today)) return fail(input, !c.hatched ? 'Dnes už vejce jeden posilovač dostalo.' : isMasc(c) ? 'Dnes už dostal jeden posilovač.' : 'Dnes už dostala jeden posilovač.');
        if (sickList(c).length) return fail(input, !c.hatched || isMasc(c) ? 'Nejdřív ho vyléč.' : 'Nejdřív ji vyléč.');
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
        const born = hatchSpecies(state, id, c);
        c.sp = born.sp;
        if (eggAlt(c)) fitCol(c);
        // Kukaččí vejce (oddíl 82): z realistického vejce se vylíhl vzácnější tvor, než ukazoval vzhled
        if (born.cuckoo) c.re = { ...c.re, u: 1 };
        c.name = cleanName(name) || nameFor(c.sp, id);
        c.nameAt = bump(c.nameAt, now);
        // Líhnutí má vlastní animaci: holátko hráč právě vidí (oddíl 26)
        c.ps = 1;
        // Holátko začíná s potřebami ze včerejška (dnes čeká celý seznam, nic není nízko)
        for (const need of OWL_NEEDS) c.done[need] = addDays(today, -1);
        // K vylíhnutí Mudrlant přidá lampičku a polštářek na první uspání (pevný klíč podle tvora, dvě zařízení je nesečtou)
        const gift = grant(state, `spanek|${id}`, today, { i: SLEEP_START });
        // Schopnosti (oddíl 23): 4 vlastnosti po pírku, jiskry ode dneška, znamení dne vylíhnutí a sériové číslo
        ensureSkills(state, id, c, today, false);
        // Teprve teď se ukáže domov: mládě, které patří do domova (speciální tvor, host), se hned přestěhuje, je-li volný; moved = kam šlo,
        // left = dospělý, který mu ustoupil do lesa, wait = obsazený domov, na který čeká, fresh = domov, který hráč ještě neměl
        const home = hatchHome(state, id, today, now);
        return { state, ok: true, id, sleep: Boolean(gift), sign: signOf(c), moved: home.place, left: home.left, wait: home.wait, fresh: home.fresh, cuckoo: born.cuckoo };
    };
    // Přejmenování (rename, cancelRename) je v nest-jmeno.js: mládě hned, dospělý si 14 dní zvyká (oddíl 41)
    const pet = (input, id, today) => {
        const state = clone(input);
        const c = state.c[id];
        if (!c || !c.hatched) return fail(input, '');
        // První pomazlení dne se počítá do Pouta (oddíl 23)
        if (c.pet !== today) addCare(c, today, ACT_POINTS.mazleni[1]);
        const prani = petPraniDne(state, today, id);
        c.pet = today;
        // Oddíl 138: dospělý doma nic nepotřebuje, a tak se jako péče do vitríny nálezů počítá jeho mazlení
        const nalez = inHome(c) && isAdult(c) ? noteNalezy(state, today, id) : null;
        return { state, ok: true, prani, nalez };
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
        tucnak: ['Trú-trú!', 'Klouzačka!', 'Brr, zima!', 'Ťap-ťap!'],
        robot: ['Píp-píp!', 'Bzzz!', 'Píp-bup!', 'Cvak-cvak!'],
        raptor: ['Rrrr!', 'Rawr!', 'Ťap-ťap!', 'Skríí!'],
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
        // Oddíl 61: sýkora zvoní „ci-ci-be“, kos čuká, vrabec čiliká, čáp klape zobákem, vlaštovka švitoří, kachna kváká
        sykora: ['Ci-ci-be!', 'Cink-cink!', 'Pink!', 'Ci-ci-bé!'],
        kos: ['Čuk-čuk!', 'Tiks!', 'Fidli-fí!', 'Žížalka!'],
        vrabec: ['Čim-čim!', 'Čiv!', 'Šilp!', 'Čiv-čiv!'],
        cap: ['Klap-klap!', 'Klapity-klap!', 'Na komín!', 'Žabka!'],
        vlastovka: ['Vit-vit!', 'Švitořím!', 'Fííí!', 'Cvrlik!'],
        kachna: ['Kvák!', 'Kvák-kvák!', 'Čvachty!', 'Šplouch!'],
        // Oddíl 92: červenka tiká, stehlík švitoří „stiglic“, sojka skřehotá a napodobuje, straka čaká, strakapoud bubnuje, hřivnáč vrká
        cervenka: ['Tik-tik!', 'Tsí!', 'Cik-cik-cik!', 'Tady bydlím!'],
        stehlik: ['Stiglic!', 'Tiklit!', 'Ci-vit!', 'Bodlák!'],
        sojka: ['Krééé!', 'Skrék!', 'Mňau!', 'Kde mám žalud?'],
        straka: ['Čak-čak-čak!', 'Šk-šk-šk!', 'Čirik!', 'Co se to blýská?'],
        strakapoud: ['Kik!', 'Ťuk-ťuk-ťuk!', 'Trrr!', 'Pod kůrou!'],
        holub: ['Vrkú!', 'Vrkú-vrkú!', 'Plesk!', 'Zrníčko!'],
        brhlik: ['Tvít-tvít!', 'Tuit!', 'Vi-vi-vi!', 'Hlavou dolů!'],
        postolka: ['Kli-kli-kli!', 'Kí-kí!', 'Ví!', 'Mám tě, myško!'],
        havran: ['Krá-krá!', 'Krák!', 'Na pole!', 'Kde je ořech?'],
        krkavec: ['Krók!', 'Krá-krá!', 'Nad skály!', 'Všechno vidím!'],
        alkoun: ['Árr-árr!', 'Šup do hlubin!', 'Rybka čeká!', 'Na útes!'],
        tlustozoby: ['Orr-orr!', 'Voda je akorát!', 'Skočím první!', 'Na římsu!'],
        kvesal: ['Kíu, kíu!', 'Pozor na ocas!', 'Nad mraky!', 'Avokádko!'],
        mandelik: ['Rak-rak-rak!', 'Kááá!', 'Koukej, salto!', 'Výš na větev!'],
        mandarinka: ['Víb-víb!', 'Čvacht!', 'Plachty nahoru!', 'Všechno ladí!'],
        drozd: ['Čír-líp!', 'Čír-li!', 'Jaro je tu!', 'Kde je žížalka?'],
        cetie: ['Čit! Či-či-čit!', 'Kví-kví!', 'Jsem v rákosí!', 'Slyšíš mě?'],
        emu: ['Bum-bum!', 'Dup-dup!', 'Závodíme!', 'Běžíme!'],
        tinama: ['Fíí-tú!', 'Tí-tí!', 'Do pralesa!', 'Šeptám si!'],
        sokol: ['Kjak-kjak!', 'Kí-kjak!', 'Jak blesk!', 'Vysoko v nebi!'],
        kulik: ['Tlý-í!', 'Plí-í!', 'Zlatá pírka!', 'Vítr ze severu!'],
        vlhovec: ['Konk-la-ríí!', 'Čak-čak!', 'Můj rákos!', 'Červená pírka!'],
        dudek: ['Pu-pu-pú!', 'Ú-pu-pú!', 'Chocholka!', 'Na louku!'],
        vlha: ['Prürr-prürr!', 'Krrü!', 'Za sluncem!', 'Duhová pírka!'],
        modrinka: ['Cí-cí-cirr!', 'Tsi-tsi-tü!', 'Hlavou dolů!', 'Modrá čepička!'],
        penkava: ['Pink-pink!', 'Či-či-čarara!', 'Už je jaro!', 'Bílý proužek!'],
        parukarka: ['Cirr-r-r!', 'Zí-bí-bí!', 'Do smrčí!', 'Moje chocholka!'],
        mlynarik: ['Sí-sí-sí!', 'Cirr-cirr!', 'Dlouhý ocásek!', 'Hejno za mnou!'],
        zvonek: ['Cvr-cvr!', 'Zvoní jaro!', 'Džüüü!', 'Slunečnice!'],
        cizek: ['Číž-číž!', 'Tli-tli!', 'Na olši!', 'Vysoko ve smrku!'],
        dlask: ['Cik-cik!', 'Křupnu pecku!', 'Silný zobák!', 'Kde je třešeň?'],
        krivka: ['Gip-gip!', 'Voní šišky!', 'Hnízdím v zimě!', 'Smrkový les!'],
        brkoslav: ['Sirrr!', 'Jeřabiny!', 'Zimní host!', 'Chocholka!'],
        kralicek: ['Sí-sí-sí!', 'Zlatá korunka!', 'Na smrku!', 'Vážím pět gramů!'],
        kane: ['Pí-jáá!', 'Kroužím vysoko!', 'Vidím hraboše!', 'Vítr mě nese!'],
        orel: ['Kjá-kjá!', 'Mám bílý ocas!', 'Uloveno, rybka!', 'Letím nad vodou!'],
        leguan: ['Hřeju se!', 'Dám si lístek!', 'Vylezu nahoru!', 'Jsem z pralesa!'],
        rosnicka: ['Kvak!', 'Bude pršet!', 'Šplhám na list!', 'Zelený kabátek!'],
        zluva: ['Dylióliju!', 'Letím z Afriky!', 'Zlaté peří!', 'Mám ráda třešně!'],
        spacek: ['Šéér!', 'Letíme v hejnu!', 'Dám si třešně!', 'Umím i kosa!'],
        strizlik: ['Tek-tek!', 'Zpívám nahlas!', 'Ocásek nahoru!', 'Mizím v křoví!'],
        papuchalk: ['Ááá-rr!', 'Šup do vln!', 'Rybička!', 'Brum!'],
        kivi: ['Kii-vii!', 'Šňup-šňup!', 'Křup!', 'Písk!'],
        pav: ['Le-ón!', 'Krásný ocas!', 'Víí-á!', 'Koukej, vějíř!'],
        kolibrik: ['Bzzz!', 'Cip-cip!', 'Šup ke květu!', 'Frr-frr!'],
        husa: ['Gá-gá!', 'Ke-ke!', 'Kde je tráva?', 'Kejhy-kejhy!'],
        labut: ['Sss!', 'Klidná voda!', 'Bílé peří!', 'Vlnka!'],
        pelikan: ['Klap-klap!', 'Do vaku!', 'Šplouch!', 'Hrrk!'],
        kakadu: ['Ká-ká!', 'Chocholka!', 'Ahoj!', 'Kríí!'],
        ara: ['Ráá-á!', 'Krásný den!', 'Ahoj!', 'Krrr!'],
        noh: ['Krííí!', 'Šup do mraků!', 'Fíí-ú!', 'Mávnu a letím!'],
        hipogryf: ['Íhahá!', 'Klap-klap!', 'Krííí!', 'Cval do oblak!'],
        // Krtník (Červená tráva): ve vodě udělá plop a je citlivý na přesný čas
        krtnik: ['Plop!', 'Tik-tak!', 'Přesně na čas!', 'Vrt-vrt!'],
        // Vzácný chameleon pardálí (oddíl 56): tiché zvuky a proměny
        chameleon: ['Pst!', 'Šup-šup!', 'Mmm, pohoda!', 'Hops!'],
        // Vzácná ještěrka obecná (oddíl 57)
        jesterka: ['Šust-šust!', 'Na sluníčko!', 'Pst!', 'Šup do trávy!'],
        // Vzácná užovka stromová a varan krajkový (22. 12. 2026)
        uzovka: ['Sss!', 'Šup na strom!', 'Pst!', 'Šust-šust!'],
        varan: ['Ssss!', 'Škráb-škráb!', 'Šup nahoru!', 'Mlsk!'],
        gekon: ['Mrk, mrk!', 'Cup-cup!', 'Za cvrčkem!', 'Hezky teplo!'],
        agama: ['Na sluníčko!', 'Mávám ti!', 'Křup!', 'Ten kámen hřeje!'],
        kareta: ['Šplouch!', 'Do vln!', 'Klidná plavba!', 'Na pláž!'],
        // Super vzácná beruška / slunéčko sedmitečné (oddíl 59)
        beruska: ['Bzzz!', 'Ťap-ťap!', 'Na lístek!', 'Šimr-šimr!'],
        // Legendární Nága (oddíl 60)
        naga: ['Sss-cink!', 'Hlídám poklad!', 'Šust-šust!', 'K prameni!'],
        // 4 noví legendární tvorové (20. 12. 2026)
        salamandra: ['Prsk, jiskra!', 'Teplý kámen!', 'Ššš!', 'Žhavé uhlíky!'],
        kokatrice: ['Kykyry-sss!', 'Zlatý hřeben!', 'Šust!', 'Na stráži!'],
        wyverna: ['Rrr-hů!', 'K oblakům!', 'Šup k nebi!', 'Křídla vzhůru!'],
        amfisbaena: ['Sss-ss!', 'Dvě hlavy!', 'Tam i zpátky!', 'Ahoj, ahoj!'],
        garuda: ['Kííí-á!', 'K slunci!', 'Vzhůru!', 'Mám čas!'],
        aruna: ['Tjú-lí!', 'Už svítá!', 'Dobré ráno!', 'Na obláček!'],
        cikavac: ['Cik-cik!', 'Med!', 'Mňam!', 'Šup do úlu!'],
        lochneska: ['Blub!', 'Žbluňk!', 'Skok do vody!', 'Kdo mě fotí?'],
        jednorozec: ['Íhaha!', 'Cink!', 'Na paseku!', 'Zářím!'],
        vazka: ['Bzzz!', 'Nad rákosem!', 'Vzhůru!', 'Nechytíš mě!'],
        svetluska: ['Blik-blik!', 'Svítím ti!', 'Tichá noc!', 'Zhasni, svítím!'],
        tarantule: ['Ťap-ťap!', 'Soukám vlákno!', 'Pst!', 'Osm nožek!'],
        rohac: ['Bzz-cvak!', 'Silné rohy!', 'Na dub!', 'Šust-šust!'],
        snek: ['Pomalu!', 'Mokrá tráva!', 'Kuk z ulity!', 'Šup-šup!'],
        rumenice: ['Ťap-ťap!', 'Na sluníčko!', 'K lipě!', 'Tady je teplo!'],
        tesarik: ['Cvak-cvak!', 'Dlouhá tykadla!', 'Na buk!', 'Pst!'],
        golias: ['Brum!', 'Mám sílu!', 'Šup na strom!', 'Uhni, jdu!'],
        chobotnice: ['Šplouch!', 'Osm ramen!', 'Kuk z útesu!', 'Měním barvu!'],
        // Super vzácná ježura (22. 12. 2026): funí, hrabe a svine se
        jezura: ['Fuň-fuň!', 'Hrab-hrab!', 'Mlask!', 'Kulička!'],
        // Mořský koník, mlok, 5 žab a Yatagarasu (27. 12. 2026)
        konik: ['Blub!', 'Cvak-cvak!', 'Do chaluh!', 'Šplouch!'],
        mlok: ['Šust-šust!', 'Po dešti!', 'Kap-kap!', 'K potůčku!'],
        strasna: ['Píp-trrr!', 'Hop-hop!', 'Na lístek!', 'Zářím!'],
        dvoubarva: ['Cvrk-cvrk!', 'Hop!', 'Pod list!', 'Do pralesa!'],
        barvirska: ['Krr-krr!', 'Hop-hop!', 'K tůňce!', 'Jsem do modra!'],
        trojbarva: ['Tví-tví!', 'Píp-píp!', 'Hop!', 'Do rosy!'],
        rohatka: ['Kvák-brum!', 'Jsem v listí!', 'Hops!', 'Pst!'],
        yatagarasu: ['Krók-kó!', 'Ke slunci!', 'Mám tři nohy!', 'Letím napřed!'],
        hydra: ['Sss-sss-sss!', 'Žbluňk!', 'Která hlava?', 'Víc hlav víc ví!'],
        bazilisek: ['Sss!', 'Cink!', 'Korunku vzhůru!', 'Na hradby!'],
        ohnivak: ['Fíu-fí!', 'Zlaté jablko!', 'Zářím!', 'Frrr!'],
        cinskydrak: ['Hrrr!', 'Nad vodopád!', 'Prší!', 'Plavu vzduchem!'],
        bennu: ['Krá-ák!', 'Vychází slunce!', 'Do oázy!', 'Klap-klap!'],
        dodo: ['Du-dó!', 'Ťap-ťap!', 'Dodo!', 'Spadlo ovoce!'],
        origami: ['Šust!', 'Cvrk!', 'Přelož mě!', 'Šustí mi křídla!'],
        pchanku: ['Hou!', 'Držím nebe!', 'Buch!', 'Ještě výš!'],
        kejhal: ['Kejhák!', 'Ga-gá!', 'Svítá!', 'Kejhy!'],
        cheprer: ['Bzum!', 'Kutálím!', 'Slunce, jedeme!', 'Cvrk!'],
        motyl: ['Frr!', 'Třpytím se!', 'Letím k ohni!', 'Pozor, hrana!'],
        // Pravěcí tvorové a tvorové pod vodou (oddíl 150)
        triceratops: ['Dup-dup!', 'Frrk!', 'Mám tři rohy!', 'Jé, kapradí!'],
        stegosaurus: ['Dup!', 'Švih ocasem!', 'Chroup-chroup!', 'Na sluníčko!'],
        brachiosaurus: ['Dun-dun!', 'Vidím až za les!', 'Mňam, listí!', 'Hlavu vzhůru!'],
        archaeopteryx: ['Krrá!', 'Šup na větev!', 'Plachtím!', 'Škráb-škráb!'],
        koi: ['Blub!', 'Blub-blub!', 'Žbluňk!', 'Máš drobečky?'],
        krevetka: ['Cvrnk!', 'Šup za kámen!', 'Mňam, řasy!', 'Bublinka!']
    };
    const petCall = (sp, rnd = Math.random) => {
        // sp může být i vzhled s barvou (druh~barva): barevný kapr nesmí houkat (hráč 30. 12. 2026)
        const kind = String(sp || '').split('~')[0];
        const list = PET_CALLS[isCreatureSp(kind) ? kind : 'sova'] || PET_CALLS.sova;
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
            if (id === 'rozespala') return rnd() < 0.5 ? 'Mhm.' : 'Chrr.';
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
    // game: kviz (Kvíz dne → denní balíček), dnes (Dnešní otázky, od 3 témat), retezovka, tajemna, razeni, skladacka, vahy (Váhy),
    // hadej-co a hadej-kde (Hádej, co jsem a Hádej, kde jsem), trenink (každá 5. odpověď
    // nebo dohraný režim, nejvýš 3× denně). ctx: { today, count (dnes: témat), seed (hráč; jinak semínko hnízda) }
    // (váhy věcí za hry jsou v nest-predmety.js: oddíl 138)
    const { GAME_ITEMS } = Predmety;
    const GAMES = ['kviz', 'dnes', 'retezovka', 'tajemna', 'razeni', 'skladacka', 'vahy', 'hadej-co', 'hadej-kde', 'trenink', 'vyzva', 'vikend'];
    // Víkendový kvíz (weekend-quiz.js): jednou za víkend balíček (peříčka, běžná věc, větvičky a kus materiálu); bez chyby jistě lepší věc,
    // jinak s šancí VIKEND_BETTER (mimo denní strop lepších věcí)
    const VIKEND_FEATHERS = 5;
    const VIKEND_BETTER = 0.15;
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
    // Lepší věc do balíčku content (z BETTER_POOL): vzácné vejce do skladu (s šancí SUPER_FROM_RARE super vzácné, to sklad přijme vždy),
    // při plném skladu místo něj 40 peříček
    const addBetter = (state, seed, key, today, content, now) => {
        content.b = 1;
        const better = pickWeighted(BETTER_POOL, rand(seed, `${key}|co`));
        if (better === 'vejce') {
            const eggId = `g-${hash(`${seed}|${key}`).toString(36)}`;
            if (rand(seed, `${key}|super`) < SUPER_FROM_RARE && addSuperEgg(state, seed, eggId, today, now)) { content.e = eggId; superHome(state, eggId, today, now, content); }
            else if (stored(state).length < STORE_MAX && addCreature(state, eggId, newCreature(eggSpec(seed, eggId, 'vzacne'), today, 'sklad', now))) content.e = eggId;
            else content.f = (content.f || 0) + 40;
        } else {
            content.i = content.i || {};
            content.i[better] = (content.i[better] || 0) + 1;
        }
    };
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
            const out = withDrop(grant(state, key, today, content), homeDrop(state, today, 'hra', key));
            return { state, grant: out ? { key, game, ...out } : null, eggs: [] };
        }
        if (game === 'vikend') {
            if (!isDay(ctx.friday)) return { state: input, grant: null };
            key = `vikend|${ctx.friday}`;
            if (has(state.g, key)) return { state: input, grant: null };
            const content = { i: {}, f: VIKEND_FEATHERS };
            content.i[pickWeighted(GAME_ITEMS.basic, rand(seed, `${key}|1`))] = 1;
            addMats(state, content, today, ['vetvicky', matPick(seed, key, 'hra')]);
            if (ctx.perfect === true || rand(seed, `${key}|lepsi`) < VIKEND_BETTER) addBetter(state, seed, key, today, content, ctx.now || Date.now());
            const out = withDrop(grant(state, key, today, content), homeDrop(state, today, 'hra', key, 2));
            const eggs = out && out.e && isSuperEgg(state.c[out.e].eg) ? [{ key, id: out.e, why: 'lepsi', place: state.c[out.e].w }] : [];
            return { state, grant: out ? { key, game, ...out } : null, eggs };
        }
        if (has(state.g, key)) return { state, grant: null };
        const content = { i: {} };
        const add = (id) => { content.i[id] = (content.i[id] || 0) + 1; };
        // Jídlo, které mladý tvor doma nejí (ITEMS[…].not, oddíl 138), Kvíz dne ani Dnešní otázky nedají
        const kids = HOMES.map(place => homeId(state, place)).map(id => id && state.c[id]).filter(c => c && c.hatched && !isAdult(c));
        const edible = (pool) => pool.filter(([id]) => !ITEMS[id].not || kids.every(c => fitsSpecies(id, c.sp)));
        if (game === 'kviz') {
            // Denní balíček: hlavně krmení; nemocné sovičce i lék, který chybí (nikdy nezůstane bez léku)
            add(pickWeighted(edible(GAME_ITEMS.food), rand(seed, `${key}|1`)));
            add(pickWeighted(edible(GAME_ITEMS.food), rand(seed, `${key}|2`)));
            if (rand(seed, `${key}|3`) < 0.3) add(rand(seed, `${key}|4`) < 0.6 ? 'koupel' : 'hrebinek');
            // (v hnízdě i ve Vánočním krmítku: každý nemocný tvor potřebuje svůj lék, lékárnička vyléčí kohokoli)
            const items = balance(state).items;
            const cures = {};
            for (const place of HOMES) {
                const id = homeId(state, place);
                if (id) for (const ill of sickList(state.c[id])) cures[ill.cure] = (cures[ill.cure] || 0) + 1;
            }
            for (const [cureId, n] of Object.entries(cures)) for (let k = items[cureId] || 0; k < n && !(items.lekarnicka > 0); k++) add(cureId);
            // Mladý tvor v hnízdě i v krmítku potřebuje denně uspat: když nic na uspání v zásobě není, balíček dá lampičku nebo polštářek
            const sleepy = HOMES.filter(place => { const id = homeId(state, place); return Boolean(id) && needsOf(state.c[id]).includes('odpocinek'); }).length;
            const pillows = ITEM_IDS.filter(id => ITEMS[id].need === 'odpocinek').reduce((sum, id) => sum + (items[id] || 0), 0);
            for (let k = pillows; k < sleepy; k++) add(SLEEP_ITEMS[rand(seed, `${key}|spanek${k}`) < 0.5 ? 0 : 1]);
            // S vejcem v hnízdě vždy dečka na další zahřátí (stačí hrát jen Kvíz dne); s vejcem i v krmítku dvě
            for (let n = eggsInHomes(state); n > 0; n--) add(WARM_ITEM);
        } else if (game === 'dnes') {
            add(pickWeighted(edible(GAME_ITEMS.food), rand(seed, `${key}|1`)));
            add(pickWeighted(edible(GAME_ITEMS.basic), rand(seed, `${key}|2`)));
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
        if (!betterToday && (pity || rand(seed, `${key}|lepsi`) < BETTER_CHANCE)) addBetter(state, seed, key, today, content, ctx.now || Date.now());
        // Kusy na rozestavěný domov (oddíl 164) jdou navíc: Kvíz dne dva, ostatní hry jeden, vždy právě ten, který chybí
        const out = withDrop(grant(state, key, today, content), homeDrop(state, today, 'hra', key, game === 'kviz' ? 2 : 1));
        const eggs = out && out.e && isSuperEgg(state.c[out.e].eg) ? [{ key, id: out.e, why: 'lepsi', place: state.c[out.e].w }] : [];
        if (game === 'kviz' && out) eggs.push(...quizEggs(state, seed, today, ctx));
        if (game === 'dnes' && out && ctx.streak) eggs.push(...streakEggs(state, seed, today, ctx.streak, 'dnes-serie', ctx.now || Date.now(), ctx.run));
        // Nové balíčky karet (oddíl 32: série 365 dní)
        const packs = pendingPacks(state).filter(k => !hasPack(input, k));
        // waits = vzácné vejce za sérii právě začalo čekat na místo v plném skladu (klíče odměn)
        const before = streakWaits(input);
        const waits = streakWaits(state).filter(wait => !before.includes(wait));
        return { state, grant: out ? { key, game, ...out } : null, eggs, packs, waits };
    };
    // Vejce za sérii (každých 30 dní, 100 a 365 dní) a vejce, která čekají na místo ve skladu (nest-serie.js, oddíl 107)
    const { addRare, settleStreak, STREAK_AGAIN_FROM, streakEggs, streakEggText, streakFuture, streakWaits, streakWaitText } = Serie.create({
        addCreature, addDays, maxDay, minDay, addPack: (...args) => addPack(...args), addSuperEgg, AUTO_AT, deliverEgg: (...args) => deliverEgg(...args), eggSpec, grant, has, hash,
        isSuperEgg, newCreature, num, rand, STORE_MAX, stored, STREAK_EGGS, STREAK_RARE, STREAK_RARE_SUPER, superHome: (...args) => superHome(...args),
        WARM_ITEM, WARM_START, warmGift: (...args) => warmGift(...args)
    });
    // Odměny za Karetní duel (nest-duel-odmeny.js, oddíl 114)
    const {
        basic: basicItem, cleanWins, DUEL_DAY, DUEL_FEATHERS, DUEL_FIRST, DUEL_GOALS, DUEL_LOSS, DUEL_MATS, duelEggText, duelOffer, duelReward, duelView, duelWaitText,
        mergeDuel, piece: gamePiece, settleDuel, timeIn
    } = DuelOdmeny.create({
        addDays, addMats: (...args) => addMats(...args), addPack: (...args) => addPack(...args), addRare, addSuperEgg, AUTO_AT, BASIC: GAME_ITEMS.basic,
        building: (...args) => building(...args), clone, dayNum, ensureSeed, grant, has, hash, hasPack: (...args) => hasPack(...args), inBase, isDay, isObject,
        matPick: (...args) => matPick(...args), minDay, pickWeighted, rand, started, STREAK_RARE_SUPER, superHome: (...args) => superHome(...args),
        homeDrop: (...args) => homeDrop(...args), homeNext: (...args) => homeNext(...args), joinCounts: (...args) => joinCounts(...args)
    });
    // Odměny za Dobývání (nest-dobyvani-odmeny.js, oddíl 114)
    const { CONQUEST_DAY, CONQUEST_FEATHERS, CONQUEST_MATS, CONQUEST_MIN, CONQUEST_PIECES, conquestReward, rankConquest } = DobyvaniOdmeny.create({
        basic: basicItem, clone, grant, has, hash, isDay, minDay, piece: gamePiece, started, timeIn,
        homeDrop: (...args) => homeDrop(...args), joinCounts: (...args) => joinCounts(...args)
    });
    // Super vzácná a sváteční vejce za Kvíz dne (každé pod vlastním klíčem odměny, takže jen jednou i na více zařízeních):
    // série 100 a 365 dní (ctx.streak a ctx.run z app.js), šance 1 : 200 každý den a sváteční vejce v období svátku. Vrací [{ key, id, why }].
    const quizEggs = (state, seed, today, ctx) => {
        const now = ctx.now || Date.now();
        const eggs = [];
        const give = (key, eggId, why, shape = '') => {
            if (has(state.g, key) || !addSuperEgg(state, seed, eggId, today, now, shape)) return;
            // Vánoční vejce jde rovnou do Vánočního krmítka, vejce speciálního tvora do volného domova (deliverEgg) a Mudrlant k němu
            // přidá 2 dečky na první zahřátí (warmGift)
            const home = deliverEgg(state, eggId, today, now);
            grant(state, key, today, warmGift(state.c[eggId], home) ? { e: eggId, i: { [WARM_ITEM]: WARM_START } } : { e: eggId });
            eggs.push({ key, id: eggId, why, place: home.place, moved: home.moved });
        };
        eggs.push(...streakEggs(state, seed, today, ctx.streak, 'serie', now, ctx.run));
        if (rand(seed, `${today}|super`) < SUPER_DAILY) give(`${today}|super`, `u-${hash(`${seed}|${today}|super`).toString(36)}`, 'stesti');
        const season = seasonOf(today);
        if (season && !has(state.g, `svatek|${season.key}`)) {
            // Dohrané Kvízy dne v období (klíče denních balíčků); 7. z nich vejce dá jistě
            const played = Object.keys(state.g).filter(k => /^\d{4}-\d{2}-\d{2}\|kviz$/.test(k) && k.slice(0, 10) >= season.from && k.slice(0, 10) <= today).length;
            if (played >= SEASON_PITY || rand(seed, `${today}|svatek`) < SEASON_CHANCE) give(`svatek|${season.key}`, `v-${season.key}-${hash(`${seed}|${season.key}`).toString(36)}`.slice(0, 40), 'svatek', season.egg);
        }
        return eggs;
    };

    // Nové Vánoční vejce jde rovnou do Vánočního krmítka (hnízdo navíc: hráč ho vychovává vedle hnízda); dospělý obyvatel se přestěhuje
    // do Sovího lesa (nic nepotřebuje, nikdy neodletí), vejce nebo mládě, o které se hráč stará, zůstane a nové vejce počká ve skladu.
    // Ostatní super vzácná vejce jdou od DOMOVY_FROM rovnou do Tajemného hnízda (docs/sovicka/72-specialni-domovy.md), vždy a bez
    // ohledu na to, jestli je domov tvora volný: čekání ve skladu nebo odchod dospělého by prozradily, kdo se vylíhne.
    // Vrací { place: místo | 'sklad', moved: id dospělého, který šel z krmítka do lesa }.
    // Super vzácné vejce za lepší věc, sérii, truhlu a turnaj (superHome): Mudrlant k němu do Tajemného hnízda přidá 2 dečky do odměny
    // (content). Vrací { place, moved } jako deliverEgg.
    const superHome = (state, eggId, today, now, content) => {
        const home = deliverEgg(state, eggId, today, now);
        if (isTajne(home.place)) content.i = { ...(content.i || {}), [WARM_ITEM]: ((content.i || {})[WARM_ITEM] || 0) + WARM_START };
        return home;
    };
    // Dečky k vejci: Vánoční vejce vždy (jako dřív), vejce, které šlo rovnou do Tajemného hnízda, taky (hráč ho tam nevkládal sám)
    const warmGift = (c, home) => Boolean(c) && (placeOf(c) === 'krmitko' || Domovy.ownHomeEgg(c) || (isTajne(home.place) && home.place === c.w));
    const deliverEgg = (state, id, today, now) => {
        const c = state.c[id];
        if (!c || c.w !== 'sklad') return { place: c ? c.w : '', moved: '' };
        if (secretEgg(c)) {
            const free = today >= Domovy.DOMOVY_FROM ? freeTajne(state, c) : '';
            if (free) { c.w = free; c.st = ''; c.at = bump(c.at, now); }
            return { place: c.w, moved: '' };
        }
        const own = placeOf(c);
        if (own !== 'krmitko' && !Domovy.ownHomeEgg(c)) return { place: c.w, moved: '' };
        const cur = homeId(state, own);
        if (cur && !isAdult(state.c[cur])) return { place: 'sklad', moved: '' };
        if (cur) { const o = state.c[cur]; o.w = 'forest'; o.at = bump(o.at, now); o.pe = -1; o.peAt = bump(o.peAt, now); o.adult = o.adult || today; }
        c.w = own; c.st = ''; c.at = bump(c.at, now);
        return { place: own, moved: cur };
    };

    // --- Turnaj: vítěz často dostane vzácné vejce (app.js volá po skončení turnaje; klíč turnaje, takže jen jednou i na více zařízeních) ---
    // ctx: { today, id (turnaj), place (1.–3. místo), seed (hráč), now }. Bez vejce (nebo s plným skladem) peříčka.
    const TOURNAMENT_EGG = { 1: 0.8, 2: 0.35, 3: 0.2 };
    const TOURNAMENT_FEATHERS = { 1: 30, 2: 20, 3: 15 };
    // Vejce za umístění je pozastavené (přání správce 9. 12. 2026): za 1.–3. místo jen peříčka. Zapnout zpět = false.
    // ctx.eggs: true vejce zapne i při pozastavení (testy pravděpodobností)
    const TOURNAMENT_EGG_PAUSED = true;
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
        const eggs = ctx.eggs === undefined ? !TOURNAMENT_EGG_PAUSED : Boolean(ctx.eggs);
        if (eggs && rand(seed, `${key}|vejce`) < TOURNAMENT_EGG[place]) {
            const eggId = `t-${hash(`${seed}|${key}`).toString(36)}`;
            // Vejce za umístění je někdy super vzácné (vítěz nejčastěji)
            if (rand(seed, `${key}|super`) < TOURNAMENT_SUPER[place] && addSuperEgg(state, seed, eggId, today, ctx.now || Date.now())) { content.e = eggId; superHome(state, eggId, today, ctx.now || Date.now(), content); }
            else if (stored(state).length < STORE_MAX && addCreature(state, eggId, newCreature(eggSpec(seed, eggId, 'vzacne'), today, 'sklad', ctx.now || Date.now()))) content.e = eggId;
            else content.f = 40;
        } else content.f = TOURNAMENT_FEATHERS[place];
        const out = grant(state, key, today, content);
        return out ? { state, grant: { key, place, ...out, super: Boolean(out.e && isSuperEgg(state.c[out.e].eg)), home: out.e ? state.c[out.e].w : '' } } : { state: input, grant: null };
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
            // Bez vejce: tu a tam vzor na vejce, který hráč ještě nemá (oddíl 195)
            const pattern = chestPattern(state, seed, key, kind);
            if (pattern) {
                const got = grant(state, key, today, {});
                if (got) givePattern(state, pattern, today);
                return got ? { state, grant: { key, ...got, pattern } } : { state: input, grant: null };
            }
            // Bez vejce: tu a tam ozdoba do hnízda, kterou hráč ještě nemá (i mimo sezónu)
            const have = balance(state).items;
            const missing = DECO_IDS.filter(id => !(have[id] > 0) && !ITEMS[id].bound);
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
        if (roll < CHEST_SUPER[kind] && addSuperEgg(state, seed, eggId, today, now)) { content.e = eggId; superHome(state, eggId, today, now, content); }
        else if (stored(state).length < STORE_MAX && addCreature(state, eggId, newCreature(eggSpec(seed, eggId, roll < CHEST_SUPER[kind] + CHEST_RARE[kind] ? 'vzacne' : 'bezne'), today, 'sklad', now))) content.e = eggId;
        else content.f = 20;
        const out = grant(state, key, today, content);
        return out ? { state, grant: { key, ...out, super: Boolean(out.e && isSuperEgg(state.c[out.e].eg)), home: out.e ? state.c[out.e].w : '' } } : { state: input, grant: null };
    };

    // Karty a sbírka: Balíček, Sbírka karet, alba, karty tvorů, Luxusní karta, karty vajec a fází (oddíly 24, 30, 32 a 35; nest-karty.js)
    const {
        ALBUM_BUILTIN_COLOR, ALBUM_CARDS, ALBUM_CARD_KEY, ALBUM_KEYS, ALBUM_COLORS, ALBUM_COLOR_IDS, ALBUM_MAX, ALBUM_NAME_MAX, AUTO_PHASE_FROM, CHEST_PACK,
        DUEL_PACKS, EGG_CARD_TIERS, GIVEN_PACK_LETTER, LEAGUE_PACKS, PACK_KINDS, PACK_MIN, PACK_NAMES, PACK_ODDS, PACK_SIZE, PHASE_KINDS, SB_KEY, SB_MAX, addPack, albumCard, albumCardKey, albumKeyLive,
        albumOrder, albumsWith, arrange, autoAlbumOrder, autoPhaseCard, cardAlbum, cardClass, cardView, cleanAlbumName, cleanAlbums, cleanCollection,
        cleanLux, cleanPacks, cleanSbb, collectionList, createAlbum, customAlbums, deleteAlbum, devExtraCard, editAlbum, eggCardClass,
        ensureSeedView, extraChances, extraUnseen, extraView, fillCollection, fromPack, hasPack, isCustomAlbum, isLegendEgg, luxAlbum, luxReconcile,
        luxTargets, luxUnseen, mergeAlbums, mergeCollection, mergeLux, mergePacks, mergeSbb, openPack, packCards, packCollection, packEgg, packId,
        packEggs, packLook, packOrigin, packPool, packReward, packTier, packView, pendingPacks, phaseCardInfo, polishCard, polishExtra, rollExtraCard, savePhaseCard, sbForm, sbTier,
        seeCards, seeExtra, seeLux, setAlbumOrder, settleCards, tellLux, tradeColorOk, useLux, wearCard
    } = Karty.create({
        bump, addCreature, balance, Cards, cleanGiftName, clone, COLORS, colorsFor, EGG_SHAPES, eggSpec, eggTier, ensureDevice, ensureSeed, fail, formsOf,
        GIFT_KEY, grant, growOf, growth, has, hasColors, hash, homeOf, inHome, isAdult, isBirdSp, isBugSp, isDay, isFishSp, isObject, isOwlSp, isPaintSp, isReptileSp, isSuperEgg,
        isLegendSp, isSuperSp, kindOf, LEGEND_CHANCE, LIVE_SUPER, maxDay, minDay, newCreature, num, OWL_FORMS, parse, phaseNames, phaseOf, pickWeighted, rand, rankOf, READY_IDS,
        SPECIES, SPECIES_IDS, spend, started, SUPER_SHAPES, WARM_ITEM, WARM_START, tierOn, devDone: (...args) => devDone(...args),
        freeHome: (...args) => freeHome(...args), placeFor: (...args) => placeFor(...args), hasWings: (...args) => hasWings(...args), presetPose: (...args) => presetPose(...args), oboryOf: (...args) => oboryOf(...args),
        sbHidden: (...args) => sbHidden(...args), traitsOf: (...args) => traitsOf(...args), settleForeignLux: (...args) => settleForeignLux(...args),
        get CARD_ID() { return CARD_ID; },
        get TRAIT_MAX() { return TRAIT_MAX; }
    });
    // Balíčky karet od Mudrlanta na Burze a v dárku, šance v balíčku (docs/sovicka/34b-mudrlant.md; nest-balicky.js)
    const {
        PACK_KIND, PACK_TYPES, PACK_TYPE_NAMES, isPackType, packBuild, packGiftIn, packGiftKey, packMarketIn, packMarketKey, packOdds, packOf,
        packOfferView, packTypeEggs, packTypeName, packTypeText, pctText
    } = Balicky.create({
        addPack, Cards, clone, COLORS, ensureSeed, fail, GIVEN_PACK_LETTER, grant, has, isObject, isPaintSp, LEAGUE_PACKS, LEGEND_CHANCE, OWL_FORMS,
        PACK_MIN, PACK_NAMES, PACK_ODDS, PACK_SIZE, packPool, packTier
    });
    // --- Půlnoční výzva (midnight.js, napojení app.js): Novoroční vejce jednou za Silvestr ---
    // Klíč odměny pulnoc|<rok Silvestra>, takže jen jednou i na více zařízeních (sloučení bere klíče odměn). ctx: { today, season (rok,
    // kdy byl Silvestr), now }. Vejce jde na Čtyřlístkovou louku a Mudrlant k němu přidá 2 dečky na první zahřátí; jinak čeká ve skladu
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
        // Na Čtyřlístkovou louku, která s vejcem přijde zadarmo (oddíl 186). Dospělý obyvatel z minulého roku ustoupí do Sovího lesa
        const free = deliverEgg(state, eggId, today, now).place;
        const toNest = free !== 'sklad';
        state.start = state.start || today;
        const out = grant(state, key, today, toNest ? { e: eggId, i: { [WARM_ITEM]: WARM_START } } : { e: eggId });
        if (!out) return { state: input, grant: null };
        return { state, grant: { key, ...out, id: eggId, place: toNest ? free : 'sklad' } };
    };

    // --- První vejce od Mudrlanta ---
    // played = { answers: zodpovězené otázky, days: dny hraní }
    const offerDue = (state, today, played) => !started(state) && state.offer.n < OFFER_MAX && (num((played || {}).answers) >= OFFER_AFTER_ANSWERS || num((played || {}).days) >= OFFER_AFTER_DAYS) && (!state.offer.next || today >= state.offer.next);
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

    // Hlídání babičkou sovou: zapnutí a konec, potřeby po něm, vejce ve skladu a sloučení dvou zařízení (nest-hlidani.js, oddíl 107)
    const { endSit, mergeSitCare, mergeSits, sitInfo, sitRest, startSit, storeLeft, storeOver, tombHolds } = Hlidani.create({
        activeSit, addDays, balance, clone, dirtFrom, effDays, END_AFTER, fail, grant, has, homeId, HOMES, ILL_IDS, inHome, isDay, isSuperEgg, lastCare, maxDay, minDay,
        needsOf, PARASITE_AFTER, placeOf, SIT_DAYS, SIT_FREE, startOf, STORE_DAYS, storeKeeps, useItem
    });

    // Tržnice: zboží, nákup, vejce ze skladu, předání tvora a prodej předmětů (docs/SOVICKA.md oddíly 17 a 36; nest-trznice.js)
    const {
        BUY_MAX, DAY_OFFER, MARKET_ITEMS, MAT_SELL, SELL_MAX, SELL_RATE, SELL_VALUE, buyEgg, buyItem, buyLimit, canSell, dayOffer, priceOf, decoPlaced, inSeason, itemSellPrice,
        marketEggs, marketItems, moveToNest, sell, sellItem, sellList, sellPrice
    } = Trznice.create({
        isDivine, bump, addCreature, addDays, balance, clone, COMMON_CAP, commonCount, dayNum, EGG_CARD_TIERS, EGG_PRICE, eggSpec, eggTier, ensureDevice, fail, grant, has, hash,
        homeId, HOMES, inHome, isAdult, isCreatureSp, isDay, isMasc, ITEM_IDS, ITEMS, kindOf, lastCare, maxDay, needsOf, NESTS, newCreature, phaseOf,
        placeOf, rollExtraCard, SPECIES, spend, STORE_MAX, stored, freeHome: (...args) => freeHome(...args),
        siteBuilt: (...args) => siteBuilt(...args), placeFor: (...args) => placeFor(...args), canPlace: (...args) => canPlace(...args),
        kindFor: (...args) => kindFor(...args), secretEgg: (...args) => secretEgg(...args), eggPlace: (...args) => eggPlace(...args), CROWN: DomovStavba.CROWN, freeTajne: (...args) => freeTajne(...args), isDomov, isTajne, DOMOVY: Domovy.DOMOVY, realAttach
    });
    // Soví les: do lesa a domů, vypuštění, větve, dárky a úroveň moudrosti (docs/SOVICKA.md oddíly 14 a 26; nest-les.js)
    const {
        PERCHES, RELEASE_FEATHERS, WISDOM_GIFT, WISDOM_MAX, WISDOM_REWARDS, WISDOM_XP, bringBlock, bringHome, bringSwap, canBringHome, claimGift, forest, forestPages,
        forestSlots, forestSpot, giftReady, krajList, krajOf, krajPerPage, krajWord, homeFor, learnWisdom, memories, movePerch, release, sendToForest, wisdomGiftChance, wisdomLevel, wisdomOf,
        wisdomReady
    } = Les.create({
        bump, clone, eggTier, ensureSeed, fail, GAME_ITEMS, grant, has, homeId, HOMES, inHome, isAdult, isCreatureSp, kindOf, lastCare, MAX_PERCH,
        pickWeighted, placeOf, rand, settle, addAct: (...args) => addAct(...args), addMats: (...args) => addMats(...args),
        builtNests: (...args) => builtNests(...args), cleanDayTopics: (...args) => cleanDayTopics(...args),
        cleanFact: (...args) => cleanFact(...args), cleanLearned: (...args) => cleanLearned(...args), matPick: (...args) => matPick(...args),
        siteBuilt: (...args) => siteBuilt(...args), get TOPIC_IDS() { return TOPIC_IDS; }, get WISDOM_CAP() { return WISDOM_CAP; },
        canPlace: (...args) => canPlace(...args), hostDomovy: Domovy.hostDomovy, isDomov, homeDrop: (...args) => homeDrop(...args), withDrop: (...args) => withDrop(...args), isDivineSp
    });
    // Pořadí přesunů tvora mezi hráči (docs/sovicka/104-kontrola-vymen.md; nest-presuny.js)
    const { cameBack, cleanPresun, isFinal, isGone, leaves, mergePresun, returns, rowTime, sendOnce, stamp, turnOf } = Presuny.create({
        GONE_ENDS, maxDay, num, pragueDayOf: (...args) => pragueDayOf(...args)
    });
    // Výměny mezi hráči: dary, výměna tvorů a karet a Burza (docs/SOVICKA.md oddíly 33, 33b a 34; nest-vymeny.js)
    const {
        AUCTION_DAYS, AUCTION_EXTEND_H, AUCTION_SNIPE_MIN, AUCTION_START_MIN, AUCTION_STEP_MIN, AUCTION_STEP_PCT, CARD_REF, CARD_REGIFT_DAYS,
        CARD_TRADE_DAY_MAX, CARD_TRADE_OPEN_MAX, GIFT_DAY_MAX, GIFT_EXPIRE_DAYS, GIFT_REGIFT_DAYS, MARKET_BUY_DAY_MAX, MARKET_CLASSES,
        MARKET_DAY_MAX, MARKET_EXPIRE_DAYS, MARKET_F_MAX, MARKET_F_STEP, MARKET_F_STEPS, MARKET_ITEM_IDS, MARKET_KINDS,
        MARKET_KINDS_MAX, MARKET_N_MAX, MARKET_OPEN_MAX, TRADE_DAY_MAX, TRADE_EXPIRE_DAYS, TRADE_ON, TRADE_OPEN_MAX, arrive, auctionStep, bidHold,
        canBid, canBuy, canCardTrade, canGift, canHouse, canMarket, canMarketCard, canTrade, cardBack, cardDay, cardDrops, cardEscrow, cardFromPayload, cardIn, cardInfo,
        cardKey, cardMark, cardOut, cardPayload, cardRefView, cardSpecial, cardTradeView, cardTradeable, cardTradesToday, cleanCardSrc, cleanHolds,
        cleanKx, cleanMode, cleanPrice, fixMarketCard, fixWorn, giftAway, giftBack, giftCreature, giftIn, giftKey, giftKind, giftOut, giftSpecial, giftView,
        giftsToday, heldFeathers, holdsOf, houseReason, marketAfford, marketAway, marketBack, marketBuy, marketBuysToday, marketCardList, marketClass,
        marketHistoryLocal, marketKey, marketKind, marketLimits, marketOpen, marketOut, marketSold, marketView, marketable, marketsToday, mergeKx,
        minBid, parseRef, prepareCardMarket, prepareCardTrade, prepareGift, prepareMarket, prepareTrade, reconcileCardTrades, reconcileGifts,
        reconcileMarket, reconcileTrades, sbHidden, sbInTrade, sbOnMarket, setHolds, styleInTrade, styleOnMarket, tradeAway, tradeBack, tradeCardCheck,
        tradeCardKey, tradeCardOut, tradeCardSpecial, tradeGone, tradeIn, tradeKey, tradeOut, tradeable, tradesToday
    } = Vymeny.create({
        isDivine, DIVINE_TEXTS, bump, addDays, balance, Cards, cleanCollection, cleanCounts, cleanCreature, cleanGiftName, clone, collectionList, colorsFor, dayNum, EGG_SHAPES,
        eggName, eggTier, fail, formsOf, GIFT_KEY, grant, growOf, growth, has, hasColors, hash, HOMES, ID, inHome, isAdult, isDay, isObject,
        isLegendSp, isPaintSp, isReadySp, isSuperEgg, ITEM_IDS, ITEMS: TRADE_ITEMS, lastCare, maxDay, minDay, num, OWL_NEEDS, placeOf, rankOf, SB_KEY, SPECIES, SPECIES_IDS, stored,
        tradeColorOk, waiting, forest: (...args) => forest(...args), freeHome: (...args) => freeHome(...args),
        placeFor: (...args) => placeFor(...args), isDomov, isTajne, DOMOVY: Domovy.DOMOVY, realIn,
        isLegendEgg: (...args) => isLegendEgg(...args), mergeCreature: (...args) => mergeCreature(...args),
        giftRowIn: (...args) => giftRowIn(...args), packMarketIn, packOfferView,
        boxMarketIn: (...args) => boxMarketIn(...args), boxOfferView: (...args) => boxOfferView(...args), sbTier, tierOn,
        cameBack, isFinal, isGone, leaves, pragueDayOf: (...args) => pragueDayOf(...args), returns, rowTime, stamp, turnOf, renameLux: (...args) => renameLux(...args)
    });
    // Výměna čehokoliv mezi přáteli (docs/sovicka/44-vymena-cehokoliv.md; nest-smena.js)
    const {
        SWAP_C_MAX, SWAP_DAY_MAX, SWAP_EXPIRE_DAYS, SWAP_F_MAX, SWAP_K_MAX, SWAP_KINDS_MAX, SWAP_N_MAX, SWAP_OPEN_MAX, bundleEmpty, bundleSize,
        cleanBundle, cleanVb, emptyBundle, mergeVb, prepareSwap, reconcileSwaps, sideText, sideView, swapAcceptPrep, swapAccepted, swapAfford,
        swapFeathers, swapGiveCheck, swapItem, swapKey, swapMine, swapOut, swapSpecial, swapToggle, swapsToday, vbHeld
    } = Smena.create({
        balance, CARD_REF, cardBack, cardIn, cardRefView, cardTradeable, cardTradeView, clone, eggName, fail, giftSpecial, giftView, grant, has,
        hash, ID, isDay, isObject, ITEMS: TRADE_ITEMS, ITEM_IDS, MARKET_F_MAX, SPECIES, tradeable, tradeBack, tradeCardCheck, tradeCardKey, tradeCardOut,
        tradeCardSpecial, tradeGone, tradeIn, tradeKey, canTrade, Cards
    });
    // Sázka o peříčka ve výzvě (docs/sovicka/55-sazka-o-pericka.md; nest-sazky.js)
    const { BET_F, BET_F_MAX, cleanVs, mergeVs, reconcileAllStakes, reconcileStakes, vsHeld } = Sazky.create({ clone, grant, has, isDay, isObject });
    // Čistý den (docs/sovicka/77-cisty-den.md; nest-cisty.js)
    // (stavba, materiál a výzdoba jsou definované níž: předávají se jako funkce, volají se až při připsání odměny)
    const { CLEAN_F, CLEAN_ITEMS, CLEAN_MAT_F, CLEAN_DECO_F, cleanItems, cleanKey, reconcileCleanDays } = Cisty.create({
        balance, building: (state) => building(state), clone, decoIds: () => DECO_IDS, ensureSeed, grant, has, inSeason, isDay, isObject, ITEMS,
        materials: () => MATERIALS, rand
    });
    // Dárek a nabídky od Mudrlanta (docs/sovicka/34b-mudrlant.md; nest-mudrlant.js)
    const {
        BOX_BEING_MAX, BOX_CARD_MAX, BOX_EGG_MAX, BOX_F_MAX, BOX_KINDS_MAX, BOX_N_MAX, BOX_PACK_MAX, BOX_SURPRISE_TITLE, BOX_TITLE, MUDRLANT_KINDS, MUDRLANT_NOTE_MAX,
        MUDRLANT_PAINTS, SEND_KEYS, boxBuild, boxCardKey, boxMarketIn, boxOf, boxOfferView, boxSurprise, boxSurpriseOf, boxText, cleanBox, giftBoxIn, giftCardIn, giftRowIn,
        giftRowView, mudrlantAdultSp, mudrlantBuild, mudrlantForm, mudrlantGift, mudrlantItem, mudrlantItems, mudrlantNote, mudrlantPaint, soloPomucka
    } = Mudrlant.create({
        cardDay, Cards, cardFromPayload, cardSpecial, cleanReal, clone, colorsFor, EGG_COLORS, EGG_SHAPES, eggName, eggSpec, fail, giftCreature, giftIn, giftSpecial, giftView,
        grant, growOf, growth, has, hasColors, isAdult, isObject, isPackType, isReadySp, ITEMS: TRADE_ITEMS, minDay, packBuild, packGiftIn, packGiftKey, packTypeName, packTypeText,
        Pomucky, READY_IDS, realOk, SPECIES
    });
    // Obaly dárků od Mudrlanta a obal podle dne (docs/sovicka/34c-rozbaleni-darku.md; nest-obaly.js)
    const { WRAPS, WRAP_IDS, WRAP_DEFAULT, cleanWrap, wrapArt, wrapForDay } = Obaly.create({ addDays, easter, has, isDay });
    // Páry v Sovím lese, vejce od páru, adopce, rodokmen a návštěvy rodičů (docs/SOVICKA.md oddíl 37; nest-par.js)
    const {
        EGG_EVERY, INHERIT, INHERIT_SHINY, PAIR_COURT, PAIR_POUTO, PAIR_SAME, PAIR_SPREAD, VISIT_CHANCE, VISIT_GIFT, VISIT_STAY, cleanPar,
        devPair, devPairEgg, devVisit, greetVisit, keepsWarm, kidsOf, knownEgg, mergePar, originOf, pairInfo, pairNews, pairOf, pairs, pairSp, parColor, pedigree,
        seeNews, seedMark, settlePairs, sexOf, sexSign, sexWord, visitOf
    } = Par.create({
        addCreature, addDays, AUTO_AT, cleanName, clone, COLOR_IDS, COLORS, colorsFor, creatureSex, eggSpec, ensureSeed, fail, FIXED_SEX, forestSlots, krajList, krajOf, krajPerPage, krajWord, GAME_ITEMS,
        grant, growOf, has, hash, ID, inHome, inSit, isAdult, isDay, isObject, isReadySp, isSuperSp, isTajne, tajneInfo: Domovy.tajneInfo, maxDay, minDay, newCreature, PERCHES, pickWeighted,
        rand, rollColor, SPECIES, SPECIES_IDS, STORE_MAX, stored, devDone: (...args) => devDone(...args), serialOf: (...args) => serialOf(...args),
        traitsOf: (...args) => traitsOf(...args)
    });
    // Rodné jméno a zvykání dospělého na nové jméno (docs/sovicka/41-rodne-jmeno.md; nest-jmeno.js)
    const { JMENO_DNY, NAMES, cancelRename, cleanJmeno, devNameNow, mergeJmeno, nameFor, namesFor, nameInfo, rename, settleJmena } = Jmeno.create({
        addDays, bump, cleanName, clone, dayNum, fail, hash, isAdult, isBirdSp, isDay, isObject, isReptileSp, pragueDayOf: (...args) => pragueDayOf(...args), SPECIES
    });
    // Jednorázové nápovědy: průvodce Hnízdem a karta K čemu jsou (docs/sovicka/42-tipy-hnizdo.md; nest-napovedy.js)
    const { HINT_IDS, FACT_RE, cleanNap, mergeNap, hintSeen, seeHint, guideFor, dragHintFor, burzaNewsFor } = Napovedy.create({
        activeSit: (...args) => activeSit(...args), addDays, clone, fail: (...args) => fail(...args), homeId: (...args) => homeId(...args), isAdult, isDay, isObject, minDay
    });
    // Karty a role po sloučení dvou zařízení (docs/sovicka/109-karty-a-ochrana-serie.md; nest-spojeni.js)
    const { mergeObory, mergeRoles, phaseCardsText, renameLux, settleForeignLux, settlePhaseCards, settlePick, settleRoles } = Spojeni.create({
        addDays, AUTO_PHASE_FROM, Cards, colorsFor, growOf, growth, isDay, maxDay, nameFor, packEgg, packEggs, packId, packTier, PHASE_KINDS, phaseOf, realAttach, rollExtraCard,
        SPECIES, get TOPIC_IDS() { return TOPIC_IDS; }, validHelper: (...args) => validHelper(...args)
    });
    // --- Sloučení dvou stavů (zařízení a účet): nic se neztratí ---
    const unionDays = (a, b, max) => [...new Set([...a, ...b])].sort().slice(-max);
    const maxMap = (a, b) => { const out = { ...a }; for (const [k, v] of Object.entries(b)) out[k] = maxDay(out[k], v); return out; };
    // Kde tvor je, když ho obě strany přesunuly naposledy ve stejný čas (starší verze neznámé místo zapsala jako sklad a Tajemné hnízdo
    // vidí jako sklad, čekání nebo les): skutečné místo má přednost před skladem, domov vylíhnutého tvora před Tajemným hnízdem, ze dvou
    // Tajemných hnízd to s menším číslem. Vychází na obou zařízeních stejně, takže se tvor nestěhuje tam a zpět.
    const PLACE_ORDER = [...HOMES, 'wait', 'forest', 'sklad'];
    const sameTimePlace = (x, y) => {
        if (x.w === y.w) return x.w;
        // (vzpomínka vyhraje; tvora, o kterého se hráč staral i po odletu, pak vrátí pravidlo níž v mergeCreature)
        if (x.w === 'memory' || y.w === 'memory') return 'memory';
        if (isTajne(x.w) && isTajne(y.w)) return HOMES.indexOf(x.w) < HOMES.indexOf(y.w) ? x.w : y.w;
        for (const [a, b] of [[x.w, y.w], [y.w, x.w]]) {
            if (b === 'sklad' && HOMES.includes(a)) return a;
            if (isTajne(a) && ['wait', 'forest'].includes(b)) return a;
            if (isTajne(b) && HOMES.includes(a)) return a;
        }
        return PLACE_ORDER.indexOf(x.w) <= PLACE_ORDER.indexOf(y.w) ? x.w : y.w;
    };
    // Nemoc, kterou založilo jen zařízení, co o péči nebo léku nevědělo (druhé zařízení je mezitím dalo v čas a tvor na něm nemocný nebyl), po
    // sloučení neplatí. Péče dřív než SICK_AFTER (u parazitů PARASITE_AFTER) dní před dnem nemoci nemoc nevyvrací
    const ILL_NEEDS = { ryma: ['teplo', 'odpocinek'] };
    const falseIll = (x, y, ill) => {
        const day = x.sick[ill];
        if (!day || (y.sick[ill] || '') >= day) return false;
        const care = maxDay(y.cured[ill], ...(ILL_NEEDS[ill] || [ILLS[ill].need]).map(need => y.done[need]));
        return care > addDays(day, -(ill === 'paraziti' ? PARASITE_AFTER : SICK_AFTER));
    };
    const mergeSick = (x, y) => {
        const out = {};
        for (const ill of ILL_IDS) { const day = maxDay(falseIll(x, y, ill) ? '' : x.sick[ill], falseIll(y, x, ill) ? '' : y.sick[ill]); if (day) out[ill] = day; }
        return out;
    };
    // Co usazení udělalo samo (at jen o 1 víc než na druhém zařízení), neplatí, když se tam o vejce hráč mezitím staral
    const autoStored = (x, y) => x.w === 'sklad' && x.at === y.at + 1 && inHome(y) && lastCare(y) > lastCare(x);
    const mergeCreature = (x, y) => {
        const tie = y.at === x.at;
        // Vylíhnutý tvor ve skladu být nemůže: zařízení, které vejce uklidilo do skladu, o vylíhnutí nevědělo
        const wrong = (a, b) => (a.w === 'sklad' && !a.hatched && b.hatched && b.w !== 'sklad') || autoStored(a, b);
        // (odlet, který obě zařízení spočítala sama s jiným dnem: platí ten od pozdější péče, ať je výsledek na obou stejný)
        const last = (a, b) => (a.w === 'memory') === (b.w === 'memory') ? (a.endCare || '') > (b.endCare || '') : a.w === 'memory';
        const newer = wrong(x, y) ? y : wrong(y, x) ? x : tie ? (last(y, x) ? y : x) : y.at > x.at ? y : x;
        const out = {
            eg: !isSuperEgg(x.eg) && isSuperEgg(y.eg) ? y.eg : x.eg, sp: x.sp || y.sp, got: minDay(x.got, y.got), hatched: minDay(x.hatched, y.hatched), st: '',
            grown: unionDays(x.grown, y.grown, 120), gn: Math.max(x.gn, y.gn), boost: unionDays(x.boost, y.boost, 120),
            done: maxMap(x.done, y.done), sick: mergeSick(x, y), cured: maxMap(x.cured, y.cured),
            name: y.nameAt > x.nameAt ? y.name : x.name || y.name, nameAt: Math.max(x.nameAt, y.nameAt), pet: maxDay(x.pet, y.pet),
            w: tie && !wrong(x, y) && !wrong(y, x) ? sameTimePlace(x, y) : newer.w, at: Math.max(x.at, y.at), adult: minDay(x.adult, y.adult), end: newer.end, endDay: newer.endDay, endCare: newer.endCare,
            pe: y.peAt > x.peAt ? y.pe : x.pe, peAt: Math.max(x.peAt, y.peAt)
        };
        // Ve skladu: od kdy (stejná změna na dvou zařízeních: dřívější den, ať je výsledek na obou stejný)
        if (out.w === 'sklad') out.st = tie && x.w === y.w ? minDay(x.st, y.st) : newer.st;
        // Pamlsky: sjednocené dny (stejný den z obou zařízení: ten dřív v abecedě, ať je výsledek všude stejný); barva: kdo ji má
        const tr = { ...(y.tr || {}), ...(x.tr || {}) };
        for (const [day, item] of Object.entries(y.tr || {})) if (item < tr[day]) tr[day] = item;
        if (Object.keys(tr).length) out.tr = cleanTreats(tr);
        // (když se liší, má přednost jiná než původní: původní mohla zapsat jen chyba starší verze, viz upgradeCreatures)
        const col = [x.col, y.col].filter(Boolean).sort((p, q) => (p === 'puvodni') - (q === 'puvodni') || (p < q ? -1 : p > q ? 1 : 0))[0];
        if (col) out.col = col;
        // Oddíl 82: realistické vejce (vyšší kolo přemalování, s ním i jeho nátěr)
        mergeReal(out, x, y);
        // Oddíl 120: dozrávající vejce a tvor, který se z něj vylíhl
        mergeZr(x, y, out);
        if (eggAlt(out)) fitCol(out);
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
        // dopočítané jiskry, pírka a kapky na maximum, obory sjednocené (oddíl 109, mergeObory), znamení a číslo z kteréhokoli zařízení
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
        const ob = cleanObory(mergeObory(x.ob, y.ob, kp));
        if (ob.length) out.ob = ob;
        // Téma patří k větě, která po sloučení zůstala (oddíl 109), při stejné větě platí první podle abecedy
        const topicsOf = (day) => [x, y].filter(c => c.lt && c.lt[day] && c.ln && c.ln[day] === out.ln[day]).map(c => c.lt[day]).sort();
        const lt = cleanDayTopics(Object.fromEntries(Object.keys(out.ln || {}).map(day => [day, topicsOf(day)[0]])), out.ln);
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
        // Karta v dospělosti (blok 72): z kteréhokoli zařízení, dokud karta dospělosti nepadla
        const dk = [x.dk, y.dk].filter(style => Cards.isCardStyle(style)).sort()[0];
        if (dk && !adultCardRoll(out.kr)) out.dk = dk;
        const dp = [x.dp, y.dp].filter(isObject).sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1))[0];
        if (dp && !adultCardRoll(out.kr)) out.dp = { ...dp };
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
        // Oddíl 47: paměť chyb parťáka sjednocená (novější den, strop), oznámená Moudrost na maximum (nest-partak.js mergePartak)
        mergePartak(x, y, out);
        if (x.bal || y.bal) out.bal = 1;
        const vl = maxDay(x.vl, y.vl);
        if (vl && !out.hatched) out.vl = vl;
        // Oddíl 33: den, kdy tvor přišel od jiného hráče, od koho, a den návratu z nabídky
        const dr = maxDay(x.dr, y.dr);
        if (dr) out.dr = dr;
        const od = (y.dr || '') > (x.dr || '') ? y.od || x.od : x.od || y.od;
        if (od) out.od = od;
        const tz = maxDay(x.tz, y.tz);
        if (tz) out.tz = tz;
        const mk = maxDay(x.mk, y.mk);
        if (mk) out.mk = mk;
        // Oddíl 33, 34 a 104: darovaný, vyměněný, prodaný, předaný i vypuštěný tvor zůstane pryč, dokud se opravdu nevrátí (nest-presuny.js)
        mergePresun(x, y, out);
        // Vylíhnutý tvor do skladu vajec nepatří: vejce tam uklidilo zařízení, které o vylíhnutí nevědělo (oddíl 104)
        if (out.hatched && out.w === 'sklad') {
            const born = [x, y].filter(item => item.hatched && item.w !== 'sklad').sort((a, b) => b.at - a.at)[0];
            if (born) for (const key of ['w', 'end', 'endDay', 'endCare']) out[key] = born[key];
            else out.w = growth(out) >= growOf(out.sp)[5] ? 'forest' : 'wait';
            out.st = '';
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
        // Oddíl 37: pár, poslední vejce a rodokmen (nest-par.js mergePar)
        mergePar(x, y, out);
        // Oddíl 41: jméno, zvykání a rodné jméno (nest-jmeno.js mergeJmeno)
        mergeJmeno(x, y, out);
        // Oddíl 23: oznámená úroveň talentu na maximum (nest-talent.js mergeTalent)
        mergeTalent(x, y, out);
        mergeCare(x, y, out);
        // Oddíl 47: oznámené dovednosti od dřívějšího dne, hraní strážce pozdější den (nest-strazce.js mergeStrazce)
        mergeStrazce(x, y, out);
        // Oddíl 85.21: Pouto parťáka, sjednocené jiskry po posledním pírku (nest-pouto.js mergePouto)
        mergePouto(x, y, out);
        // Oddíl 135: výchova, sjednocené dny a ustálené tělo a schopnost (nest-vychova.js mergeVychova)
        mergeVychova(x, y, out);
        return out;
    };
    const merge = (left, right, today = '', now = Date.now()) => {
        const a = parse(left);
        const b = parse(right);
        // Obnova v účtu (rs): stav s novější obnovou vyhraje celý, místní pole (zařízení, trénink) zůstanou z levého stavu
        if ((a.rs || 0) !== (b.rs || 0)) {
            const win = clone((a.rs || 0) > (b.rs || 0) ? a : b);
            win.me = a.me;
            win.play = a.play;
            return win;
        }
        const out = emptyState(a.me);
        if (a.rs) out.rs = a.rs;
        out.play = a.play;
        // Verze: nejnovější z rozehraných stavů, starší strana se před sloučením převede. Do 23. 12. 2026 se brala nejstarší, takže
        // účet založený v listopadu zůstal navždy ve verzi 1, převody běžely po každé synchronizaci a dospělý dostal původní barvu
        const played = [a, b].filter(started);
        out.v = played.length ? Math.max(...played.map(s => s.v)) : VERSION;
        if (played.length > 1) played.forEach(upgradeCreatures);
        out.seed = [a.seed, b.seed].filter(Boolean).sort()[0] || '';
        // Oddíl 32 a 109: balíčky z obou zařízení (každý klíč jednou). Když se tentýž balíček otevřel na dvou zařízeních různě, platí jedna
        // volba a vejce (stejné id) i tvor z něj mají její druh. Luxusní karta od předchozího hráče má svůj klíč, ať se s hráčovou nepotká
        const bal = mergePacks(a.bal, b.bal);
        if (Object.keys(bal).length) out.bal = bal;
        for (const side of [a, b]) { if (out.seed) settlePick(side, bal, out.seed); settleForeignLux(side); }
        out.start = minDay(a.start, b.start);
        out.offer = { n: Math.max(a.offer.n, b.offer.n), next: maxDay(a.offer.next, b.offer.next) };
        out.x = { ...b.x, ...a.x };
        // Hlídání z obou stran dřív než tvorové: vejce ve skladu během něj nestárne (tombHolds, nest-hlidani.js)
        mergeSits(a, b, out);
        for (const id of new Set([...Object.keys(a.c), ...Object.keys(b.c)])) {
            if (has(out.x, id)) {
                if (tombHolds(out, a.c[id] || b.c[id], out.x[id])) continue;
                delete out.x[id];
            }
            out.c[id] = a.c[id] && b.c[id] ? mergeCreature(a.c[id], b.c[id]) : clone(a.c[id] || b.c[id]);
            mergeSitCare(out, out.c[id], [a.c[id], b.c[id]]);
        }
        // Odměny a jejich součet base (nest-odmeny.js)
        mergeGrants(out, a, b, today);
        // Oddíl 114: hry duelu a Dobývání z obou zařízení se seřadí do jednoho dne a výhry pro milníky sjednotí
        mergeDuel(out, a, b);
        rankConquest(out);
        for (const source of [a, b]) {
            for (const [id, dev] of Object.entries(source.dev)) {
                const mine = out.dev[id] || { f: 0, b: {}, u: {} };
                const mx = (p, q) => { const r = { ...p }; for (const [k, v] of Object.entries(q)) r[k] = Math.max(r[k] || 0, v); return r; };
                out.dev[id] = { f: Math.max(mine.f, dev.f), b: mx(mine.b, dev.b), u: mx(mine.u, dev.u) };
            }
        }
        const al = { ...(b.al || {}) };
        for (const [key, day] of Object.entries(a.al || {})) al[key] = minDay(al[key], day);
        if (Object.keys(al).length) out.al = al;
        const dch = { ...(b.dch || {}) };
        for (const [sp, day] of Object.entries(a.dch || {})) dch[sp] = minDay(dch[sp], day);
        if (Object.keys(dch).length) out.dch = dch;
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
        mergeRoles(a, b, out);
        if (a.np || b.np) {
            const day = maxDay(a.np && a.np.d, b.np && b.np.d);
            const u = {};
            for (const src of [a.np, b.np]) if (src && src.d === day) for (const [t, n] of Object.entries(src.u)) u[t] = Math.max(u[t] || 0, n);
            out.np = { d: day, u };
        }
        if (a.pf || b.pf) out.pf = clone(a.pf || b.pf);
        const tl = maxDay(a.tl, b.tl);
        if (tl) out.tl = tl;
        // Oddíl 47: dny hlídání sjednocené (vyšší úroveň), hraní strážce a zpráva pozdější den (nest-strazce.js mergeStrazceState)
        mergeStrazceState(a, b, out);
        // Oddíl 25: postavené etapy z obou zařízení (dřívější den); materiál za etapu se počítá z etap, takže jen jednou
        const bd = { ...(b.bd || {}) };
        for (const [key, day] of Object.entries(a.bd || {})) bd[key] = minDay(bd[key], day);
        if (Object.keys(bd).length) out.bd = bd;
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
        // Oddíl 44: úschova výměn čehokoliv podle id výměny (návrat platí, kde se stal)
        const vb = mergeVb(a.vb, b.vb);
        if (Object.keys(vb).length) out.vb = vb;
        const vs = mergeVs(a.vs, b.vs);
        if (Object.keys(vs).length) out.vs = vs;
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
        // Oddíl 42: jednorázové nápovědy z obou zařízení (co hráč viděl kdekoli, už neuvidí)
        const nap = mergeNap(a.nap, b.nap);
        if (Object.keys(nap).length) out.nap = nap;
        // Oddíl 137: přání dne, splněné má přednost
        mergePraniDne(a, b, out, today);
        // Oddíl 138: nálezy ve vitríně z obou zařízení
        mergeNalezy(a, b, out, today);
        settleStock(out);
        foldGrants(out, today);
        resolveNest(out, today || maxDay(...Object.values(out.c).map(c => c.got)) || '2000-01-01');
        return out;
    };

    // --- Vývojářský režim (nest-ui.js panel Vývojář, jen se zkušebním postupem v app.js: stav se před zkouškou zazálohuje
    // a do účtu se nesynchronizuje). Každá funkce vrací { state, ok } jako ostatní a na konci stav usadí k dnešku. ---
    const DEV_NEGLECT = [[0, 'V pořádku'], [3, 'Smutná'], [5, 'Nemocná'], [8, 'Poslední varování'], [13, 'Brzy odejde'], [14, 'Odejde']];
    const devDone = (state, today, now) => { const after = settle(state, today, now); return { state: after.state, ok: true, events: after.events }; };
    // place: s kým nástroj pracuje – hnízdo ('nest'), nebo Vánoční krmítko ('krmitko'); panel ho bere z obrazovky, ze které se otevřel
    // (prázdný domov: vejce, které se z něj zahřívá v Tajemném hnízdě, ať jde nástrojem dorůst i tvor v domově)
    const devNest = (state, place = 'nest') => {
        const id = homeId(state, place) || (isDomov(place) ? TAJNE_IDS.map(p => homeId(state, p)).find(k => k && placeOf(state.c[k]) === place) || '' : '');
        return id ? [id, state.c[id]] : [null, null];
    };
    // Vejce z vývojáře: { s: tvar, c: barva, sp: druh, který se vylíhne ('' = podle vejce), re: 1 = realistické vejce (oddíl 82) }.
    // Realistické vejce vzniká jako každé nové (realAttach): sp je druh podle vzhledu, bez sp základní los. V c.sp zůstane prázdno jako
    // u vejce ze hry, takže vejce sedí v hnízdě, dokud se nevylíhne, a druh prozradí jen vzhled. Bez zadaného tvaru dostane nátěr losem.
    const devNewEgg = (state, id, { s = '', c = '', sp = '', re = 0 } = {}, today, w, now) => {
        const known = SPECIES_IDS.includes(sp);
        const roll = re && known && !has(EGG_SHAPES, s) ? eggSpec(state.seed, id, SPECIES[sp].tier) : { s: 'ovalne-hladke', c: 'kremova' };
        const egg = newCreature({ s: has(EGG_SHAPES, s) ? s : roll.s, c: has(EGG_COLORS, c) ? c : roll.c }, today, w, now);
        if (known) egg.sp = sp;
        if (re) { realAttach(state, id, egg); if (egg.re) egg.sp = ''; }
        return egg;
    };
    // Jak realistické vejce převzít: 'okno' (jako nové vejce, okno převzetí se teprve ukáže), 'prirodni' (převzaté, přírodní),
    // 'nater' (převzaté s náhodným ze tří návrhů). U ostatních vajec nic.
    const devTaken = (state, id, look = 'okno') => {
        if (!state.c[id].re || !['prirodni', 'nater'].includes(look)) return state;
        const pick = look === 'nater' ? Math.floor(rand(state.seed, `${id}|vyvojar`) * realOffers(state, id).length) : -1;
        const taken = realPick(state, id, pick);
        return taken.ok ? taken.state : state;
    };
    // Libovolné vejce do hnízda (co v hnízdě bylo, uhne jako u devEmpty: vejce do skladu, dospělá do lesa, mladá sovička k babičce);
    // sp = druh, který se vylíhne ('' = náhodně podle vejce). Vejce Vánočního tvora (Vánoční vejce, hýlek) jde do Vánočního krmítka.
    // place (oddíl 25): do kterého postaveného hnízda (panel ho bere z obrazovky); jiný druh bydlení jde na své místo
    // re = 1: realistické vejce (devNewEgg); look = jak ho převzít
    const devEgg = (input, today, spec = {}, now = Date.now(), place = '') => {
        const state = clone(input);
        const id = `dev-${now.toString(36)}`;
        ensureSeed(state);
        const egg = devNewEgg(state, id, spec, today, 'nest', now);
        egg.w = HOMES.includes(place) && canPlace(state, egg, place) && siteBuilt(state, place) ? place : secretEgg(egg) ? freeTajne(state, egg) || tajneSlots(egg)[0] : placeOf(egg);
        const [, old] = devNest(state, egg.w);
        if (old) { old.at = bump(old.at, now); if (!old.hatched) { old.w = 'sklad'; old.st = today; } else if (isAdult(old)) old.w = 'forest'; else old.w = 'wait'; }
        state.c[id] = egg;
        ensureDevice(state);
        state.start = state.start || today;
        return devDone(devTaken(state, id, spec.look), today, now);
    };
    // Fáze: 0 vejce, 'ready' vejce k líhnutí, 1–4 sovička, 5 dospělá (zůstane v hnízdě); potřeby se splní dnešním dnem
    const devPhase = (input, today, phase, now = Date.now(), place = 'nest') => {
        const state = clone(input);
        const [id, c] = devNest(state, place);
        if (!c) return fail(input, emptyText(place));
        c.grown = []; c.boost = []; c.sick = {}; c.cured = {};
        if (phase === 0 || phase === 'ready') {
            c.hatched = '';
            // Vejce věků z vývojáře se k líhnutí vrátí před volbu
            delete c.zr;
            c.gn = phase === 'ready' ? growOf(c.sp)[1] : 0;
            c.done = { teplo: today };
            c.adult = '';
            delete c.ps;
        } else {
            const p = Math.max(1, Math.min(5, Number(phase) || 1));
            if (!c.hatched) {
                // Vejce věků rovnou do fáze: dozrálé (Aruna jde vyzkoušet volbou ve fázi K líhnutí nebo přidáním druhu)
                if (eggAlt(c)) c.zr = today;
                c.hatched = today;
                const born = hatchSpecies(state, id, c);
                c.sp = born.sp;
                if (born.cuckoo) c.re = { ...c.re, u: 1 };
                // Z Tajemného hnízda rovnou do domova jako při líhnutí
                if (isTajne(c.w) || c.w === DomovStavba.CROWN) hatchHome(state, id, today, now);
            }
            if (!c.name) { c.name = nameFor(c.sp, id); c.nameAt = bump(c.nameAt, now); }
            c.gn = growOf(c.sp)[p];
            c.done = Object.fromEntries(OWL_NEEDS.map(need => [need, today]));
            if (p < 5) c.adult = '';
            // Proměna (oddíl 26): směrem nahoru se ukáže z poslední viděné fáze, dolů nic
            c.ps = Math.min(c.ps || p, p);
        }
        reopenVychova(c);
        c.got = minDay(c.got, c.hatched || c.got);
        return devDone(state, today, now);
    };
    const devSpecies = (input, today, sp, now = Date.now(), place = 'nest') => {
        const state = clone(input);
        const [, c] = devNest(state, place);
        if (!c || !SPECIES_IDS.includes(sp)) return fail(input, 'Tohle nejde.');
        // Kdo kde smí bydlet (nest-domovy.js canStay): speciální tvor i v hnízdě (pak se sám přestěhuje do svého domova)
        if (!canStay({ ...c, sp }, place)) return fail(input, place === 'krmitko' ? 'V krmítku bydlí jen Vánoční tvor.' : homeOf(sp) === 'krmitko' ? 'Tenhle tvor bydlí ve Vánočním krmítku.' : 'Tenhle tvor tu bydlet nemůže.');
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
        if (c.vl > day) c.vl = day;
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
        if (c.vl > day) c.vl = day;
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
            if (c.vl) c.vl = shift(c.vl);
            c.grown = c.grown.map(shift); c.boost = c.boost.map(shift);
            c.done = shiftMap(c.done); c.sick = shiftMap(c.sick); c.cured = shiftMap(c.cured);
            // Oddíl 23: jiskry po dnech a začátek počítání
            if (c.sk) c.sk = Object.fromEntries(Object.entries(c.sk).map(([day, v]) => [shift(day), v]));
            if (c.skd) c.skd = shift(c.skd);
            if (c.pc) c.pc = Object.fromEntries(Object.entries(c.pc).map(([day, v]) => [shift(day), v]));
            shiftPouto(c, shift);
            shiftVychova(c, shift);
            // Oddíl 41: zvykání na nové jméno běží s posunutým časem
            if (c.nz) c.nz = { ...c.nz, d: shift(c.nz.d) };
        }
        if (state.act) state.act = Object.fromEntries(Object.entries(state.act).map(([day, row]) => [shift(day), row]));
        for (const key of ['ptd', 'gdd', 'tl']) if (state[key]) state[key] = shift(state[key]);
        state.sits = Object.fromEntries(Object.entries(state.sits).map(([from, sit]) => [shift(from), { ...sit, to: shift(sit.to) }]));
        state.offer.next = shift(state.offer.next);
        shiftPraniDne(state, shift);
        shiftNalezy(state, shift);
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
        kr.wa = bump(kr.wa, now);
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
        t.kr = Cards.clean({ ...t.kr, l: [...(t.kr.l || []), { d: today, s: style, t: info.to }], s: { ...(t.kr.s || {}), [style]: minDay((t.kr.s || {})[style], today) }, wa: bump(t.kr.wa, now) });
        t.card = style;
        state.ka = Cards.cleanAlbum({ ...(state.ka || {}), [style]: minDay((state.ka || {})[style], today) });
        return { state, ok: true, style, tier: info.to, cost: 0 };
    };
    // Předměty v libovolném počtu (i nad strop), peříčka a vejce do skladu (i nad 5, stejný zápis jako devEgg včetně re a look)
    const devGive = (input, today, { items = {}, feathers = 0, eggs = [] } = {}, now = Date.now()) => {
        let state = clone(input);
        const out = { d: today };
        const clean = cleanCounts(items, 100000);
        if (Object.keys(clean).length) out.i = clean;
        if (num(feathers, 1e6)) out.f = num(feathers, 1e6);
        let key = `dev|${now.toString(36)}`;
        for (let i = 2; has(state.g, key); i++) key = `dev|${now.toString(36)}-${i}`;
        if (out.i || out.f) state.g[key] = out;
        if (eggs.length) ensureSeed(state);
        eggs.forEach((spec, i) => {
            const id = `dev-${now.toString(36)}-${i}`;
            state.c[id] = devNewEgg(state, id, spec, today, 'sklad', now);
            state = devTaken(state, id, spec.look);
        });
        ensureDevice(state);
        return devDone(state, today, now);
    };

    // Prázdné hnízdo: co v něm je, nezmizí (vejce do skladu, dospělá do Sovího lesa, mladá sovička čeká u babičky)
    const devEmpty = (input, today, now = Date.now(), place = 'nest') => {
        const state = clone(input);
        const [id, c] = devNest(state, place);
        if (!c) return fail(input, place === 'krmitko' ? 'Krmítko už je prázdné.' : 'Hnízdo už je prázdné.');
        c.at = bump(c.at, now);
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
        const id = forest(input).find(f => canPlace(input, input.c[f], place));
        const result = id ? bringHome(input, id, today, now, place) : fail(input, place === 'krmitko' ? 'V lese není vánoční tvor.' : 'Soví les je prázdný.');
        return result.ok ? devDone(result.state, today, now) : result;
    };
    // Stavba (oddíl 25): postavit rozestavěné hnízdo celé hned (všechny zbylé kroky bez materiálu), nebo ho zbourat ('' = poslední
    // postavené), ať jde vyzkoušet víc hnízd i stavba od začátku; tvor ze zbouraného hnízda uhne (resolveNest), nic se neztratí.
    // Hnízdo stojí s hraničními klíči „místo|1“ až „místo|3“; poloviční klíče „místo|ka“ vedle nich nic nestojí, proto zůstanou.
    const devBuild = (input, today, now = Date.now()) => {
        const site = buildSite(input);
        if (!site) return fail(input, 'Všechna hnízda už stojí.');
        const state = clone(input);
        const before = state.bd || {};
        const bd = { ...before };
        for (let k = 1; k <= STAGE_COUNT / 2; k++) {
            const key = `${site}|${k}`;
            if (bd[key]) continue;
            bd[key] = today;
            // Materiál za kroky dostane zkouška zdarma: co etapa stojí navíc proti tomu, co už je zaplacené (poloviční klíč), se připíše
            // vývojářskou odměnou, ať zůstatek nespadne pod nulu
            const paid = before[`${key}a`] ? stageNeed(`${key}a`, before) : {};
            const add = Object.fromEntries(Object.entries(stageNeed(key)).map(([id, n]) => [id, n - (paid[id] || 0)]).filter(([, n]) => n > 0));
            if (Object.keys(add).length) state.g[`dev|stavba|${site}|${k}`] = { d: today, i: add };
        }
        state.bd = bd;
        return devDone(state, today, now);
    };
    // Celý domov, který se teď staví (oddíl 164): materiál zdarma pod stejným klíčem jako u hnízd, takže do účtu nic nejde
    const devBuildHome = (input, today, now = Date.now()) => {
        const id = homesToBuild(input)[0];
        if (!id) return fail(input, 'Žádný domov se nestaví.');
        let state = clone(input);
        for (let k = DomovStavba.homeStepsDone(state, id) + 1; k <= DomovStavba.HOME_STEPS; k++) {
            state.g[`dev|stavba|${id}|${k}`] = { d: today, i: DomovStavba.homeNeed(`${id}|${k}`) };
            const step = buildHome(state, today, id, '', now);
            if (!step.ok) return fail(input, step.reason);
            state = step.state;
        }
        return devDone(state, today, now);
    };
    const devUnbuild = (input, today, now = Date.now()) => {
        const site = [...SITES].reverse().find(p => stagesDone(input, p) > 0);
        if (!site) return fail(input, 'Žádné hnízdo se nestaví.');
        const state = clone(input);
        for (let k = 1; k <= STAGE_COUNT / 2; k++) { delete state.bd[`${site}|${k}`]; delete state.bd[`${site}|${k}a`]; delete state.g[`dev|stavba|${site}|${k}`]; }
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
    // Klíče objevů v c.fv: potřeba, a u druhého oblíbeného jídla (nest-predmety.js FAVS2, oddíl 138) hlad2
    const FAV_SECOND = 'hlad2';
    const FAV_KEYS = [...FAV_NEEDS, FAV_SECOND];
    const FAVS = {
        sycek: { hlad: 'brouci', nalada: 'micek-z-peri', fact: 'Sýček loví hodně velkého hmyzu a žížal, nejen myši. Často je sbírá přímo na zemi.' },
        pustik: { hlad: 'mysi-susenka', nalada: 'siska', fact: 'Puštík spolkne myš celou. Chlupy a kůstky, které nestráví, pak vyvrhne jako takzvaný vývržek.' },
        palena: { hlad: 'mysi-susenka', nalada: 'klubicko', fact: 'Rodina sov pálených uloví za rok i několik tisíc myší a hrabošů. Proto je lidé rádi vídají ve stodolách.' },
        kalous: { hlad: 'mysi-susenka', nalada: 'pericko-na-proutku', fact: 'Kalous ušatý loví skoro jen hraboše. Když je hrabošů hodně, vyvede i víc mláďat.' },
        pustovka: { hlad: 'mysi-susenka', nalada: 'zrcatko', fact: 'Kalous pustovka loví hraboše nízkým letem nad loukou a nad kořistí se umí na chvilku zastavit ve vzduchu.' },
        vyrecek: { hlad: 'brouci', nalada: 'zvonecek', fact: 'Výreček malý loví hlavně velký hmyz: kobylky, cvrčky a můry. Proto na zimu odlétá do Afriky, kde hmyzu nechybí.' },
        kulisek: { hlad: 'mysi-susenka', nalada: 'siska', fact: 'Kulíšek nejmenší si na zimu dělá zásoby: ulovené myšky schovává do dutin stromů.' },
        kralici: { hlad: 'brouci', nalada: 'klubicko', fact: 'Sýček králičí roztrousí kolem nory zvířecí trus. Přilákaní brouci pak přilezou sami, takže je nemusí honit.' },
        virginsky: { hlad: 'maso', nalada: 'siska', fact: 'Výr virginský loví zajíce, králíky, veverky, krysy i jiné ptáky. Zvládne kořist těžší, než je sám.' },
        brylaty: { hlad: 'mysi-susenka', nalada: 'zvonecek', fact: 'Puštík brýlatý loví hlavně hlodavce a jiné savce, ale i housenky, kraby a pavouky.' },
        americky: { hlad: 'brouci', nalada: 'pericko-na-proutku', fact: 'Výreček americký loví v létě hlavně hmyz: brouky, můry, cvrčky a cikády. V zimě přejde na myši a hraboše.' },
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
        sykora: { hlad: 'seminka', nalada: 'zvonecek', fact: 'Sýkora koňadra krmí mláďata hlavně housenkami. V zimě jí semínka, oříšky a lojové koule z krmítka.' },
        kos: { hlad: 'zizalky', nalada: 'siska', fact: 'Kos hledá na trávníku žížaly: zastaví se, nakloní hlavu a pak rychle klovne do země. Na podzim mu chutnají i bobule.' },
        vrabec: { hlad: 'seminka', nalada: 'micek-z-peri', fact: 'Vrabec domácí jí hlavně semínka a zrní, mláďata ale krmí hmyzem.' },
        cap: { hlad: 'rybicka', nalada: 'zrcatko', fact: 'Čáp bílý loví na loukách a v mokřadech žáby, hraboše, žížaly a velký hmyz, občas i rybu.' },
        vlastovka: { hlad: 'brouci', nalada: 'pericko-na-proutku', fact: 'Vlaštovka chytá hmyz jen v letu, nízko nad loukou nebo nad vodou. V letu se umí i napít.' },
        kachna: { hlad: 'rasy', nalada: 'bubliny', fact: 'Kachna divoká jí vodní rostliny, semínka a drobné živočichy. Pro potravu se ponoří hlavou pod vodu a ocas jí trčí nahoru.' },
        cervenka: { hlad: 'zizalky', nalada: 'zvonecek', fact: 'Červenka sbírá na zemi brouky, pavouky a žížaly. Na podzim jí i bobule.' },
        stehlik: { hlad: 'seminka', nalada: 'pericko-na-proutku', fact: 'Stehlík jí hlavně drobná semínka, nejradši z bodláků a štětek.' },
        sojka: { hlad: 'orisky', nalada: 'siska', fact: 'Sojka má nejradši žaludy a bukvice, v létě loví i hmyz.' },
        straka: { hlad: 'brouci', nalada: 'zrcatko', fact: 'Straka jí skoro všechno: hmyz, žížaly, semena i zbytky po lidech.' },
        strakapoud: { hlad: 'brouci', nalada: 'siska', fact: 'Strakapoud vytahuje zpod kůry larvy brouků dlouhým lepkavým jazykem. V zimě louská šišky.' },
        holub: { hlad: 'seminka', nalada: 'micek-z-peri', fact: 'Hřivnáč jí semena, zrní a lístky, na podzim i bukvice a žaludy. Vodu nasává a hlavu při pití nezvedá.' },
        brhlik: { hlad: 'orisky', nalada: 'klubicko', fact: 'Brhlík zaklíní oříšek do kůry a rozbije ho zobákem. Na podzim si semínka schovává do skulin.' },
        postolka: { hlad: 'mysi-susenka', nalada: 'pericko-na-proutku', fact: 'Poštolka loví hlavně hraboše, denně jich potřebuje čtyři až osm.' },
        havran: { hlad: 'brouci', nalada: 'siska', fact: 'Havran polní vytahuje silným zobákem z půdy larvy hmyzu a žížaly, na podzim rád jí i ořechy a obilí.' },
        krkavec: { hlad: 'maso', nalada: 'zrcatko', fact: 'Krkavec je všežravec a velmi hravý pták: v zimě se umí klouzat po zasněženém svahu na zádech jen tak pro radost.' },
        alkoun: { hlad: 'rybicka', nalada: 'bubliny', fact: 'Alkoun úzkozobý se potápí za malými rybkami, hlavně smáčky a sledi, a pod vodou kormidluje křídly.' },
        tlustozoby: { hlad: 'krevetky', nalada: 'bubliny', fact: 'Alkoun tlustozobý se potápí i přes sto metrů hluboko. Loví tam ryby, korýše a chobotnice.' },
        kvesal: { hlad: 'boruvky', nalada: 'zrcatko', fact: 'Kvesal jí hlavně plody vavřínovitých stromů, třeba planá avokáda velká jako olivy. Utrhne je v letu, když se na okamžik zastaví ve vzduchu.' },
        mandelik: { hlad: 'brouci', nalada: 'micek-z-peri', fact: 'Mandelík fialovoprsý loví na zemi brouky, štíry, stonožky i malé ještěrky. Vyhlíží je z větve a větší kořist o ni nejdřív otluče.' },
        mandarinka: { hlad: 'orisky', nalada: 'zvonecek', fact: 'Mandarinka má ráda bukvice a žaludy. Na jaře k nim přidá hmyz, plže a malé rybky.' },
        drozd: { hlad: 'zizalky', nalada: 'zvonecek', fact: 'Drozd stěhovavý rád hledá po ránu žížaly na trávnících a odpoledne zobá bobule a ovoce.' },
        cetie: { hlad: 'brouci', nalada: 'pericko-na-proutku', fact: 'Cetie jižní sbírá drobné broučky, mušky a pavoučky v hustém křoví podél potoků a rákosin.' },
        emu: { hlad: 'pampeliska', nalada: 'klubicko', fact: 'Emu je všežravec: spásá výhonky, květy, semena a plody a zobne i hmyz. Pro lepší trávení polyká drobné kamínky.' },
        tinama: { hlad: 'seminka', nalada: 'siska', fact: 'Tinama větší sbírá na zemi v pralese spadané plody, semena, bobule a občas i drobný hmyz.' },
        sokol: { hlad: 'maso', nalada: 'pericko-na-proutku', fact: 'Sokol stěhovavý loví středně velké ptáky přímo v letu po strmém střemhlavém útoku shora.' },
        kulik: { hlad: 'zizalky', nalada: 'micek-z-peri', fact: 'Kulík zlatý sbírá na vřesovištích a vlhkých loukách žížaly, brouky, larvy a na podzim i bobule.' },
        vlhovec: { hlad: 'seminka', nalada: 'zvonecek', fact: 'Vlhovec červenokřídlý jí v létě hlavně hmyz u vody a mimo hnízdní období velká hejna zobají semena.' },
        dudek: { hlad: 'kobylky', nalada: 'zrcatko', fact: 'Dudek chocholatý loví na pastvinách a v sadech krtonožky, cvrčky, kobylky a velké larvy brouků.' },
        vlha: { hlad: 'larvy', nalada: 'pericko-na-proutku', fact: 'Vlha pestrá loví v letu včely, vosy, čmeláky, vážky a další větší hmyz nad teplými loukami a pískovnami.' },
        modrinka: { hlad: 'seminka', nalada: 'zvonecek', fact: 'Sýkora modřinka v létě sbírá housenky, mšice a drobné larvy na špičkách větví, v zimě ráda navštěvuje krmítka se semínky.' },
        penkava: { hlad: 'seminka', nalada: 'zvonecek', fact: 'Pěnkava obecná sbírá po zemi hlavně semínka, bukvice a drobné plody, ale mláďata v hnízdě krmí housenkami.' },
        parukarka: { hlad: 'seminka', nalada: 'siska', fact: 'Sýkora parukářka sbírá v jehličnatých lesích drobný hmyz, pavouky i semínka smrků a borovic, která si schovává pod kůru.' },
        mlynarik: { hlad: 'brouci', nalada: 'micek-z-peri', fact: 'Mlynařík dlouhoocasý sbírá po větvích brouky a jiný drobný hmyz. Hnízdo ve tvaru koule vystýlá i více než tisícem pírek.' },
        zvonek: { hlad: 'seminka', nalada: 'zvonecek', fact: 'Zvonek zelený má silný kuželovitý zobák jako stvořený k louskání semínek, hlavně slunečnice a šípků.' },
        cizek: { hlad: 'seminka', nalada: 'pericko-na-proutku', fact: 'Čížek lesní si pochutnává na drobných semínkách olší, bříz a smrků, často se přitom věší hlavou dolů.' },
        dlask: { hlad: 'seminka', nalada: 'houpacka', fact: 'Dlask tlustozobý mohutným zobákem bez potíží rozlouskne i tvrdé pecky třešní a semena habrů.' },
        krivka: { hlad: 'seminka', nalada: 'pericko-na-proutku', fact: 'Křivka obecná zkříženými špičkami zobáku rozevírá šupiny smrkových šišek a vybírá z nich semínka.' },
        brkoslav: { hlad: 'boruvky', nalada: 'zvonecek', fact: 'Brkoslav severní je vyhlášený milovník bobulí — v zimě spořádá spoustu jeřabin a šípků.' },
        kralicek: { hlad: 'brouci', nalada: 'micek-z-peri', fact: 'Králíček obecný loví mezi jehličím drobné pavoučky, mšice a drobný hmyz po celý rok.' },
        kane: { hlad: 'zizalky', nalada: 'pericko-na-proutku', fact: 'Káně lesní loví hlavně hraboše, ale nepohrdne ani žížalami, brouky nebo drobnými plazy.' },
        orel: { hlad: 'rybicka', nalada: 'houpacka', fact: 'Orel mořský je výborný rybář. Nad rybníky a řekami číhá na ryby těsně pod hladinou.' },
        leguan: { hlad: 'boruvky', nalada: 'siska', fact: 'Dospělý leguán zelený je býložravec: pochutnává si na listech, květech a šťavnatém ovoci.' },
        rosnicka: { hlad: 'brouci', nalada: 'bubliny', fact: 'Rosnička zelená loví hlavně drobný hmyz, mouchy a komáry přímo na listech.' },
        zluva: { hlad: 'maliny', nalada: 'houpacka', fact: 'Žluva hajní loví hmyz v korunách stromů a v létě si přilepšuje sladkými plody, hlavně třešněmi a morušemi.' },
        spacek: { hlad: 'brouci', nalada: 'zrcatko', fact: 'Špaček obecný sbírá v trávě brouky, larvy a žížaly. Když dozrají třešně, slétá se na ně celé hejno.' },
        strizlik: { hlad: 'brouci', nalada: 'klubicko', fact: 'Střízlík obecný vybírá ze škvír, kořenů a hustého křoví pavouky a drobný hmyz.' },
        papuchalk: { hlad: 'rybicka', nalada: 'bubliny', fact: 'Papuchalk umí v zobáku udržet i víc než deset rybiček najednou: přidržuje je jazykem proti drsnému patru.' },
        kivi: { hlad: 'zizalky', nalada: 'siska', fact: 'Kivi loví v noci hlavně žížaly a brouky. Vyčmuchá je dírkami na samotné špičce zobáku.' },
        pav: { hlad: 'seminka', nalada: 'zrcatko', fact: 'Páv jí semínka, bobule, hmyz i drobné ještěrky. Rád se předvádí, i když si jen protahuje peří.' },
        kolibrik: { hlad: 'maliny', nalada: 'zvonecek', fact: 'Kolibřík potřebuje spoustu energie, a proto kromě sladkého nektaru loví i maličké mušky a pavoučky.' },
        husa: { hlad: 'mrkev', nalada: 'klubicko', fact: 'Husa se živí hlavně rostlinami: spásá trávu a byliny a nepohrdne ani sladkým kořínkem.' },
        labut: { hlad: 'rasy', nalada: 'bubliny', fact: 'Labuť velká hledá pod hladinou vodní rostliny a řasy díky svému dlouhému krku.' },
        pelikan: { hlad: 'rybicka', nalada: 'bubliny', fact: 'Pelikán nabere do vaku vodu i s rybami, pak vodu vytlačí ven a ryby spolkne.' },
        kakadu: { hlad: 'orisky', nalada: 'zrcatko', fact: 'Kakadu si silným zahnutým zobákem poradí i s tvrdými semeny a oříšky.' },
        ara: { hlad: 'orisky', nalada: 'micek-z-peri', fact: 'Ara ararauna miluje ořechy a tropické ovoce. Zobák mu zároveň pomáhá šplhat jako třetí noha.' },
        chameleon: { hlad: 'brouci', nalada: 'siska', fact: 'Chameleon chytá brouky a cvrčky dlouhým lepkavým jazykem, který vystřelí za zlomek vteřiny a je delší než celé jeho tělo.' },
        jesterka: { hlad: 'brouci', nalada: 'siska', fact: 'Ještěrka obecná je studenokrevný plaz: ráno se nejdřív vyhřívá na sluníčku, aby se zahřála a mohla rychle lovit hmyz.' },
        uzovka: { hlad: 'mysi-susenka', nalada: 'siska', fact: 'Užovka stromová loví hlavně myši a hraboše. Není jedovatá: kořist stiskne závity a spolkne ji celou.' },
        varan: { hlad: 'maso', nalada: 'micek-z-peri', fact: 'Varan krajkový jí skoro všechno, co najde: hmyz, ještěrky, vejce, ptáky i mrtvá zvířata. Potravu čichá rozeklaným jazykem.' },
        gekon: { hlad: 'brouci', nalada: 'siska', fact: 'Gekon leopardí loví po setmění cvrčky, brouky a pavouky. Přes den spí schovaný pod kamenem.' },
        agama: { hlad: 'brouci', nalada: 'zrcatko', fact: 'Agama vousatá jí hmyz, listy, květy i plody. Mladá loví hlavně hmyz, dospělá jí víc rostlin.' },
        kareta: { hlad: 'pampeliska', nalada: 'bubliny', fact: 'Zatímco mladá kareta loví i drobné mořské živočichy, dospělá kareta obrovská je téměř čistý býložravec a spásá mořskou trávu.' },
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
        hipogryf: { hlad: 'pampeliska', nalada: 'zvonecek', fact: 'Koně jsou býložravci a pampelišky jim chutnají. Na pastvě se pasou i 15 hodin denně, protože tráva má málo živin.' },
        krtnik: { hlad: 'zizalky', nalada: 'bubliny', fact: 'Žížaly žijí v podzemních chodbičkách a v noci zatahují pod zem spadané listí. Půdu tím provzdušňují a hnojí.' },
        beruska: { hlad: 'brouci', nalada: 'bubliny', fact: 'Slunéčko sedmitečné je užitečný dravec: i jako maličká larva spořádá spoustu mšic, které škodí rostlinám na zahradě.' },
        naga: { hlad: 'rybicka', nalada: 'zrcatko', fact: 'V indických a thajských bájích střeží nágové vodní prameny, jezera a chrámové schody, a proto jsou často zdobení motivy vln a lotosů.' },
        salamandra: { hlad: 'brouci', nalada: 'bubliny', fact: 'Skutečný mlok skvrnitý se dožívá přes dvacet let a na kůži má jasně žluté skvrny, které varují predátory.' },
        kokatrice: { hlad: 'seminka', nalada: 'zrcatko', fact: 'Středověké erby často zdobila kokatrice jako symbol bystrého zraku a strážkyně královských pokladů.' },
        wyverna: { hlad: 'rybicka', nalada: 'micek-z-peri', fact: 'V heraldických erbech se wyverna objevuje už od 12. století jako symbol síly, odvahy a ochrany hradů.' },
        amfisbaena: { hlad: 'zizalky', nalada: 'klubicko', fact: 'Jméno amfisbaena pochází z řečtiny a znamená „chodící oběma směry“, protože podle pověstí umí běžet vpřed i vzad.' },
        garuda: { hlad: 'maso', nalada: 'zvonecek', fact: 'V bájích je Garuda odvěký nepřítel hadů. I ve skutečné Indii žije dravec, který loví hlavně hady: orlík chocholatý.' },
        aruna: { hlad: 'datle', nalada: 'zrcatko', fact: 'Jméno Aruna je ze sanskrtu a znamená načervenalý, jako obloha těsně před východem slunce.' },
        cikavac: { hlad: 'maliny', nalada: 'bubliny', fact: 'Med vzniká z nektaru květů. Na jednu lžičku medu nasbírá nektar za celý život asi tucet včel.' },
        lochneska: { hlad: 'rybicka', nalada: 'bubliny', fact: 'V jezeře Loch Ness je víc vody než ve všech jezerech Anglie a Walesu dohromady. Hluboké je přes 220 metrů.' },
        jednorozec: { hlad: 'mrkev', nalada: 'zvonecek', fact: 'Narval má dlouhý stočený kel, který vypadá jako roh jednorožce. Je to zub a může měřit až tři metry.' },
        vazka: { hlad: 'brouci', nalada: 'bubliny', fact: 'Vážky mají jedny z nejostřejších očí v hmyzí říši a dokážou za letu lovit drobné mušky s neuvěřitelnou přesností.' },
        svetluska: { hlad: 'zizalky', nalada: 'zrcatko', fact: 'Světlo světlušek nehřeje: skoro všechna energie se mění přímo na světlo, zatímco žárovka většinu ztratí jako teplo.' },
        tarantule: { hlad: 'brouci', nalada: 'klubicko', fact: 'Sklípkan barevný mění během růstu barvu: mláďata jsou zářivě modrá, dospělci mají tyrkysovou hlavu a purpurový zadeček.' },
        rohac: { hlad: 'maliny', nalada: 'siska', fact: 'Dospělí roháči se živí sladkou mízou vytékající ze starých dubů a šťávou ze zralého ovoce.' },
        snek: { hlad: 'pampeliska', nalada: 'bubliny', fact: 'Hlemýžď zahradní má v ústech pásku zvanou radula s tisíci drobných zoubků, kterými strouhá měkké listy.' },
        rumenice: { hlad: 'seminka', nalada: 'zvonecek', fact: 'Ruměnice pospolná se ráda drží ve velkých skupinách u paty lip a živí se hlavně opadanými lipovými semínky.' },
        tesarik: { hlad: 'maliny', nalada: 'siska', fact: 'Sametově modrá barva tesaříka alpského pomáhá tomuto vzácnému broukovi splynout s kůrou starých horských buků.' },
        golias: { hlad: 'maliny', nalada: 'zvonecek', fact: 'Goliáš obrovský může vážit až jako dvě vajíčka nebo malý křeček, a přesto dokáže létat.' },
        chobotnice: { hlad: 'rybicka', nalada: 'klubicko', fact: 'Chobotnice karibská loví v noci kraby, krevety a malé rybky. Má výbornou paměť a umí otevřít i šroubovací sklenici.' },
        jezura: { hlad: 'brouci', nalada: 'klubicko', fact: 'Ježura jí mravence a termity. Nemá zuby, chytá je lepkavým jazykem, který vystrčí až 18 centimetrů daleko.' },
        konik: { hlad: 'krevetky', nalada: 'bubliny', fact: 'Mořský koník nemá žaludek, proto musí celý den nasávat trubkovitým rypáčkem drobné korýše a larvy garnátů.' },
        mlok: { hlad: 'zizalky', nalada: 'bubliny', fact: 'Mlok skvrnitý vyráží na lov hlavně v noci a po dešti, kdy v listí snadno najde žížaly, slimáky a drobné broučky.' },
        strasna: { hlad: 'brouci', nalada: 'bubliny', fact: 'Pralesnička strašná si v přírodě nevyrábí jed sama: látku batrachotoxin získává nejspíš z drobných broučků, které loví.' },
        dvoubarva: { hlad: 'brouci', nalada: 'pericko-na-proutku', fact: 'Pralesnička dvoubarevná je aktivní přes den a na vlhké pralesní půdě loví drobné mravence, termity a mušky.' },
        barvirska: { hlad: 'brouci', nalada: 'zrcatko', fact: 'Pralesnička barvířská patří k největším šípovým žábám: měří až pět centimetrů a loví mravence, broučky i drobné pavouky.' },
        trojbarva: { hlad: 'brouci', nalada: 'zvonecek', fact: 'Pralesnička trojbarvá žije u horských potoků v Ekvádoru. V kůži má látku epibatidin, kterou vědci zkoumali jako vzor pro nové léky proti bolesti.' },
        rohatka: { hlad: 'zizalky', nalada: 'siska', fact: 'Rohatka Boieova nehybně číhá zahrabaná ve spadaném listí a prudkým výpadem chytá velké brouky, pavouky i žížaly.' },
        yatagarasu: { hlad: 'datle', nalada: 'zrcatko', fact: 'V japonských pověstech provedl třínohý krkavec Yatagarasu prvního císaře Džimmu horskými průsmyky jako nebeský posel slunce.' },
        hydra: { hlad: 'rybicka', nalada: 'bubliny', fact: 'Souhvězdí Hydry je největší ze všech 88 na obloze. U nás je nejlépe vidět na jaře.' },
        bazilisek: { hlad: 'mysi-susenka', nalada: 'zrcatko', fact: 'Podle starých knih se bazilišek bál jen lasičky a kohoutího zakokrhání.' },
        ohnivak: { hlad: 'maliny', nalada: 'zvonecek', fact: 'V ruské pohádce Ohnivák nosí z carské zahrady zlatá jablka. Nejmladšímu careviči po něm zůstane v ruce zářivé pero.' },
        cinskydrak: { hlad: 'rybicka', nalada: 'klubicko', fact: 'Učenec Wang Fu popsal čínského draka podle devíti zvířat. Parohy má prý jako jelen a krk jako had.' },
        bennu: { hlad: 'rybicka', nalada: 'zrcatko', fact: 'Po Bennu pojmenovali vědci vyhynulou volavku. Znají ji jen podle kousku jediné kosti a byla nejspíš větší než dnešní volavky.' },
        dodo: { hlad: 'datle', nalada: 'siska', fact: 'Dodo měl v žaludku velký kámen, který mu pomáhal rozmělnit spadané ovoce a semena. Jeho nejbližší žijící příbuzný je holub nikobarský.' },
        origami: { hlad: 'seminka', nalada: 'micek-z-peri', fact: 'V Japonsku se říká, že kdo složí tisíc papírových jeřábů, tomu se splní jedno přání.' },
        // Božští tvorové (oddíl 180)
        pchanku: { hlad: 'kastany', nalada: 'siska', fact: 'Na některých starých čínských obrázcích drží Pchan-ku dláto a kladivo, protože dával světu tvar.' },
        kejhal: { hlad: 'seminka', nalada: 'zvonecek', fact: 'Staří Egypťané husy chovali a malovali je na stěny. Slavný obraz hus z Médúmu je starý asi 4 600 let.' },
        cheprer: { hlad: 'pampeliska', nalada: 'micek-z-peri', fact: 'Skuteční skarabové tlačí kuličku trusu zadníma nohama. Směr si v noci umí držet i podle Mléčné dráhy.' },
        motyl: { hlad: 'pampeliska', nalada: 'zrcatko', fact: 'Obsidián vzniká, když láva ztuhne tak rychle, že se v ní nestihnou vytvořit krystaly. Aztékové z něj leštili zrcadla.' },
        triceratops: { hlad: 'mrkev', nalada: 'micek-z-peri', fact: 'Triceratops měl v čelistech stovky zubů srovnaných do řad. Když se jeden obrousil, nahradil ho nový.' },
        stegosaurus: { hlad: 'pampeliska', nalada: 'klubicko', fact: 'Stegosaurus spásal nízké rostliny. Trhal je bezzubým zobákem, drobné zuby měl až vzadu v tlamě.' },
        brachiosaurus: { hlad: 'koprivy', nalada: 'siska', fact: 'Brachiosaurus neuměl žvýkat. Listí polykal vcelku a rozložily ho až bakterie ve střevech.' },
        archaeopteryx: { hlad: 'brouci', nalada: 'pericko-na-proutku', fact: 'Archaeopteryx měl v čelistech drobné ostré zuby. Nejspíš lovil hmyz a jiná malá zvířata.' },
        koi: { hlad: 'zizalky', nalada: 'bubliny', fact: 'Kapr koi jí rostliny, hmyz i červy. Hledá je ve dně a pomáhají mu při tom dva páry vousků.' },
        krevetka: { hlad: 'rasy', nalada: 'bubliny', fact: 'Krevetka skoro celý den spásá řasy a jemný povlak na kamenech a listech. V akváriu tak pomáhá s úklidem.' }
    };
    const { FAVS2 } = Predmety;
    const favOf = (sp, need) => (FAVS[sp] && FAVS[sp][need]) || '';
    // Oblíbená věc podle klíče v c.fv; všechny oblíbené věci druhu (u jídla i druhá), kolik jich je a který klíč věc má ('' = není oblíbená)
    const favAt = (sp, key) => (key === FAV_SECOND ? (FAVS2[sp] && FAVS2[sp].id) || '' : favOf(sp, key));
    const favTotal = (sp) => FAV_KEYS.filter(key => favAt(sp, key)).length;
    const favKeyOf = (sp, need, itemId) => FAV_KEYS.find(key => (key === FAV_SECOND ? 'hlad' : key) === need && favAt(sp, key) === itemId) || '';
    // Pravdivý fakt k oblíbenému jídlu ('' = k hračce a péči fakt není)
    const favFact = (sp, itemId) => (favOf(sp, 'hlad') === itemId ? FAVS[sp].fact : FAVS2[sp] && FAVS2[sp].id === itemId ? FAVS2[sp].fact : '');
    // Jak věc zní v „má nejradši …“ (nové věci mají ITEMS[…].likes, starší tady)
    const LIKES = { brouci: 'brouky', zizalky: 'žížalky', 'mysi-susenka': 'myší sušenky', krevetky: 'krevetkové kuličky', rasy: 'řasové kuličky', orisky: 'oříškové kuličky', boruvky: 'borůvkové kuličky', maliny: 'malinové kuličky', mrkev: 'mrkvové kuličky', koprivy: 'kopřivové kuličky', klubicko: 'klubíčko', 'pericko-na-proutku': 'peříčko na proutku', zvonecek: 'zvoneček' };
    const likesOf = (id) => (ITEMS[id] && (ITEMS[id].likes || LIKES[id])) || (ITEMS[id] ? ITEMS[id].name.toLowerCase() : '');
    // Co o oblíbených věcech hráč už ví: { hlad: 'rybicka', … } jen pro objevené (karta pak ukáže srdíčko „oblíbené“)
    // (klíče jako v c.fv, druhé oblíbené jídlo pod hlad2)
    const favsKnown = (c) => Object.fromEntries(FAV_KEYS.filter(key => c && c.fv && c.fv[key] && favAt(c.sp, key)).map(key => [key, favAt(c.sp, key)]));
    // Věc jen pro některé druhy (ITEMS[…].only): olejnička a leštidlo pro robota, písková koupel pro slepici a pštrosa…
    // a jídlo, které některé druhy nejedí (ITEMS[…].not, oddíl 138)
    const fitsSpecies = (itemId, sp) => { const item = ITEMS[itemId]; return !item || ((!item.only || item.only.includes(sp)) && !(item.not || []).includes(sp)); };
    const ONLY_FOR = { robot: 'robota Šroubka', slepice: 'slepici', pstros: 'pštrosa', tucnak: 'tučňáka' };
    const onlyText = (itemId, sp = '') => (!ITEMS[itemId].only && sp ? `${SPECIES[sp].short} tohle nejí.` : `${ITEMS[itemId].name} je jen pro ${ITEMS[itemId].only.map(sp => ONLY_FOR[sp] || SPECIES[sp].short.toLowerCase()).join(' a ')}.`);
    // Věci podle druhu, které občas přidá Kvíz dne a Dnešní otázky (jen ty, které se mladému tvorovi doma hodí)
    // (seznam je v nest-predmety.js, oddíl 138)
    const { SPECIES_ITEMS } = Predmety;
    const SPECIES_ITEM_CHANCE = 0.3;

    // Potřeby navíc (EXTRA_NEEDS): voda každý den, učení nejdřív 2 dny po posledním (asi 3× týdně), úklid po 4 dnech, v zimě teplo.
    // Jen mladý vylíhnutý tvor doma (ne vejce, ne dospělý, ne při hlídání). Nikdy se nepočítají do péče, růstu ani nemocí.
    const isWinter = (day) => isDay(day) && ['12', '01', '02'].includes(day.slice(5, 7));
    const youngAtHome = (c) => Boolean(c) && inHome(c) && Boolean(c.hatched) && !isAdult(c);
    // V zimě potřebuje něco každý mladý tvor doma kromě tučňáka (nest-skupiny.js, vysvětlí to hláška): teplo (winterCold), nebo pod
    // vodou odhrnout sníh z ledu (needOf 'zima' free: zdarma, stejné peříčko)
    const winterNeed = (c) => youngAtHome(c) && !winterWhy(c.sp);
    const winterCold = (c) => winterNeed(c) && !needOf('zima', c.sp).free;
    const WINTER_ITEMS = ['sala', 'decka'];
    // Miska s vodou podle druhu: jméno karty a fakt; null = nepije (robot by rezavěl)
    const WATER = {
        tucnak: { name: 'Ledová voda', fact: 'Tučňáci umí pít i slanou mořskou vodu. Sůl z těla vylučují žlázou nad očima.' },
        albatros: { name: 'Miska s vodou', fact: 'Albatros pije i mořskou vodu. Sůl navíc vylučuje žlázou a ta mu pak kape ze zobáku.' },
        axolotl: { name: 'Čerstvá voda', fact: 'Axolotl žije celý život ve vodě. Potřebuje čistou a chladnou vodu, v teplé mu není dobře.' },
        ptakopysk: { name: 'Čerstvá voda', fact: 'Ptakopysk tráví ve vodě velkou část dne a pod hladinou vydrží asi dvě minuty.' },
        chobotnice: { name: 'Čerstvá voda', fact: 'Chobotnice dýchá žábrami a má tři srdce: dvě pohánějí krev přes žábry a třetí do celého těla.' },
        kareta: { name: 'Mořská voda', fact: 'Kareta pije mořskou vodu. Přebytečnou sůl jí odvádějí žlázy u očí, takže na břehu vypadá, jako by plakala.' },
        koi: { name: 'Čerstvá voda', fact: 'Kapr koi dýchá žábrami kyslík rozpuštěný ve vodě. V teplé vodě je ho méně než ve studené.' },
        krevetka: { name: 'Čerstvá voda', fact: 'Krevetka dýchá žábrami, které má schované pod krunýřem.' },
        robot: { name: 'Olejíček', fact: 'Robot nepije vodu, rezavěl by. Kapka oleje do kloubů je pro něj jako doušek vody: všechno pak jde hladce.' }
    };
    const waterOf = (sp) => (has(WATER, sp) ? WATER[sp] : { name: 'Miska s vodou', fact: '' });
    const extraDue = (state, c, id, today) => {
        const x = EXTRA_NEEDS[id];
        if (x.winter && (!isWinter(today) || !winterNeed(c))) return false;
        if (x.home && !careOf(c)) return false;
        // Učení a úklid se počítají od vylíhnutí (první den po vylíhnutí ne), voda a zima hned
        const last = maxDay(c.done[id], x.every > 1 ? c.hatched : '');
        return !last || effDays(state, last, today) >= x.every;
    };
    // Seznam potřeb navíc pro tvora dnes: [{ id, label, action, done, icon, today, … }] (dnes splněné i ty, které dnes čekají)
    const extrasOf = (state, c, today) => {
        if (!youngAtHome(c) || inSit(state, today)) return [];
        const care = careOf(c);
        return Object.keys(EXTRA_NEEDS).filter(id => (c.done[id] === today && (!EXTRA_NEEDS[id].home || care)) || extraDue(state, c, id, today)).map(id => ({
            id, ...EXTRA_NEEDS[id], today: c.done[id] === today, ...(id === 'uklid' ? messInfo(state, c, today) : id === 'zima' ? needOf('zima', c.sp) : {}),
            ...(EXTRA_NEEDS[id].home ? { label: care.label, icon: care.icon, art: care.art, text: care.text, place: c.w } : {})
        }));
    };
    const winterJoke = (c, today) => (isWinter(today) && youngAtHome(c) ? winterWhy(c.sp) : '');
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
    // Voda, úklid (zdarma) a zima (pletená šála se nespotřebuje, dečka ano, pod vodou zdarma); učení jde přes learn (správná odpověď)
    const careExtra = (input, today, need, itemId = null, now = Date.now(), place = 'nest') => {
        if (!has(EXTRA_NEEDS, need) || need === 'uceni') return fail(input, 'Tohle teď nepotřebuje.');
        const start = extraStart(input, today, need, place);
        if (start.error) return fail(input, start.error);
        const { state, id, c } = start;
        const own = need === 'zima' ? needOf('zima', c.sp) : {};
        if (need === 'zima' && !own.free) {
            if (!itemId) return fail(input, 'Zahřeje pletená šála nebo dečka.');
            if (!WINTER_ITEMS.includes(itemId)) return fail(input, 'Tenhle předmět se sem nehodí.');
            if (!(balance(state).items[itemId] > 0)) return fail(input, 'Tenhle předmět nemáš.');
            if (!ITEMS[itemId].keep) useItem(state, itemId);
        } else if (itemId) return fail(input, 'Tohle jde bez předmětu.');
        c.done[need] = today;
        grant(state, `p|${id}|${today}|${need}`, today, { f: EXTRA_NEEDS[need].feathers });
        // Oblíbená péče v domově vrací větu o místě (nest-domovy.js careOf)
        const care = EXTRA_NEEDS[need].home ? careOf(c) : null;
        return { state: settle(state, today, now).state, ok: true, fact: care ? care.text : own.text || '' };
    };
    // Naučená věta (správná odpověď na otázku v Učení, nest-uceni-otazky.js): uloží se k tvorovi (c.ln, den → věta, posledních LEARN_KEEP) a tvor ji občas řekne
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
    const LEARN_ACT = 5;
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
        // Učení mláděte váží jako LEARN_ACT správných odpovědí v kvízu (2,5 bodu dne): přebije hračku či hraní pro radost (1 bod),
        // minihru (3 body) ne. Učení je u tvora nejvýš jednou za 2 dny a den dá nejvýš jednu jiskru ze hry (sparkTrait), takže
        // víc jisker nepřinese, jen napoví, kam dnešní jiskra půjde. Učení dospělého v lese (learnWisdom) zůstává za 1.
        addAct(state, today, 'm', LEARN_ACT);
        grant(state, `p|${id}|${today}|uceni`, today, { f: EXTRA_NEEDS.uceni.feathers });
        return { state: settle(state, today, now).state, ok: true };
    };
    // Co tvor umí říct (od nejnovějšího)
    const learnedFacts = (c) => Object.keys((c && c.ln) || {}).sort().reverse().map(day => c.ln[day]);

    // Výzdoba hnízda (a krmítka): ozdoby z Tržnice (ITEMS[…].deco = pozice, kam se hodí), kupují se jednou a nespotřebují se.
    // state.dz = { 'nest|vlevo': 'venecek', … }: každá pozice nejvýš jedna ozdoba, každá ozdoba v jednom místě nejvýš jednou.
    // Pozice jsou na okrajích dutiny (nest-ui.js DECO_AT), nikdy přes tvora ani přes ovládání.
    const DECO_SLOTS = ['nahore', 'vlevo', 'vpravo', 'mech-l', 'mech-r'];
    const DECO_IDS = Object.keys(ITEMS).filter(id => ITEMS[id].deco);
    const cleanDecor = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const [key, deco] of Object.entries(raw)) {
            const [place, slot] = key.split('|');
            if (!HOMES.includes(place) || isTajne(place) || !DECO_SLOTS.includes(slot) || !DECO_IDS.includes(deco) || !ITEMS[deco].deco.includes(slot)) continue;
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
        // Tajemné hnízdo je jen na zahřívání vejce, ozdoby patří do hnízda a domova
        if (isTajne(place)) return fail(input, 'Tady ozdoby nejsou. Zdobí se hnízdo a domov.');
        if (slot && !ITEMS[decoId].deco.includes(slot)) return fail(input, 'Sem se tahle ozdoba nehodí.');
        if (!(balance(input).items[decoId] > 0)) return fail(input, 'Tuhle ozdobu nemáš.');
        const state = clone(input);
        const dz = { ...(state.dz || {}) };
        for (const key of Object.keys(dz)) if (key.startsWith(`${place}|`) && dz[key] === decoId) delete dz[key];
        if (slot) dz[`${place}|${slot}`] = decoId;
        state.dz = dz;
        if (!Object.keys(dz).length) delete state.dz;
        state.dzAt = bump(state.dzAt, now);
        return { state, ok: true };
    };

    // --- Oddíl 23 (docs/SOVICKA.md): schopnosti tvorů – vlastnosti, obory, nápověda parťáka, talent a strážce, znamení, sériové číslo ---
    // Vše je jen bonus: nic nikdy neklesá, vynechaný den nic nebere a v soutěžích nic nepůsobí (nápověda parťáka jen v tréninku a 1× v Kvízu dne za bod méně, hintAllowed).
    // Vlastnosti (TRAITS): Moudrost, Odvaha, Hravost, Pouto, každá 1–5 pírek. Den s hotovou péčí (c.grown) dá tvorovi jiskry
    // (c.sk: den → písmena vlastností, '-' = den bez jiskry): jiskru ze hry podle toho, co hráč ten den hrál nejvíc (state.act, sparkTrait,
    // jen Moudrost, Odvaha, Hravost; den bez her žádnou), a jiskru Pouta za péči (poutoDay: každý POUTO_EVERY. den s péčí, nebo den
    // s velkou péčí: mazlení, oblíbené jídlo, lék). Nehraní tedy nic nedává (oddíl 23, změna 1. 12. 2026).
    // Pírko navíc za každých SPARK_COST jisker, povaha přidá 1 své vlastnosti, strop TRAIT_MAX a součet TRAITS_CAP. c.pk je nejvyšší
    // stav, který tvor už měl (podlaha, ani sloučení zařízení ho nesníží). Dospělý roste pomalu dál: 1 jiskra týdně jako parťák či strážce,
    // parťákovi navíc Pouto (nest-pouto.js; jeho pírka smějí i přes TRAITS_CAP).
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
    // o = dohrané odvážné hry (Bleskovka, Přežití, Boss, výzva, turnaj, Dobývání, Půlnoční výzva, dohraný Karetní duel za dvě, protože
    // trvá asi deset minut, docs/sovicka/85-karetni-duel.md 85.35), h a p = body za hraní a péči
    const ACT_KEEP = 21;
    const ACT_CAP = { m: 1000, o: 100, h: 200, p: 200 };
    const ACT_POINTS = { minihra: ['h', 3], hracka: ['h', 1], znovu: ['h', 1], pece: ['p', 1], mazleni: ['p', 2], jidlo: ['p', 1], lek: ['p', 2], spanek: ['p', 1], duel: ['o', 2] };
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
    // Do 30. 12. 2026 byly body péče společné pro celé hnízdo (state.act[den].p); dny z té doby se dorozhodnou postaru, ať nikdo o nic nepřijde
    const CARE_OWN_FROM = '2026-12-31';
    // Den Pouta: kolikátý den s péčí to je (od začátku počítání; dnešek jako by péče byla hotová), nebo velká péče v záznamu dne
    const poutoDay = (c, a, day) => {
        const nth = c.grown.filter(d => d >= sparkStart(c) && d < day).length + 1;
        return nth % POUTO_EVERY === 0 || carePoints(c, day) >= POUTO_CARE || (day < CARE_OWN_FROM && Boolean(a && (a.p || 0) >= POUTO_CARE));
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
        // Oddíl 47: učení dospělého v lese (c.mw správných odpovědí) dává jiskry Moudrosti (nest-partak.js learnSparks)
        out.m += learnSparks(c);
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
        const sum = () => TRAITS.reduce((s, t) => s + out[t], 0) - poutoExtra(c);
        for (const t of order) while (out[t] < raw[t] && sum() < TRAITS_CAP) out[t] += 1;
        return out;
    };
    const traitsOf = (state, c, id, today = '') => (c && c.hatched ? traitsFrom(sparkCounts(state, c, id, today, true), c, id) : null);
    // Postup k dalšímu pírku (okno Schopnosti, rozpracované pírko): šestiny 0–5 (jisker % SPARK_COST) ze stejných počtů jako traitsOf,
    // null = vlastnost už neroste: má TRAIT_MAX, součet dosáhl TRAITS_CAP, pírka drží podlaha c.pk nad počítáním, dospělý mimo les bez
    // role parťáka či strážce (ten neroste vůbec). Pouto dospělého roste jen parťákovi a má vlastní počítání (nest-pouto.js)
    const traitProgress = (state, c, id, today = '') => {
        if (!c || !c.hatched) return null;
        const counts = sparkCounts(state, c, id, today, true);
        const shown = traitsFrom(counts, c, id);
        const own = PERS_TRAIT[persOf(c, id)] || '';
        const adult = isAdult(c);
        const role = c.w === 'forest' && (partnerId(state) === id || guardianId(state) === id);
        const full = TRAITS.reduce((s, t) => s + shown[t], 0) - poutoExtra(c) >= TRAITS_CAP;
        return Object.fromEntries(TRAITS.map(t => {
            if (adult && t === 'p') return [t, poutoProgress(state, c, id, shown.p)];
            const raw = Math.min(TRAIT_MAX, 1 + Math.floor(counts[t] / SPARK_COST) + (t === own ? 1 : 0));
            // Moudrost dospělého v lese roste učením i bez role (oddíl 47, learnGrows)
            const stuck = full || shown[t] >= TRAIT_MAX || raw < shown[t] || (adult && !role && !(t === 'm' && learnGrows(c)));
            return [t, stuck ? null : counts[t] % SPARK_COST];
        }));
    };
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
        state[`${role}At`] = bump(state[`${role}At`], now);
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
    // Co parťák v tématu umí: { id, name, topic, stars, left } (left = kolikrát ještě dnes), jinak null.
    // opts.outside (jen trénink, app.js; Kvíz dne ne): s Moudrostí 4 i příbuzná témata, s 5 každé téma, mimo obor jednou denně
    // (stars 1, reach 'related' | 'any'; oddíl 47, nest-partak.js hintReach)
    const hintInfo = (state, topic, today, opts = {}) => {
        const id = partnerId(state);
        const c = id ? state.c[id] : null;
        const found = c ? oboryOf(c).find(o => o.topic === topic) : null;
        const reach = !found && c && opts && opts.outside === true ? hintReach(state, c, id, topic, today) : '';
        const obor = found || (reach ? { stars: 1 } : null);
        if (!obor) return null;
        return { id, name: c.name || SPECIES[c.sp].short, fem: !isMasc(c, state, id), topic, stars: obor.stars, left: Math.max(0, obor.stars - hintUsed(state, topic, today)), look: lookOf(c), phase: phaseOf(c), reach };
    };
    const useHint = (input, topic, today, opts = {}) => {
        const info = hintInfo(input, topic, today, opts);
        if (!info || !info.left) return fail(input, info ? 'Parťák už dnes v tomhle tématu pomohl.' : 'Tohle téma parťák neumí.');
        const state = clone(input);
        const used = state.np && state.np.d === today ? state.np.u : {};
        state.np = { d: today, u: { ...used, [topic]: (used[topic] || 0) + 1 } };
        return { state, ok: true, left: info.left - 1, id: info.id, name: info.name };
    };
    // Chytrý parťák (oddíl 47, nest-partak.js): přesnost podle Moudrosti, druhy rady, Přivolat parťáka (SUMMON_PLACES), pomoc mimo obor,
    // paměť chyb (c.pz), učení v lese jako jiskry Moudrosti (learnSparks) a oznámení nové dovednosti (moudrost-up, c.mn)
    const {
        PARTAK_ACCURACY, PARTAK_OBOR_BONUS, PARTAK_ACCURACY_MAX, ADVICE_TYPES, ADVICE_PLAN, ADVICE_WEIGHTS, ADVICE_CONF, ADVICE_MARK, PHRASES, REACTIONS,
        SUMMON_PLACES, SUMMON_GAP, SUMMON_MAX, TOPIC_FAMILIES, REACH_FROM, PARTAK_MEMORY_MAX, LEARN_PER_SPARK, partakAccuracy, adviceText, advise,
        reactionOf, summonAllowed, summonGap, summonPlan, relatedTopics, hintReach, knows, rememberMiss, advisorInfo, learnSparks, learnGrows,
        learnView, settleMoudrostUp, moudrostUpText, abilityLine, cleanPartak, mergePartak
    } = Partak.create({
        clone, fail, has, isAdult, isDay, isMasc, isObject, lookOf, phaseOf, rand, SPECIES, SPARK_COST, TRAIT_MAX, TOPIC_IDS, WISDOM_XP, WISDOM_REWARDS,
        partnerId, traitsOf, traitProgress
    });

    // Talent druhu: působí, když je dospělý strážcem hnízda (state.gd) a doma je mládě nebo vejce. Jen dárek do zásoby (předmět
    // nebo peříčka) pod pevným klíčem talent|…, nikdy v kvízu; nemoci, tolerance ani pravidla péče se nemění. Úroveň podle Pouta
    // strážce: ★ (1–2 pírka) jednou za 7 dní, ★★ (3–4) za 5 dní, ★★★ (5) za 4 dny (every = pevný rytmus vzácnějšího dárku).
    // Jeden společný rytmus pro všechny strážce (vyměnit strážce nezrychlí dárky). egg = jen s vejcem doma, jednou za každé vejce bez
    // ohledu na rytmus (oddíl 109).
    const TALENT_EVERY = { 1: 7, 2: 5, 3: 4 };
    const TALENTS = {
        sycek: { name: 'Soumračná lovkyně', text: 'Za soumraku najde mláděti žížalky.', brings: 'žížalky', gift: { i: { zizalky: 1 } } },
        pustik: { name: 'Noční hlídka', text: 'Pohlídá mláděti spánek a přinese mechový polštářek.', brings: 'mechový polštářek', gift: { i: { polstarek: 1 } } },
        palena: { name: 'Lovkyně myší', text: 'Uloví pro mládě myší sušenku.', brings: 'myší sušenku', gift: { i: { 'mysi-susenka': 1 } } },
        kalous: { name: 'Hřejivý hlouček', text: 'Kalousi nocují v hloučku. Přinese pletenou dečku na zahřátí.', brings: 'pletenou dečku', gift: { i: { decka: 1 } } },
        pustovka: { name: 'Luční lovkyně', text: 'Z louky přinese mláděti peříčko na proutku na hraní.', brings: 'peříčko na proutku', gift: { i: { 'pericko-na-proutku': 1 } } },
        vyrecek: { name: 'Lovkyně hmyzu', text: 'Nachytá cvrčky a kobylky: přinese misku s brouky.', brings: 'misku s brouky', gift: { i: { brouci: 1 } } },
        kulisek: { name: 'Pískací koncert', text: 'Zapíská mláděti písničku a přinese zvoneček na hraní.', brings: 'zvoneček', gift: { i: { zvonecek: 1 } } },
        kralici: { name: 'Syčení z nory', text: 'Kdo leze do nory, na toho zasyčí jako chřestýš. Mládě má klid a dostane mechový polštářek.', brings: 'mechový polštářek', gift: { i: { polstarek: 1 } } },
        virginsky: { name: 'Pevný stisk', text: 'Co sevře v drápech, to už nepustí. Přinese masíčko pro mládě.', brings: 'masíčko', gift: { i: { maso: 1 } } },
        brylaty: { name: 'Troufalá lovkyně', text: 'Troufne si i na větší kořist, než je sama. Přinese myší sušenku.', brings: 'myší sušenku', gift: { i: { 'mysi-susenka': 1 } } },
        americky: { name: 'Hadí úklid', text: 'Do hnízda přinese hady slepany, kteří vyjedí larvy. Pro mládě má hřebínek.', brings: 'hřebínek', gift: { i: { hrebinek: 1 } } },
        rousny: { name: 'Rozmrazovačka', text: 'Zmrzlou zásobu rozmrazí vlastním tělem: přinese myší sušenku.', brings: 'myší sušenku', gift: { i: { 'mysi-susenka': 1 } } },
        belavy: { name: 'Odvážná ochránkyně', text: 'U hnízda se ničeho nebojí. Přinese lampičku na dobrou noc.', brings: 'lampičku', gift: { i: { lampicka: 1 } } },
        krahujova: { name: 'Denní lovkyně', text: 'Loví i ve dne jako jestřáb: přinese misku s brouky.', brings: 'misku s brouky', gift: { i: { brouci: 1 } } },
        snezna: { name: 'Sněhová čistotka', text: 'Sněhově bílá sova ví, jak zůstat čistá. Přinese mláděti koupel.', brings: 'koupel', gift: { i: { koupel: 1 } } },
        bradaty: { name: 'Bystré uši', text: 'Slyší i myš pod sněhem. Najde ztracené klubíčko na hraní.', brings: 'klubíčko', gift: { i: { klubicko: 1 } } },
        vyr: { name: 'Pán noci', text: 'Největší sova Evropy má velká pírka. Nechá mláděti 4 peříčka.', brings: '4 peříčka', gift: { f: 4 } },
        blakiston: { name: 'Rybář u řeky', text: 'Číhá na břehu, kde řeka nezamrzla, a uloví mláděti rybičku.', brings: 'rybičku', gift: { i: { rybicka: 1 } } },
        trpaslici: { name: 'Lovec v kaktusu', text: 'Za soumraku nachytá můry a cvrčky: přinese misku s brouky.', brings: 'misku s brouky', gift: { i: { brouci: 1 } } },
        lednacek: { name: 'Střemhlavý skok', text: 'Skočí z větve do vody a uloví mláděti rybičku.', brings: 'rybičku', gift: { i: { rybicka: 1 } } },
        tukan: { name: 'Dlouhý zobák', text: 'Dlouhým zobákem dosáhne na ovoce i na konci tenkých větví. Přinese borůvkovou kuličku.', brings: 'borůvkovou kuličku', gift: { i: { boruvky: 1 } } },
        plamenak: { name: 'Cedič z laguny', text: 'Nacedí zobákem z vody krevetky: přinese krevetkovou kuličku.', brings: 'krevetkovou kuličku', gift: { i: { krevetky: 1 } } },
        sykora: { name: 'Šikovná akrobatka', text: 'Zavěšená hlavou dolů vyzobe semínka i z tenké větvičky. Přinese semínka.', brings: 'semínka', gift: { i: { seminka: 1 } } },
        kos: { name: 'Hledač žížal', text: 'Nakloní hlavu, zaposlouchá se a vytáhne ze země žížalky pro mládě.', brings: 'žížalky', gift: { i: { zizalky: 1 } } },
        vrabec: { name: 'Prachová koupel', text: 'Vyhrabe si důlek v písku a vykoupe se. Přinese mláděti pískovou koupel.', brings: 'pískovou koupel', gift: { i: { 'piskova-koupel': 1 } } },
        cap: { name: 'Lovec na louce', text: 'Vykračuje po louce a u potoka uloví mláděti rybičku.', brings: 'rybičku', gift: { i: { rybicka: 1 } } },
        vlastovka: { name: 'Lov v letu', text: 'Nízko nad loukou nachytá v letu hmyz: přinese misku s brouky.', brings: 'misku s brouky', gift: { i: { brouci: 1 } } },
        kachna: { name: 'Hlavou pod vodu', text: 'Ponoří hlavu pod hladinu a vyloví mláděti řasovou kuličku.', brings: 'řasovou kuličku', gift: { i: { rasy: 1 } } },
        cervenka: { name: 'U rýče', text: 'Počká, až někdo zaryje do země, a vytáhne pro mládě žížalky.', brings: 'žížalky', gift: { i: { zizalky: 1 } } },
        stehlik: { name: 'Sběrač z bodláků', text: 'Na bodláku se nepíchne a vyzobe z něj semínka pro mládě.', brings: 'semínka', gift: { i: { seminka: 1 } } },
        sojka: { name: 'Zásoba žaludů', text: 'Vyhrabe jednu ze svých skrýší a přinese oříškovou kuličku.', brings: 'oříškovou kuličku', gift: { i: { orisky: 1 } } },
        straka: { name: 'Kdo je to v zrcátku', text: 'Prohlédne se v zrcátku a pak ho donese mláděti.', brings: 'zrcátko', gift: { i: { zrcatko: 1 } } },
        strakapoud: { name: 'Kovárna na šišky', text: 'Zaklíní šišku do štěrbiny jako do svěráku a jednu nechá mláděti na hraní.', brings: 'šišku', gift: { i: { siska: 1 } } },
        holub: { name: 'Holubí mléko', text: 'Nakrmí mládě kašičkou z volete a z pole přinese kukuřičnou kuličku.', brings: 'kukuřičnou kuličku', gift: { i: { kukurice: 1 } } },
        brhlik: { name: 'Spíž v kůře', text: 'Sleze po kmeni hlavou dolů a vytáhne schovaná semínka.', brings: 'semínka', gift: { i: { seminka: 1 } } },
        postolka: { name: 'Třepotání na místě', text: 'Zastaví se ve vzduchu, zamíří a přinese mláděti myší sušenku.', brings: 'myší sušenku', gift: { i: { 'mysi-susenka': 1 } } },
        havran: { name: 'Chytrý sběrač', text: 'Vyorá zobákem ze země misku s brouky pro mládě.', brings: 'misku s brouky', gift: { i: { brouci: 1 } } },
        krkavec: { name: 'Bystrá hlava', text: 'Přinese ze skal masíčko a 2 peříčka.', brings: 'masíčko a 2 peříčka', gift: { f: 2, i: { maso: 1 } } },
        alkoun: { name: 'Hlubinný potápěč', text: 'Ponoří se křídly pod vlny a přinese rybičku.', brings: 'rybičku', gift: { i: { rybicka: 1 } } },
        tlustozoby: { name: 'Skok z útesu', text: 'Skočí z útesu do vln a přinese mláděti krevetkovou kuličku a 2 peříčka.', brings: 'krevetkovou kuličku a 2 peříčka', gift: { f: 2, i: { krevetky: 1 } } },
        kvesal: { name: 'Poklad z mlhy', text: 'Vyletí do korun mlžného lesa a přinese mláděti borůvkovou kuličku a 2 peříčka.', brings: 'borůvkovou kuličku a 2 peříčka', gift: { f: 2, i: { boruvky: 1 } } },
        mandelik: { name: 'Vzdušný tanec', text: 'Předvede let plný převalů a přinese mláděti misku s brouky a 2 peříčka.', brings: 'misku s brouky a 2 peříčka', gift: { f: 2, i: { brouci: 1 } } },
        mandarinka: { name: 'Plachty na vodě', text: 'Přepluje jezírko a z druhého břehu přinese mláděti oříškovou kuličku a 2 peříčka.', brings: 'oříškovou kuličku a 2 peříčka', gift: { f: 2, i: { orisky: 1 } } },
        drozd: { name: 'Ranní posluchač', text: 'Vyslechne žížalky v trávě a přinese je mláděti.', brings: 'žížalky', gift: { i: { zizalky: 1 } } },
        cetie: { name: 'Hlas z rákosí', text: 'Prozkoumá křoví u vody a přinese misku s brouky.', brings: 'misku s brouky', gift: { i: { brouci: 1 } } },
        emu: { name: 'Australský běžec', text: 'Proběhne rozlehlou step a přinese pampelišku a 2 peříčka.', brings: 'pampelišku a 2 peříčka', gift: { f: 2, i: { pampeliska: 1 } } },
        tinama: { name: 'Tichý pralesní sběrač', text: 'Najde pod listím semínka pro mládě.', brings: 'semínka', gift: { i: { seminka: 1 } } },
        sokol: { name: 'Střemhlavý let', text: 'Sletí jako blesk a přinese masíčko a 2 peříčka.', brings: 'masíčko a 2 peříčka', gift: { f: 2, i: { maso: 1 } } },
        kulik: { name: 'Severský poutník', text: 'Z vlhké louky přinese žížalky a 1 peříčko.', brings: 'žížalky a 1 peříčko', gift: { f: 1, i: { zizalky: 1 } } },
        vlhovec: { name: 'Strážce mokřadu', text: 'Nasbírá mezi stébly hrst semínek pro mládě.', brings: 'semínka', gift: { i: { seminka: 1 } } },
        dudek: { name: 'Korunovaný hledač', text: 'Na teplé louce nachytá kobylky a přidá 1 peříčko.', brings: 'kobylky a 1 peříčko', gift: { f: 1, i: { kobylky: 1 } } },
        vlha: { name: 'Duhový letec', text: 'Z vyhřáté pískovny přinese misku s brouky a 2 peříčka.', brings: 'misku s brouky a 2 peříčka', gift: { f: 2, i: { brouci: 1 } } },
        modrinka: { name: 'Modrá akrobatka', text: 'Z tenkých větviček vyzobe slunečnicová semínka a donese je do hnízda.', brings: 'semínka', gift: { i: { seminka: 1 } } },
        penkava: { name: 'Jarní zpěvulka', text: 'Na kraji louky vysbírá spadlá semínka a přinese je do hnízda.', brings: 'semínka', gift: { i: { seminka: 1 } } },
        parukarka: { name: 'Lesní chocholka', text: 'Ze smrkových šišek vylouská chutná semínka pro mládě.', brings: 'semínka', gift: { i: { seminka: 1 } } },
        mlynarik: { name: 'Sběrač pírek', text: 'Z jemných větviček přinese mláděti míček z peří.', brings: 'míček z peří', gift: { i: { 'micek-z-peri': 1 } } },
        zvonek: { name: 'Hledač slunečnic', text: 'U plotu i na krmítku najde semínka pro mládě.', brings: 'semínka', gift: { i: { seminka: 1 } } },
        cizek: { name: 'Strážce olší', text: 'Z olšových šištiček vyklepe semínka pro mládě.', brings: 'semínka', gift: { i: { seminka: 1 } } },
        dlask: { name: 'Louskáček pecek', text: 'V sadu rozlouskne tvrdé pecky a přinese semínka.', brings: 'semínka', gift: { i: { seminka: 1 } } },
        krivka: { name: 'Otvírač šišek', text: 'Zkříženým zobákem vyloupne ze šišky semínka pro mládě.', brings: 'semínka', gift: { i: { seminka: 1 } } },
        brkoslav: { name: 'Sběrač jeřabin', text: 'Ze zimního keře přinese zralé bobule.', brings: 'borůvky', gift: { i: { boruvky: 1 } } },
        kralicek: { name: 'Zlatý průzkumník', text: 'Mezi smrkovým jehličím najde drobné brouky.', brings: 'brouky', gift: { i: { brouci: 1 } } },
        kane: { name: 'Bystrý hlídač', text: 'Z výšky nad loukou zahlédne potravu.', brings: 'žížalky', gift: { i: { zizalky: 1 } } },
        orel: { name: 'Král rybníků', text: 'Nad hladinou uloví čerstvou rybičku.', brings: 'rybičku', gift: { i: { rybicka: 1 } } },
        leguan: { name: 'Hledač bobulí', text: 'Z větví pralesa přinese sladké bobule.', brings: 'borůvky', gift: { i: { boruvky: 1 } } },
        rosnicka: { name: 'Věštkyně deště', text: 'Na listu u rákosí chytí drobné broučky.', brings: 'brouky', gift: { i: { brouci: 1 } } },
        zluva: { name: 'Sladká koruna', text: 'Z vršku stromu přinese sladké plody.', brings: 'maliny', gift: { i: { maliny: 1 } } },
        spacek: { name: 'Sběrač v trávě', text: 'Projde celý trávník a najde brouky.', brings: 'brouky', gift: { i: { brouci: 1 } } },
        strizlik: { name: 'Průzkumník škvír', text: 'Vleze i do nejužší škvíry mezi kořeny a najde tam brouky.', brings: 'brouky', gift: { i: { brouci: 1 } } },
        papuchalk: { name: 'Lovec z útesu', text: 'Ponoří se do chladných vln a přinese mláděti rybičku.', brings: 'rybičku', gift: { i: { rybicka: 1 } } },
        kivi: { name: 'Noční čmuchal', text: 'Vyčmuchá v mechu čerstvé žížalky pro mládě.', brings: 'žížalky', gift: { i: { zizalky: 1 } } },
        pav: { name: 'Královské pírko', text: 'Nechá mláděti zářivé pírko a 3 peříčka navíc.', brings: '3 peříčka a zrcátko', gift: { f: 3, i: { zrcatko: 1 } } },
        kolibrik: { name: 'Sladký nektar', text: 'Rychle obletí louku a přinese mláděti maliny.', brings: 'maliny', gift: { i: { maliny: 1 } } },
        husa: { name: 'Cestovatelka', text: 'Na cestě za sluníčkem nasbírá mláděti semínka.', brings: 'semínka', gift: { i: { seminka: 1 } } },
        labut: { name: 'Klidný rybník', text: 'Vytáhne z průzračné vody čerstvé řasy.', brings: 'řasy', gift: { i: { rasy: 1 } } },
        pelikan: { name: 'Plný vak', text: 'V obřím vaku přinese mláděti rovnou rybičku.', brings: 'rybičku', gift: { i: { rybicka: 1 } } },
        kakadu: { name: 'Veselý tanec', text: 'Zatřese chocholkou a najde mláděti oříšky.', brings: 'oříšky', gift: { i: { orisky: 1 } } },
        ara: { name: 'Třpyt pralesa', text: 'Sletí pro sladké ovoce a přinese mláděti míček z peří.', brings: 'míček z peří', gift: { i: { 'micek-z-peri': 1 } } },
        chameleon: { name: 'Mistr proměn', text: 'Při přechodu mezi listím a větvemi najde misku s brouky.', brings: 'misku s brouky', gift: { i: { brouci: 1 } } },
        jesterka: { name: 'Sluneční vyhřívání', text: 'Na prosluněné mezi pochytá brouky pro mládě.', brings: 'misku s brouky', gift: { i: { brouci: 1 } } },
        uzovka: { name: 'Lezkyně bez rukou', text: 'Vyšplhá i po holém kmeni a přinese mláděti myší sušenku.', brings: 'myší sušenku', gift: { i: { 'mysi-susenka': 1 } } },
        varan: { name: 'Pán stromů', text: 'Z koruny blahovičníku sleze s masíčkem pro mládě.', brings: 'masíčko', gift: { i: { maso: 1 } } },
        gekon: { name: 'Noční lovec', text: 'Po setmění uloví mezi kameny brouky pro mládě a přinese 2 peříčka.', brings: 'misku s brouky a 2 peříčka', gift: { f: 2, i: { brouci: 1 } } },
        agama: { name: 'Mávání na pozdrav', text: 'Zamává přední nohou a přinese mláděti misku s brouky.', brings: 'misku s brouky', gift: { i: { brouci: 1 } } },
        kareta: { name: 'Mořský proud', text: 'Z trávy nad pláží přinese pampelišku a 2 peříčka.', brings: 'pampelišku a 2 peříčka', gift: { f: 2, i: { pampeliska: 1 } } },
        dracek: { name: 'Teplý dech', text: 'Dýchne do hnízda a přidá pletenou dečku na zahřátí.', brings: 'pletenou dečku', gift: { i: { decka: 1 } } },
        fenix: { name: 'Z popela', text: 'Jednou za měsíc přinese lékárničku, která vyléčí jakoukoli nemoc.', brings: 'lékárničku na každou nemoc', gift: { i: { lekarnicka: 1 } }, every: 30 },
        axolotl: { name: 'Dorůstání', text: 'Jednou za dva týdny přinese vitamíny: mládě vyroste o den navíc.', brings: 'vitamíny na rychlejší růst', gift: { i: { vitaminy: 1 } }, every: 14 },
        tucnak: { name: 'Otužilec', text: 'Koupel ve studené vodě mu nevadí. Přinese mláděti koupel.', brings: 'koupel', gift: { i: { koupel: 1 } } },
        robot: { name: 'Opravář', text: 'Spraví rozbitou hračku: přinese zvoneček na hraní.', brings: 'zvoneček', gift: { i: { zvonecek: 1 } } },
        raptor: { name: 'Rychlé nohy', text: 'Doběhne z lesa s dárkem: 3 peříčka a klubíčko.', brings: '3 peříčka a klubíčko', gift: { f: 3, i: { klubicko: 1 } } },
        pterodaktyl: { name: 'Rybář z mělčin', text: 'Prolétne nad vodou a přinese mláděti rybičku.', brings: 'rybičku', gift: { i: { rybicka: 1 } } },
        albatros: { name: 'Dalekoletec', text: 'Z dalekých letů nad mořem přinese 4 peříčka.', brings: '4 peříčka', gift: { f: 4 } },
        slepice: { name: 'Kvočna', text: 'Jednou za vejce přinese teplý kámen: vejce se vylíhne o den dřív.', brings: 'teplý kámen na rychlejší líhnutí', gift: { i: { 'teply-kamen': 1 } }, egg: true },
        pstros: { name: 'Obří krok', text: 'Doběhne mláděti pro semínka.', brings: 'semínka', gift: { i: { seminka: 1 } } },
        ptakopysk: { name: 'Noční potápěč', text: 'Pod vodou najde krevetky: přinese krevetkovou kuličku.', brings: 'krevetkovou kuličku', gift: { i: { krevetky: 1 } } },
        hyl: { name: 'Zimní zpěváček', text: 'Ze smrku přinese mláděti šišku na hraní.', brings: 'šišku', gift: { i: { siska: 1 } } },
        zelvicka: { name: 'Pro štěstí', text: 'Najde čtyřlístek pro štěstí a s ním 6 peříček.', brings: 'čtyřlístek a 6 peříček', gift: { f: 6 } },
        noh: { name: 'Z dalekých ostrovů', text: 'Přiletí z dalekých ostrovů s datlemi a 3 peříčky.', brings: 'datle a 3 peříčka', gift: { f: 3, i: { datle: 1 } } },
        hipogryf: { name: 'Cval oblaky', text: 'Docválá z oblak s pampeliškou a 3 peříčky.', brings: 'pampelišku a 3 peříčka', gift: { f: 3, i: { pampeliska: 1 } } },
        krtnik: { name: 'Na čtvrté pípnutí', text: 'Vyleze zpod kamene přesně na čas se žížalkami a 3 peříčky.', brings: 'žížalky a 3 peříčka', gift: { f: 3, i: { zizalky: 1 } } },
        beruska: { name: 'Strážkyně louky', text: 'Přinese mláděti misku s brouky a 2 peříčka pro štěstí.', brings: 'misku s brouky a 2 peříčka', gift: { f: 2, i: { brouci: 1 } } },
        naga: { name: 'Strážkyně pramenů', text: 'Vynese z posvátné řeky rybičku a 3 peříčka.', brings: 'rybičku a 3 peříčka', gift: { f: 3, i: { rybicka: 1 } } },
        salamandra: { name: 'Teplo krbu', text: 'Zahřeje hnízdo a přinese misku s brouky a 3 peříčka.', brings: 'misku s brouky a 3 peříčka', gift: { f: 3, i: { brouci: 1 } } },
        kokatrice: { name: 'Královská hlídka', text: 'Ostražitě pohlídá hnízdo a přinese semínka a 3 peříčka.', brings: 'semínka a 3 peříčka', gift: { f: 3, i: { seminka: 1 } } },
        wyverna: { name: 'Pán oblaků', text: 'Sletí z věže s rybičkou a 3 peříčky.', brings: 'rybičku a 3 peříčka', gift: { f: 3, i: { rybicka: 1 } } },
        amfisbaena: { name: 'Dvojí zrak', text: 'Hlídá oba směry najednou a přinese žížalky a 3 peříčka.', brings: 'žížalky a 3 peříčka', gift: { f: 3, i: { zizalky: 1 } } },
        garuda: { name: 'Křídla jako slunce', text: 'Sletí z himálajského štítu s masíčkem a 3 peříčky.', brings: 'masíčko a 3 peříčka', gift: { f: 3, i: { maso: 1 } } },
        aruna: { name: 'Vozataj úsvitu', text: 'Přiveze s ranními červánky datle a 3 peříčka.', brings: 'datle a 3 peříčka', gift: { f: 3, i: { datle: 1 } } },
        cikavac: { name: 'Noční let pro med', text: 'Přinese ve vaku sladkou malinovou kuličku a 3 peříčka.', brings: 'malinovou kuličku a 3 peříčka', gift: { f: 3, i: { maliny: 1 } } },
        lochneska: { name: 'Vlna z hlubin', text: 'Vyloví z jezera rybičku a 3 peříčka.', brings: 'rybičku a 3 peříčka', gift: { f: 3, i: { rybicka: 1 } } },
        jednorozec: { name: 'Kouzelný roh', text: 'Najde na pasece mrkvovou kuličku a 3 peříčka.', brings: 'mrkvovou kuličku a 3 peříčka', gift: { f: 3, i: { mrkev: 1 } } },
        vazka: { name: 'Let nad vodou', text: 'Přinese z rákosí misku s brouky a 2 peříčka.', brings: 'misku s brouky a 2 peříčka', gift: { f: 2, i: { brouci: 1 } } },
        svetluska: { name: 'Lucernička', text: 'Posvítí si v noci na cestu a donese žížalky a 2 peříčka.', brings: 'žížalky a 2 peříčka', gift: { f: 2, i: { zizalky: 1 } } },
        tarantule: { name: 'Hedvábný kokon', text: 'Přinese z úkrytu misku s brouky a klubíčko na hraní.', brings: 'misku s brouky a klubíčko', gift: { i: { brouci: 1, klubicko: 1 } } },
        rohac: { name: 'Síla dubu', text: 'Ze starého dubu snese sladké maliny a 2 peříčka.', brings: 'maliny a 2 peříčka', gift: { f: 2, i: { maliny: 1 } } },
        snek: { name: 'Pomalý poutník', text: 'Z rosy na louce přinese pampelišku a 2 peříčka.', brings: 'pampelišku a 2 peříčka', gift: { f: 2, i: { pampeliska: 1 } } },
        rumenice: { name: 'Sluneční hlídka', text: 'U kmene lípy najde semínka a 2 peříčka.', brings: 'semínka a 2 peříčka', gift: { f: 2, i: { seminka: 1 } } },
        tesarik: { name: 'Modrý klenot', text: 'Z horského buku donese šišku a 2 peříčka.', brings: 'šišku a 2 peříčka', gift: { f: 2, i: { siska: 1 } } },
        golias: { name: 'Silák pralesa', text: 'Donese sladké maliny a 3 peříčka.', brings: 'maliny a 3 peříčka', gift: { f: 3, i: { maliny: 1 } } },
        chobotnice: { name: 'Mistr převleků', text: 'Z korálového útesu přinese rybičku a 2 peříčka.', brings: 'rybičku a 2 peříčka', gift: { f: 2, i: { rybicka: 1 } } },
        jezura: { name: 'Lepkavý jazyk', text: 'Vyčmuchá mraveniště a přinese misku s brouky a 2 peříčka.', brings: 'misku s brouky a 2 peříčka', gift: { f: 2, i: { brouci: 1 } } },
        konik: { name: 'Strážce chaluh', text: 'Mezi mořskými řasami uloví krevetkovou kuličku a 2 peříčka.', brings: 'krevetkovou kuličku a 2 peříčka', gift: { f: 2, i: { krevetky: 1 } } },
        mlok: { name: 'Lesní potůček', text: 'Po jarním dešti přinese od potoka žížalky a 2 peříčka.', brings: 'žížalky a 2 peříčka', gift: { f: 2, i: { zizalky: 1 } } },
        strasna: { name: 'Zlatá kapka', text: 'V pralesním podrostu najde misku s brouky a 2 peříčka.', brings: 'misku s brouky a 2 peříčka', gift: { f: 2, i: { brouci: 1 } } },
        dvoubarva: { name: 'Pralesní skok', text: 'Z vlhkých listů přinese misku s brouky a 2 peříčka.', brings: 'misku s brouky a 2 peříčka', gift: { f: 2, i: { brouci: 1 } } },
        barvirska: { name: 'Kobaltová stráž', text: 'U pralesní tůňky najde misku s brouky a zrcátko.', brings: 'misku s brouky a zrcátko', gift: { i: { brouci: 1, zrcatko: 1 } } },
        trojbarva: { name: 'Hbitý skokan', text: 'Od horského potoka přinese misku s brouky a 2 peříčka.', brings: 'misku s brouky a 2 peříčka', gift: { f: 2, i: { brouci: 1 } } },
        rohatka: { name: 'Královna listí', text: 'Pod spadanými listy najde žížalky a 2 peříčka.', brings: 'žížalky a 2 peříčka', gift: { f: 2, i: { zizalky: 1 } } },
        yatagarasu: { name: 'Posel slunce', text: 'Ze sluneční svatyně přinese sladké datle a 3 peříčka.', brings: 'datle a 3 peříčka', gift: { f: 3, i: { datle: 1 } } },
        hydra: { name: 'Víc hlav víc ví', text: 'Z bažiny přinese rybičku a 3 peříčka.', brings: 'rybičku a 3 peříčka', gift: { f: 3, i: { rybicka: 1 } } },
        bazilisek: { name: 'Korunovaný strážce', text: 'Z hradeb přinese myší sušenku a 3 peříčka.', brings: 'myší sušenku a 3 peříčka', gift: { f: 3, i: { 'mysi-susenka': 1 } } },
        ohnivak: { name: 'Zářivé pero', text: 'Jeho pero svítí jako lampička: přinese lampičku a 3 peříčka.', brings: 'lampičku a 3 peříčka', gift: { f: 3, i: { lampicka: 1 } } },
        cinskydrak: { name: 'Pán deště', text: 'Přivolá teplý déšť: přinese koupel a 3 peříčka.', brings: 'koupel a 3 peříčka', gift: { f: 3, i: { koupel: 1 } } },
        bennu: { name: 'Načesaná chocholka', text: 'Rád se upravuje: přinese hřebínek a 3 peříčka.', brings: 'hřebínek a 3 peříčka', gift: { f: 3, i: { hrebinek: 1 } } },
        dodo: { name: 'Sběrač plodů', text: 'Z ostrovního lesa přinese oříškovou kuličku a 3 peříčka.', brings: 'oříškovou kuličku a 3 peříčka', gift: { f: 3, i: { orisky: 1 } } },
        origami: { name: 'Šikovné sklady', text: 'Vyrobí novou hračku: přinese peříčko na proutku a 3 peříčka.', brings: 'peříčko na proutku a 3 peříčka', gift: { f: 3, i: { 'pericko-na-proutku': 1 } } },
        pchanku: { name: 'Silné paže', text: 'Zvedne nebe i strom: přinese šišku a 3 peříčka.', brings: 'šišku a 3 peříčka', gift: { f: 3, i: { siska: 1 } } },
        kejhal: { name: 'Ranní budíček', text: 'Vítá každé ráno: přinese zvoneček a 3 peříčka.', brings: 'zvoneček a 3 peříčka', gift: { f: 3, i: { zvonecek: 1 } } },
        cheprer: { name: 'Kutálení', text: 'Cokoli kulatého přikutálí: přinese míček z peří a 3 peříčka.', brings: 'míček z peří a 3 peříčka', gift: { f: 3, i: { 'micek-z-peri': 1 } } },
        motyl: { name: 'Černé zrcadlo', text: 'V jeskyni najde kousek obsidiánu a vyleští ho: přinese zrcátko a 3 peříčka.', brings: 'zrcátko a 3 peříčka', gift: { f: 3, i: { zrcatko: 1 } } },
        triceratops: { name: 'Tři rohy', text: 'Rohem setřese z keře maliny a 3 peříčka.', brings: 'maliny a 3 peříčka', gift: { f: 3, i: { maliny: 1 } } },
        stegosaurus: { name: 'Desky na slunci', text: 'Když se vyhřívá na mýtině, najde pampelišku a 3 peříčka.', brings: 'pampelišku a 3 peříčka', gift: { f: 3, i: { pampeliska: 1 } } },
        brachiosaurus: { name: 'Dlouhý krk', text: 'Z koruny vysokého stromu sundá šišku a 3 peříčka.', brings: 'šišku a 3 peříčka', gift: { f: 3, i: { siska: 1 } } },
        archaeopteryx: { name: 'Starobylá křídla', text: 'Doplachtí z větve s miskou brouků a 3 peříčky.', brings: 'misku s brouky a 3 peříčka', gift: { f: 3, i: { brouci: 1 } } },
        koi: { name: 'Vousky ve dně', text: 'Vousky najde ve dně žížalky a 2 peříčka.', brings: 'žížalky a 2 peříčka', gift: { f: 2, i: { zizalky: 1 } } },
        krevetka: { name: 'Úklid pod vodou', text: 'Obere z oblázků řasy a najde mezi nimi 3 peříčka.', brings: 'řasy a 3 peříčka', gift: { f: 3, i: { rasy: 1 } } }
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
    // Postup k další hvězdičce, věta „Jako strážce by nosil…“, dnešní péče pro Pouto a oznámení „Talent zesílil“ (nest-talent.js)
    const { TALENT_FROM, addCare, carePoints, careToday, cleanCare, mergeCare, rhythmText, cleanTalent, mergeTalent, settleTalentUp, talentLine, talentNext, talentView } = Talent.create({
        guardianId: (...args) => guardianId(...args), isAdult, isDay, isMasc, isObject, NEEDS, num, POUTO_CARE, TALENT_EVERY, TALENTS, talentStars,
        traitProgress, traitsOf
    });
    // Oddíl 135: výchova z jídla a hraček (nest-vychova.js)
    const { chooseVychova, cleanVychova, duelVychova, forgetInfo, forgetVychova, itemTeaches, mergeVychova, noteVychova, reopenVychova, seeVychova, settleVychova, shiftVychova, vychovaNews, vychovaOf, vychovaWaiting, vychovaWaits } = Vychova.create({
        balance, bezVychovy: (c) => Boolean(SPECIES[c.sp] && SPECIES[c.sp].divine), clone, fail, growOf, growth, isDay, isObject, persOf, phaseOf, useItem
    });
    // Oddíl 137: přání dne (nest-prani-dne.js)
    const { PRANI_DNE_F, PRANI_DNE_KINDS, autoriPohadek, carePraniDne, cleanPraniDne, dropPraniDne, mergePraniDne, petPraniDne, praniDne, settlePraniDne, shiftPraniDne, splnPraniDne } = PraniDne.create({
        addDays, balance, clone, ensureSeed, fail, fitsSpecies, grant, has, hash, HOMES, ID, inBase, inSit, isAdult, isDay, isMasc, isObject, isWaterSp, itemTeaches, ITEMS,
        maxDay, needsOf, phaseOf, rand, sickList, vychovaOf
    });
    // Oddíl 138: vitrína nálezů (nest-nalezy.js)
    const { NALEZY, NALEZY_IDS, NALEZY_REWARD, NALEZ_FIRST, NALEZ_CHANCE, NALEZ_SURE, cleanNalezy, dropNalezy, mergeNalezy, nalezArt, nalezyDone, nalezyView, noteNalezy, settleNalezy, shiftNalezy } = Nalezy.create({
        addDays, ART, ensureSeed, has, hash, HOMES, ID, isDay, isObject, rand, SPECIES
    });
    // Pouto dospělého parťáka (oddíl 85.21, nest-pouto.js): jiskra za hraní nejvýš jednou za 7 dní, pírka i přes strop součtu
    const { PARTNER_FROM, cleanPouto, mergePouto, poutoExtra, poutoNext, poutoProgress, settlePouto, shiftPouto } = Pouto.create({
        addDays, dayNum, has, isAdult, isDay, isObject, maxDay, num, PERS_TRAIT, persOf, ROLE_SPARK_DAYS, SPARK_COST, sparkCounts, TALENTS, talentStars,
        TRAIT_MAX, traitsOf, validHelper
    });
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
        // Kvočna: dárek za každé hlídané vejce, které ho ještě nedostalo, bez odstupu mezi dárky (oddíl 109). Ostatní společným rytmem
        const last = lastTalent(state);
        if (!talent.egg && last && dayNum(today) - dayNum(last) < talent.every) return;
        const keys = !talent.egg ? [`talent|${today}`] : kids.filter(id => !state.c[id].hatched && !hatchReady(state.c[id])).map(id => `talent|${id}`.slice(0, 90));
        const got = { items: {}, feathers: 0 };
        for (const key of keys) {
            if (has(state.g, key)) continue;
            // Strážce k dárku přinese i chomáček vlny na stavbu (oddíl 25)
            const gift = clone(TALENTS[g.sp].gift);
            addMats(state, gift, today, ['vlna'], 'strazce');
            const out = grant(state, key, today, gift);
            if (!out) continue;
            state.tl = today;
            got.feathers += out.f || 0;
            for (const [item, n] of Object.entries(out.i || {})) got.items[item] = (got.items[item] || 0) + n;
        }
        if (got.feathers || Object.keys(got.items).length) events.push({ kind: 'talent', id: gid, ...got });
    };
    // Strážce a hravé sovy, které jdou vidět (docs/sovicka/47-schopnosti-k-necemu.md; nest-strazce.js): Odvaha strážce (paraziti,
    // nepořádek napůl, nemoc o den později), Hravost strážce (Nálada za hráče), nálezy hravých sov v lese, oznámení nové dovednosti
    const {
        FIND_CHANCE, FIND_ITEMS, FIND_MIN, GUARD_KEEP, PLAY_EVERY, SKILL_LEVELS, STRAZCE_FROM, claimFind, cleanStrazce, cleanStrazceState, forestFind,
        guardDays, guardDirt, guardMessDay, guardParasite, guardPlayDay, guardSick, levelOn, mergeStrazce, mergeStrazceState, noteGuard,
        playDay, settleStrazce, strazceNews
    } = Strazce.create({
        addDays, addEff, clone, dayNum, dirtFrom, effDays, ensureSeed, fail, forest, grant, guardianId, has, hash, HOMES, homeId, inSit, isAdult,
        isCreatureSp, isDay, isObject, maxDay, minDay, MESS_LEVELS, needsOf, PARASITE_AFTER, PARASITE_FROM, pickWeighted, rand, settleDay,
        SICK_AFTER, settledTraits: (state, c, id, today) => (c && c.hatched ? traitsFrom(sparkCounts(state, c, id, today, false), c, id) : null)
    });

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
        sycek: 'SYC', pustik: 'PUS', palena: 'PAL', kalous: 'KAL', pustovka: 'PUV', vyrecek: 'VYK', kulisek: 'KUL', kralici: 'KRL', virginsky: 'VIR', brylaty: 'BRY', americky: 'AME', rousny: 'ROU', belavy: 'BEL',
        krahujova: 'KRA', snezna: 'SNE', bradaty: 'BRA', vyr: 'VYR', blakiston: 'BLK', trpaslici: 'TRP', lednacek: 'LED', tukan: 'TUK', plamenak: 'PLA',
        sykora: 'SYK', kos: 'KOS', vrabec: 'VRA', cap: 'CAP', vlastovka: 'VLA', kachna: 'KAC',
        cervenka: 'CER', stehlik: 'STE', sojka: 'SOJ', straka: 'STR', strakapoud: 'SPO', holub: 'HOL', brhlik: 'BRH', postolka: 'POS',
        papuchalk: 'PAP', kivi: 'KIV', pav: 'PAV', kolibrik: 'KOL', husa: 'HUS', labut: 'LAB', pelikan: 'PEL', kakadu: 'KAK', ara: 'ARA',
        chameleon: 'CHM', jesterka: 'JES', uzovka: 'UZO', varan: 'VAR', gekon: 'GEK', agama: 'AGA', dracek: 'DRA', fenix: 'FNX', axolotl: 'AXO', tucnak: 'TUC', robot: 'ROB',
        raptor: 'RAP', pterodaktyl: 'PTE', albatros: 'ALB', slepice: 'SLE', pstros: 'PST', ptakopysk: 'PTK', hyl: 'HYL', zelvicka: 'ZEL', noh: 'NOH', hipogryf: 'HIP', krtnik: 'KRT', beruska: 'BER', naga: 'NAG',
        salamandra: 'SAL', kokatrice: 'KOK', wyverna: 'WYV', amfisbaena: 'AMF', garuda: 'GAR', aruna: 'ARU', cikavac: 'CIK', lochneska: 'LOC', jednorozec: 'JED',
        vazka: 'VAZ', svetluska: 'SVE', tarantule: 'TAR', rohac: 'ROH', snek: 'HLE', rumenice: 'RUM', tesarik: 'TES', golias: 'GOL', jezura: 'JEZ',
        havran: 'HAV', krkavec: 'KRK', kareta: 'KAR', chobotnice: 'CHO',
        triceratops: 'TRI', stegosaurus: 'STG', brachiosaurus: 'BCH', archaeopteryx: 'ARC', koi: 'KOI', krevetka: 'KRV',
        alkoun: 'ALK', tlustozoby: 'TLU', kvesal: 'KVE', mandelik: 'MDL', mandarinka: 'MDR', drozd: 'DRZ', cetie: 'CET', emu: 'EMU', tinama: 'TIN', sokol: 'SOK', kulik: 'KLK', vlhovec: 'VLH', dudek: 'DUD', vlha: 'VLP', modrinka: 'MOD', penkava: 'PEN', parukarka: 'PAR', mlynarik: 'MLY', zvonek: 'ZVO', cizek: 'CIZ', dlask: 'DLA', krivka: 'KRI', brkoslav: 'BRK', kralicek: 'KLC', kane: 'KAN', orel: 'ORL', leguan: 'LEG', rosnicka: 'ROS', zluva: 'ZLU', spacek: 'SPC', strizlik: 'STZ',
        konik: 'KON', mlok: 'MLK', strasna: 'PRS', dvoubarva: 'DVO', barvirska: 'BAR', trojbarva: 'TRO', rohatka: 'RHT', yatagarasu: 'YAT', hydra: 'HYD', bazilisek: 'BAZ',
        ohnivak: 'OHN', cinskydrak: 'CIN', bennu: 'BNU', dodo: 'DOD', origami: 'ORI', pchanku: 'PCH', kejhal: 'KEJ', cheprer: 'CHE', motyl: 'MOT'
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
        const care = isAdult(c) ? Math.max(0, growth(c) - hatchAt(c) - c.boost.length) : youngDays;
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
        // Den, kdy tvor dospěje, se rozhodne až zítra podle celého záznamu her ('*', stejně jako po sloučení dvou zařízení, oddíl 109)
        const closing = !c.adult && growth(c) >= growOf(c.sp)[5];
        const days = pendingSparkDays(c).filter(day => day < today || closing);
        if (!days.length && !(c.sk && Object.values(c.sk).includes('*'))) return;
        const sk = { ...(c.sk || {}) };
        const pers = persOf(c, id);
        for (const day of days) sk[day] = day < today ? sparkLetters(state, c, pers, day) : '*';
        for (const [day, v] of Object.entries(sk)) if (v === '*' && day < today) sk[day] = sparkLetters(state, c, pers, day);
        c.sk = cleanSparks(sk);
    };
    // Dospělý parťák či strážce: nejvýš jedna jiskra za ROLE_SPARK_DAYS dní, v den, kdy hráč hrál (state.act; Pouto parťáka má
    // vlastní rytmus v nest-pouto.js settlePouto)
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
        settlePouto(state, today, events);
        settleVychova(state, today, events);
        for (const [id, c] of Object.entries(state.c)) {
            if (!c.hatched || c.w === 'memory') continue;
            settleObory(state, id, c, events);
            settleFloor(state, id, c, today);
        }
        // Oddíl 47: Moudrost 4 nebo 5 odemkla pomoc mimo obor (jednou za tvora a úroveň, c.mn)
        settleMoudrostUp(state, today, events);
        settleTalent(state, today, events);
        settleTalentUp(state, today, events);
    };
    // Kdo se učí s hráčem (kapky): vylíhnutý tvor doma a dospělý parťák z lesa
    const learners = (state) => [...new Set([...HOMES.map(place => homeId(state, place)).filter(id => id && state.c[id].hatched), validHelper(state, state.pt) ? state.pt : ''].filter(Boolean))];
    // Záznam z her (app.js přes nest-ui.js note): 'answer' { topic, correct, calm (klidná hra → Moudrost), fact (věta k zapamatování) },
    // 'odvaha' (dohraná odvážná hra), 'duel' (dohraný Karetní duel = dvě odvážné hry), 'minihra' (Řetězovka, Skládačka, Řazení dne, Tajemná otázka). Bez Hnízda nic.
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
        else if (kind === 'spanek') {
            // Uspání pro radost patří tvorovi, kterého hráč uspal (ctx.id)
            if (!state.c[ctx.id] || !state.c[ctx.id].hatched) return none;
            addCare(state.c[ctx.id], today, ACT_POINTS.spanek[1]);
        }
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
        const progress = traitProgress(state, c, id, today);
        const talent = talentOf(state, c, id, today);
        return {
            traits, progress, total: TRAITS.reduce((s, t) => s + traits[t], 0), spark: todaySpark(state, c, id, today),
            // Talent s postupem k další hvězdičce (next, dvanáctiny) a větou, co by dělal teď (line); dnešní péče pro Pouto (care)
            talent: talent ? { ...talent, ...talentView(state, c, id, today, traits, progress) } : null, care: careToday(state, c, id, today),
            obory: oboryOf(c), slots: slotsOf(c), drops: dropsTotal(c), sentence: sentenceOf(c), learned: Object.keys(c.ln || {}).length, sign: signOf(c),
            serial: c.no || serialOf(state.seed || 'semeno', id, c), partner: partnerId(state) === id, guardian: guardianId(state) === id, helper: c.w === 'forest' && isAdult(c),
            // Oddíl 47: učení v lese (počet správných odpovědí, pírka Moudrosti, postup a další dárek), jen dospělý
            ordinal: ordinalOf(state, id), wisdom: isAdult(c) ? learnView(state, id, today) : null
        };
    };
    // Latinské jméno druhu na kartu (pohádkoví tvorové a Želvička pro štěstí ho nemají)
    const LATIN = {
        sycek: 'Athene noctua', pustik: 'Strix aluco', palena: 'Tyto alba', kalous: 'Asio otus', pustovka: 'Asio flammeus', vyrecek: 'Otus scops',
        kulisek: 'Glaucidium passerinum', kralici: 'Athene cunicularia', virginsky: 'Bubo virginianus', brylaty: 'Pulsatrix perspicillata',
        americky: 'Megascops asio', rousny: 'Aegolius funereus', belavy: 'Strix uralensis', krahujova: 'Surnia ulula', snezna: 'Bubo scandiacus',
        bradaty: 'Strix nebulosa', vyr: 'Bubo bubo', blakiston: 'Ketupa blakistoni', trpaslici: 'Micrathene whitneyi', lednacek: 'Alcedo atthis',
        tukan: 'Ramphastos toco', plamenak: 'Phoenicopterus roseus', sykora: 'Parus major', kos: 'Turdus merula', vrabec: 'Passer domesticus', cap: 'Ciconia ciconia', vlastovka: 'Hirundo rustica', kachna: 'Anas platyrhynchos',
        cervenka: 'Erithacus rubecula', stehlik: 'Carduelis carduelis', sojka: 'Garrulus glandarius', straka: 'Pica pica', strakapoud: 'Dendrocopos major',
        holub: 'Columba palumbus', brhlik: 'Sitta europaea', postolka: 'Falco tinnunculus',
        papuchalk: 'Fratercula arctica', kivi: 'Apteryx australis', pav: 'Pavo cristatus', kolibrik: 'Archilochus colubris',
        husa: 'Anser anser f. domestica', labut: 'Cygnus olor', pelikan: 'Pelecanus onocrotalus', kakadu: 'Cacatua galerita', ara: 'Ara ararauna',
        chameleon: 'Furcifer pardalis', jesterka: 'Lacerta agilis', uzovka: 'Zamenis longissimus', varan: 'Varanus varius', gekon: 'Eublepharis macularius', agama: 'Pogona vitticeps', axolotl: 'Ambystoma mexicanum', tucnak: 'Aptenodytes forsteri', raptor: 'Velociraptor mongoliensis',
        pterodaktyl: 'Pterodactylus antiquus', albatros: 'Diomedea exulans', slepice: 'Gallus gallus domesticus', pstros: 'Struthio camelus',
        ptakopysk: 'Ornithorhynchus anatinus', hyl: 'Pyrrhula pyrrhula', beruska: 'Coccinella septempunctata',
        vazka: 'Anax imperator', svetluska: 'Lampyris noctiluca', tarantule: 'Caribena versicolor', rohac: 'Lucanus cervus',
        snek: 'Helix pomatia', rumenice: 'Pyrrhocoris apterus', tesarik: 'Rosalia alpina', golias: 'Goliathus goliatus', jezura: 'Tachyglossus aculeatus',
        havran: 'Corvus frugilegus', krkavec: 'Corvus corax', kareta: 'Chelonia mydas', chobotnice: 'Octopus briareus',
        alkoun: 'Uria aalge', tlustozoby: 'Uria lomvia', kvesal: 'Pharomachrus mocinno', mandelik: 'Coracias caudatus', mandarinka: 'Aix galericulata', drozd: 'Turdus migratorius', cetie: 'Cettia cetti', emu: 'Dromaius novaehollandiae',
        tinama: 'Tinamus major', sokol: 'Falco peregrinus', kulik: 'Pluvialis apricaria', vlhovec: 'Agelaius phoeniceus', dudek: 'Upupa epops', vlha: 'Merops apiaster', modrinka: 'Cyanistes caeruleus', penkava: 'Fringilla coelebs', parukarka: 'Lophophanes cristatus', mlynarik: 'Aegithalos caudatus', zvonek: 'Chloris chloris', cizek: 'Spinus spinus', dlask: 'Coccothraustes coccothraustes', krivka: 'Loxia curvirostra', brkoslav: 'Bombycilla garrulus', kralicek: 'Regulus regulus', kane: 'Buteo buteo', orel: 'Haliaeetus albicilla', leguan: 'Iguana iguana', rosnicka: 'Hyla arborea', zluva: 'Oriolus oriolus', spacek: 'Sturnus vulgaris', strizlik: 'Troglodytes troglodytes',
        konik: 'Hippocampus guttulatus', mlok: 'Salamandra salamandra', strasna: 'Phyllobates terribilis',
        dvoubarva: 'Phyllobates bicolor', barvirska: 'Dendrobates tinctorius', trojbarva: 'Epipedobates tricolor', rohatka: 'Proceratophrys boiei',
        triceratops: 'Triceratops horridus', stegosaurus: 'Stegosaurus stenops', brachiosaurus: 'Brachiosaurus altithorax', archaeopteryx: 'Archaeopteryx lithographica',
        koi: 'Cyprinus rubrofuscus', krevetka: 'Neocaridina davidi', dodo: 'Raphus cucullatus'
    };
    // Data sběratelské karty (nest-card.js kreslí): vše skutečné z tvora, nic vymyšleného
    // Póza karty: uložená u karty (c.kr.o), jinak spočítaná ze semínka (mládě s náhledem karty)
    // Bezkřídlý tvor se zvednutou přední nohou (docs/obrazky/120-jednorozec-noha.md): vrstvy -kridla má stejně jako okřídlení, jen je na nich noha
    const LEG_SPECIES = new Set(['jednorozec']);
    const hasLeg = (sp) => LEG_SPECIES.has(sp);
    const hasWings = (sp) => hasLeg(sp) || !(SPECIES[sp] && SPECIES[sp].wings === false);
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
        // (na kartě jen první oblíbené věci, ať se text vejde; druhé jídlo je v profilu)
        const { [FAV_SECOND]: favSecond, ...favs } = favsKnown(c);
        const pose = cardPose(state, id, c);
        const posed = { pose, expr: Cards.poseExpr(pose) };
        return {
            id, name: c.name || sp.short, sp: c.sp, species: sp.name, short: sp.short, latin: LATIN[c.sp] || '', kind: sp.kind || '', fem: !isMasc(c, state, id),
            // tvor = není sova, i když není super vzácný (texty „Moje sova“ na kartě Sešit s pastelkami)
            tier: rankOf(c), ...(isCreatureSp(c.sp) && !isSuperSp(c.sp) ? { tvor: true } : {}), ...(isLegendSp(c.sp) ? { legend: true } : {}), ...(isDivineSp(c.sp) ? { divine: true } : {}), phase, phaseName: phaseNamesOf(c)[phase], adult, look: lookOf(c), art: owlArt(lookOf(c), Math.max(1, phase)),
            // Póza karty (oddíl 24, c.kr.o): výraz přes tělo (otevřené oči = žádný), křídla, zrcadlení, větší, náklon
            pose: posed.pose, eyes: posed.expr ? owlArt(lookOf(c), Math.max(1, phase), posed.expr === 'mrk' ? 'zavrene' : posed.expr) : '',
            // Mrknutí: vrstva -mrk je jedno pootevřené oko, které se klade přes zavřené oči (scripts/hnizdo-art.py WINK), ne přes tělo
            wink: posed.expr === 'mrk' ? owlArt(lookOf(c), Math.max(1, phase), 'mrk') : '', wings: posed.pose.a === 'k' ? wingArt(lookOf(c), Math.max(1, phase)) : '',
            color: col ? { id: col, name: COLORS[col].name, tier: COLORS[col].tier, hex: COLORS[col].hex, loc: COLORS[col].loc } : null,
            hatched: c.hatched, serial: sk.serial, ordinal: sk.ordinal, personality: pers ? pers.name : '', persText: pers ? pers.text : '',
            traits: sk.traits, talent: sk.talent, obor: best, obory: sk.obory, sentence: sk.sentence, fact: sp.fact, sign: sk.sign,
            egg: eggName(c), favs: Object.values(favs).map(likesOf), card: CARD_ID.test(c.card || '') ? c.card : '', ck: '',
            // Oddíl 47: pečeť učení v lese ukáže pírka Moudrosti (0 = dospělý se v lese ještě neučil; karta pak pečeť nekreslí)
            wisdom: adult && c.mw ? sk.traits.m : 0
        };
    };
    // Barvy přebarvení vejce (vrstvy -skorapka a -vzor, stejné jako .hn-tint v nest-ui.js): [skořápka, vzor]
    const EGG_TINTS = {
        kremova: ['#f3e3c2', '#b0794a'], modra: ['#9cc5e8', '#2f5d9a'], zelena: ['#b3d897', '#4a7d3a'], ruzova: ['#f2b6c6', '#b04a6e'],
        fialova: ['#c8b0e6', '#6a4a9a'], hneda: ['#c9a27a', '#6a4428'], zlata: ['#f0cf72', '#a8741a'], seda: ['#c9c9cd', '#565a62']
    };
    const EGG_LOOK = { ovalne: 'Oválné', kulate: 'Kulaté', velke: 'Velké', protahle: 'Protáhlé' };
    // Tvar a vzor slovy („Oválné a kropenaté“)
    const eggLookName = (s) => `${EGG_LOOK[String(s).split('-')[0]] || 'Oválné'} a ${eggPatternName(s)}`;
    // Jen vzor („kropenaté“): realistické vejce má tvar podle druhu, takže se o tvaru nic nepíše (oddíl 82)
    const eggPatternName = (s) => EGG_PATTERN[Nater.patternOf(s)] || 'hladké';
    const EGG_PATTERN = {
        kropenate: 'kropenaté', pruhovane: 'pruhované', mramorovane: 'mramorované', hladke: 'hladké', vlnkovane: 'vlnkované', puntikate: 'puntíkaté', klikate: 'klikaté',
        hvezdickove: 'hvězdičkové', kvetinove: 'květinové', listkove: 'lístkové', kosoctverne: 'kosočtverečné', spiralove: 'spirálové', srdickove: 'srdíčkové',
        krystalove: 'krystalové', mrazive: 'mrazivé', perlove: 'perlové', krajkove: 'krajkové', vitrazove: 'vitrážové', hvezdne: 'hvězdné', pavi: 'pávové',
        mandalove: 'mandalové', girlandove: 'girlandové', vejirove: 'vějířové', plamenove: 'plamenové', mesicni: 'měsíční', ...Vzory.NAMES
    };
    // Karta vejce (oddíl 30): stejná data jako karta tvora (ať ji umí nakreslit každý styl), jen o vejci. Druh se neprozradí, dokud se
    // nevylíhne; pak karta zůstane jako památka a řekne, kdo se z vejce vylíhl.
    const eggCardData = (state, id, c) => {
        const roll = c && c.ke && c.ke.e;
        if (!roll) return null;
        const shape = EGG_SHAPES[c.eg.s];
        const tier = eggTier(c);
        const legend = isLegendEgg(c.eg);
        const tierWord = eggTierName(c);
        // Realistické vejce (oddíl 82): přírodní má vlastní obrázek a větu realFact (před vylíhnutím obecnou, potom zajímavost skupiny)
        const natural = isNatural(c);
        const fact = tier === 'super' ? shape.hint : natural ? `Přírodní vejce. ${realFact(c)}` : `${c.re ? `Nabarvené, ${eggPatternName(c.eg.s)}` : eggLookName(c.eg.s)}. Co se z něj vylíhne, je překvapení.`;
        const view = eggLook(c);
        const art = lookArt(view);
        let h = hash(`${ensureSeedView(state)}|${id}|vejce`);
        let tail = '';
        for (let i = 0; i < 4; i++) { tail += SERIAL_ABC[h % SERIAL_ABC.length]; h = Math.floor(h / SERIAL_ABC.length); }
        const sp = c.hatched && c.sp ? SPECIES[c.sp] : null;
        return {
            id, ck: 'e', name: eggName(c), species: 'Vejce', short: 'Vejce', latin: '', kind: '', fem: false, tier,
            tierWord, legend, ...(isDivineEgg(c.eg) ? { divine: true } : {}), phase: 0, phaseName: 'Vejce', adult: false, look: '', art, cut: maskArt(art), tints: eggLayers(view), pose: {}, eyes: '', wink: '', wings: '',
            color: null, hatched: roll.d, serial: `VEJ-${roll.d.slice(2, 4)}-${tail}`, ordinal: ordinalOf(state, id) || hatchOrder(state).length + 1,
            personality: '', persText: '', traits: { m: 0, o: 0, h: 0, p: 0 }, talent: null, obor: null, obory: [], sentence: null, fact, sign: null,
            egg: eggName(c), favs: [], card: Cards.extraStyle(roll),
            born: sp ? { name: c.name || sp.short, species: sp.name, day: c.hatched, fem: !isMasc(c, state, id) } : null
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
            ...base, ck: kind, phase, phaseName: phaseNamesOf(c)[phase], adult: false, look, art: owlArt(look, phase), color: null, pose,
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
            tier: sbTier(state, key, e), ...(isCreatureSp(e.sp) && !isSuperSp(e.sp) ? { tvor: true } : {}), ...(isLegendSp(e.sp) ? { legend: true } : {}), ...(isDivineSp(e.sp) ? { divine: true } : {}), phase: 5, phaseName: phaseNames(e.sp)[5], adult: true, look, art: owlArt(look, 5),
            pose, eyes: expr ? owlArt(look, 5, expr === 'mrk' ? 'zavrene' : expr) : '', wink: expr === 'mrk' ? owlArt(look, 5, 'mrk') : '', wings: pose.a === 'k' ? wingArt(look, 5) : '',
            color: hasColors(e.sp) ? { id: col, name: COLORS[col].name, tier: COLORS[col].tier, hex: COLORS[col].hex, loc: COLORS[col].loc } : null,
            hatched: e.d, serial: `${SPECIES_CODE[e.sp] || 'TVR'}-${e.d.slice(2, 4)}-${tail}`, ordinal: order.indexOf(key) + 1,
            personality: '', persText: '', traits: { m: 0, o: 0, h: 0, p: 0 }, talent: t ? { name: t.name, text: t.text, stars: talentStars(0) } : null, obor: null, obory: [],
            sentence: null, fact: sp.fact, sign: null, egg: market ? 'Burza' : e.z ? 'Z výměny' : 'Balíček karet', from: market ? 'burza' : e.z ? 'vymena' : 'balicek', favs: [], card: e.s, wisdom: 0,
            // Karta z výměny s kamarádem (oddíl 33b): od = přezdívka kamaráda
            ...(e.z ? { trade: true, od: e.od || '' } : {})
        };
    };

    // Stavba dalších hnízd (docs/SOVICKA.md oddíl 25; nest-stavba.js)
    const {
        MATERIALS, MAT_DAY_CAP, MAT_ODDS, MAT_SOURCE_CAP, SITE_INFO: STAVBA_INFO, STAGES, STAGE_COUNT, addMats, buildInfo, buildSite, buildStage, building,
        builtNests, careMats, cleanBuild, freeHome, matPick, matsOn, matsToday, siteBuilt, stageNeed, stagesDone, stepKey
    } = Stavba.create({
        balance, clone, ensureDevice, ensureSeed, fail, grant, has, homeId, isDay, isObject, NESTS, pickWeighted, rand, SITES, started
    });
    // Speciální domovy tvorů (docs/sovicka/72-specialni-domovy.md; nest-domovy.js): kdo kde smí bydlet, stěhování do domova,
    // oblíbená péče. Popisy míst (SITE_INFO) mají i domovy, ať texty „je v hnízdě …“ fungují všude stejně.
    const {
        ownedDomovy, domovOwned, isHost, bornPlace, canStay, canPlace, guestHomes, preferredDomov, secretEgg, grounded, kindFor, freeTajne, tajneSlots, seatEggs, eggPlace,
        settleDomovy, hatchHome, moveHome: moveHomeIn, careOf
    } = Domovy.create({ bump, EGG_SHAPES, HOMES, NESTS, freeHome, homeId, isAdult, isSuperEgg, kindOf, placeOf });
    // Rychlá stavba domova pro ptáky, kteří nehnízdí na stromě (docs/sovicka/164-stavba-domova.md; nest-domov-stavba.js)
    const { homeWanted, homesToBuild, homeMatsOn, homeNext, homeDrop, withDrop, joinCounts, homeInfo, buildHome } = DomovStavba.create({
        addDays, balance, bump, clone, domovOwned, ensureDevice, fail, grant, has, hash, homeId, hostDomovy: Domovy.hostDomovy, isAdult, isDay, maxDay, needsOf,
        NESTS, started, TAJNE_IDS
    });
    const SITE_INFO = {
        ...STAVBA_INFO,
        ...Object.fromEntries(DOMOV_IDS.map(id => [id, { name: Domovy.DOMOVY[id].name, short: Domovy.DOMOVY[id].short, where: Domovy.DOMOVY[id].where, to: Domovy.DOMOVY[id].to, place: Domovy.DOMOVY[id].name, text: Domovy.DOMOVY[id].text, domov: true }])),
        // Tajemná hnízda se jmenují všechna stejně (bez čísla), tůňky taky, hráč je pozná podle obrázku vejce
        ...Object.fromEntries(TAJNE_IDS.map(id => [id, { ...Domovy.tajneInfo(id), place: Domovy.tajneInfo(id).name, tajne: true }]))
    };
    // Kde to je, do vět „je …“ (v hnízdě, v hnízdě v lípě, ve Vánočním krmítku, v lesním jezírku, v Tajemném hnízdě)
    const whereOf = (place) => (place === 'nest' ? 'v hnízdě' : place === 'krmitko' ? 've Vánočním krmítku'
        : isDomov(place) || isTajne(place) ? SITE_INFO[place].where : SITE_INFO[place] ? `v hnízdě ${SITE_INFO[place].where}` : 've skladu');
    // Domov je vidět (cedulka, přepínání, řádek na Dnes), jakmile ho hráč získá (vylíhne se první speciální tvor skupiny), nebo v něm někdo
    // bydlí. Tajemné hnízdo je vidět, jen když v něm něco leží.
    const domovShown = (state, place) => (isTajne(place) ? Boolean(homeId(state, place)) : isDomov(place) && (Boolean(homeId(state, place)) || domovOwned(state, place)));
    // Kam tvor jde, když přichází: vejce do Tajemného hnízda, krmítka, nebo volného hnízda na stromě (nest-domovy.js eggPlace), mládě
    // z dárku, Burzy či od babičky přednostně do volného domova (speciální tvor do svého, host do získaného, preferredDomov), jinak do
    // prvního volného místa svého druhu; '' = nikam (sklad, čekání)
    const placeFor = (state, c) => (c && !c.hatched ? eggPlace(state, c) : bornPlace(state, c));
    // Přestěhování mezi hnízdem a domovem na přání hráče (host, nebo speciální tvor z hnízda do volného domova)
    const moveHome = (input, id, place, now = Date.now()) => {
        const state = clone(input);
        const why = moveHomeIn(state, id, place, now);
        return why ? fail(input, why) : { state, ok: true, place };
    };
    // Upozornění při problému (docs/sovicka/38-upozorneni.md; nest-upozorneni.js): kdy by tvor doma bez péče onemocněl a kdy by hrozil odlet
    const { ALERT_KINDS, ALERT_MAX, cleanAlerts, alerts, withAlerts } = Upozorneni.create({
        addEff, cleanName, emptyState, END_AFTER, HOMES, homeId, isCreatureSp, isDay, isMasc, isObject, needsOf, settle, sickList, SPECIES, tajneIn: Domovy.tajneIn
    });
    // --- Přehled pro obrazovky a řádek na záložce Dnes ---
    const creatureView = (state, id, today) => {
        const c = state.c[id];
        if (!c) return null;
        const info = phaseInfo(c);
        const pers = personality(c, id);
        return {
            id, c, phase: info.phase, phaseName: info.name, info, scale: info.scale, species: c.hatched && c.sp ? SPECIES[c.sp] : null,
            name: c.name || (c.hatched ? (c.sp && isCreatureSp(c.sp) ? SPECIES[c.sp].short : 'Sovička') : eggName(c)),
            personality: pers, egg: { ...eggLook(c), tier: eggTier(c) }, hatchReady: hatchReady(c), adult: isAdult(c),
            sick: sickList(c), mood: mood(state, c, today), warning: warning(state, c, today),
            list: inHome(c) ? checklist(state, c, today) : { total: 0, done: 0, needs: [] }, place: c.w, hint: eggHint(c),
            // Oddíl 22: potřeby navíc (nepovinné) a co o oblíbených věcech hráč už ví
            extras: extrasOf(state, c, today), favs: favsKnown(c),
            // Oddíl 23: schopnosti (vlastnosti, talent, obory, věty, znamení, číslo, role)
            skills: skillsView(state, id, today)
        };
    };
    // Řádek na Dnes: hnízdo a k němu tvor ve Vánočním krmítku (krmitko: jeho přehled, nebo null)
    const homeView = (state, today, played) => {
        if (offerDue(state, today, played)) return { kind: 'offer' };
        if (!started(state)) return null;
        const id = nestId(state);
        const kid = krmitkoId(state);
        const krmitko = kid ? creatureView(state, kid, today) : null;
        // Oddíl 25: všechna postavená hnízda, krmítko a domovy (s tvorem, nebo prázdná hnízda) v pořadí míst; others = tvorové v lípě,
        // ve skále, v domovech a v Tajemných hnízdech (docs/sovicka/72-specialni-domovy.md; prázdný domov se na Dnes neukazuje)
        const homes = HOMES.filter(place => (place === 'krmitko' || isDomov(place) || isTajne(place) ? Boolean(homeId(state, place)) : siteBuilt(state, place))).map(place => {
            const hid = homeId(state, place);
            return { place, id: hid, view: hid ? creatureView(state, hid, today) : null };
        });
        const others = homes.filter(h => (SITES.includes(h.place) || isDomov(h.place) || isTajne(h.place)) && h.view);
        const extra = { homes, others, empty: homes.filter(h => h.place !== 'krmitko' && !isDomov(h.place) && !isTajne(h.place) && !h.view).map(h => h.place) };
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
    // (SUPER_EGGS[…].stand: jiné vejce); tak hrála Novoroční želvička před dodáním obrázků. Teď ho mají jen vzory v plných barvách (nest-vzory.js), kdyby vejce nemělo skutečnou podobu.
    const artSp = (sp) => (SPECIES[sp] && SPECIES[sp].stand) || sp;
    const artEgg = (shape) => (EGG_SHAPES[shape] && EGG_SHAPES[shape].stand) || shape;
    const owlArt = (look, phase, expr = 'base') => {
        const { sp, p, col } = colorPath(look, phase);
        const tail = `${expr && expr !== 'base' ? `-${expr}` : ''}`;
        return col ? `${ART}/barvy/hnizdo-${sp}-${p}${tail}-${col}.webp` : `${ART}/hnizdo-${sp}-${p}${tail}.webp`;
    };
    // Tělo podle nálady pro původní barvu druhů s moodCol (chameleon, oddíl 56): mrkání (mrk) barvu kůže nemění
    const moodArt = (look, phase, expr) => {
        const { sp, p, col } = colorPath(look, phase);
        if (col || !isMoodColSp(sp) || !expr || expr === 'base' || expr === 'mrk') return '';
        return `${ART}/barvy/hnizdo-${sp}-${p}-nalada-${expr}.webp`;
    };
    // Snímek protřepání křídel (vrstva jen s křídly a vlastní maska scény, scripts/hnizdo-art.py): od fáze mládě; holátko má jen chmýří ('')
    // Posun tvora ve scéně dolů v procentech boxu (0 = nohy na spodku obrázku); nest-ui.js třída hn-sink-<n>
    const sinkOf = (look, phase) => { const sp = parseLook(look).sp; return Math.round(((SPECIES[sp] && SPECIES[sp].sink) || [])[Math.max(0, Math.min(5, phase))] * 100 || 0); };
    // Vodorovný posun tvora ve scéně v procentech boxu (kladné doprava); nest-ui.js třída hn-dx-<n>, záporné hn-dx-m<n>
    const dxOf = (look, phase) => { const sp = parseLook(look).sp; return Math.round(((SPECIES[sp] && SPECIES[sp].dx) || [])[Math.max(0, Math.min(5, phase))] * 100 || 0); };
    // Třídy usazení tvora ve scéně (posun dolů a do strany) pro nest-ui.js a nest-promena.js, s mezerou na začátku, nebo ''
    const placeCls = (look, phase) => { const sink = sinkOf(look, phase), dx = dxOf(look, phase); return `${sink ? ` hn-sink-${sink}` : ''}${dx ? ` hn-dx-${dx < 0 ? 'm' : ''}${Math.abs(dx)}` : ''}`; };
    // Prskavka v tlapce (docs/SOVICKA.md oddíl 21): hrot v obrázku dospělého tvora (x, y v podílu 0–1). Statické jiskry jsou z obrázků
    // odstraněné (scripts/hnizdo-art.py SPARKLERS, zbyla tyčinka a malá záře), jiskřičky animuje nest-album.js sparkler (src/input.css
    // .hn-prsk-<druh> má stejnou polohu, hlídá tests/nest.test.js) a fotka z foťáku je nakreslí staticky (nest-photo.js).
    const SPARKLER = { zelvicka: [0.82, 0.466] };
    const sparklerOf = (look, phase) => { const sp = parseLook(look).sp; return phase >= 5 && has(SPARKLER, sp) ? SPARKLER[sp] : null; };
    const wingArt = (look, phase) => {
        const { sp, p, col } = colorPath(look, phase);
        if (phase < (SPECIES[sp] && SPECIES[sp].wingsFrom || 2) || !hasWings(sp)) return ''; // Cheprer: larva a kukla křídla nemají
        return col ? `${ART}/barvy/hnizdo-${sp}-${p}-kridla-${col}.webp` : `${ART}/hnizdo-${sp}-${p}-kridla.webp`;
    };
    // Vrstva otevřené pusinky pro bezkřídlé druhy (Nága, oddíl 60): občas se usměje místo mávání křídel.
    // Růžová pusinka sedí na krémové bradě, takže jedna vrstva pasuje i na všechny pohádkové barvy; jen Chrámová má vlastní tmavou.
    const MOUTH_SPECIES = new Set(['naga']);
    const mouthArt = (look, phase) => {
        const { sp, p, col } = colorPath(look, phase);
        if (!MOUTH_SPECIES.has(sp)) return '';
        return col === 'chramova' && p === 5 ? `${ART}/barvy/hnizdo-${sp}-${p}-pusa-${col}.webp` : `${ART}/hnizdo-${sp}-${p}-pusa.webp`;
    };
    // Maska scény k obrázku tvora (i přebarvenému: tvar je stejný, maska se bere z původního obrázku) a k vejci či skořápce
    const maskArt = (src) => String(src).replace(/\/barvy\/(hnizdo-[a-z]+-[1-5](?:-kridla)?)(?:-(?:zavrene|stastne|smutne|velke|mrk))?-[a-z]+\.webp$/, '/$1.webp').replace(/\.webp$/, '-scena.webp');
    // Realistické vejce v looku (Nest.eggLook, oddíl 82): r = druh přírodního vejce, o = druh nabarveného (obrys druhu, nátěr přes něj)
    const realOf = (eg) => (eg && (eg.r || eg.o)) || '';
    // Skořápky po líhnutí: super vzácné a realistické vejce vlastní (vyříznuté z vejce, scripts/hnizdo-art.py), ostatní obecné přebarvené
    const shellArt = (eg, part) => (realOf(eg) ? `${ART}/skorapka-prirodni-${realOf(eg)}-${part}.webp` : isSuperEgg(eg) ? `${ART}/skorapka-${artEgg(eg.s)}-${part}.webp` : `${ART}/skorapka-${part}.webp`);
    const eggArt = (shape) => `${ART}/vejce-${artEgg(shape)}.webp`;
    // Obrázek vejce podle vzhledu (Nest.eggLook): realistické vejce podle druhu (i nabarvené), jinak podle tvaru
    // Na obecném oválném vejci se kreslí nabídka (n) a vzory v plných barvách, které vlastní obrázek vejce nemají
    const onOval = (eg) => Boolean(eg.n || (has(EGG_SHAPES, eg.s) && EGG_SHAPES[eg.s].vzor));
    const lookArt = (eg) => (realOf(eg) ? `${ART}/vejce-prirodni-${realOf(eg)}.webp` : onOval(eg) ? `${ART}/${Nater.OVAL_EGG}.webp` : eggArt(eg.s));
    // Nabídka v Tržnici: všechna vejce na stejném oválném vejci, liší se jen vzorem a barvou (n = 1). Tvar po koupi určí druh vejce,
    // takže by kulatá nebo protáhlá nabídka slibovala něco, co neplatí.
    const offerLook = (eg) => (isSuperEgg(eg) ? eg : { s: eg.s, c: eg.c, n: 1 });
    // Vrstvy barvy na obrázku vejce (nest-ui.js .hn-tint, karta, fotka): [{ mask, color }], u vzoru realistického vejce navíc
    // { shade, at } (nest-nater.js). Přírodní a super vzácné vejce žádné nemá.
    const eggLayers = (eg) => {
        if (!eg || eg.r || isSuperEgg(eg)) return [];
        const colors = EGG_TINTS[eg.c] || EGG_TINTS.kremova;
        if (eg.o) return Nater.layersOf(ART, eg.o, eg.s, colors);
        if (onOval(eg)) return Nater.ovalOf(ART, eg.s, colors);
        const base = `${ART}/vejce-${artEgg(eg.s)}`;
        return [{ mask: `${base}-skorapka.webp`, color: colors[0] }, ...(EGG_SHAPES[eg.s] && EGG_SHAPES[eg.s].tier === 'vzacne' ? [{ mask: `${base}-vzor.webp`, color: colors[1] }] : [])];
    };
    // Pozadí scény podle místa a denní doby: hnízdo v dubu, nebo Vánoční krmítko
    // (oddíl 25: lípa u potoka lipa-*, skalní výklenek skala-*)
    // Domov (nest-domovy.js) má vlastní scénu, až jsou obrázky hotové (Domovy.ART_READY); do té doby skalní výklenek
    // a Tajemné hnízdo má jednu scénu pro všechna svá místa
    const domovArtReady = (place) => (isDomov(place) || isTajne(place)) && Domovy.artReady(place);
    const sceneArt = (place, tod) => (domovArtReady(place) ? Domovy.domovArt(place, tod)
        : `${ART}/${Zima.zasnezeno(SITES.includes(place) || isDomov(place) ? place : place === 'krmitko' ? '' : 'nest') ? 'zima-' : ''}${place === 'krmitko' ? 'krmitko' : SITES.includes(place) ? place : isDomov(place) ? 'skala' : 'hnizdo'}-${tod}.webp`);
    // Okno Stavba hnízda (oddíl 25, obrázky docs/OBRAZKY.md oddíl 71): prázdné místo bez hnízda (jen den) a hnízdo po n-tém kroku
    // stavby (průhledné, všech šest kroků místa ve stejném rámečku)
    const emptyArt = (site) => `${ART}/${site}-prazdna.webp`;
    const stageArt = (site, n) => `${ART}/stavba-${site}-${n}.webp`;

    return {
        KEY, VERSION, ART, SPECIES, SPECIES_IDS, PHASES, GROW, growOf, SCALES, EXPRESSIONS, NEEDS, OWL_NEEDS, FREE_NEEDS, REPEAT_NEEDS, SLEEP_ITEMS, SLEEP_START, WARM_ITEM, WARM_START, ILLS, ITEMS, ITEM_IDS, RENAMED_ITEMS, PERSONALITIES, PERSONALITY_FROM,
        EGG_SHAPES, EGG_COLORS, EGG_TIERS, eggTierName, EGG_PRICE, STORE_MAX, STORE_DAYS, storeKeeps, SIT_FREE, SIT_DAYS, COMMON_CAP, BETTER_CHANCE, PITY_DAYS, SICK_AFTER, END_AFTER, PARASITE_FROM, DIRTY_AFTER, PARASITE_AFTER, MESS_LEVELS, dirtDays, messInfo,
        OFFER_AFTER_ANSWERS, OFFER_AFTER_DAYS, OFFER_MAX, OFFER_GAP, NAMES, GAMES, SURPRISE_SUPER, SURPRISE_RARE, VYZVA_MAX, VYZVA_FEATHERS, PERCHES, MARKET_ITEMS, inSeason, marketItems, CHEST_DECO,
        dayNum, dayKey, addDays, hash, rand, emptyState, parse, forAccount, isEmpty, effDays, addEff, inSit, activeSit,
        growth, phaseOf, phaseInfo, scaleOf, hatchReady, ZRANI, ZRANI_TEXTS, eggAlt, eggAsks, eggSps, hatchAt, ripen, ripening, isAdult, eggInNest, waiting, sendToForest, bringBlock, bringHome, bringSwap, canBringHome, release, RELEASE_FEATHERS, tournamentReward, TOURNAMENT_EGG_PAUSED, chestReward, CHEST_EGG, forestSlots, forestPages, forestSpot, krajList, krajOf, krajPerPage, krajWord, Kraje, movePerch, MAX_PERCH, TOURNAMENT_EGG, devEmpty, devToForest, devFromForest, devTake, needsOf, needView, checklist, sickList, neglect, lastCare, personality, isMasc, nounMasc, creatureSex, mood, warning, nestId, stored, forest, memories,
        balance, commonCount, settle, care, cure, boost, hatch, rename, pet, reward, offerDue, acceptOffer, declineOffer,
        // Oddíl 41: rodné jméno a zvykání dospělého na nové jméno
        JMENO_DNY, cancelRename, nameInfo, devNameNow, nameFor, namesFor,
        // Oddíl 42: jednorázové nápovědy (průvodce Hnízdem, karta K čemu jsou)
        HINT_IDS, FACT_RE, hintSeen, seeHint, guideFor, dragHintFor, burzaNewsFor,
        sitInfo, startSit, endSit, storeLeft, marketEggs, buyItem, BUY_MAX, buyLimit, buyEgg, moveToNest, sellPrice, canSell, sell, giftReady, claimGift,
        merge, creatureView, homeView, owlArt, moodArt, eggArt, lookArt, offerLook, realOf, eggLayers, itemArt, wingArt, hasLeg, mouthArt, sinkOf, dxOf, placeCls, SPARKLER, sparklerOf, cleanName, started, PET_DECAY, PET_GRUMPY, PERSONALITY_FROM, PET_REACTIONS, PET_CALLS, petCall, petCombo, petReaction,
        DEV_NEGLECT, DEV_BACKUP_KEY, devBackup, devRestore, devEgg, speciesFor, devPhase, devSpecies, devSick, devNeed, devNeglect, devDay, devGrow, devColor, devCard, devPolish, devPose, devGive,
        CREATURE_PHASES, BIRD_PHASES, phaseNames, phaseNamesOf, isSuperSp, isLegendSp, isLegendEgg, DIVINE_IDS, DIVINE_STARS, DIVINE_TEXTS, divineCard, divineGoals, divineNews, divineStar, isDivine, isDivineEgg, isDivineSp, starsOf, rankMark, COMMON_FROM, NOW_COMMON, tierOn, isBirdSp, isReptileSp, isBugSp, isFishSp, isWaterSp, isFeathered, careGroup, illOf, needOf, partWord, isMoodColSp, isCreatureSp, isReadySp, READY_IDS, SUPER_EGGS, SUPER_SHAPES, LIVE_SUPER, BUG_FROM, wasSuper, rankOf, isSuperEgg, superPick, LEGEND_CHANCE, eggName, shellArt, SUPER_FROM_RARE, SUPER_DAILY, TOURNAMENT_SUPER,
        STREAK_AGAIN_FROM, STREAK_EGGS, STREAK_RARE, STREAK_RARE_SUPER, streakEggs, streakEggText, streakFuture, streakWaits, streakWaitText, SEASON_CHANCE, SEASON_PITY, SEASONS, seasonOf, easter,
        MIDNIGHT_EGG, midnightKey, midnightDone, midnightReward,
        // Oddíl 114: odměny za Karetní duel
        DUEL_DAY, DUEL_FEATHERS, DUEL_FIRST, DUEL_GOALS, DUEL_LOSS, DUEL_MATS, duelEggText, duelOffer, duelReward, duelView, duelWaitText,
        CONQUEST_DAY, CONQUEST_FEATHERS, CONQUEST_MATS, CONQUEST_MIN, CONQUEST_PIECES, conquestReward,
        // Oddíl 32: balíček karet
        PACK_SIZE, PACK_ODDS, PACK_KINDS, PACK_MIN, LEAGUE_PACKS, DUEL_PACKS, CHEST_PACK, packCards, packTier, packPool, pendingPacks, packReward, packView, packEggs, packLook, openPack, packId, hasPack, fromPack, SB_KEY, SB_MAX, sbForm, packCollection, cleanCollection, mergeCollection, fillCollection, collectionList, sbCardData,
        HOMES, TAJNE_IDS, isTajne, isTunka: Domovy.isTunka, isGroundBird: Domovy.isGroundBird, offTree: Domovy.offTree, secretEgg, grounded, kindFor, freeTajne, tajneSlots, homeOf, placeOf, homeId, krmitkoId, inHome, deliverEgg, eggsInHomes, krmitkoShown, isChristmas, eggHint, sceneArt, emptyArt, stageArt,
        // Speciální domovy tvorů (docs/sovicka/72-specialni-domovy.md, nest-domovy.js)
        DOMOVY: Domovy.DOMOVY, DOMOV_IDS, DOMOVY_FROM: Domovy.DOMOVY_FROM, isDomov, domovOf: Domovy.domovOf, hostDomovy: Domovy.hostDomovy,
        whereOf, domovShown, ownedDomovy, domovOwned, isHost, canStay, canPlace, guestHomes, preferredDomov, placeFor, moveHome, careOf, domovArtReady,
        domovFront: Domovy.domovFront,
        // Oddíl 25: další hnízda ze stavby
        SITES, NESTS, SITE_INFO, MATERIALS, STAGES, STAGE_COUNT, MAT_DAY_CAP, MAT_ODDS, kindOf, stagesDone, siteBuilt, builtNests, buildSite, building, freeHome,
        homeFor, matsOn, matsToday, addMats, careMats, buildInfo, buildStage, devBuild, devBuildHome, devUnbuild, stageNeed, stepKey, MAT_SOURCE_CAP,
        CROWN: DomovStavba.CROWN, crownEgg: DomovStavba.crownEgg, LUCKY: Domovy.LUCKY, luckyEgg: Domovy.luckyEgg, ownHomeEgg: Domovy.ownHomeEgg, HOME_MATS: DomovStavba.HOME_MATS, STAVBY: DomovStavba.STAVBY, STAVBY_IDS: DomovStavba.STAVBY_IDS, HOME_STEPS: DomovStavba.HOME_STEPS, HOME_DAY_CAP: DomovStavba.HOME_DAY_CAP,
        homeBuilt: DomovStavba.homeBuilt, homesFor: DomovStavba.homesFor, whyHome: DomovStavba.whyHome, homeWanted, homesToBuild, homeMatsOn, homeDrop, homeInfo, buildHome,
        COLORS, COLOR_IDS, COLOR_TIERS, COLOR_CHANCE, COMMON_COLORS, EGG_LEAN, TREAT_IDS, TREAT_PHASES, TREAT_CHANCE, TREAT_PULL, TREAT_HALF, EGG_PULL,
        hasColors, isOwlSp, isPaintSp, PAINT_CHANCE, PAINT_NATURAL, PAINT_REAL, PAINT_TREAT_FACT, PAINT_TREAT_FACTS, OWL_IDS, OWL_FORMS, OWL_MOON, OWL_TONE, OWL_PULL, OWL_TREAT_FACT, FORM_FACTS, formFact, formsOf, treatWorks, treatTargets, treatShares, drawColor, TREAT_SURE, treatsFor, treatNote, treatFact, factKey, artSp, artEgg, colorReady, colorsFor, eggTone, colorWeights, leanOf, colorChances, rollColor, colorOf, lookOf, parseLook, colorInfo, fateOf, noteFates, omenOf, presetCol, presetCard, presetPose, growStep, markGrown, album, albumKeys, maskArt,
        // Oddíl 22: oblíbené věci, potřeby navíc, učení a výzdoba
        EXTRA_NEEDS, FAV_NEEDS, FAV_BONUS, FAVS, FAVS2, favOf, favFact, favKeyOf, favTotal, likesOf, favsKnown, fitsSpecies, onlyText, SPECIES_ITEMS, SPECIES_ITEM_CHANCE, isWinter, winterNeed, winterJoke, WINTER_ITEMS,
        WATER, waterOf, extrasOf, careExtra, learn, LEARN_ACT, learnedFacts, cleanFact, LEARN_KEEP, DECO_SLOTS, DECO_IDS, decorOf, placeDeco,
        // Oddíl 23: schopnosti
        TRAITS, TRAIT_INFO, POUTO_EVERY, POUTO_CARE, sparkLetters, poutoDay, SPARK_COST, TRAIT_MAX, TRAITS_CAP, ROLE_SPARK_DAYS, PERS_TRAIT, ACT_POINTS, ACT_KEEP, sparkTrait, actScores, sparkCounts, traitsOf, traitsFrom, traitProgress, todaySpark,
        PARTNER_FROM, poutoExtra, poutoNext,
        // Oddíl 135: výchova
        FOOD_BODY: Vychova.FOOD_BODY, TOY_SKILL: Vychova.TOY_SKILL, BODY_INFO: Vychova.BODY_INFO, SKILL_INFO: Vychova.SKILL_INFO, FORGET_ITEM: Vychova.FORGET_ITEM, chooseVychova, duelVychova, forgetInfo, forgetVychova, itemTeaches, seeVychova, vychovaNews, vychovaOf, vychovaWaiting, vychovaWaits,
        // Oddíl 137: přání dne
        PRANI_DNE_F, PRANI_DNE_KINDS, autoriPohadek, praniDne, splnPraniDne,
        // Oddíl 138: vitrína nálezů a nabídka dne v Tržnici (dayOffer)
        NALEZY, NALEZY_IDS, NALEZY_REWARD, NALEZ_FIRST, NALEZ_CHANCE, NALEZ_SURE, nalezArt, nalezyDone, nalezyView, DAY_OFFER, dayOffer, priceOf,
        TOPIC_NAMES, TOPIC_IDS, OBOR_LEVELS, SLOT3_DROPS, oboryOf, slotsOf, oborLevel, dropsTotal, nextObor, LEARN_DROP_CHANCE,
        partnerId, guardianId, setHelper, validHelper, HINT_PLACES, HINT_LIMITS, hintAllowed, hintInfo, useHint,
        TALENTS, TALENT_EVERY, talentOf, talentStars, lastTalent, TALENT_FROM, talentNext, talentLine, rhythmText, talentView, careToday, SIGNS, SIGN_IDS, signOf, signFor, isFullMoon, fullMoonAt, fullMoonNear, pragueDayOf, isHolidayDay,
        // Oddíl 47: statečný a hravý strážce, hravé sovy v lese
        STRAZCE_FROM, PLAY_EVERY, FIND_CHANCE, FIND_ITEMS, FIND_MIN, GUARD_KEEP, SKILL_LEVELS, levelOn, guardDays, guardPlayDay, playDay, forestFind, claimFind,
        hatchOrder, ordinalOf, SERIAL_ABC, SERIAL_RE, SPECIES_CODE, serialOf, CARD_ID, setProfile, splitSparks, note, sentenceOf, skillsView, LATIN, cardData, traitBias,
        Cards, cardClass, cardView, seeCards, wearCard, polishCard, polishExtra, cardAlbum, settleCards,
        cleanLux, mergeLux, luxAlbum, luxTargets, useLux, tellLux, luxUnseen, seeLux,
        EGG_TINTS, EGG_CARD_TIERS, PHASE_KINDS, eggCardClass, extraChances, phaseCardInfo, phaseCardsText, savePhaseCard, autoPhaseCard, AUTO_PHASE_FROM, extraUnseen, seeExtra, extraView, devExtraCard,
        // Oddíl 26: úroveň moudrosti dospělých v lese
        WISDOM_XP, WISDOM_MAX, WISDOM_REWARDS, WISDOM_GIFT, wisdomLevel, wisdomOf, wisdomReady, wisdomGiftChance, learnWisdom,
        // Oddíl 47: chytrý parťák a jedna Moudrost
        PARTAK_ACCURACY, PARTAK_OBOR_BONUS, PARTAK_ACCURACY_MAX, ADVICE_TYPES, ADVICE_PLAN, ADVICE_WEIGHTS, ADVICE_CONF, ADVICE_MARK, PHRASES, REACTIONS,
        SUMMON_PLACES, SUMMON_GAP, SUMMON_MAX, TOPIC_FAMILIES, REACH_FROM, PARTAK_MEMORY_MAX, LEARN_PER_SPARK, partakAccuracy, adviceText, advise,
        reactionOf, summonAllowed, summonGap, summonPlan, relatedTopics, hintReach, knows, rememberMiss, advisorInfo, learnSparks, learnGrows,
        learnView, moudrostUpText, abilityLine,
        // Oddíl 33: výměny mezi hráči (za vypínačem TRADE_ON)
        TRADE_ON, GIFT_DAY_MAX, GIFT_REGIFT_DAYS, GIFT_EXPIRE_DAYS, giftKind, giftSpecial, giftsToday, canGift, giftKey, prepareGift, giftOut, giftCreature, giftView, giftIn, giftBack, reconcileGifts,
        // Oddíl 104: odeslání s klíčem a stavy, ve kterých věc drží server (nest-presuny.js)
        giftAway, tradeAway, marketAway, sendOnce,
        TRADE_DAY_MAX, TRADE_EXPIRE_DAYS, TRADE_OPEN_MAX, tradesToday, canTrade, tradeKey, prepareTrade, tradeOut, tradeIn, tradeBack, reconcileTrades, tradeable,
        CARD_TRADE_DAY_MAX, CARD_TRADE_OPEN_MAX, CARD_REGIFT_DAYS, CARD_REF, sbInTrade, sbOnMarket, styleInTrade, styleOnMarket, parseRef, cardRefView, tradeCardSpecial, cardTradesToday, tradeCardCheck, canCardTrade,
        tradeCardKey, prepareCardTrade, tradeCardOut, cardBack, cardDay, cardDrops, cardPayload, cardTradeView, cardIn, reconcileCardTrades, cardTradeable,
        SELL_RATE, SELL_VALUE, MAT_SELL, SELL_MAX, itemSellPrice, decoPlaced, sellList, sellItem, stockOf, settleStock,
        // Oddíl 34: burza (za stejným vypínačem; prodej hře je zrušený, vzpomínky „Prodáno“ a odměny prodat|<id> zůstávají)
        MARKET_DAY_MAX, MARKET_OPEN_MAX, MARKET_BUY_DAY_MAX, MARKET_EXPIRE_DAYS, MARKET_F_MAX, MARKET_F_STEP, MARKET_KINDS_MAX, MARKET_ITEM_IDS, MARKET_CLASSES,
        marketClass, cleanPrice, marketAfford, marketOpen, marketsToday, marketBuysToday, canMarket, marketKey, prepareMarket, marketOut, marketSold, marketBack, marketBuy, reconcileMarket, marketView,
        // Oddíl 34, verze 2: každý tvor, karty, dražby, blokované příhozy, historie
        MARKET_F_STEPS, MARKET_N_MAX, MARKET_KINDS, AUCTION_DAYS, AUCTION_START_MIN, AUCTION_STEP_MIN, AUCTION_STEP_PCT, AUCTION_SNIPE_MIN, AUCTION_EXTEND_H,
        marketKind, cleanMode, auctionStep, minBid, cardEscrow, sbHidden, marketLimits, cardSpecial, cleanCardSrc, marketCardList, canMarketCard, cardKey, cardInfo,
        prepareCardMarket, cardOut, cardMark, cardFromPayload, cleanSbb, mergeSbb, cleanHolds, holdsOf, heldFeathers, setHolds, bidHold, canHouse, houseReason, canBuy, canBid,
        marketHistoryLocal, arrive, marketable,
        // Oddíl 34b: dárek a nabídky od Mudrlanta (schránka: mladý tvor a karta; formulář správce a zkušební režim)
        MUDRLANT_KINDS, MUDRLANT_NOTE_MAX, MUDRLANT_PAINTS, giftCardIn, giftRowIn, giftRowView, mudrlantAdultSp, mudrlantBuild, mudrlantGift, mudrlantItem, mudrlantItems,
        mudrlantNote, mudrlantPaint, BOX_BEING_MAX, SEND_KEYS,
        // Oddíl 34c: obaly dárků od Mudrlanta
        WRAPS, WRAP_IDS, WRAP_DEFAULT, cleanWrap, wrapArt, wrapForDay,
        ...Pomucky, soloPomucka,
        BOX_F_MAX, BOX_KINDS_MAX, BOX_N_MAX, boxBuild, boxOf, boxSurprise, boxText, cleanBox, giftBoxIn,
        // Oddíl 34b, blok 67: balíček karet od Mudrlanta na Burze, vejce, karty a balíčky karet v dárku Balíček, šance v balíčku
        BOX_CARD_MAX, BOX_EGG_MAX, BOX_PACK_MAX, boxCardKey, PACK_KIND, PACK_TYPES, PACK_TYPE_NAMES, isPackType, packBuild, packGiftKey, packMarketIn,
        packMarketKey, packOdds, packOf, packOfferView, packOrigin, packTypeEggs, packTypeName, packTypeText, pctText,
        // Oddíl 34b, blok 68: balíček věcí od Mudrlanta na Burze (i překvapení) a úprava vystavených nabídek (předvyplněná skládačka)
        BOX_SURPRISE_TITLE, BOX_TITLE, boxMarketIn, boxOfferView, boxSurpriseOf, mudrlantForm,
        // Oddíl 35: pořadí karet v albu a vlastní alba
        ALBUM_CARD_KEY, ALBUM_MAX, ALBUM_CARDS, ALBUM_KEYS, ALBUM_NAME_MAX, ALBUM_COLORS, ALBUM_COLOR_IDS, ALBUM_BUILTIN_COLOR, cleanAlbumName, cleanAlbums, mergeAlbums, customAlbums, isCustomAlbum,
        albumCardKey, albumKeyLive, arrange, albumOrder, albumsWith, setAlbumOrder, autoAlbumOrder, createAlbum, editAlbum, deleteAlbum, albumCard,
        // Oddíl 37: páry v Sovím lese, vejce od páru, adopce, rodokmen a návštěvy rodičů
        PAIR_POUTO, PAIR_SAME, PAIR_COURT, PAIR_SPREAD, EGG_EVERY, INHERIT, INHERIT_SHINY, VISIT_CHANCE, VISIT_GIFT, VISIT_STAY, FIXED_SEX,
        sexOf, sexSign, sexWord, pairSp, seedMark, pairs, pairOf, pairInfo, keepsWarm, parColor, originOf, pedigree, knownEgg, kidsOf, pairNews, seeNews,
        visitOf, greetVisit, devPair, devPairEgg, devVisit,
        // Oddíl 108: spojení Hnízda hosta s Hnízdem účtu (nest-ucty.js)
        grantDay, inBase,
        // Oddíl 38: upozornění při problému (data pro server)
        ALERT_KINDS, ALERT_MAX, cleanAlerts, alerts, withAlerts,
        // Oddíl 44: výměna čehokoliv mezi přáteli (balíček za balíček, úschova vb)
        SWAP_C_MAX, SWAP_DAY_MAX, SWAP_EXPIRE_DAYS, SWAP_F_MAX, SWAP_K_MAX, SWAP_KINDS_MAX, SWAP_N_MAX, SWAP_OPEN_MAX, bundleEmpty, bundleSize,
        cleanBundle, cleanVb, emptyBundle, mergeVb, prepareSwap, reconcileSwaps, sideText, sideView, swapAcceptPrep, swapAccepted, swapAfford,
        swapFeathers, swapGiveCheck, swapItem, swapKey, swapMine, swapOut, swapSpecial, swapToggle, swapsToday, vbHeld,
        // Oddíl 55: sázka o peříčka ve výzvě
        BET_F, BET_F_MAX, reconcileAllStakes, reconcileStakes, vsHeld,
        // Oddíl 77: Čistý den (peříčka za čistý den)
        CLEAN_F, CLEAN_ITEMS, CLEAN_MAT_F, CLEAN_DECO_F, cleanItems, cleanKey, reconcileCleanDays,
        // Oddíl 82: realistická vejce (nest-realvejce.js)
        REAL_FROM, REAL_EGGS, REAL_IDS, REAL_GROUPS, REAL_SIZE, REAL_TEXTS, REPAINT_PRICE, EGG_PULL_LATE,
        realBase, isNatural, eggLook, realSize, realFact, realOffers, realFree, realPending, realSeen, realPick, repaintPrice, repaintShapes, patternFree, realRepaint, Vzory, ownsPattern, ownedPatterns, buyPattern, topicPatterns, eggLookName, eggPatternName, Nater,
        realAtlas: (state) => realAtlas(albumKeys(state)), eggAtlas: (state) => eggAtlas(state, albumKeys(state)), realAttach, raised, eggTier, hatchSpecies
    };
});
