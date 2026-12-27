// Hádej, co jsem: Mudrlant (detektiv s lupou) si myslí věc z dat aplikace (osobnost, zvíře, stát, město, hora, stavba, film, kniha,
// obraz, jídlo, chemický prvek). Hráč se ptá z nabídky otázek, odpovědi jsou slovo nebo ano a ne. Na začátku je okruh skrytý a nabízejí
// se jen obecné otázky. Otázka Co jsi zač? prozradí druh a odemkne otázky k němu. Od hádanky 22. 12. 2026, ve volné hře a v archivu
// (usesTiers) je v nabídce naráz pět otázek po stupních s cenou 1, 2 a 4 body, ve volné hře a od hádanky 23. 12. 2026 1, 3 a 6 bodů
// (docs/sovicka/74-hadej-stupne.md), do té doby otázka za bod. Od 23. 12. 2026 (usesV3, ve volné hře hned) zúží druh i otázky na druh
// za bod (Jsi město?, Jsi savec?, hadej-co-druhy.js) a když zbude jediný druh, je odhalený jako po Co jsi zač?. Rozehraná volná hra začatá před 22. 12. se obnoví s dnešním dnem a dohraje podle nových pravidel (practiceDay). Tip se píše s našeptávačem
// nad známými věcmi (od 22. 12. 2026 a v archivu bez něj, tip pozná hadej-co-tip.js), špatný tip stojí bod. Napsaný tip, který
// v datech hry není, je špatný tip jako každý jiný (v zápisu ['t', text]). V hádance dne od 23. 12. 2026 (i z archivu) stačí
// u zvířete rodové jméno (volavka u Volavky rusohlavé, hadej-co-tip.js genusTip), v zápisu ['g', q, 'rod'], body jako u celého jména.
// Body = otázky + špatné tipy, méně vyhrává, při shodě rychlejší čas. Bez limitu, jen Vzdát.
// Odpovědi spočítal předem skript scripts/build-hadej.mjs do data/hadej-co.json (jen z dat témat a z Wikidat, bez odhadů, další otázky
// od 22. 12. 2026 scripts/hadej-co-otazky.mjs): u věci
// je jen otázka, na kterou data znají jednoznačnou odpověď, a do hry se dostane jen věc, která má odpověď na všechny povinné otázky
// (obecné a povinné svého druhu). Od hádanky 22. 12. 2026 (QUESTIONS_V2_FROM) je otázek víc (GENERAL2, KINDS[druh].qs2, doplnil
// scripts/build-hadej-v2.mjs), starší hádanky dne mají původní sadu, hra z archivu i za starší dny tu novou (archiveRound). Nabídka (offerFor) vynechá otázky, jejichž odpověď
// už plyne z odpovědí (hadej-co-nabidka.js). Test spolehlivosti: tests/hadej-co.test.js. Popis: docs/sovicka/66-hadej.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./hadej.js') : root.MudrlantHadej,
        isNode ? require('./hadej-co-nabidka.js') : root.MudrlantHadejCoNabidka, isNode ? require('./hadej-co-druhy.js') : root.MudrlantHadejCoDruhy,
        isNode ? require('./hadej-co-odhad.js') : root.MudrlantHadejCoOdhad, isNode ? require('./hadej-co-jidlo.js') : root.MudrlantHadejCoJidlo);
    if (isNode) module.exports = api;
    else root.MudrlantHadejCo = api;
})(typeof self !== 'undefined' ? self : this, (core, H, Nabidka, Druhy, Odhad, Jidlo) => {
    'use strict';

    const KEY = 'mudrlant.hadej-co';
    const DATA_URL = 'data/hadej-co.json';
    // Obrázek hry (icons/topics/hadej-co.webp, docs/obrazky/84-hadej.md)
    const ART = 'hadej-co';

    // --- Odpovědi: surová hodnota z dat → věta ---
    const YES = 'Ano.';
    const NO = 'Ne.';
    const UNSURE = 'To se u mě nedá jednoznačně říct.';
    const yesNo = (value) => (value === 1 ? YES : value === 0 ? NO : value === '-' ? UNSURE : '');
    const cap = (text) => String(text).charAt(0).toUpperCase() + String(text).slice(1);
    const CONTINENT_IN = { EU: 'v Evropě', AS: 'v Asii', AF: 'v Africe', NA: 'v Severní Americe', SA: 'v Jižní Americe', OC: 'v Austrálii a Oceánii', AN: 'v Antarktidě' };
    const CONTINENT_FROM = { EU: 'z Evropy', AS: 'z Asie', AF: 'z Afriky', NA: 'ze Severní Ameriky', SA: 'z Jižní Ameriky', OC: 'z Austrálie a Oceánie', AN: 'z Antarktidy' };
    const continents = (value, forms, joiner) => String(value || '').split('+').map(code => forms[code]).filter(Boolean);
    const inContinent = (value) => { const parts = continents(value, CONTINENT_IN); return parts.length ? `${cap(parts.join(' i '))}.` : ''; };
    const fromContinent = (value) => { const parts = continents(value, CONTINENT_FROM); return parts.length ? `${cap(parts.join(' i '))}.` : ''; };
    // Století: 18 = 18. století, −4 = 4. století před naším letopočtem. Předložka podle výslovnosti (ve 2., v 5., ve 12.)
    const VE = new Set([2, 3, 4, 12, 13, 14, 20, 21, 22, 23, 24]);
    const ZE = new Set([2, 3, 4, 7, 17]);
    const centuryText = (value, from) => {
        const n = Math.abs(Number(value));
        if (!Number.isInteger(n) || n < 1) return '';
        const prep = from ? (ZE.has(n) ? 'Ze' : 'Z') : (VE.has(n) ? 'Ve' : 'V');
        return `${prep} ${n}. století${value < 0 ? ' před naším letopočtem' : ''}.`;
    };
    const decadeText = (year) => {
        const start = Math.floor(Number(year) / 10) * 10;
        return Number.isFinite(start) ? `Z let ${start} až ${start + 9}.` : '';
    };
    const decadeIn = (year) => {
        const start = Math.floor(Number(year) / 10) * 10;
        return Number.isFinite(start) ? `V letech ${start} až ${start + 9}.` : '';
    };
    // Otázky o úmrtí u žijících osobností
    const ALIVE = 'Pořád žiju.';
    const orAlive = (fmt) => (v) => (v === 'zije' ? ALIVE : fmt(v));
    // Počet obyvatel po kategoriích (hodnoty blízko hranic odpověď nedostanou)
    const POP_TEXT = {
        p1: 'Méně než 10 000.', p2: 'Od 10 000 do 20 000.', p3: 'Od 20 000 do 50 000.', p4: 'Od 50 000 do 100 000.',
        p5: 'Od 100 000 do milionu.', p6: 'Od 1 do 5 milionů.', p7: 'Víc než 5 milionů.'
    };
    const name = (v) => `${String(v).replace(/\.$/, '')}.`;
    const MILK = { 'kravské mléko': 'Z kravského mléka.', 'ovčí mléko': 'Z ovčího mléka.', 'kozí mléko': 'Z kozího mléka.', 'buvolí mléko': 'Z buvolího mléka.' };
    const PHASE = { plyn: 'Jsem plyn.', kapalina: 'Jsem kapalina.', pevna: 'Jsem pevná látka.' };
    const words = (n) => `Mé jméno má ${H.plural(n, 'slovo', 'slova', 'slov')}.`;
    // Mezinárodní červený seznam (IUCN): kategorie → věta
    const IUCN_TEXT = {
        LC: 'Můj druh je málo dotčený.', NT: 'Můj druh je téměř ohrožený.', VU: 'Můj druh je zranitelný.', EN: 'Můj druh je ohrožený.',
        CR: 'Můj druh je kriticky ohrožený.', EX: 'Můj druh vyhynul.'
    };

    // Otázky: stupeň (tier), text a formát odpovědi. Obecné (GENERAL) jsou u každé věci, ostatní podle druhu. Stupeň platí od hádanky
    // 22. 12. 2026 (TIERS_FROM): 1 = obecná ano a ne (1 bod), 2 = navádějící, odpověď slovem nebo číslem (2 body), 3 = velká,
    // prozradí jméno, tvůrce nebo místo (4 body). late = ano a ne, na které je skoro vždy stejná odpověď (v nabídce až na konci).
    // Rozdělení a čísla z dat: docs/sovicka/74-hadej-stupne.md.
    const QUESTIONS = {
        zaco: { tier: 3, text: 'Co jsi zač?' },
        clovek: { tier: 1, text: 'Jsi člověk?', fmt: yesNo },
        zvire: { tier: 1, text: 'Jsi zvíře?', fmt: yesNo },
        mapa: { tier: 1, text: 'Máš na mapě své pevné místo?', fmt: yesNo },
        stavba: { tier: 1, text: 'Jsi stavba?', fmt: yesNo },
        dilo: { tier: 1, text: 'Jsi film, seriál, kniha nebo obraz?', fmt: yesNo },
        jidlo: { tier: 1, text: 'Jsi jídlo nebo pití?', fmt: yesNo },
        dnes: { tier: 1, text: 'Žiješ, nebo existuješ ještě dnes?', fmt: (v) => (v === 'ruina' ? 'Ano, ale jen jako zřícenina.' : yesNo(v)) },
        stari: { tier: 1, text: 'Pocházíš z doby před rokem 1900?', fmt: (v) => (v === 'n1' ? 'Ano, rok mého narození je před rokem 1900.' : v === 'n0' ? 'Ne, rok mého narození je 1900 nebo pozdější.' : yesNo(v)) },
        evropa: { tier: 1, text: 'Pocházíš z Evropy?', fmt: (v) => (v === 'cast' ? 'Zčásti, ležím v Evropě i mimo ni.' : yesNo(v)) },
        pismeno: { tier: 3, text: 'Na jaké písmeno začíná tvé jméno?', fmt: (v) => `Na písmeno ${v}.` },
        slova: { tier: 3, text: 'Kolik slov má tvé jméno?', fmt: words },
        // Osobnosti
        zena: { tier: 1, text: 'Jsi žena?', fmt: yesNo },
        odkud: { tier: 2, text: 'Ze kterého kontinentu pocházíš?', fmt: fromContinent },
        rodiste: { tier: 2, text: 'Ve kterém dnešním státě leží tvé rodiště?', fmt: (v) => `V dnešním státě ${v}.` },
        stoleti: { tier: 2, text: 'Ve kterém století je tvůj rok narození?', fmt: (v) => centuryText(v, false) },
        nobel: { tier: 1, late: true, text: 'Máš Nobelovu cenu?', fmt: yesNo },
        oscar: { tier: 1, text: 'Máš Oscara za herecký nebo režijní výkon?', fmt: yesNo },
        sport: { tier: 2, text: 'Jaký je tvůj sport?', fmt: (v) => `${cap(v)}.` },
        // Zvířata
        rad: { tier: 2, text: 'Do kterého řádu patříš?', fmt: (v) => `Do řádu ${v}.` },
        celed: { tier: 3, text: 'Do které čeledi patříš?', fmt: (v) => `Do čeledi ${v}.` },
        velky: { tier: 1, text: 'Jsi větší než člověk?', fmt: yesNo },
        ohrozeny: { tier: 1, text: 'Jsi ohrožený druh?', fmt: yesNo },
        // Místa a stavby
        kontinent: { tier: 2, text: 'Na kterém kontinentu ležíš?', fmt: inContinent },
        stat: { tier: 2, text: 'Ve kterém státě ležíš?', fmt: (v) => `Ve státě ${v}.` },
        more: { tier: 1, text: 'Máš přístup k moři?', fmt: yesNo },
        obyv10: { tier: 1, text: 'Máš víc než 10 milionů obyvatel?', fmt: yesNo },
        vetsiCesko: { tier: 1, text: 'Máš větší rozlohu než Česko?', fmt: yesNo },
        hlavniPismeno: { tier: 3, text: 'Na jaké písmeno začíná tvé hlavní město?', fmt: (v) => `Na písmeno ${v}.` },
        jazyk: { tier: 3, text: 'Jaký je tvůj úřední jazyk?', fmt: (v) => `${cap(v)}.` },
        hlavni: { tier: 1, text: 'Jsi hlavní město svého státu?', fmt: yesNo },
        milion: { tier: 1, text: 'Máš víc než milion obyvatel?', fmt: yesNo },
        vyska4: { tier: 1, text: 'Jsi vyšší než 4 000 metrů?', fmt: yesNo },
        hloubka: { tier: 1, text: 'Jsi hlubší než 100 metrů?', fmt: yesNo },
        mesto: { tier: 3, text: 'Ve kterém městě stojíš?', fmt: (v) => `Ve městě ${v}.` },
        vyska100: { tier: 1, text: 'Jsi vyšší než 100 metrů?', fmt: yesNo },
        // Díla
        desetileti: { tier: 2, text: 'Ze kterého desetiletí pocházíš?', fmt: decadeText },
        zeme: { tier: 2, text: 'Ze které země pocházíš?', fmt: (v) => `Moje země: ${v}.` },
        delka: { tier: 1, text: 'Trváš déle než dvě hodiny?', fmt: yesNo },
        oscarFilm: { tier: 1, late: true, text: 'Máš Oscara za nejlepší film?', fmt: yesNo },
        stoletiDila: { tier: 2, text: 'Ze kterého století pocházíš?', fmt: (v) => centuryText(v, true) },
        jazykDila: { tier: 2, text: 'Jaký je tvůj původní jazyk?', fmt: (v) => `${cap(v)}.` },
        sbirka: { tier: 3, text: 'Kde tě můžu vidět?', fmt: (v) => `Ve sbírce ${v}.` },
        technika: { tier: 2, text: 'Jakou technikou tě namalovali?', fmt: (v) => `${cap(v)}.` },
        // Jídlo a prvky
        mleko: { tier: 1, text: 'Z jakého mléka tě vyrábějí?', fmt: (v) => MILK[v] || '' },
        skupenstvi: { tier: 1, text: 'Jaké máš skupenství při pokojové teplotě?', fmt: (v) => PHASE[v] || '' },
        kov: { tier: 1, text: 'Jsi kov?', fmt: yesNo },
        z20: { tier: 1, text: 'Je tvé protonové číslo větší než 20?', fmt: yesNo },
        znacka: { tier: 3, text: 'Na jaké písmeno začíná tvá chemická značka?', fmt: (v) => `Na písmeno ${v}.` },
        // --- Od 22. 12. 2026 (QUESTIONS_V2_FROM) ---
        pismeno2: { tier: 3, text: 'Na jaké písmeno začíná druhé slovo tvého jména?', fmt: (v) => (v === '-' ? 'Mé jméno má jen jedno slovo.' : `Na písmeno ${v}.`) },
        cesko: { tier: 1, text: 'Pocházíš z Česka?', fmt: (v) => (v === 'cs' ? 'Jsem z Československa.' : v === 'cast' ? 'Zčásti, jsem z Česka i odjinud.' : yesNo(v)) },
        // Osobnosti: narození, úmrtí, věk, čím je jméno známé
        desetiletiNar: { tier: 2, text: 'Ve kterém desetiletí je tvůj rok narození?', fmt: decadeIn },
        stoletiUmrti: { tier: 2, text: 'Ve kterém století je tvůj rok úmrtí?', fmt: orAlive((v) => centuryText(v, false)) },
        vek50: { tier: 1, text: 'Překročil tvůj věk 50 let?', fmt: yesNo },
        vek80: { tier: 1, text: 'Překročil tvůj věk 80 let?', fmt: yesNo },
        umrtiJinde: { tier: 1, text: 'Leží místo tvého úmrtí v jiném státě než rodiště?', fmt: orAlive(yesNo) },
        statUmrti: { tier: 2, text: 'Ve kterém dnešním státě leží místo tvého úmrtí?', fmt: orAlive((v) => `V dnešním státě ${v}.`) },
        obor: { tier: 2, text: 'Čím je tvé jméno známé?', fmt: (v) => `${cap(v)}.` },
        politika: { tier: 1, text: 'Proslavila tě politika?', fmt: yesNo },
        valka: { tier: 1, text: 'Proslavilo tě válečnictví?', fmt: yesNo },
        vira: { tier: 1, text: 'Proslavila tě víra a církev?', fmt: yesNo },
        objevy: { tier: 1, late: true, text: 'Proslavily tě objevitelské cesty?', fmt: yesNo },
        oblast: { tier: 2, text: 'Ve které oblasti techniky je tvé hlavní dílo?', fmt: (v) => `${cap(v)}.` },
        titul: { tier: 2, text: 'Jaký je tvůj panovnický titul?', fmt: (v) => `${cap(v)}.` },
        rod: { tier: 3, text: 'Ze kterého rodu pocházíš?', fmt: (v) => `Můj rod: ${v}.` },
        stoletiVlady: { tier: 2, text: 'Ve kterém století začala tvá vláda?', fmt: (v) => centuryText(v, false) },
        vlada20: { tier: 1, text: 'Trvala tvá vláda déle než 20 let?', fmt: yesNo },
        urad: { tier: 3, text: 'Jaký je tvůj nejvyšší úřad?', fmt: (v) => `${cap(v)}.` },
        desetiletiUradu: { tier: 2, text: 'Ve kterém desetiletí začal tvůj úřad?', fmt: decadeIn },
        filmDesetileti: { tier: 2, text: 'Ve kterém desetiletí vznikl tvůj nejslavnější film?', fmt: decadeIn },
        obdobi: { tier: 2, text: 'Ze kterého hudebního období pocházíš?', fmt: (v) => `${cap(v)}.` },
        zanrHudby: { tier: 2, text: 'Jaký je tvůj hudební žánr?', fmt: (v) => `${cap(v)}.` },
        jazykPsani: { tier: 2, text: 'V jakém jazyce píšeš?', fmt: (v) => `${cap(v)}.` },
        zanrLit: { tier: 2, text: 'Jaký je tvůj hlavní literární žánr?', fmt: (v) => `${cap(v)}.` },
        smer: { tier: 2, text: 'Ke kterému uměleckému směru patříš?', fmt: (v) => `${cap(v)}.` },
        post: { tier: 2, text: 'Na jakém postu hraješ?', fmt: (v) => `Post: ${v}.` },
        // Zvířata
        priroda: { tier: 1, text: 'Žiješ volně v české přírodě?', fmt: yesNo },
        domaci: { tier: 1, late: true, text: 'Jsi domácí zvíře?', fmt: yesNo },
        dinosaurus: { tier: 1, text: 'Jsi dinosaurus?', fmt: yesNo },
        delka10: { tier: 1, text: 'Jsi delší než 10 metrů?', fmt: yesNo },
        domov: { tier: 2, text: 'Na kterém kontinentu tě lidé vídají nejčastěji?', fmt: inContinent },
        nalez: { tier: 2, text: 'Na kterém kontinentu se našly tvé zkameněliny?', fmt: inContinent },
        letani: { tier: 1, late: true, text: 'Umíš létat?', fmt: yesNo },
        kg1: { tier: 1, text: 'Vážíš víc než 1 kilogram?', fmt: yesNo },
        // Místa a stavby
        region: { tier: 3, text: 'Ve které části svého státu ležíš?', fmt: name },
        obyvatele: { tier: 2, text: 'Kolik máš obyvatel?', fmt: (v) => POP_TEXT[v] || '' },
        severPraha: { tier: 1, text: 'Ležíš severněji než Praha?', fmt: yesNo },
        vychodPraha: { tier: 1, text: 'Ležíš východněji než Praha?', fmt: yesNo },
        vyska500: { tier: 1, text: 'Ležíš výš než 500 metrů nad mořem?', fmt: yesNo },
        vyska2: { tier: 1, text: 'Jsi vyšší než 2 000 metrů?', fmt: yesNo },
        rozloha1000: { tier: 1, text: 'Máš rozlohu větší než 1 000 km²?', fmt: yesNo },
        eu: { tier: 1, text: 'Patříš do Evropské unie?', fmt: yesNo },
        soused: { tier: 1, late: true, text: 'Sousedíš s Českem?', fmt: (v) => (v === 'cz' ? 'Já jsem přímo Česko.' : yesNo(v)) },
        typStavby: { tier: 2, text: 'Jaký jsi druh stavby?', fmt: (v) => `${cap(v)}.` },
        sloh: { tier: 2, text: 'Jaký je tvůj architektonický sloh?', fmt: (v) => `${cap(v)}.` },
        kapacita40: { tier: 1, text: 'Vejde se k tobě víc než 40 000 diváků?', fmt: yesNo },
        architekt: { tier: 3, text: 'Kdo tě navrhl?', fmt: name },
        vyska300: { tier: 1, text: 'Jsi vyšší než 300 metrů?', fmt: yesNo },
        delka1000: { tier: 1, text: 'Jsi delší než 1 kilometr?', fmt: yesNo },
        sportStadionu: { tier: 2, text: 'Jaký sport se u tebe hraje?', fmt: (v) => `${cap(v)}.` },
        // Díla
        zanr: { tier: 2, text: 'Jakého jsi žánru?', fmt: (v) => `${cap(v)}.` },
        rezie: { tier: 3, text: 'Kdo tě režíroval?', fmt: (v) => `Režie: ${name(v)}` },
        studio: { tier: 3, text: 'Které studio tě natočilo?', fmt: name },
        stanice: { tier: 3, text: 'Kde tě vysílají?', fmt: name },
        rady5: { tier: 1, text: 'Máš víc než 5 řad?', fmt: yesNo },
        autor: { tier: 3, text: 'Kdo tě napsal?', fmt: name },
        druhKnihy: { tier: 2, text: 'Jaký jsi literární druh?', fmt: (v) => `${cap(v)}.` },
        malir: { tier: 3, text: 'Kdo tě namaloval?', fmt: name },
        // Jídlo a prvky
        druhJidla: { tier: 2, text: 'Jaký jsi druh jídla nebo pití?', fmt: (v) => `${cap(v)}.` },
        skupinaPrvku: { tier: 2, text: 'Do které skupiny prvků patříš?', fmt: (v) => `${cap(v)}.` },
        z50: { tier: 1, text: 'Je tvé protonové číslo větší než 50?', fmt: yesNo },
        stoletiObjevu: { tier: 2, text: 'Ve kterém století tě objevili?', fmt: (v) => (v === 'davno' ? 'Znali mě už ve starověku.' : centuryText(v, false)) },
        // Další otázky od 22. 12. 2026 (přání hráče 21. 12. 2026, víc typů otázek): jen z dat témat a z odpovědí věci
        // (scripts/lib/hadej-co-dalsi.mjs, odpovědi ověřuje tests/hadej-co-dalsi.test.js)
        jih: { tier: 1, text: 'Ležíš na jižní polokouli?', fmt: yesNo },
        tropy: { tier: 1, text: 'Ležíš v tropech, mezi obratníky?', fmt: yesNo },
        praha: { tier: 1, text: 'Stojíš v Praze?', fmt: yesNo },
        pred1500: { tier: 1, text: 'Postavili tě před rokem 1500?', fmt: yesNo },
        vekUmrti: { tier: 2, text: 'Kolik ti bylo let při úmrtí?', fmt: (v) => (v === 'zije' ? ALIVE : Number.isInteger(v) ? `Od ${v} do ${v + 9} let.` : '') },
        zimni: { tier: 1, text: 'Je tvůj sport zimní?', fmt: yesNo },
        zenaAutor: { tier: 1, late: true, text: 'Napsala tě žena?', fmt: yesNo },
        autorZije: { tier: 1, text: 'Žije ještě ten, kdo tě napsal?', fmt: yesNo },
        rezieZije: { tier: 1, text: 'Žije ještě ten, kdo tě režíroval?', fmt: yesNo },
        obrazM2: { tier: 1, text: 'Jsi větší než 1 metr čtvereční?', fmt: yesNo },
        naVysku: { tier: 1, text: 'Jsi na výšku, nebo na šířku?', fmt: (v) => (v === 'v' ? 'Na výšku.' : v === 's' ? 'Na šířku.' : '') },
        dilu100: { tier: 1, text: 'Máš víc než 100 dílů?', fmt: yesNo },
        ohrozeni: { tier: 2, text: 'Jak moc je tvůj druh ohrožený?', fmt: (v) => IUCN_TEXT[v] || '' },
        selma: { tier: 1, text: 'Jsi šelma?', fmt: yesNo },
        pevec: { tier: 1, text: 'Jsi pěvec?', fmt: yesNo },
        piti: { tier: 1, text: 'Jsi nápoj?', fmt: yesNo },
        hustota: { tier: 1, text: 'Máš větší hustotu než voda?', fmt: yesNo },
        radioaktivni: { tier: 1, text: 'Jsi radioaktivní prvek?', fmt: yesNo },
        perioda: { tier: 2, text: 'Ve které periodě jsi?', fmt: (v) => (Number.isInteger(v) && v >= 1 && v <= 7 ? `${VE.has(v) ? 'Ve' : 'V'} ${v}. periodě.` : '') }
    };
    // Otázky na druh od 23. 12. 2026 (hadej-co-druhy.js): ano a ne za bod, odpověď plyne z druhu věci
    for (const id of Druhy.NEW_IDS) QUESTIONS[id] = { tier: Druhy.TIER, text: Druhy.Q[id].text, fmt: (v) => Druhy.textOf(v, yesNo) };
    // Otázky o jídle a pití od 28. 12. 2026 (hadej-co-jidlo.js, KINDS[druh].qs3)
    Object.assign(QUESTIONS, Jidlo.questions(yesNo));
    // Obecné otázky: povinné u každé věci (pismeno a slova jen když jméno začíná písmenem a má jen písmena)
    const GENERAL = ['clovek', 'zvire', 'mapa', 'stavba', 'dilo', 'jidlo', 'dnes', 'stari', 'evropa', 'pismeno', 'slova'];
    const GENERAL_REQUIRED = ['clovek', 'zvire', 'mapa', 'stavba', 'dilo', 'jidlo', 'dnes', 'stari', 'evropa'];
    // Od 22. 12. 2026: obecné otázky navíc (v nabídce hned za Pocházíš z Evropy? a za Kolik slov má tvé jméno?) a otázky druhů
    // v KINDS[druh].qs2
    const QUESTIONS_V2_FROM = '2026-12-22';
    const GENERAL2 = ['cesko', 'pismeno2'];
    const GENERAL2_AFTER = { cesko: 'evropa', pismeno2: 'slova' };

    // Druhy: popisek po otázce Co jsi zač? (Jsem …), skupina hry dne, otázky druhu a z nich povinné
    const PERSON = ['zena', 'odkud', 'rodiste', 'stoleti', 'nobel'];
    const PERSON_REQ = ['zena', 'odkud'];
    const ANIMAL = ['rad', 'celed', 'velky', 'ohrozeny'];
    const BUILDING = ['stat', 'kontinent', 'mesto', 'vyska100'];
    const BUILDING_REQ = ['stat', 'kontinent'];
    // Otázky druhů od 22. 12. 2026 (qs2): u všech osobností, zvířat, staveb, děl a jídel a navíc podle druhu
    const PERSON2 = ['desetiletiNar', 'stoletiUmrti', 'vek50', 'vek80', 'umrtiJinde', 'statUmrti', 'vekUmrti'];
    const ANIMAL2 = ['priroda', 'domaci', 'domov', 'ohrozeni'];
    const PLACE2 = ['region', 'severPraha', 'vychodPraha', 'jih', 'tropy'];
    const BUILDING2 = ['typStavby', 'stoletiDila', 'desetileti', 'sloh', 'architekt', ...PLACE2, 'praha', 'pred1500'];
    const WORK2 = ['odkud', 'zanr'];
    const person = (label, extra = [], req = [], extra2 = []) => ({ label, group: 'osobnost', qs: [...PERSON, ...extra], req: [...PERSON_REQ, ...req], qs2: [...PERSON2, ...extra2] });
    const animal = (label, extra2 = []) => ({ label, group: 'zvire', qs: ANIMAL, req: [], qs2: [...ANIMAL2, ...extra2] });
    const building = (label, extra2 = []) => ({ label, group: 'stavba', qs: BUILDING, req: BUILDING_REQ, qs2: [...BUILDING2, ...extra2] });
    const food = (kind, label, extra = []) => ({ label, group: 'jidlo', qs: ['zeme', ...extra], req: [], qs2: ['odkud', 'druhJidla', 'piti'], qs3: Jidlo.BY_KIND[kind] });
    const KINDS = {
        panovnik: person('osobnost z dějin, vládce nebo vládkyně', [], [], ['titul', 'rod', 'stoletiVlady', 'vlada20']),
        statnik: person('osobnost z politiky', [], [], ['urad', 'desetiletiUradu']),
        dejiny: person('osobnost z dějin', [], [], ['obor', 'politika', 'valka', 'vira', 'objevy']),
        herec: person('osobnost z filmu, herec nebo herečka', ['oscar'], ['oscar'], ['filmDesetileti']),
        reziser: person('osobnost z filmu, režisér nebo režisérka', ['oscar'], ['oscar'], ['filmDesetileti']),
        skladatel: person('osobnost z hudby, skladatel nebo skladatelka', [], [], ['obdobi']),
        hudebnik: person('osobnost z hudby, zpěv nebo hra na nástroj', [], [], ['obor', 'zanrHudby']),
        spisovatel: person('osobnost z literatury', [], [], ['jazykPsani', 'zanrLit']),
        filozof: person('osobnost z filozofie'),
        fyzik: person('osobnost z fyziky'),
        astronom: person('osobnost z astronomie', [], [], ['obor']),
        chemik: person('osobnost z chemie'),
        sportovec: person('osobnost ze sportu', ['sport'], ['sport'], ['post', 'zimni']),
        umelec: person('osobnost z výtvarného umění', [], [], ['obor', 'smer']),
        vynalezce: person('osobnost z techniky a vynálezů', [], [], ['obor', 'oblast']),
        savec: animal('zvíře, savec', ['letani', 'kg1', 'selma']),
        ptak: animal('zvíře, pták', ['letani', 'kg1', 'pevec']),
        plaz: animal('zvíře, plaz'),
        obojzivelnik: animal('zvíře, obojživelník'),
        ryba: animal('zvíře, ryba'),
        hmyz: animal('zvíře, hmyz'),
        pravek: { label: 'pravěké zvíře', group: 'zvire', qs: ['velky'], req: ['velky'], qs2: ['dinosaurus', 'delka10', 'celed', 'nalez'] },
        stat: { label: 'stát', group: 'zeme', qs: ['kontinent', 'more', 'obyv10', 'vetsiCesko', 'hlavniPismeno', 'jazyk'], req: ['kontinent', 'more'], qs2: ['eu', 'soused'] },
        mesto: { label: 'město', group: 'zeme', qs: ['stat', 'kontinent', 'hlavni', 'milion'], req: ['stat', 'kontinent', 'hlavni'], qs2: ['obyvatele', 'vyska500', ...PLACE2] },
        hora: { label: 'hora', group: 'priroda', qs: ['kontinent', 'stat', 'vyska4'], req: ['kontinent'], qs2: ['vyska2', ...PLACE2] },
        jezero: { label: 'jezero', group: 'priroda', qs: ['kontinent', 'stat', 'hloubka'], req: ['kontinent'], qs2: ['rozloha1000', 'vyska500', ...PLACE2] },
        ostrov: { label: 'ostrov', group: 'priroda', qs: ['kontinent', 'stat', 'milion'], req: ['kontinent'], qs2: ['rozloha1000', ...PLACE2] },
        prvek: { label: 'chemický prvek', group: 'priroda', qs: ['skupenstvi', 'kov', 'z20', 'znacka'], req: ['skupenstvi', 'z20', 'znacka'], qs2: ['skupinaPrvku', 'z50', 'stoletiObjevu', 'hustota', 'radioaktivni', 'perioda'] },
        most: building('most', ['delka1000']),
        hrad: building('hrad nebo zámek'),
        vez: building('mrakodrap nebo věž', ['vyska300']),
        chram: building('náboženská stavba'),
        palac: building('palác'),
        stadion: building('stadion nebo aréna', ['kapacita40', 'sportStadionu']),
        budova: building('stavba'),
        film: { label: 'film', group: 'dilo', qs: ['desetileti', 'zeme', 'delka', 'oscarFilm'], req: ['desetileti', 'oscarFilm'], qs2: [...WORK2, 'rezie', 'rezieZije'] },
        animak: { label: 'animovaný film', group: 'dilo', qs: ['desetileti', 'zeme', 'delka', 'oscarFilm'], req: ['desetileti', 'oscarFilm'], qs2: [...WORK2, 'rezie', 'studio', 'rezieZije'] },
        serial: { label: 'seriál', group: 'dilo', qs: ['desetileti', 'zeme'], req: ['desetileti'], qs2: [...WORK2, 'stanice', 'rady5', 'dilu100'] },
        kniha: { label: 'kniha', group: 'dilo', qs: ['stoletiDila', 'jazykDila', 'zeme'], req: [], qs2: [...WORK2, 'desetileti', 'druhKnihy', 'autor', 'zenaAutor', 'autorZije'] },
        obraz: { label: 'obraz', group: 'dilo', qs: ['stoletiDila', 'sbirka', 'zeme', 'technika'], req: [], qs2: ['odkud', 'smer', 'malir', 'obrazM2', 'naVysku'] },
        // Slané jídlo: samo „jídlo“ hráči neřeklo, čím se liší od okruhu jídlo nebo pití (hlášení 27. 12. 2026)
        pokrm: food('pokrm', 'slané jídlo'),
        // Pečivo i sladkosti (bageta, croissant, koláč), popisek od 23. 12. 2026 sedí s otázkou Jsi sladkost nebo pečivo?
        sladkost: food('sladkost', 'pečivo nebo sladkost'),
        syr: food('syr', 'sýr', ['mleko']),
        napoj: food('napoj', 'nápoj bez alkoholu'),
        alkohol: food('alkohol', 'alkoholický nápoj')
    };
    const GENERAL_ALL = [...GENERAL, ...GENERAL2];
    // Otázky na druh od hádanky 23. 12. 2026, ve volné hře hned (jen v kole po stupních), v archivu podle dne (hadej-co-druhy.js).
    // Starší hádanky dne a archiv za ně mají nabídku i závěry beze změny.
    const QUESTIONS_V3_FROM = Druhy.QUESTIONS_V3_FROM;
    const usesV3 = (round) => Boolean(round) && (Boolean(round.archive) || String(round.day || '') >= TIERS_FROM)
        && (round.mode === 'practice' || String(round.day || '') >= QUESTIONS_V3_FROM);
    // Od hádanky 25. 12. 2026 (volná hra a archiv hned) nabídka po odpovědi Ve kterém městě stojíš? vynechá i ostatní otázky na polohu.
    // Mění se jen nabídka, body ani přehrání zápisu ne.
    const QUESTIONS_V4_FROM = '2026-12-25';
    const usesV4 = (round) => usesV3(round) && (Boolean(round.archive) || round.mode === 'practice' || String(round.day || '') >= QUESTIONS_V4_FROM);
    // Od hádanky 26. 12. 2026 (volná hra a archiv hned, revize hratelnosti, docs/sovicka/112-hadej-co-revize.md) nabídka vynechá i to,
    // co je u všech věcí možných druhů stejné (hadej-co-odhad.js), zjistí druh i z druhu stavby, druhu jídla a řádu zvířete, otázky
    // s téměř jistou odpovědí dá na konec a velkou otázku vybere podle toho, kolik toho rozliší. Cena, body ani přehrání zápisu se nemění.
    const QUESTIONS_V5_FROM = '2026-12-26';
    const usesV5 = (round) => usesV4(round) && (Boolean(round.archive) || round.mode === 'practice' || String(round.day || '') >= QUESTIONS_V5_FROM);
    // Od hádanky 28. 12. 2026 (volná hra a archiv hned, hlášení hráče 27. 12. 2026, docs/sovicka/146-hadej-co-jidlo.md) otázky o jídle a pití
    // (KINDS[druh].qs3) a otázky druhu za bod seřazené podle toho, kolik toho rozliší.
    const QUESTIONS_V6_FROM = Jidlo.QUESTIONS_V6_FROM;
    const usesV6 = (round) => usesV5(round) && (Boolean(round.archive) || round.mode === 'practice' || String(round.day || '') >= QUESTIONS_V6_FROM);
    const nabidka = Nabidka.create({ KINDS, Druhy, Jidlo, usesV3, usesV4, usesV5 });
    // Nejméně otázek druhu, které věc musí mít (aby po otázce Co jsi zač? bylo na co se ptát)
    const MIN_KIND_QUESTIONS = 1;

    // Skupiny hry dne (střídají se po dnech, okruh je ale až do vyřešení skrytý)
    const GROUPS = [
        { id: 'osobnost', title: 'Osobnosti' }, { id: 'zvire', title: 'Zvířata' }, { id: 'zeme', title: 'Státy a města' },
        { id: 'stavba', title: 'Stavby' }, { id: 'dilo', title: 'Filmy, knihy a obrazy' }, { id: 'priroda', title: 'Příroda' },
        { id: 'jidlo', title: 'Jídlo a pití' }
    ];
    const GROUP_BY_ID = new Map(GROUPS.map(group => [group.id, group]));
    // Úrovně volné hry: Lehká = nejslavnější známé věci, Střední = ostatní známé, Těžká = méně známé. Hra dne bere jen známé.
    const LEVELS = {
        easy: { id: 'easy', title: 'Lehká', tiers: [1], xp: 6 },
        medium: { id: 'medium', title: 'Střední', tiers: [2], xp: 8 },
        hard: { id: 'hard', title: 'Těžká', tiers: [3], xp: 10 }
    };
    const DAILY_TIERS = [1, 2];
    const odhad = Odhad.create({ Druhy, nabidka, tiersOf: (round) => (round.mode === 'practice' ? (LEVELS[round.level] || LEVELS.medium).tiers : DAILY_TIERS) });
    const BONUS_POINTS = 8;
    // --- Nabídka po stupních s cenou (od hádanky dne 22. 12. 2026 a volné hry začaté od toho dne) ---
    // Naráz 5 otázek: 2 obecné za 1 bod, 2 navádějící za 2 body a 1 velká za 4 body (od 23. 12. 2026 a ve volné hře 3 a 6, COST_V2_FROM). Velká je, dokud hráč nezná druh, Co jsi zač?
    // Položená otázka uvolní místo další otázce stejného stupně. Hranice výsledku (mistrovská dedukce, XP navíc) jsou kvůli ceně
    // vyšší: simulovaný hráč za nových pravidel potřebuje v průměru asi 3× víc bodů, na konci rozdělení asi 2,5× (simulace
    // v tests/hadej-co-stupne.test.js, docs/sovicka/74-hadej-stupne.md), proto 3 → 9 a 8 → 20.
    const TIERS_FROM = '2026-12-22';
    const TIER_COST = { 1: 1, 2: 2, 3: 4 };
    // Dražší otázky (přání hráče 22. 12. 2026: velká otázka Co jsi zač? hodně posune, navádějící taky): navádějící 3 body, velká 6.
    // Ve volné hře hned, u hádanky dne (i z archivu) od 23. 12. 2026, ať starší dny sedí s pořadím dne.
    const COST_V2_FROM = '2026-12-23';
    const TIER_COST_V2 = { 1: 1, 2: 3, 3: 6 };
    const OFFER_SLOTS = { 1: 2, 2: 2, 3: 1 };
    // Prázdné místo vyčerpaného stupně zaplní nejbližší levnější nebo stejně drahý stupeň (obecná a navádějící se zastoupí navzájem,
    // místo velké zaplní navádějící, pak obecná), cena zůstane cenou otázky. Velká otázka tak není v nabídce nikdy víc než jedna.
    const OFFER_FILL = { 1: [2], 2: [1], 3: [2, 1] };
    const LIMITS_OLD = { master: 3, bonus: BONUS_POINTS };
    const LIMITS_TIERS = { master: 9, bonus: 20 };
    // Hranice s dražšími otázkami a otázkami na druh (od 23. 12. 2026, ve volné hře hned): simulace dala s dražšími otázkami asi 1,5× víc
    // bodů (zkušený hráč 10,3 → 16,1, hranice 14 a 30), otázky na druh pak průměr zase snížily (zkušený hráč 16,5 → 13,5, hráč volící
    // náhodně mezi dobrými otázkami 17,3 → 16,0, docs/sovicka/74-hadej-stupne.md), proto mistrovská dedukce 12 a XP navíc 28
    const LIMITS_V2 = { master: 12, bonus: 28 };
    const XP = { daily: 20, bonus: 10, practiceBonus: 4, giveUp: 2, cap: 60 };

    const answerText = (item, id) => {
        if (id === 'zaco') return `Jsem ${KINDS[item.kind].label}.`;
        const def = QUESTIONS[id];
        if (!def || !item.a || !(id in item.a)) return '';
        return def.fmt(item.a[id]);
    };

    // --- Data: řádky [q, jméno, druh, úroveň, odpovědi] → věci, index našeptávače ---
    const prepare = (raw) => {
        const rows = raw && Array.isArray(raw.items) ? raw.items : [];
        const order = raw && raw.qs && typeof raw.qs === 'object' ? raw.qs : {};
        // Odpovědi jsou v řádku jako pole v pořadí otázek druhu (qs), null = otázka se u věci nenabízí
        const unpack = (kind, list) => {
            const a = {};
            (order[kind] || []).forEach((id, i) => { if (Array.isArray(list) && list[i] !== null && list[i] !== undefined && QUESTIONS[id]) a[id] = list[i]; });
            return a;
        };
        // Odpovědi na otázky na druh (od 23. 12. 2026) plynou z druhu věci (hadej-co-druhy.js), v datech nejsou
        const items = rows.filter(row => Array.isArray(row) && KINDS[row[2]]).map(([q, n, kind, tier, list, photo]) => {
            const a = unpack(kind, list);
            return { q, n, kind, tier, a: { ...a, ...Druhy.answersOf({ q, n, kind, a }) }, group: KINDS[kind].group, ...(Array.isArray(photo) && photo.length === 2 ? { im: photo[0], ih: photo[1] } : {}) };
        });
        const byQ = new Map(items.map(item => [item.q, item]));
        const index = H.buildIndex(items.map(item => ({ q: item.q, n: item.n, label: KINDS[item.kind].label, rank: item.tier })));
        // Tabulky pro nabídku (stát → kontinent, město → stát, oblast → stát, dvojice uvnitř druhu). alt = další názvy věcí pro psaný
        // tip bez našeptávače (hadej-co-tip.js, scripts/hadej-co-jmena.mjs)
        const alt = raw && raw.alt && typeof raw.alt === 'object' && !Array.isArray(raw.alt) ? raw.alt : {};
        // Jména dvou podobně známých věcí (Armstrong, Alexandre Dumas), u nich si hra řekne o celý název (hadej-co-tip.js)
        const dvoji = raw && Array.isArray(raw.dvoji) ? raw.dvoji.filter(key => typeof key === 'string') : [];
        return { items, byQ, index, alt, dvoji, tables: nabidka.tables(items) };
    };

    // Okruh dne: do 3. 1. 2027 podle dne v týdnu (pondělí vždy osobnost), od pondělí 4. 1. 2027 zamíchaný (přání hráče 24. 12. 2026,
    // kdo hraje pravidelně, okruh znal předem). V každém týdnu je každý okruh jednou, pořadí podle semínka týdne, stejné pro
    // všechny, a žádný okruh není dva dny po sobě ani přes přelom týdne. Každý okruh je dál jednou týdně, takže se věci
    // neopakují dřív než dosud.
    const SHUFFLE_FROM = '2027-01-04';
    const weeks = [];
    const weekOrder = (week) => {
        while (weeks.length <= week) {
            const number = weeks.length;
            const last = number ? weeks[number - 1][GROUPS.length - 1] : GROUPS[H.rotationIndex(H.shiftDay(SHUFFLE_FROM, -1), GROUPS.length)].id;
            const rng = core.createSeededRandom(`hadej-co|tyden|${H.shiftDay(SHUFFLE_FROM, number * GROUPS.length)}`);
            const order = H.shuffle(GROUPS.map(group => group.id), rng);
            if (order[0] === last) {
                const other = 1 + Math.floor(rng() * (order.length - 1));
                [order[0], order[other]] = [order[other], order[0]];
            }
            weeks.push(order);
        }
        return weeks[week];
    };
    const dailyGroupId = (day) => {
        const index = H.rotationIndex(day, GROUPS.length);
        if (day < SHUFFLE_FROM) return GROUPS[index].id;
        return weekOrder(Math.floor((H.dayNumber(day) - H.dayNumber(SHUFFLE_FROM)) / GROUPS.length))[index];
    };
    const dailySeed = (day) => `hadej-co|${day}`;
    const newRound = ({ item, mode, day = '', level = 'medium', seed }) => ({
        mode, day, level, seed, item, log: [], revealed: false, points: 0, questions: 0, wrong: 0, done: false, won: false, gaveUp: false, ms: 0
    });
    // Hra dne: stejná věc pro všechny (semínko = den, skupina podle dne, jen známé věci seřazené podle Q)
    const dailyPool = (data, day) => data.items.filter(item => item.group === dailyGroupId(day) && DAILY_TIERS.includes(item.tier)).sort((a, b) => a.q.localeCompare(b.q));
    // Od 23. 12. 2026 hlavně Lehká a bez opakování (H.dailyPlanner), dřívější dny podle dailyPool beze změny
    const DAILY_START = '2026-11-13';
    const planners = new WeakMap();
    const plannerOf = (data) => {
        if (!planners.has(data)) {
            const buckets = new Map();
            const bucketsOf = (group) => {
                if (!buckets.has(group)) {
                    const of = (tier) => data.items.filter(item => item.group === group && item.tier === tier).sort((a, b) => a.q.localeCompare(b.q));
                    buckets.set(group, { 1: of(1), 2: of(2) });
                }
                return buckets.get(group);
            };
            planners.set(data, H.dailyPlanner({ start: DAILY_START, seedOf: dailySeed, groupOf: dailyGroupId, bucketsOf, legacy: (day) => H.pickSeeded(dailyPool(data, day), dailySeed(day)) }));
        }
        return planners.get(data);
    };
    const dailyItem = (data, day) => plannerOf(data)(day);
    const dailyRound = (data, day) => {
        const item = dailyItem(data, day);
        return item ? newRound({ item, mode: 'daily', day, level: 'medium', seed: dailySeed(day) }) : null;
    };
    // Hra z archivu: věc toho dne, vždy od začátku a vždy podle nových pravidel (příznak archive musí být v kole od prvního kroku)
    const archiveRound = (data, day) => { const round = dailyRound(data, day); return round ? { ...round, archive: true } : null; };
    // Volná hra: nejdřív náhodná skupina, pak věc (skupiny se tak střídají, i když je osobností nejvíc)
    // day = den začátku kola (podle něj sada otázek a ceny, uloží se s rozehranou hrou)
    const practiceRound = (data, levelId, seed, avoid = [], day = '') => {
        const level = LEVELS[levelId] || LEVELS.medium;
        const rng = core.createSeededRandom(`hadej-co|${seed}`);
        const groups = GROUPS.filter(group => data.items.some(item => item.group === group.id && level.tiers.includes(item.tier)));
        if (!groups.length) return null;
        const group = groups[Math.floor(rng() * groups.length)];
        const pool = data.items.filter(item => item.group === group.id && level.tiers.includes(item.tier)).sort((a, b) => a.q.localeCompare(b.q));
        const item = H.pickSeeded(pool, `${seed}|${group.id}`, avoid);
        return item ? newRound({ item, mode: 'practice', level: level.id, seed, day }) : null;
    };

    // Sada otázek kola: hra dne před 22. 12. 2026 původní (přehrání uložených zápisů 20. a 21. 12.), ostatní i otázky od 22. 12. 2026.
    // Hra z archivu (round.archive, přání hráče 21. 12. 2026) má vždy nová pravidla, i u dne před 22. 12.
    const usesV2 = (round) => round.mode !== 'daily' || Boolean(round.archive) || String(round.day || '') >= QUESTIONS_V2_FROM;
    const GENERAL_V2 = GENERAL.flatMap(id => [id, ...GENERAL2.filter(extra => GENERAL2_AFTER[extra] === id)]);
    // Od 23. 12. 2026 navíc Jsi chemický prvek? za Jsi jídlo nebo pití?
    const GENERAL_V3 = GENERAL_V2.flatMap(id => [id, ...Druhy.GENERAL3.filter(extra => Druhy.GENERAL3_AFTER[extra] === id)]);
    const generalIds = (round) => (usesV3(round) ? GENERAL_V3 : usesV2(round) ? GENERAL_V2 : GENERAL);
    const kindIdsOf = (kind, v2, v6 = false) => {
        const def = KINDS[kind];
        return v2 ? [...def.qs, ...(def.qs2 || []).filter(id => !def.qs.includes(id)), ...(v6 && def.qs3 ? def.qs3 : [])] : def.qs;
    };
    const kindIds = (round) => kindIdsOf(round.item.kind, usesV2(round), usesV6(round));
    // Nová pravidla (nabídka po stupních s cenou, tip bez našeptávače): hra dne od 22. 12. 2026, volná hra začatá od toho dne
    // a hra z archivu za kterýkoli den (archiveRound)
    const usesTiers = (round) => Boolean(round && round.archive) || String((round && round.day) || '') >= TIERS_FROM;
    const tierOf = (id) => (QUESTIONS[id] && QUESTIONS[id].tier) || 1;
    // Ceník kola: volná hra vždy nový, hádanka dne (i z archivu) podle dne
    const costsV2 = (round) => Boolean(round) && (round.mode === 'practice' || String(round.day || '') >= COST_V2_FROM);
    const costsOf = (round) => (costsV2(round) ? TIER_COST_V2 : TIER_COST);
    const costOf = (round, id) => (usesTiers(round) ? costsOf(round)[tierOf(id)] : 1);
    // Otázky druhu společné všem druhům, které podle odpovědí na otázky na okruh ještě připadají v úvahu (Ano na Jsi člověk? odemkne
    // otázky všech osobností, Ano na Jsi stavba? otázky všech staveb). Jen po Ano na otázku na okruh: Ne na všechny okruhy nechá
    // jen chemické prvky, ale okruh to pro hráče není (jako v hadej-co-nabidka.js). Pořadí podle prvního druhu, nic neprozradí.
    const sharedKindIds = (round) => {
        if (!nabidka.explicit(round)) return [];
        const kinds = nabidka.candidates(round);
        if (!kinds.length) return [];
        const lists = kinds.map(kind => new Set(kindIdsOf(kind, true, usesV6(round))));
        return kindIdsOf(kinds[0], true, usesV6(round)).filter(id => lists.every(list => list.has(id)));
    };
    // Otázky kola: před odhalením obecné a Co jsi zač?, po odhalení i otázky druhu. Jen ty, na které věc zná odpověď.
    // Od 22. 12. 2026 navíc: před Co jsi zač? jsou k dispozici i otázky společné okruhu (bez velkých) a velké otázky (jméno,
    // tvůrce, místo) až po Co jsi zač?
    // Od 23. 12. 2026 (usesV3) před odhalením druhu i otázky na druh (hadej-co-druhy.js), které ještě připadají v úvahu: všechny
    // možné druhy jsou v jejich scope. Jsou první mezi otázkami druhu (nabídka je ukáže před otázkami společnými okruhu).
    const druhyIds = (round) => {
        if (!usesV3(round) || round.revealed) return [];
        const kinds = nabidka.candidates(round);
        return Druhy.IDS.filter(id => !Druhy.GENERAL3.includes(id) && Druhy.fits(id, kinds));
    };
    const idsFor = (round) => {
        if (!usesTiers(round)) {
            const ids = ['zaco', ...generalIds(round).filter(id => id in round.item.a)];
            if (round.revealed) ids.push(...kindIds(round).filter(id => id in round.item.a));
            return ids;
        }
        const big = (id) => round.revealed || tierOf(id) < 3;
        const druhy = druhyIds(round);
        const kind = (round.revealed ? kindIds(round) : sharedKindIds(round)).filter(id => !druhy.includes(id));
        return ['zaco', ...generalIds(round).filter(id => id in round.item.a && big(id)), ...[...druhy, ...kind].filter(id => id in round.item.a && big(id))];
    };
    const askedIn = (round) => new Set(round.log.filter(entry => entry[0] === 'q').map(entry => entry[1]));
    // settled = odpověď už plyne z odpovědí (data = prepare(…) kvůli tabulkám, bez dat jen z významu otázek)
    const questionsFor = (round, data) => {
        const asked = askedIn(round);
        const ids = idsFor(round);
        const settled = nabidka.settled(round, data && data.tables);
        // dull = odpověď je u všech věcí možných druhů stejná (od 26. 12. 2026), late = skoro vždy stejná, bits = kolik otázka rozliší
        // Dokud hráč nezná okruh, zůstává nabídka jako dřív (otázky na okruh napřed).
        const guided = Boolean(data) && usesV5(round) && nabidka.explicit(round);
        const answered = (id) => settled.has(id) || (id === 'zaco' && round.revealed) || nabidka.needless(round, id);
        const dull = guided ? odhad.needless(round, data, ids.filter(id => !asked.has(id) && !answered(id))) : new Set();
        const guess = guided ? odhad.guess(round, data) : null;
        // Otázka na druh zůstává v nabídce, dokud druh není odhalený, i když je odpověď skoro jistá: odemkne otázky druhu levněji než
        // Co jsi zač? (jinak by hráč, který druh uhodl z odpovědí, musel zaplatit 6 bodů)
        const guide = (id) => {
            const opens = !round.revealed && Druhy.IDS.includes(id);
            const { bits, sure } = guess(id);
            return { dull: !opens && (dull.has(id) || nabidka.knownByTip(round, id, data)), late: !opens && sure >= SURE, bits };
        };
        // Co jsi zač? po odhalení druhu otázkami na druh (od 23. 12. 2026) už nic nového neřekne
        return ids.map(id => {
            const question = {
                id, text: QUESTIONS[id].text, asked: asked.has(id), kind: !GENERAL_ALL.includes(id) && !Druhy.GENERAL3.includes(id) && id !== 'zaco',
                settled: answered(id), tier: tierOf(id), cost: costOf(round, id)
            };
            return guided && !question.asked && !question.settled ? { ...question, ...guide(id), sorted: usesV6(round) && round.revealed } : question;
        });
    };
    // Téměř jistá odpověď: aspoň 95 % věcí, které odpovědím ještě odpovídají, ji má stejnou
    const SURE = 0.95;
    // Velká otázka stojí za to, když rozliší aspoň devět desetin toho, co nejlepší levnější
    const GOLD_SHARE = 0.9;
    // Fronta stupně: obecné a otázky druhu se střídají (druh první), otázky s téměř jistou odpovědí (late) na konci. U velkých
    // je první Co jsi zač?, pak otázky druhu, pak jméno.
    const isLate = (q) => (q.late === undefined ? Boolean(QUESTIONS[q.id].late) : q.late);
    const lateLast = (list) => [...list.filter(q => !isLate(q)), ...list.filter(isLate)];
    const alternate = (a, b) => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter(Boolean);
    const queueOf = (open, tier) => {
        const mine = open.filter(q => q.tier === tier);
        // Od 28. 12. 2026 otázky odhaleného druhu za bod podle toho, kolik toho rozliší (dřív pořadí ze seznamu, hráč slyšel jedno Ne za
        // druhým). Dokud druh odhalený není, drží otázky na druh svoje místo.
        const own = mine.filter(q => q.kind);
        const kind = lateLast(tier === 1 && own.some(q => q.sorted) ? [...own].sort((a, b) => (b.bits || 0) - (a.bits || 0)) : own);
        const general = lateLast(mine.filter(q => !q.kind));
        if (tier !== 3) return alternate(kind, general);
        const big = [...general.filter(q => q.id === 'zaco'), ...kind, ...general.filter(q => q.id !== 'zaco')];
        // Od 26. 12. 2026: velká otázka, která rozliší míň věcí než některá levnější (Část státu vedle Státu, Počet slov), pustí
        // napřed první, která za to stojí, a když taková není, zaplní její místo levnější otázka (OFFER_FILL). Když levnějších
        // zbývá míň než pět, nabídnou se i slabší velké, ať je z čeho vybírat.
        if (!big.some(q => q.bits !== undefined)) return big;
        const cheap = open.filter(q => q.tier < 3);
        const least = GOLD_SHARE * Math.max(0, ...cheap.map(q => q.bits));
        const worth = (q) => q.id === 'zaco' || q.bits >= least;
        const weak = cheap.length >= 5 ? [] : big.filter(q => !worth(q)).sort((a, b) => b.bits - a.bits);
        return [...big.filter(worth), ...weak];
    };
    // Pět míst nabídky ze seznamu otevřených otázek (seřazené podle stupně, slot = stupeň místa)
    const slotsOf = (open) => {
        const queues = { 1: queueOf(open, 1), 2: queueOf(open, 2), 3: queueOf(open, 3) };
        const slots = { 1: queues[1].splice(0, OFFER_SLOTS[1]), 2: queues[2].splice(0, OFFER_SLOTS[2]), 3: queues[3].splice(0, OFFER_SLOTS[3]) };
        for (const tier of [1, 2, 3]) {
            for (const from of OFFER_FILL[tier]) while (slots[tier].length < OFFER_SLOTS[tier] && queues[from].length) slots[tier].push(queues[from].shift());
        }
        return [1, 2, 3].flatMap(tier => slots[tier].map(q => ({ ...q, slot: tier }))).sort((a, b) => a.tier - b.tier);
    };
    // Otevřené otázky: nepoložené, jejichž odpověď z dosavadních odpovědí neplyne
    const openFor = (round, data) => {
        const open = questionsFor(round, data).filter(q => !q.asked && !q.settled);
        // Nabídka nikdy nevyschne: když zbudou jen otázky, jejichž odpověď je u všech věcí stejná, zůstanou
        const live = open.filter(q => !q.dull);
        return live.length ? live : open;
    };
    // Nabídka: do 21. 12. 2026 všechny otevřené otázky, od 22. 12. 2026 pět míst po stupních
    const offerFor = (round, data) => (usesTiers(round) ? slotsOf(openFor(round, data)) : openFor(round, data));
    // Položit jde i otázku mimo nabídku (přehrání starších zápisů dá stejné body). Od 22. 12. 2026 jen otázku, která je v kole
    // k dispozici (velká až po Co jsi zač?, otázka druhu až po odhalení okruhu nebo druhu). Obrazovka navíc pustí jen otázku z nabídky.
    // Od 26. 12. 2026 odhalí druh i druh stavby, druh jídla a řád: otázky na druh ze zápisu staršího kola (Jsi kostel? po Klášter.) jdou
    // přehrát dál, jen se nenabízejí.
    const askable = (round, id) => idsFor(round).includes(id) || (usesV5(round) && round.revealed && Druhy.IDS.includes(id) && id in round.item.a);
    const canAsk = (round, id) => !round.done && askable(round, id) && !askedIn(round).has(id);
    // Značka správného tipu rodovým jménem v zápisu (['g', q, 'rod'], hádanka dne od 23. 12. 2026, hadej-co-tip.js)
    const GENUS_MARK = 'rod';
    // Skoro správný tip (Ano, ale buď přesnější, hadej-co-tip.js closeness 'part') nese v zápisu značku NEAR_MARK a nestojí bod (přání
    // hráče 24. 12. 2026): ve volné hře hned, v hádance dne (i z archivu) podle dne od 26. 12. 2026, ať starší dny sedí s pořadím
    // dne. Zápis bez značky (starší verze aplikace) i špatný tip stojí bod dál.
    const NEAR_MARK = 'cast';
    const freeNear = (round) => Boolean(round) && usesTiers(round) && (round.mode === 'practice' || String(round.day || '') >= QUESTIONS_V5_FROM);
    // Jeden krok (otázka, tip, vzdání) na kole; stejné kroky ze zápisu obnoví rozehranou hru
    const step = (round, entry) => {
        if (round.done || !Array.isArray(entry)) return round;
        const [type, value] = entry;
        if (type === 'q') {
            if (!canAsk(round, value)) return round;
            const next = { ...round, log: [...round.log, ['q', value]], revealed: round.revealed || value === 'zaco', questions: round.questions + 1, points: round.points + costOf(round, value) };
            // Od 23. 12. 2026: když z odpovědí zbude jediný druh (okruh hráč zná), druh je odhalený jako po Co jsi zač?
            return !next.revealed && usesV3(next) && nabidka.kindKnown(next) ? { ...next, revealed: true } : next;
        }
        if (type === 'g') {
            if (typeof value !== 'string' || !/^Q\d+$/.test(value) || round.log.some(e => e[0] === 'g' && e[1] === value)) return round;
            // Správný tip rodovým jménem (hádanka dne od 23. 12. 2026, hadej-co-tip.js genusTip) nese značku GENUS_MARK jen pro
            // zobrazení: body i výsledek jsou stejné jako u celého jména
            const right = value === round.item.q;
            const near = !right && entry[2] === NEAR_MARK && freeNear(round);
            const log = [...round.log, right && entry[2] === GENUS_MARK ? ['g', value, GENUS_MARK] : near ? ['g', value, NEAR_MARK] : ['g', value]];
            if (right) return { ...round, log, done: true, won: true };
            return near ? { ...round, log } : { ...round, log, wrong: round.wrong + 1, points: round.points + 1 };
        }
        // Napsaný tip mimo data hry: vždy špatný tip (stejný text podruhé bez ohledu na velikost písmen a diakritiku nic nestojí)
        if (type === 't') {
            const parsed = H.parseTextEntry(entry);
            if (!parsed || H.textKeys(round.log).has(H.guessTextKey(parsed[1]))) return round;
            if (entry[2] === NEAR_MARK && freeNear(round)) return { ...round, log: [...round.log, [...parsed, NEAR_MARK]] };
            return { ...round, log: [...round.log, parsed], wrong: round.wrong + 1, points: round.points + 1 };
        }
        if (type === 'x') return { ...round, log: [...round.log, ['x']], done: true, won: false, gaveUp: true };
        return round;
    };
    const ask = (round, id) => step(round, ['q', id]);
    const guess = (round, q, genus = false) => step(round, genus ? ['g', q, GENUS_MARK] : ['g', q]);
    const guessText = (round, text) => step(round, ['t', text]);
    // Skoro správný tip: věc z dat (q), nebo napsaný text
    const guessNear = (round, q, text = '') => step(round, q ? ['g', q, NEAR_MARK] : ['t', text, NEAR_MARK]);
    const giveUp = (round) => step(round, ['x']);
    const replay = (round, log) => (Array.isArray(log) ? log.reduce(step, round) : round);
    const setTime = (round, ms) => ({ ...round, ms: Math.max(0, Math.round(Number(ms) || 0)) });
    // Zápis pro obrazovku: otázky s odpověďmi a tipy (správný, špatný; napsaný tip mimo data hry jako špatný, typed)
    // Správný tip rodovým jménem má genus: true (karta Ano, je to Volavka rusohlavá!)
    const history = (round, data) => round.log.map(([type, value, mark]) => {
        if (type === 'q') return { type: 'q', id: value, question: QUESTIONS[value].text, answer: answerText(round.item, value) };
        if (type === 'g') {
            const other = data && data.byQ.get(value);
            const right = value === round.item.q;
            return { type: 'g', q: value, name: other ? other.n : value, right, ...(right && mark === GENUS_MARK ? { genus: true } : {}), ...(mark === NEAR_MARK ? { free: true } : {}) };
        }
        if (type === 't') return { type: 'g', q: '', name: value, right: false, typed: true, ...(mark === NEAR_MARK ? { free: true } : {}) };
        return { type: 'x' };
    }).filter(Boolean);

    // Co z odpovědi vyplynulo vyloučením (hlášení hráče 27. 12. 2026: „Nikde mi to neřeklo že jde o jídlo“): hráč slyšel samá Ne a okruh ani
    // druh, který zbyl, mu hra nikde zřetelně neohlásila. Vrátí Map pořadí v zápisu → { circle } (nově známý okruh, klíč jako circlesFor)
    // nebo { kind } (nově známý druh). Po přímém Ano (Jsi sýr? Ano.), po Co jsi zač? a po druhu stavby, jídla nebo řádu nic neohlašuje.
    const circlesFor = (round) => (nabidka.explicit(round) ? [...new Set(nabidka.candidates(round).map(nabidka.classOf))].sort() : []);
    const newsOf = (round) => {
        const found = new Map();
        if (!usesTiers(round)) return found;
        let state = { ...round, log: [], revealed: false, points: 0, questions: 0, wrong: 0, done: false, won: false, gaveUp: false };
        let circle = '';
        round.log.forEach((entry, index) => {
            const wasRevealed = state.revealed;
            state = step(state, entry);
            const next = circlesFor(state).join('|');
            const id = entry[1];
            const direct = entry[0] !== 'q' || id === 'zaco' || Druhy.VALUE_IDS.includes(id) || Druhy.valueOf(round.item.a[id]) === 1;
            if (!direct && state.revealed && !wasRevealed) found.set(index, { kind: round.item.kind });
            else if (!direct && !state.revealed && next && next !== circle) found.set(index, { circle: next });
            circle = next;
        });
        return found;
    };

    const parseLog = (list) => (Array.isArray(list) ? list.slice(0, 400).map(entry => {
        if (!Array.isArray(entry)) return null;
        if (entry[0] === 'x') return ['x'];
        if (entry[0] === 'q' && QUESTIONS[entry[1]]) return ['q', entry[1]];
        if (entry[0] === 'g' && /^Q\d{1,10}$/.test(entry[1])) return [GENUS_MARK, NEAR_MARK].includes(entry[2]) ? ['g', entry[1], entry[2]] : ['g', entry[1]];
        const typed = H.parseTextEntry(entry);
        return typed && entry[2] === NEAR_MARK ? [...typed, NEAR_MARK] : typed;
    }).filter(Boolean) : []);

    // Hranice výsledku podle sady pravidel kola (do 21. 12. 2026 otázka za bod, od 22. 12. 2026 cena podle stupně)
    const limitsOf = (round) => (!usesTiers(round) ? LIMITS_OLD : costsV2(round) ? LIMITS_V2 : LIMITS_TIERS);
    const isBonus = (round) => Boolean(round.won) && round.points <= limitsOf(round).bonus;
    const isMaster = (round) => Boolean(round.won) && round.points <= limitsOf(round).master;
    const store = H.make({
        key: KEY, dailyName: 'hádanku dne', levels: LEVELS, xp: XP, parseLog, bonusLabel: (round) => `za vyřešení do ${limitsOf(round).bonus} bodů`,
        isBonus: (points, round) => points <= limitsOf(round || {}).bonus
    });
    // Den rozehrané volné hry: volná hra začatá před 22. 12. 2026 (bez dne, nebo se dnem před TIERS_FROM) se obnoví s dnešním dnem,
    // takže dohraje podle nových pravidel (nabídka po stupních s cenou, tip bez našeptávače). Přání hráče 22. 12. 2026: stará
    // nabídka všech otázek za bod vedle hádanky dne po stupních mátla. Volná hra nemá pořadí, zápis se přehraje podle nových
    // pravidel (otázku, kterou nová pravidla na tom místě nepustí, přehrání vynechá) a body se spočítají podle ceny.
    const practiceDay = (play, today) => (String(play.day || '') >= TIERS_FROM ? play.day : today);
    // Rozehraná hra zpět: stejná věc ze stejného semínka a kroky ze zápisu
    const resumeRound = (state, data, today) => {
        const play = state.play;
        if (!play || (play.mode === 'daily' && play.day !== today)) return null;
        const round = play.mode === 'daily' ? dailyRound(data, today) : (() => {
            const item = data.byQ.get(play.q);
            return item ? newRound({ item, mode: 'practice', level: play.level, seed: play.seed, day: practiceDay(play, today) }) : null;
        })();
        if (!store.playFits(play, round)) return null;
        return { ...replay(round, play.log), ms: play.ms };
    };
    // Hotová hra dne znovu (po dohrání): ze záznamu dne
    const doneRound = (entry, data, day) => {
        const round = dailyRound(data, day);
        if (!entry || !round || entry.q !== round.item.q) return null;
        const done = replay(round, entry.log);
        return done.done ? { ...done, ms: entry.ms } : { ...done, done: true, won: entry.won, gaveUp: !entry.won, ms: entry.ms };
    };
    const rankValue = (round) => H.rankValue(round.points, round.ms, round.won);
    const rankVariant = (round) => round.item.q;
    const pointsText = (points) => H.plural(points, 'bod', 'body', 'bodů');
    const resultTitle = (round) => (!round.won ? 'Tentokrát nevyřešeno' : isMaster(round) ? 'Mistrovská dedukce' : isBonus(round) ? 'Skvělé pátrání' : 'Vyřešeno');
    // Body ze zápisu (rozehraná hra na Dnes): otázky podle ceny, napsané a špatné tipy po bodu
    const logPoints = (log, { day = '', q = '', mode = '', archive = false } = {}) => (Array.isArray(log) ? log : []).reduce((sum, entry) => sum
        + (entry[0] === 'q' ? costOf({ day, mode, archive }, entry[1]) : entry[2] === NEAR_MARK && freeNear({ day, mode, archive }) ? 0 : entry[0] === 't' || (entry[0] === 'g' && entry[1] !== q) ? 1 : 0), 0);

    // Řádek hry dne na záložce Dnes
    const homeView = (state, day) => {
        const done = store.dailyDone(state, day);
        const streak = store.dailyStreak(state, day);
        const series = streak > 1 ? `, série ${streak} dní` : '';
        if (done) {
            const text = done.won ? `Vyřešeno za ${pointsText(done.points)}` : 'Nevyřešeno';
            return { status: 'done', text, short: done.won ? pointsText(done.points) : 'Nevyřešeno', cta: 'Ukázat', label: `Hádej, co jsem: hotovo, ${text}${series}. Ukázat výsledek` };
        }
        const play = state.play && state.play.mode === 'daily' && state.play.day === day ? state.play : null;
        if (play) {
            const points = logPoints(play.log, play);
            return { status: 'progress', text: `Rozehráno · ${pointsText(points)}`, short: 'Rozehráno', cta: 'Hrát dál', label: `Hádej, co jsem: rozehráno, zatím ${pointsText(points)}. Hrát dál` };
        }
        return { status: 'new', text: 'Uhodni, co si Mudrlant myslí', short: 'Detektivka', cta: 'Hrát', label: `Hádej, co jsem: Mudrlant si myslí věc, ptej se a uhodni ji, stejné pro všechny${series}. Hrát` };
    };

    return {
        KEY, DATA_URL, ART, QUESTIONS, GENERAL, GENERAL_REQUIRED, GENERAL2, GENERAL_ALL, QUESTIONS_V2_FROM, QUESTIONS_V3_FROM, usesV3, QUESTIONS_V4_FROM, usesV4, QUESTIONS_V5_FROM, usesV5, QUESTIONS_V6_FROM, usesV6, SURE, GENERAL_V3, KINDS, MIN_KIND_QUESTIONS, FOOD_SHORT: Jidlo.SHORT, GROUPS, GROUP_BY_ID, LEVELS, DAILY_TIERS, BONUS_POINTS, XP,
        TIERS_FROM, TIER_COST, COST_V2_FROM, TIER_COST_V2, OFFER_SLOTS, LIMITS_OLD, LIMITS_TIERS, LIMITS_V2, usesTiers, tierOf, costsV2, costsOf, costOf, limitsOf, isBonus, isMaster, logPoints, openFor,
        YES, NO, UNSURE, ALIVE, POP_TEXT, centuryText, decadeText, decadeIn, inContinent, fromContinent, answerText, prepare, dailyGroupId, dailySeed, dailyPool, dailyItem, dailyRound, archiveRound,
        practiceRound, usesV2, questionsFor, offerFor, settledFor: (round, data) => nabidka.settled(round, data && data.tables), candidatesFor: (round) => nabidka.candidates(round), circlesFor, newsOf, canAsk, step, ask, guess, guessText, giveUp, replay, setTime, history, parseLog, practiceDay, resumeRound, doneRound,
        rankValue, rankVariant, pointsText, resultTitle, homeView, suggest: H.suggest, resolve: H.resolve, GENUS_MARK, NEAR_MARK, freeNear, guessNear, SHUFFLE_FROM,
        ...store
    };
});
