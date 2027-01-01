// Hnízdo: realistická vejce, část logiky nest.js (docs/sovicka/82-realisticka-vejce.md, obrázky docs/obrazky/91-realisticka-vejce.md).
// Nové běžné a vzácné vejce (od REAL_FROM) dostane c.re: vypadá jako skutečné vejce druhu, který se z něj vylíhne. Při převzetí ho hráč
// nechá přírodní, nebo si vybere jeden ze 3 nátěrů (okno v nest-realvejce-ui.js). Později jde přemalovat za peříčka a umýt zdarma.
// Druh se nikde nenapíše: text před vylíhnutím je pro každé vejce stejný (REAL_TEXTS.before), zajímavost skupiny vzhledu (REAL_GROUPS)
// přijde až po vylíhnutí.
// c.re = { s: druh podle vzhledu, t: vzácnost vejce (bezne | vzacne), n: 1 nabarvené / 0 přírodní, k: kolo (každé přemalování +1),
// p: 1 = nátěr či umytí až později (poloviční vliv na barvu tvora), v: 1 = hráč okno převzetí viděl, u: 1 = vylíhlo se kukaččí vejce,
// f: 1 = vejce od Mudrlanta, ze kterého se vylíhne přesně tenhle druh, žádné kukaččí (schéma 104, docs/sovicka/34b-mudrlant.md) }.
// c.eg dál drží nátěr (tvar a barvu), u přírodního vejce nátěr, který by vejce mělo (první návrh). Super vzácná, legendární a sváteční
// vejce a vejce s vlastním druhem ve tvaru (EGG_SHAPES[…].sp) re nikdy nedostanou, ani vejce, která hráči už mají (re jen při vzniku).
// Okno s volbou dostane jen druh, který má přírodní obrázek (REAL_EGGS); vzácný druh bez obrázku má vejce jako dřív.
// Šance se nemění: re.s je stejný základní los jako v speciesFor a při líhnutí padá překvapení stejným hodem (kukaččí vejce).
// nest.js volá create(ctx); výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu a bez sítě.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestRealVejce = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { balance, clone, EGG_COLORS, EGG_SHAPES, EGG_TIERS, ensureSeed, fail, has, hash, isCream, isObject, isSuperEgg, ownsPattern, patternIds, patternOf, rand, offTree, crownSp, READY_IDS, SPECIES, speciesFor, spend, tierFits, wasSuper } = ctx;

    // Den zapojení: vejce vzniklá dřív re nemají a chovají se jako dřív
    const REAL_FROM = '2026-12-22';
    // Skutečná vejce 58 druhů: z = třída velikosti (REAL_SIZE), g = skupina vzhledu (REAL_GROUPS), d = rozměr, n = snůška, i = doba sezení
    // (u plazů a bezobratlých doba líhnutí, chybí, když není ověřená), t = jak vejce vypadá. Údaje z tabulky v docs/sovicka/82-realisticka-vejce.md (tukan, ara, chameleon, užovka, varan a puštík brýlatý jen přibližně, k ověření).
    // Ukazují se až po vylíhnutí druhu (atlas vajec, nest-atlas-ui.js).
    const REAL_EGGS = {
        sycek: { z: 'M', g: 'A1', d: 'asi 3,4 cm', n: '3 až 5 vajec', i: 'asi 28 dní', t: 'Bílé, kulatě oválné.' },
        pustik: { z: 'L', g: 'A1', d: 'asi 4,7 cm', n: '2 až 5 vajec', i: 'asi 29 dní', t: 'Bílé, kulatě oválné.' },
        palena: { z: 'M', g: 'A1', d: '3,9 až 4,4 cm', n: '4 až 7 vajec', i: 'asi 31 dní', t: 'Matně bílé, protáhlejší než u jiných sov, od hnízda zašpiněné.' },
        kalous: { z: 'M', g: 'A2', d: 'asi 4 cm', n: '4 až 6 vajec', i: 'asi 27 dní', t: 'Bílé, krátce oválné.' },
        pustovka: { z: 'M', g: 'A2', d: 'asi 4 cm', n: '4 až 8 vajec', i: 'asi 26 dní', t: 'Krémově bílé, oválné.' },
        vyrecek: { z: 'M', g: 'A1', d: 'asi 3,1 cm', n: '3 až 5 vajec', i: 'asi 25 dní', t: 'Lesklé bílé, skoro kulaté.' },
        kulisek: { z: 'M', g: 'A1', d: 'asi 2,9 cm', n: '4 až 7 vajec', i: 'asi 29 dní', t: 'Bílé, kulatě oválné.' },
        kralici: { z: 'M', g: 'A1', d: 'asi 3,1 cm', n: '4 až 12 vajec', i: 'asi 28 dní', t: 'Bílé, kulatě oválné, od nory zašpiněné hlínou.' },
        virginsky: { z: 'L', g: 'A2', d: '5,6 × 4,8 cm', n: '1 až 4 vejce', i: 'asi 33 dní', t: 'Matně bílé, kulatě oválné.' },
        brylaty: { z: 'L', g: 'A1', d: 'asi 5 cm', n: '1 až 2 vejce', i: 'asi 35 dní', t: 'Bílé, kulatě oválné.' },
        americky: { z: 'M', g: 'A1', d: '3,6 × 3 cm', n: '3 až 5 vajec', i: 'asi 26 dní', t: 'Bílé, skoro kulaté.' },
        sykora: { z: 'S', g: 'B', d: 'asi 1,7 cm', n: '6 až 12 vajec', i: 'asi 14 dní', t: 'Bílé s rezavohnědými tečkami.' },
        kos: { z: 'M', g: 'C', d: 'asi 2,9 cm', n: '3 až 5 vajec', i: 'asi 13 dní', t: 'Modrozelené, hustě rezavohnědě kropenaté.' },
        vrabec: { z: 'S', g: 'B', d: 'asi 2,2 cm', n: '4 až 6 vajec', i: 'asi 12 dní', t: 'Bílé až zelenavě bílé, šedé a hnědé tečky hlavně u tupého konce.' },
        cap: { z: 'XL', g: 'A2', d: '7,3 × 5,2 cm', n: '3 až 5 vajec', i: 'asi 33 dní', t: 'Křídově bílé, bez kresby, jemně zrnité.' },
        vlastovka: { z: 'S', g: 'B', d: 'asi 2 cm', n: '4 až 5 vajec', i: 'asi 15 dní', t: 'Krémově až narůžověle bílé s hnědými, levandulovými a šedými skvrnkami.' },
        kachna: { z: 'L', g: 'C', d: '5,7 × 4,1 cm', n: '8 až 13 vajec', i: 'asi 28 dní', t: 'Šedozelené až plavé, hladké, bez kresby.' },
        cervenka: { z: 'S', g: 'B', d: 'asi 2 cm', n: '4 až 5 vajec', i: 'asi 14 dní', t: 'Krémově bílé, hustě poprášené jemnými rezavými tečkami.' },
        stehlik: { z: 'S', g: 'B', d: 'asi 1,7 cm', n: 'asi 5 vajec', i: 'asi 13 dní', t: 'Bělavé se sotva modrým nádechem a pár červenohnědými tečkami u tupého konce.' },
        sojka: { z: 'M', g: 'C', d: 'asi 3,1 cm', n: '4 až 5 vajec', i: 'asi 18 dní', t: 'Bledě zelené až olivové, celé jemně hnědě tečkované.' },
        straka: { z: 'M', g: 'C', d: 'asi 3,4 cm', n: '5 až 6 vajec', i: 'asi 20 dní', t: 'Bledě modrozelené s hustými olivově hnědými skvrnami.' },
        strakapoud: { z: 'S', g: 'A1', d: 'asi 2,6 cm', n: '4 až 6 vajec', i: 'asi 15 dní', t: 'Čistě bílé a lesklé jako porcelán, leží v dutině stromu.' },
        holub: { z: 'M', g: 'A2', d: 'asi 4,1 cm', n: '2 vejce', i: 'asi 17 dní', t: 'Bílé a hladké, na obou koncích podobně zakulacené.' },
        brhlik: { z: 'S', g: 'B', d: 'asi 2 cm', n: '6 až 8 vajec', i: 'asi 16 dní', t: 'Bílé s rezavými skvrnkami. Leží na podložce ze šupinek kůry.' },
        postolka: { z: 'M', g: 'B', d: 'asi 3,9 cm', n: '4 až 5 vajec', i: 'asi 28 dní', t: 'Žlutavě bílé, skoro celé překryté červenohnědými skvrnami.' },
        havran: { z: 'M', g: 'C', d: 'asi 4 cm', n: '3 až 5 vajec', i: 'asi 18 dní', t: 'Bledě modrozelené až šedozelené s olivově hnědými tečkami a skvrnami.' },
        modrinka: { z: 'S', g: 'B', d: 'asi 1,5 × 1,2 cm', n: '8 až 12 vajec', i: '13 až 15 dní', t: 'Drobné matně bílé až krémové vejce s jemnými rezavě hnědými tečkami hlavně u širšího konce.' },
        penkava: { z: 'S', g: 'C', d: 'asi 1,9 × 1,4 cm', n: '4 až 5 vajec', i: '11 až 13 dní', t: 'Světle modrozelené až narůžověle šedé vejce s tmavohnědými až purpurovými skvrnkami a jemnými čárkami.' },
        parukarka: { z: 'S', g: 'B', d: 'asi 1,6 × 1,3 cm', n: '5 až 6 vajec', i: '13 až 15 dní', t: 'Matně bílé s výraznými rezavě hnědými až kaštanovými skvrnami. Na tupém konci tvoří hustší věneček.' },
        mlynarik: { z: 'S', g: 'B', d: 'asi 1,4 × 1,1 cm', n: '8 až 12 vajec', i: '12 až 14 dní', t: 'Drobné krémově bílé s jemnými rezavými tečkami. Vejce leží v měkkém mechovém hnízdě vystlaném peřím.' },
        zvonek: { z: 'S', g: 'C', d: 'asi 2,0 × 1,5 cm', n: '4 až 6 vajec', i: '13 až 14 dní', t: 'Světle modrobílé až krémové s řídkými tmavě červenohnědými až purpurovými tečkami a jemnými čárkami u tupého konce.' },
        cizek: { z: 'S', g: 'C', d: 'asi 1,6 × 1,2 cm', n: '4 až 5 vajec', i: '11 až 14 dní', t: 'Velmi světle modrozelené až namodrale bílé s jemnými rezavohnědými a lila tečkami hlavně u tupého konce.' },
        dlask: { z: 'S', g: 'C', d: 'asi 2,4 × 1,7 cm', n: '4 až 5 vajec', i: '12 až 14 dní', t: 'Světle modrozelené až olivově šedozelené s výraznými tmavě hnědými skvrnami a klikatými čárkami kolem tupého konce.' },
        krivka: { z: 'S', g: 'C', d: 'asi 2,2 × 1,6 cm', n: '3 až 4 vejce', i: '12 až 13 dní', t: 'Světle nazelenalé až namodrale bílé s drobnými tmavšími červenohnědými a fialovošedými tečkami kolem tupého konce.' },
        brkoslav: { z: 'S', g: 'C', d: 'asi 2,4 × 1,7 cm', n: '4 až 6 vajec', i: '13 až 14 dní', t: 'Světle modrošedé až lila modré s výraznými tmavě hnědými až černavými kulatými skvrnami hlavně u tupého konce.' },
        kralicek: { z: 'S', g: 'C', d: 'asi 1,3 × 1,0 cm', n: '8 až 11 vajec', i: '15 až 17 dní', t: 'Drobnounké krémově až narůžověle bílé s velmi jemným rezavým a okrovým popraškem kolem tupého konce.' },
        kane: { z: 'S', g: 'C', d: 'asi 5,6 × 4,5 cm', n: '2 až 4 vejce', i: '33 až 35 dní', t: 'Křídově bílé až slabě nazelenalé s rezavě hnědými a šedofialovými skvrnkami hlavně na tupém konci.' },
        orel: { z: 'S', g: 'C', d: 'asi 7,5 × 5,8 cm', n: '1 až 3 vejce', i: '38 až 42 dní', t: 'Křídově bílé, velké a bez skvrn, během sezení často zašpiněné od hnízda.' },
        leguan: { z: 'S', g: 'E', d: 'asi 4,0 × 2,7 cm', n: '20 až 45 vajec', i: '90 až 120 dní', t: 'Krémově bílé, kožovité a pružné, samice je zahrabává do písku nebo hlíny.' },
        rosnicka: { z: 'XS', g: 'G', d: 'asi 1,5 mm', n: '300 až 1 000 vajec', i: 'asi 10 až 14 dní', t: 'Drobná kulička nahoře světle hnědá a dole nažloutle bílá v čirém rosolovitém obalu. Chomáček velký jako vlašský ořech visí na rostlinách pod hladinou.' },
        zluva: { z: 'S', g: 'C', d: 'asi 3,0 × 2,1 cm', n: '3 až 5 vajec', i: '14 až 17 dní', t: 'Bílé, lesklé, s řídkými purpurově černými tečkami, nejvíc jich je u tupého konce.' },
        spacek: { z: 'S', g: 'C', d: 'asi 2,9 × 2,1 cm', n: '4 až 6 vajec', i: '12 až 13 dní', t: 'Celé světle modré, bez jediné skvrny.' },
        strizlik: { z: 'S', g: 'C', d: 'asi 1,6 × 1,3 cm', n: '5 až 8 vajec', i: '14 až 16 dní', t: 'Drobné bílé vajíčko s jemnými rezavými tečkami hlavně u tupého konce.' },
        rousny: { z: 'M', g: 'A1', d: 'asi 3,2 cm', n: '3 až 7 vajec', i: 'asi 28 dní', t: 'Bílé, kulatě oválné.' },
        belavy: { z: 'L', g: 'A1', d: 'asi 5 cm', n: '2 až 4 vejce', i: 'asi 28 dní', t: 'Bílé, kulatě oválné.' },
        krahujova: { z: 'M', g: 'A1', d: 'asi 4 cm', n: '3 až 10 vajec', i: 'asi 27 dní', t: 'Bílé, oválné.' },
        snezna: { z: 'L', g: 'A2', d: 'asi 5,7 cm', n: '3 až 11 vajec', i: 'asi 32 dní', t: 'Bílé s krémovým nádechem, protáhlé.' },
        bradaty: { z: 'L', g: 'A2', d: 'asi 5,3 cm', n: '2 až 5 vajec', i: 'asi 30 dní', t: 'Matně bílé, oválné.' },
        vyr: { z: 'XL', g: 'A2', d: 'asi 6 cm', n: '2 až 4 vejce', i: 'asi 35 dní', t: 'Krémově bílé, kulatě oválné, drsnější.' },
        blakiston: { z: 'XL', g: 'A1', d: '6,1 × 4,8 cm', n: '1 až 3 vejce', i: 'asi 35 dní', t: 'Bílé, široce oválné.' },
        trpaslici: { z: 'M', g: 'A1', d: '2,7 až 3 cm', n: '1 až 5 vajec', i: 'asi 23 dní', t: 'Bílé, kulaté až oválné.' },
        lednacek: { z: 'S', g: 'A1', d: '2,3 × 2 cm', n: '5 až 7 vajec', i: 'asi 20 dní', t: 'Lesklé porcelánově bílé, skoro kulaté.' },
        tukan: { z: 'L', g: 'A1', d: 'asi 4 cm', n: '2 až 4 vejce', i: 'asi 17 dní', t: 'Matně bílé, protáhlé.' },
        plamenak: { z: 'XL', g: 'D', d: '9 × 5,5 cm', n: '1 vejce', i: 'asi 29 dní', t: 'Bílé s nepravidelnou křídovou vrstvou, protáhlé.' },
        papuchalk: { z: 'XL', g: 'A1', d: 'asi 6,1 cm', n: '1 vejce', i: 'asi 40 dní', t: 'Matně krémově bílé se slabými fialovými a hnědými skvrnkami.' },
        kivi: { z: 'XL', g: 'C', d: '13,1 × 8,1 cm', n: '1 až 2 vejce', i: 'asi 80 dní', t: 'Světle zelené a obrovské: váží skoro pětinu toho, co samice.' },
        pav: { z: 'XL', g: 'E', d: '6,9 × 5,1 cm', n: '4 až 8 vajec', i: 'asi 28 dní', t: 'Krémové až nahnědlé, lesklé, s drobnými hlubokými póry.' },
        kolibrik: { z: 'S', g: 'A2', d: '1,2 až 1,4 cm', n: '2 vejce', i: 'asi 13 dní', t: 'Matně bílé, bez kresby, tvarem jako fazolka.' },
        husa: { z: 'XL', g: 'E', d: '8,5 × 5,8 cm', n: 'desítky vajec za rok', i: 'asi 28 dní', t: 'Krémově bílé, hladké, nelesklé.' },
        labut: { z: 'XL', g: 'D', d: '11,3 × 7,4 cm', n: '4 až 7 vajec', i: 'asi 36 dní', t: 'Světle šedozelené pod křídovou vrstvou, nelesklé.' },
        pelikan: { z: 'XL', g: 'D', d: '9,5 × 6 cm', n: '1 až 3 vejce', i: 'asi 32 dní', t: 'Bílé, drsné, se silnou křídovou vrstvou.' },
        kakadu: { z: 'L', g: 'A1', d: '4,7 × 3,4 cm', n: '2 až 3 vejce', i: 'asi 27 dní', t: 'Matně bílé, nelesklé.' },
        ara: { z: 'L', g: 'A1', d: 'asi 4,5 cm', n: '2 až 4 vejce', i: 'asi 25 dní', t: 'Bílé, lehce lesklé.' },
        krkavec: { z: 'L', g: 'C', d: 'asi 5 cm', n: '4 až 6 vajec', i: 'asi 20 dní', t: 'Zelenavé až modrozelené s výraznými tmavohnědými a olivovými skvrnami.' },
        alkoun: { z: 'XL', g: 'C', d: 'asi 8 × 5 cm', n: '1 vejce', i: 'asi 32 dní', t: 'Výrazně hruškovité, modrozelené až tyrkysové s tmavohnědými klikyháky a skvrnami. Špičatý tvar mu brání skulit se ze skalní římsy.' },
        tlustozoby: { z: 'XL', g: 'B', d: 'asi 8 × 5 cm', n: '1 vejce', i: '30 až 35 dní', t: 'Hruškovité, skoro bílé, hustě pokreslené černohnědými skvrnami a čárkami. Leží na holé skalní římse a každé vypadá trochu jinak.' },
        kvesal: { z: 'M', g: 'C', d: 'asi 3,9 × 3,2 cm', n: '1 až 3 vejce, nejčastěji 2', i: '17 až 19 dní', t: 'Světle modré, bez skvrn. Leží v dutině, kterou si rodiče vyhloubí v trouchnivém stromě. Na vejcích se střídají oba.' },
        mandelik: { z: 'M', g: 'A1', d: 'asi 3,4 × 2,7 cm', n: '2 až 4 vejce', i: '22 až 24 dní', t: 'Čistě bílé, bez skvrn. Leží v dutině stromu nebo v boku termitiště. Na vejcích se střídají oba rodiče.' },
        mandarinka: { z: 'L', g: 'E', d: 'asi 4,9 × 3,7 cm', n: '9 až 12 vajec', i: '28 až 30 dní', t: 'Krémové, hladké a bez skvrn. Leží v dutině stromu blízko vody a sedí na nich jen samička.' },
        drozd: { z: 'M', g: 'C', d: 'asi 2,8 × 2,1 cm', n: '3 až 5 vajec', i: 'asi 13 dní', t: 'Čistě nebesky tyrkysové bez jediné tečky. Přesně tenhle odstín dal jméno barvě „robin’s egg blue“.' },
        cetie: { z: 'S', g: 'B', d: 'asi 1,8 × 1,4 cm', n: '4 až 5 vajec', i: 'asi 16 dní', t: 'Jednobarevné, sytě cihlově až kaštanově červené bez teček.' },
        emu: { z: 'XL', g: 'C', d: 'asi 13 × 9 cm', n: '5 až 15 vajec', i: 'asi 56 dní', t: 'Obrovské, tmavě smaragdově zelené až zelenočerné s hrubě zrnitou skořápkou. Sedí na něm výhradně samec.' },
        tinama: { z: 'L', g: 'C', d: 'asi 5,8 × 4,5 cm', n: '3 až 6 vajec', i: 'asi 19 dní', t: 'Zářivě tyrkysově modré a zrcadlově lesklé jako glazovaný porcelán, bez teček.' },
        sokol: { z: 'L', g: 'B', d: 'asi 5,2 × 4,1 cm', n: '3 až 4 vejce', i: 'asi 30 dní', t: 'Krémové, skoro celé hustě potřísněné rezavě hnědými až mahagonovými skvrnami.' },
        kulik: { z: 'L', g: 'B', d: 'asi 5,2 × 3,6 cm', n: '4 vejce', i: 'asi 27 dní', t: 'Hruškovité, žlutookrové až pískové s velkými tmavě hnědými až černými skvrnami.' },
        vlhovec: { z: 'S', g: 'C', d: 'asi 2,5 × 1,8 cm', n: '3 až 5 vajec', i: 'asi 12 dní', t: 'Bledě modrozelené s tmavými klikyháky, čárkami a skvrnkami hlavně u širšího konce.' },
        dudek: { z: 'S', g: 'C', d: 'asi 2,6 × 1,8 cm', n: '5 až 8 vajec', i: '15 až 16 dní', t: 'Oválné, zprvu bledě modrozelené až šedoolivové, během sezení postupně hnědnoucí v dutině.' },
        vlha: { z: 'S', g: 'C', d: 'asi 2,6 × 2,2 cm', n: '5 až 7 vajec', i: 'asi 20 dní', t: 'Kulatě oválné, lesklé a čistě bílé. Leží na konci hluboké nory v písčité stěně.' },
        chameleon: { z: 'S', g: 'F', d: 'asi 1,5 cm', n: '10 až 40 vajec', i: '7 až 12 měsíců', t: 'Kožovitá bělavá skořápka, samice snůšku zahrabe do země.' },
        jesterka: { z: 'S', g: 'F', d: '1,2 až 1,5 cm', n: '5 až 14 vajec', i: 'asi 2 měsíce', t: 'Bílá pergamenová skořápka, před líhnutím houbovitá.' },
        uzovka: { z: 'M', g: 'F', d: 'asi 4 cm', n: '5 až 11 vajec', i: 'asi 8 týdnů', t: 'Krémově bílé, protáhlé, s měkkou pergamenovou skořápkou. Samička je klade třeba do tlejícího listí nebo kompostu.' },
        varan: { z: 'L', g: 'F', d: 'asi 5 cm', n: '6 až 12 vajec', i: 'asi 8 měsíců', t: 'Bílé s kožovitou skořápkou. Leží v termitišti, kde je pořád teplo.' },
        gekon: { z: 'M', g: 'F', d: 'asi 2,8 × 1,5 cm', n: 'nejčastěji 2 vejce', i: 'asi 2 měsíce', t: 'Bílé a protáhlé, s měkkou poddajnou skořápkou. Podle tepla v hnízdě se vylíhne sameček, nebo samička.' },
        agama: { z: 'M', g: 'F', d: 'asi 2,6 × 1,8 cm', n: '11 až 30 vajec', i: '2 až 3 měsíce', t: 'Bílé a oválné, s měkkou kožovitou skořápkou. Samička je zahrabe do písku a odejde.' },
        kareta: { z: 'L', g: 'F', d: 'asi 4,2 cm', n: '80 až 120 vajec', i: 'asi 2 měsíce', t: 'Skoro dokonale kulaté jako pingpongový míček, bílé s pružnou kožovitou skořápkou. Leží zahrabané v písku pláže.' },
        // Bezobratlí (zdroje a jistota údajů v docs/obrazky/106-prirodni-vejce-bezobratlych.md)
        beruska: { z: 'XS', g: 'G', d: 'asi 1,2 mm', n: '10 až 50 vajec', i: 'asi 5 až 8 dní', t: 'Žluté až oranžové, vřetenovité. Stojí na výšku na listu.' },
        vazka: { z: 'XS', g: 'G', d: 'asi 1,5 až 2 mm', n: 'po jednom do rostlin', i: 'asi 3 až 6 týdnů', t: 'Protáhlé jako doutník. Samička je vpichuje do vodních rostlin.' },
        svetluska: { z: 'XS', g: 'G', d: 'asi 1 mm', n: '50 až 100 vajec', i: 'asi 2 až 4 týdny', t: 'Kulaté, světle žluté. Samo slabě světélkuje.' },
        tarantule: { z: 'S', g: 'H', d: 'kokon asi 2,5 cm', n: '100 až 200 vajec', t: 'Vejce jsou zabalená v jednom kokonu z hedvábí, který hlídá samička.' },
        rohac: { z: 'XS', g: 'H', d: 'asi 2 až 3 mm', n: '12 až 30 vajec', i: 'asi 3 týdny', t: 'Slonovinově bílé. Než se vylíhne, nabobtná skoro do kulata.' },
        snek: { z: 'XS', g: 'H', d: 'asi 6 mm', n: '40 až 65 vajec', i: '3 až 4 týdny', t: 'Bílé jako perla, skořápka s vápencem. Leží v jamce v hlíně.' },
        rumenice: { z: 'XS', g: 'G', d: '1,3 × 0,9 mm', n: '40 až 80 vajec', i: 'asi 10 až 14 dní', t: 'Perleťové se šestiúhelníkovou síťkou. Před líhnutím zčervená.' },
        tesarik: { z: 'XS', g: 'H', d: 'asi 3,6 mm', n: 'ukrytá ve skulinách dřeva', t: 'Protáhlé a bělavé. Samička je klade do skulin bukového dřeva.' },
        golias: { z: 'XS', g: 'H', d: 'asi 4 × 2 mm', n: '40 až 60 vajec', i: 'asi 10 až 14 dní', t: 'Krémové a pevné. Za pár dní naroste a zakulatí se.' },
        chobotnice: { z: 'S', g: 'G', d: 'asi 1,2 cm', n: '200 až 500 vajec', i: 'asi 2 měsíce', t: 'Štíhlá průsvitná mléčná kapsle. Samička hlídá celé hrozny vajíček v úkrytu na útesu.' },
        konik: { z: 'XS', g: 'G', d: 'asi 1,5 až 2 mm', n: '100 až 300 jiker', i: '2 až 4 týdny', t: 'Jantarově oranžová průsvitná jikra. Sameček ji chrání v břišním vaku až do vylíhnutí.' },
        mlok: { z: 'XS', g: 'G', d: 'asi 4 až 5 mm', n: '20 až 40 larev', i: 'ještě uvnitř samice', t: 'Průhledná rosolovitá kulička s tmavým zárodkem. Samice ji nosí v sobě a do potůčku klade rovnou larvy se žábrami.' },
        strasna: { z: 'XS', g: 'G', d: 'asi 2,5 až 3 mm', n: '10 až 25 vajec', i: 'asi 14 dní', t: 'Kulička nahoře tmavá a dole světlá v průhledném rosolovitém obalu. Leží na vlhkém spadaném listu v pralese.' },
        dvoubarva: { z: 'XS', g: 'G', d: 'asi 2,5 mm', n: '10 až 20 vajec', i: 'asi 14 až 16 dní', t: 'Tmavá kulička se světlým spodkem v čirém rosolovitém obalu. Rodiče ji udržují vlhkou v podrostu pralesa.' },
        barvirska: { z: 'XS', g: 'G', d: 'asi 3 mm', n: '4 až 10 vajec', i: 'asi 14 až 18 dní', t: 'Šedočerná kulička v čirém rosolovitém obalu. Leží schovaná na vlhkém listu.' },
        trojbarva: { z: 'XS', g: 'G', d: 'asi 2 až 2,5 mm', n: '15 až 30 vajec', i: 'asi 12 až 14 dní', t: 'Kulička v průhledném rosolovitém obalu, nahoře tmavá a dole světlá. Sameček pak čerstvé pulce odnese do tůňky.' },
        rohatka: { z: 'XS', g: 'G', d: 'asi 2 až 3 mm', n: '300 až 800 vajec', i: 'asi 3 až 5 dní', t: 'Hnědá kulička v čirém rosolovitém obalu. Spodek má světlejší. Leží v klidné lesní tůňce mezi listím.' },
        // Pod vodou (zdroje v docs/sovicka/150-ryba-kreveta-dinosauri.md)
        koi: { z: 'XS', g: 'G', d: 'asi 1,5 mm', n: 'až stovky tisíc jiker', i: 'asi 3 až 5 dní', t: 'Průsvitná kulatá jikra. Je lepkavá a drží přilepená na vodních rostlinách.' }
    };
    const REAL_IDS = Object.keys(REAL_EGGS);
    // Zajímavost skupiny vzhledu: na kartě vejce, ze kterého se už někdo vylíhl, a v atlasu vajec. Před vylíhnutím se nikde neukáže: mezi
    // vzácnými druhy má třeba modrozelené vejce jen kivi (oddíl 109)
    const REAL_GROUPS = {
        A1: 'Bílá vejce mívají ptáci, kteří hnízdí v dutinách a norách. Ve tmě je není třeba schovávat a rodiče je v šeru líp vidí.',
        A2: 'Tohle vejce je bílé, i když neleží v dutině. Rodiče na něm sedí skoro bez přestávky, takže ho stejně nikdo neuvidí.',
        B: 'Rezavé tečky dělá barvivo protoporfyrin. Bývají tam, kde je skořápka tenčí, a možná ji zpevňují.',
        C: 'Modrozelenou barvu dělá barvivo biliverdin. Stejné barvivo zbarví do zelena modřinu, když se hojí.',
        D: 'Bílý povlak je vrstva navíc na skořápce. Vědci si myslí, že vejce chrání ve vlhkém hnízdě.',
        E: 'Krémový nádech dělá jen tenká vrstva barviva na povrchu. Uvnitř je skořápka skoro bílá.',
        F: 'Tahle skořápka není tvrdá, ale pružná jako pergamen. Vejce nasává vlhkost a trochu roste.',
        G: 'Tohle vejce je menší než zrnko rýže, tady ho vidíš jako pod lupou. Skořápku nemá z vápna, ale z pružných bílkovin.',
        H: 'Tohle vejce leží schované v hlíně, ve dřevě nebo v hedvábí. Vidíš ho hodně zvětšené.'
    };
    // Měřítko vejce ve scéně podle skutečné velikosti (obrázky mají vejce vždy stejně velké): XS do 1 cm, S do 2,5 cm, M do 4 cm, L do 6 cm,
    // XL víc
    const REAL_SIZE = { XS: 0.8, S: 0.88, M: 0.94, L: 1, XL: 1.1 };
    // Přemalování: barva nátěru 20 peříček u běžného a 40 u vzácného vejce. Vzor je zdarma, ale jen ze sbírky vzorů hráče (oddíl 195;
    // vzor je jen ozdoba, barvu tvora neovlivní). Umytí zpět na přírodní je zdarma. Pozdější nátěr táhne barvu tvora polovinou síly (EGG_PULL_LATE místo EGG_PULL).
    const REPAINT_PRICE = { bezne: 20, vzacne: 40 };
    const EGG_PULL_LATE = 2;
    // Šance, že kolo návrhů má jeden vzácnější nátěr (běžné vejce vzor ze vzácných, vzácné jedno z ozdobných vajec oddílu 63)
    const RARER_CHANCE = 0.2;
    const REAL_TEXTS = {
        natural: 'Takhle vypadá doopravdy.',
        // Jediná věta před vylíhnutím, platí pro každé vejce (oddíl 109): zajímavost skupiny by u vzácného vejce prozradila druh
        before: 'Každé vejce má v sobě zásobu živin, ze které mládě roste. Kdo se z něj vylíhne, je překvapení.',
        paint: 'Barva nátěru může ovlivnit barvu tvora, pokud jeho druh barvy má.',
        cuckoo: 'Kukaččí vejce! Kukačka snáší vejce, která se podobají vejcím jiných ptáků. Tohle vejce se jen podobalo jinému a vylíhl se z něj vzácnější tvor.'
    };

    // Tvary nátěrů: běžné hladké, vzácné vzory a 12 ozdobných vajec (oddíl 63)
    const ORNATE = ['ovalne-krystalove', 'ovalne-mrazive', 'ovalne-perlove', 'ovalne-krajkove', 'ovalne-vitrazove', 'kulate-hvezdne', 'ovalne-pavi', 'velke-mandalove', 'ovalne-girlandove', 'ovalne-vejirove', 'protahle-plamenove', 'kulate-mesicni'];
    const PLAIN = Object.keys(EGG_SHAPES).filter(id => EGG_SHAPES[id].tier === 'bezne' && !EGG_SHAPES[id].sp);
    const PATTERNS = Object.keys(EGG_SHAPES).filter(id => EGG_SHAPES[id].tier === 'vzacne' && !EGG_SHAPES[id].sp && !EGG_SHAPES[id].vzor && !ORNATE.includes(id));
    const ORNATE_IDS = ORNATE.filter(id => has(EGG_SHAPES, id) && EGG_SHAPES[id].tier === 'vzacne');
    const COLOR_IDS = Object.keys(EGG_COLORS);
    // Běžné návrhy a vzácnější překvapení podle vzácnosti vejce
    const offerPool = (t, rarer) => (t === 'bezne' ? (rarer ? PATTERNS : PLAIN) : rarer ? ORNATE_IDS : PATTERNS);
    const isRarer = (t, s) => (t === 'bezne' ? !PLAIN.includes(s) : ORNATE_IDS.includes(s));
    // Vzory pro přemalování v pořadí sbírky vzorů, stejné pro všechna vejce. Nabarvené vejce má dál obrys svého druhu (nest-nater.js), takže
    // rozhoduje jen vzor: z tvarů se stejným vzorem je v nabídce jeden (uloží se platné ID z EGG_SHAPES).
    const SHAPE_OF = Object.fromEntries(patternIds.map(id => [id, [...PLAIN, ...PATTERNS, ...ORNATE_IDS, ...Object.keys(EGG_SHAPES)].find(s => patternOf(s) === id)]));
    const repaintShapes = () => patternIds.map(id => SHAPE_OF[id]);
    // Vzor na tomhle vejci použít jde: hráč ho má, nebo je na vejci už teď
    const patternFree = (state, c, s) => ownsPattern(state, patternOf(s)) || Boolean(c.re && c.re.n && patternOf(s) === patternOf(c.eg.s));

    const TIERS = ['bezne', 'vzacne'];
    const realOk = (sp) => has(REAL_EGGS, sp) && has(SPECIES, sp) && TIERS.includes(SPECIES[sp].tier);
    // Základní los druhu bez překvapení: totéž jako speciesFor, když překvapení nepadne (test to hlídá)
    const realBase = (seed, id, tier) => {
        // První vejce je vždy vejce ptáka, kterému stačí hnízdo v dubu: nový hráč začíná bez stavby (oddíly 164 a 171). Druh se losuje jen
        // při vzniku vejce a pak je zapsaný v re, takže první vejce, které už hráč má, se nezmění
        const pool = READY_IDS.filter(sp => SPECIES[sp].tier === tier && !(id === 'e-prvni' && (offTree(sp) || crownSp(sp))));
        const list = pool.length ? pool : READY_IDS;
        return list[hash(`${seed}|${id}|druh`) % list.length];
    };
    // Při vzniku vejce (addCreature): re dostane nevylíhnuté běžné nebo vzácné vejce od REAL_FROM, jehož druh má přírodní obrázek.
    // Vejce z páru a z balíčku mají druh v c.sp, ostatní základní los. Deterministické ze semínka a id (dvě zařízení dají totéž).
    const realAttach = (state, id, c) => {
        if (!isObject(c) || c.re || c.hatched || !c.got || c.got < REAL_FROM || !isObject(c.eg) || !has(EGG_SHAPES, c.eg.s)) return;
        if (isSuperEgg(c.eg) || EGG_SHAPES[c.eg.s].sp) return;
        const shape = EGG_SHAPES[c.eg.s].tier;
        // (druh, který býval vzácný, má ze starého balíčku dál vzácné vejce)
        const t = !c.sp || tierFits(c.sp, shape) ? shape : has(SPECIES, c.sp) ? SPECIES[c.sp].tier : '';
        if (!TIERS.includes(t)) return;
        const s = c.sp || realBase(ensureSeed(state), id, t);
        if (!realOk(s) || !tierFits(s, t)) return;
        c.re = { s, t, n: 0, k: 0, p: 0, v: 0 };
    };
    const bit = (x) => (x === 1 ? 1 : 0);
    // Úklid uloženého re (cleanCreature): neplatné re se zahodí, vejce pak vypadá a líhne se jako dřív
    const cleanReal = (raw, eg) => {
        if (!isObject(raw) || !realOk(raw.s) || !TIERS.includes(raw.t) || !tierFits(raw.s, raw.t) || isSuperEgg(eg)) return null;
        const out = { s: raw.s, t: raw.t, n: bit(raw.n), k: Number.isInteger(raw.k) && raw.k >= 0 && raw.k <= 1000 ? raw.k : 0, p: bit(raw.p), v: bit(raw.v) };
        if (raw.u === 1) out.u = 1;
        if (raw.f === 1) out.f = 1;
        return out;
    };
    // Spojení dvou zařízení (mergeCreature): vyhraje vyšší kolo, pak viděné okno, pak nabarvené; s ním jde i jeho nátěr (eg)
    const realWinner = (x, y) => {
        if (!x.re) return y.re ? y : null;
        if (!y.re) return x;
        const a = x.re; const b = y.re;
        if (a.k !== b.k) return a.k > b.k ? x : y;
        if (a.v !== b.v) return a.v > b.v ? x : y;
        if (a.n !== b.n) return a.n > b.n ? x : y;
        return `${x.eg.s}~${x.eg.c}` <= `${y.eg.s}~${y.eg.c}` ? x : y;
    };
    const mergeReal = (out, x, y) => {
        const win = realWinner(x, y);
        if (!win) return;
        out.re = { ...win.re, v: Math.max(bit(x.re && x.re.v), bit(y.re && y.re.v)) };
        if ((x.re && x.re.u) || (y.re && y.re.u)) out.re.u = 1;
        if ((x.re && x.re.f) || (y.re && y.re.f)) out.re.f = 1;
        if (!isSuperEgg(out.eg)) out.eg = { ...win.eg };
    };

    const isNatural = (c) => Boolean(c && c.re && !c.re.n);
    // Jak vejce vypadá: přírodní má r = druh (obrázek vejce-prirodni-<druh>), nabarvené o = druh (stejný obrázek a obrys, přes něj nátěr
    // eg, nest-nater.js), vejce bez re jen c.eg. eg = jiný nátěr (návrh, přemalování). Druh jde jen do cesty obrázku, nikdy do textu.
    const eggLook = (c, eg = null) => (!c.re ? c.eg : !eg && isNatural(c) ? { s: c.eg.s, c: c.eg.c, r: c.re.s } : { s: (eg || c.eg).s, c: (eg || c.eg).c, o: c.re.s });
    const realSize = (c) => (c && c.re ? REAL_SIZE[REAL_EGGS[c.re.s].z] : 1);
    // Věta k vejci: před vylíhnutím obecná, po vylíhnutí zajímavost skupiny vzhledu
    const realFact = (c) => (!c || !c.re ? '' : c.hatched ? REAL_GROUPS[REAL_EGGS[c.re.s].g] : REAL_TEXTS.before);

    // Tři návrhy nátěru pro kolo k: [{ s, c, rare }] (rare = vzácnější překvapení). V kole 0 je první návrh nátěr, se kterým vejce
    // vzniklo (u Tržnice to, co hráč viděl v nabídce). Deterministické ze semínka, id a kola; tři viditelně různé (vzor a barva, tvar se nemění).
    // Krémový hladký nátěr se na krémovém vejci (Nater.isCream) nenabízí, od přírodního by nebyl poznat; v placeném přemalování zůstává.
    // Výjimka: vzhled, který hráč viděl předem (seenBefore), je první návrh vždycky, i krémový.
    const seenBefore = (id, c) => /^t-\d{4}-\d{2}-\d{2}-\d+$/.test(id) || Boolean(c.bal || c.od);
    const realOffers = (state, id) => {
        const c = state.c[id];
        if (!c || !c.re) return [];
        const seed = ensureSeed(state);
        const t = c.re.t;
        const k = c.re.k;
        const out = [];
        const key = (eg) => `${patternOf(eg.s)}~${eg.c}`;
        const unseen = (eg) => key(eg) === 'hladke~kremova' && isCream(c.re.s);
        const push = (eg, always = false) => { if ((always || !unseen(eg)) && !out.some(x => key(x) === key(eg))) out.push({ s: eg.s, c: eg.c, rare: isRarer(t, eg.s) }); };
        if (k === 0) push(c.eg, seenBefore(id, c));
        const surprise = rand(seed, `${id}|natery|${k}|vzacnejsi`) < RARER_CHANCE && !out.some(x => x.rare);
        for (let i = 0; out.length < 3 && i < 40; i++) {
            const rarer = surprise && out.length === 2;
            const pool = offerPool(t, rarer);
            const s = pool[Math.floor(rand(seed, `${id}|natery|${k}|${i}|tvar`) * pool.length)];
            const col = COLOR_IDS[Math.floor(rand(seed, `${id}|natery|${k}|${i}|barva`) * COLOR_IDS.length)];
            push({ s, c: col });
        }
        return out;
    };
    // Vejce, u kterých hráč ještě neviděl okno převzetí (nejstarší první)
    const realPending = (state) => Object.keys(state.c).filter(id => { const c = state.c[id]; return c.re && !c.re.v && !c.hatched && c.w !== 'memory' && !c.end; })
        .sort((a, b) => (state.c[a].got < state.c[b].got ? -1 : state.c[a].got > state.c[b].got ? 1 : a < b ? -1 : 1));
    // První nátěr zdarma je ještě k mání: vejce je přírodní a nikdy se nepřemalovalo (okno převzetí jde otevřít i z profilu)
    const realFree = (c) => Boolean(c && c.re && !c.re.n && !c.re.k && !c.re.p && !c.hatched && !c.end && c.w !== 'memory');
    // Hráč okno převzetí zavřel (v = 1): vejce zůstane přírodní a okno se samo víc neukáže, jen z profilu
    const realSeen = (input, id) => {
        const c0 = input.c[id];
        if (!c0 || !c0.re || c0.hatched) return fail(input, 'Tohle vejce už nejde nabarvit.');
        if (c0.re.v) return { state: input, ok: true, same: true };
        const state = clone(input);
        state.c[id].re = { ...state.c[id].re, v: 1 };
        return { state, ok: true };
    };
    // Volba při převzetí (zdarma): pick -1 = přírodní, 0–2 = návrh z realOffers. Jde jen v kole 0 před prvním placeným přemalováním.
    const realPick = (input, id, pick) => {
        const c0 = input.c[id];
        if (!c0 || !c0.re || c0.hatched) return fail(input, 'Tohle vejce už nejde nabarvit.');
        if (c0.re.k || c0.re.p) return fail(input, 'Vejce už je přemalované. Další nátěr je za peříčka.');
        const offers = realOffers(input, id);
        if (pick !== -1 && !(Number.isInteger(pick) && offers[pick])) return fail(input, 'Vyber nátěr.');
        const state = clone(input);
        const c = state.c[id];
        if (pick === -1) c.re = { ...c.re, n: 0, v: 1 };
        else { c.eg = { s: offers[pick].s, c: offers[pick].c }; c.re = { ...c.re, n: 1, v: 1 }; }
        return { state, ok: true };
    };
    // Cena přemalování na look = { s, c } (nebo { n: 0 } = umýt): barva nátěru, když je vejce přírodní nebo se mění barva. Vzor a umytí
    // zdarma. Vrací { price, color, pattern, wash, same }.
    const repaintPrice = (c, look) => {
        if (!c || !c.re) return { price: 0, same: true };
        if (!look || look.n === 0) return { price: 0, wash: true, same: !c.re.n };
        const color = !c.re.n || look.c !== c.eg.c;
        const pattern = patternOf(look.s) !== patternOf(c.eg.s);
        return { price: color ? REPAINT_PRICE[c.re.t] : 0, color, pattern, wash: false, same: Boolean(c.re.n) && !color && !pattern };
    };
    // Přemalování ve skladu nebo v hnízdě (do vylíhnutí, po převzetí): look = { s, c } nebo { n: 0 }
    const realRepaint = (input, id, look) => {
        const c0 = input.c[id];
        if (!c0 || !c0.re || c0.hatched || c0.w === 'memory' || c0.end) return fail(input, 'Tohle vejce už nejde přemalovat.');
        const wash = !look || look.n === 0;
        if (!wash && (!isObject(look) || !has(EGG_SHAPES, look.s) || !repaintShapes().some(s => patternOf(s) === patternOf(look.s)) || !has(EGG_COLORS, look.c))) return fail(input, 'Vyber barvu a vzor.');
        if (!wash && !patternFree(input, c0, look.s)) return fail(input, 'Tenhle vzor ještě nemáš.');
        const cost = repaintPrice(c0, wash ? { n: 0 } : look);
        if (cost.same) return fail(input, 'Vejce už tak vypadá.');
        if (balance(input).feathers < cost.price) return fail(input, 'Nemáš dost peříček.');
        const state = clone(input);
        const c = state.c[id];
        if (cost.price) spend(state, cost.price);
        if (wash) c.re = { ...c.re, n: 0, k: c.re.k + 1, p: 1, v: 1 };
        // Stejný vzor = tvar v záznamu zůstane, ať se eg.s zbytečně nemění
        else { c.eg = { s: cost.pattern ? look.s : c.eg.s, c: look.c }; c.re = { ...c.re, n: 1, k: c.re.k + 1, p: 1, v: 1 }; }
        return { state, ok: true, price: cost.price };
    };
    // Líhnutí vejce s re: překvapení stejným hodem jako speciesFor; když padne (jiná vzácnost než vejce), je to kukaččí vejce,
    // jinak se vylíhne druh podle vzhledu. Vrací { sp, cuckoo }.
    const realHatch = (seed, id, c) => {
        if (c.re.f) return { sp: c.re.s, cuckoo: false };
        const roll = speciesFor(seed, id, c.re.t);
        return has(SPECIES, roll) && SPECIES[roll].tier !== c.re.t ? { sp: roll, cuckoo: true } : { sp: c.re.s, cuckoo: false };
    };
    // Vliv vejce na barvu tvora (colorWeights): přírodní k Původní, nabarvené k barvě nátěru; pozdější nátěr či umytí polovinou síly.
    // Vrací { tone, pull } (tone = barva vejce pro EGG_LEAN), nebo null u vejce bez re.
    const realLean = (c, pull) => (c && c.re ? { tone: c.re.n ? c.eg.c : 'kremova', pull: c.re.p ? EGG_PULL_LATE : pull } : null);
    // Při příjmu daru či koupě z Burzy: vejce přijde s nátěrem odesílatele, okno převzetí se neukáže (od Mudrlanta podle toho, co zvolil)
    const realIn = (c) => { if (c && c.re && !c.hatched) c.re = { ...c.re, v: 1 }; };
    // Atlas vajec (album): vejce každého druhu, který se hráči už vylíhl (keys = Nest.albumKeys), běžné a pak vzácné
    const realAtlas = (keys) => {
        const list = TIERS.flatMap(t => REAL_IDS.filter(sp => SPECIES[sp].tier === t)).map(sp => ({ sp, tier: SPECIES[sp].tier, got: keys[sp] || '', ...REAL_EGGS[sp], fact: REAL_GROUPS[REAL_EGGS[sp].g] }));
        return { list, have: list.filter(x => x.got).length, total: list.length };
    };
    // Celý atlas (okno Atlas vajec, docs/sovicka/94-atlas-vajec.md): všechna vejce hry po vzácnosti, i super vzácná. Nic se neukládá,
    // objevení se počítá ze stavu, takže platí i zpětně. id = druh u přírodního a tvar u super vzácného vejce, got = den objevení
    // ('' = neobjevené), who = druh, který se z vejce hráči vylíhl ('' = ještě ne, jméno druhu se nikde nepíše), art = tvar pro obrázek.
    // Přírodní vejce objeví vylíhnutí druhu. Super vzácné vejce objeví i to, že ho hráč má nebo měl (stav.c drží i vzpomínky, dary
    // a prodaná vejce); tvor vylíhnutý z jiného vejce (překvapení, starší vejce s jiným druhem) nebo jen zapsaný v albu objeví hlavní
    // vejce svého druhu, tedy nesváteční, má-li takové. Sváteční vejce jdou za ostatní a legendární na konec. Starší vejce bezobratlých
    // (old, docs/sovicka/97-bezobratli-vzacni.md) už nepadají: ukáže je jen ten, kdo je má nebo měl, a objeví je jen tvor z té doby.
    const superAtlas = (state, keys) => {
        const shapes = Object.keys(EGG_SHAPES).filter(s => EGG_SHAPES[s].tier === 'super');
        // Vejce věků dává dva tvory (alt, nest-zrani.js)
        const gives = (s, sp) => EGG_SHAPES[s].sp === sp || EGG_SHAPES[s].alt === sp;
        const mainOf = (sp, day) => { const own = shapes.filter(s => gives(s, sp) && (!EGG_SHAPES[s].old || wasSuper(sp, day))); return own.find(s => !EGG_SHAPES[s].season) || own[0] || ''; };
        const got = {};
        const who = {};
        const put = (shape, day, sp) => {
            if (!shape || !day) return;
            if (!got[shape] || day < got[shape]) got[shape] = day;
            if (sp && (!who[shape] || sp === EGG_SHAPES[shape].sp)) who[shape] = sp;
        };
        const seen = {};
        for (const c of Object.values(state.c)) {
            const own = isSuperEgg(c.eg) ? c.eg.s : '';
            const sp = c.hatched ? c.sp : '';
            put(own, c.got || c.hatched, sp);
            if (!sp) continue;
            seen[sp] = true;
            if (!own || !gives(own, sp)) put(mainOf(sp, c.hatched), c.hatched, sp);
        }
        for (const sp of Object.keys(keys)) if (has(SPECIES, sp) && !seen[sp]) put(mainOf(sp, keys[sp]), keys[sp], sp);
        const rank = (s) => (EGG_SHAPES[s].legend ? 2 : EGG_SHAPES[s].season ? 1 : 0);
        return [0, 1, 2].flatMap(n => shapes.filter(s => rank(s) === n && (!EGG_SHAPES[s].old || got[s]))).map(s => {
            const { name, hint, season = '', legend = false, divine = false } = EGG_SHAPES[s];
            // Božská vejce (oddíl 180) mají vlastní oddíl atlasu, hráč u nich předem vidí jen obrys a cíl
            return { id: s, art: s, tier: divine ? 'bozske' : 'super', got: got[s] || '', who: who[s] || '', name, hint, season, legend, divine };
        });
    };
    const eggAtlas = (state, keys) => {
        const real = realAtlas(keys).list.map(x => ({ id: x.sp, art: `prirodni-${x.sp}`, tier: x.tier, got: x.got, who: x.got ? x.sp : '', hint: x.t, d: x.d, n: x.n, i: x.i, fact: x.fact }));
        const list = [...real, ...superAtlas(state, keys)];
        const parts = [...TIERS, 'super', 'bozske'].map(id => {
            const own = list.filter(x => x.tier === id);
            return { id, list: own, have: own.filter(x => x.got).length, total: own.length };
        });
        return { parts, have: list.filter(x => x.got).length, total: list.length };
    };
    // Jméno vejce bez druhu: „Přírodní běžné vejce“, jinak barva nátěru a vzácnost z re
    const realName = (c) => `${isNatural(c) ? 'Přírodní' : EGG_COLORS[c.eg.c] || EGG_COLORS.kremova} ${EGG_TIERS[c.re.t].toLowerCase()}`;

    return {
        REAL_FROM, REAL_EGGS, REAL_IDS, REAL_GROUPS, REAL_SIZE, REAL_TEXTS, REPAINT_PRICE,  EGG_PULL_LATE, RARER_CHANCE, ORNATE: ORNATE_IDS,
        realOk, realBase, realAttach, cleanReal, mergeReal, isNatural, eggLook, realSize, realFact, realOffers, realFree, realPending, realSeen, realPick, repaintPrice,
        repaintShapes, patternFree, realRepaint, realHatch, realLean, realIn, realAtlas, eggAtlas, realName, isRarer
    };
});
