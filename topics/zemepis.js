// Téma Zeměpis: státy, města, hory, řeky, vodní plochy, ostrovy, příroda, stavby a památky UNESCO (data/zemepis.json)
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const topic = factory(isNode ? require('../quiz-core.js') : root.MudrlantCore);
    if (isNode) module.exports = topic;
    else (root.MudrlantTopics = root.MudrlantTopics || []).push(topic);
})(typeof self !== 'undefined' ? self : this, (core) => {
    'use strict';

    const {
        CONTINENT_NAMES, CZECHIA_QID, getCountryNames, getContinent, getCountryAliases, censorCountry, getWordStems, normalizeAnswer,
        buildCountryChoices, findAnswerCountry, countryAnswers, formatFacts, formatNumber, formatPopulation, formatYear, getMapSpan,
        distanceKm, nearness, STATE_STEPS
    } = core;

    // mapSpan = kolik stupňů zeměpisné délky ukáže slepá mapa; sort = pořadí při procházení kategorie v učení
    const CATEGORIES = [
        { key: 'stat', label: 'Státy', one: 'stát', icon: 'flag', mapSpan: 14, sort: { by: 'name' } },
        { key: 'mesto', label: 'Města', one: 'město', icon: 'building-2', mapSpan: 24, sort: { by: 'pop', desc: true } },
        { key: 'hora', label: 'Hory a sopky', one: 'hora', icon: 'mountain', mapSpan: 24, sort: { by: 'elev', desc: true } },
        { key: 'reka', label: 'Řeky', one: 'řeka', icon: 'waves', mapSpan: 24, sort: { by: 'len', desc: true } },
        { key: 'jezero', label: 'Jezera a moře', one: 'vodní plocha', icon: 'droplets', mapSpan: 30, sort: { by: 'area', desc: true } },
        { key: 'ostrov', label: 'Ostrovy', one: 'ostrov', icon: 'palmtree', mapSpan: 30, sort: { by: 'area', desc: true } },
        { key: 'priroda', label: 'Příroda a krajina', one: 'přírodní místo', icon: 'trees', mapSpan: 24, sort: { by: 'name' } },
        { key: 'stavba', label: 'Stavby a památky', one: 'stavba', icon: 'landmark', mapSpan: 24, sort: { by: 'name' } },
        // Světové dědictví jako celá místa (historická města a centra, naleziště, kulturní krajiny); jednotlivé budovy jsou ve Stavbách
        { key: 'dedictvi', label: 'Památky UNESCO', one: 'památka UNESCO', icon: 'pyramid', mapSpan: 24, sort: { by: 'name' } }
    ];

    // Jak často se místo „Co je to za místo?“ ptáme „Ve kterém státě to je?“ (jen kde to dává smysl)
    const LOCATION_QUIZ_SHARE = 0.35;

    // Sporná území: Palestina a Kosovo, Jeruzalém a okolí – „Ve kterém státě to je?“ by nemělo jednu odpověď
    const DISPUTED = new Set(['Q219060', 'Q1246']);
    const ISRAEL = 'Q801';
    const JERUSALEM = { la: 31.78, lo: 35.22 };

    // Střed státu podle položky státu v datech (pro nejbližší státy u otázky „Ve kterém státě to je?“)
    const centres = new WeakMap();
    const countryCentres = (items) => {
        if (!centres.has(items)) centres.set(items, new Map(items.filter(item => item.c === 'stat' && item.la !== undefined).map(item => [item.q, item])));
        return centres.get(items);
    };
    // Města státu, která stát prozradí (hlavní město a města v datech): u „Pražského hradu“ je jasné, že jde o Česko
    const cityLists = new WeakMap();
    const citiesOf = (countryId, items) => {
        if (!cityLists.has(items)) {
            const byCountry = new Map();
            for (const item of items) {
                if (item.c !== 'mesto' || (item.co || []).length !== 1) continue;
                if (!byCountry.has(item.co[0])) byCountry.set(item.co[0], []);
                byCountry.get(item.co[0]).push(item);
            }
            cityLists.set(items, byCountry);
        }
        return cityLists.get(items).get(countryId) || [];
    };
    const capitalOf = (countryId, items) => {
        const state = countryCentres(items).get(countryId);
        return state && state.f && state.f.cap ? state.f.cap : '';
    };
    // Název obsahuje jméno města i v jiném tvaru (Pražský hrad, katedrála ve Vídni, v Hradci Králové) – všechna hlavní
    // slova jména před „nad“, „de“… (Frankfurt nad Mohanem → Frankfurt), ne obecné slovo (Karlův most × Most)
    const GENERIC_CITY_WORDS = new Set(['San', 'Santa', 'Santo', 'São', 'Saint', 'Sankt', 'Port', 'Puerto', 'Porto', 'New', 'Nové', 'Nový', 'Nová', 'Velké', 'Velký', 'Malé', 'Rio', 'Los', 'Las', 'El', 'La', 'Le']);
    const namesCity = (name, city) => {
        const head = city.split(/\s+/);
        const end = head.findIndex(part => !/^\p{Lu}/u.test(part));
        const words = head.slice(0, end < 0 ? head.length : end).filter(part => part.length >= 4 && !GENERIC_CITY_WORDS.has(part));
        const parts = name.split(/[\s\-–]+/);
        return words.length > 0 && words.every(word => getWordStems(word).filter(stem => stem.length >= 4)
            .some(stem => parts.some(part => part.startsWith(stem) && part.length <= stem.length + 4)));
    };

    // Hlavní město a známá velká města státu (malé město zná jen ten, kdo zná i stát)
    const knownCities = (countryId, items, item) => [capitalOf(countryId, items), ...citiesOf(countryId, items)
        .filter(city => city.q !== item.q && (city.k === 1 || (city.f || {}).pop >= 250000)).map(city => city.n)]
        .filter(city => city && city !== item.n);

    // Stejně pojmenovaná místa v různých státech (Birmingham, San José, Katedrála Notre-Dame) – u otázky na stát sporná
    const sharedNames = new WeakMap();
    const isSharedName = (item, items) => {
        if (!sharedNames.has(items)) {
            const countriesByName = new Map();
            for (const other of items) {
                const key = normalizeAnswer(other.n);
                if (!countriesByName.has(key)) countriesByName.set(key, new Set());
                for (const country of other.co || []) countriesByName.get(key).add(country);
            }
            sharedNames.set(items, countriesByName);
        }
        return (sharedNames.get(items).get(normalizeAnswer(item.n)) || new Set()).size > 1;
    };

    // Na stát se ptáme jen u míst v jednom známém státě, ne u států a ne když stát prozradí už název (Česká Lípa, Pražský hrad)
    const SEA_TYPES = new Set(['oceán', 'moře', 'vnitřní moře', 'okrajové moře', 'průliv', 'zátoka']);
    const canAskForCountry = (item, countries, items = []) => {
        // Moře, zálivy a průlivy omývají víc států (Finský záliv i Estonsko) – otázka by neměla jednu správnou odpověď
        if (SEA_TYPES.has(item.ty)) return false;
        if (item.c === 'stat' || (item.co || []).length !== 1 || !countries[item.co[0]] || isSharedName(item, items)) return false;
        // Řeka, která teče, pramení nebo má povodí i v jiném státě (pole ca: Spréva i v Česku, Siret na Ukrajině), by měla víc
        // správných odpovědí a sousední stát by byl „nesprávnou“ možností
        if ((item.ca || []).length) return false;
        const countryId = item.co[0];
        if (DISPUTED.has(countryId) || (countryId === ISRAEL && item.la !== undefined && distanceKm(item, JERUSALEM) < 25)) return false;
        // Místa v Česku: český název a popis (jižní Čechy, Jindřichohradecko, Morava) odpověď prozradí vždycky, otázka by byla zadarmo
        if (countryId === CZECHIA_QID) return false;
        // Jen název státu: místo uvnitř státu v názvu (Kansas City, New York) otázku nezradí, ostatní výskyty zakryje censor
        if (censorCountry(item.n, countries[countryId].name, getCountryAliases(item.co), { places: false }).includes('[***]')) return false;
        // U měst se jiná města nehledají (Dillí × Nové Dillí)
        return item.c === 'mesto' || !knownCities(countryId, items, item).some(city => namesCity(item.n, city));
    };

    // Hlavní číslo kategorie – podobně velká místa jsou lepší nesprávné možnosti (velkoměsto k velkoměstu)
    const SIZE_FACT = { stat: 'area', mesto: 'pop', hora: 'elev', reka: 'len', jezero: 'area', ostrov: 'area' };
    const isComparable = (a, b) => a > 0 && b > 0 && a / b > 0.4 && a / b < 2.5;

    const FACT_FORMATS = [
        ['cap', 'Hlavní město', value => value],
        ['pop', 'Počet obyvatel', formatPopulation],
        ['area', 'Rozloha', value => `${formatNumber(value)} km²`],
        ['elev', 'Nadmořská výška', value => `${formatNumber(value)} m`],
        ['len', 'Délka', value => `${formatNumber(value)} km`],
        ['h', 'Výška', value => `${formatNumber(value)} m`],
        ['depth', 'Největší hloubka', value => `${formatNumber(value)} m`],
        ['year', 'Vznik', formatYear],
        ['whs', 'Zápis do UNESCO', value => String(value)],
        ['mouth', 'Ústí do', value => value]
    ];
    // Jen po odpovědi a v atlasu: rekord (nejvyšší hora Afriky) by v nápovědě odpověď skoro řekl, úřední jazyk (finština) prozradí stát
    const RESULT_FORMATS = [
        ['rec', 'Rekord', value => value],
        ['lang', 'Úřední jazyk', value => value]
    ];

    // Kde místo leží: státy, u států a míst mimo státy kontinent
    const subtitle = (item, { countries }) => {
        const countryNames = getCountryNames(item, countries);
        if (item.c !== 'stat' && countryNames.length) return countryNames.join(', ');
        const continent = getContinent(item, countries);
        if (continent) return CONTINENT_NAMES[continent];
        return item.c === 'jezero' ? 'Mezinárodní vody' : 'Mimo území států';
    };

    // Hlavní obrázek z Wikidat, který neukazuje místo (pravidlo quiz-core.js offSubjectRule, audit npm run audit:obrazky): u přírody
    // a vod mapa, kresba nebo známka, zvíře místo národního parku (slon v Garambě, žirafa v Nairobi), rozhledna nebo kaple místo hory,
    // výhled z vrcholu; u staveb jako v Architektuře, u památek UNESCO mapa, plán, kresba nebo interiér. Položka zůstane, jen bez obrázku (app.js loadTopic, i v Dobývání a atlase)
    const NATURE_OFF = [...core.OFF_SUBJECT.depiction, 'location', 'topo', 'topographic', 'drainage basin'];
    const offSubjectPhoto = core.offSubjectRule({
        words: {
            mesto: core.OFF_SUBJECT.depiction, stavba: core.OFF_SUBJECT_BUILDINGS.words(), hora: [...NATURE_OFF, ...core.OFF_SUBJECT.summit],
            reka: NATURE_OFF, jezero: NATURE_OFF, ostrov: NATURE_OFF, priroda: NATURE_OFF, dedictvi: [...core.OFF_SUBJECT.depiction, ...core.OFF_SUBJECT.interior, 'location']
        },
        ids: [...core.OFF_SUBJECT_BUILDINGS.ids,
            // Řeky: hrad, kostel, vesnice, krajina jinde, ptáci, vinice, oběd u řeky, mapa povodí
            'Q237901', 'Q171436', 'Q215653', 'Q828869', 'Q26799', 'Q655754', 'Q155045', 'Q1673', 'Q118850',
            // Vodní plochy: velryba, ptáci
            'Q876470', 'Q1365115',
            // Hory: rozhledna, výhled z rozhledny, hrad, klášter, botanická zahrada, les, kaple
            'Q666418', 'Q3487012', 'Q1288656', 'Q452251', 'Q519263', 'Q587808', 'Q1345416', 'Q1578621',
            // Přírodní místa: zvířata a květiny místo parku, chata, brána, hrad, cedule, družstvo, práce v jeskyni, dům
            'Q192764', 'Q308893', 'Q532440', 'Q726863', 'Q391338', 'Q506511', 'Q675633', 'Q739993', 'Q949297', 'Q48608', 'Q856665', 'Q1480481',
            'Q1520200', 'Q716801', 'Q935435', 'Q1270310', 'Q1571380', 'Q8465595', 'Q12048882', 'Q12048884', 'Q12056211', 'Q1641326', 'Q11935101',
            'Q1539772', 'Q319356', 'Q201149', 'Q571322', 'Q168272',
            // Ostrovy: klokani, kraby, rypouši, mroži, tučňák, ptáci, ryby, traktor, letiště
            'Q210371', 'Q31063', 'Q46772', 'Q185018', 'Q914225', 'Q83639', 'Q233124', 'Q605839', 'Q938563'],
        // Družicový snímek ostrova nebo souostroví s názvem „map“ místo ukazuje
        keep: [...core.OFF_SUBJECT_BUILDINGS.keep, 'Q16635', 'Q166131', 'Q325652'],
        views: ['stavba', 'hora']
    });

    const SAME_LAND_FROM = '2026-12-31';
    const SAME_LAND = 7;
    const topic = {
        id: 'zemepis',
        SAME_LAND_FROM,
        title: 'Zeměpis',
        icon: 'globe-2',
        emoji: '🌍',
        color: 'emerald',
        dataFile: 'data/zemepis.json',
        // Dnešní místo zůstává stejné jako v dřívějším Geo Kvízu
        dailySeed: 'geo-kviz-',
        words: {
            question: 'Co je to za místo?',
            one: 'místo',
            next: 'Další místo',
            atlas: 'Atlas míst',
            placeholder: 'Napiš název místa…',
            tierKnown: 'Hlavní města, velké řeky, slavné stavby'
        },
        categories: CATEGORIES,
        offSubjectPhoto,

        // Místa mají vlastní pravidla podle vzdálenosti, ne kulturu jmen osob
        culture: () => [],

        // Nesprávné možnosti: místa poblíž, ze stejného státu (jinak kontinentu) a podobně velká
        similarity: (item, other, { countries, legacyLand }) => {
            // U států rozhodují hlavně sousedé, velikost jen trochu
            const isState = item.c === 'stat';
            let score = item.la !== undefined && other.la !== undefined ? nearness(distanceKm(item, other), isState ? STATE_STEPS : undefined) : 0;
            const sharesCountry = item.c !== 'stat' && (item.co || []).some(country => (other.co || []).includes(country));
            const continent = getContinent(item, countries);
            // Jiný kontinent skoro vyřadí (k Novému Zélandu ne Francie, i když je známá)
            const otherContinent = getContinent(other, countries);
            // Popis stát místa skoro vždy řekne („přístavní město v kanadské provincii“), takže Vancouver mezi San Franciscem, Denverem a Seattlem
            // byl poznat hned (hlášení hráče k Kvízu dne 30. 12. 2026). Možnosti ze stejného státu proto vyhrají nad bližšími z ciziny.
            // U hlavního města ne: jediné mezi ostatními městy státu by ho prozradil právě druh. Dny před SAME_LAND_FROM jako dřív
            score += sharesCountry ? (legacyLand || (item.g || []).includes('hlavni-mesta') ? 2 : item.ty && other.ty !== item.ty ? SAME_LAND - 3 : SAME_LAND) : continent && continent === otherContinent ? 1 : continent && otherContinent ? -3 : 0;
            const key = SIZE_FACT[item.c];
            if (key && isComparable((item.f || {})[key], (other.f || {})[key])) score += isState ? 0.5 : 1;
            return score;
        },

        // U států platí i jejich běžné zkratky a názvy (USA, ČR…)
        nameAliases: (item) => item.c === 'stat' ? getCountryAliases([item.q]) : [],

        // Občas otázka „Ve kterém státě to je?“ – název místa je pak vidět a z popisu zmizí stát, národnost i kontinent
        specialQuestion: (item, { countries, items }, rng) => {
            if (!(rng() < LOCATION_QUIZ_SHARE && canAskForCountry(item, countries, items || []))) return null;
            const countryId = item.co[0];
            const countryName = countries[countryId].name;
            return {
                type: 'location',
                title: 'Ve kterém státě to je?',
                showName: true,
                // Nesprávné možnosti: státy nejblíž místu (u Prahy Slovensko, Rakousko, Polsko…)
                choices: buildCountryChoices(countryId, countries, rng, (id) => {
                    const centre = item.la !== undefined ? countryCentres(items || []).get(id) : null;
                    return centre ? distanceKm(item, centre) : undefined;
                }).map(choice => ({ ...choice, topic: 'zemepis' })),
                accepted: countryAnswers([countryId], [countryName]),
                placeholder: 'Napiš stát…',
                answerLabel: countryName
            };
        },
        // U otázky na stát se zakryjí i známá města státu (katedrála v Paříži, opera v Sydney)
        censor: (type, text, item, { countries, items }) => {
            if (type !== 'location') return null;
            const cities = knownCities(item.co[0], items || [], item).filter(city => namesCity(text, city));
            return censorCountry(text, countries[item.co[0]].name, [...getCountryAliases(item.co), ...cities]);
        },
        findAnswer: (type, answer, item, { countries }) => {
            if (type !== 'location') return null;
            const countryId = findAnswerCountry(answer, item.co || [], countries);
            return countryId ? { topic: 'zemepis', id: countryId } : null;
        },

        // Slepá mapa: obrysy států bez popisků, místo uprostřed, u států zvýrazněný celý stát;
        // u otázky na stát širší výřez, ať mapa odpověď hned neprozradí
        visual: (item, { countries }, mode) => {
            const category = CATEGORIES.find(c => c.key === item.c) || CATEGORIES[0];
            const facts = { ...(item.f || {}) };
            if (item.c === 'stat' && !facts.area) facts.area = 100000;
            const base = category.mapSpan * (mode === 'location' && item.c !== 'stat' ? 1.5 : 1);
            return {
                type: 'map',
                lat: item.la,
                lon: item.lo,
                span: getMapSpan(facts, base),
                highlightIso: item.c === 'stat' && countries[item.q] ? countries[item.q].iso : '',
                label: item.c === 'stat' ? 'Stát je uprostřed' : 'Místo je uprostřed'
            };
        },

        // mode: 'name' / 'location' (nápověda u otázky), 'result' (po odpovědi), 'card' (okno a atlas – stát a kontinent ukazuje podtitulek)
        facts: (item, { countries }, mode) => {
            const facts = [];
            const countryNames = getCountryNames(item, countries);
            if ((mode === 'name' || mode === 'result') && item.c !== 'stat' && countryNames.length) {
                facts.push({ label: countryNames.length > 1 ? 'Státy' : 'Stát', value: countryNames.join(', ') });
            }
            const continent = getContinent(item, countries);
            if (mode !== 'card' && continent) facts.push({ label: 'Kontinent', value: CONTINENT_NAMES[continent] });
            const after = mode === 'result' || mode === 'card' ? formatFacts(item, RESULT_FORMATS)
                .map(fact => fact.label === 'Úřední jazyk' && fact.value.includes(',') ? { ...fact, label: 'Úřední jazyky' } : fact) : [];
            return [...facts, ...formatFacts(item, FACT_FORMATS), ...after];
        },

        subtitle,
        coords: (item) => ({ lat: item.la, lon: item.lo }),
        isCzech: (item) => (item.co || []).includes(CZECHIA_QID),

        // U otázky „ve kterém státě“ by slepá mapa odpověď skoro prozradila – proto až po kontinentu a číslech
        hints: (item, ctx, type) => type === 'location'
            ? [{ kind: 'photo' }, { kind: 'facts', facts: topic.facts(item, ctx, type) }, { kind: 'visual', spec: topic.visual(item, ctx, type) }]
            : null
    };
    return topic;
});
