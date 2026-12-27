// Řetězovka: odpověď na jednu otázku je začátkem další („Které z těchto děl namaloval Jacques-Louis David?“ → Smrt Sokratova → „Ve kterém
// muzeu nebo galerii je obraz Smrt Sokratova?“ → Metropolitní muzeum umění → …). Z dat 16 témat (státy, města, stavby a slohy, hory a řeky, osobnosti všech oborů, díla a autoři,
// herci, kluby a stadiony, olympiády, panovníci a říše, prvky a tělesa a jejich objevitelé, postavy mytologie, drahokamy, plemena; od TOPICS_FROM
// i vynálezci a vynálezy, firmy a jejich zakladatelé, výrobky, letiště a elektrárny, jídla a kuchaři – dřívější dny jen ze 14 témat) a z vazeb
// z Wikidat (data/retezovka.json: rodiště, manželé, rodiče, učitelé, nástupci, pohoří, endemity, koho dílo zobrazuje) se postaví graf a z něj
// článek po článku řetěz. Každý článek je otázka se čtyřmi možnostmi (2–4 znění na vazbu): nesprávné možnosti jsou stejného druhu, vazbu
// nesplňují a nejsou si podobné jménem. Řetěz nesmí dát odpověď zadarmo (co plyne z dřívějších článků – stavba v Londýně a pak „ve kterém
// státě“ –, co bylo mezi možnostmi nebo v textu dřívější otázky, návrat k uzlu), má nejvýš dva zeměpisné skoky (odpověď stát, město, region)
// a nikdy dva po sobě, střídá obory a rozcestníky (Francie, Londýn, Louvre) se v řetězu dne do týdne neopakují.
// Řetězovka dne: 7 článků stejných pro všechny (semínko = pražský den), článek k dává k bodů (celý řetěz 28), špatná odpověď řetěz
// přetrhne, jednou za hru Záchrana (jiná otázka na stejný článek, za 0 bodů). Kdo má pomůcku Záchrana navíc (zásoba na serveru, blok 37),
// zachrání po použité Záchraně ještě jeden článek. Cvičná řetězovka: náhodný řetěz bez bodů, statistik a pomůcek.
// Dny před NEW_FROM staví původní generátor (chain-legacy.js), ať se řetěz dne, který už někdo hrál, nezmění.
// Od VARIETY_FROM (a v cvičné řetězovce) má graf i uzly a vazby z chain-pestrost.js (filozofové, bitvy a války, Nobelovy ceny, Oscary, literární
// předlohy, spisovatelé, skladatelé a architekti ve směrech a slozích) a hledání přísnější pravidla: nejvýš tři články z jednoho oboru na všech
// úrovních, začátek nejdřív ze skupiny dne, nejvýš dvě životopisné vazby, střídání malých skupin uzlů po dnech a žádná otázka, na kterou odpověď
// plyne z příbuzenské vazby v řetězu. Dřívější dny staví graf i řetěz beze změny (buildGraph s options.variety === false, tests/chain-v3-snapshot.json).
// U otázky je fotka a krátký zakrytý úvod z Wikipedie o předchozí odpovědi (app.js chainSubject, bez sítě se hraje bez nich), po odpovědi
// jednovětné vysvětlení vazby. Čistá logika bez DOMu a sítě (graf, řetěz, body, uložený stav, sdílení) a vykreslení obrazovek jako HTML;
// app.js napojí data témat (loadTopic), server (social.js, blok „21: Řetězovka“ v supabase/schema.sql) a klepnutí.
// Od CALENDAR_FROM (a v cvičné řetězovce) má graf i doplnění úzkých míst z chain-doplneni.js (stavby ve městech a malých státech, olympijští
// vítězové, směr výtvarného díla) a řetěz dne bere semínko z kalendáře (data/retezovka-kalendar.json, scripts/build-retezovka-kalendar.mjs):
// varianta dne, která nesdílí úsek dvou kroků s předchozími 30 dny. Dny před CALENDAR_FROM beze změny (tests/chain-v4-snapshot.json).
// Od chain-hotove.js FROM se řetěz dne v telefonu neskládá: je předem sestavený z ruční sítě známých věcí a přečte se ze souboru měsíce
// (data/retezovka/, docs/sovicka/141-retezovka-zname-veci.md). Cvičná řetězovka bere předem sestavené řetězy ze stejné sítě.
// Testy: tests/chain.test.js, tests/chain-pestrost.test.js, tests/chain-kalendar.test.js, tests/chain-hotove.test.js, tests/e2e-chain.test.js; audit: scripts/audit-retezovka.mjs
// (reports/retezovka-audit.md).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./chain-pestrost.js') : root.MudrlantChainPestrost,
        isNode ? require('./chain-doplneni.js') : root.MudrlantChainDoplneni, isNode ? require('./medaile.js') : root.MudrlantMedaile,
        isNode ? require('./chain-hotove.js') : root.MudrlantChainHotove);
    if (isNode) module.exports = api;
    else root.MudrlantChain = api;
})(typeof self !== 'undefined' ? self : this, (core, pestrost, doplneni, Medaile, hotove) => {
    'use strict';
    // Obrázky (icons/topics/<název>.webp, docs/OBRAZKY.md č. 212–214); vyměnit stačí tady
    const ART = {
        tile: 'sova-retez', // č. 212 sova se zlatým řetězem (dlaždice na úvodu, úvod Řetězovky, tip); sova-* se přebarví podle obleku (look-robes.js)
        intro: 'sova-retez', // č. 212
        full: 'sova-vitez', // celý řetěz
        broken: 'sova-smutek', // přetržený řetěz (články řetězu č. 213 a 214 kreslí linkSvg z icons/retez)
        badge: 'retezovka' // záložní symbol odznaků Řetězovky; skupiny retezovka a retezovka-cela mají vlastní symboly č. 358 a 359 (app.js BADGE_ART)
    };
    // Skupiny odznaků Řetězovky (quiz-core.js): dohrané dny a celé řetězy bez Záchrany
    const BADGE_GROUPS = ['retezovka', 'retezovka-cela'];
    const LINKS = 7;
    const MAX_SCORE = LINKS * (LINKS + 1) / 2;
    const KEY = 'mudrlant.chain';
    const HISTORY_DAYS = 60;
    // Témata, ze kterých se graf staví (všechna se musí načíst, jinak by řetěz dne vyšel jinak než ostatním) a vazby z Wikidat
    // (scripts/build-retezovka.mjs), které data témat nemají (rodiště, manželé, rodiče, učitelé, nástupci, pohoří, endemity)
    // Od TOPICS_FROM i Technika a vynálezy a Jídlo a pití; dřívější dny (už odehrané) staví graf jen ze 14 původních témat (SOURCES_V2,
    // sourcesFor) a se stejným výběrem začátků (START_GROUPS_V2), ať se jejich řetěz dne nezmění (hlídá tests/chain-v2-snapshot.json)
    const SOURCES_V2 = ['zemepis', 'architektura', 'hudba', 'literatura', 'umeni', 'film', 'sport', 'historie', 'fyzika', 'chemie', 'biologie', 'mytologie', 'geologie', 'vlajky'];
    const SOURCES = [...SOURCES_V2, 'technika', 'jidlo'];
    const TOPICS_FROM = '2026-11-28';
    const EXTRA_FILE = 'data/retezovka.json';
    // Od tohoto dne (pražský čas) staví řetěz dne nový generátor; dřívější dny původní (chain-legacy.js), ať řetěz dne, který už někdo hrál,
    // vyjde všem stejně i po nasazení
    const NEW_FROM = '2026-11-15';
    // Od tohoto dne (pražský čas) má řetěz dne nové uzly a vazby z chain-pestrost.js a přísnější pravidla hledání; cvičná řetězovka hned.
    // Datum je jen tady: testy i audit ho čtou z exportu (Chain.VARIETY_FROM)
    const VARIETY_FROM = '2026-12-10';
    const varietyDay = (day) => !day || !DAY_PATTERN.test(String(day)) || day >= VARIETY_FROM;
    // Od tohoto dne (pražský čas) má řetěz dne doplnění úzkých míst z chain-doplneni.js a semínko z kalendáře řetězů (CALENDAR_FILE); cvičná
    // řetězovka doplnění hned. Datum je jen tady: testy, audit, snímek (scripts/chain-v4-snapshot.mjs) i kalendář ho čtou z exportu
    const CALENDAR_FROM = '2026-12-11';
    const calendarDay = (day) => !day || !DAY_PATTERN.test(String(day)) || day >= CALENDAR_FROM;
    const graphOptionsFor = (day) => ({ variety: varietyDay(day), more: calendarDay(day) });
    // Verze grafu: 2 bez pestrosti (dny před VARIETY_FROM), 3 s pestrostí (dny před CALENDAR_FROM), 4 i s doplněním
    const versionOf = (options = {}) => (options.variety === false ? 2 : options.more === false ? 3 : 4);
    const versionFor = (day) => versionOf(graphOptionsFor(day));
    // Témata grafu pro daný den (prázdný den = cvičná řetězovka: všechna)
    const newTopicsDay = (day) => !day || !DAY_PATTERN.test(String(day)) || day >= TOPICS_FROM;
    const sourcesFor = (day) => (newTopicsDay(day) ? SOURCES : SOURCES_V2);
    // XP za Řetězovku dne: 2 XP za bod a 10 XP navíc za celý řetěz (28 bodů = 66 XP)
    const XP_PER_POINT = 2;
    const FULL_XP = 10;

    // --- Dny (Praha) ---
    const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
    const isDay = (day) => DAY_PATTERN.test(String(day || '')) && Number.isFinite(Date.parse(`${day}T00:00:00Z`));
    const dayOf = (time) => new Date(time).toISOString().slice(0, 10);
    const addDays = (day, count) => dayOf(Date.parse(`${day}T00:00:00Z`) + count * 86400000);
    const pragueDay = (now = new Date()) => {
        try {
            const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now instanceof Date ? now : new Date(now));
            const get = (type) => (parts.find(part => part.type === type) || {}).value;
            const text = `${get('year')}-${get('month')}-${get('day')}`;
            if (isDay(text)) return text;
        } catch (error) { /* bez Intl se vezme UTC */ }
        return dayOf(now instanceof Date ? now.getTime() : Number(now));
    };
    // „12. 11.“ a „12. 11. 2026“
    const formatDay = (day, withYear = false) => {
        const match = DAY_PATTERN.exec(String(day || ''));
        return match ? `${Number(match[3])}. ${Number(match[2])}.${withYear ? ` ${match[1]}` : ''}` : '';
    };
    const plural = (count, one, few, many) => `${count} ${count === 1 ? one : count >= 2 && count <= 4 ? few : many}`;
    const pointsWord = (count) => plural(count, 'bod', 'body', 'bodů');
    const linksWord = (count) => plural(count, 'článek', 'články', 'článků');
    const playersWord = (count) => plural(count, 'hráč', 'hráči', 'hráčů');

    // --- Náhoda ze semínka (stejná pro všechny hráče, jako v daily-quiz.js) ---
    const hash32 = (text) => {
        let hash = 2166136261;
        for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
        hash ^= hash >>> 16; hash = Math.imul(hash, 0x85ebca6b); hash ^= hash >>> 13; hash = Math.imul(hash, 0xc2b2ae35); hash ^= hash >>> 16;
        return hash >>> 0;
    };
    const seededRandom = (seedText) => {
        let state = hash32(String(seedText));
        return () => {
            state = (state + 0x6D2B79F5) >>> 0;
            let t = state;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    };
    const shuffle = (list, rng) => {
        const result = [...list];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    };
    const seedFor = (day) => `mudrlant-retezovka-${day}`;

    // --- Státy: odkud kdo pochází („z Francie“) a přídavná jména národností (kmeny pro kontrolu popisu osobnosti) ---
    // Otázka „Kdo z těchto skladatelů pochází z Francie?“ jde jen u států z tabulky (tvar 2. pádu je ručně zkontrolovaný);
    // u ostatních se ptá jen opačně („Ze které země pochází …?“, odpověď v 1. pádu)
    const COUNTRY_WORDS = {
        'Spojené státy americké': ['ze Spojených států amerických', 've Spojených státech amerických', 'americk'],
        'Česko': ['z Česka', 'v Česku', 'česk', 'moravsk'],
        'Spojené království': ['ze Spojeného království', 've Spojeném království', 'britsk', 'anglick', 'skotsk', 'velšsk', 'severoirsk'],
        'Francie': ['z Francie', 've Francii', 'francouzsk'],
        'Itálie': ['z Itálie', 'v Itálii', 'italsk'],
        'Německo': ['z Německa', 'v Německu', 'německ'],
        'Rusko': ['z Ruska', 'v Rusku', 'rusk'],
        'Španělsko': ['ze Španělska', 've Španělsku', 'španělsk'],
        'Rakousko': ['z Rakouska', 'v Rakousku', 'rakousk'],
        'Nizozemsko': ['z Nizozemska', 'v Nizozemsku', 'nizozemsk', 'holandsk'],
        'Kanada': ['z Kanady', 'v Kanadě', 'kanadsk'],
        'Slovensko': ['ze Slovenska', 'na Slovensku', 'slovensk'],
        'Norsko': ['z Norska', 'v Norsku', 'norsk'],
        'Švédsko': ['ze Švédska', 've Švédsku', 'švédsk'],
        'Japonsko': ['z Japonska', 'v Japonsku', 'japonsk'],
        'Irsko': ['z Irska', 'v Irsku', 'irsk'],
        'Švýcarsko': ['ze Švýcarska', 've Švýcarsku', 'švýcarsk'],
        'Belgie': ['z Belgie', 'v Belgii', 'belgick', 'vlámsk', 'valonsk'],
        'Brazílie': ['z Brazílie', 'v Brazílii', 'brazilsk'],
        'Polsko': ['z Polska', 'v Polsku', 'polsk'],
        'Dánsko': ['z Dánska', 'v Dánsku', 'dánsk'],
        'Finsko': ['z Finska', 've Finsku', 'finsk'],
        'Maďarsko': ['z Maďarska', 'v Maďarsku', 'maďarsk', 'uhersk'],
        'Jamajka': ['z Jamajky', 'na Jamajce', 'jamajsk'],
        'Argentina': ['z Argentiny', 'v Argentině', 'argentinsk'],
        'Slovinsko': ['ze Slovinska', 've Slovinsku', 'slovinsk'],
        'Austrálie': ['z Austrálie', 'v Austrálii', 'australsk'],
        'Mexiko': ['z Mexika', 'v Mexiku', 'mexick'],
        'Indie': ['z Indie', 'v Indii', 'indick'],
        'Portugalsko': ['z Portugalska', 'v Portugalsku', 'portugalsk'],
        'Ukrajina': ['z Ukrajiny', 'na Ukrajině', 'ukrajinsk'],
        'Kolumbie': ['z Kolumbie', 'v Kolumbii', 'kolumbijsk'],
        'Řecko': ['z Řecka', 'v Řecku', 'řeck'],
        'Senegal': ['ze Senegalu', 'v Senegalu', 'senegalsk'],
        'Bělorusko': ['z Běloruska', 'v Bělorusku', 'bělorusk'],
        'Kuba': ['z Kuby', 'na Kubě', 'kubánsk'],
        'Chile': ['z Chile', 'v Chile', 'chilsk'],
        'Jihoafrická republika': ['z Jihoafrické republiky', 'v Jihoafrické republice', 'jihoafrick'],
        'Nigérie': ['z Nigérie', 'v Nigérii', 'nigerijsk'],
        'Keňa': ['z Keni', 'v Keni', 'keňsk'],
        'Rumunsko': ['z Rumunska', 'v Rumunsku', 'rumunsk'],
        'Nový Zéland': ['z Nového Zélandu', 'na Novém Zélandu', 'novozélandsk'],
        'Srbsko': ['ze Srbska', 'v Srbsku', 'srbsk'],
        'Chorvatsko': ['z Chorvatska', 'v Chorvatsku', 'chorvatsk'],
        'Etiopie': ['z Etiopie', 'v Etiopii', 'etiopsk'],
        'Arménie': ['z Arménie', 'v Arménii', 'arménsk'],
        'Estonsko': ['z Estonska', 'v Estonsku', 'estonsk'],
        'Island': ['z Islandu', 'na Islandu', 'islandsk'],
        'Jižní Korea': ['z Jižní Koreje', 'v Jižní Koreji', 'jihokorejsk', 'korejsk'],
        'Peru': ['z Peru', 'v Peru', 'peruánsk'],
        'Čína': ['z Číny', 'v Číně', 'čínsk'],
        'Gruzie': ['z Gruzie', 'v Gruzii', 'gruzínsk'],
        'Albánie': ['z Albánie', 'v Albánii', 'albánsk'],
        'Turecko': ['z Turecka', 'v Turecku', 'tureck'],
        'Uruguay': ['z Uruguaye', 'v Uruguayi', 'uruguaysk'],
        'Egypt': ['z Egypta', 'v Egyptě', 'egyptsk'],
        'Kamerun': ['z Kamerunu', 'v Kamerunu', 'kamerunsk'],
        'Filipíny': ['z Filipín', 'na Filipínách', 'filipínsk'],
        'Kazachstán': ['z Kazachstánu', 'v Kazachstánu', 'kazašsk', 'kazachstánsk'],
        'Sýrie': ['ze Sýrie', 'v Sýrii', 'syrsk'],
        'Litva': ['z Litvy', 'v Litvě', 'litevsk'],
        'Lotyšsko': ['z Lotyšska', 'v Lotyšsku', 'lotyšsk'],
        'Bulharsko': ['z Bulharska', 'v Bulharsku', 'bulharsk'],
        'Izrael': ['z Izraele', 'v Izraeli', 'izraelsk'],
        'Írán': ['z Íránu', 'v Íránu', 'íránsk', 'persk'],
        'Lucembursko': ['z Lucemburska', 'v Lucembursku', 'lucembursk'],
        'Venezuela': ['z Venezuely', 've Venezuele', 'venezuelsk'],
        'Bosna a Hercegovina': ['z Bosny a Hercegoviny', 'v Bosně a Hercegovině', 'bosensk'],
        'Černá Hora': ['z Černé Hory', 'v Černé Hoře', 'černohorsk'],
        'Severní Makedonie': ['ze Severní Makedonie', 'v Severní Makedonii', 'makedonsk', 'severomakedonsk'],
        'Thajsko': ['z Thajska', 'v Thajsku', 'thajsk'],
        'Vietnam': ['z Vietnamu', 've Vietnamu', 'vietnamsk'],
        'Indonésie': ['z Indonésie', 'v Indonésii', 'indonésk'],
        'Pákistán': ['z Pákistánu', 'v Pákistánu', 'pákistánsk'],
        'Maroko': ['z Maroka', 'v Maroku', 'marock'],
        'Alžírsko': ['z Alžírska', 'v Alžírsku', 'alžírsk'],
        'Tunisko': ['z Tuniska', 'v Tunisku', 'tunisk'],
        'Ghana': ['z Ghany', 'v Ghaně', 'ghansk'],
        'Kypr': ['z Kypru', 'na Kypru', 'kypersk'],
        'Libanon': ['z Libanonu', 'v Libanonu', 'libanonsk'],
        'Irák': ['z Iráku', 'v Iráku', 'iráck'],
        'Kostarika': ['z Kostariky', 'v Kostarice', 'kostarick'],
        'Ekvádor': ['z Ekvádoru', 'v Ekvádoru', 'ekvádorsk'],
        'Bolívie': ['z Bolívie', 'v Bolívii', 'bolivijsk'],
        'Paraguay': ['z Paraguaye', 'v Paraguayi', 'paraguaysk'],
        'Mongolsko': ['z Mongolska', 'v Mongolsku', 'mongolsk'],
        'Malajsie': ['z Malajsie', 'v Malajsii', 'malajsijsk'],
        'Moldavsko': ['z Moldavska', 'v Moldavsku', 'moldavsk'],
        'Ázerbájdžán': ['z Ázerbájdžánu', 'v Ázerbájdžánu', 'ázerbájdžánsk'],
        'Uzbekistán': ['z Uzbekistánu', 'v Uzbekistánu', 'uzbeck'],
        'Saúdská Arábie': ['ze Saúdské Arábie', 'v Saúdské Arábii', 'saúdskoarabsk'],
        'Malta': ['z Malty', 'na Maltě', 'maltsk'],
        'Dominikánská republika': ['z Dominikánské republiky', 'v Dominikánské republice', 'dominikánsk'],
        'Nikaragua': ['z Nikaraguy', 'v Nikaragui', 'nikaragujsk'],
        'Zimbabwe': ['ze Zimbabwe', 'v Zimbabwe', 'zimbabwsk'],
        'Nepál': ['z Nepálu', 'v Nepálu', 'nepálsk'],
        'Kambodža': ['z Kambodže', 'v Kambodži', 'kambodžsk'],
        'Jordánsko': ['z Jordánska', 'v Jordánsku', 'jordánsk'],
        'Spojené arabské emiráty': ['ze Spojených arabských emirátů', 've Spojených arabských emirátech', 'emirátsk'],
        'Katar': ['z Kataru', 'v Kataru', 'katarsk'],
        'Tanzanie': ['z Tanzanie', 'v Tanzanii', 'tanzansk'],
        'Madagaskar': ['z Madagaskaru', 'na Madagaskaru', 'madagaskarsk'],
        'Myanmar': ['z Myanmaru', 'v Myanmaru', 'myanmarsk'],
        'Afghánistán': ['z Afghánistánu', 'v Afghánistánu', 'afghánsk'],
        'Severní Korea': ['ze Severní Koreje', 'v Severní Koreji', 'severokorejsk'],
        'Libye': ['z Libye', 'v Libyi', 'libyjsk'],
        'Súdán': ['ze Súdánu', 'v Súdánu', 'súdánsk'],
        'Bangladéš': ['z Bangladéše', 'v Bangladéši', 'bangladéšsk'],
        'Srí Lanka': ['ze Srí Lanky', 'na Srí Lance', 'srílanck'],
        'Guatemala': ['z Guatemaly', 'v Guatemale', 'guatemalsk'],
        'Panama': ['z Panamy', 'v Panamě', 'panamsk'],
        'Tádžikistán': ['z Tádžikistánu', 'v Tádžikistánu', 'tádžick'],
        'Kyrgyzstán': ['z Kyrgyzstánu', 'v Kyrgyzstánu', 'kyrgyzsk'],
        'Turkmenistán': ['z Turkmenistánu', 'v Turkmenistánu', 'turkmensk'],
        'Mosambik': ['z Mosambiku', 'v Mosambiku', 'mosambick'],
        'Angola': ['z Angoly', 'v Angole', 'angolsk'],
        'Namibie': ['z Namibie', 'v Namibii', 'namibijsk'],
        'Uganda': ['z Ugandy', 'v Ugandě', 'ugandsk'],
        'Zambie': ['ze Zambie', 'v Zambii', 'zambijsk'],
        'Botswana': ['z Botswany', 'v Botswaně', 'botswansk'],
        'Jemen': ['z Jemenu', 'v Jemenu', 'jemensk'],
        'Omán': ['z Ománu', 'v Ománu', 'ománsk']
    };
    // „z Francie“ (odkud kdo pochází), „ve Francii“ (kde co leží) a „Francie“ v 2. pádě („hlavním městem Francie“); prázdné = tvar neznáme
    const fromCountry = (name) => (COUNTRY_WORDS[name] ? COUNTRY_WORDS[name][0] : '');
    const inCountry = (name) => (COUNTRY_WORDS[name] ? COUNTRY_WORDS[name][1] : `ve státě ${name}`);
    const ofCountry = (name) => (COUNTRY_WORDS[name] ? COUNTRY_WORDS[name][0].replace(/^ze? /, '') : `státu ${name}`);
    // Kmeny přídavných jmen národností, které text zmiňuje (jen na začátku slova: „běloruský“ není „ruský“); jeden výraz pro všechny
    const STEM_COUNTRY = new Map(Object.entries(COUNTRY_WORDS).flatMap(([country, words]) => words.slice(2).map(stem => [stem, country])));
    const NATIONALITY = new RegExp(`(?:^|[^\\p{L}])(${[...STEM_COUNTRY.keys()].sort((a, b) => b.length - a.length).join('|')})\\p{L}`, 'gu');
    const nationalityCache = new Map();
    const nationalitiesIn = (text) => {
        const key = String(text || '');
        if (nationalityCache.has(key)) return nationalityCache.get(key);
        const found = [...new Set([...key.toLocaleLowerCase('cs').matchAll(NATIONALITY)].map(match => STEM_COUNTRY.get(match[1])))];
        nationalityCache.set(key, found);
        return found;
    };

    // Státy, na které se v řetězu neptáme: sporné a trpasličí (Vatikán = město = stát)
    const SKIP_COUNTRIES = new Set(['Vatikán', 'Monako', 'San Marino', 'Lichtenštejnsko', 'Andorra', 'Stát Palestina', 'Kosovo', 'Tchaj-wan', 'Singapur']);
    // Státy, kde „hlavní město“ není jednoznačné (víc hlavních měst, sídlo vlády jinde, nedávné přesunutí)
    const UNCLEAR_CAPITAL = new Set(['Jihoafrická republika', 'Bolívie', 'Izrael', 'Srí Lanka', 'Pobřeží slonoviny', 'Benin', 'Tanzanie', 'Burundi', 'Malajsie', 'Nizozemsko', 'Svazijsko', 'Rovníková Guinea']);

    // --- Druhy uzlů a slova k nim ---
    // Osobnosti podle kategorie: druh uzlu, 2. pád množného čísla pro „Kdo z těchto … pochází z …?“
    const PEOPLE = [
        { topic: 'hudba', c: 'skladatele', kind: 'composer', many: 'skladatelů' },
        { topic: 'hudba', c: 'hudebnici', kind: 'musician', many: 'hudebníků' },
        { topic: 'literatura', c: 'spisovatele', kind: 'writer', many: 'spisovatelů' },
        { topic: 'umeni', c: 'umelci', kind: 'artist', many: 'výtvarných umělců' },
        { topic: 'architektura', c: 'architekti', kind: 'architect', many: 'architektů' },
        { topic: 'film', c: 'reziseri', kind: 'director', many: 'režisérů' },
        { topic: 'film', c: 'herci', kind: 'actor', many: 'herců a hereček' },
        { topic: 'sport', c: 'sportovci', kind: 'athlete', many: 'sportovců' },
        { topic: 'historie', c: 'panovnik', kind: 'ruler', many: 'panovníků' },
        { topic: 'historie', c: 'statnik', kind: 'statesman', many: 'státníků' },
        { topic: 'historie', c: 'osobnost', kind: 'figure', many: 'historických osobností' },
        { topic: 'fyzika', c: 'fyzici', kind: 'physicist', many: 'fyziků' },
        { topic: 'fyzika', c: 'astronomove', kind: 'astronomer', many: 'astronomů a kosmonautů' },
        { topic: 'chemie', c: 'chemici', kind: 'chemist', many: 'chemiků' },
        // Od TOPICS_FROM (v grafu starších dnů nejsou)
        { topic: 'technika', c: 'vynalezci', kind: 'inventor', many: 'vynálezců a průkopníků techniky' },
        { topic: 'jidlo', c: 'kuchari', kind: 'chef', many: 'kuchařů a gastronomů' },
        // Od VARIETY_FROM (chain-pestrost.js)
        pestrost.PHILOSOPHERS
    ];
    const PERSON_KINDS = new Set(PEOPLE.map(entry => entry.kind));
    const MANY = Object.fromEntries(PEOPLE.map(entry => [entry.kind, entry.many]));
    // Druh uzlu → krátký popisek
    const KIND_LABEL = {
        country: 'stát', city: 'město', region: 'region', landmark: 'stavba', peak: 'hora', range: 'pohoří', river: 'řeka', lake: 'jezero', island: 'ostrov',
        composer: 'skladatel', musician: 'hudebník', writer: 'spisovatel', artist: 'výtvarník', architect: 'architekt', director: 'režisér', actor: 'herec', athlete: 'sportovec',
        ruler: 'panovník', statesman: 'státník', figure: 'osobnost', physicist: 'fyzik', astronomer: 'astronom', chemist: 'chemik',
        band: 'kapela', music: 'hudební dílo', book: 'literární dílo', artwork: 'výtvarné dílo', film: 'film', club: 'klub', games: 'olympiáda', character: 'literární postava',
        stadium: 'stadion', realm: 'historický stát', element: 'chemický prvek', planet: 'planeta', moon: 'měsíc', body: 'vesmírné těleso', invention: 'vynález',
        myth: 'postava mytologie', gem: 'drahokam', mineral: 'nerost', period: 'geologické období', breed: 'plemeno', species: 'živočich či rostlina', style: 'architektonický sloh',
        movement: 'umělecký směr', inventor: 'vynálezce', chef: 'kuchař', company: 'firma', product: 'výrobek', facility: 'technická stavba', food: 'jídlo či pití'
    };
    // Obor uzlu (řetěz má obory střídat); otázka patří k oboru odpovědi, u odpovědi stát, město nebo region k oboru otázky
    const KIND_DOMAIN = {
        landmark: 'architektura', style: 'architektura', architect: 'architektura',
        composer: 'hudba', musician: 'hudba', band: 'hudba', music: 'hudba',
        writer: 'literatura', book: 'literatura', character: 'literatura',
        artist: 'umeni', artwork: 'umeni', movement: 'umeni',
        director: 'film', actor: 'film', film: 'film',
        athlete: 'sport', club: 'sport', games: 'sport', stadium: 'sport',
        ruler: 'historie', statesman: 'historie', figure: 'historie', realm: 'historie',
        physicist: 'veda', astronomer: 'veda', chemist: 'veda', element: 'veda', planet: 'veda', moon: 'veda', body: 'veda', invention: 'veda', gem: 'veda', mineral: 'veda', period: 'veda',
        peak: 'priroda', range: 'priroda', river: 'priroda', lake: 'priroda', island: 'priroda', breed: 'priroda', species: 'priroda',
        myth: 'mytologie',
        inventor: 'technika', company: 'technika', product: 'technika', facility: 'technika',
        chef: 'jidlo', food: 'jidlo',
        country: 'zemepis', city: 'zemepis', region: 'zemepis'
    };
    const DOMAINS = ['architektura', 'hudba', 'literatura', 'umeni', 'film', 'sport', 'historie', 'veda', 'priroda', 'mytologie', 'technika', 'jidlo', 'zemepis'];
    // Druhy uzlů z chain-pestrost.js (filozof, bitva či válka, Nobelova cena; v grafu jen od VARIETY_FROM)
    for (const [kind, info] of Object.entries(pestrost.KINDS)) { KIND_LABEL[kind] = info.label; KIND_DOMAIN[kind] = info.domain; }
    // Zeměpisné uzly (rozcestníky): odpověď stát, město nebo region je „zeměpisný skok“ – nejvýš dva v řetězu a nikdy dva po sobě
    const GEO_KINDS = new Set(['country', 'city', 'region']);
    // Hudební díla: 4. pád druhu („Kdo složil operu …?“) a skupina (vážná hudba / píseň / album)
    const MUSIC_TYPES = {
        opera: ['operu', 'classic'], 'muzikál': ['muzikál', 'classic'], opereta: ['operetu', 'classic'], balet: ['balet', 'classic'], skladba: ['skladbu', 'classic'],
        symfonie: ['symfonii', 'classic'], koncert: ['koncert', 'classic'], oratorium: ['oratorium', 'classic'], 'píseň': ['píseň', 'song'], album: ['album', 'album']
    };
    // Literární díla: 4. pád druhu („Kdo napsal román …?“)
    const BOOK_TYPES = {
        'román': 'román', 'divadelní hra': 'divadelní hru', novela: 'novelu', 'báseň': 'báseň', 'tragédie': 'tragédii', 'povídka': 'povídku', 'pohádka': 'pohádku',
        'básnická sbírka': 'básnickou sbírku', epos: 'epos', 'sbírka povídek': 'sbírku povídek', 'kniha pro děti': 'knihu pro děti', komedie: 'komedii'
    };
    // Výtvarná díla: 1. a 4. pád druhu, sloveso autora a skupina (malba / socha)
    const ART_TYPES = {
        obraz: ['obraz', 'obraz', 'paint'], freska: ['freska', 'fresku', 'paint'], 'oltářní obraz': ['oltářní obraz', 'oltářní obraz', 'paint'], triptych: ['triptych', 'triptych', 'paint'],
        'nástěnná malba': ['nástěnná malba', 'nástěnnou malbu', 'paint'], socha: ['socha', 'sochu', 'sculpt'], plastika: ['plastika', 'plastiku', 'sculpt'], 'sousoší': ['sousoší', 'sousoší', 'sculpt'],
        'jezdecká socha': ['jezdecká socha', 'jezdeckou sochu', 'sculpt'], 'soška': ['soška', 'sošku', 'sculpt'], busta: ['busta', 'bustu', 'sculpt']
    };
    // Muzea a galerie se sbírkou slavných děl: název v datech → „v …“ (6. pád, ručně)
    const MUSEUMS = {
        'Louvre': 'v Louvru', 'Muzeum Orsay': 'v Muzeu Orsay', 'Museo del Prado': 'v muzeu Prado', 'Galleria degli Uffizi': 'v galerii Uffizi',
        'Vatikánská muzea': 've Vatikánských muzeích', 'Ermitáž': 'v Ermitáži', 'Treťjakovská galerie': 'v Treťjakovské galerii', 'Van Goghovo muzeum': 've Van Goghově muzeu',
        'Metropolitní muzeum umění': 'v Metropolitním muzeu umění', 'Muzeum moderního umění': 'v Muzeu moderního umění', 'Muzeum královny Sofie': 'v Muzeu královny Sofie',
        'Uměleckohistorické muzeum': 'v Uměleckohistorickém muzeu', 'Státní ruské muzeum': 've Státním ruském muzeu', 'Galerie Borghese': 'v Galerii Borghese',
        'Kapitolská muzea': 'v Kapitolských muzeích', 'Stará národní galerie': 've Staré národní galerii', 'Bodeho muzeum': 'v Bodeho muzeu', 'Britské muzeum': 'v Britském muzeu',
        "Gallerie dell'Accademia": "v Gallerii dell'Accademia", 'Albertina': 'v Albertině', 'Puškinovo muzeum': 'v Puškinově muzeu', 'Rijksmuseum': 'v Rijksmuseu',
        'Národní galerie': 'v Národní galerii', 'Mauritshuis': 'v Mauritshuisu', 'Belvedere': 'v Belvederu'
    };
    // Sbírka díla v datech (umeni f.coll) → název muzea mezi stavbami
    const COLLECTION_ALIASES = { 'Prado': 'Museo del Prado', 'Galerie Uffizi': 'Galleria degli Uffizi', 'Musée d’Orsay': 'Muzeum Orsay', 'Ruské muzeum v Petrohradu': 'Státní ruské muzeum',
        'Metropolitní muzeum v New Yorku': 'Metropolitní muzeum umění', 'MoMA v New Yorku': 'Muzeum moderního umění', 'Uměleckohistorické muzeum ve Vídni': 'Uměleckohistorické muzeum', 'Belvedere ve Vídni': 'Belvedere' };
    // Druhy staveb: co se dá postavit („stojí“), ne archeologická naleziště, náměstí, průplavy a posvátná místa
    const SKIP_LANDMARK_TYPES = new Set(['starověké město', 'archeologická lokalita', 'náměstí', 'posvátné místo', 'průplav', 'kromlech', 'ulice', 'park', 'zahrada', 'přírodní památka']);
    // Místa, která do hry o stavbách nepatří (koncentrační tábory, věznice) a stavby, které už nestojí (Bastila, divy světa)
    const SKIP_LANDMARK_NAMES = /tábor|věznic|ghett|obětem|obětí|^(?:Bastila|Herculaneum|Kolos rhodský|Maják na Faru|Alexandrijský maják|Visuté zahrady Semiramidiny|Mauzoleum v Halikarnassu|Artemidin chrám v Efesu|Diova socha v Olympii|Světové obchodní centrum)$/i;
    // Města, u kterých „ve státě“ není samozřejmé (zámořská území, zvláštní správní oblasti)
    const SKIP_CITIES = new Set(['Gibraltar', 'Hongkong', 'Macao', 'Nuuk']);
    // Ostrovy, které nejsou jednoznačně „ve státě“ (nezačleněná území) nebo ho prozradí
    const SKIP_PLACES = new Set(['Guam', 'Portoriko', 'Velká Británie', 'Americká Samoa', 'Severní Mariany']);
    // Původní názvy měst v názvech klubů a staveb (FC Bayern München, Paris Saint-Germain): prozradí město stejně jako český název
    const EXONYMS = {
        'Paříž': ['Paris'], 'Mnichov': ['München', 'Munich'], 'Řím': ['Roma', 'Rome'], 'Milán': ['Milano', 'Milan'], 'Vídeň': ['Wien', 'Vienna'], 'Neapol': ['Napoli', 'Naples'],
        'Turín': ['Torino', 'Turin'], 'Benátky': ['Venezia', 'Venice'], 'Florencie': ['Firenze', 'Florence'], 'Janov': ['Genova', 'Genoa'], 'Lisabon': ['Lisboa', 'Lisbon'],
        'Kodaň': ['København', 'Copenhagen'], 'Moskva': ['Moscow', 'Moskau'], 'Petrohrad': ['Petěrburg', 'Petersburg', 'Peterburg'], 'Kolín nad Rýnem': ['Köln', 'Cologne'],
        'Drážďany': ['Dresden'], 'Lipsko': ['Leipzig'], 'Hamburk': ['Hamburg'], 'Brusel': ['Bruxelles', 'Brussel', 'Brussels'], 'Londýn': ['London'], 'Varšava': ['Warszawa', 'Warsaw'],
        'Krakov': ['Kraków', 'Krakow'], 'Bělehrad': ['Beograd', 'Belgrade'], 'Záhřeb': ['Zagreb'], 'Athény': ['Athens', 'Athína'], 'Soluň': ['Thessaloniki'], 'Norimberk': ['Nürnberg'],
        'Štrasburk': ['Strasbourg'], 'Ženeva': ['Genève', 'Geneva'], 'Curych': ['Zürich', 'Zurich'], 'Basilej': ['Basel'], 'Kyjev': ['Kyiv', 'Kiev'], 'Bukurešť': ['București', 'Bucharest'],
        'Budapešť': ['Budapest'], 'Praha': ['Prague', 'Prag'], 'Brno': ['Brünn'], 'Sevilla': ['Seville'], 'Benátky nad Jizerou': [], 'Antverpy': ['Antwerpen', 'Antwerp'],
        'Haag': ["Den Haag", 'Hague'], 'Mohuč': ['Mainz'], 'Cáchy': ['Aachen'], 'Řezno': ['Regensburg'], 'Istanbul': ['İstanbul', 'Constantinople'], 'Peking': ['Beijing'],
        'Soul': ['Seoul'], 'Tokio': ['Tokyo'], 'Ciudad de México': ['Mexico City'], 'Washington, D.C.': ['Washington']
    };
    const cityForms = (name) => [name, ...(EXONYMS[name] || [])];
    // Druh stavby jako slovo před názvem, když ho název nemá („zámek Neuschwanstein“, ne „rozhledna Eiffelova věž“)
    const LANDMARK_PREFIX = new Set(['hrad', 'zámek', 'palác', 'muzeum', 'mrakodrap', 'stadion', 'klášter', 'mešita', 'synagoga', 'vila']);
    // Hory: vrchol nebo pohoří
    const PEAK_TYPES = { hora: 'hora', kopec: 'hora', sopka: 'sopka', 'stratovulkán': 'sopka' };
    // Moře, zálivy a průlivy omývají víc států
    const SEA_TYPES = new Set(['oceán', 'moře', 'průliv', 'zátoka', 'záliv', 'laguna']);
    // Architektonické slohy (architektura slohy, klíč f.key): „postavená v gotickém slohu“
    const STYLE_IN = {
        recko: 've slohu řecké antiky', rim: 've slohu římské antiky', byzantsky: 'v byzantském slohu', islamska: 've slohu islámské architektury', romansky: 'v románském slohu',
        gotika: 'v gotickém slohu', renesance: 'v renesančním slohu', baroko: 'v barokním slohu', rokoko: 'v rokokovém slohu', klasicismus: 'v klasicistním slohu', empir: 'v empírovém slohu',
        historismus: 've slohu historismu', novogotika: 'v novogotickém slohu', novoromansky: 'v novorománském slohu', novorenesance: 'v novorenesančním slohu', novobaroko: 'v novobarokním slohu',
        novobyzantsky: 'v novobyzantském slohu', secese: 'v secesním slohu', kubismus: 'v kubistickém slohu', artdeco: 've stylu art deco', funkcionalismus: 've funkcionalistickém slohu',
        socrealismus: 've slohu socialistického realismu', brutalismus: 'v brutalistním slohu', postmodernismus: 'v postmoderním slohu', hightech: 've stylu high-tech', dekonstruktivismus: 'v dekonstruktivistickém slohu'
    };
    // Vesmírná tělesa: druh (fyzika vesmir f.kind) → druh uzlu a 4. pád („Kdo objevil planetku …?“)
    const BODY_TYPES = { planeta: ['planet', 'planetu'], 'trpasličí planeta': ['planet', 'trpasličí planetu'], 'měsíc': ['moon', 'měsíc'], planetka: ['body', 'planetku'], kometa: ['body', 'kometu'] };
    // Biologické kategorie s druhy (endemity z Wikidat)
    const SPECIES_CATEGORIES = new Set(['savci', 'ptaci', 'ryby', 'plazi', 'hmyz', 'bezobratli', 'rostliny', 'houby']);
    // Technické stavby (technika stavby, f.ty) → [1. pád, skupina, 2. pád mn. č. skupiny]; metra ne (název „Metro v Praze“ prozradí město)
    const FACILITY_TYPES = { 'letiště': ['letiště', 'letiste', 'letišť'], kosmodrom: ['kosmodrom', 'kosmodrom', 'kosmodromů'], 'jaderná elektrárna': ['jaderná elektrárna', 'elektrarna', 'elektráren'],
        'tepelná elektrárna': ['tepelná elektrárna', 'elektrarna', 'elektráren'], 'vodní elektrárna': ['vodní elektrárna', 'elektrarna', 'elektráren'] };
    const FACILITY_MANY = Object.fromEntries(Object.values(FACILITY_TYPES).map(([, group, many]) => [group, many]));
    // Jídlo a pití (jidlo, kategorie) → [druh, začátek otázky „Který z těchto …“]. Ovoce, zelenina a koření ne: zemi původu data skoro
    // nemají a botanická čeleď by byla uzlem bez dalších vazeb; suroviny (f.mat) ne: jsou neúplné a obecné (cukr, mléko, olej), nesprávná
    // možnost by mohla vazbu splňovat
    const FOOD_GROUPS = { pokrmy: ['pokrm', 'Který z těchto pokrmů'], sladkosti: ['sladkost', 'Která z těchto sladkostí'], syry: ['sýr', 'Který z těchto sýrů'],
        napoje: ['nápoj', 'Který z těchto nápojů'], alkohol: ['alkoholický nápoj', 'Který z těchto alkoholických nápojů'] };
    // Skupiny jídel (jidlo g), které zemi původu potvrdí
    const FOOD_TAG_COUNTRY = { 'italska-kuchyne': ['Itálie'], 'italske-syry': ['Itálie'], 'francouzske-syry': ['Francie'], 'ceska-kuchyne': ['Česko'], 'ceske-sladkosti': ['Česko'],
        'ceske-a-slovenske-syry': ['Česko', 'Slovensko'] };
    // Jídla se spornou zemí i po potvrzení (hořčice není italský vynález) a zakladatelé, u kterých by otázka byla chyták (Cadillac vznikl
    // z firmy, kterou Henry Ford opustil)
    const SKIP_FOODS = new Set(['Hořčice']);
    const SKIP_FOUNDERS = new Set(['Cadillac|Henry Ford']);

    const normCache = new Map();
    const norm = (text) => {
        const key = String(text ?? '');
        if (!normCache.has(key)) normCache.set(key, core.normalizeAnswer(key));
        return normCache.get(key);
    };
    const hasBrackets = (text) => /[()]/.test(String(text || ''));
    // Název prozradí jiné jméno (Šikmá věž v Pise → Pisa, Pražský hrad → Praha, FC Barcelona → Barcelona)
    // (výsledky se pamatují: graf se staví z tisíců položek a zakrývání jmen je pomalé)
    const revealCache = new Map();
    const cached = (key, compute) => {
        if (!revealCache.has(key)) revealCache.set(key, compute());
        return revealCache.get(key);
    };
    // Rychlé předběžné síto: jméno se v textu může skrývat, jen když text obsahuje začátek některého jeho slova (bez diakritiky, i uvnitř
    // složeného slova); jinak se pomalé zakrývání vůbec nevolá
    const UMLAUT_FORMS = { 'ö': 'oe', 'ü': 'ue', 'ä': 'ae' };
    const mightReveal = (text, name) => {
        const folded = norm(text);
        return norm(name).split(' ').concat(String(name).toLowerCase().replace(/[öüä]/g, ch => UMLAUT_FORMS[ch]).split(/\s+/).map(norm))
            .filter(word => word.length >= 3).some(word => folded.includes(word.slice(0, 3)));
    };
    const reveals = (text, name) => Boolean(text && name) && cached(`n\u0001${text}\u0001${name}`, () => mightReveal(text, name) && core.censorName(String(text), String(name)).includes('[***]'));
    // Název prozradí město, i původním názvem (FC Bayern München → Mnichov)
    const revealsCity = (text, city) => cityForms(city).some(form => reveals(text, form));
    // Název prozradí stát: jméno státu nebo národnost („Velká čínská zeď“)
    const revealsCountry = (text, country) => Boolean(text && country) && (reveals(text, country) || nationalitiesIn(text).includes(country));
    // Dvě jména se navzájem prozradí (Thorium – Thór, Polonium – Polsko): společný začátek aspoň 4 písmen
    const samePrefix = (a, b) => { const x = norm(a); const y = norm(b); return x.length >= 4 && y.length >= 4 && x.slice(0, 4) === y.slice(0, 4); };
    const surname = (name) => String(name || '').split(/\s+/).filter(word => /^\p{Lu}/u.test(word)).pop() || '';
    const cap = (text) => (text ? text.charAt(0).toLocaleUpperCase('cs') + text.slice(1) : '');
    const low = (text) => (text && !/^\p{Lu}{2}/u.test(text) ? text.charAt(0).toLocaleLowerCase('cs') + text.slice(1) : text || '');
    const she = (node) => (node && node.sex === 'f' ? 'a' : '');

    // --- Graf ---
    // sources = { zemepis: items, architektura: items, … } (data/<téma>.json), countries = data/countries.json .countries,
    // extra = data/retezovka.json (vazby z Wikidat mezi známými položkami: rodiště, manželé, rodiče, učitelé, nástupci, pohoří, endemity)
    // Uzel: { id, kind, name, topic, q, fame (0 = nejznámější v kategorii, 1 = nejméně), sex ('f'), role, desc, continent, country, city
    // (kde uzel je: město stavby, klubu, kapely, rodiště osobnosti), … }; hrany: rel → Map(od → [k]); příchozí: k → [{ rel, from }]
    // options.variety === false: graf dnů před VARIETY_FROM (bez uzlů a vazeb z chain-pestrost.js); options.more === false: graf dnů před
    // CALENDAR_FROM (bez doplnění z chain-doplneni.js); výchozí je nejnovější graf
    const buildGraph = (sources, countries = {}, extra = null, options = {}) => {
        const variety = options.variety !== false;
        const varietyData = (variety && extra && extra.variety) || {};
        const version = versionOf(options);
        const more = version >= 4;
        const moreData = (more && extra && extra.more) || {};
        const nodes = new Map();
        const byKind = new Map();
        const add = (node) => {
            if (!node || !node.name || nodes.has(node.id)) return null;
            nodes.set(node.id, node);
            if (!byKind.has(node.kind)) byKind.set(node.kind, []);
            byKind.get(node.kind).push(node);
            return node;
        };
        const itemsOf = (topic) => (sources && Array.isArray(sources[topic]) ? sources[topic] : []);
        // Známost: pořadí mezi známými položkami kategorie (data jsou v kategorii seřazená podle známosti)
        const fameOf = new Map();
        for (const topic of SOURCES) {
            const counts = new Map();
            const known = itemsOf(topic).filter(item => item && item.k === 1);
            known.forEach(item => counts.set(item.c, (counts.get(item.c) || 0) + 1));
            const seen = new Map();
            known.forEach(item => {
                const index = seen.get(item.c) || 0;
                seen.set(item.c, index + 1);
                fameOf.set(`${topic}:${item.c}:${item.q}`, index / Math.max(1, counts.get(item.c)));
            });
        }
        // (méně známé položky doplněné do úzkých míst mají známost za známými, chain-doplneni.js)
        const fameMore = more ? doplneniApi.fame({ more: moreData, itemsOf }) : new Map();
        const fame = (topic, item) => (fameOf.has(`${topic}:${item.c}:${item.q}`) ? fameOf.get(`${topic}:${item.c}:${item.q}`) : fameMore.has(`${topic}:${item.q}`) ? fameMore.get(`${topic}:${item.q}`) : 1);
        const known = (topic, c) => itemsOf(topic).filter(item => item && item.k === 1 && item.c === c && item.n && !item.nq);
        const continentOf = (countryQ) => (countries[countryQ] && countries[countryQ].continent) || '';
        // Uzel podle jména (jen jednoznačné jméno v rámci skupiny druhů)
        const nameIndex = (kinds) => {
            const index = new Map();
            for (const kind of kinds) for (const entry of byKind.get(kind) || []) {
                const key = norm(entry.name);
                index.set(key, index.has(key) && index.get(key) !== entry ? null : entry);
            }
            return (name) => (name ? index.get(norm(name)) || null : null);
        };

        // Státy
        const countryByQ = new Map();
        const countryByName = new Map();
        for (const item of known('zemepis', 'stat')) {
            if (SKIP_COUNTRIES.has(item.n)) continue;
            const node = add({ id: `country:${item.q}`, kind: 'country', name: item.n, topic: 'zemepis', q: item.q, fame: fame('zemepis', item), continent: continentOf(item.q), capital: (item.f || {}).cap || '' });
            if (node) { countryByQ.set(item.q, node); countryByName.set(item.n, node); }
        }
        countryByName.set('USA', countryByName.get('Spojené státy americké'));
        const countryOfName = (name) => (typeof name === 'string' ? countryByName.get(name.trim()) || null : null);
        // Města (jen v jednom státě)
        const cityByKey = new Map();
        const cityNames = new Map();
        for (const item of known('zemepis', 'mesto')) {
            const country = (item.co || []).length === 1 ? countryByQ.get(item.co[0]) : null;
            if (!country || hasBrackets(item.n) || SKIP_CITIES.has(item.n)) continue;
            const node = add({ id: `city:${item.q}`, kind: 'city', name: item.n, topic: 'zemepis', q: item.q, fame: fame('zemepis', item), country: country.id, continent: country.continent,
                pop: (item.f || {}).pop || 0, capital: country.capital === item.n && !UNCLEAR_CAPITAL.has(country.name) });
            if (node) { cityByKey.set(`${item.n}|${item.co[0]}`, node); cityNames.set(norm(item.n), (cityNames.get(norm(item.n)) || 0) + 1); }
        }
        const cityIn = (name, countryQ) => (name && countryQ ? cityByKey.get(`${name}|${countryQ}`) || null : null);
        // Město jen podle jména (hlavní město historického státu): jednoznačné jméno
        const cityNamed = (name) => (name && cityNames.get(norm(name)) === 1 ? (byKind.get('city') || []).find(entry => norm(entry.name) === norm(name)) || null : null);
        // Slohy (architektura slohy)
        const styleByKey = new Map();
        for (const item of itemsOf('architektura').filter(entry => entry && entry.c === 'slohy' && entry.n && entry.f && STYLE_IN[entry.f.key])) {
            const node = add({ id: `style:${item.q}`, kind: 'style', name: item.n, topic: 'architektura', q: item.q, fame: item.k === 1 ? fame('architektura', item) : 0.9, key: item.f.key, year: item.f.from || 0 });
            if (node) styleByKey.set(item.f.key, node);
        }
        // Stavby (Zeměpis a Architektura; Architektura zná město, architekta a sloh)
        const landmarkItems = new Map();
        for (const item of known('zemepis', 'stavba')) landmarkItems.set(item.q, { z: item });
        // Architektura má stavby ve čtyřech kategoriích (stavby, hrady a zámky, mosty a tunely, mrakodrapy)
        for (const item of ['stavby', 'hrady', 'mosty', 'mrakodrapy'].flatMap(c => known('architektura', c))) landmarkItems.set(item.q, { ...(landmarkItems.get(item.q) || {}), a: item });
        const landmarkByName = new Map();
        // Údaje uzlu stavby (null = stavba do řetězu nepatří); addLandmark ho přidá
        const landmarkFields = (q, { z, a }) => {
            const item = a || z;
            const type = (a && a.ty) || (z && z.ty) || '';
            // Bez upřesnění v závorce („Pantheon (Paříž)“ → Pantheon); stejně pojmenované stavby se pak níž vyřadí úplně
            const name = String(item.n).replace(/\s*\([^)]*\)/g, '').trim();
            if (SKIP_LANDMARK_TYPES.has(type) || SKIP_LANDMARK_NAMES.test(name) || hasBrackets(name) || (!a && !type)) return null;
            const co = [...new Set([...((a && a.co) || []), ...((z && z.co) || [])])];
            const country = co.length === 1 ? countryByQ.get(co[0]) : null;
            if (!country) return null;
            const city = a && a.f ? cityIn(a.f.city, co[0]) : null;
            const fameValue = Math.min(a ? fame('architektura', a) : 1, z ? fame('zemepis', z) : 1);
            const style = a && a.f && styleByKey.get(a.f.st);
            return { id: `landmark:${q}`, kind: 'landmark', name, topic: a ? 'architektura' : 'zemepis', q, fame: fameValue, country: country.id, continent: country.continent,
                city: city ? city.id : null, cityName: a && a.f ? a.f.city || '' : '', typeWord: type, architect: a && a.f ? a.f.aq || null : null, archText: a && a.f ? a.f.arch || '' : '',
                style: style ? style.key : '', year: (a && a.f && a.f.y) || 0 };
        };
        const addLandmark = (fields) => {
            const node = fields && add(fields);
            if (node) landmarkByName.set(norm(node.name), [...(landmarkByName.get(norm(node.name)) || []), node]);
            return node;
        };
        for (const [q, parts] of landmarkItems) addLandmark(landmarkFields(q, parts));
        // Od CALENDAR_FROM: město z Wikidat u staveb bez města a méně známé stavby do měst a států s málo stavbami (chain-doplneni.js)
        if (more) doplneniApi.landmarks({ more: moreData, nodes, byKind, itemsOf, fame, landmarkFields, addLandmark, revealsCity, revealsCountry });
        // Hory, řeky, jezera a ostrovy v jednom státě (pohoří a řeky i ve víc státech: vazba na pohoří a soutok státy nepotřebuje)
        for (const item of ['hora', 'reka', 'jezero', 'ostrov'].flatMap(c => known('zemepis', c))) {
            if (hasBrackets(item.n) || SEA_TYPES.has(item.ty) || SKIP_PLACES.has(item.n)) continue;
            let kind = null;
            if (item.c === 'hora') kind = PEAK_TYPES[item.ty] ? 'peak' : item.ty === 'pohoří' ? 'range' : null;
            else if (item.c === 'reka' && item.ty === 'řeka') kind = 'river';
            else if (item.c === 'jezero' && item.ty === 'jezero') kind = 'lake';
            else if (item.c === 'ostrov' && item.ty === 'ostrov') kind = 'island';
            if (!kind) continue;
            const country = (item.co || []).length === 1 ? countryByQ.get(item.co[0]) : null;
            // Ostrov, který je celým státem (Island, Malta) nebo ho prozradí název, nemá smysl; řeka a pohoří bez jednoho státu jen bez vazby na stát
            if (!country && (kind === 'lake' || kind === 'island')) continue;
            const clear = country && !reveals(item.n, country.name) && !reveals(country.name, item.n);
            if (country && !clear && kind === 'island') continue;
            add({ id: `${kind}:${item.q}`, kind, name: item.n, topic: 'zemepis', q: item.q, fame: fame('zemepis', item), country: clear ? country.id : null, continent: country ? country.continent : '',
                typeWord: kind === 'peak' ? PEAK_TYPES[item.ty] : kind === 'range' ? 'pohoří' : kind === 'river' ? 'řeka' : kind === 'lake' ? 'jezero' : 'ostrov', mouthName: (item.f || {}).mouth || '',
                elev: (item.f || {}).elev || 0 });
        }
        // Regiony (Vlajky: kraje, spolkové země, státy USA) s hlavním městem ve stejném státě
        for (const item of known('vlajky', 'regiony')) {
            const country = (item.co || []).length === 1 ? countryByQ.get(item.co[0]) : null;
            const capital = country ? cityIn((item.f || {}).cap, item.co[0]) : null;
            if (!capital || hasBrackets(item.n) || reveals(item.n, capital.name) || reveals(capital.name, item.n) || norm(item.n) === norm(capital.name)) continue;
            add({ id: `region:${item.q}`, kind: 'region', name: item.n, topic: 'vlajky', q: item.q, fame: fame('vlajky', item), country: country.id, continent: country.continent, capitalCity: capital.id });
        }
        // Osobnosti (země původu podle dat; popis nesmí zmiňovat jinou národnost)
        const personByQ = new Map();
        const personByQid = new Map();
        // (od CALENDAR_FROM i méně známí olympijští vítězové pro hry s málo vítězi, chain-doplneni.js)
        const morePeople = more ? { athlete: doplneniApi.athletes({ more: moreData, itemsOf, fame }) } : {};
        const peopleNames = more ? new Set(PEOPLE.flatMap(({ topic, c }) => known(topic, c).map(item => norm(item.n)))) : null;
        for (const { topic, c, kind, variety: late } of PEOPLE) {
            if (late && !variety) continue;
            const added = morePeople[kind] || [];
            for (const item of added.length ? [...known(topic, c), ...added] : known(topic, c)) {
                // (doplněná osobnost se jménem, které už v grafu je, by vazby podle jména rozbila)
                if (added.length && item.k !== 1 && peopleNames.has(norm(item.n))) continue;
                // Vynálezce či kuchař, který už je osobností jiného tématu (Edison mezi fyziky), by jméno zdvojil (vazby podle jména by zmizely)
                if ((kind === 'inventor' || kind === 'chef' || kind === 'philosopher') && personByQid.has(item.q)) continue;
                const f = item.f || {};
                const country = countryOfName(f.land);
                const mentioned = nationalitiesIn(`${item.d || ''} ${item.ty || ''}`);
                // Popis s jinou národností, než má země původu, je sporný („rakouský skladatel“ se zemí Česko): bez země
                const clear = country && (mentioned.length === 0 || mentioned.includes(country.name));
                const ownRole = /^[\p{Ll} ]+$/u.test(item.ty || '') && !nationalitiesIn(item.ty).length ? item.ty : KIND_LABEL[kind];
                const node = add({ id: `${kind}:${item.q}`, kind, name: item.n, topic, q: item.q, fame: fame(topic, item), sex: item.sx === 'f' ? 'f' : '',
                    role: ownRole, desc: item.d || '', country: clear ? country.id : null, continent: clear ? country.continent : '', nations: mentioned, born: f.born || 0, died: f.died || 0,
                    year: f.y || f.born || 0, bands: kind === 'musician' && f.band ? String(f.band).split(/,\s*/).filter(Boolean) : [], landName: f.land || '',
                    clubs: Array.isArray(f.clubs) ? f.clubs : [], sport: f.sport || '', og: Array.isArray(f.og) ? f.og : [], goldAt: Array.isArray(f.goldAt) ? f.goldAt : [],
                    films: Array.isArray(f.films) ? f.films : [], movements: (Array.isArray(f.mk) ? f.mk : []).map(norm), link: {} });
                if (!node) continue;
                personByQ.set(`${topic}:${item.q}`, node);
                if (!personByQid.has(item.q)) personByQid.set(item.q, node);
            }
        }
        // Stejná osobnost ve dvou tématech (Michelangelo: výtvarník i architekt) je v řetězu jen jednou (hlídá search podle q)
        const personNamed = nameIndex([...PERSON_KINDS]);
        // Kapely: země a město vzniku
        for (const item of known('hudba', 'kapely')) {
            const f = item.f || {};
            const country = countryOfName(f.land);
            const mentioned = nationalitiesIn(item.d);
            const clear = country && (mentioned.length === 0 || mentioned.includes(country.name));
            const city = clear ? cityIn(f.city, country.q) : null;
            const node = add({ id: `band:${item.q}`, kind: 'band', name: item.n, topic: 'hudba', q: item.q, fame: fame('hudba', item), country: clear ? country.id : null,
                continent: clear ? country.continent : '', nations: mentioned, city: city && !revealsCity(item.n, city.name) ? city.id : null, year: f.from || f.y || 0, role: 'kapela', sex: 'f',
                members: String(f.members || '').split(/,\s*/).filter(Boolean), link: {} });
            if (node) personByQ.set(`hudba:${item.q}`, node);
        }
        // Díla s autorem (autor musí být uzel; název díla nesmí autora prozradit)
        const authorNode = (topic, q) => (q ? personByQ.get(`${topic}:${q}`) || null : null);
        const authorFine = (title, author) => author && !reveals(title, author.name) && !reveals(title, surname(author.name));
        for (const item of [...known('hudba', 'dila'), ...known('hudba', 'opery')]) {
            const f = item.f || {};
            const type = MUSIC_TYPES[item.ty];
            const author = authorNode('hudba', f.byq);
            if (!type || !authorFine(item.n, author) || hasBrackets(item.n)) continue;
            add({ id: `music:${item.q}`, kind: 'music', name: item.n, topic: 'hudba', q: item.q, fame: fame('hudba', item), author: author.id, typeWord: item.ty, acc: type[0], group: type[1], year: f.year || f.y || 0 });
        }
        for (const item of known('literatura', 'dila')) {
            const f = item.f || {};
            const author = authorNode('literatura', f.byq);
            if (!BOOK_TYPES[item.ty] || !authorFine(item.n, author) || hasBrackets(item.n)) continue;
            add({ id: `book:${item.q}`, kind: 'book', name: item.n, topic: 'literatura', q: item.q, fame: fame('literatura', item), author: author.id, typeWord: item.ty, acc: BOOK_TYPES[item.ty], year: f.year || f.y || 0 });
        }
        for (const item of known('literatura', 'postavy')) {
            const f = item.f || {};
            const author = authorNode('literatura', f.byq);
            if (!authorFine(item.n, author) || hasBrackets(item.n)) continue;
            // Dílo, ve kterém postava vystupuje (stejný autor; dílo se jménem postavy by odpověď prozradilo)
            const book = (byKind.get('book') || []).find(entry => entry.author === author.id && entry.name === f.work && !reveals(entry.name, item.n) && !reveals(item.n, entry.name));
            add({ id: `character:${item.q}`, kind: 'character', name: item.n, topic: 'literatura', q: item.q, fame: fame('literatura', item), author: author.id, book: book ? book.id : null, year: f.y || 0 });
        }
        // Muzea: stavby, jejichž název je v tabulce MUSEUMS
        const museumByName = new Map();
        for (const name of Object.keys(MUSEUMS)) {
            const found = (landmarkByName.get(norm(name)) || []);
            if (found.length === 1) { found[0].museum = true; museumByName.set(name, found[0]); }
        }
        for (const item of [...known('umeni', 'obrazy'), ...known('umeni', 'sochy')]) {
            const f = item.f || {};
            const type = ART_TYPES[item.ty];
            const author = authorNode('umeni', f.bq);
            if (!type || hasBrackets(item.n)) continue;
            const museum = museumByName.get(COLLECTION_ALIASES[f.coll] || f.coll) || null;
            const authorOk = authorFine(item.n, author);
            if (!authorOk && !museum) continue;
            add({ id: `artwork:${item.q}`, kind: 'artwork', name: item.n, topic: 'umeni', q: item.q, fame: fame('umeni', item), author: authorOk ? author.id : null,
                museum: museum ? museum.id : null, typeWord: type[0], acc: type[1], group: type[2], year: f.year || f.y || 0 });
        }
        for (const item of [...known('film', 'filmy'), ...known('film', 'animovane')]) {
            const f = item.f || {};
            const director = authorNode('film', typeof f.dirq === 'string' ? f.dirq : null);
            if (hasBrackets(item.n)) continue;
            const directorOk = authorFine(item.n, director) && !(Array.isArray(f.dir) && f.dir.length !== 1);
            const cast = Array.isArray(f.cast) ? f.cast : [];
            if (!directorOk && !cast.length) continue;
            add({ id: `film:${item.q}`, kind: 'film', name: item.n, topic: 'film', q: item.q, fame: fame('film', item), author: directorOk ? director.id : null, animated: item.c === 'animovane',
                cast, year: f.year || f.y || 0 });
        }
        // Umělecké směry (Umění: směry) a příslušnost výtvarníků k nim (f.mk)
        for (const item of known('umeni', 'smery')) add({ id: `movement:${item.q}`, kind: 'movement', name: item.n, topic: 'umeni', q: item.q, fame: fame('umeni', item), year: (item.f || {}).from || 0 });
        const movementNamed = nameIndex(['movement']);
        // Kluby (město sídla; název nesmí město prozradit), stadiony a olympijské hry (pořadatelské město)
        for (const item of known('sport', 'kluby')) {
            const f = item.f || {};
            const country = countryOfName(f.land);
            const city = country ? cityIn(f.city, country.q) : null;
            if (!city || revealsCity(item.n, city.name) || hasBrackets(item.n)) continue;
            if (revealsCountry(item.n, country.name)) continue;
            add({ id: `club:${item.q}`, kind: 'club', name: item.n, topic: 'sport', q: item.q, fame: fame('sport', item), city: city.id, country: country.id, continent: country.continent,
                typeWord: item.ty || '', sport: f.sport || '', arena: f.arena || '', year: f.from || 0 });
        }
        for (const item of known('sport', 'sportoviste')) {
            const f = item.f || {};
            const country = countryOfName(f.land);
            if (hasBrackets(item.n) || !Array.isArray(f.tenants) || !f.tenants.length) continue;
            add({ id: `stadium:${item.q}`, kind: 'stadium', name: item.n, topic: 'sport', q: item.q, fame: fame('sport', item), country: country ? country.id : null,
                continent: country ? country.continent : '', tenants: f.tenants, year: f.opened || f.y || 0, typeWord: item.ty || '' });
        }
        for (const item of itemsOf('sport').filter(entry => entry && entry.c === 'olympiady' && entry.n)) {
            const f = item.f || {};
            const hosts = (f.hosts || []).map(q => nodes.get(`city:${q}`)).filter(Boolean);
            if (hosts.length !== 1 || (f.hosts || []).length !== 1) continue;
            const host = hosts[0];
            add({ id: `games:${item.q}`, kind: 'games', name: item.n, topic: 'sport', q: item.q, fame: item.k === 1 ? fame('sport', item) : 0.9, city: host.id, country: host.country,
                continent: host.continent, year: f.year || 0, winter: f.type === 'Z' });
        }
        // Historické státy (Historie: říše) s hlavním městem
        const realmByName = new Map();
        for (const item of known('historie', 'rise')) {
            const f = item.f || {};
            const capital = cityNamed(f.cap);
            const node = add({ id: `realm:${item.q}`, kind: 'realm', name: item.n, topic: 'historie', q: item.q, fame: fame('historie', item), from: f.from || 0, to: f.to || 0, year: f.from || 0,
                capitalCity: capital && !reveals(item.n, capital.name) && !revealsCity(item.n, capital.name) ? capital.id : null });
            if (node) realmByName.set(norm(item.n), node);
        }
        for (const ruler of byKind.get('ruler') || []) {
            const realm = realmByName.get(norm(ruler.landName));
            if (realm && !reveals(ruler.name, realm.name)) ruler.realm = realm.id;
        }
        // Věda: prvky (objevitel), vesmírná tělesa (mateřské těleso, objevitel), vynálezy (vynálezce)
        for (const item of known('chemie', 'prvky')) {
            const f = item.f || {};
            add({ id: `element:${item.q}`, kind: 'element', name: item.n, topic: 'chemie', q: item.q, fame: fame('chemie', item), z: f.z || 0, year: f.year || 0,
                discName: f.disc && !String(f.disc).includes(',') ? f.disc : '', namedName: f.named || '' });
        }
        for (const item of known('fyzika', 'vesmir')) {
            const f = item.f || {};
            const type = BODY_TYPES[f.kind];
            if (!type || hasBrackets(item.n)) continue;
            add({ id: `${type[0]}:${item.q}`, kind: type[0], name: item.n, topic: 'fyzika', q: item.q, fame: fame('fyzika', item), typeWord: f.kind, acc: type[1], parentName: f.parent || '',
                discName: f.disc && !String(f.disc).includes(',') ? f.disc : '', year: f.year || 0 });
        }
        for (const item of known('fyzika', 'vynalezy')) {
            const f = item.f || {};
            add({ id: `invention:${item.q}`, kind: 'invention', name: item.n, topic: 'fyzika', q: item.q, fame: fame('fyzika', item), byName: f.by || '', year: f.year || 0 });
        }
        // Mytologie: postavy s rodiči a manželi (jména v datech)
        for (const c of ['recka', 'severska', 'egyptska', 'indicka', 'keltska', 'slovanska', 'orient', 'vychod', 'amerika', 'bytosti']) {
            for (const item of known('mytologie', c)) {
                const f = item.f || {};
                add({ id: `myth:${item.q}`, kind: 'myth', name: item.n, topic: 'mytologie', q: item.q, fame: fame('mytologie', item), sex: item.sx === 'f' ? 'f' : '', role: item.ty || 'postava',
                    myth: f.myk || '', father: f.fa || '', mother: f.mo || '', spouses: Array.isArray(f.sp) ? f.sp : [] });
            }
        }
        // Geologie: drahokamy (odrůda nerostu), nerosty, geologická období (nadřazené období)
        for (const item of known('geologie', 'kameny')) add({ id: `gem:${item.q}`, kind: 'gem', name: item.n, topic: 'geologie', q: item.q, fame: fame('geologie', item), parentName: (item.f || {}).par || '' });
        for (const item of known('geologie', 'nerosty')) add({ id: `mineral:${item.q}`, kind: 'mineral', name: item.n, topic: 'geologie', q: item.q, fame: fame('geologie', item) });
        for (const item of known('geologie', 'obdobi')) add({ id: `period:${item.q}`, kind: 'period', name: item.n, topic: 'geologie', q: item.q, fame: fame('geologie', item), parentName: (item.f || {}).par || '', year: -((item.f || {}).from || 0) });
        // Biologie: plemena (země původu) a druhy, které jsou endemity jednoho státu (Wikidata)
        for (const item of known('biologie', 'plemena')) {
            const f = item.f || {};
            const country = countryOfName(f.land);
            if (!country || revealsCountry(item.n, country.name) || hasBrackets(item.n)) continue;
            add({ id: `breed:${item.q}`, kind: 'breed', name: item.n, topic: 'biologie', q: item.q, fame: fame('biologie', item), country: country.id, continent: country.continent, typeWord: item.ty || 'plemeno', group: f.kind || '' });
        }
        const extraEdges = (extra && extra.edges) || {};
        const endemicOf = new Map((extraEdges.endemic || []).map(([s, c]) => [s, c]));
        for (const item of itemsOf('biologie').filter(entry => entry && entry.k === 1 && SPECIES_CATEGORIES.has(entry.c) && endemicOf.has(entry.q))) {
            const country = countryByQ.get(endemicOf.get(item.q));
            if (!country || revealsCountry(item.n, country.name) || hasBrackets(item.n)) continue;
            add({ id: `species:${item.q}`, kind: 'species', name: item.n, topic: 'biologie', q: item.q, fame: fame('biologie', item), endemic: country.id, continent: country.continent, group: item.c });
        }

        // Technika (od TOPICS_FROM): firmy a automobilky (země, sídlo, kdo stál u zrodu), výrobky známé firmy, vynálezy, letiště, elektrárny
        // a kosmodromy (stát). Jídlo a pití: pokrmy, sladkosti, sýry a nápoje s jednou zemí původu (kuchaři jsou mezi osobnostmi).
        // Název, který prozradí stát nebo jeho město („Vídeňský řízek“, „Metro v Praze“), vazbu na místo nemá.
        const citiesOf = new Map();
        for (const city of byKind.get('city') || []) { if (!citiesOf.has(city.country)) citiesOf.set(city.country, []); citiesOf.get(city.country).push(city); }
        const hintsPlace = (text, place) => {
            const words = norm(text).split(' ').filter(word => word.length >= 4);
            return norm(place).split(' ').filter(word => word.length >= 5).some(word => { const k = Math.min(5, word.length - 1); return words.some(entry => entry.slice(0, k) === word.slice(0, k)); });
        };
        const hintsCountry = (text, country) => revealsCountry(text, country.name) || (citiesOf.get(country.id) || []).some(city => revealsCity(text, city.name) || hintsPlace(text, city.name));
        // Jedna země z dat: název státu (ne „Itálie, Rakousko“ ani „Skotsko“); popis nesmí zmiňovat jinou národnost. Původ jídla je
        // v datech často sporný (Řízek z Francie, Slivovice ze Srbska): zemi musí potvrdit i popis, kuchyně nebo skupina („italský sýr“)
        const originOf = (item, confirm = false) => {
            const f = item.f || {};
            const country = countryOfName(f.land);
            const nations = nationalitiesIn(`${item.d || ''} ${item.ty || ''} ${f.cuisine || ''}`);
            if (!country || (nations.length && !nations.includes(country.name))) return null;
            if (confirm && !nations.includes(country.name) && !(item.g || []).some(tag => (FOOD_TAG_COUNTRY[tag] || []).includes(country.name))) return null;
            return { country, nations };
        };
        const companyByName = new Map();
        for (const item of [...known('technika', 'firmy'), ...known('technika', 'auta').filter(entry => entry.ty === 'automobilka')]) {
            const f = item.f || {};
            // Evropská firma (Airbus) nemá jednu zemi
            const origin = /evropsk/i.test(item.d || '') ? null : originOf(item);
            const city = origin ? cityIn(f.hq, origin.country.q) : null;
            const node = add({ id: `company:${item.q}`, kind: 'company', name: item.n, topic: 'technika', q: item.q, fame: fame('technika', item), typeWord: item.c === 'auta' ? 'automobilka' : 'firma',
                group: item.c === 'auta' ? 'auta' : 'firmy', country: origin ? origin.country.id : null, continent: origin ? origin.country.continent : '', nations: origin ? origin.nations : [],
                city: city && !revealsCity(item.n, city.name) ? city.id : null, hqName: f.hq || '', gone: Boolean(f.to), year: f.from || f.y || 0, founderNames: String(f.fd || '').split(/,\s*/).filter(Boolean) });
            if (node) companyByName.set(norm(item.n), node);
        }
        // Výrobky: elektronika, software a auta (letadla názvem prozradí výrobce, lokomotivy a tramvaje jsou jen čísla řad pro odborníky)
        const PRODUCT_CATEGORIES = ['elektronika', 'software', 'auta'];
        for (const item of PRODUCT_CATEGORIES.flatMap(c => known('technika', c))) {
            const f = item.f || {};
            const maker = companyByName.get(norm(f.mk));
            if (!maker || item.ty === 'automobilka' || hasBrackets(item.n)) continue;
            // Název nesmí prozradit výrobce ani jinou firmu (Škoda Octavia, Airbus A380, Citroën DS od Peugeotu, VAZ 2101 od AvtoVAZu)
            const folded = norm(item.n);
            if ([...companyByName.values()].some(company => reveals(item.n, company.name) || norm(company.name).split(' ').some(word => word.length >= 3 && folded.includes(word)) || (folded.split(' ')[0].length >= 3 && norm(company.name).includes(folded.split(' ')[0])))) continue;
            add({ id: `product:${item.q}`, kind: 'product', name: item.n, topic: 'technika', q: item.q, fame: fame('technika', item), typeWord: item.ty || 'výrobek', group: item.c, maker: maker.id, makerName: maker.name, year: f.year || f.y || 0 });
        }
        for (const item of known('technika', 'vynalezy')) {
            const f = item.f || {};
            add({ id: `invention:${item.q}`, kind: 'invention', name: item.n, topic: 'technika', q: item.q, fame: fame('technika', item), byName: f.by || '', year: f.year || 0 });
        }
        for (const item of known('technika', 'stavby')) {
            const f = item.f || {};
            const country = (item.co || []).length === 1 ? countryByQ.get(item.co[0]) : countryOfName(f.land);
            if (!country || hasBrackets(item.n) || !FACILITY_TYPES[item.ty]) continue;
            // (město z dat je často obec u letiště – Kelsterbach u Frankfurtu –, proto jen stát)
            add({ id: `facility:${item.q}`, kind: 'facility', name: item.n, topic: 'technika', q: item.q, fame: fame('technika', item), typeWord: item.ty, group: FACILITY_TYPES[item.ty][1],
                country: hintsCountry(item.n, country) ? null : country.id, continent: country.continent, year: f.from || f.y || 0 });
        }
        for (const [c, word] of Object.entries(FOOD_GROUPS)) {
            for (const item of known('jidlo', c)) {
                const origin = originOf(item, true);
                if (!origin || hasBrackets(item.n) || SKIP_FOODS.has(item.n) || hintsCountry(item.n, origin.country)) continue;
                // Vlastní druh z dat („plísňový sýr“, „likér“), jen v jednotném čísle (ne „těstoviny“)
                const own = /^[\p{Ll} ]+$/u.test(item.ty || '') && !nationalitiesIn(item.ty).length && item.ty.split(' ').length <= 2 && !/y$/.test(item.ty) ? item.ty : word[0];
                add({ id: `food:${item.q}`, kind: 'food', name: item.n, topic: 'jidlo', q: item.q, fame: fame('jidlo', item), typeWord: own, group: c, country: origin.country.id,
                    continent: origin.country.continent, nations: origin.nations, year: (item.f || {}).year || 0 });
            }
        }

        // Bitvy a války, Nobelovy ceny, konec směrů a slohů (chain-pestrost.js, od VARIETY_FROM)
        if (variety) pestrostApi.nodes({ variety: varietyData, add, known, fame, itemsOf, countryByQ, hintsCountry, revealsCountry, countries: byKind.get('country') || [], byKind });

        // --- Hrany ---
        const edges = new Map(RELATIONS.map(rel => [rel.id, new Map()]));
        const incoming = new Map();
        const link = (rel, from, to) => {
            if (!from || !to || from.id === to.id || from.shared || to.shared || (from.q && from.q === to.q)) return;
            const map = edges.get(rel);
            if (!map) throw new Error(`Neznámá vazba ${rel}`);
            const def = RELATION_BY_ID.get(rel);
            if (!def.from.includes(from.kind) || !def.to.includes(to.kind)) return;
            if (!map.has(from.id)) map.set(from.id, []);
            if (map.get(from.id).includes(to.id)) return;
            map.get(from.id).push(to.id);
            if (!incoming.has(to.id)) incoming.set(to.id, []);
            incoming.get(to.id).push({ rel, from: from.id });
        };
        const pair = (forward, back, a, b) => { link(forward, a, b); link(back, b, a); };
        const node = (id) => (id ? nodes.get(id) || null : null);
        // Stejně pojmenované uzly téhož druhu (Birmingham v Anglii i v USA, Pantheon v Římě i v Paříži): otázka by nebyla jednoznačná,
        // takže nejsou v řetězu ani mezi možnostmi
        const sameName = new Map();
        for (const entry of nodes.values()) { const key = `${entry.kind}|${norm(entry.name)}`; sameName.set(key, (sameName.get(key) || 0) + 1); }
        for (const entry of nodes.values()) if (sameName.get(`${entry.kind}|${norm(entry.name)}`) > 1) entry.shared = true;
        // Rodiště a místa úmrtí z Wikidat: rodiště je i „kde osobnost je“ (city) – kdo se narodil v Praze, je skoro jistě z Česka
        const personOf = (q) => personByQid.get(q) || null;
        const linkSet = (person, key, value) => { if (!person.link[key]) person.link[key] = new Set(); person.link[key].add(value); };
        for (const [p, c] of extraEdges.born || []) {
            const person = personOf(p);
            const city = nodes.get(`city:${c}`);
            if (!person || !city) continue;
            linkSet(person, 'born', city.id);
            if (!person.city) person.city = city.id;
        }
        for (const [p, c] of extraEdges.died || []) {
            const person = personOf(p);
            const city = nodes.get(`city:${c}`);
            if (person && city) linkSet(person, 'died', city.id);
        }
        for (const [a, b] of extraEdges.spouse || []) { const x = personOf(a); const y = personOf(b); if (x && y) { linkSet(x, 'spouse', y.id); linkSet(y, 'spouse', x.id); } }
        for (const [a, b] of extraEdges.parent || []) { const x = personOf(a); const y = personOf(b); if (x && y && (!x.born || !y.born || y.born > x.born + 12)) { linkSet(x, 'child', y.id); linkSet(y, 'parent', x.id); } }
        for (const [a, b] of extraEdges.teacher || []) { const x = personOf(a); const y = personOf(b); if (x && y) { linkSet(x, 'student', y.id); linkSet(y, 'teacher', x.id); } }
        for (const [a, b] of extraEdges.successor || []) { const x = personOf(a); const y = personOf(b); if (x && y) { linkSet(x, 'successor', y.id); linkSet(y, 'predecessor', x.id); } }
        if (variety) pestrostApi.links({ variety: varietyData, personOf, linkSet, nodes });
        // Koho zobrazuje obraz či socha (postava mytologie nebo osobnost; název díla ji nesmí prozradit: Zrození Venuše)
        // depictsAlso: na díle je i někdo mimo data (Smrt Sokratova: Sókratés), otázka se proto neptá na hlavní postavu (artwork.alsoOnly)
        for (const [a, d, also] of [...(extraEdges.depicts || []), ...(extraEdges.depictsAlso || []).map(([x, y]) => [x, y, true])]) {
            const artwork = nodes.get(`artwork:${a}`);
            if (artwork && also) artwork.alsoOnly = true;
            const target = nodes.get(`myth:${d}`) || personOf(d);
            if (!artwork || !target || reveals(artwork.name, target.name) || reveals(artwork.name, surname(target.name)) || samePrefix(artwork.name, target.name)) continue;
            artwork.depicts = [...(artwork.depicts || []), target.id];
            pair('artDepicts', 'depictedIn', artwork, target);
        }
        const rangeOf = new Map((extraEdges.range || []).map(([peak, range]) => [peak, range]));
        for (const peak of byKind.get('peak') || []) {
            const range = nodes.get(`range:${rangeOf.get(peak.q)}`);
            if (range && !reveals(peak.name, range.name) && !reveals(range.name, peak.name)) { peak.range = range.id; pair('peakRange', 'rangePeak', peak, range); }
        }

        for (const city of byKind.get('city') || []) if (city.shared) city.noLinks = true;
        for (const landmark of byKind.get('landmark') || []) {
            if (landmark.shared) continue;
            const country = node(landmark.country);
            const city = node(landmark.city);
            if (country && !revealsCountry(landmark.name, country.name) && !(city && revealsCity(landmark.name, city.name))) pair('landmarkCountry', 'countryLandmark', landmark, country);
            if (city && !revealsCity(landmark.name, city.name) && !reveals(landmark.name, landmark.cityName)) pair('landmarkCity', 'cityLandmark', landmark, city);
            const architect = landmark.architect ? personByQ.get(`architektura:${landmark.architect}`) : null;
            if (architect && architect.kind === 'architect' && !String(landmark.archText).includes(',') && !reveals(landmark.name, surname(architect.name))) pair('landmarkArchitect', 'architectLandmark', landmark, architect);
            const style = landmark.style ? styleByKey.get(landmark.style) : null;
            if (style && !reveals(landmark.name, style.name)) pair('landmarkStyle', 'styleLandmark', landmark, style);
        }
        for (const kind of ['peak', 'range', 'river', 'lake', 'island']) {
            for (const place of byKind.get(kind) || []) { const country = node(place.country); if (country) pair('natureCountry', 'countryNature', place, country); }
        }
        // Řeka, která se vlévá do jiné řeky z dat (Vltava → Labe)
        const riverNamed = nameIndex(['river']);
        for (const river of byKind.get('river') || []) {
            const into = riverNamed(river.mouthName);
            if (into && into !== river && !reveals(river.name, into.name) && !reveals(into.name, river.name)) { river.mouth = into.id; pair('riverInto', 'riverTributary', river, into); }
        }
        for (const region of byKind.get('region') || []) pair('regionCapital', 'capitalRegion', region, node(region.capitalCity));
        for (const kind of [...PERSON_KINDS, 'band']) {
            for (const person of byKind.get(kind) || []) {
                const country = node(person.country);
                if (!country || reveals(person.name, country.name)) continue;
                link('personCountry', person, country);
                if (fromCountry(country.name)) link('countryPerson', country, person);
            }
        }
        for (const person of [...PERSON_KINDS].flatMap(kind => byKind.get(kind) || [])) {
            const links = person.link || {};
            for (const id of links.born || []) if (!revealsCity(person.name, node(id).name)) pair('personBorn', 'cityBorn', person, node(id));
            for (const id of links.died || []) if (!revealsCity(person.name, node(id).name) && !(links.born || new Set()).has(id)) pair('personDied', 'cityDied', person, node(id));
            for (const id of links.spouse || []) if (!reveals(person.name, surname(node(id).name)) || person.kind === 'ruler') link('spouse', person, node(id));
            for (const id of links.child || []) link('parentOf', person, node(id));
            for (const id of links.parent || []) link('childOf', person, node(id));
            for (const id of links.student || []) link('teacherOf', person, node(id));
            for (const id of links.teacher || []) link('studentOf', person, node(id));
            for (const id of links.successor || []) link('successor', person, node(id));
            for (const id of links.predecessor || []) link('predecessor', person, node(id));
        }
        for (const band of byKind.get('band') || []) if (band.city) pair('bandCity', 'cityBand', band, node(band.city));
        for (const kind of ['music', 'book', 'artwork', 'film', 'character']) {
            for (const work of byKind.get(kind) || []) {
                const author = node(work.author);
                if (author) pair('workAuthor', 'authorWork', work, author);
                if (work.museum) pair('artMuseum', 'museumArt', work, node(work.museum));
            }
        }
        // Herci: hlavní role filmu (první tři z obsazení) a filmy u herce
        const actorNamed = nameIndex(['actor']);
        const filmNamed = nameIndex(['film']);
        for (const film of byKind.get('film') || []) {
            if (film.animated) continue;
            for (const name of film.cast.slice(0, 3)) {
                const actor = actorNamed(name);
                if (actor && !reveals(film.name, actor.name) && !reveals(film.name, surname(actor.name))) pair('filmActor', 'actorFilm', film, actor);
            }
        }
        for (const actor of byKind.get('actor') || []) {
            for (const title of actor.films) {
                const film = filmNamed(title);
                if (film && !film.animated && !reveals(film.name, surname(actor.name))) pair('filmActor', 'actorFilm', film, actor);
            }
        }
        for (const artist of byKind.get('artist') || []) {
            artist.movementIds = artist.movements.map(name => movementNamed(name)).filter(Boolean).map(entry => entry.id);
            for (const id of artist.movementIds) pair('artistMovement', 'movementArtist', artist, node(id));
        }
        for (const club of byKind.get('club') || []) {
            pair('clubCity', 'cityClub', club, node(club.city));
            pair('clubCountry', 'countryClub', club, node(club.country));
        }
        // Domácí stadion klubu (stadion v datech zná své kluby, klub svůj stadion) a hráči klubů
        const clubNamed = nameIndex(['club']);
        const stadiumNamed = nameIndex(['stadium']);
        for (const stadium of byKind.get('stadium') || []) {
            stadium.tenantIds = stadium.tenants.map(name => clubNamed(name)).filter(Boolean).map(entry => entry.id);
            for (const id of stadium.tenantIds) if (!reveals(stadium.name, node(id).name) && !reveals(node(id).name, stadium.name)) pair('clubStadium', 'stadiumClub', node(id), stadium);
        }
        for (const club of byKind.get('club') || []) {
            const stadium = stadiumNamed(club.arena);
            if (stadium && !reveals(stadium.name, club.name) && !reveals(club.name, stadium.name)) pair('clubStadium', 'stadiumClub', club, stadium);
        }
        const gamesByQ = new Map((byKind.get('games') || []).map(entry => [entry.q, entry]));
        for (const athlete of byKind.get('athlete') || []) {
            for (const name of athlete.clubs) {
                const club = clubNamed(name);
                if (club && !reveals(athlete.name, club.name)) pair('athleteClub', 'clubAthlete', athlete, club);
            }
            for (const q of athlete.goldAt) { const games = gamesByQ.get(q); if (games) pair('athleteGold', 'goldAthlete', athlete, games); }
        }
        for (const games of byKind.get('games') || []) {
            pair('gamesCity', 'cityGames', games, node(games.city));
            if (!revealsCountry(games.name, (node(games.country) || {}).name)) pair('gamesCountry', 'countryGames', games, node(games.country));
        }
        // Členové kapel (hudebník u kapely v datech nebo kapela u hudebníka)
        for (const band of byKind.get('band') || []) {
            for (const musician of byKind.get('musician') || []) {
                if (!band.members.includes(musician.name) && !musician.bands.includes(band.name)) continue;
                if (reveals(band.name, musician.name) || reveals(musician.name, band.name)) continue;
                pair('memberBand', 'bandMember', musician, band);
            }
        }
        for (const character of byKind.get('character') || []) if (character.book) pair('characterBook', 'bookCharacter', character, node(character.book));
        // Panovníci a jejich státy, hlavní města historických států
        for (const ruler of byKind.get('ruler') || []) if (ruler.realm) pair('rulerRealm', 'realmRuler', ruler, node(ruler.realm));
        for (const realm of byKind.get('realm') || []) if (realm.capitalCity) pair('realmCapital', 'capitalRealm', realm, node(realm.capitalCity));
        // Objevitelé prvků a těles, vynálezci (jméno v datech je uzel osobnosti), prvky pojmenované po bozích, tělesech a osobnostech
        const bodyNamed = nameIndex(['planet', 'moon', 'body']);
        const mythNamed = nameIndex(['myth']);
        for (const element of byKind.get('element') || []) {
            const discoverer = personNamed(element.discName);
            if (discoverer && !samePrefix(element.name, surname(discoverer.name))) { element.discoverer = discoverer.id; pair('elementDiscoverer', 'discovererElement', element, discoverer); }
            const namesake = mythNamed(element.namedName) || bodyNamed(element.namedName) || personNamed(element.namedName);
            if (namesake && !samePrefix(element.name, namesake.name) && !samePrefix(element.name, surname(namesake.name))) { element.namesake = namesake.id; pair('elementNamesake', 'namesakeElement', element, namesake); }
        }
        for (const kind of ['planet', 'moon', 'body']) {
            for (const body of byKind.get(kind) || []) {
                const parent = bodyNamed(body.parentName);
                if (parent && kind === 'moon' && parent.kind === 'planet') { body.parent = parent.id; pair('moonPlanet', 'planetMoon', body, parent); }
                const discoverer = personNamed(body.discName);
                if (discoverer && !samePrefix(body.name, surname(discoverer.name))) { body.discoverer = discoverer.id; pair('bodyDiscoverer', 'discovererBody', body, discoverer); }
            }
        }
        // Vynálezci z Techniky (od TOPICS_FROM): vynález z jejich děl (Edison: žárovka, fonograf), jen když ho data nepřipisují nikomu jinému
        // a hlásí se k němu jediný vynálezce
        const inventionNamed = nameIndex(['invention']);
        const inventors = (byKind.get('inventor') || []).map(person => {
            const item = itemsOf('technika').find(entry => entry && entry.q === person.q && entry.c === 'vynalezci');
            return { person, work: String(((item || {}).f || {}).work || '').split(/,\s*/).map(part => part.trim()).filter(Boolean) };
        });
        const claims = new Map();
        for (const { person, work } of inventors) {
            for (const title of work) {
                const invention = inventionNamed(title);
                if (invention && !invention.byName) claims.set(invention.id, [...(claims.get(invention.id) || []), person]);
            }
        }
        for (const [id, people] of claims) if (people.length === 1) node(id).byName = people[0].name;
        for (const invention of byKind.get('invention') || []) {
            const inventor = personNamed(invention.byName);
            if (inventor && !reveals(invention.name, surname(inventor.name))) { invention.inventor = inventor.id; pair('inventionInventor', 'inventorInvention', invention, inventor); }
        }
        // Mytologie: otec, matka, manželé (jen jednoznačná jména postav v datech)
        for (const figure of byKind.get('myth') || []) {
            const father = mythNamed(figure.father);
            const mother = mythNamed(figure.mother);
            if (father && father.sex !== 'f') { figure.fatherId = father.id; link('mythFather', figure, father); link('mythParentOf', father, figure); }
            if (mother && mother.sex === 'f') { figure.motherId = mother.id; link('mythMother', figure, mother); link('mythParentOf', mother, figure); }
            figure.spouseIds = figure.spouses.map(name => mythNamed(name)).filter(Boolean).map(entry => entry.id);
        }
        for (const figure of byKind.get('myth') || []) {
            for (const id of figure.spouseIds) {
                const other = node(id);
                if (other && (other.sex === 'f') !== (figure.sex === 'f')) { link('mythSpouse', figure, other); link('mythSpouse', other, figure); }
            }
        }
        // Geologie: drahokam → nerost, období → nadřazené období
        const mineralNamed = nameIndex(['mineral']);
        for (const gem of byKind.get('gem') || []) { const mineral = mineralNamed(gem.parentName); if (mineral && !reveals(gem.name, mineral.name)) { gem.mineral = mineral.id; pair('gemMineral', 'mineralGem', gem, mineral); } }
        const periodNamed = nameIndex(['period']);
        for (const period of byKind.get('period') || []) { const parent = periodNamed(period.parentName); if (parent && parent !== period) { period.parent = parent.id; pair('periodEra', 'eraPeriod', period, parent); } }
        for (const breed of byKind.get('breed') || []) { const country = node(breed.country); if (country && fromCountry(country.name)) pair('breedCountry', 'countryBreed', breed, country); }
        for (const species of byKind.get('species') || []) pair('speciesEndemic', 'endemicSpecies', species, node(species.endemic));
        // Technika: firma ↔ stát a město sídla, kdo stál u zrodu (zakladatelé z dat a vynálezci, kteří firmu mají mezi svými díly: Steve Jobs –
        // Apple), výrobek ↔ firma, letiště, elektrárny a kosmodromy ↔ stát
        for (const company of byKind.get('company') || []) {
            const country = node(company.country);
            if (country && !revealsCountry(company.name, country.name)) { link('companyCountry', company, country); if (fromCountry(country.name)) link('countryCompany', country, company); }
            if (company.city) pair('companyCity', 'cityCompany', company, node(company.city));
            const founders = new Set(company.founderNames.map(name => personNamed(name)).filter(Boolean));
            for (const { person, work } of inventors) if (work.some(title => norm(title) === norm(company.name))) founders.add(person);
            company.founderIds = [...founders].map(person => person.id);
            for (const person of founders) {
                if (reveals(company.name, surname(person.name)) || samePrefix(company.name, surname(person.name)) || SKIP_FOUNDERS.has(`${company.name}|${person.name}`)) continue;
                pair('companyFounder', 'founderCompany', company, person);
            }
        }
        for (const product of byKind.get('product') || []) pair('productMaker', 'makerProduct', product, node(product.maker));
        for (const facility of byKind.get('facility') || []) if (facility.country) pair('facilityCountry', 'countryFacility', facility, node(facility.country));
        // Jídlo a pití: země původu
        for (const food of byKind.get('food') || []) { const country = node(food.country); if (country && fromCountry(country.name)) pair('foodCountry', 'countryFood', food, country); }
        if (variety) pestrostApi.edges({ variety: varietyData, byKind, nodes, pair, link, personOf, nameIndex, itemsOf });
        if (more) doplneniApi.edges({ more: moreData, byKind, nodes, pair, nameIndex, itemsOf });
        // Kdo má dílo se stejným názvem (Requiem, Carmen): u otázky na autora ho nejde nabídnout jako nesprávnou možnost
        const titlesBy = new Map();
        for (const kind of ['music', 'book', 'artwork', 'film', 'character']) {
            for (const work of byKind.get(kind) || []) {
                const key = norm(work.name);
                if (!titlesBy.has(key)) titlesBy.set(key, new Set());
                if (work.author) titlesBy.get(key).add(work.author);
            }
        }
        // Stupeň uzlu (kolik vazeb k němu vede): uzly s mnoha vazbami jsou rozcestníky (Louvre, The Beatles) a v řetězu dne se střídají
        for (const [id, list] of incoming) { const entry = nodes.get(id); if (entry) entry.degree = new Set(list.map(row => row.from)).size; }
        const edgeSets = new Map([...edges].map(([rel, map]) => [rel, new Map([...map].map(([from, list]) => [from, new Set(list)]))]));
        return { nodes, byKind, edges, edgeSets, incoming, titlesBy, landmarkByName, cityNames, pools: new Map(), variety, more, version, inputs: { sources, countries, extra } };
    };
    // Graf s pravidly daného dne: dny před VARIETY_FROM mají graf bez pestrosti, dny před CALENDAR_FROM bez doplnění (postaví se jednou ze
    // stejných dat a pamatuje se u grafu). wanted: verze (2–4, versionFor) nebo jako dřív true = nejnovější, false = bez pestrosti
    const graphVariant = (graph, wanted) => {
        const version = wanted === true ? 4 : wanted === false ? 2 : wanted;
        if (!graph || (graph.version || 4) === version) return graph;
        if (!graph.variants) graph.variants = new Map([[graph.version || 4, graph]]);
        if (!graph.variants.has(version)) {
            const { sources, countries, extra } = graph.inputs;
            const other = buildGraph(sources, countries, extra, version === 2 ? { variety: false } : version === 3 ? { variety: true, more: false } : {});
            other.variants = graph.variants;
            graph.variants.set(version, other);
        }
        return graph.variants.get(version);
    };


    // --- Vazby: otázky (2–4 znění), vysvětlení po odpovědi, kdo smí být nesprávnou možností ---
    // Stavba jako podmět otázky: „zámek Neuschwanstein“, „Eiffelova věž“
    // Slova, která už sama říkají, o jakou stavbu jde („Buckinghamský palác“ není „zámek Buckinghamský palác“)
    const BUILDING_WORDS = /(?:^| )(?:estadi|pala[cz]|palais|palazzo|palace|pal[aá]c|hrad|z[aá]m[e]?k|schloss|castle|ch[aâ]teau|castel|katedr|kostel|chr[aá]m|bazilik|me[sš]it|klášter|kl[aá][sš]ter|synagog|v[eě][zž]|tower|most|bridge|muze|museum|galeri|gallery|divadl|opera|theat|stadi|arena|aren|budov|building|d[uů]m|house|hall|vila|villa|kaple|brana|gate|centr|center|centre|tor|pevnost|fort|citadel|kreml|akropol|chateau|alc[aá]zar)/;
    const landmarkSubject = (node) => {
        const type = node.typeWord || '';
        return LANDMARK_PREFIX.has(type) && !BUILDING_WORDS.test(norm(node.name)) ? `${type} ${node.name}` : node.name;
    };
    const artNominative = (node) => (ART_TYPES[node.typeWord] ? ART_TYPES[node.typeWord][0] : 'dílo');
    const yearNote = (year) => (Number.isInteger(year) && year > 0 && year < 2100 ? ` (${year})` : '');
    const kindOf = (graph, kind) => graph.byKind.get(kind) || [];
    const has = (list, value) => Array.isArray(list) ? list.includes(value) : Boolean(list && list.has && list.has(value));
    const linkOf = (node, key) => (node && node.link && node.link[key]) || new Set();
    // Nesprávná možnost u vazby, kterou data nemusí znát celou (manželé, rodiče, učitelé, nástupci): bezpečná je jen osobnost z jiné doby
    // nebo s jinými známými údaji téže vazby
    const otherEra = (a, x, years) => Boolean(a.born && x.born) && Math.abs(a.born - x.born) > years;
    const whoSubject = (node) => (node.kind === 'band' ? `kapela ${node.name}` : node.name);
    // Hudební a literární díla: „Kdo složil operu …?“, „Kdo napsal román …?“
    const workAsk = (work) => {
        const n = work.name;
        if (work.kind === 'music') {
            if (work.group === 'song') return [`Kdo nahrál píseň ${n}?`, `Od koho je píseň ${n}?`];
            if (work.group === 'album') return [`Kdo vydal album ${n}?`, `Čí je album ${n}?`];
            return [`Kdo složil ${work.acc} ${n}?`, `Od koho je ${work.typeWord} ${n}?`];
        }
        if (work.kind === 'book') return [`Kdo napsal ${work.acc} ${n}?`, `Kdo je autorem díla ${n}?`, `Z čího pera pochází ${work.typeWord} ${n}?`];
        if (work.kind === 'artwork') return work.group === 'sculpt' ? [`Kdo vytvořil ${work.acc} ${n}?`, `Kdo je autorem díla ${n}?`] : [`Kdo namaloval ${work.acc} ${n}?`, `Kdo je autorem obrazu ${n}?`];
        if (work.kind === 'film') return [`Kdo režíroval ${work.animated ? 'animovaný film' : 'film'} ${n}?`, `Kdo je režisérem filmu ${n}?`];
        if (work.kind === 'character') return [`Kdo vymyslel postavu ${n}?`, `Z čí tvorby pochází postava ${n}?`];
        return [];
    };
    const workExplain = (work, author) => {
        const who = whoSubject(author);
        const a = she(author);
        const n = work.name;
        if (work.kind === 'music') {
            if (work.group === 'song') return `Píseň ${n} nahrál${a} ${who}${yearNote(work.year)}.`;
            if (work.group === 'album') return `Album ${n} vydal${a} ${who}${yearNote(work.year)}.`;
            return `${cap(work.acc)} ${n} složil${a} ${who}${yearNote(work.year)}.`;
        }
        if (work.kind === 'book') return `${cap(work.acc)} ${n} napsal${a} ${who}${yearNote(work.year)}.`;
        if (work.kind === 'artwork') return `${cap(work.acc)} ${n} ${work.group === 'sculpt' ? 'vytvořil' : 'namaloval'}${a} ${who}${yearNote(work.year)}.`;
        if (work.kind === 'film') return `${work.animated ? 'Animovaný film' : 'Film'} ${n} režíroval${a} ${who}${yearNote(work.year)}.`;
        if (work.kind === 'character') return `Postavu ${n} vymyslel${a} ${who}.`;
        return '';
    };
    const authorAsk = (author, work) => {
        const a = she(author);
        const n = author.name;
        if (work.kind === 'music') {
            if (author.kind === 'band') return work.group === 'song' ? [`Kterou z těchto písní nahrála kapela ${n}?`] : work.group === 'album' ? [`Které z těchto alb vydala kapela ${n}?`] : [`Které z těchto děl nahrála kapela ${n}?`];
            if (work.group === 'song') return [`Kterou z těchto písní nahrál${a} ${n}?`];
            if (work.group === 'album') return [`Které z těchto alb vydal${a} ${n}?`];
            return [`Které z těchto děl složil${a} ${n}?`, `Které z těchto děl je od skladatele ${n}?`.replace('skladatele', author.sex === 'f' ? 'skladatelky' : 'skladatele')];
        }
        if (work.kind === 'book') return [`Které z těchto děl napsal${a} ${n}?`, `Které z těchto děl pochází z pera ${author.sex === 'f' ? 'autorky' : 'autora'} ${n}?`];
        if (work.kind === 'artwork') return work.group === 'sculpt' ? [`Které z těchto děl vytvořil${a} ${n}?`] : [`Které z těchto děl namaloval${a} ${n}?`, `Který z těchto obrazů je od ${author.sex === 'f' ? 'malířky' : 'malíře'} ${n}?`];
        if (work.kind === 'film') return [`Který z těchto filmů režíroval${a} ${n}?`, `Který z těchto filmů natočil${a} ${n}?`];
        if (work.kind === 'character') return [`Kterou z těchto postav vymyslel${a} ${n}?`];
        return [];
    };
    const NATURE_FORWARD = { peak: (n) => [`Ve kterém státě leží ${n.typeWord} ${n.name}?`, `Ve které zemi se tyčí ${n.typeWord} ${n.name}?`], range: (n) => [`Ve kterém státě leží pohoří ${n.name}?`],
        river: (n) => [`Ve kterém státě teče řeka ${n.name}?`, `Kterou zemí protéká řeka ${n.name}?`], lake: (n) => [`Ve kterém státě leží jezero ${n.name}?`], island: (n) => [`Ve kterém státě leží ostrov ${n.name}?`, `Ke kterému státu patří ostrov ${n.name}?`] };
    const NATURE_BACK = { peak: (c) => `Která z těchto hor leží ${inCountry(c.name)}?`, range: (c) => `Které z těchto pohoří leží ${inCountry(c.name)}?`, river: (c) => `Která z těchto řek teče ${inCountry(c.name)}?`,
        lake: (c) => `Které z těchto jezer leží ${inCountry(c.name)}?`, island: (c) => `Který z těchto ostrovů je součástí ${ofCountry(c.name)}?` };
    const NATURE_WORD = { peak: (n) => cap(n.typeWord), range: () => 'Pohoří', river: () => 'Řeka', lake: () => 'Jezero', island: () => 'Ostrov' };
    const sameGroup = (b, x) => (b.kind === 'artwork' || b.kind === 'music' ? b.group === x.group : true);
    const fromWord = (country) => fromCountry(country.name) || `ze státu ${country.name}`;
    const gamesLocative = (name) => (/^Letní olympijské hry \d{4}$/.test(name) ? name.replace(/^Letní olympijské hry/, 'na Letních olympijských hrách')
        : /^Zimní olympijské hry \d{4}$/.test(name) ? name.replace(/^Zimní olympijské hry/, 'na Zimních olympijských hrách') : '');
    const FEMALE_LABEL = { composer: 'skladatelka', musician: 'hudebnice', writer: 'spisovatelka', artist: 'výtvarnice', architect: 'architektka', director: 'režisérka', actor: 'herečka',
        athlete: 'sportovkyně', ruler: 'panovnice', statesman: 'státnice', figure: 'osobnost', physicist: 'fyzička', astronomer: 'astronomka', chemist: 'chemička',
        inventor: 'vynálezkyně', chef: 'kuchařka' };
    for (const [kind, info] of Object.entries(pestrost.KINDS)) if (info.female) FEMALE_LABEL[kind] = info.female;
    const personRole = (node) => (node.role && node.role !== KIND_LABEL[node.kind] ? node.role : node.sex === 'f' ? FEMALE_LABEL[node.kind] || 'osobnost' : KIND_LABEL[node.kind] || 'osobnost');
    // Stavba v otázce: „stavba Allianz Arena“, ale jen „Katedrála svatého Izáka“ (název už říká, co je zač)
    const buildingName = (node) => (BUILDING_WORDS.test(norm(node.name)) ? node.name : `stavba ${node.name}`);
    const politics = (node) => node.kind === 'ruler' || node.kind === 'statesman';
    // Výrobek a technická stavba v otázce: „herní konzole Wii“, ale jen „Letiště JFK“ a „Černobylská jaderná elektrárna“ (název druh už má)
    const productSubject = (node) => {
        const type = norm(node.typeWord || '');
        return !type || ` ${norm(node.name)} `.includes(` ${type.split(' ').pop()} `) ? node.name : `${node.typeWord} ${node.name}`;
    };
    // rel = { id, from: druhy, to: druhy, ask(a, b, graph): [znění otázky], explain(a, b, graph): věta po odpovědi, pool(b, graph): kandidáti na nesprávné
    // možnosti, fits(a, x, graph): x vazbu splňuje (nebo by mohl) – nesmí být nesprávnou možností, photo: false = fotka předchozí odpovědi by
    // mohla odpověď ukázat (fotka města se stavbou, obal alba se jménem kapely, hráč v dresu klubu), key(b, a): podskupina kandidátů }
    const linked = (graph, rel, a, x) => { const set = graph.edgeSets.get(rel).get(a.id); return Boolean(set && set.has(x.id)); };
    const PEOPLE_AND_BANDS = [...PERSON_KINDS, 'band'];
    // Vazby z chain-pestrost.js (since: true, jen v grafu od VARIETY_FROM); nearDuplicate je definovaná níž, volá se až při stavbě grafu
    const pestrostApi = pestrost.create({ she, low, cap, norm, reveals, samePrefix, kindOf, linkOf, yearNote, inCountry, personRole, MANY, STYLE_IN,
        nearDuplicate: (x, y, person) => nearDuplicate(x, y, person) });
    // Doplnění úzkých míst z chain-doplneni.js (since: 'doplneni', jen v grafu od CALENDAR_FROM a v cvičném)
    const doplneniApi = doplneni.create({ norm, reveals, low, cap, kindOf, overlaps: pestrost.overlaps, spanOf: pestrost.spanOf, artNominative });
    const RELATIONS = [
        // Stavby
        { id: 'landmarkCity', from: ['landmark'], to: ['city'], ask: (a) => [`Ve kterém městě stojí ${landmarkSubject(a)}?`, `Ve kterém městě najdeš stavbu ${a.name}?`],
            explain: (a, b) => `${cap(landmarkSubject(a))} stojí ve městě ${b.name}.`, pool: (b, graph) => kindOf(graph, 'city'),
            fits: (a, x, graph) => x.id === a.city || norm(x.name) === norm(a.cityName) || (graph.landmarkByName.get(norm(a.name)) || []).some(other => other.city === x.id) },
        { id: 'cityLandmark', from: ['city'], to: ['landmark'], photo: false, ask: (a) => [`Která z těchto staveb stojí ve městě ${a.name}?`, `Kterou z těchto staveb najdeš ve městě ${a.name}?`],
            explain: (a, b) => `${cap(landmarkSubject(b))} stojí ve městě ${a.name}.`, pool: (b, graph) => kindOf(graph, 'landmark'),
            // Stavba bez známého města smí být nesprávnou možností jen z jiného státu
            fits: (a, x) => x.city === a.id || (!x.city && x.country === a.country) || norm(x.cityName) === norm(a.name) || revealsCity(x.name, a.name) },
        { id: 'landmarkCountry', from: ['landmark'], to: ['country'], ask: (a) => [`Ve kterém státě stojí ${landmarkSubject(a)}?`, `Ve které zemi najdeš stavbu ${a.name}?`],
            explain: (a, b) => `${cap(landmarkSubject(a))} stojí ${inCountry(b.name)}.`, pool: (b, graph) => kindOf(graph, 'country'),
            fits: (a, x, graph) => x.id === a.country || (graph.landmarkByName.get(norm(a.name)) || []).some(other => other.country === x.id) },
        { id: 'countryLandmark', from: ['country'], to: ['landmark'], photo: false, ask: (a) => [`Která z těchto staveb stojí ${inCountry(a.name)}?`, `Kterou z těchto staveb najdeš ${inCountry(a.name)}?`],
            explain: (a, b) => `${cap(landmarkSubject(b))} stojí ${inCountry(a.name)}.`, pool: (b, graph) => kindOf(graph, 'landmark'), fits: (a, x) => x.country === a.id || revealsCountry(x.name, a.name) },
        { id: 'landmarkArchitect', from: ['landmark'], to: ['architect'], ask: (a) => [`Kdo navrhl stavbu ${a.name}?`, `Který architekt navrhl ${landmarkSubject(a)}?`, `Kdo je autorem návrhu stavby ${a.name}?`],
            explain: (a, b) => `Stavbu ${a.name} navrhl${she(b)} ${b.name}.`, pool: (b, graph) => kindOf(graph, 'architect'), fits: (a, x) => x.q === a.architect || reveals(a.archText, x.name) },
        { id: 'architectLandmark', from: ['architect'], to: ['landmark'], ask: (a) => [`Kterou z těchto staveb navrhl${she(a)} ${a.name}?`, `Která z těchto staveb je dílem ${a.sex === 'f' ? 'architektky' : 'architekta'} ${a.name}?`],
            explain: (a, b) => `Stavbu ${b.name} navrhl${she(a)} ${a.name}.`,
            // Nesprávná možnost musí mít známého (jiného) architekta: stavba bez údaje může být klidně jeho
            // (a z jiného státu: na velkých stavbách se často podílelo víc architektů, data znají jen hlavního)
            pool: (b, graph) => kindOf(graph, 'landmark').filter(x => (x.architect || x.archText) && x.country !== b.country), key: (b) => b.country,
            fits: (a, x) => x.architect === a.q || reveals(x.archText, a.name) || reveals(x.archText, a.name.split(' ').pop()) },
        { id: 'landmarkStyle', from: ['landmark'], to: ['style'], ask: (a) => [`V jakém slohu postavili stavbu ${a.name}?`, `Ke kterému architektonickému slohu patří ${buildingName(a)}?`],
            explain: (a, b) => `Sloh stavby ${a.name}: ${low(b.name)}.`, pool: (b, graph) => kindOf(graph, 'style'), fits: (a, x) => x.key === a.style },
        { id: 'styleLandmark', from: ['style'], to: ['landmark'], photo: false, ask: (a) => [`Která z těchto staveb je postavena ${STYLE_IN[a.key]}?`, `Kterou z těchto staveb postavili ${STYLE_IN[a.key]}?`],
            explain: (a, b) => `Sloh stavby ${b.name}: ${low(a.name)}.`, pool: (b, graph) => kindOf(graph, 'landmark').filter(x => x.style), fits: (a, x) => x.style === a.key },
        { id: 'artMuseum', from: ['artwork'], to: ['landmark'], ask: (a) => [`Kde je k vidění ${artNominative(a)} ${a.name}?`, `Ve kterém muzeu nebo galerii je ${artNominative(a)} ${a.name}?`],
            explain: (a, b) => `${cap(artNominative(a))} ${a.name} je k vidění ${MUSEUMS[b.name] || `v muzeu ${b.name}`}.`,
            pool: (b, graph) => kindOf(graph, 'landmark').filter(x => x.museum), fits: (a, x) => x.id === a.museum },
        { id: 'museumArt', from: ['landmark'], to: ['artwork'], photo: false, ask: (a) => [`Které z těchto děl je k vidění ${MUSEUMS[a.name] || `v muzeu ${a.name}`}?`],
            explain: (a, b) => `${cap(artNominative(b))} ${b.name} je k vidění ${MUSEUMS[a.name] || `v muzeu ${a.name}`}.`,
            pool: (b, graph) => kindOf(graph, 'artwork').filter(x => x.museum), fits: (a, x) => x.museum === a.id },
        // Příroda
        { id: 'natureCountry', from: ['peak', 'range', 'river', 'lake', 'island'], to: ['country'], ask: (a) => NATURE_FORWARD[a.kind](a),
            explain: (a, b) => `${NATURE_WORD[a.kind](a)} ${a.name} ${a.kind === 'river' ? 'teče' : 'leží'} ${inCountry(b.name)}.`, pool: (b, graph) => kindOf(graph, 'country'), fits: (a, x) => x.id === a.country },
        { id: 'countryNature', from: ['country'], to: ['peak', 'range', 'river', 'lake', 'island'], ask: (a, b) => [NATURE_BACK[b.kind](a)],
            explain: (a, b) => `${NATURE_WORD[b.kind](b)} ${b.name} ${b.kind === 'river' ? 'teče' : 'leží'} ${inCountry(a.name)}.`, pool: (b, graph) => kindOf(graph, b.kind).filter(x => x.country), fits: (a, x) => x.country === a.id },
        { id: 'peakRange', from: ['peak'], to: ['range'], ask: (a) => [`Ve kterém pohoří leží ${a.typeWord} ${a.name}?`, `Do kterého pohoří patří ${a.typeWord} ${a.name}?`],
            explain: (a, b) => `${cap(a.typeWord)} ${a.name} leží v pohoří ${b.name}${a.elev ? ` a měří ${a.elev} m` : ''}.`, pool: (b, graph) => kindOf(graph, 'range'), fits: (a, x) => x.id === a.range },
        { id: 'rangePeak', from: ['range'], to: ['peak'], photo: false, ask: (a) => [`Která z těchto hor leží v pohoří ${a.name}?`, `Kterou z těchto hor najdeš v pohoří ${a.name}?`],
            explain: (a, b) => `${cap(b.typeWord)} ${b.name} leží v pohoří ${a.name}.`, pool: (b, graph) => kindOf(graph, 'peak').filter(x => x.range), fits: (a, x) => x.range === a.id },
        { id: 'riverInto', from: ['river'], to: ['river'], ask: (a) => [`Do které řeky se vlévá řeka ${a.name}?`, `Přítokem které řeky je ${a.name}?`],
            explain: (a, b) => `Řeka ${a.name} se vlévá do řeky ${b.name}.`, pool: (b, graph) => kindOf(graph, 'river'), fits: (a, x) => x.id === a.mouth || x.mouth === a.id },
        { id: 'riverTributary', from: ['river'], to: ['river'], ask: (a) => [`Která z těchto řek se vlévá do řeky ${a.name}?`, `Která z těchto řek je přítokem řeky ${a.name}?`],
            explain: (a, b) => `Řeka ${b.name} se vlévá do řeky ${a.name}.`, pool: (b, graph) => kindOf(graph, 'river').filter(x => x.mouth), fits: (a, x) => x.mouth === a.id || a.mouth === x.id },
        { id: 'regionCapital', from: ['region'], to: ['city'], ask: (a) => [`Které město je správním centrem regionu ${a.name}?`, `Kde sídlí správa regionu ${a.name}?`],
            explain: (a, b) => `Správním centrem regionu ${a.name} je město ${b.name}.`, pool: (b, graph) => kindOf(graph, 'city'), fits: (a, x) => x.id === a.capitalCity },
        { id: 'capitalRegion', from: ['city'], to: ['region'], ask: (a) => [`Kterého regionu je město ${a.name} správním centrem?`, `Ve kterém z těchto regionů sídlí správa ve městě ${a.name}?`],
            explain: (a, b) => `Město ${a.name} je správním centrem regionu ${b.name}.`, pool: (b, graph) => kindOf(graph, 'region'), fits: (a, x) => x.capitalCity === a.id },
        // Osobnosti a místa
        { id: 'personCountry', from: PEOPLE_AND_BANDS, to: ['country'],
            ask: (a) => (a.kind === 'band' ? [`Ze které země pochází kapela ${a.name}?`, `Odkud pochází kapela ${a.name}?`]
                : politics(a) ? [`Ve které zemi působil${she(a)} ${a.name}?`, `Ze které země pochází ${personRole(a)} ${a.name}?`] : [`Ze které země pochází ${personRole(a)} ${a.name}?`, `Odkud pochází ${personRole(a)} ${a.name}?`]),
            explain: (a, b) => `${a.kind === 'band' ? 'Kapela ' : ''}${a.name} pochází ${fromWord(b)}.`, pool: (b, graph) => kindOf(graph, 'country'), fits: (a, x) => x.id === a.country || (a.nations || []).includes(x.name) },
        { id: 'countryPerson', from: ['country'], to: PEOPLE_AND_BANDS, ask: (a, b) => [b.kind === 'band' ? `Která z těchto kapel pochází ${fromCountry(a.name)}?` : `Kdo z těchto ${MANY[b.kind]} pochází ${fromCountry(a.name)}?`],
            explain: (a, b) => `${b.kind === 'band' ? 'Kapela ' : ''}${b.name} pochází ${fromWord(a)}.`,
            // Nesprávná možnost musí mít známou jinou zemi a popis nesmí zmiňovat tuhle
            pool: (b, graph) => kindOf(graph, b.kind).filter(x => x.country), fits: (a, x) => x.country === a.id || (x.nations || []).includes(a.name) },
        { id: 'personBorn', from: [...PERSON_KINDS], to: ['city'], ask: (a) => [`Ve kterém městě se narodil${she(a)} ${a.name}?`, `Kde se narodil${she(a)} ${personRole(a)} ${a.name}?`],
            explain: (a, b) => `${a.name} se narodil${she(a)} ve městě ${b.name}${yearNote(a.born)}.`, pool: (b, graph) => kindOf(graph, 'city'), fits: (a, x) => linkOf(a, 'born').has(x.id) || linkOf(a, 'died').has(x.id) },
        { id: 'cityBorn', from: ['city'], to: [...PERSON_KINDS], ask: (a, b) => [`Kdo z těchto ${MANY[b.kind]} se narodil ve městě ${a.name}?`, `Které z těchto osobností je město ${a.name} rodištěm?`],
            explain: (a, b) => `${b.name} se narodil${she(b)} ve městě ${a.name}${yearNote(b.born)}.`, pool: (b, graph) => kindOf(graph, b.kind).filter(x => x.link && x.link.born),
            fits: (a, x) => linkOf(x, 'born').has(a.id) || linkOf(x, 'died').has(a.id) },
        { id: 'personDied', from: [...PERSON_KINDS], to: ['city'], ask: (a) => [`Ve kterém městě zemřel${she(a)} ${a.name}?`, `Kde zemřel${she(a)} ${personRole(a)} ${a.name}?`],
            explain: (a, b) => `${a.name} zemřel${she(a)} ve městě ${b.name}${yearNote(a.died)}.`, pool: (b, graph) => kindOf(graph, 'city'), fits: (a, x) => linkOf(a, 'died').has(x.id) || linkOf(a, 'born').has(x.id) },
        { id: 'cityDied', from: ['city'], to: [...PERSON_KINDS], ask: (a, b) => [`Kdo z těchto ${MANY[b.kind]} zemřel ve městě ${a.name}?`],
            explain: (a, b) => `${b.name} zemřel${she(b)} ve městě ${a.name}${yearNote(b.died)}.`, pool: (b, graph) => kindOf(graph, b.kind).filter(x => x.link && x.link.died),
            fits: (a, x) => linkOf(x, 'died').has(a.id) || linkOf(x, 'born').has(a.id) },
        { id: 'bandCity', from: ['band'], to: ['city'], ask: (a) => [`Ve kterém městě vznikla kapela ${a.name}?`, `Odkud pochází kapela ${a.name}?`],
            explain: (a, b) => `Kapela ${a.name} vznikla ve městě ${b.name}${yearNote(a.year)}.`, pool: (b, graph) => kindOf(graph, 'city'), fits: (a, x) => x.id === a.city },
        { id: 'cityBand', from: ['city'], to: ['band'], ask: (a) => [`Která z těchto kapel vznikla ve městě ${a.name}?`], explain: (a, b) => `Kapela ${b.name} vznikla ve městě ${a.name}${yearNote(b.year)}.`,
            pool: (b, graph) => kindOf(graph, 'band').filter(x => x.city), fits: (a, x) => x.city === a.id },
        // Vztahy mezi osobnostmi (Wikidata)
        { id: 'spouse', from: [...PERSON_KINDS], to: [...PERSON_KINDS], ask: (a, b) => [`Koho měl${she(a)} ${a.name} za ${b.sex === 'f' ? 'manželku' : 'manžela'}?`, `S kým byl${she(a)} ${a.name} ${a.sex === 'f' ? 'vdaná' : 'ženatý'}?`],
            explain: (a, b) => `${a.name} a ${b.name} byli manželé.`, pool: (b, graph) => kindOf(graph, b.kind).filter(x => (x.sex === 'f') === (b.sex === 'f')), key: (b) => b.sex,
            fits: (a, x) => linkOf(a, 'spouse').has(x.id) || (!linkOf(x, 'spouse').size && !otherEra(a, x, 50)) },
        { id: 'parentOf', from: [...PERSON_KINDS], to: [...PERSON_KINDS], ask: (a) => [`${a.name} byl${she(a)} ${a.sex === 'f' ? 'matkou' : 'otcem'} které z těchto osobností?`],
            explain: (a, b) => `${a.name} → ${b.name}: ${a.sex === 'f' ? 'matka' : 'otec'} a ${b.sex === 'f' ? 'dcera' : 'syn'}.`, pool: (b, graph) => kindOf(graph, b.kind),
            fits: (a, x) => linkOf(a, 'child').has(x.id) || (!linkOf(x, 'parent').size && !otherEra(a, x, 90) && !(a.born && x.born && x.born <= a.born + 12)) },
        { id: 'childOf', from: [...PERSON_KINDS], to: [...PERSON_KINDS], ask: (a, b) => [`Koho měl${she(a)} ${a.name} za ${b.sex === 'f' ? 'matku' : 'otce'}?`, `Kdo byl rodičem osobnosti ${a.name}?`],
            explain: (a, b) => `${b.name} → ${a.name}: ${b.sex === 'f' ? 'matka' : 'otec'} a ${a.sex === 'f' ? 'dcera' : 'syn'}.`, pool: (b, graph) => kindOf(graph, b.kind).filter(x => (x.sex === 'f') === (b.sex === 'f')), key: (b) => b.sex,
            fits: (a, x) => linkOf(a, 'parent').has(x.id) || (!linkOf(x, 'child').size && !otherEra(a, x, 90) && !(a.born && x.born && a.born <= x.born + 12)) },
        { id: 'teacherOf', from: [...PERSON_KINDS], to: [...PERSON_KINDS], ask: (a) => [`Koho z těchto osobností učil${she(a)} ${a.name}?`, `Kdo z těchto osobností byl žákem osobnosti ${a.name}?`],
            explain: (a, b) => `${b.name} byl${she(b)} ${b.sex === 'f' ? 'žačkou' : 'žákem'} osobnosti ${a.name}.`, pool: (b, graph) => kindOf(graph, b.kind),
            fits: (a, x) => linkOf(a, 'student').has(x.id) || !otherEra(a, x, 70) || (a.born && x.born && x.born < a.born) },
        { id: 'studentOf', from: [...PERSON_KINDS], to: [...PERSON_KINDS], ask: (a, b) => [`U koho studoval${she(a)} ${a.name}?`, `Kdo byl ${b.sex === 'f' ? 'učitelkou' : 'učitelem'} osobnosti ${a.name}?`],
            explain: (a, b) => `${b.name} byl${she(b)} ${b.sex === 'f' ? 'učitelkou' : 'učitelem'} osobnosti ${a.name}.`, pool: (b, graph) => kindOf(graph, b.kind).filter(x => (x.sex === 'f') === (b.sex === 'f')), key: (b) => b.sex,
            fits: (a, x) => linkOf(a, 'teacher').has(x.id) || !otherEra(a, x, 70) || (a.born && x.born && x.born > a.born) },
        { id: 'successor', from: ['ruler', 'statesman'], to: ['ruler', 'statesman'], ask: (a) => [`Komu předal${she(a)} ${a.name} ${a.kind === 'ruler' ? 'vládu' : 'úřad'}?`, `Kdo převzal ${a.kind === 'ruler' ? 'vládu' : 'úřad'} po osobnosti ${a.name}?`],
            explain: (a, b) => `Po osobnosti ${a.name} převzal${she(b)} ${a.kind === 'ruler' ? 'vládu' : 'úřad'} ${b.name}${yearNote(b.year)}.`, pool: (b, graph) => kindOf(graph, b.kind),
            fits: (a, x) => linkOf(a, 'successor').has(x.id) || linkOf(a, 'predecessor').has(x.id) || (!linkOf(x, 'predecessor').size && !otherEra(a, x, 60)) },
        { id: 'predecessor', from: ['ruler', 'statesman'], to: ['ruler', 'statesman'], ask: (a) => [`Po kom převzal${she(a)} ${a.name} ${a.kind === 'ruler' ? 'vládu' : 'úřad'}?`, `Kdo byl předchůdcem osobnosti ${a.name}?`],
            explain: (a, b) => `${a.name} převzal${she(a)} ${a.kind === 'ruler' ? 'vládu' : 'úřad'} po osobnosti ${b.name}.`, pool: (b, graph) => kindOf(graph, b.kind),
            fits: (a, x) => linkOf(a, 'predecessor').has(x.id) || linkOf(a, 'successor').has(x.id) || (!linkOf(x, 'successor').size && !otherEra(a, x, 60)) },
        // Díla a autoři
        { id: 'workAuthor', from: ['music', 'book', 'artwork', 'film', 'character'], to: PEOPLE_AND_BANDS, photo: (a) => a.kind === 'artwork', ask: (a) => workAsk(a),
            explain: (a, b) => workExplain(a, b), pool: (b, graph) => kindOf(graph, b.kind), fits: (a, x, graph) => x.id === a.author || (graph.titlesBy.get(norm(a.name)) || new Set()).has(x.id) },
        { id: 'authorWork', from: PEOPLE_AND_BANDS, to: ['music', 'book', 'artwork', 'film', 'character'], ask: (a, b) => authorAsk(a, b), explain: (a, b) => workExplain(b, a),
            pool: (b, graph) => kindOf(graph, b.kind).filter(x => x.author && sameGroup(b, x)), key: (b) => b.group || '',
            fits: (a, x, graph) => x.author === a.id || [...(graph.titlesBy.get(norm(x.name)) || [])].includes(a.id) },
        { id: 'filmActor', from: ['film'], to: ['actor'], photo: false, ask: (a, b) => [b.sex === 'f' ? `Která z těchto hereček hrála ve filmu ${a.name}?` : `Kdo z těchto herců hrál ve filmu ${a.name}?`],
            explain: (a, b) => `Ve filmu ${a.name}${yearNote(a.year)} hrál${she(b)} ${b.name}.`, pool: (b, graph) => kindOf(graph, 'actor').filter(x => (x.sex === 'f') === (b.sex === 'f')), key: (b) => b.sex,
            fits: (a, x) => has(a.cast, x.name) || has(x.films, a.name) },
        { id: 'actorFilm', from: ['actor'], to: ['film'], ask: (a) => [`Ve kterém z těchto filmů hrál${she(a)} ${a.name}?`, `Ve kterém z těchto filmů se objevil${she(a)} ${a.name}?`],
            explain: (a, b) => `${a.name} hrál${she(a)} ve filmu ${b.name}${yearNote(b.year)}.`, pool: (b, graph) => kindOf(graph, 'film').filter(x => !x.animated && x.cast.length),
            fits: (a, x) => has(x.cast, a.name) || has(a.films, x.name) },
        { id: 'characterBook', from: ['character'], to: ['book'], photo: false, ask: (a) => [`Ve kterém díle vystupuje postava ${a.name}?`, `Ve kterém díle se objevuje postava ${a.name}?`],
            explain: (a, b) => `Postava ${a.name} vystupuje v díle ${b.name}.`, pool: (b, graph) => kindOf(graph, 'book'), fits: (a, x) => x.author === a.author || reveals(x.name, a.name) },
        { id: 'bookCharacter', from: ['book'], to: ['character'], photo: false, ask: (a) => [`Která z těchto postav vystupuje v díle ${a.name}?`],
            explain: (a, b) => `Postava ${b.name} vystupuje v díle ${a.name}.`, pool: (b, graph) => kindOf(graph, 'character'), fits: (a, x) => x.book === a.id || x.author === a.author },
        { id: 'memberBand', from: ['musician'], to: ['band'], ask: (a) => [`Ve které kapele působil${she(a)} ${a.name}?`, `Ve které kapele hrál${she(a)} nebo zpíval${she(a)} ${a.name}?`],
            explain: (a, b) => `${a.name} působil${she(a)} v kapele ${b.name}.`, pool: (b, graph) => kindOf(graph, 'band'),
            fits: (a, x) => x.members.includes(a.name) || a.bands.includes(x.name) || reveals(x.name, a.name) },
        { id: 'bandMember', from: ['band'], to: ['musician'], photo: false, ask: (a) => [`Kdo z těchto hudebníků působil v kapele ${a.name}?`],
            explain: (a, b) => `${b.name} působil${she(b)} v kapele ${a.name}.`, pool: (b, graph) => kindOf(graph, 'musician').filter(x => x.bands.length), fits: (a, x) => a.members.includes(x.name) || x.bands.includes(a.name) },
        { id: 'artistMovement', from: ['artist'], to: ['movement'], ask: (a) => [`Ke kterému uměleckému směru patřil${she(a)} ${a.name}?`, `Ke kterému směru se řadí ${personRole(a)} ${a.name}?`],
            explain: (a, b) => `${a.name} patřil${she(a)} ke směru ${low(b.name)}.`, pool: (b, graph) => kindOf(graph, 'movement'), fits: (a, x) => (a.movementIds || []).includes(x.id) },
        { id: 'movementArtist', from: ['movement'], to: ['artist'], ask: (a) => [`Kdo z těchto výtvarníků patřil ke směru ${low(a.name)}?`, `Kdo z těchto umělců je představitelem směru ${low(a.name)}?`],
            explain: (a, b) => `${b.name} patřil${she(b)} ke směru ${low(a.name)}.`, pool: (b, graph) => kindOf(graph, 'artist').filter(x => (x.movementIds || []).length), fits: (a, x) => (x.movementIds || []).includes(a.id) },
        // Sport
        { id: 'clubCity', from: ['club'], to: ['city'], photo: false, ask: (a) => [`Ve kterém městě sídlí klub ${a.name}?`, `Odkud je klub ${a.name}?`],
            explain: (a, b) => `Klub ${a.name} sídlí ve městě ${b.name}${yearNote(a.year)}.`, pool: (b, graph) => kindOf(graph, 'city'), fits: (a, x) => x.id === a.city },
        { id: 'cityClub', from: ['city'], to: ['club'], ask: (a) => [`Který z těchto klubů sídlí ve městě ${a.name}?`, `Který z těchto klubů je doma ve městě ${a.name}?`],
            explain: (a, b) => `Klub ${b.name} sídlí ve městě ${a.name}.`, pool: (b, graph) => kindOf(graph, 'club'), fits: (a, x) => x.city === a.id || revealsCity(x.name, a.name) },
        { id: 'clubCountry', from: ['club'], to: ['country'], photo: false, ask: (a) => [`Ve kterém státě sídlí klub ${a.name}?`],
            explain: (a, b) => `Klub ${a.name} sídlí ${inCountry(b.name)}.`, pool: (b, graph) => kindOf(graph, 'country'), fits: (a, x) => x.id === a.country },
        { id: 'countryClub', from: ['country'], to: ['club'], ask: (a) => [`Který z těchto klubů sídlí ${inCountry(a.name)}?`],
            explain: (a, b) => `Klub ${b.name} sídlí ${inCountry(a.name)}.`, pool: (b, graph) => kindOf(graph, 'club'), fits: (a, x) => x.country === a.id || revealsCountry(x.name, a.name) },
        { id: 'clubStadium', from: ['club'], to: ['stadium'], ask: (a) => [`Na kterém stadionu hraje domácí zápasy klub ${a.name}?`, `Který stadion je domovem klubu ${a.name}?`],
            explain: (a, b) => `Klub ${a.name} hraje doma na stadionu ${b.name}${yearNote(b.year)}.`, pool: (b, graph) => kindOf(graph, 'stadium'),
            fits: (a, x) => (x.tenantIds || []).includes(a.id) || norm(a.arena) === norm(x.name) },
        { id: 'stadiumClub', from: ['stadium'], to: ['club'], photo: false, ask: (a) => [`Který z těchto klubů hraje doma na stadionu ${a.name}?`, `Pro který z těchto klubů je stadion ${a.name} domácím hřištěm?`],
            explain: (a, b) => `Klub ${b.name} hraje doma na stadionu ${a.name}.`, pool: (b, graph) => kindOf(graph, 'club'), key: (b) => b.sport,
            fits: (a, x) => (a.tenantIds || []).includes(x.id) || norm(x.arena) === norm(a.name) },
        { id: 'athleteClub', from: ['athlete'], to: ['club'], photo: false, ask: (a) => [`Za který z těchto klubů hrál${she(a)} ${a.name}?`, `V dresu kterého klubu hrál${she(a)} ${personRole(a)} ${a.name}?`],
            explain: (a, b) => `${a.name} hrál${she(a)} za klub ${b.name}.`, pool: (b, graph) => kindOf(graph, 'club'), key: (b) => b.sport, fits: (a, x) => a.clubs.includes(x.name) },
        { id: 'clubAthlete', from: ['club'], to: ['athlete'], ask: (a) => [`Kdo z těchto sportovců hrál za klub ${a.name}?`, `Kdo z těchto hráčů oblékal dres klubu ${a.name}?`],
            explain: (a, b) => `${b.name} hrál${she(b)} za klub ${a.name}.`, pool: (b, graph) => kindOf(graph, 'athlete').filter(x => x.clubs.length && x.sport === b.sport), key: (b) => b.sport,
            fits: (a, x) => x.clubs.includes(a.name) },
        { id: 'athleteGold', from: ['athlete'], to: ['games'], photo: false, ask: (a) => [`Na kterých olympijských hrách získal${she(a)} ${a.name} zlatou medaili?`, `Kde vybojoval${she(a)} ${a.name} olympijské zlato?`],
            explain: (a, b) => `${a.name} vybojoval${she(a)} olympijské zlato ${gamesLocative(b.name) || `na hrách ${b.name}`}.`, pool: (b, graph) => kindOf(graph, 'games'),
            fits: (a, x) => a.og.includes(x.q) || a.goldAt.includes(x.q) },
        { id: 'goldAthlete', from: ['games'], to: ['athlete'], photo: false, ask: (a) => (gamesLocative(a.name) ? [`Kdo z těchto sportovců získal zlatou medaili ${gamesLocative(a.name)}?`] : []),
            explain: (a, b) => `${b.name} vybojoval${she(b)} zlato ${gamesLocative(a.name)}.`, pool: (b, graph) => kindOf(graph, 'athlete').filter(x => x.goldAt.length), fits: (a, x) => x.og.includes(a.q) || x.goldAt.includes(a.q) },
        { id: 'gamesCity', from: ['games'], to: ['city'], photo: false, ask: (a) => [`Které město hostilo ${a.name}?`, `Ve kterém městě se konaly ${a.name}?`],
            explain: (a, b) => `${a.name} hostilo město ${b.name}.`, pool: (b, graph) => kindOf(graph, 'city').filter(x => x.pop >= 300000), fits: (a, x) => x.id === a.city },
        { id: 'cityGames', from: ['city'], to: ['games'], photo: false, ask: (a) => [`Které z těchto olympijských her se konaly ve městě ${a.name}?`],
            explain: (a, b) => `${b.name} se konaly ve městě ${a.name}.`, pool: (b, graph) => kindOf(graph, 'games'), fits: (a, x) => x.city === a.id },
        { id: 'gamesCountry', from: ['games'], to: ['country'], photo: false, ask: (a) => [`Ve kterém státě se konaly ${a.name}?`],
            explain: (a, b) => `${a.name} se konaly ${inCountry(b.name)}.`, pool: (b, graph) => kindOf(graph, 'country'), fits: (a, x) => x.id === a.country },
        { id: 'countryGames', from: ['country'], to: ['games'], ask: (a) => [`Které z těchto olympijských her se konaly ${inCountry(a.name)}?`],
            explain: (a, b) => `${b.name} se konaly ${inCountry(a.name)}.`, pool: (b, graph) => kindOf(graph, 'games'), fits: (a, x) => x.country === a.id },
        // Historie
        { id: 'rulerRealm', from: ['ruler'], to: ['realm'], ask: (a) => [`V čele kterého státu stál${she(a)} ${a.name}?`, `Kterému státu vládl${she(a)} ${personRole(a)} ${a.name}?`],
            explain: (a, b) => `${a.name} stál${she(a)} v čele státu ${b.name}.`, pool: (b, graph) => kindOf(graph, 'realm'), fits: (a, x) => x.id === a.realm },
        { id: 'realmRuler', from: ['realm'], to: ['ruler'], ask: (a) => [`Kdo z těchto panovníků stál v čele státu ${a.name}?`, `Kdo z těchto panovníků vládl ve státě ${a.name}?`],
            explain: (a, b) => `${b.name} stál${she(b)} v čele státu ${a.name}.`, pool: (b, graph) => kindOf(graph, 'ruler').filter(x => x.realm), fits: (a, x) => x.realm === a.id },
        { id: 'realmCapital', from: ['realm'], to: ['city'], ask: (a) => [`Které město bylo hlavním městem státu ${a.name}?`, `Kde měl stát ${a.name} hlavní město?`],
            explain: (a, b) => `Hlavním městem státu ${a.name} bylo město ${b.name}.`, pool: (b, graph) => kindOf(graph, 'city'), fits: (a, x) => x.id === a.capitalCity },
        { id: 'capitalRealm', from: ['city'], to: ['realm'], ask: (a) => [`Který z těchto historických států měl hlavní město ${a.name}?`],
            explain: (a, b) => `Hlavním městem státu ${b.name} bylo město ${a.name}.`, pool: (b, graph) => kindOf(graph, 'realm').filter(x => x.capitalCity), fits: (a, x) => x.capitalCity === a.id },
        // Věda
        { id: 'elementDiscoverer', from: ['element'], to: [...PERSON_KINDS], ask: (a) => [`Kdo objevil prvek ${low(a.name)}?`, `Komu se připisuje objev prvku ${low(a.name)}?`],
            explain: (a, b) => `Prvek ${low(a.name)} objevil${she(b)} ${b.name}${yearNote(a.year)}.`, pool: (b, graph) => kindOf(graph, b.kind), fits: (a, x) => norm(x.name) === norm(a.discName) },
        { id: 'discovererElement', from: [...PERSON_KINDS], to: ['element'], ask: (a) => [`Který z těchto prvků objevil${she(a)} ${a.name}?`, `Objev kterého z těchto prvků se připisuje osobnosti ${a.name}?`],
            explain: (a, b) => `Prvek ${low(b.name)} objevil${she(a)} ${a.name}${yearNote(b.year)}.`, pool: (b, graph) => kindOf(graph, 'element').filter(x => x.discoverer), fits: (a, x) => x.discoverer === a.id || norm(x.discName) === norm(a.name) },
        { id: 'elementNamesake', from: ['element'], to: ['myth', 'planet', 'moon', 'body', ...PERSON_KINDS],
            ask: (a, b) => [b.kind === 'myth' ? `Po které postavě z mytologie je pojmenovaný prvek ${low(a.name)}?` : PERSON_KINDS.has(b.kind) ? `Po kom je pojmenovaný prvek ${low(a.name)}?` : `Po kterém vesmírném tělese je pojmenovaný prvek ${low(a.name)}?`],
            explain: (a, b) => `Prvek ${low(a.name)} nese jméno ${b.kind === 'myth' ? 'postavy' : PERSON_KINDS.has(b.kind) ? 'osobnosti' : 'tělesa'} ${b.name}.`, pool: (b, graph) => kindOf(graph, b.kind), fits: (a, x) => x.id === a.namesake },
        { id: 'namesakeElement', from: ['myth', 'planet', 'moon', 'body', ...PERSON_KINDS], to: ['element'],
            ask: (a) => [`Který z těchto prvků nese jméno ${a.kind === 'myth' ? 'postavy' : PERSON_KINDS.has(a.kind) ? 'osobnosti' : 'tělesa'} ${a.name}?`],
            explain: (a, b) => `Prvek ${low(b.name)} nese jméno ${a.kind === 'myth' ? 'postavy' : PERSON_KINDS.has(a.kind) ? 'osobnosti' : 'tělesa'} ${a.name}.`, pool: (b, graph) => kindOf(graph, 'element').filter(x => x.namesake), fits: (a, x) => x.namesake === a.id },
        { id: 'moonPlanet', from: ['moon'], to: ['planet'], ask: (a) => [`Kolem kterého tělesa obíhá měsíc ${a.name}?`, `Kterou planetu obíhá měsíc ${a.name}?`],
            explain: (a, b) => `Měsíc ${a.name} obíhá kolem tělesa ${b.name}.`, pool: (b, graph) => kindOf(graph, 'planet'), fits: (a, x) => x.id === a.parent },
        { id: 'planetMoon', from: ['planet'], to: ['moon'], ask: (a) => [`Který z těchto měsíců obíhá kolem tělesa ${a.name}?`, `Který z těchto měsíců patří k planetě ${a.name}?`],
            explain: (a, b) => `Měsíc ${b.name} obíhá kolem tělesa ${a.name}.`, pool: (b, graph) => kindOf(graph, 'moon').filter(x => x.parent), fits: (a, x) => x.parent === a.id },
        { id: 'bodyDiscoverer', from: ['planet', 'moon', 'body'], to: [...PERSON_KINDS], ask: (a) => [`Kdo objevil ${a.acc} ${a.name}?`, `Komu se připisuje objev tělesa ${a.name}?`],
            explain: (a, b) => `${cap(a.acc)} ${a.name} objevil${she(b)} ${b.name}${yearNote(a.year)}.`, pool: (b, graph) => kindOf(graph, b.kind), fits: (a, x) => norm(x.name) === norm(a.discName) },
        { id: 'discovererBody', from: [...PERSON_KINDS], to: ['planet', 'moon', 'body'], ask: (a) => [`Které z těchto vesmírných těles objevil${she(a)} ${a.name}?`],
            explain: (a, b) => `${cap(b.acc)} ${b.name} objevil${she(a)} ${a.name}${yearNote(b.year)}.`, pool: (b, graph) => ['planet', 'moon', 'body'].flatMap(kind => kindOf(graph, kind)).filter(x => x.discoverer),
            fits: (a, x) => x.discoverer === a.id || norm(x.discName) === norm(a.name) },
        { id: 'inventionInventor', from: ['invention'], to: [...PERSON_KINDS], ask: (a) => [`Kdo vynalezl ${low(a.name)}?`, `Komu se připisuje vynález: ${low(a.name)}?`],
            explain: (a, b) => `${cap(low(a.name))} vynalezl${she(b)} ${b.name}${yearNote(a.year)}.`, pool: (b, graph) => kindOf(graph, b.kind), fits: (a, x) => norm(x.name) === norm(a.byName) },
        { id: 'inventorInvention', from: [...PERSON_KINDS], to: ['invention'], ask: (a) => [`Co z tohoto vynalezl${she(a)} ${a.name}?`, `Který z těchto vynálezů je dílem osobnosti ${a.name}?`],
            explain: (a, b) => `${cap(low(b.name))} vynalezl${she(a)} ${a.name}${yearNote(b.year)}.`, pool: (b, graph) => kindOf(graph, 'invention').filter(x => x.inventor), fits: (a, x) => x.inventor === a.id },
        { id: 'artDepicts', from: ['artwork'], to: ['myth', ...PERSON_KINDS], photo: false,
            ask: (a, b) => (a.alsoOnly ? [`Kdo z nich je zobrazen na díle ${a.name}?`, `Kterou z těchto ${b.kind === 'myth' ? 'postav' : 'osobností'} najdeš na díle ${a.name}?`]
                : [b.kind === 'myth' ? `Kterou postavu z mytologie zobrazuje ${artNominative(a)} ${a.name}?` : `Koho zobrazuje ${artNominative(a)} ${a.name}?`, `Kdo je hlavní postavou díla ${a.name}?`]),
            explain: (a, b) => (a.alsoOnly ? `Na díle ${a.name} je mimo jiné zobrazen${she(b)} ${b.name}.` : `${cap(artNominative(a))} ${a.name} zobrazuje ${b.kind === 'myth' ? 'postavu' : 'osobnost'} ${b.name}.`), pool: (b, graph) => kindOf(graph, b.kind),
            fits: (a, x) => (a.depicts || []).includes(x.id) },
        { id: 'depictedIn', from: ['myth', ...PERSON_KINDS], to: ['artwork'], photo: false,
            ask: (a) => [`Které z těchto děl zobrazuje ${a.kind === 'myth' ? 'postavu' : 'osobnost'} ${a.name}?`, `Na kterém z těchto děl je zobrazen${she(a)} ${a.name}?`],
            explain: (a, b) => (b.alsoOnly ? `Na díle ${b.name} je mimo jiné zobrazen${she(a)} ${a.name}.` : `${cap(artNominative(b))} ${b.name} zobrazuje ${a.kind === 'myth' ? 'postavu' : 'osobnost'} ${a.name}.`), pool: (b, graph) => kindOf(graph, 'artwork').filter(x => (x.depicts || []).length),
            fits: (a, x) => (x.depicts || []).includes(a.id) },
        // Mytologie
        { id: 'mythFather', from: ['myth'], to: ['myth'], ask: (a) => [`Koho má ${a.name} za otce?`, `Kdo je otcem postavy ${a.name}?`],
            explain: (a, b) => `${a.name}: otcem je ${b.name}.`, pool: (b, graph) => kindOf(graph, 'myth').filter(x => x.sex !== 'f'), key: (b) => b.myth, fits: (a, x) => x.id === a.fatherId || norm(x.name) === norm(a.father) },
        { id: 'mythMother', from: ['myth'], to: ['myth'], ask: (a) => [`Koho má ${a.name} za matku?`, `Kdo je matkou postavy ${a.name}?`],
            explain: (a, b) => `${a.name}: matkou je ${b.name}.`, pool: (b, graph) => kindOf(graph, 'myth').filter(x => x.sex === 'f'), key: (b) => b.myth, fits: (a, x) => x.id === a.motherId || norm(x.name) === norm(a.mother) },
        { id: 'mythParentOf', from: ['myth'], to: ['myth'], ask: (a) => [`${a.name} je ${a.sex === 'f' ? 'matkou' : 'otcem'} které z těchto postav?`, `Které z těchto postav je ${a.name} ${a.sex === 'f' ? 'matkou' : 'otcem'}?`],
            explain: (a, b) => `${b.name}: ${a.sex === 'f' ? 'matkou' : 'otcem'} je ${a.name}.`, pool: (b, graph) => kindOf(graph, 'myth').filter(x => x.fatherId || x.motherId), key: (b) => b.myth,
            fits: (a, x) => x.fatherId === a.id || x.motherId === a.id || norm(x.father) === norm(a.name) || norm(x.mother) === norm(a.name) },
        { id: 'mythSpouse', from: ['myth'], to: ['myth'], ask: (a, b) => [`Koho má ${a.name} za ${b.sex === 'f' ? 'manželku' : 'manžela'}?`, `Kdo je ${b.sex === 'f' ? 'manželkou' : 'manželem'} postavy ${a.name}?`],
            explain: (a, b) => `${a.name} a ${b.name} jsou manželé.`, pool: (b, graph) => kindOf(graph, 'myth').filter(x => (x.sex === 'f') === (b.sex === 'f') && x.spouseIds.length), key: (b) => `${b.myth}|${b.sex}`,
            fits: (a, x) => a.spouseIds.includes(x.id) || x.spouseIds.includes(a.id) || a.spouses.includes(x.name) },
        // Geologie, plemena, endemity
        { id: 'gemMineral', from: ['gem'], to: ['mineral'], ask: (a) => [`Odrůdou kterého nerostu je ${low(a.name)}?`, `Ke kterému nerostu patří drahokam ${low(a.name)}?`],
            explain: (a, b) => `${cap(low(a.name))} je odrůdou nerostu ${low(b.name)}.`, pool: (b, graph) => kindOf(graph, 'mineral'), fits: (a, x) => x.id === a.mineral || norm(x.name) === norm(a.parentName) },
        { id: 'mineralGem', from: ['mineral'], to: ['gem'], ask: (a) => [`Který z těchto drahokamů je odrůdou nerostu ${low(a.name)}?`],
            explain: (a, b) => `${cap(low(b.name))} je odrůdou nerostu ${low(a.name)}.`, pool: (b, graph) => kindOf(graph, 'gem').filter(x => x.mineral), fits: (a, x) => x.mineral === a.id },
        { id: 'periodEra', from: ['period'], to: ['period'], ask: (a) => [`Do kterého geologického období patří ${low(a.name)}?`],
            explain: (a, b) => `${cap(low(a.name))} je součástí období ${low(b.name)}.`, pool: (b, graph) => kindOf(graph, 'period').filter(x => !x.parent || x.parent !== b.id), fits: (a, x) => x.id === a.parent || x.parent === a.id },
        { id: 'eraPeriod', from: ['period'], to: ['period'], ask: (a) => [`Které z těchto období je součástí období ${low(a.name)}?`],
            explain: (a, b) => `${cap(low(b.name))} je součástí období ${low(a.name)}.`, pool: (b, graph) => kindOf(graph, 'period').filter(x => x.parent), fits: (a, x) => x.parent === a.id || a.parent === x.id },
        { id: 'breedCountry', from: ['breed'], to: ['country'], ask: (a) => [`Ze které země pochází plemeno ${a.name}?`, `Odkud pochází ${a.typeWord} ${a.name}?`],
            explain: (a, b) => `${cap(a.typeWord)} ${a.name} pochází ${fromWord(b)}.`, pool: (b, graph) => kindOf(graph, 'country'), fits: (a, x) => x.id === a.country },
        { id: 'countryBreed', from: ['country'], to: ['breed'], ask: (a) => [`Které z těchto plemen pochází ${fromCountry(a.name)}?`],
            explain: (a, b) => `${cap(b.typeWord)} ${b.name} pochází ${fromWord(a)}.`, pool: (b, graph) => kindOf(graph, 'breed'), key: (b) => b.group, fits: (a, x) => x.country === a.id || revealsCountry(x.name, a.name) },
        { id: 'speciesEndemic', from: ['species'], to: ['country'], ask: (a) => [`Ve kterém státě žije ${low(a.name)} ve volné přírodě a nikde jinde?`],
            explain: (a, b) => `${a.name} žije ve volné přírodě jen ${inCountry(b.name)}.`, pool: (b, graph) => kindOf(graph, 'country'), fits: (a, x) => x.id === a.endemic },
        { id: 'endemicSpecies', from: ['country'], to: ['species'], ask: (a) => [`Který z těchto druhů žije ve volné přírodě jen ${inCountry(a.name)}?`],
            explain: (a, b) => `${b.name} žije ve volné přírodě jen ${inCountry(a.name)}.`, pool: (b, graph) => kindOf(graph, 'species'), fits: (a, x) => x.endemic === a.id },
        // Technika a Jídlo (od TOPICS_FROM; since: jejich „chuť“ v hledání nebere číslo z náhody dne, ať starší dny vyjdou stejně)
        { id: 'companyCountry', since: TOPICS_FROM, from: ['company'], to: ['country'], ask: (a) => [`Ze které země pochází ${a.typeWord} ${a.name}?`, `Ve které zemi vznikla ${a.typeWord} ${a.name}?`],
            explain: (a, b) => `${cap(a.typeWord)} ${a.name} pochází ${fromWord(b)}${yearNote(a.year)}.`, pool: (b, graph) => kindOf(graph, 'country'), fits: (a, x) => x.id === a.country || (a.nations || []).includes(x.name) },
        { id: 'countryCompany', since: TOPICS_FROM, from: ['country'], to: ['company'], ask: (a, b) => [`Která z těchto ${b.group === 'auta' ? 'automobilek' : 'firem'} pochází ${fromCountry(a.name)}?`],
            explain: (a, b) => `${cap(b.typeWord)} ${b.name} pochází ${fromWord(a)}.`, pool: (b, graph) => kindOf(graph, 'company').filter(x => x.country), key: (b) => b.group,
            fits: (a, x) => x.country === a.id || (x.nations || []).includes(a.name) || revealsCountry(x.name, a.name) },
        // (zaniklá firma – Laurin & Klement – v minulém čase)
        { id: 'companyCity', since: TOPICS_FROM, from: ['company'], to: ['city'],
            ask: (a) => (a.gone ? [`Ve kterém městě sídlila ${a.typeWord} ${a.name}?`, `Kde měla ${a.typeWord} ${a.name} své sídlo?`] : [`Ve kterém městě sídlí ${a.typeWord} ${a.name}?`, `Kde má ${a.typeWord} ${a.name} své sídlo?`]),
            explain: (a, b) => `${cap(a.typeWord)} ${a.name} ${a.gone ? 'sídlila' : 'sídlí'} ve městě ${b.name}.`, pool: (b, graph) => kindOf(graph, 'city'), fits: (a, x) => x.id === a.city || norm(x.name) === norm(a.hqName) },
        { id: 'cityCompany', since: TOPICS_FROM, from: ['city'], to: ['company'], ask: (a, b) => [`Která z těchto ${b.group === 'auta' ? 'automobilek' : 'firem'} ${b.gone ? 'sídlila' : 'sídlí'} ve městě ${a.name}?`],
            explain: (a, b) => `${cap(b.typeWord)} ${b.name} ${b.gone ? 'sídlila' : 'sídlí'} ve městě ${a.name}.`, pool: (b, graph) => kindOf(graph, 'company'), key: (b) => b.group,
            // Firma bez známého sídla smí být nesprávnou možností jen z jiného státu
            fits: (a, x) => x.city === a.id || norm(x.hqName) === norm(a.name) || (!x.city && x.country === a.country) || revealsCity(x.name, a.name) },
        { id: 'companyFounder', since: TOPICS_FROM, from: ['company'], to: [...PERSON_KINDS], ask: (a) => [`Kdo stál u zrodu ${a.typeWord === 'automobilka' ? 'automobilky' : 'firmy'} ${a.name}?`, `Kdo z nich stál u vzniku ${a.typeWord === 'automobilka' ? 'automobilky' : 'firmy'} ${a.name}?`],
            explain: (a, b) => `${b.name} stál${she(b)} u zrodu ${a.typeWord === 'automobilka' ? 'automobilky' : 'firmy'} ${a.name}${yearNote(a.year)}.`, pool: (b, graph) => kindOf(graph, b.kind),
            fits: (a, x) => (a.founderIds || []).includes(x.id) || a.founderNames.some(name => norm(name) === norm(x.name)) || reveals(a.name, surname(x.name)) },
        { id: 'founderCompany', since: TOPICS_FROM, from: [...PERSON_KINDS], to: ['company'], ask: (a) => [`U zrodu které z těchto firem stál${she(a)} ${a.name}?`],
            explain: (a, b) => `${a.name} stál${she(a)} u zrodu ${b.typeWord === 'automobilka' ? 'automobilky' : 'firmy'} ${b.name}${yearNote(b.year)}.`, pool: (b, graph) => kindOf(graph, 'company').filter(x => (x.founderIds || []).length),
            fits: (a, x) => (x.founderIds || []).includes(a.id) || x.founderNames.some(name => norm(name) === norm(a.name)) || reveals(x.name, surname(a.name)) },
        // Fotka výrobku často ukáže logo výrobce (photo: false)
        { id: 'productMaker', since: TOPICS_FROM, from: ['product'], to: ['company'], photo: false, ask: (a) => [`Od které firmy je ${productSubject(a)}?`, `Pod kterou firmu patří ${productSubject(a)}?`],
            explain: (a, b) => `${cap(productSubject(a))} je od firmy ${b.name}${yearNote(a.year)}.`, pool: (b, graph) => kindOf(graph, 'company'),
            fits: (a, x) => x.id === a.maker || norm(x.name) === norm(a.makerName) || reveals(a.name, x.name) },
        { id: 'makerProduct', since: TOPICS_FROM, from: ['company'], to: ['product'], ask: (a) => [`Který z těchto výrobků je od firmy ${a.name}?`],
            explain: (a, b) => `${cap(productSubject(b))} je od firmy ${a.name}.`, pool: (b, graph) => kindOf(graph, 'product'), key: (b) => b.group,
            fits: (a, x) => x.maker === a.id || norm(x.makerName) === norm(a.name) || reveals(x.name, a.name) },
        { id: 'facilityCountry', since: TOPICS_FROM, from: ['facility'], to: ['country'], ask: (a) => [`Ve kterém státě je ${productSubject(a)}?`, `Ve které zemi stojí ${productSubject(a)}?`],
            explain: (a, b) => `${cap(productSubject(a))} je ${inCountry(b.name)}.`, pool: (b, graph) => kindOf(graph, 'country'), fits: (a, x) => x.id === a.country },
        { id: 'countryFacility', since: TOPICS_FROM, from: ['country'], to: ['facility'], ask: (a, b) => [`Které z těchto ${FACILITY_MANY[b.group]} je ${inCountry(a.name)}?`],
            explain: (a, b) => `${cap(productSubject(b))} je ${inCountry(a.name)}.`, pool: (b, graph) => kindOf(graph, 'facility').filter(x => x.country), key: (b) => b.group,
            fits: (a, x) => x.country === a.id || revealsCountry(x.name, a.name) },
        { id: 'foodCountry', since: TOPICS_FROM, from: ['food'], to: ['country'], ask: (a) => [`Ze které země pochází ${a.typeWord} ${a.name}?`, `Odkud pochází ${a.typeWord} ${a.name}?`],
            explain: (a, b) => `${cap(a.typeWord)} ${a.name} pochází ${fromWord(b)}.`, pool: (b, graph) => kindOf(graph, 'country'), fits: (a, x) => x.id === a.country || (a.nations || []).includes(x.name) },
        { id: 'countryFood', since: TOPICS_FROM, from: ['country'], to: ['food'], ask: (a, b) => [`${FOOD_GROUPS[b.group][1]} pochází ${fromCountry(a.name)}?`],
            explain: (a, b) => `${cap(b.typeWord)} ${b.name} pochází ${fromWord(a)}.`, pool: (b, graph) => kindOf(graph, 'food'), key: (b) => b.group,
            fits: (a, x) => x.country === a.id || (x.nations || []).includes(a.name) || revealsCountry(x.name, a.name) },
        ...pestrostApi.relations,
        ...doplneniApi.relations
    ];
    // Od VARIETY_FROM (a v cvičné řetězovce) nesmí být nesprávnou možností kategorie, která se se správnou překrývá (sloh, směr, období,
    // pohoří, nerost, historický stát; chain-pestrost.js OVERLAP_FITS); graf starších dnů má fits beze změny
    for (const rel of RELATIONS) {
        const over = pestrostApi.OVERLAP_FITS[rel.id];
        if (!over) continue;
        const base = rel.fits;
        rel.fits = (a, x, graph) => base(a, x, graph) || Boolean(graph && graph.variety && over(a, x, graph));
    }
    const RELATION_BY_ID = new Map(RELATIONS.map(rel => [rel.id, rel]));
    const RELATIONS_FROM = new Map();
    for (const rel of RELATIONS) for (const kind of rel.from) { if (!RELATIONS_FROM.has(kind)) RELATIONS_FROM.set(kind, []); RELATIONS_FROM.get(kind).push(rel); }
    // Obor otázky: obor odpovědi, u zeměpisné odpovědi (stát, město, region) obor toho, na co se ptá
    // (uzel může mít vlastní obor: Nobelova cena za literaturu patří k literatuře)
    const domainOf = (a, b) => (GEO_KINDS.has(b.kind) ? a.domain || KIND_DOMAIN[a.kind] : b.domain || KIND_DOMAIN[b.kind]) || 'zemepis';
    const FAMILY = Object.fromEntries(RELATIONS.map(rel => [rel.id, KIND_DOMAIN[rel.to.find(kind => !GEO_KINDS.has(kind))] || KIND_DOMAIN[rel.from[0]] || 'zemepis']));

    // --- Možnosti ---
    // Podobnost nesprávné možnosti správné odpovědi (stejný kontinent a stát, podobná známost, období, skupina, mytologie, sport)
    const similarity = (b, x) => {
        let score = 0;
        if (b.continent && x.continent) score += b.continent === x.continent ? 2 : -1;
        if (b.country && x.country === b.country) score += 2;
        if (b.kind === 'city' && b.capital === x.capital) score += 1;
        if (b.group && b.group === x.group) score += 2;
        if (b.typeWord && b.typeWord === x.typeWord) score += b.kind === 'landmark' ? 2.5 : 1;
        if (b.year && x.year) score += Math.abs(b.year - x.year) < 40 ? 1.5 : Math.abs(b.year - x.year) < 120 ? 0.5 : -0.5;
        if (b.kind === 'games') score += b.winter === x.winter ? 3 : -3;
        if (b.myth) score += b.myth === x.myth ? 3 : -2;
        if (b.sport) score += b.sport === x.sport ? 3 : -3;
        if (PERSON_KINDS.has(b.kind)) score += b.sex === x.sex ? 1 : -1;
        score -= Math.abs((b.fame || 0) - (x.fame || 0)) * 3;
        return score;
    };
    // Kandidáti na nesprávné možnosti (stejný druh, ne málo známé, ne stejně pojmenované); seznam se pro vazbu a druh pamatuje
    const poolOf = (graph, rel, b) => {
        const key = `${rel.id}|${b.kind}|${b.group || ''}|${rel.key ? rel.key(b) : ''}`;
        if (!graph.pools.has(key)) graph.pools.set(key, rel.pool(b, graph).filter(x => x.kind === b.kind && x.fame <= 0.85 && !x.shared));
        return graph.pools.get(key);
    };
    // Dvě jména téže věci nebo jedno součástí druhého (Louvre – Palais du Louvre, Puskás Aréna – Stadion Ference Puskáse): taková možnost
    // by byla sporná nebo by se dala poznat podle podoby
    const nearDuplicate = (x, y, person) => norm(x.name) === norm(y.name) || core.isNamePart(x.name, y.name) || core.sameNameStem(x.name, y.name, { person });
    // Tři nesprávné možnosti: stejný druh, vazbu nesplňují, různá a nepodobná jména (i od uzlů řetězu); z nejpodobnějších náhodně.
    // Vazba (pomalejší kontrola) se ověřuje až u kandidátů v pořadí podobnosti, dokud nejsou tři.
    // Nejdřív se projde jen 16 nejpodobnějších (bez řazení celého seznamu), celý seznam se seřadí, jen když mezi nimi nejsou tři vhodné.
    const TOP = 16;
    const pickDistractors = (graph, rel, a, b, rng, avoid = new Set(), count = 3) => {
        const avoided = [...avoid].map(id => graph.nodes.get(id)).filter(Boolean);
        const names = new Set([norm(b.name), ...avoided.map(node => norm(node.name))]);
        const avoidQ = new Set(avoided.map(node => node.q).filter(Boolean));
        const person = PERSON_KINDS.has(b.kind);
        const pool = poolOf(graph, rel, b);
        const scores = new Float64Array(pool.length);
        const top = [];
        for (let i = 0; i < pool.length; i++) {
            const x = pool[i];
            if (x === b || x === a || avoid.has(x.id) || (x.q && (x.q === b.q || x.q === a.q || avoidQ.has(x.q)))) { scores[i] = -Infinity; continue; }
            const score = similarity(b, x) + rng() * 1.5;
            scores[i] = score;
            if (top.length < TOP || score > scores[top[top.length - 1]]) {
                let at = top.length < TOP ? top.length : TOP - 1;
                while (at > 0 && scores[top[at - 1]] < score) { if (at < TOP) top[at] = top[at - 1]; at -= 1; }
                top[at] = i;
                if (top.length > TOP) top.length = TOP;
            }
        }
        const chosen = [];
        const tried = new Set();
        const consider = (i) => {
            const x = pool[i];
            tried.add(i);
            const key = norm(x.name);
            if (names.has(key) || linked(graph, rel.id, a, x) || rel.fits(a, x, graph)) return;
            if ([b, ...chosen].some(other => nearDuplicate(x, other, person))) return;
            names.add(key);
            chosen.push(x);
        };
        for (const i of top) { consider(i); if (chosen.length >= count) return chosen; }
        const rest = [];
        for (let i = 0; i < pool.length; i++) if (!tried.has(i) && scores[i] > -Infinity) rest.push(i);
        rest.sort((p, q) => scores[q] - scores[p]);
        for (const i of rest) { consider(i); if (chosen.length >= count) return chosen; }
        return null;
    };
    const brief = (node) => ({ id: node.id, name: node.name, kind: node.kind, topic: node.topic, ...(node.q ? { q: node.q } : {}) });
    // Text otázky a vysvětlení: bez dvojité tečky za zkratkou („po osobnosti Mikuláš I.“) a dvojitých mezer
    const tidy = (text) => String(text || '').replace(/\.\.$/, '.').replace(/\s{2,}/g, ' ').trim();
    const photoAllowed = (rel, a, b) => (typeof rel.photo === 'function' ? Boolean(rel.photo(a, b)) : rel.photo !== false);
    // Otázka článku: { rel, tpl (znění), domain, from, to, text, options: [{ id, name }], answer (index správné), explain, photo (false = bez fotky předchozí odpovědi) }
    const buildQuestion = (graph, relId, a, b, rng, avoid) => {
        const rel = RELATION_BY_ID.get(relId);
        const texts = (rel.ask(a, b, graph) || []).filter(Boolean);
        if (!texts.length) return null;
        const tpl = Math.floor(rng() * texts.length);
        const wrong = pickDistractors(graph, rel, a, b, rng, avoid);
        if (!wrong) return null;
        const options = shuffle([b, ...wrong], rng);
        const question = { rel: relId, tpl, domain: domainOf(a, b), from: brief(a), to: brief(b), text: tidy(texts[tpl]), options: options.map(option => ({ id: option.id, name: option.name })), answer: options.indexOf(b),
            explain: rel.explain ? tidy(rel.explain(a, b, graph)) : '' };
        if (!photoAllowed(rel, a, b)) question.photo = false;
        // Otázka na místo, kde předchozí odpověď je: úvod článku o ní (a fotka popisku) prozradí i její další obaly („mrakodrap v Londýně“
        // u otázky na stát) – jejich jména se v úvodu zakryjí také
        const where = containersOf(graph, a);
        if (where.includes(b.id)) question.mask = where.map(id => graph.nodes.get(id)).filter(Boolean).map(node => node.name);
        return question;
    };
    // Záchrana: jiná otázka na stejný článek. Když to jde, se stejnou odpovědí z jiného uzlu mimo řetěz (same: true); nesprávné možnosti
    // původní otázky v ní zůstanou, kde to jde (ať se odpověď nedá poznat podle toho, že je jako jediná v obou otázkách), a k nim tři
    // náhradní. Jinak otázka na předchozí uzel jinou vazbou (same: false, pevné možnosti): po správné odpovědi se ukáže, kam článek vedl.
    const buildRescue = (graph, question, chainIds, rng) => {
        const b = graph.nodes.get(question.to.id);
        const chainQ = new Set([...chainIds].map(id => (graph.nodes.get(id) || {}).q).filter(Boolean));
        const sources = shuffle((graph.incoming.get(b.id) || []).filter(entry => !chainIds.has(entry.from) && !(entry.rel === question.rel && entry.from === question.from.id)), rng)
            .map(entry => ({ ...entry, node: graph.nodes.get(entry.from) }))
            .filter(entry => entry.node && entry.node.fame <= 0.45 && !chainQ.has(entry.node.q));
        for (const { rel: relId, node: a } of sources.slice(0, 6)) {
            const rel = RELATION_BY_ID.get(relId);
            // Odpověď musí být jediná (u „Která z těchto staveb stojí ve městě …?“ je správná každá stavba města – ostatní pak nesmí být mezi možnostmi)
            const texts = (rel.ask(a, b, graph) || []).filter(Boolean);
            if (!texts.length) continue;
            const text = tidy(texts[Math.floor(rng() * texts.length)]);
            if (text === question.text) continue;
            const keep = question.options.filter(option => option.id !== b.id).map(option => graph.nodes.get(option.id))
                .filter(x => x && !linked(graph, relId, a, x) && !rel.fits(a, x, graph)).map(x => x.id);
            // Aspoň dvě původní nesprávné možnosti musí zůstat (i po vyřazení té zvolené jedna), jinak by odpověď prozradila shoda
            if (keep.length < 2) continue;
            const extra = pickDistractors(graph, rel, a, b, rng, new Set([...chainIds, ...question.options.map(option => option.id)]), 3);
            if (!extra) continue;
            return { same: true, rel: relId, from: brief(a), text, keep, extra: extra.map(x => ({ id: x.id, name: x.name })), explain: rel.explain ? tidy(rel.explain(a, b, graph)) : '' };
        }
        // Otázka na předchozí uzel jinou vazbou (jiný text), odpověď mimo řetěz
        const a = graph.nodes.get(question.from.id);
        const alternatives = shuffle(edgesFrom(graph, a).filter(({ rel, to }) => to && rel !== question.rel && to.id !== b.id && !chainIds.has(to.id) && !chainQ.has(to.q) && to.fame <= 0.6), rng)
            .sort((p, q) => p.to.fame - q.to.fame);
        for (const { rel: relId, to } of alternatives.slice(0, 6)) {
            const alt = buildQuestion(graph, relId, a, to, rng, new Set([...chainIds, b.id, ...question.options.map(option => option.id)]));
            if (alt && alt.text !== question.text) return { same: false, rel: relId, from: alt.from, to: alt.to, text: alt.text, options: alt.options, answer: alt.answer, explain: alt.explain };
        }
        return null;
    };
    // Otázka záchrany po špatné odpovědi chosen (id). Se stejnou odpovědí: správná, nesprávné původní kromě zvolené, doplněné náhradními,
    // pořadí ze semínka; jinak pevná otázka. { text, from, options, answer, same, explain }
    const rescueOptions = (question, chosen, seedText = 'zachrana') => {
        const rescue = question.rescue;
        if (!rescue) return null;
        if (!rescue.same) return { text: rescue.text, from: rescue.from, options: rescue.options, answer: rescue.answer, same: false, explain: rescue.explain || '' };
        const answer = question.options[question.answer];
        const kept = rescue.keep.filter(id => id !== chosen).map(id => question.options.find(option => option.id === id)).filter(Boolean);
        const options = [answer, ...kept, ...rescue.extra].slice(0, 4);
        const ordered = shuffle(options, seededRandom(`${seedText}:${question.k}:${chosen || ''}`));
        return { text: rescue.text, from: rescue.from, options: ordered, answer: ordered.indexOf(answer), same: true, explain: rescue.explain || '' };
    };

    // --- Úvod o předchozí odpovědi (podmět otázky) ---
    // Krátký úvod článku z Wikipedie (nebo popis z dat) o uzlu, na který se otázka ptá, zakrytý tak, aby nikdy neobsahoval odpověď: jména
    // všech čtyř možností (i skloněná a původní názvy měst), národnost státu v odpovědi, obaly uzlu u otázky na místo (question.mask:
    // „mrakodrap v Londýně“ u otázky na stát) a odpovědi pozdějších článků (later), ať úvod neprozradí nic dopředu. Nakonec nezávislá
    // kontrola jako v ostatních módech (core.sealAnswerWords a core.answerWordsLeft); úvod, který pak prozrazuje nebo je skoro celý
    // zakrytý, se nepoužije (prázdný řetězec). source = otázka nebo záchrana { text, from, options, answer, mask }.
    const SUBJECT_MAX_MASK = 0.34;
    const maskShare = (text) => {
        const marks = (String(text || '').match(/\[\*\*\*\]/g) || []).length;
        const words = String(text || '').replace(/\[\*\*\*\]/g, ' ').split(/\s+/).filter(word => /\p{L}{2,}/u.test(word)).length;
        return marks + words ? marks / (marks + words) : 1;
    };
    // Úvod nejvýš na dvě celé věty a ~260 znaků; jediná věta delší než 300 znaků se nepoužije vůbec (nikdy se neukáže zkrácená třemi tečkami)
    const shortIntro = (text) => {
        const sentences = String(text || '').replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+(?=\s|$)/g) || [String(text || '').trim()];
        let out = '';
        for (const sentence of sentences.slice(0, 2)) { if (out && (out + sentence).length > 260) break; out = `${out} ${sentence.trim()}`.trim(); }
        return out.length > 300 ? '' : out;
    };
    const subjectText = (raw, source, later = []) => {
        let text = shortIntro(raw);
        if (!text || !source || !Array.isArray(source.options) || !source.options[source.answer]) return '';
        const answer = source.options[source.answer];
        const names = new Set();
        const note = (name) => { if (typeof name === 'string' && name.trim().length >= 2) names.add(name.trim()); };
        for (const option of source.options) cityForms(option.name).forEach(note);
        (source.mask || []).forEach(name => cityForms(name).forEach(note));
        later.forEach(note);
        const subject = source.from ? source.from.name : '';
        for (const name of [...names].sort((x, y) => y.length - x.length)) {
            if (subject && norm(name) === norm(subject)) continue;
            if (mightReveal(text, name)) text = core.censorName(text, name);
            const last = surname(name);
            if (last && last !== name && last.length >= 4 && !/\.$/.test(last) && mightReveal(text, last)) text = core.censorName(text, last);
        }
        // Národnost státu v odpovědi a v zakrytých obalech („britský mrakodrap“)
        for (const country of [answer.name, ...(source.mask || [])].filter(name => COUNTRY_WORDS[name])) {
            for (const stem of COUNTRY_WORDS[country].slice(2)) text = text.replace(new RegExp(`(^|[^\\p{L}])${stem}\\p{L}*`, 'giu'), '$1[***]');
        }
        text = core.mergeCensored(text);
        const choices = source.options.map((option, index) => ({ label: option.name, correct: index === source.answer }));
        const isGeneric = (word) => Boolean(core.isGenericWord && core.isGenericWord(word));
        const keep = [source.text || '', subject];
        if (core.sealAnswerWords) text = core.sealAnswerWords(text, choices, { isGeneric, keep });
        if (core.answerWordsLeft && core.answerWordsLeft(text, choices, { isGeneric, keep }).length) return '';
        if (maskShare(text) > SUBJECT_MAX_MASK) return '';
        return text;
    };

    // --- Řetěz ---
    // Jak známé smí být uzly řetězu (podíl kategorie od nejznámějších): první články snazší, pak volněji
    const FAME_LIMIT = { country: 0.75, city: 0.32, region: 0.2, landmark: 0.3, peak: 0.3, range: 0.3, river: 0.3, lake: 0.35, island: 0.3, composer: 0.5, musician: 0.3, writer: 0.3, artist: 0.35,
        architect: 0.35, director: 0.45, actor: 0.35, athlete: 0.25, band: 0.35, music: 0.4, book: 0.35, artwork: 0.45, film: 0.25, club: 0.4, games: 0.6, character: 0.6, stadium: 0.35,
        ruler: 0.3, statesman: 0.3, figure: 0.25, realm: 0.45, physicist: 0.35, astronomer: 0.35, chemist: 0.35, element: 0.6, planet: 1, moon: 0.8, body: 0.6, invention: 0.7, myth: 0.35,
        gem: 0.7, mineral: 0.5, period: 0.8, breed: 0.45, species: 0.5, style: 0.9, movement: 0.7, inventor: 0.4, chef: 0.35, company: 0.45, product: 0.5, facility: 0.4, food: 0.4 };
    const famousEnough = (node, step, scale) => node.fame <= Math.min(0.95, (FAME_LIMIT[node.kind] || 0.3) * scale * (step <= 2 ? 0.8 : 1));
    // Kolikrát smí být druh uzlu v řetězu: stát nejvýš jednou, město dvakrát (zeměpisné skoky jsou nejvýš dva), skupinové uzly (sloh, směr,
    // olympiáda, historický stát, stadion) jednou
    const KIND_MAX = { country: 1, city: 2, region: 1, landmark: 2, artwork: 1, style: 1, movement: 1, games: 1, realm: 1, stadium: 1, period: 2 };
    for (const [kind, info] of Object.entries(pestrost.KINDS)) { FAME_LIMIT[kind] = info.fame; if (info.max) KIND_MAX[kind] = info.max; }
    const MAX_GEO = 2;
    // Obory, kterých je v grafu málo vazeb (mytologie, příroda, literatura, věda), dostanou při výběru přednost, stavby a slohy (vazeb nejvíc) méně
    const DOMAIN_BOOST = { architektura: -0.9, zemepis: 0, hudba: 0.3, literatura: 0.6, umeni: 0, film: 0.3, sport: 0, historie: 0.3, veda: 0.5, priroda: 0.6, mytologie: 0.8, technika: 0.5, jidlo: 1.2 };
    // Vazby ze stejné skupiny jen jednou v řetězu (obraz → muzeum → město zapadá do sebe nejsnáz; země původu u osobností a plemen)
    const REL_GROUP = { artMuseum: 'museum', museumArt: 'museum', personCountry: 'origin', countryPerson: 'origin', breedCountry: 'origin', countryBreed: 'origin',
        landmarkCountry: 'where', countryLandmark: 'where', clubCountry: 'where', countryClub: 'where', gamesCountry: 'where', countryGames: 'where', natureCountry: 'where', countryNature: 'where',
        personBorn: 'born', cityBorn: 'born', personDied: 'died', cityDied: 'died', teacherOf: 'teacher', studentOf: 'teacher', successor: 'succession', predecessor: 'succession',
        spouse: 'family', parentOf: 'family', childOf: 'family', artDepicts: 'depicts', depictedIn: 'depicts', athleteClub: 'team', clubAthlete: 'team',
        companyCountry: 'made', countryCompany: 'made', foodCountry: 'made', countryFood: 'made', facilityCountry: 'made', countryFacility: 'made' };
    Object.assign(REL_GROUP, pestrostApi.REL_GROUP, doplneniApi.REL_GROUP);
    // Začátek řetězu: slavná stavba, dílo, osobnost, těleso… (začátek se jen ukáže, otázka na něj není); začátky se po dnech střídají po oborech
    // (dny před TOPICS_FROM se střídají po deseti skupinách START_GROUPS_V2, od TOPICS_FROM přibude technika a jídlo)
    const START_GROUPS_V2 = [['landmark'], ['music', 'band', 'composer', 'musician'], ['book', 'writer', 'character'], ['artwork', 'artist'], ['film', 'director', 'actor'],
        ['club', 'athlete', 'games', 'stadium'], ['ruler', 'statesman', 'realm', 'figure'], ['element', 'chemist', 'physicist', 'astronomer', 'planet', 'moon', 'invention'],
        ['myth'], ['peak', 'river', 'range', 'island', 'lake', 'breed', 'gem', 'species']];
    // (jedna skupina navíc: 11 skupin se nepotká s osmidenním a třídenním střídáním rozcestníků, takže se den skupiny nepotká se stejným
    // „rozvrhem“ rozcestníků a řetěz se neopakuje)
    const START_GROUPS = [...START_GROUPS_V2, ['company', 'product', 'inventor', 'facility', 'food', 'chef']];
    // Od VARIETY_FROM i filozofové (literatura) a bitvy (historie)
    const START_GROUPS_V3 = START_GROUPS.map(group => (group.includes('writer') ? [...group, 'philosopher'] : group.includes('ruler') ? [...group, 'battle']
        : group.includes('physicist') ? [...group, 'prize'] : group));
    // Jídlo, kuchař a technická stavba mají jen vazbu na stát (jinou data nemají): začínají řetěz otázkou na zemi původu, jinak by mohly být
    // jen jeho posledním článkem
    const ONE_LINK_STARTS = new Set(['food', 'chef', 'facility']);
    const START_KINDS = START_GROUPS.flat();
    const START_KINDS_V3 = START_GROUPS_V3.flat();
    const edgesFrom = (graph, node) => (RELATIONS_FROM.get(node.kind) || [])
        .flatMap(rel => (graph.edges.get(rel.id).get(node.id) || []).map(to => ({ rel: rel.id, to: graph.nodes.get(to) })));
    // Kde uzel je (město, stát, muzeum, pohoří, rodiště, endemit) i s obaly (město → stát): co hráč ví, když zná uzel a jeho polohu
    const containersOf = (graph, node, depth = 0) => {
        if (!node || depth > 4) return [];
        const direct = [node.city, node.country, node.museum, node.range, node.endemic].filter(id => typeof id === 'string' && id && id !== node.id);
        return [...new Set([...direct, ...direct.flatMap(id => containersOf(graph, graph.nodes.get(id), depth + 1))])];
    };
    // Rozcestníky: zeměpisné uzly a uzly s mnoha vazbami (Louvre, The Beatles): v řetězu dne se střídají po dnech
    // Velké rozcestníky (aspoň 20 vazeb: Francie, Spojené království, Londýn, Paříž, Starověký Řím, Zeus) jsou k dispozici jeden den z osmi
    // (týž se tak do 8 dní neopakuje), menší (aspoň 10 vazeb, zeměpisné aspoň 6) jeden den ze čtyř
    const hubPeriod = (node) => { const degree = node.degree || 0; return GEO_KINDS.has(node.kind) || degree >= 20 ? 8 : degree >= 10 || node.museum === true || node.kind === 'games' ? 4 : 0; };
    const isHub = (node) => hubPeriod(node) > 0;
    const dayIndex = (day) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86400000);
    // Úrovně hledání (přísná → nouzová, všechny deterministické): breadth = kolik vazeb z uzlu se zkusí, domainMax = otázek z jednoho oboru
    // (tři znamenají aspoň tři obory v řetězu), hubs = rozcestník je v řetězu dne k dispozici jen ve svém dni (strict: velký jeden den z osmi,
    // menší ze čtyř, takže se do týdne neopakuje; loose: jen rozcestníky s aspoň 12 vazbami, any: nic), start = začátek jen jeden den z tolika (stejný
    // začátek se do té doby neopakuje), rest = ostatní uzly s aspoň dvěma vazbami mají každý třetí den volno (oblíbené mosty se tak
    // neopakují den co den; číslo = volno jeden den z tolika), fame = volnější známost, starts = kolik začátků se zkusí, budget = násobek
    // rozpočtu kroků.
    // Pravidla odpovědí zadarmo, zeměpisných skoků a opakování uzlů platí na všech úrovních.
    const LEVELS = [
        { breadth: 8, domainMax: 3, hubs: 'strict', start: 30, fame: 1.2, rest: true },
        { breadth: 12, domainMax: 3, hubs: 'strict', start: 14, fame: 1.6, starts: 120, rest: true },
        { breadth: 16, domainMax: 3, hubs: 'strict', start: 14, fame: 2.2, starts: 300, budget: 4 },
        { breadth: 14, domainMax: 3, hubs: 'loose', start: 14, fame: 1.8, starts: 200, budget: 2, rest: true },
        { breadth: 14, domainMax: 3, hubs: 'loose', start: 14, fame: 1.8, starts: 200, budget: 2 },
        { breadth: 14, domainMax: 4, hubs: 'strict', start: 14, fame: 2.2, starts: 300, budget: 3 },
        { breadth: 14, domainMax: 5, hubs: 'loose', start: 14, fame: 2.2, starts: 300, budget: 3 },
        { breadth: 14, domainMax: 5, hubs: 'any', start: 1, fame: 1.8, free: true }
    ];
    // Úrovně od VARIETY_FROM: nejvýš tři články z oboru na všech úrovních (předposlední úroveň střídá jen velké rozcestníky, nouzová povolí
    // rozcestníky kdykoli; obě mají volnější známost a vazbu dvakrát). Každá úroveň se nejdřív zkusí jen se začátky ze skupiny dne (group),
    // až pak se všemi (generate). Šestá úroveň (nejčastější) dává mostům volno jeden den z pěti (rest: 5), ať dva dny po sobě nesdílejí
    // dlouhý úsek (Památník Bitvy národů → Lipsko → Leibniz → Huygens → Titan → Saturn).
    const LEVELS_V3 = [
        { breadth: 8, domainMax: 3, hubs: 'strict', start: 30, fame: 1.2, rest: true },
        { breadth: 12, domainMax: 3, hubs: 'strict', start: 14, fame: 1.6, starts: 120, rest: true },
        { breadth: 16, domainMax: 3, hubs: 'strict', start: 14, fame: 2.2, starts: 300, budget: 4 },
        { breadth: 16, domainMax: 3, hubs: 'strict', start: 7, fame: 2.6, starts: 300, budget: 4, free: true },
        { breadth: 14, domainMax: 3, hubs: 'loose', start: 7, fame: 2.2, starts: 300, budget: 3 },
        { breadth: 16, domainMax: 3, hubs: 'loose', start: 1, fame: 2.6, starts: 300, budget: 4, free: true, rest: 5 },
        { breadth: 16, domainMax: 3, hubs: 'loose', start: 1, fame: 2.6, starts: 300, budget: 4, free: true, rotate: false },
        { breadth: 16, domainMax: 3, hubs: 'big', start: 1, fame: 2.6, starts: 300, budget: 3, free: true, rotate: false },
        { breadth: 16, domainMax: 3, hubs: 'any', start: 1, fame: 2.6, starts: 300, budget: 3, free: true }
    ];
    // Velký rozcestník pro úroveň hubs 'big' (aspoň tolik vazeb: Paříž, Londýn, Řím, Moskva, Francie)
    const BIG_HUB = 40;
    const levelsFor = (graph) => (graph && graph.variety ? LEVELS_V3 : LEVELS);
    const EMPTY = new Set();
    const search = (graph, { seed, links, practice, budget, level, day, group: groupOnly = false, variant = 0 }) => {
        // v3: graf od VARIETY_FROM (a cvičný) – nové vazby i pravidla (strop životopisných vazeb, střídání malých skupin, příbuzenské prozrazení)
        const v3 = Boolean(graph.variety);
        const rules = levelsFor(graph)[level];
        const scale = rules.fame * (practice ? 1.3 : 1);
        const rng = seededRandom(groupOnly ? `${seed}:skupina:${level}` : level ? `${seed}:${level}` : seed);
        const dn = practice || !day ? null : dayIndex(day);
        const slot = (node, period, salt) => ((dn + hash32(`${salt}|${node.id}`)) % period + period) % period;
        // Varianta z kalendáře (chain-doplneni.js, od CALENDAR_FROM): uzly mají jiný „svůj“ den odpočinku a čerstvosti, ať varianta dne vede
        // jinudy i tam, kde semínko samo cestu nezmění (střídání rozcestníků, malých skupin a začátků zůstává podle dne)
        const mixed = (salt) => (variant ? `${salt}#${variant}` : salt);
        const available = (node) => {
            if (dn === null) return true;
            const period = hubPeriod(node);
            // v3: nezeměpisné rozcestníky (Elon Musk, Kurt Cobain, Louvre) jen jeden den z HUB_PERIOD
            const every = v3 && period && !GEO_KINDS.has(node.kind) ? Math.max(period, pestrost.HUB_PERIOD) : period;
            // (hubs 'big', předposlední úroveň od VARIETY_FROM: střídají se jen velké rozcestníky jako Paříž, Londýn a Francie)
            if (period) return rules.hubs === 'strict' || (rules.hubs === 'loose' && (node.degree || 0) >= 12) || (rules.hubs === 'big' && (node.degree || 0) >= BIG_HUB) ? slot(node, every, 'hub') === 0 : true;
            // Malé skupiny (směr, sloh, klub, cena, muzeum) jen jeden den z ROTATE_PERIOD, ať se tytéž dvojice článků nevracejí
            if (v3 && rules.hubs !== 'any' && rules.rotate !== false && pestrost.rotates(node) && slot(node, pestrost.ROTATE_PERIOD, 'kolo') !== 0) return false;
            return !rules.rest || (node.degree || 0) < 2 || slot(node, rules.rest === true ? 3 : rules.rest, mixed('rest')) !== 0;
        };
        // (jídlo, kuchař a technická stavba začínají jen ve dni své skupiny – starts – a jen se státem, který je ten den k dispozici: stačí
        // jim tedy každý čtvrtý den místo jednoho z rules.start)
        // v3: skupina dne se vrací po 11 dnech, takže začátek ze skupiny smí jen jeden den z aspoň dvou (stejný začátek nejdřív za 22 dní);
        // začátek mimo skupinu jen jeden den z aspoň 15 (předposlední a nouzová úroveň, hubs 'big' a 'any', beze změny, ať se řetěz postaví vždy)
        const startEvery = v3 && rules.hubs !== 'any' && rules.hubs !== 'big' ? Math.max(groupOnly ? 2 : 15, rules.start) : rules.start;
        const startOk = (node) => dn === null || startEvery <= 1 || slot(node, ONE_LINK_STARTS.has(node.kind) ? Math.min(4, startEvery) : startEvery, mixed('start')) === 0;
        // Chuť řetězu: každý řetěz má jiné oblíbené vazby (jeden den víc staveb, jiný víc hudby), ať se dny neopakují
        // (vazby přidané později – since – berou chuť ze semínka mimo náhodu dne, ať se pořadí náhody u starších dnů nezmění)
        const taste = new Map(RELATIONS.map(rel => [rel.id, rel.since ? hash32(`${seed}|chut|${rel.id}`) / 4294967296 : rng()]));
        const startGroups = v3 ? START_GROUPS_V3 : newTopicsDay(day) ? START_GROUPS : START_GROUPS_V2;
        const groupIndex = dn === null ? hash32(`${seed}|skupina`) % startGroups.length : ((dn % startGroups.length) + startGroups.length) % startGroups.length;
        const group = startGroups[groupIndex];
        const startable = (kind) => kindOf(graph, kind).filter(node => !node.shared && available(node) && startOk(node) && node.fame <= (FAME_LIMIT[node.kind] || 0.3) * (practice ? 1 : 0.9) * rules.fame
            && edgesFrom(graph, node).length >= (ONE_LINK_STARTS.has(node.kind) ? 1 : 2));
        const starts = groupOnly ? shuffle(group.flatMap(startable), rng)
            : [...shuffle(group.flatMap(startable), rng).slice(0, 30), ...shuffle((v3 ? START_KINDS_V3 : START_KINDS).filter(kind => !group.includes(kind) && !ONE_LINK_STARTS.has(kind)).flatMap(startable), rng)];
        let left = budget;
        const questions = [];
        const used = new Set();
        const usedQ = new Set();
        const kinds = new Map();
        const rels = new Map();
        const groups = new Map();
        const domains = new Map();
        const known = new Map(); // uzel → místa, kde podle dřívějších článků je (i s obaly)
        const kin = new Map(); // uzel → osobnosti, se kterými ho řetěz spojil příbuzenskou vazbou (v3)
        let bio = 0;
        const shown = new Map(); // možnosti dřívějších otázek (počet)
        const texts = []; // texty a vysvětlení dřívějších otázek (bez diakritiky)
        let geo = 0;
        const bump = (map, key, by) => map.set(key, (map.get(key) || 0) + by);
        const learn = (thing, place) => {
            const added = [];
            if (!known.has(thing)) known.set(thing, new Set());
            for (const id of [place, ...containersOf(graph, graph.nodes.get(place))]) if (!known.get(thing).has(id)) { known.get(thing).add(id); added.push([thing, id]); }
            return added;
        };
        const named = (node) => { const key = ` ${norm(node.name)} `; return key.length > 5 && texts.some(text => text.includes(key)); };
        // Záchrana se nemá ptát na pozdější článek řetězu ani na něj vést – prozradila by ho („Kdo navrhl stavbu Most Mehmeda Sokoloviće?“
        // jako záchrana, když je most odpovědí dalšího článku). Záchrana článku se proto sestaví, až je známý další článek (ten se jí vyhne),
        // a hotový řetěz se zkontroluje celý.
        const revealsLater = (question, ids) => (ids.has(question.rescue.from.id) && question.rescue.from.id !== question.from.id)
            || (!question.rescue.same && ids.has(question.rescue.to.id));
        const finish = () => {
            const ids = new Set(used);
            const lastQuestion = questions[questions.length - 1];
            const lastRescue = buildRescue(graph, lastQuestion, ids, rng);
            if (!lastRescue) return false;
            lastQuestion.rescue = lastRescue;
            for (const question of questions) {
                if (!revealsLater(question, ids)) continue;
                const rescue = buildRescue(graph, question, ids, rng);
                if (rescue) question.rescue = rescue;
            }
            return true;
        };
        const walk = (node) => {
            if (questions.length >= links) { left -= 3; return finish(); }
            if (--left <= 0) return false;
            const step = questions.length + 1;
            const previous = questions.length ? questions[questions.length - 1] : null;
            const lastGeo = previous ? GEO_KINDS.has(previous.to.kind) : false;
            const knownHere = known.get(node.id) || EMPTY;
            const candidates = [];
            for (const rel of RELATIONS_FROM.get(node.kind) || []) {
                const list = graph.edges.get(rel.id).get(node.id);
                if (!list || (rels.get(rel.id) || 0) >= (rules.free ? 2 : 1) || (REL_GROUP[rel.id] && (groups.get(REL_GROUP[rel.id]) || 0) >= 1)) continue;
                // Nejvýš dvě životopisné vazby (rodiště, místo úmrtí, země původu)
                if (v3 && pestrost.BIO_RELS.has(rel.id) && bio >= pestrost.BIO_MAX) continue;
                const kinOf = v3 && pestrost.ORIGIN_RELS.has(rel.id) ? (kin.get(node.id) || []).map(id => graph.nodes.get(id)) : [];
                for (const id of list) {
                    const to = graph.nodes.get(id);
                    if (!to || used.has(to.id) || (to.q && usedQ.has(to.q)) || to.noLinks) continue;
                    const isGeo = GEO_KINDS.has(to.kind);
                    // Nejvýš dva zeměpisné skoky a nikdy dva po sobě (stavba → Londýn → stát by byl zadarmo)
                    if (isGeo && (lastGeo || geo >= MAX_GEO)) continue;
                    if ((kinds.get(to.kind) || 0) >= (KIND_MAX[to.kind] || 2)) continue;
                    const domain = domainOf(node, to);
                    if ((domains.get(domain) || 0) >= rules.domainMax - (domain === 'architektura' && !rules.free ? 1 : 0)) continue;
                    if (!famousEnough(to, step, scale) || !available(to)) continue;
                    // Odpověď zadarmo: plyne z toho, co dřívější články o uzlu prozradily (stavba v Londýně → ve Spojeném království),
                    // byla mezi možnostmi dřívější otázky nebo stojí v jejím textu či vysvětlení
                    if (knownHere.has(to.id) || shown.has(to.id) || named(to)) continue;
                    // Odpověď plyne z příbuzenské vazby (Roosevelt → Truman → „Ze které země pochází Truman?“: stejná země jako Roosevelt)
                    if (kinOf.some(person => pestrost.sharesOrigin(person, to, linkOf))) continue;
                    const weight = rng() + 1.2 * taste.get(rel.id) + 1.4 * hash32(`${seed}|${to.id}`) / 4294967296 + (DOMAIN_BOOST[domain] || 0)
                        + ((domains.get(domain) || 0) ? -1.5 * (domains.get(domain) || 0) : 1.4) + ((kinds.get(to.kind) || 0) ? -0.3 : 0.3) - 0.6 * to.fame - (isGeo ? 0.9 : 0) - (!isGeo && isHub(to) ? 0.4 : 0)
                        // Řetěz dne: každý uzel má „svůj“ den ze tří, jinak ustoupí (ať se oblíbené mosty jako Stará národní galerie neopakují)
                        - (dn !== null && slot(to, 3, mixed('fresh')) !== 0 ? 1.2 : 0)
                        // Jídlo, kuchař a technická stavba dál nevedou (jen zpět na stát): přednost mají jako poslední článek, jinde ustoupí
                        + (ONE_LINK_STARTS.has(to.kind) ? (step === links ? 1.5 : -1) : 0);
                    candidates.push({ rel: rel.id, to, domain, isGeo, weight });
                }
            }
            candidates.sort((p, q) => q.weight - p.weight);
            for (const { rel, to, domain, isGeo } of candidates.slice(0, rules.breadth)) {
                // Otázka se třemi nesprávnými možnostmi (žádná není uzel řetězu); záchrana předchozího článku se vyhne i tomuto
                const ids = new Set([...used, to.id]);
                const question = buildQuestion(graph, rel, node, to, rng, ids);
                if (!question) continue;
                question.k = step;
                question.rescue = null;
                if (previous) {
                    previous.rescue = buildRescue(graph, previous, ids, rng);
                    if (!previous.rescue) continue;
                }
                // Co článek prozradil: odpověď leží v uzlu, nebo uzel v odpovědi
                const learned = [];
                if (containersOf(graph, node).includes(to.id)) learned.push(...learn(node.id, to.id));
                if (containersOf(graph, to).includes(node.id)) learned.push(...learn(to.id, node.id));
                used.add(to.id); if (to.q) usedQ.add(to.q); questions.push(question);
                bump(kinds, to.kind, 1); bump(rels, rel, 1); bump(domains, domain, 1); if (REL_GROUP[rel]) bump(groups, REL_GROUP[rel], 1); if (isGeo) geo += 1;
                const isBio = v3 && pestrost.BIO_RELS.has(rel);
                if (isBio) bio += 1;
                const kinBefore = kin.get(to.id);
                if (v3 && pestrost.KIN_RELS.has(rel)) kin.set(to.id, [...new Set([...(kinBefore || []), node.id, ...(kin.get(node.id) || [])])]);
                question.options.forEach(option => bump(shown, option.id, 1));
                texts.push(` ${norm(question.text)} `, ` ${norm(question.explain)} `);
                if (walk(to)) return true;
                used.delete(to.id); if (to.q) usedQ.delete(to.q); questions.pop();
                bump(kinds, to.kind, -1); bump(rels, rel, -1); bump(domains, domain, -1); if (REL_GROUP[rel]) bump(groups, REL_GROUP[rel], -1); if (isGeo) geo -= 1;
                if (isBio) bio -= 1;
                if (kinBefore) kin.set(to.id, kinBefore); else kin.delete(to.id);
                question.options.forEach(option => { bump(shown, option.id, -1); if (!shown.get(option.id)) shown.delete(option.id); });
                texts.length -= 2;
                for (const [thing, id] of learned) known.get(thing).delete(id);
                if (left <= 0) return false;
            }
            return false;
        };
        // Rozpočet kroků: na jeden začátek nejvýš budget, na celou úroveň dvacetinásobek (začátek, ze kterého řetěz nevede, se rychle vzdá)
        let total = budget * 20 * (rules.budget || 1);
        for (const start of starts.slice(0, rules.starts || 60)) {
            if (total <= 0) break;
            used.clear(); usedQ.clear(); kinds.clear(); rels.clear(); groups.clear(); domains.clear(); known.clear(); shown.clear(); questions.length = 0; texts.length = 0; geo = 0;
            kin.clear(); bio = 0;
            used.add(start.id);
            if (start.q) usedQ.add(start.q);
            kinds.set(start.kind, 1);
            texts.push(` ${norm(start.name)} `);
            left = budget;
            const found = walk(start);
            total -= budget - Math.max(0, left);
            if (found) return { seed: String(seed), level, v: 2, start: brief(start), questions: questions.map(question => ({ ...question })) };
        }
        return null;
    };
    const generate = (graph, { seed, links = LINKS, practice = false, budget = 400, day = '', variant = 0 } = {}) => {
        const levels = levelsFor(graph);
        // Od VARIETY_FROM: nejdřív všechny úrovně (kromě nouzové, která nestřídá rozcestníky) jen se začátky ze skupiny dne, pak se všemi
        // začátky; nouzová úroveň stejně (skupina dne, pak všechny)
        if (graph && graph.variety) {
            // (úrovně bez střídání malých skupin a rozcestníků – rotate: false a hubs 'any' – až po všech ostatních)
            const last = levels.findIndex(rules => rules.rotate === false || rules.hubs === 'any');
            for (const [from, to] of [[0, last], [last, levels.length]]) {
                for (const group of [true, false]) {
                    for (let level = from; level < to; level++) {
                        const chain = search(graph, { seed, links, practice, budget, level, day, group, variant });
                        if (chain) return chain;
                    }
                }
            }
            return null;
        }
        for (let level = 0; level < levels.length; level++) {
            const chain = search(graph, { seed, links, practice, budget, level, day, variant });
            if (chain) return chain;
        }
        return null;
    };
    const chainIds = (chain) => (chain ? [chain.start.id, ...chain.questions.map(question => question.to.id)] : []);
    // Řetěz dne: jen ze semínka dne a dat (bez ohledu na předchozí dny, ať vyjde všem stejně a nezávisí na tom, kdy kdo hrál); rozcestníky se po
    // dnech střídají (search: hubs). Dny před NEW_FROM staví původní generátor (chain-legacy.js), viz legacyDailyChain a ovladač.
    const isLegacyDay = (day) => isDay(day) && day < NEW_FROM;
    // (graf se přepne na variantu dne: dny před VARIETY_FROM bez pestrosti, před CALENDAR_FROM bez doplnění, cvičná řetězovka nejnovější)
    // Od CALENDAR_FROM semínko varianty dne z kalendáře řetězů (chain-doplneni.js variantOf; den mimo kalendář a bez kalendáře varianta 0 =
    // semínko dne). Kalendář: v prohlížeči ho dá ovladač (useCalendar), v Node se načte ze souboru CALENDAR_FILE
    let activeCalendar;
    const useCalendar = (calendar) => { activeCalendar = calendar || null; };
    const defaultCalendar = () => {
        if (activeCalendar === undefined) {
            activeCalendar = null;
            try { if (typeof module === 'object' && module.exports && typeof require === 'function') activeCalendar = require(`./${doplneni.CALENDAR_FILE}`); } catch (error) { activeCalendar = null; }
        }
        return activeCalendar;
    };
    const dailyVariant = (day, calendar = defaultCalendar()) => (isDay(day) && day >= CALENDAR_FROM ? doplneni.variantOf(calendar, day) : 0);
    const dailySeed = (day, variant = dailyVariant(day)) => doplneni.variantSeed(seedFor(day), variant);
    const dailyChain = (graph, day, calendar = defaultCalendar()) => {
        const variant = dailyVariant(day, calendar);
        return generate(graphVariant(graph, versionFor(day)), { seed: dailySeed(day, variant), day, variant });
    };
    const practiceChain = (graph, seed) => generate(graphVariant(graph, 4), { seed: `mudrlant-retezovka-cvicna-${seed}`, practice: true });
    // Původní generátor (zmrazená kopie v chain-legacy.js) pro dny před NEW_FROM; v prohlížeči ho načte ovladač, v Node require
    let legacyModule = null;
    const legacy = () => {
        if (legacyModule) return legacyModule;
        if (typeof module === 'object' && module.exports && typeof require === 'function') legacyModule = require('./chain-legacy.js');
        else if (typeof self !== 'undefined' && self.MudrlantChainLegacy) legacyModule = self.MudrlantChainLegacy;
        return legacyModule;
    };
    const legacyGraphs = new WeakMap();
    const LEGACY_FREEZE_FILE = 'data/retezovka-legacy.json';
    // Data témat, jak je znal původní generátor: bez položek přidaných rozšířeními témat, s původními hodnotami změněných polí
    // a se zmizelými položkami (freeze = data/retezovka-legacy.json, scripts/build-retezovka-legacy.mjs)
    const frozenSources = (sources, freeze) => Object.fromEntries(Object.entries(sources).map(([topic, items]) => {
        const rules = (freeze && freeze[topic]) || null;
        if (!rules) return [topic, items];
        const exclude = new Set(rules.exclude || []);
        const patch = rules.patch || {};
        const kept = (items || []).filter(item => item && !exclude.has(item.q)).map(item => {
            if (!Object.hasOwn(patch, item.q)) return item;
            const copy = { ...item };
            for (const [key, value] of Object.entries(patch[item.q])) { if (value === null) delete copy[key]; else copy[key] = value; }
            return copy;
        });
        return [topic, [...kept, ...(rules.restore || [])]];
    }));
    // Řetěz dne starého dne z dat témat (sources = { téma: položky } jako u buildGraph, stačí témata legacy().SOURCES)
    const legacyDailyChain = (sources, countries, day, freeze = null) => {
        const old = legacy();
        if (!old) return null;
        if (!legacyGraphs.has(sources)) legacyGraphs.set(sources, old.buildGraph(frozenSources(sources, freeze), countries));
        return old.dailyChain(legacyGraphs.get(sources), day);
    };

    // --- Hra: pokus a body ---
    // Pokus: { day, owner, practice, chain, results: [{ k, correct, rescued, extra, points, chosen }], pending: null | { k, chosen, phase: 'decide' | 'rescue', extra },
    // rescueUsed, extraUsed, done, synced, xp, rank }. Článek k (1–7) dává k bodů, článek zachráněný Záchranou 0. extra = Záchrana navíc
    // (pomůcka, blok 37): nabídne se jen po použité Záchraně, jen jednou za hru a ne v cvičné řetězovce; řádek, který zachránila, má extra.
    const newAttempt = (day, owner, chain, practice = false) => ({ day, owner: owner || 'host', practice: Boolean(practice), chain, results: [], pending: null, rescueUsed: false, extraUsed: false, done: false, synced: false, xp: null, rank: null });
    const nextLink = (attempt) => (attempt.done ? -1 : attempt.results.filter(row => row.correct).length + 1);
    const summaryOf = (attempt) => {
        const results = (attempt && attempt.results) || [];
        const links = results.filter(row => row.correct).length;
        return { links, score: results.reduce((sum, row) => sum + (row.correct ? row.points : 0), 0), rescued: Boolean(attempt && attempt.rescueUsed),
            extra: Boolean(attempt && attempt.rescueUsed && attempt.extraUsed), full: links >= LINKS, done: Boolean(attempt && attempt.done) };
    };
    const triangle = (n) => n * (n + 1) / 2;
    // Rozsahy jako na serveru (chain_submit): bez záchrany přesně 1 + 2 + … + články, se záchranou nejvýš o jeden článek méně, se Záchranou
    // navíc (extra; server ji pustí, jen když ji hráč ten den použil) nejvýš o dva články méně
    const validSummary = ({ links, score, rescued, extra = false }) => Number.isInteger(links) && links >= 0 && links <= LINKS && Number.isInteger(score)
        && (rescued ? score >= triangle(links) - (extra ? Math.max(links, 2 * links - 1) : links) && score <= triangle(links) : score === triangle(links));
    // Jde po chybě na článku nabídnout Záchranu navíc? Jen po použité Záchraně, jednou za hru, ne v cvičné a jen u článku se záchrannou otázkou;
    // have = hráč pomůcku má (zásobu ze serveru zná ovladač)
    const extraOffer = (attempt, question, have) => Boolean(have && attempt && !attempt.practice && attempt.rescueUsed && !attempt.extraUsed && question && question.rescue);
    // Otázka, na kterou se teď odpovídá: { question (článek), rescue (otázka záchrany nebo null), k }
    const currentAsk = (attempt) => {
        const k = nextLink(attempt);
        if (k < 1) return null;
        const question = attempt.chain.questions[k - 1];
        if (!question) return null;
        const rescue = attempt.pending && attempt.pending.phase === 'rescue' ? rescueOptions(question, attempt.pending.chosen, `${attempt.chain.seed}:zachrana`) : null;
        return { k, question, rescue };
    };
    // Odpověď (id zvolené možnosti): vrátí { attempt, outcome: 'right' | 'decide' | 'broken' | 'saved' | 'lost' }. extra = hráč má Záchranu
    // navíc (po použité Záchraně se pak špatná odpověď nepřetrhne hned, ale nabídne ji: decide s pending.extra)
    const answer = (attempt, chosenId, { extra = false } = {}) => {
        const ask = currentAsk(attempt);
        if (!ask || (attempt.pending && attempt.pending.phase === 'decide')) return { attempt, outcome: null };
        const next = { ...attempt, results: [...attempt.results] };
        if (ask.rescue) {
            const right = ask.rescue.options[ask.rescue.answer].id === chosenId;
            next.results.push({ k: ask.k, correct: right, rescued: true, ...(attempt.pending && attempt.pending.extra ? { extra: true } : {}), points: 0, chosen: chosenId });
            next.pending = null;
            if (!right || ask.k >= LINKS) next.done = true;
            return { attempt: next, outcome: right ? 'saved' : 'lost' };
        }
        const right = ask.question.options[ask.question.answer].id === chosenId;
        if (right) {
            next.results.push({ k: ask.k, correct: true, rescued: false, points: ask.k, chosen: chosenId });
            if (ask.k >= LINKS) next.done = true;
            return { attempt: next, outcome: 'right' };
        }
        if (!attempt.rescueUsed && ask.question.rescue) {
            next.pending = { k: ask.k, chosen: chosenId, phase: 'decide' };
            return { attempt: next, outcome: 'decide' };
        }
        if (extraOffer(attempt, ask.question, extra)) {
            next.pending = { k: ask.k, chosen: chosenId, phase: 'decide', extra: true };
            return { attempt: next, outcome: 'decide' };
        }
        next.results.push({ k: ask.k, correct: false, rescued: false, points: 0, chosen: chosenId });
        next.done = true;
        return { attempt: next, outcome: 'broken' };
    };
    // Záchrana po špatné odpovědi: jiná otázka na stejný článek (za 0 bodů); Ukončit = řetěz se přetrhne. U nabídky Záchrany navíc
    // (pending.extra) se spotřebuje pomůcka (extraUsed; ovladač ji předtím použije na serveru)
    const useRescue = (attempt) => {
        if (!attempt.pending || attempt.pending.phase !== 'decide') return attempt;
        if (attempt.pending.extra) return attempt.rescueUsed && !attempt.extraUsed ? { ...attempt, extraUsed: true, pending: { ...attempt.pending, phase: 'rescue' } } : attempt;
        return attempt.rescueUsed ? attempt : { ...attempt, rescueUsed: true, pending: { ...attempt.pending, phase: 'rescue' } };
    };
    const giveUp = (attempt) => {
        if (!attempt.pending || attempt.pending.phase !== 'decide') return attempt;
        return { ...attempt, pending: null, done: true, results: [...attempt.results, { k: attempt.pending.k, correct: false, rescued: false, points: 0, chosen: attempt.pending.chosen }] };
    };
    const xpFor = (summary) => {
        const parts = [];
        if (summary.score > 0) parts.push({ label: 'za body v Řetězovce dne', xp: XP_PER_POINT * summary.score });
        if (summary.full) parts.push({ label: 'za celý řetěz', xp: FULL_XP });
        return { total: parts.reduce((sum, part) => sum + part.xp, 0), parts };
    };

    // --- Sdílení ---
    // 🔗 za každý článek, 🛟 za článek zachráněný Záchranou (i Záchranou navíc), 💥 za přetržený článek (zbytek se nevypisuje)
    const shareGrid = (results) => (results || []).map(row => (row.correct ? (row.rescued ? '🛟' : '🔗') : '💥')).join('');
    const shareText = ({ appName = 'Mudrlant', day, attempt, url = '' }) => {
        const summary = summaryOf(attempt);
        return [`${appName} · Řetězovka ${formatDay(day)} ${shareGrid(attempt.results)}`.trim(), pointsWord(summary.score), url].filter(Boolean).join(' · ');
    };
    // Dovětek k počtu článků: se Záchranou, se dvěma Záchranami (Záchrana navíc)
    const rescueNote = (summary) => (summary.rescued ? (summary.extra ? ' · se dvěma Záchranami' : ' · se Záchranou') : '');
    const poseFor = (summary) => (summary.full ? 'vitez' : summary.links >= 5 ? 'oslava' : summary.links >= 3 ? 'radost' : 'premysleni');
    // Karta obrázku (share-card.js): mřížka = články (správně, přetržený, nedohraný)
    const cardInput = ({ day, attempt, rank = null, robe, url, appName }) => {
        const summary = summaryOf(attempt);
        const grid = Array.from({ length: LINKS }, (_, i) => { const row = attempt.results.find(entry => entry.k === i + 1); return row ? row.correct : null; });
        return {
            kicker: 'Řetězovka dne', headline: pointsWord(summary.score), detail: `${summary.links}/${LINKS} článků${rescueNote(summary)}`,
            grid, note: rank && rank.rank ? `${rank.rank}. místo z ${rank.players}` : summary.full ? 'Celý řetěz!' : 'Dáš celý řetěz?',
            day, robe, pose: poseFor(summary), url, appName
        };
    };

    // --- Uložený stav (mudrlant.chain) ---
    // { v, intro (úvod už viděl), days: { den: { links, score, rescued, xp } }, attempt }
    const whole = (value, max) => (Number.isFinite(Number(value)) ? Math.max(0, Math.min(max, Math.floor(Number(value)))) : 0);
    const cleanOption = (option) => (option && typeof option.id === 'string' && typeof option.name === 'string' ? { id: option.id.slice(0, 80), name: option.name.slice(0, 160) } : null);
    const cleanBrief = (node) => (node && typeof node.id === 'string' && typeof node.name === 'string'
        ? { id: node.id.slice(0, 80), name: node.name.slice(0, 160), kind: String(node.kind || '').slice(0, 20), topic: String(node.topic || '').slice(0, 20), ...(/^Q\d{1,12}$/.test(node.q || '') ? { q: node.q } : {}) } : null);
    // Doplňky otázky nového generátoru (znění, obor, vysvětlení, bez fotky, jména k zakrytí); starší uložené řetězy je nemají
    const cleanExtras = (source) => {
        const extras = {};
        if (Number.isInteger(source.tpl) && source.tpl >= 0 && source.tpl < 10) extras.tpl = source.tpl;
        if (typeof source.domain === 'string' && source.domain) extras.domain = source.domain.slice(0, 20);
        if (typeof source.explain === 'string' && source.explain) extras.explain = source.explain.slice(0, 300);
        if (source.photo === false) extras.photo = false;
        if (Array.isArray(source.mask)) extras.mask = source.mask.filter(name => typeof name === 'string' && name).slice(0, 6).map(name => name.slice(0, 160));
        return extras;
    };
    const cleanQuestion = (question, index) => {
        if (!question || typeof question.text !== 'string' || !Array.isArray(question.options)) return null;
        const options = question.options.map(cleanOption);
        const from = cleanBrief(question.from);
        const to = cleanBrief(question.to);
        if (options.length !== 4 || options.some(option => !option) || !from || !to || !Number.isInteger(question.answer) || question.answer < 0 || question.answer > 3) return null;
        const r = question.rescue;
        let rescue = null;
        if (r && typeof r.text === 'string' && cleanBrief(r.from)) {
            if (r.same && Array.isArray(r.keep) && Array.isArray(r.extra)) rescue = { same: true, rel: String(r.rel || ''), from: cleanBrief(r.from), text: r.text.slice(0, 300), keep: r.keep.filter(id => typeof id === 'string').slice(0, 3), extra: r.extra.map(cleanOption).filter(Boolean).slice(0, 3), ...cleanExtras(r) };
            else if (!r.same && Array.isArray(r.options) && r.options.length === 4 && Number.isInteger(r.answer)) rescue = { same: false, rel: String(r.rel || ''), from: cleanBrief(r.from), to: cleanBrief(r.to), text: r.text.slice(0, 300), options: r.options.map(cleanOption).filter(Boolean), answer: whole(r.answer, 3), ...cleanExtras(r) };
            if (rescue && !rescue.same && rescue.options.length !== 4) rescue = null;
        }
        return { k: index + 1, rel: String(question.rel || ''), from, to, text: question.text.slice(0, 300), options, answer: question.answer, rescue, ...cleanExtras(question) };
    };
    const cleanChain = (chain) => {
        if (!chain || !Array.isArray(chain.questions) || chain.questions.length !== LINKS || !cleanBrief(chain.start)) return null;
        const questions = chain.questions.map(cleanQuestion);
        return questions.every(Boolean) ? { seed: String(chain.seed || '').slice(0, 80), ...(chain.v === 2 ? { v: 2 } : {}), start: cleanBrief(chain.start), questions } : null;
    };
    const cleanAttempt = (raw) => {
        if (!raw || typeof raw !== 'object' || !isDay(raw.day)) return null;
        const chain = cleanChain(raw.chain);
        if (!chain) return null;
        const results = [];
        for (const row of (Array.isArray(raw.results) ? raw.results : []).slice(0, LINKS + 1)) {
            if (!row || typeof row !== 'object') break;
            const k = whole(row.k, LINKS);
            if (k !== results.filter(entry => entry.correct).length + 1) break;
            const correct = Boolean(row.correct);
            // Nejvýš dva zachráněné články; druhý je vždy Záchranou navíc
            const rescued = Boolean(row.rescued);
            const before = results.filter(entry => entry.rescued).length;
            if (rescued && before >= 2) break;
            results.push({ k, correct, rescued, ...(rescued && before === 1 ? { extra: true } : {}), points: correct && !rescued ? k : 0, chosen: typeof row.chosen === 'string' ? row.chosen.slice(0, 80) : '' });
            if (!correct) break;
        }
        const broken = results.some(row => !row.correct);
        const rescueUsed = Boolean(raw.rescueUsed) || results.some(row => row.rescued);
        const extraUsed = rescueUsed && (raw.extraUsed === true || results.some(row => row.extra));
        let pending = !broken && raw.pending && typeof raw.pending === 'object' && whole(raw.pending.k, LINKS) === results.filter(row => row.correct).length + 1
            && (raw.pending.phase === 'decide' || raw.pending.phase === 'rescue')
            ? { k: whole(raw.pending.k, LINKS), chosen: String(raw.pending.chosen || '').slice(0, 80), phase: raw.pending.phase, ...(raw.pending.extra === true ? { extra: true } : {}) } : null;
        // Nabídka jen dokud jde použít: Záchrana před použitou Záchranou, Záchrana navíc po ní a jen jednou; rozehraná otázka Záchrany
        // navíc jen s použitou pomůckou
        if (pending && pending.phase === 'decide' && (pending.extra ? !rescueUsed || extraUsed : rescueUsed)) pending = null;
        if (pending && pending.phase === 'rescue' && pending.extra && !extraUsed) pending = null;
        const xp = raw.xp && Number.isFinite(raw.xp.total) && Array.isArray(raw.xp.parts)
            ? { total: whole(raw.xp.total, 1000), parts: raw.xp.parts.filter(part => part && typeof part.label === 'string' && Number.isFinite(part.xp)).map(part => ({ label: part.label.slice(0, 80), xp: whole(part.xp, 1000) })) } : null;
        return {
            day: raw.day, owner: typeof raw.owner === 'string' && raw.owner ? raw.owner.slice(0, 64) : 'host', practice: false, chain, results,
            pending, rescueUsed, extraUsed,
            done: broken || results.filter(row => row.correct).length >= LINKS, synced: Boolean(raw.synced), xp,
            rank: raw.rank && Number.isInteger(raw.rank.rank) && raw.rank.rank > 0 ? { rank: raw.rank.rank, players: whole(raw.rank.players, 1e7) } : null
        };
    };
    const parseState = (raw) => {
        const state = { v: 1, intro: false, days: {}, attempt: null, cache: null };
        if (!raw || typeof raw !== 'object') return state;
        state.intro = raw.intro === true;
        if (raw.days && typeof raw.days === 'object' && !Array.isArray(raw.days)) {
            Object.keys(raw.days).filter(isDay).sort().slice(-HISTORY_DAYS).forEach(day => {
                const row = raw.days[day];
                if (row && typeof row === 'object') state.days[day] = { links: whole(row.links, LINKS), score: whole(row.score, MAX_SCORE), rescued: Boolean(row.rescued), xp: Boolean(row.xp) };
            });
        }
        state.attempt = cleanAttempt(raw.attempt);
        // Spočítaný řetěz dne (ať se při každém otevření nepočítá znovu); ověří se až při použití
        state.cache = raw.cache && typeof raw.cache === 'object' && isDay(raw.cache.day) && raw.cache.chain ? { day: raw.cache.day, chain: raw.cache.chain } : null;
        // Cvičné řetězy, které už na tomto zařízení byly (chain-hotove.js nextPractice)
        if (Array.isArray(raw.practice)) state.practice = raw.practice.filter(i => Number.isInteger(i) && i >= 0 && i < 1000).slice(-1000);
        return state;
    };
    // Odznaky Řetězovky z historie v zařízení (parseState: posledních HISTORY_DAYS dní): dohrané dny a celé řetězy bez Záchrany.
    // Dny ze serveru (dohrané na jiném zařízení) se do historie nezapíšou, dokud je hráč v tomto zařízení neotevře.
    const badgeCounts = (state) => {
        const rows = Object.values((state && state.days) || {});
        return { days: rows.length, clean: rows.filter(row => row.links >= LINKS && !row.rescued).length };
    };

    // --- Vykreslení (HTML; h = pomocné funkce z app.js: uiArt, avatarHtml, xpLine) ---
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    const PRIMARY = 'flex w-full items-center justify-center gap-2 rounded-2xl btn-3d bg-brand-700 px-4 py-3 text-base font-black text-white disabled:opacity-50';
    const SECONDARY = 'flex min-w-0 items-center justify-center gap-1.5 rounded-2xl btn-3d-light bg-white px-2 py-2.5 text-sm font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100';
    const LABEL = 'text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400';
    const HERO = 'chain-hero relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-gold-800 via-gold-900 to-gold-950 text-white shadow-lg ring-1 ring-gold-500/40';
    const KIND_ICON = {
        country: 'flag', city: 'building-2', landmark: 'landmark', peak: 'mountain', range: 'mountain-snow', river: 'waves', lake: 'droplets', island: 'palmtree',
        composer: 'piano', musician: 'mic-vocal', writer: 'feather', artist: 'palette', architect: 'ruler', director: 'clapperboard', athlete: 'medal', band: 'guitar',
        music: 'music-2', book: 'book-open', artwork: 'frame', film: 'film', club: 'shield', games: 'trophy', character: 'user-round',
        region: 'map', actor: 'drama', ruler: 'crown', statesman: 'landmark', figure: 'scroll', physicist: 'atom', astronomer: 'telescope', chemist: 'flask-conical',
        stadium: 'trophy', realm: 'castle', element: 'flask-conical', planet: 'orbit', moon: 'moon', body: 'star', invention: 'lightbulb', myth: 'sparkles', gem: 'gem',
        mineral: 'pickaxe', period: 'hourglass', breed: 'paw-print', species: 'leaf', style: 'building', movement: 'palette',
        inventor: 'cog', company: 'factory', product: 'cpu', facility: 'plane', food: 'utensils', chef: 'chef-hat'
    };
    for (const [kind, info] of Object.entries(pestrost.KINDS)) KIND_ICON[kind] = info.icon;
    const iconFor = (kind) => KIND_ICON[kind] || 'sparkles';

    // Řetěz z obrázků článků (č. 213 a 214), opravdu provlečený: liché články mají velký otvor (icons/retez/celem), sudé jsou tenké
    // tyčky z boku (bokem), které otvory sousedů procházejí. Kreslí se tyčky, přes ně velké články a nakonec ještě jednou bližší
    // (spodní) polovina každé tyčky, takže horní hrana tyčky vede za obručí a spodní před ní. Prasklý článek je icons/retez/prasknuty,
    // zachráněný CSS přebarví do tyrkysové, příští a budoucí jsou jen světlé obrysy (vybělený a ztlumený obrázek).
    // states: 'done' | 'rescued' | 'broken' | 'current' | 'todo' po článcích; fresh = index článku, který právě zacvakl.
    // Obrázky vyrábí scripts/chain-links.py z branding/ikony/clanek*.png.
    const LINK_PITCH = 25; // vzdálenost středů sousedních článků (velký článek – tyčka)
    const LINK_ART = {
        ring: { href: 'icons/retez/celem.webp', w: 40, h: 40 * 102 / 160 },
        bar: { href: 'icons/retez/bokem.webp', w: 44, h: 44 / 5 },
        broken: { href: 'icons/retez/prasknuty.webp', w: 38, h: 38 * 84 / 160 },
        brokenBar: { href: 'icons/retez/prasknuty.webp', w: 30, h: 30 * 84 / 160 }
    };
    const linkSvg = (states, { fresh = -1, label = '', className = 'h-auto w-full' } = {}) => {
        const uid = `cg${Math.abs(hash32(`${states.join('')}|${fresh}|${label}`)) % 100000}`;
        const width = 12 + (states.length - 1) * LINK_PITCH + LINK_ART.ring.w;
        const cy = 16;
        const image = (art, cx, extra = '') => `<image href="${art.href}" x="${(cx - art.w / 2).toFixed(2)}" y="${(cy - art.h / 2).toFixed(2)}" width="${art.w}" height="${art.h.toFixed(2)}" preserveAspectRatio="none"${extra}/>`;
        const bars = [], rings = [], fronts = [];
        states.forEach((state, i) => {
            const cx = 6 + LINK_ART.ring.w / 2 + i * LINK_PITCH;
            const bar = i % 2 === 1;
            const click = i === fresh ? ' chain-click' : '';
            if (state === 'broken') {
                rings.push(`<g class="chain-link chain-link-broken${click}" data-link="${i + 1}">${image(bar ? LINK_ART.brokenBar : LINK_ART.broken, cx)}</g>`);
                return;
            }
            if (!bar) { rings.push(`<g class="chain-link chain-link-${state} chain-link-ring${click}" data-link="${i + 1}">${image(LINK_ART.ring, cx)}</g>`); return; }
            bars.push(`<g class="chain-link chain-link-${state} chain-link-bar${click}" data-link="${i + 1}">${image(LINK_ART.bar, cx)}</g>`);
            fronts.push(`<g class="chain-front chain-front-${state}${click}" data-front="${i + 1}">${image(LINK_ART.bar, cx, ` clip-path="url(#${uid}-near)"`)}</g>`);
        });
        return `<svg viewBox="0 0 ${width} 32" class="${className}" role="img" aria-label="${esc(label)}"><defs><clipPath id="${uid}-near"><rect x="0" y="${cy}" width="${width}" height="${32 - cy}"/></clipPath></defs>${bars.join('')}${rings.join('')}${fronts.join('')}</svg>`;
    };
    const stripStates = (attempt, { phase = 'ask' } = {}) => Array.from({ length: LINKS }, (_, i) => {
        const row = attempt.results.find(entry => entry.k === i + 1);
        if (row) return row.correct ? (row.rescued ? 'rescued' : 'done') : 'broken';
        if (attempt.pending && attempt.pending.k === i + 1 && phase !== 'ask' && phase !== 'right') return 'broken';
        return !attempt.done && nextLink(attempt) === i + 1 ? 'current' : 'todo';
    });
    const stripLabel = (attempt) => {
        const summary = summaryOf(attempt);
        return `Řetěz: ${summary.links} z ${LINKS} článků${attempt.results.some(row => !row.correct) ? ', přetržený' : ''}`;
    };

    // Dlaždice na úvodu (vykreslí app.js specialTile): krátký stav, celý v popisku pro čtečku; extra = hráč má pomůcku Záchrana navíc
    // (u nedohrané hry se připíše „Záchrana navíc ✓“)
    const homeTile = ({ status = 'new', step = 1, summary = null, rank = null, extra = false }) => {
        if (status === 'done' && summary) {
            return { text: rank ? `${pointsWord(summary.score)} · ${rank}.` : `${pointsWord(summary.score)} · ${summary.links}/${LINKS}`, fresh: false,
                label: `Řetězovka dne: ${pointsWord(summary.score)}, ${summary.links} z ${LINKS} článků${rank ? `, ${rank}. místo` : ''}` };
        }
        const more = extra ? { text: ' · Záchrana navíc ✓', label: ', máš Záchranu navíc' } : { text: '', label: '' };
        if (status === 'progress') return { text: `Článek ${step}/${LINKS}${more.text}`, fresh: false, label: `Řetězovka dne: rozehráno, článek ${step} z ${LINKS}${more.label}` };
        return { text: `${LINKS} článků${more.text}`, fresh: true, label: `Řetězovka dne: ${LINKS} článků, odpověď je začátkem další otázky${more.label}` };
    };

    // Úvod (poprvé): co Řetězovka je a pravidla
    const introHtml = ({ day }, h) => {
        const rule = (icon, text) => `<li class="flex items-start gap-2.5 rounded-2xl bg-white px-3 py-2 shadow-sm ring-1 ring-slate-200/70 short:py-1.5 dark:bg-slate-800/70 dark:ring-slate-700/70"><i data-lucide="${icon}" class="mt-0.5 h-4 w-4 shrink-0 text-gold-700 dark:text-gold-300"></i><span class="text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${text}</span></li>`;
        const demo = ['done', 'done', 'done', 'current', 'todo', 'todo', 'todo'];
        return `
            <div id="chain-intro" class="fade-in flex min-h-full w-full flex-col gap-2.5 bg-slate-50 p-4 short:gap-2 short:p-3 dark:bg-slate-900">
                <div class="${HERO} px-4 pb-3 pt-3 text-center short:pt-2">
                    ${h.uiArt(ART.intro, 'mx-auto h-16 w-16 short:h-12 short:w-12')}
                    <p class="mt-1 text-[11px] font-black uppercase tracking-widest text-gold-200">Řetězovka dne · ${esc(formatDay(day, true))}</p>
                    <h1 class="mt-0.5 text-xl font-black leading-tight max-[389px]:text-[17px]">Odpověď je začátkem další otázky</h1>
                    <div class="mx-auto mt-2 max-w-[16rem]" aria-hidden="true">${linkSvg(demo, { label: '' })}</div>
                </div>
                <ul class="flex flex-col gap-1.5">
                    ${rule('flag', `Řetěz má ${LINKS} článků a je dnes pro všechny stejný. Na každý článek odpovídáš výběrem ze čtyř možností, čas se nepočítá.`)}
                    ${rule('trophy', `Článek 1 dává 1 bod, článek 2 dva body, … článek ${LINKS} sedm bodů. Celý řetěz má ${MAX_SCORE} bodů.`)}
                    ${rule('zap', 'Špatná odpověď řetěz přetrhne a hra končí. Hraje se jen jednou za den.')}
                    ${rule('shield-check', 'Jednou za hru můžeš použít Záchranu: místo špatné odpovědi dostaneš jinou otázku na stejný článek, ale za 0 bodů.')}
                    ${rule('image', 'U otázky uvidíš fotku a pár vět o předchozí odpovědi, po odpovědi krátké vysvětlení.')}
                </ul>
                <div class="mt-auto flex flex-col gap-1.5 pt-1">
                    <button type="button" data-action="chain-start" class="${PRIMARY}"><i data-lucide="play" class="h-5 w-5"></i> Začít řetěz</button>
                </div>
            </div>`;
    };
    // Načítání: řetěz se skládá (data témat a výpočet řetězu)
    const loadingHtml = (h, text = 'Skládám dnešní řetěz') => `
        <div id="chain-loading" class="flex min-h-full flex-col items-center justify-center gap-3 bg-slate-50 p-6 text-center dark:bg-slate-900">
            ${h.uiArt(ART.intro, 'h-20 w-20')}
            <div class="chain-loading w-48" aria-hidden="true">${linkSvg(['done', 'done', 'done', 'done', 'done', 'done', 'done'])}</div>
            <p role="status" class="text-sm font-bold text-slate-600 dark:text-slate-300">${esc(text)}</p>
        </div>`;

    // Cesta nad otázkou: „Eiffelova věž → Paříž → Francie“; poslední uzel je začátek otázky
    const pathHtml = (names, { fresh = false } = {}) => `
        <ol data-chain-path aria-label="Cesta řetězu" class="mt-1 flex flex-wrap items-center gap-x-1 gap-y-1 text-[12px] font-bold leading-tight">
            ${names.map((name, i) => {
        const last = i === names.length - 1;
        return `${i ? '<li aria-hidden="true" class="text-gold-300/80">→</li>' : ''}<li data-chain-node="${i}" class="${last ? `rounded-lg bg-gold-300 px-1.5 py-0.5 font-black text-gold-950 shadow-sm${fresh ? ' chain-node-in' : ''}` : 'rounded-lg bg-white/10 px-1.5 py-0.5 text-gold-100'}">${esc(name)}</li>`;
    }).join('')}
        </ol>`;
    // Vodoznak v kartě otázky: dva velké zlaté články v rohu (jen ozdoba)
    const WATERMARK = '<svg aria-hidden="true" viewBox="0 0 120 70" class="chain-watermark pointer-events-none absolute -bottom-3 -right-4 h-24 w-40"><rect x="6" y="14" width="70" height="40" rx="20"/><rect x="48" y="27" width="66" height="14" rx="7"/></svg>';
    // Štítek Záchrany v záhlaví karty; extra = hráč má Záchranu navíc a jde ji v této hře použít (k připravené Záchraně „+1“, po použité
    // Záchraně štítek Záchrana navíc)
    const EXTRA_ICON = 'shield-plus';
    const rescueChip = (attempt, extra = false) => {
        if (!attempt.rescueUsed) {
            return `<span data-chain-rescue="ready"${extra ? ' data-chain-extra="ready"' : ''} class="flex shrink-0 items-center gap-1 rounded-full bg-gold-100 px-2 py-0.5 text-[11px] font-black text-gold-900 ring-1 ring-gold-300 dark:bg-gold-900/60 dark:text-gold-100 dark:ring-gold-700"><i data-lucide="shield-check" class="h-3.5 w-3.5"></i> Záchrana${extra
                ? '<span class="chain-extra-plus -mr-1 ml-0.5 rounded-full px-1 text-[10px] font-black leading-[1.35]" aria-hidden="true">+1</span><span class="sr-only"> a Záchrana navíc</span>' : ''}</span>`;
        }
        if (extra) return `<span data-chain-rescue="extra" class="chain-extra-chip flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-black"><i data-lucide="${EXTRA_ICON}" class="h-3.5 w-3.5"></i> Záchrana navíc</span>`;
        return '<span data-chain-rescue="used" class="flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold text-slate-500 ring-1 ring-slate-200 dark:text-slate-400 dark:ring-slate-700"><i data-lucide="shield-check" class="h-3.5 w-3.5"></i> Záchrana použita</span>';
    };
    // Předchozí odpověď (podmět otázky) na kartě: fotka z Commons, krátký zakrytý úvod z Wikipedie a po odpovědi vysvětlení vazby.
    // subject = { image, text } z app.js (chainSubject; bez sítě nic nebo jen popis z dat), explain = věta po odpovědi
    const subjectHtml = (from, subject, explain) => {
        const image = subject && subject.image ? subject.image : '';
        const text = subject && subject.text ? subject.text : '';
        if (!from || (!image && !text && !explain)) return '';
        const photo = image ? `<div class="chain-photo relative min-h-[3.5rem] w-[40%] max-w-[10rem] shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200/70 dark:bg-slate-700 dark:ring-slate-600"><img data-chain-photo src="${esc(image)}" alt="${esc(from.name)}" class="absolute inset-0 h-full w-full object-cover" decoding="async"></div>` : '';
        const body = explain
            ? `<p data-chain-explain class="chain-explain rounded-xl bg-emerald-50 px-2.5 py-1.5 text-[13px] font-bold leading-snug text-emerald-900 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-100 dark:ring-emerald-800">${esc(explain)}</p>`
            : `<p data-chain-intro class="chain-intro text-[12.5px] font-semibold leading-snug text-slate-600 short:text-[12px] dark:text-slate-300">${esc(text)}</p>`;
        return `<div data-chain-subject class="flex min-h-0 flex-1 gap-2.5">${photo}<div data-chain-column class="flex min-w-0 flex-1 flex-col justify-center gap-1 overflow-hidden">
            <p data-chain-label class="flex min-w-0 items-start gap-1 text-[10.5px] font-black uppercase leading-tight tracking-widest text-slate-500 dark:text-slate-400"><i data-lucide="${iconFor(from.kind)}" class="mt-px h-3 w-3 shrink-0"></i><span class="min-w-0">${esc(from.name)}</span></p>
            ${body}</div></div>`;
    };
    // Karta otázky (vykreslí se i znovu sama, když dorazí fotka a úvod)
    const cardHtml = (view) => {
        const { attempt, ask } = view;
        const summary = summaryOf(attempt);
        const k = ask ? ask.k : Math.min(LINKS, summary.links + 1);
        const rescue = ask && ask.rescue;
        // Záchranná otázka Záchrany navíc (pomůcka, blok 37)
        const extra = Boolean(rescue && attempt.pending && attempt.pending.extra);
        const source = rescue || (ask ? ask.question : null);
        const subject = source ? subjectHtml(source.from, view.subject, view.explain && source.explain ? source.explain : '') : '';
        return `
                <section id="chain-question" class="chain-card relative flex min-h-[6rem] flex-1 flex-col gap-1.5 overflow-hidden rounded-[1.4rem] bg-white p-3 shadow-sm ring-1 ${rescue ? 'ring-2 ring-gold-500 dark:ring-gold-400' : 'ring-slate-200/70 dark:ring-slate-700/70'} dark:bg-slate-800/70">
                    <div class="flex items-center justify-between gap-2">
                        <p class="flex min-w-0 items-center gap-1.5 text-[11px] font-black uppercase tracking-widest ${rescue ? 'text-gold-800 dark:text-gold-300' : 'text-slate-500 dark:text-slate-400'}">
                            <i data-lucide="${extra ? EXTRA_ICON : rescue ? 'shield-check' : iconFor(source ? source.from.kind : '')}" class="h-3.5 w-3.5 shrink-0"></i>
                            <span>${extra ? 'Záchrana navíc · za 0 bodů' : rescue ? 'Záchrana · za 0 bodů' : view.practice ? `Článek ${k}` : `Článek ${k} · za ${pointsWord(k)}`}</span>
                        </p>
                        ${rescue ? '' : rescueChip(attempt, Boolean(view.extraReady))}
                    </div>
                    ${subject}
                    <div class="relative flex ${subject ? 'shrink-0' : 'flex-1'} items-center"><h2 data-chain-text class="${subject ? 'text-[17px] short:text-[15.5px]' : 'text-[18px] short:text-[16.5px]'} font-black leading-snug text-slate-900 dark:text-white">${esc(source ? source.text : '')}</h2></div>
                    ${WATERMARK}
                </section>`;
    };
    // Obrazovka hry: view = { practice, attempt, ask (otázka na obrazovce), phase ('ask' | 'right' | 'wrong' | 'decide' | 'broken'), fresh (článek, který zacvakl),
    // subject (fotka a úvod předchozí odpovědi), explain (po správné odpovědi vysvětlení vazby) }
    const playHtml = (view) => {
        const { attempt, ask } = view;
        const summary = summaryOf(attempt);
        const rescue = ask && ask.rescue;
        const source = rescue || (ask ? ask.question : null);
        const names = [attempt.chain.start.name, ...attempt.results.filter(row => row.correct).map(row => attempt.chain.questions[row.k - 1].to.name)];
        const header = view.practice ? 'Cvičná řetězovka' : attempt.archive ? `Archiv · ${formatDay(attempt.day)}` : `Řetězovka dne · ${formatDay(attempt.day)}`;
        const status = view.practice ? `${summary.links}/${LINKS} článků` : `${summary.links}/${LINKS} · ${pointsWord(summary.score)}`;
        const options = source ? source.options.map((option, index) => `
            <button type="button" data-action="chain-choice" data-id="${esc(option.id)}" data-index="${index}" class="chain-option btn-3d-light flex min-h-[3.25rem] w-full shrink-0 items-center justify-center rounded-2xl bg-white px-3 py-2 text-center text-[16px] font-bold leading-tight text-slate-800 short:min-h-[2.75rem] short:py-1.5 short:text-[15px] dark:bg-slate-800 dark:text-slate-100">${esc(option.name)}</button>`).join('') : '';
        return `
            <div id="chain-screen" data-chain-phase="${esc(view.phase)}" class="flex min-h-full w-full flex-col gap-2.5 bg-slate-50 p-3 pb-4 short:gap-2 dark:bg-slate-900">
                <div class="${HERO} shrink-0 px-3 pb-2.5 pt-2">
                    <div class="flex items-center justify-between gap-2">
                        <p class="min-w-0 text-[11px] font-black uppercase tracking-widest text-gold-200">${esc(header)}</p>
                        <p data-chain-status class="shrink-0 text-right text-[12px] font-black leading-tight text-white">${esc(status)}</p>
                    </div>
                    <div data-chain-strip class="mt-1${view.panel ? ' chain-still' : ''}">${linkSvg(stripStates(attempt, view), { fresh: view.fresh ?? -1, label: stripLabel(attempt) })}</div>
                    ${pathHtml(names, { fresh: view.fresh >= 0 })}
                </div>
                ${cardHtml(view)}
                <div id="chain-options" class="flex shrink-0 flex-col gap-2 short:gap-1.5">${options}</div>
                <div id="chain-panel" class="hidden shrink-0"></div>
            </div>`;
    };
    // Panel po špatné odpovědi: rozhodnutí o Záchraně, nebo přetržený řetěz se správnou odpovědí
    // Správná odpověď článku, kterou jde ukázat hned po chybě: jen když se Záchrana ptá na jinou odpověď (bez Záchrany ji ukáže brokenHtml)
    const revealableAnswer = (question) => (question && question.rescue && !question.rescue.same ? question.options[question.answer].name : '');
    // correctName = správná odpověď, když ji jde ukázat hned (Záchrana se ptá jinak); u Záchrany se stejnou odpovědí (rescue.same)
    // by ji prozradila, ukáže se až po Záchraně (v cestě řetězu) nebo po ukončení
    // extra = nabídka pomůcky Záchrana navíc (Záchrana už je použitá; seal = pečeť pomůcky z app.js, jinak ikona)
    const decideHtml = ({ chosenName, practice, correctName = '', extra = false, seal = '' }) => `
        <div data-chain-decide${extra ? ' data-chain-decide-extra' : ''} role="alert" class="chain-panel-in flex flex-col gap-2 rounded-[1.4rem] bg-white p-3 shadow-sm ring-2 ring-rose-300 dark:bg-slate-800 dark:ring-rose-700">
            <p class="flex items-center gap-2 text-base font-black text-rose-700 dark:text-rose-300"><i data-lucide="zap" class="h-5 w-5"></i> Řetěz praská!</p>
            <p class="text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200">„${esc(chosenName)}“ to není.${correctName ? ` Správně bylo: <b data-chain-correct class="text-slate-900 dark:text-white">${esc(correctName)}</b>.` : ` Správnou odpověď uvidíš po ${extra ? 'Záchraně navíc' : 'Záchraně'}, nebo když řetěz ukončíš.`} ${extra
        ? 'Záchrana už je použitá, máš ale pomůcku Záchrana navíc: dostaneš jinou otázku na stejný článek. Když ji zodpovíš, řetěz drží dál, článek je ale za 0 bodů.'
        : `Máš ale jednu Záchranu: dostaneš jinou otázku na stejný článek. Když ji zodpovíš, řetěz drží dál${practice ? '' : ', článek je ale za 0 bodů'}.`}</p>
            ${extra
        ? `<button type="button" data-action="chain-rescue" data-chain-extra-use class="chain-extra-use flex w-full items-center justify-center gap-2 rounded-2xl btn-3d px-4 py-2.5 text-base font-black disabled:opacity-60">${seal || `<i data-lucide="${EXTRA_ICON}" class="h-5 w-5"></i>`} Použít Záchranu navíc</button>`
        : '<button type="button" data-action="chain-rescue" class="flex w-full items-center justify-center gap-2 rounded-2xl btn-3d bg-gold-700 px-4 py-3 text-base font-black text-white"><i data-lucide="shield-check" class="h-5 w-5"></i> Použít Záchranu</button>'}
            <button type="button" data-action="chain-giveup" class="${SECONDARY} w-full"><i data-lucide="x" class="h-4 w-4 shrink-0"></i> Ukončit řetěz</button>
        </div>`;
    // firstName = správná odpověď původní otázky, když Záchrana měla jinou (jinak ji ukazuje correctName)
    const brokenHtml = ({ correctName, k, practice, explain = '', firstName = '' }) => `
        <div data-chain-broken role="alert" class="chain-panel-in flex flex-col gap-2 rounded-[1.4rem] bg-white p-3 shadow-sm ring-2 ring-rose-300 dark:bg-slate-800 dark:ring-rose-700">
            <p class="flex items-center gap-2 text-base font-black text-rose-700 dark:text-rose-300"><i data-lucide="zap" class="h-5 w-5"></i> Řetěz se přetrhl na ${k}. článku</p>
            <p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Správně bylo: <b class="text-slate-900 dark:text-white">${esc(correctName)}</b></p>
            ${firstName && firstName !== correctName ? `<p data-chain-first class="text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">U původní otázky: <b class="text-slate-900 dark:text-white">${esc(firstName)}</b></p>` : ''}
            ${explain ? `<p data-chain-explain class="text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(explain)}</p>` : ''}
            <button type="button" data-action="chain-result" class="${PRIMARY}"><i data-lucide="list-ordered" class="h-5 w-5"></i> ${practice ? 'Celý řetěz' : 'Výsledek'}</button>
        </div>`;

    // Výsledek: řetěz, body, sdílení, pořadí dne (přihlášený) a cvičná řetězovka
    const resultRows = (attempt) => {
        const rows = attempt.chain.questions.map((question, i) => {
            const row = attempt.results.find(entry => entry.k === i + 1);
            const state = row ? (row.correct ? (row.rescued ? 'rescued' : 'done') : 'broken') : 'todo';
            const saved = row && row.extra ? 'Záchrana navíc' : 'Záchrana';
            const points = !row ? '' : row.correct ? (row.rescued ? saved : `+${row.points}`) : '💥';
            const tone = state === 'broken' ? 'text-rose-700 dark:text-rose-300' : state === 'todo' ? 'text-slate-500 dark:text-slate-400' : 'text-slate-800 dark:text-slate-100';
            const label = `${i + 1}. článek: ${question.to.name}${state === 'broken' ? ', tady se řetěz přetrhl' : state === 'todo' ? ', nedohráno' : state === 'rescued' ? `, ${saved}` : `, ${pointsWord(row.points)}`}`;
            return `<li><button type="button" data-action="chain-step" data-k="${i + 1}" aria-label="${esc(label)}" class="flex min-h-[1.9rem] w-full items-center gap-2 rounded-xl px-1.5 text-left short:min-h-[1.75rem]">
                <span aria-hidden="true" class="chain-dot chain-dot-${state} flex h-[1.4rem] w-[1.4rem] shrink-0 items-center justify-center rounded-full text-[11px] font-black">${i + 1}</span>
                <span class="min-w-0 flex-1 text-[13.5px] font-bold leading-tight ${tone}">${esc(question.to.name)}</span>
                <span aria-hidden="true" class="shrink-0 text-[12px] font-black ${state === 'rescued' ? 'text-gold-800 dark:text-gold-300' : state === 'done' ? 'text-emerald-700 dark:text-emerald-300' : tone}">${state === 'broken' ? '<img src="icons/topics/clanek-prasknuty.webp" alt="" class="h-6 w-6 object-contain">' : esc(points)}</span>
            </button></li>`;
        });
        return `<ol data-chain-rows class="flex flex-col">
            <li class="flex min-h-[1.75rem] items-center gap-2 px-1.5"><span aria-hidden="true" class="flex h-[1.4rem] w-[1.4rem] shrink-0 items-center justify-center rounded-full bg-gold-200 text-gold-900 dark:bg-gold-800 dark:text-gold-100"><i data-lucide="flag" class="h-3 w-3"></i></span><span class="min-w-0 flex-1 text-[13.5px] font-bold leading-tight text-slate-600 dark:text-slate-300">${esc(attempt.chain.start.name)}</span><span class="shrink-0 text-[11px] font-bold text-slate-500 dark:text-slate-400">začátek</span></li>
            ${rows.join('')}
        </ol>`;
    };
    // Pořadí dne: stats = null (načítá se), false (nedostupné), { players, full_pct, best, me } – podrobné pořadí v okně (chain-ranking)
    // archive = minulý den z archivu: jen jak hráli ostatní (výsledek z archivu se do pořadí nepočítá)
    const statsHtml = ({ stats, guest, canLogin, archive = false }) => {
        let body;
        if (guest) {
            body = `<p class="min-w-0 flex-1 text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${canLogin ? (archive ? 'Po přihlášení uvidíš, jak ten den hráli ostatní.' : 'Po přihlášení uvidíš své pořadí dne a kolik hráčů dalo celý řetěz.') : 'Pořadí dne je jen pro přihlášené hráče.'}</p>${canLogin ? `<button type="button" data-action="chain-login" class="${SECONDARY} shrink-0"><i data-lucide="log-in" class="h-4 w-4"></i> Přihlásit se</button>` : ''}`;
        } else if (stats === null || stats === undefined) body = '<p class="min-w-0 flex-1 text-[12.5px] font-semibold text-slate-500 dark:text-slate-400">Načítám pořadí dne</p>';
        else if (stats === false) body = '<p class="min-w-0 flex-1 text-[12.5px] font-semibold text-slate-500 dark:text-slate-400">Pořadí dne teď není k dispozici.</p>';
        else if (archive && !stats.players) body = '<p data-chain-community class="min-w-0 flex-1 text-[12.5px] font-semibold text-slate-500 dark:text-slate-400">Ten den nikdo z hráčů nehrál.</p>';
        else {
            const me = stats.me && stats.me.rank ? `<b class="text-slate-900 dark:text-white">${stats.me.rank}. místo</b> z ${stats.players}` : esc(playersWord(stats.players));
            body = `<p data-chain-community class="min-w-0 flex-1 text-[12.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${me} · celý řetěz dalo ${stats.full_pct} % · nejlepší ${esc(pointsWord(stats.best))}</p>
                <button type="button" data-action="chain-ranking" class="${SECONDARY} shrink-0"><i data-lucide="list-ordered" class="h-4 w-4"></i> Pořadí</button>`;
        }
        return `<section id="chain-stats" class="flex shrink-0 items-center gap-2 rounded-2xl bg-white px-3 py-1.5 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800/70 dark:ring-slate-700/70">${body}</section>`;
    };
    // view = { attempt, practice, xp, stats, guest, canLogin, pending (výsledek čeká na odeslání) }
    const resultHtml = (view, h) => {
        const { attempt } = view;
        const summary = summaryOf(attempt);
        const kicker = view.practice ? 'Cvičná řetězovka' : attempt.archive ? `Archiv · ${formatDay(attempt.day)}` : `Řetězovka dne · ${formatDay(attempt.day)}`;
        const headline = view.practice ? `${summary.links}/${LINKS} článků` : pointsWord(summary.score);
        const detail = view.practice ? (summary.full ? 'Celý řetěz!' : 'Řetěz se přetrhl') : `${summary.links}/${LINKS} článků${rescueNote(summary)}`;
        const round = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25 transition-transform active:scale-95';
        return `
            <div id="chain-result" data-chain-full="${summary.full}" class="fade-in flex min-h-full w-full flex-col gap-2 bg-slate-50 p-3 pb-4 dark:bg-slate-900">
                <div class="${HERO} shrink-0 px-3 pb-2 pt-2">
                    <div class="flex items-center gap-2.5">
                        ${h.uiArt(summary.full ? ART.full : summary.links >= 3 ? `sova-${poseFor(summary)}` : ART.broken, 'h-14 w-14 -my-1 short:h-12 short:w-12')}
                        <div class="min-w-0 flex-1">
                            <p class="text-[11px] font-black uppercase tracking-widest text-gold-200">${esc(kicker)}</p>
                            <p data-chain-score class="text-[26px] font-black leading-tight short:text-[23px]">${esc(headline)}</p>
                            <p class="text-[12.5px] font-bold leading-tight text-gold-100">${esc(detail)}</p>
                        </div>
                        ${view.practice || attempt.archive ? '' : `<div class="flex shrink-0 flex-col gap-1.5">
                            <button type="button" data-action="chain-share" aria-label="Sdílet výsledek" title="Sdílet výsledek" class="${round}"><i data-lucide="share-2" class="h-4 w-4"></i></button>
                            <button type="button" data-action="chain-share-image" aria-label="Sdílet obrázek" title="Sdílet obrázek" class="${round}"><i data-lucide="image" class="h-4 w-4"></i></button>
                        </div>`}
                    </div>
                    <div class="mt-1.5">${linkSvg(stripStates(attempt, { phase: 'result' }), { label: stripLabel(attempt) })}</div>
                    ${view.xp ? h.xpLine(view.xp) : ''}
                    ${attempt.archive && view.xp && view.xp.note ? `<p data-archiv-note class="mt-0.5 text-[12px] font-semibold text-gold-100">${esc(view.xp.note)}</p>` : ''}
                    ${view.pending ? '<p class="mt-1 text-[12px] font-semibold text-gold-100">Výsledek čeká na odeslání, zkusím to znovu.</p>' : ''}
                </div>
                <section class="shrink-0 rounded-[1.4rem] bg-white p-1 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800/70 dark:ring-slate-700/70" aria-label="Celý řetěz">${resultRows(attempt)}</section>
                ${view.practice ? '' : statsHtml({ ...view, archive: Boolean(attempt.archive) })}
                <div class="mt-auto grid shrink-0 grid-cols-2 gap-2">
                    ${attempt.archive ? `<button type="button" data-action="archiv-back" data-archiv-day="${esc(attempt.day)}" class="${SECONDARY} py-3"><i data-lucide="calendar-range" class="h-4 w-4 shrink-0"></i> Archiv</button>`
                        : `<button type="button" data-action="chain-practice" class="${SECONDARY} py-3"><i data-lucide="repeat" class="h-4 w-4 shrink-0"></i> ${view.practice ? 'Další cvičná' : 'Cvičná řetězovka'}</button>`}
                    <button type="button" data-action="chain-home" class="flex min-w-0 items-center justify-center gap-1.5 rounded-2xl btn-3d bg-brand-700 px-2 py-3 text-sm font-black text-white"><i data-lucide="house" class="h-4 w-4 shrink-0"></i> Zpět domů</button>
                </div>
            </div>`;
    };
    // Okno s článkem (klepnutí na řádek výsledku): otázka, možnosti, správná odpověď a co hráč zvolil; zavírá se křížkem v nadpisu okna (bez velkého Zavřít)
    const stepHtml = (attempt, k) => {
        const question = attempt.chain.questions[k - 1];
        const row = attempt.results.find(entry => entry.k === k);
        if (!question) return '';
        const correct = question.options[question.answer];
        const chosen = row && !row.rescued && row.chosen ? row.chosen : attempt.pending && attempt.pending.k === k ? attempt.pending.chosen : '';
        const wrongPick = row && !row.correct && !row.rescued ? row.chosen : '';
        const option = (item) => {
            const right = item.id === correct.id;
            const wrong = item.id === (wrongPick || (row && row.rescued ? '' : chosen && chosen !== correct.id ? chosen : ''));
            return `<li class="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[14px] font-bold ${right ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-200 dark:ring-emerald-700' : wrong ? 'bg-rose-50 text-rose-800 ring-1 ring-rose-300 dark:bg-rose-950/50 dark:text-rose-200 dark:ring-rose-700' : 'text-slate-700 dark:text-slate-200'}"><i data-lucide="${right ? 'check' : wrong ? 'x' : 'minus'}" class="h-4 w-4 shrink-0"></i>${esc(item.name)}</li>`;
        };
        const saved = row && row.extra ? 'Záchrana navíc' : 'Záchrana';
        const verdict = !row ? 'Na tenhle článek už nedošlo.' : row.rescued ? (row.correct ? `Zachráněno ${row.extra ? 'Záchranou navíc' : 'Záchranou'}, za 0 bodů.` : `${saved} nevyšla, tady se řetěz přetrhl.`) : row.correct ? `Správně, ${pointsWord(row.points)}.` : 'Tady se řetěz přetrhl.';
        return `
            <div data-chain-step="${k}" class="flex flex-col gap-2.5">
                <p class="${LABEL}">${esc(question.from.name)} → ${esc(question.to.name)}</p>
                <p class="text-[16px] font-black leading-snug text-slate-900 dark:text-white">${esc(question.text)}</p>
                <ul class="flex flex-col gap-1">${question.options.map(option).join('')}</ul>
                ${question.explain && row ? `<p data-chain-explain class="rounded-xl bg-emerald-50 px-2.5 py-1.5 text-[13px] font-bold leading-snug text-emerald-900 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-100 dark:ring-emerald-800">${esc(question.explain)}</p>` : ''}
                <p class="text-[13px] font-semibold text-slate-600 dark:text-slate-300">${esc(verdict)}</p>
            </div>`;
    };
    // Okno s pořadím dne (nejlepší hráči a moje místo, 1. až 3. místo s medailí z medaile.js); stejně jako okno článku se zavírá křížkem
    // v nadpisu okna
    const rankingHtml = (stats, h) => {
        if (!stats || !Array.isArray(stats.top)) return '<p class="text-sm font-semibold text-slate-500 dark:text-slate-400">Pořadí se nepodařilo načíst.</p>';
        const row = (entry) => { const lost = Math.max(0, triangle(entry.links || 0) - (entry.score || 0)); return `<li data-chain-row="${esc(entry.id)}" class="flex items-center gap-2 rounded-xl px-1.5 py-1 ${entry.me ? 'bg-gold-50 ring-1 ring-gold-300 dark:bg-gold-950/50 dark:ring-gold-700' : ''}"><span class="w-6 shrink-0 text-center text-[12px] font-black text-slate-500 dark:text-slate-400">${Medaile ? Medaile.html(entry.rank, { me: entry.me }) : `${entry.rank}.`}</span>${h.avatarHtml ? h.avatarHtml(entry, 'h-7 w-7 text-sm', !entry.me) : ''}<span class="flex min-w-0 flex-1 flex-col"><span data-player-name class="wrap-anywhere text-[13px] font-bold leading-tight text-slate-800 dark:text-slate-100">${esc(entry.display_name || 'Hráč')}${entry.me ? ' (ty)' : ''}</span><span data-chain-links class="wrap-anywhere text-[11px] font-semibold leading-tight text-slate-500 dark:text-slate-400">${esc(`${linksWord(entry.links)} z ${LINKS}`)}${lost > 0 ? ` · Záchrana −${esc(pointsWord(lost))}` : ''}</span></span><span class="shrink-0 text-right text-[13px] font-black text-slate-700 dark:text-slate-200">${esc(pointsWord(entry.score))}</span></li>`; };
        const mine = stats.me && stats.me.rank && !stats.top.some(entry => entry.me) ? `<li aria-hidden="true" class="text-center text-sm font-black leading-none text-slate-400">⋯</li>${row({ ...stats.me, ...(h.meRow || {}), me: true })}` : '';
        return `
            <div data-chain-ranking class="flex flex-col gap-2">
                <p class="text-[13px] font-semibold text-slate-600 dark:text-slate-300">${esc(playersWord(stats.players))} · celý řetěz ${stats.full_pct} % · nejlepší ${esc(pointsWord(stats.best))}</p>
                ${stats.top.length ? `<ol class="flex flex-col gap-1">${stats.top.map(row).join('')}${mine}</ol>` : '<p class="text-sm font-semibold text-slate-500 dark:text-slate-400">Zatím nikdo nedohrál.</p>'}
            </div>`;
    };

    // --- Ovladač obrazovek (jen v prohlížeči): app.js předá pomocné funkce a napojí akce data-action="chain-…" ---
    // deps = { appContent, setScreen, getScreen, renderHome, renderIcons, updateControlsUI, closePlaceInfo, showToast, showDialog, closeDialog,
    // uiArt, specialTile, avatarHtml, xpLine, meRow, loadTopic, loadCountries, readJson, writeJson, signedUser, social, auth, startLogin,
    // shareCard, shareImageCounted, robeNow, appUrl, appName, awardXp, sound, isLoading, loadExtra (data/retezovka.json), loadScript (chain-legacy.js
    // pro dny před NEW_FROM), chainSubject ({ source, later, photo } → { image, text }: fotka a zakrytý úvod předchozí odpovědi),
    // pomůcka Záchrana navíc (blok 37): rescueStock (zásoba, null = nevíme), loadItems (načte zásobu), useRescueItem (den → použití na serveru,
    // null = databáze ji nezná), dropRescueItem (zásoba je prázdná), itemSeal (třídy → pečeť), itemGranted (zisk za milník Řetězovky) }
    // Měření (scripts/measure-denni.mjs): úsek jako performance.measure „mudrlant:<název>“
    const perfNow = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    const perfSpan = (name, start) => { try { performance.measure(`mudrlant:${name}`, { start, end: perfNow() }); } catch (e) { /* bez Performance API */ } };
    const createController = (deps) => {
        let graphPromise = null;
        let attempt = null; // hraný pokus (dnešní nebo cvičný)
        let practice = null; // cvičný pokus (jen v paměti, bez bodů a statistik)
        let busy = false;
        let opening = false;
        let stats = null; // { day, value } – pořadí dne ze serveru (null = načítá se, false = nedostupné)
        let checked = ''; // den, kdy se na úvodu ověřilo, jestli přihlášený hráč nedohrál jinde
        const timers = new Set();
        const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
        const stopTimers = () => { timers.forEach(id => clearTimeout(id)); timers.clear(); };
        const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        const today = () => pragueDay();
        const user = () => deps.signedUser();
        const ranked = () => Boolean(deps.social && deps.social.chainSubmit && deps.auth && deps.auth.isConfigured() && user());
        const load = () => parseState(deps.readJson(KEY));
        const save = (state) => deps.writeJson(KEY, state);
        const ownerOk = (entry) => entry && (entry.owner === 'host' || (user() && entry.owner === user().id));
        // Záchrana navíc: hráč ji má (zásoba ze serveru) a jde ji v tomto pokusu použít (přihlášený vlastník dnešní hry, ne cvičná, ještě nepoužitá)
        const extraHeld = () => Boolean(ranked() && deps.rescueStock && (deps.rescueStock() || 0) > 0);
        const extraReady = (entry = attempt) => Boolean(entry && !entry.practice && !entry.archive && !entry.extraUsed && extraHeld() && entry.owner === user().id);
        const extraSeal = (cls = 'h-7 w-7 -my-1') => (deps.itemSeal ? deps.itemSeal(cls) : '');
        // Dnešní pokus tohoto hráče (host = pokus zařízení; přihlášený si hostovský převezme)
        const todayAttempt = (state = load()) => (state.attempt && state.attempt.day === today() && ownerOk(state.attempt) ? state.attempt : null);
        // Pokus z archivu (minulý den, attempt.archive) se neukládá: dnešní pokus zůstane
        const store = (entry) => {
            if (!entry || entry.practice || entry.archive) return;
            const state = load();
            state.attempt = entry;
            save(state);
        };
        const helpers = () => ({ uiArt: deps.uiArt, avatarHtml: deps.avatarHtml, xpLine: (xp) => deps.xpLine(xp, 'text-gold-100'), meRow: deps.meRow ? deps.meRow() : {} });
        const show = (html) => {
            deps.setScreen('chain');
            deps.closePlaceInfo();
            deps.appContent.innerHTML = html;
            deps.renderIcons(deps.appContent);
            deps.appContent.scrollTo(0, 0);
            deps.updateControlsUI();
        };

        // Graf ze všech témat řetězu a vazeb z Wikidat (data/retezovka.json); načte se jednou za spuštění aplikace. Všechno musí být k dispozici,
        // jinak by řetěz dne vyšel jinak než ostatním (bez dat se Řetězovka nenačte, jako když chybí téma). Položky se berou tak, jak byly
        // ve hraný den (core.itemsAsOf: změna úrovní známosti platí od svého dne), takže graf je jeden na každou takovou verzi dat.
        // Témata podle dne (sourcesFor: dny před TOPICS_FROM bez Techniky a Jídla)
        let sourcesPromise = null;
        const graphs = new Map();
        // Kalendář řetězů (data/retezovka-kalendar.json): načte se spolu s daty, bez něj se Řetězovka nenačte (řetěz dne by vyšel jinak)
        let calendar = null;
        const listIds = typeof WeakMap === 'function' ? new WeakMap() : null;
        let nextListId = 0;
        const listId = (list) => { if (!listIds) return 0; if (!listIds.has(list)) listIds.set(list, ++nextListId); return listIds.get(list); };
        const graph = (day = today()) => {
            const topics = sourcesFor(day);
            if (!sourcesPromise || sourcesPromise.topics.length < topics.length) {
                const promise = Promise.all([Promise.all(topics.map(id => deps.loadTopic(id))), deps.loadCountries(), deps.loadExtra ? deps.loadExtra() : null,
                    deps.loadCalendar ? deps.loadCalendar() : null])
                    .catch(error => { if (sourcesPromise === promise) sourcesPromise = null; throw error; });
                promise.topics = topics;
                sourcesPromise = promise;
            }
            return sourcesPromise.then(([loaded, countries, extra, loadedCalendar]) => {
                calendar = loadedCalendar || null;
                const contexts = loaded.slice(0, topics.length);
                const lists = contexts.map(ctx => (core.itemsAsOf ? core.itemsAsOf(ctx.items, day) : ctx.items));
                // (graf dnů před VARIETY_FROM je bez pestrosti; cvičná řetězovka si variantu s pestrostí postaví sama, practiceChain)
                const key = `${versionFor(day)}:${topics.length}:${lists.map(listId).join(',')}`;
                if (!graphs.has(key)) {
                    const started = perfNow();
                    graphs.set(key, buildGraph(Object.fromEntries(lists.map((items, i) => [topics[i], items])), countries, extra, graphOptionsFor(day)));
                    perfSpan('graf', started);
                }
                return graphs.get(key);
            });
        };
        // Den před NEW_FROM (řetěz dne, který už někdo hrál původním generátorem): chain-legacy.js se načte až teď a graf z jeho témat
        const legacyChain = async (day) => {
            if (!legacy() && deps.loadScript) await deps.loadScript('chain-legacy.js');
            const old = legacy();
            if (!old) throw new Error('Původní generátor Řetězovky se nepodařilo načíst');
            const [contexts, countries, freeze] = await Promise.all([Promise.all(old.SOURCES.map(id => deps.loadTopic(id))), deps.loadCountries(),
                deps.loadLegacyFreeze ? deps.loadLegacyFreeze() : null]);
            await new Promise(resolve => setTimeout(resolve, 30));
            return legacyDailyChain(Object.fromEntries(contexts.map((ctx, i) => [old.SOURCES[i], ctx.items])), countries, day, freeze);
        };
        // Den od chain-hotove.js FROM: řetěz se přečte z předem sestaveného souboru měsíce. Bez něj se nic neskládá (vyšel by jiný řetěz než
        // ostatním), hráč dostane hlášku. Koncem měsíce se potichu stáhne i další měsíc, ať jde hrát i bez internetu
        const readyChain = async (day) => {
            const chain = cleanChain(hotove.read(await deps.loadReady(hotove.partOf(day)), day));
            const next = hotove.nextPart(today());
            if (next) Promise.resolve().then(() => deps.loadReady(next)).catch(() => {});
            return chain;
        };
        // Řetěz dne: jednou spočítaný se pamatuje (cache), ať se při každém otevření nepočítá znovu. Řetěz uložený na serveru (zamrzlé denní
        // módy, schéma 33: deps.frozenChain) má přednost – je to přesně ten, který hrál první hráč dne, i když má toto zařízení jiná data
        // (nová verze aplikace během dne); jinak se postaví ze dat a uloží (deps.claimChain vrátí platný, první uložený)
        const dayChain = async (day) => {
            const state = load();
            if (state.cache && state.cache.day === day) { const cached = cleanChain(state.cache.chain); if (cached) return cached; }
            let chain = null;
            if (!isLegacyDay(day) && deps.frozenChain) chain = cleanChain(await deps.frozenChain(day).catch(() => null));
            if (!chain && isLegacyDay(day)) chain = await legacyChain(day);
            else if (!chain) {
                if (hotove.covers(day)) chain = await readyChain(day);
                else {
                    const built = await graph(day);
                    // Výpočet chvíli trvá: nejdřív se nechá vykreslit načítání
                    await new Promise(resolve => setTimeout(resolve, 30));
                    const started = perfNow();
                    chain = dailyChain(built, day, calendar);
                    perfSpan('retez-dne', started);
                }
                if (chain && deps.claimChain) chain = cleanChain(await deps.claimChain(day, chain).catch(() => null)) || chain;
            }
            if (!chain) throw new Error('Řetěz dne se nepodařilo sestavit');
            const fresh = load();
            fresh.cache = { day, chain };
            save(fresh);
            return chain;
        };
        // Řetěz minulého dne pro archiv: jen čtení (uložený na serveru, starší dny z původního generátoru, jinak z dat); nic se neukládá
        // na server ani do mezipaměti dnešního řetězu
        const archiveChain = async (day) => {
            let chain = null;
            if (!isLegacyDay(day) && deps.frozenChain) chain = cleanChain(await deps.frozenChain(day).catch(() => null));
            if (!chain && isLegacyDay(day)) chain = await legacyChain(day);
            else if (!chain && hotove.covers(day)) chain = await readyChain(day);
            else if (!chain) {
                const built = await graph(day);
                await new Promise(resolve => setTimeout(resolve, 30));
                chain = dailyChain(built, day, calendar);
            }
            if (!chain) throw new Error('Řetěz toho dne se nepodařilo sestavit');
            return chain;
        };
        // Fotka a úvod předchozí odpovědi (app.js chainSubject: Wikipedie a Commons s časovým limitem, bez sítě popis z dat nebo nic).
        // Pamatuje se po otázce; otázka se ukáže hned a obsah se do karty doplní, až dorazí (hra na něj nikdy nečeká)
        const SUBJECT_TIMEOUT = 4500;
        const subjects = new Map();
        const subjectKey = (ask) => (ask ? `${attempt ? attempt.chain.seed : ''}|${ask.k}|${ask.rescue ? `r:${ask.rescue.from.id}` : ask.question.from.id}` : '');
        const subjectSource = (ask) => {
            if (!ask) return null;
            if (ask.rescue) return { ...ask.rescue, mask: [] };
            return ask.question;
        };
        const requestSubject = (ask) => {
            const key = subjectKey(ask);
            if (!key || subjects.has(key) || !deps.chainSubject) return;
            subjects.set(key, null);
            const source = subjectSource(ask);
            // Odpovědi pozdějších článků (úvod je nesmí prozradit dopředu); začátek a dřívější odpovědi jsou na obrazovce
            const later = attempt.chain.questions.slice(ask.k).map(question => question.to.name);
            let timer = null;
            Promise.race([Promise.resolve().then(() => deps.chainSubject({ source, later, photo: source.photo !== false })), new Promise(resolve => { timer = setTimeout(() => resolve(null), SUBJECT_TIMEOUT); })])
                .catch(() => null)
                .then(info => {
                    clearTimeout(timer);
                    const value = info && (info.image || info.text) ? { image: info.image || '', text: info.text || '' } : null;
                    subjects.set(key, value);
                    if (!value || deps.getScreen() !== 'chain' || !current || subjectKey(current.ask) !== key) return;
                    paintCard();
                });
        };

        // --- Úvod ---
        const homeView = () => {
            const entry = todayAttempt();
            if (!entry) {
                const server = stats && stats.day === today() && stats.value && stats.value.me;
                if (server) return { status: 'done', summary: { links: server.links, score: server.score }, rank: server.rank || null };
                return { status: 'new' };
            }
            const summary = summaryOf(entry);
            if (entry.done) return { status: 'done', summary, rank: entry.rank ? entry.rank.rank : null };
            return { status: entry.results.length || entry.pending ? 'progress' : 'new', step: nextLink(entry) };
        };
        const homeTileHtml = () => {
            const view = homeView();
            const tile = homeTile({ ...view, extra: view.status !== 'done' && extraHeld() });
            return deps.specialTile({ id: 'chain-card', action: 'chain-open', art: ART.tile, title: 'Řetězovka', text: tile.text, label: tile.label,
                dot: tile.fresh ? 'data-chain-new' : '', attrs: `data-chain-status="${view.status}"`, done: view.status === 'done', cta: view.status === 'progress' ? 'Hrát dál' : 'Hrát' });
        };
        // Řádky dnešních výzev překresluje app.js společně (zvýrazněný řádek a počet hotových závisí na všech)
        const paintTile = () => { if (deps.getScreen() === 'home' && deps.paintHome) deps.paintHome(); };
        // Přihlášený hráč bez dnešního pokusu v zařízení: nedohrál Řetězovku jinde? (jednou za den a spuštění). K tomu zásoba pomůcek
        // (Záchrana navíc na dlaždici)
        let itemsChecked = false;
        const refresh = async () => {
            if (ranked() && !itemsChecked && deps.loadItems) {
                itemsChecked = true;
                deps.loadItems().then(() => paintTile()).catch(() => { itemsChecked = false; });
            }
            if (!ranked() || todayAttempt() || checked === today()) return;
            checked = today();
            await loadStats(today());
            paintTile();
        };
        // Zásoba pomůcek při otevření Řetězovky (mohla přibýt jinde): štítek Záchrany na kartě otázky se překreslí
        const loadExtra = () => {
            if (!ranked() || !deps.loadItems) return;
            deps.loadItems().then(() => {
                if (!current || !current.full || deps.getScreen() !== 'chain' || current.full.phase !== 'ask') return;
                const ready = extraReady();
                if (ready === Boolean(current.full.extraReady)) return;
                current.full = { ...current.full, extraReady: ready };
                paintCard();
            }).catch(() => null);
        };

        // --- Statistiky dne ---
        const loadStats = async (day) => {
            if (!ranked() || !deps.social.chainDayStats) return null;
            stats = { day, value: null };
            const value = await deps.social.chainDayStats(day).catch(() => false);
            stats = { day, value: value || false };
            return stats.value;
        };
        // Odeslání výsledku (jednou; server přijme jen první výsledek dne)
        const submit = async (entry) => {
            if (!entry || entry.practice || entry.synced || !ranked() || entry.owner !== user().id) return;
            const summary = summaryOf(entry);
            try {
                const saved = await deps.social.chainSubmit(entry.day, summary.links, summary.score, summary.rescued);
                if (saved === null) return; // databáze Řetězovku nezná
                entry.synced = true;
                store(entry);
                // Celý řetěz: pomůcka 50/50 do Dobývání (blok 30, nejvýš jednou za týden; oslavu udělá app.js); milník Řetězovky:
                // Záchrana navíc (blok 37, s plnou zásobou jen zpráva)
                if (saved && saved.item && deps.itemGranted) deps.itemGranted(saved.item);
                if (saved && saved.rescue_item && deps.itemGranted) deps.itemGranted(saved.rescue_item);
            } catch (error) { /* bez spojení: zkusí se při dalším otevření */ }
        };

        // --- Otevření ---
        const open = async () => {
            if (opening || deps.isLoading()) return;
            opening = true;
            stopTimers();
            try {
                practice = null;
                const day = today();
                let entry = todayAttempt();
                if (entry && user() && entry.owner === 'host') { entry.owner = user().id; entry.synced = false; store(entry); }
                if (entry && entry.done) { attempt = entry; finish(); return; }
                loadExtra();
                show(loadingHtml(helpers()));
                // Přihlášený: dohrál Řetězovku dnes jinde? Pak se ukáže jen výsledek ze serveru
                if (!entry && ranked()) {
                    const value = await Promise.race([loadStats(day), new Promise(resolve => setTimeout(() => resolve(undefined), 6000))]);
                    if (value && value.me) {
                        const chain = await dayChain(day);
                        attempt = fromServer(day, chain, value.me);
                        store(attempt);
                        if (deps.getScreen() === 'chain') renderResult();
                        return;
                    }
                }
                let chain;
                try { chain = entry ? entry.chain : await dayChain(day); } catch (error) {
                    console.error(error);
                    if (deps.getScreen() === 'chain') { deps.showToast('Řetězovku se teď nepodařilo načíst. Zkus to za chvíli.'); deps.renderHome(); }
                    return;
                }
                if (deps.getScreen() !== 'chain') return;
                attempt = entry || newAttempt(day, user() ? user().id : 'host', chain);
                if (!entry && !load().intro) { show(introHtml({ day }, helpers())); return; }
                start();
            } finally {
                opening = false;
            }
        };
        // Archiv denních her: Řetězovka minulého dne (stejný řetěz jako ten den, se Záchranou, bez Záchrany navíc); Zpět vede do okna archivu
        const openArchive = async (day) => {
            if (opening || deps.isLoading()) return;
            opening = true;
            stopTimers();
            try {
                practice = null;
                show(loadingHtml(helpers(), 'Skládám řetěz toho dne'));
                let chain;
                try { chain = await archiveChain(day); } catch (error) {
                    console.error(error);
                    if (deps.getScreen() === 'chain') { deps.showToast('Řetězovku toho dne se teď nepodařilo načíst. Zkus to za chvíli.'); deps.renderHome(); }
                    return;
                }
                if (deps.getScreen() !== 'chain') return;
                attempt = { ...newAttempt(day, 'host', chain), archive: true };
                renderPlay({ phase: 'ask' });
            } finally {
                opening = false;
            }
        };
        // Výsledek dohraný na jiném zařízení: známe jen počet článků, body a Záchranu – články se doplní podle nich. Se Záchranou navíc
        // (me.extra) můžou chybět body dvou článků: rozdělí se na dva zachráněné články (přesné pořadí server nezná)
        const fromServer = (day, chain, me) => {
            const entry = newAttempt(day, user().id, chain);
            const links = Math.max(0, Math.min(LINKS, me.links || 0));
            const missing = me.rescued ? Math.max(0, triangle(links) - (me.score || 0)) : 0;
            const saved = [];
            if (missing > links && me.extra) { const second = Math.min(links, missing - 1); saved.push(missing - second, second); } else if (missing) saved.push(missing);
            for (let k = 1; k <= links; k++) {
                const rescued = saved.includes(k);
                entry.results.push({ k, correct: true, rescued, ...(rescued && saved.indexOf(k) === 1 ? { extra: true } : {}), points: rescued ? 0 : k, chosen: '' });
            }
            // Přetržený článek: nevyšla Záchrana (dosud nepoužitá body neubrala), nebo Záchrana navíc po zachráněném článku
            const lostRescue = Boolean(me.rescued) && (saved.length === 0 || (me.extra && saved.length === 1));
            if (links < LINKS) entry.results.push({ k: links + 1, correct: false, rescued: lostRescue, ...(lostRescue && saved.length ? { extra: true } : {}), points: 0, chosen: '' });
            entry.rescueUsed = Boolean(me.rescued);
            entry.extraUsed = Boolean(me.rescued && me.extra);
            entry.done = true;
            entry.synced = true;
            entry.xp = null;
            entry.rank = me.rank ? { rank: me.rank, players: stats && stats.value ? stats.value.players : 0 } : null;
            return entry;
        };
        // Začátek dnešní hry: pokus se uloží hned (jeden pokus za den)
        const start = () => {
            if (!attempt) return;
            const state = load();
            if (!state.intro) { state.intro = true; save(state); }
            store(attempt);
            // Rozehraná hra s nerozhodnutou Záchranou (aplikace se zavřela po špatné odpovědi): rozhodnutí čeká dál
            if (attempt.pending && attempt.pending.phase === 'decide') {
                const ask = currentAsk(attempt);
                const chosen = ask.question.options.find(option => option.id === attempt.pending.chosen);
                renderPlay({ phase: 'decide', ask, marks: { chosen: attempt.pending.chosen, right: false }, panel: decidePanel(ask, chosen ? chosen.name : '') });
                return;
            }
            renderPlay({ phase: 'ask' });
        };
        // Panel rozhodnutí po chybě: Záchrana, nebo (s pending.extra) pomůcka Záchrana navíc s pečetí
        const decidePanel = (ask, chosenName) => decideHtml({ chosenName, practice: attempt.practice, correctName: revealableAnswer(ask.question),
            extra: Boolean(attempt.pending && attempt.pending.extra), seal: extraSeal() });
        // Cvičný řetěz z předem sestavených (chain-hotove.js), napřed ty, které na tomto zařízení ještě nebyly
        const nextPractice = async () => {
            const file = await deps.loadReady(hotove.PRACTICE);
            const { index, seen } = hotove.nextPractice(hotove.practiceCount(file), load().practice);
            const chain = cleanChain(hotove.readPractice(file, index));
            if (chain) { const state = load(); state.practice = seen; save(state); }
            return chain;
        };
        const startPractice = async () => {
            if (opening || busy) return;
            stopTimers();
            show(loadingHtml(helpers(), 'Skládám cvičný řetěz'));
            let chain = null;
            try { chain = await nextPractice(); } catch (error) { console.error(error); }
            if (deps.getScreen() !== 'chain') return;
            if (!chain) { deps.showToast('Cvičnou řetězovku se teď nepodařilo načíst. Zkus to za chvíli.'); deps.renderHome(); return; }
            practice = newAttempt(today(), 'host', chain, true);
            attempt = practice;
            renderPlay({ phase: 'ask' });
        };

        // --- Hra ---
        // Cesta nad otázkou smí mít nejvýš dva řádky: starší uzly se schovají za „…“
        const fitPath = () => {
            const path = deps.appContent.querySelector('[data-chain-path]');
            if (!path) return;
            const chips = [...path.querySelectorAll('[data-chain-node]')];
            // Výška řádku podle prvního uzlu (poslední může právě naskakovat ve zmenšené animaci)
            const lineHeight = chips.length ? chips[0].offsetHeight : 0;
            if (!lineHeight) return;
            const limit = lineHeight * 2 + 6;
            let hidden = 0;
            while (path.getBoundingClientRect().height > limit && hidden < chips.length - 1) {
                chips[hidden].classList.add('hidden');
                const arrow = chips[hidden].nextElementSibling;
                if (arrow && arrow.getAttribute('aria-hidden') === 'true') arrow.classList.add('hidden');
                hidden += 1;
                if (hidden === 1) path.insertAdjacentHTML('afterbegin', '<li data-chain-more class="text-gold-200">⋯<span class="sr-only"> starší články</span></li><li aria-hidden="true" class="text-gold-300/80">→</li>');
            }
        };
        // Úvod předchozí odpovědi se vejde do karty bez posouvání a bez uříznutého textu: celé věty (dvě, jinak jedna), jinak jen fotka;
        // vysvětlení po odpovědi zůstane vždy (uvolní se mu místo bez fotky, menším písmem a bez štítku)
        const fitSubject = () => {
            const block = deps.appContent.querySelector('[data-chain-subject]');
            if (!block) return;
            const column = block.querySelector('[data-chain-column]');
            const overflows = () => Boolean(column) && column.scrollHeight > column.clientHeight + 1;
            const intro = block.querySelector('[data-chain-intro]');
            if (intro && overflows()) {
                const sentences = intro.textContent.match(/[^.!?…]+[.!?…]+/g) || [];
                if (sentences.length > 1) intro.textContent = sentences[0].trim();
                if (overflows()) intro.remove();
            }
            const explain = block.querySelector('[data-chain-explain]');
            const photo = block.querySelector('.chain-photo');
            if (photo && (block.clientHeight < 52 || (explain && overflows()))) photo.remove();
            if (explain && overflows()) explain.classList.replace('text-[13px]', 'text-[12px]');
            const label = block.querySelector('[data-chain-label]');
            if (label && overflows()) label.remove();
            if (!block.querySelector('.chain-photo, [data-chain-intro], [data-chain-explain]')) block.remove();
        };
        let current = null; // { ask, full }: otázka na obrazovce (pro doplnění fotky a úvodu)
        // „i“ (zdroj obrázku, photo-source.js) u fotky předchozí odpovědi: malé kolečko vlevo dole, ukáže se s načtenou fotkou. Dokud
        // otázka není rozhodnutá (správně, nebo přetržený řetěz), okno ukáže jen licenci: popis souboru by mohl napovědět odpověď
        const wirePhoto = () => {
            const Source = typeof self !== 'undefined' ? self.MudrlantPhotoSource : null;
            const box = deps.appContent.querySelector('.chain-photo');
            const img = box && box.querySelector('img[data-chain-photo]');
            if (!Source || !Source.attach || !img) return;
            const view = current;
            const button = Source.attach(box, [{ url: img.getAttribute('src'), label: img.getAttribute('alt') || '' }],
                { secret: () => !(view && view === current && ['right', 'broken'].includes(view.full.phase)), small: true, hidden: true });
            Source.showWith(button, img);
        };
        const paintCard = () => {
            const card = deps.appContent.querySelector('#chain-question');
            if (!card || !current) return;
            const shake = card.classList.contains('chain-shake');
            card.outerHTML = cardHtml({ ...current.full, subject: subjects.get(subjectKey(current.ask)) || null });
            const fresh = deps.appContent.querySelector('#chain-question');
            if (fresh && shake) fresh.classList.add('chain-shake');
            deps.renderIcons(fresh || deps.appContent);
            fitSubject();
            wirePhoto();
        };
        const renderPlay = (view) => {
            if (!attempt) return;
            // Otázka na obrazovce: po odpovědi ta zodpovězená (view.ask), jinak další v řadě
            const ask = view.ask || (attempt.done ? null : currentAsk(attempt));
            const full = { practice: Boolean(attempt.practice), attempt, fresh: -1, extraReady: extraReady(), ...view, ask };
            current = { ask, full };
            full.subject = ask ? subjects.get(subjectKey(ask)) || null : null;
            deps.setScreen('chain');
            deps.closePlaceInfo();
            deps.appContent.innerHTML = playHtml(full, helpers());
            const panel = deps.appContent.querySelector('#chain-panel');
            const options = deps.appContent.querySelector('#chain-options');
            const marks = view.marks;
            if (marks) {
                options.querySelectorAll('[data-action="chain-choice"]').forEach(button => {
                    button.disabled = true;
                    const id = button.dataset.id;
                    if (id === marks.chosen) button.classList.add(marks.right ? 'chain-right' : 'chain-wrong');
                    else if (marks.reveal && id === marks.reveal) button.classList.add('chain-reveal');
                    else button.classList.add('chain-dim');
                });
            }
            if (view.panel) {
                options.classList.add('hidden');
                panel.classList.remove('hidden');
                panel.innerHTML = view.panel;
            }
            if (view.shake) {
                const card = deps.appContent.querySelector('#chain-question');
                if (card) card.classList.add('chain-shake');
            }
            if (view.gain) {
                const status = deps.appContent.querySelector('[data-chain-status]');
                if (status) status.insertAdjacentHTML('beforeend', `<span aria-hidden="true" class="chain-plus">+${view.gain}</span>`);
            }
            deps.renderIcons(deps.appContent);
            fitPath();
            fitSubject();
            wirePhoto();
            deps.appContent.scrollTo(0, 0);
            deps.updateControlsUI();
            if (ask && view.phase === 'ask') requestSubject(ask);
            if (!marks && !view.panel) {
                const first = deps.appContent.querySelector('[data-action="chain-choice"]');
                if (first && view.focus) first.focus({ preventScroll: true });
            }
        };
        const optionName = (ask, id) => {
            const list = ask.rescue ? ask.rescue.options : ask.question.options;
            const option = list.find(entry => entry.id === id);
            return option ? option.name : '';
        };
        const choose = (id) => {
            if (busy || !attempt || attempt.done || deps.getScreen() !== 'chain') return;
            const ask = currentAsk(attempt);
            if (!ask || (attempt.pending && attempt.pending.phase === 'decide')) return;
            const { attempt: next, outcome } = answer(attempt, id, { extra: extraReady() });
            if (!outcome) return;
            attempt = next;
            store(attempt);
            busy = true;
            const pause = (ms) => (calm() ? Math.min(ms, 350) : ms);
            const correctId = ask.rescue ? ask.rescue.options[ask.rescue.answer].id : ask.question.options[ask.question.answer].id;
            // Hráč mezitím odešel (Domů): obrazovka se už nepřekreslí, pokus je uložený a pokračuje se při dalším otevření
            const here = (fn) => () => { busy = false; if (deps.getScreen() === 'chain') fn(); };
            if (outcome === 'right' || outcome === 'saved') {
                if (deps.sound) deps.sound.play('correct');
                // Zachráněný článek: řetěz pokračuje ze správné odpovědi původní otázky (objeví se v cestě)
                // Po odpovědi vysvětlení vazby na kartě („30 St Mary Axe stojí ve městě Londýn.“); s ním chvíli déle, ať se dá přečíst
                const source = ask.rescue || ask.question;
                renderPlay({ phase: 'right', ask, marks: { chosen: id, right: true }, fresh: ask.k - 1, gain: outcome === 'right' && !attempt.practice ? ask.k : 0, explain: Boolean(source.explain) });
                later(here(() => { if (attempt.done) finish(); else renderPlay({ phase: 'ask', focus: true }); }), pause(source.explain ? 2300 : 1150));
                return;
            }
            if (deps.sound) { deps.sound.play('wrong'); deps.sound.vibrate('wrong'); }
            if (outcome === 'decide') {
                renderPlay({ phase: 'wrong', ask, marks: { chosen: id, right: false }, shake: true });
                later(here(() => renderPlay({ phase: 'decide', ask, panel: decidePanel(ask, optionName(ask, id)) })), pause(900));
                return;
            }
            // Přetržený řetěz: správná odpověď (u záchrany ta záchranné otázky a u jiné záchranné otázky i ta původní) se ukáže
            renderPlay({ phase: 'broken', ask, marks: { chosen: id, right: false, reveal: correctId }, shake: true });
            const firstName = ask.rescue ? ask.question.options[ask.question.answer].name : '';
            later(here(() => renderPlay({ phase: 'broken', ask, panel: brokenHtml({ correctName: optionName(ask, correctId), k: ask.k, practice: attempt.practice, explain: (ask.rescue || ask.question).explain || '', firstName }) })), pause(1400));
        };
        const rescue = () => {
            if (busy || !attempt || !attempt.pending || attempt.pending.phase !== 'decide') return;
            if (attempt.pending.extra) { rescueExtra(); return; }
            attempt = useRescue(attempt);
            store(attempt);
            renderPlay({ phase: 'ask', focus: true });
        };
        // Záchrana navíc: nejdřív se použije na serveru (ubere zásobu, jednou za den), pak záchranná otázka. Bez spojení zůstane nabídka;
        // když pomůcka chybí (použitá jinde) nebo ji databáze nezná, řetěz se přetrhne jako po Ukončit
        const rescueExtra = async () => {
            const entry = attempt;
            const button = deps.appContent.querySelector('[data-chain-extra-use]');
            if (button) button.disabled = true;
            busy = true;
            let res;
            try { res = deps.useRescueItem ? await deps.useRescueItem(entry.day) : null; } catch (error) {
                busy = false;
                if (attempt !== entry || deps.getScreen() !== 'chain') return;
                if (error && error.status >= 400 && error.status < 500 && error.status !== 401) {
                    if (deps.dropRescueItem && /nemáš/.test(error.message || '')) deps.dropRescueItem();
                    deps.showToast(error.message || 'Záchranu navíc teď použít nejde.');
                    stop();
                    return;
                }
                deps.showToast((error && error.message) || 'Záchranu navíc se nepodařilo použít. Zkus to znovu.');
                const again = deps.appContent.querySelector('[data-chain-extra-use]');
                if (again) again.disabled = false;
                return;
            }
            busy = false;
            if (attempt !== entry) return;
            if (!res || !res.used) {
                deps.showToast('Záchranu navíc teď použít nejde.');
                if (deps.getScreen() === 'chain') stop();
                return;
            }
            attempt = useRescue(attempt);
            store(attempt);
            if (deps.getScreen() === 'chain') renderPlay({ phase: 'ask', focus: true });
        };
        const stop = () => {
            if (busy || !attempt || !attempt.pending || attempt.pending.phase !== 'decide') return;
            const ask = currentAsk(attempt);
            const question = ask.question;
            attempt = giveUp(attempt);
            store(attempt);
            renderPlay({ phase: 'broken', ask, panel: brokenHtml({ correctName: question.options[question.answer].name, k: ask.k, practice: attempt.practice, explain: question.explain || '' }) });
        };

        // --- Konec a výsledek ---
        const awardOnce = (entry) => {
            if (entry.practice || entry.archive || entry.xp) return;
            const state = load();
            const summary = summaryOf(entry);
            const record = state.days[entry.day];
            if (record && record.xp) return;
            entry.xp = xpFor(summary);
            state.days[entry.day] = { links: summary.links, score: summary.score, rescued: summary.rescued, xp: true };
            state.attempt = entry;
            save(state);
            if (deps.awardXp) deps.awardXp(entry.xp, { ...summary, day: entry.day });
        };
        const finish = () => {
            if (!attempt) return;
            // Archiv: XP a záznam jen do archivu (dnes-archiv.js), pak jen pořadí toho dne ke čtení (nic se neposílá)
            if (attempt.archive) {
                const entry = attempt;
                if (!entry.xp) {
                    const summary = summaryOf(entry);
                    entry.xp = deps.archive ? deps.archive.finish('chain', entry.day, { base: xpFor(summary).total, note: `${pointsWord(summary.score)} · ${summary.links}/${LINKS}`, ok: summary.full }) : { total: 0, parts: [] };
                }
                renderResult();
                if (ranked()) loadStats(entry.day).then(() => { if (attempt === entry && deps.getScreen() === 'chain' && deps.appContent.querySelector('#chain-result')) renderResult(); });
                return;
            }
            if (!attempt.practice) {
                const state = load();
                const summary = summaryOf(attempt);
                if (!state.days[attempt.day]) { state.days[attempt.day] = { links: summary.links, score: summary.score, rescued: summary.rescued, xp: Boolean(attempt.xp) }; save(state); }
                awardOnce(attempt);
            }
            renderResult();
            if (!attempt.practice) settle(attempt);
        };
        const settle = async (entry) => {
            if (!ranked() || entry.owner !== user().id) return;
            await submit(entry);
            const value = await loadStats(entry.day);
            if (value && value.me && value.me.rank) { entry.rank = { rank: value.me.rank, players: value.players }; store(entry); }
            if (attempt === entry && deps.getScreen() === 'chain' && deps.appContent.querySelector('#chain-result')) renderResult();
        };
        const resultView = () => {
            const entry = attempt;
            const guest = !ranked();
            const value = stats && stats.day === entry.day ? stats.value : null;
            return { attempt: entry, practice: Boolean(entry.practice), xp: entry.xp, stats: value, guest, canLogin: Boolean(deps.auth && deps.auth.isConfigured() && deps.social) && !user(),
                pending: !entry.practice && !entry.archive && ranked() && entry.owner === user().id && !entry.synced && value !== null };
        };
        const renderResult = () => {
            if (!attempt) return;
            stopTimers();
            busy = false;
            const keep = deps.getScreen() === 'chain' && deps.appContent.querySelector('#chain-result') ? deps.appContent.scrollTop : 0;
            show(resultHtml(resultView(), helpers()));
            deps.appContent.scrollTo(0, keep);
            if (!attempt.practice && !attempt.archive && deps.shareCard) deps.shareCard.prepare(cardFor(attempt), deps.shareCard.fileName('retezovka', attempt.day));
        };
        const cardFor = (entry) => cardInput({ day: entry.day, attempt: entry, rank: entry.rank, robe: deps.robeNow(), url: deps.appUrl(), appName: deps.appName });
        const share = () => {
            if (!attempt || attempt.practice || !deps.shareCard) return;
            deps.shareCard.shareText({ text: shareText({ appName: deps.appName, day: attempt.day, attempt, url: deps.appUrl() }) }, { toast: deps.showToast, copied: 'Výsledek je zkopírovaný ve schránce' });
        };
        const shareImage = () => {
            if (!attempt || attempt.practice || !deps.shareCard) return;
            deps.shareImageCounted(cardFor(attempt), { name: deps.shareCard.fileName('retezovka', attempt.day), text: shareText({ appName: deps.appName, day: attempt.day, attempt, url: deps.appUrl() }), toast: deps.showToast });
        };
        const openStep = (k) => {
            if (!attempt) return;
            const html = stepHtml(attempt, k);
            if (!html) return;
            deps.showDialog(`${k}. článek`, html);
            deps.renderIcons(document.getElementById('dialog-overlay'));
        };
        const openRanking = async () => {
            if (!attempt || attempt.practice) return;
            const day = attempt.day;
            const value = stats && stats.day === day && stats.value ? stats.value : await loadStats(day);
            deps.showDialog('Pořadí dne', rankingHtml(value || null, helpers()));
            deps.renderIcons(document.getElementById('dialog-overlay'));
        };
        const leave = () => { stopTimers(); busy = false; deps.renderHome(); };
        // Šipka zpět: z Řetězovky z archivu do okna archivu, jinak domů
        const back = () => {
            const entry = attempt && attempt.archive && deps.getScreen() === 'chain' ? attempt : null;
            leave();
            if (entry && deps.archive) deps.archive.back(entry.day);
        };
        // Popis místa v hlavičce aplikace
        const place = () => ({ icon: 'trophy', art: 'retezovka', text: attempt && attempt.practice ? 'Cvičná řetězovka' : attempt && attempt.archive && deps.archive ? deps.archive.label(attempt.day) : 'Řetězovka' }); // datum ukazuje pruh řetězu pod hlavičkou

        const actions = {
            'chain-open': () => open(),
            'chain-start': () => start(),
            'chain-choice': (button) => choose(button.dataset.id),
            'chain-rescue': () => rescue(),
            'chain-giveup': () => stop(),
            'chain-result': () => finish(),
            'chain-home': () => leave(),
            'chain-share': () => share(),
            'chain-share-image': () => shareImage(),
            'chain-practice': () => startPractice(),
            'chain-step': (button) => openStep(Number(button.dataset.k)),
            'chain-ranking': () => openRanking(),
            'chain-login': () => { if (deps.startLogin) deps.startLogin(); }
        };
        return { actions, homeTile: homeTileHtml, paintTile, refresh, open, openArchive, place, leave, back, isPlaying: () => Boolean(attempt && !attempt.done && deps.getScreen() === 'chain') };
    };

    return {
        ART, LINKS, MAX_SCORE, KEY, SOURCES, EXTRA_FILE, NEW_FROM, VARIETY_FROM, varietyDay, graphOptionsFor, graphVariant, CALENDAR_FROM, CALENDAR_FILE: doplneni.CALENDAR_FILE, calendarDay,
        versionOf, versionFor, useCalendar, defaultCalendar, dailyVariant, dailySeed, LEVELS_V3, BIG_HUB, levelsFor, START_GROUPS_V3, XP_PER_POINT, FULL_XP, COUNTRY_WORDS, MUSEUMS, RELATIONS, RELATION_BY_ID, FAMILY, KIND_LABEL, KIND_DOMAIN, DOMAINS, GEO_KINDS,
        MAX_GEO, KIND_MAX, LEVELS, isHub, hubPeriod, containersOf, domainOf,
        isDay, addDays, pragueDay, formatDay, pointsWord, linksWord, playersWord, hash32, seededRandom, shuffle, seedFor,
        fromCountry, inCountry, ofCountry, nationalitiesIn, buildGraph, buildQuestion, buildRescue, rescueOptions, pickDistractors, generate, dailyChain, practiceChain, edgesFrom, chainIds,
        READY_FROM: hotove.FROM, readyFile: hotove.fileOf, isLegacyDay, legacy, legacyDailyChain, SOURCES_V2, TOPICS_FROM, sourcesFor, START_GROUPS_V2, frozenSources, LEGACY_FREEZE_FILE, subjectText, maskShare,
        newAttempt, nextLink, summaryOf, validSummary, currentAsk, answer, useRescue, giveUp, xpFor, shareGrid, shareText, poseFor, cardInput, parseState, cleanAttempt, cleanChain,
        BADGE_GROUPS, badgeCounts,
        iconFor, linkSvg, stripStates, homeTile, introHtml, loadingHtml, pathHtml, playHtml, cardHtml, subjectHtml, decideHtml, brokenHtml, resultHtml, statsHtml, stepHtml, rankingHtml,
        createController
    };
});
