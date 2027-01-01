// Hnízdo: rodné jméno a zvykání na nové jméno, část logiky nest.js (docs/sovicka/41-rodne-jmeno.md). Přání správce hry: jméno se
// v dospělosti drží. Mládě jde přejmenovat hned jako dřív. Jméno, které tvor má v den dospění, se uloží natrvalo jako rodné jméno
// (c.rn) a už se nemění. Dospělý si na nové jméno zvyká JMENO_DNY dní (c.nz = { n: nové jméno, d: den začátku zvykání }): do té
// doby se všude jmenuje jako dřív, pak se jméno přepne samo (settle). Zvykání jde zrušit, nebo zadat jiné jméno (začne znovu).
// c.nameAt je okamžik posledního rozhodnutí o jménu (přejmenování, začátek či zrušení zvykání); přepnutí po zvykání ho nemění,
// takže při sloučení dvou zařízení vyhraje novější rozhodnutí celé (jméno i zvykání) a rodné jméno se po uložení nepřepíše.
// Přenos jinému hráči (dar, výměna, Burza): jméno i c.rn jdou s tvorem, zvykání ne (c.nz zahodí server a příjem v nest-vymeny.js).
// Tvor, který přijde bez jména, dostane první jméno hned a to je jeho rodné jméno.
// nest.js volá create(ctx) vedle párů (nest-par.js); výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu a bez sítě.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create: (ctx) => create(ctx, require('./slova.js')) };
    else root.MudrlantNestJmeno = { create: (ctx) => create(ctx, root.MudrlantSlova) };
})(typeof self !== 'undefined' ? self : this, (ctx, Slova) => {
    'use strict';
    const { addDays, bump, cleanName, clone, dayNum, fail, hash, isAdult, isBirdSp, isDay, isObject, isReptileSp, pragueDayOf, SPECIES } = ctx;

    // Kolik dní si dospělý tvor zvyká na nové jméno
    const JMENO_DNY = 14;

    // --- Návrhy jmen podle druhu (20. 12. 2026): dřív dostal každý tvor jméno ze sovího seznamu (Hůhů, Sovinka) i chameleon nebo
    // robot. Sovy mají původní seznam, ptáci a plazi svůj podle rodu (g), super tvorové vlastní. Nové jméno při vylíhnutí je
    // nameFor (podle id, stejné na všech zařízeních), okno jména nabízí další z namesFor (tlačítko Jiné jméno). Nejvýš 16 znaků.
    const NAMES = ['Pírko', 'Hůhů', 'Mžourek', 'Chmýří', 'Bambulka', 'Kulička', 'Sovinka', 'Puntík', 'Hvězdička', 'Lískáček', 'Mechulka', 'Šiška'];
    const GROUP_NAMES = {
        ptak: {
            m: ['Zobáček', 'Čiřík', 'Peříček', 'Fifánek', 'Švihák', 'Pípálek', 'Letoušek', 'Kropáček', 'Pírko', 'Trylek'],
            f: ['Švitorka', 'Čiperka', 'Pentlička', 'Kropenka', 'Fifinka', 'Zobinka', 'Pípalka', 'Letuška', 'Peřinka', 'Trylinka']
        },
        plaz: {
            m: ['Šupínek', 'Mrštík', 'Ocásek', 'Kamínek', 'Hbitík', 'Smaragd', 'Lístek', 'Pruhoun', 'Slunílek', 'Mecháček'],
            f: ['Šupinka', 'Mrštinka', 'Travička', 'Kapradinka', 'Jiskřička', 'Hbitka', 'Mechulka', 'Pihulka', 'Slunečnice', 'Skalinka']
        }
    };
    const SPECIES_NAMES = {
        dracek: ['Plamínek', 'Jiskřík', 'Uhlík', 'Žárek', 'Ohníček', 'Kouřík', 'Šupinák', 'Dráčík'],
        fenix: ['Žárek', 'Plamínek', 'Popelínek', 'Ohnivák', 'Zlatoun', 'Jiskřík', 'Červánek', 'Sluneček'],
        axolotl: ['Bublínek', 'Šplouch', 'Žblunk', 'Usměváček', 'Ploutvík', 'Vodníček', 'Růžek', 'Kapička'],
        tucnak: ['Fráček', 'Klouzálek', 'Sněhulák', 'Kolébálek', 'Ťapík', 'Ledoušek', 'Ploutvička', 'Sněžek'],
        robot: ['Šroubek', 'Drátek', 'Bzučík', 'Cvaček', 'Blikálek', 'Pístek', 'Čipík', 'Kolečko'],
        raptor: ['Drápek', 'Fofr', 'Hbitoun', 'Dupálek', 'Ostrozub', 'Kostík', 'Šmik', 'Skokan'],
        pterodaktyl: ['Plachtík', 'Větroň', 'Letoun', 'Skalák', 'Vzducháček', 'Oblačík', 'Kluzák', 'Blanáček'],
        albatros: ['Námořník', 'Větrník', 'Kapitán', 'Pěnoušek', 'Plachtař', 'Vlnoun', 'Mořák', 'Bosman'],
        slepice: ['Kropenka', 'Kokodka', 'Hrabalka', 'Pipka', 'Slípka', 'Kvočnička', 'Popelka', 'Kdákalka'],
        pstros: ['Dlouhán', 'Běžec', 'Krkoun', 'Fofrník', 'Pérák', 'Cvalík', 'Čahoun', 'Sprintér'],
        ptakopysk: ['Plácek', 'Pádlík', 'Šploucháček', 'Zobák', 'Bahňáček', 'Hrabáček', 'Bobřík', 'Ploutvák'],
        hyl: ['Červánek', 'Šípek', 'Mrazíček', 'Vánoček', 'Cukroušek', 'Zimáček', 'Jeřabináček', 'Vloček'],
        zelvicka: ['Štěstěnka', 'Pomalinka', 'Krunýřka', 'Pohodka', 'Prskavka', 'Kopretinka', 'Lupínka', 'Šťastinka'],
        noh: ['Velikán', 'Vichr', 'Hromovník', 'Oblak', 'Obřík', 'Bouřín', 'Mračoun', 'Perutník'],
        hipogryf: ['Cvalík', 'Kopýtek', 'Orlík', 'Rytíř', 'Hřívák', 'Šedivák', 'Vítr', 'Letec'],
        krtnik: ['Hrbolek', 'Ostnáček', 'Trávníček', 'Kopeček', 'Hrabálek', 'Bodlinák', 'Ježoun', 'Kuličák'],
        beruska: ['Tečka', 'Puntička', 'Sedmička', 'Tečkulka', 'Mašlička', 'Jahůdka', 'Kropenka', 'Krovečka'],
        naga: ['Korunka', 'Perla', 'Vlnka', 'Nefritka', 'Smaragda', 'Tůňka', 'Lagunka', 'Šupinka'],
        salamandra: ['Jiskřička', 'Uhlinka', 'Plamenka', 'Žárinka', 'Ohnivka', 'Skvrnka', 'Krbínka', 'Svítilka'],
        kokatrice: ['Hřebínka', 'Erbinka', 'Kokrhelka', 'Hlídečka', 'Bronzinka', 'Ostražitka', 'Zlatěnka', 'Pernatka'],
        wyverna: ['Safírka', 'Oblačnice', 'Větrnice', 'Hradnička', 'Křidélka', 'Modřenka', 'Vichřička', 'Šupinatka'],
        amfisbaena: ['Dvojka', 'Dvojhlávka', 'Zrcadlenka', 'Perlička', 'Nefrita', 'Kličkovka', 'Dvojčinka', 'Obratlinka'],
        garuda: ['Zářivec', 'Slunko', 'Zlatoun', 'Paprsek', 'Štítoun', 'Rubín', 'Výšin', 'Plamínek'],
        aruna: ['Červánek', 'Úsvit', 'Ranníček', 'Obláček', 'Růžek', 'Svítání', 'Jitřenka', 'Rosníček'],
        cikavac: ['Medoun', 'Uhlík', 'Plástvík', 'Sladkoun', 'Úlek', 'Nočník', 'Mlsálek', 'Jantárek'],
        lochneska: ['Vlnka', 'Hlubinka', 'Mlženka', 'Perlinka', 'Tůňka', 'Skotka', 'Nessinka', 'Kapička'],
        jednorozec: ['Třpytek', 'Opálek', 'Sněhoun', 'Kvítek', 'Stříbroň', 'Duhánek', 'Rosánek', 'Hvězdoun'],
        uzovka: ['Klička', 'Smyčka', 'Olivka', 'Stužka', 'Vlnka', 'Větvička', 'Lesněnka', 'Zlatobříška'],
        varan: ['Krajka', 'Drápek', 'Šplhoun', 'Větvoun', 'Krajkoun', 'Mlsoun', 'Čmuchal', 'Ocasák'],
        gekon: ['Tečka', 'Flíček', 'Mrkálek', 'Cvrček', 'Leo', 'Puntík', 'Skalka', 'Usměváček'],
        agama: ['Ostnička', 'Vousatka', 'Mávalka', 'Sluníčko', 'Písečka', 'Skalka', 'Červánka', 'Trnka'],
        jezura: ['Bodlinka', 'Ostninka', 'Kulička', 'Jehlička', 'Mravenka', 'Hrabalka', 'Čmuchalka', 'Pichlinka'],
        havran: ['Krák', 'Černík', 'Uhlík', 'Pírko', 'Křídlák', 'Polňák', 'Oříšek', 'Bystrouš'],
        modrinka: ['Modřenka', 'Čepička', 'Azura', 'Kulička', 'Zvonilka', 'Blankytka', 'Budkařka', 'Pírka'],
        penkava: ['Pěnkavka', 'Zorka', 'Finka', 'Růženka', 'Zpěvulka', 'Pípka', 'Jarnička', 'Třpytka'],
        parukarka: ['Parukářka', 'Chocholka', 'Korunka', 'Smrčka', 'Čupřinka', 'Borůvka', 'Šiška', 'Jehlička'],
        mlynarik: ['Kulička', 'Ocásek', 'Pírko', 'Růžík', 'Snížek', 'Vatík', 'Cukřík', 'Chmýřík'],
        zvonek: ['Zvoníček', 'Olivák', 'Žluťásek', 'Zelenka', 'Cvrček', 'Sluníčko', 'Rolnička', 'Zrnko'],
        cizek: ['Čížek', 'Citrónek', 'Olšík', 'Čepička', 'Smrček', 'Jiskřík', 'Zlatík', 'Šišák'],
        dlask: ['Pecka', 'Louskáček', 'Oříšek', 'Zobák', 'Třešník', 'Křídlík', 'Krunýřek', 'Silák'],
        krivka: ['Šiška', 'Kříženka', 'Borůvka', 'Smrčka', 'Červenka', 'Zobačka', 'Jedlička', 'Jehlička'],
        brkoslav: ['Chocholet', 'Jeřabinka', 'Voskáček', 'Zimník', 'Hedvábek', 'Cingrlátko', 'Pírko', 'Severníček'],
        kralicek: ['Korunek', 'Zlatohlávek', 'Jehliček', 'Drobeček', 'Píďalka', 'Pírko', 'Smrček', 'Zlaťáček'],
        kane: ['Kroužilka', 'Větrovka', 'Ostřice', 'Luční', 'Bystruška', 'Perutka', 'Hněduška', 'Polanka'],
        orel: ['Běloocas', 'Vichr', 'Rybníkář', 'Zlatozob', 'Vláďa', 'Rozpět', 'Sokolík', 'Vlnka'],
        leguan: ['Zelenáč', 'Hřebenáč', 'Lístek', 'Smaragd', 'Křovák', 'Pralesník', 'Šupináč', 'Lianka'],
        rosnicka: ['Kvačka', 'Rosnička', 'Hráška', 'Listěnka', 'Kapka', 'Skokanka', 'Zelenka', 'Dešťovka'],
        zluva: ['Zlatka', 'Flétnička', 'Třešnička', 'Slunečnice', 'Lipka', 'Hajnička', 'Moruška', 'Žlutěnka'],
        spacek: ['Perlička', 'Lesklík', 'Budkař', 'Třešňák', 'Hvizdálek', 'Švitora', 'Tečka', 'Hvězdík'],
        strizlik: ['Kulička', 'Drobek', 'Křovíčko', 'Ocásek', 'Hlasatel', 'Oříšek', 'Prcek', 'Kořínek'],
        krkavec: ['Vichr', 'Stín', 'Krók', 'Havraník', 'Skalák', 'Onyx', 'Mudrc', 'Bystrý'],
        kareta: ['Vlnka', 'Lagunka', 'Korálka', 'Ploutvička', 'Písečka', 'Mořenka', 'Krunýřka', 'Perla'],
        chobotnice: ['Inkoustka', 'Chápadélka', 'Tyrkyska', 'Úteska', 'Modřenka', 'Přísavka', 'Vlnka', 'Korálka'],
        alkoun: ['Útesák', 'Vlník', 'Potápka', 'Rybáček', 'Brázdík', 'Křídlák', 'Seveřan', 'Pěník'],
        tlustozoby: ['Tučňáček', 'Odvážlivec', 'Ledník', 'Skokánek', 'Hloubka', 'Kapitán', 'Frak', 'Krevetka'],
        kvesal: ['Smaragd', 'Závoj', 'Mlžík', 'Guate', 'Nefrit', 'Jiskra', 'Chocholka', 'Avokádko'],
        mandelik: ['Akrobat', 'Fialka', 'Kotrmelec', 'Duhovák', 'Safari', 'Pírko', 'Vývrtka', 'Tyrkys'],
        mandarinka: ['Plachetka', 'Mandarínek', 'Lampionek', 'Lotos', 'Čajík', 'Karneval', 'Kvačka', 'Hedvábka'],
        drozd: ['Cihláček', 'Zpěváček', 'Jarník', 'Červánek', 'Sadík', 'Tyrkys', 'Píšťalka', 'Hvízdal'],
        cetie: ['Rákoska', 'Pěnice', 'Skořička', 'Švitořka', 'Vějířka', 'Cihlinka', 'Tůňka', 'Hvízda'],
        emu: ['Běžec', 'Krokoun', 'Stepík', 'Pruháček', 'Smaragd', 'Chlupáč', 'Šlapač', 'Běhoun'],
        tinama: ['Porcelánka', 'Praleska', 'Olivka', 'Lesněnka', 'Mechulka', 'Hnědka', 'Tyrkyska', 'Šepotka'],
        sokol: ['Blesk', 'Střela', 'Vichr', 'Šíp', 'Skalák', 'Ostrý', 'Mrak', 'Dravec'],
        kulik: ['Zlaťák', 'Tundrák', 'Bahňáček', 'Kropenáč', 'Pískáček', 'Sluníčko', 'Rychlík', 'Hvízdík'],
        vlhovec: ['Šarlat', 'Plamínek', 'Rákosník', 'Křídlák', 'Uhlík', 'Mokřadník', 'Červík', 'Zpěvák'],
        dudek: ['Chocholáč', 'Dudáček', 'Korunka', 'Skořice', 'Pruhák', 'Sadáček', 'Upupa', 'Hřebenáč'],
        vlha: ['Duha', 'Tyrkyska', 'Včelařka', 'Sluníčko', 'Písečka', 'Vlhulína', 'Pestřenka', 'Jantarka'],
        konik: ['Korálek', 'Vlník', 'Mořáček', 'Kudrnáč', 'Bublík', 'Chalužník', 'Ocásek', 'Perloň'],
        mlok: ['Skvrník', 'Potůček', 'Zlatoň', 'Mecháček', 'Deštík', 'Lesáček', 'Kapálek', 'Onyx'],
        strasna: ['Zlatěnka', 'Slunečka', 'Jantarinka', 'Praleska', 'Kapička', 'Zlatuška', 'Žlutěnka', 'Citronka'],
        dvoubarva: ['Oranžovka', 'Pomeranka', 'Dvojbarva', 'Jiskřička', 'Hřejivka', 'Plamínka', 'Tůňka', 'Skokanka'],
        barvirska: ['Kobaltka', 'Safírka', 'Modřenka', 'Malířka', 'Paletka', 'Indigovka', 'Azůrka', 'Barvička'],
        trojbarva: ['Rubínka', 'Korálka', 'Malinka', 'Višňovka', 'Karmínka', 'Jahůdka', 'Kvítka', 'Praleska'],
        rohatka: ['Růžkatka', 'Lístka', 'Podzimka', 'Mechulka', 'Kapradka', 'Žabinka', 'Kůrka', 'Hnědka'],
        yatagarasu: ['Kuro', 'Slunečník', 'Třínožek', 'Úsvit', 'Zlatokřídl', 'Paprsek', 'Kintsugi', 'Javorek'],
        triceratops: ['Rohánek', 'Límeček', 'Dupánek', 'Tříroháč', 'Kapraďák', 'Buclík', 'Trojhránek', 'Houževňák'],
        stegosaurus: ['Ostnáč', 'Hřebínek', 'Destík', 'Švihálek', 'Švestík', 'Loudálek', 'Valoušek', 'Trnáček'],
        brachiosaurus: ['Dlouhokrk', 'Kolohnát', 'Žebříček', 'Věžák', 'Obřík', 'Listoun', 'Stromáček', 'Mrakoun'],
        archaeopteryx: ['Drápek', 'Prapírko', 'Větvík', 'Inkoust', 'Plachtík', 'Opeřenec', 'Zoubek', 'Pravěčník'],
        koi: ['Ploutvík', 'Brokát', 'Vousek', 'Kohák', 'Bublínek', 'Skvrnek', 'Rybníček', 'Šupináček'],
        krevetka: ['Třešinka', 'Tykadélka', 'Cvrnkalka', 'Perlička', 'Řasenka', 'Bublinka', 'Rubínka', 'Nožička'],
        hydra: ['Lerna', 'Rákosinka', 'Mokřinka', 'Sedmihláska', 'Hadinka', 'Orobinka', 'Vlněnka', 'Amymóna'],
        bazilisek: ['Rubínek', 'Granátek', 'Regulus', 'Kralevic', 'Korunek', 'Erbík', 'Plinius', 'Zlatoch'],
        ohnivak: ['Plamínek', 'Zářivka', 'Jablíčko', 'Zlatoper', 'Světlonoš', 'Sadař', 'Ryzáček', 'Svítílek'],
        cinskydrak: ['Lung', 'Dešťák', 'Perlík', 'Peřej', 'Vousáč', 'Nefrit', 'Mlžníček', 'Štěstík'],
        bennu: ['Ranní paprsek', 'Nil', 'Lotosek', 'Chocholka', 'Rákosníček', 'Papyrus', 'Bledule', 'Rozbřesk'],
        dodo: ['Dodík', 'Mauric', 'Kolébal', 'Baculka', 'Ebínek', 'Oříšek', 'Plodík', 'Batolák'],
        origami: ['Skládanka', 'Papírek', 'Lístek', 'Šustík', 'Přehyb', 'Hrana', 'Obálka', 'Archík'],
        pchanku: ['Chaosek', 'Horák', 'Obřík', 'Nebeklenek', 'Kamínek', 'Mlhovín', 'Prvník', 'Kolos'],
        kejhal: ['Úsvitek', 'Zlatohlas', 'Kejhalka', 'Rozednílek', 'Paprsek', 'Gagík', 'Jitřenka', 'Zobáček'],
        cheprer: ['Skarab', 'Kulička', 'Lazur', 'Rozbřesk', 'Koulik', 'Zlatokrov', 'Nilek', 'Sluníčko'],
        motyl: ['Třpytka', 'Zrcadélko', 'Sklíčko', 'Fialek', 'Večerník', 'Uhlík', 'Lávek', 'Půlnočník']
    };
    // Neznámý druh, který není sova (nový tvor bez vlastního seznamu): jména bez sovího nádechu
    const NEUTRAL_NAMES = ['Puntík', 'Kulička', 'Hvězdička', 'Bambulka', 'Lískáček', 'Šiška', 'Knoflík', 'Jiskřička'];
    const isOwlName = (sp) => Boolean(SPECIES[sp]) && !SPECIES[sp].bird && !SPECIES[sp].reptile && !SPECIES[sp].bug && !SPECIES[sp].fish && SPECIES[sp].tier !== 'super';
    const namesFor = (sp) => {
        if (SPECIES_NAMES[sp]) return SPECIES_NAMES[sp];
        if (!sp || isOwlName(sp)) return NAMES;
        const group = isBirdSp(sp) ? GROUP_NAMES.ptak : isReptileSp(sp) ? GROUP_NAMES.plaz : null;
        if (!group) return NEUTRAL_NAMES;
        return SPECIES[sp].g === 'f' ? group.f : group.m;
    };
    const nameFor = (sp, id) => { const list = namesFor(sp); return list[hash(String(id)) % list.length]; };
    // Dospělý: dospělost zapsaná (c.adult), nebo už dorostl (zápis přijde při nejbližším usazení)
    const grownUp = (c) => Boolean(c && c.hatched) && (Boolean(c.adult) || isAdult(c));
    // Den, kdy se jméno přepne (zvykání skončí)
    const switchDay = (nz) => addDays(nz.d, JMENO_DNY);

    // --- Čištění (cleanCreature): rn = rodné jméno, nz = rozpracované přejmenování dospělého ---
    // Dospělý se jménem, který rodné jméno ještě nemá (starší uložení, záloha, přijatý tvor bez rn), dostane za rodné své současné
    // jméno. Vejce ani mládě nic z toho nemají.
    const cleanJmeno = (raw, out) => {
        if (!out.hatched) return;
        const rn = cleanName(raw.rn);
        if (rn) out.rn = rn;
        else if (out.name && grownUp(out)) out.rn = out.name;
        if (!out.rn || !isObject(raw.nz) || !isDay(raw.nz.d)) return;
        const n = cleanName(raw.nz.n);
        if (n && n !== out.name) out.nz = { n, d: raw.nz.d };
    };

    // --- Sloučení dvou zařízení (mergeCreature): novější rozhodnutí o jméně vyhrává celé, rodné jméno se nepřepíše ---
    const mergeJmeno = (x, y, out) => {
        let win = y.nameAt > x.nameAt ? y : x;
        if (x.nameAt === y.nameAt && Boolean(x.nz) !== Boolean(y.nz)) {
            // Stejné rozhodnutí: jedno zařízení už zvykání dokončilo (jméno = nové), nebo starší verze aplikace zvykání nezná
            // (jméno = dosavadní, nz chybí). Dokončené vyhrává, jinak zvykání zůstane.
            const busy = x.nz ? x : y;
            const other = busy === x ? y : x;
            win = other.name === busy.nz.n ? other : busy;
        }
        const other = win === x ? y : x;
        out.name = win.name || other.name;
        out.nameAt = Math.max(x.nameAt, y.nameAt);
        delete out.nz;
        delete out.rn;
        // Rodné jméno: když ho má jen jedno zařízení, platí to; když obě různé, to od dřívější dospělosti (pak to dřív v abecedě),
        // ať je výsledek na obou zařízeních stejný
        const order = (c) => `${c.adult || '9999-99-99'}|${c.rn}`;
        const born = [x, y].filter(c => c.rn).sort((a, b) => (order(a) < order(b) ? -1 : order(a) > order(b) ? 1 : 0))[0];
        if (born) out.rn = born.rn;
        else if (out.hatched && out.name && grownUp(out)) out.rn = out.name;
        if (out.rn && win.nz && win.nz.n !== out.name) out.nz = { n: win.nz.n, d: win.nz.d };
    };

    // --- Usazení (settle): rodné jméno v den dospění, přepnutí jména po zvykání. events: { kind: 'jmeno', id, from, to } ---
    const settleJmena = (state, today, events = []) => {
        for (const [id, c] of Object.entries(state.c)) {
            if (!c.hatched || c.w === 'memory') continue;
            if (!c.rn && c.name && grownUp(c)) c.rn = c.name;
            if (!c.nz) continue;
            if (c.nz.n === c.name) { delete c.nz; continue; }
            if (isDay(today) && today >= switchDay(c.nz)) {
                events.push({ kind: 'jmeno', id, from: c.name, to: c.nz.n });
                c.name = c.nz.n;
                delete c.nz;
            }
        }
        return events;
    };

    // --- Přejmenování (profil tvora, tužka u jména). Vrací { state, ok, now (platí hned), next (zvyká si), left, cancel, same } ---
    // Mládě a tvor bez rodného jména (dospělý, který přišel bez jména): jméno platí hned, u dospělého se stane rodným.
    // Dospělý s rodným jménem: začne zvykání (JMENO_DNY dní). Dosavadní jméno zvykání zruší, jiné nové jméno ho začne znovu.
    const rename = (input, id, name, now = Date.now(), today = '') => {
        const c0 = input.c[id];
        const clean = cleanName(name);
        if (!c0 || !c0.hatched || !clean) return fail(input, 'Jméno nejde uložit.');
        // Sprosté jméno (slova.js, docs/sovicka/99-sprosta-slova.md) nejde uložit. Dřív uložené zůstává, ostatní vidí jen druh
        if (clean !== c0.name && Slova.bad(clean)) return fail(input, Slova.MESSAGE);
        const state = clone(input);
        const c = state.c[id];
        if (!grownUp(c) || !c.rn) {
            c.name = clean;
            c.nameAt = bump(c.nameAt, now);
            delete c.nz;
            if (grownUp(c)) c.rn = clean;
            return { state, ok: true, now: true };
        }
        if (clean === c.name) {
            if (!c.nz) return { state: input, ok: true, same: true };
            delete c.nz;
            c.nameAt = bump(c.nameAt, now);
            return { state, ok: true, cancel: true };
        }
        if (c.nz && c.nz.n === clean) return { state: input, ok: true, same: true, next: clean, left: daysLeft(c, isDay(today) ? today : pragueDayOf(now)) };
        c.nz = { n: clean, d: isDay(today) ? today : pragueDayOf(now) };
        c.nameAt = bump(c.nameAt, now);
        return { state, ok: true, next: clean, left: JMENO_DNY };
    };
    // Zrušit zvykání: zůstane dosavadní jméno
    const cancelRename = (input, id, now = Date.now()) => {
        const c0 = input.c[id];
        if (!c0 || !c0.nz) return fail(input, 'Na nové jméno si nezvyká.');
        const state = clone(input);
        delete state.c[id].nz;
        state.c[id].nameAt = bump(state.c[id].nameAt, now);
        return { state, ok: true };
    };
    // Kolik dní zvykání ještě zbývá (aspoň 1, dokud se jméno nepřepne)
    const daysLeft = (c, today) => (c && c.nz && isDay(today) ? Math.max(1, dayNum(switchDay(c.nz)) - dayNum(today)) : 0);
    // Pro okna: { name, born (rodné jméno, jen když se liší od současného), next (nové jméno při zvykání), left (dní), at (den přepnutí),
    // adult (přejmenování půjde přes zvykání) }
    const nameInfo = (c, today) => {
        if (!c) return null;
        const due = c.nz && isDay(today) && today >= switchDay(c.nz);
        const name = due ? c.nz.n : c.name;
        const next = c.nz && !due ? c.nz.n : '';
        return {
            name, born: c.rn && c.rn !== name ? c.rn : '', next, left: next ? daysLeft(c, today) : 0, at: next ? switchDay(c.nz) : '',
            adult: grownUp(c) && Boolean(c.rn)
        };
    };
    // Vývojář (zkušební režim): zvykání hned hotové (začátek se posune o JMENO_DNY dní zpátky, settle jméno přepne)
    const devNameNow = (input, id, today) => {
        const c0 = input.c[id];
        if (!c0 || !c0.nz) return fail(input, 'Na nové jméno si nezvyká.');
        const state = clone(input);
        state.c[id].nz = { ...state.c[id].nz, d: addDays(today, -JMENO_DNY) };
        return { state, ok: true };
    };

    return { JMENO_DNY, NAMES, grownUp, cleanJmeno, mergeJmeno, settleJmena, rename, cancelRename, nameInfo, devNameNow, nameFor, namesFor };
});
