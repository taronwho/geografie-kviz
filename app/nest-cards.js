// Karty tvorů z Hnízda: jak padají a jak se vylepšují (docs/SOVICKA.md oddíl 24). Čistá logika bez DOMu: vzácnosti stylů, zařazení
// stylů do vzácností (STYLE_TIER, jediná tabulka), šance podle vzácnosti tvora, pojistka proti smůle, leštění, album stylů a sloučení.
// Kreslení stylů má nest-card.js (a nest-card-styles.js); nest.js sem volá při dospělosti, milníku, sloučení a čištění stavu.
//
// Každý tvor má jednu kartu. Mění se jen styl (vzhled): čistě kosmetický, nic nepřidává a v soutěžích nehraje roli. Žádné placení,
// žádné kupované balíčky; los je ze semínka hráče a id tvora (stejný na všech zařízeních, nedá se přelosovat novým načtením), šance jsou
// vidět v okně a leštění je jisté (hráč vybere ze tří stylů).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestCards = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Vzácnosti stylů od nejběžnější; barva = záblesk před otočením karty a štítek v okně (světle i tmavě čitelné s tmavým písmem)
    const TIERS = [
        { id: 'zakladni', name: 'Základní', color: '#9aa3ad' },
        { id: 'obycejna', name: 'Obyčejná', color: '#eef2f6' },
        { id: 'neobvykla', name: 'Neobvyklá', color: '#4cc26a' },
        { id: 'vzacna', name: 'Vzácná', color: '#4f9bff' },
        { id: 'epicka', name: 'Epická', color: '#b07cff' },
        { id: 'legendarni', name: 'Legendární', color: '#ffc23d' },
        { id: 'extremni', name: 'Extrémně vzácná', color: '#ff6fb5' },
        { id: 'neuveritelna', name: 'Neuvěřitelně vzácná', color: '#36e0d0' },
        // Mega vzácná (1. 12. 2026, přání hráče): nad vším, štítek duhový přechod (src/input.css .hn-tier-mega), odhalení nejdramatičtější
        { id: 'mega', name: 'Mega vzácná', color: '#ffd36a' },
        // Luxusní (6. 12. 2026, přání hráče): samostatná nejvyšší skupina, deset střídmých materiálů (nest-card-luxus.js), šance 0,01 %
        // u každého tvora; štítek kovový přechod (src/input.css .hn-tier-luxus), odhalení s pomalým kovovým odleskem
        { id: 'luxus', name: 'Luxusní', color: '#d8c8a0' }
    ];
    const TIER_IDS = TIERS.map(t => t.id);
    const tierIndex = (id) => TIER_IDS.indexOf(id);
    const tierName = (id) => (TIERS[tierIndex(id)] || TIERS[0]).name;
    // Rub karty podle vzácnosti (přání hráče 1. 12. 2026, docs/OBRAZKY.md č. 1960–1968): rub napoví vzácnost už při příletu. Jediné
    // místo, kde se rub vybírá: id obrázku, CSS třídy (src/input.css .hn-card-back-<id>) a cesta. Od Legendární jemný třpyt
    // (.hn-card-back-shine). Neznámá vzácnost = starý společný rub karta-rub.webp (č. 1581).
    const BACK_SHINE = ['legendarni', 'extremni', 'neuveritelna', 'mega', 'luxus'];
    // Mudrlant uprostřed rubu má pevnou barvu obleku sladěnou s rubem (přání hráče 6. 12. 2026), ne barvu z Nastavení:
    // icons/logo[-<barva>].webp; obrázek nese data-keep, aby ho look-robes.js nepřebarvil
    const BACK_LOGO = { zakladni: 'vinova', obycejna: 'cerna', neobvykla: 'zelena', vzacna: 'modra', epicka: 'fialova', legendarni: 'zlata',
        extremni: 'ruzova', neuveritelna: 'bila', mega: 'fialova', luxus: 'zlata' };
    const logoOf = (color) => `icons/logo${color && color !== 'vinova' ? `-${color}` : ''}.webp`;
    const backOf = (tier) => {
        if (!TIER_IDS.includes(tier)) return { id: 'karta-rub', cls: 'hn-card-back', src: 'icons/textury/karta-rub.webp', shine: false, logo: logoOf('vinova') };
        const shine = BACK_SHINE.includes(tier);
        return { id: `karta-rub-${tier}`, cls: `hn-card-back hn-card-back-${tier}${shine ? ' hn-card-back-shine' : ''}`, src: `icons/textury/karta-rub-${tier}.webp`, shine, logo: logoOf(BACK_LOGO[tier]) };
    };

    // ===== Zařazení stylů do vzácností: JEDINÁ tabulka. Přesun stylu = přepsat jeho vzácnost tady (nic jiného se nemění; šance platí
    // pro vzácnost, ne pro styl, a uvnitř vzácnosti mají styly stejnou šanci). Číslo v komentáři = číslo návrhu. =====
    const STYLE_TIER = {
        les: 'zakladni', // 21 Základní · Les
        louka: 'zakladni', // 22 Základní · Louka
        nebe: 'zakladni', // 23 Základní · Nebe
        drevo: 'zakladni', // 24 Základní · Dřevo
        papir: 'zakladni', // 25 Základní · Papír
        list: 'obycejna', // 1 Přírodovědný list
        znamka: 'obycejna', // 6 Poštovní známka
        sesit: 'obycejna', // 7 Sešit s pastelkami
        noviny: 'obycejna', // 8 Mimořádné vydání
        kolaz: 'obycejna', // 9 Papírová koláž
        cokolada: 'neobvykla', // 2 Obrázek z čokolády
        pas: 'neobvykla', // 10 Cestovní pas
        mapa: 'neobvykla', // 11 Stará mapa
        linoryt: 'neobvykla', // 12 Linoryt
        vysivka: 'neobvykla', // 13 Výšivka
        kronika: 'vzacna', // 4 Lesní kronika
        akvarel: 'vzacna', // 14 Akvarel
        akvarium: 'vzacna', // 15 Říční akvárium
        mraz: 'vzacna', // 16 Mráz na skle
        souhvezdi: 'epicka', // 3 Karta souhvězdí
        vitraz: 'epicka', // 17 Vitráž
        mozaika: 'epicka', // 18 Mozaika
        folie: 'legendarni', // 5 Duhová fólie
        hologram: 'legendarni', // 19 Hologram
        razba: 'legendarni', // 20 Zlatá ražba
        polarni: 'extremni', // 26 Polární záře
        jantar: 'extremni', // 27 Jantar
        geoda: 'extremni', // 28 Geoda
        klenot: 'neuveritelna', // 29 Kosmický klenot
        koruna: 'neuveritelna', // 30 Sluneční koruna
        mlhovina: 'mega', // 31 Kosmická mlhovina
        zrcadla: 'mega', // 32 Zrcadlový labyrint
        bourka: 'mega', // 33 Bouřkové nebe
        vodopad: 'mega', // 34 Duhový vodopád
        strom: 'mega', // 35 Strom života
        // Rozšíření 6. 12. 2026 (přání hráče: víc stylů v každé vzácnosti); čísla 36–45 mají vaječné styly
        hory: 'zakladni', // 46 Základní · Hory
        more: 'zakladni', // 47 Základní · Moře
        snih: 'zakladni', // 48 Základní · Sníh
        pole: 'zakladni', // 49 Základní · Pole
        noc: 'zakladni', // 50 Základní · Noc
        modrotisk: 'obycejna', // 51 Modrotisk
        ubrus: 'obycejna', // 52 Kostkovaný ubrus
        origami: 'obycejna', // 53 Origami
        tabule: 'obycejna', // 54 Školní tabule
        lidovy: 'obycejna', // 55 Lidový ornament
        kaleidoskop: 'epicka', // 56 Kaleidoskop
        neon: 'epicka', // 57 Neonová noc
        porcelan: 'epicka', // 58 Modrý porcelán
        pavi: 'epicka', // 59 Paví pera
        lucerny: 'epicka', // 60 Papírové lucerny
        opal: 'legendarni', // 61 Opál
        smaragd: 'legendarni', // 62 Smaragdová fólie
        ohnostroj: 'legendarni', // 63 Ohňostroj
        zlatylist: 'legendarni', // 64 Zlatý list
        hranol: 'legendarni', // 65 Duhový hranol
        lava: 'extremni', // 66 Lávový proud
        hlubina: 'extremni', // 67 Svítící hlubina
        ledovec: 'extremni', // 68 Ledovcová jeskyně
        koraly: 'extremni', // 69 Korálový útes
        fatamorgana: 'extremni', // 70 Fata morgána
        cernadira: 'neuveritelna', // 71 Černá díra
        zatmeni: 'neuveritelna', // 72 Zatmění Slunce
        supernova: 'neuveritelna', // 73 Supernova
        prstence: 'neuveritelna', // 74 Prstence Saturnu
        kometa: 'neuveritelna', // 75 Kometa
        // Luxusní 76–85 (materiály, nest-card-luxus.js)
        chrom: 'luxus', // 76 Černý chrom
        zlato: 'luxus', // 77 Zlato
        stribro: 'luxus', // 78 Stříbro
        platina: 'luxus', // 79 Platina
        obsidian: 'luxus', // 80 Obsidián
        perlet: 'luxus', // 81 Perleť
        ruzovezlato: 'luxus', // 82 Růžové zlato
        karbon: 'luxus', // 83 Karbon
        mramor: 'luxus', // 84 Mramor se zlatem
        titan: 'luxus', // 85 Titan
        // Rozšíření 7. 12. 2026 (víc stylů v Neobvyklé a Vzácné, nest-card-dalsi.js); čísla 86–103 mají vaječné styly, proto 104–114.
        // Nové styly jsou v pořadí až za dosavadními, karty, které hráči už mají, nesou uložený styl a nemění se
        intarzie: 'neobvykla', // 104 Intarzie
        terakota: 'neobvykla', // 105 Terakota
        sgrafito: 'neobvykla', // 106 Sgrafito
        med: 'neobvykla', // 107 Tepaná měď
        svetr: 'neobvykla', // 108 Pletený svetr
        krajka: 'vzacna', // 109 Paličkovaná krajka
        filigran: 'vzacna', // 110 Filigrán
        lak: 'vzacna', // 111 Lakovaná skříňka
        tapiserie: 'vzacna', // 112 Tapiserie
        hedvabi: 'vzacna', // 113 Hedvábný šátek
        malachit: 'vzacna', // 114 Malachit
        // Rozšíření 25. 12. 2026 (přání uživatele: víc Mega vzácných, nest-card-mega-dalsi.js), malované podklady, čísla 115–126
        poklad: 'mega', // 115 Dračí poklad
        ostrovy: 'mega', // 116 Létající ostrovy
        atlantida: 'mega', // 117 Ztracená Atlantida
        hodinar: 'mega', // 118 Stroj času
        houby: 'mega', // 119 Houbový hvozd
        knihovna: 'mega', // 120 Kouzelná knihovna
        tresne: 'mega', // 121 Noc třešňových květů
        alchymie: 'mega', // 122 Alchymická dílna
        chram: 'mega', // 123 Chrám slunce
        cukrarna: 'mega', // 124 Cukrové království
        portal: 'mega', // 125 Brána světů
        karneval: 'mega', // 126 Noční karneval
        // Velké rozšíření 25. 12. 2026 (přání uživatele: 117 nových karet ve všech vzácnostech), malované podklady, čísla 127–243.
        // Základní kreslí nest-card-styles.js, Luxusní nest-card-luxus.js, Mega nest-card-mega-dalsi.js, ostatní nest-card-obrazy.js
        gejzir: 'extremni', // 127 Duhový pramen
        kanon: 'extremni', // 128 Vlnitý kaňon
        zrcadleni: 'extremni', // 129 Nebeské zrcadlo
        levandule: 'extremni', // 130 Levandulový soumrak
        javor: 'extremni', // 131 Javorový oheň
        fjord: 'extremni', // 132 Půlnoční slunce
        priliv: 'extremni', // 133 Zářící příliv
        svetlusky: 'neuveritelna', // 134 Světluščí les
        kristaly: 'neuveritelna', // 135 Křišťálová jeskyně
        palac: 'neuveritelna', // 136 Ledový palác
        orchideje: 'neuveritelna', // 137 Skleník orchidejí
        lastura: 'neuveritelna', // 138 Srdce lastury
        oaza: 'neuveritelna', // 139 Oáza pod hvězdami
        zlatyles: 'neuveritelna', // 140 Zlatý les
        snezitko: 'neuveritelna', // 141 Sněžítko
        bubliny: 'neuveritelna', // 142 Mýdlové bubliny
        balony: 'neuveritelna', // 143 Balónové ráno
        duhovymost: 'neuveritelna', // 144 Duhový most
        ohnivekvety: 'neuveritelna', // 145 Ohnivé květy
        vlna: 'neuveritelna', // 146 Skleněná vlna
        avalon: 'legendarni', // 147 Mystický ostrov
        pirati: 'legendarni', // 148 Pirátský poklad
        hrad: 'legendarni', // 149 Rytířský hrad
        pyramida: 'legendarni', // 150 Zapomenutá pyramida
        vikingove: 'legendarni', // 151 Vikinská loď
        zapad: 'legendarni', // 152 Divoký západ
        olymp: 'legendarni', // 153 Olymp
        tisicnoci: 'legendarni', // 154 Tisíc a jedna noc
        kamennykruh: 'legendarni', // 155 Kamenný kruh
        ponorka: 'legendarni', // 156 Kapitánova ponorka
        expres: 'legendarni', // 157 Noční expres
        pravek: 'legendarni', // 158 Ztracený pravěk
        carodej: 'epicka', // 159 Čarodějova věž
        stanice: 'epicka', // 160 Vesmírná stanice
        vzducholod: 'epicka', // 161 Vzducholoď
        stinohra: 'epicka', // 162 Stínohra
        sklarna: 'epicka', // 163 Sklárna
        observator: 'epicka', // 164 Hvězdárna
        benatky: 'epicka', // 165 Noc v Benátkách
        korunystromu: 'epicka', // 166 Vesnice v korunách
        labyrint: 'epicka', // 167 Růžový labyrint
        vily: 'epicka', // 168 Vílí mýtina
        dul: 'epicka', // 169 Trpasličí důl
        zenzahrada: 'epicka', // 170 Zenová zahrada
        divadlo: 'vzacna', // 171 Staré divadlo
        tus: 'vzacna', // 172 Kresba tuší
        herbar: 'vzacna', // 173 Zlatý herbář
        lekniny: 'vzacna', // 174 Leknínové jezírko
        kintsugi: 'vzacna', // 175 Zlatě spravené
        secese: 'vzacna', // 176 Secesní zahrada
        freska: 'vzacna', // 177 Antická freska
        astrolab: 'vzacna', // 178 Astroláb
        terarium: 'vzacna', // 179 Terárium
        hracistrojek: 'vzacna', // 180 Hrací strojek
        keramika: 'neobvykla', // 181 Glazovaná keramika
        kuze: 'neobvykla', // 182 Ražená kůže
        prouti: 'neobvykla', // 183 Proutěný košík
        macrame: 'neobvykla', // 184 Macramé
        kovani: 'neobvykla', // 185 Kované železo
        kachle: 'neobvykla', // 186 Kachlová kamna
        pernik: 'neobvykla', // 187 Zdobený perník
        batika: 'neobvykla', // 188 Batika
        plst: 'neobvykla', // 189 Plstěná krajina
        oblazky: 'neobvykla', // 190 Říční oblázky
        vosk: 'neobvykla', // 191 Včelí vosk
        quilling: 'neobvykla', // 192 Papírové spirály
        pisek: 'neobvykla', // 193 Barevný písek
        rezba: 'neobvykla', // 194 Lidová řezba
        smalt: 'neobvykla', // 195 Smaltovaná cedule
        pohlednice: 'obycejna', // 196 Pohlednice
        jizdenka: 'obycejna', // 197 Stará jízdenka
        kalendar: 'obycejna', // 198 Trhací kalendář
        recept: 'obycejna', // 199 Rodinný recept
        noty: 'obycejna', // 200 Notový papír
        krizovka: 'obycejna', // 201 Křížovka
        obalka: 'obycejna', // 202 Dopis v obálce
        karton: 'obycejna', // 203 Kartonové divadlo
        nastenka: 'obycejna', // 204 Korková nástěnka
        milimetr: 'obycejna', // 205 Milimetrový papír
        negativ: 'obycejna', // 206 Filmový pás
        fotoalbum: 'obycejna', // 207 Rodinné album
        samolepky: 'obycejna', // 208 Sešit se samolepkami
        krida: 'obycejna', // 209 Křídou na chodníku
        vodovky: 'obycejna', // 210 Vodovky
        knofliky: 'obycejna', // 211 Krabička knoflíků
        prosivani: 'obycejna', // 212 Prošívaná deka
        dzinovina: 'obycejna', // 213 Džínovina
        puzzle: 'obycejna', // 214 Rozsypané puzzle
        kostky: 'obycejna', // 215 Stavebnice
        jezero: 'zakladni', // 216 Základní · Jezero
        reka: 'zakladni', // 217 Základní · Řeka
        plaz: 'zakladni', // 218 Základní · Pláž
        poust: 'zakladni', // 219 Základní · Poušť
        ostrov: 'zakladni', // 220 Základní · Ostrov
        zahrada: 'zakladni', // 221 Základní · Zahrada
        sad: 'zakladni', // 222 Základní · Jabloňový sad
        vinice: 'zakladni', // 223 Základní · Vinice
        mokrad: 'zakladni', // 224 Základní · Mokřad
        skaly: 'zakladni', // 225 Základní · Skalní město
        jeskyne: 'zakladni', // 226 Základní · Jeskyně
        dest: 'zakladni', // 227 Základní · Déšť
        duha: 'zakladni', // 228 Základní · Duha
        mlha: 'zakladni', // 229 Základní · Mlha
        svitani: 'zakladni', // 230 Základní · Svítání
        soumrak: 'zakladni', // 231 Základní · Soumrak
        jaro: 'zakladni', // 232 Základní · Jaro
        leto: 'zakladni', // 233 Základní · Léto
        podzim: 'zakladni', // 234 Základní · Podzim
        zima: 'zakladni', // 235 Základní · Zima
        diamant: 'luxus', // 236 Diamant
        lapis: 'luxus', // 237 Lapis lazuli
        damasek: 'luxus', // 238 Damašková ocel
        cernaperla: 'luxus', // 239 Černá perleť
        nefrit: 'luxus', // 240 Císařský nefrit
        klenotnice: 'mega', // 241 Královská klenotnice
        mesicnipalac: 'mega', // 242 Měsíční palác
        zivly: 'mega' // 243 Chrám živlů
    };
    // Pořadí stylů (číslo návrhu): stejné pořadí na všech zařízeních pro los uvnitř vzácnosti a pro album
    const STYLE_NO = {
        list: 1, cokolada: 2, souhvezdi: 3, kronika: 4, folie: 5, znamka: 6, sesit: 7, noviny: 8, kolaz: 9, pas: 10, mapa: 11, linoryt: 12, vysivka: 13,
        akvarel: 14, akvarium: 15, mraz: 16, vitraz: 17, mozaika: 18, hologram: 19, razba: 20, les: 21, louka: 22, nebe: 23, drevo: 24, papir: 25,
        polarni: 26, jantar: 27, geoda: 28, klenot: 29, koruna: 30, mlhovina: 31, zrcadla: 32, bourka: 33, vodopad: 34, strom: 35,
        hory: 46, more: 47, snih: 48, pole: 49, noc: 50, modrotisk: 51, ubrus: 52, origami: 53, tabule: 54, lidovy: 55,
        kaleidoskop: 56, neon: 57, porcelan: 58, pavi: 59, lucerny: 60, opal: 61, smaragd: 62, ohnostroj: 63, zlatylist: 64, hranol: 65,
        lava: 66, hlubina: 67, ledovec: 68, koraly: 69, fatamorgana: 70, cernadira: 71, zatmeni: 72, supernova: 73, prstence: 74, kometa: 75,
        chrom: 76, zlato: 77, stribro: 78, platina: 79, obsidian: 80, perlet: 81, ruzovezlato: 82, karbon: 83, mramor: 84, titan: 85,
        intarzie: 104, terakota: 105, sgrafito: 106, med: 107, svetr: 108, krajka: 109, filigran: 110, lak: 111, tapiserie: 112, hedvabi: 113, malachit: 114,
        poklad: 115, ostrovy: 116, atlantida: 117, hodinar: 118, houby: 119, knihovna: 120, tresne: 121, alchymie: 122, chram: 123,
        cukrarna: 124, portal: 125, karneval: 126,
        gejzir: 127, kanon: 128, zrcadleni: 129, levandule: 130, javor: 131, fjord: 132, priliv: 133, svetlusky: 134, kristaly: 135, palac: 136, orchideje: 137, lastura: 138, oaza: 139,
        zlatyles: 140, snezitko: 141, bubliny: 142, balony: 143, duhovymost: 144, ohnivekvety: 145, vlna: 146, avalon: 147, pirati: 148, hrad: 149, pyramida: 150, vikingove: 151, zapad: 152,
        olymp: 153, tisicnoci: 154, kamennykruh: 155, ponorka: 156, expres: 157, pravek: 158, carodej: 159, stanice: 160, vzducholod: 161, stinohra: 162, sklarna: 163, observator: 164, benatky: 165,
        korunystromu: 166, labyrint: 167, vily: 168, dul: 169, zenzahrada: 170, divadlo: 171, tus: 172, herbar: 173, lekniny: 174, kintsugi: 175, secese: 176, freska: 177, astrolab: 178,
        terarium: 179, hracistrojek: 180, keramika: 181, kuze: 182, prouti: 183, macrame: 184, kovani: 185, kachle: 186, pernik: 187, batika: 188, plst: 189, oblazky: 190, vosk: 191,
        quilling: 192, pisek: 193, rezba: 194, smalt: 195, pohlednice: 196, jizdenka: 197, kalendar: 198, recept: 199, noty: 200, krizovka: 201, obalka: 202, karton: 203, nastenka: 204,
        milimetr: 205, negativ: 206, fotoalbum: 207, samolepky: 208, krida: 209, vodovky: 210, knofliky: 211, prosivani: 212, dzinovina: 213, puzzle: 214, kostky: 215, jezero: 216, reka: 217,
        plaz: 218, poust: 219, ostrov: 220, zahrada: 221, sad: 222, vinice: 223, mokrad: 224, skaly: 225, jeskyne: 226, dest: 227, duha: 228, mlha: 229, svitani: 230,
        soumrak: 231, jaro: 232, leto: 233, podzim: 234, zima: 235, diamant: 236, lapis: 237, damasek: 238, cernaperla: 239, nefrit: 240, klenotnice: 241, mesicnipalac: 242, zivly: 243
    };
    const STYLE_IDS = Object.keys(STYLE_NO).sort((a, b) => STYLE_NO[a] - STYLE_NO[b]);
    // ===== Vaječné styly (docs/SOVICKA.md oddíl 30, přání hráče 1. 12. 2026): jen pro karty vzácných vajec, různá hnízda. Taky JEDINÁ
    // tabulka vzácností. Původně od Obyčejné po Legendární po dvou (36–45: 36–40 kreslí kód, 41–45 mají malovaný podklad
    // icons/karty/vejce-*.webp, prompty docs/OBRAZKY.md oddíl 60). Rozšíření 6. 12. 2026 (přání hráče, čísla 86–103, vše kreslí kód):
    // Obyčejná až Legendární po čtyřech a nově i Extrémně, Neuvěřitelně, Mega vzácná po dvou a Luxusní po dvou, takže karta vejce může
    // padnout ve vaječném stylu v každé vzácnosti kromě Základní. Karta tvora, karta fáze ani leštění karty tvora je nikdy nedostanou
    // (leštění karty vejce nabízí jen vaječné styly), v albu stylů jsou jen objevené. =====
    const EGG_STYLE_TIER = {
        mechove: 'obycejna', // 36 Mechové hnízdo
        slamene: 'obycejna', // 37 Slaměné hnízdo v dubu
        snezne: 'neobvykla', // 38 Sněžné hnízdo
        poustni: 'neobvykla', // 39 Pouštní hnízdo
        rakosove: 'vzacna', // 40 Rákosové hnízdo u rybníka
        krmitko: 'vzacna', // 41 Vánoční krmítko
        orli: 'epicka', // 42 Skalní orlí hnízdo
        prales: 'epicka', // 43 Hnízdo v pralese
        hvezdne: 'legendarni', // 44 Hvězdné hnízdo
        zlate: 'legendarni', // 45 Zlaté legendární hnízdo
        // Rozšíření 6. 12. 2026 (86–103)
        lucni: 'obycejna', // 86 Hnízdo v rozkvetlé louce
        strecha: 'obycejna', // 87 Hnízdo pod střechou
        podzimni: 'neobvykla', // 88 Podzimní hnízdo
        kvetinac: 'neobvykla', // 89 Hnízdo v květináči na okně
        mapove: 'vzacna', // 90 Hnízdo v knihovně starých map
        majak: 'vzacna', // 91 Hnízdo na majáku
        hodinove: 'epicka', // 92 Hodinové mosazné hnízdo
        sopecne: 'epicka', // 93 Sopečné hnízdo
        krystalove: 'legendarni', // 94 Hnízdo v krystalové jeskyni
        rajske: 'legendarni', // 95 Hnízdo v rajské zahradě
        koralove: 'extremni', // 96 Hnízdo v korálovém útesu
        polarnizare: 'extremni', // 97 Ledové hnízdo pod polární září
        galakticke: 'neuveritelna', // 98 Galaktické hnízdo
        mesicni: 'neuveritelna', // 99 Hnízdo v měsíčním kráteru
        fenixi: 'mega', // 100 Fénixí hnízdo
        duhove: 'mega', // 101 Hnízdo na duhovém mostě
        klenotnicke: 'luxus', // 102 Klenotnické hnízdo
        sametove: 'luxus' // 103 Sametové hnízdo
    };
    const EGG_STYLE_NO = {
        mechove: 36, slamene: 37, snezne: 38, poustni: 39, rakosove: 40, krmitko: 41, orli: 42, prales: 43, hvezdne: 44, zlate: 45,
        lucni: 86, strecha: 87, podzimni: 88, kvetinac: 89, mapove: 90, majak: 91, hodinove: 92, sopecne: 93, krystalove: 94, rajske: 95,
        koralove: 96, polarnizare: 97, galakticke: 98, mesicni: 99, fenixi: 100, duhove: 101, klenotnicke: 102, sametove: 103
    };
    const EGG_STYLE_IDS = Object.keys(EGG_STYLE_NO).sort((a, b) => EGG_STYLE_NO[a] - EGG_STYLE_NO[b]);
    const isEggStyle = (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(EGG_STYLE_NO, id);
    const styleNo = (id) => STYLE_NO[id] || EGG_STYLE_NO[id] || 0;
    const tierOf = (style) => { const t = STYLE_TIER[style] || EGG_STYLE_TIER[style]; return TIER_IDS.includes(t) ? t : 'zakladni'; };
    const stylesIn = (tier) => STYLE_IDS.filter(id => tierOf(id) === tier);
    const eggStylesIn = (tier) => EGG_STYLE_IDS.filter(id => tierOf(id) === tier);

    // Šance v % podle vzácnosti tvora (každý sloupec = 100 %), pořadí jako TIERS. Mega vzácná (1. 12. 2026): sova běžná 1 : 20 000 (od 8. 12. 2026 1 : 6 667),
    // sova vzácná 1 : 5 000, super tvor 1 : 2 500, vzácná barva 1 : 1 250, třpytivá barva či vzor 1 : 333; ubrala se jen Extrémně vzácné.
    // Luxusní (6. 12. 2026): u každého tvora stejně 0,01 % (1 : 10 000); ubralo se jen nejběžnější vzácnosti sloupce (Základní, u třpytivé Obyčejné)
    const CLASSES = {
        // Běžná sova: Mega vzácná 0,015 % (8. 12. 2026, přání hráče: Luxusní 0,01 % je vždy nejvzácnější; dřív 0,005 %, rozdíl ze Základní)
        sova: { name: 'Sova běžná', chances: [54.98, 25, 12, 5, 2.3, 0.6, 0.075, 0.02, 0.015, 0.01] },
        sovaVzacna: { name: 'Sova vzácná', chances: [34.99, 28, 20, 10, 5, 1.6, 0.28, 0.1, 0.02, 0.01] },
        super: { name: 'Super tvor, běžná barva', chances: [19.99, 25, 25, 16, 9.5, 3.6, 0.66, 0.2, 0.04, 0.01] },
        barva: { name: 'Super tvor, vzácná barva', chances: [9.99, 18, 25, 24, 15, 6.5, 1.12, 0.3, 0.08, 0.01] },
        trpyt: { name: 'Třpytivá barva nebo vzor', chances: [0, 4.99, 20, 30, 25, 15, 3.2, 1.5, 0.3, 0.01] }
    };
    // Vzácnost tvora: druh (bezne, vzacne, super) a u super tvora barva dospělého (bezne, vzacne, trpytiva, vzor); sova v Měsíční
    // barvě (třpytivá, docs/SOVICKA.md oddíl 27) a vzácný tvor ve vlastním vzoru (vzor, beruška) jako třpytivý super tvor, přirozená forma
    // sovy (forma) vzácnost nemění
    const classOf = (spTier, colTier = '') => {
        if (spTier !== 'super') return colTier === 'trpytiva' || colTier === 'vzor' ? 'trpyt' : spTier === 'vzacne' ? 'sovaVzacna' : 'sova';
        return colTier === 'vzacne' ? 'barva' : colTier === 'trpytiva' || colTier === 'vzor' ? 'trpyt' : 'super';
    };
    // Pojistka proti smůle (ukázaná otevřeně): nejpozději každá 8. karta je aspoň Vzácná, každá 25. aspoň Epická. Na tři nejvyšší
    // vzácnosti (Extrémně, Neuvěřitelně a Mega vzácná) pojistka není: jejich šance se s ní nemění. Počítají se losy (dospělost, milník, první karta po vydání), ne leštění.
    const PITY = [{ tier: 'vzacna', every: 8 }, { tier: 'epicka', every: 25 }];
    // Leštění o jeden stupeň: peříčka podle cílové vzácnosti a úkol (3 dny se správnou odpovědí v kvízu, kdy je tvor parťák nebo doma),
    // nejvýš jednou za 7 dní; tři nejvyšší vzácnosti (Extrémně, Neuvěřitelně a Mega vzácná) leštěním nejdou
    const POLISH_COST = { obycejna: 20, neobvykla: 40, vzacna: 80, epicka: 150, legendarni: 300 };
    const POLISH_TOP = 'legendarni';
    const POLISH_DAYS = 7;
    const QUEST_DAYS = 3;
    const OPTIONS = 3;
    // Další cesty k Luxusní kartě (6. 12. 2026, rozhodnutí majitele; docs/SOVICKA.md oddíl 24): jednorázová luxusní karta za 50 objevených
    // neluxusních stylů v Albu stylů (LUX_ALBUM, klíč lux|album50). Luxusní karta v balíčku karet měla navíc 1 % u každé karty; od 8. 12. 2026
    // (přání hráče: Luxusní je nejvzácnější, nejvýš 0,01 %) je LUX_PACK 0 a karta balíčku je luxusní jen se šancí stylu tvora (0,01 %).
    // Balíčky udělené dřív si luxusní kartu (bal.x) nechají.
    const LUX_ALBUM = 50;
    const LUX_ALBUM_KEY = `lux|album${LUX_ALBUM}`;
    const LUX_PACK = 0;
    // Klíč luxusní karty u tvora (c.kr.x): lux|album50 (milník alba) nebo lux|bal|<klíč balíčku> (karta z balíčku)
    const LUX_KEY = /^lux\|[a-z0-9|-]{2,60}$/;

    // ----- Pomůcky (stejný hash jako nest.js: FNV-1a s promícháním) -----
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const isDay = (v) => typeof v === 'string' && DAY.test(v);
    const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
    const hash = (text) => {
        let h = 2166136261;
        for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
        h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
        return h >>> 0;
    };
    const rand = (seed, key) => hash(`${seed}|${key}`) / 4294967296;
    const dayNum = (day) => Math.round(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 86400000);
    const addDays = (day, n) => new Date((dayNum(day) + n) * 86400000).toISOString().slice(0, 10);
    const minDay = (a, b) => (!a ? b || '' : !b ? a : a < b ? a : b);
    const maxDay = (a, b) => (a > b ? a : b) || '';
    const isCardStyle = (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(STYLE_NO, id);
    const isStyle = (id) => isCardStyle(id) || isEggStyle(id);
    const KINDS = ['d', 'g', 'm'];
    // Klíč nabídky na burze (oddíl 34), stejný tvar jako v nest.js GIFT_KEY
    const MARKET_KEY = /^[a-z0-9-]{1,60}$/;
    // Karty navíc u tvora (c.ke, oddíl 30): e = karta vejce, f1–f4 = karta fáze před dospělostí (holátko až dospívající)
    const EXTRA_KINDS = ['e', 'f1', 'f2', 'f3', 'f4'];
    const ALL_KINDS = [...EXTRA_KINDS, ...KINDS];

    // ----- Čištění záznamu karty tvora c.kr (data ze zařízení i z účtu jsou cizí vstup) -----
    // s = styly, které karta kdy měla (styl → den; nic se neztratí, výměna je předá s tvorem), r = losy { k: d dospělost | g první karta
    // po vydání | m milník, d den, s styl, t vzácnost v době losu, p pojistka 1 = Vzácná, 2 = Epická }, l = leštění { d, s, t },
    // q = dny úkolu k leštění, v = kolik losů hráč už viděl odhalit, wa = kdy hráč naposledy zvolil nasazený styl (c.card)
    const cleanRoll = (raw) => {
        if (!isObject(raw) || !KINDS.includes(raw.k) || !isDay(raw.d) || !isCardStyle(raw.s) || !TIER_IDS.includes(raw.t)) return null;
        const out = { k: raw.k, d: raw.d, s: raw.s, t: raw.t };
        if (raw.p === 1 || raw.p === 2) out.p = raw.p;
        // u = kartu v dospělosti vybral Mudrlant (blok 72, oddíl 53): není to los, do pojistky se nepočítá
        if (raw.u === 1) out.u = 1;
        return out;
    };
    // ----- Póza tvora na kartě (c.kr.o): další náhodná vlastnost karty, ze semínka hráče a id tvora (stejná na všech zařízeních),
    // leštění ji nemění a jde s kartou do účtu i při budoucí výměně. Kombinace jsou nezávislé:
    // e oči: otevřené (bez klíče) asi 88 %, 'z' zavřené asi 10 %, 'm' mrknutí asi 2 %;
    // a moment: asi 5 % karet, 'k' roztažená křídla (druh s křídly), jinak 's' šťastné oči nebo 'v' velké lesklé oči;
    // f zrcadlově (kouká na druhou stranu) asi 15 %; z větší tvor asi 8 %; t mírně nakloněný asi 6 % (levné zvláštnosti bez obrázků).
    const POSE_EYES = ['z', 'm'];
    const POSE_MOMENTS = ['k', 's', 'v'];
    const POSE_CHANCE = { m: 0.02, z: 0.10, a: 0.05, f: 0.15, zoom: 0.08, tilt: 0.06 };
    const poseOf = (seed, id, wings = true) => {
        const r = (key) => rand(seed, `${id}|poza|${key}`);
        const out = {};
        const e = r('oci');
        if (e < POSE_CHANCE.m) out.e = 'm';
        else if (e < POSE_CHANCE.m + POSE_CHANCE.z) out.e = 'z';
        if (r('moment') < POSE_CHANCE.a) out.a = wings ? 'k' : (r('vyraz') < 0.5 ? 's' : 'v');
        if (r('zrcadlo') < POSE_CHANCE.f) out.f = 1;
        if (r('vetsi') < POSE_CHANCE.zoom) out.z = 1;
        if (r('naklon') < POSE_CHANCE.tilt) out.t = 1;
        return out;
    };
    const cleanPose = (raw) => {
        if (!isObject(raw)) return null;
        const out = {};
        if (POSE_EYES.includes(raw.e)) out.e = raw.e;
        if (POSE_MOMENTS.includes(raw.a)) out.a = raw.a;
        for (const key of ['f', 'z', 't']) if (raw[key] === 1) out[key] = 1;
        return out;
    };
    // Výraz, který se kreslí přes tělo ('' = otevřené oči): moment s výrazem má přednost před očima
    const poseExpr = (pose) => {
        const p = pose || {};
        if (p.a === 's') return 'stastne';
        if (p.a === 'v') return 'velke';
        return p.e === 'z' ? 'zavrene' : p.e === 'm' ? 'mrk' : '';
    };
    // Jedna krátká věta pro nováčka jen u vzácných póz (mrknutí, moment)
    const poseNote = (pose, fem = false, leg = false) => {
        const p = pose || {};
        if (p.e === 'm' && p.a !== 's' && p.a !== 'v') return 'Mrká na tebe! Taková karta je vzácná.';
        if (p.a === 'k' && leg) return `${fem ? 'Zvedla' : 'Zvedl'} nohu! Taková karta je vzácná.`;
        if (p.a === 'k') return `${fem ? 'Roztáhla' : 'Roztáhl'} křídla! Taková karta je vzácná.`;
        if (p.a === 's') return 'Má radostný výraz! Taková karta je vzácná.';
        if (p.a === 'v') return 'Kouká velkýma očima! Taková karta je vzácná.';
        return '';
    };
    const GONE_KEY = /^[a-z0-9-]{1,60}$/;
    const GONE_MAX = 40;
    const cleanGone = (raw) => {
        const g = [];
        if (Array.isArray(raw)) for (const item of raw.slice(-GONE_MAX)) if (isObject(item) && GONE_KEY.test(item.k) && isCardStyle(item.s) && isDay(item.d) && !g.some(e => e.k === item.k)) g.push({ k: item.k, s: item.s, d: item.d, ...(item.b === 1 ? { b: 1 } : {}), ...(item.a === 1 ? { a: 1 } : {}) });
        return g.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.k < b.k ? -1 : 1));
    };
    // Sloučení odešlých karet: po klíčích, návrat (b) na kterémkoli zařízení platí
    const mergeGone = (x, y) => {
        const out = [];
        for (const item of [...(x || []), ...(y || [])]) {
            const have = out.find(e => e.k === item.k);
            if (!have) out.push({ ...item });
            else if (item.b === 1) have.b = 1;
        }
        return out;
    };
    // Styly, které karta teď opravdu má (bez odešlých výměnou); po clean je to přímo kr.s
    const ownedStyles = (kr) => Object.keys((kr && kr.s) || {});
    const clean = (raw) => {
        if (!isObject(raw)) return null;
        const out = {};
        const o = cleanPose(raw.o);
        if (o) out.o = o;
        const s = {};
        if (isObject(raw.s)) for (const [id, day] of Object.entries(raw.s)) if (isCardStyle(id) && isDay(day)) s[id] = day;
        if (Object.keys(s).length) out.s = s;
        const r = [];
        if (Array.isArray(raw.r)) for (const item of raw.r.slice(0, 6)) { const roll = cleanRoll(item); if (roll && !r.some(x => x.k === roll.k)) r.push(roll); }
        if (r.length) out.r = r.sort((a, b) => KINDS.indexOf(a.k) - KINDS.indexOf(b.k));
        const l = [];
        if (Array.isArray(raw.l)) for (const item of raw.l.slice(-12)) if (isObject(item) && isDay(item.d) && isCardStyle(item.s) && TIER_IDS.includes(item.t) && !l.some(x => x.d === item.d && x.s === item.s)) l.push({ d: item.d, s: item.s, t: item.t });
        if (l.length) out.l = l.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.s < b.s ? -1 : 1));
        const q = Array.isArray(raw.q) ? [...new Set(raw.q.filter(isDay))].sort().slice(-12) : [];
        if (q.length) out.q = q;
        if (Number.isInteger(raw.v) && raw.v > 0 && raw.v <= 6) out.v = raw.v;
        if (typeof raw.wa === 'number' && raw.wa > 0 && raw.wa < 1e13) out.wa = Math.floor(raw.wa);
        // x = luxusní karty mimo los (milník alba, balíček karet): { k klíč, d den, s luxusní styl, v 1 = hráč viděl odhalení }
        const x = [];
        if (Array.isArray(raw.x)) for (const item of raw.x.slice(0, 12)) if (isObject(item) && LUX_KEY.test(item.k) && isDay(item.d) && isCardStyle(item.s) && STYLE_TIER[item.s] === 'luxus' && !x.some(e => e.k === item.k)) x.push({ k: item.k, d: item.d, s: item.s, ...(item.v === 1 ? { v: 1 } : {}) });
        if (x.length) out.x = x.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.k < b.k ? -1 : 1));
        // Každý styl z losu, leštění a luxusní karty je i ve sbírce stylů karty
        for (const item of [...(out.r || []), ...(out.l || []), ...(out.x || [])]) { out.s = out.s || {}; out.s[item.s] = minDay(out.s[item.s], item.d); }
        // b = karty na burze (docs/SOVICKA.md oddíl 34, verze 2): { k klíč nabídky, s styl, d den vystavení, sd den, kdy karta styl měla,
        // z den návratu (stažená či propadlá nabídka), p den prodeje }. Karta v úschově nebo prodaná (bez z) ve sbírce stylů není, ledaže
        // ji tvor znovu získal až po vystavení (los, leštění či luxusní karta s pozdějším dnem). Vrácená karta se vrátí i se svým dnem.
        const b = [];
        if (Array.isArray(raw.b)) for (const item of raw.b.slice(-40)) {
            if (!isObject(item) || typeof item.k !== 'string' || !MARKET_KEY.test(item.k) || !isCardStyle(item.s) || !isDay(item.d) || b.some(e => e.k === item.k)) continue;
            b.push({ k: item.k, s: item.s, d: item.d, ...(isDay(item.sd) ? { sd: item.sd } : {}), ...(isDay(item.z) ? { z: item.z } : {}), ...(isDay(item.p) && !isDay(item.z) ? { p: item.p } : {}) });
        }
        if (b.length) {
            out.b = b.sort((p, q) => (p.d < q.d ? -1 : p.d > q.d ? 1 : p.k < q.k ? -1 : 1));
            const later = (style, day) => [...(out.r || []), ...(out.l || []), ...(out.x || [])].some(item => item.s === style && item.d > day)
                || (isObject(raw.s) && isDay(raw.s[style]) && raw.s[style] > day && !b.some(e => e.s === style && !e.z && e.sd === raw.s[style]));
            for (const e of b) if (e.z && e.sd && !(out.s && out.s[e.s])) { out.s = out.s || {}; out.s[e.s] = e.sd; }
            for (const e of b) if (!e.z && out.s && out.s[e.s] && !later(e.s, e.d)) delete out.s[e.s];
            if (out.s && !Object.keys(out.s).length) delete out.s;
        }
        // g = karty, které odešly výměnou s kamarádem (docs/SOVICKA.md oddíl 33b): { k klíč nabídky, s styl, d den, b 1 = vrátila se
        // z úschovy }. Styl bez b ve sbírce karty není (ani po sloučení se starší kopií), dokud ho karta nezíská znovu později (los,
        // leštění nebo luxusní karta s pozdějším dnem). Pojistka a Album stylů se nemění.
        const g = cleanGone(raw.g);
        if (g.length) out.g = g;
        for (const e of g) if (!e.b && out.s && out.s[e.s] && ![...(out.r || []), ...(out.l || []), ...(out.x || [])].some(item => item.s === e.s && item.d > e.d)) delete out.s[e.s];
        if (out.s && !Object.keys(out.s).length) delete out.s;
        return Object.keys(out).length ? out : null;
    };
    // Karty tvora, které jsou teď na burze nebo prodané (aktivní záznam b bez návratu): [{ k, s, d, p }]
    const marketCards = (kr) => ((kr && kr.b) || []).filter(e => !e.z);
    // Sloučení dvou zařízení: nic se neztratí. Styly sjednocené (dřívější den), losy po druzích (stejný druh je ze semínka stejný;
    // kdyby se lišil kvůli pojistce, vyhraje dřívější a pak menší zápis, ať je výsledek všude stejný), leštění sjednocená, dny úkolu
    // sjednocené, viděné losy na maximum, nasazený styl z novější volby (wa) – to řeší nest.js u c.card
    const merge = (x, y) => {
        if (!x && !y) return null;
        if (!x || !y) return clean(x || y);
        const s = { ...(y.s || {}) };
        for (const [id, day] of Object.entries(x.s || {})) s[id] = minDay(s[id], day);
        const r = [];
        for (const k of KINDS) {
            const pair = [...(x.r || []), ...(y.r || [])].filter(item => item.k === k).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
            if (pair.length) r.push(pair[0]);
        }
        // Luxusní karty po klíčích: stejný klíč = jedna karta (dřívější den, pak menší styl), viděná na kterémkoli zařízení = viděná
        const lx = [];
        for (const item of [...(x.x || []), ...(y.x || [])].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.s < b.s ? -1 : a.s > b.s ? 1 : 0))) {
            const have = lx.find(e => e.k === item.k);
            if (!have) lx.push({ ...item });
            else if (item.v === 1) have.v = 1;
        }
        // Karty na burze (oddíl 34) po klíčích nabídky: návrat i prodej z kteréhokoli zařízení platí (pozdější den), vystavení dřívější
        const bm = {};
        for (const e of [...(x.b || []), ...(y.b || [])]) {
            const have = bm[e.k];
            if (!have) { bm[e.k] = { ...e }; continue; }
            have.d = minDay(have.d, e.d);
            if (e.sd) have.sd = minDay(have.sd, e.sd);
            if (e.z) have.z = maxDay(have.z, e.z);
            if (e.p) have.p = maxDay(have.p || '', e.p);
        }
        // Styly karty se sjednotí z obou zařízení i se styly, které jedno zařízení schovalo (clean je podle b a g schová znovu)
        // Póza: u karty, která dostala pózu v dospělosti od Mudrlanta (c.dp, oddíl 143), platí ta z zařízení, kde už tvor dospěl
        const grown = (kr) => (kr.r || []).some(item => item.k === 'd' || item.k === 'g');
        return clean({ o: x.o && y.o && grown(y) && !grown(x) ? y.o : x.o || y.o, s, r, l: [...(x.l || []), ...(y.l || [])], q: [...(x.q || []), ...(y.q || [])], x: lx, v: Math.max(x.v || 0, y.v || 0), wa: Math.max(x.wa || 0, y.wa || 0), b: Object.values(bm), g: mergeGone(x.g, y.g) });
    };

    // ----- Karty navíc (c.ke, oddíl 30): { e | f1–f4: { d den, s styl, t vzácnost, p pojistka, v 1 = hráč viděl odhalení, o póza,
    // l leštění [{ d, s, t }], q dny úkolu k leštění } } -----
    // Vaječný styl smí mít jen karta vejce; karta fáze nosí jen běžné styly karet. Každá karta je jednou a nic se z ní neztratí.
    // d, s, t a p jsou los (pojistka počítá jen los); leštění (6. 12. 2026, přání hráče) je zvlášť v l a karta nosí nejvzácnější
    // vyleštěný styl (extraStyle). Úkol a odpočet 7 dní má každá karta svůj (q, l), ať se na kartu tvora nečeká.
    const cleanExtra = (kind, raw) => {
        if (!isObject(raw) || !isDay(raw.d) || !TIER_IDS.includes(raw.t)) return null;
        const okStyle = (id) => (kind === 'e' ? isStyle(id) : isCardStyle(id));
        if (!okStyle(raw.s)) return null;
        const out = { d: raw.d, s: raw.s, t: raw.t };
        if (raw.p === 1 || raw.p === 2) out.p = raw.p;
        if (raw.v === 1) out.v = 1;
        const o = cleanPose(raw.o);
        if (o && Object.keys(o).length) out.o = o;
        const l = [];
        if (Array.isArray(raw.l)) for (const item of raw.l.slice(-12)) if (isObject(item) && isDay(item.d) && okStyle(item.s) && TIER_IDS.includes(item.t) && !l.some(x => x.d === item.d && x.s === item.s)) l.push({ d: item.d, s: item.s, t: item.t });
        if (l.length) out.l = l.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.s < b.s ? -1 : 1));
        const q = Array.isArray(raw.q) ? [...new Set(raw.q.filter(isDay))].sort().slice(-12) : [];
        if (q.length) out.q = q;
        return out;
    };
    const cleanExtras = (raw) => {
        if (!isObject(raw)) return null;
        const out = {};
        for (const kind of EXTRA_KINDS) { const x = cleanExtra(kind, raw[kind]); if (x) out[kind] = x; }
        return Object.keys(out).length ? out : null;
    };
    // Sloučení: stejná karta je ze semínka stejná; kdyby se lišila, vyhraje dřívější a pak menší zápis. Viděná na kterémkoli zařízení = viděná.
    const mergeExtras = (x, y) => {
        if (!x && !y) return null;
        if (!x || !y) return cleanExtras(x || y);
        const out = {};
        const plain = (item) => JSON.stringify({ d: item.d, s: item.s, t: item.t, p: item.p || 0, o: item.o || {} });
        for (const kind of EXTRA_KINDS) {
            const pair = [x[kind], y[kind]].filter(Boolean).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : plain(a) < plain(b) ? -1 : plain(a) > plain(b) ? 1 : 0));
            if (!pair.length) continue;
            out[kind] = { ...pair[0] };
            if (pair.some(item => item.v === 1)) out[kind].v = 1; else delete out[kind].v;
            // Leštění a dny úkolu z obou zařízení (nic se neztratí)
            out[kind].l = pair.flatMap(item => item.l || []);
            out[kind].q = pair.flatMap(item => item.q || []);
        }
        return cleanExtras(out);
    };
    const extraList = (ke) => EXTRA_KINDS.filter(kind => ke && ke[kind]).map(kind => ({ k: kind, ...ke[kind] }));
    // Styl, který karta navíc nosí: nejvzácnější vyleštěný (při shodě pozdější), jinak styl z losu
    const extraStyle = (x) => {
        if (!x) return '';
        let best = { s: x.s, t: tierOf(x.s), d: '' };
        for (const p of x.l || []) if (tierIndex(tierOf(p.s)) > tierIndex(best.t) || (tierIndex(tierOf(p.s)) === tierIndex(best.t) && p.d >= best.d)) best = { s: p.s, t: tierOf(p.s), d: p.d };
        return best.s;
    };
    // Všechny styly karty navíc [[styl, den]] (los i leštění): Album stylů je počítá jako objevené
    const extraStyles = (x) => (x ? [[x.s, x.d], ...(x.l || []).map(p => [p.s, p.d])] : []);

    // ----- Pojistka: počítadlo losů hráče (ze všech tvorů, i ze vzpomínek; seřazené podle dne, id tvora a druhu losu) -----
    const rollsOf = (creatures) => {
        const out = [];
        // Karty vajec a fází se počítají stejně (oddíl 30: stejné šance, stejná pojistka)
        for (const [id, c] of Object.entries(creatures || {})) for (const roll of [...((c && c.kr && c.kr.r) || []), ...extraList(c && c.ke).map(x => ({ k: x.k, d: x.d, s: x.s, t: x.t, ...(x.p ? { p: x.p } : {}) }))]) out.push({ ...roll, id });
        return out.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : ALL_KINDS.indexOf(a.k) - ALL_KINDS.indexOf(b.k)));
    };
    // { since: [od poslední aspoň Vzácné, od poslední aspoň Epické], left: [za kolik losů nejpozději, ...], floor: vzácnost, kterou
    // pojistka zaručí příštímu losu (nebo '') }
    // Karta vybraná Mudrlantem (u: 1, blok 72) se nepočítá: není to los
    const pityOf = (creatures) => {
        const since = PITY.map(() => 0);
        const rolls = rollsOf(creatures).filter(roll => roll.u !== 1);
        for (const roll of rolls) PITY.forEach((p, i) => { since[i] = tierIndex(roll.t) >= tierIndex(p.tier) ? 0 : since[i] + 1; });
        const left = PITY.map((p, i) => Math.max(1, p.every - since[i]));
        let floor = '';
        PITY.forEach((p, i) => { if (since[i] >= p.every - 1) floor = p.tier; });
        return { since, left, floor, total: rolls.length };
    };
    // Šance pro tvora (v %, pořadí TIERS); s pojistkou se šance vzácností pod zaručenou přičtou zaručené (tři nejvyšší se nemění).
    // Vzácnost bez stylů (kdyby je tabulka všechny přesunula) se přičte nejbližší nižší se styly, jinak vyšší.
    const chancesFor = (cls, floor = '') => {
        const base = (CLASSES[cls] || CLASSES.sova).chances.slice();
        const at = floor ? tierIndex(floor) : -1;
        if (at > 0) for (let i = 0; i < at; i++) { base[at] += base[i]; base[i] = 0; }
        for (let i = 0; i < base.length; i++) {
            if (!base[i] || stylesIn(TIER_IDS[i]).length) continue;
            let to = -1;
            for (let j = i - 1; j >= Math.max(0, at); j--) if (stylesIn(TIER_IDS[j]).length) { to = j; break; }
            if (to < 0) for (let j = i + 1; j < base.length; j++) if (stylesIn(TIER_IDS[j]).length) { to = j; break; }
            if (to >= 0) { base[to] += base[i]; base[i] = 0; }
        }
        return base.map(v => Math.round(v * 1000) / 1000);
    };
    // Vzácnost podle šancí (r = číslo 0–1 ze semínka); vzácnost bez šance se přeskočí
    const pickTier = (chances, r) => {
        const total = chances.reduce((x, y) => x + y, 0);
        let at = r * total;
        let tier = TIER_IDS[0];
        for (let i = 0; i < TIERS.length; i++) { if (!chances[i]) continue; tier = TIER_IDS[i]; if (at < chances[i]) break; at -= chances[i]; }
        return tier;
    };
    // p = pojistka opravdu pomohla (bez ní by padla nižší vzácnost)
    const pityMark = (cls, floor, r) => (floor && r * 100 < (CLASSES[cls] || CLASSES.sova).chances.slice(0, tierIndex(floor)).reduce((x, y) => x + y, 0) ? (floor === 'epicka' ? 2 : 1) : 0);
    // Los ze semínka: vzácnost podle šancí, styl uvnitř vzácnosti se stejnou šancí. kind = d | g | m.
    const roll = (seed, id, kind, cls, floor, day) => {
        const r = rand(seed, `${id}|karta|${kind}`);
        const tier = pickTier(chancesFor(cls, floor), r);
        const list = stylesIn(tier);
        const style = list[Math.floor(rand(seed, `${id}|karta|${kind}|styl`) * list.length)] || STYLE_IDS[0];
        const out = { k: kind, d: day, s: style, t: tier };
        const p = pityMark(cls, floor, r);
        if (p) out.p = p;
        return out;
    };
    // ----- Karty vajec a fází (oddíl 30) -----
    // Vzácnost vejce pro tabulku šancí: vzácné vejce jako vzácná sova, super vejce jako super tvor, legendární vejce (pták Noh, hipogryf, krtník)
    // jako super tvor ve vzácné barvě
    const eggClass = (eggTier, legend = false) => (eggTier === 'bezne' ? 'sova' : eggTier !== 'super' ? 'sovaVzacna' : legend ? 'barva' : 'super');
    const EGG_CLASS_NAME = { sova: 'Běžné vejce', sovaVzacna: 'Vzácné vejce', super: 'Super vzácné vejce', barva: 'Legendární vejce' };
    // Karta vejce losuje většinou z vaječných stylů (EGG_POOL), výjimečně z běžných stylů karet. Vaječné styly začínají Obyčejnou,
    // proto se v jejich sadě šance Základní přičte Obyčejné. Od rozšíření 6. 12. 2026 mají vaječné styly všechny vzácnosti od Obyčejné
    // po Luxusní; kdyby tabulka některou vzácnost vyprázdnila, los té vzácnosti vezme běžné styly karet (rollExtra).
    const EGG_POOL = 0.9;
    const eggPoolChances = (cls, floor = '') => {
        const base = chancesFor(cls, floor);
        const first = TIER_IDS.findIndex(t => eggStylesIn(t).length);
        for (let i = 0; i < first; i++) { base[first] += base[i]; base[i] = 0; }
        return base.map(v => Math.round(v * 1000) / 1000);
    };
    // Šance karty vejce celkem (obě sady dohromady, pořadí TIERS) pro okno Šance a odhalení
    const eggChances = (cls, floor = '') => {
        const card = chancesFor(cls, floor);
        const egg = eggPoolChances(cls, floor);
        return card.map((v, i) => Math.round((EGG_POOL * egg[i] + (1 - EGG_POOL) * v) * 1000) / 1000);
    };
    // Los karty navíc: kind = e (vejce, cls z eggClass) nebo f1–f4 (fáze, cls tvora). Stejné semínko a pojistka jako ostatní karty.
    const rollExtra = (seed, id, kind, cls, floor, day) => {
        const r = rand(seed, `${id}|karta|${kind}`);
        const egg = kind === 'e' && rand(seed, `${id}|karta|${kind}|sada`) < EGG_POOL;
        const tier = pickTier(egg ? eggPoolChances(cls, floor) : chancesFor(cls, floor), r);
        const list = egg && eggStylesIn(tier).length ? eggStylesIn(tier) : stylesIn(tier);
        const style = list[Math.floor(rand(seed, `${id}|karta|${kind}|styl`) * list.length)] || list[0] || STYLE_IDS[0];
        const out = { d: day, s: style, t: tier };
        const p = pityMark(cls, floor, r);
        if (p) out.p = p;
        return out;
    };
    // Výchozí styl z doby před losováním (rozhodnutí 30. 11. 2026; první karta po vydání ho tvorovi nechá ve sbírce): sova Přírodovědný
    // list, super tvor v běžné barvě Obrázek z čokolády, vzácná barva Karta souhvězdí, třpytivá barva a vzory Duhová fólie
    const legacyStyle = (spTier, colTier = '') => {
        if (spTier !== 'super') return colTier === 'trpytiva' ? 'folie' : 'list';
        return colTier === 'vzacne' ? 'souhvezdi' : colTier === 'trpytiva' || colTier === 'vzor' ? 'folie' : 'cokolada';
    };
    // Náhled karty mláděte (karta ještě nepadla): jeden ze Základních stylů podle id tvora
    const previewStyle = (id) => { const list = stylesIn('zakladni'); return list.length ? list[hash(`${id}|nahled`) % list.length] : 'les'; };
    // Nejvyšší vzácnost, kterou karta tvora má (podle dnešní tabulky)
    const bestTier = (kr) => Object.keys((kr && kr.s) || {}).reduce((best, id) => (tierIndex(tierOf(id)) > tierIndex(best) ? tierOf(id) : best), 'zakladni');
    // Neviděné losy (okno odhalení): losy za počtem viděných
    const unseen = (kr) => ((kr && kr.r) || []).slice((kr && kr.v) || 0);

    // ----- Leštění -----
    // Stav leštění tvora: { can, reason, from, to, cost, quest { have, need }, next (den, odkdy znovu), wait (kolik dní ještě čekat),
    // short (kolik peříček chybí), options (3 styly). Texty důvodů jsou pro nováčka: krátce, bez interních pojmů.
    const polishInfo = (seed, id, c, today, feathers) => {
        const kr = c && c.kr;
        if (!kr || !kr.r || !kr.r.length) return { can: false, reason: 'Kartu dostane tvor v dospělosti.', options: [] };
        return polishCore({ seed, key: id, from: bestTier(kr), owned: Object.keys(kr.s || {}), rolled: (kr.r[0] && kr.r[0].d) || '', polished: kr.l || [], q: kr.q, today, feathers, pool: stylesIn });
    };
    // Leštění karty vejce nebo fáze (6. 12. 2026, přání hráče): stejná pravidla jako u karty tvora (o stupeň nad nejvyšší vzácnost
    // karty, peříčka, úkol 3 dny, nejvýš jednou za 7 dní, tři styly na výběr, nejvýš Legendární). Každá karta má svůj odpočet a úkol.
    // Karta fáze se leští běžnými styly karet, karta vejce jen vaječnými (i když padla v běžném stylu: leštěná karta vejce má být hnízdo).
    const polishExtraInfo = (seed, id, kind, x, today, feathers) => {
        if (!x || !EXTRA_KINDS.includes(kind)) return { can: false, reason: 'Tahle karta tu není.', options: [] };
        const owned = extraStyles(x).map(([style]) => style);
        const from = owned.reduce((best, style) => (tierIndex(tierOf(style)) > tierIndex(best) ? tierOf(style) : best), 'zakladni');
        return polishCore({ seed, key: `${id}|${kind}`, from, owned, rolled: x.d, polished: x.l || [], q: x.q, today, feathers, pool: kind === 'e' ? eggStylesIn : stylesIn });
    };
    // Společné jádro leštění: from = nejvyšší vzácnost karty, owned = styly karty, rolled = den losu, polished = dřívější leštění,
    // q = dny úkolu, pool(vzácnost) = styly, ze kterých se vybírá
    const polishCore = ({ seed, key, from, owned: ownedList, rolled, polished, q: days, today, feathers, pool: poolOf }) => {
        const fromAt = tierIndex(from);
        if (fromAt >= tierIndex(POLISH_TOP)) return { can: false, top: true, from, reason: fromAt > tierIndex(POLISH_TOP) ? 'Tahle karta je tak vzácná, že se už leštit nedá.' : 'Výš než na legendární už karta vyleštit nejde.', options: [] };
        const to = TIER_IDS[fromAt + 1];
        const last = polished.reduce((m, x) => maxDay(m, x.d), '');
        const start = maxDay(last, rolled || '');
        const have = (days || []).filter(d => d > start && d <= today).length;
        const next = last ? addDays(last, POLISH_DAYS) : '';
        const cost = POLISH_COST[to];
        const owned = new Set(ownedList);
        // Tři styly cílové vzácnosti: nejdřív ty, které karta ještě nemá, v pořadí ze semínka (stejné na všech zařízeních)
        const pool = poolOf(to).sort((a, b) => (owned.has(a) - owned.has(b)) || rand(seed, `${key}|lesk|${to}|${a}`) - rand(seed, `${key}|lesk|${to}|${b}`));
        const options = pool.slice(0, OPTIONS);
        const wait = next && today < next ? Math.round((Date.parse(`${next}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 864e5) : 0;
        const short = Math.max(0, cost - feathers);
        const dayWord = (n) => `${n} ${n === 1 ? 'den' : n <= 4 ? 'dny' : 'dní'}`;
        let reason = '';
        if (wait) reason = `Další leštění půjde za ${dayWord(wait)}.`;
        else if (have < QUEST_DAYS) reason = 'Nejdřív splň úkol.';
        else if (short) reason = `Chybí ti ${short} ${short === 1 ? 'peříčko' : short <= 4 ? 'peříčka' : 'peříček'}.`;
        else if (!options.length) reason = 'Teď tu není žádný styl na výběr.';
        return { can: !reason, reason, from, to, cost, quest: { have: Math.min(have, QUEST_DAYS), need: QUEST_DAYS }, next, wait, short, options };
    };
    // Album stylů hráče: styl → { day, id } (kdy a u kterého tvora ho hráč poprvé měl); ka = trvalý záznam ve stavu
    const ALBUM_KEY = /^[a-z]{2,12}$/;
    const cleanAlbum = (raw) => {
        const out = {};
        if (isObject(raw)) for (const [id, day] of Object.entries(raw)) if (ALBUM_KEY.test(id) && isStyle(id) && isDay(day)) out[id] = day;
        return out;
    };
    const albumOf = (creatures, ka = {}) => {
        const out = {};
        for (const [style, day] of Object.entries(ka || {})) if (isStyle(style)) out[style] = { day, id: '', ck: '' };
        // ck = která karta tvora styl nese ('' karta tvora, e karta vejce, f1–f4 karta fáze)
        for (const [id, c] of Object.entries(creatures || {})) {
            const own = [...Object.entries((c && c.kr && c.kr.s) || {}).map(([style, day]) => [style, day, '']), ...extraList(c && c.ke).flatMap(x => extraStyles(x).map(([style, day]) => [style, day, x.k]))];
            for (const [style, day, ck] of own) {
                const mine = out[style];
                if (!mine || day < mine.day || (!mine.id && day <= mine.day)) out[style] = { day, id, ck };
                else if (!mine.id) { mine.id = id; mine.ck = ck; }
            }
        }
        return out;
    };
    // ----- Luxusní karta mimo los (milník alba, balíček karet) -----
    // Kolik neluxusních stylů hráč objevil (album: styl → cokoli; běžné i vaječné styly, Luxusní se nepočítají)
    // Kolik stylů jde do milníku vůbec objevit (běžné i vaječné, bez Luxusních)
    const ALBUM_REACHABLE = [...STYLE_IDS, ...EGG_STYLE_IDS].filter(id => tierOf(id) !== 'luxus').length;
    const albumLuxCount = (album) => Object.keys(album || {}).filter(id => isStyle(id) && tierOf(id) !== 'luxus').length;
    // Který luxusní styl karta dostane: ze semínka a klíče (stejné na všech zařízeních), přednostně ten, který hráč ještě nemá
    const luxStyle = (seed, key, owned = []) => {
        const have = new Set(owned);
        return stylesIn('luxus').sort((a, b) => (have.has(a) - have.has(b)) || rand(seed, `${key}|luxstyl|${a}`) - rand(seed, `${key}|luxstyl|${b}`))[0] || '';
    };
    // Karta k-tá v balíčku: s šancí LUX_PACK luxusní styl (ze semínka, klíče balíčku a pořadí karty), jinak ''
    const packLux = (seed, key, k) => (rand(seed, `${key}|balicek|${k}|lux`) < LUX_PACK ? stylesIn('luxus')[hash(`${seed}|${key}|balicek|${k}|luxstyl`) % stylesIn('luxus').length] || '' : '');
    // ----- Sbírka karet (oddíl 32, přání hráče 6. 12. 2026): všech 5 karet otevřeného balíčku jde do sbírky jako hotová karta dospělého
    // tvora. Vzácnost podle šancí tvora (CLASSES, cls z classOf; bez pojistky, sbírka se do ní nepočítá), styl uvnitř vzácnosti se stejnou
    // šancí, ze semínka hráče, klíče balíčku a pořadí karty (stejné na všech zařízeních). Luxusní karta balíčku (bal.x, packLux) je ve
    // sbírce rovnou v tom luxusním stylu. Vrací { s styl, t vzácnost }.
    const packCardRoll = (seed, key, k, cls, lux = '') => {
        if (isCardStyle(lux) && STYLE_TIER[lux] === 'luxus') return { s: lux, t: 'luxus' };
        const tier = pickTier(chancesFor(cls), rand(seed, `${key}|sbirka|${k}`));
        const list = stylesIn(tier);
        return { s: list[Math.floor(rand(seed, `${key}|sbirka|${k}|styl`) * list.length)] || STYLE_IDS[0], t: tier };
    };
    // Neviděné luxusní karty tvora
    const luxUnseen = (kr) => ((kr && kr.x) || []).filter(e => e.v !== 1);
    const fmt = (v) => `${String(v).replace('.', ',')} %`;
    return {
        TIERS, TIER_IDS, tierIndex, tierName, backOf, BACK_SHINE, BACK_LOGO, STYLE_TIER, STYLE_NO, STYLE_IDS, tierOf, stylesIn, CLASSES,
        EGG_STYLE_TIER, EGG_STYLE_NO, EGG_STYLE_IDS, isEggStyle, isCardStyle, styleNo, eggStylesIn, EXTRA_KINDS, cleanExtras, mergeExtras, extraList, extraStyle, extraStyles, polishExtraInfo, ALBUM_REACHABLE,
        eggClass, EGG_CLASS_NAME, EGG_POOL, eggPoolChances, eggChances, rollExtra, pickTier, classOf, PITY, POLISH_COST, POLISH_TOP, POLISH_DAYS, QUEST_DAYS,
        OPTIONS, POSE_CHANCE, poseOf, cleanPose, GONE_MAX, cleanGone, mergeGone, ownedStyles, poseExpr, poseNote, clean, merge, rollsOf, pityOf, chancesFor, roll, legacyStyle, previewStyle, bestTier, unseen, polishInfo, cleanAlbum, albumOf, isStyle, fmt, hash,
        LUX_ALBUM, LUX_ALBUM_KEY, LUX_PACK, LUX_KEY, albumLuxCount, luxStyle, packLux, luxUnseen, packCardRoll, marketCards
    };
});
