// Hnízdo (docs/SOVICKA.md): obrazovky Hnízdo, Vánoční krmítko (oddíl 16), Soví les a Tržnice, řádek na záložce Dnes a okna (výběr předmětu, líhnutí, hlídání,
// sklad vajec, předání do dobrých rukou). Logika je v nest.js (bez DOMu); app.js sem dává jen pomocníky (deps) a volá reward na konci her.
// Obrazovky se vejdou bez posouvání na 360×640 i 390×780 ve světlém i tmavém režimu. Pohyb (dech, mrkání, natočení hlavy, líhnutí,
// reakce na péči) je v src/input.css (třídy hn-*); při „omezit pohyb“ zůstane jen prolínání. Zvuky jen podle nastavení (sound.js).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestUI = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    // Tlačítka Hnízda (výška 44 px), jediná kopie tříd: části nest-cards-ui.js, nest-pack.js, nest-profile.js, nest-album.js
    // a nest-binder.js je dostanou přes create (withButtons), ovladače nest-<téma>-ui.js v ctx. Vzhled lesa (src/input.css .hn-*): pergamen ve světlém, tmavé dřevo
    // v tmavém režimu; hlavní tlačítko zůstává v barvě tématu.
    const BTN = 'btn-3d flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl bg-brand-700 px-3 text-sm font-black text-white disabled:opacity-50';
    const BTN_SOFT = 'btn-3d-light hn-soft flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl px-3 text-sm font-bold disabled:opacity-50';
    // Nebezpečná akce, která nejde vrátit (Smazat album, Vypustit): stejný tvar, vínová v každém tématu (bez přechodu tématu na bg-brand-700)
    const BTN_DANGER = 'btn-3d flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl bg-rose-700 px-3 text-sm font-black text-white disabled:opacity-50';
    const withButtons = (api) => (api && api.create ? api.create({ BTN, BTN_SOFT }) : api);
    const Nest = typeof module === 'object' && module.exports ? require('./nest.js') : root.MudrlantNest;
    // Obrázky Hnízda předem (nest-predem.js); v Node bez stahování
    const Predem = typeof module === 'object' && module.exports ? null : root.MudrlantNestPredem;
    // Hlasy tvorů a zvuky Hnízda (nest-hlasy.js, oddíl 96)
    const Hlasy = typeof module === 'object' && module.exports ? require('./nest-hlasy.js') : root.MudrlantNestHlasy;
    // Barvy tvorů a Album sbírky (nest-album.js): okno Album, řádek s barvou, karta Pamlsky a třpyt třpytivých barev
    const Album = withButtons(typeof module === 'object' && module.exports ? require('./nest-album.js') : root.MudrlantNestAlbum);
    // Proměna do další fáze (oddíl 26, nest-promena.js)
    const Promena = typeof module === 'object' && module.exports ? require('./nest-promena.js') : root.MudrlantNestPromena;
    // Foťák a pozice výzdoby (nest-photo.js, docs/SOVICKA.md oddíl 22)
    const Photo = typeof module === 'object' && module.exports ? require('./nest-photo.js') : root.MudrlantNestPhoto;
    // Schopnosti tvorů a sběratelská karta (nest-skills.js, nest-card.js, docs/SOVICKA.md oddíl 23)
    const Skills = typeof module === 'object' && module.exports ? require('./nest-skills.js') : root.MudrlantNestSkills;
    // Talent a péče, které jdou vidět: oznámení „Talent zesílil“ a bublina „Podrž na mně prst.“ (nest-talent-ui.js)
    const TalentUi = typeof module === 'object' && module.exports ? require('./nest-talent-ui.js') : root.MudrlantNestTalentUi;
    // Strážce a hravé sovy, které jdou vidět: karta „Pohrála si s mládětem“ v Náladě, nález v Sovím lese (nest-strazce-ui.js, oddíl 47)
    const StrazceUi = typeof module === 'object' && module.exports ? require('./nest-strazce-ui.js') : root.MudrlantNestStrazceUi;
    const Card =typeof module === 'object' && module.exports ? null : root.MudrlantNestCard;
    // Karty tvorů: padání, odhalení, šance, leštění a album stylů (nest-cards.js, nest-cards-ui.js, docs/SOVICKA.md oddíl 24)
    const CardsUi = withButtons(typeof module === 'object' && module.exports ? require('./nest-cards-ui.js') : root.MudrlantNestCardsUi);
    // Sběratelské album s kapsami (nest-binder.js) a fáze odhalení nové karty (nest-reveal.js), přání hráče 1. 12. 2026
    const Binder = withButtons(typeof module === 'object' && module.exports ? require('./nest-binder.js') : root.MudrlantNestBinder);
    const Reveal = typeof module === 'object' && module.exports ? require('./nest-reveal.js') : root.MudrlantNestReveal;
    const Tilt = typeof module === 'object' && module.exports ? require('./nest-tilt.js') : root.MudrlantNestTilt;
    // Profil tvora: jedno okno pro tvora i vejce se záložkami O tvorovi, Schopnosti a Karty (nest-profile.js, docs/SOVICKA.md oddíl 31)
    const Profile = withButtons(typeof module === 'object' && module.exports ? require('./nest-profile.js') : root.MudrlantNestProfile);
    // Balíček karet: obal, roztržení, karty k výběru (nest-pack.js, docs/SOVICKA.md oddíl 32)
    const Pack = withButtons(typeof module === 'object' && module.exports ? require('./nest-pack.js') : root.MudrlantNestPack);
    // Okno Burza: jedno okno přes celou výšku se záložkami Nabídky, Moje, Kamarádi a Historie (nest-burza-ui.js, docs/SOVICKA.md oddíl 34)
    const BurzaUi = typeof module === 'object' && module.exports ? require('./nest-burza-ui.js') : root.MudrlantNestBurza;
    // Skutečná karta v Burze a v okně Od Mudrlanta: malá hotová karta, zvětšení s otáčením a vodoznak (nest-burza-karta-ui.js)
    const BurzaKarta = typeof module === 'object' && module.exports ? require('./nest-burza-karta-ui.js') : root.MudrlantNestBurzaKarta;
    // Hledání a filtr Jen co si můžu dovolit v Burze › Nabídky (nest-burza-filtr-ui.js)
    const BurzaFiltr = typeof module === 'object' && module.exports ? require('./nest-burza-filtr-ui.js') : root.MudrlantNestBurzaFiltr;
    // Výměna čehokoliv mezi přáteli v Burze › Kamarádi › Výměny (nest-smena-ui.js, docs/sovicka/44-vymena-cehokoliv.md)
    const SkladUi = typeof module === 'object' && module.exports ? require('./nest-sklad-ui.js') : root.MudrlantNestSkladUi;
    const SmenaUi = typeof module === 'object' && module.exports ? require('./nest-smena-ui.js') : root.MudrlantNestSmenaUi;
    // Do hnízda: výběr místa a otázka, když je obsazeno (nest-misto-ui.js, docs/sovicka/108-dva-ucty-a-do-hnizda.md)
    const MistoUi = typeof module === 'object' && module.exports ? require('./nest-misto-ui.js') : root.MudrlantNestMistoUi;
    // Části ovladače po tématech (každá má create(ctx) a volá se z createController na místě, kde kód dřív byl):
    // sbírka (album, parťák a strážce, profil tvora, karty, Balíček karet; nest-sbirka-ui.js)
    const SbirkaUi = typeof module === 'object' && module.exports ? require('./nest-sbirka-ui.js') : root.MudrlantNestSbirkaUi;
    // Soví les (voliéra, živé chování sov, poslání do lesa, stěhování a vypuštění; nest-les-ui.js)
    // Káď s vodou v Sovím lese pro tvory, kteří dýchají pod vodou (oddíl 150)
    const KadUi = typeof module === 'object' && module.exports ? require('./nest-kad-ui.js') : root.MudrlantNestKadUi;
    const LesUi = typeof module === 'object' && module.exports ? require('./nest-les-ui.js') : root.MudrlantNestLesUi;
    // Tržnice a zásoba (obrazovka Tržnice, zásoba, posilovače, hlídání, nákup a prodej; nest-trznice-ui.js)
    const TrzniceUi = typeof module === 'object' && module.exports ? require('./nest-trznice-ui.js') : root.MudrlantNestTrzniceUi;
    // Okno Zásoba ve Víc: klepnutí na věc ukáže, k čemu je (oddíl 43)
    const ZasobaUi = typeof module === 'object' && module.exports ? require('./nest-zasoba-ui.js') : root.MudrlantNestZasobaUi;
    const NalezyUi = typeof module === 'object' && module.exports ? require('./nest-nalezy-ui.js') : root.MudrlantNestNalezyUi;
    // Péče (okna událostí, péče a potřeby navíc, reakce, pohlazení, lék a věc přetažením na tvora; nest-pece-ui.js)
    // Božská vejce: panel s hvězdami, okno za splněný cíl a cíle v atlasu (nest-bozske-ui.js, oddíl 180)
    const BozskeUi = typeof module === 'object' && module.exports ? require('./nest-bozske-ui.js') : root.MudrlantNestBozskeUi;
    const PeceUi = typeof module === 'object' && module.exports ? require('./nest-pece-ui.js') : root.MudrlantNestPeceUi;
    // Stavba a zdobení (výzdoba, foťák a stavba hnízda; nest-stavba-ui.js)
    const StavbaUi = typeof module === 'object' && module.exports ? require('./nest-stavba-ui.js') : root.MudrlantNestStavbaUi;
    // Stavba domova pro ptáka, který na strom nepatří (cedulka Domov, okno, oslava; nest-domov-stavba-ui.js, docs/sovicka/164-stavba-domova.md)
    const DomovStavbaUi = typeof module === 'object' && module.exports ? require('./nest-domov-stavba-ui.js') : root.MudrlantNestDomovStavbaUi;
    // Speciální domovy tvorů (živé prostředí, prázdný domov, cedulky míst, přestěhování; nest-domovy-ui.js, docs/sovicka/72-specialni-domovy.md)
    const DomovyUi = typeof module === 'object' && module.exports ? require('./nest-domovy-ui.js') : root.MudrlantNestDomovyUi;
    // Animace zážitku ze záložky Užít si (nest-zazitek-ui.js, docs/sovicka/172-animace-zazitku.md)
    const ZazitekUi = typeof module === 'object' && module.exports ? require('./nest-zazitek-ui.js') : root.MudrlantNestZazitekUi;
    // Nepořádek podle tvora a místa (scéna, karta úklidu a její hláška; nest-neporadek-ui.js, docs/sovicka/90-neporadek.md)
    const NeporadekUi = typeof module === 'object' && module.exports ? require('./nest-neporadek-ui.js') : root.MudrlantNestNeporadekUi;
    // Sníh v krmítku a na kře (nest-snih.js, docs/sovicka/200-snih.md)
    const Snih = typeof module === 'object' && module.exports ? require('./nest-snih.js') : root.MudrlantNestSnih;
    const Zima = typeof module === 'object' && module.exports ? require('./nest-zima.js') : root.MudrlantNestZima;
    // Místa a pohyb ozdob (nest-ozdoby-mista.js, docs/sovicka/204-ozdoby-ve-scene.md)
    const OzdobyMista = typeof module === 'object' && module.exports ? require('./nest-ozdoby-mista.js') : root.MudrlantOzdobyMista;
    // Kapky a kruhy na hladině (nest-voda.js, docs/sovicka/199-hladina.md)
    const Voda = typeof module === 'object' && module.exports ? require('./nest-voda.js') : root.MudrlantNestVoda;
    // Záložky péče nahoře a dole pod scénou (nest-zalozky-ui.js, docs/sovicka/131-zalozky-pece.md)
    const ZalozkyUi = typeof module === 'object' && module.exports ? require('./nest-zalozky-ui.js') : root.MudrlantNestZalozkyUi;
    // Ukazatele potřeb, které ubývají podle hodin (nest-ukazatele-ui.js, docs/sovicka/132-ukazatele-potreb.md)
    const UkazateleUi = typeof module === 'object' && module.exports ? require('./nest-ukazatele-ui.js') : root.MudrlantNestUkazateleUi;
    // Vývojář (nástroje na zkoušku; nest-dev-ui.js)
    const DevUi = typeof module === 'object' && module.exports ? require('./nest-dev-ui.js') : root.MudrlantNestDevUi;
    // Od Mudrlanta (dárky a nabídky na burze od správce, jen dev_admins; nest-mudrlant-ui.js)
    const MudrlantUi = typeof module === 'object' && module.exports ? require('./nest-mudrlant-ui.js') : root.MudrlantNestMudrlantUi;
    // Přechody (Hnízdo ↔ Soví les, krmítko ↔ Soví les, posun a přejetí mezi hnízdy; nest-prechody-ui.js)
    const PrechodyUi = typeof module === 'object' && module.exports ? require('./nest-prechody-ui.js') : root.MudrlantNestPrechodyUi;
    const KrajinaUi = typeof module === 'object' && module.exports ? require('./nest-krajina-ui.js') : root.MudrlantNestKrajinaUi;
    const ObyvateleUi = typeof module === 'object' && module.exports ? require('./nest-obyvatele-ui.js') : root.MudrlantNestObyvateleUi;
    // Páry v Sovím lese, okno Rodokmen, novinka o vejci od páru a návštěvy rodičů (nest-par-ui.js, docs/SOVICKA.md oddíl 37)
    const ParUi = typeof module === 'object' && module.exports ? require('./nest-par-ui.js') : root.MudrlantNestParUi;
    // Balíček od Mudrlanta: okno rozbalení a skládačka balíčku (nest-balicek-ui.js, docs/sovicka/34b-mudrlant.md)
    const BalicekUi = typeof module === 'object' && module.exports ? require('./nest-balicek-ui.js') : root.MudrlantNestBalicekUi;
    // Rozbalení dárku: dárek v obalu se rozvrtí, blikne a ukáže obsah (nest-rozbaleni-ui.js, docs/sovicka/34c-rozbaleni-darku.md)
    const RozbaleniUi = typeof module === 'object' && module.exports ? require('./nest-rozbaleni-ui.js') : root.MudrlantNestRozbaleniUi;
    // Obsah balíčku od Mudrlanta na Burze: řádek ikon a okno Obsah balíčku (nest-balicek-obsah-ui.js, docs/sovicka/34b-mudrlant.md)
    const ObsahUi = typeof module === 'object' && module.exports ? require('./nest-balicek-obsah-ui.js') : root.MudrlantNestBalicekObsahUi;
    // Balíček karet od Mudrlanta v Burze a v okně Od Mudrlanta, šance v balíčku (nest-balicky-ui.js, docs/sovicka/34b-mudrlant.md)
    const BalickyUi = typeof module === 'object' && module.exports ? require('./nest-balicky-ui.js') : root.MudrlantNestBalickyUi;
    // Ochrana série a pomůcky v dárku od Mudrlanta: rozbalení, věta ve schránce (nest-pomucky-ui.js, docs/sovicka/34b-mudrlant.md)
    const PomuckyUi = typeof module === 'object' && module.exports ? require('./nest-pomucky-ui.js') : root.MudrlantNestPomuckyUi;
    // Okno jména: zvykání dospělého na nové jméno (nest-jmeno-ui.js, docs/sovicka/41-rodne-jmeno.md)
    const JmenoUi = typeof module === 'object' && module.exports ? require('./nest-jmeno-ui.js') : root.MudrlantNestJmenoUi;
    // Krátký průvodce při první návštěvě Hnízda (nest-pruvodce-ui.js, docs/sovicka/42-tipy-hnizdo.md)
    const PruvodceUi = typeof module === 'object' && module.exports ? require('./nest-pruvodce-ui.js') : root.MudrlantNestPruvodceUi;
    // Karetní duel v Hnízdě (nest-duel-ui.js, docs/sovicka/85-karetni-duel.md oddíl 85.33)
    const DuelUi = typeof module === 'object' && module.exports ? require('./nest-duel-ui.js') : root.MudrlantNestDuelUi;
    const DuelOdmenyUi = typeof module === 'object' && module.exports ? require('./nest-duel-odmeny-ui.js') : root.MudrlantNestDuelOdmenyUi;
    const DobyvaniOdmenyUi = typeof module === 'object' && module.exports ? require('./nest-dobyvani-odmeny-ui.js') : root.MudrlantNestDobyvaniOdmenyUi;
    // Jednorázové okno Novinka: Burza (nest-ohlaseni-ui.js, docs/sovicka/42-tipy-hnizdo.md)
    const OhlaseniUi = typeof module === 'object' && module.exports ? require('./nest-ohlaseni-ui.js') : root.MudrlantNestOhlaseniUi;
    // Přání nových tvorů pro Mudrlanta (nest-prani-ui.js, docs/sovicka/119-prani-tvoru.md)
    const VychovaUi = typeof module === 'object' && module.exports ? require('./nest-vychova-ui.js') : root.MudrlantNestVychovaUi;
    const PraniDneUi = typeof module === 'object' && module.exports ? require('./nest-prani-dne-ui.js') : root.MudrlantNestPraniDneUi;
    const PraniUi = typeof module === 'object' && module.exports ? require('./nest-prani-ui.js') : root.MudrlantNestPraniUi;
    // Realistická vejce: okno převzetí a přemalování (nest-realvejce-ui.js, oddíl 82)
    const VzoryUi = typeof module === 'object' && module.exports ? require('./nest-vzory-ui.js') : root.MudrlantNestVzoryUi;
    const RealVejceUi = typeof module === 'object' && module.exports ? require('./nest-realvejce-ui.js') : root.MudrlantNestRealVejceUi;
    // Atlas vajec: sbírka objevených vajec v kožených deskách (nest-atlas-ui.js, docs/sovicka/94-atlas-vajec.md)
    const AtlasUi = typeof module === 'object' && module.exports ? require('./nest-atlas-ui.js') : root.MudrlantNestAtlasUi;
    const ZpetUi = typeof module === 'object' && module.exports ? require('./nest-zpet-ui.js') : root.MudrlantNestZpetUi;
    // Praskliny a skořápky natažené na obrys vejce, líhnutí krok za krokem (nest-lihnuti-ui.js, docs/sovicka/76-praskani-a-lihnuti.md)
    const LihnutiUi = typeof module === 'object' && module.exports ? require('./nest-lihnuti-ui.js') : root.MudrlantNestLihnutiUi;
    // Bubliny místo hlášek dole: Mudrlant ve scéně a důvod u karty, která teď nejde (nest-bublina-ui.js, docs/sovicka/48-bubliny-a-hlasky.md)
    const BublinaUi = typeof module === 'object' && module.exports ? require('./nest-bublina-ui.js') : root.MudrlantNestBublinaUi;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    const daysText = (n) => plural(n, 'den', 'dny', 'dní');
    const shortDate = (day) => { const [, m, d] = day.split('-').map(Number); return `${d}. ${m}.`; };
    // Denní doba v Praze: den (spí), soumrak, noc
    const pragueHour = (now = new Date()) => {
        try { return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hour: '2-digit', hourCycle: 'h23' }).format(now)) % 24; } catch (e) { return now.getHours(); }
    };
    const timeOfDay = (hour) => (hour >= 7 && hour < 17 ? 'den' : (hour >= 17 && hour < 20) || (hour >= 5 && hour < 7) ? 'soumrak' : 'noc');
    const ART = Nest.ART;
    // Místa, kde bydlí tvor (hnízdo v dubu, další hnízda ze stavby, Vánoční krmítko): stejná obrazovka, posun do strany mezi nimi
    const isHome = (name) => Nest.HOMES.includes(name);
    const placeIndex = (place) => Nest.HOMES.indexOf(place);
    const img = (src, cls, alt = '') => `<img src="${esc(src)}" alt="${esc(alt)}" class="${cls}" draggable="false">`;
    const feather = (cls = 'h-5 w-5') => img(`${ART}/pericko.webp`, `${cls} shrink-0 object-contain`);
    // Vejce a skořápky jsou šedé se vzorem; barvu doplní vrstva s maskou (icons/hnizdo/<obrázek>-skorapka a -vzor, scripts/hnizdo-art.py):
    // barva vrstvy + maska v režimu hard-light (šeď 128 = přesně zvolená barva, stínování zůstane). Adresu masky a barvu nastaví
    // tint() přes style.setProperty (CSP bez inline stylů). [skořápka, vzor]
    // (barvy má nest.js EGG_TINTS, stejné použije i karta vejce v nest-card.js)
    const EGG_TINTS = Nest.EGG_TINTS;
    const tintLayer = (mask, color) => `<span class="hn-tint pointer-events-none absolute inset-0" data-tint="${esc(mask)}" data-color="${color}"></span>`;
    // Vzor na realistickém vejci (vrstva s místem at, nest-nater.js): leží na obdélníku vejce druhu, uvnitř ho stínuje jeho skořápka
    // a obal vzor ořízne jejím obrysem, ať nic nepřesáhne (src/input.css .hn-vzor)
    const patternLayer = (l) => `<span class="hn-cut pointer-events-none absolute inset-0 block" data-cut="${esc(l.shade)}"><span class="hn-tint hn-vzor absolute" data-tint="${esc(l.mask)}" data-color="${l.color}" data-shade="${esc(l.shade)}" data-at="${l.at.join(',')}"><span class="absolute"></span></span></span>`;
    // Vrstvy barvy vejce podle vzhledu (Nest.eggLayers): obecné vejce skořápka a vzor, nabarvené realistické vejce nátěr v jeho obrysu
    const eggCoat = (eg) => Nest.eggLayers(eg).map(l => (l.at ? patternLayer(l) : tintLayer(l.mask, l.color))).join('');
    const tinted = (base, eg, cls) => `<span class="${/\babsolute\b/.test(cls) ? '' : 'relative '}inline-block ${cls}">${img(`${base}.webp`, 'absolute inset-0 h-full w-full object-contain')}${tintLayer(`${base}-skorapka.webp`, (EGG_TINTS[eg.c] || EGG_TINTS.kremova)[0])}</span>`;
    // Super vzácné vejce má vlastní barevný obrázek (bez masek přebarvení). Realistické vejce (oddíl 82) má obrázek svého druhu:
    // přírodní (eg.r) samotný, nabarvené (eg.o) s nátěrem přes něj. Druh je jen v cestě obrázku, data-real-egg ani data-real-coat
    // (jen vzor) ho neprozradí.
    const eggKind = (eg) => (eg.r ? ' data-real-egg="1"' : eg.o ? ` data-real-coat="${esc(Nest.Nater.patternOf(eg.s))}"` : Nest.isSuperEgg(eg) ? ` data-super-egg="${esc(eg.s)}"` : '');
    const eggImg = (eg, cls) => `<span class="${/\babsolute\b/.test(cls) ? '' : 'relative '}inline-block ${cls}"${eggKind(eg)}>${img(Nest.lookArt(eg), 'absolute inset-0 h-full w-full object-contain')}${eggCoat(eg)}</span>`;
    // Rod textů o tvorovi podle jeho pohlaví (Nest.isMasc; vejce podle druhu): fem(c, 'vyrostla', 'vyrostl')
    const fem = (c, f, m) => (Nest.isMasc(c) ? m : f);
    // Jak tvora nazvat ve větě: sova, nebo druh super vzácného tvora (dráček, robot Šroubek…) či ptáka, který není sova (ledňáček, oddíl 29)
    const kindWord = (c) => (c && Nest.isCreatureSp(c.sp) ? Nest.SPECIES[c.sp].say || Nest.SPECIES[c.sp].short.toLowerCase() : 'sova');
    const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
    // Na koho přetáhnout lék (4. pád): vejce, sovičku, nebo super vzácného tvora
    const ACC = { papuchalk: 'papuchalka', kivi: 'kiviho', pav: 'páva', kolibrik: 'kolibříka', husa: 'husu', labut: 'labuť', pelikan: 'pelikána', kakadu: 'kakadu', ara: 'aru', vlha: 'vlhu', modrinka: 'modřinku', penkava: 'pěnkavu',
        parukarka: 'parukářku', mlynarik: 'mlynaříka', zvonek: 'zvonka', cizek: 'čížka', dlask: 'dlaska', krivka: 'křivku', brkoslav: 'brkoslava', kralicek: 'králíčka', kane: 'káni', orel: 'orla', leguan: 'leguána', zluva: 'žluvu', spacek: 'špačka', strizlik: 'střízlíka',
        dracek: 'dráčka', fenix: 'fénixe', lochneska: 'Lochnesku', jednorozec: 'jednorožce', hydra: 'hydru', bazilisek: 'baziliška', ohnivak: 'ptáka Ohniváka', cinskydrak: 'čínského draka', bennu: 'Bennu', dodo: 'blbouna nejapného', origami: 'origami ptáčka', pchanku: 'Pchan-kua', kejhal: 'Velkého Kejhala', cheprer: 'Cheprera', motyl: 'Obsidiánového motýla', axolotl: 'axolotla', tucnak: 'tučňáka', robot: 'robota Šroubka', raptor: 'raptora', pterodaktyl: 'pterodaktyla', albatros: 'albatrosa', slepice: 'slepici', pstros: 'pštrosa', ptakopysk: 'ptakopyska', hyl: 'hýlka', zelvicka: 'želvičku', lednacek: 'ledňáčka', tukan: 'tukana', plamenak: 'plameňáka', sykora: 'sýkoru', kos: 'kosa', vrabec: 'vrabce', cap: 'čápa', vlastovka: 'vlaštovku', kachna: 'kachnu', cervenka: 'červenku', stehlik: 'stehlíka', sojka: 'sojku', straka: 'straku', strakapoud: 'strakapouda', holub: 'holuba', brhlik: 'brhlíka', postolka: 'poštolku', chameleon: 'chameleona', jesterka: 'ještěrku', uzovka: 'užovku', varan: 'varana', gekon: 'gekona', agama: 'agamu', noh: 'ptáka Noha', hipogryf: 'hipogryfa', krtnik: 'krtníka', beruska: 'berušku', naga: 'nágu', salamandra: 'salamandru', kokatrice: 'kokatrici', wyverna: 'wyvernu', amfisbaena: 'amfisbaenu', garuda: 'Garudu', aruna: 'Arunu', cikavac: 'cikavace', vazka: 'vážku', svetluska: 'světlušku', tarantule: 'tarantuli', rohac: 'roháče', snek: 'šneka', rumenice: 'ruměnici', tesarik: 'tesaříka', golias: 'goliáše', jezura: 'ježuru', havran: 'havrana', krkavec: 'krkavce', kareta: 'karetu', chobotnice: 'chobotnici', alkoun: 'alkouna', tlustozoby: 'alkouna tlustozobého', kvesal: 'kvesala', mandelik: 'mandelíka', mandarinka: 'mandarinku', drozd: 'drozda', cetie: 'cetii', emu: 'emu', tinama: 'tinamu', sokol: 'sokola', kulik: 'kulíka', vlhovec: 'vlhovce', dudek: 'dudka', triceratops: 'triceratopse', stegosaurus: 'stegosaura', brachiosaurus: 'brachiosaura', archaeopteryx: 'archaeopteryxe', koi: 'kapra koi', krevetka: 'krevetku', konik: 'mořského koníka', mlok: 'mloka', strasna: 'pralesničku strašnou', dvoubarva: 'pralesničku dvoubarevnou', barvirska: 'pralesničku barvířskou', trojbarva: 'pralesničku trojbarvou', rohatka: 'rohatku', rosnicka: 'rosničku', yatagarasu: 'Yatagarasu' };
    const cureTarget = (c) => (!c || !c.hatched ? 'vejce' : ACC[c.sp] || 'sovičku');
    // Přídavné jméno se shoduje s názvem druhu (dospělá sova, dospělý dráček), ne s pohlavím
    const adultWord = (c) => `${Nest.nounMasc(c) ? 'Dospělý' : 'Dospělá'} ${kindWord(c)}`;
    const tint = (scope) => {
        if (!scope) return;
        scope.querySelectorAll('[data-tint]').forEach(el => { el.style.setProperty('--hn-mask', `url("${el.dataset.tint}")`); el.style.setProperty('--hn-color', el.dataset.color); });
        scope.querySelectorAll('[data-at]').forEach(el => {
            el.style.setProperty('--hn-shell', `url("${el.dataset.shade}")`);
            el.dataset.at.split(',').forEach((v, i) => el.style.setProperty(['--hn-ax', '--hn-ay', '--hn-aw', '--hn-ah'][i], v));
        });
        scope.querySelectorAll('[data-cut]').forEach(el => { el.style.setProperty('--hn-cut', `url("${el.dataset.cut}")`); });
        scope.querySelectorAll('[data-fx-color]').forEach(el => { el.style.setProperty('--hn-color', el.dataset.fxColor); });
        LihnutiUi.applyFit(scope);
        Album.watchSparklers(scope);
    };
    // ----- Zasazení do scény (Hnízdo, Soví les): samolepka bez krémového okraje (maska <obrázek>-scena.webp, scripts/hnizdo-art.py),
    // světlo denní doby (.hn-shade násobí barvou a stínem u nohou, .hn-rim přisvětlí stranu ke zdroji světla) jen uvnitř obrysu sovy,
    // měkký stín na mechu či prkně pod nohama (.hn-shadow). Ikony (řádek na Dnes, sklad, karta v lese) zůstanou samolepkami. -----
    // Maska scény (i k přebarvenému tvorovi: tvar je stejný, Nest.maskArt vezme masku původního obrázku)
    const sceneMask = (src) => Nest.maskArt(src);
    const cut = (mask, inner, light = true, cls = '', attrs = '') => `<span class="hn-cut ${cls} absolute inset-0 block" data-cut="${esc(mask)}"${attrs}>${inner}${light ? '<span class="hn-shade absolute inset-0"></span><span class="hn-rim absolute inset-0"></span>' : ''}</span>`;
    const owlCut = (sp, phase, inner) => cut(sceneMask(Nest.owlArt(sp, phase)), inner);
    // Vlastnosti tvora pro reakce na pohlazení (oddíl 23): data-traits="m,o,h,p"
    const traitAttr = (v) => (v && v.skills ? ` data-traits="${Nest.TRAITS.map(t => v.skills.traits[t]).join(',')}"` : '');
    // Sova ve scéně, která reaguje na pohlazení (hnízdo, Soví les): data-owl (druh|fáze) pro vrstvy reakcí, které se přidají až
    // při prvním pohlazení (prepOwl: velké, zavřené a pootevřené oko), a maska scény se zvednutými křídly (protřepání, prepWings)
    const liveOwlCut = (sp, phase, inner) => {
        const wing = Nest.wingArt(sp, phase);
        // Tvor s ocasem pod nohama (fénix, tukan, kolibřík a další) sedí níž, ať nohy stojí na mechu či bidýlku (Nest.sinkOf, src/input.css .hn-sink-*),
        // tvor mimo střed obrázku (raptor, kivi a další) se posune do strany, ať stojí uprostřed pelíšku (Nest.dxOf, .hn-dx-*)
        const seat = Nest.placeCls(sp, phase);
        // sp je vzhled (Nest.lookOf: druh, nebo druh~barva); třpytivá barva dospělého jemně jiskří v masce tvora
        // Prskavka (želvička) mimo masku: jiskry létají i za obrys, box je stejný jako obrázek, takže jde s tvorem (nest-album.js)
        return cut(sceneMask(Nest.owlArt(sp, phase)), inner + Album.sparkle(sp, phase), true, `hn-live${seat}`, ` data-owl="${esc(sp)}|${phase}"${wing ? ` data-cut-wings="${esc(sceneMask(wing))}"` : ''}`) + Album.sparkler(sp, phase);
    };
    const eggCut = (eg, cls = 'absolute inset-0 h-full w-full') => cut(sceneMask(Nest.lookArt(eg)), eggImg(eg, cls));
    // Praskliny na vejci a skořápky po líhnutí natažené na obrys vejce (nest-lihnuti-ui.js)
    const lihnuti = LihnutiUi.create({ ART, Nest, cut, eggCoat, img, esc, sceneMask, tinted, tint, feather, EGG_TINTS });
    const kad = KadUi.create({ Nest, ART, img, cut });
    const shadow = (scale) => `<span class="hn-shadow pointer-events-none absolute" aria-hidden="true"${scale ? ` data-scale="${scale}"` : ''}></span>`;
    // Výraz je vrstva jen s očima (scripts/hnizdo-art.py), vždy leží přes tělo: obrázek sovy s výrazem = tělo + vrstva očí
    const owlPic = (sp, phase, expr, cls) => (expr && expr !== 'base'
        ? `<span class="${/\babsolute\b/.test(cls) ? '' : 'relative '}inline-block ${cls}">${img(Nest.owlArt(sp, phase), 'absolute inset-0 h-full w-full object-contain')}${img(Nest.owlArt(sp, phase, expr), 'absolute inset-0 h-full w-full object-contain')}</span>`
        : img(Nest.owlArt(sp, phase), `${cls} object-contain`));
    // Malý obrázek sovičky nebo vejce (řádek na Dnes, sklad, les)
    // Tvor ve své barvě (Nest.lookOf; dospívající s nádechem), třpytivá barva s jiskřičkami
    const thumb = (c, cls, expr = 'base') => {
        if (!c.hatched) return eggImg(Nest.eggLook(c), cls);
        const look = Nest.lookOf(c);
        const phase = Nest.phaseOf(c);
        const shine = Album.sparkle(look, phase) + Album.sparkler(look, phase, true);
        return shine ? `<span class="${/\babsolute\b/.test(cls) ? '' : 'relative '}inline-block ${cls}">${owlPic(look, phase, expr, 'absolute inset-0 h-full w-full')}${shine}</span>` : owlPic(look, phase, expr, cls);
    };
    // ----- Živé prostředí: vrstvy přes pozadí (pozadí se nepřekresluje), jen transform a opacity; při „omezit pohyb“ stojí (src/input.css .hn-amb) -----
    // Souřadnice jsou v obrázku pozadí (0–1); placeScene je převede na procenta vrstvy, která přesně kryje vykreslené pozadí.
    // Listy jsou výřezy z pozadí s měkkým okrajem, které se kolem stopky jemně pohupují.
    const LEAVES = [[0, 0.43, 0.2, 0.16, 'r'], [0.78, 0.21, 0.22, 0.14, 'l'], [0.86, 0.62, 0.14, 0.18, 'l']];
    const at = (x, y, w = 0, h = 0) => `data-at="${x},${y},${w},${h}"`;
    const dots = (cls, list) => list.map(([x, y], i) => `<span class="${cls} hn-a${i % 6} absolute" ${at(x, y)}></span>`).join('');
    const sceneHtml = (tod) => {
        const bg = Nest.sceneArt('nest', tod);
        // V zimě nejsou listy, nesvítí lampička, nelétají světlušky a měsíc není vidět (nest-zima.js)
        const zima = Zima.zasnezeno('nest');
        const parts = (zima ? [] : LEAVES).map(([x, y, w, h, o], i) => `<span class="hn-leaf hn-o-${o} hn-a${i} absolute" ${at(x, y, w, h)} data-bg="${bg}"></span>`);
        if (tod === 'den') {
            // Sluneční paprsky pulzují, ve světle plují zrnka prachu
            parts.push(`<span class="hn-ray absolute" ${at(0.3, 0.1, 0.5, 0.46)}></span>`);
            parts.push(dots('hn-mote', [[0.42, 0.42], [0.5, 0.36], [0.58, 0.47], [0.47, 0.3], [0.62, 0.38], [0.53, 0.5]]));
        } else if (zima) {
            if (tod === 'noc') parts.push(`<span class="hn-moonlight absolute" ${at(0.22, 0.08, 0.6, 0.5)}></span>`);
        } else if (tod === 'soumrak') {
            // Lampička v dutině bliká, přilétne pár světlušek
            parts.push(`<span class="hn-glow hn-flicker absolute" ${at(0.635, 0.378, 0.22, 0.124)}></span>`);
            parts.push(dots('hn-firefly', [[0.25, 0.62], [0.7, 0.66], [0.4, 0.33], [0.82, 0.52]]));
        } else {
            // Měsíční světlo dýchá, hvězdy se třpytí, světlušky bloudí
            parts.push(`<span class="hn-moonlight absolute" ${at(0.22, 0.08, 0.6, 0.5)}></span>`);
            parts.push(`<span class="hn-moonglow absolute" ${at(0.59, 0.015, 0.3, 0.17)}></span>`);
            parts.push(dots('hn-star', [[0.55, 0.05], [0.63, 0.19], [0.92, 0.05], [0.96, 0.2], [0.06, 0.07], [0.14, 0.18], [0.5, 0.13], [0.03, 0.3]]));
            parts.push(dots('hn-firefly', [[0.22, 0.42], [0.74, 0.47], [0.3, 0.66], [0.68, 0.7], [0.5, 0.36]]));
        }
        return `<div data-nest-scene="${tod}" aria-hidden="true" class="hn-amb pointer-events-none absolute left-0 top-0 h-full w-full">${parts.join('')}</div>`;
    };
    // Popředí: přední okraj mechu v dutině (výřez z pozadí s měkkým horním okrajem) překryje spodek nohou, sova sedí v mechu, ne na něm.
    // Nohy sovy i spodek vejce jsou vždy v 60 % výšky pozadí (fitScene), vrstva má stejné rozměry jako vrstva prostředí.
    // Další hnízda (oddíl 25): v lípě je přední okraj mechu na stejném místě jako v dubu, ve skále přední okraj spleti větviček
    const FRONT_AT = { nest: [0.3, 0.585, 0.4, 0.06], lipa: [0.3, 0.585, 0.4, 0.06], skala: [0.27, 0.6, 0.46, 0.06] };
    // Speciální domovy (oddíl 72): do hotových obrázků je scéna skalní výklenek, takže i přední okraj je skalní; s obrázky vlastní
    // vrstva domov-<id>-<doba>-predek.webp (nest-domovy-ui.js frontHtml)
    for (const id of Nest.DOMOV_IDS) FRONT_AT[id] = FRONT_AT.skala;
    const frontHtml = (tod, place = 'nest') => (Nest.domovArtReady(place) ? DomovyUi.frontHtml(place, tod, at) : `<div data-nest-scene="front" aria-hidden="true" class="pointer-events-none absolute left-0 top-0 h-full w-full"><span class="hn-front absolute" ${at(...(FRONT_AT[place] || FRONT_AT.nest))} data-bg="${Nest.sceneArt(place, tod)}"></span></div>`);
    // Živé prostředí dalších hnízd (oddíl 25): ve dne paprsky a zrnka prachu, za soumraku a v noci světlušky, v noci měsíční svit
    // (light: odkud svítí měsíc v obrázku) a záře u měsíce (moon: poloha měsíce v obrázku), u lípy třpyt na potoce. Noční skála
    // (pískovcová stěna od 14. 12. 2026) měsíc nemá, svit jde zprava shora, proto jen měsíční svit vpravo nahoře, bez záře
    const SITE_SCENE = {
        lipa: { light: [0.22, 0.08, 0.6, 0.5], moon: [0.74, 0, 0.26, 0.12], water: [[0.08, 0.86], [0.22, 0.9], [0.4, 0.875], [0.58, 0.9], [0.14, 0.95], [0.34, 0.96]] },
        skala: { light: [0.4, 0.04, 0.6, 0.5], moon: null, water: [] }
    };
    const siteSceneHtml = (place, tod) => {
        const spec = SITE_SCENE[place];
        const zima = Zima.zasnezeno(place);
        const parts = [];
        if (tod === 'den') {
            parts.push(`<span class="hn-ray absolute" ${at(0.3, 0.1, 0.5, 0.46)}></span>`);
            parts.push(dots('hn-mote', [[0.42, 0.42], [0.5, 0.36], [0.58, 0.47], [0.47, 0.3], [0.62, 0.38], [0.53, 0.5]]));
        } else if (tod === 'soumrak') {
            if (!zima) parts.push(dots('hn-firefly', [[0.25, 0.62], [0.7, 0.66], [0.4, 0.33], [0.82, 0.52]]));
        } else {
            parts.push(`<span class="hn-moonlight absolute" ${at(...spec.light)}></span>`);
            if (spec.moon && !zima) parts.push(`<span class="hn-moonglow absolute" ${at(...spec.moon)}></span>`);
            if (!zima) parts.push(dots('hn-firefly', [[0.22, 0.42], [0.74, 0.47], [0.3, 0.66], [0.68, 0.7], [0.5, 0.36]]));
        }
        if (spec.water.length) parts.push(dots(tod === 'soumrak' ? 'hn-star hn-star-warm' : 'hn-star', spec.water));
        return `<div data-nest-scene="${place}-${tod}" aria-hidden="true" class="hn-amb pointer-events-none absolute left-0 top-0 h-full w-full">${parts.join('')}</div>`;
    };
    // Prostředí a přední okraj podle místa (hnízdo v dubu, další hnízda, Vánoční krmítko)
    // (speciální domovy: jiskry, kruhy na vodě, pyl, sníh, třpyt, mlha, kapky či prach podle tabulky domovů, nest-domovy-ui.js)
    const ambientHtml = (place, tod) => (place === 'krmitko' ? krmitkoSceneHtml(tod) : Nest.SITES.includes(place) ? siteSceneHtml(place, tod)
        : Nest.isDomov(place) || Nest.isTajne(place) ? DomovyUi.sceneHtml(place, tod, at) : sceneHtml(tod));
    // Vánoční krmítko: přední okraj ptačího hnízda na prkénku překryje hýlkovi nožky a spodek bříška (vejci spodek), takže sedí v hnízdě.
    // Vrstva krmitko-<doba>-predek.webp je výřez pozadí KRM_FRONT (x0, y0, x1, y1 v pixelech pozadí 1080 × 1912, scripts/hnizdo-art.py
    // FRONT_BOX) průhledný nad skutečnou horní hranou sena přední části hnízda (odečtenou z obrázku), takže hranice sedí přesně na seně.
    // Adresa nese výřez (?v=x0-y0-x1-y1) jako vrstvy domovů (nest-domovy-ui.js frontSrc): nový výřez nevezme starý soubor z mezipaměti
    const KRM_FRONT = [330, 1029, 776, 1223];
    // Ikony v okně Mudrlanta (look-owl.js) pro stahování předem; root je níž obrazovka, ne okno
    const owlIcons = () => (root.MudrlantOwl ? root.MudrlantOwl.iconFiles() : []);
    const krmitkoFront = (tod) => `${ART}/krmitko-${tod}-predek.webp?v=${KRM_FRONT.join('-')}`;
    const krmitkoFrontHtml = (tod) => {
        const [x0, y0, x1, y1] = KRM_FRONT;
        return `<div data-nest-scene="front" aria-hidden="true" class="pointer-events-none absolute left-0 top-0 h-full w-full"><img src="${krmitkoFront(tod)}" alt="" class="hn-front-krm absolute" ${at(x0 / 1080, y0 / 1912, (x1 - x0) / 1080, (y1 - y0) / 1912)} draggable="false"></div>`;
    };
    // Soví les: lucerny (výřez kývající se kolem háčku a záře), světlušky; vrstva kryje celý obrázek 9 : 16 (voliéra ukazuje výřez 9 : 14)
    const LANTERNS = [[0.325, 0.27], [0.695, 0.553], [0.265, 0.655]];
    // Soví les a lesní cesta podle denní doby (soumrak = původní obrázky; den a noc jsou jejich úpravy se stejnou kompozicí),
    // aby přechod z hnízda ani obrazovka lesa nepřeskočily ze dne do tmy
    const lesBg = (tod) => `${ART}/${tod === 'soumrak' ? 'sovi-les' : `sovi-les-${tod}`}.webp`;
    const panoBg = (tod) => `${ART}/${tod === 'soumrak' ? 'cesta-do-lesa' : `cesta-do-lesa-${tod}`}.webp`;
    // Okolí voliéry: týž les dokreslený do stran, nahoru i dolů (sovi-les-siroky*, docs/OBRAZKY.md oddíl 49), čtverec LES_EXT.w × h,
    // v němž původní obrázek (ow × oh jako sovi-les*.webp) leží na (x, y). Prostředek pod voliérou je ve WebP jen plocha (překryje ho voliéra).
    const lesExt = (tod) => `${ART}/${tod === 'soumrak' ? 'sovi-les-siroky' : `sovi-les-siroky-${tod}`}.webp`;
    const LES_EXT = { w: 2160, h: 2160, x: 540, y: 124, ow: 1080, oh: 1912 };
    const lesLight = (tod) => (tod === 'soumrak' ? 'les' : tod);
    // Ve dne lucerny nesvítí a místo světlušek plují zrnka prachu ve slunci; večer a v noci lucerny září a světlušky bloudí
    const forestSceneHtml = (tod) => `<div data-nest-scene="les" aria-hidden="true" class="hn-amb pointer-events-none absolute inset-x-0 top-[-7.143%] h-[114.286%]">
            ${LANTERNS.map(([x, y], i) => `${tod === 'den' ? '' : `<span class="hn-glow hn-flicker hn-a${i} absolute" ${at(x - 0.08, y - 0.045, 0.16, 0.09)}></span>`}<span class="hn-lantern hn-a${i} absolute" ${at(x - 0.035, y - 0.04, 0.07, 0.07)} data-bg="${lesBg(tod)}"></span>`).join('')}
            ${tod === 'den' ? dots('hn-mote', [[0.3, 0.3], [0.62, 0.36], [0.45, 0.5], [0.7, 0.62], [0.36, 0.7], [0.55, 0.24]]) : dots('hn-firefly', [[0.2, 0.3], [0.8, 0.4], [0.45, 0.55], [0.15, 0.78], [0.75, 0.8], [0.55, 0.22]])}
        </div>`;
    // Vánoční krmítko (Nest.sceneArt, výřez obrázku podle scripts/hnizdo-art.py CROPS): ve dne i v noci se na sněhu třpytí pár
    // jiskřiček, za soumraku teple; jen klidné třpytivé tečky (sníh a světýlka přidají o Vánocích ozdoby, decorHtml)
    const krmitkoSceneHtml = (tod) => `<div data-nest-scene="krmitko-${tod}" aria-hidden="true" class="hn-amb pointer-events-none absolute left-0 top-0 h-full w-full">
            ${dots(tod === 'soumrak' ? 'hn-star hn-star-warm' : 'hn-star', [[0.06, 0.422], [0.95, 0.462], [0.9, 0.782], [0.08, 0.822], [0.36, 0.862], [0.66, 0.882], [0.97, 0.662]])}
        </div>`;
    // ----- Vánoční ozdoby (1. 12.–6. 1. podle pražského dne, Nest.isChristmas): padající sníh a blikající řetězy světýlek po větvích.
    // Jen vrstva přes obrázek (obrázky scén zůstávají stejné), souřadnice v obrázku pozadí (0–1): Hnízdo (hnizdo-*), Vánoční krmítko
    // (krmitko-*, výřez) a Soví les (sovi-les*, celý obrázek 9 : 16). Řetěz = lomená čára kotev, mezi kotvami se drát lehce prověsí;
    // žárovky jsou po celé délce v pravidelných rozestupech. Animuje se jen transform a opacity (src/input.css .hn-bulb),
    // při „omezit pohyb“ sníh stojí na místě a světýlka svítí bez blikání. Vrstva má třídu hn-amb, takže ji přechod do lesa ve
    // vrstvách kamery vynechá (v kopii výchozí obrazovky zůstane). -----
    const LIGHTS = {
        // Hnízdo: girlanda kolem okraje dutiny (zleva dolů pod mech a zpátky nahoru), sova sedí uvnitř a girlanda ji nikdy nepřekryje
        nest: [[[0.1, 0.3], [0.055, 0.4], [0.06, 0.5], [0.12, 0.6], [0.24, 0.672], [0.38, 0.703], [0.5, 0.71], [0.62, 0.703], [0.76, 0.672], [0.86, 0.6], [0.915, 0.5], [0.92, 0.4], [0.885, 0.3]]],
        // Vánoční krmítko: po levém sloupku dolů, podél přední hrany prkénka a po pravém sloupku nahoru
        krmitko: [[[0.22, 0.432], [0.215, 0.662], [0.12, 0.697], [0.35, 0.714], [0.55, 0.722], [0.75, 0.717], [0.98, 0.707], [0.83, 0.667], [0.825, 0.432]]],
        // Další hnízda (oddíl 25): lípa kolem okraje dutiny jako v dubu. Skála (pískovcová stěna od 14. 12. 2026): zleva po spodní
        // hraně převisu k rohu výklenku, dolů po levém okraji, podél přední hrany římsy pod hnízdem, nahoru po pravém okraji a po
        // hraně převisu doprava; prostředek převisu nad hnízdem zůstane volný, aby girlanda nikdy nepřekryla tvora
        lipa: [[[0.1, 0.3], [0.055, 0.4], [0.06, 0.5], [0.12, 0.6], [0.24, 0.672], [0.38, 0.703], [0.5, 0.71], [0.62, 0.703], [0.76, 0.672], [0.86, 0.6], [0.915, 0.5], [0.92, 0.4], [0.885, 0.3]]],
        skala: [[[0.1, 0.405], [0.18, 0.407], [0.245, 0.415], [0.25, 0.48], [0.255, 0.55], [0.245, 0.625], [0.28, 0.662], [0.4, 0.67], [0.52, 0.672], [0.64, 0.664], [0.74, 0.645], [0.735, 0.56], [0.73, 0.47], [0.735, 0.425], [0.8, 0.405], [0.9, 0.395]]],
        // Soví les: pod přední hranou každé police (sovy sedí nahoře, řetěz visí pod nimi)
        les: [
            [[0.17, 0.238], [0.48, 0.238]], [[0.53, 0.328], [0.86, 0.328]], [[0.14, 0.405], [0.48, 0.405]],
            [[0.52, 0.503], [0.85, 0.503]], [[0.1, 0.602], [0.48, 0.602]], [[0.52, 0.683], [0.85, 0.683]]
        ]
    };
    // Rozestup žárovek a prověšení drátu (podíl šířky obrázku); obrázek má poměr 9 : 16
    const BULB_GAP = 0.05;
    const SAG = 0.012;
    const strand = (anchors) => {
        const pts = [];
        anchors.forEach((p, i) => {
            if (!i) { pts.push(p); return; }
            const q = anchors[i - 1];
            const len = Math.hypot((p[0] - q[0]) * 9, (p[1] - q[1]) * 16) / 9;
            const steps = Math.max(2, Math.round(len / 0.02));
            for (let k = 1; k <= steps; k++) {
                const t = k / steps;
                // Drát se mezi kotvami prověsí (parabola), u svislých úseků skoro vůbec
                const sag = SAG * Math.min(1, Math.abs(p[0] - q[0]) / 0.08) * 4 * t * (1 - t);
                pts.push([q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t + sag]);
            }
        });
        return pts;
    };
    const bulbsOn = (pts) => {
        const seg = pts.slice(1).map((b, i) => Math.hypot((b[0] - pts[i][0]) * 9, (b[1] - pts[i][1]) * 16) / 9);
        const total = seg.reduce((sum, len) => sum + len, 0);
        const out = [];
        for (let pos = BULB_GAP / 2; pos < total; pos += BULB_GAP) {
            let i = 0;
            let rest = pos;
            while (i < seg.length - 1 && rest > seg[i]) { rest -= seg[i]; i++; }
            const t = seg[i] ? Math.min(1, rest / seg[i]) : 0;
            // Žárovka visí kousek pod drátem
            out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t + 0.004]);
        }
        return out;
    };
    // Sníh padá jen tam, kde na obrázku opravdu leží (nest-snih.js, hráč 30. 12. 2026): o Vánocích v krmítku a po celý rok na Ledové
    // kře (nest-domovy-ui.js SCENE). Jinde zůstávají jen světýlka
    const decorHtml = (kind) => {
        // Domov bez vlastních obrázků je skalní výklenek: světýlka jako ve skále; s obrázky domova nic
        const lines = LIGHTS[kind] || (Nest.isDomov(kind) && !Nest.domovArtReady(kind) ? LIGHTS.skala : []);
        const strands = lines.map(strand);
        const wire = strands.map(pts => `<polyline class="hn-wire" vector-effect="non-scaling-stroke" points="${pts.map(([x, y]) => `${(x * 900).toFixed(1)},${(y * 1600).toFixed(1)}`).join(' ')}"></polyline>`).join('');
        let n = 0;
        const bulbs = strands.flatMap(bulbsOn).map(([x, y]) => `<span class="hn-bulb hn-b${n % 5} hn-t${(n++ * 3) % 7} absolute" ${at(x.toFixed(4), y.toFixed(4))}></span>`).join('');
        const snow = Snih.PLACES.includes(kind) ? '<canvas class="hn-snih pointer-events-none absolute inset-0 h-full w-full"></canvas>' : '';
        if (!lines.length && !snow) return '';
        return `<div data-nest-decor="${kind}" aria-hidden="true" class="hn-amb hn-xmas pointer-events-none absolute ${kind === 'les' ? 'inset-x-0 top-[-7.143%] h-[114.286%]' : 'left-0 top-0 h-full w-full'}">
            <svg class="hn-wires absolute inset-0 h-full w-full" viewBox="0 0 900 1600" preserveAspectRatio="none" aria-hidden="true" focusable="false">${wire}</svg>${bulbs}${snow}</div>`;
    };
    // Padající sníh přes zasněžené hnízdo (nest-zima.js), i mimo Vánoce
    const snihHtml = (place) => (Zima.snezi(place) ? '<div data-nest-snezi aria-hidden="true" class="hn-amb pointer-events-none absolute left-0 top-0 h-full w-full"><canvas class="hn-snih pointer-events-none absolute inset-0 h-full w-full"></canvas></div>' : '');
    // Rozmístění: procenta z data-at, výřez z pozadí přes velikost a polohu obrázku pozadí (CSSOM, ne inline styl v HTML)
    const placeScene = (scope) => {
        scope.querySelectorAll('[data-nest-scene] [data-at], [data-nest-decor] [data-at], [data-nest-layer] [data-at]').forEach(el => {
            const [x, y, w, h] = el.dataset.at.split(',').map(Number);
            el.style.left = `${x * 100}%`;
            el.style.top = `${y * 100}%`;
            if (w) el.style.width = `${w * 100}%`;
            if (h) el.style.height = `${h * 100}%`;
            if (el.dataset.bg && w && h) {
                el.style.backgroundImage = `url("${el.dataset.bg}")`;
                el.style.backgroundSize = `${100 / w}% ${100 / h}%`;
                el.style.backgroundPosition = `${x / (1 - w) * 100}% ${y / (1 - h) * 100}%`;
            }
        });
    };
    // Vrstva Hnízda kryje pozadí tak, jak ho vykreslí object-cover s object-position 50 % 60 % (pozadí 1080 × 1912); sel = které vrstvy
    // (ozdoby se usazují vždy, aby světýlka seděla na větvích; vrstvy prostředí Hnízda volá jen změna velikosti, jako dřív)
    // Ve speciálním domově zároveň usadí tvora do pelíšku: --hn-bed (px scény) posune box tvora a efektů o DomovyUi.BED_PX pixelů pozadí
    // (dospělý celou hloubku, menší tvor podíl podle velikosti), --hn-bed-x vodorovně o DomovyUi.BED_X pixelů pozadí (pelíšek mimo střed)
    // a --hn-bed-y svisle všechny stejně o DomovyUi.BED_Y (plocha výš nebo níž než mech v dubu, zídka)
    const fitScene = (scope, sel = '[data-nest-scene]') => {
        const stage = scope && scope.querySelector('[data-nest-stage]');
        if (stage) DomovyUi.fitPlaques(stage);
        const layers = stage ? stage.querySelectorAll(sel) : [];
        if (!layers.length) return;
        const rect = stage.getBoundingClientRect();
        const width = Math.max(rect.width, rect.height * 1080 / 1912);
        const height = width * 1912 / 1080;
        const bed = DomovyUi.bedPx(stage.dataset.nestPlace);
        if (bed) {
            stage.style.setProperty('--hn-bed', `${(bed * height / 1912).toFixed(2)}px`);
            // Menší tvor (mládě, vejce) se zanoří úměrně své velikosti (--hn-bed-k = velikost fáze), ať z pelíšku nekouká jen hlava
            stage.querySelectorAll('.hn-spot').forEach(spot => {
                const scaled = spot.querySelector(':scope > .hn-scale[data-scale]');
                spot.style.setProperty('--hn-bed-k', scaled ? scaled.dataset.scale : '1');
            });
        } else stage.style.removeProperty('--hn-bed');
        const bedX = DomovyUi.bedX(stage.dataset.nestPlace);
        if (bedX) stage.style.setProperty('--hn-bed-x', `${(bedX * height / 1912).toFixed(2)}px`);
        else stage.style.removeProperty('--hn-bed-x');
        const bedY = DomovyUi.bedY(stage.dataset.nestPlace);
        if (bedY) stage.style.setProperty('--hn-bed-y', `${(bedY * height / 1912).toFixed(2)}px`);
        else stage.style.removeProperty('--hn-bed-y');
        layers.forEach(layer => {
            layer.style.width = `${width}px`;
            layer.style.height = `${height}px`;
            layer.style.left = `${(rect.width - width) * 0.5}px`;
            layer.style.top = `${(rect.height - height) * 0.6}px`;
        });
    };
    const ROOT = 'hn-root relative flex h-full min-h-0 w-full flex-col gap-2 p-3 short:gap-1.5 short:p-2';
    const CHIP = 'hn-chip flex min-h-[2.75rem] shrink-0 items-center gap-1 rounded-2xl px-2.5 text-sm font-black';
    // Řádek v okně (výběr předmětu, menu, sklad): papírová (dřevěná) destička
    const ROW = 'hn-panel flex min-h-[3.25rem] w-full items-center gap-3 rounded-2xl px-3 py-1.5 text-left';
    const H1 = 'hn-title wrap-anywhere text-[19px] font-black leading-tight';
    const SUB = 'hn-ink-2 wrap-anywhere text-[12px] font-bold leading-tight';
    const HINT = 'hn-ink-2 shrink-0 px-1 text-center text-[11.5px] font-semibold leading-snug';
    const NEED_ITEMS = (need) => Nest.ITEM_IDS.filter(id => Nest.ITEMS[id].need === need);
    // Štítek super vzácného tvora v okně o něm (Nest.SPECIES[…].kind)
    // Animace péče podle potřeby (react v createController)
    const CARE_FX = { hlad: 'feed', cistota: 'bath', nalada: 'play', odpocinek: 'sleep', teplo: 'warm', voda: 'drink' };

    // ----- Inventář pod scénou: záložky potřeb (docs/SOVICKA.md oddíl 20) -----
    // Řádek „Co dnes potřebuje“ je zároveň přepínač zásoby (záložky kreslí nest-zalozky-ui.js, oddíl 131). Věc patří do záložky podle
    // vlastností v Nest.ITEMS: need → záložka té potřeby (nový pamlsek s need: 'hlad' se ukáže pod Nakrmit sám, bez úprav tady),
    // cure → Léky, boost → Posílit, sit (babička sova) → Hlídání (sitCards). SHELVES: has (které věci sem patří) a kind (co karta
    // udělá: useCard a dropOn v createController).
    const SHELVES = [
        { id: 'leky', label: 'Léky', has: (item) => Boolean(item.cure), kind: () => 'cure' },
        { id: 'posily', label: 'Posilovače', has: (item, c) => Boolean(item.boost) && item.boost === (c.hatched ? 'owl' : 'egg'), kind: () => 'boost' }
    ];
    // Péče zdarma (karta bez předmětu): pomazlení, a po splnění pohrát si a uspat znovu (Nest.REPEAT_NEEDS, jen pro radost)
    // Miska s vodou (od verze 6 pátá povinná potřeba) je vždy zdarma; robot má místo ní olejíček (Nest.waterOf)
    const FREE_CARD = { nalada: { name: 'Pomazlit se', icon: 'hand', art: 'zazitek-pomazlit' }, voda: { name: '', icon: 'droplets' } };
    const AGAIN_CARD = { nalada: { name: 'Pohladit znovu', icon: 'hand', art: 'zazitek-pohladit' }, odpocinek: { name: 'Uspat znovu', icon: 'moon', art: 'zalozka-odpocinek' } };
    const REPEAT_DONE = { nalada: 'pohráno', odpocinek: 'vyspáno' };
    // Popisek karty (řádek pod názvem, docs/sovicka/20-inventar.md): jen to, co pomůže se rozhodnout, nejvýš dva krátké údaje na jeden
    // až dva řádky karty. Co platí pro celou záložku (peříčka, „+1“, název potřeby), se neopakuje; prázdný popisek je v pořádku (karta
    // pak má jen obrázek a název). Plnější věta pro čtečku je v aria-label (cd.say, jinak popisek). Lék: na jakou nemoc; posilovač:
    // co udělá; babička sova: na jak dlouho (hlídání zdarma ukáže sitCards)
    // sp = druh tvora v hnízdě: nemoc se u tvorů bez peří a pod vodou jmenuje jinak (Nest.illOf, nest-skupiny.js)
    const effectOf = (id, sp = '') => {
        const item = Nest.ITEMS[id];
        if (item.cure) return item.cure === '*' ? 'Na každou nemoc' : `Na ${Nest.illOf(item.cure, sp).acc}`;
        if (item.boost) return item.boost === 'egg' ? 'Vylíhne se o den dřív' : 'Dospěje o den dřív';
        if (item.sit) return `Až ${Nest.SIT_DAYS} dní`;
        return '';
    };
    // Co posilovač udělá (karta K čemu jsou v záložce Posílit): vejce, nebo vylíhnuté mládě před dospělostí; jeden za den (Nest.boost)
    const BOOST_HOW = {
        egg: 'Teplý kámen přidá vejci den, takže se vylíhne o den dřív. Jeden posilovač za den.',
        owl: 'Vitamíny i zlatý pamlsek přidají mláděti den růstu, takže dospěje o den dřív. Jeden posilovač za den.'
    };
    // Prázdná záložka: krátce, kde věc vzít; vedle je koupě té nejlevnější (cheapest) a cesta do Tržnice
    const NEED_SOURCE = {
        hlad: 'Nic k jídlu. Krmení dává Kvíz dne a Dnešní otázky.',
        cistota: 'Nic na koupání. Dává ho Řazení dne, Skládačka a trénink.',
        nalada: 'Hračky dávají hry za odměnu.',
        odpocinek: 'První uspání za den potřebuje věc na spaní, třeba lampičku. Dává ji Kvíz dne.',
        teplo: 'Vejce zahřeje jen pletená dečka. Dává ji Kvíz dne.'
    };
    // Jednopísmenné předložky a spojky nezůstanou na konci řádku („v Tržnici“, „i v balíčku“): nezlomitelná mezera za nimi
    const glue = (text) => String(text).replace(/(?<=^|\s)([vVkKsSzZoOuUaAiI]) /g, '$1\u00a0');
    const cheapest = (ids) => ids.filter(id => Nest.ITEMS[id].price).sort((a, b) => Nest.ITEMS[a].price - Nest.ITEMS[b].price)[0] || '';

    // ----- Oddíl 22 (docs/SOVICKA.md): potřeby navíc, oblíbené věci, výzdoba a foťák -----
    // Každá potřeba navíc má vlastní záložku zespodu police (nest-zalozky-ui.js). Do „Co dnes potřebuje X/Y“ se nepočítají (jsou jen
    // pro radost a peříčka).
    // Animace péče navíc (react): voda kapky, úklid odlétající nepořádek a nástroj místa, zima teplo, učení srdíčka
    const EXTRA_FX = { uklid: 'sweep', zima: 'warm', uceni: 'pet' };
    // Karty potřeb navíc bez předmětu: vlastní obrázek (icons/hnizdo/<art>.webp, docs/OBRAZKY.md oddíl 52), ve skladu nejsou
    // (miska s vodou je od verze 6 základní potřeba se záložkou Napojit, obrázek WATER_ART)
    const EXTRA_CARD = {
        uceni: { name: 'Zvědavá otázka', art: 'predmet-otazka', effect: 'Roste Moudrost', say: 'Za správnou odpověď peříčka, Moudrost a věta, kterou bude občas říkat' },
        uklid: { effect: '', say: 'Zdarma' } // název a nástroj podle místa (neporadek.card)
    };
    // Výzdoba: vrstva přes pozadí scény za tvorem (místa, hůl a pohyb nest-ozdoby-mista.js, usadí ji fitScene jako ozdoby)
    // Každé místo se zdobí zvlášť (hnízdo v dubu, další hnízda z oddílu 25, krmítko); lípa a skála mají dutinu, resp. výklenek
    // na stejném místě jako dub, takže berou jeho pozice ozdob
    const DECO_PLACE = (place) => (isHome(place) ? place : 'nest');
    const decoGeom = (place) => (place === 'krmitko' || place === 'skala' ? place : 'nest');
    const decoLayer = (state, place) => {
        const list = Nest.decorOf(state, DECO_PLACE(place));
        if (!list.length) return '';
        // Domov s hotovými obrázky má ozdoby kolem pelíšku (nest-domovy-ui.js decoAt), do té doby skalní výklenek jako dub
        // (ozdoba na pozici, kterou domov nemá, třeba vlaječky nahoře, se neukáže)
        const spots = Nest.domovArtReady(place) ? DomovyUi.decoAt(place) : OzdobyMista.boxes(decoGeom(place));
        const shown = list.filter(d => spots[d.slot]);
        if (!shown.length) return '';
        return `<div data-nest-layer="vyzdoba" aria-hidden="true" class="hn-amb pointer-events-none absolute left-0 top-0 h-full w-full">${OzdobyMista.html(Nest.domovArtReady(place) ? place : decoGeom(place), shown, { art: ART, at })}</div>`;
    };
    // Nepořádek podle tvora a místa (úklid čeká): dva pásy před tvorem i předním okrajem pelíšku, od 2. stupně další za tvorem;
    // název karty, nástroj a hláška podle místa (nest-neporadek-ui.js, docs/sovicka/90-neporadek.md)
    const neporadek = NeporadekUi.create({ Nest, ART, at });
    // Kategorie Tržnice (karta Zboží): ať se seznam vejde bez posouvání, je zboží rozdělené jako inventář
    const MARKET_CATS = [
        { id: 'jidlo', label: 'Jídlo', art: 'zalozka-hlad', has: (item) => item.need === 'hlad' && !item.tone },
        // Barevné pamlsky mají vlastní dlaždice se vzorkem barvy (Album.treatsTab), do 30. 12. 2026 to byla samostatná záložka
        { id: 'pamlsky', label: 'Pamlsky', art: 'predmet-boruvky', has: (item) => Boolean(item.tone) },
        { id: 'pece', label: 'Péče', art: 'zalozka-cistota', has: (item) => item.need === 'cistota' },
        { id: 'hracky', label: 'Hračky', art: 'zalozka-nalada', has: (item) => item.need === 'nalada' },
        { id: 'spanek', label: 'Spánek', art: 'zalozka-odpocinek', has: (item) => item.need === 'odpocinek' || item.need === 'zima' },
        // Léky s lékárničkou a od 11. 12. 2026 i posilovače (za 80 peříček, přání hráče): jedna karta, ať se kategorie vejdou do řádku
        { id: 'leky', label: 'Lékárna', art: 'zalozka-leky', has: (item) => Boolean(item.cure || item.boost || item.forget) },
        { id: 'vyzdoba', label: 'Výzdoba', art: 'ikona-vyzdoba', has: (item) => Boolean(item.deco) }
    ];

    // deps: appContent, setScreen, renderHome, renderIcons, updateControlsUI, closePlaceInfo, readJson, writeJson, getDayKey, showDialog, closeDialog,
    // showToast, sound, played() ({ answers: zodpovězené otázky, days: dny hraní }), seed() (id účtu nebo ''), changed() (po změně: synchronizace do účtu), reducedMotion(), now(), tipSeen(id) (tip v žárovce už není potřeba)
    const klidne = () => Boolean(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (root.document && root.document.addEventListener) OzdobyMista.pripoj(root.document, klidne);
    const createController = (deps) => {
        let view = null; // 'nest' | 'lipa' | 'skala' (další hnízda, oddíl 25) | 'krmitko' (Vánoční krmítko) | 'forest' | 'market'
        let lastHome = 'nest'; // odkud hráč přišel do Tržnice (hnízdo, nebo krmítko), tam ho vrátí Zpět
        let devXmas = false; // vývojářský náhled vánočních ozdob mimo Vánoce (jen na obrazovce)
        let marketTab = 'zbozi';
        let marketCat = 'jidlo'; // kategorie na kartě Zboží (MARKET_CATS)
        let sellPick = null; // okno prodeje: { id, n (kolik kusů), sure }
        let forestPage = 0;
        let forestPick = '';
        let kraj = 'les'; // místo v krajině, které obrazovka 'forest' ukazuje (Soví les, nebo jiné z nest-kraje.js)
        let cameFrom = ''; // 'krajina' = na místo se přiletělo z krajiny, Zpět vede tam
        let owlProfileTimer = null; // odložené otevření profilu sovy v lese (dvojité klepnutí profil neotevře)
        const OWL_DOUBLE_TAP = 320;
        const OWL_LATE_TAP = 640; // klepnutí po delší době už není dvojité: profil, který pomalý telefon ještě nestihl otevřít, neruší
        let forestMove = ''; // sova, které hráč právě vybírá novou větev (Přestěhovat); jinak ''
        let busy = false; // běží líhnutí
        let devCrack = 0; // vývojářský náhled prasklin na vejci (0–3, jen na obrazovce)
        let pendingEvents = [];
        let justDone = ''; // potřeba, která se právě splnila (fajfka se odškrtne s animací)
        // Vybraná záložka inventáře (invTab) a tvor, pro kterého platí (invOf); prázdná = výchozí (nemoc → Léky, jinak první nesplněná potřeba)
        let invTab = '';
        let invOf = '';
        let dropIn = false; // vejce právě přišlo do hnízda (spadne do mechu)
        const levels = {}; // naposledy ukázané hladiny ukazatelů potřeb, tvor|potřeba (klesají a stoupají od nich, nest-ukazatele-ui.js)
        const now = () => (deps.now ? deps.now() : Date.now());
        // Proměna do další fáze, která právě běží (oddíl 26): { skip }; nové vykreslení ji dokončí
        let morph = null;
        const stopMorph = () => { if (morph) { const m = morph; morph = null; m.skip(); } };
        const today = () => deps.getDayKey();
        Zima.napoj(today);
        // Obrazovka hnízda, nebo Vánočního krmítka: s kým se právě pečuje (Nest.care … place)
        const here = () => (isHome(view) ? view : 'nest');
        const hereId = (state) => Nest.homeId(state, here());
        // Vánoční ozdoby (sníh, světýlka): 1. 12.–6. 1. podle pražského dne, ve vývojářském režimu i na zkoušku
        const christmas = () => devXmas || Nest.isChristmas(today());
        const calm = () => (deps.reducedMotion ? deps.reducedMotion() : false);
        // Krátké hlášky Hnízda. Když čeká nebo je otevřené okno Objev (openFound), počkají, až ho hráč zavře, ať ho nic nepřebije
        let foundWait = null; // { queue: [hlášky] }
        const toast = (text) => { if (foundWait) foundWait.queue.push(text); else deps.showToast(text); };
        // Bublina Mudrlanta ve scéně (fakt, vše hotovo, tip) počká na zavřené okno a proměnu tvora; bublinka u karty (nest-bublina-ui.js)
        const bublina = BublinaUi.create({ calm, here, root: () => root(), hold: () => busy || Boolean(foundWait) || praniDne.holds() || Boolean(typeof document !== 'undefined' && document.getElementById('dialog-overlay')) });
        const load = () => Nest.parse(deps.readJson(Nest.KEY));
        // Obrázky oken Hnízda se chvíli po spuštění stáhnou předem (nest-predem.js, oddíl 52)
        if (Predem) Predem.start({
            Nest, load, tod: () => timeOfDay(pragueHour()), day: today,
            art: {
                places: (state) => shownPlaces(state),
                front: (place, tod) => (place === 'krmitko' ? [krmitkoFront(tod)] : Nest.domovArtReady(place) ? [DomovyUi.frontSrc(place, tod)] : []),
                mess: (place, sp) => NeporadekUi.messArt(Nest, ART, place, sp),
                trip: (tod) => [`${ART}/hnizdo-strom-${tod}.webp`, panoBg(tod), Nest.sceneArt('nest', tod)],
                forest: (tod) => { const state = load(); return [lesBg(tod), lesExt(tod), ...kad.files(Nest.forest(state, 'les').map(id => Nest.lookOf(state.c[id])))]; },
                // Podklady a písma jen těch stylů karet, které hráč v albu má
                cards: (state) => (Card ? [...new Set(['tvorove', 'sbirka'].flatMap(tab => Album.orderedCards(state, tab)).map(x => x.style))].flatMap(Card.styleFiles) : []),
                owl: owlIcons,
                // Karty, které se hráči odhalí příště (i po dnešním usazení): tvor, podklad, písma a rub, i na mobilních datech
                reveal: () => sbirka.revealFiles()
            },
            // a jejich líc se nakreslí v klidu, ať odhalení nemusí nic načítat (nest-odhaleni-predem.js, oddíl 118)
            reveal: () => sbirka.revealAhead(2),
            // Malé karty alba se nakreslí v klidu (v Hnízdě, nebo v hlavní nabídce), ať se album otevře s hotovými kartami
            cards: (limit) => sbirka.cardsAhead(limit),
            idle: () => !busy && !document.getElementById('dialog-overlay') && Boolean(document.querySelector('#app-content > [data-tab-root], [data-nest-screen]'))
        });
        const save = (state) => { deps.writeJson(Nest.KEY, state); if (deps.changed) deps.changed(); };
        // Zvuk podle jména z nest-hlasy.js (nebo tón ze sound.js); tone = tón, než je soubor stažený
        const hlasy = Hlasy.create({ sound: () => deps.sound, feathered: Nest.isFeathered });
        const sound = (name, tone) => hlasy.play(name, tone);
        // Podoba tvora pro jeho hlas; vejce se neprozradí ('')
        const lookHere = () => { const state = load(); const c = state.c[hereId(state)]; return c && c.hatched ? Nest.lookOf(c) : ''; };
        // Stav k dnešku: nemoci, dospělost, odlet; události se ukážou v okně (nejdřív ty nejdůležitější)
        // Hráčova témata a hraní (app.js deps.profile) pro schopnosti tvorů vylíhnutých dřív a obor bez kapek (oddíl 23)
        let profiled = false;
        const withProfile = (state) => {
            if (profiled || !deps.profile) return state;
            profiled = true;
            try { return Nest.setProfile(state, deps.profile()); } catch (error) { return state; }
        };
        const current = () => {
            const loaded = load();
            // S účtem se první usazení dne odloží, dokud se stav nesloučí s účtem (nest-usazeni.js): zatím se kreslí, co je v zařízení
            if (!Nest.started(loaded) || (deps.settleWait && deps.settleWait())) return loaded;
            // Následky ze dnů v budoucnosti (zařízení mělo špatné datum) se vrátí, když je skutečný den jistý (nest-usazeni.js undoFuture)
            const mended = deps.undoFuture ? deps.undoFuture(loaded) : loaded;
            const state = withProfile(mended);
            const result = Nest.settle(state, today(), now());
            if (mended !== loaded || JSON.stringify(result.state) !== JSON.stringify(state)) save(result.state);
            if (result.events.length) pendingEvents.push(...result.events);
            return result.state;
        };
        const root = () => deps.appContent.firstElementChild;
        let stageRo = null;
        const watchStage = (scope) => {
            const stage = typeof ResizeObserver === 'function' && scope && scope.querySelector('[data-nest-stage]');
            if (!stage) return;
            if (!stageRo) stageRo = new ResizeObserver(() => { if (isHome(view) && root()) { fitScene(root()); fitScene(root(), '[data-nest-decor], [data-nest-layer]'); } });
            stageRo.disconnect();
            stageRo.observe(stage);
        };
        // Vánoční ozdoby běží podle společných hodin dokumentu (startTime 0, pak už jen zpoždění žárovky): kopie obrazovky v přechodu
        // do lesa či do krmítka má světýlka přesně tam, kde byly, takže na začátku přechodu nic neposkočí. Kopie přechodu
        // do lesa se srovnají, jakmile se jeho vrstva objeví v dokumentu (přechod samotný se tím nemění).
        const DECOR_ANIM = '[data-nest-decor] .hn-bulb';
        const syncDecor = (scope) => {
            if (!scope || !scope.querySelectorAll) return;
            scope.querySelectorAll(DECOR_ANIM).forEach(el => {
                if (el.getAnimations) el.getAnimations().forEach(anim => { try { anim.startTime = 0; } catch (e) { /* bez Web Animations */ } });
            });
        };
        if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined' && document.body) {
            new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
                if (node.classList && (node.classList.contains('hn-trip') || node.classList.contains('hn-switch'))) syncDecor(node);
            }))).observe(document.body, { childList: true });
        }

        // ----- Řádek na záložce Dnes -----
        // { art, title, text, cta, hot, label } nebo null (hráč ještě nemá hnízdo a nabídka nečeká). Pro Čistý den (cisty-den.js) navíc
        // care = { done, total } (péče dne) a clean = tvorové dnes nic nepotřebují (péče hotová, bez nemoci, žádné vejce se nelíhne;
        // bez tvora, s hlídáním babičkou sovou a s dospělým tvorem splněno)
        const home = () => {
            const row = homeRow();
            return row ? { ...row, clean: row.clean !== undefined ? row.clean : Boolean(row.done) } : row;
        };
        const homeRow = () => {
            try {
                const state = current();
                // Právě přihlášený účet: nejdřív se zjistí, jestli Hnízdo už má (nest-ucty.js), teprve pak nabídka prvního vejce
                const unsure = deps.unsure && deps.unsure();
                if (unsure) return { art: (cls) => img(`${ART}/ikona-hnizdo.webp`, `${cls} object-contain`), title: 'Hnízdo', text: unsure.row, cta: 'Otevřít', clean: false };
                const view = Nest.homeView(state, today(), deps.played && deps.played());
                if (!view) return null;
                if (view.kind === 'offer') return { art: (cls) => img(`${ART}/mudrlant-vejce.webp`, `${cls} object-contain`), title: 'Mudrlant něco našel', text: 'Vejce v lese. Postaráš se o něj?', cta: 'Ukázat', hot: true, offer: true, clean: true };
                // Oddíl 25: tvorové i v dalších hnízdech (lípa, skála): všichni na jednom řádku, společný seznam péče
                if (view.others && view.others.length) return multiRow(view, state);
                const k = view.krmitko;
                // Tvor ve Vánočním krmítku: co dnes potřebuje (seznam péče hnízda a krmítka se sčítá)
                const leftOf = (x) => (x ? x.list.total - x.list.done : 0);
                if (view.kind === 'empty' && k) {
                    if (view.sit) return { art: (cls) => thumb(k.c, cls, 'zavrene'), title: `Krmítko · ${k.name}`, text: `Hlídá babička sova do ${shortDate(view.sit.to)}`, cta: 'Otevřít', place: 'krmitko', clean: true };
                    if (k.hatchReady) return { art: (cls) => thumb(k.c, cls), title: 'Vánoční krmítko', text: 'Vejce se líhne!', cta: 'Otevřít', hot: true, place: 'krmitko' };
                    const kLeft = leftOf(k);
                    return { art: (cls) => thumb(k.c, cls, k.mood.expr || 'base'), title: `Krmítko · ${k.name}`, text: `${kLeft ? `Co dnes potřebuje ${k.list.done}/${k.list.total}` : k.adult ? 'Nic nepotřebuje' : 'Na dnes hotovo'} · Hnízdo je prázdné`, cta: kLeft ? 'Pečovat' : 'Otevřít', done: !kLeft && !k.sick.length, hot: Boolean(kLeft) && k.sick.length > 0, place: 'krmitko', care: { done: k.list.done, total: k.list.total } };
                }
                if (view.kind === 'empty') return { art: (cls) => img(`${ART}/ikona-hnizdo.webp`, `${cls} object-contain`), title: 'Hnízdo', text: 'Hnízdo je prázdné · Vložit vejce', cta: 'Vložit', empty: true, clean: true };
                const v = view.view;
                const c = v.c;
                if (k) {
                    // Hnízdo i Vánoční krmítko: oba obrázky (krmítko menší v rohu), jeden společný seznam péče
                    const art = (cls) => `<span class="relative inline-block ${cls}">${thumb(c, 'absolute inset-0 h-full w-full', view.sit ? 'zavrene' : 'base')}<span class="absolute -bottom-1 -right-1.5 h-[62%] w-[62%]">${thumb(k.c, 'absolute inset-0 h-full w-full', view.sit ? 'zavrene' : 'base')}</span></span>`;
                    const title = `Hnízdo · ${v.name} a ${k.name}`;
                    if (view.sit) return { art, title, text: `Hlídá babička sova do ${shortDate(view.sit.to)}`, cta: 'Otevřít', clean: true };
                    if (v.hatchReady || k.hatchReady) return { art, title, text: 'Vejce se líhne!', cta: 'Otevřít', hot: true, place: v.hatchReady ? 'nest' : 'krmitko' };
                    const nLeft = leftOf(v);
                    const kLeft = leftOf(k);
                    const total = v.list.total + k.list.total;
                    const done = v.list.done + k.list.done;
                    const sick = v.sick.length > 0 || k.sick.length > 0;
                    const where = nLeft && kLeft ? 'hnízdo i krmítko' : kLeft ? `krmítko: ${k.mood.text.toLowerCase()}` : nLeft ? v.mood.text : 'hnízdo i krmítko';
                    const status = nLeft + kLeft ? `Co dnes potřebuje ${done}/${total}` : total ? 'Na dnes hotovo' : 'Nic nepotřebují';
                    return { art, title, text: `${status} · ${where}`, cta: nLeft + kLeft ? 'Pečovat' : 'Otevřít', done: !(nLeft + kLeft) && !sick, hot: Boolean(nLeft + kLeft) && sick, place: !nLeft && kLeft ? 'krmitko' : 'nest', care: { done, total } };
                }
                if (view.sit) return { art: (cls) => thumb(c, cls, 'zavrene'), title: `Hnízdo · ${v.name}`, text: `Hlídá babička sova do ${shortDate(view.sit.to)}`, cta: 'Otevřít', clean: true };
                if (v.adult) return { art: (cls) => thumb(c, cls), title: `Hnízdo · ${v.name}`, text: `${adultWord(c)} · nic nepotřebuje`, cta: 'Otevřít', done: true };
                if (v.hatchReady) return { art: (cls) => thumb(c, cls), title: 'Hnízdo', text: 'Vejce se líhne!', cta: 'Otevřít', hot: true };
                const left = v.list.total - v.list.done;
                const status = left ? `Co dnes potřebuje ${v.list.done}/${v.list.total}` : 'Na dnes hotovo';
                return { art: (cls) => thumb(c, cls, v.mood.expr || 'base'), title: `Hnízdo · ${v.name}`, text: `${status} · ${v.mood.text}`, cta: left ? 'Pečovat' : 'Otevřít', done: !left && !v.sick.length, hot: Boolean(left) && v.sick.length > 0, care: { done: v.list.done, total: v.list.total } };
            } catch (error) { return null; }
        };

        // Řádek na Dnes s více hnízdy (oddíl 25): obrázek prvního tvora a v rozích malí ostatní, jména všech a jeden společný seznam
        // „Co dnes potřebuje X/Y“. Místo se k péči nepíše: vypadalo by, že všichni bydlí tam a že péče patří jen jemu; vede tam, kde čeká líhnutí, proměna do další fáze
        // (tvor v domově nebo v lípě povyrostl: proměna a okno dospělosti se ukážou u něj, ne v prázdném dubu), péče, nebo prázdné hnízdo
        const MINI = ['-bottom-1 -right-1.5 h-[55%] w-[55%]', '-bottom-1 -left-1.5 h-[50%] w-[50%]', '-right-1.5 -top-1 h-[46%] w-[46%]'];
        const multiRow = (view, state) => {
            const list = view.homes.filter(h => h.view);
            const sitExpr = view.sit ? 'zavrene' : '';
            const art = (cls) => `<span data-row-multi class="relative inline-block ${cls}">${thumb(list[0].view.c, 'absolute inset-0 h-full w-full', sitExpr || list[0].view.mood.expr || 'base')}${list.slice(1, 4).map((h, i) => `<span class="absolute ${MINI[i]}">${thumb(h.view.c, 'absolute inset-0 h-full w-full', sitExpr || 'base')}</span>`).join('')}</span>`;
            const names = list.map(h => (h.view.c.hatched ? h.view.name : 'vejce'));
            // S mnoha tvory (domovy, oddíl 72) by se banner na Dnes přeplnil: dvě jména, pak „a 3 další“; místa nejvýš tři, pak „a 7 dalších“
            const more = (n) => `${n} ${n <= 4 ? 'další' : 'dalších'}`;
            const named = names.length > 2 ? `${names[0]} a ${more(names.length - 1)}` : names.join(' a ');
            const title = `Hnízda · ${named.charAt(0).toUpperCase()}${named.slice(1)}`;
            const placesText = (places) => (places.length > 3 ? `${places.slice(0, 2).join(', ')} a ${more(places.length - 2)}` : places.join(', '));
            if (view.sit) return { art, title, text: `Hlídá babička sova do ${shortDate(view.sit.to)}`, cta: 'Otevřít', place: list[0].place, clean: true };
            const ready = list.find(h => h.view.hatchReady);
            if (ready) return { art, title, text: 'Vejce se líhne!', cta: 'Otevřít', hot: true, place: ready.place };
            const total = list.reduce((n, h) => n + h.view.list.total, 0);
            const done = list.reduce((n, h) => n + h.view.list.done, 0);
            const left = list.filter(h => h.view.list.done < h.view.list.total);
            const grown = Promena && !view.sit ? list.find(h => h.id && Nest.growStep(state, h.id)) : null;
            const sick = list.some(h => h.view.sick.length > 0);
            const short = (p) => Nest.SITE_INFO[p].short.toLowerCase();
            const status = left.length ? `Co dnes potřebuje ${done}/${total}` : total ? 'Na dnes hotovo' : 'Nic nepotřebují';
            const where = !left.length && view.empty.length ? `prázdné hnízdo: ${placesText(view.empty.map(short))}` : '';
            return {
                art, title, text: where ? `${status} · ${where}` : status, cta: left.length ? 'Pečovat' : view.empty.length ? 'Vložit' : 'Otevřít',
                done: !left.length && !sick, hot: left.length > 0 && sick, care: { done, total }, place: grown ? grown.place : left.length ? left[0].place : view.empty.length ? view.empty[0] : list[0].place
            };
        };

        // ----- Společné kousky -----
        // Návrat do Hnízda z Tržnice a Sovího lesa (vedle peříček v záhlaví)
        // Tlačítka přímo na obrázku scény (Soví les v hnízdě, Hnízdo v Sovím lese): stejný vzhled i místo vlevo dole
        // Dřevěné cedulky (.hn-plaque); Víc vpravo dole
        const SCENE_BTN = 'hn-plaque absolute bottom-2 left-2 z-10 flex min-h-[2.75rem] items-center gap-1 rounded-xl pl-1 pr-2.5 text-[12.5px] font-black';
        const SCENE_MORE = 'hn-plaque flex min-h-[2.75rem] items-center gap-1 rounded-xl px-2.5 text-[12.5px] font-black';
        // Vpravo dole: Víc (zásoba jako přehled, sklad vajec, hlídání…); věci se používají ze záložek pod scénou (invHtml)
        // (s tvorem či vejcem ve scéně i Foťák: fotka na sdílení, oddíl 22)
        const sceneMore = (photo = false) => `<div class="absolute bottom-2 right-2 z-10 flex items-end gap-1.5">
                ${photo ? `<button type="button" data-action="nest-photo" aria-label="Foťák: fotka na sdílení" class="hn-plaque flex min-h-[2.75rem] min-w-[2.75rem] items-center justify-center rounded-xl px-1.5">${img(`${ART}/ikona-fotak.webp`, 'h-8 w-8 object-contain')}</button>` : ''}
                <button type="button" data-action="nest-menu" aria-label="Další možnosti: zásoba, sklad vajec, hlídání" class="${SCENE_MORE}"><i data-lucide="ellipsis" class="h-4 w-4"></i>Víc</button>
            </div>`;
        // Z dubu vede cesta přímo do Sovího lesa (stojí v něm), z ostatních hnízd do krajiny z dálky, kde si hráč vybere místo
        // Přepravka se skladem vajec nad tlačítkem ven (nest-sklad-ui.js)
        const sklad = SkladUi.create({ deps, Nest, ART, img, plural, load: () => current() });
        const wayOut = (place) => (place === 'nest' || !krajina.open(load())
            ? `<button type="button" data-action="nest-forest" class="${SCENE_BTN}"><i data-lucide="trees" class="ml-1.5 h-4 w-4"></i>Soví les</button>`
            : `<button type="button" data-action="nest-land-open" aria-label="Do krajiny: všechna místa z dálky" class="${SCENE_BTN}"><i data-lucide="mountain" class="ml-1.5 h-4 w-4"></i>Do krajiny</button>`);
        const outBtn = (place) => sklad.button() + wayOut(place);
        const homeChip = () => `<button type="button" data-action="nest-home" aria-label="Zpět do Hnízda" class="${CHIP} !pl-1.5">${img(`${ART}/ikona-hnizdo.webp`, 'h-7 w-7 -my-1 object-contain')}<span>Hnízdo</span></button>`;
        // Burza (oddíl 34) v záhlaví Hnízda (vedle Tržnice) i Tržnice (vedle peříček): jen se zapnutými výměnami, stejně jako řádek ve Víc;
        // jen obrázek košíku s cenovkou bez nápisu (přání hráče 11. 12. 2026), stejně jako Tržnice vedle, název nese aria-label a title
        const burzaChip = () => (tradeApi() ? `<button type="button" data-action="nest-burza" data-nest-burza-chip aria-label="Burza: nabídky, dražby, výměny a dárky" title="Burza" class="${CHIP} !px-1.5">${img(BurzaUi.IMG.buy, 'h-8 w-8 object-contain')}</button>` : '');
        const featherChip = (state, action = 'nest-market') => `<button type="button" data-action="${action}" data-nest-feathers aria-label="Peříčka: ${Nest.balance(state).feathers}. Otevřít Tržnici" class="${CHIP}">${feather('h-6 w-6 -my-1')}<span class="tabular-nums">${Nest.balance(state).feathers}</span></button>`;
        const progressBar = (pct, cls = 'hn-fill-honey') => `<span class="hn-track block h-1.5 min-w-0 flex-1 overflow-hidden rounded-full" aria-hidden="true"><span class="block h-full w-0 rounded-full ${cls}" data-progress="${Math.max(0, Math.min(100, pct))}"></span></span>`;
        const fills = (scope) => {
            const list = scope.querySelectorAll('[data-fill]');
            list.forEach(el => { el.style.setProperty('--p', Number(el.dataset.fill) / 100); el.style.setProperty('--p0', Number(el.dataset.fillFrom) / 100); });
            if (list.length) ukazatele.keep();
        };
        // Proměna do další fáze (oddíl 26): stará podoba ve scéně, pak světlo a jiskry, pak nová podoba s hláškou. Hned se zapíše, že
        // ji hráč viděl (Nest.markGrown), ať se nezopakuje; okno dospělosti a odhalení karty počkají, až proměna skončí (nebo ji hráč
        // přeskočí klepnutím).
        const startMorph = (wrap) => {
            const spot = wrap && wrap.querySelector('.hn-morph-pre[data-owl-id]');
            if (!spot || !Promena) return;
            const state = load();
            const id = spot.dataset.owlId;
            const step = Nest.growStep(state, id);
            if (!step) { spot.classList.remove('hn-morph-pre'); return; }
            const marked = Nest.markGrown(state, id);
            if (marked.ok) save(marked.state);
            const c = state.c[id];
            busy = true;
            morph = Promena.run(spot, wrap.querySelector('[data-nest-stage]'), {
                c, steps: step.steps, scales: Nest.SCALES, scale: Nest.scaleOf(c), calm: calm(), sound: () => sound('hnizdo-rust'),
                done: () => {
                    morph = null;
                    busy = false;
                    if (!view || !isHome(view)) return;
                    showEvents();
                    if (!(typeof document !== 'undefined' && document.getElementById('dialog-overlay'))) revealCards();
                }
            });
        };
        // Co je na otevřené obrazovce Hnízda nakreslené (den a uložený stav). Obnoví se sama po synchronizaci s účtem (refresh, jen když se
        // něco změnilo) a v novém dni (newDay). Do rozdělané věci (okno, proměna, přechod, tažení, stěhování v lese) nezasáhne, počká.
        let drawn = { day: '', state: '' };
        let refreshTimer = 0;
        const occupied = () => busy || Boolean(morph) || Boolean(forestMove) || Boolean(document.querySelector('#dialog-overlay, #settings-overlay, body > [aria-modal="true"], .hn-trip, .hn-switch, .hn-page-old, .hn-drag, .hn-perch-ghost'));
        const refresh = () => {
            clearTimeout(refreshTimer);
            if (!view || !root() || !root().dataset.nestScreen) return;
            if (occupied()) { refreshTimer = setTimeout(refresh, 700); return; }
            current();
            if (drawn.day === today() && drawn.state === JSON.stringify(load()) && !pendingEvents.length) return;
            render();
        };
        const newDay = () => { if (drawn.day && drawn.day !== today()) refresh(); };
        // V zařízení je Hnízdo jiného účtu (nest-ucty.js): nic z předchozího nezůstane, otevřené Hnízdo se překreslí, nezaložené se zavře
        const accountChanged = () => {
            pendingEvents = [];
            profiled = false;
            forestPick = '';
            forestMove = '';
            Object.keys(levels).forEach(key => { delete levels[key]; });
            if (!view || !root() || !root().dataset.nestScreen) return;
            if (!Nest.started(load())) { leave(); return; }
            view = 'nest';
            kraj = 'les';
            lastHome = 'nest';
            current();
            render();
        };
        const paint = (html, name) => {
            preDrop();
            stopMorph();
            finishPage();
            stopLife();
            deps.setScreen('nest');
            if (deps.closePlaceInfo) deps.closePlaceInfo();
            const before = root();
            const same = before && before.dataset && before.dataset.nestScreen;
            deps.appContent.innerHTML = html;
            const wrap = root();
            // Překreslení téže obrazovky (po péči, nákupu) bez prolnutí celé obrazovky, ať běží jen animace sovy a efektů
            if (same && wrap.dataset.nestScreen === same) wrap.classList.remove('fade-in');
            drawn = { day: today(), state: JSON.stringify(load()) };
            wrap.querySelectorAll('[data-progress]').forEach(bar => { bar.style.width = `${bar.dataset.progress}%`; });
            wrap.querySelectorAll('[data-scale]').forEach(el => { el.style.setProperty('--hn-scale', el.dataset.scale); });
            // Ukazatele potřeb klesnou nebo se doplní od naposledy ukázané hladiny (nest-ukazatele-ui.js, src/input.css .hn-tank)
            fills(wrap);
            deps.renderIcons(deps.appContent);
            tint(deps.appContent);
            placeScene(deps.appContent);
            syncDecor(deps.appContent);
            // Přejetí prstem mezi hnízdy (oddíl 25), jen když je kam (scéna pak má touch-action: pan-y, src/input.css)
            if (isHome(name)) { const stage = wrap.querySelector('[data-nest-stage]'); if (stage && shownPlaces(load()).length > 1) stage.dataset.nestSwipe = '1'; }
            deps.appContent.scrollTo(0, 0);
            deps.updateControlsUI();
            if (name === 'forest') { fitForest(); forestLife(); }
            if (name === 'krajina') krajina.paint();
            if (name === 'forest' || name === 'krajina' || (isHome(name) && name !== 'nest')) setTimeout(krajina.warm, 900);
            if (name === 'nest') krajina.forget();
            if (isHome(name)) nestLife();
            hlasy.scene(wrap);
            // Naučená věta v bublině (oddíl 22): občas při příchodu na obrazovku, ne po každém překreslení; ze začátku místo ní
            // bublina „Podrž na mně prst.“ (nest-talent-ui.js, nejvýš 3 dny a jen do prvního mazlení podržením). V den průvodce
            // Hnízdem (oddíl 42) ani jedno: průvodce je nahradí.
            // Okno Novinka: Burza (nest-ohlaseni-ui.js) jednou za život, ne v téže návštěvě jako průvodce (ten se rozhoduje první)
            if (isHome(name) && !(same && wrap.dataset.nestScreen === same)) {
                const guide = pruvodce.maybeStart(name);
                prani.maybeStart(name, ohlaseni.maybeStart(name));
                // Okno převzetí nového realistického vejce (nest-realvejce-ui.js), až po průvodci a novince
                realvejce.maybeStart(name);
                if (!guide && !maybePetTip()) maybeSay();
            }
            // Vejce právě vložené do hnízda na téže obrazovce: okno převzetí přijde hned, karta vejce až po něm
            else if (isHome(name)) realvejce.maybeStart(name, true);
            if ((name === 'forest' && kraj === 'les') || name === 'nest') setTimeout(preloadTrip, 400);
            // Přední okraj hnízda (front) je výřez z pozadí: musí mít stejný rámeček jako pozadí (object-cover 50 % 60 %), jinak ve scéně
            // vznikne pod tvorem čára ze zmáčknutého výřezu (dřív u dubu, 20. 12. 2026). Velikost plochy se mění i bez změny okna
            // (hlavička aplikace doroste po načtení profilu), proto ji hlídá ResizeObserver (watchStage)
            if (name !== 'forest') { fitScene(wrap); watchStage(wrap); }
            if (name === 'nest') setTimeout(warmForestExt, 450);
            // Vánoční ozdoby i živé prostředí (listy, paprsky, prach…) sedí na obrázku pozadí: listy jsou výřezy z pozadí a na nesrovnané
            // vrstvě by ukázaly zmáčknutý kus obrázku (světlá skvrna kolem listu); přední okraj hnízda (front) zůstává, jak byl
            fitScene(wrap, '[data-nest-decor], [data-nest-layer], .hn-amb[data-nest-scene]');
            Voda.attach(wrap, calm());
            Snih.attach(wrap, calm());
            if (isHome(name)) setTimeout(preloadSwitch, 500);
            // Rozběhnutá animace zážitku překreslení přečká, na jiné obrazovce skončí. Obrázky k ní se stáhnou předem
            zazitek.keep(isHome(name) ? name : '');
            if (isHome(name)) setTimeout(() => { const s = load(); const c = s.c[hereId(s)]; if (c) zazitek.prepare(c); }, 600);
            // Kopie ostatních míst pro plynulý posun mezi hnízdy (Předem připravená místa)
            if (isHome(name) && !calm()) preSchedule();
            if (isHome(name) && Predem) Predem.cardsSoon();
            // Proměna tvora běží dřív než okno dospělosti a odhalení karty (busy je odloží, startMorph je pak ukáže)
            startMorph(wrap);
            showEvents();
            // Přání dne: bublina tvora ve scéně (nest-prani-dne-ui.js), první, ať Mudrlant případně počká na poděkování
            if (isHome(name)) praniDne.afterPaint(!(same && wrap.dataset.nestScreen === same));
            if (isHome(name)) bublina.redraw();
            vychova.afterPaint(name);
            // Oddíl 37: host v hnízdě (sám odletí), nový pár v lese, novinka o vejci od páru či adopci
            par.afterPaint(name);
            // Oddíl 24: nová karta (dospělost, milník, vejce) se odhalí, když není otevřené jiné okno. Při první návštěvě má přednost
            // průvodce Hnízdem (karta prvního vejce by ho zakryla), karta přijde po první péči nebo při dalším příchodu
            if (!pruvodce.pending() && !(typeof document !== 'undefined' && document.getElementById('dialog-overlay'))) revealCards();
        };

        // ----- Hnízdo a Vánoční krmítko (stejná obrazovka, place = 'nest' | 'krmitko') -----
        // Cedulka vpravo nahoře na scéně: z Hnízda do Vánočního krmítka (když ho hráč má) a zpátky. Obrázek toho, kdo tam bydlí,
        // a zlatá tečka, když tam dnes něco čeká (seznam péče, líhnutí).
        // Všechny cedulky míst stejně velké (čtverec 2,75 rem): obrázek tvora, nebo místa, zlatá tečka v rohu, popisek v aria-label
        const SWITCH_BTN = 'hn-plaque hn-place-btn pointer-events-auto relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl p-1';
        // Oddíl 25: s dalšími hnízdy jsou vpravo nahoře pod sebou cedulky všech ostatních míst (pořadí dub → lípa → skála → krmítko,
        // stejné jako tečky pod scénou) s obrázkem tvora či místa a zlatou tečkou, když tam dnes něco čeká; posun obrazovky jde směrem
        // podle pořadí míst. Mezi místy jde i přejet prstem (swipe, viz Přejetí prstem mezi hnízdy). Pod scénou je tečkový ukazatel, kde hráč je (placeDots).
        // Speciální domovy (oddíl 72) jsou místa jako hnízda, ukážou se, jakmile je hráč získá (Nest.domovShown), Tajemné hnízdo jen
        // s vejcem či mládětem (nikdy prázdné)
        const shownPlaces = (state) => Nest.HOMES.filter(place => (place === 'krmitko' ? Nest.krmitkoShown(state) : Nest.isDomov(place) || Nest.isTajne(place) ? Nest.domovShown(state, place) : Nest.siteBuilt(state, place)));
        const placeLabel = (state, place) => (place === 'nest' ? (Nest.builtNests(state).length > 1 ? 'Dub' : 'Hnízdo') : Nest.SITE_INFO[place].short);
        const placeThumb = (place, cls) => `<span class="hn-place-thumb relative ${cls} shrink-0 overflow-hidden rounded-lg">${img(Nest.sceneArt(place, timeOfDay(pragueHour())), 'absolute inset-0 h-full w-full object-cover object-[50%_60%]')}</span>`;
        // Po pravé straně: cedulky dalších míst, pod nimi neotevřené balíčky karet (oddíl 32: s počtem, klepnutí otevře nejstarší) a Všechna místa
        const switchPlaque = (state, place) => {
            const places = shownPlaces(state);
            const packs = Pack ? Nest.pendingPacks(state) : [];
            if (places.length < 2 && !packs.length) return '';
            // S mnoha místy (domovy, oddíl 72) tolik cedulek, kolik se do pravé strany scény vejde (DomovyUi.fitPlaques po rozvržení): kde
            // dnes něco čeká, pak podle pořadí. Když se nevejdou všechny, poslední cedulka úplně dole otevře Všechna místa
            const others = places.length < 2 ? [] : places.filter(p => p !== place);
            const picked = DomovyUi.pickPlaques(places, place, (p) => placeDue(state, p));
            const more = picked.more ? `<button type="button" data-action="nest-places" data-places-more="${picked.more}" aria-label="${esc(DomovyUi.moreLabel(picked.more, others.some(p => !picked.show.includes(p) && placeDue(state, p))))}" title="Všechna místa" class="${SWITCH_BTN}"><i data-lucide="layout-grid" class="h-6 w-6"></i><span aria-hidden="true" data-places-count class="absolute -bottom-1 -right-1 rounded-full bg-amber-500 px-1 text-[0.65rem] font-black leading-4 text-white">+${picked.more}</span></button>` : '';
            // Cedulka balíčku: obal a název podle barvy prvního čekajícího (Vínový balíček…), u více balíčků jejich počet
            const first = packs.length ? Nest.packView(state, packs[0]) : null;
            const pack = packs.length ? `<button type="button" data-action="nest-pack" data-nest-packs="${packs.length}" aria-label="${esc(`${packs.length > 1 ? `Balíčky karet: ${packs.length}` : first.title}. Otevřít`)}" class="${SWITCH_BTN} hn-pack-btn">${Pack.packIcon(first.look || first.kind, 'h-9 w-[1.6rem]')}${packs.length > 1 ? `<span aria-hidden="true" class="absolute -bottom-1 -right-1 rounded-full bg-amber-500 px-1 text-[0.65rem] font-black leading-4 text-white">${packs.length}</span>` : '<span aria-hidden="true" class="hn-due absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full"></span>'}</button>` : '';
            return `<div data-place-switch class="pointer-events-none absolute right-2 top-2 z-10 flex flex-col items-end gap-1.5">${others.map(to => switchOne(state, to, !picked.show.includes(to))).join('')}${pack}${more}</div>`;
        };
        // Dnes tam něco čeká (seznam péče, líhnutí): zlatá tečka na cedulce
        const placeDue = (state, to) => {
            const id = Nest.homeId(state, to);
            const v = id ? Nest.creatureView(state, id, today()) : null;
            return Boolean(v) && !Nest.activeSit(state, today()) && (v.hatchReady || v.list.done < v.list.total);
        };
        const switchOne = (state, to, hide = false) => {
            const id = Nest.homeId(state, to);
            const v = id ? Nest.creatureView(state, id, today()) : null;
            const due = placeDue(state, to);
            const art = v ? thumb(v.c, 'h-9 w-9 shrink-0') : to === 'nest' ? img(`${ART}/ikona-hnizdo.webp`, 'h-9 w-9 shrink-0 object-contain')
                : Nest.isDomov(to) ? domovy.placeIcon(to, 'h-9 w-9', timeOfDay(pragueHour())) : placeThumb(to, 'h-9 w-9');
            const name = to === 'krmitko' ? 'Vánoční krmítko' : to === 'nest' ? (Nest.builtNests(state).length > 1 ? 'Hnízdo v dubu' : 'Zpět do Hnízda') : Nest.SITE_INFO[to].name;
            const label = `${name}${v ? `: ${Nest.isTajne(to) && !v.c.hatched ? Nest.eggName(v.c) : v.name || (v.c.hatched ? 'tvor' : 'vejce')}` : ''}${due ? ', dnes čeká na péči' : ''}`;
            return `<button type="button" data-action="nest-switch" data-to="${to}" aria-label="${esc(label)}" title="${esc(placeLabel(state, to))}" class="${SWITCH_BTN}${hide ? ' hidden' : ''}">${art}${due ? '<span aria-hidden="true" data-switch-due class="hn-due absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full"></span>' : ''}</button>`;
        };
        // Tečky pod scénou: která místa hráč má a kde je (jen obrázek, pořadí jako posun)
        const placeDots = (state, place, raised = false) => {
            const places = shownPlaces(state);
            if (places.length < 2 || (Nest.builtNests(state).length < 2 && places.length < 3)) return '';
            // S víc místy, než se vejde teček (domovy, oddíl 72), místo teček pořadí místa
            if (places.length > 7) return `<span data-place-dots data-place-count aria-hidden="true" class="hn-dots pointer-events-none absolute ${raised ? 'bottom-[3.6rem]' : 'bottom-3.5'} left-1/2 z-10 -translate-x-1/2 rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums text-white">${places.indexOf(place) + 1}/${places.length}</span>`;
            return `<span data-place-dots aria-hidden="true" class="hn-dots pointer-events-none absolute ${raised ? 'bottom-[3.6rem]' : 'bottom-3.5'} left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full px-2 py-1">${places.map(p => `<span class="hn-dot${p === place ? ' hn-dot-on' : ''} block rounded-full"></span>`).join('')}</span>`;
        };
        // Cedulka Stavba (oddíl 25) v hnízdě v dubu pod cedulkou míst: kolik je hotovo a zlatá tečka, když jde postavit další krok
        // (dole uprostřed mezi Sovím lesem a Víc: v rozích nahoře visí ozdoby a cedulka míst)
        // Mládě, které na strom nepatří, má na stejném místě cedulku Domov (oddíl 164); hnízdo na stromě je v okně jako další záložka
        const buildPlaque = (state, place) => {
            const home = domovStavba.plaque(state, place);
            if (home) return home;
            if (place !== 'nest' || !Nest.building(state)) return '';
            const b = Nest.buildInfo(state, today());
            return `<button type="button" data-action="nest-build" aria-label="${esc(`Stavba hnízda ${b.info.where}: hotovo ${b.pct} %${b.can ? ', další krok jde postavit' : ''}`)}" class="hn-plaque absolute bottom-2 left-1/2 z-10 flex min-h-[2.75rem] -translate-x-1/2 items-center gap-1 rounded-xl pl-1 pr-2 text-[12.5px] font-black">${img(`${ART}/predmet-vetvicky.webp`, 'h-8 w-8 -my-1 shrink-0 object-contain')}<span class="tabular-nums">${b.pct} %</span>${b.can ? '<span aria-hidden="true" data-build-ready class="hn-due -ml-0.5 h-2 w-2 shrink-0 self-start rounded-full"></span>' : ''}</button>`;
        };
        const owlStage = (state, v, place = 'nest') => {
            const c = v.c;
            const tod = timeOfDay(pragueHour());
            const bg = img(Nest.sceneArt(place, tod), 'absolute inset-0 h-full w-full object-cover object-[50%_60%]') + ambientHtml(place, tod);
            const sit = Nest.activeSit(state, today());
            // Měkká záře kolem tvora, když hráč táhne lék nebo jinou věc (silnější, když je věc nad ním; cureDrag)
            const aim = !sit ? '<span data-cure-aim aria-hidden="true" class="hn-cure-aim pointer-events-none absolute"></span>' : '';
            let body;
            if (!c.hatched) {
                // Vejce: kolébá se a „dýchá“, občas se samo zavrtí či poskočí (čím blíž líhnutí, tím častěji: hn-egg-l0–l3), podle vzácnosti
                // odlesk přejíždějící po skořápce, třpyt a záře, u zlatavých a mramorovaných duhový lesk
                const level = v.hatchReady ? 3 : v.info.pct >= 80 ? 2 : v.info.pct >= 50 ? 1 : 0;
                const tier = Nest.EGG_SHAPES[c.eg.s] ? Nest.eggTier(c) : 'bezne';
                // Super vzácné vejce: duhová záře, víc jisker a duhový lesk; vzácné zlatavé, mramorované a pruhované jen duhový lesk
                // Realistické vejce (oddíl 82): přírodní (look.r) bez duhového lesku, velikost podle skutečného vejce (i nabarvené)
                const look = Nest.eggLook(c);
                const iris = tier === 'super' || (tier === 'vzacne' && !look.r && (c.eg.c === 'zlata' || /mramorovane|pruhovane/.test(c.eg.s)));
                const shiny = tier === 'vzacne' || tier === 'super';
                const egg = eggImg(look, 'absolute inset-0 h-full w-full');
                const egK = String(Math.round(0.6 * Nest.realSize(c) * (Nest.realOf(look) ? LihnutiUi.sizeOf(Nest.lookArt(look)) : 1) * 1000) / 1000);
                body = `
                    <button type="button" data-action="${v.hatchReady ? 'nest-hatch' : 'nest-pet'}" data-nest-creature="egg" data-tier="${tier}" aria-label="${v.hatchReady ? 'Vejce se líhne. Klepni a pomoz mu' : 'Vejce. Klepni a pohlaď ho'}" class="hn-spot hn-egg-l${level} hn-tier-${tier}${v.dropIn ? ' hn-drop-in' : ''} absolute left-1/2 -translate-x-1/2">
                        ${shiny ? `<span class="hn-egg-aura pointer-events-none absolute" aria-hidden="true"></span>${tier === 'super' ? '<span class="hn-egg-halo pointer-events-none absolute" aria-hidden="true"></span>' : ''}` : ''}
                        ${shadow(egK)}
                        <span class="hn-scale relative block h-full w-full" data-scale="${egK}">${aim}
                            <span class="hn-egg-wobble${v.hatchReady ? ' hn-egg-ready' : ''} relative block h-full w-full">
                                <span class="hn-egg-idle relative block h-full w-full">
                                    <span class="hn-shake relative block h-full w-full">
                                        ${cut(sceneMask(Nest.lookArt(look)), `${egg}<span class="hn-sheen absolute inset-0"></span>${iris ? '<span class="hn-iris absolute inset-0"></span>' : ''}`)}
                                        ${lihnuti.cracksHtml(look, devCrack)}
                                    </span>
                                </span>
                            </span>
                        </span>
                        ${shiny ? `<span class="pointer-events-none absolute inset-0" aria-hidden="true">${(tier === 'super' ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3, 4]).map(i => `<span class="hn-sparkle hn-sp${i} absolute">✦</span>`).join('')}</span>` : ''}
                    </button>`;
            } else {
                const expr = sit ? 'zavrene' : v.mood.expr || 'base';
                // Ve dne sova spí, když má na dnes hotovo
                const asleep = !sit && tod === 'den' && v.list.total && v.list.done === v.list.total && !v.sick.length;
                // Smutná či nemocná sova dýchá pomaleji a drží se svěšeně
                const low = ['sick', 'weak', 'sad'].includes(v.mood.id) && !sit;
                body = `
                    <button type="button" data-action="nest-pet" data-nest-creature="owl" data-owl-id="${esc(v.id)}" data-pers="${v.personality ? v.personality.id : ''}"${traitAttr(v)} aria-label="${esc(`${v.name}: ${v.mood.text}. Klepni a pohlaď ${fem(c, 'ji', 'ho')}, podrž a pomazli se`)}" class="hn-spot${low ? ' hn-low' : ''}${asleep || sit ? ' hn-asleep' : ''}${v.morph ? ' hn-morph-pre' : ''}${tod === 'noc' && v.skills && v.skills.sign && v.skills.sign.id === 'uplnek' ? ' hn-moonlit' : ''} absolute left-1/2 -translate-x-1/2">
                        ${shadow(v.scale)}
                        <span class="hn-scale relative block h-full w-full" data-scale="${v.scale}">${aim}
                            <span class="hn-act relative block h-full w-full">
                                <span class="hn-breathe relative block h-full w-full">
                                    <span class="hn-tilt relative block h-full w-full">
                                        <span class="hn-ruffle relative block h-full w-full">
                                            <span class="hn-pet relative block h-full w-full">
                                                ${liveOwlCut(Nest.lookOf(c), v.phase, `
                                                    ${img(Nest.owlArt(Nest.lookOf(c), v.phase), 'absolute inset-0 h-full w-full object-contain', '')}
                                                    ${(() => {
                                                        if (!Nest.moodArt) return '';
                                                        const lk = Nest.lookOf(c);
                                                        const mNow = Nest.moodArt(lk, v.phase, asleep ? 'zavrene' : expr);
                                                        const mHap = Nest.moodArt(lk, v.phase, 'stastne');
                                                        const mSlp = asleep || expr === 'zavrene' ? '' : Nest.moodArt(lk, v.phase, 'zavrene');
                                                        return `${mNow ? img(mNow, 'hn-mood-coat absolute inset-0 h-full w-full object-contain') : ''}${mHap ? img(mHap, 'hn-mood-happy absolute inset-0 h-full w-full object-contain opacity-0') : ''}${mSlp ? img(mSlp, 'hn-mood-doze absolute inset-0 h-full w-full object-contain opacity-0') : ''}`;
                                                    })()}
                                                    ${(() => {
                                                        if (!Nest.mouthArt || asleep || expr === 'smutne') return '';
                                                        const m = Nest.mouthArt(Nest.lookOf(c), v.phase);
                                                        return m ? img(m, 'hn-mouth absolute inset-0 h-full w-full object-contain opacity-0') : '';
                                                    })()}
                                                    ${asleep || expr !== 'base' ? img(Nest.owlArt(Nest.lookOf(c), v.phase, asleep ? 'zavrene' : expr), 'hn-expr absolute inset-0 h-full w-full object-contain') : ''}
                                                    ${asleep || expr === 'zavrene' ? '' : img(Nest.owlArt(Nest.lookOf(c), v.phase, 'zavrene'), 'hn-blink absolute inset-0 h-full w-full object-contain')}
                                                    ${img(Nest.owlArt(Nest.lookOf(c), v.phase, 'stastne'), 'hn-happy absolute inset-0 h-full w-full object-contain opacity-0')}
                                                    ${asleep || expr === 'zavrene' ? '' : img(Nest.owlArt(Nest.lookOf(c), v.phase, 'zavrene'), 'hn-doze absolute inset-0 h-full w-full object-contain opacity-0')}`)}
                                            </span>
                                        </span>
                                    </span>
                                </span>
                            </span>
                            ${v.morph ? Promena.oldHtml(c, v.morph.steps) : ''}
                            ${asleep ? '<span aria-hidden="true" data-nest-zzz class="hn-zzz-wrap pointer-events-none absolute"><span class="hn-zzz block font-black text-white/90">z z z</span></span>' : ''}
                        </span>
                    </button>`;
            }
            const tags = [];
            if (sit) tags.push(`<span class="flex items-center gap-1 rounded-full bg-slate-900/75 py-0.5 pl-0.5 pr-2 text-[11.5px] font-bold text-white">${img(`${ART}/pomocnik-babicka-sova.webp`, 'h-6 w-6 object-contain')}Hlídá babička sova do ${shortDate(sit.to)}</span>`);
            else if (v.sick.length) tags.push(`<span data-nest-sick class="rounded-full bg-rose-700/90 px-2 py-0.5 text-[11.5px] font-bold text-white">${esc(v.sick.map(ill => ill.name).join(', '))}</span>`);
            else if (v.warning) tags.push(`<span data-nest-warning class="rounded-full bg-amber-600/90 px-2 py-0.5 text-[11.5px] font-bold text-white">${esc(v.warning.text)}</span>`);
            else if (!c.hatched && Nest.isSuperEgg(c.eg)) tags.push(`<span data-nest-super-hint class="hn-super-tag rounded-full px-2 py-0.5 text-[11.5px] font-bold">✦ ${esc(v.hint || Nest.EGG_SHAPES[c.eg.s].hint)}</span>`);
            const sw = switchPlaque(state, place);
            const bp = buildPlaque(state, place);
            // Výzdoba za tvorem a nepořádek v pelíšku, když čeká úklid (oddíl 22)
            const mess = !sit && (v.extras || []).some(extra => extra.id === 'uklid' && !extra.today);
            const messLevel = mess ? Math.max(1, ...(v.extras || []).filter(extra => extra.id === 'uklid').map(extra => extra.mess || 1)) : 0;
            return `
                <div data-nest-stage data-light="${tod}" data-nest-place="${place}" class="relative min-h-[9rem] flex-1 overflow-hidden rounded-[1.4rem] bg-slate-800 shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-700/70">
                    ${bg}
                    ${decoLayer(state, place)}
                    ${mess ? neporadek.back(place, messLevel, c.sp) : ''}
                    ${body}
                    ${par.visitLayer(state, v, place)}
                    ${place === 'krmitko' ? krmitkoFrontHtml(tod) : frontHtml(tod, place)}
                    ${mess ? neporadek.front(place, messLevel, c.sp) : ''}
                    ${snihHtml(place)}${christmas() ? decorHtml(place) : ''}
                    <span data-nest-dim aria-hidden="true" class="hn-dim pointer-events-none absolute inset-0 opacity-0"></span>
                    <span data-nest-fx aria-hidden="true" class="pointer-events-none absolute inset-0"></span>
                    <div data-nest-tags class="pointer-events-none absolute inset-x-2 top-2 flex flex-col items-start gap-1${sw ? ' pr-[3.5rem]' : ''}">${tags.join('')}</div>
                    ${sw}${bp}
                    ${placeDots(state, place, Boolean(bp))}
                    ${outBtn(place)}
                    ${sceneMore(true)}
                </div>`;
        };
        // ----- Inventář pod scénou (SHELVES): řádek „Co dnes potřebuje“ se záložkami a pod ním velké karty věcí vybrané záložky.
        // Kartu jde přetáhnout na tvora (careDrag níže: stejné zvednutí, let do tvora, minutí → návrat), klepnutí funguje jako záloha.
        // Záložky pro tvora (nest-zalozky-ui.js): nahoře potřeby z dnešního seznamu (vejce jen Zahřát) a při nemoci Léky, dole potřeby
        // navíc, hlídání a posilovače, které hráč má
        const invTabs = (v, state) => {
            const items = Nest.balance(state).items;
            const [leky, posily] = SHELVES;
            return ZalozkyUi.tabsOf(v, {
                leky, posily, sit: sitCards(state).length > 0, joke: Boolean(Nest.winterJoke(v.c, today())),
                boosts: Nest.ITEM_IDS.filter(id => items[id] > 0 && posily.has(Nest.ITEMS[id], v.c)).length
            });
        };
        // Babička sova (oddíl 13) v záložce Hlídání: karta, když je v zásobě, nebo zbývá hlídání zdarma; akce 'sit' (klepnutí
        // i přetažení otevře okno hlídání)
        const sitCards = (state) => {
            const items = Nest.balance(state).items;
            const sit = Nest.sitInfo(state, today());
            return Nest.ITEM_IDS.filter(id => Nest.ITEMS[id].sit && (items[id] > 0 || sit.freeLeft > 0))
                // Hlídání zdarma se použije dřív než babička ze zásoby (Nest.startSit), proto ho karta ukáže první
                .map(id => ({ item: id, kind: 'sit', n: items[id] || 0, ready: true, why: '', effect: sit.freeLeft > 0 ? `${sit.freeLeft}× zdarma` : effectOf(id), say: sit.freeLeft > 0 ? `Hlídání zdarma ještě ${sit.freeLeft}×, hlídá až ${Nest.SIT_DAYS} dní` : `Hlídá až ${Nest.SIT_DAYS} dní` }));
        };
        // Vybraná záložka, dokud pro tvora platí, jinak výchozí (ZalozkyUi.defaultTab)
        const pickTab = (v, tabs) => {
            if (invOf !== v.id) { invOf = v.id; invTab = ''; }
            return tabs.some(tab => tab.id === invTab) ? invTab : ZalozkyUi.defaultTab(tabs);
        };
        // Karty záložky: { item, kind (care | cure | boost | sit | buy | extra | learn | info), need, n, name, icon, effect (popisek na kartě,
        // smí být prázdný), say (plnější popis pro čtečku, jinak effect), ready, why, hot }
        const invCards = (tab, state, v) => {
            const items = Nest.balance(state).items;
            if (tab.need) {
                const need = tab.need;
                // Pohrát si a uspat jde po splnění znovu (jen pro radost: předmět se nespotřebuje); ostatní potřeby jednou za den.
                // Náladu, kterou dnes splnil hravý strážce (need.guard, oddíl 47), může hráč splnit i sám jako obvykle
                const open = !need.today || Boolean(need.guard);
                const again = !open && Nest.REPEAT_NEEDS.includes(need.id);
                // Věci jen pro jiný druh (olejnička, písková koupel…) se neukážou; oblíbená věc, kterou hráč už objevil, má srdíčko
                // (u jídla jich může být víc: Nest.favKeyOf, oddíl 138)
                const isFav = (id) => Boolean((v.favs || {})[Nest.favKeyOf(v.c.sp, need.id, id)]);
                // Co si tvor dnes přeje (Přání dne, oddíl 137), je první a má zlatý okraj
                const wish = praniDne.itemFor(v.id, need.id);
                const cards = NEED_ITEMS(need.id).filter(id => items[id] > 0 && Nest.fitsSpecies(id, v.c.sp)).map(id => ({
                    item: id, kind: 'care', need: need.id, n: items[id], ready: open || again, why: 'Na dnes už hotovo.', fav: isFav(id), wish: id === wish,
                    ...careEffect(state, id, { fav: isFav(id), open, again })
                })).sort((a, b) => Number(b.wish) - Number(a.wish) || Number(b.fav) - Number(a.fav));
                // Pomazlit se a miska s vodou jsou vždy zdarma, pohladit a uspat znovu taky (celá záložka je pak jen pro radost): bez popisku
                const free = again ? AGAIN_CARD[need.id] : open && FREE_CARD[need.id];
                if (free) cards[again ? 'unshift' : 'push']({ item: '', kind: 'care', need: need.id, name: need.id === 'voda' ? Nest.waterOf(v.c.sp).name : free.name, icon: need.id === 'voda' ? need.icon : free.icon, art: need.id === 'voda' ? (v.c.sp === 'robot' ? 'zalozka-olej' : 'predmet-miska-vody') : free.art || '', ready: true, effect: '', say: again ? 'Znovu jen pro radost, zdarma' : 'Zdarma', free: true });
                const play = need.guard ? StrazceUi.playCard(state) : null;
                if (play) cards.unshift(play);
                return cards;
            }
            if (tab.sit) return sitCards(state);
            if (tab.extras) return extraCards(tab, items, v);
            const shelf = tab.shelf;
            const ids = Nest.ITEM_IDS.filter(id => shelf.has(Nest.ITEMS[id], v.c));
            if (shelf.id === 'leky') {
                // Lék, který teď pomůže, je první a svítí; chybí-li, je první karta jeho koupě
                const helps = (id) => v.sick.some(ill => Nest.ITEMS[id].cure === '*' || Nest.ITEMS[id].cure === ill.id);
                const cards = ids.filter(id => items[id] > 0).map(id => ({ item: id, kind: 'cure', n: items[id], hot: helps(id), ready: helps(id), why: v.sick.length ? 'Tenhle lék teď nepomůže.' : 'Teď nikdo není nemocný.', effect: effectOf(id, v.c.sp) }))
                    .sort((a, b) => Number(b.hot) - Number(a.hot));
                const ill = v.sick[0];
                if (ill && cards.length && !cards.some(cd => cd.hot)) cards.unshift({ item: ill.cure, kind: 'buy', ready: true, effect: effectOf(ill.cure, v.c.sp) });
                return cards;
            }
            const t = today();
            const boostWhy = v.c.boost.includes(t) ? 'Dnes už jeden posilovač byl. Další zítra.' : v.sick.length ? 'Nejdřív lék, pak posilovač.' : v.hatchReady ? 'Vejce se už líhne.' : '';
            const cards = ids.filter(id => items[id] > 0).map(id => ({ item: id, kind: shelf.kind(Nest.ITEMS[id]), n: items[id], ready: !boostWhy, why: boostWhy, effect: effectOf(id) }));
            // S posilovačem v zásobě karta K čemu jsou hned za posilovači: klepnutí řekne, co posilovač udělá (BOOST_HOW). Jen do
            // prvního klepnutí (přání hráče 11. 12. 2026): pak natrvalo zmizí (Nest.seeHint 'posilovace', přes účet), vysvětlení
            // dál nese text prázdné záložky a tip Posilovače
            const lastBoost = cards.map(cd => cd.kind).lastIndexOf('boost');
            if (lastBoost >= 0 && !Nest.hintSeen(state, 'posilovace')) cards.splice(lastBoost + 1, 0, { item: '', kind: 'info', name: 'K čemu jsou', icon: 'info', ready: false, tip: true, why: BOOST_HOW[v.c.hatched ? 'owl' : 'egg'], effect: 'Klepni' });
            return cards;
        };
        // Karty jedné potřeby navíc (oddíl 22): úklid zdarma (jde i přetáhnout na tvora), otázka v Učení (okno), v zimě šála a dečka;
        // tučňák v zimě jen hláška. Hotové jsou zašedlé s „Hotovo“. Úklid ukáže jen
        // nepořádek, který už škodí (Nest.messInfo: 2 víc nepořádku, 3 hrozí paraziti, 4 paraziti)
        const extraCards = (tab, items, v) => {
            const cards = [];
            for (const x of tab.extras) {
                // Pod vodou je v zimě místo tepla sníh na ledu: zdarma a bez předmětu (nest-skupiny.js SKUPINY_NEEDS.voda.zima)
                if (x.id === 'zima' && x.free) {
                    cards.push({ item: '', kind: 'extra', need: 'zima', name: x.card, art: x.art, ready: !x.today, why: 'Na dnes už hotovo.', free: true, effect: x.today ? 'Hotovo' : '', say: x.today ? '' : 'Zdarma' });
                    continue;
                }
                if (x.id === 'zima') {
                    if (x.today) { cards.push({ item: '', kind: 'extra', need: 'zima', name: 'V teple', art: 'zalozka-zima', ready: false, why: 'Na dnes už hotovo.', effect: '' }); continue; }
                    const own = Nest.WINTER_ITEMS.filter(id => items[id] > 0);
                    own.forEach(id => { const keep = Nest.ITEMS[id].keep; cards.push({ item: id, kind: 'extra', need: 'zima', n: keep ? 0 : items[id], ready: true, effect: keep ? 'Nespotřebuje se' : 'Spotřebuje se', say: `Hřeje v zimě, ${keep ? 'nespotřebuje se' : 'spotřebuje se'}` }); });
                    if (!own.length) cards.push({ item: 'sala', kind: 'buy', ready: true, effect: 'Hřeje v zimě' });
                    continue;
                }
                // Oblíbená péče v domově (oddíl 72): název a ikona podle domova, jednou denně za peříčka
                if (x.id === 'domov') { cards.push(domovy.careCard(x)); continue; }
                const card = x.id === 'uklid' ? { ...EXTRA_CARD.uklid, ...neporadek.card(here()) } : EXTRA_CARD[x.id];
                cards.push({
                    item: '', kind: x.id === 'uceni' ? 'learn' : 'extra', need: x.id, name: card.name, art: card.art, ready: !x.today,
                    why: x.id === 'uceni' ? 'Na dnes už hotovo. Další otázka za pár dní.' : 'Na dnes už hotovo.', free: x.id !== 'uceni',
                    effect: x.today ? 'Hotovo' : x.mess >= 4 ? 'Paraziti' : x.mess === 3 ? 'Hrozí paraziti' : x.mess === 2 ? 'Víc nepořádku' : card.effect,
                    say: x.today ? '' : x.mess >= 4 ? 'Plno nepořádku, paraziti, zdarma' : x.mess === 3 ? 'Hodně nepořádku, hrozí paraziti, zdarma' : x.mess === 2 ? 'Víc nepořádku, zdarma' : card.say
                });
            }
            const joke = tab.joke ? Nest.winterJoke(v.c, today()) : '';
            if (joke) cards.push({ item: '', kind: 'info', name: 'Zima? Hurá!', art: 'zalozka-zima', ready: false, why: joke, effect: 'Tučňák zimu miluje' });
            return cards;
        };
        // Barevný pamlsek (Nest.ITEMS[…].tone, nest-album.js): u konkrétního tvora vždy (i v hotové záložce, přání hráče 18. 12. 2026),
        // jestli ho barví: „Barví do modré a fialové“, u sovy „Barví do šedé formy“, jinak „Barví až mládě“, „Už nebarví“ (ustálená
        // barva, barvu vybral Mudrlant) nebo „Tohoto tvora nebarví“; plná věta treatNote jde do aria-label
        const treatEffect = (note) => {
            if (!note.startsWith('Barevný pamlsek:')) return /až mláděti/.test(note) ? 'Barví až mládě' : /ustálená|vybral Mudrlant/.test(note) ? 'Už nebarví' : 'Tohoto tvora nebarví';
            const text = note.replace(/^[^:]*:\s*/, '').replace(/,\s*pohádková barva jen ve hře/, '').replace(/^sovu táhne (k .+) formě/, '$1 formy').replace(/^ke? /, 'barví do ').replace(/\.$/, '');
            return text.charAt(0).toLocaleUpperCase('cs') + text.slice(1);
        };
        // Popisek věci v záložce potřeby: barva u barevného pamlsku, jinak oblíbená věc a peříčko navíc (myší sušenka); u oblíbeného
        // barevného pamlsku jen barva (oblíbenou ukáže srdíčko v rohu karty). Hotová záložka bez popisku (celá je zašedlá), znovu
        // hratelná záložka (pohrát, uspat) jen „Nespotřebuje se“: celá je pro radost, věc zůstane
        const careEffect = (state, id, { fav, open, again }) => {
            const item = Nest.ITEMS[id];
            if (again) return { effect: 'Nespotřebuje se', say: `Znovu jen pro radost, nespotřebuje se${fav ? ', oblíbené' : ''}` };
            const note = item.tone ? treatNote(state, id) : '';
            // Hotová záložka bez popisku, jen barevný pamlsek řekne, jestli tvora barví
            if (!open) return note ? { effect: treatEffect(note), say: [fav ? 'Oblíbené' : '', note.replace(/\.$/, '')].filter(Boolean).join('. ') } : { effect: '', say: fav ? 'Oblíbené' : '' };
            // Peříčka navíc: věc s bonusem (myší sušenka) a oblíbená věc (Nest.FAV_BONUS); na kartě stačí „Oblíbené“
            const more = (item.bonus || 0) + (fav ? Nest.FAV_BONUS : 0);
            // Výchova (oddíl 135): co jídlo posílí a co hračka učí, má přednost před „Oblíbené“ (to řekne srdíčko v rohu karty)
            const vy = VychovaUi.keyOf(Nest.itemTeaches(state.c[hereId(state)], id));
            const effect = note ? treatEffect(note) : fav && !vy ? 'Oblíbené' : more && !(fav && vy) ? 'Peříčko navíc' : '';
            const gain = [fav ? 'Oblíbené' : '', more > 1 ? `${more} peříčka navíc` : more ? 'peříčko navíc' : ''].filter(Boolean).join(', ');
            const say = [gain.charAt(0).toLocaleUpperCase('cs') + gain.slice(1), note.replace(/\.$/, ''), vy ? VychovaUi.purpose(id).replace(/\.$/, '') : ''].filter(Boolean).join('. ');
            return { effect, say, vy };
        };
        const cardHtml = (cd, whom) => {
            const item = cd.item ? Nest.ITEMS[cd.item] : null;
            const name = cd.name || item.name;
            const buy = cd.kind === 'buy';
            const drag = cd.ready && !buy && (cd.item || cd.free) ? ` data-care-drag="${cd.item}" data-care-need="${cd.kind === 'care' || cd.kind === 'extra' ? cd.need : cd.kind}"` : '';
            // Čtečka: název, počet, plnější popis (cd.say, jinak popisek; prázdný se vynechá) a co s kartou jde udělat
            const say = String(cd.say !== undefined ? cd.say : cd.effect || '').replace(/\.$/, '');
            const label = buy ? `${name}: ${say}. Koupit za ${Nest.priceOf(cd.item, today())} peříček` : `${name}${cd.n ? `, ${cd.n}×` : ''}. ${cd.wish ? 'Dnešní přání. ' : ''}${say ? `${say}. ` : ''}${cd.ready ? (drag ? `Přetáhni na ${whom}, nebo klepni` : 'Klepni') : cd.why}`;
            const art = cd.item ? img(Nest.itemArt(cd.item), 'h-full w-full object-contain') : cd.art ? img(`${ART}/${cd.art}.webp`, 'h-full w-full object-contain') : `<span class="hn-disc flex h-full w-full items-center justify-center rounded-full"><i data-lucide="${cd.icon}" class="h-5 w-5"></i></span>`;
            // Obrázek vlevo s počtem v rohu, název a popisek vedle něj: karta je nízká a oba texty zůstanou celé
            return `<button type="button" data-action="${buy ? 'nest-buy-item' : 'nest-use'}" data-kind="${cd.kind}" data-item="${cd.item}"${cd.need ? ` data-need="${cd.need}"` : ''} data-ready="${cd.ready ? 1 : 0}"${cd.ready ? '' : ` data-why="${esc(cd.why)}"`}${drag}${cd.tip ? ' data-card-how' : ''}${cd.wish ? ' data-card-wish' : ''} aria-label="${esc(cd.tip ? `${name}: ${cd.why}` : label)}" class="hn-card hn-card-${buy ? 'buy' : item ? item.tier : 'free'}${cd.hot ? ' hn-card-hot' : ''}${cd.wish ? ' hn-card-wish' : ''}${cd.ready || cd.tip ? '' : ' hn-card-off'} relative flex items-center gap-1.5 rounded-xl px-1.5 text-left">
                <span class="relative block h-11 w-11 shrink-0 short:h-10 short:w-10">
                    <span class="hn-card-art flex h-full w-full items-center justify-center">${art}</span>
                    ${cd.fav ? '<span data-card-fav class="hn-card-fav absolute -left-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full" aria-hidden="true"><i data-lucide="heart" class="h-2.5 w-2.5"></i></span>' : ''}
                    ${cd.n ? `<span class="hn-card-n absolute -bottom-0.5 -right-1 rounded-full px-1 text-[10.5px] font-black leading-[1.35] tabular-nums">${cd.n}×</span>` : ''}
                </span>
                <span class="min-w-0 flex-1" lang="cs">
                    <span class="hn-ink block hyphens-auto wrap-anywhere text-[12px] font-black leading-[1.12] short:text-[11.5px]">${esc(glue(name))}</span>
                    ${cd.vy ? VychovaUi.chipHtml(cd.vy) : ''}
                    ${buy || cd.effect ? `<span class="hn-card-fx mt-0.5 flex flex-wrap items-center gap-x-0.5 text-[10.5px] font-extrabold leading-[1.12] short:text-[10px]">${buy ? `${feather('h-3.5 w-3.5')}<span class="tabular-nums">Koupit za ${Nest.priceOf(cd.item, today())}</span>` : esc(glue(cd.effect))}</span>` : ''}
                </span>
            </button>`;
        };
        // Prázdná záložka: krátká výzva, kde věc získat, koupě té nejlevnější a Tržnice
        const emptyTab = (tab, v) => {
            let text;
            let buy = '';
            if (tab.need) {
                const need = tab.need;
                text = need.today ? `${need.done}. Na dnes je hotovo.` : NEED_SOURCE[need.id] || NEED_SOURCE.hlad;
                if (!need.today) buy = cheapest(NEED_ITEMS(need.id));
            } else if (tab.id === 'leky') {
                const ill = v.sick[0];
                text = ill ? `Pomůže ${Nest.ITEMS[ill.cure].name.toLowerCase()}. Je i v balíčku za Kvíz dne.` : 'Teď nikdo není nemocný.';
                if (ill) buy = ill.cure;
            } else {
                // Od 11. 12. 2026 jsou posilovače i v Tržnici (Lékárna); koupě až po potvrzení tam, ne rovnou z police (stojí 80 peříček)
                text = `${v.c.hatched ? 'Posilovač přidá mláděti den růstu.' : 'Teplý kámen vylíhne vejce o den dřív.'} Za hraní přichází asi jednou za týden.`;
            }
            const item = buy ? Nest.ITEMS[buy] : null;
            // Koupě a Tržnice jsou vedle sebe, Tržnice jen obrázkem (stejný je nahoře vedle peříček)
            return `<div data-nest-empty-tab class="flex h-full items-center gap-2 px-1.5">
                <p class="hn-ink-2 min-w-0 flex-1 text-[12px] font-semibold leading-[1.25] short:text-[11.5px]">${esc(glue(text))}</p>
                ${buy ? `<button type="button" data-action="nest-buy-item" data-item="${buy}" aria-label="${esc(`Koupit: ${item.name} za ${Nest.priceOf(buy, today())} peříček`)}" class="${BTN} !min-h-[2.75rem] shrink-0 !gap-1 !px-2.5 tabular-nums">${feather('h-4 w-4')}Koupit za ${Nest.priceOf(buy, today())}</button>` : ''}
                <button type="button" data-action="nest-market" data-tab="zbozi" aria-label="Tržnice" class="${BTN_SOFT} !min-h-[2.75rem] w-11 shrink-0 !px-0">${img(`${ART}/ikona-trznice.webp`, 'h-7 w-7 object-contain')}</button>
            </div>`;
        };
        // Ukazatele potřeb (nest-ukazatele-ui.js): hladina podle hodin od péče, po návratu klesá od naposledy ukázané
        const ukazatele = UkazateleUi.create({
            today, nowMs: now, levels, hour: () => pragueHour(new Date(now())),
            store: { get: () => localStorage.getItem(UkazateleUi.KEY), set: (text) => localStorage.setItem(UkazateleUi.KEY, text) }
        });
        const needFills = (v, tabs) => {
            const shown = ukazatele.fill(v.id, v.list.needs, v.c.done);
            return tabs.map(tab => (tab.need ? { ...tab, need: shown.find(need => need.id === tab.need.id) } : tab));
        };
        // Znovu pohráno nebo uspáno (obrazovka se nepřekresluje): nádoba se jen doplní
        const refillNeed = (id, need) => {
            const old = deps.appContent.querySelector(`[data-nest-inv] [data-need="${need}"] .hn-tank`);
            const v = Nest.creatureView(load(), id, today());
            const own = v && v.list.needs.find(one => one.id === need);
            if (!old || !own) return;
            ukazatele.refill(id, need);
            const tile = old.parentElement;
            old.outerHTML = ukazatele.tank(ukazatele.fill(id, [own], v.c.done)[0]);
            fills(tile);
        };
        const zalozky = ZalozkyUi.create({ Nest, ART, esc, glue, plural, needBar: ukazatele.tank, REPEAT_DONE, justDone: () => justDone });
        // Vpravo v nadpisu: vše hotovo, nováčkovi Táhni na mládě (do prvního přetažení, Nest.dragHintFor), jinak co dnes poroste
        const invSide = (state, v, allDone, whom) => {
            if (allDone) return '<span class="hn-moss-text ml-auto normal-case tracking-normal">Na dnes je vše hotovo</span>';
            const cls = 'hn-ink-2 ml-auto flex items-center gap-1 text-[11px] font-bold normal-case tracking-normal';
            if (Nest.dragHintFor(state)) return `<span data-nest-drag-hint class="${cls}"><i data-lucide="hand" class="h-3.5 w-3.5"></i>Táhni na ${esc(whom)}</span>`;
            const grows = ZalozkyUi.growsText(Nest.skillsView(state, v.id, today()), Nest.TRAIT_INFO);
            return grows ? `<span data-nest-grows class="${cls}">${esc(grows)}</span>` : '';
        };
        const invHtml = (state, v) => {
            const tabs = needFills(v, invTabs(v, state));
            const sel = pickTab(v, tabs);
            const whom = cureTarget(v.c);
            const list = v.list;
            const allDone = list.total > 0 && list.done === list.total && !v.sick.length;
            const tab = tabs.find(one => one.id === sel);
            const cards = invCards(tab, state, v);
            const body = cards.length ? `<div data-nest-cards class="hn-inv-row flex h-full gap-1.5 overflow-x-auto overflow-y-hidden overscroll-x-contain">${cards.map(cd => cardHtml(cd, whom)).join('')}${zalozky.noteHtml(tab, cards, v.c.sp)}</div>` : emptyTab(tab, v);
            // Celková výška je stálá (scéna nad ní neskáče): bez spodních záložek je o ně vyšší police
            return `
                <section data-nest-inv data-tab="${sel}" aria-label="Co dnes potřebuje" class="hn-inv hn-cat-${sel} flex h-[11.45rem] shrink-0 flex-col short:h-[10.5rem]">
                    <h2 class="hn-heading flex h-5 shrink-0 items-start gap-1 whitespace-nowrap px-1 text-[11px] font-black uppercase tracking-[0.08em] short:h-[1.1rem]"><span class="hn-sprig" aria-hidden="true"></span>${list.total ? `Co dnes potřebuje <span data-nest-count class="hn-count${list.done === list.total ? ' hn-count-done' : ''} ml-0.5 tabular-nums">${list.done}/${list.total}</span>` : 'Zásoba'}${invSide(state, v, allDone, whom)}</h2>
                    ${zalozky.topHtml(tabs, sel, v.c.sp)}
                    <div role="tabpanel" data-nest-panel class="hn-inv-panel min-h-0 flex-1 rounded-2xl p-1">${body}</div>
                    ${zalozky.bottomHtml(tabs, sel, v.c.sp)}
                </section>`;
        };
        // Záložka bez překreslení scény (tvor dál dýchá, efekty běží): jen řádek záložek a karty
        const showTab = (tabId) => {
            invTab = tabId;
            const wrap = root();
            const old = wrap && wrap.querySelector('[data-nest-inv]');
            const state = load();
            const id = hereId(state);
            if (!old || !id) { render(); return; }
            old.outerHTML = invHtml(state, Nest.creatureView(state, id, today()));
            const fresh = wrap.querySelector('[data-nest-inv]');
            fresh.classList.add('hn-inv-in');
            deps.renderIcons(fresh);
            fills(fresh);
            const on = fresh.querySelector(`[data-tab="${tabId}"][role="tab"]`);
            if (on && on.focus && deps.appContent.contains(document.activeElement)) on.focus({ preventScroll: true });
        };
        // Klepnutí na kartu (záloha přetažení): stejné akce jako puštění na tvora
        const useCard = (button) => {
            if (button.hasAttribute('data-card-how')) {
                bublina.say(button.dataset.why || '');
                const seen = Nest.seeHint(load(), 'posilovace', today());
                if (seen.ok) { save(seen.state); showTab(invTab || 'posily'); }
                return;
            }
            // Karta, která teď nejde (i karta strážce v Náladě): důvod v bublince u ní; tučňák v zimě (karta bez potřeby) je
            // zajímavost, tu řekne Mudrlant ve scéně
            if (button.dataset.ready === '0') { if (button.dataset.kind === 'info' && !button.dataset.need) bublina.say(button.dataset.why || ''); else bublina.card(button, button.dataset.why || 'Teď to nejde.'); return; }
            const kind = button.dataset.kind;
            const item = button.dataset.item || null;
            if (kind === 'care') doCare(button.dataset.need, item);
            else if (kind === 'cure') giveCure(item);
            else if (kind === 'boost') useBoost(item);
            else if (kind === 'sit') openSit();
            else if (kind === 'extra') doCare(button.dataset.need, item);
            else if (kind === 'learn') openLearn();
        };
        const nestHtml = (place = 'nest') => {
            const state = current();
            const t = today();
            const id = Nest.homeId(state, place);
            const krm = place === 'krmitko';
            // who = id tvora či vejce: jméno nad scénou je tlačítko, které otevře jeho profil (šipka napoví, že jde klepnout)
            const head = (title, sub, pct = null, who = '') => `
                <div class="flex shrink-0 items-center gap-2">
                    <div data-nest-title class="min-w-0 flex-1">
                        <h1 class="${H1}">${who ? `<button type="button" data-action="nest-profile" data-id="${esc(who)}" aria-label="Profil: ${title}" class="hn-name-btn -mx-1 inline-flex max-w-full items-center gap-0.5 rounded-lg px-1 text-left"><span class="min-w-0 wrap-anywhere">${title}</span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>` : title}</h1>
                        <p class="${SUB} mt-0.5">${sub}</p>${pct === null ? '' : `<span class="mt-1 flex w-full max-w-[8rem]">${progressBar(pct)}</span>`}
                    </div>
                    ${featherChip(state)}
                    <button type="button" data-action="nest-market" aria-label="Tržnice" class="${CHIP} !px-1.5">${img(`${ART}/ikona-trznice.webp`, 'h-8 w-8 object-contain')}</button>
                    ${burzaChip()}
                </div>`;
            if (!id && krm) return krmitkoEmptyHtml(state, head);
            // Speciální domov (oddíl 72): má vždy svůj nadpis; prázdný nabídne, co sem patří (nest-domovy-ui.js)
            const domov = Nest.isDomov(place);
            if (!id && domov) {
                const tod = timeOfDay(pragueHour());
                return domovy.emptyHtml(state, place, head, {
                    tod,
                    under: `${img(Nest.sceneArt(place, tod), 'absolute inset-0 h-full w-full object-cover object-[50%_60%]')}${ambientHtml(place, tod)}${decoLayer(state, place)}`,
                    over: `${frontHtml(tod, place)}${snihHtml(place)}${christmas() ? decorHtml(place) : ''}${switchPlaque(state, place)}${placeDots(state, place)}
                        ${outBtn(place)}
                        ${sceneMore()}`
                }, ROOT);
            }
            // Oddíl 25: s více hnízdy má každé svůj nadpis (Hnízdo v dubu, v lípě, ve skále) a obrazovka id nest-<místo>
            const multi = Nest.builtNests(state).length > 1;
            const placeTitle = multi || domov || Nest.isTajne(place) ? Nest.SITE_INFO[place].name : 'Hnízdo';
            const screenId = place === 'nest' ? 'nest-screen' : `nest-${place}`;
            if (!id) {
                // Prázdné hnízdo: vejce sem nikdy nepřijde samo, vloží ho hráč (ze skladu, nebo koupí v Tržnici); dospělou sovu lze vzít z lesa
                const count = [...Nest.stored(state), ...Nest.waiting(state)].filter(key => Nest.kindFor(state.c[key]) === 'nest').length;
                const adults = Nest.forest(state).filter(f => Nest.placeOf(state.c[f]) === 'nest').length;
                const tod = timeOfDay(pragueHour());
                const hint = count
                    ? `Ve skladu ${count >= 2 && count <= 4 ? 'čekají' : 'čeká'} ${plural(count, 'vejce', 'vejce', 'vajec')}. Vyber, co do hnízda vložíš.`
                    : `Vejce koupíš v Tržnici za peříčka.${adults ? ' Nebo si domů vezmi dospělého tvora, který už bydlí venku.' : ''}`;
                const sw = switchPlaque(state, place);
                const bp = buildPlaque(state, place);
                return `
                <div id="${screenId}" data-nest-screen="${place}" data-nest-empty class="fade-in ${ROOT}">
                    ${head(placeTitle, 'Hnízdo je prázdné')}
                    <div data-nest-stage data-light="${tod}" data-nest-place="${place}" class="relative min-h-[9rem] flex-1 overflow-hidden rounded-[1.4rem] bg-slate-800 shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-700/70">
                        ${img(Nest.sceneArt(place, tod), 'absolute inset-0 h-full w-full object-cover object-[50%_60%]')}${ambientHtml(place, tod)}${decoLayer(state, place)}
                        <button type="button" data-action="nest-pick-egg" data-place="${place}" aria-label="Vložit vejce do hnízda" class="hn-spot absolute left-1/2 -translate-x-1/2">
                            <span class="hn-scale relative block h-full w-full" data-scale="0.6"><span class="hn-empty-egg absolute flex items-center justify-center"><i data-lucide="plus" class="h-7 w-7 text-white/90"></i></span></span>
                        </button>
                        ${frontHtml(tod, place)}
                        ${snihHtml(place)}${christmas() ? decorHtml(place) : ''}
                        ${sw}${bp}
                        ${placeDots(state, place, Boolean(bp))}
                        ${outBtn(place)}
                        ${sceneMore()}
                    </div>
                    <section data-nest-empty-panel aria-label="Hnízdo je prázdné" class="hn-panel flex shrink-0 flex-col gap-1.5 rounded-2xl px-3 py-2">
                        <p class="hn-ink text-[15px] font-black leading-tight">Hnízdo je prázdné</p>
                        <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(hint)}</p>
                        <div class="grid grid-cols-2 gap-2">
                            <button type="button" data-action="nest-pick-egg" data-place="${place}" class="${count ? BTN : BTN_SOFT}"><i data-lucide="archive" class="h-4 w-4"></i>Ze skladu${count ? ` (${count})` : ''}</button>
                            <button type="button" data-action="nest-market" data-tab="vejce" class="${count ? BTN_SOFT : BTN}">${img(`${ART}/ikona-trznice.webp`, 'h-6 w-6 -my-1 object-contain')}Koupit vejce</button>
                        </div>
                    </section>
                </div>`;
            }
            const v = Nest.creatureView(state, id, t);
            // Přechod do další fáze (oddíl 26): tvor, který od posledního pohledu povyrostl, se ve scéně promění (nest-promena.js,
            // spustí startMorph po vykreslení); viděnou fázi má stav (c.ps), takže se proměna nezopakuje ani na jiném zařízení.
            // Líhnutí má vlastní animaci.
            v.morph = Promena && !Nest.activeSit(state, t) ? Nest.growStep(state, id) : null;
            v.dropIn = dropIn;
            dropIn = false;
            const sit = Nest.activeSit(state, t);
            const info = v.info;
            // Podtitulek se zalomí za tečkou: „líhnutí za 5 dní“ drží pohromadě (nezlomitelné mezery), ať na druhém řádku nezůstane samotné „dní“
            const together = (text) => text.replace(/ /g, '\u00a0');
            const sub = !v.c.hatched
                ? (v.hatchReady ? 'Vejce se líhne!' : Nest.isDivineEgg(v.c.eg) ? `Božské vejce · ${together(`chybí ${plural(info.left, 'hvězda', 'hvězdy', 'hvězd')}`)}` : `${Nest.eggTierName(v.c)} · ${together(`líhnutí za ${daysText(info.left)}`)}`)
                : info.phase >= 5 ? `${info.name}${v.species ? ` · ${v.species.short}` : ''}` : `${info.name} · ${together(`ještě ${daysText(info.left)}`)}`;
            // Super vzácné vejce má v nadpisu své jméno (Šupinaté vejce…)
            const title = esc(v.c.hatched ? v.name : v.egg.tier === 'super' ? Nest.eggName(v.c) : 'Vejce');
            // Dospělá v hnízdě nic nepotřebuje; do Sovího lesa ji pošle jen hráč (s potvrzením)
            const divine = Nest.isDivineSp(v.c.sp);
            const adultPanel = v.adult && !sit ? `
                <section data-nest-adult aria-label="${esc(adultWord(v.c))}" class="hn-panel flex shrink-0 flex-col gap-1.5 rounded-2xl px-3 py-2">
                    <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(adultWord(v.c))} nic nepotřebuje a nikdy ne${Nest.partWord(v.c.sp, 'ted')}. ${divine ? 'Tenhle domov má jen pro sebe a zůstane v něm napořád.' : `Může zůstat tady, nebo se přestěhovat ${Nest.krajWord(v.c.sp, 'kam')}. ${krm ? 'Pak bude krmítko volné pro další vánoční vejce.' : domov ? 'Pak se tu uvolní místo pro dalšího tvora.' : 'Pak bude hnízdo volné pro nové vejce.'}`}</p>
                    ${divine ? '' : `<button type="button" data-action="nest-send" data-id="${esc(id)}" class="${BTN} w-full"><i data-lucide="trees" class="h-4 w-4"></i>Poslat ${Nest.krajWord(v.c.sp, 'kam')}</button>`}
                </section>` : '';
            // Babička sova hlídá: místo zásoby jen zpráva; jinak inventář se záložkami potřeb (invHtml)
            const checklist = sit ? `
                <div class="hn-panel flex shrink-0 items-center gap-2 rounded-2xl px-3 py-2">
                    <span class="hn-ink-2 min-w-0 flex-1 text-[13px] font-semibold leading-snug">Babička sova se stará. Nic se nezhorší, jen se na chvíli zastaví růst.</span>
                    <button type="button" data-action="nest-sit-end" class="${BTN_SOFT} shrink-0">Jsem zpět</button>
                </div>` : !v.c.hatched && Nest.isDivineEgg(v.c.eg) ? bozske.panelHtml(v) : invHtml(state, v);
            return `
                <div id="${screenId}" data-nest-screen="${place}" data-nest-place-name="${esc(placeTitle)}" data-nest-phase="${v.phase}" class="fade-in ${ROOT}">
                    ${head(title, esc(sub), v.c.hatched && info.phase < 5 ? info.pct : !v.c.hatched ? info.pct : null, id)}
                    ${owlStage(state, v, place)}
                    ${adultPanel || checklist}
                </div>`;
        };

        // Prázdné Vánoční krmítko: Vánoční tvor jde vložit ze skladu (vejce, mládě u babičky), nebo vzít ze Sovího lesa; jinak jen
        // vysvětlení, odkud Vánoční vejce přichází (bez nabídky koupě: super vzácná vejce v Tržnici nejsou)
        const krmitkoEmptyHtml = (state, head) => {
            const tod = timeOfDay(pragueHour());
            const mine = (w) => Object.keys(state.c).filter(id => state.c[id].w === w && Nest.kindFor(state.c[id]) === 'krmitko');
            const stored = [...mine('wait'), ...mine('sklad')];
            const away = mine('forest');
            const guest = away.length ? state.c[away[0]] : null;
            const hint = stored.length ? `Ve skladu ${stored.length >= 2 && stored.length <= 4 ? 'čekají' : 'čeká'} ${plural(stored.length, 'Vánoční vejce', 'Vánoční vejce', 'Vánočních vajec')}. Vlož ho do krmítka.`
                : guest ? `${guest.name || 'Hýlek'} je ${Nest.krajWord(guest.sp, 'kde')} a může se do krmítka vrátit.`
                : 'Vánoční vejce přináší o Vánocích Kvíz dne. Krmítko na něj počká.';
            return `
                <div id="nest-krmitko" data-nest-screen="krmitko" data-nest-empty class="fade-in ${ROOT}">
                    ${head('Vánoční krmítko', 'Krmítko je prázdné')}
                    <div data-nest-stage data-light="${tod}" data-nest-place="krmitko" class="relative min-h-[9rem] flex-1 overflow-hidden rounded-[1.4rem] bg-slate-800 shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-700/70">
                        ${img(Nest.sceneArt('krmitko', tod), 'absolute inset-0 h-full w-full object-cover object-[50%_60%]')}${krmitkoSceneHtml(tod)}
                        ${stored.length ? `<button type="button" data-action="nest-pick-egg" data-place="krmitko" aria-label="Vložit vejce do krmítka" class="hn-spot absolute left-1/2 -translate-x-1/2">
                            <span class="hn-scale relative block h-full w-full" data-scale="0.6"><span class="hn-empty-egg absolute flex items-center justify-center"><i data-lucide="plus" class="h-7 w-7 text-white/90"></i></span></span>
                        </button>` : ''}
                        ${christmas() ? decorHtml('krmitko') : ''}
                        ${switchPlaque(state, 'krmitko')}
                        ${outBtn('krmitko')}
                        ${sceneMore()}
                    </div>
                    <section data-nest-empty-panel aria-label="Krmítko je prázdné" class="hn-panel flex shrink-0 flex-col gap-1.5 rounded-2xl px-3 py-2">
                        <p class="hn-ink text-[15px] font-black leading-tight">Krmítko je prázdné</p>
                        <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(hint)}</p>
                        ${stored.length ? `<button type="button" data-action="nest-pick-egg" data-place="krmitko" class="${BTN} w-full"><i data-lucide="archive" class="h-4 w-4"></i>Ze skladu (${stored.length})</button>`
                            : guest ? `<button type="button" data-action="nest-bring" data-id="${esc(away[0])}" class="${BTN} w-full"><i data-lucide="trees" class="h-4 w-4"></i>Vzít ${Nest.krajWord(guest.sp, 'z')}</button>` : ''}
                    </section>
                </div>`;
        };

        // Tržnice a zásoba: obrazovka Tržnice, zásoba, posilovače, hlídání, nákup a prodej (nest-trznice-ui.js)
        const { buyNow, confirmBuy, confirmBuyEgg, confirmSell, confirmSellItem, marketHtml, openSit, useBoost, watchShop } = TrzniceUi.create({
            Album, ART, BTN, BTN_SOFT, burzaChip, cap, CHIP, current, daysText, deps, eggImg, esc, feather, fem, H1, here, hereId, HINT, homeChip, img,
            kindWord, load, MARKET_CATS, Nest, now, plural, ROOT, save, shortDate, sklad, sound, SUB, thumb, today,
            takeOver: (...args) => realvejce.openTake(...args),
            dialog: (...args) => dialog(...args), step: (...args) => step(...args), open: (...args) => open(...args), react: (...args) => react(...args), render: (...args) => render(...args),
            get dropIn() { return dropIn; }, set dropIn(value) { dropIn = value; },
            get lastHome() { return lastHome; }, set lastHome(value) { lastHome = value; },
            get marketCat() { return marketCat; }, set marketCat(value) { marketCat = value; },
            get marketTab() { return marketTab; }, set marketTab(value) { marketTab = value; },
            get pendingEvents() { return pendingEvents; }, set pendingEvents(value) { pendingEvents = value; }, get sbirka() { return sbirka; },
            get sellPick() { return sellPick; }, set sellPick(value) { sellPick = value; },
            get view() { return view; }, set view(value) { view = value; }
        });
        // ----- Okna -----
        // Tlačítko Zpět v telefonu o jeden krok (nest-zpet-ui.js): step = [klíč kroku, jak ho znovu otevřít]; bez step je krokem nadpis okna
        // a do zásobníku se neukládá (Zpět z něj vede na předchozí uložený krok)
        const zpet = ZpetUi.create({ getOverlay: () => (typeof document !== 'undefined' ? document.getElementById('dialog-overlay') : null) });
        const dialog = (title, body, onClick, aside = '', step = null) => {
            const overlay = deps.showDialog(title, body, { onClick, aside });
            tint(overlay);
            if (overlay && overlay.querySelectorAll) overlay.querySelectorAll('[data-progress]').forEach(bar => { bar.style.width = `${bar.dataset.progress}%`; });
            zpet.view(overlay, step ? step[0] : `okno:${title}`, step ? step[1] : null);
            return overlay;
        };
        // Krok právě vykresleného okna Hnízda (volá se hned po dialog): key = co je vidět, reopen = znovu ho otevřít
        const step = (key, reopen) => zpet.view(zpet.overlay(), key, reopen);
        // Speciální domovy (oddíl 72): prázdný domov, okno Všechna místa, přestěhování hosta, novinka o stěhování (nest-domovy-ui.js)
        const domovy = DomovyUi.create({
            BTN, BTN_SOFT, ROW, Nest, deps, dialog, esc, fem, img, load, now, plural, save, thumb,
            go: (to) => { view = isHome(to) ? to : 'nest'; lastHome = view; render(); }
        });
        // Péče: okna událostí, péče a potřeby navíc, reakce, pohlazení, lék a věc přetažením na tvora (nest-pece-ui.js)
        const zazitek = ZazitekUi.create({ Nest, calm, cut, deps, front: (place, tod) => (Nest.domovArtReady(place) ? { src: DomovyUi.frontSrc(place, tod), box: DomovyUi.frontBox(place) } : null), img, root, sceneMask, sound, sparkle: Album.sparkle, tint, today, ztis: hlasy.hush });
        const bozske = BozskeUi.create({ BTN, BTN_SOFT, deps, dialog, esc, img, load, Nest, save, today });
        const pece = PeceUi.create({
            adultWord, ART, BTN, BTN_SOFT, bozske, calm, cap, CARE_FX, deps, dialog, domovNews: (...args) => domovy.news(...args), nalezNews: (...args) => nalezy.announce(...args), praniDne: { done: (...args) => praniDne.done(...args), whenClear: (fn) => praniDne.whenClear(fn) }, duelNews: (...args) => duelOdmeny.news(...args), esc, EXTRA_FX, feather, fem, here, hereId, img, kindWord,
            load, hlasy, lookHere, neporadek, Nest, now, openSit, plural, root, save, Skills, sound, TalentUi, thumb, toast, today, useBoost, zazitek, say: bublina.say, vychova: { afterCare: (...args) => vychova.afterCare(...args), news: (id) => vychova.news(id), seen: (id) => vychova.seen(id), short: (id) => vychova.short(id) },
            open: (...args) => open(...args), openReveal: (...args) => openReveal(...args), refillNeed, render: (...args) => render(...args), revealCards: (...args) => revealCards(...args),
            get busy() { return busy; }, set busy(value) { busy = value; }, get dropIn() { return dropIn; }, set dropIn(value) { dropIn = value; },
            get foundWait() { return foundWait; }, set foundWait(value) { foundWait = value; },
            get invTab() { return invTab; }, set invTab(value) { invTab = value; },
            get justDone() { return justDone; }, set justDone(value) { justDone = value; },
            get pendingEvents() { return pendingEvents; }, set pendingEvents(value) { pendingEvents = value; },
            get view() { return view; }, set view(value) { view = value; }
        });
        const { combos, doCare, flap, giveCure, held, maybePetTip, maybeSay, nowMs, openLearn, openOffer, petOwl, petSave, prepWings, react, showEvents, tapMs, treatNote } = pece;
        // Stavba a zdobení: výzdoba, foťák a stavba hnízda (nest-stavba-ui.js)
        const { flyIn, openBuild, openDecor, openPhoto } = StavbaUi.create({
            openHome: (...args) => domovStavba.openHome(...args), buildTabs: (...args) => domovStavba.tabsHtml(...args),
            Album, ART, BTN, BTN_SOFT, Card, daysText, DECO_PLACE, deps, dialog, DomovyUi, step, esc, feather, FRONT_AT, here, hereId, img, isHome, load, Nest, now,
            Photo, pragueHour, progressBar, root, save, shortDate, sound, timeOfDay, today, open: (...args) => open(...args),
            openPickEgg: (...args) => openPickEgg(...args), openProfile: (...args) => openProfile(...args), render: (...args) => render(...args),
            photoTaken: (id) => praniDne.photoTaken(id), shotTabs: (...args) => shotTabs(...args), switchTo: (...args) => switchTo(...args),
            get lastHome() { return lastHome; }, set lastHome(value) { lastHome = value; },
            get marketTab() { return marketTab; }, set marketTab(value) { marketTab = value; },
            get view() { return view; }, set view(value) { view = value; }
        });
        const domovStavba = DomovStavbaUi.create({
            BTN, BTN_SOFT, deps, dialog, esc, flyIn, img, load, Nest, now, openTree: () => openBuild(), placeIcon: (...args) => domovy.placeIcon(...args), pragueHour, progressBar,
            render: (...args) => render(...args), save, sound, timeOfDay, today,
            go: (to) => { if (root() && isHome(view) && view !== to) switchTo(to, placeIndex(to) > placeIndex(here()) ? 1 : -1); else { view = to; lastHome = to; render(); } },
            openEggs: Object.assign((place, eggs) => { if (eggs) openPickEgg(place); else { marketTab = 'vejce'; open('market'); } },
                { count: (state) => [...Nest.stored(state), ...Nest.waiting(state)].filter(id => Nest.kindFor(state.c[id]) === 'nest').length })
        });
        // Zásoba ve Víc (nest-zasoba-ui.js, oddíl 43): klepnutí na věc ukáže, k čemu je, a akci (posilovač, záložka pod scénou,
        // hlídání, výzdoba). homeInfo = tvor v hnízdě, odkud hráč přišel, a jeho záložky pod scénou (null = prázdné hnízdo)
        const { openItems } = ZasobaUi.create({
            BTN, BTN_SOFT, deps, dialog, step, esc, feather, img, load, Nest, plural, today, openSit, useBoost,
            openDecor: (...args) => openDecor(...args), showTab: (...args) => showTab(...args),
            VITRINA_ART: NalezyUi.ART, openVitrina: () => nalezy.openVitrina(),
            homeInfo: () => {
                const state = load();
                const id = hereId(state);
                if (!id) return null;
                const v = Nest.creatureView(state, id, today());
                return v ? { hatched: Boolean(v.c.hatched), sp: v.c.hatched ? v.c.sp : '', tabs: invTabs(v, state).map(tab => tab.id) } : null;
            }
        });
        // Vitrína nálezů (nest-nalezy-ui.js, oddíl 138): okno pod Zásobou a oznámení, že tvor něco přinesl
        const nalezy = NalezyUi.create({
            BTN, BTN_SOFT, calm, deps, dialog, step, esc, fem, hlasy, img, load, Nest, plural, root, shortDate, thumb,
            openDecor: (...args) => openDecor(...args), openItems: (...args) => openItems(...args)
        });
        // Víc (oddíl 31): jen věci hnízda v mřížce 2 × 3 stejně velkých dlaždic s obrázky (zásoba, sklad vajec, album, výzdoba, parťák
        // a strážce, hlídání), se zapnutými výměnami pod nimi jeden řádek Burza (oddíl 34: nabídky, dražby, výměny a dárky v jednom
        // okně), věta, kde je profil tvora, a dole Vývojář. Jméno, schopnosti, karty a předání tvora jsou v profilu.
        const openMenu = () => {
            const state = load();
            const t = today();
            const bal = Nest.balance(state);
            const sit = Nest.sitInfo(state, t);
            const special = Object.keys(bal.items).filter(item => Nest.ITEMS[item].tier === 'better');
            const albumCount = Nest.album(state);
            const items = Object.values(bal.items).reduce((sum, n) => sum + n, 0);
            const stored = [...Nest.stored(state), ...Nest.waiting(state)];
            const pt = Nest.partnerId(state);
            const gd = Nest.guardianId(state);
            const art = (src) => img(src, 'h-11 w-11 shrink-0 object-contain');
            const helpersArt = pt || gd
                ? `<span class="relative flex h-11 w-16 shrink-0 items-end justify-center" aria-hidden="true">${gd ? thumb(state.c[gd], 'absolute bottom-0 left-0 h-11 w-11', 'stastne') : ''}${pt && pt !== gd ? thumb(state.c[pt], `absolute bottom-0 ${gd ? 'right-0 h-10 w-10' : 'left-2.5 h-11 w-11'}`, 'stastne') : ''}</span>`
                : '<span class="hn-disc flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><i data-lucide="shield-check" class="h-6 w-6"></i></span>';
            const tile = (key, icon, title, text, cls = '') => `<button type="button" data-menu="${key}" class="hn-panel hn-vic-tile ${cls}flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-2 text-center">${icon}<span class="hn-ink block w-full wrap-anywhere text-[13.5px] font-black leading-tight">${title}</span><span class="hn-ink-2 block w-full wrap-anywhere text-[11px] font-semibold leading-snug">${text}</span></button>`;
            const devMode = Boolean(deps.dev && deps.dev());
            // Správce (dev_admins): vedle Burzy tlačítko Od Mudrlanta (ve vývojářském režimu navíc oddíl ve Vývojáři)
            const mudrlantBtn = mudrlant.adminNow() ? `<button type="button" data-menu="mudrlant" data-nest-mudrlant-row aria-label="Od Mudrlanta: dárky a nabídky pro hráče" class="hn-panel flex w-[4.25rem] shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-dashed border-amber-400/70 px-0.5 text-amber-800 dark:text-amber-200"><i data-lucide="sparkles" class="h-5 w-5"></i><span class="text-[10px] font-black leading-tight">Mudrlant</span></button>` : '';
            // Host v hnízdě či v domově (oddíl 72): přestěhování mezi hnízdem a získaným domovem na přání hráče. Tajemné hnízdo se nezdobí
            const move = domovy.moveOption(state, hereId(state));
            const row = (attrs, icon, title, text) => `<button type="button" ${attrs} class="${ROW}">${icon}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">${title}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${text}</span></span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>`;
            const duelRow = duel.menuHtml();
            const vychovaRow = vychova.menuHtml();
            dialog('Hnízdo', `
                <div data-nest-menu class="flex flex-col gap-1.5">
                    <div class="grid auto-rows-fr grid-cols-2 gap-1.5">
                        ${tile('items', art(`${ART}/denni-balicek.webp`), 'Zásoba', `${plural(items, 'předmět', 'předměty', 'předmětů')}${special.length ? ' · vzácné věci' : ''}`)}
                        ${tile('sklad', Profile.icon('sklad', stored.length ? thumb(state.c[stored[0]], 'h-11 w-11 shrink-0') : eggImg({ s: 'ovalne-kropenate', c: 'kremova' }, 'h-11 w-11 shrink-0'), 'h-11 w-11'), 'Sklad vajec', `${Nest.stored(state).length}/${Nest.STORE_MAX} vajec`)}
                        ${tile('album', Profile.icon('album', art('icons/topics/album.webp'), 'h-11 w-11'), 'Album sbírky', `${albumCount.have} objeveno`)}
                        ${Nest.isTajne(here()) ? '' : tile('decor', Profile.icon('vyzdoba', art(`${ART}/predmet-vlajecka.webp`), 'h-11 w-11'), 'Výzdoba', plural(Nest.decorOf(state, DECO_PLACE(here())).length, 'ozdoba', 'ozdoby', 'ozdob'))}
                        ${tile('helpers', Profile.icon('partak-strazce', helpersArt, 'h-11 w-11'), 'Parťák a strážce', esc(Skills.helpersLine(state)))}
                        ${tile('sit', art(`${ART}/pomocnik-babicka-sova.webp`), 'Hlídání', sit.active ? `Hlídá do ${shortDate(sit.active.to)}` : `Zdarma ještě ${sit.freeLeft}×${sit.items ? `, babičky ${sit.items}×` : ''}`, Nest.isTajne(here()) ? 'col-span-2 ' : '')}
                    </div>
                    ${tradeApi() ? `<div class="flex gap-1.5"><button type="button" data-menu="burza" class="${ROW} hn-burza-menu min-w-0 flex-1 !min-h-[2.75rem] !gap-2.5 !py-1 !pl-2">${img(BurzaUi.IMG.buy, 'h-9 w-9 shrink-0 object-contain')}<span class="min-w-0 flex-1"><span class="hn-ink block text-[14px] font-black leading-tight">Burza</span><span class="hn-ink-2 block wrap-anywhere text-[11px] font-semibold leading-snug">Nabídky, dražby, výměny a dárky</span></span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>${mudrlantBtn}</div>` : ''}
                    ${duelRow && prani.menuHtml() ? `<div class="flex gap-1.5"><div class="min-w-0 flex-1">${duelRow}</div>${prani.menuHtml()}</div>` : duelRow || prani.menuHtml(true)}
                    ${move ? row(`data-menu="move" data-to="${move.to}"`, '<span class="hn-disc flex h-10 w-10 shrink-0 items-center justify-center rounded-full"><i data-lucide="house" class="h-5 w-5"></i></span>', esc(move.title), esc(move.text)) : ''}
                    ${vychovaRow}
                    <p data-menu-profile class="${vychovaRow ? 'hn-pf-hide-short ' : ''}hn-ink-2 flex items-start gap-1.5 px-1 text-[11.5px] font-semibold leading-snug"><i data-lucide="info" class="hn-accent mt-0.5 h-3.5 w-3.5 shrink-0"></i><span>Jméno, schopnosti a karty tvora najdeš v jeho profilu. Klepni na jméno nad obrázkem.</span></p>
                    ${devMode ? `<div data-nest-dev-row class="rounded-2xl border-2 border-dashed border-amber-400/70 p-1">${row('data-menu="dev"', '<span class="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200"><i data-lucide="settings-2" class="h-5 w-5"></i></span>', 'Vývojář', 'Vejce, fáze, barvy, karty, čas a předměty na zkoušku')}</div>` : ''}
                </div>`, (event) => {
                const button = event.target.closest('[data-menu]');
                if (!button) return;
                const which = button.dataset.menu;
                if (which === 'items') openItems(true);
                else if (which === 'sklad') { deps.closeDialog(); marketTab = 'sklad'; open('market'); }
                else if (which === 'sit') openSit();
                else if (which === 'album') openAlbum();
                else if (which === 'helpers') openHelpers('pt');
                else if (which === 'decor') openDecor();
                else if (which === 'dev') openDev();
                else if (which === 'mudrlant') mudrlant.openMudrlant();
                else if (which === 'burza') openBurza();
                else if (which === 'prani') prani.open();
                else if (which === 'duel') duel.play();
                else if (which === 'vychova') vychova.open();
                else if (which === 'move') domovy.moveHome(hereId(load()), button.dataset.to);
            });
            step('menu', openMenu);
            // Správce (dev_admins): tlačítko Od Mudrlanta vedle Burzy, jakmile server odpoví
            if (tradeApi() && !mudrlant.adminKnown()) {
                mudrlant.checkAdmin().then(ok => {
                    if (ok && typeof document !== 'undefined' && document.querySelector('#dialog-overlay [data-nest-menu]') && !document.querySelector('#dialog-overlay [data-nest-mudrlant-row]')) openMenu();
                });
            }
        };
        // Soví les: voliéra a stránky, živé chování sov, poslání do lesa, stěhování a vypuštění (nest-les-ui.js)
        const {
            confirmRelease, confirmSend, finishPage, fitForest, forestHtml, forestLife, movePerch, nestLife, stopLife, turnPage, warmForestExt
        } = LesUi.create({
            ART, BTN, BTN_DANGER, BTN_SOFT, calm, CHIP, christmas, current, decorHtml, deps, dialog, esc, featherChip, fem, flap, forestSceneHtml, H1,
            img, isHome, kad, LES_EXT, owlCut, lesBg, lesExt, lesLight, liveOwlCut, load, Nest, now, nowMs, plural, pragueHour, prepWings, root,
            hlasy, ROOT, save, shadow, Skills, sound, SUB, thumb, timeOfDay, today, traitAttr, openProfile: (...args) => openProfile(...args),
            render: (...args) => render(...args), switchTo: (...args) => switchTo(...args), travel: (...args) => travel(...args),
            get busy() { return busy; }, set busy(value) { busy = value; }, get drag() { return pece.drag; }, set drag(value) { pece.drag = value; },
            get dragEnded() { return pece.dragEnded; }, set dragEnded(value) { pece.dragEnded = value; },
            get forestMove() { return forestMove; }, set forestMove(value) { forestMove = value; },
            get forestPage() { return forestPage; }, set forestPage(value) { forestPage = value; },
            get forestPick() { return forestPick; }, set forestPick(value) { forestPick = value; }, get sbirka() { return sbirka; },
            get kraj() { return kraj; }, set kraj(value) { kraj = value; }, get krajina() { return krajina; }, get obyvatele() { return obyvatele; },
            get par() { return par; }, get view() { return view; }, set view(value) { view = value; }
        });
        // Vložit vejce do prázdného hnízda: výběr ze skladu (i sovička, která čeká u babičky), jinak cesta do Tržnice
        // place: do hnízda (sovy a tvorové), nebo do Vánočního krmítka (jen Vánoční tvor); nabídka jen toho, co tam patří
        const openPickEgg = (place = 'nest') => {
            const state = load();
            const t = today();
            const krm = place === 'krmitko';
            // Jen to, co sem smí (Nest.canPlace): do hnízda vejce, mladé sovy a ptáci, do krmítka Vánoční tvor, do domova mláďata jeho
            // skupiny a hosté. Z hnízda na stromě jde vložit i vejce do Tajemného hnízda (oddíl 72): po klepnutí se ukáže tam
            const domov = Nest.isDomov(place);
            const tajne = !krm && !domov;
            const ids = [...Nest.waiting(state), ...Nest.stored(state)].filter(id => Nest.canPlace(state, state.c[id], place) || (tajne && !state.c[id].hatched && Nest.placeFor(state, state.c[id]) === Nest.CROWN) || (tajne && (Nest.ownHomeEgg(state.c[id]) ? Nest.placeFor(state, state.c[id]) : Nest.kindFor(state.c[id]) === 'tajne' && Nest.freeTajne(state, state.c[id]))));
            const rows = ids.map(id => {
                const c = state.c[id];
                const left = c.w === 'sklad' ? Nest.storeLeft(state, c, t) : null;
                return `<button type="button" data-pick="${esc(id)}" class="${ROW}">
                    ${thumb(c, 'hn-egg-pick h-11 w-11 shrink-0')}
                    <span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">${esc(c.hatched ? c.name : Nest.isSuperEgg(c.eg) ? Nest.eggName(c) : Nest.EGG_TIERS[Nest.eggTier(c)])}</span><span class="${Nest.isSuperEgg(c.eg) && !c.hatched ? 'hn-super-text' : 'hn-ink-2'} block text-[11.5px] font-semibold leading-snug">${c.w === 'wait' ? 'Čeká u babičky sovy' : Nest.isSuperEgg(c.eg) ? 'Super vzácné vejce' : `${esc(Nest.isNatural(c) ? 'Přírodní' : Nest.EGG_COLORS[c.eg.c])} · ${Nest.storeKeeps(c) ? 'nevychladne' : `ve skladu ještě ${daysText(left)}`}`}</span></span>
                    <span class="shrink-0 rounded-xl bg-brand-700 px-2.5 py-1.5 text-[12.5px] font-black text-white">Vložit</span>
                </button>`;
            }).join('');
            dialog(krm ? 'Vložit do krmítka' : place === Nest.CROWN ? 'Vložit do hnízda ve větvích' : domov ? `Od babičky: ${Nest.SITE_INFO[place].short}` : 'Vložit vejce do hnízda', `
                <div class="flex flex-col gap-2">
                    ${rows || (domov ? '<p data-pick-empty class="hn-panel hn-ink-2 rounded-2xl px-3 py-3 text-[13px] font-semibold leading-snug">U babičky sovy teď nikdo nečeká.</p>' : '') || (krm ? '<p data-pick-empty class="hn-panel hn-ink-2 rounded-2xl px-3 py-3 text-[13px] font-semibold leading-snug">Ve skladu není žádné vánoční vejce. Přináší ho o Vánocích Kvíz dne.</p>' : '<p data-pick-empty class="hn-panel hn-ink-2 rounded-2xl px-3 py-3 text-[13px] font-semibold leading-snug">Sklad je prázdný. Vejce koupíš v Tržnici za peříčka.</p>')}
                    ${krm || domov ? '' : `<button type="button" data-pick-market class="${rows ? BTN_SOFT : BTN} w-full">${img(`${ART}/ikona-trznice.webp`, 'h-6 w-6 object-contain')}Koupit vejce v Tržnici</button>`}
                </div>`, (event) => {
                if (event.target.closest('[data-pick-market]')) { deps.closeDialog(); marketTab = 'vejce'; open('market'); return; }
                const button = event.target.closest('[data-pick]');
                if (!button) return;
                const id = button.dataset.pick;
                const target = Nest.canPlace(load(), load().c[id], place) ? place : '';
                const tryIt = Nest.moveToNest(load(), id, today(), now(), target);
                if (!tryIt.ok) { deps.showToast(tryIt.reason); return; }
                deps.closeDialog();
                misto.ask(id, 'sklad', target, (to) => putEgg(id, to));
            });
        };
        // Do hnízda (vejce ze skladu, mládě od babičky, dospělý z lesa): výběr místa a otázka, když je obsazeno (nest-misto-ui.js, oddíl 108)
        const misto = MistoUi.create({
            BTN, BTN_SOFT, ROW, daysText, deps, dialog, domovy, esc, img, load, Nest, now, thumb, tod: () => timeOfDay(pragueHour()), today,
            get lastHome() { return lastHome; }
        });
        // Okno jména po vylíhnutí a tužkou v profilu: mládě hned, dospělý si 14 dní zvyká (nest-jmeno-ui.js, oddíl 41)
        const jmeno = JmenoUi.create({ BTN, BTN_SOFT, deps, esc, homeArt: (place) => domovy.placeIcon(place, 'h-14 w-14', timeOfDay(pragueHour())), img, load, Nest, now, owlPic, render: (...args) => render(...args), save, toast, today });
        const openName = (...args) => jmeno.openName(...args);
        // Průvodce při první návštěvě a po vylíhnutí, okno s prvním vejcem na Dnes (nest-pruvodce-ui.js, oddíl 42)
        const pruvodce = PruvodceUi.create({ busy: () => busy || Boolean(morph), calm, deps, here, isHome, load, Nest, openOffer, save, today });
        const openSklad = () => { marketTab = 'sklad'; open('market'); };
        // Jednorázová okna Novinka: Sklad vajec (přepravka ve scéně) a Burza pro každého, komu se ukazuje tlačítko Burzy (nest-ohlaseni-ui.js, oddíly 34 a 42)
        const ohlaseni = OhlaseniUi.create({
            BTN, BTN_SOFT, busy: () => busy || Boolean(morph), deps, dialog, here, img, isHome, load, Nest, pruvodce, save, today,
            openBurza: (...args) => openBurza(...args), openSklad: () => openSklad()
        });
        // Přání nových tvorů (oddíl 119): okno z Víc a jednou pozvánka
        const prani = PraniUi.create({ blockers: OhlaseniUi.BLOCKERS, BTN, busy: () => busy || Boolean(morph), deps, dialog, esc, here, img, isHome, Nest, pruvodce, ROW });
        // Výchova (oddíl 135): štítek po péči, oznámení, okno volby a řádek ve Víc (nest-vychova-ui.js)
        const vychova = VychovaUi.create({
            blockers: OhlaseniUi.BLOCKERS, BTN, BTN_SOFT, bublina, busy: () => busy || Boolean(morph), deps, dialog, here, isHome, load, Nest, pruvodce, ROW, save, step, thumb, today,
            duelTexts: (sp, masc) => duel.vychovaTexts(sp, masc)
        });
        // Přání dne (oddíl 137): bublina tvora ve scéně, okno s příběhem a poděkování (nest-prani-dne-ui.js)
        const praniDne = PraniDneUi.create({
            BTN, BTN_SOFT, busy: () => busy || Boolean(morph), calm, deps, dialog, feather, flyFeathers: pece.flyFeathers, here, hereId, load, Nest, openPhoto, root: () => root(), save, showTab, sound, thumb, today,
            pet: () => { const owl = root() && root().querySelector('[data-nest-creature="owl"]'); if (owl) petTap(owl); }
        });
        // Sbírka vzorů na vejce (oddíl 195, nest-vzory-ui.js)
        const vzory = VzoryUi.create({ BTN, BTN_SOFT, deps, dialog, eggImg, esc, feather, load, Nest, plural, save, sound, tint, today, render: (...args) => render(...args) });
        // Realistická vejce (oddíl 82): okno převzetí nového vejce a přemalování (nest-realvejce-ui.js)
        const realvejce = RealVejceUi.create({
            BTN, BTN_SOFT, busy: () => busy || Boolean(morph), deps, dialog, eggImg, esc, feather, here, img, isHome, load, Nest, plural, prepareSound: hlasy.prepare, pruvodce, save, sound,
            step, tint, today, render: (...args) => render(...args), openHome: (...args) => domovStavba.openHome(...args), openPatterns: (...args) => vzory.open(...args)
        });
        // Atlas vajec (oddíl 94): záložka v albu, zpět do alb karet vede štítek v záhlaví
        const atlas = AtlasUi.create({
            Binder, boxOf: LihnutiUi.boxOf, bozske, calm, deps, dialog, esc, img, load, Nest, step, tint, openAlbum: (...args) => openAlbum(...args)
        });
        // Karetní duel (nest-duel-ui.js): záložka v profilu, karta v albu a na Burze, okno Víc. Komu duel není, nevrací nic
        const duel = DuelUi.create({ BTN_SOFT, calm, deps, ROW });
        // Sbírka: album, parťák a strážce, profil tvora, karty, odhalení a Balíček karet (nest-sbirka-ui.js)
        const sbirka = SbirkaUi.create({
            Album, Binder, BTN, BTN_DANGER, BTN_SOFT, calm, Card, CardsUi, choosePlace: misto.choose, confirmRelease, confirmSell, confirmSend, deps, dialog, duel, step, eggImg, esc,
            feather, fem, isHome, lesBg, load, Nest, now, openLearn, openName, Pack, Photo, pragueHour, Profile, Reveal, root, save, shortDate,
            prepareSound: hlasy.prepare, Skills, sound, thumb, Tilt, timeOfDay, tint, toast, today, nextEvent: () => pece.nextEvent(), bring: (...args) => bring(...args), open: (...args) => open(...args),
            openCardTrade: (...args) => openCardTrade(...args), openDev: (...args) => openDev(...args), openGift: (...args) => openGift(...args),
            openSell: (...args) => openSell(...args), openTrade: (...args) => openTrade(...args), placeBlock: misto.block, putEgg: (...args) => putEgg(...args),
            openRepaint: (...args) => realvejce.openRepaint(...args), openTake: (...args) => realvejce.openTake(...args), openAtlas: (...args) => atlas.openAtlas(...args),
            render: (...args) => render(...args), tradeApi: (...args) => tradeApi(...args), openPedigree: (...args) => par.openPedigree(...args), vychova,
            get busy() { return busy; }, set busy(value) { busy = value; },
            get forestMove() { return forestMove; }, set forestMove(value) { forestMove = value; },
            get forestPage() { return forestPage; }, set forestPage(value) { forestPage = value; },
            get forestPick() { return forestPick; }, set forestPick(value) { forestPick = value; },
            get kraj() { return kraj; }, set kraj(value) { kraj = value; },
            get view() { return view; }, set view(value) { view = value; }
        });
        const { grantPack, openAlbum, openHelpers, openMemories, openPack, openPolish, openProfile, openReadProfile, openReveal, openStyles, packCount, packNews, revealCards, shotTabs } = sbirka;
        // Odměny za Karetní duel a Dobývání (nest-duel-odmeny-ui.js a nest-dobyvani-odmeny-ui.js, oddíl 114)
        const fromGames = { isHome, load, Nest, now, save, today, idle: () => !busy && Boolean(root()), view: () => view, render: (...args) => render(...args), offerChip: () => offerChip() };
        const duelOdmeny = DuelOdmenyUi.create({ ...fromGames, eggImg, img, Pack, packNews, superNews: (...args) => superNews(...args) });
        const conquestOdmeny = DobyvaniOdmenyUi.create(fromGames);
        // Výměny mezi hráči, výměna tvorů a karet a Burza (docs/SOVICKA.md oddíly 33, 33b a 34): nest-burza-ui.js createFlows
        const KartaUi = BurzaKarta ? BurzaKarta.create({ Binder, deps, duel, Nest, load, today }) : null;
        const { entryMarketSync, openBurza, openCardTrade, openGift, openSell, openTrade, tradeApi } = BurzaUi.createFlows({
            BalicekUi, BalickyUi, BTN, BTN_SOFT, BurzaFiltr, BurzaUi, cap, Card, deps, dialog, esc, feather, img, KartaUi, kindWord, load, Nest, now, ObsahUi, openAlbum, openProfile, openReadProfile, plural, PomuckyUi, ROW, RozbaleniUi, save,
            shortDate, SmenaUi, sound, thumb, tint, today, openStyles: (...args) => openStyles(...args), render: (...args) => render(...args),
            get prof() { return sbirka.prof; }, set prof(value) { sbirka.prof = value; }
        });
        // Od Mudrlanta: dárek a nabídka na burze od správce, přehled a Poslat do mého účtu ze zkoušky (nest-mudrlant-ui.js)
        const mudrlant = MudrlantUi.create({ BalicekUi, BalickyUi, BTN, BTN_SOFT, Card, deps, eggImg, esc, feather, img, KartaUi, load, Nest, ObsahUi, plural, PomuckyUi, RozbaleniUi, thumb, tint, today });
        // Vývojář: nástroje na zkoušku (nest-dev-ui.js)
        const { openDev } = DevUi.create({
            Album, Card, deps, eggImg, esc, here, hereId, isHome, load, mudrlant, Nest, now, openPolish, openReveal, owlPic, save, takeOver: (...args) => realvejce.openTake(...args), tint, today,
            render: (...args) => render(...args), get devCrack() { return devCrack; }, set devCrack(value) { devCrack = value; },
            get devXmas() { return devXmas; }, set devXmas(value) { devXmas = value; },
            get view() { return view; }, set view(value) { view = value; }
        });
        // Páry v lese, okno Rodokmen, novinka o vejci od páru a návštěvy rodičů v hnízdě (nest-par-ui.js)
        const par = ParUi.create({
            BTN, BTN_SOFT, calm, cut, deps, dialog, step, eggImg, esc, img, load, Nest, now, save, sceneMask, thumb, toast, today,
            render: (...args) => render(...args), get busy() { return busy; }
        });
        // ----- Líhnutí (vrchol hry): 1. vejce se zatřese a postupně praská (praskliny 1–3), 2. vršek skořápky a úlomky odletí,
        // 3. záblesk, jiskry a padající peříčka, 4. holátko se vyklube (s přestřelením), protřepe se a poprvé mrkne, spodní skořápka
        // se sesune a zmizí, 5. pak jméno. Při „omezit pohyb“ jen prolínání (praskliny, holátko, záblesk), bez třesení a letu.
        // Animace je v nest-lihnuti-ui.js (play), tady stav hry. -----
        // Volba před líhnutím (oddíl 120): nechat vejce dozrát, nebo mu pomoct ven hned
        const askRipe = () => {
            const T = Nest.ZRANI_TEXTS;
            dialog(T.title, `
                <div data-egg-ask class="flex flex-col gap-3">
                    <p class="hn-ink text-[15px] font-bold leading-snug">${esc(T.ask)}</p>
                    <p class="hn-ink-2 text-[14px] font-semibold leading-snug">${esc(T.choice)}</p>
                    <button type="button" data-egg-ripe class="${BTN}">${esc(T.wait)}</button>
                    <button type="button" data-egg-help class="${BTN_SOFT}">${esc(T.help)}</button>
                </div>`, (event) => {
                if (event.target.closest('[data-egg-help]')) { deps.closeDialog(); hatchNow(true); return; }
                if (!event.target.closest('[data-egg-ripe]')) return;
                const result = Nest.ripen(load(), today(), here());
                deps.closeDialog();
                if (result.ok) { save(result.state); toast(T.ripe); }
                render();
            });
        };
        const hatchNow = (helped = false) => {
            if (busy) return;
            const state = load();
            const id = hereId(state);
            if (!id || !Nest.hatchReady(state.c[id])) return;
            // Vejce věků se napřed zeptá, jestli ho nechat dozrát (nest-zrani.js, oddíl 120)
            if (!helped && Nest.eggAsks(state.c[id])) { askRipe(); return; }
            const result = Nest.hatch(state, today(), '', now(), here());
            if (!result.ok) return;
            busy = true;
            const c = result.state.c[id];
            const stage = deps.appContent.querySelector('[data-nest-stage]');
            const spot = stage && stage.querySelector('[data-nest-creature]');
            // Mládě, které se hodí do volného domova, se po vylíhnutí hned přestěhuje (oddíl 72, Nest.hatch: moved): ukáže se domov
            const finish = () => {
                busy = false;
                save(result.state);
                // Teprve teď se ukáže, kde mládě bydlí: scéna jeho domova a řádek v okně jména (domovy.hatchHome)
                if (result.moved && isHome(result.moved)) { view = result.moved; lastHome = view; }
                // Kukaččí vejce (oddíl 82): z realistického vejce se vylíhl vzácnější tvor, než ukazoval vzhled
                if (result.cuckoo) deps.showToast(Nest.REAL_TEXTS.cuckoo);
                render();
                openName(id, true, result.sleep, null, domovStavba.hatchLine(result.state, id) || domovy.hatchHome(result.state, result));
            };
            if (!spot) { finish(); return; }
            const look = Nest.lookOf(c);
            hlasy.prepareVoice(look);
            lihnuti.play({ stage, spot, c, still: calm(), done: finish,
                sound: (part) => { if (part === 'prasklina') sound('vejce-prasklina'); else if (part === 'mlade') hlasy.voice(look); else hlasy.hatch(Nest.isSuperSp(c.sp) || Nest.isLegendSp(c.sp)); } });
        };

        // Přechody: Hnízdo ↔ Soví les, krmítko ↔ Soví les, posun a přejetí mezi hnízdy (nest-prechody-ui.js)
        const prechody = PrechodyUi.create({
            ART, calm, current, deps, entryMarketSync, fitScene, here, img, isHome, kad, lesBg, lesLight, levels, load, Nest, nestHtml, nowMs, owlCut,
            panoBg, placeScene, pragueHour, root, showEvents, shownPlaces, timeOfDay, tint, today, render: (...args) => render(...args),
            get busy() { return busy; }, set busy(value) { busy = value; }, get dropIn() { return dropIn; }, set dropIn(value) { dropIn = value; },
            get forestPage() { return forestPage; }, set forestPage(value) { forestPage = value; },
            get invOf() { return invOf; }, set invOf(value) { invOf = value; },
            get invTab() { return invTab; }, set invTab(value) { invTab = value; },
            get lastHome() { return lastHome; }, set lastHome(value) { lastHome = value; },
            get pendingEvents() { return pendingEvents; }, set pendingEvents(value) { pendingEvents = value; },
            get view() { return view; }, set view(value) { view = value; }
        });
        const { finishSlide, finishTrip, preDrop, preSchedule, preloadSwitch, preloadTrip, switchTo } = prechody;
        // Přímá cesta dub ↔ Soví les
        const travel = (to, owl) => { if (to === 'forest') { kraj = 'les'; cameFrom = ''; } prechody.travel(to, owl); };
        // Krajina z dálky a let kamery na místa a k hnízdům (nest-krajina-ui.js), řádek tlačítek a okno Obyvatelé (nest-obyvatele-ui.js)
        const krajina = KrajinaUi.create({
            ART, BTN, calm, CHIP, current, deps, entryMarketSync, plural, esc, featherChip, finishPage, H1, img, isHome, kad, lesBg, lesExt, load, Nest, pragueHour, ROOT, SCENE_BTN,
            shownPlaces, SUB, timeOfDay, tint, today, travel, render: (...args) => render(...args), root: () => root(),
            get cameFrom() { return cameFrom; }, set cameFrom(value) { cameFrom = value; }, get obyvatele() { return obyvatele; },
            get forestMove() { return forestMove; }, set forestMove(value) { forestMove = value; },
            get forestPage() { return forestPage; }, set forestPage(value) { forestPage = value; },
            get forestPick() { return forestPick; }, set forestPick(value) { forestPick = value; },
            get kraj() { return kraj; }, set kraj(value) { kraj = value; },
            get lastHome() { return lastHome; }, set lastHome(value) { lastHome = value; },
            get view() { return view; }, set view(value) { view = value; }
        });
        const obyvatele = ObyvateleUi.create({ ART, BTN, BTN_SOFT, current, deps, dialog, esc, img, load, Nest, plural, save, sound, step, thumb, today, render: (...args) => render(...args), visit: (id) => krajina.visit(id) });
        // Pohlazení klepnutím na tvora nebo na jeho přání (nest-prani-dne-ui.js)
        const petTap = (button) => {
            const state = load();
            const id = hereId(state);
            if (!id || held(button)) return;
            if (!state.c[id].hatched) { sound('vejce-tuk'); react('pet'); return; }
            petSave(id);
            if (!petOwl(button)) { hlasy.touch(lookHere()); react('pet'); }
        };
        // ----- Navigace -----
        const render = () => {
            if (view !== 'market' || marketTab !== 'sklad') sklad.leave();
            // Prázdné Vánoční krmítko se nenabízí (Nest.krmitkoShown): kdo by do něj zamířil (zpět z Tržnice), skončí v hnízdě v dubu
            if (view === 'krmitko' && !Nest.krmitkoShown(load())) { view = 'nest'; lastHome = 'nest'; }
            // Domov, který hráč nemá (oddíl 72), se taky nenabízí
            if ((Nest.isDomov(view) || Nest.isTajne(view)) && !Nest.domovShown(load(), view)) { view = 'nest'; lastHome = 'nest'; }
            // Místo v krajině, kde už nikdo nebydlí (poslední obyvatel odešel), se neukazuje
            if (view === 'forest' && kraj !== 'les' && !Nest.forest(load(), kraj).length) { kraj = 'les'; forestPage = 0; forestPick = ''; view = krajina.open(load()) ? 'krajina' : 'forest'; }
            if (view === 'krajina') {
                const seen = Nest.seeHint(load(), 'krajina', today());
                if (seen.ok && seen.state && !Nest.hintSeen(load(), 'krajina')) save(seen.state);
                paint(krajina.krajinaHtml(), 'krajina');
            } else if (view === 'forest') paint(forestHtml(), 'forest');
            else if (view === 'market') {
                if (marketTab === 'sklad') sklad.look(current());
                paint(marketHtml(), 'market'); watchShop(root());
            }
            else if (isHome(view) && view !== 'nest') paint(nestHtml(view), view);
            else paint(nestHtml(), 'nest');
        };
        const open = (name = 'nest') => {
            const state = load();
            if (!Nest.started(state)) {
                const unsure = deps.unsure && deps.unsure();
                if (unsure) { deps.showToast(unsure.toast); return; }
                if (Nest.offerDue(state, today(), deps.played && deps.played())) { openOffer(); return; }
                if (name === 'nest') { deps.showToast(`Hnízdo zatím nemáš. ${state.offer.n ? 'Mudrlant ti vejce zase brzy nabídne.' : `Mudrlant ti nabídne vejce, až odpovíš na ${Nest.OFFER_AFTER_ANSWERS} otázek.`}`); return; }
            }
            view = name;
            if (name === 'forest') { kraj = 'les'; cameFrom = ''; }
            if (isHome(name)) lastHome = name;
            duel.start(() => sbirka.duelReady());
            if (deps.touch) deps.touch();
            render();
            entryMarketSync();
        };
        const leave = () => { bublina.clear(); praniDne.finish(); pruvodce.finish(); ohlaseni.finish(); prani.finish(); vychova.finish(); realvejce.finish(); finishTrip(); krajina.finish(); krajina.forget(); finishSlide(); preDrop(); prechody.preBack = null; finishPage(); stopLife(); view = null; stopMorph(); busy = false; forestMove = ''; deps.renderHome(); };
        // Zpět (šipka v hlavičce, Zpět v telefonu): o jeden krok; v lese nejdřív zruší stěhování, pak výběr tvora (kartička dole)
        const back = () => { if (morph) { stopMorph(); return; } if (busy) return; if (view === 'forest' && forestMove) { forestMove = ''; render(); return; } if (view === 'forest' && forestPick && deps.appContent.querySelector('[data-forest-card]')) { forestPick = ''; render(); return; } if (view === 'forest') { finishPage(); if (kraj !== 'les' || cameFrom === 'krajina') krajina.fly({ view: 'krajina' }); else travel('nest'); } else if (view === 'krajina') krajina.home(); else if (view === 'market') { view = lastHome; render(); } else if (isHome(view) && view !== 'nest') switchTo('nest', -1); else leave(); };
        const place = () => ({ icon: 'bird', img: view === 'market' ? 'hnizdo/ikona-trznice' : 'hnizdo/ikona-hnizdo', text: view === 'forest' ? Nest.Kraje.KRAJE[kraj].name : view === 'krajina' ? 'Krajina' : view === 'market' ? 'Tržnice' : view === 'krmitko' ? 'Vánoční krmítko' : isHome(view) && view !== 'nest' ? Nest.SITE_INFO[view].name : 'Hnízdo' });
        // Kam vede řádek na Dnes: tam, kde dnes něco čeká (krmítko, další hnízdo), jinak do hnízda v dubu
        const rowPlace = () => { const row = home(); return row && isHome(row.place) ? row.place : 'nest'; };

        const MINIGAMES = ['retezovka', 'skladacka', 'razeni', 'vahy', 'hadej-co', 'hadej-kde', 'tajemna'];
        // Záznam z her pro schopnosti (app.js nestNote): správná odpověď (kapky v tématu, Moudrost), dohraná odvážná hra (Odvaha)
        const note = (kind, ctx = {}) => {
            try {
                const state = load();
                const result = Nest.note(state, kind, { today: today(), ...ctx });
                if (result.changed) save(result.state);
                return result.learned;
            } catch (error) { return []; }
        };
        // Správná odpověď v kterékoli hře (app.js nestStar): hvězda dne na božských vejcích (oddíl 180). Otevřené Hnízdo se překreslí
        const star = () => { try { const text = bozske.star(); if (text && isHome(view)) refresh(); return text; } catch (error) { return ''; } };
        // Nápověda parťáka v tréninku (app.js jen tam, kde Nest.hintAllowed): co umí v tématu, obrázek a použití.
        // outside = trénink (ne Kvíz dne): s Moudrostí 4 i příbuzná témata, s 5 každé (oddíl 47)
        const hint = (topic, outside = false) => {
            try {
                const info = Nest.hintInfo(load(), topic, today(), { outside: outside === true });
                return info ? { ...info, art: Nest.owlArt(info.look, Math.max(1, info.phase)) } : null;
            } catch (error) { return null; }
        };
        const useHint = (topic, outside = false) => {
            const result = Nest.useHint(load(), topic, today(), { outside: outside === true });
            if (result.ok) save(result.state);
            return result;
        };
        // Přivolat parťáka v tréninku (partak-rada-ui.js, oddíl 47): kdo radí (s obrázkem) a zápis otázky, ve které se spletl
        const advisor = (topic, key) => {
            try {
                const state = load();
                const info = Nest.advisorInfo(state, topic, key, today());
                return info ? { ...info, seed: state.seed || '', day: today(), art: (expr) => Nest.owlArt(info.look, Math.max(1, info.phase), expr) } : null;
            } catch (error) { return null; }
        };
        const advisorMiss = (id, key) => { try { const result = Nest.rememberMiss(load(), id, key, today()); if (result.ok) save(result.state); return result.ok; } catch (error) { return false; } };
        // Odměna z dohrané hry (app.js volá na konci hry); vrací udělenou odměnu, nebo null
        const reward = (game, ctx = {}) => {
            try {
                const loaded = load();
                if (!Nest.started(loaded)) return null;
                // Minihry dne se počítají do Hravosti (oddíl 23)
                const noted = MINIGAMES.includes(game) ? Nest.note(loaded, 'minihra', { today: today() }) : null;
                const state = noted && noted.changed ? noted.state : loaded;
                const result = Nest.reward(state, game, { today: today(), seed: deps.seed ? deps.seed() : '', now: now(), ...ctx });
                if (result.state !== loaded) save(result.state);
                if (!result.grant) return null;
                const g = result.grant;
                // Super vzácná a sváteční vejce (result.eggs) oslaví app.js (ctx.celebrate), jinak je ohlásí hláška
                const eggs = (result.eggs || []).map(egg => superNews(result.state, egg));
                const parts = Object.entries(g.i || {}).map(([id, n]) => `${Nest.ITEMS[id].name}${n > 1 ? ` ×${n}` : ''}`);
                if (g.e && !eggs.some(egg => egg.id === g.e)) parts.push('vzácné vejce');
                if (g.f) parts.push(`${g.f} peříček`);
                if (parts.length && !ctx.quiet) {
                    const title = game === 'kviz' ? 'Denní balíček do Hnízda' : game === 'vikend' ? 'Víkendový balíček do Hnízda' : 'Do Hnízda';
                    if (!rewardPop(title, g)) { if (deps.showToast) deps.showToast(`${title}: ${parts.join(', ')}`); }
                }
                // Vzácné vejce za sérii se nevešlo do plného skladu: počká (nest-serie.js, oddíl 107)
                if (result.waits && result.waits.length && deps.showToast && !ctx.quiet) deps.showToast(Nest.streakWaitText(result.waits[0]));
                if (eggs.length && deps.showToast && !ctx.celebrate && !ctx.quiet) deps.showToast(eggs.map(egg => `${egg.title}: ${egg.name}`).join(' · '));
                // Balíček karet za sérii 365 dní (oddíl 32): oslavu ukáže app.js
                const packs = (result.packs || []).map(key => packNews(result.state, key)).filter(Boolean);
                if ((eggs.length || packs.length) && isHome(view) && root() && !busy) render();
                return { ...g, eggs, packs };
            } catch (error) { return null; }
        };
        // Odměna ze hry s ikonkami (přání hráče: hned vidět, co přesně přišlo): malá karta dole nad lištou, věci v ní naskočí jedna po
        // druhé (fronta ikonek s počtem), po chvíli zmizí, klepnutí ji zavře hned. Další odměna nahradí předchozí. Bez DOMu vrací false
        // (pak stačí textová hláška). Žádné inline styly (CSP): zpoždění naskočení přes style.setProperty.
        const POP_MS = 3600;
        let popTimer = 0;
        const rewardPop = (title, g) => {
            if (typeof document === 'undefined' || !document.body) return false;
            const list = Object.entries(g.i || {}).filter(([id]) => Nest.ITEMS[id]).map(([id, n]) => ({ src: Nest.itemArt(id), n, name: Nest.ITEMS[id].name }));
            if (g.e) list.push({ src: `${ART}/vejce-perite.webp`, n: 1, name: 'Vzácné vejce' });
            if (g.f) list.push({ src: `${ART}/pericko.webp`, n: g.f, name: plural(g.f, 'peříčko', 'peříčka', 'peříček'), feather: true });
            if (!list.length) return false;
            const old = document.getElementById('nest-reward-pop');
            if (old) old.remove();
            clearTimeout(popTimer);
            const box = document.createElement('div');
            box.id = 'nest-reward-pop';
            box.setAttribute('role', 'status');
            box.className = 'hn-reward-pop fixed bottom-24 left-1/2 z-[70] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl bg-white/95 px-3 py-2 text-center shadow-xl ring-1 ring-amber-200 dark:bg-slate-800/95 dark:ring-slate-600';
            const shown = list.slice(0, 8);
            box.innerHTML = `<p class="text-xs font-bold text-amber-800 dark:text-amber-200">${esc(title)}</p>
                <div class="mt-1 flex flex-wrap items-end justify-center gap-1.5">${shown.map((x, i) => `<span class="hn-reward-item relative inline-flex h-11 w-11 items-center justify-center" data-pop-i="${i}" title="${esc(x.name)}"><img src="${esc(x.src)}" alt="" draggable="false" class="h-full w-full object-contain">${x.n > 1 ? `<span class="absolute -bottom-0.5 -right-1 rounded-full bg-amber-500 px-1 text-[0.65rem] font-bold leading-4 text-white">×${x.n}</span>` : ''}</span>`).join('')}</div>
                <span class="sr-only">${esc(list.map(x => (x.n > 1 && !x.feather ? `${x.name} ×${x.n}` : x.name)).join(', '))}</span>`;
            box.querySelectorAll('[data-pop-i]').forEach(el => el.style.setProperty('--hn-pop-delay', `${0.12 + Number(el.dataset.popI) * 0.11}s`));
            const close = () => { clearTimeout(popTimer); box.classList.add('hn-reward-pop-out'); setTimeout(() => box.remove(), 260); };
            box.addEventListener('click', close);
            document.body.appendChild(box);
            popTimer = setTimeout(close, POP_MS + shown.length * 110);
            return true;
        };
        // Oslava super vzácného vejce: nadpis podle důvodu (série, štěstí, svátek, lepší věc, turnaj), text s nápovědou, obrázek vejce
        const superNews = (state, egg) => {
            const eg = Nest.eggLook(state.c[egg.id]);
            const shape = Nest.EGG_SHAPES[eg.s];
            const [kind, streak] = egg.key && /^(dnes-)?serie\|/.test(egg.key) ? [egg.key.split('|')[0], egg.days] : ['', ''];
            const game = kind === 'dnes-serie' ? 'Dnešních otázek' : 'Kvízu dne';
            // Vzácné vejce za 30, 60, 90 a dalších dní série (není super vzácné): nadpis, sklad a kdy přijde další
            if (!Nest.isSuperEgg(eg)) return { id: egg.id, why: egg.why, name: Nest.eggName(state.c[egg.id]), title: `Vzácné vejce za ${streak} dní ${game}`, text: `${Nest.eggName(state.c[egg.id])} čeká ve skladu v Hnízdě.${egg.next ? ` Další tě čeká na ${egg.next}. dni série.` : ''}`, art: eggImg(eg, 'h-20 w-20 -my-4 shrink-0 drop-shadow-lg') };
            const title = egg.why === 'svatek' ? `${shape.name} k svátkům`
                : streak ? `${Nest.eggTierName(state.c[egg.id])} za ${streak} dní ${game}`
                : `${Nest.eggTierName(state.c[egg.id])}!`;
            // Vánoční vejce jde rovnou do Vánočního krmítka (dospělý obyvatel krmítka se přestěhoval do lesa), s dvěma dečkami
            const moved = egg.moved && state.c[egg.moved] ? state.c[egg.moved] : null;
            // Super vzácné vejce se zahřívá v Tajemném hnízdě (oddíl 72), kde bude tvor bydlet, ukáže až líhnutí
            const home = Nest.kindFor(state.c[egg.id]);
            const text = egg.place === 'krmitko'
                ? `${shape.name} je ve Vánočním krmítku v Hnízdě, hned vedle hnízda. Mudrlant k němu přidal 2 dečky na zahřátí.${moved ? ` ${moved.name || 'Hýlek'} teď bydlí ${Nest.krajWord(moved.sp, 'kde')}.` : ''} ${Nest.eggHint(state.c[egg.id])}`
                : Nest.isTajne(egg.place) || Nest.isDomov(egg.place)
                    ? `${shape.name} je rovnou ${domovy.homeAt(egg.place)}. Mudrlant k němu přidal 2 dečky na zahřátí. ${shape.hint}`
                    : home === 'krmitko'
                        ? `${shape.name} čeká ve skladu v Hnízdě, dokud krmítko nebude volné. Nikdy nevychladne. ${Nest.eggHint(state.c[egg.id])}`
                        : `${shape.name} čeká ve skladu v Hnízdě a nikdy nevychladne. ${shape.hint}`;
            return { id: egg.id, why: egg.why, name: shape.name, title, text, art: eggImg(eg, 'h-20 w-20 -my-4 shrink-0 drop-shadow-lg') };
        };

        // Umístění v turnaji (app.js volá po skončení turnaje): vítěz často vzácné vejce do skladu, jinak peříčka; vrací odměnu, nebo null
        const tournament = (ctx = {}) => {
            try {
                const state = load();
                if (!Nest.started(state)) return null;
                const result = Nest.tournamentReward(state, { today: today(), seed: deps.seed ? deps.seed() : '', now: now(), ...ctx });
                if (!result.grant) return null;
                save(result.state);
                const g = result.grant;
                const where = g.place === 1 ? 'Za vítězství v turnaji' : `Za ${g.place}. místo v turnaji`;
                // Vejce oslaví app.js (ctx.celebrate, obrázek vejce v art), jinak stačí hláška
                const eg = g.e ? Nest.eggLook(result.state.c[g.e]) : null;
                // Kde vejce je: ve skladu, nebo rovnou v Tajemném hnízdě (oddíl 72: g.home); at do vět „… čeká ve skladu v Hnízdě“
                const at = g.e && Nest.isTajne(g.home) ? `je ${domovy.homeAt(g.home)}` : 'čeká ve skladu v Hnízdě';
                if (deps.showToast && !(g.e && ctx.celebrate)) deps.showToast(g.e ? `${where}: ${g.super ? `super vzácné vejce (${Nest.eggName(eg)})` : 'vzácné vejce'} ${Nest.isTajne(g.home) ? domovy.homeAt(g.home) : 'do skladu v Hnízdě'}` : `${where}: ${g.f} peříček do Hnízda`);
                if (isHome(view) && root() && !busy) render();
                return { ...g, at, name: eg ? Nest.eggName(result.state.c[g.e]) : '', hint: g.super ? Nest.EGG_SHAPES[eg.s].hint : '', art: eg ? eggImg(eg, 'h-20 w-20 -my-4 shrink-0 drop-shadow-lg') : '' };
            } catch (error) { return null; }
        };

        // Truhla Mudrlanta nebo Zlatá truhla (app.js po otevření): tu a tam vejce do skladu v Hnízdě; vrací odměnu, nebo null
        const chest = (ctx = {}) => {
            try {
                const state = load();
                if (!Nest.started(state)) return null;
                const result = Nest.chestReward(state, { today: today(), seed: deps.seed ? deps.seed() : '', now: now(), ...ctx });
                if (!result.grant) return null;
                save(result.state);
                const g = result.grant;
                const eg = g.e ? Nest.eggLook(result.state.c[g.e]) : null;
                if (isHome(view) && root() && !busy) render();
                if (g.pattern) return { ...g, ...patternLook(g.pattern) };
                // Kde vejce je (oddíl 72: super vzácné vejce rovnou v Tajemném hnízdě); app.js: „<jméno> <at>.“
                const at = g.e && Nest.isTajne(g.home) ? `je ${domovy.homeAt(g.home)}` : 'čeká ve skladu v Hnízdě';
                return { ...g, at, name: eg ? Nest.eggName(result.state.c[g.e]) : '', decoName: g.deco ? Nest.ITEMS[g.deco].name : '', art: eg ? eggImg(eg, 'h-20 w-20 -my-4 shrink-0 drop-shadow-lg') : g.pack && Pack ? Pack.packIcon('zlata', 'h-20 w-[3.6rem] -my-4 shrink-0 drop-shadow-lg') : '' };
            } catch (error) { return null; }
        };

        // Vzor na vejce pro oslavu: název a obrázek vejce s ním
        const patternLook = (id) => ({ name: vzory.nameOf(id), art: eggImg({ s: vzory.shapeOf(id), c: 'kremova', n: 1 }, 'h-20 w-20 -my-4 shrink-0 drop-shadow-lg') });
        // Vzory za Mistrovství témat (app.js po odpovědi a na úvodu, oddíl 195): { téma: hvězdičky }, vrací nově získané [{ name, topic, art }]
        const topicPatterns = (stars) => {
            try {
                const state = load();
                if (!Nest.started(state)) return [];
                const result = Nest.topicPatterns(state, stars, today());
                if (!result.ids.length) return [];
                save(result.state);
                return result.ids.map(id => ({ ...patternLook(id), topic: Nest.Vzory.PATTERNS[id].topic }));
            } catch (error) { return []; }
        };

        // Půlnoční výzva (app.js po splněné výzvě): Novoroční vejce jednou za Silvestr do prázdného hnízda, jinak do skladu; vrací odměnu, nebo null
        const midnight = (ctx = {}) => {
            try {
                const result = Nest.midnightReward(load(), { today: today(), now: now(), ...ctx });
                if (!result.grant) return null;
                save(result.state);
                const eg = Nest.eggLook(result.state.c[result.grant.id]);
                if (isHome(view) && root() && !busy) render();
                // where: kde vejce je, když nešlo do skladu (hnízdo, nebo Tajemné hnízdo z oddílu 72)
                const where = result.grant.place === 'sklad' ? '' : Nest.whereOf(result.grant.place);
                return { ...result.grant, where, name: Nest.eggName(result.state.c[result.grant.id]), hint: Nest.eggHint(result.state.c[result.grant.id]), art: eggImg(eg, 'h-20 w-20 -my-4 shrink-0 drop-shadow-lg') };
            } catch (error) { return null; }
        };
        const midnightDone = (season) => { try { return Nest.midnightDone(load(), season); } catch (error) { return false; } };
        const actions = {
            'nest-open': () => open(rowPlace()),
            // Dárek pro tebe (řádek na Dnes z gift-notice.js, upozornění ./?hnizdo=dary): Burza › Kamarádi › Dárky, s Hnízdem nad ním
            'nest-gifts': () => { if (view === null && Nest.started(load())) open(rowPlace()); openBurza('friends', { friends: 'gifts' }); },
            // Tip od Mudrlanta Na Burzu (tips.js, akce burza): Burza › Nabídky, s Hnízdem nad ním
            'nest-burza': () => { if (view === null && Nest.started(load())) open(rowPlace()); openBurza('buy'); },
            // Neotevřený balíček karet (oddíl 32): cedulka vpravo nahoře ve scéně
            'nest-pack': () => openPack(),
            // Cedulka na scéně: posun k dalšímu místu (zprava), nebo zpátky (zleva) podle pořadí míst Nest.HOMES
            'nest-switch': (button) => { const to = isHome(button.dataset.to) ? button.dataset.to : 'nest'; if (deps.touch) deps.touch(); switchTo(to, placeIndex(to) > placeIndex(here()) ? 1 : -1); },
            'nest-build': () => openBuild(),
            'nest-build-home': (button) => domovStavba.openHome(button.dataset.home, button.dataset.kid),
            // Speciální domovy (oddíl 72): cedulka Všechna místa (okno s mřížkou míst) a Přestěhovat sem (host z hnízda do domova)
            'nest-places': () => { const state = load(); domovy.openPlaces(state, here(), shownPlaces(state), (p) => placeDue(state, p), timeOfDay(pragueHour()), (to) => switchTo(to, placeIndex(to) > placeIndex(here()) ? 1 : -1)); },
            'nest-move-home': (button) => domovy.moveHome(button.dataset.id, button.dataset.to),
            // Oddíl 37: rodič na návštěvě v hnízdě (pozdrav, někdy dárek)
            'nest-visit': (button) => par.visitTap(button),
            'nest-offer': () => openOffer(),
            // Inventář pod scénou: záložka (bez překreslení scény), karta věci (klepnutí = záloha přetažení), koupě chybějící věci
            'nest-tab': (button) => showTab(button.dataset.tab),
            'nest-use': (button) => useCard(button),
            'nest-buy-item': (button) => { if (buyNow(button.dataset.item)) render(); },
            'nest-pet': (button) => petTap(button),
            'nest-deco': (button) => OzdobyMista.klepni(button, klidne()),
            // Přání dne (oddíl 137): klepnutí na bublinu tvora
            'nest-prani-dne': () => praniDne.tap(),
            'nest-hatch': () => hatchNow(),
            'nest-menu': () => openMenu(),
            'nest-photo': () => openPhoto(),
            // Krajina z dálky a odtud na místo nebo k hnízdu
            'nest-land-open': () => { forestPick = ''; forestMove = ''; finishPage(); krajina.fly({ view: 'krajina' }); },
            'nest-land-pick': (button, event) => krajina.pick(button, event),
            'nest-land': (button) => { if (button.dataset.home) krajina.fly({ view: button.dataset.home }); else krajina.fly({ view: 'forest', kraj: button.dataset.kraj }); },
            'nest-folk': () => obyvatele.openFolk(),
            'nest-gifts-all': () => obyvatele.claimAll(),
            'nest-learn': (button) => openLearn(button.dataset.id),
            'nest-forest': () => { forestPick = ''; if (view === 'nest' && root()) travel('forest'); else if (isHome(view) && root()) switchTo('forest', 1); else open('forest'); },
            'nest-market': (button) => { if (button && button.dataset.tab) marketTab = button.dataset.tab; open('market'); },
            'nest-patterns': () => vzory.open({ tab: 'koupit' }),
            'nest-sklad': () => openSklad(),
            'nest-market-tab': (button) => { marketTab = button.dataset.tab; render(); },
            'nest-market-cat': (button) => { marketCat = button.dataset.cat; render(); },
            'nest-buy': (button) => confirmBuy(button.dataset.item),
            'nest-sell-item': (button) => { sellPick = null; confirmSellItem(button.dataset.item); },
            'nest-buy-egg': (button) => confirmBuyEgg(button.dataset.offer),
            // Ze skladu do hnízda: kam a jestli vyměnit, řeší nest-misto-ui.js
            'nest-to-nest': (button) => misto.choose(button.dataset.id, 'sklad', (target) => putEgg(button.dataset.id, target)),
            'nest-sell': (button) => confirmSell(button.dataset.id),
            // Profil tvora: jméno nad scénou v hnízdě, vejce ve skladu (Tržnice)
            'nest-profile': (button) => openProfile(button.dataset.id),
            'nest-sit-end': () => openSit(),
            'nest-owl': (button) => {
                const id = button.dataset.id;
                if (forestMove) { if (id !== forestMove) movePerch(Number(button.dataset.slot)); return; }
                if (held(button)) return;
                // Rychlé další klepnutí na tutéž sovu (do Nest.PET_DECAY jako při hlazení v hnízdě) jen hladí a profil znovu
                // neotvírá; profil otevře jen první klepnutí, nebo klepnutí po delší pauze (hlášení hráče 2. 12. 2026)
                const prevCombo = combos.get(id);
                const gap = prevCombo ? tapMs() - prevCombo.at : -1;
                const rapid = gap >= 0 && gap <= Nest.PET_DECAY;
                const late = rapid && gap > OWL_LATE_TAP && owlProfileTimer !== null;
                petSave(id);
                // Klepnutí sovu pohladí, vybere (kartička dole s Dárkem a Do hnízda) a otevře její profil; další klepnutí na tutéž sovu
                // už les nepřekreslují (reakce se stupňují), podržení jen hladí
                if (forestPick !== id || !deps.appContent.querySelector('[data-forest-card]')) { forestPick = id; render(); }
                const again = deps.appContent.querySelector(`[data-action="nest-owl"][data-id="${id}"]`);
                if (again) { again.classList.add('hn-picked'); petOwl(again); }
                // Profil až po krátké pauze: dvojité a další rychlé klepnutí ho zruší, sova jen poskočí jako v hnízdě
                // (přání hráče 20. 12. 2026). Jedno klepnutí profil otevře jako dřív. Na pomalém telefonu může profil z předchozího
                // klepnutí ještě čekat, i když měl dávno být otevřený: další klepnutí ho nechá otevřít (late)
                if (late) return;
                clearTimeout(owlProfileTimer);
                owlProfileTimer = null;
                if (rapid) return;
                owlProfileTimer = setTimeout(() => {
                    owlProfileTimer = null;
                    if (view === 'forest' && forestPick === id && !forestMove) openProfile(id);
                }, OWL_DOUBLE_TAP);
            },
            'nest-gift': (button) => {
                const result = Nest.claimGift(load(), button.dataset.id, today());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                const g = result.grant || {};
                deps.showToast(`Dárek ${Nest.krajWord(load().c[button.dataset.id].sp, 'z')}: ${g.f ? `${g.f} peříček` : Object.keys(g.i || {}).map(id => Nest.ITEMS[id].name).join(', ')}`);
                sound('pirka');
                render();
            },
            // Oddíl 47: nález hravých sov v lese (jednou denně za celý les)
            'nest-find': () => StrazceUi.claimFind({ load, save, today, toast: deps.showToast, sound, render }),
            'nest-home': () => { if (deps.touch) deps.touch(); forestMove = ''; if (view === 'krajina') krajina.home(); else if (view === 'forest') { finishPage(); if (kraj !== 'les' || krajina.homeTarget() !== 'nest') krajina.home(); else travel('nest'); } else { view = view === 'market' ? lastHome : 'nest'; render(); } },
            'nest-send': (button) => confirmSend(button.dataset.id),
            'nest-bring': (button) => misto.choose(button.dataset.id, 'forest', (target) => bring(button.dataset.id, target)),
            'nest-pick-egg': (button) => openPickEgg(button && isHome(button.dataset.place) ? button.dataset.place : 'nest'),
            // Kartička vybrané sovy zůstane (rozměry voliéry se při posunu nemění), posun stránky viz turnPage
            'nest-forest-page': (button) => turnPage(Number(button.dataset.dir) < 0 ? -1 : 1),
            'nest-perch': (button) => movePerch(Number(button.dataset.slot)),
            'nest-perch-cancel': () => { forestMove = ''; render(); },
            'nest-memories': () => openMemories(),
            // Kartička vybrané sovy v lese otevře její profil
            'nest-owl-info': (button) => openProfile(button.dataset.id)
        };
        // Vejce (nebo mládě od babičky) ze skladu do hnízda target ('' = první volné)
        const putEgg = (id, target) => {
            const result = Nest.moveToNest(load(), id, today(), now(), target);
            if (!result.ok) { deps.showToast(result.reason); return; }
            save(result.state);
            if (Nest.isTajne(result.place)) deps.showToast(result.state.c[id].hatched ? `${result.state.c[id].name || 'Mládě'} bydlí ${Nest.whereOf(result.place)}.` : `Vejce se zahřívá ${Nest.whereOf(result.place)}.`);
            view = result.place;
            lastHome = view;
            dropIn = true;
            render();
        };
        // Dospělý z lesa domů: sova do hnízda (do dubu cestou s kamerou, jinam posunem), Vánoční tvor do krmítka
        const bring = (id, target) => {
            const result = Nest.bringHome(load(), id, today(), now(), target);
            if (!result.ok) { deps.showToast(result.reason); return; }
            save(result.state);
            const c = result.state.c[id];
            hlasy.move(Nest.lookOf(c));
            // Dospělý, který místo uvolnil (vyměnili se): kdo odešel do lesa, řekne tatáž zpráva
            const left = result.swapped ? result.state.c[result.swapped] : null;
            const gone = left ? ` ${left.name || Nest.SPECIES[left.sp].short} ${fem(left, 'odešla', 'odešel')} ${Nest.krajWord(left.sp, 'kam')}.` : '';
            forestPick = '';
            // Vánoční tvor se vrací do krmítka (posun obrazovky), sova do hnízda cestou s kamerou
            if (result.place === 'krmitko') {
                deps.showToast(`${c.name || 'Hýlek'} je zpátky v krmítku.${gone}`);
                if (view === 'forest' && root()) krajina.fly({ view: 'krmitko' }, { hide: id });
                else { view = 'krmitko'; lastHome = view; render(); }
                return;
            }
            if (result.place !== 'nest') {
                deps.showToast(`${Nest.isDomov(result.place) ? `${c.name || 'Tvor'} je zpátky ${Nest.SITE_INFO[result.place].where}.` : `${c.name || 'Sova'} je zpátky v hnízdě ${Nest.SITE_INFO[result.place].where}.`}${gone}`);
                if (view === 'forest' && root()) krajina.fly({ view: result.place }, { hide: id });
                else { view = result.place; lastHome = view; render(); }
                return;
            }
            deps.showToast(`${c.name || 'Sova'} je zpátky v hnízdě.${gone}`);
            if (view === 'forest' && kraj !== 'les' && root()) krajina.fly({ view: 'nest' }, { hide: id });
            else if (view === 'forest' && root()) { finishPage(); travel('nest', { id, sp: Nest.lookOf(c) }); }
            else { view = 'nest'; render(); }
        };
        // Na obrazovce Hnízda se překreslí po změně velikosti (voliéra drží poměr stran)
        if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', () => { if (view === 'forest' && root() && root().dataset.nestScreen === 'forest') fitForest(); else if (view === 'krajina' && root()) krajina.paint(); else if (isHome(view) && root()) { fitScene(root()); fitScene(root(), '[data-nest-decor], [data-nest-layer]'); } });
        // Sázka o peříčka ve výzvě (oddíl 55, nest-sazky.js): řádky sázek ze serveru do Hnízda (úschova vkladu, výhra, prohra);
        // all = celý přehled (challenge_stakes), pak se uvolní i staré vklady, které v něm už nejsou
        const stakes = (rows, all = false) => {
            try {
                const state = load();
                if (!Nest.started(state)) return null;
                const r = (all ? Nest.reconcileAllStakes : Nest.reconcileStakes)(state, rows, today());
                if (!r.changed) return r;
                save(r.state);
                if (isHome(view) && root() && !busy) render();
                return r;
            } catch (error) { return null; }
        };
        // Čistý den (docs/sovicka/77-cisty-den.md, nest-cisty.js): peříčka za čisté dny ze serveru do Hnízda (odměna cisty|RRRR-MM-DD);
        // null = Hnízdo ještě nezačalo (odměna počká), jinak { got: [{ day, f }] }
        const cleanDays = (rows) => {
            try {
                const state = load();
                if (!Nest.started(state)) return null;
                const r = Nest.reconcileCleanDays(state, rows);
                if (!r.changed) return r;
                save(r.state);
                if (isHome(view) && root() && !busy) render();
                return r;
            } catch (error) { return null; }
        };
        // Volná peříčka na sázku (null = Hnízdo ještě nezačalo)
        const freeFeathers = () => { try { const state = load(); return Nest.started(state) ? Nest.balance(state).feathers : null; } catch (error) { return null; } };
        // Nenápadný čip u Režimů na záložce Hrát: hráč, který vejce odmítl, si ho může vzít později (true = ukázat)
        const offerChip = () => {
            try {
                const state = load();
                return !Nest.started(state) && state.offer.n > 0 && !Nest.offerDue(state, today(), deps.played && deps.played());
            } catch (error) { return false; }
        };
        return { open, offerSoon: pruvodce.offerSoon, leave, back, refresh, newDay, accountChanged, dialogBack: () => zpet.back(), place, home, reward, duelReward: duelOdmeny.reward, conquestReward: conquestOdmeny.reward, tournament, chest, topicPatterns, midnight, midnightDone, actions, openPack, packCount, grantPack, stakes, cleanDays, freeFeathers, tint, offerChip, note, star, hint, useHint, advisor, advisorMiss, isOpen: () => view !== null, busy: () => busy, calm: () => !busy, view: () => view };
    };

    return { createController, timeOfDay, pragueHour };
});
