// Hádej, co jsem: Mudrlant (detektiv s lupou) si myslí věc z dat aplikace (osobnost, zvíře, stát, město, hora, stavba, film, kniha,
// obraz, jídlo, chemický prvek). Hráč se ptá z nabídky otázek, odpovědi jsou slovo nebo ano a ne. Na začátku je okruh skrytý a nabízejí
// se jen obecné otázky. Otázka Co jsi zač? (stojí bod jako každá jiná) prozradí druh a odemkne otázky k němu. Tip se píše s našeptávačem
// nad známými věcmi, špatný tip stojí bod. Napsaný tip, který v datech hry není, je špatný tip jako každý jiný (v zápisu ['t', text]).
// Body = otázky + špatné tipy, méně vyhrává, při shodě rychlejší čas. Bez limitu, jen Vzdát.
// Odpovědi spočítal předem skript scripts/build-hadej.mjs do data/hadej-co.json (jen z dat témat a z Wikidat, bez odhadů): u věci
// je jen otázka, na kterou data znají jednoznačnou odpověď, a do hry se dostane jen věc, která má odpověď na všechny povinné otázky
// (obecné a povinné svého druhu). Od hádanky 22. 12. 2026 (QUESTIONS_V2_FROM) je otázek víc (GENERAL2, KINDS[druh].qs2, doplnil
// scripts/build-hadej-v2.mjs), starší hádanky dne a archiv mají původní sadu. Nabídka (offerFor) vynechá otázky, jejichž odpověď
// už plyne z odpovědí (hadej-co-nabidka.js). Test spolehlivosti: tests/hadej-co.test.js. Popis: docs/sovicka/66-hadej.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./hadej.js') : root.MudrlantHadej,
        isNode ? require('./hadej-co-nabidka.js') : root.MudrlantHadejCoNabidka);
    if (isNode) module.exports = api;
    else root.MudrlantHadejCo = api;
})(typeof self !== 'undefined' ? self : this, (core, H, Nabidka) => {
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

    // Otázky: text, formát odpovědi a krátký popisek do zápisu. Obecné (GENERAL) jsou u každé věci, ostatní podle druhu.
    const QUESTIONS = {
        zaco: { text: 'Co jsi zač?' },
        clovek: { text: 'Jsi člověk?', fmt: yesNo },
        zvire: { text: 'Jsi zvíře?', fmt: yesNo },
        mapa: { text: 'Máš na mapě své pevné místo?', fmt: yesNo },
        stavba: { text: 'Jsi stavba?', fmt: yesNo },
        dilo: { text: 'Jsi film, seriál, kniha nebo obraz?', fmt: yesNo },
        jidlo: { text: 'Jsi jídlo nebo pití?', fmt: yesNo },
        dnes: { text: 'Žiješ, nebo existuješ ještě dnes?', fmt: (v) => (v === 'ruina' ? 'Ano, ale jen jako zřícenina.' : yesNo(v)) },
        stari: { text: 'Pocházíš z doby před rokem 1900?', fmt: (v) => (v === 'n1' ? 'Ano, rok mého narození je před rokem 1900.' : v === 'n0' ? 'Ne, rok mého narození je 1900 nebo pozdější.' : yesNo(v)) },
        evropa: { text: 'Pocházíš z Evropy?', fmt: (v) => (v === 'cast' ? 'Zčásti, ležím v Evropě i mimo ni.' : yesNo(v)) },
        pismeno: { text: 'Na jaké písmeno začíná tvé jméno?', fmt: (v) => `Na písmeno ${v}.` },
        slova: { text: 'Kolik slov má tvé jméno?', fmt: words },
        // Osobnosti
        zena: { text: 'Jsi žena?', fmt: yesNo },
        odkud: { text: 'Ze kterého kontinentu pocházíš?', fmt: fromContinent },
        rodiste: { text: 'Ve kterém dnešním státě leží tvé rodiště?', fmt: (v) => `V dnešním státě ${v}.` },
        stoleti: { text: 'Ve kterém století je tvůj rok narození?', fmt: (v) => centuryText(v, false) },
        nobel: { text: 'Máš Nobelovu cenu?', fmt: yesNo },
        oscar: { text: 'Máš Oscara za herecký nebo režijní výkon?', fmt: yesNo },
        sport: { text: 'Jaký je tvůj sport?', fmt: (v) => `${cap(v)}.` },
        // Zvířata
        rad: { text: 'Do kterého řádu patříš?', fmt: (v) => `Do řádu ${v}.` },
        celed: { text: 'Do které čeledi patříš?', fmt: (v) => `Do čeledi ${v}.` },
        velky: { text: 'Jsi větší než člověk?', fmt: yesNo },
        ohrozeny: { text: 'Jsi ohrožený druh?', fmt: yesNo },
        // Místa a stavby
        kontinent: { text: 'Na kterém kontinentu ležíš?', fmt: inContinent },
        stat: { text: 'Ve kterém státě ležíš?', fmt: (v) => `Ve státě ${v}.` },
        more: { text: 'Máš přístup k moři?', fmt: yesNo },
        obyv10: { text: 'Máš víc než 10 milionů obyvatel?', fmt: yesNo },
        vetsiCesko: { text: 'Máš větší rozlohu než Česko?', fmt: yesNo },
        hlavniPismeno: { text: 'Na jaké písmeno začíná tvé hlavní město?', fmt: (v) => `Na písmeno ${v}.` },
        jazyk: { text: 'Jaký je tvůj úřední jazyk?', fmt: (v) => `${cap(v)}.` },
        hlavni: { text: 'Jsi hlavní město svého státu?', fmt: yesNo },
        milion: { text: 'Máš víc než milion obyvatel?', fmt: yesNo },
        vyska4: { text: 'Jsi vyšší než 4 000 metrů?', fmt: yesNo },
        hloubka: { text: 'Jsi hlubší než 100 metrů?', fmt: yesNo },
        mesto: { text: 'Ve kterém městě stojíš?', fmt: (v) => `Ve městě ${v}.` },
        vyska100: { text: 'Jsi vyšší než 100 metrů?', fmt: yesNo },
        // Díla
        desetileti: { text: 'Ze kterého desetiletí pocházíš?', fmt: decadeText },
        zeme: { text: 'Ze které země pocházíš?', fmt: (v) => `Moje země: ${v}.` },
        delka: { text: 'Trváš déle než dvě hodiny?', fmt: yesNo },
        oscarFilm: { text: 'Máš Oscara za nejlepší film?', fmt: yesNo },
        stoletiDila: { text: 'Ze kterého století pocházíš?', fmt: (v) => centuryText(v, true) },
        jazykDila: { text: 'Jaký je tvůj původní jazyk?', fmt: (v) => `${cap(v)}.` },
        sbirka: { text: 'Kde tě můžu vidět?', fmt: (v) => `Ve sbírce ${v}.` },
        technika: { text: 'Jakou technikou tě namalovali?', fmt: (v) => `${cap(v)}.` },
        // Jídlo a prvky
        mleko: { text: 'Z jakého mléka tě vyrábějí?', fmt: (v) => MILK[v] || '' },
        skupenstvi: { text: 'Jaké máš skupenství při pokojové teplotě?', fmt: (v) => PHASE[v] || '' },
        kov: { text: 'Jsi kov?', fmt: yesNo },
        z20: { text: 'Je tvé protonové číslo větší než 20?', fmt: yesNo },
        znacka: { text: 'Na jaké písmeno začíná tvá chemická značka?', fmt: (v) => `Na písmeno ${v}.` },
        // --- Od 22. 12. 2026 (QUESTIONS_V2_FROM) ---
        pismeno2: { text: 'Na jaké písmeno začíná druhé slovo tvého jména?', fmt: (v) => (v === '-' ? 'Mé jméno má jen jedno slovo.' : `Na písmeno ${v}.`) },
        cesko: { text: 'Pocházíš z Česka?', fmt: (v) => (v === 'cs' ? 'Jsem z Československa.' : v === 'cast' ? 'Zčásti, jsem z Česka i odjinud.' : yesNo(v)) },
        // Osobnosti: narození, úmrtí, věk, čím je jméno známé
        desetiletiNar: { text: 'Ve kterém desetiletí je tvůj rok narození?', fmt: decadeIn },
        stoletiUmrti: { text: 'Ve kterém století je tvůj rok úmrtí?', fmt: orAlive((v) => centuryText(v, false)) },
        vek50: { text: 'Překročil tvůj věk 50 let?', fmt: yesNo },
        vek80: { text: 'Překročil tvůj věk 80 let?', fmt: yesNo },
        umrtiJinde: { text: 'Leží místo tvého úmrtí v jiném státě než rodiště?', fmt: orAlive(yesNo) },
        statUmrti: { text: 'Ve kterém dnešním státě leží místo tvého úmrtí?', fmt: orAlive((v) => `V dnešním státě ${v}.`) },
        obor: { text: 'Čím je tvé jméno známé?', fmt: (v) => `${cap(v)}.` },
        politika: { text: 'Proslavila tě politika?', fmt: yesNo },
        valka: { text: 'Proslavilo tě válečnictví?', fmt: yesNo },
        vira: { text: 'Proslavila tě víra a církev?', fmt: yesNo },
        objevy: { text: 'Proslavily tě objevitelské cesty?', fmt: yesNo },
        oblast: { text: 'Ve které oblasti techniky je tvé hlavní dílo?', fmt: (v) => `${cap(v)}.` },
        titul: { text: 'Jaký je tvůj panovnický titul?', fmt: (v) => `${cap(v)}.` },
        rod: { text: 'Ze kterého rodu pocházíš?', fmt: (v) => `Můj rod: ${v}.` },
        stoletiVlady: { text: 'Ve kterém století začala tvá vláda?', fmt: (v) => centuryText(v, false) },
        vlada20: { text: 'Trvala tvá vláda déle než 20 let?', fmt: yesNo },
        urad: { text: 'Jaký je tvůj nejvyšší úřad?', fmt: (v) => `${cap(v)}.` },
        desetiletiUradu: { text: 'Ve kterém desetiletí začal tvůj úřad?', fmt: decadeIn },
        filmDesetileti: { text: 'Ve kterém desetiletí vznikl tvůj nejslavnější film?', fmt: decadeIn },
        obdobi: { text: 'Ze kterého hudebního období pocházíš?', fmt: (v) => `${cap(v)}.` },
        zanrHudby: { text: 'Jaký je tvůj hudební žánr?', fmt: (v) => `${cap(v)}.` },
        jazykPsani: { text: 'V jakém jazyce píšeš?', fmt: (v) => `${cap(v)}.` },
        zanrLit: { text: 'Jaký je tvůj hlavní literární žánr?', fmt: (v) => `${cap(v)}.` },
        smer: { text: 'Ke kterému uměleckému směru patříš?', fmt: (v) => `${cap(v)}.` },
        post: { text: 'Na jakém postu hraješ?', fmt: (v) => `Post: ${v}.` },
        // Zvířata
        priroda: { text: 'Žiješ volně v české přírodě?', fmt: yesNo },
        domaci: { text: 'Jsi domácí zvíře?', fmt: yesNo },
        dinosaurus: { text: 'Jsi dinosaurus?', fmt: yesNo },
        delka10: { text: 'Jsi delší než 10 metrů?', fmt: yesNo },
        domov: { text: 'Na kterém kontinentu tě lidé vídají nejčastěji?', fmt: inContinent },
        nalez: { text: 'Na kterém kontinentu se našly tvé zkameněliny?', fmt: inContinent },
        letani: { text: 'Umíš létat?', fmt: yesNo },
        kg1: { text: 'Vážíš víc než 1 kilogram?', fmt: yesNo },
        // Místa a stavby
        region: { text: 'Ve které části svého státu ležíš?', fmt: name },
        obyvatele: { text: 'Kolik máš obyvatel?', fmt: (v) => POP_TEXT[v] || '' },
        severPraha: { text: 'Ležíš severněji než Praha?', fmt: yesNo },
        vychodPraha: { text: 'Ležíš východněji než Praha?', fmt: yesNo },
        vyska500: { text: 'Ležíš výš než 500 metrů nad mořem?', fmt: yesNo },
        vyska2: { text: 'Jsi vyšší než 2 000 metrů?', fmt: yesNo },
        rozloha1000: { text: 'Máš rozlohu větší než 1 000 km²?', fmt: yesNo },
        eu: { text: 'Patříš do Evropské unie?', fmt: yesNo },
        soused: { text: 'Sousedíš s Českem?', fmt: (v) => (v === 'cz' ? 'Já jsem přímo Česko.' : yesNo(v)) },
        typStavby: { text: 'Jaký jsi druh stavby?', fmt: (v) => `${cap(v)}.` },
        sloh: { text: 'Jaký je tvůj architektonický sloh?', fmt: (v) => `${cap(v)}.` },
        kapacita40: { text: 'Vejde se k tobě víc než 40 000 diváků?', fmt: yesNo },
        architekt: { text: 'Kdo tě navrhl?', fmt: name },
        vyska300: { text: 'Jsi vyšší než 300 metrů?', fmt: yesNo },
        delka1000: { text: 'Jsi delší než 1 kilometr?', fmt: yesNo },
        sportStadionu: { text: 'Jaký sport se u tebe hraje?', fmt: (v) => `${cap(v)}.` },
        // Díla
        zanr: { text: 'Jakého jsi žánru?', fmt: (v) => `${cap(v)}.` },
        rezie: { text: 'Kdo tě režíroval?', fmt: (v) => `Režie: ${name(v)}` },
        studio: { text: 'Které studio tě natočilo?', fmt: name },
        stanice: { text: 'Kde tě vysílají?', fmt: name },
        rady5: { text: 'Máš víc než 5 řad?', fmt: yesNo },
        autor: { text: 'Kdo tě napsal?', fmt: name },
        druhKnihy: { text: 'Jaký jsi literární druh?', fmt: (v) => `${cap(v)}.` },
        malir: { text: 'Kdo tě namaloval?', fmt: name },
        // Jídlo a prvky
        druhJidla: { text: 'Jaký jsi druh jídla nebo pití?', fmt: (v) => `${cap(v)}.` },
        skupinaPrvku: { text: 'Do které skupiny prvků patříš?', fmt: (v) => `${cap(v)}.` },
        z50: { text: 'Je tvé protonové číslo větší než 50?', fmt: yesNo },
        stoletiObjevu: { text: 'Ve kterém století tě objevili?', fmt: (v) => (v === 'davno' ? 'Znali mě už ve starověku.' : centuryText(v, false)) }
    };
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
    const PERSON2 = ['desetiletiNar', 'stoletiUmrti', 'vek50', 'vek80', 'umrtiJinde', 'statUmrti'];
    const ANIMAL2 = ['priroda', 'domaci', 'domov'];
    const PLACE2 = ['region', 'severPraha', 'vychodPraha'];
    const BUILDING2 = ['typStavby', 'stoletiDila', 'desetileti', 'sloh', 'architekt', ...PLACE2];
    const WORK2 = ['odkud', 'zanr'];
    const person = (label, extra = [], req = [], extra2 = []) => ({ label, group: 'osobnost', qs: [...PERSON, ...extra], req: [...PERSON_REQ, ...req], qs2: [...PERSON2, ...extra2] });
    const animal = (label, extra2 = []) => ({ label, group: 'zvire', qs: ANIMAL, req: [], qs2: [...ANIMAL2, ...extra2] });
    const building = (label, extra2 = []) => ({ label, group: 'stavba', qs: BUILDING, req: BUILDING_REQ, qs2: [...BUILDING2, ...extra2] });
    const food = (label, extra = []) => ({ label, group: 'jidlo', qs: ['zeme', ...extra], req: [], qs2: ['odkud', 'druhJidla'] });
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
        sportovec: person('osobnost ze sportu', ['sport'], ['sport'], ['post']),
        umelec: person('osobnost z výtvarného umění', [], [], ['obor', 'smer']),
        vynalezce: person('osobnost z techniky a vynálezů', [], [], ['obor', 'oblast']),
        savec: animal('zvíře, savec', ['letani', 'kg1']),
        ptak: animal('zvíře, pták', ['letani', 'kg1']),
        plaz: animal('zvíře, plaz'),
        obojzivelnik: animal('zvíře, obojživelník'),
        ryba: animal('zvíře, ryba'),
        hmyz: animal('zvíře, hmyz'),
        pravek: { label: 'pravěké zvíře', group: 'zvire', qs: ['velky'], req: ['velky'], qs2: ['dinosaurus', 'delka10', 'celed', 'nalez'] },
        stat: { label: 'stát', group: 'zeme', qs: ['kontinent', 'more', 'obyv10', 'vetsiCesko', 'hlavniPismeno', 'jazyk'], req: ['kontinent', 'more'], qs2: ['eu', 'soused'] },
        mesto: { label: 'město', group: 'zeme', qs: ['stat', 'kontinent', 'hlavni', 'milion'], req: ['stat', 'kontinent', 'hlavni'], qs2: ['obyvatele', 'vyska500', ...PLACE2] },
        hora: { label: 'hora', group: 'priroda', qs: ['kontinent', 'stat', 'vyska4'], req: ['kontinent'], qs2: ['vyska2', ...PLACE2] },
        jezero: { label: 'jezero', group: 'priroda', qs: ['kontinent', 'stat', 'hloubka'], req: ['kontinent'], qs2: PLACE2 },
        ostrov: { label: 'ostrov', group: 'priroda', qs: ['kontinent', 'stat', 'milion'], req: ['kontinent'], qs2: ['rozloha1000', ...PLACE2] },
        prvek: { label: 'chemický prvek', group: 'priroda', qs: ['skupenstvi', 'kov', 'z20', 'znacka'], req: ['skupenstvi', 'z20', 'znacka'], qs2: ['skupinaPrvku', 'z50', 'stoletiObjevu'] },
        most: building('most', ['delka1000']),
        hrad: building('hrad nebo zámek'),
        vez: building('mrakodrap nebo věž', ['vyska300']),
        chram: building('náboženská stavba'),
        palac: building('palác'),
        stadion: building('stadion nebo aréna', ['kapacita40', 'sportStadionu']),
        budova: building('stavba'),
        film: { label: 'film', group: 'dilo', qs: ['desetileti', 'zeme', 'delka', 'oscarFilm'], req: ['desetileti', 'oscarFilm'], qs2: [...WORK2, 'rezie'] },
        animak: { label: 'animovaný film', group: 'dilo', qs: ['desetileti', 'zeme', 'delka', 'oscarFilm'], req: ['desetileti', 'oscarFilm'], qs2: [...WORK2, 'rezie', 'studio'] },
        serial: { label: 'seriál', group: 'dilo', qs: ['desetileti', 'zeme'], req: ['desetileti'], qs2: [...WORK2, 'stanice', 'rady5'] },
        kniha: { label: 'kniha', group: 'dilo', qs: ['stoletiDila', 'jazykDila', 'zeme'], req: [], qs2: [...WORK2, 'desetileti', 'druhKnihy', 'autor'] },
        obraz: { label: 'obraz', group: 'dilo', qs: ['stoletiDila', 'sbirka', 'zeme', 'technika'], req: [], qs2: ['odkud', 'smer', 'malir'] },
        pokrm: food('jídlo'),
        sladkost: food('sladkost'),
        syr: food('sýr', ['mleko']),
        napoj: food('nápoj bez alkoholu'),
        alkohol: food('alkoholický nápoj')
    };
    const GENERAL_ALL = [...GENERAL, ...GENERAL2];
    const nabidka = Nabidka.create({ KINDS });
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
    const BONUS_POINTS = 8;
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
        const items = rows.filter(row => Array.isArray(row) && KINDS[row[2]]).map(([q, n, kind, tier, list, photo]) => ({
            q, n, kind, tier, a: unpack(kind, list), group: KINDS[kind].group, ...(Array.isArray(photo) && photo.length === 2 ? { im: photo[0], ih: photo[1] } : {})
        }));
        const byQ = new Map(items.map(item => [item.q, item]));
        const index = H.buildIndex(items.map(item => ({ q: item.q, n: item.n, label: KINDS[item.kind].label, rank: item.tier })));
        // Tabulky pro nabídku (stát → kontinent, město → stát, oblast → stát, dvojice uvnitř druhu)
        return { items, byQ, index, tables: nabidka.tables(items) };
    };

    const dailyGroupId = (day) => GROUPS[H.rotationIndex(day, GROUPS.length)].id;
    const dailySeed = (day) => `hadej-co|${day}`;
    const newRound = ({ item, mode, day = '', level = 'medium', seed }) => ({
        mode, day, level, seed, item, log: [], revealed: false, points: 0, questions: 0, wrong: 0, done: false, won: false, gaveUp: false, ms: 0
    });
    // Hra dne: stejná věc pro všechny (semínko = den, skupina podle dne, jen známé věci seřazené podle Q)
    const dailyPool = (data, day) => data.items.filter(item => item.group === dailyGroupId(day) && DAILY_TIERS.includes(item.tier)).sort((a, b) => a.q.localeCompare(b.q));
    const dailyRound = (data, day) => {
        const item = H.pickSeeded(dailyPool(data, day), dailySeed(day));
        return item ? newRound({ item, mode: 'daily', day, level: 'medium', seed: dailySeed(day) }) : null;
    };
    // Volná hra: nejdřív náhodná skupina, pak věc (skupiny se tak střídají, i když je osobností nejvíc)
    const practiceRound = (data, levelId, seed, avoid = []) => {
        const level = LEVELS[levelId] || LEVELS.medium;
        const rng = core.createSeededRandom(`hadej-co|${seed}`);
        const groups = GROUPS.filter(group => data.items.some(item => item.group === group.id && level.tiers.includes(item.tier)));
        if (!groups.length) return null;
        const group = groups[Math.floor(rng() * groups.length)];
        const pool = data.items.filter(item => item.group === group.id && level.tiers.includes(item.tier)).sort((a, b) => a.q.localeCompare(b.q));
        const item = H.pickSeeded(pool, `${seed}|${group.id}`, avoid);
        return item ? newRound({ item, mode: 'practice', level: level.id, seed }) : null;
    };

    // Sada otázek kola: hádanky dne před 22. 12. 2026 (i v archivu) původní, ostatní i otázky od 22. 12. 2026
    const usesV2 = (round) => round.mode !== 'daily' || String(round.day || '') >= QUESTIONS_V2_FROM;
    const GENERAL_V2 = GENERAL.flatMap(id => [id, ...GENERAL2.filter(extra => GENERAL2_AFTER[extra] === id)]);
    const generalIds = (round) => (usesV2(round) ? GENERAL_V2 : GENERAL);
    const kindIds = (round) => {
        const def = KINDS[round.item.kind];
        return usesV2(round) ? [...def.qs, ...(def.qs2 || []).filter(id => !def.qs.includes(id))] : def.qs;
    };
    // Otázky kola: před odhalením obecné a Co jsi zač?, po odhalení i otázky druhu. Jen ty, na které věc zná odpověď.
    // settled = odpověď už plyne z odpovědí (data = prepare(…) kvůli tabulkám, bez dat jen z významu otázek)
    const idsFor = (round) => {
        const ids = ['zaco', ...generalIds(round).filter(id => id in round.item.a)];
        if (round.revealed) ids.push(...kindIds(round).filter(id => id in round.item.a));
        return ids;
    };
    const askedIn = (round) => new Set(round.log.filter(entry => entry[0] === 'q').map(entry => entry[1]));
    const questionsFor = (round, data) => {
        const asked = askedIn(round);
        const ids = idsFor(round);
        const settled = nabidka.settled(round, data && data.tables);
        return ids.map(id => ({ id, text: QUESTIONS[id].text, asked: asked.has(id), kind: !GENERAL_ALL.includes(id) && id !== 'zaco', settled: settled.has(id) }));
    };
    // Nabídka: nepoložené otázky, jejichž odpověď z dosavadních odpovědí neplyne
    const offerFor = (round, data) => questionsFor(round, data).filter(q => !q.asked && !q.settled);
    // Položit jde i otázku mimo nabídku (přehrání starších zápisů dá stejné body)
    const canAsk = (round, id) => !round.done && idsFor(round).includes(id) && !askedIn(round).has(id);
    // Jeden krok (otázka, tip, vzdání) na kole; stejné kroky ze zápisu obnoví rozehranou hru
    const step = (round, entry) => {
        if (round.done || !Array.isArray(entry)) return round;
        const [type, value] = entry;
        if (type === 'q') {
            if (!canAsk(round, value)) return round;
            return { ...round, log: [...round.log, ['q', value]], revealed: round.revealed || value === 'zaco', questions: round.questions + 1, points: round.points + 1 };
        }
        if (type === 'g') {
            if (typeof value !== 'string' || !/^Q\d+$/.test(value) || round.log.some(e => e[0] === 'g' && e[1] === value)) return round;
            const log = [...round.log, ['g', value]];
            if (value === round.item.q) return { ...round, log, done: true, won: true };
            return { ...round, log, wrong: round.wrong + 1, points: round.points + 1 };
        }
        // Napsaný tip mimo data hry: vždy špatný tip (stejný text podruhé bez ohledu na velikost písmen a diakritiku nic nestojí)
        if (type === 't') {
            const parsed = H.parseTextEntry(entry);
            if (!parsed || H.textKeys(round.log).has(H.guessTextKey(parsed[1]))) return round;
            return { ...round, log: [...round.log, parsed], wrong: round.wrong + 1, points: round.points + 1 };
        }
        if (type === 'x') return { ...round, log: [...round.log, ['x']], done: true, won: false, gaveUp: true };
        return round;
    };
    const ask = (round, id) => step(round, ['q', id]);
    const guess = (round, q) => step(round, ['g', q]);
    const guessText = (round, text) => step(round, ['t', text]);
    const giveUp = (round) => step(round, ['x']);
    const replay = (round, log) => (Array.isArray(log) ? log.reduce(step, round) : round);
    const setTime = (round, ms) => ({ ...round, ms: Math.max(0, Math.round(Number(ms) || 0)) });
    // Zápis pro obrazovku: otázky s odpověďmi a tipy (správný, špatný; napsaný tip mimo data hry jako špatný, typed)
    const history = (round, data) => round.log.map(([type, value]) => {
        if (type === 'q') return { type: 'q', id: value, question: QUESTIONS[value].text, answer: answerText(round.item, value) };
        if (type === 'g') {
            const other = data && data.byQ.get(value);
            return { type: 'g', q: value, name: other ? other.n : value, right: value === round.item.q };
        }
        if (type === 't') return { type: 'g', q: '', name: value, right: false, typed: true };
        return { type: 'x' };
    }).filter(Boolean);

    const parseLog = (list) => (Array.isArray(list) ? list.slice(0, 400).map(entry => {
        if (!Array.isArray(entry)) return null;
        if (entry[0] === 'x') return ['x'];
        if (entry[0] === 'q' && QUESTIONS[entry[1]]) return ['q', entry[1]];
        if (entry[0] === 'g' && /^Q\d{1,10}$/.test(entry[1])) return ['g', entry[1]];
        return H.parseTextEntry(entry);
    }).filter(Boolean) : []);

    const store = H.make({
        key: KEY, dailyName: 'hádanku dne', levels: LEVELS, xp: XP, parseLog, bonusLabel: `za vyřešení do ${BONUS_POINTS} bodů`,
        isBonus: (points) => points <= BONUS_POINTS
    });
    // Rozehraná hra zpět: stejná věc ze stejného semínka a kroky ze zápisu
    const resumeRound = (state, data, today) => {
        const play = state.play;
        if (!play || (play.mode === 'daily' && play.day !== today)) return null;
        const round = play.mode === 'daily' ? dailyRound(data, today) : (() => {
            const item = data.byQ.get(play.q);
            return item ? newRound({ item, mode: 'practice', level: play.level, seed: play.seed }) : null;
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
    const resultTitle = (round) => (!round.won ? 'Tentokrát nevyřešeno' : round.points <= 3 ? 'Mistrovská dedukce' : round.points <= BONUS_POINTS ? 'Skvělé pátrání' : 'Vyřešeno');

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
            const points = play.log.filter(entry => entry[0] === 'q' || entry[0] === 't' || (entry[0] === 'g' && entry[1] !== play.q)).length;
            return { status: 'progress', text: `Rozehráno · ${pointsText(points)}`, short: 'Rozehráno', cta: 'Hrát dál', label: `Hádej, co jsem: rozehráno, zatím ${pointsText(points)}. Hrát dál` };
        }
        return { status: 'new', text: 'Uhodni, co si Mudrlant myslí', short: 'Detektivka', cta: 'Hrát', label: `Hádej, co jsem: Mudrlant si myslí věc, ptej se a uhodni ji, stejné pro všechny${series}. Hrát` };
    };

    return {
        KEY, DATA_URL, ART, QUESTIONS, GENERAL, GENERAL_REQUIRED, GENERAL2, GENERAL_ALL, QUESTIONS_V2_FROM, KINDS, MIN_KIND_QUESTIONS, GROUPS, GROUP_BY_ID, LEVELS, DAILY_TIERS, BONUS_POINTS, XP,
        YES, NO, UNSURE, ALIVE, POP_TEXT, centuryText, decadeText, decadeIn, inContinent, fromContinent, answerText, prepare, dailyGroupId, dailySeed, dailyPool, dailyRound,
        practiceRound, usesV2, questionsFor, offerFor, settledFor: (round, data) => nabidka.settled(round, data && data.tables), canAsk, step, ask, guess, guessText, giveUp, replay, setTime, history, parseLog, resumeRound, doneRound,
        rankValue, rankVariant, pointsText, resultTitle, homeView, suggest: H.suggest, resolve: H.resolve,
        ...store
    };
});
