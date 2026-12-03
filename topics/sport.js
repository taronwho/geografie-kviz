// Téma Sport a hry: sportovci, olympijské hry, sporty a disciplíny, kluby, sportoviště, soutěže; deskové a karetní hry, šachy
// a videohry (data/sport.json)
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const topic = factory(isNode ? require('../quiz-core.js') : root.MudrlantCore);
    if (isNode) module.exports = topic;
    else (root.MudrlantTopics = root.MudrlantTopics || []).push(topic);
})(typeof self !== 'undefined' ? self : this, (core) => {
    'use strict';

    const {
        formatNumber, formatYear, censorName, censorCountry, mergeCensored, stripBrackets, shuffle, normalizeAnswer, isAnswerMatch,
        personSimilarity, rankBySimilarity, takeDistinct, buildItemChoices, nameAnswers, getContinent, CONTINENT_NAMES
    } = core;

    const CATEGORIES = [
        { key: 'sportovci', label: 'Sportovci', one: 'sportovec', icon: 'medal', question: 'Kdo to je?', placeholder: 'Napiš jméno…', sort: { by: 'born' } },
        { key: 'olympiady', label: 'Olympijské hry', one: 'olympiáda', icon: 'award', question: 'Které olympijské hry to jsou?', placeholder: 'Napiš hry, třeba LOH 1952…', sort: { by: 'year' } },
        { key: 'sporty', label: 'Sporty a disciplíny', one: 'sport', icon: 'volleyball', question: 'Co je to za sport?', placeholder: 'Napiš sport…', sort: { by: 'name' } },
        { key: 'kluby', label: 'Kluby a týmy', one: 'klub', icon: 'users', question: 'Který klub nebo tým to je?', placeholder: 'Napiš klub nebo tým…', sort: { by: 'name' } },
        { key: 'sportoviste', label: 'Stadiony, haly a okruhy', one: 'sportoviště', icon: 'building-2', question: 'Které sportoviště to je?', placeholder: 'Napiš stadion, halu nebo okruh…', sort: { by: 'name' } },
        { key: 'souteze', label: 'Soutěže a turnaje', one: 'soutěž', icon: 'trophy', question: 'Která soutěž to je?', placeholder: 'Napiš soutěž nebo turnaj…', sort: { by: 'name' } },
        // Hry (scripts/lib/sport-hry.mjs): otázku podle druhu položky upřesní questionTitle
        { key: 'deskove', label: 'Deskové a karetní hry', one: 'hra', icon: 'dices', question: 'Která hra to je?', placeholder: 'Napiš název hry…', sort: { by: 'name' } },
        { key: 'sachy', label: 'Šachy', one: 'šachový pojem', icon: 'chess-knight', question: 'Co je to za šachový pojem?', placeholder: 'Napiš šachový pojem…', sort: { by: 'name' } },
        { key: 'videohry', label: 'Videohry', one: 'videohra', icon: 'joystick', question: 'Která videohra to je?', placeholder: 'Napiš název hry…', sort: { by: 'year' } }
    ];
    const categoryOf = (item) => CATEGORIES.find(category => category.key === item.c) || CATEGORIES[0];

    // Jak často se u sportovce ptáme na sport a u olympiády na pořadatelské město
    const SPORT_QUIZ_SHARE = 0.35;
    const HOST_QUIZ_SHARE = 0.5;
    const THIS_YEAR = new Date().getFullYear();

    // Sporty sportovců: podobné sporty jsou dobré nesprávné možnosti (k biatlonu běh na lyžích, k tenisu badminton)
    const SPORT_GROUPS = {
        'fotbal': 'mic tym leto', 'lední hokej': 'zima led tym', 'tenis': 'raketa mic leto', 'atletika': 'leto beh vytrvalost', 'basketbal': 'mic tym leto',
        'cyklistika': 'leto kolo vytrvalost', 'automobilové závody': 'motor', 'motocyklové závody': 'motor', 'plavání': 'voda leto',
        'box': 'boj', 'alpské lyžování': 'zima snih lyze', 'běh na lyžích': 'zima snih lyze vytrvalost', 'skoky na lyžích': 'zima snih lyze',
        'biatlon': 'zima snih lyze', 'rychlobruslení': 'zima led brusle', 'krasobruslení': 'zima led brusle', 'snowboarding': 'zima snih',
        'akrobatické lyžování': 'zima snih lyze', 'gymnastika': 'leto gym', 'golf': 'presnost', 'baseball': 'mic tym', 'americký fotbal': 'mic tym',
        'šerm': 'boj leto', 'judo': 'boj leto', 'smíšená bojová umění': 'boj', 'zápas': 'boj leto', 'házená': 'mic tym leto', 'volejbal': 'mic tym leto',
        'veslování': 'voda leto lod', 'kanoistika': 'voda leto lod', 'sportovní střelba': 'presnost leto', 'stolní tenis': 'raketa mic',
        'badminton': 'raketa', 'snooker': 'presnost', 'kriket': 'mic tym', 'ragby': 'mic tym', 'sportovní lezení': 'leto', 'jezdectví': 'leto',
        'triatlon': 'vytrvalost voda leto beh kolo', 'vzpírání': 'sila leto', 'skoky do vody': 'voda leto', 'jachting': 'voda leto lod', 'florbal': 'tym'
    };
    const groupsOf = (sport) => (SPORT_GROUPS[sport] || '').split(' ').filter(Boolean);
    // Další přijímané psané odpovědi na sport
    const SPORT_ALIASES = {
        'lední hokej': ['hokej'], 'automobilové závody': ['formule 1', 'F1', 'motorsport', 'automobilový sport'], 'alpské lyžování': ['lyžování', 'sjezdové lyžování'],
        'běh na lyžích': ['běžecké lyžování', 'běžky'], 'skoky na lyžích': ['skoky'], 'snowboarding': ['snowboard'], 'smíšená bojová umění': ['MMA'],
        'motocyklové závody': ['motocyklový sport', 'motorky'], 'sportovní střelba': ['střelba'], 'sportovní lezení': ['lezení', 'horolezectví'],
        'kanoistika': ['vodní slalom', 'kanoe', 'kajak'], 'gymnastika': ['sportovní gymnastika'], 'šerm': ['sportovní šerm'], 'jezdectví': ['jezdecký sport'],
        'snooker': ['kulečník'], 'ragby': ['rugby']
    };
    // Slova, která v popisu prozradí sport (u otázky „Ve kterém sportu se proslavil?“); za kmenem může být koncovka
    const SPORT_TERMS = {
        'fotbal': ['fotbal', 'kopan', 'FIFA', 'UEFA', 'Lig\\p{L}* mistrů', 'Zlat\\p{L}* míč', 'gól', 'brank'],
        'lední hokej': ['hokej', 'NHL', 'KHL', 'Stanley', 'puk', 'gól', 'brank'],
        'tenis': ['tenis', 'Wimbledon', 'grandslam', 'Grand Slam', 'ATP', 'WTA', 'dvouhr', 'čtyřhr', 'Davis', 'Fed Cup', 'Billie Jean King Cup', 'Roland', 'French Open', 'US Open', 'Australian Open', 'raket'],
        'atletika': ['atlet', 'běž', 'běh', 'sprint', 'oštěp', 'disk', 'koul', 'kladiv', 'skok', 'skáč', 'maraton', 'desetiboj', 'sedmiboj', 'víceboj',
            'tyč', 'překáž', 'chůz', 'chod', 'trojskok', 'výšk', 'dálk', 'IAAF', 'World Athletics'],
        'basketbal': ['basketbal', 'NBA', 'koš', 'pivot', 'rozehráv'],
        'cyklistika': ['cykl', 'Tour de France', 'Giro', 'Vuelta', 'peloton', 'etap', 'bicykl', 'horsk\\p{L}* kol', 'silničn'],
        'automobilové závody': ['automobil', 'formul', 'F1', 'Grand Prix', 'Velk\\p{L}* cen', 'rallye', 'Le Mans', 'závodní jezd', 'pilot', 'stáj', 'NASCAR', 'IndyCar', 'Dakar', 'okruh'],
        'motocyklové závody': ['motocykl', 'MotoGP', 'motokros', 'ploch\\p{L}* dráh', 'plochodrážn', 'Grand Prix', 'Velk\\p{L}* cen'],
        'plavání': ['plav', 'bazén', 'kraul', 'motýl', 'polohov'],
        'box': ['box', 'ring', 'knockout', 'WBC', 'WBA', 'IBF', 'WBO', 'těžk\\p{L}* váh'],
        'alpské lyžování': ['lyž', 'sjezd', 'slalom', 'super-G', 'superobří', 'superkombinac'],
        'běh na lyžích': ['lyž', 'běž', 'běh', 'skiatlon', 'klasick\\p{L}* techni', 'voln\\p{L}* techni'],
        'skoky na lyžích': ['lyž', 'skok', 'skáč', 'můst', 'Turné'],
        'biatlon': ['biatlon', 'lyž', 'střel', 'stíhací'],
        'rychlobruslení': ['brusl', 'short track', 'dlouh\\p{L}* dráz'],
        'krasobruslení': ['brusl', 'piruet', 'tanc\\p{L}* na led'],
        'snowboarding': ['snowboard', 'U-ramp', 'slopestyle', 'slalom', 'lyž', 'big air'],
        'akrobatické lyžování': ['lyž', 'akrobati', 'boul', 'skikros', 'U-ramp'],
        'gymnastika': ['gymnast', 'prostn', 'kladin', 'bradl', 'hrazd', 'přeskok', 'kruh', 'víceboj'],
        'golf': ['golf', 'jamk', 'PGA', 'Masters', 'Ryder'],
        'baseball': ['baseball', 'MLB', 'pálk', 'nadhaz', 'home run'],
        'americký fotbal': ['fotbal', 'NFL', 'Super Bowl', 'quarterback', 'touchdown'],
        'šerm': ['šerm', 'kord', 'fleret', 'šavl'],
        'judo': ['judo', 'judist', 'džudo'],
        'smíšená bojová umění': ['MMA', 'UFC', 'smíšen', 'bojov', 'oktagon'],
        'zápas': ['zápas', 'řecko-římsk', 'voln\\p{L}* styl'],
        'házená': ['házen'],
        'volejbal': ['volejbal'],
        'veslování': ['vesl', 'skif', 'osmiv'],
        'kanoistika': ['kano', 'kajak', 'deblkan', 'singlkan', 'slalom', 'kanoe'],
        'sportovní střelba': ['střel', 'puš', 'pistol', 'brok', 'trap', 'skeet'],
        'stolní tenis': ['tenis', 'stoln', 'pingpong'],
        'badminton': ['badminton', 'košíč'],
        'snooker': ['snooker', 'kulečník', 'tág'],
        'kriket': ['kriket', 'wicket', 'pálk'],
        'ragby': ['ragby', 'rugby'],
        'sportovní lezení': ['lez', 'lézt', 'boulder', 'horolez', 'skal'],
        'jezdectví': ['jezd', 'kůň', 'koň', 'parkur', 'drezur', 'dostih', 'žokej'],
        'triatlon': ['triatlon', 'Ironman'],
        'vzpírání': ['vzpěr', 'vzpír', 'činka', 'nadhoz'],
        'skoky do vody': ['skok', 'můst', 'věž'],
        'jachting': ['jacht', 'plachet'],
        'florbal': ['florbal']
    };
    const NOT_LETTER_BEFORE = '(?<![\\p{L}\\p{N}])';

    // Indexy nad položkami tématu (po načtení dat se nemění)
    const indexes = new WeakMap();
    const indexOf = (ctx) => {
        const items = (ctx && ctx.items) || [];
        if (!indexes.has(items)) {
            const byId = new Map(items.map((item, rank) => [item.q, { item, rank }]));
            const athletes = items.filter(item => item.c === 'sportovci');
            const games = items.filter(item => item.c === 'olympiady').sort((a, b) => a.f.year - b.f.year);
            const sportCounts = new Map();
            for (const athlete of athletes) sportCounts.set(athlete.f.sport, (sportCounts.get(athlete.f.sport) || 0) + 1);
            const sportItems = new Map(items.filter(item => item.c === 'sporty').map(item => [normalizeAnswer(item.n), item]));
            // Vítězové her: kdo z dat na hrách vyhrál zlato (nejznámější první)
            const champions = new Map();
            for (const athlete of athletes) {
                for (const game of athlete.f.goldAt || []) champions.set(game, [...(champions.get(game) || []), athlete]);
            }
            // Příjmení, která má v datech jen jeden sportovec (Jágr, Federer) – psaná odpověď je přijme
            const words = new Map();
            for (const athlete of athletes) {
                for (const word of new Set(athlete.n.split(/\s+/).slice(1))) words.set(normalizeAnswer(word), (words.get(normalizeAnswer(word)) || 0) + 1);
            }
            const fullNames = new Set(items.map(item => normalizeAnswer(item.n)));
            // Zkrácené názvy klubů (Barcelona bez FC): přijmou se jen jednoznačné
            const shortNames = new Map();
            for (const club of items.filter(item => item.c === 'kluby')) {
                const key = normalizeAnswer(shortClubName(club.n));
                shortNames.set(key, (shortNames.get(key) || 0) + 1);
            }
            indexes.set(items, { byId, athletes, games, sportCounts, sportItems, champions, words, fullNames, shortNames });
        }
        return indexes.get(items);
    };
    const gameLabel = (game) => `${game.f.type === 'L' ? 'LOH' : 'ZOH'} ${game.f.year}`;
    const gamesOf = (item, ctx, key) => (item.f[key] || []).map(id => (indexOf(ctx).byId.get(id) || {}).item).filter(Boolean).sort((a, b) => a.f.year - b.f.year);

    // --- Sportovci ---

    const lifeRange = (f) => f.died !== undefined ? `${f.born}–${f.died}` : `* ${f.born}`;
    // Kariéra: známý konec, jinak u mladších sportovců (asi pořád aktivní) do dneška
    const careerOf = (f) => {
        if (f.from === undefined) return null;
        if (f.to !== undefined) return { from: f.from, to: f.to };
        return f.died === undefined && f.born >= THIS_YEAR - 45 ? { from: f.from, to: THIS_YEAR } : null;
    };
    const athleteFacts = (item, ctx, mode) => {
        const f = item.f;
        const facts = [];
        const full = mode === 'result' || mode === 'card';
        if (full) {
            facts.push({ label: 'Život', value: lifeRange(f) });
            const career = careerOf(f);
            if (career) facts.push({ label: 'Kariéra', value: f.to !== undefined ? `${career.from}–${career.to}` : `od ${career.from}` });
            facts.push({ label: 'Sport', value: f.sport });
        }
        if (f.land) facts.push({ label: 'Země', value: f.land });
        if (f.pos) facts.push({ label: 'Post', value: f.pos });
        if (f.disc) facts.push({ label: 'Disciplína', value: f.disc });
        if (f.clubs) facts.push({ label: f.clubs.length > 1 ? 'Kluby' : 'Klub', value: f.clubs.join(', ') });
        const golds = gamesOf(item, ctx, 'goldAt');
        if (golds.length) facts.push({ label: 'Olympijské zlato', value: golds.map(gameLabel).join(', ') });
        else if ((f.og || []).length) facts.push({ label: 'Olympijské hry', value: gamesOf(item, ctx, 'og').slice(0, 4).map(gameLabel).join(', ') });
        return facts;
    };

    // Orientační události na časové ose: ze sportu sportovce, české (u českých sportovců) a světové
    const WORLD_EVENTS = [
        [1896, 'první novodobá olympiáda'], [1914, 'začátek 1. světové války'], [1924, 'první zimní olympiáda'], [1936, 'olympiáda v Berlíně'],
        [1939, 'začátek 2. světové války'], [1945, 'konec 2. světové války'], [1969, 'přistání na Měsíci'], [1972, 'útok na olympiádě v Mnichově'],
        [1980, 'bojkot olympiády v Moskvě'], [1989, 'pád Berlínské zdi'], [2001, 'útoky 11. září'], [2020, 'pandemie covidu']
    ];
    const CZECH_EVENTS = [
        [1918, 'vznik Československa'], [1948, 'komunistický převrat'], [1952, 'Zátopek – tři zlata v Helsinkách'], [1968, 'Čáslavská – čtyři zlata v Mexiku'],
        [1976, 'Panenkova penalta, titul mistrů Evropy'], [1985, 'hokejisté mistry světa v Praze'], [1989, 'sametová revoluce'], [1993, 'vznik České republiky'],
        [1998, 'Nagano – zlato hokejistů'], [2010, 'Sáblíková – dvě zlata ve Vancouveru'], [2018, 'Ledecká – zlato na lyžích i snowboardu']
    ];
    const SPORT_EVENTS = {
        'fotbal': [[1863, 'první pravidla fotbalu'], [1930, 'první mistrovství světa'], [1934, 'Československo ve finále MS'], [1955, 'první Pohár mistrů'],
            [1962, 'Československo ve finále MS'], [1966, 'Anglie mistrem světa'], [1986, 'Maradonova „Boží ruka“'], [1992, 'vznik Ligy mistrů'],
            [1996, 'Češi ve finále mistrovství Evropy'], [2014, 'Německo porazilo Brazílii 7:1']],
        'lední hokej': [[1917, 'vznik NHL'], [1920, 'hokej poprvé na olympiádě'], [1947, 'Československo poprvé mistrem světa'], [1972, 'série Kanada–SSSR'],
            [1980, '„zázrak na ledě“ v Lake Placid'], [1998, 'hráči NHL poprvé na olympiádě'], [2005, 'výluka v NHL']],
        'tenis': [[1877, 'první Wimbledon'], [1968, 'začátek otevřené éry'], [1980, 'Československo vyhrálo Davisův pohár'], [1988, 'tenis zpět na olympiádě'],
            [2012, 'Češky vyhrály Fed Cup']],
        'atletika': [[1912, 'založení IAAF'], [1954, 'první míle pod 4 minuty'], [1968, 'Beamonův skok v Mexiku'], [1983, 'první MS v atletice'],
            [2009, 'Boltův rekord 9,58 s']],
        'basketbal': [[1891, 'vznik basketbalu'], [1946, 'vznik NBA'], [1992, 'Dream Team v Barceloně']],
        'cyklistika': [[1903, 'první Tour de France'], [2012, 'Armstrong přišel o tituly z Tour']],
        'automobilové závody': [[1906, 'první Grand Prix'], [1950, 'první mistrovství světa F1'], [1994, 'smrt Ayrtona Senny']],
        'plavání': [[1972, 'Spitz – 7 zlatých v Mnichově'], [2008, 'Phelps – 8 zlatých v Pekingu']],
        'box': [[1971, 'zápas století Ali–Frazier'], [1974, 'Ali–Foreman v Kinshase']],
        'golf': [[1860, 'první The Open'], [1997, 'Woods poprvé vyhrál Masters']],
        'gymnastika': [[1976, 'první desítka v gymnastice']]
    };
    const WINTER_SPORTS = new Set(Object.keys(SPORT_GROUPS).filter(sport => groupsOf(sport).includes('zima')));
    const WINTER_EVENTS = [[1924, 'první zimní olympiáda'], [1956, 'první přenos zimních her v televizi'], [1998, 'olympiáda v Naganu']];
    const eventsFor = (item) => {
        const sport = item.f.sport;
        const own = [...(SPORT_EVENTS[sport] || []), ...(WINTER_SPORTS.has(sport) ? WINTER_EVENTS : [])].map(([year, text]) => [year, text, 2]);
        const czech = item.cz === 1 ? CZECH_EVENTS.map(([year, text]) => [year, text, 1]) : [];
        const taken = new Set([...own, ...czech].map(([year]) => year));
        return [...own, ...czech.filter(([year]) => !own.some(([other]) => other === year)),
            ...WORLD_EVENTS.filter(([year]) => !taken.has(year)).map(([year, text]) => [year, text, 0])];
    };
    const athleteTimeline = (item) => {
        const f = item.f;
        const spans = [{ kind: 'life', from: f.born, to: f.died ?? THIS_YEAR }];
        const career = careerOf(f);
        if (career) spans.push({ kind: 'reign', from: career.from, to: career.to });
        return { type: 'timeline', spans, points: [], hide: item.n, spanLabel: 'kariéra', anchors: eventsFor(item) };
    };

    // Otázka „Ve kterém sportu se proslavil?“: jen u sportovců s jediným sportem
    const sportChoices = (item, ctx, rng) => {
        const { sportCounts, sportItems } = indexOf(ctx);
        const own = item.f.sport;
        const groups = groupsOf(own);
        // Podobné sporty (stejné skupiny), u remízy ty, které mají v datech víc sportovců (známější)
        const score = ([sport, count]) => 3 * groupsOf(sport).filter(group => groups.includes(group)).length + 0.5 * Math.log10(count + 1);
        const ranked = rankBySimilarity([...sportCounts.entries()].filter(([sport]) => sport !== own), score, rng);
        const wrong = takeDistinct(ranked, 3, new Set([normalizeAnswer(own)]), ([sport]) => sport).map(([sport]) => sport);
        if (wrong.length < 3) return null;
        // Sport, který je i položkou tématu, jde po odpovědi otevřít
        const idOf = (sport) => (sportItems.get(normalizeAnswer(sport)) || {}).q || `sport-${normalizeAnswer(sport).replace(/ /g, '-')}`;
        return shuffle([own, ...wrong], rng).map(sport => ({ id: idOf(sport), label: sport, correct: sport === own }));
    };
    const sportPattern = (sport) => new RegExp(`${NOT_LETTER_BEFORE}(?:${(SPORT_TERMS[sport] || []).join('|')})\\p{L}*`, 'giu');
    // Popis bez sportu: slova sportu, druh sportovce (hokejista), kluby a disciplíny
    const censorSport = (text, item) => {
        const f = item.f;
        // Nejdřív názvy (censorName odstraní závorky, tedy i hotové [***]), potom slova sportu
        const names = [f.sport, item.ty, ...(SPORT_ALIASES[f.sport] || []), ...(f.clubs || []), ...(f.disc ? f.disc.split(', ') : [])].filter(Boolean).join(', ');
        const named = censorName(text, names);
        return mergeCensored(SPORT_TERMS[f.sport] ? named.replace(sportPattern(f.sport), '[***]') : named);
    };
    const sportHints = (item, ctx) => {
        const f = item.f;
        return [
            { kind: 'facts', label: 'o sportovci', icon: 'user', facts: [
                f.land ? { label: 'Země', value: f.land } : null,
                { label: 'Narození', value: String(f.born) },
                (f.og || []).length ? { label: 'Olympijské hry', value: gamesOf(item, ctx, 'og').slice(0, 4).map(gameLabel).join(', ') } : null
            ].filter(Boolean) },
            { kind: 'facts', label: 'kluby a disciplíny', icon: 'users', facts: [
                f.pos ? { label: 'Post', value: f.pos } : null,
                f.clubs ? { label: f.clubs.length > 1 ? 'Kluby' : 'Klub', value: f.clubs.join(', ') } : null,
                f.disc ? { label: 'Disciplína', value: f.disc } : null
            ].filter(Boolean) },
            { kind: 'photo' }
        ];
    };

    // --- Olympijské hry ---

    const hostAnswers = (game) => [...new Set([game.f.host, ...game.f.names])];
    // Možnost je hlavní pořadatelské město (u Milána a Cortiny jen Milán – dvojice měst by mezi ostatními byla nápadná)
    const hostLabel = (game) => game.f.names[0];
    // Pořadatelská města jiných her stejného druhu z podobné doby; ne ta, kde se konala i hádaná hra (Cortina 1956 × 2026)
    const hostChoices = (item, ctx, rng) => {
        const own = new Set([...item.f.hosts, ...(item.f.also || [])]);
        const continent = getContinent(item, ctx.countries || {});
        const others = indexOf(ctx).games.filter(game => game.f.type === item.f.type && game.q !== item.q && !game.f.hosts.some(host => own.has(host)));
        const score = (game) => -Math.abs(game.f.year - item.f.year) / 12 + (continent && getContinent(game, ctx.countries || {}) === continent ? 1 : 0);
        const wrong = takeDistinct(rankBySimilarity(others, score, rng), 3, new Set([normalizeAnswer(hostLabel(item))]), game => hostLabel(game));
        if (wrong.length < 3) return null;
        // Možnost odkazuje na město v zeměpisu (když je tam), ať se o něm dá dočíst
        return shuffle([item, ...wrong], rng).map(game => ({ id: game.f.hosts[0], topic: 'zemepis', label: hostLabel(game), correct: game === item }));
    };
    const neighbours = (item, ctx) => {
        const list = indexOf(ctx).games.filter(game => game.f.type === item.f.type);
        const index = list.findIndex(game => game.q === item.q);
        return { previous: list[index - 1], next: list[index + 1] };
    };
    const championsOf = (item, ctx) => {
        const { champions, byId } = indexOf(ctx);
        return (champions.get(item.q) || []).slice()
            .sort((a, b) => (b.k || 0) - (a.k || 0) || (b.cz || 0) - (a.cz || 0) || byId.get(a.q).rank - byId.get(b.q).rank)
            .slice(0, 3).map(athlete => athlete.n);
    };
    const formatDate = (iso) => {
        const [year, month, day] = iso.split('-').map(Number);
        return `${day}. ${month}. ${year}`;
    };
    const gamesFacts = (item, ctx, mode) => {
        const f = item.f;
        const facts = [];
        const full = mode === 'result' || mode === 'card';
        if (full) {
            facts.push({ label: f.hosts.length > 1 ? 'Pořadatelé' : 'Pořadatel', value: f.host }, { label: 'Stát', value: f.land });
            if (f.start && f.end) facts.push({ label: 'Termín', value: `${formatDate(f.start)} – ${formatDate(f.end)}` });
            else if (f.held) facts.push({ label: 'Konaly se', value: String(f.held) });
        }
        if (f.athletes) facts.push({ label: 'Sportovců', value: formatNumber(f.athletes) });
        if (f.nations) facts.push({ label: 'Zemí', value: formatNumber(f.nations) });
        if (f.opened) facts.push({ label: 'Zahájil', value: f.opened });
        if (f.flame) facts.push({ label: 'Oheň zapálil', value: f.flame });
        if (full) {
            const champions = championsOf(item, ctx);
            if (champions.length) facts.push({ label: 'Olympijští vítězové', value: champions.join(', ') });
        }
        return facts;
    };
    const gamesNameHints = (item, ctx) => {
        const { previous, next } = neighbours(item, ctx);
        const champions = championsOf(item, ctx);
        return [
            { kind: 'photo' },
            { kind: 'facts', facts: gamesFacts(item, ctx, 'name') },
            { kind: 'facts', label: 'olympijští vítězové', icon: 'medal', facts: champions.length ? [{ label: 'Olympijští vítězové', value: champions.join(', ') }] : [] },
            { kind: 'facts', label: 'sousední hry', icon: 'calendar-range', facts: [
                previous ? { label: 'Předchozí hry', value: previous.f.host } : null,
                next ? { label: 'Další hry', value: next.f.host } : null
            ].filter(Boolean) }
        ];
    };
    const gamesMap = (item, span) => item.la === undefined ? null
        : { type: 'map', lat: item.la, lon: item.lo, span, highlightIso: '', label: 'Pořadatelské město je uprostřed' };
    const hostHints = (item, ctx) => {
        const continent = getContinent(item, ctx.countries || {});
        return [
            { kind: 'facts', label: 'kontinent', icon: 'globe', facts: continent ? [{ label: 'Kontinent', value: CONTINENT_NAMES[continent] }] : [] },
            { kind: 'visual', spec: gamesMap(item, 36) },
            { kind: 'facts', label: 'stát', icon: 'flag', facts: [{ label: 'Stát', value: item.f.land }] }
        ];
    };
    // Popis her bez roku a pořadového čísla („XV. letní olympijské hry“, „Hry XV. olympiády“) – město zůstane
    const censorGamesYear = (text, item) => {
        const years = [item.f.year, item.f.held].filter(Boolean);
        let result = stripBrackets(text).replace(/\s{2,}/g, ' ');
        for (const year of years) result = result.replace(new RegExp(`(?<!\\d)${year}(?!\\d)`, 'g'), '[***]');
        result = result.replace(/(?<![\p{L}])[IVXLC]+\.(?=\s*(?:letní|zimní|olympi|Olympi|Letní|Zimní))/gu, '[***]');
        return mergeCensored(result);
    };
    const censorHost = (text, item, ctx) => {
        const country = ((ctx.countries || {})[(item.co || [])[0]] || {}).name;
        // I zkratky státu („v Atlantě v USA“)
        return censorCountry(text, item.f.land, [...hostAnswers(item), country, ...((item.co || []).length ? core.getCountryAliases([item.co[0]]) : [])].filter(Boolean));
    };

    // --- Sporty a disciplíny ---

    const tagsOf = (item) => item.tg || [];
    const isCrossTag = (tag) => tag.startsWith('x');
    const SPORT_TITLES = [['styl', 'Který plavecký způsob to je?', 'Napiš plavecký způsob…'], ['atletika', 'Která atletická disciplína to je?', 'Napiš disciplínu…']];
    const SPORT_NAME_ALIASES = {
        'Lední hokej': ['hokej'], 'Formule 1': ['F1'], 'Skok daleký': ['skok do dálky'], 'Sportovní střelba': ['střelba'], 'Sportovní šerm': ['šerm'],
        'Smíšená bojová umění': ['MMA'], 'Maratonský běh': ['maraton'], 'Synchronizované plavání': ['umělecké plavání'], 'Kulečník': ['biliár'],
        'Plážový volejbal': ['beachvolejbal', 'beach volejbal'], 'Snowboarding': ['snowboard'], 'Skateboarding': ['skateboard'], 'Bobování': ['boby', 'bob'],
        'Saně': ['sáňkování'], 'Parkurové skákání': ['parkur', 'skoky na koni'], 'Dostihový sport': ['dostihy'], 'Běh na 100 m': ['sprint', 'stovka'],
        'Sportovní lezení': ['lezení'], 'Kraul': ['volný způsob'], 'Bandy': ['bandy hokej'], 'Sportovní gymnastika': ['sportovní gymnastika'],
        // Jiný zápis či zkrácený název, který by v popisu odpověď prozradil („česky též košíková, zkráceně basket“, „rugby union“, „džudo“)
        'Ragby': ['rugby'], 'Basketbal': ['basket', 'košíková'], 'Judo': ['džudo']
    };
    const sportFacts = (item) => {
        const f = item.f;
        return [
            f.players ? { label: 'Hráčů na hřišti', value: `${f.players} za tým` } : null,
            f.oh ? { label: 'Na olympiádě od', value: String(f.oh) } : null,
            f.from ? { label: 'Vznik', value: String(f.from) } : null,
            f.origin ? { label: 'Země původu', value: f.origin } : null
        ].filter(Boolean);
    };
    // Vybavení bez názvu sportu (tenisová raketa by prozradila tenis)
    const equipmentOf = (item) => (item.f.uses || []).filter(use => !censorName(use, [item.n, ...(SPORT_NAME_ALIASES[item.n] || [])].join(', ')).includes('[***]'));

    // --- Kluby, sportoviště a soutěže ---

    // Zkratky právní formy a klubů před nebo za jménem (FC Barcelona, Real Madrid CF): bez nich se klub běžně jmenuje
    const CLUB_TAGS = new Set(['fc', 'ac', 'as', 'sc', 'sk', 'fk', 'cf', 'ssc', 'hc', 'bk', 'bc', 'tj', 'afc', 'ca', 'cd', 'ud', 'rc', 'ks', 'kk', 'hk', 'fbc', 'fotbalový', 'klub', 'club', 'football', 'calcio']);
    const shortClubName = (name) => {
        const words = name.split(/\s+/);
        while (words.length > 1 && CLUB_TAGS.has(normalizeAnswer(words[0]))) words.shift();
        while (words.length > 1 && CLUB_TAGS.has(normalizeAnswer(words[words.length - 1]))) words.pop();
        return words.join(' ');
    };
    const clubFacts = (item, mode) => {
        const f = item.f;
        const full = mode === 'result' || mode === 'card';
        return [
            full ? { label: 'Sport', value: f.sport } : null,
            f.land ? { label: 'Země', value: f.land } : null,
            full && f.city ? { label: 'Město', value: f.city } : null,
            f.from ? { label: 'Založen', value: String(f.from) } : null,
            f.arena ? { label: 'Domácí aréna', value: f.arena } : null,
            f.league ? { label: 'Soutěž', value: f.league } : null
        ].filter(Boolean);
    };
    // Domácí tým, který nese jméno sportoviště (Ōita Stadium – Óita Trinita, Anfield Road – Anfield), jméno prozradí
    const nameWords = (text) => normalizeAnswer(text).split(' ').filter(word => word.length >= 4);
    const sharesName = (a, b) => nameWords(a).some(word => nameWords(b).some(other => other.slice(0, 4) === word.slice(0, 4)));
    const venueFacts = (item, mode) => {
        const f = item.f;
        const full = mode === 'result' || mode === 'card';
        const tenants = (f.tenants || []).filter(tenant => !sharesName(tenant, item.n));
        return [
            f.land ? { label: 'Země', value: f.land } : null,
            full && f.loc ? { label: 'Umístění', value: f.loc } : null,
            f.opened ? { label: 'Otevřeno', value: String(f.opened) } : null,
            f.capacity ? { label: 'Kapacita', value: `${formatNumber(f.capacity)} diváků` } : null,
            tenants.length ? { label: tenants.length > 1 ? 'Domácí týmy' : 'Domácí tým', value: tenants.join(', ') } : null,
            (f.sports || []).length ? { label: 'Sport', value: f.sports.join(', ') } : null
        ].filter(Boolean);
    };
    const competitionFacts = (item) => {
        const f = item.f;
        return [
            { label: 'Sport', value: f.sport },
            f.land ? { label: 'Země', value: f.land } : null,
            f.from ? { label: 'Od roku', value: String(f.from) } : null,
            f.organizer ? { label: 'Pořadatel', value: f.organizer } : null
        ].filter(Boolean);
    };
    // Mapa místa klubu či sportoviště
    const placeMap = (item, span) => item.la === undefined ? null
        : { type: 'map', lat: item.la, lon: item.lo, span, highlightIso: '', label: item.c === 'kluby' ? 'Sídlo klubu je uprostřed' : 'Sportoviště je uprostřed' };
    const placeHints = (item) => placeHintList(item).filter(hint => hint.kind !== 'visual' || hint.spec);
    const placeHintList = (item) => {
        const f = item.f;
        if (item.c === 'kluby') {
            return [
                { kind: 'facts', label: 'o klubu', icon: 'flag', facts: [f.land ? { label: 'Země', value: f.land } : null, f.from ? { label: 'Založen', value: String(f.from) } : null].filter(Boolean) },
                { kind: 'visual', spec: placeMap(item, 30) },
                { kind: 'facts', label: 'aréna a soutěž', icon: 'building-2', facts: [f.city ? { label: 'Město', value: f.city } : null, f.arena ? { label: 'Domácí aréna', value: f.arena } : null, f.league ? { label: 'Soutěž', value: f.league } : null].filter(Boolean) },
                { kind: 'photo' }
            ];
        }
        return [
            { kind: 'facts', label: 'o sportovišti', icon: 'flag', facts: [f.land ? { label: 'Země', value: f.land } : null, f.opened ? { label: 'Otevřeno', value: String(f.opened) } : null].filter(Boolean) },
            { kind: 'visual', spec: placeMap(item, 30) },
            { kind: 'facts', label: 'kapacita a týmy', icon: 'users', facts: venueFacts(item, 'name').filter(fact => ['Kapacita', 'Domácí tým', 'Domácí týmy', 'Sport'].includes(fact.label)) },
            { kind: 'photo' }
        ];
    };
    const competitionHints = (item) => [
        { kind: 'facts', label: 'sport', icon: 'trophy', facts: [{ label: 'Sport', value: item.f.sport }] },
        { kind: 'facts', label: 'původ', icon: 'flag', facts: competitionFacts(item).filter(fact => fact.label !== 'Sport') },
        { kind: 'photo' }
    ];
    // Kapacita se porovnává v řádech (hala na 10 000 diváků k halám, ne k obřímu stadionu)
    const capacityNearness = (a, b) => a && b ? -Math.abs(Math.log10(a / b)) * 3 : 0;

    // --- Hry: deskové a karetní hry, šachy, videohry ---

    const GAME_CATEGORIES = new Set(['deskove', 'sachy', 'videohry']);
    const isGame = (item) => GAME_CATEGORIES.has(item.c);
    const list = (values) => [].concat(values || []).join(', ');
    // Údaj, který obsahuje slovo názvu hry (série Grand Theft Auto u GTA V, autor Fischer u Fischerových šachů), by odpověď prozradil
    // Slova oboru (šach, šachový) nic neprozradí
    const stemWords = (text) => normalizeAnswer(String(text)).split(/[^a-z0-9]+/).filter(word => word.length >= 5 && !word.startsWith('sach'));
    const ownWords = (item) => item.n.split(/\s+/).filter(word => !/^šach/iu.test(word)).join(' ');
    const revealsName = (item, value) => (ownWords(item) && censorName(String(value), ownWords(item)).includes('[***]'))
        || stemWords(item.n).some(word => stemWords(value).some(other => other.startsWith(word.slice(0, Math.min(5, word.length - 1)))));
    const fact = (item, label, value) => value === undefined || value === '' || (Array.isArray(value) && !value.length) || revealsName(item, list(value))
        ? null : { label, value: Array.isArray(value) ? list(value) : String(value) };
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;

    // Deskové a karetní hry: druh je u otázky vidět („Která karetní hra to je?“), nesprávné možnosti jsou stejného druhu
    const BOARD_TITLES = { 'desková hra': 'Která desková hra to je?', 'karetní hra': 'Která karetní hra to je?', 'sběratelská karetní hra': 'Která karetní hra to je?',
        'hra na hrdiny': 'Která hra na hrdiny to je?' };
    const BOARD_FAMILY = { 'sběratelská karetní hra': 'karetní hra', 'hra s kameny': 'desková hra', 'stolní hra': 'desková hra', 'válečná hra': 'hra na hrdiny',
        'kostková hra': 'desková hra', 'hra na papíře': 'desková hra' };
    const boardFamily = (item) => BOARD_FAMILY[item.ty] || item.ty;
    const BOARD_ALIASES = {
        'Vrhcáby': ['backgammon'], 'Člověče, nezlob se!': ['Člověče nezlob se', 'Člověče'], 'Madžong': ['mahjong', 'mah-jongg'], 'Go': ['baduk', 'weiqi'],
        'Osadníci z Katanu': ['Catan', 'Katan', 'Osadníci'], 'Čínské šachy': ['xiangqi'], 'Šógi': ['shogi', 'japonské šachy'], 'Othello': ['reversi'],
        'Pasiáns': ['solitaire', 'solitér'], 'Rummikub číselný': ['Rummikub'], 'Magic: The Gathering': ['Magic', 'MTG'], 'Jednadvacet': ['oko bere', 'oko'],
        "Texas hold 'em": ['Texas holdem', 'hold em'], 'Pokémon Trading Card Game': ['Pokémon TCG', 'pokémon karty'], 'Dungeons & Dragons': ['D&D', 'DnD', 'Dungeons and Dragons'],
        'Krycí jména': ['Codenames'], 'Warhammer 40,000': ['Warhammer 40k', 'Warhammer'], 'Dostihy a sázky': ['Dostihy'], 'Piškvorky': ['tic-tac-toe'],
        'Mankala': ['mancala'], 'Taroky': ['tarok'], 'Through the Ages: Příběh civilizace': ['Through the Ages'], 'Dáma': ['dámu'],
        'Cestovní piškvorky': ['Connect Four', 'čtyři v řadě']
    };
    const playersOf = (f) => f.min === undefined ? undefined : f.max === undefined || f.max === f.min ? String(f.min) : `${f.min}–${f.max}`;
    const boardFacts = (item, mode) => {
        const f = item.f || {};
        const full = mode === 'result' || mode === 'card';
        return [
            full ? fact(item, 'Druh', item.ty) : null,
            fact(item, 'Hráčů', playersOf(f)),
            fact(item, 'Vznik', f.year),
            fact(item, (f.by || []).length > 1 ? 'Autoři' : 'Autor', f.by),
            fact(item, 'Země původu', f.land),
            fact(item, 'Vydavatel', f.pub)
        ].filter(Boolean);
    };
    const boardHints = (item, ctx, type) => {
        const facts = boardFacts(item, type);
        const pick = (...labels) => facts.filter(entry => labels.includes(entry.label));
        if (type === 'author') {
            return [
                { kind: 'facts', label: 'o hře', icon: 'dices', facts: pick('Hráčů', 'Vznik', 'Země původu') },
                { kind: 'facts', label: 'vydavatel', icon: 'building-2', facts: pick('Vydavatel') },
                { kind: 'photo' }
            ];
        }
        return [
            { kind: 'facts', label: 'o hře', icon: 'dices', facts: pick('Hráčů', 'Vznik') },
            { kind: 'facts', label: 'autor a původ', icon: 'pen-line', facts: pick('Autor', 'Autoři', 'Země původu', 'Vydavatel') },
            { kind: 'photo' }
        ];
    };
    // „Kdo hru vymyslel?“: jen u her, jejichž autor je člověk (ne vydavatel), nesprávné možnosti jsou autoři jiných her
    const AUTHOR_QUIZ_SHARE = 0.3;
    const isPersonName = (name) => /^\p{Lu}[\p{L}.'’-]+( \p{Lu}?[\p{L}.'’-]+){1,3}$/u.test(name || '');
    const authorsOf = (item) => ((item.f || {}).by || []).filter(isPersonName);
    const authorQuestion = (item, ctx, rng) => {
        const own = authorsOf(item);
        if (!own.length || revealsName(item, list(own))) return null;
        const ownKeys = new Set(own.map(normalizeAnswer));
        const candidates = (ctx.items || []).filter(other => other.c === 'deskove' && other.q !== item.q && authorsOf(other).length
            && !authorsOf(other).some(name => ownKeys.has(normalizeAnswer(name))));
        const score = (other) => -Math.abs(((other.f || {}).year || 1950) - ((item.f || {}).year || 1950)) / 15 + ((item.cz === 1) === (other.cz === 1) ? 2 : 0);
        const wrong = takeDistinct(rankBySimilarity(candidates, score, rng), 3, new Set(ownKeys), other => authorsOf(other)[0]).map(other => authorsOf(other)[0]);
        if (wrong.length < 3) return null;
        return {
            type: 'author',
            title: 'Kdo hru vymyslel?',
            showName: true,
            choices: shuffle([own[0], ...wrong], rng).map(name => ({ id: `autor-${name}`, label: name, correct: name === own[0] })),
            accepted: [...new Set(own.flatMap(name => [name, name.split(' ').slice(-1)[0]]))],
            placeholder: 'Napiš jméno…',
            answerLabel: own[0]
        };
    };

    // Šachy: druh položky (figura, zahájení, pravidlo, soutěž…) určuje otázku a nesprávné možnosti
    const CHESS_GROUPS = { figura: 'figura', 'zahájení': 'zahajeni', 'soutěž': 'soutez', partie: 'partie', 'počítač': 'pocitac', varianta: 'varianta' };
    const chessGroup = (item) => CHESS_GROUPS[item.ty] || 'pojem';
    const CHESS_TITLES = { figura: 'Která šachová figura to je?', zahajeni: 'Které šachové zahájení to je?', soutez: 'Která šachová soutěž to je?',
        partie: 'Která slavná šachová partie to je?', pocitac: 'Který šachový stroj nebo program to je?', varianta: 'Který druh šachu to je?' };
    const CHESS_KINDS = { pravidlo: 'pravidlo šachu', motiv: 'taktika a strategie', mat: 'matový obrazec', 'vybavení': 'vybavení a hodnocení', titul: 'šachový titul', organizace: 'organizace' };
    const CHESS_ALIASES = {
        'Caro-Kann': ['Caro-Kannova obrana'], 'Ruská obrana': ['Petrovova obrana', 'Petrovova'], 'Španělská hra': ['Ruy Lopez', 'španělská'],
        'Sicilská obrana': ['sicilská'], 'Francouzská obrana': ['francouzská'], 'Italská hra': ['italská', 'Giuoco piano'], 'Nevýhoda tahu': ['zugzwang', 'nevýhoda tahu'],
        'Šachový velmistr': ['velmistr', 'GM'], 'Mezinárodní šachová federace': ['FIDE'], 'Fischerovy šachy': ['šach960', 'Chess960', 'šachy 960'],
        'Bleskový šach': ['blitz', 'bleskovka'], 'Rapid šach': ['rapid'], 'Braní mimochodem': ['en passant'], 'Turek': ['Šachový Turek', 'Mechanický Turek'],
        'Mat bláznů': ['bláznův mat'], 'Ovčácký mat': ['školní mat'], 'Šachový engine': ['šachový program', 'šachový motor'], 'Stockfish': [],
        'Pěšec': ['pěšák'], 'Jezdec': ['kůň', 'koník'], 'Mistr FIDE': ['FM'], 'Mezinárodní mistr': ['IM'], 'Elo': ['Elo rating', 'ELO'],
        'Šachová olympiáda': ['olympiáda'], 'Simultánka': ['simultánní partie', 'simultán'], 'Šachová notace': ['notace']
    };
    const pawns = (value) => typeof value === 'number' ? plural(value, 'pěšec', 'pěšci', 'pěšců') : value;
    const chessFacts = (item, mode) => {
        const f = item.f || {};
        const full = mode === 'result' || mode === 'card';
        const group = chessGroup(item);
        if (group === 'figura') {
            return [fact(item, 'Hodnota', pawns(f.value)), fact(item, 'Na začátku partie', f.count !== undefined ? `${f.count} na každé straně` : undefined), fact(item, 'Tah', f.move)].filter(Boolean);
        }
        if (group === 'zahajeni') return [fact(item, 'Skupina', f.group), fact(item, 'Kód ECO', f.eco), fact(item, 'Tahy', f.moves)].filter(Boolean);
        return [
            group === 'pojem' ? fact(item, 'Druh', CHESS_KINDS[item.ty]) : null,
            fact(item, group === 'partie' ? 'Rok' : group === 'soutez' && !f.players ? 'Od roku' : 'Vznik', f.year),
            fact(item, 'Místo', f.place),
            fact(item, (f.by || []).length > 1 ? 'Autoři' : 'Autor', f.by),
            fact(item, group === 'partie' ? 'Hráli' : 'Hráči', f.players),
            fact(item, 'Slavní vítězové', f.champ),
            fact(item, 'Porazil', f.beat),
            fact(item, group === 'pocitac' ? 'Co dělá' : group === 'pojem' ? 'Jak to vypadá' : 'Jak se hraje', f.rule)
        ].filter(Boolean).filter(entry => full || entry.label !== 'Druh' || group === 'pojem');
    };
    const chessHints = (item) => {
        const facts = chessFacts(item, 'name');
        const pick = (...labels) => facts.filter(entry => labels.includes(entry.label));
        const group = chessGroup(item);
        if (group === 'figura') return [{ kind: 'facts', label: 'hodnota', icon: 'scale', facts: pick('Hodnota', 'Na začátku partie') }, { kind: 'facts', label: 'tah', icon: 'navigation', facts: pick('Tah') }, { kind: 'photo' }];
        if (group === 'zahajeni') return [{ kind: 'facts', label: 'skupina', icon: 'layers', facts: pick('Skupina', 'Kód ECO') }, { kind: 'facts', label: 'tahy', icon: 'list-ordered', facts: pick('Tahy') }, { kind: 'photo' }];
        if (group === 'pojem') return [{ kind: 'facts', label: 'druh', icon: 'tag', facts: pick('Druh') }, { kind: 'facts', label: 'jak to vypadá', icon: 'info', facts: pick('Jak to vypadá') }, { kind: 'photo' }];
        return [
            { kind: 'facts', label: 'kdy a kde', icon: 'calendar', facts: pick('Rok', 'Od roku', 'Vznik', 'Místo', 'Autor', 'Autoři') },
            { kind: 'facts', label: 'šachisté', icon: 'users', facts: pick('Hráli', 'Hráči', 'Slavní vítězové', 'Porazil') },
            { kind: 'facts', label: group === 'pocitac' ? 'co dělá' : 'jak se hraje', icon: 'info', facts: pick('Jak se hraje', 'Co dělá') },
            { kind: 'photo' }
        ];
    };

    // Videohry: rok a žánr → vývojář → série a platformy → fotka; občas „Které studio hru vyvinulo?“
    const STUDIO_QUIZ_SHARE = 0.25;
    const videoFacts = (item, mode) => {
        const f = item.f || {};
        return [
            fact(item, 'Vydáno', f.year),
            fact(item, 'Žánr', f.gen),
            fact(item, 'Vývojář', f.dev),
            fact(item, 'Vydavatel', (f.pub || []).filter(name => !(f.dev || []).includes(name))),
            fact(item, 'Série', f.ser),
            fact(item, 'Platformy', f.plat),
            mode === 'result' || mode === 'card' ? fact(item, 'Země', f.land) : null
        ].filter(Boolean);
    };
    const videoHints = (item, ctx, type) => {
        const facts = videoFacts(item, type);
        const pick = (...labels) => facts.filter(entry => labels.includes(entry.label));
        if (type === 'studio') {
            const others = studioGames(item, ctx);
            return [
                { kind: 'facts', label: 'o hře', icon: 'joystick', facts: pick('Vydáno', 'Žánr', 'Platformy') },
                { kind: 'facts', label: 'série a země', icon: 'flag', facts: [...pick('Série'), ...[fact(item, 'Země', (item.f || {}).land)].filter(Boolean)] },
                { kind: 'facts', label: 'další hry', icon: 'layers', facts: others.length ? [{ label: 'Další hry', value: others.join(', ') }] : [] }
            ];
        }
        return [
            { kind: 'facts', label: 'rok a žánr', icon: 'calendar', facts: pick('Vydáno', 'Žánr') },
            { kind: 'facts', label: 'vývojář', icon: 'code', facts: pick('Vývojář', 'Vydavatel') },
            { kind: 'facts', label: 'série a platformy', icon: 'joystick', facts: pick('Série', 'Platformy') },
            { kind: 'photo' }
        ];
    };
    const studioOf = (item) => ((item.f || {}).dev || [])[0];
    // Slova studia, podle kterých ho hráč pozná i bez přípon (Rockstar North – Rockstar, Bethesda Game Studios – Bethesda)
    const STUDIO_SUFFIX = /\s+(Studios?|Games|Entertainment|Interactive|Software|Productions|Inc\.?|Ltd\.?|Corporation|Company|North|Montreal|Montréal|Softworks|Digital|Media|Game Studio|Game Studios|AB|GmbH|s\.r\.o\.|a\.s\.)$/iu;
    const studioStem = (name) => {
        let stem = name;
        for (let i = 0; i < 3; i++) stem = stem.replace(STUDIO_SUFFIX, '');
        return stem;
    };
    const studioGames = (item, ctx) => (ctx.items || []).filter(other => other.c === 'videohry' && other.q !== item.q && studioOf(other) === studioOf(item))
        .sort((a, b) => (b.k || 0) - (a.k || 0)).slice(0, 2).map(other => other.n);
    const studioQuestion = (item, ctx, rng) => {
        const own = studioOf(item);
        if (!own || revealsName(item, studioStem(own)) || !ctx.items) return null;
        const ownStems = new Set([own, ...((item.f || {}).pub || [])].map(name => normalizeAnswer(studioStem(name))));
        const others = ctx.items.filter(other => other.c === 'videohry' && studioOf(other) && !ownStems.has(normalizeAnswer(studioStem(studioOf(other))))
            && !((other.f || {}).pub || []).some(name => ownStems.has(normalizeAnswer(studioStem(name)))));
        const f = item.f || {};
        const score = (other) => -Math.abs((other.f.year || 2000) - (f.year || 2000)) / 4 + ((other.f.gen || []).some(genre => (f.gen || []).includes(genre)) ? 2 : 0)
            + ((item.cz === 1) === (other.cz === 1) ? 2 : -2) + (other.k === 1 ? 1 : 0);
        const wrong = takeDistinct(rankBySimilarity(others, score, rng), 3, new Set([normalizeAnswer(own)]), other => studioOf(other)).map(other => studioOf(other));
        if (wrong.length < 3) return null;
        return {
            type: 'studio',
            title: 'Které studio hru vyvinulo?',
            showName: true,
            choices: shuffle([own, ...wrong], rng).map(name => ({ id: `studio-${name}`, label: name, correct: name === own })),
            accepted: [...new Set([own, studioStem(own)])],
            placeholder: 'Napiš studio…',
            answerLabel: own
        };
    };
    // Psané odpovědi u videoher: zkratka GTA, název před dvojtečkou (Mafia: The City of Lost Heaven – Mafia), jen když je v kategorii jediný
    const videoAliases = (item, ctx) => {
        const aliases = [];
        if (/^Grand Theft Auto/.test(item.n)) aliases.push(item.n.replace(/^Grand Theft Auto:?/, 'GTA').trim());
        if (/^Counter-Strike: Global Offensive$/.test(item.n)) aliases.push('CS:GO', 'CS GO');
        if (/^The Elder Scrolls V: Skyrim$/.test(item.n)) aliases.push('Skyrim');
        const prefix = item.n.split(':')[0].trim();
        if (prefix !== item.n && prefix.length >= 4) {
            const same = (ctx.items || []).filter(other => other.c === 'videohry' && other.n.split(':')[0].trim() === prefix);
            if (same.length === 1) aliases.push(prefix);
        }
        return aliases;
    };
    const gamesSimilarity = (item, other) => {
        const f = item.f || {};
        const g = other.f || {};
        const yearGap = f.year && g.year ? Math.min(Math.abs(f.year - g.year), 200) : 30;
        const czech = (item.cz === 1) === (other.cz === 1) ? 2 : 0;
        if (item.c === 'deskove') {
            // Druh je u otázky vidět: desková hra mezi karetními by byla poznat hned
            return (boardFamily(item) === boardFamily(other) ? 6 : -25) - yearGap / 40 + czech + (f.land && f.land === g.land ? 1 : 0);
        }
        if (item.c === 'sachy') {
            const same = chessGroup(item) === chessGroup(other);
            return (same ? 20 : -30) + (item.ty === other.ty ? 3 : 0) + (f.group && f.group === g.group ? 3 : 0);
        }
        // Videohry: z podobné doby a žánru, ne ze stejné série (série je mezi nápovědami) ani od stejného studia (vývojář je nápověda)
        return -yearGap / 4 + ((f.gen || []).some(genre => (g.gen || []).includes(genre)) ? 2 : 0) + czech
            - (f.ser && f.ser === g.ser ? 6 : 0) - (studioOf(item) && studioOf(item) === studioOf(other) ? 3 : 0);
    };
    const gameFacts = (item, ctx, mode) => item.c === 'deskove' ? boardFacts(item, mode) : item.c === 'sachy' ? chessFacts(item, mode) : videoFacts(item, mode);
    const gameSubtitle = (item) => {
        const f = item.f || {};
        if (item.c === 'deskove') return [item.ty, f.year, f.land].filter(Boolean).join(' · ');
        if (item.c === 'sachy') return [chessGroup(item) === 'pojem' ? CHESS_KINDS[item.ty] : item.ty, f.moves || f.year].filter(Boolean).join(' · ');
        return [f.year, studioOf(item)].filter(Boolean).join(' · ');
    };

    // --- Společné ---

    // Nesprávné možnosti: sportovci stejného pohlaví, doby a sportu (k Čechovi Češi); hry stejného druhu a podobné doby;
    // sporty ze stejné skupiny (míčové, zimní, bojové) – ale ne ty, které jdou na fotce splést (plavání × kraul)
    const similarity = (item, other) => {
        if (isGame(item)) return gamesSimilarity(item, other);
        const f = item.f || {};
        const g = other.f || {};
        if (item.c === 'sportovci') {
            // Sport je u otázky vidět („tenista“): přednost před zemí, ta řadí až sportovce téhož sportu
            return personSimilarity(item, other) + (f.sport === g.sport ? 14 : -14) + (f.land && f.land === g.land ? 2 : 0)
                // Čech k Čechům, ne jediný Čech mezi Američany (Zátopek ke Carlu Lewisovi)
                + ((item.cz === 1) === (other.cz === 1) ? 2 : -3);
        }
        if (item.c === 'olympiady') return (f.type === g.type ? 6 : 0) - Math.abs(f.year - g.year) / 8;
        if (item.c === 'kluby') {
            // Týž sport (jiný sport je vidět ze druhu klubu), potom stejná soutěž a doba vzniku
            return (f.sport === g.sport ? 14 : -14) + (f.league && f.league === g.league ? 3 : 0) + (f.land && f.land === g.land ? 2 : 0)
                + (f.y && g.y ? -Math.min(Math.abs(f.y - g.y), 90) / 30 : 0)
                // Český klub k českým, ne jediný český mezi zahraničními (Mladá Boleslav mezi Benficou, Crystal Palace a PSV)
                + ((item.cz === 1) === (other.cz === 1) ? 2 : -3);
        }
        if (item.c === 'sportoviste') {
            // Druh je u otázky vidět: okruh mezi stadiony (nebo naopak) by byl poznat hned; stadion a aréna se pletou méně
            const kindGap = item.ty === other.ty ? 0 : ['stadion', 'aréna'].includes(item.ty) && ['stadion', 'aréna'].includes(other.ty) ? -3 : -30;
            return kindGap + (f.land && f.land === g.land ? 2 : 0) + capacityNearness(f.capacity, g.capacity) + (f.y && g.y ? -Math.min(Math.abs(f.y - g.y), 90) / 30 : 0)
                + ((f.sports || [])[0] && (f.sports || [])[0] === (g.sports || [])[0] ? 3 : 0);
        }
        if (item.c === 'souteze') return (f.sport === g.sport ? 12 : -4) + (f.land && f.land === g.land ? 2 : 0);
        const tags = tagsOf(item);
        const otherTags = tagsOf(other);
        // Plavecké způsoby se mezi sebou splést nedají, s plaváním ano
        const bothStyles = tags.includes('styl') && otherTags.includes('styl');
        if (!bothStyles && tags.some(tag => isCrossTag(tag) && otherTags.includes(tag))) return -Infinity;
        // Plavecké způsoby jen mezi sebou, atletické disciplíny taky
        for (const tag of ['styl', 'atletika']) if (tags.includes(tag) !== otherTags.includes(tag)) return -10;
        return 2 * tags.filter(tag => !isCrossTag(tag) && otherTags.includes(tag)).length;
    };

    const factsOf = (item, ctx, mode) => {
        if (isGame(item)) return gameFacts(item, ctx, mode);
        if (item.c === 'sportovci') return athleteFacts(item, ctx, mode);
        if (item.c === 'olympiady') return gamesFacts(item, ctx, mode);
        if (item.c === 'kluby') return clubFacts(item, mode);
        if (item.c === 'sportoviste') return venueFacts(item, mode);
        if (item.c === 'souteze') return competitionFacts(item);
        const facts = sportFacts(item);
        const equipment = equipmentOf(item);
        if ((mode === 'result' || mode === 'card') && equipment.length) facts.push({ label: 'Vybavení', value: equipment.join(', ') });
        return facts;
    };

    // Hlavní obrázek, který neukazuje sportovní osobnost nebo sportoviště (quiz-core.js offSubjectRule, npm run audit:obrazky): hrob,
    // pamětní deska, známka; u sportoviště mapa, plán, model nebo logo
    const offSubjectPhoto = core.offSubjectRule({
        words: { sportovci: core.OFF_SUBJECT.memorial, sportoviste: core.OFF_SUBJECT.depiction },
        ids: ['Q380267']
    });

    return {
        id: 'sport',
        title: 'Sport a hry',
        icon: 'trophy',
        emoji: '🏆',
        color: 'red',
        dataFile: 'data/sport.json',
        subtitleIcon: 'medal',
        words: {
            question: 'Kdo nebo co to je?',
            one: 'pojem',
            next: 'Další otázka',
            atlas: 'Atlas sportu a her',
            placeholder: 'Napiš odpověď…',
            tierKnown: 'Slavní sportovci, známé sporty, poválečné olympiády a známé hry',
            czechBadge: 'Česká stopa'
        },
        categories: CATEGORIES,
        offSubjectPhoto,

        similarity,
        // Olympijské hry se podle pořadatelské země nepárují (dvoje hry téhož města by byly dvě správné odpovědi)
        culture: (item) => item.c === 'olympiady' ? [] : undefined,

        // Slova, která v popisu zůstávají vidět, i když jsou mezi přijímanými odpověďmi: u her pořadatelské město je vodítko
        keepWords: (type, item) => type === 'name' && item.c === 'olympiady' ? [item.f.host, ...(item.f.names || []), item.f.land] : [],

        // Psané odpovědi: příjmení sportovce (jen jednoznačné), u her „LOH 1952“ i „Helsinky 1952“, u sportů běžné názvy
        nameAliases: (item, ctx) => {
            if (item.c === 'sportovci') {
                const { words, fullNames } = indexOf(ctx);
                return [...new Set(item.n.split(/\s+/).slice(1))].filter(word => word.length >= 4 && !word.includes('.')
                    && words.get(normalizeAnswer(word)) === 1 && !fullNames.has(normalizeAnswer(word)));
            }
            if (item.c === 'olympiady') {
                const year = item.f.year;
                return [gameLabel(item), ...hostAnswers(item).map(city => `${city} ${year}`)];
            }
            if (item.c === 'kluby') {
                const short = shortClubName(item.n);
                const { shortNames } = indexOf(ctx);
                return short !== item.n && short.length >= 4 && shortNames.get(normalizeAnswer(short)) === 1 ? [short] : [];
            }
            if (item.c === 'deskove') return BOARD_ALIASES[item.n] || [];
            if (item.c === 'sachy') return CHESS_ALIASES[item.n] || [];
            if (item.c === 'videohry') return videoAliases(item, ctx);
            return SPORT_NAME_ALIASES[item.n] || [];
        },

        // Sportovec: občas „Ve kterém sportu se proslavil?“; olympiáda: občas „Kde se konaly?“;
        // atletické disciplíny a plavecké způsoby se ptají vlastní otázkou
        specialQuestion: (item, ctx, rng) => {
            // Deskové hry: občas „Kdo hru vymyslel?“, videohry „Které studio hru vyvinulo?“; šachy jen název
            if (item.c === 'deskove') return rng() < AUTHOR_QUIZ_SHARE ? authorQuestion(item, ctx, rng) : null;
            if (item.c === 'videohry') return rng() < STUDIO_QUIZ_SHARE ? studioQuestion(item, ctx, rng) : null;
            if (item.c === 'sachy') return null;
            if (item.c === 'sportovci') {
                if (!(rng() < SPORT_QUIZ_SHARE) || !item.f.one || !SPORT_GROUPS[item.f.sport]) return null;
                const choices = sportChoices(item, ctx, rng);
                if (!choices) return null;
                return {
                    type: 'sport',
                    title: `Ve kterém sportu se proslavil${item.sx === 'f' ? 'a' : ''}?`,
                    showName: true,
                    choices,
                    accepted: [item.f.sport, ...(SPORT_ALIASES[item.f.sport] || [])],
                    placeholder: 'Napiš sport, třeba tenis',
                    answerLabel: item.f.sport
                };
            }
            if (item.c === 'olympiady') {
                if (!(rng() < HOST_QUIZ_SHARE)) return null;
                const choices = hostChoices(item, ctx, rng);
                if (!choices) return null;
                return {
                    type: 'host',
                    title: `Kde se konaly ${item.f.type === 'L' ? 'letní' : 'zimní'} olympijské hry ${item.f.year}?`,
                    showName: true,
                    choices,
                    accepted: hostAnswers(item),
                    placeholder: 'Napiš město…',
                    answerLabel: item.f.host
                };
            }
            const title = SPORT_TITLES.find(([tag]) => tagsOf(item).includes(tag));
            if (!title) return null;
            return {
                type: 'name',
                title: title[1],
                showName: false,
                choices: buildItemChoices(item, ctx.items, rng, other => similarity(item, other)),
                accepted: nameAnswers(item, SPORT_NAME_ALIASES[item.n] || []),
                placeholder: title[2],
                answerLabel: item.n
            };
        },
        censor: (type, text, item, ctx) => {
            if (type === 'sport') return censorSport(text, item);
            if (type === 'host') return censorHost(text, item, ctx);
            // Autor hry a studio videohry z popisu zmizí (i bez přípony: Rockstar North – Rockstar)
            if (type === 'author') return censorName(text, authorsOf(item).join(', '));
            if (type === 'studio') return censorName(text, [...(item.f.dev || []), ...(item.f.pub || [])].flatMap(name => [name, studioStem(name)]).join(', '));
            // U her se v popisu skryje jen rok, pořadatelské město je vodítko
            if (type === 'name' && item.c === 'olympiady') return censorGamesYear(text, item);
            return null;
        },
        findAnswer: (type, answer, item, ctx) => {
            if (type === 'sport') {
                const sport = [...indexOf(ctx).sportItems.values()].find(other => isAnswerMatch(answer, [other.n]));
                return sport ? { topic: 'sport', id: sport.q } : null;
            }
            if (type === 'host') {
                const game = indexOf(ctx).games.find(other => other.q !== item.q && isAnswerMatch(answer, hostAnswers(other)));
                return game ? { topic: 'zemepis', id: game.f.hosts[0] } : null;
            }
            return null;
        },
        // Obrázek sportu je otázka sama – je vidět hned, fotka už pak nápovědou není
        questionImage: (item, ctx, type) => item.c === 'sporty' && type === 'name' && item.im ? { file: item.im, hash: item.ih, label: 'Sport', icon: 'image' } : null,

        hints: (item, ctx, type) => {
            if (item.c === 'deskove') return boardHints(item, ctx, type);
            if (item.c === 'sachy') return chessHints(item);
            if (item.c === 'videohry') return videoHints(item, ctx, type);
            if (item.c === 'sportovci') {
                if (type === 'sport') return sportHints(item, ctx);
                // Nejdřív osa (doba), pak fakta (země, klub, medaile), nakonec fotka – podle ní slavné sportovce pozná každý
                return [{ kind: 'visual', spec: athleteTimeline(item) }, { kind: 'facts', facts: athleteFacts(item, ctx, type) }, { kind: 'photo' }];
            }
            if (item.c === 'olympiady') return type === 'host' ? hostHints(item, ctx) : gamesNameHints(item, ctx);
            if (item.c === 'kluby' || item.c === 'sportoviste') return placeHints(item);
            if (item.c === 'souteze') return competitionHints(item);
            const equipment = equipmentOf(item);
            return [
                { kind: 'facts', facts: sportFacts(item) },
                { kind: 'facts', label: 'vybavení', icon: 'dumbbell', facts: equipment.length ? [{ label: 'Vybavení', value: equipment.join(', ') }] : [] }
            ];
        },
        visual: (item, ctx, mode) => {
            if (item.c === 'sportovci') return mode === 'sport' ? null : athleteTimeline(item);
            if (item.c === 'olympiady') return mode === 'name' ? null : gamesMap(item, mode === 'host' ? 36 : 24);
            if (item.c === 'kluby' || item.c === 'sportoviste') return mode === 'name' ? null : placeMap(item, 12);
            return null;
        },
        facts: factsOf,
        // Otázka podle druhu: desková či karetní hra, šachová figura, zahájení, soutěž…
        questionTitle: (item) => {
            if (item.c === 'deskove') return BOARD_TITLES[item.ty] || null;
            if (item.c === 'sachy') return CHESS_TITLES[chessGroup(item)] || null;
            return null;
        },
        subtitle: (item) => {
            if (isGame(item)) return gameSubtitle(item);
            const f = item.f || {};
            if (item.c === 'sportovci') return [lifeRange(f), f.sport, f.land].filter(Boolean).join(' · ');
            if (item.c === 'olympiady') return [f.host, f.land].filter(Boolean).join(' · ');
            if (item.c === 'kluby') return [f.sport, f.land, f.from ? `od ${f.from}` : ''].filter(Boolean).join(' · ');
            if (item.c === 'sportoviste') return [item.ty, f.loc, f.land].filter(Boolean).join(' · ');
            if (item.c === 'souteze') return [item.ty, f.sport].filter(Boolean).join(' · ');
            return [item.ty, f.oh ? `na olympiádě od ${formatYear(f.oh)}` : ''].filter(Boolean).join(' · ');
        },
        coords: (item) => item.la !== undefined && item.c !== 'sportovci' && item.c !== 'sporty' ? { lat: item.la, lon: item.lo } : null,
        isCzech: (item) => item.cz === 1
    };
});
