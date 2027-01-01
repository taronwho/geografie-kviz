// Jména obyvatel, přídavná jména a jazyky od názvu místa (docs/sovicka/160-jmena-obyvatel.md): „Většinu obyvatel tvoří Rakušané“ prozradí
// Rakousko stejně jako jeho jméno. Zakrytí názvu (quiz-core.js getWordStems) zná skloňování a přídavná jména odvozená pravidlem, neumí ale
// jméno, které má jiný kmen (Rakušan, Polák, Turek, Řek, Fin, Němci, Vlám). Tady je seznam jen těch, která se z názvu odvodit nedají.
// Kmeny přídavných jmen národností, které už zná quiz-core.js (DEMONYMS: holandský, britský), se tu neopakují, předají se funkci create.
// Zakrývá se jen to, co patří k odpovědi, nikdy podle nesprávných možností: „Češi“ v popisu Rakouska zůstanou. Testy: tests/answer-leak.test.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantObyvatele = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';

    // Otázky dne od tohoto dne, trénink hned (quiz-core.js composeRound: legacyPeople)
    const FROM = '2026-12-29';

    // Místo → slova v 1. pádě: velkým písmenem obyvatel (Rakušan) nebo obyvatelka, když má jiný kmen (Polka), malým písmenem kmen přídavného
    // jména na -sk/-ck (khmersk: i khmerští, khmerština) nebo začátek jména jazyka (němčin). Místo se hledá i jako jedno ze slov názvu
    // (Dolní Sasko, Rakousko-Uhersko).
    const PLACES = {
        // Evropa
        'Belgie': 'Belgičan Vlám Valon vlámsk valonsk', 'Bělorusko': 'Bělorus', 'Bosna a Hercegovina': 'Bosňan Bosňák Hercegovec bosňáck', 'Bulharsko': 'Bulhar',
        'Česko': 'Čech Moravan Slezan moravsk slezsk', 'Čechy': 'Čech', 'Dánsko': 'Dán', 'Estonsko': 'Estonec', 'Finsko': 'Fin', 'Francie': 'Francouz', 'Chorvatsko': 'Chorvat',
        'Irsko': 'Ir', 'Island': 'Islanďan', 'Itálie': 'Ital', 'Litva': 'Litevec', 'Lotyšsko': 'Lotyš lotyšt', 'Lucembursko': 'Lucemburčan', 'Maďarsko': 'Maďar', 'Moldavsko': 'Moldavan',
        'Monako': 'Monačan Monegask Monegaska monegask', 'Německo': 'Němec Němka němčin', 'Nizozemsko': 'Nizozemec Holanďan', 'Norsko': 'Nor', 'Polsko': 'Polák Polka', 'Portugalsko': 'Portugalec',
        'Rakousko': 'Rakušan', 'Rumunsko': 'Rumun', 'Rusko': 'Rus', 'Řecko': 'Řek Řekyně', 'San Marino': 'Sanmariňan', 'Slovensko': 'Slovák Slovenka', 'Slovinsko': 'Slovinec',
        'Spojené království': 'Brit Angličan Skot Velšan velšt severoirsk', 'Srbsko': 'Srb', 'Španělsko': 'Španěl', 'Švédsko': 'Švéd', 'Švýcarsko': 'Švýcar', 'Turecko': 'Turek Turkyně', 'Ukrajina': 'Ukrajinec',
        // Asie, Afrika, Amerika, Oceánie
        'Ázerbájdžán': 'Ázer ázersk', 'Bangladéš': 'Bengálec bengálsk', 'Čína': 'Číňan', 'Gruzie': 'Gruzín', 'Fidži': 'Indofidžijec', 'Indie': 'Ind', 'Írán': 'Peršan persk', 'Japonsko': 'Japonec',
        'Jižní Korea': 'Korejec Jihokorejec', 'Kambodža': 'Khmer Khmér khmersk khmérsk', 'Kazachstán': 'Kazach kazašt', 'Kyrgyzstán': 'Kyrgyz', 'Malajsie': 'Malajec malajsk', 'Mongolsko': 'Mongol', 'Myanmar': 'Barmánec barmsk barmánsk tibetskobarmsk',
        'Severní Korea': 'Korejec Severokorejec', 'Sýrie': 'Syřan', 'Thajsko': 'Thajec Thaj Taj', 'Vietnam': 'Viet Vietnamec', 'Alžírsko': 'Alžířan', 'Čad': 'čadsk', 'Botswana': 'Tswan tswansk setswan',
        'Burundi': 'Rund kirund rundsk', 'Lesotho': 'Sothov Basoth sothsk sesoth', 'Laos': 'Lao Laov laosk', 'Madagaskar': 'Malgaš malgašsk malgašt', 'Rwanda': 'Baňarwand Banjarwand kiňarwand', 'Svazijsko': 'Svazij svazijsk siswat',
        'Togo': 'Tožan Togan tožsk', 'Tunisko': 'Tunisan', 'Spojené státy americké': 'Američan', 'Marshallovy ostrovy': 'Marshallan Maršálan marshallsk maršálsk', 'Nauru': 'Nauřan', 'Nový Zéland': 'Novozélanďan novozélandsk',
        'Svatá Lucie': 'Svatolucijec svatolucijsk', 'Svatý Kryštof a Nevis': 'svatokryštofsk', 'Svatý Tomáš a Princův ostrov': 'svatotomášsk', 'Svatý Vincenc a Grenadiny': 'svatovincentsk svatovincensk',
        // Území, země a kraje, zaniklé státy
        'Anglie': 'Angličan anglick', 'Skotsko': 'Skot', 'Wales': 'Velšan velšsk velšt', 'Baskicko': 'Bask Baskitka', 'Bavorsko': 'Bavor', 'Braniborsko': 'Branibor', 'Bretaň': 'Breton bretonsk', 'Durynsko': 'Durynk',
        'Grónsko': 'Gróňan Grónec', 'Hesensko': 'Hesan Hesenec', 'Prusko': 'Prus', 'Sasko': 'Sas', 'Sardinie': 'Sard sardsk', 'Slezsko': 'Slezan', 'Valonsko': 'Valon', 'Vlámské': 'Vlám', 'Uhersko': 'Uher Uhř',
        'Frísko': 'Fríz Fris frísk', 'Burgundsko': 'Burgunď Burgund', 'Laponsko': 'Laponec', 'Morava': 'Moravan moravsk', 'Normandie': 'Norman', 'Tyrolsko': 'Tyrolan Tyrolák', 'Štýrsko': 'Štýřan',
        'Baškortostán': 'Baškir Baškort baškirsk', 'Čečensko': 'Čečenec', 'Čuvašsko': 'Čuvaš čuvašt', 'Ingušsko': 'Inguš ingušt', 'Kalmycko': 'Kalmyk', 'Marijsko': 'Marijec', 'Sacha': 'Jakut jakutsk', 'Tuva': 'Tuvinec tuvinsk',
        'Jugoslávie': 'Jugoslávec', 'Čerkesko': 'Čerkes',
        // Města a ostrovy
        'Athény': 'Atéňan aténsk', 'Brno': 'Brňan Brňák brněnsk', 'České Budějovice': 'Budějčák budějck', 'Cáchy': 'Cášan cášsk', 'Florencie': 'Florenťan florentsk', 'Hradec Králové': 'Hradečan Hradečák královéhradeck', 'Lipsko': 'Lipščan', 'New York': 'Newyorčan newyorsk',
        'Oslo': 'oselsk', 'Praha': 'Pražan Pražák', 'Řím': 'Říman římsk', 'Terst': 'Terstan', 'Ústí': 'Ústečan Ústečák ústeck', 'Jáva': 'Javánec javánsk jávsk', 'Kréta': 'Kréťan kreťan'
    };

    // Kmeny přídavných jmen (DEMONYMS), které patří k jinému, dnes zaniklému státu: „nástupce Sovětského svazu“ je u Ruska poctivé vodítko
    const FORMER = new Set(['sovětsk', 'československ']);
    // Název státu složený z přídavného jména a druhu (Rakouské císařství, Německá říše): platí i jména obyvatel té země
    const STATE_KIND = /(?:^|\s)(?:říše|císařství|království|republika|federace|impérium|monarchie|konfederace|knížectví|velkoknížectví|vévodství|velkovévodství|kurfiřtství|markrabství|hrabství|unie|stát|koruna|chanát|emirát|sultanát|kolonie|společenství)(?=\s|$)/u;

    const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const START = '(?<![\\p{L}\\p{N}])';
    const END = '(?![\\p{L}\\p{N}])';
    // Krátké jméno (Nor, Fin, Srb, Ir) jen s koncovkou pádu, ženského tvaru nebo přivlastnění: norma, finále, srbeček ani Irák se nezakryjí
    const SHORT = 4;
    const MALE = 'a|e|é|i|í|u|y|ů|em|ům|ech|ích|ovi|ové|ův|ov[aouyě]|ovým?|ových|ovými|ovou';
    const FEMALE = 'k(?:a|y|o|u|ou|ám|ách|ami)|ce|ek|čin\\p{Ll}*';
    const CASE = `(?:${MALE}|${FEMALE})?`;
    const nounPattern = (noun) => {
        const stem = (length) => escape(noun.slice(0, noun.length - length));
        const tail = noun.length > SHORT ? '\\p{Ll}*' : CASE;
        // Slovinec → Slovinci, Slovinka, Slovinčin (příjmení Němcová u Německa zůstane)
        if (/ec$/u.test(noun)) return `${stem(2)}(?:ec|c(?:${MALE})|${FEMALE})`;
        // Řek: řeka na začátku věty („Řeka Acheloos teče“) se nezakryje
        if (noun === 'Řek') return '(?:Řek(?:ů|ům|em|ovi|ové|ův|ov[aouyě]|ových|ovými)?|Řecích|(?<!(?:^|[.!?:]\\s|\\n)\\s*)Řek[yau])';
        // Turek → Turka, Turci, Turků (ne Turkmen ani Turkestán)
        if (/ek$/u.test(noun) && noun.length > SHORT) return `${stem(2)}(?:ek|k${CASE}|c(?:i|ích))`;
        // Polka → Polky, Polce, Polek
        if (/ka$/u.test(noun)) return `${stem(2)}(?:${FEMALE})`;
        // Řekyně → Řekyň, Řekyním
        if (/ně$/u.test(noun)) return `${stem(2)}[nň]\\p{Ll}*`;
        // Čech → Češi, Češka, v Čechách; Kazach → Kazaši
        if (/ch$/u.test(noun)) return `(?:${escape(noun)}(?:${tail}|ách|ám|ami)|${stem(2)}š\\p{Ll}*)`;
        // Polák → Poláci, Pražák → Pražačka
        if (/ák$/u.test(noun)) return `(?:${escape(noun)}${tail}|${stem(1)}c(?:i|í|ích)|${stem(2)}ač\\p{Ll}*)`;
        if (/[ck]$/u.test(noun)) return `(?:${escape(noun)}${tail}|${stem(1)}[cč]\\p{Ll}*)`;
        // Maďar → Maďaři
        if (/r$/u.test(noun)) return `(?:${escape(noun)}${tail}|${stem(1)}ř(?:i|í|ích))`;
        return `${escape(noun)}${tail}`;
    };
    // britsk → britský, britsky, britští, britština, britsko-americký (ne Skotsko u Spojeného království: to je jiné místo); řeck → řečtí,
    // řečtina; němčin → němčina
    const ADJECTIVE = '(?:ý|á|é|ou|y|ého|ému|ém|ých|ým|ými|o(?=[-–]|\\p{Ll}{3}))';
    const wordPattern = (word) => (/[sc]k$/u.test(word)
        ? `(?:${escape(word)}${ADJECTIVE}\\p{Ll}*|${escape(`${word.slice(0, -2)}${word.endsWith('ck') ? 'čt' : 'št'}`)}\\p{Ll}*)` : `${escape(word)}\\p{Ll}*`);
    const isNoun = (word) => /^\p{Lu}/u.test(word);
    // Složeniny: jihokorejský, Severokorejci, Hornoslezané; amerického bez předpony (jihoamerický není ze Spojených států)
    const PREFIXES = 'jiho|severo|východo|západo|středo|staro|novo|horno|dolno|ne|pro|proti|vnitro|mimo';
    const prefixed = (word) => (word === 'americk' ? wordPattern(word) : `(?:${PREFIXES})?${wordPattern(word)}`);
    const capital = (word) => word.charAt(0).toLocaleUpperCase('cs') + word.slice(1);
    const COMPOUND = `(?:${PREFIXES.split('|').map(capital).join('|')})`;
    const nounPatterns = (noun) => [nounPattern(noun), ...(noun.length > SHORT ? [COMPOUND + nounPattern(noun.charAt(0).toLocaleLowerCase('cs') + noun.slice(1))] : [])];

    // Obyvatel města a ostrova odvozený pravidlem z názvu: poslední souhláska se měkčí a přidá se -an (Čad → Čaďan, Brno → Brňan,
    // Olomouc → Olomoučan, Zlín → Zlíňan, Řím → Říman); složenina víceslovného názvu malým písmenem (Tel Aviv → telavivský)
    const SOFT = { n: 'ň', d: 'ď', t: 'ť', r: 'ř', c: 'č', k: 'č', h: 'ž' };
    const VOWELS = /[aeiouyáéěíóúůý]+$/iu;
    const MIN_JOINED = 6;
    const derived = (name) => {
        const words = name.split(/[\s\-–]+/u).filter(Boolean);
        const nouns = words.filter(word => /^\p{Lu}\p{L}{2,}$/u.test(word) && !/[ýáé]$/u.test(word)).map(word => word.replace(VOWELS, '')).filter(base => base.length >= 3)
            .flatMap(base => [base, ...(SOFT[base.slice(-1)] ? [base.slice(0, -1) + SOFT[base.slice(-1)]] : [])]).map(base => `${escape(base)}an\\p{Ll}*`);
        const joined = words.length > 1 && words.every(word => /^\p{Lu}/u.test(word)) ? words.join('').toLocaleLowerCase('cs').replace(VOWELS, '') : '';
        return { nouns, words: joined.length >= MIN_JOINED ? [`${escape(joined.slice(0, -1))}\\p{Ll}*(?:sk|ck|št|čt)\\p{Ll}*`] : [] };
    };

    // demonyms = [[kmen přídavného jména, stát]] z quiz-core.js
    const create = ({ demonyms = [] } = {}) => {
        const byPlace = new Map(Object.entries(PLACES).map(([place, words]) => [place, words.split(' ')]));
        for (const [stem, place] of demonyms) {
            if (FORMER.has(stem) || !/[sc]k$/u.test(stem)) continue;
            if (!byPlace.has(place)) byPlace.set(place, []);
            if (!byPlace.get(place).includes(stem)) byPlace.get(place).push(stem);
        }
        // Kmen přídavného jména → místo (Rakouské císařství → Rakousko); vlastní řádek místa má přednost (anglický → Anglie, ne Spojené království)
        const byAdjective = new Map();
        const note = (word, place) => { if (/[sc]k$/u.test(word) && !byAdjective.has(word)) byAdjective.set(word, place); };
        for (const [place, words] of Object.entries(PLACES)) [...(/^\p{L}+[sc]ko$/u.test(place) ? [place.slice(0, -1).toLocaleLowerCase('cs')] : []), ...words.split(' ')].forEach(word => note(word, place));
        demonyms.forEach(([stem, place]) => { if (!FORMER.has(stem)) note(stem, place); });
        const wordsOf = (name) => {
            const found = [];
            const add = (place) => { if (byPlace.has(place)) found.push(...byPlace.get(place)); };
            add(name);
            for (const word of name.split(/[\s\-–,]+/u).filter(Boolean)) {
                if (word !== name) add(word);
                // Názvy na -sko a -cko: množné číslo přídavného jména a jazyk (Norsko → norští, norština)
                if (/^\p{Lu}\p{L}+[sc]ko$/u.test(word)) found.push(word.slice(0, -1).toLocaleLowerCase('cs'));
                if (/^\p{Lu}\p{L}+[sc]k[ýáé]$/u.test(word) && STATE_KIND.test(name)) {
                    const stem = word.slice(0, -1).toLocaleLowerCase('cs');
                    found.push(stem);
                    // Jen lidé a jazyk té země, ne její další přídavná jména (moravský u Českého království)
                    if (byAdjective.has(stem)) found.push(...(byPlace.get(byAdjective.get(stem)) || []).filter(value => !/[sc]k$/u.test(value)));
                }
            }
            return found;
        };
        const cache = new Map();
        const CACHE_SIZE = 200;
        // Vzory pro názvy odpovědi: jména obyvatel (jen velkým písmenem) a přídavná jména s jazykem (i složená: jihokorejský).
        // place = odpovědí je místo: platí i pravidlo derived (Čaďan, Zlíňan)
        const patternsFor = (names, { place = false } = {}) => {
            const list = [...new Set((names || []).filter(name => typeof name === 'string' && name.trim()).map(name => name.trim()))];
            const key = `${place ? 1 : 0}|${list.join('|')}`;
            if (cache.has(key)) return cache.get(key);
            const words = [...new Set(list.flatMap(wordsOf))];
            const rules = place ? list.map(derived) : [];
            const nouns = [...words.filter(isNoun).flatMap(nounPatterns), ...rules.flatMap(rule => rule.nouns)];
            const others = [...words.filter(word => !isNoun(word)).map(prefixed), ...rules.flatMap(rule => rule.words)];
            const patterns = [
                nouns.length ? new RegExp(`${START}(?:${nouns.join('|')})${END}`, 'gu') : null,
                others.length ? new RegExp(`${START}(?:${others.join('|')})${END}`, 'giu') : null
            ].filter(Boolean);
            if (cache.size >= CACHE_SIZE) cache.clear();
            cache.set(key, patterns);
            return patterns;
        };
        return { patternsFor };
    };

    return { FROM, PLACES, create };
});
