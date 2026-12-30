// Jádro Mudrlanta: čistá logika kvízu bez práce s DOM a sítí, společná pro všechna témata (topics/*.js).
// Používá ji aplikace (app.js) i testy (tests/).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const core = factory(isNode ? require('./popis-citelnost.js') : root.MudrlantPopis, isNode ? require('./jmena-obyvatel.js') : root.MudrlantObyvatele);
    if (isNode) module.exports = core;
    else root.MudrlantCore = core;
})(typeof self !== 'undefined' ? self : this, (Popis, Obyvatele) => {
    'use strict';

    const UNKNOWN_COUNTRY = 'Neznámá poloha';
    const INTERNATIONAL_WATERS = 'Mezinárodní vody / Oceán';
    const CZECHIA_QID = 'Q213';
    const TILE_SIZE = 256;

    const CONTINENT_NAMES = { EU: 'Evropa', AS: 'Asie', AF: 'Afrika', NA: 'Severní Amerika', SA: 'Jižní Amerika', OC: 'Austrálie a Oceánie', AN: 'Antarktida' };

    // Dlaždice satelitního snímku NASA bez popisků (mapa s popisky ve výsledku je vlastní, mapa-vysledku.js)
    const SATELLITE_TILES = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg';

    // Další přijímané názvy a zkratky států pro psané odpovědi a zakrývání: [Wikidata ID, název podle Wikidat, kontinent, další názvy]
    const COUNTRIES = [
        ['Q213', 'Česko', 'EU', ['Česká republika', 'ČR']], ['Q183', 'Německo', 'EU'], ['Q40', 'Rakousko', 'EU'], ['Q214', 'Slovensko', 'EU'],
        ['Q36', 'Polsko', 'EU'], ['Q28', 'Maďarsko', 'EU'], ['Q142', 'Francie', 'EU'], ['Q38', 'Itálie', 'EU'], ['Q29', 'Španělsko', 'EU'],
        ['Q45', 'Portugalsko', 'EU'], ['Q145', 'Spojené království', 'EU', ['Velká Británie', 'Británie', 'UK', 'Anglie']], ['Q27', 'Irsko', 'EU'],
        ['Q55', 'Nizozemsko', 'EU', ['Holandsko']], ['Q31', 'Belgie', 'EU'], ['Q32', 'Lucembursko', 'EU'], ['Q39', 'Švýcarsko', 'EU'],
        ['Q35', 'Dánsko', 'EU'], ['Q20', 'Norsko', 'EU'], ['Q34', 'Švédsko', 'EU'], ['Q33', 'Finsko', 'EU'], ['Q189', 'Island', 'EU'],
        ['Q191', 'Estonsko', 'EU'], ['Q211', 'Lotyšsko', 'EU'], ['Q37', 'Litva', 'EU'], ['Q212', 'Ukrajina', 'EU'], ['Q159', 'Rusko', 'EU', ['Ruská federace']],
        ['Q184', 'Bělorusko', 'EU', ['Belarus']], ['Q217', 'Moldavsko', 'EU', ['Moldova']], ['Q218', 'Rumunsko', 'EU'], ['Q219', 'Bulharsko', 'EU'], ['Q41', 'Řecko', 'EU'],
        ['Q224', 'Chorvatsko', 'EU'], ['Q215', 'Slovinsko', 'EU'], ['Q403', 'Srbsko', 'EU'], ['Q225', 'Bosna a Hercegovina', 'EU', ['Bosna']],
        ['Q236', 'Černá Hora', 'EU'], ['Q222', 'Albánie', 'EU'], ['Q221', 'Severní Makedonie', 'EU', ['Makedonie']], ['Q233', 'Malta', 'EU'],
        ['Q229', 'Kypr', 'EU'], ['Q43', 'Turecko', 'AS'], ['Q148', 'Čína', 'AS', ['Čínská lidová republika', 'ČLR']], ['Q17', 'Japonsko', 'AS'],
        ['Q884', 'Jižní Korea', 'AS', ['Korea', 'Korejská republika']], ['Q668', 'Indie', 'AS'], ['Q843', 'Pákistán', 'AS'], ['Q252', 'Indonésie', 'AS'],
        ['Q869', 'Thajsko', 'AS'], ['Q881', 'Vietnam', 'AS'], ['Q928', 'Filipíny', 'AS'], ['Q833', 'Malajsie', 'AS'], ['Q794', 'Írán', 'AS'],
        ['Q796', 'Irák', 'AS'], ['Q851', 'Saúdská Arábie', 'AS'], ['Q801', 'Izrael', 'AS'], ['Q810', 'Jordánsko', 'AS'],
        ['Q232', 'Kazachstán', 'AS'], ['Q711', 'Mongolsko', 'AS'], ['Q837', 'Nepál', 'AS'],
        ['Q30', 'Spojené státy americké', 'NA', ['USA', 'Spojené státy', 'Amerika']], ['Q16', 'Kanada', 'NA'], ['Q96', 'Mexiko', 'NA'],
        ['Q155', 'Brazílie', 'SA'], ['Q414', 'Argentina', 'SA'], ['Q298', 'Chile', 'SA'], ['Q419', 'Peru', 'SA'], ['Q739', 'Kolumbie', 'SA'],
        ['Q717', 'Venezuela', 'SA'], ['Q736', 'Ekvádor', 'SA'], ['Q750', 'Bolívie', 'SA'],
        ['Q79', 'Egypt', 'AF'], ['Q1028', 'Maroko', 'AF'], ['Q262', 'Alžírsko', 'AF'], ['Q948', 'Tunisko', 'AF'], ['Q1033', 'Nigérie', 'AF'],
        ['Q114', 'Keňa', 'AF'], ['Q115', 'Etiopie', 'AF'], ['Q924', 'Tanzanie', 'AF'], ['Q258', 'Jihoafrická republika', 'AF', ['JAR']],
        ['Q1019', 'Madagaskar', 'AF'], ['Q408', 'Austrálie', 'OC'], ['Q664', 'Nový Zéland', 'OC'],
        // Další běžné názvy a zkratky (psaná odpověď je přijme, popis je zakryje)
        ['Q974', 'Konžská demokratická republika', 'AF', ['DR Kongo', 'Demokratická republika Kongo', 'KDR', 'Kongo']],
        ['Q971', 'Konžská republika', 'AF', ['Kongo', 'Kongo-Brazzaville']], ['Q878', 'Spojené arabské emiráty', 'AS', ['SAE', 'Emiráty']],
        ['Q836', 'Myanmar', 'AS', ['Barma']], ['Q865', 'Tchaj-wan', 'AS', ['Taiwan', 'Tchajwan', 'Čínská republika']],
        ['Q423', 'Severní Korea', 'AS', ['KLDR', 'Korejská lidově demokratická republika']], ['Q1011', 'Kapverdy', 'AF', ['Kapverdské ostrovy']],
        ['Q237', 'Vatikán', 'EU', ['Svatý stolec', 'Městský stát Vatikán']], ['Q219060', 'Stát Palestina', 'AS', ['Palestina']],
        ['Q1050', 'Svazijsko', 'AF', ['Eswatini']], ['Q574', 'Východní Timor', 'AS', ['Timor-Leste']],
        ['Q786', 'Dominikánská republika', 'NA', ['Dominikána']]
    ].map(([id, name, continent, aliases = []]) => ({ id, name, continent, aliases }));

    const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
    const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Závorky pryč, zakrytí [***] z předchozího kroku ale zůstane (zakrývá se i ve více krocích po sobě)
    const stripBrackets = (text) => text.replace(/\[\*\*\*\]|[\[\(][^[\]()]*[\]\)]/g, (match) => match === '[***]' ? match : '');
    // Hlavní obrázek článku bývá i vlajka, znak nebo mapa – jako nápověda se hodí jen skutečná fotka
    const NON_PHOTO_WORDS = new Set([
        'flag', 'flags', 'vlajka', 'coat', 'arms', 'erb', 'znak', 'wappen', 'blason', 'escudo', 'stemma', 'herb', 'logo', 'seal', 'emblem',
        'symbol', 'locator', 'location', 'lokace', 'poloha', 'map', 'maps', 'mapa', 'mapka', 'karte', 'carte', 'diagram', 'plan', 'plán',
        'scheme', 'schema', 'chart', 'signature', 'podpis', 'orthographic', 'projection', 'administrative', 'divisions', 'svg'
    ]);
    const isRealPhoto = (fileName) => {
        if (!fileName || !/\.(jpe?g|webp)$/i.test(fileName)) return false;
        return !fileName.toLowerCase().split(/[^\p{L}]+/u).some(word => NON_PHOTO_WORDS.has(word));
    };

    // Hlavní obrázek z Wikidat (P18), který neukazuje to, na co se otázka ptá: u stavby sad s poníkem, model nebo interiér, u města
    // mapa či rytina, u hory výhled z vrcholu, u přírodního místa zvíře nebo květina, u osobnosti hrob, pamětní deska nebo rodný dům.
    // Téma si pravidlo (topic.offSubjectPhoto) sestaví ze slov názvu souboru po kategoriích ('*' = všechny kategorie tématu),
    // ručně ověřených položek (ids) a výjimek (keep). Slova se porovnávají bez diakritiky a velikosti písmen, i víceslovná
    // („coat of arms“); slovo, které je i ve vlastním názvu položky (Horse Guards, Hôtel des Invalides), obrázek nevyřadí.
    // views = kategorie, kde „X from <název položky>“ / „pohled z <názvu>“ je výhled z ní (z rozhledny, z hradu, z vrcholu), ne na ni.
    // app.js loadTopic obrázek takové položky vynechá všude (otázka, nápověda, atlas, Dobývání); položka zůstane.
    const photoWords = (text) => String(text || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')
        .normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
    const VIEW_FROM = new Set(['from', 'z', 'ze', 'vom', 'depuis', 'desde', 'dalla', 'dal']);
    const VIEW_SKIP = new Set(['the', 'der', 'dem', 'den', 'la', 'le', 'el', 'il', 'lo', 'top', 'atop', 'of', 'mount', 'mt']);
    const hasPhrase = (words, phrase) => words.some((word, i) => phrase.every((part, j) => words[i + j] === part));
    // Slovo souboru je tvarem slova názvu (Petřín – z Petřína, Eiffelova – Eiffel): společný začátek bez posledních dvou písmen
    const sameStem = (word, own) => {
        if (word.length < 4 || own.length < 4) return false;
        const stem = own.length > 5 ? own.slice(0, -2) : own;
        return word.startsWith(stem) || (word.length >= 5 && stem.startsWith(word));
    };
    // Výhled z položky: „Prague from Petřín“, „Santiaguito from Santa María“; slova názvu jen před upřesněním místa („Kostel
    // sv. Vavřince na Petříně“ z Petřínské rozhledny je pohled na kostel). Když je položka i před „from“ („Lincoln Cathedral viewed
    // from Lincoln Castle“, „Palác Granovských z Granova“), ukazuje ji
    const PLACE_PREPOSITIONS = new Set(['na', 'v', 've', 'u', 'nad', 'pod', 'pri', 'pred', 'za', 'in', 'on', 'at', 'near']);
    const headWords = (name) => { const words = photoWords(name); const cut = words.findIndex(word => PLACE_PREPOSITIONS.has(word)); return cut > 0 ? words.slice(0, cut) : words; };
    const viewsFromItself = (file, head) => {
        const names = (word) => head.some(name => sameStem(word, name));
        const at = file.findIndex((word, i) => {
            if (!VIEW_FROM.has(word)) return false;
            const next = file.slice(i + 1, i + 4).find(other => !VIEW_SKIP.has(other));
            return Boolean(next) && names(next);
        });
        return at >= 0 && !file.slice(0, at).some(names);
    };
    // Skupiny slov pro pravidla témat (ověřené na všech názvech souborů: npm run audit:obrazky)
    const OFF_SUBJECT = {
        // Kresba, mapa, model, pohlednice nebo znak místo místa či stavby
        depiction: ['model', 'maquette', 'modell', 'engraving', 'lithograph', 'drawing', 'sketch', 'postcard', 'pohlednice', 'ansichtskarte', 'ticket', 'stamp',
            'briefmarke', 'banknote', 'map', 'mapa', 'karte', 'carte', 'plan', 'grundriss', 'locator', 'coat of arms', 'wappen', 'logo', 'plaque', 'pametni deska', 'gedenktafel'],
        // Sad, louka, vinice nebo pastvina se zvířaty (sad s poníkem u Jasné Poljany)
        farm: ['orchard', 'orchards', 'meadow', 'pasture', 'pony', 'horse', 'horses', 'cow', 'cows', 'cattle', 'sheep', 'goat', 'goats', 'vineyard'],
        // Interiér, když otázka chce stavbu zvenku
        interior: ['interior', 'interier', 'interno', 'interieur', 'innenansicht', 'innenraum', 'inside'],
        // Hrob, pamětní deska, známka nebo rodný dům místo podoby osobnosti
        memorial: ['grave', 'graves', 'gravestone', 'headstone', 'tombstone', 'hrob', 'nahrobek', 'grab', 'grabstein', 'grabmal', 'grabstatte', 'plaque',
            'pametni deska', 'deska', 'gedenktafel', 'stamp', 'briefmarke', 'birthplace', 'rodny dum', 'geburtshaus'],
        // Výhled z vrcholu místo hory
        summit: ['from the summit', 'from summit', 'summit view', 'view from the top', 'z vrcholu', 'vom gipfel']
    };
    // Stavby, které jsou v Architektuře i v Zeměpisu: ručně ověřené obrázky jiné věci (madrasa u Kutub Minaru, výhled z Petřínské
    // rozhledny u Karlova mostu, solné jezero u mešity Hala Sultan Tekke, lázně ve Fatehpur Síkrí, předmět ze sbírky u mešity v Mekce,
    // mozaika filozofů u Platónovy akademie, památník v Buchenwaldu, květiny u muzea v Derby, kočár před Royal Albert Hall, návštěva
    // ministra u Elysejského paláce, pamětní deska u Dvořákova muzea…); keep = slavné interiéry, které stavbu ukazují (Sixtinská kaple)
    const OFF_SUBJECT_BUILDINGS = {
        words: () => [...OFF_SUBJECT.depiction, ...OFF_SUBJECT.farm, ...OFF_SUBJECT.interior, 'pilgrimage', 'procession'],
        ids: ['Q749556', 'Q187635', 'Q204871', 'Q1570185', 'Q179046', 'Q428858', 'Q47476', 'Q1054203', 'Q193093', 'Q152802', 'Q8012', 'Q62677', 'Q685414',
            'Q334311', 'Q608318', 'Q12029848', 'Q741051', 'Q193639', 'Q188190'],
        keep: ['Q2943', 'Q902532', 'Q2015116']
    };
    const offSubjectRule = ({ words = {}, ids = [], keep = [], views = [] } = {}) => {
        const lists = new Map(Object.entries(words).map(([key, list]) => [key, list.map(photoWords).filter(phrase => phrase.length)]));
        const flagged = new Set(ids);
        const kept = new Set(keep);
        const viewing = new Set(views);
        const rule = (item) => {
            if (!item || !item.im || kept.has(item.q)) return false;
            if (flagged.has(item.q)) return true;
            const file = photoWords(item.im);
            const own = new Set(photoWords(`${item.n || ''} ${item.t || ''}`));
            const phrases = [...(lists.get('*') || []), ...(lists.get(item.c) || [])];
            if (phrases.some(phrase => !phrase.some(word => own.has(word)) && hasPhrase(file, phrase))) return true;
            return viewing.has(item.c) && viewsFromItself(file, headWords(item.n || ''));
        };
        rule.ids = flagged;
        return rule;
    };

    const displayName = (title) => stripBrackets(title).replace(/\s{2,}/g, ' ').trim();

    const plural = (count, one, few, many) => {
        const n = Math.abs(count);
        if (n === 1) return `${count} ${one}`;
        if (n >= 2 && n <= 4) return `${count} ${few}`;
        return `${count} ${many}`;
    };
    const formatPoints = (count) => plural(count, 'bod', 'body', 'bodů');

    // Den aplikace je pražský kalendářní den (stejně jako Kvíz dne, Řetězovka, Tajemná otázka a Boss týdne): dnešní otázky, série a cíle
    // se tak všem hráčům mění ve stejnou chvíli, i když má telefon jiné časové pásmo (dovolená, cizina, špatně nastavený čas).
    // getDayKey(datum) s datem v argumentu jen přepíše místní kalendářní datum (pro výpočty s dny, shiftDayKey).
    const localDayKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    let pragueDayFormat = null;
    try { pragueDayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' }); } catch (e) { /* bez Intl místní čas */ }
    const pragueDayKey = (now = new Date()) => {
        if (pragueDayFormat) {
            try {
                const parts = Object.fromEntries(pragueDayFormat.formatToParts(now).map(part => [part.type, part.value]));
                const text = `${parts.year}-${parts.month}-${parts.day}`;
                if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
            } catch (e) { /* neplatné datum */ }
        }
        return localDayKey(now);
    };
    const getDayKey = (date) => (date === undefined ? pragueDayKey(new Date()) : localDayKey(date));
    const shiftDayKey = (dayKey, days) => {
        const [y, m, d] = dayKey.split('-').map(Number);
        return getDayKey(new Date(y, m - 1, d + days));
    };

    // Data témat podle dne: položka s ku ('RRRR-MM-DD', „známá do“) byla známá (k: 1, bez x) do toho dne (bez něj) a pak se přesunula
    // mezi méně známé; položka s xs („pro experty od“) byla do toho dne v úrovni Mudrlant (bez x); položka s ks („známá od“) byla do toho
    // dne v úrovni Mudrlant (k: 0, bez x) a pak se stala známou. Denní módy (Kvíz dne, Dnešní otázky, Řetězovka, Boss týdne, Tajemná otázka) berou položky tak, jak byly v den,
    // který se hraje, takže změna úrovní v datech nezmění den, který už někdo hrál (výzvy a trénink berou nové úrovně hned).
    // Oprava obsahu položky (název, rok…) od data: pu = { do: 'RRRR-MM-DD', <pole>: <původní hodnota>… } – do toho dne (bez něj) měla položka
    // původní hodnoty těch polí (celá pole, např. celé f), od něj opravené (Svatá rodina se svatou Annou: rok 1550 → kolem 1503).
    // Bez takových položek se vrátí stejné pole (stejná identita, mezipaměti podle pole platí dál); jinak jedno pole na kombinaci změn.
    const asOfCache = typeof WeakMap === 'function' ? new WeakMap() : null;
    const itemsAsOf = (items, day) => {
        if (!Array.isArray(items) || typeof day !== 'string') return items;
        const fixedLater = (item) => Boolean(item && item.pu) && typeof item.pu.do === 'string' && day < item.pu.do;
        const before = (item) => Boolean(item) && (['ku', 'xs', 'ks'].some(field => typeof item[field] === 'string' && day < item[field]) || fixedLater(item));
        const changed = items.filter(before);
        if (!changed.length) return items;
        const key = [...new Set(changed.flatMap(item => [item.ku, item.xs, item.ks, fixedLater(item) ? `pu:${item.pu.do}` : null]
            .filter(value => typeof value === 'string' && (value.startsWith('pu:') || day < value))))].sort().join('|');
        let byKey = asOfCache ? asOfCache.get(items) : null;
        if (!byKey) { byKey = new Map(); if (asOfCache) asOfCache.set(items, byKey); }
        if (byKey.has(key)) return byKey.get(key);
        const old = items.map(item => {
            if (!before(item)) return item;
            const copy = { ...item };
            delete copy.pu;
            if (fixedLater(item)) {
                for (const [field, value] of Object.entries(item.pu)) if (field !== 'do') copy[field] = value;
                if (!['ku', 'xs', 'ks'].some(field => typeof item[field] === 'string' && day < item[field])) return copy;
            }
            if (typeof item.ku === 'string' && day < item.ku) copy.k = 1;
            if (typeof item.ks === 'string' && day < item.ks) copy.k = 0;
            delete copy.x;
            delete copy.ku;
            delete copy.xs;
            delete copy.ks;
            return copy;
        });
        byKey.set(key, old);
        return old;
    };
    const formatDayKey = (dayKey) => {
        const [y, m, d] = dayKey.split('-').map(Number);
        return `${d}. ${m}. ${y}`;
    };

    // Generátor náhodných čísel se semínkem – dnešní místo je díky němu pro všechny stejné
    const createSeededRandom = (seedText) => {
        let state = 2166136261;
        for (let i = 0; i < seedText.length; i++) state = Math.imul(state ^ seedText.charCodeAt(i), 16777619);
        state >>>= 0;
        return () => {
            state = (state + 0x6D2B79F5) >>> 0;
            let t = state;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    };
    const pickRandom = (items, rng) => items[Math.floor(rng() * items.length)];
    // Vážený los (jedno volání rng): váha 1 všem = totéž jako pickRandom; nekladné nebo chybné váhy se berou jako 1
    const pickWeighted = (items, weightOf, rng) => {
        const weights = items.map(item => { const weight = Number(weightOf(item)); return Number.isFinite(weight) && weight > 0 ? weight : 1; });
        let target = rng() * weights.reduce((sum, weight) => sum + weight, 0);
        for (let i = 0; i < items.length; i++) { target -= weights[i]; if (target < 0) return items[i]; }
        return items[items.length - 1];
    };
    const shuffle = (items, rng) => {
        const result = [...items];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    };

    // \b v JavaScriptu nezná česká písmena, proto hranice slov přes Unicode třídy
    const NOT_LETTER_BEFORE = '(?<![\\p{L}\\p{N}])';
    const NOT_LETTER_AFTER = '(?![\\p{L}\\p{N}])';
    // Předložky a členy (i al- v Abú Bakr al-Bagdádí), které by zakryly běžná slova („al“ by vzalo i „ale“)
    const CENSOR_SKIP_WORDS = new Set(['nad', 'pod', 'na', 've', 'de', 'la', 'le', 'les', 'des', 'du', 'di', 'da', 'del', 'der', 'die', 'das', 'am', 'an', 'im', 'of', 'the', 'and', 'et', 'san', 'saint', 'sankt',
        'al', 'el', 'ad', 'as', 'ar', 'az', 'ibn', 'bin', 'ben', 'von', 'van', 'zu', 'den', 'ten', 'ter', 'dos', 'do', 'y']);
    // Římská číslice (Karel IV.) – zakrytá by v textu schovala i čísla jiných panovníků a nic by nepřidala
    const isRomanNumeral = (word) => /^[IVXLC]+\.?$/.test(word);
    // Pravidla zakrývání od MASK_RULES_FROM: slovo správné možnosti, které ji mezi možnostmi odliší, se zakryje ve všech tvarech
    // (i obecné slovo tématu: syntéza u Chemické syntézy mezi Fotosyntézou a Elektrolýzou; i 2. pád množného čísla s vloženým e:
    // kukaček u Kukačky obecné), slovo oboru (chemická, chemie, chemik) a obecná slova jen v celém názvu, a nečitelný popis (aspoň
    // MAX_DESCRIPTION_MASKS zakrytých míst) se nahradí. Výběr možností denních módů (composeRound s legacyChoices: dny před
    // MASK_RULES_FROM) se počítá postaru (withLegacyMasking), aby se dnešní sada nezměnila; text, který hráč vidí, je už nový.
    const MASK_RULES_FROM = '2026-11-18';
    let legacyMasking = false;
    const withLegacyMasking = (legacy, run) => {
        if (!legacy || legacyMasking) return run();
        legacyMasking = true;
        try { return run(); } finally { legacyMasking = false; }
    };
    const STEM_ALTERNATIONS = [
        [/h$/iu, 'z'], [/h$/iu, 'ž'], [/g$/iu, 'z'], [/g$/iu, 'ž'], [/ch$/iu, 'š'], [/k$/iu, 'c'], [/k$/iu, 'č'],
        [/r$/iu, 'ř'], [/ň$/iu, 'n'], [/ť$/iu, 't'], [/ď$/iu, 'd']
    ];
    const SHORT_VOWELS = { 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ů': 'u', 'ý': 'y', 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U', 'Ý': 'Y' };
    // Krátký kmen by s libovolnou koncovkou zakryl i nesouvisející slova (Peru → „pe…“), proto jen běžné pádové a přídavné koncovky
    const SHORT_STEM_ENDINGS = '(?:(?:sk|ck|eck|ick|ijsk|ánsk|uánsk|ansk|ensk|ěnsk)(?:ý|á|é|ého|ém|ému|ou|ých|ým|ými|í)|ie|ii|ií|ou|em|ím|ům|ách|ech|ích|ami|[aueěiyoíé])?';
    // Složená přídavná jména: jihokorejský, severoamerický, novozélandský
    const COMPOUND_PREFIX = '(?:(?:jiho|severo)(?:východo|západo)?|východo|západo|středo|novo)?';

    // Kmeny slova pro skloňované tvary a odvozená přídavná jména:
    // Praha → Prah/Praz/Praž (Praze, pražský), Korea → Kore/Kor (Koreji), Itálie → Itál/Ital (italský),
    // Sněžka → Sněžk/Sněžc, Hradec → Hradc, Plzeň → Plzn
    // Přídavná jména, která se z názvu nedají odvodit pravidlem (Kypr → kyperský, Bosna → bosenský)
    const SPECIAL_STEMS = { kypr: ['Kyper'], bosna: ['Bosen'], mauritius: ['Mauricij', 'Mauric'], 'srí': ['Srílan'], lanka: ['Lansk'] };
    // Kmen s vloženým e (2. pád množného čísla podstatných jmen na -ka, -la, -na, -ra, -ko, -lo, -no, -ce…): kukačka → kukaček,
    // jehla → jehel, okno → oken, sestra → sester, číslo → čísel. Jen slovo zakončené samohláskou s kmenem od minLength písmen, který končí
    // souhláskou a jednou z k, l, n, r, m, c (Brno ani Praha ne); null = slovo takový tvar nemá. Pravidla od MASK_RULES_FROM.
    const fleetingStem = (word, minLength = 4) => {
        if (legacyMasking) return null;
        const bare = String(word || '').replace(/[aeiouyáéěíóúůý]$/iu, '');
        if (bare === word || bare.length < minLength || !/[^aeiouyáéěíóúůý\s\-][klnrmc]$/iu.test(bare) || /(?:ch|ck|sk)$/iu.test(bare)) return null;
        return `${bare.slice(0, -1)}e${bare.slice(-1)}`;
    };
    const getWordStems = (word) => {
        const stems = new Set([word.replace(/[aeiouyáéěíóúůý]$/iu, ''), word.replace(/[aeiouyáéěíóúůý]+$/iu, '')]);
        // Rody a národy v množném čísle: Přemyslovci → Přemyslovec, přemyslovský; Lucemburkové → Lucemburk, Lucemburků
        if (word.length >= 7 && /ovci$/iu.test(word)) stems.add(word.slice(0, -2));
        if (word.length >= 7 && /ové$/iu.test(word)) stems.add(word.slice(0, -3));
        // Kyrgyzstán → kyrgyzský, Tádžikistán → tádžický: bez koncovky -stán; Jamajka → jamajský
        if (word.length >= 8 && /stán$/iu.test(word)) stems.add(word.replace(/i?stán$/iu, ''));
        if (word.length >= 6 && /jka$/iu.test(word)) stems.add(word.slice(0, -2));
        // Zápolský → Zápolští, Nasavská → Nasavští, Německý → Němečtí: množné číslo rodu na -ský/-cký mění sk → št, ck → čt
        if (word.length >= 6 && /[sc]k[ýáé]$/iu.test(word)) stems.add(`${word.slice(0, -3)}${/c/iu.test(word.slice(-3, -2)) ? 'čt' : 'št'}`);
        // Přemyslovna → Přemyslovci (rod), Meitnerová → Meitner (příjmení bez ženské přípony)
        if (word.length >= 8 && /ovna$/iu.test(word)) stems.add(word.slice(0, -2));
        if (word.length >= 7 && /ová$/iu.test(word)) stems.add(word.slice(0, -3));
        (SPECIAL_STEMS[word.toLowerCase()] || []).forEach(stem => stems.add(stem));
        // Litva → litevský, Moldava → moldavský: souhláska + va se v přídavném jménu rozšíří na -ev- (Litev…)
        if (word.length >= 4 && /[^aeiouyáéěíóúůý]va$/iu.test(word)) stems.add(`${word.slice(0, -2)}ev`);
        // Krátké jméno zakončené samohláskou (Frey, Búri, Peru) se skloňuje od celého slova: Freyem, Búriho, Peruánec
        if (word.length >= 4 && word.length <= 5 && /^\p{Lu}/u.test(word) && /[aeiouyáéěíóúůý]$/iu.test(word) && word.replace(/[aeiouyáéěíóúůý]+$/iu, '').length < 4) stems.add(word);
        // Přídavné jméno od podstatného: stříbrný → stříbr(a), dusičná → dusič(nan); podstatné na -ec/-ek: vápenec → vápen(atý),
        // prachovec → prachov(á), pazourek → pazour(ový). Jen delší slova a kmen aspoň o pěti písmenech, ať se nezakrývají běžná slova.
        if (word.length >= 7 && /[^aeiouyáéíóúůýě]n[ýáé]$/iu.test(word)) stems.add(word.slice(0, -2));
        if (word.length >= 7 && /[^aeiouyáéíóúůýě](?:ec|ek)$/iu.test(word) && !/(?:ec|ek)$/u.test(word.slice(0, -2))) stems.add(word.slice(0, -2));
        // Řecká jména na -os/-us se skloňují od kmene s -ov-: Fobos → Fobovi, Fobovým
        if (word.length >= 5 && word.length <= 8 && /^\p{Lu}.*(?:os|us)$/u.test(word)) { stems.add(`${word.slice(0, -2)}ov`); stems.add(word.slice(0, -2)); }
        // Latinské a řecké koncovky: Carcharodontosaurus → Carcharodontosauridae, Aepyceros → Aepycerotinae, Hippolytos → Hippolyta
        if (word.length >= 8 && /(?:us|um|os|is)$/iu.test(word)) stems.add(word.slice(0, -2));
        // Přídavná jména od míst (kubánský → Kuba, mexický → Mexiko, kanadský → Kanada, africký → Afrika)
        // i velkým písmenem na začátku názvu (Malajský poloostrov → Malajsie, Bavorský → Bavorsko), jen s kmenem aspoň 4 písmena
        const place = word.length >= 7 && word.match(/^(.{3,}?)(?:ánsk|ansk|ijsk|sk)[ýáéí]$|^(.{3,}c)k[ýáéí]$/u);
        if (place && (/^\p{Ll}/u.test(word) || (place[1] || place[2]).length >= 4)) {
            stems.add(place[1] || place[2]);
            if (place[2]) stems.add(place[2].slice(0, -1) + 'k');
        }
        for (const stem of [...stems]) {
            for (const [pattern, replacement] of STEM_ALTERNATIONS) {
                if (pattern.test(stem)) stems.add(stem.replace(pattern, replacement));
            }
            // c → č v odvozeném přídavném jménu (cykloadice → cykloadiční, substituce → substituční), jen u delších slov na -ce
            if (word.length >= 7 && /ce$/iu.test(word) && /c$/iu.test(stem)) stems.add(`${stem.slice(0, -1)}č`);
        }
        // Pohyblivé e (Hradec → Hradci) jen u delších kmenů, z „Per“ (Peru) by jinak vzniklo „Pr“ a zakrylo „pro“
        for (const stem of [...stems]) {
            if (stem.length >= 5) stems.add(stem.replace(/e([^aeiouyáéěíóúůý])$/iu, '$1'));
        }
        // Vložené e ve 2. pádě množného čísla: kukačka → kukaček, matka → matek, okno → oken, sestra → sester (jen kmen od čtyř písmen)
        const fleeting = fleetingStem(word);
        if (fleeting) stems.add(fleeting);
        for (const stem of [...stems]) {
            stems.add(stem.replace(/[áéíóúůýÁÉÍÓÚÝ]/g, ch => SHORT_VOWELS[ch]));
        }
        // Dvoupísmenné kmeny jen u krátkých názvů (Aš), jinak by zakrývaly běžná slova
        return [...stems].filter(stem => stem.length >= 3 || (stem.length === 2 && word.length <= 3));
    };

    // Písmena s diakritikou, která čeština nemá (Vũng Tàu, São Paulo): text je často píše bez ní (Vung Tau)
    const FOREIGN_DIACRITICS = /[^\p{L}a-záčďéěíňóřšťúůýž]|[àâãäåæçèêëìîïñòôõöøùûüÿāăąćĉċēĕėęĝğġģĥħĩīĭįıĵķĺļľŀłńņŉŋōŏőœŕŗśŝşţŧũūŭűųŵŷźżǎǐǒǔ]/iu;
    const UMLAUTS = { 'ö': 'oe', 'ü': 'ue', 'ä': 'ae', 'Ö': 'Oe', 'Ü': 'Ue', 'Ä': 'Ae' };
    const UMLAUTS_BACK = { oe: 'ö', ue: 'ü', ae: 'ä' };
    const withoutDiacritics = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
    // Delší kmen se najde i s jinou čárkou nebo háčkem v samohlásce: Babylonie × Babylón, Valentinianus × valentiniánská
    const VOWEL_VARIANTS = { a: 'aáà', e: 'eéěè', i: 'iíì', o: 'oóô', u: 'uúůù', y: 'yý' };
    const accentTolerant = (stem) => [...stem].map(letter => {
        const base = letter.normalize('NFD')[0].toLowerCase();
        return VOWEL_VARIANTS[base] && !/[ăâîôûäöü]/iu.test(letter) ? `[${VOWEL_VARIANTS[base]}]` : escapeRegExp(letter);
    }).join('');
    const buildWordsPattern = (words, phrases = []) => {
        // Celé víceslovné názvy doslova (Si-an, Wu-i – po slovech by byly moc krátké)
        const parts = phrases.map(phrase => escapeRegExp(phrase));
        for (const word of words) {
            if (word.length < 2 || CENSOR_SKIP_WORDS.has(word.toLowerCase()) || isRomanNumeral(word)) continue;
            // Slovo samo (Saná – z kmene „San“ by koncovka á nevyšla), dvoupísmenné ne (Si by vzalo i „si“)
            const forms = word.length >= 3 ? [word] : [];
            if (FOREIGN_DIACRITICS.test(word)) forms.push(withoutDiacritics(word));
            // Německý přepis přehlásek: Schönberg = Schoenberg, Müller = Mueller
            const umlauts = word.replace(/[öüä]/giu, ch => UMLAUTS[ch]);
            const plain = word.replace(/(?<=\p{L})(oe|ue|ae)/giu, ch => UMLAUTS_BACK[ch.toLowerCase()]);
            for (const variant of [umlauts, plain]) if (variant !== word && variant.length >= 3) forms.push(variant);
            for (const form of forms) parts.push(escapeRegExp(form));
            for (const stem of getWordStems(word)) {
                parts.push((stem.length >= 6 ? accentTolerant(stem) : escapeRegExp(stem)) + (stem.length >= 4 ? '\\p{L}*' : SHORT_STEM_ENDINGS));
                if (FOREIGN_DIACRITICS.test(stem)) parts.push(escapeRegExp(withoutDiacritics(stem)) + (stem.length >= 4 ? '\\p{L}*' : SHORT_STEM_ENDINGS));
            }
        }
        if (parts.length === 0) return null;
        return new RegExp(NOT_LETTER_BEFORE + COMPOUND_PREFIX + '(?:' + parts.join('|') + ')' + NOT_LETTER_AFTER, 'giu');
    };

    // Zkratky (USA, ČR, ČLR) jen jako celé slovo a s velkými písmeny, ať nezakryjí běžná slova
    const isAbbreviation = (word) => /^\p{Lu}{2,4}$/u.test(word);

    // Vzory zakrytí podle jména se pamatují: sestavení velkého regulárního výrazu (kmeny, varianty diakritiky) a jeho překlad v prohlížeči
    // stojí mnohem víc než samotné hledání, a jedna otázka zakrývá stejná jména v desítkách vět (popis, fakta, nápovědy, možnosti).
    // Bez paměti trvalo sestavení otázky Kvízu dne na počítači i 4 s (na telefonu několikanásobně déle).
    const censorPatterns = new Map();
    // Přeložené výrazy zabírají paměť kódu (velký výraz i stovky kB): víc než pár stovek vzorů ji v dlouhé hře vyčerpá (audit pádem
    // „heap out of memory“ při překladu výrazu po ~3 000 otázkách), na jednu otázku jich stačí desítky
    const CENSOR_CACHE_SIZE = 400;
    const censorPatternsFor = (phrase) => {
        const key = `${legacyMasking ? 'legacy' : 'v2'}|${phrase}`;
        const cached = censorPatterns.get(key);
        if (cached) return cached;
        // Dvojtečka, středník a uvozovky ve slovech neruší (Pán prstenů: Návrat krále – „prstenů:“ jinak kmen nenajde)
        const words = stripBrackets(phrase).trim().split(/[\s,\-–:;!?„“”"…\/]+/).filter(Boolean);
        const abbreviations = words.filter(word => isAbbreviation(word) && !isRomanNumeral(word));
        const hyphenated = stripBrackets(phrase).split(',').map(name => name.trim()).filter(name => /\p{L}[\-–]\p{L}/u.test(name));
        // Dvoupísmenné slovo s velkým písmenem (Medvídek Pú, Ang Lee) jako celé slovo a jen s velkým písmenem
        const shortCapitals = words.filter(word => /^\p{Lu}\p{Ll}$/u.test(word) && !CENSOR_SKIP_WORDS.has(word.toLowerCase()));
        const patterns = [
            buildWordsPattern(words.filter(word => !isAbbreviation(word)), hyphenated),
            abbreviations.length ? new RegExp(NOT_LETTER_BEFORE + '(?:' + abbreviations.map(escapeRegExp).join('|') + ')' + NOT_LETTER_AFTER, 'gu') : null,
            shortCapitals.length ? new RegExp(NOT_LETTER_BEFORE + '(?:' + shortCapitals.map(escapeRegExp).join('|') + ')' + NOT_LETTER_AFTER, 'gu') : null
        ].filter(Boolean);
        if (censorPatterns.size >= CENSOR_CACHE_SIZE) censorPatterns.clear();
        censorPatterns.set(key, patterns);
        return patterns;
    };
    // Vzory mají příznak g: replace() začíná vždy od začátku textu, takže sdílený výraz nevadí
    const censorWords = (text, phrase) => censorPatternsFor(String(phrase)).reduce((res, pattern) => res.replace(pattern, '[***]'), text);

    // Zakrytí nesmí prozradit tvar odpovědi. Slova, která v názvu jen spojují jeho části (Liška a pes, Obrazce na planině Nazca,
    // Pán prstenů: Návrat krále, Cesta do fantazie), mezi dvěma zakrytými místy by ho ukázala: „[***] a [***]“ má mezi
    // možnostmi jen jedna odpověď tvaru „X a Y“. Zakrytá místa oddělená jen takovými slovy, mezerami a interpunkcí uvnitř
    // věty (pomlčka, dvojtečka, čárka) se proto slijí do jednoho bloku – blok zakrývá celý výskyt jména.
    const JOINING_WORDS = ['a', 'i', 'o', 'u', 'v', 've', 'z', 'ze', 's', 'se', 'k', 'ke', 'na', 'do', 'od', 'po', 'pro', 'při', 'za', 'nad', 'pod', 'před',
        'mezi', 'bez', 'aneb', 'čili', 'nebo', 'of', 'the', 'and', 'in', 'on', 'at', 'to', 'for', 'de', 'del', 'della', 'di', 'da', 'du', 'des', 'la', 'le', 'les',
        'el', 'al', 'y', 'e', 'et', 'und', 'der', 'die', 'das', 'den', 'dem', 'von', 'van', 'zu', 'am', 'an', 'im', 'auf', 'en', 'och', 'og'];
    const JOIN_UNIT = `(?:[\\s\\-–—:,&'’+/]|(?<![\\p{L}\\p{N}])(?:${JOINING_WORDS.join('|')})(?![\\p{L}\\p{N}]))`;
    const JOINED_MARKS = new RegExp(`\\[\\*\\*\\*\\]${JOIN_UNIT}*\\[\\*\\*\\*\\]`, 'giu');
    // Sousední zakrytá slova jako jeden blok – podle počtu [***] by šlo poznat, z kolika slov se odpověď skládá
    // Iniciály těsně před zakrytým jménem (C. S. [***], J. R. R. [***]) by jméno prozradily – patří k němu
    const mergeCensored = (text) => {
        let result = String(text ?? '')
            .replace(/(?<![\p{L}\d])(?:\p{Lu}\.\s?){1,4}(?=\[\*\*\*\])/gu, '')
            // Saint, Sankt, San, St. těsně před zakrytým jménem (Saint [***] u St. Louis) je jeho součást
            .replace(/(?<![\p{L}\d])(?:Saint|Sankt|Santa|Santo|San|São|St\.|Sv\.)[\s\-–]+(?=\[\*\*\*\])/gu, '');
        for (let previous = ''; previous !== result;) {
            previous = result;
            result = result.replace(JOINED_MARKS, '[***]');
        }
        // Řadové číslo panovníka za zakrytým jménem patří ke jménu (u Přemysla Otakara I. a II. by prozradilo odpověď);
        // jeho tečka uprostřed věty (Karel IV. byl → [***] byl) nezůstane, na konci věty ano
        return result
            .replace(/\[\*\*\*\][ \u00a0]+[IVXL]{1,5}\.(?=[ \u00a0]+\p{Ll}|[,;:)]|$)/gu, '[***].')
            .replace(/\[\*\*\*\]\.(?=[ \u00a0]+\p{Ll}|[,;:)])/gu, '[***]');
    };

    const censorName = (text, name) => {
        // Po vypuštěné závorce nezůstane „ ,“ ani „,,“
        const res = stripBrackets(text).replace(/\s{2,}/g, ' ').replace(/\s+(?=[,.;:])/g, '').replace(/([,;])[,;]+/g, '$1');
        return mergeCensored(censorWords(res, name));
    };

    const NATIONALITY_PATTERN = new RegExp(NOT_LETTER_BEFORE + '(?:americk|rusk|německ|francouzsk|italsk|japonsk|čínsk|kanadsk|australsk|britsk)\\p{L}*', 'giu');
    const CONTINENT_PATTERN = new RegExp(NOT_LETTER_BEFORE + '(?:Evrop(?:a|y|ě|u|ou)|Asi(?:e|i|í)|Afri(?:ka|ky|ce|ku|kou)|Ameri(?:ka|ky|ce|ku|kou)|Austráli(?:e|i|í)|Antarktid(?:a|y|ě|u|ou)|Oceáni(?:e|i|í)|(?:evropsk|asijsk|africk|australsk|antarktick)\\p{L}*)' + NOT_LETTER_AFTER, 'giu');
    const CZECH_PATTERN = new RegExp(NOT_LETTER_BEFORE + '(?:v Česku|v České republice|v ČR|na Moravě|ve Slezsku|v Čechách|česk\\p{L}*|moravsk\\p{L}*|slezsk\\p{L}*)' + NOT_LETTER_AFTER, 'giu');
    const REGION_PATTERN = /(?:v okrese|v provincii|ve státě|v regionu|v kraji|na kontinentu|v americkém státě|na ostrově|v pohoří|ve spolkové zemi|v departementu|v prefektuře|v kantonu|v župě|ve vojvodství|v hrabství|v oblasti|v autonomní oblasti|v distriktu|v gubernii|v emirátu) \p{Lu}[\p{Ll}-]+(?: \p{Lu}[\p{Ll}-]+)*/gu;
    // Víceslovný název regionu celý (ve státě New York, v kraji Grand Est), jinak by zbylo „[***] York“
    // Region přídavným jménem: v Jihomoravském kraji, ve Středočeském kraji, v Plzeňském regionu
    const REGION_ADJECTIVE_PATTERN = /(?<![\p{L}\p{N}])(?:v|ve) \p{Lu}\p{Ll}+(?:ém|ím) (?:kraji|okrese|regionu|vojvodství|kantonu|departementu|hrabství)(?![\p{L}\p{N}])/gu;

    // Místo hned po slově „značka“ (značka N, se značkou m, značí se A) – tam se zakryje i jednopísmenná značka
    // i hned za názvem na začátku úvodu („Watt, W je jednotka výkonu“ – závorka se značkou z úvodu vypadla jen napůl)
    const AFTER_SYMBOL_WORD = '(?:(?:[Zz]načk\\p{L}*|[Ss]ymbol\\p{L}*|[Zz]kratk\\p{L}*|[Zz]načí se|[Oo]značuje se|[Oo]značení)\\s*:?\\s+|^\\p{Lu}[\\p{L}\\-]*,\\s*)';

    const isKnownCountry = (country) => Boolean(country) && country !== UNKNOWN_COUNTRY && country !== INTERNATIONAL_WATERS;

    // aliases: další názvy a zkratky státu (USA, ČR, Ruská federace…) – zakryjí se také
    // --- Místa uvnitř státu (od PLACES_FROM): u otázky na stát prozradí odpověď i region, velké či hlavní město nebo závislé území
    // („firma se sídlem ve městě [***] v Kalifornii“ u Applu). Seznam je v data/countries.json (places, scripts/lib/country-places.mjs),
    // setCountries ho předá sem. Jméno s velkým písmenem ve všech pádech (Kalifornii, Nevadou), malým písmenem jen přídavné jméno
    // s -sk-/-ck- (kalifornská, bavorský; „nevadí“ zůstane), víceslovné jméno jen celé (Jižní Karolína, v Novém Mexiku; samotné „Jižní“
    // ani „Nové“ ne), krátké jméno (3–4 písmena: Ohio, Řím, Soul) jen s pádovou koncovkou.
    // Výběr možností denních módů pro den před PLACES_FROM (composeRound legacyPlaces) se počítá bez míst, ať se dnešní sada nezmění;
    // text, který hráč uvidí, je už zakrytý celý.
    const PLACES_FROM = '2026-12-15';
    let placesByLand = new Map();
    let legacyPlaces = false;
    const withLegacyPlaces = (legacy, run) => {
        if (!legacy || legacyPlaces) return run();
        legacyPlaces = true;
        try { return run(); } finally { legacyPlaces = false; }
    };
    const placePatterns = new Map();
    const SHORT_PLACE_ADJECTIVE = '(?:sk|ck|ijsk|ánsk|ansk|ensk|ěnsk)(?:ý|á|é|ého|ém|ému|ou|ých|ým|ými|í)';
    const PLACE_JOINING = /^(?:a|i|y|e|de|del|do|da|dos|das|du|des|la|le|les|el|al|nad|pod|na|of|the|and|und|am|an|im)$/u;
    // Kmeny jména (getWordStems) aspoň o třech písmenech, delší první (alternace v regulárním výrazu bere první shodu)
    const placeStems = (word) => [...new Set([word, ...getWordStems(word)])].filter(stem => stem.length >= 3).sort((a, b) => b.length - a.length);
    // Slovo s tečkou (D.C., St.) doslova, čárka za slovem (Washington, D.C.) za kmeny
    const placeWordPattern = (word) => {
        if (PLACE_JOINING.test(word) || word.includes('.')) return escapeRegExp(word);
        const bare = word.replace(/,$/u, '');
        const stems = `(?:${placeStems(bare).map(stem => `${escapeRegExp(stem)}\\p{Ll}*`).join('|')})`;
        return bare === word ? stems : `${stems},`;
    };
    const placePatternsFor = (country) => {
        if (placePatterns.has(country)) return placePatterns.get(country);
        const single = [];
        const short = [];
        const phrases = [];
        for (const name of placesByLand.get(country) || []) {
            const words = name.split(/[\s\-–]+/u).filter(Boolean);
            if (words.length > 1) phrases.push(words.map(placeWordPattern).join('[\\s\\-–]+'));
            else if (name.length >= 5) single.push(name);
            else if (name.length >= 3) short.push(name.length === 4 ? name.replace(/[aeiouyáéěíóúůý]$/iu, '') : name);
        }
        const adjectives = single.flatMap(name => placeStems(name).filter(stem => stem.length >= 4).map(stem => escapeRegExp(stem.toLocaleLowerCase('cs'))));
        // Přídavné jméno od krátkého jména jen s příponou hned za kmenem (římský, brněnský, soulský)
        const shortAdjectives = short.map(stem => escapeRegExp(stem.toLocaleLowerCase('cs')));
        const patterns = [
            phrases.length ? new RegExp(`${NOT_LETTER_BEFORE}(?:${phrases.join('|')})${NOT_LETTER_AFTER}`, 'gu') : null,
            single.length ? new RegExp(`${NOT_LETTER_BEFORE}(?:${single.map(placeWordPattern).join('|')})${NOT_LETTER_AFTER}`, 'gu') : null,
            adjectives.length ? new RegExp(`${NOT_LETTER_BEFORE}(?=\\p{Ll}*(?:sk|ck|št|čt))(?:${adjectives.join('|')})\\p{Ll}*${NOT_LETTER_AFTER}`, 'gu') : null,
            short.length ? new RegExp(`${NOT_LETTER_BEFORE}(?:${short.map(escapeRegExp).join('|')})${SHORT_STEM_ENDINGS}${NOT_LETTER_AFTER}`, 'gu') : null,
            short.length ? new RegExp(`${NOT_LETTER_BEFORE}(?:${shortAdjectives.join('|')})${SHORT_PLACE_ADJECTIVE}${NOT_LETTER_AFTER}`, 'gu') : null
        ].filter(Boolean);
        placePatterns.set(country, patterns);
        return patterns;
    };
    const censorPlaces = (text, country) => placePatternsFor(country).reduce((res, pattern) => res.replace(pattern, '[***]'), text);

    // --- Jména obyvatel, přídavná jména a jazyky místa (od PEOPLE_FROM; jmena-obyvatel.js) ---
    // „Většinu obyvatel tvoří Rakušané“ prozradí Rakousko: jméno má jiný kmen, takže ho zakrytí názvu ani maskLeaks nenajde. Zakrývá se jen
    // podle odpovědi (censorCountry, hideAnswer, factRevealsAnswer), nikdy podle nesprávných možností: censorName se nemění, ať „Češi“
    // v popisu Rakouska zůstanou i vedle možnosti Česko. place = odpověď je místo (i pravidlo pro města: Brňan, Zlíňan); keepKeys = slova,
    // která hráč vidí v zadání. Otázky dne před PEOPLE_FROM (composeRound legacyPeople) a výběr možností postaru (withLegacyMasking) jako dřív.
    const PEOPLE_FROM = Obyvatele ? Obyvatele.FROM : '9999-12-31';
    let legacyPeople = false;
    const withLegacyPeople = (legacy, run) => {
        if (!legacy || legacyPeople) return run();
        legacyPeople = true;
        try { return run(); } finally { legacyPeople = false; }
    };
    let people = null;
    const censorPeople = (text, names, { place = false, keepKeys = null } = {}) => {
        if (!text || !Obyvatele || legacyPeople || legacyMasking) return text;
        if (!people) people = Obyvatele.create({ demonyms: DEMONYMS });
        const hide = (word) => (keepKeys && keepKeys.has(foldKeys(word)[0]) ? word : '[***]');
        const masked = people.patternsFor(names.map(name => stripBrackets(String(name || ''))), { place }).reduce((result, pattern) => result.replace(pattern, hide), String(text));
        return masked === text ? text : mergeCensored(masked);
    };

    // places = false: jen název státu a obecné vzory, bez míst uvnitř státu (zemepis.js: prozradí stát už název položky?)
    const censorCountry = (text, country, aliases = [], { places = true } = {}) => {
        let res = stripBrackets(text).replace(/\s{2,}/g, ' ');
        res = res
            .replace(NATIONALITY_PATTERN, '[***]')
            .replace(CONTINENT_PATTERN, '[***]')
            .replace(CZECH_PATTERN, '[***]')
            .replace(REGION_PATTERN, '[***]')
            .replace(REGION_ADJECTIVE_PATTERN, '[***]');

        if (!isKnownCountry(country)) return mergeCensored(res);
        const named = censorWords(res, [country, ...aliases].join(', '));
        const own = places ? censorPeople(named, [country, ...aliases], { place: true }) : named;
        return mergeCensored(places && !legacyPlaces && !legacyMasking ? censorPlaces(own, country) : own);
    };

    // Vzorce z Wikipedie ({\displaystyle E=mc^{2}}) jsou v textu nečitelné – i s vnořenými závorkami pryč
    const stripMath = (text) => {
        let result = text;
        for (let start = result.indexOf('{\\displaystyle'); start >= 0; start = result.indexOf('{\\displaystyle')) {
            let depth = 0;
            let end = start;
            for (; end < result.length; end++) {
                if (result[end] === '{') depth++;
                if (result[end] === '}' && --depth === 0) break;
            }
            result = result.slice(0, start) + result.slice(end + 1);
        }
        return result;
    };

    const processWikiText = (extract) => {
        let cleanExtract = stripBrackets(stripBrackets(stripMath(extract)));
        cleanExtract = cleanExtract.replace(/\s+([,;.?!])/g, '$1').replace(/\s{2,}/g, ' ');

        cleanExtract = cleanExtract
            .replace(/\btzv\./gi, 'takzvaně')
            .replace(/\bnapř\./gi, 'například')
            .replace(/\bmj\./gi, 'mimo jiné')
            .replace(/\btj\./gi, 'to jest')
            .replace(/\batd\./gi, 'a tak dále');

        // Tečky, které nekončí větu (zkratky, řadové číslovky, „m n. m.“), dočasně schováme
        const KEPT_DOT = '\uE000';
        cleanExtract = cleanExtract
            .replace(/(?<!\p{L})hl\. m\./giu, `hl${KEPT_DOT} m${KEPT_DOT}`)
            // Iniciály jmen (J. R. R. Tolkien, Arthur C. Clarke) větu nekončí
            .replace(/(?<![\p{L}])(\p{Lu})\.(?=\s?\p{Lu}\p{Ll})|(?<![\p{L}])(\p{Lu})\.(?=\s?\p{Lu}\.)/gu, (match, a, b) => `${a || b}${KEPT_DOT}`)
            .replace(/(?<!\p{L})(sv|st|č|ul|odd|mt|dr|ing|gen|resp|příp|cca)\.(?=\s)/giu, `$1${KEPT_DOT}`)
            .replace(/\.(?=\s*[\p{Ll}\d,;:])/gu, KEPT_DOT);

        const sentences = (cleanExtract.match(/[^.!?]+[.!?]+/g) || [cleanExtract])
            .map(s => s.replaceAll(KEPT_DOT, '.').trim().replace(/^[,;:\s]+/, '').replace(/\s{2,}/g, ' '))
            .filter(s => s.length > 1);

        // Popis skládáme z vět, dokud nemá rozumnou délku – úvody menších míst mívají jen krátké věty
        const descriptionParts = [];
        let index = 0;
        while (index < sentences.length && descriptionParts.length < 3 && descriptionParts.join(' ').length < 120) {
            descriptionParts.push(sentences[index++]);
        }
        const description = descriptionParts.join(' ') || cleanExtract.replaceAll(KEPT_DOT, '.').trim().slice(0, 300);
        // Bez zajímavostí se sekce prostě nezobrazí (výplňová věta by se tvářila jako zajímavost)
        const funFacts = sentences.slice(index).filter(s => s.length > 30).slice(0, 3);
        // Další věty úvodu hned za popisem (nejvýš tři, do ~420 znaků): pozdější nápověda s víc textem k hádání
        const moreParts = [];
        for (const sentence of sentences.slice(index)) {
            if (moreParts.length >= 3 || moreParts.join(' ').length + sentence.length > 420) break;
            moreParts.push(sentence);
        }
        const more = moreParts.join(' ');

        // following = všechny další věty úvodu za popisem (celé věty): z nich otázka bere další text (buildQuestionTexts, rich) a výsledek
        // zajímavosti, které otázka neukázala
        // Další názvy ze závorky úvodní věty (polsky …, německy …, též …): závorky z textu zmizely, zakrýt se ale mají
        // sentences = všechny věty textu po vyčištění (děj díla v Tajemné otázce, mystery-story.js)
        return { description, funFacts, more, following: sentences.slice(index), aliases: leadAliases(stripMath(extract)), sentences };
    };

    // Věty textu, které říkají totéž co nápověda „Fakta“ (hlavní město, počet obyvatel, rozloha, rok…): z nápovědy s dalšími
    // větami se vyřadí, ať hráč nedostane fakta dřív, než si o ně řekne. Čísla se porovnávají jen přítomností (text je často
    // zaokrouhluje jinak: 208 000 km² × 207 597 km²), slova podle prvních pěti písmen.
    // Konec věty před velkým písmenem; tečka za iniciálou a zkratkou (V. I. Lenin, sv. Jan, č. 118) větu nekončí
    const SENTENCE_END = String.raw`(?<=[.!?])(?<!(?<![\p{L}\p{N}])(?:\p{Lu}|[Ss]v|[Ss]t|[Mm]t|[Dd]r|[Ii]ng|[Pp]rof|[Rr]esp|č|čp|ul|např)\.)\s+`;
    const FACT_SENTENCES = new RegExp(`${SENTENCE_END}(?=\\p{Lu}|\\[)`, 'u');
    const SENTENCES = new RegExp(`${SENTENCE_END}(?=\\p{Lu}|\\d)`, 'u');
    // Totéž v už zakrytém textu (věta může začínat zakrytým názvem)
    const SEEN_SENTENCES = new RegExp(`${SENTENCE_END}(?=\\p{Lu}|\\d|\\[)`, 'u');
    const stripFactSentences = (text, facts) => {
        const values = (facts || []).map(fact => String(fact.value));
        const hasNumbers = values.some(value => /\d/.test(value));
        const words = new Set(values.flatMap(value => (value.match(/\p{L}{4,}/gu) || []).map(word => word.toLowerCase().slice(0, 5))));
        return String(text || '').split(FACT_SENTENCES).filter(sentence => {
            if (hasNumbers && /\d/.test(sentence)) return false;
            return !(sentence.match(/\p{L}{4,}/gu) || []).some(word => words.has(word.toLowerCase().slice(0, 5)));
        }).join(' ');
    };

    // Podíl zakrytých míst ve slovech textu: věta jako „[***] práci konanou [***] silou“ (zakryté víc než ~30 %) nedává smysl
    const MAX_CENSORED_SHARE = 0.3;
    const countRealWords = (text) => String(text || '').replace(/\[\*\*\*\]/g, ' ').split(/\s+/).filter(word => /\p{L}/u.test(word)).length;
    const censoredShare = (text) => {
        const marks = (String(text || '').match(/\[\*\*\*\]/g) || []).length;
        const total = marks + countRealWords(text);
        return total ? marks / total : 0;
    };
    // Popis, jehož zakrytá verze je skoro samá mezera, nahradí následující věty úvodu, které se zakrývají méně
    // (a mají aspoň minWords skutečných slov); přeskočená věta i použité věty z dalších vět zmizí.
    // censor = zakrytí textu tak, jak ho uvidí hráč; startOk = smí věta začínat popis (ne „Jeho…“, „Ten…“)?
    const splitSentences = (text) => String(text || '').split(SENTENCES).filter(Boolean);
    // Kolik slov psaných malým písmenem ze zadání zakrytí odstranilo (běžné slovo v názvu, např. „práci“ a „silou“ u Mechanické práce);
    // zakrytý výčet jmen (Marie Salomea [***], rozená [***]) smysl neztrácí, běžná slova ano
    const maskedCommonWords = (original, censored) => {
        const lowercase = (text) => (String(text).match(/(?<![\p{L}\p{N}])\p{Ll}[\p{L}\p{N}'’]*/gu) || []).map(normalizeAnswer);
        const left = new Map();
        for (const word of lowercase(censored)) left.set(word, (left.get(word) || 0) + 1);
        return lowercase(original).filter(word => (left.get(word) || 0) > 0 ? (left.set(word, left.get(word) - 1), false) : true).length;
    };
    const isNonsense = (original, censored, maxShare) => censoredShare(censored) > maxShare && maskedCommonWords(original, censored) >= 1;
    // Čitelnost popisu po zakrytí (od MASK_RULES_FROM): popis s aspoň MAX_DESCRIPTION_MASKS zakrytými místy, nebo s aspoň dvěma, které
    // tvoří víc než MAX_READABLE_MASK_SHARE slov („[***] má dva významy: [***] reakce a obor [***]“), je nepoužitelný: nahradí ho jiné
    // věty úvodu (chooseDescription), jinak krátký popis z Wikidat, jinak nic (otázka je chudá: trénink vezme jinou položku, denní módy
    // ukážou fakta a rozlišující údaj). Jedno zakryté místo (podmět „[***] je řeka.“) je běžné a nevadí.
    const MAX_DESCRIPTION_MASKS = 4;
    const MAX_READABLE_MASK_SHARE = 0.2;
    const maskCount = (text) => (String(text || '').match(/\[\*\*\*\]/g) || []).length;
    const tooManyMasks = (text, maxMasks = MAX_DESCRIPTION_MASKS) => {
        if (legacyMasking || !text) return false;
        const marks = maskCount(text);
        return marks >= maxMasks || (marks >= 2 && censoredShare(text) > MAX_READABLE_MASK_SHARE);
    };
    // Čitelnost se zakrytím loose (od SCANT_TEXT_FROM; buildQuestionTexts looseChoices): zakrytý podmět na začátku věty („[***] je …“) je
    // běžný a smysl věty nebere, do počtu zakrytých míst se nepočítá („[***] může být vyvoláno změnami elektrického [***].“ je čitelná)
    const SUBJECT_MARK = /(^|[.!?]\s+)\[\*\*\*\](?=\s)/g;
    const tooManyMasksLoose = (text, maxMasks = MAX_DESCRIPTION_MASKS) => tooManyMasks(String(text || '').replace(SUBJECT_MARK, '$1Podmět'), maxMasks);
    const MIN_PREFIX_WORDS = 5;
    const chooseDescription = (description, more, censor, { maxShare = MAX_CENSORED_SHARE, minWords = 14, startOk = () => true, unreadable = () => false } = {}) => {
        const first = description ? censor(description) : '';
        // Nečitelný popis (unreadable) se zkusí nahradit i jeho vlastními dalšími větami, když další věty úvodu nejsou
        const bad = unreadable(first);
        if (!description || (!more && !bad) || !(bad || isNonsense(description, first, maxShare))) return { description, more };
        const sentences = splitSentences(`${description} ${more || ''}`.trim());
        // Nečitelný popis: nejdřív nejdelší čitelný začátek úvodu (úvodní věta „[***] je nejdelší řeka v Polsku.“ bez dalších vět
        // s dalšími [***]), aspoň MIN_PREFIX_WORDS skutečných slov; zbytek přejde do dalších vět
        if (bad) {
            for (let end = Math.min(sentences.length - 1, 3); end >= 1; end--) {
                const window = sentences.slice(0, end).join(' ');
                const censored = censor(window);
                if (!isNonsense(window, censored, maxShare) && !unreadable(censored) && countRealWords(censored) >= MIN_PREFIX_WORDS) {
                    return { description: window, more: sentences.slice(end).join(' ') };
                }
            }
        }
        for (let start = 1; start < sentences.length; start++) {
            if (!startOk(sentences[start])) continue;
            for (let end = start + 1; end <= Math.min(sentences.length, start + 3); end++) {
                const window = sentences.slice(start, end).join(' ');
                const censored = censor(window);
                if (!isNonsense(window, censored, maxShare) && censoredShare(censored) <= maxShare && !unreadable(censored) && countRealWords(censored) >= minWords) {
                    return { description: window, more: sentences.slice(end).join(' ') };
                }
            }
        }
        return { description, more };
    };

    // Chudá otázka, kterou se nepodařilo vyměnit: první fakta (rok, země, obor) se ukážou hned v okně, ne až po nápovědě
    const LEAD_FACTS = 3;
    // rank = pořadí faktů u neinformativního popisu (rankLeadFacts: nejvíc rozlišující mezi možnostmi první)
    const takeLeadFacts = (hints, rank = null) => {
        const index = hints.findIndex(hint => hint.kind === 'facts' && !hint.extra);
        if (index < 0) return { hints, leadFacts: [] };
        const ordered = rank ? rank(hints[index].facts) : hints[index].facts;
        const leadFacts = ordered.slice(0, LEAD_FACTS);
        const rest = hints[index].facts.filter(fact => !leadFacts.includes(fact));
        const next = rest.length ? hints.map((hint, i) => i === index ? { ...hint, facts: rest } : hint) : hints.filter((_, i) => i !== index);
        return { hints: next, leadFacts };
    };

    // Odpovědi porovnáváme bez diakritiky, velikosti písmen a závorek, s tolerancí drobných překlepů
    // Bez diakritiky a velikosti písmen; zvláštní písmena přepsaná (Sjælland = sjaelland), jiné abecedy (ω) zůstanou
    const LETTERS = { æ: 'ae', œ: 'oe', ø: 'o', ß: 'ss', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i' };
    const normalizeAnswer = (text) => stripBrackets(String(text ?? ''))
        .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[æœøßłđðþı]/g, letter => LETTERS[letter])
        .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

    const levenshtein = (a, b) => {
        if (a === b) return 0;
        let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
        for (let i = 1; i <= a.length; i++) {
            const current = [i];
            for (let j = 1; j <= b.length; j++) {
                current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            }
            previous = current;
        }
        return previous[b.length];
    };
    // Vzdálenost pro psanou odpověď: jako levenshtein, ale dvě přehozená sousední písmena (Kundear – Kundera) jsou jeden překlep
    const typoDistance = (a, b) => {
        if (a === b) return 0;
        const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
        for (let i = 1; i <= a.length; i++) {
            const row = [i];
            for (let j = 1; j <= b.length; j++) {
                row[j] = Math.min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
                if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], rows[i - 2][j - 2] + 1);
            }
            rows.push(row);
        }
        return rows[a.length][b.length];
    };

    // Překlep se toleruje po slovech (v delším slově jeden, v dlouhém dva); čísla a římské číslice musí sedět přesně,
    // jinak by „Ludvík XV.“ prošel za Ludvíka XIV. a „15. století“ za 14.
    const isExactToken = (word) => /\d/.test(word) || /^[ivxlcdm]+$/.test(word);
    const wordTolerance = (word) => isExactToken(word) || word.length <= 4 ? 0 : word.length <= 8 ? 1 : 2;
    // Římské číslice (Karel IV., Ludvík XIV.) a řadové číslovky (První světová válka) lze napsat i číslem: Karel 4, 1. světová válka.
    // Obě strany se převedou na arabská čísla a porovnají se i tak.
    const ROMAN_PATTERN = /^(?=[IVX])X{0,3}(?:IX|IV|V?I{0,3})$/;
    const ROMAN_VALUES = { i: 1, v: 5, x: 10, l: 50, c: 100 };
    const romanToNumber = (text) => {
        let total = 0;
        for (let i = 0; i < text.length; i++) {
            const value = ROMAN_VALUES[text[i]];
            const next = ROMAN_VALUES[text[i + 1]] || 0;
            total += value < next ? -value : value;
        }
        return total;
    };
    const ORDINAL_WORDS = [[/^prvni$/, 1], [/^druh[yae]$/, 2], [/^treti$/, 3], [/^ctvrt[yae]$/, 4], [/^pat[yae]$/, 5], [/^sest[yae]$/, 6],
        [/^sedm[yae]$/, 7], [/^osm[yae]$/, 8], [/^devat[yae]$/, 9], [/^desat[yae]$/, 10]];
    const withArabicNumbers = (text) => normalizeAnswer(String(text ?? '').replace(/(?<![\p{L}\d])([IVXivx]+)\.?(?![\p{L}\d])/gu,
        (match, roman) => (roman.length > 1 || roman === roman.toUpperCase()) && ROMAN_PATTERN.test(roman.toUpperCase()) ? String(romanToNumber(roman.toLowerCase())) : match))
        .split(' ').map(word => { const ordinal = ORDINAL_WORDS.find(([pattern]) => pattern.test(word)); return ordinal ? String(ordinal[1]) : word; }).join(' ');
    // Slova v libovolném pořadí (Hus Jan = Jan Hus): každé slovo očekávané odpovědi najde vlastní slovo zadané odpovědi
    const matchesAnyOrder = (givenWords, words) => {
        if (givenWords.length !== words.length || words.length < 2 || words.length > 6) return false;
        const free = [...givenWords];
        // Napřed přesné shody, potom ty s překlepem – jinak by překlep „ukradl“ cizí slovo
        const rest = words.filter(word => { const i = free.indexOf(word); if (i < 0) return true; free.splice(i, 1); return false; });
        return rest.every(word => { const i = free.findIndex(other => typoDistance(other, word) <= wordTolerance(word)); if (i < 0) return false; free.splice(i, 1); return true; });
    };
    const matchesOne = (given, expected) => {
        if (!given || !expected) return false;
        if (given === expected) return true;
        const givenWords = given.split(' ');
        const words = expected.split(' ');
        if (words.length === givenWords.length) {
            if (words.every((word, i) => typoDistance(givenWords[i], word) <= wordTolerance(word))) return true;
            if (matchesAnyOrder(givenWords, words)) return true;
        }
        // Chybějící nebo přebývající mezera („Jan Hus“ – „Janhus“) u slov bez čísel
        return words.length !== givenWords.length && !words.some(isExactToken)
            && typoDistance(given.replace(/ /g, ''), expected.replace(/ /g, '')) <= Math.min(wordTolerance(expected.replace(/ /g, '')), 1);
    };
    const isAnswerMatch = (input, acceptedAnswers) => {
        const given = normalizeAnswer(input);
        if (!given) return false;
        const givenForms = [...new Set([given, withArabicNumbers(input)])];
        return acceptedAnswers.some(answer => {
            const expected = normalizeAnswer(answer);
            if (!expected) return false;
            const expectedForms = [...new Set([expected, withArabicNumbers(answer)])];
            return givenForms.some(form => expectedForms.some(other => matchesOne(form, other)));
        });
    };
    // Které klíče mají text, který jde s překlepem zaměnit s textem jiného klíče: klíč a padne, když isAnswerMatch(text b, [text a])
    // pro nějaké jiné b (příjmení filmaře nebo umělce jako psaná odpověď jen tehdy, když nepatří i jinému). Výsledek je stejný jako
    // u porovnání každého s každým, jen rychlejší: dvojice, kterou překlepy nemohou spojit (vzdálenost aspoň polovina rozdílu v počtech
    // písmen, překlep je nejvýš 2 na slovo), se vůbec neporovnává – u 3 000 jmen dřív trvalo porovnání každého s každým 5–10 s.
    const fuzzyTwins = (entries) => {
        const prepared = entries.map(([key, text]) => {
            const forms = [...new Set([normalizeAnswer(text), withArabicNumbers(text)])].filter(Boolean);
            const compact = forms.map(form => form.replace(/ /g, ''));
            // Písmena každého tvaru seřazená: rozdíl v počtech písmen dvou tvarů se pak spočítá jedním průchodem
            return { key, text, compact, sorted: compact.map(form => [...form].sort()), words: Math.max(1, ...forms.map(form => form.split(' ').length)), length: compact.length ? compact[0].length : 0 };
        }).filter(entry => entry.compact.length);
        // Překlepů je aspoň polovina rozdílu v počtech písmen (záměna písmene ho mění o 2, vložení o 1, prohození vůbec)
        const gapAtMost = (a, b, limit) => {
            let i = 0;
            let j = 0;
            let gap = 0;
            while (i < a.length || j < b.length) {
                if (j >= b.length || (i < a.length && a[i] < b[j])) { gap += 1; i += 1; } else if (i >= a.length || b[j] < a[i]) { gap += 1; j += 1; } else { i += 1; j += 1; }
                if (gap > 2 * limit) return false;
            }
            return true;
        };
        const mayMatch = (a, b) => {
            const limit = 2 * Math.max(a.words, b.words);
            return a.sorted.some((x, xi) => b.sorted.some((y, yi) => Math.abs(a.compact[xi].length - b.compact[yi].length) <= limit && gapAtMost(x, y, limit)));
        };
        const twins = new Set();
        const byLength = [...prepared].sort((a, b) => a.length - b.length);
        const reach = 2 * Math.max(1, ...prepared.map(entry => entry.words)) + 8;
        for (let i = 0; i < byLength.length; i++) {
            const a = byLength[i];
            for (let j = i + 1; j < byLength.length; j++) {
                const b = byLength[j];
                // Seřazené podle délky: dál už jsou jen delší, které rozdíl délek vyřadí (s rezervou na tvar s arabskými číslicemi)
                if (b.length - a.length > reach) break;
                if (a.key === b.key || !mayMatch(a, b)) continue;
                if (!twins.has(a.key) && isAnswerMatch(b.text, [a.text])) twins.add(a.key);
                if (!twins.has(b.key) && isAnswerMatch(a.text, [b.text])) twins.add(b.key);
            }
        }
        return twins;
    };
    // Značka nebo vzorec přesně (m ≠ m², CO ≠ CO₂); horní a dolní indexy jako obyčejné číslice, bez mezer;
    // velikost písmen jen tam, kde by rozhodovala (m – M)
    // Oddělovače se nepočítají: N·m = N m = Nm, A⋅h = Ah, l.y. = ly
    const normalizeSymbol = (text, caseSensitive) => {
        const plain = String(text ?? '').normalize('NFKC').replace(/[\s·⋅•*.]+/g, '');
        return caseSensitive ? plain : plain.toLowerCase();
    };
    const isSymbolMatch = (input, symbols, caseSensitive = false) => {
        const given = normalizeSymbol(input, caseSensitive);
        return Boolean(given) && symbols.some(symbol => normalizeSymbol(symbol, caseSensitive) === given);
    };
    // Složení vzorce (počet atomů každého prvku), i se závorkami a krystalovou vodou; null, když to vzorec není
    const formulaCounts = (text) => {
        const plain = String(text ?? '').normalize('NFKC').replace(/\s+/g, '');
        if (!plain || !/^[A-Za-z0-9()[\]·⋅.*]+$/.test(plain)) return null;
        const total = new Map();
        for (const part of plain.split(/[·⋅.*]/)) {
            const [, coefficient, body] = /^(\d*)(.*)$/.exec(part);
            const stack = [new Map()];
            const tokens = body.match(/[A-Z][a-z]?|\d+|./g) || [];
            const add = (map, element, n) => map.set(element, (map.get(element) || 0) + n);
            for (let i = 0; i < tokens.length; i++) {
                const token = tokens[i];
                if (token === '(' || token === '[') {
                    stack.push(new Map());
                    continue;
                }
                const count = /^\d+$/.test(tokens[i + 1] || '') ? Number(tokens[++i]) : 1;
                if (token === ')' || token === ']') {
                    if (stack.length < 2) return null;
                    const group = stack.pop();
                    for (const [element, n] of group) add(stack[stack.length - 1], element, n * count);
                } else if (/^[A-Z][a-z]?$/.test(token)) {
                    add(stack[stack.length - 1], token, count);
                } else {
                    return null;
                }
            }
            if (stack.length !== 1) return null;
            for (const [element, n] of stack[0]) total.set(element, (total.get(element) || 0) + n * Number(coefficient || 1));
        }
        return total.size ? total : null;
    };
    const sameCounts = (a, b) => Boolean(a && b) && a.size === b.size && [...a].every(([key, n]) => b.get(key) === n);
    // Vzorec stejného složení platí taky (C2H5OH i C2H6O u ethanolu, CH3COOH i C2H4O2)
    const isFormulaMatch = (input, formulas) => isSymbolMatch(input, formulas)
        || formulas.some(formula => sameCounts(formulaCounts(input), formulaCounts(formula)));

    // Století: číslo (i římské – XIV. století) a zda jde o dobu před naším letopočtem („5. století př. n. l.“, „5 pnl“, „-5“)
    const isCenturyMatch = (input, century) => {
        const text = normalizeAnswer(input);
        const digits = /\d+/.exec(text);
        // Římské číslo: nejdelší slovo z římských číslic (ve „v XIV. století př. n. l.“ je to XIV, ne předložka v ani l)
        const roman = text.split(' ').filter(word => /^[ivxlc]+$/.test(word)).sort((a, b) => b.length - a.length)[0];
        const number = digits ? Number(digits[0]) : roman ? romanToNumber(roman) : NaN;
        if (!number) return false;
        const beforeChrist = /(^|\s)(pr|pred|pnl|bc)(\s|$)/.test(text) || /^-/.test(String(input).trim());
        return number === Math.abs(century) && beforeChrist === (century < 0);
    };
    // --- Psaná odpověď: kratší tvar názvu bez obecného slova druhu ---
    // Obecné slovo druhu (bitva, hrad, jezero, polévka…) na začátku nebo na konci názvu jde vynechat: „Bitva na Bílé hoře“ uzná i „na Bílé
    // hoře“ a „Bílé hoře“, „Hrad Karlštejn“ i „Karlštejn“, „Hořejší jezero“ i „Hořejší“, „Gulášová polévka“ i „gulášová“ a „gulášovka“.
    // Druh je slovo z pevného seznamu (HEAD_WORDS na začátku, TAIL_WORDS na konci) nebo slovo druhu položky (item.ty: „Salát Caesar“
    // s druhem salát uzná „Caesar“). Pevný seznam neplatí u děl a pojmů jiného druhu (film Prokletý ostrov, souhvězdí Tabulová hora).
    // Předložka za druhem smí zůstat i chybět jen u událostí a přírody (Bitva u Lipan, Lipany), u staveb uvádí místo („Katedrála
    // v Barceloně“: Barcelona stavbou není), proto se tam kratší tvar nedělá. Zbytek na konci musí být jedno slovo aspoň o pěti
    // písmenech a ne obecný přívlastek (Velké, Horní, Černé, Zimní), slovo druhu musí být malým písmenem (Kráter Jezero, Thomas More ne).
    // Pojistky proti jiné věci (shortFormBlocked) platí, když checkAnswer zná položku a téma (scope).
    const EVENT_HEADS = ['bitva', 'valka', 'valky', 'revoluce', 'povstani', 'obleheni', 'bombardovani', 'invaze', 'masakr', 'tazeni', 'operace', 'krize'];
    const BUILDING_HEADS = new Set(['hrad', 'zamek', 'katedrala', 'chram', 'kostel', 'bazilika', 'klaster', 'palac', 'most', 'muzeum', 'pevnost']);
    const HEAD_WORDS = new Set([...EVENT_HEADS, ...BUILDING_HEADS, 'jezero', 'reka', 'ostrov', 'ostrovy', 'poloostrov', 'pohori', 'zaliv', 'vodopad', 'vodopady', 'narodni park']);
    const HEAD_PREPOSITIONS = new Set(['u', 'na', 'pod', 'o', 'v', 've', 'pred', 'pri', 'za', 'nad', 'mezi', 'proti', 'k', 'ke', 'od', 'do', 'z', 'ze', 'pro']);
    const TAIL_WORDS = new Set(['jezero', 'rybnik', 'ostrov', 'ostrovy', 'more', 'prehrada', 'nadrz', 'pohori', 'hora', 'reka', 'potok', 'vrch', 'poloostrov', 'zaliv',
        'zatoka', 'pruliv', 'poust', 'udoli', 'vodopad', 'vodopady', 'jeskyne', 'sopka', 'ledovec', 'hrad', 'zamek', 'palac', 'most', 'katedrala', 'chram', 'kostel', 'bazilika',
        'klaster', 'mesita', 'synagoga', 'vez', 'muzeum', 'divadlo', 'radnice', 'brana', 'pevnost', 'tunel', 'stadion', 'valka', 'revoluce', 'povstani', 'rise', 'kralovstvi',
        'cisarstvi', 'vevodstvi', 'knizectvi', 'polevka', 'omacka', 'dort', 'kolac', 'susenka', 'salat', 'chleb', 'syr', 'vino', 'pivo', 'caj', 'kava']);
    // Druh položky, u kterého slovo z pevného seznamu není druhem, ale částí jména (dílo, pořad, pojem z astronomie)
    // Druh položky, jejíž název je vlastní jméno díla, skupiny nebo postavy: kratší tvar nemá (film Prokletý ostrov, skupina Visací
    // zámek, opera Žebrácká opera, Divadelní román, Drážďanský triptych, seriál Serial Experiments Lain)
    const NAMED_TYPES = /(?:^|\s)(?:film|filmy|seriál|anime|pořad|show|román|kniha|novela|povídka|sbírka|báseň|epos|drama|komedie|tragédie|pohádka|bajka|trilogie|esej|píseň|singl|album|skladba|opera|opereta|muzikál|balet|symfonie|koncert|suita|sonáta|oratorium|obraz|socha|triptych|freska|mozaika|kresba|malba|fotografie|hra|videohra|komiks|časopis|noviny|skupina|kapela|duo|sbor|orchestr|soubor|souhvězdí|útvar|postava)(?:\s|$)/u;
    // Obecné přívlastky, které samy jménem nejsou (vedle COMMON_NAME_WORD)
    const PLAIN_ADJECTIVE = /^(?:zimn|letn|jarn|podzimn|vysok|nizk|dlouh|kratk|sirok|uzk|hlubok|obecn|verejn|vnitrn|vnejs|ustredn|stredn|hlavn|svetov|celosvetov|mezinarodn|domac|divok|obrovsk|obri$|socialn|kulturn|politick|ekonomick|historick|klasick|modern|tradicn|prirodn|virtualn|teoretick|zakladn|aplikovan)/u;
    // Kratší tvary odvozené od přívlastku -ová u polévky a omáčky: „gulášovka“ a slovo, od kterého je přívlastek („guláš“)
    const DERIVED_KINDS = new Set(['polevka', 'omacka']);
    const ADJECTIVE_WORD = /(?:[ýáéí]|ův|ova|ovo|ovy|ovu|ových)$/u;
    // Kmen slova pro jiný pád a rod (gulášová × gulášovou, Karlův × Karlova, Karlštejn × Karlštejně): bez koncovky, -ův jako -ov;
    // přípona přívlastku zůstane (gulášová × guláš se liší)
    const answerWordKey = (word) => String(word || '').replace(/uv$/, 'ov').replace(/(?:ymi|imi|ych|ich|eho|iho|emu|imu|ym|im|ou|em|y|a|e|i|o|u)$/, '');
    const typeWordsOf = (item) => new Set(normalizeAnswer((item && item.ty) || '').split(' ').filter(word => word.length >= 3));
    // Kratší tvary jednoho názvu: [{ text (normalizované), single (jedno slovo), adjective (přívlastek, Gulášová), kind: 'head' | 'tail' | 'derived' }]
    const shortAnswerForms = (answer, item = null) => {
        const original = stripBrackets(String(answer ?? '')).trim().split(/\s+/).filter(Boolean);
        const words = normalizeAnswer(answer).split(' ').filter(Boolean);
        if (words.length < 2) return [];
        // Vlastní jméno díla, skupiny nebo postavy (druh položky) se nezkracuje
        if (item && item.ty && NAMED_TYPES.test(String(item.ty).toLocaleLowerCase('cs'))) return [];
        const typeWords = typeWordsOf(item);
        const forms = [];
        // Jednoslovný kratší tvar aspoň o pěti písmenech (krátká slova jako Kost, Réva, nebo samy nestačí)
        const add = (text, kind, adjective = false) => {
            const value = String(text || '').trim();
            if (!value || (!value.includes(' ') && value.length < 5)) return;
            if (!forms.some(form => form.text === value)) forms.push({ text: value, single: !value.includes(' '), adjective, kind });
        };
        // Druh na začátku: pevný seznam (i se dvěma slovy, Národní park), nebo druh položky před jménem velkým písmenem (Salát Caesar)
        const fixedHead = words.length > 2 && HEAD_WORDS.has(`${words[0]} ${words[1]}`) ? 2 : HEAD_WORDS.has(words[0]) ? 1 : 0;
        const typeHead = !fixedHead && typeWords.has(words[0]) && original.length > 1 && normalizeAnswer(original[0]) === words[0] && /^\p{Lu}/u.test(original[1]) ? 1 : 0;
        if (fixedHead || typeHead) {
            let rest = words.slice(fixedHead || typeHead);
            if (rest.length > 1 && HEAD_PREPOSITIONS.has(rest[0])) {
                // Předložka: u událostí a přírody zbytek jménem je (u Lipan), u staveb jen místo (v Barceloně) a u druhu položky také ne
                if (!fixedHead || BUILDING_HEADS.has(words[0])) return forms;
                add(rest.join(' '), 'head');
                rest = rest.slice(1);
            }
            if (rest.some(word => word.length >= 3 && !isExactToken(word))) add(rest.join(' '), 'head', rest.length === 1 && ADJECTIVE_WORD.test(original[original.length - 1] || ''));
            return forms.filter(form => form.text.replace(/ /g, '').length >= 3);
        }
        // Druh na konci: jedno slovo před ním (Hořejší jezero, Gulášová polévka), druh malým písmenem
        const last = words[words.length - 1];
        const lastOriginal = original[original.length - 1] || '';
        const kindTail = original.length === 2 && words.length === 2 && /^\p{Ll}/u.test(lastOriginal) && (TAIL_WORDS.has(last) || typeWords.has(last));
        if (!kindTail) return forms;
        const [rest] = words;
        if (rest.length < 5 || isExactToken(rest) || COMMON_NAME_WORD.test(rest) || PLAIN_ADJECTIVE.test(rest)) return forms;
        const adjective = ADJECTIVE_WORD.test(original[0]);
        add(rest, 'tail', adjective);
        // Gulášová polévka: i „gulášovka“ a „guláš“ (od přívlastku -ová, -ový, -ové s kmenem aspoň o čtyřech písmenech)
        const relational = /(?:ová|ový|ové)$/u.test(original[0]) ? rest.slice(0, -3) : '';
        if (DERIVED_KINDS.has(last) && relational.length >= 4) {
            add(`${relational}ovka`, 'derived');
            add(relational, 'derived');
        }
        return forms;
    };
    // Kratší tvary bez položky (Tajemná otázka: skoro správně, testy)
    const headlessForms = (answer) => shortAnswerForms(answer).map(form => form.text);
    // Jiný pád nebo tvar stejných slov („Bílá hora“ × „Bílé hoře“, „Karel IV.“ × „Karla IV.“): slova ve stejném počtu se shodují
    // v kmeni (choiceStem, aspoň 3 písmena), čísla a římské číslice přesně
    const stemsMatch = (input, answers) => {
        const given = withArabicNumbers(input).split(' ').filter(Boolean);
        if (!given.length) return false;
        return answers.some(answer => {
            const words = withArabicNumbers(answer).split(' ').filter(Boolean);
            if (words.length !== given.length) return false;
            return words.every((word, i) => {
                const other = given[i];
                if (isExactToken(word) || word.length <= 2) return word === other;
                if (isExactToken(other) || other.length < 3) return false;
                // Krátké slovo: jiná jen koncová samohláska (hora × hoře), Irán × Irák ne
                if (word.length <= 4 || other.length <= 4) return word.length === other.length && word.slice(0, -1) === other.slice(0, -1) && /[aeiouy]/.test(word.slice(-1)) && /[aeiouy]/.test(other.slice(-1));
                return choiceStem(word) === choiceStem(other);
            });
        });
    };
    // Názvy států (setCountries): psaná odpověď, která je přesně názvem jiného státu, se neuzná, ani když se od správné liší jen
    // překlepem nebo pádem (Slovinsko × Slovensko, Irák × Irán)
    const rivalNames = new Set();
    const registerNames = (names) => (names || []).forEach(name => { const key = normalizeAnswer(name); if (key.length >= 3) rivalNames.add(key); });
    // Psaná odpověď proti kratšímu tvaru: víceslovný jako celý název (překlep, jiný pád), jedno slovo s překlepem nebo v jiném pádě
    // a rodě téhož slova (answerWordKey s kmenem aspoň o čtyřech písmenech: gulášovou, Karlštejně), ne jen podle začátku slova
    // (Svatovítská × Svatováclavská)
    const matchesShortForm = (input, given, form) => {
        if (!form.single) return isAnswerMatch(input, [form.text]) || stemsMatch(input, [form.text]);
        if (given.includes(' ')) return false;
        if (matchesOne(given, form.text)) return true;
        const key = answerWordKey(form.text);
        return key.length >= 4 && answerWordKey(given) === key;
    };
    // Rejstřík názvů tématu pro pojistky kratších tvarů (podle pole položek, spočítá se jednou): names = normalizovaný název → názvy
    // položek, singles = kmen jednoslovného názvu, multi = kmeny víceslovného názvu (jiný pád: Bílé hoře × Bílá hora), words = kmen
    // každého slova názvů, forms = kratší tvary všech položek; byFirst = názvy k porovnání s překlepem podle prvního písmene. Názvy
    // jsou název, název článku a s aliases (scope.aliases, nameAliases tématu) i další názvy položky (příjmení Doppler u Christiana
    // Dopplera, Partizan u FK Partizan). Položka se stejným názvem jako otázka (stejná věc ve dvou okruzích) soupeřem není.
    const scopeIndexes = new WeakMap();
    const scopeAliasIndexes = new WeakMap();
    const stemSignature = (text) => text.split(' ').map(word => (isExactToken(word) || word.length <= 2 ? word : word.length <= 4 ? word.slice(0, -1) : choiceStem(word))).join(' ');
    const scopeIndexOf = (items, aliasesOf = null) => {
        const cache = aliasesOf ? scopeAliasIndexes : scopeIndexes;
        if (cache.has(items)) return cache.get(items);
        const index = { names: new Map(), singles: new Map(), multi: new Map(), words: new Map(), forms: new Map(), list: [], byFirst: new Map() };
        const put = (map, key, name) => { if (!key) return; if (!map.has(key)) map.set(key, new Set()); map.get(key).add(name); };
        for (const item of items) {
            const own = normalizeAnswer(item.n);
            if (!own) continue;
            let extra = [];
            if (aliasesOf) { try { extra = (aliasesOf(item) || []).filter(alias => typeof alias === 'string'); } catch (e) { extra = []; } }
            for (const name of new Set([item.n, displayName(item.t || ''), ...extra].filter(Boolean))) {
                const text = normalizeAnswer(name);
                if (!text) continue;
                put(index.names, text, own);
                index.list.push({ text, own });
                const first = text.charAt(0);
                if (!index.byFirst.has(first)) index.byFirst.set(first, []);
                index.byFirst.get(first).push({ text, own });
                if (text.includes(' ')) put(index.multi, stemSignature(text), own);
                else if (text.length >= 4) put(index.singles, answerWordKey(text), own);
                for (const word of text.split(' ')) if (word.length >= 4 && !isExactToken(word)) put(index.words, answerWordKey(word), own);
                for (const form of shortAnswerForms(name, item)) put(index.forms, form.single ? answerWordKey(form.text) : form.text, own);
            }
        }
        cache.set(items, index);
        return index;
    };
    // Rejstřík tématu předem (app.js při sestavení otázky): první psaná odpověď pak nečeká na jeho sestavení
    const prepareAnswerScope = (scope) => {
        if (scope && Array.isArray(scope.items)) scopeIndexOf(scope.items, typeof scope.aliases === 'function' ? scope.aliases : null);
    };
    // Pojistky kratšího tvaru a dalšího názvu z textu (scope = { item, items, aliases }: položka otázky na název, položky jejího
    // tématu a jejich další názvy). Neuzná se: 1. název jiné položky tématu, i s překlepem nebo v jiném pádě („guláš“ u Gulášové
    // polévky, když je v tématu Guláš; „Doppler“ u Dopplerova jevu, když je v tématu Christian Doppler), 2. slovo nebo kratší tvar
    // jiného názvu tématu („botnický“ u Botanického zálivu kvůli Botnickému zálivu, „desetiletá“ u Devítileté války), 3. přívlastek,
    // který mají i jiné názvy tématu („kuřecí“ u Kuřecí polévky i Kuřecí nugety, „tatarská“ u Tatarské omáčky i Tatarského
    // biftečku), 4. kratší tvar, který má i jiná položka. Další název z textu hlídá jen bod 1.
    const shortFormBlocked = (input, given, form, scope) => {
        if (!scope || !scope.item || !Array.isArray(scope.items)) return false;
        const own = normalizeAnswer(scope.item.n);
        const index = scopeIndexOf(scope.items, typeof scope.aliases === 'function' ? scope.aliases : null);
        const foreign = (names) => Boolean(names) && [...names].some(name => name !== own);
        const single = !given.includes(' ');
        if (foreign(index.names.get(given))) return true;
        if (single && given.length >= 4 && foreign(index.singles.get(answerWordKey(given)))) return true;
        if (!single && foreign(index.multi.get(stemSignature(given)))) return true;
        const compact = given.replace(/ /g, '');
        if ((index.byFirst.get(compact.charAt(0)) || []).some(entry => entry.own !== own && Math.abs(entry.text.length - given.length) <= 4 && matchesOne(given, entry.text))) return true;
        if (form.kind === 'alias') return false;
        if (single && given.length >= 4 && foreign(index.words.get(answerWordKey(given)))) return true;
        if (foreign(index.forms.get(single ? answerWordKey(given) : given))) return true;
        if (form.single && form.adjective) return foreign(index.words.get(answerWordKey(form.text)));
        return foreign(index.forms.get(form.single ? answerWordKey(form.text) : form.text));
    };
    // Běžné názvy místo úředního (docs/sovicka/117-bezne-nazvy.md): stejné obecné slovo jinak (dalekohled × teleskop), vynechaný
    // malý přívlastek uprostřed (Hubbleův vesmírný dalekohled → Hubbleův dalekohled) a ruční tabulka pro ostatní. Tvar, který by seděl
    // i na jinou položku tématu, hlídá shortFormBlocked a commonNameShared.
    const SAME_WORDS = [['dalekohled', 'teleskop'], ['jev', 'efekt'], ['nemoc', 'choroba'], ['letadlo', 'letoun'], ['vrtulnik', 'helikoptera'], ['automobil', 'auto']];
    const COMMON_NAMES = {
        'hubbleuv vesmirny dalekohled': ['Hubble', 'HST'],
        'vesmirny dalekohled jamese webba': ['Webbův dalekohled', 'Webbův vesmírný dalekohled', 'James Webb', 'JWST', 'Webb'],
        'extraliga ledniho hokeje': ['Hokejová extraliga', 'Česká hokejová extraliga', 'Tipsport extraliga', 'Extraliga hokeje']
    };
    const commonNameForms = (answer, item = null) => {
        if (item && item.ty && NAMED_TYPES.test(String(item.ty).toLocaleLowerCase('cs'))) return [];
        const original = stripBrackets(String(answer ?? '')).trim().split(/\s+/).filter(Boolean);
        const base = [normalizeAnswer(answer), ...(COMMON_NAMES[normalizeAnswer(answer)] || []).map(normalizeAnswer)];
        const middle = original.slice(1, -1);
        if (original.length >= 3 && /(?:ův|ova|ovo|in|ina|ino)$/u.test(original[0]) && /^\p{Lu}/u.test(original[0]) && /^\p{Ll}/u.test(original[original.length - 1])
            && middle.every(word => /^\p{Ll}+(?:ý|á|é|í)$/u.test(word))) base.push(normalizeAnswer(`${original[0]} ${original[original.length - 1]}`));
        const forms = new Set(base);
        for (const text of base) {
            const words = text.split(' ');
            if (words.length < 2) continue;
            words.forEach((word, i) => { for (const group of SAME_WORDS) if (group.includes(word)) group.forEach(other => forms.add([...words.slice(0, i), other, ...words.slice(i + 1)].join(' '))); });
        }
        forms.delete(normalizeAnswer(answer));
        return [...forms];
    };
    // Běžný název, který sedí i na jinou položku tématu (Newtonův zákon u více zákonů), se neuzná
    const commonShared = new WeakMap();
    const commonNameShared = (text, scope) => {
        if (!scope || !scope.item || !Array.isArray(scope.items)) return false;
        if (!commonShared.has(scope.items)) {
            const index = new Map();
            for (const other of scope.items) for (const form of [normalizeAnswer(other.n), ...commonNameForms(other.n, other)]) {
                const key = stemSignature(form);
                if (!index.has(key)) index.set(key, new Set());
                index.get(key).add(normalizeAnswer(other.n));
            }
            commonShared.set(scope.items, index);
        }
        const own = normalizeAnswer(scope.item.n);
        return [...(commonShared.get(scope.items).get(stemSignature(text)) || [])].some(name => name !== own);
    };
    // Další přijímané tvary otázky kromě accepted: další názvy z úvodu článku (question.textAliases, composeRound) a kratší tvary bez
    // obecného slova druhu ze všech názvů. Druh položky (item.ty) se bere jen u otázky na název.
    const looseAnswerForms = (question, scope = null) => {
        const item = question.type === 'name' && scope && scope.item ? scope.item : null;
        const accepted = question.accepted || [];
        const aliases = (Array.isArray(question.textAliases) ? question.textAliases : []).filter(alias => typeof alias === 'string' && alias.trim());
        const seen = new Set(accepted.map(normalizeAnswer));
        const forms = [];
        for (const alias of aliases) {
            const text = normalizeAnswer(alias);
            if (text && !seen.has(text)) { seen.add(text); forms.push({ text, raw: alias, single: !text.includes(' '), adjective: false, kind: 'alias' }); }
        }
        for (const answer of [...accepted, ...aliases]) {
            for (const form of shortAnswerForms(answer, item)) if (!seen.has(form.text)) { seen.add(form.text); forms.push({ ...form, raw: form.text }); }
        }
        if (question.type === 'name') for (const answer of [...accepted, ...aliases]) {
            for (const text of commonNameForms(answer, item)) if (!seen.has(text) && !commonNameShared(text, scope)) { seen.add(text); forms.push({ text, raw: text, single: !text.includes(' '), adjective: false, kind: 'alias' }); }
        }
        return forms;
    };
    // Skoro správně (Tajemná otázka): špatná psaná odpověď o kousek dál, než překlepy dovolí („Sfinga“, „Sphinx“ u Sfinx).
    // Bez mezer porovná s každým přijímaným názvem: nejvýš o 1 víc úprav než tolerance (aspoň 2), méně než polovina délky.
    const isNearMiss = (input, question) => {
        if (!question || question.match) return false;
        const given = normalizeAnswer(input).replace(/ /g, '');
        if (given.length < 4) return false;
        const accepted = question.accepted || [];
        return [...accepted, ...looseAnswerForms(question).map(form => form.text)].some(answer => {
            const expected = normalizeAnswer(answer).replace(/ /g, '');
            if (expected.length < 4 || expected === given) return false;
            const distance = levenshtein(given, expected);
            return distance <= Math.max(2, wordTolerance(expected) + 1) && distance * 2 < expected.length;
        });
    };
    // Část správného názvu (Tajemná otázka): „Hubbleův“ u Hubbleova vesmírného dalekohledu, „Einstein“ u Alberta Einsteina. Všechna
    // výrazná slova tipu jsou v názvu (i v jiném pádě nebo jako přivlastnění) a aspoň jedno není jen druh věci nebo obecný přívlastek.
    const partialRoot = (word) => answerWordKey(word).replace(/(?:ov|in)$/, '').replace(/[aeiou]$/, '');
    const isKindWord = (word) => HEAD_WORDS.has(word) || TAIL_WORDS.has(word) || COMMON_NAME_WORD.test(word) || PLAIN_ADJECTIVE.test(word) || SAME_WORDS.some(group => group.includes(word)) || word === 'vesmirny';
    const isPartialAnswer = (input, question) => {
        if (!question || question.match || question.type !== 'name') return false;
        const given = normalizeAnswer(input).split(' ').filter(word => word.length >= 3);
        if (!given.length || !given.some(word => word.length >= 4 && !isKindWord(word))) return false;
        return (question.accepted || []).some(answer => {
            const words = normalizeAnswer(answer).split(' ').filter(word => word.length >= 3);
            if (words.length < 2) return false;
            const types = typeWordsOf({ ty: question.kind });
            return given.every(word => types.has(word) || words.some(own => own === word || (partialRoot(own).length >= 4 && partialRoot(own) === partialRoot(word))
                || SAME_WORDS.some(group => group.includes(own) && group.includes(word))));
        });
    };
    // Odpověď podle druhu otázky: match = 'century' | 'symbol' | 'formula', jinak názvy s tolerancí překlepů a jiného pádu
    // a případně i přesné značky. Navíc další názvy z textu a kratší tvary bez obecného slova druhu (looseAnswerForms); scope =
    // { item, items } (položka otázky a položky tématu) zapne jejich pojistky proti jiné věci (shortFormBlocked)
    const checkAnswer = (input, question, scope = null) => {
        if (question.match === 'century') return isCenturyMatch(input, question.century);
        if (question.match === 'formula') return isFormulaMatch(input, question.accepted);
        if (question.match === 'symbol') return isSymbolMatch(input, question.accepted, question.caseSensitive);
        const accepted = question.accepted || [];
        if (isSymbolMatch(input, question.symbols || [], question.caseSensitive)) return true;
        const given = normalizeAnswer(input);
        if (!given) return false;
        const arabic = withArabicNumbers(input);
        if (accepted.some(answer => normalizeAnswer(answer) === given || withArabicNumbers(answer) === arabic)) return true;
        const guarded = question.type === 'name' ? scope : null;
        const forms = looseAnswerForms(question, scope);
        const allowed = (form) => !shortFormBlocked(input, given, form, guarded);
        if (forms.some(form => (form.text === given || withArabicNumbers(form.raw) === arabic) && allowed(form))) return true;
        if (rivalNames.has(given)) return false;
        if (isAnswerMatch(input, accepted) || stemsMatch(input, accepted)) return true;
        return forms.some(form => (form.kind === 'alias' ? isAnswerMatch(input, [form.raw]) || stemsMatch(input, [form.raw]) : matchesShortForm(input, given, form)) && allowed(form));
    };

    // Náhled fotky z Wikimedia Commons přímo z upload.wikimedia.org (bez přesměrování na plné rozlišení);
    // hash = první dva znaky MD5 názvu souboru, spočítané při sestavení sady míst
    // Wikimedia generuje náhledy jen ve standardních šířkách; jiná šířka (480, 320…) vrátí chybu 400 a obrázek se neukáže
    const THUMB_WIDTHS = [20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920];
    const thumbWidth = (width) => THUMB_WIDTHS.find(step => step >= width) || THUMB_WIDTHS[THUMB_WIDTHS.length - 1];
    const commonsPhotoUrl = (fileName, hash, width = 960) => {
        width = thumbWidth(Number(width) || 960);
        const name = encodeURIComponent(fileName.replace(/ /g, '_'));
        // Náhled kresby SVG (mapy rozšíření) je obrázek PNG
        const thumb = /\.svg$/i.test(fileName) ? `${name}.png` : name;
        return `https://upload.wikimedia.org/wikipedia/commons/thumb/${hash[0]}/${hash}/${name}/${width}px-${thumb}`;
    };
    // Původní soubor – když je obrázek menší než požadovaný náhled, Commons ho nezvětší a náhled nevrátí
    const commonsFileUrl = (fileName, hash) => `https://upload.wikimedia.org/wikipedia/commons/${hash[0]}/${hash}/${encodeURIComponent(fileName.replace(/ /g, '_'))}`;

    // --- Ochrana před prozrazením odpovědi ---
    // Zakrytí názvu (censorName) zná skloňování a odvozená přídavná jména, ne však všechno: skloněné krátké příjmení (Poea),
    // přepisy jmen (Beneš = Beneș = Benesch), rodná jména a další tvary jména přímo v textu. Proto text po zakrytí projde ještě
    // jednou jedinou společnou funkcí (maskLeaks): každé slovo, které se tvarem podobá některému slovu odpovědi (po odstranění
    // diakritiky a sjednocení přepisů), se zakryje. Používají ji všechna témata a všechny druhy otázek – popis, další věty
    // úvodu i fakta v nápovědách – a to s odpovědí otázky, ne jen s názvem položky (u „Kdo to napsal?“ se zakrývá autor).

    const FOLD_LETTERS = { æ: 'ae', œ: 'oe', ø: 'o', ß: 'ss', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i', ħ: 'h' };
    // Slovo bez diakritiky a velikosti písmen, s přepisy hlásek, které se v jménech střídají: Beneš = Beneș = Benes = Benesch,
    // Čajkovskij = Tchaikovsky, Dvořák = Dvorak, Schönberg = Schoenberg, Wagner = Vagner
    const foldPlain = (word) => word.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[æœøßłđðþıħ]/g, letter => FOLD_LETTERS[letter]);
    const phonetic = (folded) => folded
        .replace(/tsch|tch|cz|cs/g, 'c').replace(/sch|sh|sz/g, 's').replace(/zh/g, 'z').replace(/ph/g, 'f').replace(/ck/g, 'k')
        .replace(/w/g, 'v').replace(/[yj]/g, 'i').replace(/(.)\1+/g, '$1');
    const foldKeys = (word) => {
        const plain = foldPlain(word);
        const keys = new Set([phonetic(plain)]);
        // Německý přepis přehlásky po souhlásce: Mueller = Müller (ale Poe zůstane Poe)
        const collapsed = plain.replace(/(?<=[^aeiouy])(oe|ue|ae)/g, match => match[0]);
        if (collapsed !== plain && collapsed.length >= 4) keys.add(phonetic(collapsed));
        return [...keys];
    };
    // Krátké jméno (Poe, Li, Pú) se skloňuje i tvoří přivlastňovací tvary: Poea, Poeovi, Poeova, Poeovský
    const SHORT_NAME_TAIL = /^(?:[aeiouy]|em|ou|um|uv|ovi|ove|ova|ovy|ovu|ovo|ovym|ovou|ovych|ovsky|ovska|ovske)?$/;
    const commonPrefixLength = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };
    // Souvisí slovo textu (a) se slovem odpovědi (t)? Obojí už je ve složené podobě foldKeys.
    // capital = slovo textu je velkým písmenem, proper = slovo odpovědi je vlastní jméno (velké písmeno): obecná slova odpovědi
    // (architektura, domácí) se hledají jen v téže podobě, ne podle kmene – jinak by se zakryla příbuzná slova (architekti)
    const keysRelated = (a, t, capital, proper) => {
        if (a === t) return true;
        if (!proper) return false;
        // Tři písmena a méně: jen jako jméno velkým písmenem a s běžnou koncovkou, ať se nezakryjí běžná slova
        if (t.length <= 3) return capital && a.length > t.length && a.startsWith(t) && SHORT_NAME_TAIL.test(a.slice(t.length));
        if (a.length < 3) return false;
        const shorter = Math.min(a.length, t.length);
        // Společný kmen (skloňování, přivlastňování, odvozená slova): Kafka – Kafkovi, Beneš – Benešova; slovo textu nejvýš o tři
        // písmena kratší než slovo odpovědi (Antimonit – antimon), jinak by jméno zakrylo i své základní slovo (Pepřovník – pepř)
        const common = commonPrefixLength(a, t);
        if (common >= 4 && common >= shorter * 0.7 && t.length - a.length <= 3) return true;
        // Jiný zápis nebo překlep: o jedno písmeno u pěti a víc, o dvě u osmi a víc
        const limit = shorter >= 8 ? 2 : shorter >= 5 ? 1 : 0;
        return limit > 0 && levenshtein(a, t) <= limit;
    };
    // Zkrácený tvar slova odpovědi (od SHORT_FORM_FROM): „tetrachlór“ u Tetrachlormethanu (technická hantýrka). keysRelated bere jen
    // slovo nejvýš o tři písmena kratší než slovo odpovědi, takže zkrácený název zůstal vidět („v technické hantýrce někdy označovaný
    // tetrachlór“) a odpověď prozradil. Slovo textu (a) je začátek slova odpovědi (t) aspoň SHORT_FORM_MIN písmen dlouhý a aspoň
    // SHORT_FORM_SHARE slova odpovědi, za ním nejvýš pádová koncovka (SHORT_FORM_TAIL: tetrachlóru, tetrachlórem); jen u slova odpovědi
    // velkým písmenem (proper, jako keysRelated). Kratší společný začátek bývá samostatné základní slovo, ze kterého je název odvozený
    // (kontinent u Kontinentálního podnebí, transport, funkcionář, polymery u Polymerizace, elektronem u Elektronegativity, chlor
    // a methan u jiných látek), a to zůstává čitelné jako dřív (Pepřovník – pepř). Slovo, které za společným začátkem pokračuje jinak
    // (tetrachlorethylen je jiná látka), se nezakryje. Meze ukázal audit scripts/audit-koren.mjs (slovník všech textů a názvů).
    // Otázky dne před SHORT_FORM_FROM (composeRound legacyShort) a výběr možností postaru (withLegacyMasking) jako dřív.
    const SHORT_FORM_FROM = '2026-12-23';
    const SHORT_FORM_MIN = 10;
    const SHORT_FORM_SHARE = 0.6;
    const SHORT_FORM_TAIL = 3;
    let legacyShortForms = false;
    const withLegacyShortForms = (legacy, run) => {
        if (!legacy || legacyShortForms) return run();
        legacyShortForms = true;
        try { return run(); } finally { legacyShortForms = false; }
    };
    const isShortForm = (a, t) => {
        if (legacyShortForms || legacyMasking || a.length >= t.length) return false;
        const common = commonPrefixLength(a, t);
        return common >= SHORT_FORM_MIN && common >= t.length * SHORT_FORM_SHARE && a.length - common <= SHORT_FORM_TAIL;
    };

    // Slova odpovědi, podle kterých se hledá (jen taková, která jméno opravdu prozradí): bez předložek, členů, římských číslic
    // a obecných slov názvu (park, řeka, bitva – isGeneric), ta ve větě zůstávají
    const answerTokens = (names, isGeneric = () => false) => {
        const tokens = new Map();
        for (const name of names) {
            const words = stripBrackets(String(name || '')).split(/[^\p{L}\p{M}]+/u).filter(Boolean);
            const specific = words.filter(word => !isGeneric(word));
            for (const word of (specific.length ? specific : words)) {
                if (CENSOR_SKIP_WORDS.has(word.toLowerCase()) || isRomanNumeral(word)) continue;
                // Malé slovo ve víceslovném názvu (hudební romantismus, Jahodník obecný) je jen přívlastek: zakrývá ho případně až zakrytí názvu,
                // tady by zbytečně rušilo běžný text; jednoslovný název malým písmenem (romantismus, secesní) se hledá celý
                if (words.length > 1 && !/^\p{Lu}/u.test(word)) continue;
                const keys = foldKeys(word);
                if (keys[0].length < 3) continue;
                if (!tokens.has(keys[0])) tokens.set(keys[0], { keys, proper: /^\p{Lu}/u.test(word) });
            }
        }
        return [...tokens.values()];
    };
    const wordKeySet = (texts) => new Set(texts.flatMap(text => (String(text || '').match(/[\p{L}\p{M}]+/gu) || []).map(word => foldKeys(word)[0])));
    const LETTER_RUN = /[\p{L}\p{M}]+/gu;
    // short = i zkrácený tvar slova odpovědi (isShortForm; jen hledání a zakrytí prozrazujících slov: findLeaks, maskLeaks)
    const relatesToAnswer = (word, tokens, keepKeys, short = false) => {
        if (word.length < 3 || keepKeys.has(foldKeys(word)[0])) return false;
        const keys = foldKeys(word);
        const capital = /^\p{Lu}/u.test(word);
        return tokens.some(token => token.keys.some(t => keys.some(a => keysRelated(a, t, capital, token.proper) || (short && token.proper && isShortForm(a, t)))));
    };
    // Slova textu, která prozrazují odpověď (pro testy a statistiky): [{ word, index }]
    const findLeaks = (text, names, { isGeneric = () => false, keep = [] } = {}) => {
        const tokens = answerTokens(names, isGeneric);
        const keepKeys = wordKeySet(keep);
        const found = [];
        for (const match of String(text || '').matchAll(LETTER_RUN)) if (relatesToAnswer(match[0], tokens, keepKeys, true)) found.push({ word: match[0], index: match.index });
        return found;
    };
    // Jiné tvary jména přímo v textu: „rodným jménem Karl Böhnich“, „německy Brünn“, „též Beneș“ – za značkou následuje jméno
    const VARIANT_WORDS = ['rodným jménem', 'vlastním jménem', 'původním jménem', 'občanským jménem', 'uměleckým jménem', 'rozen\\p{L}*', 'též',
        'anglicky', 'německy', 'latinsky', 'řecky', 'rusky', 'polsky', 'italsky', 'španělsky', 'francouzsky', 'rumunsky', 'maďarsky', 'slovensky', 'hebrejsky',
        'arabsky', 'čínsky', 'japonsky', 'korejsky', 'turecky', 'nizozemsky', 'švédsky', 'norsky', 'dánsky', 'finsky', 'portugalsky', 'ukrajinsky', 'persky',
        'hindsky', 'bulharsky', 'srbsky', 'chorvatsky', 'slovinsky'];
    // Značka může být i na začátku věty (Též, Německy), ale jméno za ní musí být velkým písmenem – proto bez příznaku i
    const VARIANT_MARKERS = `(?:${VARIANT_WORDS.map(word => `[${word[0].toUpperCase()}${word[0]}]${word.slice(1)}`).join('|')})`;
    const NAME_WORD = '(?:\\[\\*\\*\\*\\]|\\p{Lu}\\.|\\p{Lu}[\\p{L}\'’\\-]+)';
    const NAME_RUN = `${NAME_WORD}(?:[ \\u00a0]+${NAME_WORD})*`;
    const VARIANT_PATTERN = new RegExp(`(?<![\\p{L}])(${VARIANT_MARKERS})(\\s*:?\\s+)(${NAME_RUN})`, 'gu');
    // Přivlastňovací a přídavná jména velkým písmenem (Nobelovu cenu, Americký) nejsou součást jména
    // Tituly a druhy děl na začátku věty (Prezident [***], Kniha [***]) nejsou součást jména
    const NOT_NAME_START = /^(?:Prezident|Král|Královna|Císař|Papež|Sir|Lord|Lady|Doktor|Dr|Profesor|Pan|Paní|Hrabě|Kníže|Car|Generál|Kapitán|Kniha|Román|Film|Báseň|Bitva|Skladatel|Spisovatel|Malíř|Herec|Režisér|Chemik|Fyzik|Architekt|Zpěvák|Sv|St|Svatý|Svatá|Saint|Sankt|Santa|San|Rod|Rodina|Skupina|Kapela)$/u;
    // Sloveso na začátku věty („Je katedrálou [***]…“) jménem není (od MASK_RULES_FROM)
    const SENTENCE_VERB = /^(?:Je|Jsou|Byl|Byla|Bylo|Byli|Byly|Bude|Budou|Má|Mají|Měl|Měla|Mělo)$/u;
    const ADJECTIVE_LIKE = /(?:ov[áaéeuúyoůí]|ův|[sc]k[ýáéíou]|ní|ný|ná|né)$/u;
    // Je odpověď jméno osoby (dvě až čtyři slova velkým písmenem, případně s předložkou: Edgar Allan Poe, Leonardo da Vinci)?
    const isPersonName = (name) => {
        const words = stripBrackets(String(name || '')).trim().split(/\s+/);
        return words.length >= 2 && words.length <= 4 && !/\d/.test(name)
            && words.every(word => /^\p{Lu}/u.test(word) || NAME_PARTICLES_LOWER.has(word.toLowerCase()));
    };
    const NAME_PARTICLES_LOWER = new Set(['z', 'ze', 'de', 'da', 'di', 'del', 'della', 'van', 'von', 'der', 'den', 'ten', 'ter', 'la', 'le', 'al', 'el', 'bin', 'ibn', 'ben', 'af', 'zu', 'dos', 'du', 'y']);

    // Zakrytí všeho, co se podobá odpovědi: slova textu podobná slovu odpovědi, jiné tvary jména za značkou (rodné jméno, přepis
    // v cizím jazyce) a – u osob – sousední jména velkým písmenem (Karl [***] Böhnich). keep = slova, která hráč vidí v zadání
    // (název díla u „Kdo to napsal?“) a zakrýt se nemají.
    const maskLeaks = (text, names, { isGeneric = () => false, keep = [], runs = null } = {}) => {
        if (!text) return text;
        const tokens = answerTokens(names, isGeneric);
        if (!tokens.length) return text;
        const keepKeys = wordKeySet(keep);
        let result = text.replace(LETTER_RUN, word => relatesToAnswer(word, tokens, keepKeys, true) ? '[***]' : word);
        // Jiný tvar jména za značkou jen tehdy, když věta jméno odpovědi už zakryla (Poe, rodným jménem Edgar Poe): značka u jiné věci
        // (francouzsky Cathédrale u slohu, který je odpovědí) žádnou odpověď neprozrazuje
        result = result.replace(VARIANT_PATTERN, (match, marker, gap, run, offset, whole) => {
            const sentence = whole.slice(0, offset).split(/[.!?]\s/).pop();
            return !sentence.includes('[***]') ? match : `${marker}${gap}${run.replace(LETTER_RUN, word => word.length >= 2 && !isRomanNumeral(word) && !keepKeys.has(foldKeys(word)[0]) ? '[***]' : word)}`;
        });
        // Věta, která začíná jménem osoby, je o předmětu otázky: jména velkým písmenem v řadě, ve které je zakrytá část, patří
        // k odpovědi (Karl [***] Böhnich se narodil…). Jména uprostřed věty (název série vedle autora) a tituly se nezakrývají.
        const person = runs === null ? names.some(isPersonName) : runs;
        if (person && result.includes('[***]')) {
            // Zakrytá část mezi dvěma jmény velkým písmenem (Karl [***] Böhnich) je prostřední část jména
            const looksLikeName = (word) => !isRomanNumeral(word) && !ADJECTIVE_LIKE.test(word) && !NOT_NAME_START.test(word) && !keepKeys.has(foldKeys(word)[0]);
            result = result.replace(/(?<![\p{L}\p{N}])(\p{Lu}[\p{L}'’\-]+)([ \u00a0]+\[\*\*\*\][ \u00a0]+)(\p{Lu}[\p{L}'’\-]+)(?![\p{L}\p{N}])/gu,
                (match, before, middle, after) => looksLikeName(before) && looksLikeName(after) ? `[***]${middle}[***]` : match);
            result = result.replace(/(^|[.!?]\s+)((?:(?:\[\*\*\*\]|\p{Lu}[\p{L}'’.\-]*|de|da|di|del|della|van|von|der|le|la|bin|ibn)(?:[  ]+|(?=,)))+)/gu, (match, start, head) => {
                if (!head.includes('[***]')) return match;
                return start + head.replace(LETTER_RUN, word => /^\p{Lu}/u.test(word) && word.length >= 2 && !isRomanNumeral(word) && !ADJECTIVE_LIKE.test(word) && !NOT_NAME_START.test(word)
                    && !(!legacyMasking && SENTENCE_VERB.test(word)) && !keepKeys.has(foldKeys(word)[0]) ? '[***]' : word);
            });
        }
        return mergeCensored(result);
    };

    // --- Společné zakrývání popisu: jedna cesta pro všechna témata a druhy otázek ---

    // Obecná slova názvu (poloostrov, národní park, řeka, bitva) v popisu zůstanou – nic neprozradí a bez nich by věta
    // nedávala smysl („Malajský poloostrov je [***] v jihovýchodní Asii“)
    const GENERIC_NAME_WORDS = new Set(['národní', 'park', 'přírodní', 'rezervace', 'chráněná', 'krajinná', 'oblast', 'poloostrov', 'ostrov', 'ostrovy',
        'souostroví', 'moře', 'záliv', 'zátoka', 'jezero', 'řeka', 'hora', 'pohoří', 'vodopád', 'vodopády', 'poušť', 'nížina', 'průliv', 'kanál', 'údolí',
        'katedrála', 'chrám', 'kostel', 'bazilika', 'hrad', 'zámek', 'palác', 'most', 'věž', 'muzeum', 'náměstí', 'klášter', 'mešita', 'synagoga',
        'bitva', 'válka', 'obléhání', 'revoluce', 'povstání', 'říše', 'království', 'císařství', 'republika', 'jednotka', 'energie', 'síla', 'kyselina', 'kyseliny',
        'socha', 'pomník', 'busta', 'obraz', 'portrét', 'album', 'opera', 'symfonie', 'koncert', 'píseň', 'film', 'román', 'povídka', 'báseň',
        // Druhy staveb a míst, které mají i jiné možnosti („fotbalový stadion“, „gotická věž“): obecně použité nic neprozradí
        'stadion', 'aréna', 'arena', 'stadium', 'hala', 'sportoviště', 'okruh', 'věže', 'rozhledna', 'radnice', 'divadlo', 'brána', 'pyramida', 'pevnost', 'kaple',
        'rotunda', 'dóm', 'maják', 'mauzoleum', 'přehrada', 'nádrž', 'sopka', 'jeskyně', 'ledovec', 'kaňon', 'zahrada', 'letiště', 'nádraží', 'knihovna', 'galerie',
        'univerzita', 'opatství', 'zřícenina', 'tvrz', 'mrakodrap', 'tunel', 'chrámy', 'obelisk', 'akvadukt', 'amfiteátr', 'podobizna', 'autoportrét']);
    // Běžná slova, která se v názvech tématu opakují (teplota v Curieova, Néelova, Debyeova teplota; sodný v názvech solí):
    // sama o sobě odpověď neprozradí a zakrytá by z věty udělala nesmysl („[***], při které se materiály stávají…“)
    const genericWordsOf = (ctx) => {
        if (!ctx.genericWords) {
            const counts = new Map();
            for (const other of ctx.items) {
                for (const word of new Set(other.n.split(/\s+/).slice(1).filter(word => /^\p{Ll}{4,}$/u.test(word)).map(word => word.toLocaleLowerCase('cs')))) counts.set(word, (counts.get(word) || 0) + 1);
            }
            ctx.genericWords = new Set([...counts].filter(([, count]) => count >= 4).map(([word]) => word));
        }
        return ctx.genericWords;
    };
    const isGenericWord = (word, extra) => GENERIC_NAME_WORDS.has(word.toLocaleLowerCase('cs')) || Boolean(extra && extra.has(word.toLocaleLowerCase('cs')));
    const specificWords = (names, extra = null) => names.filter(Boolean).map(name => {
        const words = name.split(/\s+/);
        const kept = words.filter(word => !isGenericWord(word, extra));
        return kept.length ? kept.join(' ') : name;
    }).join(', ');
    // Slovo oboru (chemie, chemický, chemik, biologický, fyzikální, historický, sportovní…): v otázce tématu, kde jsou všechny možnosti
    // z téhož oboru, nic neprozradí. Ve víceslovném názvu (Chemická syntéza) se proto samo nezakrývá – jen jako součást celého názvu –
    // a nezakrývají se ani slova od něj odvozená (chemie, chemii, chemik u Chemické syntézy). Kořen a nejvýš šest dalších písmen
    // (chemiluminiscence slovem oboru není). Pravidla od MASK_RULES_FROM.
    const FIELD_ROOTS = ['chemi', 'biolog', 'fyzik', 'geolog', 'histor', 'mytolog', 'literar', 'literatur', 'hudeb', 'sport', 'film', 'architekt',
        'umelec', 'zemepis', 'geograf', 'matemat', 'astronom', 'botani', 'zoolog'];
    const isFieldWord = (word) => {
        if (legacyMasking) return false;
        const folded = foldPlain(String(word || ''));
        return FIELD_ROOTS.some(root => folded.startsWith(root) && folded.length - root.length <= 6);
    };
    // Celý víceslovný název ve všech tvarech slov (chemická syntéza, chemické syntézy, chemickou syntézou) jedním blokem
    const phrasePatterns = new Map();
    const phrasePatternFor = (name) => {
        if (phrasePatterns.has(name)) return phrasePatterns.get(name);
        const words = stripBrackets(String(name || '')).trim().split(/\s+/).filter(Boolean);
        const part = (word) => {
            const stems = word.length >= 3 ? getWordStems(word).filter(stem => stem.length >= 3) : [];
            return `(?:${[...stems.map(stem => `${escapeRegExp(stem)}\\p{L}*`), escapeRegExp(word)].join('|')})`;
        };
        const pattern = words.length >= 2 ? new RegExp(NOT_LETTER_BEFORE + words.map(part).join('[\\s\\u00a0\\-–]+') + NOT_LETTER_AFTER, 'giu') : null;
        if (phrasePatterns.size >= CENSOR_CACHE_SIZE) phrasePatterns.clear();
        phrasePatterns.set(name, pattern);
        return pattern;
    };
    const censorPhrases = (text, names) => names.reduce((result, name) => { const pattern = phrasePatternFor(name); return pattern ? result.replace(pattern, '[***]') : result; }, String(text ?? ''));
    // Zakrytí názvu položky: celý název ve všech tvarech a z jednotlivých slov jen ta, která něco prozradí (ne obecná slova názvu
    // ani slova oboru). Název jen z obecných slov a slov oboru (Chemická syntéza) se zakryje jen celý – „chemická reakce“ i „obor
    // chemie“ zůstanou čitelné; výrazné slovo (syntéza mezi jinými reakcemi) zakryje až sealAnswerWords podle možností otázky.
    // Jednoslovný název (Oxidace) celý vždy. Před MASK_RULES_FROM jako dřív (specificWords: bez výrazných slov celý název po slovech).
    const censorItemName = (text, names, extra = null) => {
        const list = names.filter(Boolean);
        if (legacyMasking) return censorName(text, specificWords(list, extra));
        const words = list.map(name => {
            const parts = name.split(/\s+/).filter(Boolean);
            return parts.length < 2 ? name : parts.filter(word => !isGenericWord(word, extra) && !isFieldWord(word)).join(' ');
        }).filter(Boolean);
        return censorName(censorPhrases(text, list), words.join(', '));
    };
    // Víceslovný název jen z obecných slov a slov oboru: v textu se hledá jen celý (censorItemName), ne po slovech
    const onlyGenericWords = (name, extra = null) => {
        const parts = stripBrackets(String(name || '')).split(/\s+/).filter(word => /\p{L}/u.test(word));
        return !legacyMasking && parts.length >= 2 && parts.every(word => isGenericWord(word, extra) || isFieldWord(word) || CENSOR_SKIP_WORDS.has(word.toLowerCase()) || JOINING_WORDS.includes(word.toLowerCase()));
    };
    // Obecné slovo názvu hned vedle zakryté části zmizí s ní („[***] park“ u Jurského parku, „Národní park [***]“) –
    // samostatně („je národní park v…“) zůstane
    const absorbGenericWords = (text, names, mark = '[***]', extra = null) => {
        const generic = [...new Set(names.filter(Boolean).flatMap(name => name.split(/\s+/))
            .filter(word => isGenericWord(word, extra)))];
        if (!generic.length || !text.includes(mark)) return text;
        const stems = generic.map(word => escapeRegExp(word.slice(0, Math.max(3, word.length - 2)))).join('|');
        const markPattern = escapeRegExp(mark);
        const after = new RegExp(`${markPattern}(?:\\s+(?:${stems})\\p{L}*(?![\\p{L}]))+`, 'giu');
        const before = new RegExp(`(?<![\\p{L}])(?:(?:${stems})\\p{L}*\\s+)+${markPattern}`, 'giu');
        return text.replace(after, mark).replace(before, mark);
    };
    // Přezdívka nebo rodné jméno, které začíná stejně jako jméno (Bert a Berthold u Bertolta Brechta); obecné slovo názvu
    // (Stadion u Městského stadionu) přezdívkou není, ani když stojí na začátku věty velkým písmenem
    const hideNicknames = (text, item, extra = null) => {
        const roots = [item.n, displayName(item.t || '')].join(' ').split(/[\s\-–,.]+/).filter(word => word.length >= 5 && !isGenericWord(word, extra)
            && !(isFieldWord(word) && /\s/.test(String(item.n || '').trim())))
            .map(word => normalizeAnswer(word).slice(0, 4));
        return mergeCensored(text.replace(/(?<![\p{L}\p{N}])\p{Lu}\p{L}{3,}/gu, word => roots.includes(normalizeAnswer(word).slice(0, 4)) ? '[***]' : word));
    };
    // Jména ostatních nabízených možností v popisu (s Iljou Muromcem a Aljošou Popovičem) by je hned vyřadila
    const CHOICE_MARK = '';
    // Zakrývají se jen slova, která možnost odliší: slovo společné víc možnostem (cyklistika u Dráhové a Silniční cyklistiky,
    // olympijské u her) ani slovo, které hráč vidí v otázce či štítku (sonda u „Co je to za sondu nebo přístroj?“), nic nevyřadí
    // a zakryté by z popisu udělalo nesmysl („Disciplína sportovní [***]“, „Vesmírná [***] NASA“)
    const choiceStem = (word) => { const plain = normalizeAnswer(word); return plain.slice(0, Math.max(3, Math.min(5, plain.length - 1))); };
    // loose (od SCANT_TEXT_FROM, jen když by úvod jinak byl nečitelný: buildQuestionTexts looseChoices): u víceslovné možnosti, jejíž
    // jediné odlišující slovo je úvodní přívlastek (Elektrický vodič), se nezakrývá přívlastek sám („elektrický proud“ možnost nevyřadí
    // ani odpověď neprozradí), jen celé spojení (elektrických vodičů)
    const LEADING_ADJECTIVE = /^\p{L}+(?:ý|á|é|í)$/u;
    const choicePhrase = (words) => new RegExp(`(?<![\\p{L}\\p{N}])${words.map(word => `${escapeRegExp(word.slice(0, Math.max(3, word.length - 2)))}\\p{L}*`).join('\\s+')}(?![\\p{L}\\p{N}])`, 'giu');
    const hideOtherChoices = (text, question, ctx, visible = '', { loose = false } = {}) => {
        if (!text || question.match) return text;
        if (!ctx.itemNames) ctx.itemNames = new Set(ctx.items.map(other => normalizeAnswer(other.n)));
        const wordsOf = (label) => stripBrackets(String(label || '')).split(/[\s,\-–]+/).filter(word => /[\p{L}\p{N}]/u.test(word));
        const counts = new Map();
        for (const choice of question.choices) for (const stem of new Set(wordsOf(choice.label).map(choiceStem))) counts.set(stem, (counts.get(stem) || 0) + 1);
        const shown = new Set(wordsOf(`${question.title || ''} ${visible}`).map(choiceStem));
        const distinct = (word) => /^\d+$/.test(word) || !(counts.get(choiceStem(word)) > 1 || shown.has(choiceStem(word)));
        const phrases = [];
        const labels = question.choices.filter(choice => !choice.correct && ctx.itemNames.has(normalizeAnswer(choice.label))).map(choice => {
            const words = wordsOf(choice.label);
            // Víceslovná možnost: jen odlišující slova a z nich ne přívlastky malým písmenem (fotbalová, pohybové, česká – možnost
            // nevyřadí); jednoslovná (Kyslík, Vlk) celá
            if (words.length < 2) return choice.label;
            const kept = words.filter((word, index) => distinct(word) && (index === 0 || !/^\p{Ll}/u.test(word)) && /\p{L}{2,}|\d{3,}/u.test(word));
            if (loose && kept.length === 1 && kept[0] === words[0] && LEADING_ADJECTIVE.test(words[0]) && words.slice(1).every(word => /^\p{Ll}/u.test(word))) {
                phrases.push(words);
                return '';
            }
            return kept.join(' ');
        }).filter(Boolean);
        const extra = genericWordsOf(ctx);
        const phrased = phrases.reduce((result, words) => result.replace(choicePhrase(words), '[***]'), text);
        if (!labels.length) return phrased === text ? text : mergeCensored(phrased).replaceAll('[***]', CHOICE_MARK);
        return absorbGenericWords(censorName(phrased, specificWords(labels, extra)), labels, '[***]', extra).replaceAll('[***]', CHOICE_MARK);
    };
    // Popis bez odpovědi: téma může zakrývat po svém (u otázky na stát stát), jinak se zakryje název položky
    // extraGeneric = obecná slova navíc (druh položky společný všem možnostem, sharedTypeWords); bez něj obecná slova tématu
    const censorForItem = (type, text, item, ctx, extraGeneric = null) => {
        if (!text) return '';
        const custom = ctx.topic.censor ? ctx.topic.censor(type, text, item, ctx) : null;
        if (custom !== null && custom !== undefined) return custom;
        const aliases = ctx.topic.nameAliases ? ctx.topic.nameAliases(item, ctx) : [];
        const names = [item.n, displayName(item.t), ...aliases];
        const extra = extraGeneric || genericWordsOf(ctx);
        return hideNicknames(mergeCensored(absorbGenericWords(censorItemName(text, names, extra), names, '[***]', extra)), item, extra);
    };
    // Co je odpověď na otázku: u otázky na název název položky, jeho titulek a další názvy (vědecký název druhu je schválně
    // poslední nápovědou), u ostatních druhů všechny přijímané odpovědi (autor, režisér, stát…); století, značky a vzorce
    // se nekontrolují (krátká značka by „našla“ kdeco)
    const answerNamesOf = (question, item, aliases = []) => {
        if (question.match) return [];
        if (question.type === 'name') return [item.n, displayName(item.t || ''), ...aliases.filter(alias => alias !== (item.f || {}).lat)].filter(Boolean);
        return [...(question.accepted || []), question.answerLabel].filter(Boolean);
    };
    const answerNamesFor = (question, item, ctx) => answerNamesOf(question, item, ctx.topic.nameAliases ? ctx.topic.nameAliases(item, ctx) : []);
    // --- Tvar odpovědi: slovo těsně u zakrytého místa, které z možností vybírá ---
    // Po zakrytí nesmí v textu zůstat slovo, podle kterého by šlo správnou možnost vybrat nebo možnosti zúžit: spojka „a“ vedle
    // [***] u Lišky a psa (jiná možnost tvar „X a Y“ nemá), číslo „5“ v „[***] 5“ mezi pražskými obvody, „[***] horniny“ mezi
    // dvěma horninami a dvěma vyvřelinami. Takové je každé slovo správné možnosti, které nemají všechny nesprávné. Zakryté
    // místo ho pohltí – blok zakryje celý výskyt jména. Slovo společné všem možnostem (Praha u čtyř obvodů) nic neprozradí.
    // Slova možnosti podle kmene (hornina × horniny, Praha × Prahy), čísla celá
    const choiceTokens = (label) => normalizeAnswer(label).split(' ').filter(Boolean).map(token => /^\d+$/.test(token) ? token : choiceStem(token));
    // Obecné slovo malým písmenem, které má většina možností (stadion u tří stadionů a PGE Areny), tvar odpovědi neprozradí:
    // „fotbalový stadion“ zůstane čitelný. Slovo jen dvou možností ze čtyř (hornina u dvou hornin a dvou vyvřelin) vybírá dál.
    const distinctiveTokens = (question) => {
        const choices = (question && question.choices) || [];
        const correct = choices.filter(choice => choice.correct);
        if (correct.length !== 1 || choices.length < 2) return new Set();
        const wrong = choices.filter(choice => !choice.correct).map(choice => new Set(choiceTokens(choice.label)));
        const lower = new Set(stripBrackets(String(correct[0].label || '')).split(/[\s\-–,]+/)
            .filter(word => /^\p{Ll}{3,}/u.test(word) || GENERIC_NAME_WORDS.has(word.toLocaleLowerCase('cs'))).flatMap(choiceTokens));
        const shared = (token) => wrong.filter(tokens => tokens.has(token)).length;
        return new Set(choiceTokens(correct[0].label).filter(token => shared(token) < wrong.length && !(lower.has(token) && shared(token) * 2 >= wrong.length)));
    };
    const MARK = '[***]';
    const NEIGHBOUR_GAP = "[\\s\\-–—:,&'’+/]*";
    const LEFT_NEIGHBOUR = new RegExp(`(?<![\\p{L}\\p{N}])([\\p{L}\\p{N}]+)${NEIGHBOUR_GAP}$`, 'u');
    const RIGHT_NEIGHBOUR = new RegExp(`^${NEIGHBOUR_GAP}([\\p{L}\\p{N}]+)(?![\\p{L}\\p{N}])`, 'u');
    // Slova vedle zakrytých míst, která prozradí tvar odpovědi: [{ word, start, end }] (end = konec zakrytého místa vpravo,
    // start = začátek zakrytého místa vlevo; úsek start–end se zakryje)
    const structureLeaks = (text, question) => {
        const distinct = distinctiveTokens(question);
        const value = String(text || '');
        if (!distinct.size || !value.includes(MARK)) return [];
        const leaks = [];
        for (let index = value.indexOf(MARK); index >= 0; index = value.indexOf(MARK, index + MARK.length)) {
            const left = LEFT_NEIGHBOUR.exec(value.slice(0, index));
            if (left && distinct.has(choiceTokens(left[1])[0])) leaks.push({ word: left[1], start: index - left[0].length, end: index + MARK.length });
            const right = RIGHT_NEIGHBOUR.exec(value.slice(index + MARK.length));
            if (right && distinct.has(choiceTokens(right[1])[0])) leaks.push({ word: right[1], start: index, end: index + MARK.length + right[0].length });
        }
        return leaks;
    };
    const sealStructure = (text, question) => {
        let result = String(text || '');
        for (let round = 0; round < 20; round++) {
            const [leak] = structureLeaks(result, question);
            if (!leak) break;
            result = mergeCensored(`${result.slice(0, leak.start)}${MARK}${result.slice(leak.end)}`);
        }
        return result;
    };

    // Text pro hráče bez odpovědi: zakrytí názvu (téma nebo jádro), potom kontrola všech tvarů jména (maskLeaks)
    // a nakonec tvaru odpovědi (sealStructure)
    // Co hráč vidí v zadání (název u otázky na autora, desetiletí, stát…), se v textu nikdy nezakrývá: nic neprozradí
    // a „[***] hodin“ u seriálu 24 hodin by jen mátlo. Název se před zakrýváním schová za značku, kterou žádné
    // pravidlo zakrytí nezasáhne (znak bez písmen a číslic), a po zakrytí se vrátí.
    const SHOWN_NAME_MARK = '\uE000';
    const protectShownName = (text, name) => {
        const shown = String(name || '').trim();
        if (shown.length < 2) return { text, restore: value => value };
        const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(shown)}(?![\\p{L}\\p{N}])`, 'giu');
        const found = [];
        const marked = String(text).replace(pattern, (match) => { found.push(match); return SHOWN_NAME_MARK; });
        if (!found.length) return { text, restore: value => value };
        return { text: marked, restore: value => { let index = 0; return value.replace(new RegExp(SHOWN_NAME_MARK, 'g'), () => found[index++] || ''); } };
    };
    // Jiný název hledané věci hned za zakrytou odpovědí („[***] nebo iont je…“, „[***], též Wilsonova komora, …“, „[***] (zvaný X)“)
    // ji prozradí stejně jako odpověď sama: patří do stejného bloku. „Nebo“ jen před slovesem nebo čárkou (výčet „[***] nebo
    // kladně nabité“ uprostřed věty zůstane), jiné názvy uvedené slovem též, také, zvaný, neboli, alias, známý jako…
    const ALIAS_WORDS = '(?:též|také|rovněž|zvan[ýáéí]|neboli|čili|alias|zkráceně|znám[ýáéí] (?:též )?jako|nazývan[ýáéí])';
    const ALIAS_NAME = "(?:[\\p{L}\\p{N}\\-'’.]+\\s){0,3}?[\\p{L}\\p{N}\\-'’.]+";
    const ALIAS_VERB = '(?:je|jsou|byl|byla|bylo|byli|byly|bývá|bývají|se\\s+nazývá)(?![\\p{L}])';
    const ALIAS_PATTERNS = [
        new RegExp(`\\[\\*\\*\\*\\]\\s+(?:nebo|neboli|čili|aneb)\\s+${ALIAS_NAME}(?:\\s*,(?=\\s+${ALIAS_VERB}))?(?=\\s+${ALIAS_VERB}|\\s*,)`, 'gu'),
        new RegExp(`\\[\\*\\*\\*\\](?:\\s*,\\s*|\\s*\\(\\s*)${ALIAS_WORDS}\\s+${ALIAS_NAME}\\s*[,)]`, 'gu')
    ];
    const swallowAliases = (text) => ALIAS_PATTERNS.reduce((result, pattern) => result.replace(pattern, '[***]'), String(text ?? ''));

    // --- Podmět úvodní věty: název se všemi dalšími názvy jako jeden blok ---
    // Úvod článku začíná názvem a jeho dalšími podobami: „Stadion Miejski nebo také INEA Stadion je fotbalový stadion…“,
    // „Ferenc Puskás, rodným jménem Ferenc Purczeld, byl…“, „Edson Arantes do Nascimento, známý jako Pelé, byl…“. Všechno před
    // prvním slovesem je (jsou, byl…) první věty je tedy název: zakryje se jedním [***] a jeho další podoby (původní jazyk,
    // přezdívka, starší název) se zakryjí i ve zbytku textu. Popisná přístavka malým písmenem („Vltava, nejdelší česká řeka, je…“)
    // zůstane. Platí jen pro úvodní větu článku a jen tehdy, když podmět název opravdu obsahuje (aspoň jedno jeho slovo).
    const LEAD_VERB = /(?<![\p{L}\p{N}])(?:je|jsou|byl|byla|bylo|byli|byly)(?![\p{L}\p{N}])/u;
    const LANGUAGE_ADVERBS = ['česky', 'latinsky', 'starořecky', 'staročesky', 'esperantem', ...VARIANT_WORDS.filter(word => /ky$/.test(word))];
    const ALIAS_MARKER = new RegExp(`^(?:(?:nebo|či|neboli|čili|aneb|alias)(?![\\p{L}])\\s*)?(?:(?:také|též|rovněž|zvan\\p{L}*|přezdívan\\p{L}*|nazývan\\p{L}*|označovan\\p{L}*`
        + `|(?:(?:spíše|především|hlavně|nejčastěji|běžně)\\s+)?znám\\p{L}*(?:\\s+(?:též|také|spíše|především|hlavně))?\\s+(?:jako|pod\\s+(?:jménem|názvem))|dříve|původně|oficiálně|zkráceně|krátce|lidově|\\p{Ll}+[sc]k[ýy](?=\\s*:)|plným\\s+(?:jménem|názvem)`
        + `|(?:rodným|vlastním|původním|občanským|uměleckým|řádovým|celým)\\s+jménem|rozen\\p{L}*|${LANGUAGE_ADVERBS.join('|')})(?![\\p{L}])\\s*:?\\s*)*`, 'iu');
    // Další jazyky (malajsky, indonésky, tibetsky…: příslovce malým písmenem na -sky, -cky), jiné a alternativní názvy a přepisy
    // („alternativní názvy: …“, „jiným názvem …“, „pchin-jinem …“, „v českém přepisu …“); bez příznaku i, jen malým písmenem
    const LANGUAGE_MARKER = /^(?:\p{Ll}{3,}(?:sk|ck)y|alternativn\p{Ll}*(?:\s+(?:názv|jmén)\p{Ll}*)?|jin\p{Ll}+\s+(?:názv|jmén)\p{Ll}*|(?:v\s+(?:\p{Ll}+\s+)?)?přepisu|pchin-jinem|přepisem|transkripcí)(?![\p{L}])\s*:?\s*/u;
    const stripMarkers = (part) => {
        let rest = String(part || '').trim();
        for (let round = 0; round < 6; round++) {
            const next = rest.replace(ALIAS_MARKER, '').replace(LANGUAGE_MARKER, '').trim();
            if (next === rest) break;
            rest = next;
        }
        return rest;
    };
    // Značka jiného názvu na začátku části (též, polsky, nebo, či…): ALIAS_MARKER bez ní nic nezachytí
    const aliasMarked = (part) => stripMarkers(part).length < String(part || '').trim().length;
    const unmarked = (part) => stripMarkers(part);
    // Další název uvnitř části podmětu: „X nebo také Y“, „X či Y“, „X alias Y“, „X alternativní názvy: Y“
    const INNER_ALIAS = /\s+(?:nebo(?:\s+(?:také|též|i))?|či|neboli|čili|aneb|alias|též|také|(?:alternativn\p{Ll}*|jin\p{Ll}+)\s+(?:názv|jmén)\p{Ll}*\s*:?)\s+/iu;
    // Zbytek odkazu na výslovnost („Alfred Nobel, výslovnost byl…“): k názvu patří, sám nic neříká
    const PRONUNCIATION = /^(?:\p{Ll}+\s+)?(?:výslovnost|poslech|IPA)(?![\p{L}])/u;
    // První slovo podmětu, které název nezačíná (předložka, zájmeno, „Jde o…“, „Nejvyšší horou…“)
    const SUBJECT_STOP = new Set(['v', 've', 'na', 'do', 'od', 'po', 'za', 'pro', 'při', 'u', 'z', 'ze', 'k', 'ke', 'o', 's', 'se', 'mezi', 'nad', 'pod', 'před', 'jde', 'jedná',
        'tento', 'tato', 'toto', 'tito', 'tyto', 'ten', 'ta', 'to', 'jeho', 'její', 'jejich', 'zde', 'tam', 'dnes', 'kdysi', 'roku', 'jako', 'jedním', 'jednou', 'jedna', 'jeden',
        'jedno', 'další', 'také', 'též', 'když', 'pokud', 'podle', 'během', 'kolem', 'okolo', 'mnoho', 'většina', 'část']);
    const SUBJECT_PARTICLES = new Set([...NAME_PARTICLES_LOWER, ...JOINING_WORDS, 'das', 'los', 'las', 'sv.', 'st.', 'jr.', 'sr.']);
    // Druh na začátku podmětu, který k názvu nepatří („Vlajka Ghany je…“, „Státní znak Mexika…“, „Kniha Čarodějův synovec…“): zůstane vidět
    const LEAD_TYPE_WORDS = new Set(['vlajka', 'znak', 'státní', 'erb', 'hymna', 'kniha', 'román', 'film', 'seriál', 'obraz', 'socha', 'píseň', 'skladba', 'album', 'opera', 'báseň',
        'povídka', 'symfonie', 'obléhání', 'pád', 'dobytí']);
    // Běžná slova, která se v dalších názvech opakují a sama nic neprozradí (Velká proletářská kulturní revoluce, Angolská republika)
    // (porovnává se bez diakritiky: República = Republika)
    const COMMON_NAME_WORD = /^(?:velk|mal[yae]$|nov[yaei]$|star[yaei]$|horn|doln|severn|jizn|vychodn|zapadn|stredn|narodn|hlavn|svat|lidov|velik|prvn|druh|tret|zlat|bil[yaei]|cern|cerven|modr|zelen|krasn|svobodn|kralovsk|cisarsk|statn|mestsk|republi|kralovstvi|cisarstvi|federac|uni[ei]$|svaz|rise|spojen|demokratick|socialistick|kniha|vlajk|znak|sir$|lord$|lady$|saint|santa|sankt|royal|real$)/u;
    const LEAD_MAX_WORDS = 18;
    const leadSubject = (text, names, { isGeneric = () => false, label = names[0] || '' } = {}) => {
        const value = String(text || '');
        const verb = LEAD_VERB.exec(value);
        if (!verb || verb.index === 0) return null;
        const subject = value.slice(0, verb.index);
        // Jen v první větě: tečka za slovem o třech a víc malých písmenech větu končí (sv., iniciály a římské číslice ne)
        if (/[!?]|\p{Ll}{3,}\.\s/u.test(subject)) return null;
        const words = subject.match(/[\p{L}\p{N}][\p{L}\p{N}'’.\-]*/gu) || [];
        if (!words.length || words.length > LEAD_MAX_WORDS) return null;
        const head = subject.trim();
        if (!(head.startsWith('[***]') || /^\p{Lu}/u.test(head)) || SUBJECT_STOP.has(words[0].toLowerCase()) || /^nej/iu.test(words[0])) return null;
        // Slova názvu i jeho obecná slova (Stadion u Městského stadionu): podmět o názvu jedno z nich obsahuje
        const labelWords = names.flatMap(name => stripBrackets(String(name || '')).split(/[^\p{L}\p{M}\d]+/u)).filter(word => word.length >= 3);
        const tokens = answerTokens(labelWords);
        const none = new Set();
        const related = (word) => relatesToAnswer(word, tokens, none);
        const relates = (segment) => segment.includes('[***]') || (segment.match(LETTER_RUN) || []).some(related);
        const segments = head.split(/\s*[,;]\s*/).map(part => part.trim()).filter(Boolean);
        if (!segments.some(relates)) return null;
        // Druh na začátku (Vlajka, Státní znak, Kniha), který v názvu možnosti není, zůstane před blokem (název článku „Vlajka Ghany“
        // ho mít může, možnost „Ghana“ ne)
        const firstWords = segments[0].split(/\s+/);
        const labelTokens = answerTokens(stripBrackets(String(label || '')).split(/[^\p{L}\p{M}\d]+/u).filter(word => word.length >= 3));
        let typeEnd = 0;
        while (typeEnd < firstWords.length - 1 && (LEAD_TYPE_WORDS.has(firstWords[typeEnd].toLocaleLowerCase('cs')) || isGeneric(firstWords[typeEnd])) && !relatesToAnswer(firstWords[typeEnd], labelTokens, none)) typeEnd++;
        const prefix = firstWords.slice(0, typeEnd).join(' ');
        segments[0] = firstWords.slice(typeEnd).join(' ');
        // První část je název: malá slova jen spojovací, slova názvu a nejvýš dvě jiná u jména o víc slovech velkým písmenem
        // („Filippo di ser Brunellesco“); věta s dalším slovesem („Alexandrit patří mezi nejcennější drahokamy a je…“) ne
        const [name] = segments[0].split(INNER_ALIAS);
        const nameWords = name.split(/\s+/).filter(Boolean);
        const labelDigits = new Set(labelWords.join(' ').match(/\d+/g) || []);
        const capitals = nameWords.filter(word => /^[\p{Lu}[]/u.test(word)).length;
        const unknown = nameWords.filter(word => !/^[\p{Lu}[]/u.test(word) && !SUBJECT_PARTICLES.has(word.toLowerCase()) && !(/^\d+$/.test(word) ? labelDigits.has(word) : related(word))).length;
        if (!capitals || (unknown > 0 && (unknown > 2 || unknown >= capitals))) return null;
        const nameLike = (segment) => segment.split(/\s+/).every(word => /^[\p{Lu}\d[]/u.test(word) || SUBJECT_PARTICLES.has(word.toLowerCase()));
        const masked = [];
        const kept = [];
        // Výčet jiných názvů za podmětem končící „X nebo Y“ („[***], feferonka, kajenský pepř nebo cayenský pepř, je…“): všechna krátká
        // slova výčtu až po „nebo“ jsou názvy, i malým písmenem
        const shortWords = (part) => part.split(/\s+/).filter(Boolean).length <= 3;
        const orIndex = segments.findIndex((segment, index) => index > 0 && /\s(?:nebo|či)\s/u.test(segment) && segment.split(/\s+(?:nebo|či)\s+/u).every(shortWords));
        const listed = (index) => orIndex > 0 && index <= orIndex && segments.slice(1, index + 1).every(part => part.split(/\s+(?:nebo|či)\s+/u).every(shortWords));
        segments.forEach((segment, index) => (index === 0 || aliasMarked(segment) || nameLike(segment) || relates(segment) || PRONUNCIATION.test(segment) || listed(index) ? masked : kept).push(segment));
        const aliases = masked.flatMap(segment => unmarked(segment).split(INNER_ALIAS)).map(unmarked).filter(part => /\p{Lu}/u.test(part.replaceAll('[***]', '')));
        // names = názvy z podmětu i malým písmenem pro psanou odpověď (textAnswerAliases): název, části se značkou jiného názvu
        // (též, také, neboli, zvaný, lidově…), jména velkým písmenem a výčet „X, Y nebo Z“; ne výslovnost a ne část, která se k názvu
        // jen vztahuje („od roku 1696 psán z Erlachu“)
        const typedNames = segments.filter((segment, index) => (index === 0 || aliasMarked(segment) || nameLike(segment) || listed(index)) && !PRONUNCIATION.test(segment))
            .flatMap(segment => unmarked(segment).split(INNER_ALIAS)).map(unmarked);
        return { text: `${prefix ? `${prefix} ` : ''}[***]${kept.map(part => `, ${part}`).join('')}${kept.length ? ',' : ''} ${value.slice(verb.index)}`, aliases, names: typedNames, prefix };
    };
    // --- Shoda přísudku se zakrytým podmětem (od AGREEMENT_FROM) ---
    // Přísudek hned za zakrytým podmětem na začátku věty prozradí číslo a v minulém čase i rod odpovědi: „[***] jsou město v okrese
    // Praha-východ“ mezi Pískem, Kyjovem, Mikulovem a Říčany ukáže na jediný pomnožný název. Tvar se proto přepíše na ten, který sedí
    // na nejvíc možností („[***] je město…“); když sedí stejně dobře, zůstane. Mluvnická třída možnosti se odhadne z hlavního
    // podstatného jména názvu (agreementClass: pl = pomnožný či množný název, m/f/n = rod v jednotném čísle; null = nejisté – pak se
    // nic nemění). Rod se přepisuje jen u míst a věcí (ne u jmen osob) a jen tam, kde ho hned následující slovo neprozradí stejně
    // („[***] byla polská vědkyně“, „[***] byla bitva“ zůstane: rod nese i jmenný přísudek). Mění se jen text, který hráč vidí;
    // možnosti ne. Otázky dne před AGREEMENT_FROM (composeRound: legacyAgreement) zůstanou jako dřív.
    const AGREEMENT_FROM = '2026-11-26';
    const PLURAL_HEADS = new Set(['lázně', 'krkonoše', 'pyreneje', 'čechy', 'vary', 'hory', 'státy', 'ostrovy', 'emiráty', 'helsinky', 'benátky', 'athény', 'dardanely', 'kanáry', 'pardubice', 'teplice', 'litoměřice', 'lázně', 'budějovice', 'katovice', 'gliwice']);
    const ARTICLE_WORDS = new Set(['the', 'la', 'le', 'les', 'el', 'los', 'las', 'il', 'lo', 'die', 'der', 'das']);
    // Přivlastňovací přídavná jména (Karlův most, Karlovy Vary) mají číslo a rod jako hlavní slovo: hledat dál netřeba
    const ADJECTIVE_HEAD = /[ýáéí]$/u;
    const ENGLISH_WORDS = new Set(['in', 'of', 'to', 'my', 'for', 'love', 'and', 'on', 'with', 'from', 'you', 'me', 'is', 'it', 'heart', 'devil']);
    const ENGLISH_Y = new Set(['lady', 'mary', 'henry', 'harry', 'gatsby', 'crosby', 'monty', 'snoopy', 'birdy', 'hedy', 'moby', 'bathory', 'itzy', 'eazy', 'ingenuity', 'derby', 'city', 'sydney', 'party', 'story', 'baby', 'body', 'lucy', 'jerry', 'tony', 'billy', 'ruby', 'kirby', 'emmy', 'grammy', 'tommy', 'sixty']);
    const PREPOSITION_WORD = /^(?:nad|pod|u|v|ve|na|při|za|ze|z|de|del|di|do|of|am|an|im|en|sur|upon)$/u;
    const agreementClass = (label) => {
        const words = stripBrackets(String(label || '')).trim().split(/\s+/).filter(Boolean).filter(word => !ARTICLE_WORDS.has(word.toLowerCase()));
        // Anglický název (My Heart Will Go On, Dangerously in Love): české tvary se na něj nedají odhadnout
        if (!words.length || words.some(word => ENGLISH_WORDS.has(word.toLowerCase()))) return null;
        // Hlavní slovo: první, které není přídavné jméno před dalším slovem (Spojené státy, České Budějovice, Nové Město, Karlovy Vary);
        // Ústí nad Labem, Hradec Králové: první slovo
        let index = 0;
        // Na -í jen přídavná jména (Jižní, Letní, Vyšší), ne podstatná (Ústí, Pobřeží, Dobytí, Obležení, Povstání)
        const adjective = (word) => ADJECTIVE_HEAD.test(word) && (!/í$/u.test(word) || /(?:[^eěá]ní|cí|ší|čí)$/u.test(word));
        while (index < words.length - 1 && adjective(words[index].toLocaleLowerCase('cs')) && !PREPOSITION_WORD.test(words[index + 1].toLowerCase())) index++;
        const head = words[index].toLocaleLowerCase('cs').replace(/[^\p{L}-]/gu, '').split('-').pop();
        if (!head || /\d/.test(head)) return null;
        // Jméno osoby (Henry Ford, Tony Blair): jednotné číslo; pomnožný název města, který vypadá jako jméno (Mariánské Lázně), ne
        const person = index === 0 && isPersonName(stripBrackets(String(label || '')).split(',')[0].trim());
        if (PLURAL_HEADS.has(head) || (words.length > 1 && PLURAL_HEADS.has(words[words.length - 1].toLocaleLowerCase('cs')))) return 'pl';
        // Osoba: jednotné číslo, rod podle příjmení (-ová, -á) nebo křestního jména (-a, -ie)
        if (person) return /(?:á|ová)$/u.test(words[words.length - 1].toLocaleLowerCase('cs')) || /(?:a|ie)$/u.test(head) ? 'f' : 'm';
        // -ovice: pomnožné město (Hořovice), ne Borovice lesní
        if (PLURAL_HEADS.has(head) || (/ovice$/u.test(head) && words.length === 1)) return 'pl';
        // Jiné -ice: pomnožné město (Pardubice, Teplice) i obyčejné slovo v jednotném čísle (Kukuřice, Bystřice, Nemocnice) – nejisté
        if (/ice$/u.test(head)) return null;
        // Souhláska + y: pomnožný název (Alpy, Tatry, Athény, Maledivy); anglické jméno (Kentucky, Sydney, Nelly, Harry, PSY) ne
        if (/[bdfghklmnprstvzčďňřšťž]y$/u.test(head) && !/[wxq]/u.test(head) && !/(?:cky|ey|ay|oy|uy)$/u.test(head) && !/([bdfglmnprst])\1y$/u.test(head)
            && words[index] !== words[index].toUpperCase() && !ENGLISH_Y.has(head)) return 'pl';
        if (/a$/u.test(head)) return 'f';
        if (/(?:ie|[eě])$/u.test(head)) return 'f';
        if (/[oiuíéy]$/u.test(head)) return 'n';
        if (/(?:[ňžďť]|ost)$/u.test(head)) return 'f';
        if (/[bcdfghjklmnpqrstvwxzčřš]$/u.test(head)) return 'm';
        return null;
    };
    // Tvary přísudku: kind = present (je/jsou), past (byl…), lpart (vznikl…), verb (mají/má, nacházejí/nachází); forms[třída]
    const PAST_FORMS = { m: 'byl', f: 'byla', n: 'bylo', pl: 'byly' };
    const L_PARTICIPLE = /^(\p{Ll}{2,})l(a|o|y|i)?$/u;
    const L_NOT_VERB = new Set(['pravidla', 'čísla', 'křídla', 'sklo', 'kola', 'kolo', 'tělo', 'těla', 'dílo', 'díla', 'čelo', 'sedla', 'světla', 'světlo', 'jedla', 'kyvadla', 'zrcadla', 'zrcadlo', 'kostel', 'hotel', 'model', 'skály', 'anděl', 'orel']);
    const PASSIVE_PARTICIPLE = /^(\p{Ll}{3,}(?:[eě]n|[áa]n|[iíy]t|ut))(a|o|y|i)?$/u;
    const ENDING_OF = { m: '', f: 'a', n: 'o', pl: 'y' };
    const CLASS_OF_ENDING = { '': 'm', a: 'f', o: 'n', y: 'pl', i: 'pl' };
    const predicateOf = (word) => {
        const lower = word.toLowerCase();
        if (lower === 'je') return { kind: 'present', own: 'sg' };
        if (lower === 'jsou') return { kind: 'present', own: 'pl' };
        if (lower === 'byli') return { kind: 'past', own: 'pl' };
        const past = Object.keys(PAST_FORMS).find(key => PAST_FORMS[key] === lower);
        if (past) return { kind: 'past', own: past };
        if (lower === 'má') return { kind: 'verb', own: 'sg', forms: { sg: 'má', pl: 'mají' } };
        if (lower === 'mají') return { kind: 'verb', own: 'pl', forms: { sg: 'má', pl: 'mají' } };
        let match = /^(\p{Ll}{2,})(ají)$/u.exec(lower);
        if (match) return { kind: 'verb', own: 'pl', forms: { sg: lower === 'hrají' ? 'hraje' : `${match[1]}á`, pl: lower } };
        match = /^(\p{Ll}{2,})([eě]jí)$/u.exec(lower);
        if (match) return { kind: 'verb', own: 'pl', forms: { sg: `${match[1]}í`, pl: lower } };
        match = L_PARTICIPLE.exec(lower);
        if (match && !L_NOT_VERB.has(lower)) return { kind: 'lpart', own: CLASS_OF_ENDING[match[2] || ''], stem: `${match[1]}l` };
        return null;
    };
    // Sedí tvar třídy own na možnost třídy cls? Přítomný čas (je) má jen číslo
    const fitsClass = (kind, own, cls) => (kind === 'present' || kind === 'verb' ? (own === 'pl') === (cls === 'pl') : own === cls);
    const GENDER_NEUTRAL_NEXT = /^(?:v|ve|na|do|od|po|za|pro|při|u|z|ze|k|ke|o|s|se|si|mezi|nad|pod|před|roku|až|již|už|jako|kolem|okolo|během|asi|přibližně|zhruba|\d[\d.,]*|\p{Lu}.*)$/u;
    const SUBJECT_PREDICATE = /(^|[.!?]\s+|\s(?:a|ale)\s+)(\[\*\*\*\](?:,\s[^,.;:!?[\]]{1,80},)?\s+(?:(?:se|si)\s+)?)(\p{Ll}+)((?:\s+\p{Ll}+)?)(?=((?:\s+[^\s.,;:!?]+)?))/gu;
    // Prozrazující tvary přísudku v textu (audit, testy): tvar sedí na správnou možnost a na méně možností než jiný tvar.
    // only = sedí jen na správnou možnost
    const agreementTells = (text, choices) => {
        const list = choices || [];
        const correct = list.find(choice => choice.correct);
        const classes = list.map(choice => agreementClass(choice.label));
        if (!correct || classes.some(cls => !cls)) return [];
        const own = classes[list.indexOf(correct)];
        const tells = [];
        for (const match of String(text || '').matchAll(SUBJECT_PREDICATE)) {
            const predicate = predicateOf(match[3]);
            if (!predicate || !fitsClass(predicate.kind, predicate.own, own)) continue;
            const candidates = predicate.kind === 'present' || predicate.kind === 'verb' ? ['sg', 'pl'] : ['m', 'f', 'n', 'pl'];
            const score = (form) => classes.filter(cls => fitsClass(predicate.kind, form, cls)).length;
            const best = candidates.reduce((top, form) => (score(form) > score(top) ? form : top), predicate.own);
            // number = tvar se od většiny liší číslem (jsou × je), jinak jen rodem (byla × byl)
            if (best !== predicate.own) tells.push({ verb: match[3], only: score(predicate.own) === 1, number: (best === 'pl') !== (predicate.own === 'pl') });
        }
        return tells;
    };
    // --- Spona podle jmenného přísudku (od NOUN_AGREEMENT_FROM) ---
    // Název díla (Hříšní lidé města pražského, Vratné lahve, Carmina Burana, Šaráda) má číslo a rod, které z možností spolehlivě neodhadneme
    // (agreementClass je dělaná na místa a osoby: „Byli jednou dva písaři“ i „Hříšní lidé…“ vyjdou jako střední rod, „30 případů majora
    // Zemana“ nejistě), takže většina možností nic nezměnila a „[***] jsou československý kriminální televizní seriál“ mezi názvy
    // v jednotném čísle prozradilo pomnožný název, „[***] byla zábavný televizní pořad“ ženský rod. Spona (je, jsou, byl…) před jmenným
    // přísudkem v jednotném čísle se proto shoduje s ním: „[***] je … seriál“, „[***] byl … pořad“, „[***] je jedna z…“ – jak čeština
    // u názvů připouští („Psohlavci je historický román“). Tvar pak závisí jen na jmenném přísudku (druhu, který vidí každý), ne na tom,
    // která možnost je správná. Tvar z textu zůstane, jen když jistě sedí na všechny možnosti (pomnožná pohoří: „[***] jsou pohoří“
    // mezi Tatrami, Beskydy a Západními Karpaty); většina možností se u spony se jmenným přísudkem už nepočítá (dřív „[***] je město“
    // mezi většinou pomnožných názvů dalo „[***] jsou město“). Jmenný přísudek: přívlastky v 1. pádě (český, televizní, britsko-americký)
    // a podstatné jméno ze seznamu druhů (PREDICATE_NOUNS), nebo bez seznamu, když číslo a rod jistě ukáže přívlastek (český + cokoli =
    // mužský rod j. č.; česká píseň, historické území). Přísudek v 7. pádě jednotného čísla („jsou epistolárním románem“, „jsou jednou
    // z“) dá v přítomném čase „je“. Množné číslo přísudku (americké filmy, dcery, samotáři), trpné příčestí (založeny), 7. pád v minulém
    // čase ani nic nejistého se nemění (platí pak většina možností). Otázky dne před NOUN_AGREEMENT_FROM (composeRound:
    // legacyNouns) zůstanou jako dřív.
    const NOUN_AGREEMENT_FROM = '2026-12-23';
    const PREDICATE_NOUNS = {
        m: 'film snímek velkofilm seriál sitcom pořad program večerníček komiks muzikál western horor thriller román příběh cyklus epos balet koncert singl hit '
            + 'obraz portrét triptych oltář reliéf pomník památník sloh směr styl žánr hrad zámek palác chrám kostel klášter most tunel mrakodrap stadion areál '
            + 'park ostrov poloostrov průliv záliv kanál vrch vrchol štít masiv hřbet ledovec vodopád kaňon stát region kraj okres obvod útvar celek systém svaz '
            + 'spolek klub tým soubor orchestr sbor ansámbl projekt festival turnaj šampionát závod zápas pohár konflikt střet boj převrat puč masakr útok pochod '
            + 'mír pakt nález poklad artefakt předmět prvek minerál kámen nerost druh rod typ pojem jazyk model vůz automobil vlak letoun stroj přístroj nástroj '
            + 'počítač nápoj pokrm sýr dezert koláč dort zákusek salát chléb likér dům hotel pavilon dóm kvartet dokument remake díl hrdina vévoda',
        f: 'kantáta opera opereta symfonie sonáta suita skladba píseň balada hymna kniha novela povídka pohádka báseň sbírka hra komedie tragédie tragikomedie '
            + 'veselohra činohra próza show trilogie tetralogie série sága epopej legenda pověst bajka adaptace minisérie skupina kapela formace dvojice socha malba olejomalba '
            + 'freska mozaika kresba fotografie rytina grafika ilustrace stavba budova katedrála bazilika rotunda kaple mešita synagoga věž brána tvrz zřícenina '
            + 'pevnost citadela vila galerie knihovna univerzita škola hora řeka poušť oblast země republika říše monarchie dynastie provincie kolonie federace '
            + 'unie organizace společnost firma značka automobilka liga soutěž olympiáda válka bitva revoluce vzpoura krize epidemie pandemie katastrofa havárie '
            + 'událost smlouva dohoda deklarace ústava tradice slavnost disciplína videohra postava bytost bohyně víla nymfa hrdinka loď ponorka lokomotiva '
            + 'tramvaj raketa sonda stanice elektrárna přehrada jednotka veličina částice sloučenina kyselina hornina látka pyramida hrobka mohyla dálnice '
            + 'ulice čtvrť metropole obec ves vesnice osada aglomerace planeta hvězda galaxie kometa planetka mlhovina radnice',
        n: 'drama dílo album město městečko sídlo souostroví pohoří území údolí jezero moře náměstí nádraží letiště muzeum divadlo kino sdružení hnutí '
            + 'uskupení společenství seskupení království císařství knížectví vévodství hrabství impérium panství období povstání obléhání dobytí tažení umění '
            + 'božstvo monstrum stvoření zvíře plemeno těleso zařízení vozidlo letadlo plavidlo auto jídlo pečivo koření ovoce víno pivo duo trio kvarteto '
            + 'souhvězdí pásmo centrum středisko nakladatelství studio vydavatelství náboženství varieté sousoší'
    };
    const NOUN_GENDER = new Map(Object.entries(PREDICATE_NOUNS).flatMap(([cls, words]) => words.split(' ').map(word => [word, cls])));
    // Přívlastek v 1. pádě (i složený a s číslicí: britsko-americký, 13dílný); tvrdé zakončení ukáže rod jednotného čísla, -í ne
    const NOMINATIVE_ADJECTIVE = /^[\p{Ll}\d][\p{Ll}\d-]*\p{Ll}(?:ý|á|é|í)$/u;
    const ADJECTIVE_CLASS = { 'ý': 'm', 'á': 'f', 'é': 'n' };
    const NOMINAL_SKIP = new Set(['dnes', 'také', 'též', 'rovněž', 'původně', 'nyní', 'tradičně', 'především', 'hlavně']);
    const ONE_OF = { jeden: 'm', jedna: 'f', jedno: 'n' };
    // Nesklonné přívlastky před jménem („americká televizní talk show“, „humoristická fantasy kniha“)
    const INDECLINABLE = new Set(['fantasy', 'sci-fi', 'talk', 'reality', 'pop', 'rock', 'punk', 'metal', 'jazz', 'country', 'folk', 'soul', 'indie',
        'alternative', 'heavy', 'hip-hop', 'anime', 'manga']);
    // 7. pád jednotného čísla jmen ze seznamu (románem, městem, územím, hrou, skupinou, galerií); „celkem“ a „rodem“ jsou i příslovce
    const INSTRUMENTAL_NOUNS = new Set(Object.entries(PREDICATE_NOUNS).flatMap(([cls, words]) => words.split(' ').map(word => {
        if (word === 'drama') return 'dramatem';
        if (word === 'dům') return 'domem';
        if (cls === 'f') return /a$/u.test(word) ? `${word.slice(0, -1)}ou` : /[eě]$/u.test(word) ? `${word.slice(0, -1)}í` : /[^aeiouyáéěíóúůý]$/u.test(word) ? `${word}í` : null;
        if (cls === 'n') return /í$/u.test(word) ? `${word}m` : /(?:um|o|e)$/u.test(word) ? `${word.replace(/(?:um|o|e)$/u, '')}em` : null;
        if (/a$/u.test(word)) return `${word.slice(0, -1)}ou`;
        if (/ek$/u.test(word)) return `${word.slice(0, -2)}kem`;
        return /[^aeiouyáéěíóúůý]$/u.test(word) ? `${word}em` : null;
    })).filter(word => word && word !== 'celkem' && word !== 'rodem'));
    const INSTRUMENTAL_ADJECTIVE = /^[\p{Ll}\d][\p{Ll}\d-]*\p{Ll}(?:ým|ím|ou)$/u;
    // Jmenný přísudek v 7. pádě jednotného čísla na začátku rest: „epistolárním románem“, „jednou z“, „součástí“
    const singularInstrumental = (rest) => {
        const tokens = (/^[^.;:!?()„“"]*/u.exec(String(rest || ''))[0]).trim().split(/\s+/).filter(Boolean).slice(0, 14);
        const word = (index) => (tokens[index] || '').replace(/,$/u, '');
        let index = 0;
        while (index < tokens.length && NOMINAL_SKIP.has(word(index))) index++;
        if (/^(?:jedním|jednou)$/u.test(word(index)) && /^(?:z|ze)$/u.test(word(index + 1))) return true;
        if (word(index) === 'součástí') return true;
        while (index < tokens.length - 1 && !INSTRUMENTAL_NOUNS.has(word(index))
            && (INSTRUMENTAL_ADJECTIVE.test(word(index)) || INDECLINABLE.has(word(index)) || word(index) === '[***]' || (word(index) === 'a' && index > 0))) index++;
        return INSTRUMENTAL_NOUNS.has(word(index));
    };
    // Třída jmenného přísudku na začátku textu rest (hned za sponou): 'm' | 'f' | 'n' (jednotné číslo), jinak null
    const nominalClass = (rest) => {
        // Slova do konce věty; čárka jen mezi přívlastky („česká špionážní, akční a dobrodružná minisérie“) a za jménem
        const tokens = (/^[^.;:!?()„“"]*/u.exec(String(rest || ''))[0]).trim().split(/\s+/).filter(Boolean).slice(0, 14);
        const word = (index) => (tokens[index] || '').replace(/,$/u, '');
        const comma = (index) => /,$/u.test(tokens[index] || '');
        const adjective = (index) => NOMINATIVE_ADJECTIVE.test(word(index)) && !NOUN_GENDER.has(word(index));
        let index = 0;
        while (index < tokens.length && !comma(index) && NOMINAL_SKIP.has(word(index))) index++;
        if (ONE_OF[word(index)] && /^(?:z|ze)$/u.test(word(index + 1))) return ONE_OF[word(index)];
        const adjectives = [];
        while (index < tokens.length - 1) {
            const next = adjective(index + 1) || NOUN_GENDER.has(word(index + 1));
            if (adjective(index)) adjectives.push(word(index));
            // Zakrytý a nesklonný přívlastek ([***] animovaný seriál, talk show) a „a“ mezi přívlastky
            else if (!((word(index) === '[***]' || INDECLINABLE.has(word(index)) || (word(index) === 'a' && adjectives.length)) && next && !comma(index))) break;
            // Čárka za přívlastkem, po které nejde další přívlastek: přísudek je přídavné jméno („byla známá, protože“)
            if (comma(index) && !adjective(index + 1)) return null;
            index++;
        }
        const head = word(index);
        if (!head) return null;
        const hint = adjectives.length ? ADJECTIVE_CLASS[adjectives[adjectives.length - 1].slice(-1)] || null : null;
        const known = NOUN_GENDER.get(head);
        let cls = null;
        // Slovo ze seznamu je tvar jednotného čísla; jiný rod přívlastku (americké komedie, česká území) ukáže množné číslo
        if (known) cls = !hint || hint === known ? known : null;
        // Bez seznamu jen jisté případy: -ý (mužský rod j. č., ať je za ním cokoli: 3D, TV, sci-fi film), -á před souhláskou, -e nebo
        // -ost (píseň, dvojice), -é před -o, -um, -í (území)
        else if (hint === 'm') cls = 'm';
        else if (!/^\p{Ll}[\p{Ll}-]*$/u.test(head)) cls = null;
        else if (hint === 'f' && /(?:[eě]|[^aeiouyáéěíóúůý])$/u.test(head)) cls = 'f';
        else if (hint === 'n' && /(?:o|um|í)$/u.test(head)) cls = 'n';
        if (!cls) return null;
        // Přívlastek či vztažné zájmeno za jménem musí sedět („označení užívaná“, „země, které“ jsou množné číslo; „seriál, který“ ne)
        const after = word(index + 1);
        if (after && NOMINATIVE_ADJECTIVE.test(after) && ADJECTIVE_CLASS[after.slice(-1)] && ADJECTIVE_CLASS[after.slice(-1)] !== cls) return null;
        return cls;
    };
    // Tvar spony (je, byl, byla, bylo), který se shoduje se jmenným přísudkem na začátku rest; null = spona to není nebo přísudek nejistý
    const nominalCopula = (predicate, rest) => {
        if (!predicate || (predicate.kind !== 'present' && predicate.kind !== 'past')) return null;
        const noun = nominalClass(rest);
        if (noun) return predicate.kind === 'present' ? 'je' : PAST_FORMS[noun];
        // Přísudek v 7. pádě („[***] jsou epistolárním románem“, „jsou jednou z“) jen v přítomném čase: je. V minulém čase by tvar
        // podle něj zněl u míst nepřirozeně („[***] bylo hlavním městem“), tam dál platí většina možností.
        return predicate.kind === 'present' && singularInstrumental(rest) ? 'je' : null;
    };
    // Spony v jiném čísle či rodu než jmenný přísudek, které jistě nesedí na všechny možnosti (audit, testy): [{ verb, copula }]
    const copulaTells = (text, choices) => {
        const classes = (choices || []).map(choice => agreementClass(choice.label));
        const value = String(text || '');
        const tells = [];
        for (const match of value.matchAll(SUBJECT_PREDICATE)) {
            const predicate = predicateOf(match[3]);
            const copula = nominalCopula(predicate, value.slice(match.index + match[1].length + match[2].length + match[3].length));
            if (!copula || copula === match[3] || (classes.length && classes.every(cls => cls && fitsClass(predicate.kind, predicate.own, cls)))) continue;
            tells.push({ verb: match[3], copula });
        }
        return tells;
    };
    const neutralizeAgreement = (text, choices, { nouns = true } = {}) => {
        const value = String(text || '');
        if (!value.includes('[***]')) return value;
        const list = choices || [];
        const correct = list.find(choice => choice.correct);
        if (!correct || list.length < 2) return value;
        const classes = list.map(choice => agreementClass(choice.label));
        const known = classes.every(Boolean);
        if (!known && !nouns) return value;
        const own = classes[list.indexOf(correct)];
        const persons = list.some(choice => isPersonName(choice.label) && agreementClass(choice.label) !== 'pl');
        return value.replace(SUBJECT_PREDICATE, (match, start, subject, verb, second, third, offset, whole) => {
            const predicate = predicateOf(verb);
            // Spona před jmenným přísudkem: tvar podle něj (nebo tvar z textu, když jistě sedí na všechny možnosti), většina se už nepočítá
            const copula = nouns ? nominalCopula(predicate, whole.slice(offset + start.length + subject.length + verb.length)) : null;
            if (copula) {
                if (copula === verb || (known && classes.every(cls => fitsClass(predicate.kind, predicate.own, cls)))) return match;
                return `${start}${subject}${copula}${second}`;
            }
            if (!known || !predicate || !fitsClass(predicate.kind, predicate.own, own)) return match;
            const candidates = predicate.kind === 'present' || predicate.kind === 'verb' ? ['sg', 'pl'] : ['m', 'f', 'n', 'pl'];
            const score = (form) => classes.filter(cls => fitsClass(predicate.kind, form, cls)).length;
            const best = candidates.reduce((top, form) => (score(form) > score(top) ? form : top), predicate.own);
            if (best === predicate.own) return match;
            const numberChange = (best === 'pl') !== (predicate.own === 'pl');
            // Rod jen u věcí a míst, a jen když ho nenese hned následující slovo (přídavné jméno, podstatné jméno)
            const participle = (predicate.kind === 'present' || predicate.kind === 'past') && second ? PASSIVE_PARTICIPLE.exec(second.trim()) : null;
            const after = (participle ? third : second).trim();
            if (!numberChange && (persons || !GENDER_NEUTRAL_NEXT.test(after))) return match;
            // Nový tvar: přítomný čas se v jednotném čísle rodem neliší (je), příčestí ano – rod podle většiny možností jednotného čísla
            const singular = ['m', 'f', 'n'].reduce((top, cls) => (classes.filter(entry => entry === cls).length > classes.filter(entry => entry === top).length ? cls : top), 'm');
            const target = best === 'sg' ? singular : best;
            let newVerb = verb;
            if (predicate.kind === 'present') newVerb = best === 'pl' ? 'jsou' : 'je';
            else if (predicate.kind === 'past') newVerb = PAST_FORMS[target];
            else if (predicate.kind === 'lpart') newVerb = `${predicate.stem}${ENDING_OF[target]}`;
            else newVerb = predicate.forms[best];
            const newSecond = participle ? second.replace(participle[0], `${participle[1]}${ENDING_OF[target]}`) : second;
            return `${start}${subject}${newVerb}${newSecond}`;
        });
    };
    // Další názvy odpovědi v závorce úvodní věty článku (před prvním je/byl…): „(polsky Stadion Miejski)“, „(německy Veitsdom,
    // latinsky …)“, „(též …)“. Závorky processWikiText z textu vypustí, názvy ale zůstanou známé a zakryjí se, kdekoli se v textu objeví.
    const leadAliases = (extract) => {
        const groups = [];
        let depth = 0;
        let start = -1;
        let outside = '';
        const raw = String(extract || '');
        for (let i = 0; i < raw.length && i < 800; i++) {
            const ch = raw[i];
            if (ch === '(' || ch === '[') { if (depth++ === 0) start = i + 1; continue; }
            if ((ch === ')' || ch === ']') && depth > 0) { if (--depth === 0) groups.push(raw.slice(start, i)); continue; }
            if (depth > 0) continue;
            outside += ch;
            if (/(?:^|[^\p{L}\p{N}])(?:je|jsou|byl|byla|bylo|byli|byly)\s$|\p{Ll}{3,}[.!?]\s$/u.test(outside)) break;
        }
        // Vnořená závorka (překlad: „Népstadion (Lidový stadion) či Puskás Ferenc Stadion“) vypadne, „či“ a „nebo“ názvy oddělí
        return groups.flatMap(group => stripBrackets(group).split(/\s*[,;]\s*/)).filter(aliasMarked)
            .flatMap(part => unmarked(part).split(INNER_ALIAS)).map(name => name.replace(/^[„“”"'\s]+|[„“”"'\s]+$/g, '').replace(/\s{2,}/g, ' '))
            .filter(name => /^\p{Lu}/u.test(name) && !/\d/.test(name) && name.split(/\s+/).length <= 6);
    };
    // Další názvy odpovědi z úvodu článku jako přijímaná psaná odpověď (composeRound → question.textAliases): názvy ze závorky úvodní
    // věty (polsky Wisła) a z jejího podmětu se značkou jiného názvu, i malým písmenem („Koláček štěstí, také sušenka štěstí, je…“,
    // „Sulfan čili sirovodík“, „Hřib žlutomasý neboli babka“). Jen když je článek o položce samé (název článku i podmět úvodní věty
    // odpovídají názvu: ne „Dánská vlajka“ u Dánska, ne povídka Proměna u Řehoře Samsy). Ne zlomek výčtu (samotný přívlastek „perský“
    // z „krokodýl íránský nebo perský“), ne samotné křestní jméno nebo přezdívka víceslovného jména (Josip, Chromý), ne zkratka titulu
    // (CBE), ne „špatně přeloženo“, ne cizí písmo, ne údaj s číslem, ne delší než šest slov a ne název jiné položky tématu.
    const MAX_TEXT_ALIASES = 8;
    const ALIAS_LEADING = /^(?:(?:ne)?přechýleně|jako|jen|též|také|zkráceně|lidově|nyní|dnes)\s+/iu;
    const ALIAS_WRONG = /^(?:špatně|chybně|nesprávně|mylně|nepřesně)\s/iu;
    const ALIAS_CUT = /\s+(?:rozen[áý]|roz\.|z\s+rodu|z\s+dynastie)\s.*$/u;
    const ALIAS_FOREIGN_SCRIPT = /[^\p{Script=Latin}\p{M}\s\d'’.\-&]/u;
    const nameWordMatches = (word, other) => word === other || typoDistance(word, other) <= wordTolerance(word)
        || (word.length >= 5 && other.length >= 5 && choiceStem(word) === choiceStem(other));
    // Každé delší slovo názvu b je i v textu a (Christopher Lee v „Sir Christopher Frank Carandini Lee“, Marie v „Maria Salomea“)
    const coversName = (a, b) => {
        const words = normalizeAnswer(stripBrackets(String(a || ''))).split(' ').filter(Boolean);
        const own = normalizeAnswer(stripBrackets(String(b || ''))).split(' ').filter(word => word.length >= 3 || isExactToken(word));
        return own.length > 0 && own.every(word => words.some(other => isExactToken(word) ? word === other : nameWordMatches(word, other)));
    };
    // Podmět úvodní věty je položka (smí mít slova navíc, celé jméno osoby), název článku je přímo název položky (Dánská vlajka u Dánska ne)
    const subjectIsName = (subjectName, names) => String(subjectName || '').includes('[***]') || names.some(name => coversName(subjectName, name));
    const articleIsName = (article, names) => names.some(name => coversName(article, name) && coversName(name, article));
    const textAnswerAliases = (fetched, item, ctx, accepted = []) => {
        if (!fetched || fetched.fallback || !item || !ctx || !ctx.topic) return [];
        const topicAliases = ctx.topic.nameAliases ? ctx.topic.nameAliases(item, ctx) : [];
        const names = answerNamesOf({ type: 'name' }, item, topicAliases);
        const ownNames = [item.n, ...topicAliases].filter(Boolean);
        const article = stripBrackets(String(item.w || item.t || '')).replace(/#.*$/, '').replace(/_/g, ' ').trim();
        if (article && !articleIsName(article, ownNames)) return [];
        const parenthesised = Array.isArray(fetched.aliases) ? fetched.aliases : [];
        const extra = genericWordsOf(ctx);
        const subject = leadSubject(fetched.description, [...names, ...parenthesised], { isGeneric: (word) => isGenericWord(word, extra), label: item.n });
        // Podmět s druhem na začátku („Vlajka Skotska, známá též jako Ondřejský kříž“): další názvy patří vlajce, ne položce
        if (!subject || subject.prefix || !subject.names.length || !subjectIsName(subject.names[0], ownNames)) return [];
        const own = normalizeAnswer(item.n);
        const multiword = stripBrackets(String(item.n || '')).trim().split(/\s+/).length >= 2;
        const splitAnd = !names.some(name => /\sa\s/u.test(String(name || '')));
        const taken = new Set([...names, ...accepted].map(normalizeAnswer));
        const index = Array.isArray(ctx.items) ? scopeIndexOf(ctx.items, ctx.topic.nameAliases ? (other) => ctx.topic.nameAliases(other, ctx) : null) : null;
        const foreign = (text) => Boolean(index) && (([...(index.names.get(text) || [])].some(name => name !== own))
            || index.list.some(entry => entry.own !== own && Math.abs(entry.text.length - text.length) <= 4 && matchesOne(text, entry.text)));
        const separators = splitAnd ? /\s+(?:anebo|nebo|či|a\s+původně|původně|dříve|a)\s+/u : /\s+(?:anebo|nebo|či|a\s+původně|původně|dříve)\s+/u;
        const result = [];
        for (const part of [...parenthesised, ...subject.names.slice(1)].flatMap(value => String(value || '').split(separators))) {
            if (ALIAS_WRONG.test(part.trim())) continue;
            let alias = part.replace(/^[„“”"'\s]+|[„“”"'\s,]+$/gu, '').replace(ALIAS_CUT, '');
            while (ALIAS_LEADING.test(alias)) alias = alias.replace(ALIAS_LEADING, '');
            // Zkratky titulů na konci (Sir Brian Harold May CBE), římské číslice zůstanou (Leo XIV)
            const tokens = alias.replace(/\s{2,}/g, ' ').trim().split(' ');
            while (tokens.length > 1 && /^[A-Z][A-Za-z]*[A-Z]$/.test(tokens[tokens.length - 1]) && !/^[IVXLCDM]+$/.test(tokens[tokens.length - 1])) tokens.pop();
            alias = tokens.join(' ');
            const text = normalizeAnswer(alias);
            const words = alias.split(/\s+/);
            if (!text || text.replace(/ /g, '').length < 3 || alias.includes('[***]') || /\d/.test(alias) || /[„“”"()[\]]/u.test(alias)
                || ALIAS_FOREIGN_SCRIPT.test(alias) || words.length > 6 || taken.has(text)) continue;
            if (words.length === 1 && (/^\p{Ll}\p{L}*[ýáéí]$/u.test(alias) || /\p{Lu}.*\p{Lu}/u.test(alias) || (multiword && /^\p{Lu}/u.test(alias)))) continue;
            if (foreign(text)) continue;
            taken.add(text);
            result.push(alias);
            if (result.length >= MAX_TEXT_ALIASES) break;
        }
        return result;
    };
    // Slova další podoby názvu, která nemá žádná nesprávná možnost (Miejski, INEA): obecná slova (Stadion) a slova jiných možností
    // (Městský u dvou městských stadionů) ne
    const LABEL_WORDS = /[^\p{L}\p{M}\d'’]+/u;
    const choiceWordTokens = (choices) => answerTokens(choices.flatMap(choice => stripBrackets(String(choice.label || '')).split(LABEL_WORDS)).filter(word => word.length >= 3));
    const aliasWords = (aliases, choices, isGeneric = () => false) => {
        const wrong = choiceWordTokens((choices || []).filter(choice => !choice.correct));
        const none = new Set();
        // Označení s číslem (Saturn III u měsíce Tethys) jiný název není: jeho slova patří k jiné věci
        const names = aliases.filter(alias => !/\d|(?<![\p{L}])[IVXLC]+\.?(?![\p{L}])/u.test(String(alias || '')));
        return [...new Set(names.flatMap(alias => stripBrackets(String(alias || '')).split(LABEL_WORDS)))]
            .filter(word => word.length >= 3 && /^\p{Lu}/u.test(word) && !/\d/.test(word) && !isGeneric(word) && !CENSOR_SKIP_WORDS.has(word.toLowerCase())
                && !isRomanNumeral(word) && !COMMON_NAME_WORD.test(foldPlain(word)) && !LEAD_TYPE_WORDS.has(word.toLocaleLowerCase('cs')) && !NOT_NAME_START.test(word)
                && !relatesToAnswer(word, wrong, none));
    };
    // Základ jména bez pádové koncovky (Poznani → poznan, Rýnem → ryn, Praze → praz i prah, Kolíně → kolin, japonský → japonsk
    // i japon); jen od tří písmen
    const CASE_TAIL = /(?:ech|ach|ich|ami|emi|ovi|em|ou|um|e|i|u|y|a|o)$/;
    const BASE_ALTERNATIONS = [[/z$/, 'h'], [/c$/, 'k'], [/s$/, 'ch']];
    const NAME_TAIL = /^(?:a|e|i|o|u|y|em|ou|um|ech|ach|ich|ami|ovi|ove|ova|ovy|ovu|ovo|ovou|ane|ana|anu|ani|an|sko|ska|sku|skem|sky|ske|skeho|skemu|skych|skym|skymi|skou)?$/;
    const ADJECTIVE_TAIL = /^(?:sky|ska|ske|skeho|skem|skemu|skych|skym|skymi|skou)$/;
    const baseForms = (word) => {
        const folded = foldPlain(word);
        const forms = new Set([folded]);
        const base = folded.replace(CASE_TAIL, '');
        if (base.length >= 3 && base !== folded) {
            forms.add(base);
            for (const [pattern, replacement] of BASE_ALTERNATIONS) if (pattern.test(base)) forms.add(base.replace(pattern, replacement));
            // Přídavné jméno od místa: japonsk → japon (Japonsko, Japonska)
            if (/[sc]k$/.test(base) && base.length >= 6) forms.add(base.slice(0, -2));
        }
        return [...forms].filter(form => form.length >= 3);
    };
    // Slova textu, která jsou tvarem slova odpovědi: jméno velkým písmenem i podobné (Kölner, Miejski), jiný pád ze základu
    // (Wisła → Wisły, Smrtka → smrtky); malým písmenem jen pád (smrti u Smrtky ne)
    const maskWordForms = (text, words, { isGeneric = () => false, keepKeys = new Set(), lower = NAME_TAIL } = {}) => {
        if (!words.length) return text;
        const tokens = answerTokens(words);
        const bases = words.flatMap(baseForms);
        return mergeCensored(String(text).replace(LETTER_RUN, (word) => {
            if (word.length < 3 || keepKeys.has(foldKeys(word)[0]) || isGeneric(word)) return word;
            const capital = /^\p{Lu}/u.test(word);
            const folded = foldPlain(word);
            if (bases.some(base => folded.startsWith(base) && (capital ? NAME_TAIL : lower).test(folded.slice(base.length)))) return '[***]';
            return capital && relatesToAnswer(word, tokens, keepKeys) ? '[***]' : word;
        }));
    };
    // Přídavné jméno z dalšího názvu (Indo-Australské souostroví, Kolínský dóm): jen jeho vlastní tvary (australského, kolínští),
    // ne místo, od kterého je odvozené (Austrálie u Malajského souostroví odpověď není)
    const ADJECTIVE_ENDING = /^(?:y|a|e|i|eho|emu|em|ych|ym|ymi|ou)$/;
    const isAdjectiveWord = (word) => /(?:sk|ck)[ýáéí]$/u.test(String(word || ''));
    const maskAdjectiveForms = (text, words, { isGeneric = () => false, keepKeys = new Set() } = {}) => {
        const stems = words.map(word => foldPlain(word).replace(/[yaei]$/, '')).filter(stem => stem.length >= 4);
        if (!stems.length) return text;
        const plural = stems.map(stem => `${stem.replace(/sk$/, 'st').replace(/ck$/, 'ct')}i`);
        return mergeCensored(String(text).replace(LETTER_RUN, (word) => {
            if (word.length < 3 || keepKeys.has(foldKeys(word)[0]) || isGeneric(word)) return word;
            const folded = foldPlain(word);
            return plural.includes(folded) || stems.some(stem => folded.startsWith(stem) && ADJECTIVE_ENDING.test(folded.slice(stem.length))) ? '[***]' : word;
        }));
    };
    // Slova správné možnosti, která ji mezi možnostmi odliší (nemá je žádná nesprávná možnost, nejsou předložky ani vidět v zadání
    // a ve víceslovném názvu nejsou slovem oboru: chemická u Chemické syntézy). capital = velkým písmenem; proper = vlastní jméno
    // (ne první slovo názvu psaného jako věta: Kukačka obecná, Chemická syntéza – to je obyčejné slovo, přivlastňovací Ohmův zákon
    // ano); common = obyčejné slovo, které se od MASK_RULES_FROM hledá ve všech tvarech pádu a přídavného jména (i obecné slovo tématu:
    // syntéza, most; ne běžná slova jako velký, nový). null = otázka nemá jednu správnou možnost.
    const POSSESSIVE_WORD = /(?:ův|ova|ovo|ovy|ovu|in|ina|ino|iny)$/u;
    // Běžná slova, která text používá i bez souvislosti s názvem (velký, nový, starý, severní, hlavní, obecně, národní): ve všech
    // tvarech se nehledají. Barvy ano – „zelenou barvu kůže“ u Leguána zeleného mezi jinými leguány odpověď prozradí
    const EVERYDAY_WORD = /^(?:velk|velik|mal[yaeo]|nov[yaeo]|star[yaeo]|horn|doln|severn|jizn|vychodn|zapadn|stredn|narodn|hlavn|svat|lidov|prvn|druh|tret|krasn|svobodn|kralovsk|cisarsk|statn|mestsk|spojen|obecn|republi|federac|svaz|kniha|vlajk|znak)/u;
    const answerWordTargets = (choices, { keep = [] } = {}) => {
        const correct = (choices || []).filter(choice => choice.correct);
        if (correct.length !== 1) return null;
        const wrong = choiceWordTokens(choices.filter(choice => !choice.correct));
        const none = new Set();
        const keepKeys = wordKeySet(keep);
        const labelWords = stripBrackets(String(correct[0].label || '')).split(LABEL_WORDS).filter(word => /[\p{L}\p{N}]/u.test(word));
        const multi = labelWords.length > 1;
        const sentenceCase = !legacyMasking && multi && labelWords.slice(1).every(word => !/^\p{Lu}/u.test(word));
        return [...new Set(labelWords)].filter(word => !/\d/.test(word) && word.length >= 3
            && !CENSOR_SKIP_WORDS.has(word.toLowerCase()) && !JOINING_WORDS.includes(word.toLowerCase()) && !isRomanNumeral(word) && !keepKeys.has(foldKeys(word)[0])
            && !relatesToAnswer(word, wrong, none) && !(multi && isFieldWord(word))).map(word => {
            const capital = /^\p{Lu}/u.test(word);
            const proper = capital && !(sentenceCase && word === labelWords[0] && !POSSESSIVE_WORD.test(word));
            const common = !legacyMasking && !proper && word.length >= 4 && !EVERYDAY_WORD.test(foldPlain(word));
            return { word, capital, proper, common };
        });
    };
    // Tvary obyčejného slova (bez diakritiky): pád a přídavné jméno ze základu (syntéza → syntézy, syntéz, syntézou; obecná → obecného),
    // střídání souhlásky před e, i (kukačka → kukačce, Praha → Praze, moucha → mouše) a vložené e (kukaček, matek, oken)
    const COMMON_TAIL = /^(?:a|e|i|o|u|y|ou|em|um|ech|ach|ich|ami|emi|ovi|eho|emu|ych|ym|ymi|iho|imu|im|imi)?$/;
    const COMMON_ALTERNATIONS = [[/k$/, 'c'], [/h$/, 'z'], [/g$/, 'z'], [/ch$/, 's']];
    const commonForms = (word) => {
        const folded = foldPlain(word);
        const forms = new Set([folded]);
        const base = folded.replace(CASE_TAIL, '');
        if (base.length >= 3 && base !== folded) {
            forms.add(base);
            for (const [pattern, replacement] of COMMON_ALTERNATIONS) if (pattern.test(base)) forms.add(base.replace(pattern, replacement));
        }
        // Obyčejné slovo se hledá jen celým tvarem, proto i krátký kmen: okno → oken
        const fleeting = fleetingStem(word, 3);
        if (fleeting) forms.add(foldPlain(fleeting));
        return [...forms].filter(form => form.length >= 3);
    };
    const isCommonForm = (word, bases) => { const folded = foldPlain(word); return bases.some(base => folded.startsWith(base) && COMMON_TAIL.test(folded.slice(base.length))); };
    const maskCommonForms = (text, words, keepKeys = new Set()) => {
        const bases = words.flatMap(commonForms);
        if (!bases.length) return text;
        return mergeCensored(String(text).replace(LETTER_RUN, word => word.length >= 3 && !keepKeys.has(foldKeys(word)[0]) && isCommonForm(word, bases) ? '[***]' : word));
    };
    // Poslední pojistka: slovo správné možnosti (nebo další podoby jejího názvu), které žádná nesprávná možnost nemá (Poznani u
    // Městského stadionu v Poznani), v textu nezůstane. Předložky, slova oboru a slova, která hráč vidí v zadání, ano; malá slova
    // názvu jen celá a od pěti písmen (přívlastek „pes“ v názvu filmu běžné slovo nezakryje). aliases = už vybraná slova dalších
    // názvů (aliasWords). Od MASK_RULES_FROM i obyčejná a obecná slova, která možnost odliší, ve všech tvarech (answerWordTargets: common)
    const sealAnswerWords = (text, choices, { aliases = [], isGeneric = () => false, isType = isGeneric, keep = [] } = {}) => {
        const value = String(text || '');
        const targets = value ? answerWordTargets(choices, { keep }) : null;
        if (!targets) return value;
        const keepKeys = wordKeySet(keep);
        // Slova názvu jako všude (maskLeaks): jména velkým písmenem, malá slova od šesti písmen (ne obecná slova tématu: velký, lyžování,
        // napětí); k tomu jiné pády jmen (v Poznani → Poznaň, nad Rýnem → Rýna) a místo z přídavného jména (japonský → Japonska)
        const words = targets.filter(({ word, capital }) => !isGeneric(word) && (capital || word.length >= 6)).map(target => target.word);
        const forms = targets.filter(({ word, capital }) => !isType(word) && (capital || /[sc]k[ýáé]$/u.test(word))).map(target => target.word);
        const label = maskWordForms(words.length ? maskLeaks(value, words, { isGeneric, keep, runs: false }) : value, forms, { isGeneric: isType, keepKeys, lower: ADJECTIVE_TAIL });
        const common = maskCommonForms(label, targets.filter(target => target.common).map(target => target.word), keepKeys);
        const named = maskWordForms(common, aliases.filter(word => !isAdjectiveWord(word)), { isGeneric, keepKeys });
        return maskAdjectiveForms(named, aliases.filter(isAdjectiveWord), { isGeneric, keepKeys });
    };
    // Nezávislá kontrola po zakrytí (Dobývání: completeQuestion): slova textu, která jsou tvarem výrazného slova správné možnosti
    // (nemá ho žádná nesprávná možnost, není obecné ani vidět v zadání; jména velkým písmenem, malá slova od šesti písmen jako
    // u sealAnswerWords). Shoda bez diakritiky celá, nebo základ slova (bez pádové koncovky) a koncovka pádu či přídavného jména
    // (Poznani → Poznań, nad Rýnem → Rýna, v Kolíně → kolínského, poznaňští); jméno malým písmenem jen jako přídavné jméno
    // (poznat u Poznaně ne). Od MASK_RULES_FROM i tvary obyčejných slov, která možnost odliší (syntéz, kukaček; answerWordTargets).
    // Vrátí nalezená slova; prázdné pole = text odpověď neprozradí.
    const PLURAL_ADJECTIVE_TAIL = /^(?:sti|ste|cti|cte)$/;
    const answerWordsLeft = (text, choices, { isGeneric = () => false, keep = [] } = {}) => {
        const value = String(text || '');
        const all = value ? answerWordTargets(choices, { keep }) : null;
        if (!all) return [];
        const keepKeys = wordKeySet(keep);
        const targets = all.filter(({ word, capital }) => (capital || word.length >= 6) && !isGeneric(word) && !GENERIC_NAME_WORDS.has(word.toLocaleLowerCase('cs')))
            .map(({ word, capital }) => ({ forms: baseForms(word), proper: capital }));
        const common = all.filter(target => target.common).flatMap(target => commonForms(target.word));
        if (!targets.length && !common.length) return [];
        const tailOk = (tail, base, capital, proper) => {
            const adjective = tail.length > 0 && (ADJECTIVE_TAIL.test(tail) || PLURAL_ADJECTIVE_TAIL.test(tail));
            if (!adjective && !NAME_TAIL.test(tail)) return false;
            // Jméno malým písmenem je běžné slovo (války u Válek růží), jen přídavné jméno od něj prozradí místo (poznaňští)
            if (proper && !capital) return adjective;
            return base.length >= 4 || capital;
        };
        const found = [];
        for (const match of value.matchAll(LETTER_RUN)) {
            const word = match[0];
            if (word.length < 3 || keepKeys.has(foldKeys(word)[0])) continue;
            const folded = foldPlain(word);
            const capital = /^\p{Lu}/u.test(word);
            if (targets.some(target => target.forms.some(base => folded.startsWith(base) && tailOk(folded.slice(base.length), base, capital, target.proper)))
                || (common.length && isCommonForm(word, common))) found.push(word);
        }
        return found;
    };

    // Přezdívka odpovědi dál v textu („[***] byl italský cyklista, přezdívaný Il pirata.“, „Byla často přezdívána Vrabec z Minsku.“,
    // „Získala přezdívku G.O.A.T.“) prozradí odpověď stejně jako jméno: zakryje se. Jen přezdívka podmětu: za čárkou ve větě se
    // zakrytou odpovědí, nebo ve větě bez podmětu (Byla přezdívána…, Získal přezdívku…); „titul zvaný Scudetto“ nebo „oblast zvaná
    // Arkádie“ (bez čárky, o jiné věci) zůstanou
    const NICK_RUN = `(?:(?:Il|El|La|Le|Lo|The|Der|Die|Das)[ \\u00a0]+\\p{L}+|(?:\\p{Lu}\\.){2,}|${NAME_WORD}(?:[ \\u00a0]+(?:(?:z|ze|of|the|de|von|van|del|da|di|le|la)[ \\u00a0]+)?${NAME_WORD})*)`;
    const NICK_ADVERBS = '(?:(?:často|také|též|někdy|lidově|obecně|rovněž|i)\\s+)*';
    const NICKNAME_PATTERNS = [
        new RegExp(`(,\\s+${NICK_ADVERBS}(?:přezdív|zv|nazýv)[aá]n\\p{L}*\\s+(?:jako\\s+)?[„"]?)(${NICK_RUN})`, 'gu'),
        new RegExp(`(^(?:Je|Byl|Byla|Bylo|Byli|Byly|Bývá|Býval|Bývala|Bývali)\\s+${NICK_ADVERBS}(?:přezdív|zv|nazýv)[aá]n\\p{L}*\\s+(?:jako\\s+)?[„"]?)(${NICK_RUN})`, 'gu'),
        new RegExp(`(^(?:Získal|Dostal|Měl|Nesl|Má|Nese)\\p{L}*\\s+${NICK_ADVERBS}přezdívk\\p{L}*\\s+[„"]?)(${NICK_RUN})`, 'gu')
    ];
    const hideNicknameRuns = (text) => mergeCensored(String(text || '').split(/((?<=[.!?])\s+(?=\p{Lu}|\[))/u).map((sentence, index) => {
        if (index % 2) return sentence;
        const [withSubject, ...withoutSubject] = NICKNAME_PATTERNS;
        let result = sentence.includes('[***]') ? sentence.replace(withSubject, (match, before) => `${before}[***]`) : sentence;
        for (const pattern of withoutSubject) result = result.replace(pattern, (match, before) => `${before}[***]`);
        return result;
    }).join(''));

    // Text pro hráče bez odpovědi. lead = text začíná úvodní větou článku (její podmět je název), aliases = další názvy odpovědi
    // z úvodu (leadAliases)
    // Slovo druhu položky (souhvězdí u Souhvězdí Pastýře, letiště, stadion), které je v titulku článku, ale ne ve jménu odpovědi:
    // když mají stejný druh všechny možnosti, nic neprozradí a zakryté by jen ztížilo čtení („[***] severní nebeské polokoule“).
    // Možnosti, které položkami nejsou (otázka na období, stát), druh neurčují: pak stačí, že druh je společný aspoň
    // SHARED_TYPE_MIN položkám tématu (je to druh, ne jméno). Možnost jiného druhu (planeta mezi souhvězdími) slovo zakryté nechá.
    // Pravidlo od MASK_RULES_FROM (postaru se nemění).
    const SHARED_TYPE_MIN = 4;
    const sharedTypeWords = (item, question, ctx, type = item.ty) => {
        if (legacyMasking || !type || !ctx.items) return [];
        const nameKeys = new Set(normalizeAnswer(item.n).split(' '));
        const words = stripBrackets(String(type)).split(/\s+/).filter(word => /^\p{Ll}{3,}$/u.test(word) && !nameKeys.has(normalizeAnswer(word)));
        if (!words.length) return [];
        if (!ctx.byTypeCount) {
            ctx.byTypeCount = new Map();
            for (const other of ctx.items) if (other.ty) ctx.byTypeCount.set(other.ty, (ctx.byTypeCount.get(other.ty) || 0) + 1);
        }
        if ((ctx.byTypeCount.get(type) || 0) < SHARED_TYPE_MIN) return [];
        const byId = ctx.byId || null;
        const others = byId ? (question.choices || []).filter(choice => !choice.correct).map(choice => byId.get(choice.id)).filter(Boolean) : [];
        return others.every(other => other.ty === type) ? words.map(word => word.toLocaleLowerCase('cs')) : [];
    };
    // Odpovědí je místo: název v Zeměpisu a Vlajkách, jinde otázka na stát, zemi nebo pořadatele
    const PLACE_TOPICS = new Set(['zemepis', 'vlajky']);
    const PLACE_QUESTIONS = new Set(['location', 'land', 'host', 'origin', 'region']);
    const isPlaceAnswer = (question, ctx) => (question.type === 'name' ? PLACE_TOPICS.has(ctx.topic.id) : PLACE_QUESTIONS.has(question.type));
    const hideAnswer = (text, question, item, ctx, { keep = [], lead = false, aliases = [], type = item.ty, loose = false } = {}) => {
        if (!text) return '';
        const shown = protectShownName(text, question.showName ? item.n : '');
        const typeWords = sharedTypeWords(item, question, ctx, type);
        const extra = typeWords.length ? new Set([...genericWordsOf(ctx), ...typeWords]) : genericWordsOf(ctx);
        const isGeneric = (word) => isGenericWord(word, extra);
        // Otázka na název (ne na autora díla, které otázka ukazuje): podmět úvodu a další názvy patří k odpovědi
        const named = question.type === 'name' && !question.showName && !question.match;
        const names = answerNamesFor(question, item, ctx);
        const label = ((question.choices || []).find(choice => choice.correct) || {}).label || item.n;
        const subject = named && lead ? leadSubject(shown.text, [...names, ...aliases], { isGeneric, label }) : null;
        const others = named ? aliasWords([...aliases, ...(subject ? subject.aliases : [])], question.choices, isGeneric) : [];
        const category = (ctx.topic.categories || []).find(entry => entry.key === item.c) || {};
        const hidden = hideOtherChoices(subject ? subject.text : shown.text, question, ctx, [item.ty, category.one].filter(Boolean).join(' '), { loose });
        const censored = mergeCensored(censorForItem(question.type, hidden, item, ctx, extra).replaceAll(CHOICE_MARK, '[***]'));
        const keepWords = [question.title, question.showName ? item.n : '', item.ty, ...(ctx.topic.keepWords ? ctx.topic.keepWords(question.type, item, ctx) : []), ...keep];
        // Název jen z obecných slov a slov oboru (Chemická syntéza) zakrylo celé zakrytí názvu; po slovech (chemie, chemik) ne
        const leakNames = names.filter(name => !onlyGenericWords(name, extra));
        const leaks = maskLeaks(censored, leakNames, { isGeneric: (word) => isGeneric(word) || isFieldWord(word), keep: keepWords, runs: names.some(isPersonName) });
        const masked = censorPeople(leaks, names, { place: isPlaceAnswer(question, ctx), keepKeys: wordKeySet(keepWords) });
        const sealed = sealStructure(mergeCensored(swallowAliases(named ? hideNicknameRuns(masked) : masked)), question);
        // Pojistka: obecná podstatná jména druhu (stadion, liga) zůstanou, přívlastek názvu (japonský u Velekraba japonského) ne
        const isType = (word) => GENERIC_NAME_WORDS.has(word.toLocaleLowerCase('cs')) || (isGeneric(word) && !/[ýáéí]$/u.test(word));
        return shown.restore(named ? sealStructure(sealAnswerWords(sealed, question.choices, { aliases: others, isGeneric, isType, keep: keepWords }), question) : sealed);
    };

    // Věta vytržená z kontextu („Doprovázejí boha Rea…“, „Část odborníků se k tomuto výkladu kloní…“) nedává smysl
    const OUT_OF_CONTEXT = /^(?:ten|ta|to|ti|ty|tento|tato|toto|tito|tyto|tomuto|tohoto|této|těchto|tuto|tím|jeho|její|jejich|on|ona|ono|oni|ony|část|ostatní|také|rovněž|dále|však|proto|tam|zde|odtud|později|nicméně|přesto|spolu)(?![\p{L}])/iu;
    // Popis, který se po zakrytí skoro celý skládá z [***], hráči nic neřekne a skrývá podezřelé zbytky jmen: zahodí se
    // a otázku nesou ostatní nápovědy (fakta, fotka, osa)
    const MAX_USABLE_CENSORED_SHARE = 0.5;
    // Popis a další věty úvodu tak, jak je uvidí hráč. fetched = { description, more, fallback } z processWikiText;
    // special = otázka zvláštního druhu (další věty se pak nepoužijí)
    // origin = odkud text je: 'article' (úvod článku z Wikipedie), 'fallback' (krátký popis z Wikidat, když Wikipedie
    // neodpověděla) nebo 'withheld' (téma text před odpovědí neukazuje – úvod článku o kraji či městě by ho prozradil i se
    // zakrytým názvem). Nápovědou smí být jen text z článku; náhradní ani zadržený text nápovědou nikdy není.
    // Poslední pojistka po zakrytí (stejná jako v Dobývání, conquest.js completeQuestion): text, ve kterém nezávislá kontrola
    // (answerWordsLeft) najde tvar výrazného slova správné možnosti (v Poznani, poznaňští), se neukáže vůbec (vrátí ''); otázku pak
    // nesou fakta a další nápovědy (popis je „thin“). Platí pro všechny hry, které otázku staví přes buildQuestionTexts (createRoundData).
    const leakFreeText = (value, question, item, ctx) => {
        if (!value) return value || '';
        const extra = genericWordsOf(ctx);
        const keep = [question.title, question.showName ? item.n : '', item.ty, ...(ctx.topic.keepWords ? ctx.topic.keepWords(question.type, item, ctx) : [])].filter(Boolean);
        return answerWordsLeft(value, question.choices, { isGeneric: (word) => isGenericWord(word, extra), keep }).length ? '' : value;
    };
    // Složenina s kmenem slova odpovědi (od SCANT_TEXT_FROM; composeRound, retextRound loose): „elektromagnetického [***]“ u Magnetického
    // pole prozradí odpověď, i když samo „magnetické“ je zakryté. Zakryje se slovo, které kmen výrazného slova odpovědi (aspoň
    // MIN_COMPOUND_STEM písmen, bez obecných slov) obsahuje uvnitř, za předponou aspoň MIN_COMPOUND_PREFIX písmen (elektro|magnet|ického);
    // slovo, které kmenem začíná, zakrývá už hideAnswer. Jen zobrazení: možnosti se vybírají podle textu bez tohoto kroku
    const MIN_COMPOUND_STEM = 5;
    const MIN_COMPOUND_PREFIX = 2;
    const hideAnswerCompounds = (text, question, item, ctx) => {
        if (!text || question.type !== 'name' || question.showName || question.match) return text || '';
        const extra = genericWordsOf(ctx);
        const keep = new Set(String(question.title || '').split(/[^\p{L}]+/u).filter(Boolean).map(foldPlain));
        const stems = [...new Set(answerNamesFor(question, item, ctx).flatMap(name => String(name).split(/[^\p{L}]+/u))
            .filter(word => word.length >= MIN_COMPOUND_STEM && !isGenericWord(word, extra) && !keep.has(foldPlain(word)))
            .map(word => foldPlain(word)).map(word => word.slice(0, Math.max(MIN_COMPOUND_STEM, word.length - 4))))];
        if (!stems.length) return text;
        const masked = text.replace(/(?<![\p{L}\p{N}])\p{L}+(?![\p{L}\p{N}])/gu, word => {
            const plain = foldPlain(word);
            return stems.some(stem => plain.indexOf(stem, MIN_COMPOUND_PREFIX) >= MIN_COMPOUND_PREFIX) ? '[***]' : word;
        });
        return masked === text ? text : mergeCensored(masked);
    };
    // extend: false = bez prodloužení obecného popisu (audit jednoznačnosti: stav „před“)
    // short = krátký popis z Wikidat ({ description, fallback: true }), který nahradí nečitelný popis z článku (tooManyMasks)
    // looseChoices = úvodní přívlastek nesprávné možnosti (Elektrický vodič) se zakryje jen ve spojení celé možnosti (hideOtherChoices loose)
    // rich = otázka ukáže víc z úvodu článku (další věty za popisem, zakryté stejně; RICH_TEXT_*); vrátí i extra = věty úvodu bez zakrytí,
    // které otázka ukázala navíc k popisu (text.description) – výsledek je ukáže celé
    const MIN_LISTED_NAMES = 4;
    // avoid = další věta, která jmenuje nesprávnou možnost, se vynechá (zakryté jméno by jí změnilo smysl: „[***] byl nejvýznamnějším…“)
    const buildQuestionTexts = (item, ctx, question, fetched, { special = false, extend = true, short = null, rich = true, looseChoices = false, avoid = false, textMax = 0 } = {}) => {
        if (ctx.topic.withholdText && ctx.topic.withholdText(question.type, item, ctx)) {
            return { text: fetched, questionText: '', moreText: '', origin: 'withheld', extra: [], see: () => '' };
        }
        // Úvodní věta článku (popis, který chooseDescription nevyměnil) má za podmět název; další názvy z jejích závorek (leadAliases)
        // a jiné názvy z podmětu úvodu (Pelé, vlastním jménem Edson Arantes do Nascimento) se zakryjí i v dalších větách
        const parenthesised = fetched.fallback ? [] : fetched.aliases || [];
        const named = question.type === 'name' && !question.showName && !question.match;
        const label = ((question.choices || []).find(choice => choice.correct) || {}).label || item.n;
        const extra = genericWordsOf(ctx);
        const subject = named && !fetched.fallback ? leadSubject(fetched.description, [...answerNamesFor(question, item, ctx), ...parenthesised], { isGeneric: (word) => isGenericWord(word, extra), label }) : null;
        const aliases = [...parenthesised, ...(subject ? subject.aliases : [])];
        // Úvodní věta je i začátek popisu, který chooseDescription zkrátil (nečitelný zbytek přešel do dalších vět)
        const isLead = (value) => value === fetched.description || (!legacyMasking && Boolean(value) && String(fetched.description || '').startsWith(value));
        // looseChoices: zakrytý podmět věty se do čitelnosti nepočítá (tooManyMasksLoose); krátký popis z Wikidat se posuzuje jako dřív
        const unreadable = (value, maxMasks) => (looseChoices ? tooManyMasksLoose(value, maxMasks) : tooManyMasks(value, maxMasks));
        const censorText = (value) => hideAnswer(value, question, item, ctx, { aliases, lead: !fetched.fallback && isLead(value), loose: looseChoices });
        // Popis z prostředku úvodu začne radši větou, která odpověď jmenuje („[***] vznikl ve Francii…“), jinak visí ve vzduchu a lepší je
        // krátký popis z Wikidat, když něco říká (aspoň MIN_PREFIX_WORDS slov, ne „Druh plazů.“)
        const shortSeen = named && short && short.description && !fetched.fallback ? leakFreeText(hideAnswer(short.description, question, item, ctx), question, item, ctx) : '';
        const strictStart = countRealWords(shortSeen) >= MIN_PREFIX_WORDS && !tooManyMasks(shortSeen);
        const startOk = (sentence) => !OUT_OF_CONTEXT.test(sentence) && (!strictStart || censorText(sentence).includes('[***]'));
        const text = fetched.fallback ? fetched
            : { ...fetched, ...chooseDescription(fetched.description, fetched.more, censorText, { startOk, unreadable: (value) => unreadable(value) }) };
        const leakFree = (value) => leakFreeText(value, question, item, ctx);
        let questionText = leakFree(censorText(text.description));
        let origin = fetched.fallback ? 'fallback' : 'article';
        if (!fetched.fallback && censoredShare(questionText) > MAX_USABLE_CENSORED_SHARE) questionText = '';
        // Nečitelný popis (samé [***]) ani jiné věty úvodu nepomohly: krátký popis z Wikidat, když je čitelný, jinak žádný (otázka je chudá)
        if (unreadable(questionText)) {
            const shortText = !fetched.fallback && short && short.description ? leakFree(hideAnswer(short.description, question, item, ctx)) : '';
            questionText = shortText && !tooManyMasks(shortText) ? shortText : '';
            if (shortText && questionText) origin = 'fallback';
        }
        // Obecný popis („[***] byl český herec, komik a dramatik.“) prodlouží další věty úvodu, dokud nepřijde konkrétní údaj
        // (rok, číslo, jméno, název díla); věty, které popis převzal, už v nápovědě Další věty nejsou. Jen u otázky na název bez
        // obrázku (u obrázku je popis až nápovědou)
        // Bohatší otázka (rich) bere věty z celého zbytku úvodu (fetched.following), ne jen z krátkých dalších vět (more); jen když popis
        // zůstal úvodní větou článku (chooseDescription ho nevyměnil)
        const richSource = rich && !fetched.fallback && Array.isArray(fetched.following) && text.description === fetched.description;
        let rest = richSource ? fetched.following.join(' ') : text.more || '';
        if (avoid && rest && !question.match) {
            const others = (question.choices || []).filter(choice => !choice.correct).map(choice => choice.label);
            const sentences = splitSentences(rest);
            // Věta s výčtem dalších jmen (sousední státy, spoluzakladatelé) dává smysl i se zakrytým jménem, ta zůstane
            const listed = (sentence) => (sentence.slice(1).match(/(?<![\p{L}])\p{Lu}\p{Ll}+/gu) || []).filter(word => !others.some(other => namedIn(word, other))).length >= MIN_LISTED_NAMES;
            const naming = (sentence) => others.some(other => namedIn(sentence, other)) && !listed(sentence);
            if (sentences.some(naming)) rest = sentences.filter((sentence, index) => !naming(sentence) && !(index && naming(sentences[index - 1]) && OUT_OF_CONTEXT.test(sentence))).join(' ');
        }
        const shownExtra = [];
        const shownImage = ctx.topic.questionImage ? ctx.topic.questionImage(item, ctx, question.type) : null;
        if (extend && named && !special && !shownImage && origin === 'article' && questionText && rest && !isSpecificText(questionText)) {
            const sentences = splitSentences(rest);
            let extended = questionText;
            let taken = 0;
            while (taken < Math.min(2, sentences.length)) {
                const next = leakFree(censorText(sentences[taken]));
                if (!next || censoredShare(next) > MAX_USABLE_CENSORED_SHARE || `${extended} ${next}`.length > MAX_EXTENDED_LENGTH || unreadable(`${extended} ${next}`)) break;
                extended = `${extended} ${next}`;
                taken += 1;
                if (isSpecificText(next)) break;
            }
            if (taken && isSpecificText(extended)) {
                questionText = extended;
                shownExtra.push(...sentences.slice(0, taken));
                rest = sentences.slice(taken).join(' ');
            }
        }
        // Víc z úvodu článku přímo v otázce (rich): další věty za popisem, každá zakrytá jako popis a s poslední pojistkou (leakFree);
        // věta, která jen říká údaj z nápovědy Fakta (stripFactSentences), nečitelná věta (moc zakrytých míst) nebo věta s jiným jménem
        // odpovědi se přeskočí, věta bez souvislosti hned po přeskočené („Jeho…“, „Tam…“) také. Nejvýš RICH_TEXT_SENTENCES vět a celkem
        // RICH_TEXT_LENGTH znaků, vždy celé věty; co zbude, je nápověda Další věty (nejvýš tři věty do ~420 znaků jako dřív)
        // textMax = kratší text pro hru s časem na odpověď (shortenText); věty, které se nevešly, zůstanou v nápovědě Další věty
        const shortened = shortenText(questionText, textMax);
        questionText = shortened.text;
        const richMax = textMax ? Math.min(textMax, RICH_TEXT_LENGTH) : RICH_TEXT_LENGTH;
        if (rich && extend && named && !special && !shownImage && origin === 'article' && questionText && rest && !shortened.left) {
            const sentences = splitSentences(rest);
            const facts = ctx.topic.facts(item, ctx, question.type);
            const left = [];
            let added = 0;
            let skipped = false;
            let full = false;
            for (const sentence of sentences) {
                // Kratší text (textMax): dlouhá věta se jen přeskočí a zkusí se další; popis bez konkrétního údaje smí být o TEXT_SPARE delší
                const longest = textMax && !isSpecificText(questionText) ? richMax + TEXT_SPARE : richMax;
                const long = `${questionText} ${sentence}`.length > longest;
                full = full || added >= RICH_TEXT_SENTENCES || (long && !textMax);
                if (full || long) { skipped = skipped || long; left.push(sentence); continue; }
                const next = stripFactSentences(sentence, facts) === sentence && !(skipped && OUT_OF_CONTEXT.test(sentence)) ? leakFree(censorText(sentence)) : '';
                if (!next || censoredShare(next) > MAX_USABLE_CENSORED_SHARE || unreadable(next) || `${questionText} ${next}`.length > longest) {
                    skipped = true;
                    left.push(sentence);
                    continue;
                }
                questionText = `${questionText} ${next}`;
                shownExtra.push(sentence);
                added += 1;
                skipped = false;
            }
            rest = left.join(' ');
        }
        if (richSource) {
            // Nápověda Další věty jako dřív: nejvýš tři věty do ~420 znaků
            const kept = [];
            for (const sentence of splitSentences(rest)) {
                if (kept.length >= 3 || kept.join(' ').length + sentence.length > 420) break;
                kept.push(sentence);
            }
            rest = kept.join(' ');
        }
        const next = special || !rest ? '' : leakFree(censorText(stripFactSentences(rest, ctx.topic.facts(item, ctx, question.type))));
        const more = shortenText([shortened.left, next].filter(Boolean).join(' '), textMax).text;
        // Další věty, ve kterých zakrytá místa tvoří víc než MAX_READABLE_MASK_SHARE slov, nápovědou nejsou (počet míst v delším textu nevadí)
        const moreText = tooManyMasks(more, Infinity) ? '' : more;
        // see = věta úvodu tak, jak ji uvidí hráč (calmerTexts vybírá i věty, které popis neukázal)
        return { text, questionText, moreText, origin, extra: shownExtra, see: (value) => leakFree(censorText(value)) };
    };
    // Popis s mnoha zakrytými místy (od STARS_FROM; popis-citelnost.js) se poskládá z jiných vět úvodu: s co nejmenším počtem zakrytých míst
    // a bez vět, které po zakrytí nic neříkají („Její symbol je [***].“). Vlastní zajímavost tématu (topic.zajimavost: měny, kde se zakrývá
    // stát i měna) nahradí popis vždy. Jen zobrazení, možnosti se nemění: jméno nesprávné možnosti v nových větách se zakryje. finish =
    // zakrytí navíc, které má popis otázky (composeRound, retextRound). Vrátí texty jako buildQuestionTexts, nebo null (popis zůstane)
    const calm = Popis ? Popis.create({ contentWords: (text) => contentWords(text), outOfContext: OUT_OF_CONTEXT }) : null;
    const calmerTexts = ({ item, ctx, question, fetched, texts, finish = (value) => value, textMax = 0 }) => {
        if (!calm || !texts.see || texts.origin === 'withheld') return null;
        const named = question.type === 'name' && !question.showName && !question.match;
        const wrong = question.match ? [] : (question.choices || []).filter(choice => !choice.correct);
        const curious = ctx.topic.zajimavost ? ctx.topic.zajimavost(item, question.type) || '' : '';
        // Zajímavost, která by jmenovala odpověď nebo jinou možnost, se nepoužije
        const useCurious = Boolean(curious) && leakFreeText(hideAnswer(curious, question, item, ctx), question, item, ctx) === curious
            && !wrong.some(choice => choiceConflict(choice, { question, ctx, text: curious }));
        const starry = Popis.isStarry(texts.questionText);
        if (!useCurious && !starry) return null;
        const facts = ctx.topic.facts(item, ctx, question.type);
        const source = fetched.fallback ? [] : Popis.joinOrdinals(splitSentences((fetched.sentences || [fetched.description, fetched.more]).filter(Boolean).join(' '))).slice(0, Popis.POOL);
        const before = [texts.text.description, ...(texts.extra || [])].filter(Boolean).join(' ');
        const isShown = (sentence) => texts.origin === 'article' && before.includes(sentence);
        // Ukázaná věta zůstane přesně tak, jak ji popis zakryl (samotná se může zakrýt jinak)
        const seen = Popis.joinOrdinals(texts.questionText.split(SEEN_SENTENCES).filter(Boolean));
        const shownBefore = source.filter(isShown);
        const pool = source.map((sentence, index) => {
            const plainFacts = stripFactSentences(sentence, facts) === sentence;
            const shown = isShown(sentence);
            return { sentence, text: shown && seen.length === shownBefore.length ? seen[shownBefore.indexOf(sentence)] : finish(texts.see(sentence)), shown,
                fresh: plainFacts && !wrong.some(choice => namedIn(sentence, choice.label)), more: named && index > 0 && plainFacts };
        });
        const chosen = useCurious ? [] : calm.pick(pool, texts.questionText, textMax);
        if (!chosen) return null;
        const hide = (value) => mergeCensored(wrong.filter(choice => choiceConflict(choice, { question, ctx, text: value })).reduce((result, choice) => censorName(result, choice.label), value));
        const join = (entries) => hide(entries.map(entry => entry.text).join(' '));
        const more = calm.rest(pool, chosen);
        const moreText = more.length ? join(more) : '';
        if (useCurious) return { ...texts, questionText: curious, moreText, origin: 'zajimavost', extra: [curious] };
        return { ...texts, questionText: join(chosen), moreText, origin: 'article', extra: chosen.map(entry => entry.sentence).filter(sentence => !texts.text.description.includes(sentence)) };
    };
    // Prozrazuje fakt odpověď (nebo začíná stejným kořenem jako ona)? Takový fakt se jako nápověda nenabídne.
    // Zkratka v odpovědi rozepsaná ve faktu: kometa C/2022 E3 (ZTF) a objevitel Zwicky Transient Facility
    const spellsAcronym = (value, names) => {
        const acronyms = names.flatMap(name => String(name || '').match(/(?<![\p{L}\p{N}])\p{Lu}{3,6}(?![\p{L}\p{N}])/gu) || []).filter(word => !isRomanNumeral(word));
        if (!acronyms.length) return false;
        const initials = value.split(/[\s\-–]+/).filter(word => /^\p{Lu}/u.test(word)).map(word => word[0]).join('');
        return acronyms.some(acronym => initials.includes(acronym));
    };
    const factRevealsAnswer = (fact, names, { isGeneric = () => false, rootNames = '' } = {}) => {
        const value = String(fact.value);
        return names.length > 0 && (findLeaks(value, names, { isGeneric }).length > 0 || censorName(value, names.join(', ')).includes('[***]')
            || (Boolean(rootNames) && sharesWordRoot(value, rootNames)) || spellsAcronym(value, names)
            // Úřední jazyk: němčina u Německa (od PEOPLE_FROM; finštinu u Finska najde už zakrytí názvu)
            || censorPeople(value, names) !== value);
    };

    // --- Položky témat: místa, osobnosti, druhy, prvky… (formát data/<téma>.json) ---

    // Okruh: null = celé téma, „c:klíč“ = kategorie, jinak zvláštní okruh z dat (pole g u položky)
    const inCollection = (item, collectionId) => {
        if (!collectionId) return true;
        if (collectionId.startsWith('c:')) return item.c === collectionId.slice(2);
        return (item.g || []).includes(collectionId);
    };
    // Úrovně obtížnosti (sčítají se): known = Základní (k: 1, zná většina lidí), all = Mudrlant (i méně známé, bez expertních),
    // expert = Mudrlant Expert (všechno včetně perliček, x: 1)
    const levelOf = (item) => (item && item.k === 1 ? 1 : item && item.x ? 3 : 2);
    const TIER_LEVEL = { known: 1, all: 2, expert: 3 };
    const tierLevel = (tier) => TIER_LEVEL[tier] || 3;
    const filterItems = (items, { tier = 'expert', collection = null } = {}) =>
        items.filter(item => levelOf(item) <= tierLevel(tier) && inCollection(item, collection));

    // Nejdřív kategorie (v pořadí z tématu), potom položka v ní – jinak by převážila nejpočetnější kategorie.
    // Položka s nq (no question) je jen k učení: obrázek otázky by odpověď prozradil celý (vlajka, která je celá nápisem –
    // OSCE, РСФСР) – otázkou se stane, jen když jiná není
    // weightOf(item) = volitelná váha položky uvnitř kategorie (kalibrace obtížnosti z answer-stats.js, jen trénink bez semínka);
    // bez ní (dnešní otázky, výzvy, turnaje) se losuje rovnoměrně a se stejnými voláními rng jako dřív
    // options.balanced (trénink): kategorie se losuje podle odmocniny z počtu položek (malá kategorie – kolonie, Amerika, zkameněliny – nedostane
    // stejný podíl otázek jako velká, jinak by se její položky opakovaly dokola); bez ní rovnoměrně jako dřív (dnešní otázky, výzvy, turnaje)
    const pickItem = (allItems, rng, recentIds = [], categoryOrder = [], weightOf = null, options = {}) => {
        const pickOne = (list) => weightOf ? pickWeighted(list, weightOf, rng) : pickRandom(list, rng);
        const askable = allItems.filter(item => !item.nq);
        const pool = askable.length ? askable : allItems;
        const present = new Set(pool.map(item => item.c));
        const categoryKeys = [...categoryOrder.filter(key => present.has(key)), ...[...present].filter(key => !categoryOrder.includes(key))];
        const sizes = new Map(categoryKeys.map(key => [key, pool.filter(item => item.c === key).length]));
        const categoryKey = options && options.balanced ? pickWeighted(categoryKeys, key => Math.sqrt(sizes.get(key)), rng) : pickRandom(categoryKeys, rng);
        const inCategory = pool.filter(item => item.c === categoryKey);
        const recent = new Map(recentIds.map((id, index) => [id, index]));
        const fresh = inCategory.filter(item => !recent.has(item.q));
        if (fresh.length) return pickOne(fresh);
        // Všechno už bylo: z polovičky hrané nejdávněji, ať se hned neopakuje právě odehraná otázka
        const oldestFirst = [...inCategory].sort((a, b) => recent.get(b.q) - recent.get(a.q));
        return pickOne(oldestFirst.slice(0, Math.ceil(oldestFirst.length / 2)));
    };

    // Otisk textu (32 bitů) pro výběr „položka s nejmenším otiskem“ – stejně jako daily-quiz.js hash32
    const hashText = (text) => {
        let hash = 2166136261;
        for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
        hash ^= hash >>> 16; hash = Math.imul(hash, 0x85ebca6b); hash ^= hash >>> 13; hash = Math.imul(hash, 0xc2b2ae35); hash ^= hash >>> 16;
        return hash >>> 0;
    };
    // Dnešní otázka tématu (app.js startDaily od DAILY_STABLE_FROM): jen ze semínka dne a dat, pro všechny stejná. Asi desetina (hardShare)
    // z těžších položek (úroveň 2, vlastní los), jinak ze známých; kategorie losem ze semínka (každá stejně často, pořadí z tématu),
    // v ní položka s nejmenším otiskem (semínko + id): nová nebo odebraná položka změní výběr jen tam, kde by sama vyhrála.
    // Nezávisí na nastavení hráče, jeho úrovni, historii ani na Wikipedii.
    // rotation = { prefix, day, from } (od dne from, YYYY-MM-DD): v každé kategorii se položky střídají v pořadí podle otisku a žádná se neopakuje,
    // dokud nepřijdou všechny (pak nové pořadí). Počítá se přehráním dnů od from podle semínek (kategorie i těžká otázka se losují stejně jako bez
    // rotace), takže je to pořád stejné pro všechny; prefix = semínko bez dne. Dny před from a volání bez rotation: původní los
    const addDay = (day, count) => new Date(Date.parse(`${day}T00:00:00Z`) + count * 86400000).toISOString().slice(0, 10);
    const dailyPick = (items, { seed, categories = [], hardShare = 0.1, rotation = null } = {}) => {
        if (rotation && rotation.prefix !== undefined && rotation.day >= rotation.from) return dailyRotate(items, { categories, hardShare, ...rotation });
        return dailyPickOnce(items, { seed, categories, hardShare });
    };
    const dailyRotate = (items, { prefix, day, from, categories = [], hardShare = 0.1 }) => {
        const list = (items || []).filter(item => item && item.q);
        const poolOf = (hard) => {
            const harder = hard ? list.filter(item => levelOf(item) === 2) : [];
            const base = harder.length ? harder : list.filter(item => item.k === 1);
            const askable = base.filter(item => !item.nq);
            return askable.length ? askable : base.length ? base : list;
        };
        const hasHarder = list.some(item => levelOf(item) === 2);
        const pools = [poolOf(false), poolOf(true)];
        const keysOf = pools.map(pool => { const present = new Set(pool.map(item => item.c)); return [...categories.filter(key => present.has(key)), ...[...present].filter(key => !categories.includes(key)).sort()]; });
        const sizes = pools.map(pool => { const counts = new Map(); pool.forEach(item => counts.set(item.c, (counts.get(item.c) || 0) + 1)); return counts; });
        const used = new Map();
        for (let current = from; current <= day; current = addDay(current, 1)) {
            const seed = `${prefix}${current}`;
            const hard = createSeededRandom(`${seed}:tezka`)() < hardShare ? 1 : 0;
            const kind = hard && hasHarder ? 1 : 0;
            const keys = keysOf[kind];
            if (!keys.length) return null;
            // Kategorie podle odmocniny z počtu položek (malá, třeba kolonie, nedostane tolik otázek, aby se jejích pár položek nevracelo dokola)
            const category = pickWeighted(keys, key => Math.sqrt(sizes[kind].get(key) || 1), createSeededRandom(`${seed}:kategorie`));
            const slot = `${kind}|${category}`;
            const count = used.get(slot) || 0;
            used.set(slot, count + 1);
            if (current !== day) continue;
            const inCategory = pools[kind].filter(item => item.c === category);
            const cycle = Math.floor(count / inCategory.length);
            const order = inCategory.map(item => ({ item, hash: hashText(`${prefix}rotace|${slot}|${cycle}|${item.q}`) })).sort((a, b) => a.hash - b.hash || String(a.item.q).localeCompare(String(b.item.q)));
            return order[count % inCategory.length].item;
        }
        return null;
    };
    const dailyPickOnce = (items, { seed, categories = [], hardShare = 0.1 } = {}) => {
        const list = (items || []).filter(item => item && item.q);
        const hard = createSeededRandom(`${seed}:tezka`)() < hardShare;
        const harder = hard ? list.filter(item => levelOf(item) === 2) : [];
        const base = harder.length ? harder : list.filter(item => item.k === 1);
        const askable = base.filter(item => !item.nq);
        const pool = askable.length ? askable : base.length ? base : list;
        if (!pool.length) return null;
        const present = new Set(pool.map(item => item.c));
        const keys = [...categories.filter(key => present.has(key)), ...[...present].filter(key => !categories.includes(key)).sort()];
        const category = keys[Math.floor(createSeededRandom(`${seed}:kategorie`)() * keys.length)];
        let best = null;
        let bestHash = Infinity;
        for (const item of pool) {
            if (item.c !== category) continue;
            const value = hashText(`${seed}|${item.q}`);
            if (value < bestHash || (value === bestHash && String(item.q) < String(best.q))) { best = item; bestHash = value; }
        }
        return best;
    };

    // Řazení pro systematické procházení okruhu: podle názvu, nebo podle faktu (výška, rok…) – položky bez údaje na konec
    const collator = typeof Intl !== 'undefined' ? new Intl.Collator('cs') : null;
    const compareNames = (a, b) => collator ? collator.compare(a.n, b.n) : a.n.localeCompare(b.n);
    const sortItems = (items, sort = { by: 'name' }) => [...items].sort((a, b) => {
        if (!sort || sort.by === 'name') return compareNames(a, b);
        const va = (a.f || {})[sort.by];
        const vb = (b.f || {})[sort.by];
        if (va === undefined && vb === undefined) return compareNames(a, b);
        if (va === undefined) return 1;
        if (vb === undefined) return -1;
        return (sort.desc ? vb - va : va - vb) || compareNames(a, b);
    });

    const getCountryNames = (item, countries) => (item.co || []).map(id => countries[id] && countries[id].name).filter(Boolean);
    // Širší Evropa mezi Atlantikem a Uralem, se Špicberky, Kyprem, Kavkazem i Krétou (hrubě, jen pro zámoří a Sibiř)
    const isInEurope = (lat, lon) => lat >= 34 && lat <= 82 && lon >= -32 && lon <= 69 && !(lon > 60 && lat < 69);
    // Jasně Evropa: bez Malé Asie za Bosporem, Zakavkazska a Kazachstánu za Kaspickým mořem (pro Thrákii u Turecka)
    const isClearlyEurope = (lat, lon) => isInEurope(lat, lon) && lat >= 35
        && !(lat < 42.3 && lon > 26 && !(lat > 40.6 && lon < 29.01)) && !(lon > 40 && lat < 44) && !(lon > 50 && lat < 51.5);
    // Kontinent mimo Evropu podle polohy (jen hrubě – pro zámoří a státy na dvou kontinentech)
    const continentAt = (lat, lon) => {
        if (isInEurope(lat, lon)) return 'EU';
        if (lat > 50 && (lon > 60 || lon < -168)) return 'AS';
        if ((lon > 110 || lon < -120) && lat < 25) return 'OC';
        if (lon < -25) return lat > 13 || (lat > 11 && lon > -72) || (lat > 7 && lon < -77) ? 'NA' : 'SA';
        if (lat < 37 && lon >= -26 && (lon < 60 || lat < -5 && lon < 80) && !(lon > 34 && lat > 12) && !(lon > 25 && lat > 32)) return 'AF';
        return 'AS';
    };
    // Místa státu, který leží na dvou kontinentech nebo má zámoří (Sibiř, Ankara, Réunion, Tahiti), podle polohy;
    // stát sám podle tabulky států (Rusko je evropský stát)
    const getContinent = (item, countries) => {
        // U více států kontinent většiny (Polynésie: Oceánie, ne Severní Amerika podle USA na prvním místě), bez většiny žádný
        const known = (item.co || []).map(id => countries[id]).filter(c => c && c.continent);
        const counts = new Map();
        for (const c of known) counts.set(c.continent, (counts.get(c.continent) || 0) + 1);
        const [top, topCount] = [...counts].sort((a, b) => b[1] - a[1])[0] || ['', 0];
        const continent = known.length <= 1 ? (known[0] ? known[0].continent : '') : (topCount * 2 > known.length || top === known[0].continent && topCount * 2 === known.length ? top : '');
        if (!continent || item.c === 'stat' || item.la === undefined || item.lo === undefined) return continent;
        if (continent === 'EU') return continentAt(item.la, item.lo);
        if (continent === 'AS' && isClearlyEurope(item.la, item.lo)) return 'EU';
        return continent;
    };

    // --- Nesprávné možnosti: co nejpodobnější správné odpovědi, aby nebyla poznat na první pohled ---

    // Vzdálenost dvou míst ({ la, lo }) v kilometrech
    const distanceKm = (a, b) => {
        const rad = Math.PI / 180;
        const dLat = (b.la - a.la) * rad;
        const dLon = (b.lo - a.lo) * rad;
        const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.la * rad) * Math.cos(b.la * rad) * Math.sin(dLon / 2) ** 2;
        return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
    };
    // Body za blízkost: čím blíž, tím podobnější (města v okolí); u států jemnější stupně, ať vyhrají sousedé
    const PLACE_STEPS = [300, 1000, 2500, 6000];
    const STATE_STEPS = [300, 500, 800, 1200, 2000, 4000];
    const nearness = (km, steps = PLACE_STEPS) => {
        const index = steps.findIndex(limit => km < limit);
        return index === -1 ? 0 : steps.length - index;
    };
    // Mají položky společný okruh (šelmy, kyseliny, mechanika…)?
    const sharesGroup = (a, b) => (a.g || []).some(group => (b.g || []).includes(group));
    // Blízká doba (rok položky f.y): stejné století 3 body, sousední 2, do tří století 1; tisíc a víc let vedle sebe
    // (Spartakus a Ajman az-Zaváhirí, oba „vojevůdce“) je nápadné – takový kandidát ztrácí, i když má stejný druh (+4)
    const eraNearness = (a, b) => {
        if (a === undefined || b === undefined) return 0;
        const distance = Math.abs(centuryOf(a) - centuryOf(b));
        return distance === 0 ? 3 : distance === 1 ? 2 : distance <= 3 ? 1 : distance <= 6 ? 0 : distance <= 10 ? -2 : -5;
    };
    // --- Kultura nesprávných možností: k Číňanovi Číňané, k Angličanovi Angličané, ne jediný Evropan mezi Asiaty ---
    // Země osoby či díla (f.land) se převede na dnešní stát (historické státy na nástupce) a z něj kontinent
    const MODERN_LAND = {
        'USA': 'Spojené státy americké', 'Československo': 'Česko', 'České království': 'Česko', 'České knížectví': 'Česko', 'Čechy': 'Česko',
        'Protektorát Čechy a Morava': 'Česko', 'Předlitavsko': 'Rakousko', 'Rakouské císařství': 'Rakousko', 'Rakousko-Uhersko': 'Rakousko',
        'Habsburská monarchie': 'Rakousko', 'Rakouské arcivévodství': 'Rakousko', 'Rakouské vévodství': 'Rakousko', 'Uhersko': 'Maďarsko',
        'starověký Řím': 'Itálie', 'Starověký Řím': 'Itálie', 'Západořímská říše': 'Itálie', 'Papežský stát': 'Itálie', 'Italské království': 'Itálie',
        'Benátská republika': 'Itálie', 'Florentská republika': 'Itálie', 'Janovská republika': 'Itálie', 'Sienská republika': 'Itálie',
        'Toskánské velkovévodství': 'Itálie', 'Neapolské království': 'Itálie', 'Sicilské království': 'Itálie', 'Sardinské království': 'Itálie',
        'Milánské vévodství': 'Itálie', 'Savojské vévodství': 'Itálie', 'Italská sociální republika': 'Itálie', 'Syrakusy': 'Itálie',
        'Starověké Řecko': 'Řecko', 'Athény': 'Řecko', 'Sparta': 'Řecko', 'Théby': 'Řecko', 'Makedonské království': 'Řecko', 'Epiros': 'Řecko',
        'Byzantská říše': 'Turecko', 'Osmanská říše': 'Turecko', 'Pontské království': 'Turecko', 'Seldžucká říše': 'Turecko',
        'starověký Egypt': 'Egypt', 'Ptolemaiovský Egypt': 'Egypt', 'Egyptské království': 'Egypt', 'Egyptský ejálet': 'Egypt', 'Nová říše': 'Egypt',
        'Fátimovský chalífát': 'Egypt', 'starověké Kartágo': 'Tunisko', 'Numidské království': 'Alžírsko',
        'Anglické království': 'Spojené království', 'Anglie': 'Spojené království', 'Skotsko': 'Spojené království', 'Skotské království': 'Spojené království',
        'Wales': 'Spojené království', 'Severní Irsko': 'Spojené království', 'Království Velké Británie': 'Spojené království',
        'Spojené království Velké Británie a Irska': 'Spojené království', 'Britské impérium': 'Spojené království', 'Wessexské království': 'Spojené království',
        'Northumbrijské království': 'Spojené království', 'Mercijské království': 'Spojené království', 'Kentské království': 'Spojené království',
        'Gaelské Irsko': 'Irsko', 'Sovětský svaz': 'Rusko', 'Ruské impérium': 'Rusko', 'Ruské carství': 'Rusko', 'Kyjevská Rus': 'Ukrajina',
        'Ruská sovětská federativní socialistická republika': 'Rusko', 'Moskevské velkoknížectví': 'Rusko', 'Vladimirsko-suzdalské knížectví': 'Rusko',
        'Svatá říše římská': 'Německo', 'Pruské království': 'Německo', 'Německá říše': 'Německo', 'Německé císařství': 'Německo',
        'Výmarská republika': 'Německo', 'nacistické Německo': 'Německo', 'Západní Německo': 'Německo', 'Německá demokratická republika': 'Německo',
        'Bavorské království': 'Německo', 'Bavorské vévodství': 'Německo', 'Württemberské království': 'Německo', 'Saské království': 'Německo',
        'Saské kurfiřtství': 'Německo', 'Braniborské markrabství': 'Německo', 'Hesenské velkovévodství': 'Německo', 'Hesensko-Kasselsko': 'Německo',
        'Bádenské velkovévodství': 'Německo', 'Falcké kurfiřtství': 'Německo', 'Kolínské kurfiřtství': 'Německo', 'Nasavské vévodství': 'Německo',
        'Hamburk': 'Německo', 'Rýnský spolek': 'Německo', 'Franská říše': 'Francie', 'Karolínská říše': 'Francie', 'Západofranská říše': 'Francie',
        'Francouzské království': 'Francie', 'Lotrinské vévodství': 'Francie', 'Burgundské království': 'Francie', 'druhé Burgundské království': 'Francie',
        'Flandry': 'Belgie', 'Habsburské Nizozemí': 'Belgie', 'Nizozemské království': 'Nizozemsko', 'Spojené provincie nizozemské': 'Nizozemsko',
        'Sedmnáct provincií': 'Nizozemsko', 'Dánské království': 'Dánsko', 'Dánsko-Norsko': 'Dánsko', 'Norské království': 'Norsko',
        'Islandské společenství': 'Island', 'Portugalské království': 'Portugalsko', 'Kastilská koruna': 'Španělsko', 'Kastilské království': 'Španělsko',
        'Aragonská koruna': 'Španělsko', 'Navarrské království': 'Španělsko', 'Asturské království': 'Španělsko', 'Mallorské království': 'Španělsko',
        'Granadský emirát': 'Španělsko', 'Španělské impérium': 'Španělsko', 'Vizigóti': 'Španělsko', 'Polsko-litevská unie': 'Polsko',
        'Polské království': 'Polsko', 'Polské knížectví': 'Polsko', 'Litevské velkoknížectví': 'Litva', 'Jugoslávie': 'Srbsko',
        'Jugoslávské království': 'Srbsko', 'Socialistická federativní republika Jugoslávie': 'Srbsko', 'Království Srbů, Chorvatů a Slovinců': 'Srbsko',
        'Srbsko a Černá Hora': 'Srbsko', 'Srbské království': 'Srbsko', 'Rumunské království': 'Rumunsko', 'Valašské knížectví': 'Rumunsko',
        'Sedmihradské knížectví': 'Rumunsko', 'První bulharská říše': 'Bulharsko', 'Albánská socialistická lidová republika': 'Albánie',
        'Persie': 'Írán', 'Achaimenovská říše': 'Írán', 'Sásánovská říše': 'Írán', 'Safíovská říše': 'Írán', 'Parthská říše': 'Írán',
        'Íránské císařství': 'Írán', 'Seleukovská říše': 'Sýrie', 'Umajjovský chalífát': 'Sýrie', 'Abbásovský chalífát': 'Irák', 'Rášidský chalífát': 'Saúdská Arábie',
        'Babylonie': 'Irák', 'Novobabylonská říše': 'Irák', 'Hidžáz': 'Saúdská Arábie', 'Izraelské království': 'Izrael', 'Judské království': 'Izrael',
        'Herodovské království': 'Izrael', 'Hasmoneovské království': 'Izrael', 'Jeruzalémské království': 'Izrael', 'Mandátní Palestina': 'Izrael',
        'Čching': 'Čína', 'Ming': 'Čína', 'Jüan': 'Čína', 'Sung': 'Čína', 'Chan': 'Čína', 'Wej': 'Čína', 'Suej': 'Čína', 'Čou': 'Čína', 'Šang': 'Čína',
        'Čchin': 'Čína', 'Liou Sung': 'Čína', 'Čínská republika': 'Čína', 'Tibet': 'Čína', 'Mongolská říše': 'Mongolsko', 'Hunská říše': 'Mongolsko',
        'Britská Indie': 'Indie', 'Maurjovská říše': 'Indie', 'Guptovská říše': 'Indie', 'Mughalská říše': 'Indie', 'Maráthská říše': 'Indie',
        'Kušánská říše': 'Indie', 'Durránská říše': 'Afghánistán', 'Afghánský islámský stát': 'Afghánistán', 'Dynastie Čoson': 'Jižní Korea',
        'Silla': 'Jižní Korea', 'Korea': 'Jižní Korea', 'Vietnamská demokratická republika': 'Vietnam', 'Etiopské císařství': 'Etiopie',
        'Zululand': 'Jihoafrická republika', 'Libyjské království': 'Libye', 'Incká říše': 'Peru', 'Místokrálovství Peru': 'Peru',
        'Havajské království': 'Spojené státy americké', 'Portoriko': 'Spojené státy americké', 'Urartu': 'Arménie'
    };
    let continentByLand = new Map();
    // Aplikace a testy předají seznam států (data/countries.json), odkud se vezme kontinent
    const setCountries = (countries) => {
        registerNames(Object.values(countries || {}).filter(country => country && country.name).map(country => country.name));
        continentByLand = new Map(Object.values(countries || {}).filter(country => country && country.name).map(country => [country.name, country.continent]));
        placesByLand = new Map(Object.values(countries || {}).filter(country => country && country.name && (country.places || []).length).map(country => [country.name, country.places]));
        placePatterns.clear();
    };
    // Přídavná jména národností v popisu („český a rakouský dirigent“, „anglická rocková skupina“): když položka nemá zemi
    // v datech, je to záložní zdroj. Kmen přídavného jména → dnešní stát.
    const DEMONYMS = [
        ['americk', 'Spojené státy americké'], ['britsk', 'Spojené království'], ['anglick', 'Spojené království'], ['skotsk', 'Spojené království'],
        ['velšsk', 'Spojené království'], ['irsk', 'Irsko'], ['francouzsk', 'Francie'], ['německ', 'Německo'], ['rakousk', 'Rakousko'], ['italsk', 'Itálie'],
        ['španělsk', 'Španělsko'], ['portugalsk', 'Portugalsko'], ['nizozemsk', 'Nizozemsko'], ['holandsk', 'Nizozemsko'], ['belgick', 'Belgie'],
        ['švýcarsk', 'Švýcarsko'], ['švédsk', 'Švédsko'], ['norsk', 'Norsko'], ['dánsk', 'Dánsko'], ['finsk', 'Finsko'], ['islandsk', 'Island'],
        ['polsk', 'Polsko'], ['maďarsk', 'Maďarsko'], ['rumunsk', 'Rumunsko'], ['bulharsk', 'Bulharsko'], ['řeck', 'Řecko'], ['rusk', 'Rusko'],
        ['sovětsk', 'Rusko'], ['ukrajinsk', 'Ukrajina'], ['bělorus', 'Bělorusko'], ['česk', 'Česko'], ['československ', 'Česko'], ['slovensk', 'Slovensko'],
        ['chorvatsk', 'Chorvatsko'], ['srbsk', 'Srbsko'], ['slovinsk', 'Slovinsko'], ['bosensk', 'Bosna a Hercegovina'], ['litevsk', 'Litva'],
        ['lotyšsk', 'Lotyšsko'], ['estonsk', 'Estonsko'], ['turecký', 'Turecko'], ['tureck', 'Turecko'], ['čínsk', 'Čína'], ['japonsk', 'Japonsko'],
        ['jihokorejsk', 'Jižní Korea'], ['severokorejsk', 'Severní Korea'], ['korejsk', 'Jižní Korea'], ['tchajwansk', 'Tchaj-wan'], ['mongolsk', 'Mongolsko'],
        ['indick', 'Indie'], ['pákistánsk', 'Pákistán'], ['íránsk', 'Írán'], ['persk', 'Írán'], ['izraelsk', 'Izrael'], ['egyptsk', 'Egypt'],
        ['kanadsk', 'Kanada'], ['mexick', 'Mexiko'], ['brazilsk', 'Brazílie'], ['argentinsk', 'Argentina'], ['chilsk', 'Chile'], ['kubánsk', 'Kuba'],
        ['kolumbijsk', 'Kolumbie'], ['peruánsk', 'Peru'], ['venezuelsk', 'Venezuela'], ['uruguayjsk', 'Uruguay'], ['australsk', 'Austrálie'],
        ['novozélandsk', 'Nový Zéland'], ['jihoafrick', 'Jihoafrická republika'], ['nigerijsk', 'Nigérie'], ['keňsk', 'Keňa'], ['etiopsk', 'Etiopie'],
        ['arménsk', 'Arménie'], ['gruzínsk', 'Gruzie'], ['thajsk', 'Thajsko'], ['vietnamsk', 'Vietnam'], ['filipínsk', 'Filipíny'], ['indonésk', 'Indonésie'],
        ['saúdskoarabsk', 'Saúdská Arábie'], ['irack', 'Irák'], ['syrsk', 'Sýrie'], ['libanonsk', 'Libanon'], ['marock', 'Maroko'],
        ['alžírsk', 'Alžírsko'], ['tunisk', 'Tunisko'], ['jamajsk', 'Jamajka']
    ];
    const landFromDescription = (description) => {
        const words = String(description || '').replace(/\([^)]*\)/g, ' ').toLocaleLowerCase('cs').split(/[\s,;]+/).filter(Boolean);
        for (const word of words) {
            if (/^(?:a|i)$/u.test(word)) continue;
            // Přídavné jméno národnosti na začátku popisu; první slovo, které jím není (herec, skupina), řadu ukončí
            const part = word.split('-')[0];
            const found = /(?:ský|cký|ská|cká|ské|cké)$/u.test(word) ? DEMONYMS.filter(([stem]) => part.startsWith(stem)).sort((a, b) => b[0].length - a[0].length)[0] : undefined;
            if (!found) return '';
            return found[1];
        }
        return '';
    };
    const landCache = new WeakMap();
    // Dnešní stát (a případné další) osoby či díla: země z dat, jinak česká stopa (cz), jinak národnost z popisu
    const landsOf = (item) => {
        if (!item) return [];
        let lands = landCache.get(item);
        if (!lands) {
            const land = item.f && item.f.land;
            const list = (Array.isArray(land) ? land : String(land || '').split(', ')).map(name => MODERN_LAND[name] || name).filter(Boolean);
            // Česká stopa a národnost z popisu jen u osob a děl (mají rok narození, vzniku nebo autora); u druhů, prvků a míst by byly zavádějící
            const origin = item.f && (item.f.born !== undefined || item.f.by !== undefined || item.f.year !== undefined || item.f.from !== undefined);
            lands = [...new Set(list.length ? list.slice(0, 3) : origin ? [landFromDescription(item.d) || (item.cz === 1 ? 'Česko' : '')].filter(Boolean) : [])];
            landCache.set(item, lands);
        }
        return lands;
    };
    const landOf = (item) => landsOf(item)[0] || '';
    // Kultura jmen: skupiny států s podobnými jmény a oblasti, do kterých skupiny patří. Nesprávné možnosti se hledají napřed ve
    // stejném státě, potom v téže skupině (k Fellinimu Italové a další románské jazyky), oblasti, na kontinentu a až nakonec jinde.
    const CULTURE_GROUPS = {
        anglo: ['Spojené státy americké', 'Spojené království', 'Irsko', 'Kanada', 'Austrálie', 'Nový Zéland', 'Jihoafrická republika', 'Jamajka', 'Barbados', 'Bermudy', 'Svatá Lucie', 'Zimbabwe'],
        german: ['Německo', 'Rakousko', 'Švýcarsko', 'Lichtenštejnsko'],
        lowlands: ['Nizozemsko', 'Belgie', 'Lucembursko'],
        nordic: ['Švédsko', 'Norsko', 'Dánsko', 'Finsko', 'Island'],
        romance: ['Francie', 'Itálie', 'Španělsko', 'Portugalsko', 'Rumunsko', 'Vatikán', 'Monako', 'Malta', 'Moldavsko'],
        westslavic: ['Česko', 'Slovensko', 'Polsko'],
        eastslavic: ['Rusko', 'Ukrajina', 'Bělorusko'],
        southslavic: ['Srbsko', 'Chorvatsko', 'Slovinsko', 'Bulharsko', 'Bosna a Hercegovina', 'Černá Hora', 'Severní Makedonie', 'Kosovo'],
        hungarian: ['Maďarsko'],
        baltic: ['Litva', 'Lotyšsko', 'Estonsko'],
        greek: ['Řecko', 'Kypr', 'Albánie'],
        latam: ['Mexiko', 'Brazílie', 'Argentina', 'Chile', 'Peru', 'Kolumbie', 'Venezuela', 'Kuba', 'Ekvádor', 'Bolívie', 'Uruguay', 'Paraguay', 'Guatemala', 'Nikaragua', 'Haiti', 'Dominikánská republika', 'Kostarika', 'Panama'],
        eastasia: ['Čína', 'Japonsko', 'Jižní Korea', 'Severní Korea', 'Tchaj-wan', 'Mongolsko'],
        southeastasia: ['Thajsko', 'Vietnam', 'Filipíny', 'Malajsie', 'Indonésie', 'Myanmar', 'Kambodža', 'Singapur', 'Laos', 'Východní Timor', 'Brunej'],
        southasia: ['Indie', 'Pákistán', 'Bangladéš', 'Srí Lanka', 'Nepál', 'Bhútán', 'Maledivy'],
        arab: ['Egypt', 'Libye', 'Tunisko', 'Alžírsko', 'Maroko', 'Súdán', 'Sýrie', 'Irák', 'Saúdská Arábie', 'Libanon', 'Jordánsko', 'Kuvajt', 'Katar', 'Stát Palestina', 'Spojené arabské emiráty', 'Omán', 'Jemen', 'Bahrajn'],
        persian: ['Írán', 'Afghánistán', 'Tádžikistán'],
        turkic: ['Turecko', 'Ázerbájdžán', 'Kazachstán', 'Kyrgyzstán', 'Uzbekistán', 'Turkmenistán'],
        caucasus: ['Gruzie', 'Arménie'],
        hebrew: ['Izrael'],
        africa: ['Nigérie', 'Keňa', 'Etiopie', 'Ghana', 'Senegal', 'Kamerun', 'Uganda', 'Pobřeží slonoviny', 'Libérie', 'Burkina Faso', 'Tanzanie', 'Mali', 'Mosambik', 'Angola', 'Alžírsko', 'Svazijsko', 'Kapverdy', 'Madagaskar', 'Mauricius'],
        oceania: ['Tonga', 'Nauru', 'Samoa', 'Fidži', 'Papua Nová Guinea']
    };
    const CULTURE_AREAS = {
        west: ['anglo', 'german', 'lowlands', 'nordic', 'romance', 'westslavic', 'eastslavic', 'southslavic', 'hungarian', 'baltic', 'greek', 'latam'],
        asia: ['eastasia', 'southeastasia', 'southasia'],
        mideast: ['arab', 'persian', 'turkic', 'caucasus', 'hebrew'],
        africa: ['africa'],
        oceania: ['oceania']
    };
    // Dvě kultury mimo Evropu a Ameriku sousedí s Asií (Blízký východ, Střední Asie) – k japonskému jménu spíš korejské než švédské
    const CULTURE_NEIGHBOURS = { asia: ['mideast'], mideast: ['asia', 'africa'], africa: ['mideast'] };
    const cultureOfLand = new Map();
    for (const [group, lands] of Object.entries(CULTURE_GROUPS)) {
        const area = Object.keys(CULTURE_AREAS).find(key => CULTURE_AREAS[key].includes(group));
        for (const land of lands) if (!cultureOfLand.has(land)) cultureOfLand.set(land, { group, area });
    }
    // Stát mimo tabulku skupin se zařadí aspoň podle kontinentu z tabulky států (oblast bez skupiny)
    const CONTINENT_AREA = { EU: 'west', NA: 'west', SA: 'west', AS: 'asia', AF: 'africa', OC: 'oceania' };
    const cultureInfo = (land) => cultureOfLand.get(land) || (CONTINENT_AREA[continentByLand.get(land)] ? { group: `kontinent:${continentByLand.get(land)}`, area: CONTINENT_AREA[continentByLand.get(land)] } : null);
    // Vzdálenost dvou států: 0 stejný stát, 1 stejná skupina, 2 stejná oblast, 3 sousední oblast, 4 jiná (neznámý stát: neutrální 2,5)
    const cultureDistance = (a, b) => {
        if (a === b) return 0;
        const ca = cultureInfo(a);
        const cb = cultureInfo(b);
        if (!ca || !cb) return 2.5;
        if (ca.group === cb.group) return 1;
        if (ca.area === cb.area) return 2;
        return (CULTURE_NEIGHBOURS[ca.area] || []).includes(cb.area) ? 3 : 4;
    };
    const CULTURE_POINTS = [10, 5, 1, -3, -8];
    // Kulturní blízkost položek (osoby a díla se zemí): stát +10, skupina +5, oblast +1, sousední oblast −3, jiná −8 – víc než shoda doby
    // či směru, protože jediné čínské jméno mezi nizozemskými je poznat hned. Položka bez země nic neříká (0). Čech mezi cizinci −2.
    // Jen u položek se zemí (osoby a díla) – místa, druhy, prvky a vlajky mají vlastní pravidla. landFn = jak se zjistí země
    // (téma může místo původu osoby dosadit zemi místa: bitva, stavba).
    const cultureScore = (item, other, landFn = landsOf) => {
        const a = landFn(item);
        if (!a || !a.length) return 0;
        const b = landFn(other);
        let score = 0;
        if (b && b.length) {
            const distance = Math.min(...a.map(x => Math.min(...b.map(y => cultureDistance(x, y)))));
            const lower = Math.floor(distance);
            score += lower === distance ? CULTURE_POINTS[distance] : (CULTURE_POINTS[lower] + CULTURE_POINTS[lower + 1]) / 2;
        }
        if ((item.cz === 1) !== (other.cz === 1)) score -= 2;
        return score;
    };

    // Země položek pro výběr podle kultury: téma může položku vyjmout (culture(item, ctx) vrátí [] – místa a vlajky mají vlastní
    // pravidla, olympiády by podle pořadatele nabízely sporné hry téhož města) nebo dosadit jinou zemi (stát místa bitvy a stavby);
    // undefined = země osoby či díla (landsOf)
    const cultureLandsFor = (topic, ctx) => topic.culture ? (item) => {
        const lands = topic.culture(item, ctx);
        return lands === undefined ? landsOf(item) : [].concat(lands || []).filter(Boolean);
    } : landsOf;

    // Osoby: jiné pohlaví skoro vyřadí (jediná žena mezi muži by byla poznat hned), jinak rozhoduje doba
    const personSimilarity = (item, other) => ((item.sx === 'f') !== (other.sx === 'f') ? -20 : 0)
        + eraNearness((item.f || {}).y, (other.f || {}).y);
    // Seřadí kandidáty od nejpodobnějšího; stejně podobné náhodně (semínko), nekonečně záporné skóre vyřadí
    const rankBySimilarity = (candidates, score, rng) => shuffle(candidates, rng)
        .map(candidate => ({ candidate, value: score(candidate) }))
        .filter(entry => entry.value > -Infinity)
        .sort((a, b) => b.value - a.value)
        .map(entry => entry.candidate);
    // Z pořadí vezme první, jejichž název se ještě neobjevil; keyOf určí, co je „stejné“ (u vzorců a značek přesný zápis,
    // protože bez dolních indexů a horních indexů by H₂O a H₂O₂ i m a m² splynuly)
    const takeDistinct = (ranked, count, taken, nameOf, keyOf = normalizeAnswer) => {
        const picked = [];
        for (const candidate of ranked) {
            if (picked.length >= count) break;
            const key = keyOf(nameOf(candidate));
            if (!key || taken.has(key)) continue;
            taken.add(key);
            picked.push(candidate);
        }
        return picked;
    };

    // Je jeden název celý obsažený v druhém (Síla – Tíhová síla, Energie – Vnitřní energie, i se skloněním: Rychlost –
    // Velikost rychlosti, sokol – sokol stěhovavý)? Taková možnost by byla sporná, proto přijde na řadu až po všech
    // ostatních. Krátká slova a římské číslice
    // musí sedět přesně (Václav II. a Václav III. sporní nejsou)
    const isNamePart = (a, b) => {
        const [shorter, longer] = [normalizeAnswer(a).split(' '), normalizeAnswer(b).split(' ')].sort((x, y) => x.length - y.length);
        const matches = (word) => longer.some(other => other === word || (word.length >= 5 && other.startsWith(word.slice(0, word.length - 2))));
        return shorter.length < longer.length && shorter.every(matches);
    };

    // Dvě jména téže věci (Puskás Aréna a Stadion Ference Puskáse, Lech Poznań a Warta Poznań): jména se stejným výrazným kmenem
    // (aspoň 5 písmen bez diakritiky). Kmen se nepočítá u obecných slov druhu a zasvěcení (stadion, katedrála, Saint, svatého), běžných
    // přídavných jmen názvů (Městský, Národní), slov za předložkou místa (v Praze, nad Rýnem) a u osob u křestního jména (jen příjmení).
    // Jmenovci s jiným pořadovým číslem (Přemysl Otakar I. a II.) jsou dvě různé osoby. places = kmeny jmen měst a území, které se
    // nepočítají. Používá Dobývání (conquest.js nearDuplicate) i Řetězovka (chain.js, nesprávné možnosti).
    const NAME_STEM_SKIP = new Set([...GENERIC_NAME_WORDS, 'stadium', 'stadio', 'estadio', 'stade', 'arena', 'château', 'chateau', 'schloss', 'castello',
        'castillo', 'castle', 'palazzo', 'palacio', 'palais', 'palace', 'kathedrale', 'cathédrale', 'cathedral', 'catedral', 'cattedrale', 'basilica', 'basilique', 'kirche',
        'church', 'église', 'iglesia', 'chiesa', 'tower', 'torre', 'bridge', 'brücke', 'ponte', 'puente', 'museum', 'musée', 'museo', 'theatre', 'theater', 'teatro',
        'národní', 'national', 'městský', 'městská', 'městské', 'olympijský', 'olympijská', 'olympijské', 'královský', 'královská', 'královské', 'státní', 'hlavní', 'velký',
        'velká', 'velké', 'starý', 'stará', 'staré', 'nový', 'nová', 'nové', 'horní', 'dolní', 'severní', 'jižní', 'východní', 'západní', 'střední', 'svatého', 'svaté',
        'svatý', 'svatá', 'svatých', 'saint', 'sainte', 'santa', 'santo', 'sankt', 'notre', 'nuestra', 'señora', 'panny', 'marie', 'nejsvětější', 'mount', 'monte',
        'lake', 'lago', 'isola', 'island', 'insel', 'river', 'parque', 'fotbalový', 'fotbalová', 'sportovní', 'zahrada', 'památník', 'memorial', 'monument', 'univerzita',
        'university', 'kostela', 'katedrály', 'chrámu', 'hradu', 'zámku', 'paláce', 'stadionu', 'vodní', 'dílo', 'letní', 'zimní', 'circuit', 'circuito', 'autodromo',
        'autódromo', 'estádio', 'international', 'municipal', 'street', 'centre', 'center', 'centrum', 'garden', 'gardens', 'square', 'piazza', 'plaza', 'grand', 'great',
        'royal', 'památka', 'skály', 'vysočina', 'rašeliniště', 'rašeliny', 'jeskyně', 'propast', 'údolí', 'soutěska', 'vrchoviště'].map(word => normalizeAnswer(word)).filter(word => word.length >= 5).map(word => word.slice(0, 5)));
    const NAME_PLACE_PREPOSITIONS = new Set(['v', 've', 'na', 'nad', 'pod', 'u', 'z', 'ze', 'do', 'pri', 'mezi', 'in', 'de', 'di', 'du', 'am', 'an', 'im', 'of', 'upon', 'sur']);
    const nameStemMemo = new Map();
    const nameStems = (label, person = false) => {
        const key = `${person ? 1 : 0}\u0001${label}`;
        if (!nameStemMemo.has(key)) {
            const words = normalizeAnswer(label).split(' ').filter(Boolean).filter((word, i, all) => !(i > 0 && NAME_PLACE_PREPOSITIONS.has(all[i - 1])));
            nameStemMemo.set(key, [...new Set((person ? words.slice(1) : words).filter(word => word.length >= 5 && !/\d/.test(word)).map(word => word.slice(0, 5)).filter(stem => !NAME_STEM_SKIP.has(stem)))]);
        }
        return nameStemMemo.get(key);
    };
    const nameOrdinal = (label) => (/(?<![\p{L}])([IVXLC]+)(?:\.|$)/u.exec(String(label || '')) || [])[1] || '';
    const sameNameStem = (a, b, { person = false, places = new Set() } = {}) => {
        if (person && nameOrdinal(a) && nameOrdinal(b) && nameOrdinal(a) !== nameOrdinal(b)) return false;
        const own = new Set(nameStems(a, person).filter(stem => !places.has(stem)));
        return own.size > 0 && nameStems(b, person).some(stem => !places.has(stem) && own.has(stem));
    };

    // Zmiňuje text (krátký popis položky) název jiné položky jako celek, i skloněný či jako část slova (monokarboxylová –
    // Karboxylová kyselina)? Popis „X je Y“ říká, že X je druh Y – Y by pak byla druhá správná možnost
    const normalizedWords = new Map();
    const wordsNormalized = (text) => {
        if (!normalizedWords.has(text)) normalizedWords.set(text, normalizeAnswer(text).split(' ').filter(Boolean));
        return normalizedWords.get(text);
    };
    const mentionsName = (text, name) => {
        const words = wordsNormalized(name);
        if (!text || !words.length || (words.length === 1 && words[0].length < 5)) return false;
        const textWords = wordsNormalized(text);
        const stems = words.map(word => word.length >= 5 ? word.slice(0, word.length - 2) : word);
        const fits = (textWord, stem) => stem.length < 4 ? textWord === stem : textWord.startsWith(stem) || (stem.length >= 6 && textWord.includes(stem));
        return textWords.some((_, start) => stems.every((stem, i) => textWords[start + i] !== undefined && fits(textWords[start + i], stem)));
    };
    // Nadřazený pojem položky (Organická kyselina k Mastné kyselině, Elementární částice k Mionu): v popisu položky přímo,
    // nebo v popisu pojmu, který popis položky zmiňuje (mastná → monokarboxylová → karboxylová kyselina → organická kyselina)
    const broaderTerms = (item, items) => {
        if (!item.d) return () => false;
        const mentioned = items.filter(other => other.c === item.c && other.q !== item.q && other.d && mentionsName(item.d, other.n));
        return (other) => mentionsName(item.d, other.n) || mentioned.some(middle => middle.q !== other.q && mentionsName(middle.d, other.n));
    };

    // Nesprávné možnosti názvu: položky stejné kategorie seřazené podle podobnosti. Základ dá jádro – stejně známé
    // (ke známé odpovědi známé možnosti) a stejného typu (k anglickému králi angličtí králové, k průlivu průlivy);
    // zbytek přidá téma funkcí similarity(other) – blízká místa, stejné století a pohlaví, stejná čeleď…
    // Náhoda ve výběru: z podobně dobrých kandidátů se losuje, ať se u téže položky možnosti střídají; menší než nejmenší
    // rozdíl vah (stejný typ +4 proti známosti 3), takže los nepřehlasuje podobnost
    const CHOICE_JITTER = 0.9;
    // Pod touto hodnotou je kandidát jen nouzová možnost (téma ho srazilo, třeba region jiného státu)
    const CHOICE_FLOOR = -20;
    // culture(item) = země položky pro výběr podle kultury (výchozí landsOf; téma může zvolit jinou, např. zemi místa bitvy)
    // --- Dvě možnosti, na které sedí stejný popis („Takové věci se nesmí nikdy stát“) ---
    // Boson W a Boson Z mají na Wikipedii společný článek „Bosony W a Z“ (přesměrování, pole w ze scripts/build-clanky.mjs): úvod
    // článku sedí na obě, mezi možnostmi jedné otázky by byly dvě správné. Stejně položka ze společného článku jiné položky
    // („Romulus a Remus“ a Remus). sameArticle(a, b) = stejný článek (t nebo w po přesměrování), nebo článek jedné je „X a Y“
    // a jméno druhé v něm je
    // Klíč článku i s upřesněním v závorce a diakritikou (Katedrála Notre-Dame (Paříž) a (Chartres), Miltiades a Miltiadés jsou různé články)
    const articleKey = (item) => String((item && (item.w || item.t)) || '').replace(/#.*$/, '').toLowerCase().replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
    const JOINT_TITLE = /\s(?:a|i|and|und|et|&)\s/iu;
    const nameTokens = (text) => normalizeAnswer(String(text || '').replace(/\[\*\*\*\]/g, ' ')).split(' ').filter(Boolean);
    // Slovo jména v textu i skloněné (Boson – Bosony, Gluon – gluony); krátké (W, Z, II) jen celé
    const tokenFits = (word, words) => words.some(other => other === word
        || (word.length >= 4 && other.length <= word.length + 3 && other.startsWith(word.slice(0, Math.max(4, word.length - 2)))));
    // Všechna slova jména jsou v textu (zakrytá místa [***] se nepočítají)
    const namedIn = (text, name) => {
        const words = nameTokens(text);
        const own = nameTokens(name);
        return own.length > 0 && words.length > 0 && own.every(word => tokenFits(word, words));
    };
    // Společný článek: jméno druhé položky je celou částí názvu („Romulus a Remus“ – Remus), ne jen podobné slovo (Grenadiny – Grenada)
    // Výpočty pro položku jednou (výběr možností porovnává položku s celou kategorií): klíč článku, části společného článku, slova jména
    const articleCache = new WeakMap();
    const articleInfo = (item) => {
        let info = articleCache.get(item);
        if (!info) {
            const title = stripBrackets(String(item.w || item.t || ''));
            info = { key: articleKey(item), name: nameTokens(item.n),
                parts: JOINT_TITLE.test(title) ? title.split(/\s*,\s*|\s+(?:a|i|and|und|et|&)\s+/iu).map(nameTokens).filter(part => part.length) : [] };
            articleCache.set(item, info);
        }
        return info;
    };
    const jointWith = (a, b) => {
        const { parts } = articleInfo(a);
        if (!parts.length) return false;
        const own = articleInfo(b).name;
        return parts.some(part => part.length === own.length && part.every(word => tokenFits(word, own)) && own.every(word => tokenFits(word, part)));
    };
    // Druh a jeho zástupce nejsou spolu mezi možnostmi, popis sedí na oba (antibiotikum × penicilin, avantgarda × kubismus)
    const PART_OF = { Q12187: ['Q12190'], Q102932: ['Q42934', 'Q6034', 'Q131221', 'Q39427', 'Q80113', 'Q207103'], Q483654: ['Q191057'] };
    const isPartOf = (a, b) => (PART_OF[a.q] || []).includes(b.q);
    const sameArticle = (a, b) => {
        if (!a || !b || a === b || (a.q && a.q === b.q) || typeof a !== 'object' || typeof b !== 'object') return false;
        if (isPartOf(a, b) || isPartOf(b, a)) return true;
        const key = articleInfo(a).key;
        return Boolean(key && key === articleInfo(b).key) || jointWith(a, b) || jointWith(b, a);
    };
    // Nesprávná možnost, na kterou sedí to, co hráč vidí: její jméno v popisu či dalších větách nezakryté, popis je přesně její krátký
    // popis z Wikidat (záložní popis), nebo je to položka téhož článku jako správná odpověď
    // sameText: false = stejný krátký popis není střet (Kvíz dne a Dnešní otázky, composeRound daily: možnosti se tam vybírají jen podle
    // krátkého popisu, takže by vypadly právě ty nejpodobnější – Saturn a Mars u Neptuna; hráč vidí úvod článku nebo rozlišující údaj)
    const choiceConflict = (choice, { question, item, ctx, text = '', sameText = true }) => {
        if (!choice || choice.correct || question.match) return false;
        const other = ctx && ctx.byId ? ctx.byId.get(choice.id) : null;
        if (other && item && sameArticle(item, other)) return true;
        if (text && namedIn(text, choice.label)) return true;
        return Boolean(sameText && other && other.d && text && normalizeAnswer(other.d) === normalizeAnswer(text));
    };
    // Náhrada nesprávné možnosti, na kterou sedí popis: položka stejné kategorie co nejpodobnější té vyřazené (similarity tématu),
    // u států jiný stát stejného kontinentu; bez střetu s ostatními možnostmi i s popisem. Pořadí možností zůstane. Vrátí novou otázku,
    // nebo null, když náhrada nejde
    // accept(položka) = smí položka být nesprávnou možností (rozlišující údaj ji vyvrací: uniqueChoices)
    const replaceConflicts = ({ question, item, ctx, text, rng, sameText = true, accept = () => true }) => {
        const conflicts = (question.choices || []).filter(choice => choiceConflict(choice, { question, item, ctx, text, sameText }));
        if (!conflicts.length) return question;
        const choices = [...question.choices];
        const inUse = new Set(choices.map(choice => choice.id));
        const labels = new Set(choices.map(choice => normalizeAnswer(choice.label)));
        for (const conflict of conflicts) {
            const other = ctx.byId ? ctx.byId.get(conflict.id) : null;
            let pool;
            if (other) {
                const score = (candidate) => (ctx.topic && ctx.topic.similarity ? ctx.topic.similarity(other, candidate, ctx) || 0 : 0) + (candidate.k === other.k ? 1 : 0) + (candidate.ty && candidate.ty === other.ty ? 2 : 0) + rng() * 0.5;
                pool = ctx.items.filter(candidate => candidate.c === other.c && !candidate.nq && candidate.q !== item.q)
                    .map(candidate => ({ id: candidate.q, label: candidate.n, ref: candidate, value: score(candidate) })).sort((a, b) => b.value - a.value);
            } else if (ctx.countries && ctx.countries[conflict.id]) {
                const continent = ctx.countries[conflict.id].continent;
                pool = shuffle(Object.entries(ctx.countries).filter(([, country]) => country.continent === continent).map(([id, country]) => ({ id, label: country.name })), rng);
            } else return null;
            const pick = pool.find(candidate => !inUse.has(candidate.id) && !labels.has(normalizeAnswer(candidate.label))
                && !choices.some(choice => choice.id !== conflict.id && candidate.ref && ctx.byId.get(choice.id) && sameArticle(candidate.ref, ctx.byId.get(choice.id)))
                && !(candidate.ref && isNamePart(item.n, candidate.label)) && (!candidate.ref || accept(candidate.ref))
                && !choiceConflict({ id: candidate.id, label: candidate.label, correct: false }, { question, item, ctx, text, sameText }));
            if (!pick) return null;
            choices[choices.indexOf(conflict)] = { ...conflict, id: pick.id, label: pick.label };
            inUse.add(pick.id);
            labels.add(normalizeAnswer(pick.label));
        }
        return { ...question, choices };
    };

    const buildItemChoices = (item, items, rng, similarity = () => 0, culture = landsOf) => {
        // Ke známé odpovědi známá možnost váží víc – jinak by známá odpověď mezi samými neznámými byla nápadná
        const tier = (other) => other.k !== item.k ? 0 : item.k === 1 ? 3 : 2;
        // Společné okruhy (stejná doba, země, žánr): drobný bonus za každý, nejvýš tři
        const groupBonus = (other) => Math.min(3, (item.g || []).filter(group => (other.g || []).includes(group)).length) * 0.8;
        // Druh (tenista, malířka, hlavní město) je vidět u otázky – nesprávná možnost jiného druhu by byla poznat hned
        const broader = broaderTerms(item, items);
        const score = (other) => tier(other) + (item.ty && other.ty === item.ty ? 4 : 0) + (similarity(other) || 0) + cultureScore(item, other, culture) + groupBonus(other)
            - (isNamePart(item.n, other.n) || broader(other) ? 100 : 0) + rng() * CHOICE_JITTER;
        // Možnost, jejíž název je přijímanou odpovědí správné položky (nebo naopak), by byla druhá správná: Katedrála Notre-Dame
        // (Paříž) u katedrály v Rouenu, jejíž článek se jmenuje Katedrála Notre-Dame (Rouen)
        const namesOf = (other) => [other.n, displayName(other.t || '')].map(normalizeAnswer).filter(Boolean);
        const ownNames = new Set(namesOf(item));
        // Položka téhož článku (Boson W k Bosonu Z) by měla stejný popis: mezi možnostmi není, ani dvě takové mezi sebou
        const entries = shuffle(items.filter(other => other.c === item.c && other.q !== item.q && !namesOf(other).some(name => ownNames.has(name)) && !sameArticle(item, other)), rng)
            .map(candidate => ({ candidate, value: score(candidate) }))
            .filter(entry => entry.value > -Infinity)
            .sort((a, b) => b.value - a.value);
        const taken = new Set([normalizeAnswer(item.n)]);
        // Prochází se jen do třetí možnosti: porovnat každého s každým by u sedmi set položek trvalo na telefonu znatelně dlouho
        const apart = [];
        let distractors = [];
        for (const { candidate } of entries) {
            if (distractors.length === 3) break;
            if (apart.some(other => sameArticle(other, candidate))) continue;
            apart.push(candidate);
            distractors.push(...takeDistinct([candidate], 1, taken, other => other.n));
        }
        // Ke známé položce aspoň jedna známá možnost, i když ze stejné země jsou jen méně známé (jinak by známá odpověď mezi
        // samými neznámými byla nápadná): nahradí nejhorší z vybraných nejlepší známou ze stejné oblasti kultury
        if (item.k === 1 && distractors.length === 3 && !distractors.some(other => other.k === 1)) {
            const own = culture(item) || [];
            const sameArea = (other) => !own.length || Math.min(...own.map(x => Math.min(...((culture(other) || []).map(y => cultureDistance(x, y)).concat([2.5]))))) <= 2;
            // Jen kandidát bez velké srážky (cizí stát u regionu, část názvu správné odpovědi): ten je mimo hru i tady. A jen stejného
            // druhu, je-li ho mezi vybranými dost: druh je vidět u otázky, takže známý jev mezi experimenty (Volný pád u Schrödingerovy
            // kočky) by byl poznat hned – víc než samé méně známé experimenty
            const sameKind = (other) => !item.ty || other.ty === item.ty || !distractors.every(chosen => chosen.ty === item.ty);
            const known = entries.find(entry => entry.candidate.k === 1 && entry.value > CHOICE_FLOOR && !distractors.includes(entry.candidate) && sameArea(entry.candidate)
                && sameKind(entry.candidate) && !taken.has(normalizeAnswer(entry.candidate.n)) && !distractors.slice(0, 2).some(other => sameArticle(other, entry.candidate)));
            if (known) distractors = [...distractors.slice(0, 2), known.candidate];
        }
        return shuffle([
            { id: item.q, label: item.n, correct: true },
            ...distractors.map(other => ({ id: other.q, label: other.n, correct: false }))
        ], rng);
    };

    // Nesprávné možnosti státu: nejbližší státy (distanceOf(id) = vzdálenost od hádaného místa v km, když je známá),
    // jinak státy ze stejného kontinentu
    const buildCountryChoices = (countryId, countries, rng, distanceOf = () => undefined) => {
        const correct = countries[countryId];
        const score = ([id, country]) => {
            const km = distanceOf(id);
            return (country.continent === correct.continent ? 2 : 0) + (km === undefined ? 0 : nearness(km, STATE_STEPS));
        };
        const ranked = rankBySimilarity(Object.entries(countries).filter(([id]) => id !== countryId), score, rng);
        const distractors = takeDistinct(ranked, 3, new Set([normalizeAnswer(correct.name)]), ([, country]) => country.name);
        return shuffle([
            { id: countryId, label: correct.name, correct: true },
            ...distractors.map(([id, country]) => ({ id, label: country.name, correct: false }))
        ], rng);
    };

    // Kterou jinou položku hráč napsal – ať se o ní může hned dočíst (nejdřív ze stejné kategorie)
    const findAnswerItem = (answer, item, items) => {
        const others = items.filter(other => other.q !== item.q);
        const match = others.filter(other => other.c === item.c).find(other => isAnswerMatch(answer, [other.n]))
            || others.find(other => isAnswerMatch(answer, [other.n]));
        return match ? match.q : null;
    };
    // Který jiný stát hráč napsal (u otázky „Ve kterém státě to je?“)
    const findAnswerCountry = (answer, excludeIds, countries) => {
        const match = Object.entries(countries)
            .find(([id, country]) => !excludeIds.includes(id) && isAnswerMatch(answer, [country.name, ...getCountryAliases([id])]));
        return match ? match[0] : null;
    };

    // Seznam k zopakování (klíče „téma:ID“): chyba položku přidá na začátek, správná odpověď ji odebere
    const updateMistakes = (mistakes, key, correct, max = 300) => {
        const rest = mistakes.filter(other => other !== key);
        return correct ? rest : [key, ...rest].slice(0, max);
    };

    const getCountryAliases = (countryIds = []) => COUNTRIES.filter(c => countryIds.includes(c.id)).flatMap(c => c.aliases);
    // Přijímané psané odpovědi: název, titulek článku i bez upřesnění v závorce, případně další názvy z tématu
    // Osobnost (má rok narození) se dá napsat i samým příjmením (Einstein, da Vinci) nebo s iniciálou (A. Einstein).
    // Panovníci s číslem a přízviskem (Karel IV., Alexandr Veliký) a názvy s tečkou či číslem příjmení nemají
    const NAME_PARTICLES = new Set(['z', 'ze', 'de', 'da', 'di', 'del', 'della', 'van', 'von', 'der', 'den', 'ten', 'ter', 'la', 'le', 'al', 'el', 'bin', 'ibn', 'ben', 'af', 'zu', 'dos', 'du']);
    const EPITHETS = new Set(['veliký', 'veliká', 'velký', 'velká', 'svatý', 'svatá', 'český', 'česká', 'mladší', 'starší', 'ukrutný', 'pobožný', 'dobrý', 'moudrý',
        'smělý', 'krutý', 'hrozný', 'sličný', 'spravedlivý', 'štědrý', 'zbožný', 'učený', 'slavný', 'ctihodný', 'statečný', 'nebojácný', 'prostý', 'plešatý', 'lysý',
        'rudovousý', 'dobyvatel', 'vyznavač', 'apoštol', 'mučedník', 'jr.', 'sr.', 'junior', 'senior']);
    const surnameAnswers = (item) => {
        if (!item || !item.n || !item.f || item.f.born === undefined || item.c === 'panovnik') return [];
        const words = item.n.split(/\s+/);
        if (words.length < 2 || words.length > 4 || /[\d.]/.test(item.n)) return [];
        // Čínská a korejská jména mají příjmení napřed (Mao Ce-tung, Kim Čong-un, Tchu Jou-jou): příjmením je první slovo,
        // ne rodné jméno za ním; dvoupísmenné (Li, Si) by bylo nejednoznačné
        if (words.length === 2 && /^\p{Lu}\p{Ll}{0,5}$/u.test(words[0]) && /^\p{Lu}\p{Ll}*-\p{Ll}+$/u.test(words[1])) return words[0].length >= 3 ? [words[0]] : [];
        let start = words.length - 1;
        while (start > 1 && NAME_PARTICLES.has(words[start - 1].toLowerCase())) start--;
        const surname = words.slice(start).join(' ');
        if (surname.length < 3 || CENSOR_SKIP_WORDS.has(surname.toLowerCase())) return [];
        // Přízvisko není příjmení: „mladší“ by platilo pro Agrippinu i Drusa, „Veliký“ pro Alberta i Basileia, „Česká“ pro Anežku i Marii
        const last = words[words.length - 1];
        if (/^\p{Ll}/u.test(last) || EPITHETS.has(last.toLocaleLowerCase('cs'))) return [];
        return [...new Set([surname, last, `${words[0].charAt(0)}. ${surname}`])];
    };
    const nameAnswers = (item, extra = []) => [item.n, item.t, displayName(item.t || ''), ...surnameAnswers(item), ...extra].filter(Boolean);
    const countryAnswers = (countryIds, countryNames) => [
        ...countryNames,
        ...COUNTRIES.filter(c => countryIds.includes(c.id)).flatMap(c => [c.name, ...c.aliases])
    ];

    // Nápovědy v pořadí: popis (hned) → fotka → obrazová nápověda tématu (mapa, časová osa…) → fakta; chybějící krok se vynechá
    // Body: bez nápovědy vždy 4 (i když otázka nápověd tolik nemá), každá použitá nápověda o bod méně, aspoň 1;
    // level = 1 + počet použitých nápověd
    const MAX_POINTS = 4;
    const pointsFor = (level) => Math.max(MAX_POINTS - level + 1, 1);

    // Fakt, který hráč už vidí v zadání nebo popisu („Místo: Sudoměř“ u „bitvy u Sudoměře“), nápovědu nepřidá.
    // Slovo se hledá podle kmene (začátku), ať se najde i v jiném pádě; čísla a krátká slova se neporovnávají.
    const stemOf = (word) => word.slice(0, Math.max(4, Math.ceil(word.length * 0.7)));
    // Slovo je vidět i tehdy, když z některého slova textu vychází (vorvaň → vorvaňovití, hřib → hřibovité,
    // s pohyblivým e: klouzek → klouzkovité, orel → orlovití)
    const isFactVisible = (value, text, label = '') => {
        // Rok, který už je v popisu („z roku 1980“ a fakt Rok 1980)
        if (/^\d{3,4}$/.test(String(value).trim())) return new RegExp(`(?<!\\d)${String(value).trim()}(?!\\d)`).test(text);
        // Období (882–1240, 379–395 n. l.): vidět jsou oba roky
        const range = String(value).trim().match(/^(\d{3,4})\s*[–-]\s*(\d{3,4})((?: př\.)? n\. l\.)?$/u);
        if (range) return [range[1], range[2]].every(year => isFactVisible(range[3] ? `${year}${range[3]}` : year, text, label));
        // Hodnota beze slov (4'33") je vidět, když text má stejná čísla za sebou
        if (!/\p{L}/u.test(String(value)) && /\d/.test(String(value)) && ` ${normalizeAnswer(text)} `.includes(` ${normalizeAnswer(value)} `)) return true;
        // Rok s letopočtem (680 n. l., 199 př. n. l.), který už je v textu („dne 10. října 680“, „roku 199 př. n. l.“)
        const era = String(value).trim().match(/^(\d{1,4}) (př\. )?n\. l\.$/u);
        if (era) return new RegExp(`(?<![\\d,.])${era[1]}(?![\\d]|[,.]\\d)${era[2] ? '[^.\\d]{0,12}př' : '(?!\\s*př)'}`, 'u').test(text);
        // Číslo s jednotkou, které už je v popisu („Je dlouhá 47 km“ a fakt Délka 47 km; „1 042 km²“ = „1042 km2“)
        const measure = String(value).trim().match(/^(\d[\d\s\u00a0\u202f]*(?:,\d+)?)\s*([^\d\s].*)?$/u);
        if (measure) {
            const joined = (number) => number.replace(/(\d)[\s\u00a0\u202f]+(?=\d{3}(?!\d))/gu, '$1');
            const number = joined(measure[1].trim());
            const unit = (measure[2] || '').replace(/[^\p{L}]/gu, '');
            const plain = joined(text);
            const after = unit ? `\\s*(?:${unit}(?![\\p{L}])|${unit.slice(0, 1)}\\p{L}*)` : '';
            if ((unit || number.replace(/\D/g, '').length >= 4)
                && new RegExp(`(?<![\\d,])${escapeRegExp(number)}(?![\\d]|,\\d)${after}`, 'iu').test(plain)) return true;
            if (/^[\d\s\u00a0\u202f,]+$/u.test(String(value).trim())) return false;
        }
        const haystack = normalizeAnswer(text);
        const significant = (word) => word.length >= 4 && !/^\d+$/.test(word);
        const textWords = haystack.split(' ').filter(significant);
        const rootsOf = (other) => [other.slice(0, Math.max(3, other.length - 1)), other.replace(/e([^aeiouy])$/, '$1')];
        // Krátké slovo textu jen s příponou skupiny (pes → psovití), jinak by „ps“ našlo i pstruhy
        const shortWords = haystack.split(' ').filter(word => word.length === 3 && /^\p{L}+$/u.test(word));
        const seen = (word) => haystack.includes(stemOf(word))
            || textWords.some(other => word.length <= other.length + 6 && rootsOf(other).some(root => root.length >= 3 && word.startsWith(root)))
            || shortWords.some(other => [other, other.replace(/e([^aeiouy])$/, '$1')].some(root => word.startsWith(`${root}ov`)));
        // Trojpísmenné slovo hodnoty (měď, pes) je vidět jen jako začátek odvozeného slova textu (měďnatý, psovití – ne medvěd)
        // (i slovo samo: sci-fi), a stejně odvozená delší slova (síra → sírový, stříbro → stříbrný, fluor → fluorid)
        const DERIVED = /^(?:ov|nat|it|icit|ist|ecn|id|n[yaeiu])/;
        const shortSeen = (word) => haystack.split(' ').some(other => other === word || (other.startsWith(word) && DERIVED.test(other.slice(word.length))));
        const derivedSeen = (word) => {
            const stem = word.replace(/[aeiouy]+$/, '');
            return stem.length >= 3 && haystack.split(' ').some(other => other.startsWith(stem) && DERIVED.test(other.slice(stem.length)));
        };
        // Trojpísmenné slovo hodnoty musí být vidět také (Panthera leo přidá „leo“, i když rod Panthera už hráč zná)
        // Krátké jméno (Jan, Ron, Sam) i ve skloněném tvaru (Janem Svěrákem)
        const CASE_ENDING = /^(?:a|u|e|em|ovi|ou|y|i|ov[aeiouy]|ovou|ovym)$/;
        const nameSeen = (word) => haystack.split(' ').some(other => other.startsWith(word) && CASE_ENDING.test(other.slice(word.length)));
        const shortsSeen = (part) => {
            const proper = new Set((String(part).match(/\p{Lu}\p{L}*/gu) || []).map(normalizeAnswer));
            return normalizeAnswer(part).split(' ').filter(word => word.length === 3 && !/\d/.test(word) && !PLAIN_WORDS.has(word))
                .every(word => shortSeen(word) || (proper.has(word) && nameSeen(word)));
        };
        const wordsSeen = (part) => {
            const words = normalizeAnswer(part).split(' ').filter(significant);
            if (words.length > 0 && words.every(seen) && shortsSeen(part)) return true;
            const all = normalizeAnswer(part).split(' ').filter(word => word.length >= 3 && !/\d/.test(word));
            return all.length > 0 && all.every(word => word.length === 3 ? shortSeen(word) : seen(word) || derivedSeen(word));
        };
        // Počet, který text říká se slovem z popisku faktu („hraná 18 hráči“ a Hráčů na hřišti: 18 za tým)
        const labelRoots = normalizeAnswer(label).split(' ').filter(word => word.length >= 4).map(word => word.slice(0, 4));
        const countSeen = (part) => {
            const numbers = part.match(/\d+/g) || [];
            if (!numbers.length || !labelRoots.length || normalizeAnswer(part).split(' ').some(word => significant(word))) return false;
            return numbers.every(number => [...String(text).matchAll(new RegExp(`(?<![\\d,.])${number}(?![\\d]|[,.]\\d)\\s+(\\p{L}+)`, 'gu'))]
                .some(match => labelRoots.includes(normalizeAnswer(match[1]).slice(0, 4))));
        };
        // Vlastní jméno pozná zakrývací stroj i ve skloňovaném či přídavném tvaru: „J. R. R. Tolkiena“ = John Ronald Reuel
        // Tolkien (podle příjmení), „čínský malíř“ = Čína. Seznam (Mona Lisa, Poslední večeře) je vidět, když jsou vidět všechny
        const marks = (part) => (part.match(/\[\*\*\*\]/g) || []).length;
        const before = marks(text);
        const keySeen = (part) => {
            // Klíč: poslední vlastní jméno (příjmení) a poslední slovo (Spojené státy americké → americký)
            const words = part.split(/\s+/).map(word => word.replace(/[^\p{L}\-]/gu, '')).filter(word => word.length >= 3);
            const proper = words.filter(word => /^\p{Lu}/u.test(word));
            // Poslední slovo jen jako přídavné jméno od jména (americké, britský) – obecné slovo (království) by našlo kdeco
            const last = words[words.length - 1];
            const keys = [...new Set([proper[proper.length - 1], last && /(?:sk|ck)[ýáéí]$/u.test(last) ? last : null].filter(Boolean))];
            return keys.some(key => marks(censorName(text, key)) > before);
        };
        return String(value).split(/,\s+/).every(part => wordsSeen(part) || (keySeen(part) && shortsSeen(part)) || countSeen(part));
    };
    const dropKnownFacts = (facts, text) => facts.filter(fact => !isFactVisible(fact.value, text, fact.label));

    // Osa (stáří období, tvrdost…), jejíž hodnotu už říká text otázky („před 251,9 až 201,4 miliony let“), nic nepřidá: poznáme ji podle čísel
    // v popisku hodnoty (desetinná čísla a čísla od tří číslic; jednociferná by se v textu našla náhodou). Tisíce se píšou s mezerou (11 700).
    const scaleKnown = (spec, text) => {
        if (!spec || spec.type !== 'scale') return false;
        const normalize = (value) => String(value).replace(/(\d)[ \u00a0](?=\d{3}(?!\d))/g, '$1').replace(/(\d)\.(?=\d)/g, '$1,');
        const tokens = (normalize(spec.valueLabel || '').match(/\d+(?:,\d+)?/g) || []).filter(token => token.includes(',') || token.length >= 3);
        if (!tokens.length) return false;
        const haystack = normalize(text);
        return tokens.every(token => new RegExp(`(?<![\\d,])${token}(?![\\d]|,\\d)`).test(haystack));
    };
    // Časová osa, jejíž roky už říká text otázky nebo další věty, nic nepřidá. Rok z Wikidat a rok v textu se často liší
    // o rok či dva (obraz „datovaný do roku 1516“, Wikidata 1515; narození podle jiného kalendáře), proto stačí rok v textu
    // vzdálený nejvýš YEAR_SLACK let. Bere se letopočet od 100 do 2100, který není délkou ani počtem (1515 m, 1200 obyvatel).
    // Osa bez letopočtů (blind, otázka na století) roky neukazuje, takže nápovědou zůstane.
    const YEAR_SLACK = 5;
    const YEAR_IN_TEXT = /(?<![\d,.])(\d{3,4})(?!\d|[,.]\d|\s?(?:m\b|km|cm|mm|kg|g\b|t\b|l\b|%|obyv|lidí|osob|stran|kusů|mil|tis))/g;
    const timelineKnown = (spec, text) => {
        if (!spec || spec.type !== 'timeline' || spec.blind) return false;
        const years = [...(spec.points || []), ...(spec.spans || []).flatMap(span => [span.from, span.to])].filter(year => Number.isFinite(year) && year >= 100);
        if (!years.length) return false;
        // Datum 15.10.1842 = 15. 10. 1842 (rok za tečkou data je letopočet, ne desetinné číslo)
        const dated = String(text || '').replace(/(?<!\d)(\d{1,2})\.\s?(\d{1,2})\.\s?(?=\d{3,4}(?!\d))/g, '$1. $2. ');
        const inText = [...dated.matchAll(YEAR_IN_TEXT)].map(match => Number(match[1])).filter(year => year >= 100 && year <= 2100);
        return years.every(year => inText.some(seen => Math.abs(seen - year) <= YEAR_SLACK));
    };

    // Jméno nesprávné možnosti ve faktu (u Kerberose „Sourozenci: Chiméra, Hydra“, u Dia „Děti: Athéna, Apollón“) by ji
    // vyřadilo – kdo bere sourozence, ten je mezi možnostmi nehledá. Ze seznamu hodnot (čárka, „a“) se taková jména
    // vypustí, fakt bez zbytku zmizí. Porovnává se celé jméno bez diakritiky, nejen začátek.
    const SINGULAR_LABELS = { 'Rodiče': 'Rodič', Sourozenci: 'Sourozenec', Partneři: 'Partner', Partnerky: 'Partnerka', Děti: 'Dítě', Synové: 'Syn', Dcery: 'Dcera' };
    const dropChoiceNames = (facts, labels) => {
        const hidden = new Set((labels || []).map(normalizeAnswer).filter(Boolean));
        if (!hidden.size) return facts;
        const result = [];
        for (const fact of facts) {
            const value = String(fact.value);
            const parts = value.split(/,\s+|\s+a\s+/);
            const kept = parts.filter(part => !hidden.has(normalizeAnswer(part)));
            if (!kept.length) continue;
            result.push(kept.length === parts.length ? fact : { ...fact, label: kept.length === 1 ? SINGULAR_LABELS[fact.label] || fact.label : fact.label, value: kept.join(', ') });
        }
        return result;
    };

    // Slovo nápovědy a slovo odpovědi začínají stejně (antimon × antimonit, Babylón × Babylonie, valentiniánská × Valentinianus):
    // aspoň 4 shodná písmena a víc než ~65 % kratšího slova. Hodí se pro fakta u otázky na název – prozradila by kořen jména.
    const sharesWordRoot = (text, names) => {
        const nameWords = [...new Set(normalizeAnswer(names).split(' ').filter(word => word.length >= 5))];
        const textWords = normalizeAnswer(text).split(' ').filter(word => word.length >= 4 && !/\d/.test(word));
        const common = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };
        return textWords.some(word => nameWords.some(other => { const length = common(word, other); return length >= 4 && length >= Math.min(word.length, other.length) * 0.65; }));
    };

    // Fakta na konec: čísla z Wikidat v češtině
    const formatNumber = (value) => Number(value).toLocaleString('cs-CZ');
    const formatPopulation = (value) => value >= 1e6
        ? `${(value / 1e6).toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} mil.`
        : formatNumber(value);
    // Roky v datech témat jsou astronomické: rok 0 = 1 př. n. l., −43 = 44 př. n. l. (docs/sovicka/125-roky-pred-letopoctem.md).
    // Roky dělitelné padesáti a před rokem 1000 př. n. l. i deseti jsou v datech zaokrouhlený odhad (−500 = kolem 500 př. n. l.,
    // −2510 = kolem 2510 př. n. l.), ty se ukážou, jak jsou.
    const roundBC = (number) => number > 0 && (number % 50 === 0 || (number > 1000 && number % 10 === 0));
    const eraYear = (value) => value > 0 ? value : roundBC(-value) ? -value : 1 - value;
    // Opačně: číslo roku př. n. l. z textu → rok v datech (44 → −43)
    const yearFromEra = (number) => roundBC(number) ? -number : 1 - number;
    const formatYear = (value) => value <= 0 ? `${eraYear(value)} př. n. l.` : value < 1000 ? `${value} n. l.` : String(value);
    // formats: [[klíč faktu, popisek, formátovací funkce], …] – chybějící a nulové údaje se vynechají (rok i záporný)
    const formatFacts = (item, formats, yearKeys = ['year']) => {
        const facts = [];
        for (const [key, label, format] of formats) {
            const value = (item.f || {})[key];
            const isMissing = value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)
                || (typeof value === 'number' && value <= 0 && !yearKeys.includes(key));
            if (!isMissing) facts.push({ label, value: format(value) });
        }
        return facts;
    };

    // Šířka výřezu slepé mapy ve stupních: základ podle kategorie, u velkých míst (státy, oceány, velké ostrovy,
    // dlouhé řeky) podle rozlohy nebo délky, ať se vejdou celá i se sousedstvím
    const getMapSpan = (facts, base) => {
        const sizeSpan = Math.max(facts.area ? Math.sqrt(facts.area) / 111 * 6 : 0, facts.len ? facts.len / 111 * 0.8 : 0);
        return Math.round(Math.min(Math.max(base, sizeSpan), 120));
    };

    // Slepá mapa: obrysy států bez popisků v Mercatorově zobrazení, zadaný bod uprostřed
    const mercatorY = (lat) => {
        const radians = Math.max(Math.min(lat, 85), -85) * Math.PI / 180;
        return Math.log(Math.tan(Math.PI / 4 + radians / 2)) * 180 / Math.PI;
    };
    const inverseMercatorY = (y) => Math.atan(Math.sinh(y * Math.PI / 180)) * 180 / Math.PI;
    // Zeměpisné délky obrysu (ring = [délka×10, šířka×10, …]) pro mapu se středem v délce lon: obrys přes 180. poledník (Fidži,
    // Čukotka) se rozbalí, aby body navazovaly (skok 179,9° → −179,9° by jinak nakreslil čáru přes celou mapu), a celý se posune
    // o ±360°, aby ležel co nejblíž středu mapy
    const ringLons = (ring, lon) => {
        const lons = [];
        for (let i = 0; i < ring.length; i += 2) {
            let value = ring[i] / 10;
            if (lons.length) value += Math.round((lons[lons.length - 1] - value) / 360) * 360;
            lons.push(value);
        }
        const mean = lons.reduce((sum, value) => sum + value, 0) / (lons.length || 1);
        const shift = Math.round((lon - mean) / 360) * 360;
        return shift ? lons.map(value => value + shift) : lons;
    };
    const buildBlindMap = (world, { lat, lon, spanLon, width, height, highlightIso }) => {
        const scale = width / spanLon;
        const centerY = mercatorY(lat);
        const shapes = [];
        for (const country of world.countries) {
            let path = '';
            for (const ring of country.r) {
                const lons = ringLons(ring, lon);
                let ringPath = '';
                let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
                for (let i = 0; i < ring.length; i += 2) {
                    const x = (lons[i / 2] - lon) * scale + width / 2;
                    const y = height / 2 - (mercatorY(ring[i + 1] / 10) - centerY) * scale;
                    ringPath += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
                    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
                }
                if (maxX >= 0 && minX <= width && maxY >= 0 && minY <= height) path += `${ringPath}Z`;
            }
            if (path) shapes.push({ id: country.id, d: path, highlight: Boolean(highlightIso) && country.id === highlightIso });
        }
        return shapes;
    };

    // Kolik pixelů obrysů (pobřeží a hranic) je ve výřezu slepé mapy – uvnitř velkého státu (Rusko, USA, Brazílie)
    // bývá výřez jednolitá plocha bez jediné čáry
    const visibleOutline = (world, { lat, lon, spanLon, width, height }) => {
        const scale = width / spanLon;
        const centerY = mercatorY(lat);
        let total = 0;
        for (const country of world.countries) {
            for (const ring of country.r) {
                const lons = ringLons(ring, lon);
                let px = null, py = null;
                for (let i = 0; i < ring.length; i += 2) {
                    const x = (lons[i / 2] - lon) * scale + width / 2;
                    const y = height / 2 - (mercatorY(ring[i + 1] / 10) - centerY) * scale;
                    // Úsek se počítá, když je jeho střed ve výřezu (na odhad stačí)
                    if (px !== null && (px + x) / 2 >= 0 && (px + x) / 2 <= width && (py + y) / 2 >= 0 && (py + y) / 2 <= height) total += Math.hypot(x - px, y - py);
                    px = x; py = y;
                }
            }
        }
        return total;
    };
    const inRing = (ring, x, y, step = 2) => {
        let inside = false;
        for (let i = 0, j = ring.length - step; i < ring.length; j = i, i += step) {
            const [xi, yi, xj, yj] = [ring[i], ring[i + 1], ring[j], ring[j + 1]];
            if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
    };
    // Šířka výřezu slepé mapy uvnitř velkého státu: když je výřez skoro celý pevnina a obrysů (pobřeží, hranic) v něm je
    // míň, než měří obvod mapy, mapa se oddálí (nejvýš na trojnásobek), až jsou vidět čáry, podle kterých se dá zorientovat.
    // Výřez s mořem (ostrovy, pobřeží) se nechá, jak je
    const onLand = (world, lat, lon) => world.countries.some(country => country.r.some(ring => inRing(ring, ((lon + 540) % 360 - 180) * 10, lat * 10)));
    const landShare = (world, { lat, lon, spanLon, width, height }) => {
        const scale = width / spanLon;
        let land = 0, total = 0;
        for (let i = 1; i < 6; i++) {
            for (let j = 1; j < 4; j++) {
                const x = lon + (i / 6 - 0.5) * spanLon;
                const y = mercatorY(lat) + (0.5 - j / 4) * height / scale;
                total++;
                if (onLand(world, inverseMercatorY(y), x)) land++;
            }
        }
        return land / total;
    };
    const blindMapSpan = (world, { lat, lon, spanLon, width, height }) => {
        const limit = Math.max(spanLon, Math.min(spanLon * 3, 100));
        const bare = (span) => visibleOutline(world, { lat, lon, spanLon: span, width, height }) < width + height
            && landShare(world, { lat, lon, spanLon: span, width, height }) > 0.8;
        if (!onLand(world, lat, lon)) return spanLon;
        let span = spanLon;
        while (span < limit && bare(span)) span = Math.min(span * 1.25, limit);
        return Math.round(span);
    };

    // --- Slepá mapa regionu (data/regiony.json, vlajky regionů a měst, znaky českých krajů a měst) ---
    // Celý stát s hranicemi svých krajů, spolkových zemí, provincií… a se sousedy; hledaný region zvýrazněný a tečka na něm.
    // Data jsou v Mercatorově zobrazení: x = zeměpisná délka, y = mercatorY(šířka), cesty celočíselně po q stupních, rozdílově.
    // f = rámec státu [x0, y0, x1, y1] (u Ruska chybí – celé by se nevešlo), i = regiony položek: b = rámec, p = tečka, r = obrys
    // Okraj kolem rámce; výřez kolem regionu, když se celý stát nevejde (Rusko, Chile či Kanada na nízkém širokém panelu),
    // nejširší výřez s celým státem a nejmenší výřez ve stupních
    const REGIONAL_PAD = 1.12;
    const REGIONAL_WINDOW = [40, 100];
    const REGIONAL_MAX_FIT = 130;
    const REGIONAL_MIN_SPAN = 3;
    const regionalView = (entry, target, aspect) => {
        const fit = ([x0, y0, x1, y1]) => Math.max(x1 - x0, (y1 - y0) * aspect);
        const box = target.b || [target.p[0], target.p[1], target.p[0], target.p[1]];
        if (entry.f) {
            const union = [Math.min(entry.f[0], box[0]), Math.min(entry.f[1], box[1]), Math.max(entry.f[2], box[2]), Math.max(entry.f[3], box[3])];
            // m = nejmenší výřez dat (u města se částmi desetiny stupně), jinak REGIONAL_MIN_SPAN
            const span = Math.max(fit(union) * REGIONAL_PAD, entry.m || REGIONAL_MIN_SPAN);
            if (span <= REGIONAL_MAX_FIT) return { x: (union[0] + union[2]) / 2, y: (union[1] + union[3]) / 2, span };
        }
        const span = Math.min(Math.max(fit(box) * 1.5, REGIONAL_WINDOW[0]), REGIONAL_WINDOW[1]);
        return { x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2, span };
    };
    // Čísla cest po pěti bitech ve znacích base64url (šestý bit = pokračuje další znak), znaménko v nejnižším bitu
    const REGIONAL_DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const DIGIT_VALUES = Object.fromEntries([...REGIONAL_DIGITS].map((digit, value) => [digit, value]));
    const decodeNumbers = (text) => {
        const numbers = [];
        let value = 0, shift = 1;
        for (const digit of text) {
            const chunk = DIGIT_VALUES[digit];
            value += (chunk & 31) * shift;
            if (chunk & 32) { shift *= 32; continue; }
            numbers.push(value % 2 ? -(value + 1) / 2 : value / 2);
            value = 0; shift = 1;
        }
        return numbers;
    };
    // Cesta SVG z rozdílově zapsaných prstenců (closed) či lomených čar; co je celé mimo výřez, se vynechá
    const regionalPath = (list, q, project, width, height, closed) => {
        let d = '';
        for (const text of list || []) {
            const encoded = decodeNumbers(text);
            let x = 0, y = 0, part = '';
            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
            for (let i = 0; i < encoded.length; i += 2) {
                x += encoded[i]; y += encoded[i + 1];
                const [px, py] = project(x * q, y * q);
                part += `${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)}`;
                minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py);
            }
            if (maxX >= 0 && minX <= width && maxY >= 0 && minY <= height) d += closed ? `${part}Z` : part;
        }
        return d;
    };
    // Výřez a vrstvy regionální slepé mapy: own = stát, others = sousedé, region = hledaný region (jen když ho data znají),
    // lines = hranice regionů uvnitř státu, lakes = velká jezera, rivers = řeky pro orientaci (u města, Vltava v Praze); dot = tečka na hledaném místě (v px), regionSize = delší strana
    // rámce regionu v px (malý region potřebuje kolem tečky kroužek, aby byl vidět)
    // view = { lat, lon, span } jiný výřez (přiblížení na možnosti, tlačítka +/−), others = ostatní možnosti jako šedé tečky
    const buildRegionalMap = (entry, { item, lat, lon, width, height, view: wanted = null, others = [] }) => {
        const known = item && entry.i && entry.i[item];
        const target = known || { p: [lon, mercatorY(lat)] };
        const view = wanted ? { x: wanted.lon, y: mercatorY(wanted.lat), span: wanted.span } : regionalView(entry, target, width / height);
        const scale = width / view.span;
        const project = (x, y) => [(x - view.x) * scale + width / 2, height / 2 - (y - view.y) * scale];
        const layer = (list, closed = true) => regionalPath(list, entry.q, project, width, height, closed);
        const [dotX, dotY] = project(target.p[0], target.p[1]);
        return {
            lat: inverseMercatorY(view.y), lon: view.x, span: view.span,
            layers: { others: layer(entry.o), own: layer(entry.c), region: known ? layer(known.r) : '', lines: layer(entry.l, false), lakes: layer(entry.w), rivers: layer(entry.v, false) },
            dot: { x: dotX, y: dotY },
            others: others.map(point => { const [x, y] = project(point.lon, mercatorY(point.lat)); return { x, y }; }),
            regionSize: known && known.b ? Math.max(known.b[2] - known.b[0], known.b[3] - known.b[1]) * scale : 0
        };
    };


    // Výřez slepé mapy, jak ho nakreslí visuals.js, a data, ze kterých se kreslí: 'city' (části města), 'country' (regiony
    // státu) nebo 'world' (obrysy států). regions = data/regiony.json, world = data/world.json (null = nenačtené), width a height
    // = panel v px, zoom = násobek šířky výřezu z tlačítek +/− (2 = oddálit). Výchozí výřez: u regionu celý stát (u městské
    // části město), jinak výřez tématu kolem místa, uvnitř velkého státu oddálený, až jsou vidět hranice (blindMapSpan).
    // Přiblížení na možnosti (spec.fit) platí, jen když zabere nejvýš FIT_SHARE výchozího výřezu; oddálená mapa přejde
    // za rámcem dat na hrubší data (město → stát → svět).
    const COVER_FACTOR = 1.6;
    const mapExtent = (spec, { regions = null, world = null, width = 360, height = 224, zoom = 1 } = {}) => {
        const aspect = width / height;
        const regional = spec.regional || null;
        const country = regional && regions && regions.countries ? regions.countries[regional.country] || null : null;
        const city = regional && regional.city && regions && regions.cities ? regions.cities[regional.city] || null : null;
        const viewOf = (entry) => {
            const known = entry.i && entry.i[regional.item];
            const view = regionalView(entry, known || { p: [spec.lon, mercatorY(spec.lat)] }, aspect);
            return { lat: inverseMercatorY(view.y), lon: view.x, span: view.span };
        };
        let base = city ? viewOf(city) : country ? viewOf(country) : { lat: spec.lat, lon: spec.lon, span: spec.span };
        if (!city && !country && world && !spec.highlightIso) base = { ...base, span: blindMapSpan(world, { lat: base.lat, lon: base.lon, spanLon: base.span, width, height }) };
        const fitted = Boolean(spec.fit) && spec.fit.span <= base.span * FIT_SHARE;
        const view = fitted ? spec.fit : base;
        const span = Math.min(view.span * zoom, 360);
        const covers = (entry) => Boolean(entry) && span <= (entry.f ? Math.max(entry.f[2] - entry.f[0], (entry.f[3] - entry.f[1]) * aspect) * REGIONAL_PAD * COVER_FACTOR : REGIONAL_WINDOW[1]);
        const source = covers(city) ? 'city' : covers(country) ? 'country' : 'world';
        return { lat: view.lat, lon: view.lon, span, fitted, source, entry: source === 'city' ? city : source === 'country' ? country : null };
    };

    // --- Časová osa (historie, vědci…) ---

    const NICE_STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000];
    // Odhad šířky znaku popisku v px (písmo 11 px) a mezera mezi popisky
    const CHAR_WIDTH = 5.6;
    const LABEL_GAP = 8;
    // Značky na ose a orientační události (anchors) mají rok, jak se píše (−44 = 44 př. n. l.), ne astronomický
    const formatTick = (year) => year < 0 ? `${-year} př. n. l.` : String(year);

    // Rozvržení časové osy na šířku width: dílky s roky, pruhy období, body událostí a nejvýš tři orientační události.
    // anchors = [[rok, text, blízkost]] dodá téma (čím vyšší blízkost, tím větší přednost; světové události 0);
    // nevybere se událost, která by prozradila odpověď (hide = jméno, které se nesmí objevit), ani letopočet hádané položky
    // blind = osa bez letopočtů (nápověda u otázky na století): bez značek let a události bez roků, širší okolí,
    // ať jsou vidět známé události před i po
    const buildTimeline = ({ spans = [], points = [], hide = '', anchors: events = [], blind = false }, width, margin = 24) => {
        const years = [...spans.flatMap(span => [span.from, span.to ?? span.from]), ...points].filter(Number.isFinite);
        const min = Math.min(...years);
        const max = Math.max(...years);
        // Okolí hádaného období: polovina jeho délky na každou stranu, aspoň 40 (bez letopočtů 100) a nejvýš 300 let
        // Osa bez letopočtů širší okolí – ve starověku a raném středověku jsou známé události řidší
        const blindPad = min < -500 ? 300 : min < 1000 ? 200 : 100;
        const pad = Math.min(Math.max((max - min) * 0.5, blind ? blindPad : 40), blind ? Math.max(300, blindPad) : 300);
        const start = min - pad;
        // Do budoucnosti osa nesahá dál než pár let za dnešek
        const end = Math.min(max + pad, Math.max(max + 10, 2030));
        // Značky na kulatých letech uvnitř osy, nejvýš 5
        const tickCount = (step) => Math.floor(end / step) - Math.ceil(start / step) + 1;
        const step = NICE_STEPS.find(candidate => tickCount(candidate) <= 5) || 5000;
        const x = (year) => Math.round(margin + (year - start) / (end - start) * (width - 2 * margin));
        const ticks = [];
        if (!blind) for (let year = Math.ceil(start / step) * step; year <= end; year += step) ticks.push({ x: x(year), year, label: formatTick(year) });
        const bars = spans.map(span => ({ kind: span.kind, x: x(span.from), width: x(span.to ?? span.from + 1) - x(span.from) }));
        const own = new Set(years.map(year => (year < 0 ? -eraYear(year) : year)));
        const candidates = events
            .filter(([year, text]) => year > start && year < end && !own.has(year) && !(hide && censorName(text, hide).includes('[***]')))
            .map(([year, text, near]) => ({ x: x(year), year, label: blind ? text : `${formatTick(year)} ${text}`, near: Number(near) || 0 }));
        // Nejdřív blízké dějiny, z nich ty nejblíž středu hádaného období; každý popisek do jednoho ze dvou řádků tak,
        // aby se s žádným jiným nepřekrýval a nevyčníval z osy (šířku textu odhadneme podle počtu znaků)
        const center = x((min + max) / 2);
        const placed = [];
        for (const anchor of candidates.sort((a, b) => b.near - a.near || Math.abs(a.x - center) - Math.abs(b.x - center))) {
            if (placed.length >= 3) break;
            const textWidth = anchor.label.length * CHAR_WIDTH + 6;
            const align = anchor.x - textWidth / 2 < 4 ? 'start' : anchor.x + textWidth / 2 > width - 4 ? 'end' : 'middle';
            const left = align === 'start' ? anchor.x : align === 'end' ? anchor.x - textWidth : anchor.x - textWidth / 2;
            if (left < 2 || left + textWidth > width - 2) continue;
            const span = [left - LABEL_GAP, left + textWidth + LABEL_GAP];
            // Svislé čárky událostí nesmí splývat
            if (placed.some(other => Math.abs(other.x - anchor.x) < 14)) continue;
            const row = [0, 1].find(r => placed.filter(other => other.row === r).every(other => span[1] <= other.span[0] || span[0] >= other.span[1]));
            if (row === undefined) continue;
            placed.push({ ...anchor, row, align, span });
        }
        const anchors = placed.map(({ near, span, ...anchor }) => anchor);
        return {
            start, end, ticks, bars, points: points.map(year => ({ x: x(year), year })),
            anchors: anchors.sort((a, b) => a.x - b.x)
        };
    };

    // --- Periodická tabulka (chemie) ---

    const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
    // Skupiny prvků podle protonového čísla (polonium patří k ostatním kovům, astat k halogenům)
    const ELEMENT_FAMILIES = [
        ['alkalicke-kovy', 'alkalický kov', [3, 11, 19, 37, 55, 87]],
        ['kovy-alkalickych-zemin', 'kov alkalických zemin', [4, 12, 20, 38, 56, 88]],
        ['lanthanoidy', 'lanthanoid', range(57, 71)],
        ['aktinoidy', 'aktinoid', range(89, 103)],
        ['halogeny', 'halogen', [9, 17, 35, 53, 85, 117]],
        ['vzacne-plyny', 'vzácný plyn', [2, 10, 18, 36, 54, 86, 118]],
        ['polokovy', 'polokov', [5, 14, 32, 33, 51, 52]],
        ['nekovy', 'nekov', [1, 6, 7, 8, 15, 16, 34]],
        ['prechodne-kovy', 'přechodný kov', [...range(21, 30), ...range(39, 48), ...range(72, 80), ...range(104, 112)]],
        ['ostatni-kovy', 'nepřechodný kov', [13, 31, 49, 50, 81, 82, 83, 84, 113, 114, 115, 116]]
    ];
    const elementFamily = (z) => {
        const family = ELEMENT_FAMILIES.find(([, , list]) => list.includes(z));
        return family ? { key: family[0], label: family[1] } : null;
    };
    // Místo prvku v tabulce s 18 sloupci: perioda, sloupec (= skupina) a řádek na obrázku;
    // lanthanoidy a aktinoidy jsou ve dvou řádcích pod tabulkou (řádek 9 a 10)
    const PERIOD_ENDS = [2, 10, 18, 36, 54, 86, 118];
    const periodicPosition = (z) => {
        const period = PERIOD_ENDS.findIndex(end => z <= end) + 1;
        if (period < 1) return null;
        const index = z - (period === 1 ? 1 : PERIOD_ENDS[period - 2] + 1);
        if (period === 1) return { period, row: 1, col: z === 1 ? 1 : 18 };
        if (period <= 3) return { period, row: period, col: index < 2 ? index + 1 : index + 11 };
        if (period <= 5) return { period, row: period, col: index + 1 };
        if (index < 2) return { period, row: period, col: index + 1 };
        if (index <= 16) return { period, row: period + 3, col: index + 1, fBlock: true };
        return { period, row: period, col: index - 13 };
    };

    // Století roku: 1346 → 14, 1300 → 13, −44 → −1 (1. století př. n. l.)
    const centuryOf = (year) => year > 0 ? Math.ceil(year / 100) : -Math.ceil(-year / 100) || -1;
    const centuryLabel = (century) => century > 0 ? `${century}. století` : `${-century}. století př. n. l.`;

    // Série = počet po sobě jdoucích dní se správnou odpovědí, dnešek se počítá, jen pokud už je odehraný
    // frozen = dny zachráněné ochranou série (rewards.js): série přes ně pokračuje, do délky se nepočítají
    const computeStreak = (dailyResults, todayKey, frozen = null) => {
        const saved = frozen instanceof Set ? frozen : new Set(frozen || []);
        let day = dailyResults[todayKey] ? todayKey : shiftDayKey(todayKey, -1);
        let streak = 0;
        for (let guard = 0; guard < 4000; guard++) {
            if (dailyResults[day] && dailyResults[day].correct) streak++;
            else if (!saved.has(day)) break;
            day = shiftDayKey(day, -1);
        }
        return streak;
    };

    const buildShareText = ({ appName, topic, dayKey, result, streak, url }) => {
        // Použité nápovědy z dostupných (levelCount = 1 + počet nápověd otázky)
        const levels = `${result.hintLevel - 1}/${(result.levelCount || result.hintLevel) - 1}`;
        const outcome = result.correct
            ? `✅ ${formatPoints(result.points)} · nápovědy ${levels}`
            : `❌ tentokrát ne · nápovědy ${levels}`;
        return [
            `${appName} · ${topic.emoji} ${topic.title} · ${formatDayKey(dayKey)}`,
            outcome,
            `🔥 Série: ${streak}`,
            url
        ].filter(Boolean).join('\n');
    };

    // Dlaždice (podle šablony s {z}/{x}/{y}), které pokryjí výřez width × height se zadaným bodem uprostřed
    const getTileLayout = (lat, lon, zoom, width, height, template = SATELLITE_TILES) => {
        const scale = TILE_SIZE * 2 ** zoom;
        const sin = Math.min(Math.max(Math.sin(lat * Math.PI / 180), -0.9999), 0.9999);
        const centerX = (lon + 180) / 360 * scale;
        const centerY = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale;
        const left = centerX - width / 2;
        const top = centerY - height / 2;
        const tileCount = 2 ** zoom;
        const tiles = [];
        for (let tx = Math.floor(left / TILE_SIZE); tx <= Math.floor((left + width) / TILE_SIZE); tx++) {
            for (let ty = Math.floor(top / TILE_SIZE); ty <= Math.floor((top + height) / TILE_SIZE); ty++) {
                if (ty < 0 || ty >= tileCount) continue;
                tiles.push({
                    url: template.replace('{z}', zoom).replace('{x}', ((tx % tileCount) + tileCount) % tileCount).replace('{y}', ty),
                    left: Math.round(tx * TILE_SIZE - left),
                    top: Math.round(ty * TILE_SIZE - top)
                });
            }
        }
        return tiles;
    };

    // --- Postup hráče: zkušenosti (XP), úrovně, tituly a mistrovství témat ---

    const MAX_LEVEL = 100;
    // Kolik XP je potřeba celkem na každou úroveň. Zpočátku to jde rychle (úroveň 2 po pár otázkách), pak čím dál pomaleji:
    // celkem 330 000 XP na úroveň 100 = asi 15 000 otázek při průměru ~22 XP na otázku. Hodnoty jsou zaokrouhlené
    // (na 10, 50, 100, 500, 1 000 XP podle velikosti), ať se v tabulce dobře čtou.
    const LEVEL_XP_TOTAL = 330000;
    const niceXp = (value) => value < 500 ? Math.round(value / 10) * 10 : value < 2000 ? Math.round(value / 50) * 50
        : value < 10000 ? Math.round(value / 100) * 100 : value < 50000 ? Math.round(value / 500) * 500 : Math.round(value / 1000) * 1000;
    const LEVEL_XP = (() => {
        const linear = 60;
        const quad = (LEVEL_XP_TOTAL - linear * (MAX_LEVEL - 1)) / ((MAX_LEVEL - 1) * (MAX_LEVEL - 1));
        return Array.from({ length: MAX_LEVEL }, (_, index) => index === 0 ? 0 : niceXp(linear * index + quad * index * index));
    })();
    const AVERAGE_XP_PER_QUESTION = 22;
    const xpForLevel = (level) => LEVEL_XP[Math.min(MAX_LEVEL, Math.max(1, level)) - 1];
    // Zhruba kolik otázek je třeba odehrát na danou úroveň (podle průměrných XP)
    const questionsForLevel = (level) => Math.round(xpForLevel(level) / AVERAGE_XP_PER_QUESTION);
    const levelFromXp = (xp) => {
        let level = 1;
        while (level < MAX_LEVEL && xp >= xpForLevel(level + 1)) level++;
        return level;
    };
    // level, XP v této úrovni, XP potřebné na další (0 na nejvyšší úrovni) a poměr 0–1 pro ukazatel
    const levelProgress = (xp) => {
        const level = levelFromXp(xp);
        if (level >= MAX_LEVEL) return { level, into: xp - xpForLevel(level), needed: 0, ratio: 1 };
        const base = xpForLevel(level);
        const needed = xpForLevel(level + 1) - base;
        return { level, into: xp - base, needed, ratio: Math.min(1, (xp - base) / needed) };
    };
    // 31 titulů na 100 úrovní: nový titul zhruba každé 3–4 úrovně
    const LEVEL_TITLES = [
        [1, 'Zvědavý nos'], [3, 'Čtenářská duše'], [5, 'Pozorné ucho'], [7, 'Učenlivá hlava'], [9, 'Školní naděje'], [12, 'Studijní typ'], [15, 'Zasvěcená mysl'], [18, 'Sečtělá hlava'],
        [21, 'Badatelská duše'], [24, 'Zkoumavé oko'], [27, 'Učená hlava'], [30, 'Pokladnice znalostí'], [33, 'Erudovaná mysl'], [36, 'Odborná autorita'], [39, 'Uznávaná kapacita'],
        [42, 'Expertní mozek'], [45, 'Mistrovská ruka'], [48, 'Akademická hvězda'], [52, 'Vědecká osobnost'], [56, 'Opora katedry'], [60, 'Pýcha univerzity'], [64, 'Chlouba akademie'],
        [68, 'Studnice moudrosti'], [72, 'Vševědoucí oko'], [76, 'Velemistrovský um'], [80, 'Chodící encyklopedie'], [84, 'Legenda'], [88, 'Stráž vědění'], [92, 'Orákulum'],
        [96, 'Arcimoudrá hlava'], [100, 'Mudrlant']
    ].map(([from, title]) => ({ from, title }));
    const titleForLevel = (level) => LEVEL_TITLES.filter(entry => level >= entry.from).pop().title;
    // Sovy titulů: jedenáct ilustrací icons/topics/sova-titul-1 … 11, každá patří k jednomu nebo několika po sobě jdoucím titulům;
    // číslo = úroveň prvního titulu stupně (Zvědavec 1, Učeň 7, Student 12, Znalec 18, Učenec 27, Odborník 36, Mistr 45, Docent 56, Mudrc 68,
    // Legenda 84, Mudrlant 100 – nejvyšší titul má vlastní sovu)
    const TITLE_OWL_FROM = [1, 7, 12, 18, 27, 36, 45, 56, 68, 84, 100];
    // Stupeň sovy titulu 1–11 pro úroveň
    const titleOwlTier = (level) => Math.max(1, TITLE_OWL_FROM.filter(from => level >= from).length);
    // Další titul (kdy a jaký), null na konci
    const nextTitle = (level) => LEVEL_TITLES.find(entry => entry.from > level) || null;
    // Za odpověď: správná 10 XP a 5 za každý bod (nejvýš 4 body, psaním 6), špatná 2 XP za pokus, vzdání nic;
    // za otázku v opakování karet (review) polovina
    const answerXp = ({ correct, points = 0, gaveUp = false, review = false }) => {
        const xp = correct ? 10 + 5 * points : gaveUp ? 0 : 2;
        return review ? Math.ceil(xp / 2) : xp;
    };
    const DAILY_XP = 15;
    const DAILY_ALL_XP = 50;
    const STREAK_XP_CAP = 10;
    // Bonus za správnou dnešní otázku podle série dní (2 XP za den série, nejvýš 10 dní)
    const streakXp = (streak) => 2 * Math.min(Math.max(0, streak), STREAK_XP_CAP);
    // Mistrovství tématu 0–5 hvězdiček podle počtu různých správně poznaných položek
    const MASTERY_STEPS = [5, 20, 60, 150, 300];
    const masteryStars = (known) => MASTERY_STEPS.filter(step => known >= step).length;
    const nextMastery = (known) => MASTERY_STEPS.find(step => known < step) || 0;

    // --- Odznaky: počítadla se ukládají s postupem. Odznak = skupina + stupeň (cíl); kdo splní vyšší stupeň, má i nižší.
    // value(c, x) je aktuální hodnota pro ukazatel „87 / 100“. x = { level, learned, topicStars: { téma: hvězdy }, topicCount } ---
    const EMPTY_COUNTERS = {
        answered: 0, correct: 0, noHint: 0, hardCorrect: 0, run: 0, bestRun: 0, bestStreak: 0, perfectDays: 0,
        challenges: 0, wins: 0, winRun: 0, bestWinRun: 0, created: 0, perfectChallenges: 0, dailyCorrect: 0, fixed: 0, days: 0, lastDay: '', topics: {}, topicRun: {}, topicBest: {}, tourBest: 0, tourWins: 0,
        // Odehrané zápasy turnajů, zopakované karty (review.js) a týdny se všemi splněnými cíli (goals.js)
        tourPlayed: 0, reviewed: 0, weeksDone: 0,
        // Kvíz dne (dohrané dny, nejdelší série, bez chyby), Bleskovka a Přežití (rekord, hry, hry s aspoň 10 správnými / 15 přežitými),
        // Ukaž na mapě, Odhadni a Seřaď (zodpovězené, s plnými body nebo do 10 %), sdílené obrázky, otevřené truhly a použité ochrany série
        quizDone: 0, quizBestStreak: 0, quizPerfect: 0, weekendDone: 0, weekendPerfect: 0, blitzBest: 0, survivalBest: 0, blitzGames: 0, survivalGames: 0, blitzTen: 0, survivalFifteen: 0,
        mapAnswered: 0, mapExact: 0, estimateAnswered: 0, estimateGood: 0, orderAnswered: 0, orderPerfect: 0, sharedImages: 0, chestsOpened: 0, freezesUsed: 0,
        // Časové souvislosti (time-questions.js): zodpovězené otázky
        timeAnswered: 0,
        // Tajemná otázka dne (mystery.js): vyřešené dny
        mysterySolved: 0,
        // Řetězovka dne (chain.js): dohrané dny, celé řetězy (7 článků) a celé řetězy bez Záchrany (jednou za den; po přihlášení aspoň tolik,
        // kolik jich zná server, chain_badge_counts ve schema.sql blok 36)
        chainDone: 0, chainFull: 0, chainClean: 0,
        // Zlatá otázka (gold.js): správně zodpovězené zlaté otázky
        goldCorrect: 0,
        // Boss týdne (boss.js): dohrané souboje a týdny s výhrou
        bossFights: 0, bossWins: 0,
        // Dobývání (conquest.js): vyhrané hry (1. místo ve hře, která odměnu dává)
        conquestWins: 0,
        // Kamarádské sázky (bets.js): rozhodnuté sázky a nejdelší řada vyhraných sázek (dosazuje aplikace z databáze)
        bets: 0, betBestRun: 0
    };
    const number = (value) => Number.isFinite(value) ? value : 0;
    // Barva medaile podle stupně ve skupině: bronz, stříbro, zlato, vínová a nejvyšší diamantová
    const toneFor = (index, count) => count >= 4 && index === count - 1 ? 'diamond' : count >= 4 && index === count - 2 ? 'brand'
        : index < count / 3 ? 'bronze' : index < count * 2 / 3 ? 'silver' : 'gold';
    const BADGE_GROUPS = [];
    const BADGES = [];
    // tiers: [{ goal, title, id? }]; text(goal) = popis podle cíle
    const addGroup = (id, title, icon, value, text, tiers, extra = {}) => {
        const group = { id, title, icon, badges: [], topic: extra.topic || null };
        tiers.forEach((tier, index) => {
            const badge = {
                id: tier.id || `${id}-${tier.goal}`, group: id, icon, tone: toneFor(index, tiers.length), title: tier.title, text: text(tier.goal),
                goal: tier.goal, value: (c, x) => number(value(c, x)), topic: extra.topic || null
            };
            badge.test = (c, x) => badge.value(c, x) >= badge.goal;
            group.badges.push(badge);
            BADGES.push(badge);
        });
        BADGE_GROUPS.push(group);
    };
    const T = (goal, title, id) => ({ goal, title, id });
    addGroup('odpovedi', 'Správné odpovědi', 'target', (c) => c.correct, (g) => g === 1 ? 'První správná odpověď.' : `${g} správných odpovědí.`,
        [T(1, 'První krok', 'prvni-krok'), T(10, 'Rozjezd'), T(50, 'Pětapadesátka'), T(100, 'Stovka', 'stovka'), T(250, 'Čtvrt tisíce'), T(500, 'Pětistovka'),
            T(1000, 'Tisícovka', 'tisicovka'), T(2500, 'Dva a půl tisíce'), T(5000, 'Pět tisíc'), T(10000, 'Deset tisíc')]);
    addGroup('rada', 'Správně v řadě', 'zap', (c) => c.bestRun, (g) => `${g} správných odpovědí v řadě.`,
        [T(5, 'Rozcvička'), T(10, 'Přesná muška', 'strelec'), T(25, 'Neomylné oko', 'neomylny'), T(50, 'Bez chyby'), T(100, 'Stroj'), T(200, 'Nekonečná řada')]);
    addGroup('serie', 'Série dní', 'flame', (c) => c.bestStreak, (g) => `Série ${g} dní dnešních otázek.`,
        [T(3, 'Tři dny'), T(7, 'Týden s Mudrlantem', 'tyden'), T(14, 'Dva týdny'), T(30, 'Věrný měsíc', 'mesic'), T(60, 'Dva měsíce'), T(100, 'Stovka dní'), T(200, 'Dvě stě dní'), T(365, 'Celý rok')]);
    addGroup('dny', 'Dny ve hře', 'calendar-check', (c) => c.days, (g) => `Hraj ${g} různých dní.`,
        [T(5, 'Pravidelná návštěva'), T(15, 'Věrná duše'), T(30, 'Měsíc ve hře'), T(60, 'Ostřílená hlava'), T(100, 'Sto her'), T(200, 'Služebně nejstarší'), T(365, 'Rok s Mudrlantem')]);
    addGroup('dokonale', 'Dokonalé dny', 'sun', (c) => c.perfectDays, (g) => g === 1 ? 'Všechny dnešní otázky v jednom dni.' : `${g}× všechny dnešní otázky v jednom dni.`,
        [T(1, 'Dokonalý den', 'dokonaly-den'), T(3, 'Trojka dokonalých'), T(7, 'Týden dokonalosti'), T(14, 'Dva týdny dokonalosti'), T(30, 'Hvězda dne'), T(60, 'Ikona dokonalosti')]);
    addGroup('dnes', 'Dnešní otázky', 'calendar-days', (c) => c.dailyCorrect, (g) => `${g} správných dnešních otázek.`,
        [T(10, 'Denní rutina'), T(50, 'Padesát dnů'), T(100, 'Sto dnešních'), T(250, 'Čtvrt tisíce dnešních'), T(500, 'Pět set dnešních'), T(1000, 'Tisíc dnešních')]);
    addGroup('bez-napovedy', 'Bez nápovědy', 'eye-off', (c) => c.noHint, (g) => `${g} správných odpovědí bez jediné nápovědy.`,
        [T(10, 'Čistá hlava'), T(25, 'Bez nápovědy', 'bez-napovedy'), T(100, 'Hlava bez taháku'), T(500, 'Neprůstřelná mysl'), T(1000, 'Šestý smysl'), T(2500, 'Jasnozřivá duše')]);
    addGroup('tezke', 'Těžké otázky', 'pickaxe', (c) => c.hardCorrect, (g) => `${g} správných odpovědí na těžší, méně známé otázky.`,
        [T(10, 'Do hloubky', 'do-hloubky'), T(50, 'Hlubinný průzkum'), T(200, 'Hvězda hlubin'), T(500, 'Eso hlubin'), T(1000, 'Legenda hlubin')]);
    addGroup('chyby', 'Opravené chyby', 'repeat', (c) => c.fixed, (g) => `Oprav ${g} dřívějších chyb.`,
        [T(10, 'Poučená hlava'), T(50, 'Poučení z chyb'), T(200, 'Z chyb se člověk učí'), T(500, 'Věčně zvídavá duše'), T(1000, 'Postrach chyb')]);
    addGroup('vyzvy', 'Výzvy', 'swords', (c) => c.challenges, (g) => g === 1 ? 'Dohraj první výzvu.' : `Dohraj ${g} výzev.`,
        [T(1, 'Tvář z arény', 'soupere'), T(5, 'Stálice arény'), T(25, 'Ostřílené eso'), T(100, 'Stovka výzev'), T(250, 'Ikona výzev'), T(500, 'Legenda arény')]);
    addGroup('vyhry', 'Výhry ve výzvách', 'trophy', (c) => c.wins, (g) => g === 1 ? 'Vyhraj výzvu proti jinému hráči.' : `Vyhraj ${g} výzev.`,
        [T(1, 'Vítězný typ', 'vitez'), T(5, 'Vycházející hvězda'), T(10, 'Chlouba arény', 'gladiator'), T(25, 'Hvězda arény'), T(50, 'Postrach arény'), T(100, 'Legenda vítězství')]);
    addGroup('vyhry-v-rade', 'Výhry v řadě', 'crown', (c) => c.bestWinRun, (g) => `${g} výher ve výzvách v řadě.`,
        [T(3, 'Hattrick'), T(5, 'Pětka v řadě'), T(10, 'Neporazitelná síla'), T(15, 'Nezastavitelná síla'), T(25, 'Nedotknutelná legenda')]);
    addGroup('zalozene', 'Založené výzvy', 'users', (c) => c.created, (g) => `Založ ${g} ${g === 1 ? 'výzvu' : g < 5 ? 'výzvy' : 'výzev'}.`,
        [T(1, 'Bojovná povaha'), T(10, 'Duše her'), T(50, 'Hybná síla výzev'), T(100, 'Srdce arény'), T(250, 'Legenda výzev')]);
    addGroup('perfektni-vyzvy', 'Dokonalé výzvy', 'star', (c) => c.perfectChallenges, (g) => g === 1 ? 'Všechny otázky ve výzvě správně.' : `${g}× všechny otázky ve výzvě správně.`,
        [T(1, 'Pečlivá hlava'), T(5, 'Jistá ruka'), T(25, 'Dokonalost sama'), T(50, 'Bezchybná ikona'), T(100, 'Stovka bez chyby')]);
    addGroup('uroven', 'Úrovně', 'graduation-cap', (c, x) => x.level, (g) => `Dosáhni úrovně ${g}.`,
        [T(5, 'Úroveň 5'), T(10, 'Úroveň 10', 'znalec'), T(20, 'Úroveň 20'), T(35, 'Úroveň 35', 'mudrc'), T(50, 'Úroveň 50'), T(65, 'Úroveň 65'), T(80, 'Úroveň 80'), T(100, 'Úroveň 100')]);
    addGroup('poznane', 'Poznané položky', 'book-open', (c, x) => x.learned, (g) => `Poznej ${g} různých položek.`,
        [T(100, 'Sto poznaných'), T(500, 'Pět set poznaných'), T(1000, 'Tisíc poznaných'), T(3000, 'Tři tisíce poznaných'), T(5000, 'Pět tisíc poznaných'), T(10000, 'Deset tisíc poznaných')]);
    // Všestrannost: v kolika různých tématech hráč už správně odpověděl; hvězdy mistrovství v nějakém tématu a ve všech tématech
    const starsText = (g) => `${g} ${g === 1 ? 'hvězdu' : g < 5 ? 'hvězdy' : 'hvězd'}`;
    addGroup('vsestrannost', 'Všestrannost', 'globe', (c) => Object.keys(c.topics || {}).length, (g) => `Správná odpověď v ${g} různých tématech.`,
        [T(3, 'Zvědavá hlava'), T(6, 'Všímavé oko'), T(9, 'Hlava s rozhledem'), T(12, 'Všestranný talent'), T(14, 'Renesanční osobnost', 'vsestranny')]);
    addGroup('hvezdy', 'Hvězdy mistrovství', 'star', (c, x) => Math.max(0, ...Object.values(x.topicStars || {})), (g) => `Získej ${starsText(g)} mistrovství v některém tématu.`,
        [T(1, 'První hvězda'), T(2, 'Dvě hvězdy'), T(3, 'Trojnásobná hvězda', 'hvezdar'), T(4, 'Hvězda první velikosti'), T(5, 'Špička oboru', 'mistr-oboru')]);
    addGroup('vsechna-temata', 'Mistr všech témat', 'crown', (c, x) => { const stars = Object.values(x.topicStars || {}); return x.topicCount && stars.length >= x.topicCount ? Math.min(...stars) : 0; }, (g) => `Získej ${starsText(g)} mistrovství ve všech tématech.`,
        [T(1, 'Všudypřítomná jiskra'), T(2, 'Všudypřítomný talent'), T(3, 'Hvězda všech oborů'), T(4, 'Autorita všech oborů'), T(5, 'Špička všech oborů')]);
    // Za každé téma pět stupňů podle počtu správných odpovědí v něm (medaile má ilustraci tématu)
    const TOPIC_BADGES = [
        ['zemepis', 'Zeměpis', ['Toulavá duše', 'Zcestovalá hlava', 'Hvězda výprav', 'Světová osobnost', 'Ikona zeměkoule']], ['vlajky', 'Vlajky a znaky', ['Ruka s vlajkou', 'Srdce pod vlajkou', 'Paměť erbů', 'Hlava plná vlajek', 'Ikona vlajek']],
        ['historie', 'Historie', ['Paměť dávných dnů', 'Dějepisná hlava', 'Duše starých časů', 'Svědomí dějin', 'Ikona dějin']], ['mytologie', 'Mytologie', ['Duše plná bájí', 'Hlas starých bájí', 'Zasvěcená duše', 'Miláček bohů', 'Ikona Olympu']],
        ['biologie', 'Biologie', ['Dítě přírody', 'Zelená duše', 'Srdce divočiny', 'Hlas přírody', 'Ikona živé přírody']], ['geologie', 'Geologie', ['Oko na kameny', 'Skalní duše', 'Hvězda drahokamů', 'Paměť pravěku', 'Ikona Země']],
        ['chemie', 'Chemie', ['Ruka se zkumavkou', 'Chemické eso', 'Hvězda laboratoře', 'Autorita chemie', 'Ikona prvků']], ['fyzika', 'Fyzika', ['Zvídavá mysl', 'Hlava na fyziku', 'Čistá energie', 'Hvězda vesmíru', 'Ikona vesmíru']],
        ['umeni', 'Výtvarné umění', ['Tvář z vernisáže', 'Znalecké oko', 'Duše umění', 'Hlava galerie', 'Ikona galerií']], ['architektura', 'Architektura', ['Stavitelská duše', 'Oko pro architekturu', 'Hvězda katedrál', 'Hlava velkoměsta', 'Ikona měst']],
        ['hudba', 'Hudba', ['Jemný sluch', 'Hudební duše', 'Hvězda tónů', 'Hlava plná melodií', 'Ikona symfonií']], ['literatura', 'Literatura', ['Nos v knize', 'Knižní duše', 'Hlava plná příběhů', 'Literární autorita', 'Ikona knihovny']],
        ['film', 'Film', ['Tvář z první řady', 'Filmová duše', 'Oko kamery', 'Hlava filmu', 'Ikona Hollywoodu']], ['sport', 'Sport a hry', ['Hlas z tribuny', 'Sportovní duše', 'Hvězda sportu', 'Hlava týmu', 'Ikona stadionů']],
        ['technika', 'Technika a vynálezy', ['Šikovná ruka', 'Technická hlava', 'Mozek z dílny', 'Autorita techniky', 'Ikona strojů']],
        ['jidlo', 'Jídlo a pití', ['Mlsný jazýček', 'Labužnická duše', 'Hvězda chutí', 'Nos na víno', 'Ikona kuchyně']]
    ];
    TOPIC_BADGES.forEach(([topic, label, names]) => addGroup(`tema-${topic}`, label, 'medal', (c) => (c.topics || {})[topic] || 0,
        (g) => `${g} správných odpovědí v tématu ${label}.`, [T(25, names[0]), T(100, names[1]), T(300, names[2]), T(600, names[3]), T(1000, names[4])], { topic }));
    // Zběhlost v tématu: série správných odpovědí v něm. Stupeň 12 (nebo 3 hvězdy mistrovství v tématu) odemyká vtipný doplněk Mudrlanta,
    // ostatní stupně jsou další cíle
    const SKILL_RUN = 12;
    const SKILL_STARS = 3;
    const SKILL_TITLES = {
        zemepis: 'Navigační eso', vlajky: 'Stráž u vlajky', historie: 'Živá kronika', mytologie: 'Spojka s Olympem', biologie: 'Motýlí duše', geologie: 'Havířská duše',
        chemie: 'Výbušná povaha', fyzika: 'Geniální jiskra', umeni: 'Malířská duše', architektura: 'Hlava stavby', hudba: 'Pěvecká hvězda',
        literatura: 'Básnická duše', film: 'Stálice kinosálu', sport: 'Olympijská naděje', technika: 'Hlava plná nápadů', jidlo: 'Mlsná huba'
    };
    const SKILL_RANKS = {
        zemepis: ['Živý kompas', 'Ruka na kormidle', 'Hvězda oceánů', 'Legenda výprav'], vlajky: ['Oko na vlajky', 'Vlajkové eso', 'Hlava praporů', 'Legenda praporů'],
        historie: ['Pero kroniky', 'Stráž archivu', 'Eso dějin', 'Legenda věků'], mytologie: ['Hlas od ohně', 'Třetí oko', 'Božská jiskra', 'Legenda Olympu'],
        biologie: ['Ostříží zrak', 'Hvězda mikrosvěta', 'Eso zvířecí říše', 'Legenda džungle'], geologie: ['Ruka s kladívkem', 'Nos na zlato', 'Eso minerálů', 'Legenda podzemí'],
        chemie: ['Ruka od kahanu', 'Duše laboratoře', 'Hlava na Nobelovku', 'Legenda prvků'], fyzika: ['Přesná ruka', 'Mozek plný teorií', 'Hlava pod jabloní', 'Legenda relativity'],
        umeni: ['Ruka s tužkou', 'Hvězda impresionismu', 'Eso štětce', 'Legenda umění'], architektura: ['Zednická ruka', 'Ruka s pravítkem', 'Eso projektů', 'Legenda věží'],
        hudba: ['Hlas ze sprchy', 'Srdce kapely', 'Eso pódia', 'Legenda hudby'], literatura: ['Hlava samý rým', 'Zlaté pero', 'Hvězda dramatu', 'Literární legenda'],
        film: ['Tvář z davu', 'Tvář z plakátu', 'Filmové pero', 'Hvězda Oscarů'], sport: ['Rychlé nohy', 'Tvrdá konkurence', 'Medailová jistota', 'Legenda sportu'],
        technika: ['Ruce od oleje', 'Srdce stroje', 'Patentovaná genialita', 'Legenda techniky'],
        jidlo: ['Ruka u plotny', 'Hvězda kuchyně', 'Hlava kuchyně', 'Michelinská hvězda']
    };
    TOPIC_BADGES.forEach(([topic, label]) => addGroup(`zbehly-${topic}`, `Zběhlost: ${label}`, 'medal',
        (c, x) => Math.max(((c.topicBest || {})[topic]) || 0, (((x && x.topicStars) || {})[topic] || 0) >= SKILL_STARS ? SKILL_RUN : 0),
        (g) => g === SKILL_RUN ? `${g} správných odpovědí v řadě v tématu ${label} nebo ${SKILL_STARS} hvězdy mistrovství v něm.` : `${g} správných odpovědí v řadě v tématu ${label}.`,
        [T(5, SKILL_RANKS[topic][0]), T(SKILL_RUN, SKILL_TITLES[topic], `zbehly-${topic}`), T(25, SKILL_RANKS[topic][1]), T(50, SKILL_RANKS[topic][2]), T(100, SKILL_RANKS[topic][3])], { topic }));
    // Turnaje: nejlepší umístění (1 = hrál, 2 = čtvrtfinále, 3 = semifinále, 4 = bronz, 5 = stříbro, 6 = vítěz) a vyhrané zápasy; počítadla dosazuje aplikace z databáze
    addGroup('turnaje', 'Turnaje', 'trophy', (c) => c.tourBest, (g) => ({ 1: 'Odehraj týdenní turnaj.', 2: 'Dostaň se v turnaji do čtvrtfinále.', 3: 'Dostaň se v turnaji do semifinále.', 4: 'Získej v turnaji bronz.', 5: 'Získej v turnaji stříbro.', 6: 'Vyhraj týdenní turnaj.' }[g]),
        [T(1, 'Nová tvář turnaje', 'turnaj-ucast'), T(2, 'Čtvrtfinálová naděje', 'turnaj-ctvrtfinale'), T(3, 'Semifinálová hvězda', 'turnaj-semifinale'), T(4, 'Bronz z turnaje', 'turnaj-bronz'), T(5, 'Stříbro z turnaje', 'turnaj-stribro'), T(6, 'Zlato z turnaje', 'turnaj-zlato')]);
    addGroup('turnaj-postupy', 'Vyhrané zápasy v turnajích', 'swords', (c) => c.tourWins, (g) => `${g} ${g === 1 ? 'vyhraný zápas' : 'vyhraných zápasů'} v turnajích.`,
        [T(1, 'První postup'), T(5, 'Pětkrát dál'), T(15, 'Eso turnajů'), T(30, 'Taktický mozek'), T(60, 'Legenda turnajů')]);
    // Týdenní cíle (goals.js): týdny, ve kterých hráč splnil všechny tři cíle
    addGroup('tydenni-cile', 'Týdenní cíle', 'goal', (c) => c.weeksDone, (g) => g === 1 ? 'Splň všechny tři cíle jednoho týdne.' : `${g} týdnů se všemi třemi splněnými cíli.`,
        [T(1, 'Pevná vůle', 'tydenni-cile'), T(5, 'Pět týdnů cílů'), T(10, 'Deset týdnů cílů'), T(20, 'Dvacet týdnů cílů'), T(52, 'Rok cílů')]);
    // Kvíz dne (daily-quiz.js): dohrané dny, nejdelší série a kvízy bez chyby
    addGroup('kviz-dne', 'Kvíz dne', 'timer', (c) => c.quizDone, (g) => g === 1 ? 'Dohraj svůj první Kvíz dne.' : `Dohraj ${g} Kvízů dne.`,
        [T(1, 'Nová krev kvízu', 'kviz-dne'), T(10, 'Deset Kvízů dne'), T(50, 'Padesát Kvízů dne'), T(100, 'Sto Kvízů dne'), T(365, 'Rok Kvízů dne')]);
    addGroup('kviz-serie', 'Série Kvízu dne', 'flame', (c) => c.quizBestStreak, (g) => `Hraj Kvíz dne ${g} dní v řadě.`,
        [T(3, 'Kvízová trojka'), T(7, 'Kvízový týden', 'kviz-tyden'), T(14, 'Dva kvízové týdny'), T(30, 'Kvízový měsíc'), T(100, 'Sto kvízových dní')]);
    addGroup('kviz-perfekt', 'Kvíz dne bez chyby', 'sparkles', (c) => c.quizPerfect, (g) => g === 1 ? 'Všech 10 otázek Kvízu dne správně.' : `${g}× všech 10 otázek Kvízu dne správně.`,
        [T(1, 'Desítka', 'kviz-perfekt'), T(5, 'Pět dokonalých kvízů'), T(20, 'Kvízové eso'), T(50, 'Kvízová legenda'), T(100, 'Sto desítek')]);
    // Víkendový kvíz (weekend-quiz.js): dohrané víkendy a víkendy bez chyby
    addGroup('vikend-kviz', 'Víkendový kvíz', 'calendar-days', (c) => c.weekendDone, (g) => g === 1 ? 'Dohraj svůj první Víkendový kvíz.' : `Dohraj ${g} Víkendových kvízů.`,
        [T(1, 'Víkendová duše', 'vikend-kviz'), T(5, 'Pět víkendů'), T(10, 'Deset víkendů'), T(25, 'Rok víkendů'), T(50, 'Dva roky víkendů')]);
    addGroup('vikend-perfekt', 'Víkendový kvíz bez chyby', 'medal', (c) => c.weekendPerfect, (g) => g === 1 ? 'Všech 10 otázek Víkendového kvízu správně.' : `${g}× všech 10 otázek Víkendového kvízu správně.`,
        [T(1, 'Víkendová hlava', 'vikend-perfekt'), T(3, 'Tři dokonalé víkendy'), T(5, 'Pět dokonalých víkendů'), T(10, 'Víkendové eso'), T(25, 'Víkendová legenda')]);
    // Bleskovka a Přežití (modes.js): nejlepší výsledek jedné hry v kterémkoli tématu nebo v Mixu
    addGroup('bleskovka', 'Bleskovka', 'zap', (c) => c.blitzBest, (g) => `V Bleskovce ${g} správných odpovědí za 60 sekund.`,
        [T(8, 'Rozběh'), T(12, 'Rychlá ruka'), T(16, 'Blesk'), T(20, 'Síla hromu'), T(25, 'Rychlost světla')]);
    addGroup('preziti', 'Přežití', 'heart', (c) => c.survivalBest, (g) => `V Přežití přežij ${g} otázek v jedné hře.`,
        [T(10, 'Tuhý kořínek'), T(20, 'Houževnatá povaha'), T(35, 'Nezdolná vůle'), T(50, 'Nesmrtelná duše'), T(75, 'Legenda přežití')]);
    // Ukaž na mapě (plné body = tip v kruhu plných bodů), Odhadni číslo (do 10 %, u letopočtů a čísel o pár let či kusů) a Seřaď (celé pořadí)
    addGroup('mapa', 'Ukaž na mapě', 'crosshair', (c) => c.mapExact, (g) => `${g}× plné body v otázce Ukaž na mapě.`,
        [T(5, 'Hlava na mapy'), T(25, 'Zeměměřičské oko'), T(100, 'Živá mapa'), T(250, 'Živý glóbus'), T(500, 'Legenda map')]);
    addGroup('odhad', 'Přesné odhady', 'gauge', (c) => c.estimateGood, (g) => `${g} přesných odhadů (aspoň 3 body v otázce Odhadni číslo).`,
        [T(5, 'Čuch na čísla'), T(25, 'Bystré oko'), T(100, 'Živé měřidlo'), T(250, 'Eso odhadu'), T(500, 'Lidská kalkulačka')]);
    addGroup('serad', 'Seřaď bez chyby', 'list-ordered', (c) => c.orderPerfect, (g) => `${g}× celé pořadí správně v otázce Seřaď.`,
        [T(5, 'Pořádkumilovná duše'), T(25, 'Srovnaná hlava'), T(100, 'Eso pořadí'), T(250, 'Dokonalý pořádek'), T(500, 'Legenda pořadí')]);
    // Tajemná otázka dne (mystery.js): vyřešené tajemné otázky (jednou za den)
    addGroup('detektiv', 'Tajemná otázka dne', 'telescope', (c) => c.mysterySolved, (g) => g === 1 ? 'Vyřeš svou první Tajemnou otázku dne.' : `Vyřeš ${g} Tajemných otázek dne.`,
        [T(1, 'Bystrý čich', 'detektiv'), T(7, 'Oko s lupou'), T(30, 'Postrach záhad'), T(100, 'Eso záhad'), T(365, 'Legenda záhad')]);
    // Řetězovka dne (chain.js): dohrané dny (jedna hra za den, cvičná se nepočítá) a celé řetězy bez Záchrany. Hodnota je větší z počítadla
    // a z historie Řetězovky v zařízení (x.chain = { days, clean }, chain.js badgeCounts), takže se započítají i dny odehrané před odznaky;
    // po přihlášení se počítadla dorovnají podle serveru (všechna zařízení). Symbol do dodání č. 358 a 359 je sova se řetězem (chain.js ART.badge).
    const chainCount = (key) => (c, x) => Math.max(number(c[key === 'days' ? 'chainDone' : 'chainClean']), number(x && x.chain ? x.chain[key] : 0));
    addGroup('retezovka', 'Řetězovka dne', 'network', chainCount('days'), (g) => `Dohraj ${g} ${g < 5 ? 'Řetězovky' : 'Řetězovek'} dne.`,
        [T(3, 'Řetízek', 'retezovka'), T(10, 'Kovářská ruka'), T(30, 'Eso řetězů'), T(100, 'Legenda řetězů'), T(365, 'Nekonečný řetěz')]);
    addGroup('retezovka-cela', 'Celý řetěz bez Záchrany', 'shield-check', chainCount('clean'),
        (g) => g === 1 ? 'Celá Řetězovka dne (všech 7 článků) bez Záchrany.' : `${g}× celá Řetězovka dne (všech 7 článků) bez Záchrany.`,
        [T(1, 'Pevný řetěz', 'retezovka-cela'), T(5, 'Ocelový řetěz'), T(15, 'Kovaný řetěz'), T(30, 'Zlatý řetěz'), T(60, 'Nezlomný řetěz')]);
    // Zlatá otázka (gold.js): správně zodpovězené zlaté otázky
    addGroup('zlatokop', 'Zlaté otázky', 'pickaxe', (c) => c.goldCorrect, (g) => `${g} správně zodpovězených zlatých otázek.`,
        [T(10, 'Zlatá žíla I'), T(50, 'Zlatá žíla II'), T(100, 'Zlatá žíla III')]);
    // Dobývání (conquest.js): vyhrané hry o mapu (1. místo ve hře aspoň 3 hráčů, nebo ve hře na den a déle)
    addGroup('dobyvatel', 'Vyhrané hry Dobývání', 'swords', (c) => c.conquestWins, (g) => g === 1 ? 'Vyhraj hru Dobývání.' : `Vyhraj ${g} ${g < 5 ? 'hry' : 'her'} Dobývání.`,
        [T(1, 'Dobyvatelská duše', 'dobyvatel'), T(3, 'Hlava výpravy'), T(10, 'Mozek tažení'), T(25, 'Postrach hranic'), T(50, 'Korunovaná hlava světa')]);
    // Kamarádské sázky (bets.js): odehrané výzvy se sázkou a vyhrané sázky v řadě („Neomylný“ už je odznak za odpovědi v řadě, proto „sázkař“)
    addGroup('sazky', 'Výzvy o XP a peříčka', 'gem', (c) => c.bets, (g) => g === 1 ? 'Odehraj první výzvu o XP nebo peříčka.' : `Odehraj ${g} výzev o XP nebo peříčka.`,
        [T(1, 'První vklad'), T(5, 'Odvážná duše', 'sazkar'), T(15, 'Cinkající měšec'), T(30, 'Plná pokladnice'), T(60, 'Zlatý důl')]);
    addGroup('sazky-v-rade', 'Vyhrané výzvy o XP a peříčka v řadě', 'crown', (c) => c.betBestRun, (g) => `Vyhraj ${g} ${g < 5 ? 'výzvy' : 'výzev'} o XP nebo peříčka v řadě.`,
        [T(3, 'Šťastná ruka'), T(5, 'Neomylný čich'), T(7, 'Vítězná smršť'), T(10, 'Zlatá ruka'), T(15, 'Legenda výzev')]);
    // Čistý den (cisty-den.js, docs/sovicka/77-cisty-den.md): celý kalendářní měsíc samých čistých dnů (všechny hry dne, péče v Hnízdě
    // a žádné čekající upozornění). Hodnotu dosazuje aplikace: x.clean = { months } (počet celých čistých měsíců, cisty-den.js fullMonths)
    addGroup('cisty-mesic', 'Čistý měsíc', 'calendar-check', (c, x) => (x && x.clean ? number(x.clean.months) : 0),
        (g) => g === 1 ? 'Celý měsíc samých čistých dnů.' : `${g} ${g < 5 ? 'celé měsíce' : 'celých měsíců'} samých čistých dnů.`,
        [T(1, 'Čistý měsíc', 'cisty-mesic'), T(2, 'Dva čisté měsíce'), T(3, 'Čisté čtvrtletí'), T(6, 'Čistý půlrok'), T(12, 'Čistý rok')]);
    // --- Album sbírky (album.js): milníky celé sbírky a celé sekce alba. Hodnotu dosazuje aplikace: x.album = { percent, sections: { sekce: procenta } }
    // (procenta jsou zaokrouhlená dolů, 100 znamená opravdu všechno). Odznaky alba se do alba samy nepočítají (album.js), jinak by 100 % nešlo
    // získat. Tituly jsou bez rodu (popisují sbírku, ne hráče; „Sběratel“ už je odznak geologie), jde je mít jako titul u jména.
    // Za 100 % je navíc rámeček Sběratelský (look.js).
    const ALBUM_MILESTONES = [[25, 'Sběratelská vášeň'], [50, 'Velká sbírka'], [75, 'Mistrovská sbírka'], [100, 'Legenda sbírky']];
    addGroup('sberatel', 'Album sbírky', 'library', (c, x) => (x && x.album ? x.album.percent : 0), (g) => g >= 100 ? 'Celé album sbírky: všechno, co jde sbírat.' : `Album sbírky na ${g}\u00a0%.`,
        ALBUM_MILESTONES.map(([goal, title]) => T(goal, title, `sberatel-${goal}`)));
    // Celá sekce alba (krátký seznam: sekce, kde je celá sbírka opravdu úspěch; taláry, rámečky a barvy doplňků titul nemají)
    const ALBUM_SECTION_TITLES = [['avatars', 'Postavičky', 'Celý zvěřinec'], ['accessories', 'Doplňky Mudrlanta', 'Módní ikona'], ['themes', 'Barevná témata', 'Duhová duše'],
        ['badges', 'Odznaky', 'Síň slávy'], ['diplomas', 'Diplomy', 'Živá encyklopedie']];
    ALBUM_SECTION_TITLES.forEach(([section, label, title]) => addGroup(`album-${section}`, `Album: ${label}`, 'library',
        (c, x) => (x && x.album && x.album.sections ? x.album.sections[section] || 0 : 0), () => `Celá sekce alba ${label} (100\u00a0%).`, [T(100, title, `album-${section}`)]));
    const isAlbumBadge = (id) => /^(sberatel-\d+|album-[a-z]+)$/.test(String(id));
    // Barvy medailí alba: 25 % bronz, 50 % zlato, 75 % vínová, 100 % diamant; celá sekce zlatá
    BADGES.filter(badge => isAlbumBadge(badge.id) && (badge.group !== 'sberatel' || badge.goal === 50)).forEach(badge => { badge.tone = 'gold'; });
    // --- Boss týdne (boss.js): emblém za každého poraženého bosse (portrét v kulatém rámu), jeden stupeň na bosse. Hodnotu dosazuje aplikace:
    // x.bosses = { id bosse: týden první výhry }. Titul „Postrach …“ jde mít u jména a emblém vystavit ve Vitríně (b:boss-<id>).
    // Stejná id a pořadí jako BOSSES v boss.js (hlídá tests/boss.test.js); bossové budou přibývat po tématech, skupiny jen na konec.
    const BOSS_EMBLEMS = [
        ['kapitan', 'Kapitán Mudrlant', 'Kapitána Mudrlanta', 'Postrach Kapitána'], ['rytir', 'Rytíř Mudrlant', 'Rytíře Mudrlanta', 'Postrach Rytíře'],
        ['alchymista', 'Alchymista', 'Alchymistu', 'Postrach Alchymisty'], ['amper', 'Profesor Ampér', 'Profesora Ampéra', 'Postrach Profesora Ampéra'],
        ['maestro', 'Maestro', 'Maestra', 'Postrach Maestra'], ['druid', 'Druid', 'Druida', 'Postrach Druida'],
        ['olympan', 'Olympan', 'Olympana', 'Postrach Olympana'], ['reziser', 'Režisér', 'Režiséra', 'Postrach Režiséra'],
        ['herold', 'Herold', 'Herolda', 'Postrach Herolda'],
        ['permonik', 'Permoník', 'Permoníka', 'Postrach Permoníka'],
        ['stavitel', 'Mistr stavitel', 'Mistra stavitele', 'Postrach Mistra stavitele'],
        ['malir', 'Dokonalý Malíř', 'Dokonalého Malíře', 'Postrach Dokonalého Malíře'],
        ['kronikar', 'Všemocný Kronikář', 'Všemocného Kronikáře', 'Postrach Všemocného Kronikáře'],
        ['trener', 'Nekompromisní Trenér', 'Nekompromisního Trenéra', 'Postrach Trenéra'],
        ['vynalezce', 'Šílený Vynálezce', 'Šíleného Vynálezce', 'Postrach Šíleného Vynálezce'],
        ['sefkuchar', 'Egocentrický Šéfkuchař', 'Egocentrického Šéfkuchaře', 'Postrach Šéfkuchaře']
    ];
    BOSS_EMBLEMS.forEach(([id, name, whom, title]) => addGroup(`boss-${id}`, `Boss týdne: ${name}`, 'swords', (c, x) => (x && x.bosses && x.bosses[id] ? 1 : 0),
        () => `Poraz bosse týdne ${whom}.`, [T(1, title, `boss-${id}`)]));
    const isBossBadge = (id) => /^boss-[a-z]+$/.test(String(id));
    BADGES.filter(badge => isBossBadge(badge.id)).forEach(badge => { badge.tone = 'gold'; badge.emblem = true; });
    BADGE_GROUPS.filter(group => isBossBadge(group.id)).forEach(group => { group.emblem = true; });
    const BADGE_BY_ID =Object.fromEntries(BADGES.map(badge => [badge.id, badge]));
    const normalizeCounters = (counters) => ({ ...EMPTY_COUNTERS, ...(counters || {}), topics: { ...((counters && counters.topics) || {}) },
        topicRun: { ...((counters && counters.topicRun) || {}) }, topicBest: { ...((counters && counters.topicBest) || {}) } });
    // Odznaky, které podle počítadel a postupu hráč splnil (ids), v pořadí definice
    const earnedBadgeIds = (counters, x) => {
        const c = normalizeCounters(counters);
        return BADGES.filter(badge => badge.test(c, x)).map(badge => badge.id);
    };
    // Do účtu se ukládá jen nejvyšší získaný stupeň každé skupiny (méně dat); po načtení se nižší stupně dopočítají
    const compactBadges = (ids) => {
        const have = new Set(ids);
        return BADGE_GROUPS.flatMap(group => { const owned = group.badges.filter(badge => have.has(badge.id)); return owned.length ? [owned[owned.length - 1].id] : []; });
    };
    const expandBadges = (ids) => {
        const have = new Set(ids);
        const result = new Set();
        BADGE_GROUPS.forEach(group => {
            const top = group.badges.map(badge => badge.id).reduce((index, id, i) => have.has(id) ? i : index, -1);
            for (let i = 0; i <= top; i++) result.add(group.badges[i].id);
        });
        return [...result];
    };

    // --- Jednoznačnost otázky: rozlišující údaj (scripts/audit-jednoznacnost.mjs, reports/jednoznacnost.md) ---
    //
    // Zásada: už bez nápovědy musí otázka ukázat aspoň jeden údaj, který platí pro správnou odpověď a pro žádnou ze tří nesprávných.
    // U Jana Wericha mezi Karlem Högerem, Ladislavem Peškem a Jaroslavem Marvanem nestačí „herec, komik a dramatik“ ani léta života
    // (1905–1980 proti 1901–1974 a 1906–1986), stačí „Film: Císařův pekař – Pekařův císař“. Údaje jsou fakta položky z dat tématu
    // (topic.facts v režimu 'result'): dílo a role, letopočet, místo, autor, sloh, velikost, země. Nesprávná možnost údaj vyvrací,
    // když má v datech stejný údaj jasně jiný (rok o 10 a víc let, u starších dob víc; číslo aspoň 1,5×; jiný stát, jiná třída;
    // dílo, které v jejích datech není a v jehož datech není ona). Když jí údaj chybí, nevyvrací (nevíme). Text otázky se posuzuje
    // opatrně: počítá se jen údaj z dat odpovědi, který text zmiňuje (isFactVisible: rok, číslo, název díla, místo, národnost).
    //
    // Hra (createRoundData) a audit staví otázku stejně: uniqueChoices vybere nesprávné možnosti tak, aby je některý údaj z dat
    // vyvracel všechny (podobné možnosti vymění za jiné podobné, které údaj vyvrací; jen podle dat, ať je otázka výzvy pro všechny
    // stejná, i když se někomu nenačte Wikipedie), planRound pak k popisu, který odpověď neurčí, přidá rozlišující údaj (clue).
    const CLUE_TIERS = {};
    const setTier = (tier, labels) => labels.forEach(label => { CLUE_TIERS[label] = tier; });
    // Nejdřív údaj, který prozradí nejméně: 1 = letopočty; 3 = místo, událost, ocenění; 4 = sloh, doba, velikost, země, třída;
    // 5 = dílo, role a vazby na jiné osoby a díla (slavný film nebo dílo odpověď skoro prozradí, proto až když nestačí nic jiného)
    setTier(5, ['Filmy', 'Film', 'Slavné dílo', 'Slavná díla', 'Slavná stavba', 'Slavné stavby', 'Dílo', 'Postavy', 'Album', 'Píseň z alba', 'Kapela', 'Členové',
        'Hrají', 'Režie', 'Autor', 'Architekt', 'Architekti', 'Vynálezce', 'Objevitel', 'Tvůrce', 'Scénář', 'Libreto', 'Kluby', 'Klub', 'Domácí tým', 'Domácí týmy',
        'Domácí aréna', 'Olympijští vítězové', 'Představitelé', 'Rodiče', 'Otec', 'Matka', 'Partner', 'Partnerka', 'Partneři', 'Partnerky', 'Sourozenci', 'Sourozenec',
        'Protějšek v římské mytologii', 'Protějšek v řecké mytologii', 'Symboly', 'Oblast', 'Pojmenován po', 'Pojmenována po', 'Pojmenováno po', 'Typické příklady',
        'Zahájil', 'Oheň zapálil', 'Provozovatel', 'Rod', 'Součást', 'Olympijské zlato', 'Disciplína', 'Domácí tým']);
    setTier(1, ['Narození', 'Úmrtí', 'Život', 'Vznik', 'Rok', 'Premiéra', 'Založena', 'Založen', 'Založení', 'Otevřeno', 'Objeven', 'Objeveno', 'V úřadu', 'Vláda',
        'Doba trvání', 'Doba', 'Vysílání', 'Kariéra', 'Existoval', 'Vlajka přijata', 'Od roku', 'Na olympiádě od', 'Termín']);
    setTier(3, ['Město', 'Místo', 'Místo vzniku', 'Umístění', 'Stát', 'Státy', 'Kraj', 'Krajské město', 'Hlavní město', 'Správní centrum', 'Sídlo', 'Ústí do', 'Sbírka',
        'Pořadatel', 'Obíhá kolem', 'Souhvězdí', 'Soutěž', 'Země původu', 'Patří k', 'Naleziště v Česku', 'Kde to je', 'Kde je dnes', 'Vysílala', 'Studio', 'Nobelova cena',
        'Oscar', 'Olympijské hry', 'Žil v době', 'Patří do', 'Těží se z něj', 'Využití', 'Vzhled a vznik', 'Složení', 'Zajímavost', 'Význam', 'Část těla', 'Soustava',
        'Veličina', 'Jednotka SI', 'Jednotka', 'Skupina FCI', 'Hráčů na hřišti', 'Vybavení', 'Jedlost', 'Post', 'Sport']);
    setTier(4, ['Sloh', 'Směr', 'Období', 'Století', 'Žánr', 'Technika', 'Materiál', 'Jazyk', 'Země', 'Země vynálezce', 'Kontinent', 'Mytologie', 'Třída', 'Řád', 'Čeleď',
        'Skupina', 'Skupina prvků', 'Krystalová soustava', 'Barva', 'Vryp', 'Tvrdost', 'Rozloha', 'Počet obyvatel', 'Délka', 'Nadmořská výška', 'Výška', 'Hmotnost',
        'Průměr', 'Kapacita', 'Sportovců', 'Zemí', 'Oběžná doba', 'Vzdálenost', 'Rozsah', 'Dožívá se', 'Druh', 'Hustota', 'Teplota tání', 'Teplota varu',
        'Odrůda nerostu', 'Protonové číslo', 'Atomová hmotnost', 'Molární hmotnost', 'Vzorec']);
    // Jiný název odpovědi (vědecký, latinský, značka prvku) nebo údaj, který nic nerozliší, rozlišujícím údajem není
    // (Měny ve Vlajkách a znacích: země, banka a předchozí či další měna prozradí stát, a tím i název měny; rozlišit smí kód ISO)
    const CLUE_NEVER = new Set(['Vědecký název', 'Latinsky', 'Značka', 'Na obrázku', 'Ohrožení', 'Platí se v', 'Platilo se v', 'Vydává', 'Nahradila', 'Nahrazena']);
    const YEAR_LABELS = new Set(['Narození', 'Úmrtí', 'Život', 'Vznik', 'Rok', 'Premiéra', 'Založena', 'Založen', 'Založení', 'Otevřeno', 'Objeven', 'Objeveno',
        'V úřadu', 'Vláda', 'Doba trvání', 'Doba', 'Vysílání', 'Kariéra', 'Existoval', 'Vlajka přijata', 'Od roku', 'Na olympiádě od']);
    // Úřad, vláda, trvání, vysílání, kariéra: rozpětí, které se s jiným nepřekrývá (i navazující funkční období), je jasně jiné;
    // u ostatních letopočtů (narození, úmrtí, vznik díla) až rok vzdálený aspoň yearSlack
    const TERM_LABELS = new Set(['V úřadu', 'Vláda', 'Doba trvání', 'Doba', 'Existoval', 'Vysílání', 'Kariéra', 'Termín']);
    // Seznamy děl a osob: rozlišuje jedno jejich jméno („Film: Císařův pekař – Pekařův císař“), ne celý výčet
    const LINK_LABELS = new Set(['Filmy', 'Film', 'Slavné dílo', 'Slavná díla', 'Slavná stavba', 'Slavné stavby', 'Dílo', 'Postavy', 'Album', 'Kapela', 'Členové',
        'Hrají', 'Režie', 'Architekti', 'Kluby', 'Domácí týmy', 'Olympijští vítězové', 'Představitelé', 'Rodiče', 'Sourozenci', 'Partneři', 'Partnerky', 'Symboly',
        'Typické příklady', 'Státy', 'Olympijské zlato', 'Olympijské hry', 'Oheň zapálil', 'Disciplína', 'Domácí tým', 'Klub', 'Architekt', 'Autor', 'Režisér']);
    const LAND_LABELS = new Set(['Země', 'Stát', 'Země původu', 'Země vynálezce', 'Patří k']);
    // Popisek jednoho jména ze seznamu (bez rodu: „Mezi členy“, ne „Člen“)
    const CLUE_SINGULAR = { Filmy: 'Film', 'Slavná díla': 'Slavné dílo', 'Slavné stavby': 'Slavná stavba', Postavy: 'Postava', Členové: 'Mezi členy', Hrají: 'Hraje',
        Architekti: 'Mezi architekty', Kluby: 'Klub', 'Domácí týmy': 'Domácí tým', 'Olympijští vítězové': 'Mezi vítězi', Představitelé: 'Mezi představiteli',
        Rodiče: 'Rodič', Sourozenci: 'Sourozenec', Partneři: 'Partner', Partnerky: 'Partnerka', Symboly: 'Symbol', 'Typické příklady': 'Příklad', Státy: 'Mimo jiné ve státě' };
    // Stejný údaj pod popiskem jednoho jména i výčtu (Film × Filmy, Architekt × Architekti) se porovnává spolu
    const CLUE_CANON = { Film: 'Filmy', 'Slavné dílo': 'Slavná díla', 'Slavná stavba': 'Slavné stavby', Postava: 'Postavy', 'Mezi členy': 'Členové', Hraje: 'Hrají',
        'Mezi architekty': 'Architekti', Architekt: 'Architekti', Klub: 'Kluby', 'Domácí tým': 'Domácí týmy', 'Mezi vítězi': 'Olympijští vítězové',
        'Mezi představiteli': 'Představitelé', Rodič: 'Rodiče', Sourozenec: 'Sourozenci', Partner: 'Partneři', Partnerka: 'Partnerky', Symbol: 'Symboly',
        Příklad: 'Typické příklady', 'Mimo jiné ve státě': 'Státy', 'Pojmenována po': 'Pojmenován po', 'Pojmenováno po': 'Pojmenován po' };
    // ctx.topic.clueKeys: vlastní spojení popisků tématu (v Historii je rok události totéž co doba války: Rok → Doba)
    const labelKey = (label, ctx = null) => (ctx && ctx.topic && ctx.topic.clueKeys && ctx.topic.clueKeys[label]) || CLUE_CANON[label] || label;
    // Obecná slova hodnot (architektura, sloh, umění): podle nich se dvě hodnoty za příbuzné nepovažují
    const CLUE_PLAIN_WORDS = new Set(['architektura', 'sloh', 'styl', 'umeni', 'malirstvi', 'hudba', 'film', 'literatura', 'stoleti', 'obdobi', 'kultura', 'skupina',
        'zeme', 'mesto', 'obec', 'statu', 'statni', 'narodni', 'celed', 'rodu', 'druh', 'trida']);
    const SUPERSCRIPT = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
    const UNIT_SCALE = { g: ['kg', 1e-3], kg: ['kg', 1], t: ['kg', 1e3], mm: ['m', 1e-3], cm: ['m', 1e-2], m: ['m', 1], km: ['m', 1e3],
        'km²': ['m²', 1e6], 'km2': ['m²', 1e6], 'm²': ['m²', 1], ha: ['m²', 1e4], min: ['min', 1], h: ['min', 60], let: ['let', 1], roku: ['let', 1], dní: ['let', 1 / 365] };

    // Rok z hodnoty: „1905“, „kolem 1490“, „303 př. n. l.“, „527 n. l.“, „* 1992“
    const parseYearPart = (text) => {
        const match = String(text).trim().match(/^(?:\*\s*|nar\.\s*|kolem\s+|asi\s+|cca\s+|po\s+|od\s+)?(\d{1,4})(?:\s*(př\.)?\s*n\.\s*l\.)?$/u);
        if (!match) return null;
        return match[2] ? yearFromEra(Number(match[1])) : Number(match[1]);
    };
    // Rozpětí let: „1905–1980“, „527–565 n. l.“, „300 př. n. l. – 500 n. l.“, „* 1992“ (žije), „od 2016“
    const parseYearSpan = (value) => {
        const text = String(value).trim();
        const single = parseYearPart(text);
        if (single !== null) return /^(?:\*|od\s|nar\.)/u.test(text) ? { from: single, to: null } : { from: single, to: single };
        const parts = text.split(/\s*[–—]\s*|(?<=\d)-(?=\d)/u);
        if (parts.length !== 2) return null;
        const tail = (parts[1].match(/\s*(?:př\.\s*)?n\.\s*l\.$/u) || [''])[0];
        const from = parseYearPart(/n\.\s*l\./u.test(parts[0]) ? parts[0] : `${parts[0]}${tail}`);
        const to = parseYearPart(parts[1]);
        return from === null || to === null ? null : { from, to };
    };
    // Století: „19. století“, „13.–20. století“, „3. století př. n. l.“
    const parseCenturySpan = (value) => {
        const match = String(value).trim().match(/^(\d{1,2})\.(?:\s*[–-]\s*(\d{1,2})\.)?\s*století(\s*př\.\s*n\.\s*l\.)?$/u);
        if (!match) return null;
        const sign = match[3] ? -1 : 1;
        const a = sign * Number(match[1]);
        const b = sign * Number(match[2] || match[1]);
        return { from: Math.min(a, b), to: Math.max(a, b) };
    };
    // Číslo s jednotkou: „až 118 kg“, „3,9 mil.“, „8 848 m“, „1,9 × 10²⁷ kg“, „5,5–6,5“, „62 760 diváků“
    const parseMeasure = (value) => {
        const text = String(value).trim().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, ch => SUPERSCRIPT[ch]).replace(/[  ]/g, ' ');
        const match = text.match(/^(?:až|asi|přibližně|kolem|cca|přes|téměř)?\s*(\d[\d ]*(?:,\d+)?)(?:\s*[–-]\s*(\d[\d ]*(?:,\d+)?))?(?:\s*×\s*10(-?\d+))?\s*(mil\.|mld\.|tis\.)?\s*(.*)$/u);
        if (!match) return null;
        const number = (part) => Number(part.replace(/ /g, '').replace(',', '.'));
        const low = number(match[1]);
        const high = match[2] ? number(match[2]) : low;
        if (!Number.isFinite(low) || !Number.isFinite(high)) return null;
        const scale = (match[3] ? 10 ** Number(match[3]) : 1) * ({ 'mil.': 1e6, 'mld.': 1e9, 'tis.': 1e3 }[match[4]] || 1);
        const unitText = match[5].trim();
        // Za číslem smí být jen jednotka nebo slovo počtu (diváků, světelných let), ne další text („1 v Plzni“)
        if (unitText.length > 24 || /[,;:]/.test(unitText)) return null;
        const [unit, factor] = UNIT_SCALE[unitText] || [unitText.toLowerCase(), 1];
        return { amount: (low + high) / 2 * scale * factor, unit };
    };
    // Pevné pořadí stejně podobných kandidátů (bez náhody: možnosti musí vyjít všem hráčům stejně)
    const clueHash = (text) => {
        let hash = 2166136261;
        for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
        return hash >>> 0;
    };
    const yearSlack = (year) => (year >= 1900 ? 7 : year >= 1800 ? 10 : year >= 1500 ? 20 : year >= 0 ? 40 : 150);
    const clueWords = (text) => normalizeAnswer(text).split(' ').filter(word => word.length >= 4 && !/^\d+$/.test(word) && !CLUE_PLAIN_WORDS.has(word));
    const wordsRelated = (a, b) => {
        const common = (x, y) => { let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++; return i; };
        return a.some(x => b.some(y => x === y || common(x, y) >= Math.max(4, Math.ceil(Math.min(x.length, y.length) * 0.7))));
    };
    // Jsou dvě textové hodnoty jasně různé? Stát a země po převodu na dnešní stát (Československo = Česko), jinak bez společného
    // výrazného slova (Gotika × Pozdní gotika jsou příbuzné, Gotika × Baroko ne); u výčtu (žánry, země) žádná společná položka
    const splitList = (value) => String(value).split(/,\s+/).map(part => part.trim()).filter(Boolean);
    const landKey = (name) => normalizeAnswer(MODERN_LAND[name] || name);
    const textsDiffer = (label, a, b) => {
        const left = splitList(a);
        const right = splitList(b);
        if (LAND_LABELS.has(label)) return !left.some(x => right.some(y => landKey(x) === landKey(y)));
        // Kód (ISO 4217 u měn: HUF, CZK) je jednoznačný – jiný kód je jiná položka
        if (label === 'Kód ISO') return normalizeAnswer(a) !== normalizeAnswer(b);
        // Hodnota bez výrazného slova (číslo, zkratka) se slovy porovnat nedá: nevíme
        if ([...left, ...right].some(part => !clueWords(part).length)) return false;
        return !left.some(x => right.some(y => normalizeAnswer(x) === normalizeAnswer(y) || wordsRelated(clueWords(x), clueWords(y))));
    };

    // Údaje položky pro porovnání: { label, value, tier, kind, …, elements } podle faktů tématu; pamatují se pro kontext tématu
    const clueCache = new WeakMap();
    const rawListOf = (item, value) => {
        for (const raw of Object.values(item.f || {})) {
            if (!Array.isArray(raw) || !raw.length || !raw.every(entry => typeof entry === 'string')) continue;
            for (let size = raw.length; size >= 1; size--) if (raw.slice(0, size).join(', ') === value) return raw.slice(0, size);
        }
        return null;
    };
    const parseClueFact = (item, label, value, ctx = null) => {
        const text = String(value ?? '').trim();
        if (!text) return [];
        const tier = CLUE_TIERS[label] || 4;
        const key = labelKey(label, ctx);
        const base = { label, value: text, tier, never: CLUE_NEVER.has(label), key, owner: item.n || '' };
        if (YEAR_LABELS.has(label)) {
            const span = parseYearSpan(text);
            if (span && TERM_LABELS.has(key)) return [{ ...base, kind: 'years', term: true, from: span.from, to: span.to === null ? span.from : span.to }];
            if (span) {
                const parts = span.to !== null && span.to !== span.from
                    ? [{ ...base, kind: 'years', from: span.from, to: null, part: true, value: formatYear(span.from) }, { ...base, kind: 'years', from: null, to: span.to, part: true, value: formatYear(span.to) }]
                    : [];
                return [{ ...base, kind: 'years', from: span.from, to: span.to }, ...parts];
            }
        }
        const century = parseCenturySpan(text);
        if (century) return [{ ...base, kind: 'century', ...century }];
        const link = LINK_LABELS.has(label) || LINK_LABELS.has(key);
        if (!link) {
            const measure = /\d/.test(text) ? parseMeasure(text) : null;
            if (measure) return [{ ...base, kind: 'measure', ...measure }];
            if (/^\d/.test(text) && !/\p{L}{3,}/u.test(text)) return [{ ...base, kind: 'text', never: true }];
        }
        if (link) {
            const list = rawListOf(item, text) || (/,\s/.test(text) ? splitList(text) : label === 'Rodiče' ? text.split(/\s+a\s+/) : [text]);
            return list.filter(Boolean).map((entry, index) => ({ ...base, kind: 'element', value: entry, label: CLUE_SINGULAR[label] || label, index }));
        }
        return [{ ...base, kind: 'text' }];
    };
    const clueFactsOf = (item, ctx) => {
        if (!item || !ctx || !ctx.topic || !ctx.topic.facts) return [];
        let perItem = clueCache.get(ctx);
        if (!perItem) { perItem = new WeakMap(); clueCache.set(ctx, perItem); }
        if (perItem.has(item)) return perItem.get(item);
        let facts = [];
        try { facts = ctx.topic.facts(item, ctx, 'result') || []; } catch (e) { facts = []; }
        const parsed = facts.flatMap(fact => parseClueFact(item, String(fact.label), fact.value, ctx));
        // Rejstřík: všechny hodnoty položky normalizované (k hledání vazby díla a osoby)
        const all = ` ${facts.map(fact => normalizeAnswer(fact.value)).join(' | ')} `;
        const entry = { facts: parsed, byLabel: new Map(), all, names: new Set(facts.flatMap(fact => splitList(fact.value).map(normalizeAnswer))) };
        parsed.forEach(fact => { if (!entry.byLabel.has(fact.key)) entry.byLabel.set(fact.key, []); entry.byLabel.get(fact.key).push(fact); });
        perItem.set(item, entry);
        return entry;
    };
    // Položky tématu podle názvu (vazba „Film: X“ → položka X a její herci)
    const nameIndexCache = new WeakMap();
    const itemsNamed = (ctx, name) => {
        let index = nameIndexCache.get(ctx);
        if (!index) {
            index = new Map();
            (ctx.items || []).forEach(other => { const key = normalizeAnswer(other.n); if (!index.has(key)) index.set(key, []); index.get(key).push(other); });
            nameIndexCache.set(ctx, index);
        }
        return index.get(normalizeAnswer(name)) || [];
    };
    // Je jméno celé v rejstříku hodnot (normalizované hodnoty oddělené mezerami)?
    const containsName = (haystack, name) => {
        const key = normalizeAnswer(name);
        return key.length >= 3 && haystack.includes(` ${key} `);
    };
    // Vyvrací údaj (fakt správné odpovědi) nesprávnou možnost other? true jen tehdy, když to z dat víme jistě
    const contradicts = (fact, other, ctx) => {
        if (!fact || !other) return false;
        const data = clueFactsOf(other, ctx);
        const same = (data.byLabel.get(fact.key || labelKey(fact.label, ctx)) || []).filter(entry => !entry.part);
        if (fact.kind === 'element') {
            const key = normalizeAnswer(fact.value);
            // Dílo nebo osoba je v datech možnosti (i pod jiným popiskem), nebo je možnost v datech díla: vazba, nevyvrací
            if (data.names.has(key) || containsName(data.all, fact.value)) return false;
            const linked = itemsNamed(ctx, fact.value);
            if (linked.some(entry => entry.q === other.q || containsName(clueFactsOf(entry, ctx).all, other.n))) return false;
            // Možnost má v datech stejný výčet bez tohoto jména, nebo data díla či osoby jmenují správnou odpověď (autor, herec) a ji ne
            return same.length > 0 || Boolean(fact.owner && linked.some(entry => containsName(clueFactsOf(entry, ctx).all, fact.owner)));
        }
        if (!same.length) return false;
        if (fact.kind === 'years' && fact.term) {
            const spans = same.filter(entry => entry.kind === 'years' && entry.term);
            // Bez překryvu; navazující rozpětí (1921–1923 a 1923–1929) také, rok uvnitř nebo na kraji rozpětí ne
            return spans.length > 0 && spans.every(entry => {
                const overlap = Math.min(fact.to, entry.to) - Math.max(fact.from, entry.from);
                return overlap < 0 || (overlap === 0 && fact.to > fact.from && entry.to > entry.from);
            });
        }
        if (fact.kind === 'years') {
            const spans = same.filter(entry => entry.kind === 'years' && !entry.term);
            if (!spans.length) return false;
            return spans.every(entry => {
                const differs = (a, b) => a !== null && a !== undefined && b !== null && b !== undefined && Math.abs(a - b) >= yearSlack(Math.min(a, b));
                // Část rozpětí (rok narození v textu) se porovná jen se stejnou částí; žijící (to = null) se od zemřelého liší jen rokem narození
                if (fact.from !== null && fact.to === null && fact.part) return differs(fact.from, entry.from);
                if (fact.from === null) return differs(fact.to, entry.to);
                return differs(fact.from, entry.from) || differs(fact.to, entry.to);
            });
        }
        if (fact.kind === 'century') {
            const spans = same.filter(entry => entry.kind === 'century');
            return spans.length > 0 && spans.every(entry => entry.to < fact.from || entry.from > fact.to);
        }
        if (fact.kind === 'measure') {
            const values = same.filter(entry => entry.kind === 'measure' && entry.unit === fact.unit);
            if (!values.length) return false;
            return values.every(entry => {
                if (fact.unit === '°c') return Math.abs(entry.amount - fact.amount) >= 50;
                if (fact.label === 'Tvrdost') return Math.abs(entry.amount - fact.amount) >= 1.5;
                const [low, high] = [Math.abs(entry.amount), Math.abs(fact.amount)].sort((a, b) => a - b);
                return low > 0 ? high / low >= 1.5 : high > 0;
            });
        }
        if (fact.kind === 'text') return same.every(entry => entry.kind === 'text' && textsDiffer(fact.key, fact.value, entry.value));
        return false;
    };

    // Nesprávné možnosti otázky jako položky tématu; null = otázka nemá čtyři položky (stát, století, desetiletí…)
    const wrongItemsOf = (question, ctx) => {
        if (!question || !ctx || !ctx.byId || question.match) return null;
        const choices = question.choices || [];
        if (choices.length < 2 || choices.filter(choice => choice.correct).length !== 1) return null;
        const wrong = choices.filter(choice => !choice.correct).map(choice => ctx.byId.get(choice.id));
        return wrong.every(Boolean) ? wrong : null;
    };
    // Otázka na název bez obrázku, který by odpověď určil: obraz, vlajka, stavba ano; ukázka slohu, nerost na fotce ne (topic.exampleImage)
    const needsUniqueness = (question, item, ctx, shown = null) => Boolean(question && item && ctx && question.type === 'name' && !question.showName && !question.match
        && (!shown || (ctx.topic.exampleImage && ctx.topic.exampleImage(item, ctx))));
    // Údaje, které smí být rozlišujícím údajem: z dat, ne jiný název odpovědi, neprozradí odpověď a nejmenují jinou možnost
    const clueCandidates = (item, ctx, question) => {
        const answers = answerNamesFor(question, item, ctx);
        const extra = genericWordsOf(ctx);
        const isGeneric = (word) => isGenericWord(word, extra);
        const rootNames = answers.length ? specificWords(answers, extra) : '';
        const wrongLabels = (question.choices || []).filter(choice => !choice.correct).map(choice => choice.label);
        // Poznatelnost jména: dílo či osoba, jejíž data jmenují i odpověď (hlavní role, film v seznamu herce), a známá položka
        const known = (fact) => {
            if (fact.kind !== 'element') return 0;
            const linked = itemsNamed(ctx, fact.value);
            return (linked.some(other => containsName(clueFactsOf(other, ctx).all, item.n)) ? 2 : 0) + (linked.some(other => other.k === 1) ? 1 : 0);
        };
        return clueFactsOf(item, ctx).facts.filter(fact => !fact.never && !fact.part && fact.value.length <= 70
            && !factRevealsAnswer(fact, answers, { isGeneric, rootNames })
            && !answerWordsLeft(fact.value, question.choices, { isGeneric }).length
            && !wrongLabels.some(label => namedIn(fact.value, label)))
            .map((fact, order) => ({ fact, order, known: known(fact) }))
            .sort((a, b) => a.fact.tier - b.fact.tier || b.known - a.known || a.order - b.order)
            .map(entry => entry.fact);
    };
    // Které nesprávné možnosti vyvrací to, co hráč vidí: text (údaje z dat odpovědi, které text zmiňuje) a ukázané údaje (fakta
    // u chudého popisu, rozlišující údaj, fakta v Dobývání). Vrátí { ok, open: nevyvrácené možnosti } nebo null (otázka není na položku)
    const identifyAnswer = ({ item, ctx, question, text = '', facts = [] }) => {
        const wrong = wrongItemsOf(question, ctx);
        if (!wrong || !item) return null;
        const own = clueFactsOf(item, ctx).facts;
        const mentioned = text ? own.filter(fact => !fact.never && isFactVisible(fact.value, text, fact.label)) : [];
        const shown = [...mentioned, ...(facts || []).flatMap(fact => parseClueFact(item, String(fact.label), fact.value, ctx))];
        const open = wrong.filter(other => !shown.some(fact => contradicts(fact, other, ctx)));
        return { ok: open.length === 0, open, shown };
    };
    // Rozlišující údaj: nejlepší údaj, který vyvrací všechny nevyvrácené možnosti (dílo, roky, místo, sloh…); když jeden nestačí
    // (pevné možnosti Dobývání), dva, které je vyvrátí spolu. Vrátí [{ label, value }] (prázdné = nic nechybí nebo nic nejde)
    const pickClue = (item, ctx, question, open, { pair = true } = {}) => {
        if (!open || !open.length) return [];
        const candidates = clueCandidates(item, ctx, question);
        const single = candidates.find(fact => open.every(other => contradicts(fact, other, ctx)));
        if (single) return [{ label: single.label, value: single.value }];
        if (!pair) return [];
        const scored = candidates.map(fact => ({ fact, hits: open.filter(other => contradicts(fact, other, ctx)) })).filter(entry => entry.hits.length);
        for (const first of scored) {
            const rest = open.filter(other => !first.hits.includes(other));
            const second = scored.find(entry => entry !== first && rest.every(other => entry.hits.includes(other)));
            if (second) return [first.fact, second.fact].map(fact => ({ label: fact.label, value: fact.value }));
        }
        return [];
    };
    // Rozlišující údaj otázky po zakrytí: text a fakta, která hráč vidí hned (visibleText, leadFacts). Prázdné pole, když odpověď
    // určí už ony, otázka není na název položky, nebo údaj z dat nejde najít
    // Vrátí { clue, open }: open = možnosti, které nevyvrací ani rozlišující údaj (pair: false = stačí jen jeden údaj pro všechny)
    const clueFor = ({ item, ctx, question, text = '', facts = [], shown = null, pair = true }) => {
        if (!needsUniqueness(question, item, ctx, shown)) return { clue: [], open: [] };
        const check = identifyAnswer({ item, ctx, question, text, facts });
        if (!check || check.ok) return { clue: [], open: [] };
        const clue = pickClue(item, ctx, question, check.open, { pair });
        return { clue, open: clue.length ? [] : check.open };
    };
    // Nesprávné možnosti, mezi kterými odpověď určí to, co hráč vidí, s nejvýš dvěma rozlišujícími údaji. open = možnosti, které
    // text a ukázaná fakta nevyvracejí (planRound: unresolved; bez něj všechny). Když je jeden údaj nebo dva spolu nevyvrátí všechny,
    // vymění se jen ty, které nevyvrací nic, a to za co nejpodobnější položku (swapSimilar: stejný druh, třída, řád, sport, okruh…),
    // kterou ukázaný údaj vyvrací. Podobnou náhradu nenajde-li, nic se nemění (ok: false: otázka se jménem, nebo se položka nezeptá).
    // text = co hráč vidí (nová možnost v něm nesmí být jmenovaná); fixed = možnosti měnit nejde (Dobývání). Vrátí { question, ok,
    // swapped, swaps: [{ from, to }], facts: údaje, které otevřené možnosti vyvracejí }.
    const SWAP_FACTS = 12;
    // Skupiny, ze kterých náhrada nesmí vybočit, když v nich je správná odpověď i vyměněná možnost (pes za psovitou šelmu, německé
    // město za německé, veličina v joulech za veličinu v joulech, tenista za tenistu, řecký bůh za řeckého boha, impresionista za
    // impresionistu). Náhradu pak vyvrací jen jemnější údaj (rok, číslo, dílo, rodiče), ne skupina sama – otázka zůstane stejně těžká.
    const BROAD_GROUPS = ['Třída', 'Řád', 'Čeleď', 'Skupina prvků', 'Skupina', 'Sport', 'Mytologie', 'Soustava', 'Kontinent', 'Stát', 'Země', 'Země původu',
        'Jednotka SI', 'Jednotka', 'Veličina', 'Obíhá kolem', 'Sloh', 'Směr', 'Jazyk', 'Krystalová soustava', 'Kraj', 'Patří k'];
    const groupValue = (other, label, ctx) => (clueFactsOf(other, ctx).byLabel.get(label) || []).map(fact => normalizeAnswer(fact.value)).join('|');
    const swapSimilar = (item, from, to, ctx) => {
        if (item.ty && from.ty === item.ty && to.ty !== item.ty) return false;
        // Pohlaví osoby (popis ho prozradí tvarem slov: byla, narozená)
        if ((from.sx === 'f') === (item.sx === 'f') && (to.sx === 'f') !== (item.sx === 'f')) return false;
        for (const label of BROAD_GROUPS) {
            const own = groupValue(item, label, ctx);
            if (own && own === groupValue(from, label, ctx) && groupValue(to, label, ctx) !== own) return false;
        }
        const shared = (from.g || []).filter(group => (item.g || []).includes(group));
        return !shared.length || shared.some(group => (to.g || []).includes(group));
    };
    // Rod (první slovo názvu druhu: Pes, Čirůvka) a čeleď navíc: z podobných náhrad vyhraje ta nejbližší
    const swapScore = (item, from, to, ctx) => {
        const similarity = (a, b) => (ctx.topic.similarity ? ctx.topic.similarity(a, b, ctx) || 0 : 0);
        const genus = (other) => normalizeAnswer(other.n).split(' ')[0];
        const family = groupValue(from, 'Čeleď', ctx);
        return similarity(item, to) + similarity(from, to) + (to.ty && to.ty === from.ty ? 4 : 0) + (to.k === from.k ? 2 : 0) + cultureScore(from, to)
            + (family && family === groupValue(to, 'Čeleď', ctx) ? 3 : 0) + (genus(from).length >= 3 && genus(from) === genus(to) ? 2 : 0)
            + Math.min(3, (from.g || []).filter(group => (to.g || []).includes(group)).length);
    };
    // maxSwaps = kolik možností se smí vyměnit (composeRound: nejdřív jen jedna, jinak radši otázka se jménem)
    const uniqueChoices = (question, item, ctx, { fixed = false, shown = null, open = null, text = '', maxSwaps = 3, sameText = true } = {}) => {
        if (!needsUniqueness(question, item, ctx, shown)) return { question, ok: true, swapped: false, swaps: [] };
        const wrong = wrongItemsOf(question, ctx);
        if (!wrong) return { question, ok: true, swapped: false, swaps: [] };
        const openIds = open ? new Set(open.map(other => (typeof other === 'string' ? other : other.q))) : null;
        const pending = openIds ? wrong.filter(other => openIds.has(other.q)) : wrong;
        if (!pending.length) return { question, ok: true, swapped: false, swaps: [] };
        const candidates = clueCandidates(item, ctx, question).slice(0, SWAP_FACTS);
        // Jeden údaj, nebo dva spolu: kolik otevřených možností vyvrátí
        const hits = new Map(candidates.map(fact => [fact, pending.filter(other => contradicts(fact, other, ctx))]));
        const covers = [...candidates.map(fact => [fact]), ...candidates.flatMap((a, i) => candidates.slice(i + 1).map(b => [a, b]))]
            .map(facts => ({ facts, covered: new Set(facts.flatMap(fact => hits.get(fact))) }))
            .sort((a, b) => b.covered.size - a.covered.size || a.facts.length - b.facts.length
                || a.facts.reduce((sum, fact) => sum + fact.tier, 0) - b.facts.reduce((sum, fact) => sum + fact.tier, 0));
        const full = covers.find(cover => cover.covered.size === pending.length);
        if (full) return { question, ok: true, swapped: false, swaps: [], facts: full.facts };
        if (fixed) return { question, ok: false, swapped: false, swaps: [] };
        const ownNames = new Set([item.n, displayName(item.t || '')].map(normalizeAnswer));
        const pool = (ctx.items || []).filter(other => other.c === item.c && other.q !== item.q && !other.nq && !ownNames.has(normalizeAnswer(other.n))
            && !sameArticle(item, other) && !isNamePart(item.n, other.n) && !wrong.includes(other)
            && !(text && choiceConflict({ id: other.q, label: other.n, correct: false }, { question, item, ctx, text, sameText })));
        for (const cover of covers.slice(0, 8)) {
            const missing = pending.filter(other => !cover.covered.has(other));
            if (missing.length > maxSwaps) continue;
            const taken = new Set([item, ...wrong].map(other => normalizeAnswer(other.n)));
            const kept = wrong.filter(other => !missing.includes(other));
            const swaps = [];
            for (const from of missing) {
                const best = pool.filter(to => !taken.has(normalizeAnswer(to.n)) && swapSimilar(item, from, to, ctx)
                    && cover.facts.some(fact => contradicts(fact, to, ctx) && !namedIn(fact.value, to.n))
                    && ![...kept, ...swaps.map(swap => swap.to)].some(chosen => sameArticle(chosen, to)))
                    .map(to => ({ to, value: swapScore(item, from, to, ctx) + (clueHash(`${item.q}|${to.q}`) % 1000) / 2000 }))
                    .sort((a, b) => b.value - a.value)[0];
                if (!best) break;
                taken.add(normalizeAnswer(best.to.n));
                swaps.push({ from, to: best.to });
            }
            if (swaps.length < missing.length) continue;
            // Pořadí možností zůstane: náhrada dostane místo možnosti, kterou nahradila
            const choices = question.choices.map(choice => {
                const swap = swaps.find(entry => entry.from.q === choice.id);
                return swap ? { ...choice, id: swap.to.q, label: swap.to.n } : choice;
            });
            return { question: { ...question, choices }, ok: true, swapped: true, swaps: swaps.map(swap => ({ from: swap.from.q, to: swap.to.q })), facts: cover.facts };
        }
        return { question, ok: false, swapped: false, swaps: [] };
    };

    // Dobývání (app.js conquestRound → conquest.js completeQuestion): které nesprávné možnosti vyvrací popis a které jednotlivá
    // fakta, a rozlišující údaje s možnostmi, které vyvracejí. completeQuestion podle toho, co opravdu ukáže, doplní údaj, nebo
    // otázku vzdá. Vrátí null, když otázka není na čtyři položky tématu.
    const uniqueInfo = ({ item, ctx, question, text = '', facts = [] }) => {
        const wrong = wrongItemsOf(question, ctx);
        if (!wrong || !item) return null;
        const excluded = (list) => wrong.filter(other => list.some(fact => contradicts(fact, other, ctx))).map(other => other.q);
        const mentioned = text ? clueFactsOf(item, ctx).facts.filter(fact => !fact.never && isFactVisible(fact.value, text, fact.label)) : [];
        return {
            wrong: wrong.map(other => other.q),
            text: excluded(mentioned),
            facts: (facts || []).map(fact => excluded(parseClueFact(item, String(fact.label), fact.value, ctx))),
            clues: clueCandidates(item, ctx, question).slice(0, SWAP_FACTS)
                .map(fact => ({ label: fact.label, value: fact.value, excludes: excluded([fact]) })).filter(entry => entry.excludes.length)
        };
    };

    // Obecný popis (jen povolání či druh, bez roku, čísla, vlastního jména a názvu díla) se prodlouží o další věty úvodu, dokud
    // v něm konkrétní údaj nebude (nejvýš dvě věty, celkem do ~420 znaků)
    const isSpecificText = (text) => {
        const value = String(text || '');
        if (/\d/.test(value) || /[„"“]/.test(value)) return true;
        return splitSentences(value).some(sentence => sentence.replace(/\[\*\*\*\]/g, ' ').split(/\s+/).filter(Boolean).slice(1).some(word => /^\p{Lu}/u.test(word)));
    };
    const MAX_EXTENDED_LENGTH = 420;
    // Bohatší otázka (buildQuestionTexts, rich): kolik dalších vět úvodu a celkem kolik znaků smí text otázky mít (plocha popisu se
    // na telefonu posouvá, otázka ani tlačítka se nehnou)
    // Otázky dne (denní módy podle dne otázky, výzvy a turnaj podle dne hraní) před RICH_TEXT_FROM ukazují text jako dřív (composeRound:
    // legacyRich), ať se dnešní sada nezmění; trénink hned
    const RICH_TEXT_FROM = '2026-12-07';
    const RICH_TEXT_SENTENCES = 4;
    const RICH_TEXT_LENGTH = 620;
    // Kratší text otázky pro hru s časem na odpověď (textMax: jen Karetní duel, DUEL_TEXT_LENGTH; 0 = bez omezení): z už zakrytého popisu
    // zůstanou věty od začátku, které se do textMax znaků vejdou. Řeže se jen na konci věty, první věta zůstane vždy a zkrácený text nesmí
    // zůstat skoro prázdný ani přijít o jediný konkrétní údaj (rok, číslo, jméno). seen = zakrytý text, vrátí { text, left: zbytek }
    const DUEL_TEXT_LENGTH = 220;
    const TEXT_SPARE = 60;
    const MIN_SHORT_WORDS = 8;
    // Text každé otázky, ať se na telefonu vejde bez posouvání (přání uživatele 30. 12. 2026): otázky dne, výzvy a turnaj od
    // SHORT_TEXT_FROM, trénink hned. Zbylé věty jsou v nápovědě Další věty, i ta má nejvýš tolik znaků.
    const SHORT_TEXT_FROM = '2026-12-31';
    const SCREEN_TEXT_LENGTH = 280;
    const shortenText = (seen, textMax) => {
        const value = String(seen || '');
        if (!textMax || value.length <= textMax) return { text: value, left: '' };
        const sentences = joinedSentences(value);
        const all = sentences.slice(1).map((_, index) => ({ text: sentences.slice(0, index + 1).join(' '), left: sentences.slice(index + 1).join(' ') }));
        const cuts = all.filter(({ text }) => !isScantText(text) && countRealWords(text) >= MIN_SHORT_WORDS && (isSpecificText(text) || !isSpecificText(value)));
        // Nejdelší text do textMax, jinak nejkratší delší. Text s méně než MIN_DESCRIPTION_WORDS slovy (chudý popis) jen místo hodně dlouhého
        const rich = cuts.filter(({ text }) => countRealWords(text) >= MIN_DESCRIPTION_WORDS);
        const best = (list) => list.filter(({ text }) => text.length <= textMax).pop() || list.find(({ text }) => text.length <= textMax + TEXT_SPARE);
        // Konkrétní údaj (jméno, číslo) až v pozdější větě: hodně dlouhý text se zkrátí i bez něj, zůstane v nápovědě Další věty
        const plain = () => best(all.filter(({ text }) => !isScantText(text) && countRealWords(text) >= MIN_DESCRIPTION_WORDS));
        return best(rich) || (value.length > textMax + TEXT_SPARE ? best(cuts) || plain() || rich[0] || cuts[0] : null) || { text: value, left: '' };
    };
    const joinedSentences = (value) => { const list = value.split(SEEN_SENTENCES).filter(Boolean); return Popis ? Popis.joinOrdinals(list) : list; };

    // Neinformativní popis (od BARE_TEXT_FROM): po odečtení zakrytých míst, obecných slov druhu a kategorie (druh, rod, ptáka, obec,
    // film…, štítek druhu, kategorie, slova zadání) a spojek nezbudou aspoň MIN_BARE_WORDS obsahová slova ani číslo či vlastní jméno,
    // a text nevyvrací žádnou nesprávnou možnost („Druh ptáka rodu [***].“). Takový popis se neukáže vůbec: otázku nesou fakta
    // ukázaná hned (nejvíc rozlišující mezi možnostmi) a u témat, kde je fotka hlavní vodítko (topic.leadPhoto), fotka zdarma.
    // Otázky dne před BARE_TEXT_FROM (composeRound: legacyBare – denní módy, výzvy, turnaj) zůstanou jako dřív; trénink hned.
    const BARE_TEXT_FROM = '2026-11-27';
    // Otázka bez opory (od SUPPORT_FROM): chudý popis („[***] je rod vřeckovýtrusných hub.“) a nic dalšího ukázaného hned (žádná fakta,
    // rozlišující údaj ani obrázek). composeRound ji doplní jen zobrazením (možnosti se nemění): další věty úvodu přejdou do popisu,
    // jinak se hned ukáže ověřená fotka položky, jinak fakta z pozdější nápovědy. Co nic z toho nemá, vrátí rescue 'none' (trénink
    // ji vymění). Otázky dne před SUPPORT_FROM (composeRound: legacySupport – denní módy podle dne otázky, výzvy podle dne hraní)
    // zůstanou jako dřív, ať se dnešní sada nezmění; trénink hned
    const SUPPORT_FROM = '2026-12-08';
    // Skoro prázdný popis (od SCANT_TEXT_FROM): po zakrytí jediná věta s nejvýš MAX_SCANT_WORDS obsahovými slovy („Oficiální platidlo
    // v [***].“, „Japonský judista.“) nebo žádný popis je chudý vždy, ať fakta ukázaná hned (Kontinent, Od roku) odpověď určí, nebo ne.
    // composeRound ho doplní stejnou cestou jako otázku bez opory: další věty úvodu do popisu (vždy, když jsou), jinak ověřená fotka
    // hned, jinak fakta z kterékoli nápovědy, dokud jich hráč hned nevidí aspoň MIN_SCANT_LEAD_FACTS; co nemá nic z toho, vrátí rescue
    // 'none' (trénink ji vymění). Otázky dne před SCANT_TEXT_FROM (composeRound: legacyScant – denní módy podle dne otázky, výzvy podle
    // dne hraní) zůstanou jako dřív, ať se dnešní sada nezmění; trénink hned
    const SCANT_TEXT_FROM = '2026-12-14';
    // Popis s mnoha zakrytými místy se poskládá z jiných vět (calmerTexts, popis-citelnost.js), otázky dne před STARS_FROM jako dřív
    const STARS_FROM = Popis ? Popis.FROM : '9999-12-31';
    const MAX_SCANT_WORDS = 3;
    const MIN_SCANT_LEAD_FACTS = 3;
    const MIN_BARE_WORDS = 2;
    const MIN_BARE_LEAD_FACTS = 2;
    const QUALIFIER_WORD = /^(?:nej|hlavn|zanikl|vyhynul|byval|fiktivn|bajn|mytick|legendarn)/;
    const KIND_WORDS = ['druh', 'druhy', 'poddruh', 'rod', 'rodu', 'čeleď', 'čeledi', 'řád', 'řádu', 'třída', 'třídy', 'kmen', 'kmene', 'odrůda', 'plemeno',
        'pták', 'ptáka', 'ptáků', 'savec', 'savce', 'savců', 'ryba', 'ryby', 'plaz', 'plaza', 'obojživelník', 'hmyz', 'hmyzu', 'živočich', 'živočicha', 'zvíře',
        'rostlina', 'rostliny', 'strom', 'keř', 'bylina', 'houba', 'houby', 'organismus', 'obec', 'obce', 'město', 'města', 'městys', 'vesnice', 'část', 'části',
        'okres', 'okrese', 'kraj', 'kraji', 'film', 'filmu', 'seriál', 'kniha', 'knihy', 'román', 'dílo', 'píseň', 'skladba', 'album', 'skupina', 'osoba', 'člověk',
        'typ', 'pojem', 'věc', 'předmět', 'látka', 'sloučenina', 'prvek', 'minerál', 'nerost', 'hornina', 'stavba', 'budova', 'místo', 'položka', 'jméno', 'název',
        'nějaký', 'nějaká', 'jeden', 'jedna', 'jako', 'který', 'která', 'které', 'patří', 'patřící', 'je', 'byl', 'byla', 'bylo'];
    const bareStopKeys = (() => { let keys = null; return () => keys || (keys = new Set(KIND_WORDS.map(word => wordKey(normalizeAnswer(word))))); })();
    // known = obecná slova otázky (zadání, štítek druhu, kategorie, slova tématu); ctx s question a item dovolí ověřit, jestli text
    // vyvrací nějakou nesprávnou možnost (pak informativní je, i když je krátký: „Zimbabwský politik.“ mezi politiky jiných zemí)
    const isBareText = (text, { known = '', item = null, ctx = null, question = null } = {}) => {
        const value = String(text || '').trim();
        if (!value) return true;
        if (/\d/.test(value) || /[„"“]/.test(value)) return false;
        // Vlastní jméno uprostřed věty (Neophron, Afrika), ne zakryté místo
        const named = splitSentences(value).some(sentence => sentence.replace(/\[\*\*\*\]/g, ' ').split(/\s+/).filter(Boolean).slice(1).some(word => /^\p{Lu}/u.test(word)));
        if (named) return false;
        const stop = new Set([...bareStopKeys(), ...contentWords(known).map(wordKey)]);
        const words = contentWords(value).filter(word => !stop.has(wordKey(word)));
        // Jedno slovo, které samo zařadí (hlavní město, zaniklý, nejvyšší…), je údaj
        if (words.length >= MIN_BARE_WORDS || words.some(word => QUALIFIER_WORD.test(word))) return false;
        if (words.length && item && ctx && question) {
            const check = identifyAnswer({ item, ctx, question, text: value, facts: [] });
            const wrong = wrongItemsOf(question, ctx);
            if (check && wrong && check.open.length < wrong.length) return false;
        }
        return true;
    };
    // Fakta ukázaná hned u neinformativního popisu: nejdřív ta, která vyvrátí nejvíc nesprávných možností (stálé pořadí při shodě)
    const rankLeadFacts = (facts, item, ctx, wrong) => {
        if (!wrong || !wrong.length || !item || !ctx) return facts;
        const hits = (fact) => wrong.filter(other => parseClueFact(item, String(fact.label), fact.value, ctx).some(parsed => contradicts(parsed, other, ctx))).length;
        return facts.map((fact, order) => ({ fact, order, hits: hits(fact) })).sort((a, b) => b.hits - a.hits || a.order - b.order).map(entry => entry.fact);
    };

    // Skoro prázdný popis (od SCANT_TEXT_FROM): žádný, nebo jediná věta s nejvýš MAX_SCANT_WORDS obsahovými slovy (bez zakrytých míst,
    // spojek a pomocných sloves: „[***] je americký filmový herec.“ má tři)
    const isScantText = (text) => {
        const value = String(text || '').trim();
        return !value || (splitSentences(value).length <= 1 && contentWords(value).length <= MAX_SCANT_WORDS);
    };

    // --- Nápovědy otázky: jedna cesta pro hru (app.js) i audit (scripts/lib/audit.mjs) ---
    //
    // Zásada: nápověda se nabídne jen tehdy, když přidá něco nového. Známé je už to, co hráč vidí bez nápovědy – otázka, štítek
    // druhu a kategorie, popisek obrázku, to, co mají všechny čtyři možnosti společné („Praha“ u čtyř obvodů) – a všechno,
    // co ukázaly dřívější nápovědy (text, další věty, fakta, roky na ose). Text, který nevznikl z článku (náhradní popis
    // z Wikidat, zadržený text), nápovědou není nikdy – pozná se podle původu (origin z buildQuestionTexts), ne podle znění.

    // Slova, která v porovnání textů nic nenesou (spojky, zájmena, pomocná slovesa)
    const PLAIN_WORDS = new Set(['jako', 'jeho', 'jeji', 'jejich', 'ktery', 'ktera', 'ktere', 'kteri', 'kterou', 'kterem', 'kterym', 'kterych', 'jsou', 'byl', 'byla',
        'bylo', 'byli', 'byly', 'bude', 'jest', 'take', 'tak', 'ale', 'nebo', 'jen', 'uz', 'nez', 'aby', 'pro', 'pri', 'pred', 'pod', 'nad', 'mezi', 'jeden',
        'jedna', 'jedno', 'jednoho', 'jedne', 'jednim', 'tento', 'tato', 'toto', 'tyto', 'tohoto', 'teto', 'tomto', 'tim', 'ten', 'ta', 'to', 'se', 'si', 'je',
        'jej', 'ji', 'jim', 'nim', 'nich', 'ni', 'ze', 've', 'na', 'do', 'od', 'po', 'za', 'ke', 'kde', 'kdy', 'co', 'cim', 'coz', 'take', 'rovnez', 'pak',
        'the', 'and', 'of', 'des', 'les', 'der', 'die', 'das', 'und', 'von']);
    const contentWords = (text) => normalizeAnswer(String(text || '').replace(/\[\*\*\*\]/g, ' ')).split(' ')
        .filter(word => word && (/\d/.test(word) || word.length >= 3) && !PLAIN_WORDS.has(word));
    // Klíč slova pro porovnání bez koncovek (geoglyfy × geoglyfů, obrazce × obrazců); čísla celá
    const wordKey = (word) => /^\d+$/.test(word) ? word : word.slice(0, Math.max(3, Math.min(5, word.length - 2)));
    // Slova textu, která v known ještě nebyla
    const newWords = (text, known) => {
        const keys = new Set(contentWords(known).map(wordKey));
        return contentWords(text).filter(word => !keys.has(wordKey(word)));
    };
    // Přidá text něco nového? Aspoň tři nová slova (u kratšího textu všechna) a aspoň čtvrtina jeho slov – jinak je to
    // stejný nebo skoro stejný text jako dřív (další věty, které opakují popis)
    const MIN_NEW_WORDS = 3;
    const MIN_NEW_SHARE = 0.25;
    const addsInformation = (text, known) => {
        const words = contentWords(text);
        if (!words.length) return false;
        const fresh = newWords(text, known).length;
        return fresh >= Math.min(MIN_NEW_WORDS, words.length) && fresh / words.length >= MIN_NEW_SHARE;
    };
    // Co mají všechny možnosti společné (Praha u Praha 1 až Praha 22): nic nerozliší, hráč to ví z možností samých
    const commonChoiceText = (question) => {
        const choices = (question && question.choices) || [];
        if (choices.length < 2) return '';
        const rest = choices.slice(1).map(choice => new Set(choiceTokens(choice.label)));
        return normalizeAnswer(choices[0].label).split(' ').filter(word => word && rest.every(tokens => tokens.has(choiceTokens(word)[0]))).join(' ');
    };

    // Slepá mapa v měřítku, které rozliší možnosti: když všechny možnosti leží blízko sebe (obvody jednoho města, místa jednoho
    // státu), mapa se přiblíží na ně – na celé zemi by byla tečka tam, kde ji čekají všechny možnosti. Ostatní možnosti jsou na
    // mapě šedé tečky. Jen přiblížení: rozložené možnosti nechají výřez tématu (rozhodne mapExtent). fit = { lat, lon, span }
    // (střed a šířka ve stupních délky), others = poloha ostatních možností; výřez se vejde i do nízkého panelu (FIT_ASPECT).
    const FIT_PAD = 1.8;
    const FIT_ASPECT = 2;
    const MIN_FIT_SPAN = 0.08;
    // Přiblížit, jen když možnosti zaberou nejvýš tolik výřezu tématu
    const FIT_SHARE = 0.5;
    // Nejužší výřez, na kterém obrysy států ještě něco ukážou (ve stupních délky)
    const WORLD_MIN_SPAN = 2;
    const pointOf = (other, ctx) => {
        const coords = ctx.topic.coords ? ctx.topic.coords(other, ctx) : other.la !== undefined ? { lat: other.la, lon: other.lo } : null;
        return coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lon) ? coords : null;
    };
    const choicePoints = (question, ctx) => {
        if (!question || question.type !== 'name' || question.match || !ctx.byId) return [];
        return (question.choices || []).map(choice => {
            const other = ctx.byId.get(choice.id);
            const point = other && pointOf(other, ctx);
            return point ? { lat: point.lat, lon: point.lon, correct: Boolean(choice.correct) } : null;
        }).filter(Boolean);
    };
    const choicesView = (points) => {
        const lons = points.map(point => point.lon);
        const ys = points.map(point => mercatorY(point.lat));
        const lonRange = Math.max(...lons) - Math.min(...lons);
        if (lonRange > 180) return null;
        const span = Math.max(Math.max(lonRange, (Math.max(...ys) - Math.min(...ys)) * FIT_ASPECT) * FIT_PAD, MIN_FIT_SPAN);
        return { lat: inverseMercatorY((Math.max(...ys) + Math.min(...ys)) / 2), lon: (Math.max(...lons) + Math.min(...lons)) / 2, span: Math.round(span * 1000) / 1000 };
    };
    const fitMapToChoices = (spec, question, ctx) => {
        if (!spec || spec.type !== 'map') return spec;
        const points = choicePoints(question, ctx);
        if (points.length < 2 || points.filter(point => point.correct).length !== 1) return spec;
        const view = choicesView(points);
        if (!view) return spec;
        // Obrysy států (svět 1 : 110 mil.) jsou na užším výřezu nepoužitelné: možnosti blíž u sebe (mrakodrapy jednoho města)
        // mapa bez dat regionů nerozliší a místo, které mají společné, hráč z možností zná – taková mapa nápovědou není
        if (!spec.regional && view.span < WORLD_MIN_SPAN) return null;
        // Jestli se přiblíží, rozhodne mapExtent podle výchozího výřezu (u regionu celý stát z dat) a FIT_SHARE
        return { ...spec, fit: view, others: points.filter(point => !point.correct).map(({ lat, lon }) => ({ lat, lon })) };
    };

    // Nápovědy z plánu kroků: 'photo', 'text' (popis u otázky s obrázkem), 'excerpt' (další věty), 'visual', 'facts'.
    // known = co hráč ví bez nápovědy (otázka, štítek, popisek obrázku, společné části možností), visibleText = zadání a volně
    // viditelný popis, shared = hodnoty faktů, které mají všechny možnosti (nic mezi nimi nerozliší);
    // describeVisual(spec) → { name, icon } nebo null (neznámý druh obrázku)
    const buildHints = (plan, { photoUrl = null, visibleText = '', known = '', shared = new Set(), answers = [], textPhotos = new Set(), omit = [], rootCheck = false,
        extraGeneric = null, photoMasks = {}, describeVisual = () => null, choices = null } = {}) => {
        // Fakt prozradí odpověď i tehdy, když obsahuje kterýkoli její tvar nebo začíná stejným kořenem jako jméno
        // (Těží se z něj: antimon u Antimonitu); společná kontrola s popisem (factRevealsAnswer)
        const rootNames = rootCheck && answers.length ? specificWords(answers, extraGeneric) : '';
        const revealsAnswer = (fact) => factRevealsAnswer(fact, answers, { isGeneric: (word) => isGenericWord(word, extraGeneric), rootNames });
        // Fakt s výrazným slovem správné možnosti (choices: možnosti otázky na název; stejná kontrola jako popis, answerWordsLeft) se
        // nenabídne – od MASK_RULES_FROM, dřív se nekontroloval (výběr možností denních módů podle nápověd se nemění)
        const choiceWordIn = (fact) => !legacyMasking && Boolean(choices) && answerWordsLeft(String(fact.value), choices, { isGeneric: (word) => isGenericWord(word, extraGeneric) }).length > 0;
        const hints = [];
        // Co už hráč viděl: zadání, známé věci a obsah všech dřívějších nápověd (text, další věty, fakta, roky na ose)
        let shownBefore = '';
        const seen = () => `${visibleText} · ${known} · ${shownBefore}`;
        for (const step of plan || []) {
            let hint = null;
            if (step.kind === 'photo' && photoUrl) hint = { kind: 'photo', label: 'fotka', icon: 'image' };
            // Popis u otázky s obrázkem: jen text z článku a jen když přidá něco nového; název díla (showName) je nový vždy
            if (step.kind === 'text') {
                const text = step.origin === 'article' && countRealWords(step.text) >= 3 && addsInformation(step.text, seen()) ? step.text : '';
                if (text || step.name) hint = { kind: 'text', text, name: step.name || '', label: step.name ? (text ? 'název a popis' : 'název') : 'popis', icon: 'quote' };
            }
            // Další věty z úvodu článku (bez jména), jen když nejsou (skoro) stejné jako to, co už hráč četl
            if (step.kind === 'excerpt' && step.text && addsInformation(step.text, seen())) hint = { kind: 'excerpt', text: step.text, label: 'další věty', icon: 'book-open' };
            // Obrázek s napsanou odpovědí (portrét autora se jménem) nápovědou není
            const textImage = step.spec && step.spec.type === 'image' && textPhotos.has(step.spec.file);
            const visual = step.kind === 'visual' && step.spec ? describeVisual(step.spec) : null;
            if (visual && !timelineKnown(step.spec, seen()) && !scaleKnown(step.spec, seen()) && !textImage) {
                const masks = step.spec.type === 'image' && photoMasks[step.spec.file];
                // Událost na časové ose se jménem odpovědi (autor, režisér) by ji prozradila: vynechá se jako události s hádanou položkou
                const spec = step.spec.type === 'timeline' && answers.length ? { ...step.spec, hide: [step.spec.hide, ...answers].filter(Boolean).join(', ') } : step.spec;
                hint = { kind: 'visual', spec: masks ? { ...spec, masks } : spec, label: visual.name, icon: visual.icon };
            }
            if (step.kind === 'facts') {
                // omit = jména nesprávných možností (Sourozenci: Chiméra, Hydra u Kerberose by je vyřadili)
                const facts = dropChoiceNames(dropKnownFacts(step.facts || [], seen()), omit)
                    .filter(fact => !shared.has(String(fact.value)) && !revealsAnswer(fact) && !choiceWordIn(fact));
                // extra = vlastní nápověda tématu; po odpovědi se ukáže i mezi fakty
                if (facts.length) hint = { kind: 'facts', facts, label: step.label || 'čísla a fakta', icon: step.icon || 'info', extra: Boolean(step.label) };
            }
            if (!hint) continue;
            if (hint.kind === 'text') shownBefore += ` · ${hint.name} ${hint.text}`;
            if (hint.kind === 'excerpt') shownBefore += ` · ${hint.text}`;
            if (hint.kind === 'facts') shownBefore += ` · ${hint.facts.map(fact => fact.value).join(' · ')}`;
            if (hint.kind === 'visual' && hint.spec.type === 'timeline' && !hint.spec.blind) {
                shownBefore += ` · ${[...(hint.spec.points || []), ...(hint.spec.spans || []).flatMap(span => [span.from, span.to])].filter(year => Number.isFinite(year) && year >= 100).join(' · ')}`;
            }
            let key = hint.kind;
            for (let n = 2; hints.some(other => other.key === key); n++) key = `${hint.kind}-${n}`;
            hints.push({ key, ...hint });
        }
        return hints;
    };

    // Kolik slov skutečného textu (bez zakrytých míst) má popis mít, aby z něj šla odpověď poznat nebo aspoň odhadnout,
    // a kolik další věty, aby byly nápovědou
    const MIN_DESCRIPTION_WORDS = 14;
    const MIN_EXCERPT_WORDS = 8;
    // Nápovědy jedné otázky: plán tématu (u století současníci a osa bez letopočtů, u vzorce složení), jinak fotka → obrazová
    // nápověda → čísla a fakta; před ně další věty úvodu a u otázky s obrázkem popis. texts = výsledek buildQuestionTexts,
    // shown = obrázek otázky (topic.questionImage), special = otázka zvláštního druhu. Vrátí nápovědy, fakta ukázaná hned
    // v okně (u chudého popisu), thin a to, co hráč vidí bez nápovědy (visibleText, known).
    // unique: false = bez rozlišujícího údaje (audit jednoznačnosti: stav „před“); cluePair = smí rozlišovat dva údaje spolu (když
    // možnosti měnit nejde); vrátí i unresolved = nesprávné možnosti, které nevyvrací nic, co hráč vidí (uniqueChoices je vymění)
    // support = otázka bez opory (composeRound od SUPPORT_FROM): chudý popis bez faktů ukázaných hned dostane fakta z kterékoli nápovědy
    // photoFacts = údaj místo fotky, která rozhoduje sama a nenačetla se (composeRound: photoDecides); ukáže se jako rozlišující údaj
    const planRound = ({ item, ctx, question, texts, typeLabel, shown = null, special = false, photoUrl = null, describeVisual = () => null, photoMasks = {}, textPhotos = new Set(), unique = true, cluePair = false, support = false, photoFacts = null }) => {
        const { topic } = ctx;
        const category = (topic.categories || []).find(entry => entry.key === item.c) || { key: item.c, label: item.c, one: topic.words.one };
        // bare = popis byl neinformativní a neukáže se (composeRound, isBareText): fakta ukázaná hned jsou ta nejvíc rozlišující
        const { questionText = '', moreText = '', origin = 'article', bare = false } = texts;
        // Příliš chudý popis („Zimbabwský politik.“) nestačí k odpovědi: když je popis jediná opora otázky, je „thin“
        // Vlastní zajímavost (origin 'zajimavost', calmerTexts) stačí: co mezi možnostmi neurčí, doplní rozlišující údaj
        const thin = !shown && !special && origin !== 'zajimavost' && (origin !== 'article' || countRealWords(questionText) < MIN_DESCRIPTION_WORDS);
        const visual = topic.visual ? topic.visual(item, ctx, question.type) : null;
        // Otázka na mapě nápovědy nemá (popis i fakta by místo prozradily)
        const basePlan = question.type === 'map' ? [] : (topic.hints && topic.hints(item, ctx, question.type))
            || [{ kind: 'photo' }, { kind: 'visual', spec: visual }, { kind: 'facts', facts: topic.facts(item, ctx, question.type) }];
        // Pokračování úvodu článku (zakryté stejně jako popis) je první, nejlevnější nápověda; bez dost skutečných slov se vynechá
        const withExcerpt = countRealWords(moreText) >= MIN_EXCERPT_WORDS ? [{ kind: 'excerpt', text: moreText }, ...basePlan] : basePlan;
        // U otázky s obrázkem (obraz, vlajka, nerost…) se hádá z obrázku; popis je až první nápověda, ne hned viditelná záložka
        const plan = shown ? [{ kind: 'text', text: questionText, origin, name: question.showName ? item.n : '' }, ...withExcerpt] : withExcerpt;
        // Bez nápovědy hráč vidí otázku, štítek a (bez obrázku) popis s názvem díla; u otázky s obrázkem jsou název i popis až
        // v první nápovědě. Známé je i to, co mají společné všechny možnosti
        const visibleText = [question.title, typeLabel, ...(shown ? [] : [question.showName ? item.n : '', questionText])].filter(Boolean).join(' · ');
        const known = [category.one, category.label, shown && shown.label, commonChoiceText(question)].filter(Boolean).join(' · ');
        // Fakt, který mají všechny nesprávné možnosti stejný jako správná, mezi nimi nepomůže vybrat
        const wrongItems = question.type === 'name' && ctx.byId ? (question.choices || []).filter(choice => !choice.correct).map(choice => ctx.byId.get(choice.id)).filter(Boolean) : [];
        // Porovnává se hodnota bez ohledu na popisek: nápověda tématu ji může nazvat jinak než seznam faktů (Stát × Patří k: USA
        // u čtyř amerických států)
        const factValues = (other) => new Set(topic.facts(other, ctx, question.type).map(fact => String(fact.value)));
        const wrongFacts = wrongItems.map(factValues);
        const shared = new Set(wrongFacts.length ? [...factValues(item)].filter(value => wrongFacts.every(values => values.has(value))) : []);
        let hints = buildHints(plan, {
            // Fotka, kterou otázka ukazuje hned, už nápovědou není; fotka s napsanou odpovědí také ne
            photoUrl: (shown && shown.file === item.im) || textPhotos.has(item.im) ? null : photoUrl,
            visibleText, known, shared, answers: answerNamesFor(question, item, ctx), textPhotos, photoMasks, describeVisual,
            rootCheck: question.type === 'name', extraGeneric: genericWordsOf(ctx), choices: question.type === 'name' && !question.showName && !question.match ? question.choices : null,
            omit: question.match ? [] : (question.choices || []).filter(choice => !choice.correct).map(choice => choice.label)
        }).map(hint => hint.kind === 'visual' && hint.spec.type === 'map' ? { ...hint, spec: fitMapToChoices(hint.spec, question, ctx) } : hint)
            .filter(hint => !(hint.kind === 'visual' && !hint.spec));
        let leadFacts = [];
        if (thin) {
            const rank = bare && wrongItems.length ? (facts) => rankLeadFacts(facts, item, ctx, wrongItems) : (facts) => facts;
            ({ hints, leadFacts } = takeLeadFacts(hints, bare && wrongItems.length ? rank : null));
            // Bez popisu (neinformativní) aspoň MIN_BARE_LEAD_FACTS fakta: doplní je další nápovědy faktů (i vlastní nápovědy tématu:
            // země původu, směr), nejvíc rozlišující první; poslední nápověda otázky (vědecký název, nejsilnější vodítko) zůstane nápovědou
            if (bare && leadFacts.length < MIN_BARE_LEAD_FACTS) {
                const last = hints[hints.length - 1];
                const pool = rank(hints.filter(hint => hint.kind === 'facts' && hint !== last).flatMap(hint => hint.facts));
                const extra = pool.slice(0, MIN_BARE_LEAD_FACTS - leadFacts.length);
                if (extra.length) {
                    leadFacts = [...leadFacts, ...extra];
                    hints = hints.map(hint => hint.kind === 'facts' ? { ...hint, facts: hint.facts.filter(fact => !extra.includes(fact)) } : hint).filter(hint => !(hint.kind === 'facts' && !hint.facts.length));
                }
            }
            // Otázka bez opory (support): fakta z kterékoli nápovědy faktů, i z poslední (vědecký název, podrobnosti) – nejsilnější
            // vodítko hned je lepší než otázka, na kterou bez nápovědy nejde odpovědět; nejvíc rozlišující mezi možnostmi první.
            // support = true: bez faktů hned doplní MIN_BARE_LEAD_FACTS; číslo (skoro prázdný popis, od SCANT_TEXT_FROM): doplní fakta
            // ukázaná hned do tolika
            const supportFacts = support === true ? (leadFacts.length ? 0 : MIN_BARE_LEAD_FACTS) : Math.max(0, Number(support) - leadFacts.length) || 0;
            if (supportFacts) {
                const ranked = wrongItems.length ? (facts) => rankLeadFacts(facts, item, ctx, wrongItems) : (facts) => facts;
                const extra = ranked(hints.filter(hint => hint.kind === 'facts').flatMap(hint => hint.facts)).slice(0, supportFacts);
                if (extra.length) {
                    leadFacts = [...leadFacts, ...extra];
                    hints = hints.map(hint => hint.kind === 'facts' ? { ...hint, facts: hint.facts.filter(fact => !extra.includes(fact)) } : hint).filter(hint => !(hint.kind === 'facts' && !hint.facts.length));
                }
            }
            // Fakta ukázaná hned v okně hráč zná: nápověda, která je jen opakuje (osa s roky vlády, které už jsou mezi fakty), vypadne
            const lead = `${visibleText} · ${known} · ${leadFacts.map(fact => fact.value).join(' · ')}`;
            hints = hints.map(hint => hint.kind === 'facts' ? { ...hint, facts: dropKnownFacts(hint.facts, lead) } : hint)
                .filter(hint => !(hint.kind === 'facts' && !hint.facts.length) && !(hint.kind === 'visual' && (timelineKnown(hint.spec, lead) || scaleKnown(hint.spec, lead))));
        }
        // Rozlišující údaj: když to, co hráč vidí bez nápovědy (zadání, štítek, popis, fakta u chudého popisu), mezi možnostmi odpověď
        // neurčí, ukáže se hned i údaj z dat, který ostatní možnosti vyvrací. Nápověda, která ho jen opakuje, ho už neukáže znovu
        const found = photoFacts && !special ? { clue: photoFacts, open: [] } : unique && !special ? clueFor({ item, ctx, question, shown, facts: leadFacts, pair: cluePair,
            text: shown ? [question.title, typeLabel].filter(Boolean).join(' · ') : visibleText }) : { clue: [], open: [] };
        const { clue } = found;
        // Pojem bez údajů v datech (Chemický prvek, Fotosyntéza, Ohmův zákon): rozlišit ho může jen definice. Plný úvod článku
        // (aspoň MIN_DESCRIPTION_WORDS slov) ho určí, ale data to ověřit neumějí – otázka se nevymění ani nevynechá (definitionOnly)
        const definitionOnly = found.open.length > 0 && !shown && origin === 'article' && countRealWords(questionText) >= MIN_DESCRIPTION_WORDS
            && !clueCandidates(item, ctx, question).length;
        const open = definitionOnly ? [] : found.open;
        if (clue.length) {
            const lead = `${visibleText} · ${known} · ${[...leadFacts, ...clue].map(fact => fact.value).join(' · ')}`;
            hints = hints.map(hint => hint.kind === 'facts' ? { ...hint, facts: dropKnownFacts(hint.facts, lead) } : hint)
                .filter(hint => !(hint.kind === 'facts' && !hint.facts.length));
        }
        return { hints, leadFacts, thin, visibleText, known, visual, clue, unresolved: open.map(other => other.q), definitionOnly };
    };

    // --- Sestavení otázky z textu: jedna cesta pro hru (app.js createRoundData) i audity (scripts/lib/jednoznacnost.mjs) ---
    // Texty (buildQuestionTexts), náhrada nesprávné možnosti, na kterou sedí popis (replaceConflicts), nápovědy a rozlišující údaj
    // (planRound) a jednoznačnost: nesprávná možnost, kterou nevyvrací nic, co hráč vidí, ani žádný údaj z dat, se vymění za
    // podobnou, kterou nejlepší údaj vyvrací (uniqueChoices; možnosti vyvrácené popisem zůstanou) a popis se zakryje znovu. Když to
    // nejde, položka se zeptá jinou otázkou tématu se svým jménem (Do které čeledi patří?, Kdo film režíroval?), která odpověď určí
    // jménem; když ani ta není, otázka je „ambiguous“ (trénink vezme jinou položku, jinde rozliší aspoň dva údaje spolu).
    // swaps = smí se možnosti měnit (denní módy až od svého dne), fixed = pevné možnosti (Dobývání), plain = jen otázka na název
    // (Tajemná otázka), unique: false = stav před úpravou (bez rozlišujícího údaje, prodloužení popisu a výměny; audit)
    const CONVERT_ROLLS = [0.05, 0.22, 0.28, 0.33, 0.42, 0.55, 0.78, 0.9];
    // fallback = krátký popis z Wikidat ({ description, more: '', fallback: true }), který mají všichni hráči. stableChoices (denní
    // módy: app.js options.stableChoices) = střet nesprávné možnosti s popisem i výměna se hledají jen v něm a jméno nesprávné možnosti
    // v úvodu z Wikipedie se pak jen zakryje; stableSwaps (výzvy) = jen výměna podle něj. Možnosti tak nezávisí na tom, jestli se hráči
    // Wikipedie načetla. Rozlišující údaj (jen zobrazení) se vybírá podle textu, který hráč opravdu vidí.
    // shownMissing = fotka v otázce se nenačetla: když mezi možnostmi rozhoduje jen ona (topic.photoDecides: záměrně zaměnitelné útvary
    // v Geologii), ukáže se místo ní hned údaj, který téma vrátí; možnosti se nemění
    // daily = pravidla Kvízu dne a Dnešních otázek (denni-vyber.js rules, od jeho FROM; null = ostatní hry a dřívější dny): na otázku, u které
    // daily.adjust vrátí null, se položka nepřevede (hádací druhy; desetiletí dostane možnosti ob jedno), možnost se stejným krátkým popisem zůstane (choiceConflict sameText)
    // a věta se jménem nesprávné možnosti se vynechá (buildQuestionTexts avoid)
    const composeRoundNow = ({ item, ctx, question, special = false, fetched, fallback = null, stableChoices = false, stableSwaps = false, shown = null, rng = Math.random,
        photoUrl = null, describeVisual = () => null, photoMasks = {}, textPhotos = new Set(), swaps = true, fixed = false, plain = false, unique = true, legacyChoices = false,
        legacyBare = false, legacyAgreement = false, legacyNouns = false, legacyRich = false, legacySupport = false, legacyScant = false, legacyStars = false, legacyPlaces: legacyPlacePick = false, photoReady = false, shownMissing = false, daily = null, textMax = 0 }) => {
        const { topic } = ctx;
        const category = (topic.categories || []).find(entry => entry.key === item.c) || { one: topic.words.one };
        let isSpecial = Boolean(special);
        const stableText = fallback || { description: item.d ? `${item.d.charAt(0).toUpperCase()}${item.d.slice(1)}.` : '', funFacts: [], more: '', fallback: true };
        const sameText = !daily;
        const build = (source, more = {}) => buildQuestionTexts(item, ctx, question, source, { special: isSpecial, extend: unique, short: stableText, rich: unique && !legacyRich, avoid: Boolean(daily), textMax, ...more });
        const photoFacts = shownMissing && !isSpecial && question.type === 'name' && topic.photoDecides ? topic.photoDecides(item, ctx) : null;
        const choiceSource = stableChoices ? stableText : fetched;
        let texts = null;
        let conflict = false;
        let swapped = false;
        let swapList = [];
        let converted = false;
        // Typ položky („obec ve Španělsku“, „král“) nesmí prozradit odpověď
        const typeLabelOf = () => (item.ty && !hideAnswer(item.ty, question, { ...item, ty: '' }, ctx, { type: item.ty }).includes('[***]') ? item.ty : category.one);
        // Rozlišující údaj smí být i dva údaje spolu (A vyvrací část možností, B zbytek): radši dva údaje než snazší možnosti
        const planOf = (source, view = shown, support = false) => planRound({ item, ctx, question, texts: { questionText: source.questionText, moreText: source.moreText, origin: source.origin, bare: Boolean(source.bare) },
            typeLabel: typeLabelOf(), shown: view, special: isSpecial, photoUrl, describeVisual, photoMasks, textPhotos, unique, cluePair: true, support, photoFacts });
        // Možnosti denních módů (stableChoices, stableSwaps) pro den před MASK_RULES_FROM (legacyChoices: app.js podle dne otázky) se
        // vybírají se zakrýváním jako dřív, aby se dnešní sada nezměnila; text, který hráč uvidí (níže), už se zakryje novými pravidly.
        // Stejně místa uvnitř státu (legacyPlaces: den před PLACES_FROM): možnosti bez nich, zobrazený text s nimi
        withLegacyMasking(Boolean(legacyChoices) && (stableChoices || stableSwaps), () => withLegacyPlaces(Boolean(legacyPlacePick) && (stableChoices || stableSwaps), () => {
        texts = build(choiceSource);
        for (let attempt = 0; attempt <= 3; attempt++) {
            const seen = [texts.questionText, texts.moreText].filter(Boolean).join(' ');
            if (!(question.choices || []).some(choice => choiceConflict(choice, { question, item, ctx, text: seen, sameText }))) { conflict = false; break; }
            conflict = true;
            const replaced = fixed || attempt === 3 ? null : replaceConflicts({ question, item, ctx, text: seen, rng, sameText });
            if (!replaced) break;
            question = replaced;
            texts = build(choiceSource);
        }
        if (unique && swaps && !isSpecial) {
            const decideSource = stableChoices || stableSwaps ? stableText : fetched;
            let decideTexts = build(decideSource);
            let decide = planOf(decideTexts);
            // Výměna nejvýš maxSwaps možností za podobné (náhradu vyvrací ukázaný údaj)
            const trySwap = (maxSwaps) => {
                if (!decide.unresolved.length || isSpecial) return;
                const seen = [decideTexts.questionText, decideTexts.moreText].filter(Boolean).join(' ');
                const result = uniqueChoices(question, item, ctx, { fixed, shown, open: decide.unresolved, text: seen, maxSwaps, sameText });
                if (!result.ok || !result.swapped) return;
                question = result.question;
                swapped = true;
                swapList = result.swaps;
                decideTexts = build(decideSource);
                decide = planOf(decideTexts);
            };
            // Jedna vyměněná možnost otázku nezmění; víc vyměněných by z ní udělalo jinou (a často snazší) otázku: pak se položka radši
            // zeptá otázkou se svým jménem (jen se stejným obrázkem otázky; hody pokryjí větve specialQuestion), a teprve když ta není,
            // vymění se až tři možnosti
            trySwap(1);
            if (decide.unresolved.length && !fixed && !plain && topic.specialQuestion) {
                for (const roll of CONVERT_ROLLS) {
                    const seeded = createSeededRandom(`jednoznacne|${item.q}|${roll}`);
                    let first = true;
                    const drawn = topic.specialQuestion(item, ctx, () => { if (first) { first = false; return roll; } return seeded(); });
                    const alt = daily ? daily.adjust(drawn, item) : drawn;
                    const altShown = alt && topic.questionImage ? topic.questionImage(item, ctx, alt.type) : null;
                    if (!alt || !alt.showName || (altShown && altShown.file) !== (shown && shown.file)) continue;
                    question = alt;
                    isSpecial = true;
                    converted = true;
                    break;
                }
            }
            trySwap(3);
        }
        }));
        texts = build(fetched);
        // Nečitelný úvod kvůli přívlastku nesprávné možnosti (od SCANT_TEXT_FROM): „Magnetické pole“ mezi možnostmi s „Elektrickým vodičem“ –
        // každé „elektrický“ v úvodu zakryté udělalo z vět samé [***] a popis byl krátký popis z Wikidat („Fyzikální veličina.“). Když úvod
        // z článku nevyšel a popis je skoro prázdný (isScantText: krátký popis z Wikidat, žádný, nebo jediná krátká věta), sestaví se znovu
        // se zakrytím takového přívlastku jen ve spojení celé možnosti (elektrických vodičů) a bez počítání zakrytého podmětu věty do
        // čitelnosti (tooManyMasksLoose); odpověď se zakrývá stejně a poslední pojistka (leakFreeText) platí. Použije se, jen když popis
        // z článku vyjde a skoro prázdný není. Jen zobrazení: možnosti se vybraly výše. Otázky dne před SCANT_TEXT_FROM (legacyScant) jako dřív
        let loose = false;
        if (!legacyScant && !fixed && !fetched.fallback && isScantText(texts.questionText)) {
            const retry = build(fetched, { looseChoices: true });
            if (retry.origin === 'article' && retry.questionText && !isScantText(retry.questionText)) { texts = retry; loose = true; }
        }
        // Denní módy: jméno nesprávné možnosti v úvodu z Wikipedie se jen zakryje (možnosti se podle něj neměnily); u textu se zakrytím
        // loose i mimo denní módy (možnosti se vybraly podle textu se zakrytím přísnějším)
        if ((stableChoices || loose) && !fixed) {
            const seen = [texts.questionText, texts.moreText].filter(Boolean).join(' ');
            const named = (question.choices || []).filter(choice => !choice.correct && choiceConflict(choice, { question, item, ctx, text: seen }));
            if (named.length) {
                const hide = (value) => (value ? mergeCensored(named.reduce((result, choice) => censorName(result, choice.label), value)) : value);
                texts = { ...texts, questionText: hide(texts.questionText), moreText: hide(texts.moreText) };
            }
        }
        // Složeniny s kmenem odpovědi (elektromagnetického u Magnetického pole) se od SCANT_TEXT_FROM zakryjí (hideAnswerCompounds)
        const compounds = (value) => (!legacyScant && !fixed ? hideAnswerCompounds(value, question, item, ctx) : value);
        texts = { ...texts, questionText: compounds(texts.questionText), moreText: compounds(texts.moreText) };
        // Neinformativní popis („Druh ptáka rodu [***].“; isBareText, od BARE_TEXT_FROM) se neukáže: fakta ukázaná hned budou ta nejvíc
        // rozlišující, a u témat, kde je fotka hlavní vodítko (topic.leadPhoto: zvířata, rostliny), je ověřená fotka (photoReady) součástí
        // otázky zdarma (leadPhoto, jako obrázek otázky; ne v Tajemné otázce ani v Dobývání). Jen zobrazení: možnosti se vybraly výše.
        // Otázky dne před BARE_TEXT_FROM (legacyBare: denní módy podle dne otázky, výzvy a turnaj podle dne hraní) zůstanou jako dřív.
        const present = (source) => {
            let texts = source;
            let leadPhoto = null;
            if (!legacyBare && !shown && question.type !== 'map' && texts.origin !== 'zajimavost') {
                const known = [question.title, typeLabelOf(), category.one, category.label, item.ty, topic.words && topic.words.one, question.showName ? item.n : ''].filter(Boolean).join(' ');
                if (isBareText(texts.questionText, { known, item, ctx, question })) {
                    texts = { ...texts, questionText: '', bare: true };
                    if (!isSpecial && question.type === 'name' && !question.showName && !question.match && !plain && !fixed && photoReady && topic.leadPhoto && topic.leadPhoto(item, ctx, question.type) && isRealPhoto(item.im) && item.ih && !textPhotos.has(item.im)) {
                        leadPhoto = { file: item.im, hash: item.ih, label: 'Fotka', icon: 'image', lead: true };
                    }
                }
            }
            // Přísudek za zakrytým názvem v čísle či rodu, který sedí jen na správnou možnost („[***] jsou město…“ mezi jednotnými názvy),
            // se přepíše na tvar podle většiny možností (neutralizeAgreement, od AGREEMENT_FROM), spona před jmenným přísudkem u názvů
            // s nejistou třídou podle něj („[***] jsou … seriál“ → „[***] je … seriál“, od NOUN_AGREEMENT_FROM; legacyNouns = den před ním).
            // Jen zobrazení: možnosti se vybraly výše.
            if (!legacyAgreement && question.type === 'name' && !question.showName && !question.match) {
                const neutral = (value) => neutralizeAgreement(value, question.choices, { nouns: !legacyNouns });
                texts = { ...texts, questionText: neutral(texts.questionText), moreText: neutral(texts.moreText) };
            }
            return { texts, leadPhoto, plan: planOf(texts, leadPhoto || shown) };
        };
        let { leadPhoto, plan, texts: seenTexts } = present(texts);
        // Popis s mnoha zakrytými místy se poskládá z jiných vět úvodu, u měn z vlastní zajímavosti (calmerTexts, od STARS_FROM; legacyStars =
        // otázky dne před ním). Ne v Tajemné otázce (plain: vlastní nápovědy z vět článku) a nikdy, když by tím otázka přestala být jednoznačná
        // Vlastní zajímavost odpověď určí (platí jen o ní), i když ji data ověřit neumějí
        const article = (source) => !shown && (source.origin === 'zajimavost'
            || (source.origin === 'article' && countRealWords(source.questionText) >= MIN_DESCRIPTION_WORDS && isSpecificText(source.questionText)));
        const isOpen = (view) => view.plan.unresolved.length > 0 && !article(view.texts);
        const calmText = !legacyStars && (!plain || fixed) && question.type !== 'map';
        const calmer = calmText ? calmerTexts({ item, ctx, question, fetched, texts, finish: compounds, textMax }) : null;
        if (calmer) {
            const view = present(calmer);
            if (unique && isOpen(view) && !isOpen({ plan, texts: seenTexts })) { /* popis zůstane */ }
            else ({ leadPhoto, plan, texts: seenTexts } = view);
        }
        texts = seenTexts;
        // Otázka bez opory (od SUPPORT_FROM): chudý popis bez konkrétního údaje (rok, číslo, jméno, název díla; isSpecificText), který
        // mezi možnostmi odpověď neurčí (unresolved), a nic dalšího ukázaného hned (fakta, rozlišující údaj, obrázek). Doplní se jen
        // zobrazením (možnosti se vybraly výše a nemění se): nejdřív další věty úvodu přímo v popisu, pak ověřená fotka položky jako
        // obrázek otázky (photoReady; jen když ji téma nabízí jako nápovědu a není na ní napsaná odpověď), nakonec fakta z kterékoli
        // nápovědy (planRound: support). rescue = čím se doplnila ('excerpt', 'photo', 'facts'); 'none' = nic z toho nemá (trénink
        // ji vymění). Ne u zvláštních otázek, v Tajemné otázce (plain: vlastní nápovědy) ani v Dobývání (fixed: vlastní obsah otázky).
        // Skoro prázdný popis (od SCANT_TEXT_FROM; isScantText) je chudý vždy, i když fakta ukázaná hned odpověď určí („Oficiální
        // platidlo v [***].“ s Kontinentem a Od roku): další věty úvodu přejdou do popisu vždy, fotka a fakta se doplní, dokud hráč
        // hned nevidí fotku nebo aspoň MIN_SCANT_LEAD_FACTS fakta
        let rescue = '';
        const unsupported = (candidate) => candidate.thin && !candidate.leadFacts.length && !candidate.clue.length && candidate.unresolved.length > 0
            && !isSpecificText(texts.questionText);
        const scant = () => !legacyScant && isScantText(texts.questionText);
        const scantNeeds = (candidate) => scant() && !leadPhoto && candidate.leadFacts.length < MIN_SCANT_LEAD_FACTS;
        const needs = (candidate) => (!legacySupport && unsupported(candidate)) || scantNeeds(candidate);
        if (unique && !isSpecial && !plain && !fixed && !shown && !leadPhoto && question.type === 'name' && !question.showName && !question.match && (needs(plan) || scant())) {
            const excerpt = plan.hints.find(hint => hint.kind === 'excerpt');
            // Věta bez souvislosti („Jeho…“, „Tam…“) bez popisu před sebou by nedávala smysl
            if (excerpt && (texts.questionText || !OUT_OF_CONTEXT.test(texts.moreText))) {
                const joined = shortenText([texts.questionText, texts.moreText].filter(Boolean).join(' '), textMax);
                texts = { ...texts, questionText: joined.text, moreText: joined.left, bare: false };
                plan = planOf(texts);
                rescue = 'excerpt';
            }
            const offersPhoto = ((topic.hints && topic.hints(item, ctx, question.type)) || [{ kind: 'photo' }]).some(step => step.kind === 'photo');
            if (needs(plan) && photoReady && offersPhoto && isRealPhoto(item.im) && item.ih && !textPhotos.has(item.im)) {
                leadPhoto = { file: item.im, hash: item.ih, label: 'Fotka', icon: 'image', lead: true };
                plan = planOf(texts, leadPhoto);
                rescue = 'photo';
            }
            if (needs(plan)) {
                const withFacts = planOf(texts, null, scantNeeds(plan) ? MIN_SCANT_LEAD_FACTS : true);
                // Fakta, která se doplnila, se ukážou, i když jich je málo (otázky dne se nevymění)
                if (withFacts.leadFacts.length > plan.leadFacts.length) { plan = withFacts; rescue = 'facts'; }
                if (needs(plan)) rescue = 'none';
            }
        }
        let ambiguous = false;
        if (unique && plan.unresolved.length) {
            // Plný úvod článku s konkrétním údajem (místo, rok, jméno), který data ověřit neumějí (dinosaurus z Antarktidy, objevený
            // 1991; část těla), odpověď určí popisem: otázka se položí (definitionOnly), jen ji audit počítá zvlášť
            if (article(texts)) plan = { ...plan, definitionOnly: true };
            else ambiguous = true;
        }
        // Další názvy odpovědi z úvodu článku platí jako psaná odpověď (textAnswerAliases; jen otázka na název, kterou hráč nevidí)
        if (question.type === 'name' && !question.showName && !question.match) {
            const textAliases = textAnswerAliases(fetched, item, ctx, question.accepted || []);
            if (textAliases.length) question = { ...question, textAliases };
        }
        // looseText = text načtený později (retextRound) smí zakrývat přívlastek nesprávné možnosti jen ve spojení (od SCANT_TEXT_FROM)
        return { question, special: isSpecial, texts, plan, typeLabel: typeLabelOf(), conflict, ambiguous, swapped, swaps: swapList, converted, leadPhoto, rescue,
            looseText: !legacyScant && !fixed, calmText };
    };
    // Zkrácený tvar slova odpovědi se zakrývá od SHORT_FORM_FROM (isShortForm); otázky dne před ním (legacyShort: denní módy podle dne
    // otázky, výzvy a turnaj podle dneška) se sestaví celé jako dřív: text, nápovědy i výběr možností
    // Jména obyvatel (Rakušané u Rakouska) od PEOPLE_FROM, dny před ním (legacyPeople) také celé jako dřív; people = otázka je zakrývá (retextRound)
    const composeRound = (options) => withLegacyPeople(Boolean(options && options.legacyPeople), () => withLegacyShortForms(Boolean(options && options.legacyShort),
        () => ({ ...composeRoundNow(options), people: !(options && options.legacyPeople) })));

    // Jak slabou oporu sestavená otázka má (app.js: výměna kvůli chudému popisu nechá tu s nižším číslem; data = createRoundData):
    // 0 = popis stačí, 1 = chudý popis s fakty nebo rozlišujícím údajem ukázanými hned, 2 = bez opory, doplněná dalšími větami, fotkou
    // hned nebo fakty z pozdější nápovědy (rescue), 3 = bez opory, hráč vidí jen chudý popis (rescue 'none')
    const roundWeakness = (data) => (!data ? 4 : data.rescue === 'none' ? 3 : data.rescue ? 2 : data.thin ? 1 : 0);

    // Texty rozehrané otázky znovu z úvodu článku, který se načetl až po sestavení (Wikipedie při sestavení neodpověděla a otázka má
    // krátký popis z Wikidat; app.js refreshWikiText). Možnosti ani nápovědy se nemění: jméno nesprávné možnosti, na kterou by text
    // ukazoval, se jen zakryje (jako v denních módech), neinformativní popis se neukáže (questionText '') a přísudek se srovná podle
    // většiny možností (od AGREEMENT_FROM), spona před jmenným přísudkem podle něj (NOUN_AGREEMENT_FROM). Vrátí texty jako buildQuestionTexts
    // (text, questionText, moreText, origin, extra).
    // loose = otázka od SCANT_TEXT_FROM (composeRound looseText): nečitelný úvod se zkusí znovu se zakrytím přívlastku nesprávné možnosti
    // jen ve spojení celé možnosti (hideOtherChoices loose)
    // calmer = otázka od STARS_FROM (composeRound calmText): popis s mnoha zakrytými místy se poskládá z jiných vět (calmerTexts)
    // people = otázka od PEOPLE_FROM (composeRound people): zakryjí se i jména obyvatel odpovědi (censorPeople)
    const retextRound = ({ people: hidePeople = true, ...options }) => withLegacyPeople(!hidePeople, () => retextRoundNow(options));
    const retextRoundNow = ({ item, ctx, question, fetched, rich = true, loose = false, calmer = false }) => {
        const { topic } = ctx;
        const named = question.type === 'name' && !question.showName && !question.match;
        let texts = buildQuestionTexts(item, ctx, question, fetched, { special: question.type !== 'name', rich });
        if (loose && !fetched.fallback && isScantText(texts.questionText)) {
            const retry = buildQuestionTexts(item, ctx, question, fetched, { special: question.type !== 'name', rich, looseChoices: true });
            if (retry.origin === 'article' && retry.questionText && !isScantText(retry.questionText)) texts = retry;
        }
        if (loose) texts = { ...texts, questionText: hideAnswerCompounds(texts.questionText, question, item, ctx), moreText: hideAnswerCompounds(texts.moreText, question, item, ctx) };
        const seen = [texts.questionText, texts.moreText].filter(Boolean).join(' ');
        const wrong = (question.choices || []).filter(choice => !choice.correct && choiceConflict(choice, { question, item, ctx, text: seen }));
        if (wrong.length) {
            const hide = (value) => (value ? mergeCensored(wrong.reduce((result, choice) => censorName(result, choice.label), value)) : value);
            texts = { ...texts, questionText: hide(texts.questionText), moreText: hide(texts.moreText) };
        }
        if (calmer && question.type !== 'map') texts = calmerTexts({ item, ctx, question, fetched, texts, finish: (value) => (loose ? hideAnswerCompounds(value, question, item, ctx) : value) }) || texts;
        if (question.type !== 'map' && texts.origin !== 'zajimavost') {
            const category = (topic.categories || []).find(entry => entry.key === item.c) || { one: topic.words.one };
            const known = [question.title, category.one, category.label, item.ty, topic.words && topic.words.one, question.showName ? item.n : ''].filter(Boolean).join(' ');
            if (isBareText(texts.questionText, { known, item, ctx, question })) texts = { ...texts, questionText: '', bare: true };
        }
        if (named) texts = { ...texts, questionText: neutralizeAgreement(texts.questionText, question.choices), moreText: neutralizeAgreement(texts.moreText, question.choices) };
        return texts;
    };


    return {
        DUEL_TEXT_LENGTH, SHORT_TEXT_FROM, SCREEN_TEXT_LENGTH, shortenText,
        EMPTY_COUNTERS, BADGES, BADGE_GROUPS, BADGE_BY_ID, earnedBadgeIds, compactBadges, expandBadges, normalizeCounters,
        ALBUM_MILESTONES, ALBUM_SECTION_TITLES, isAlbumBadge,
        // Boss týdne: emblémy poražených bossů (odznaky boss-<id>)
        BOSS_EMBLEMS, isBossBadge,
        MAX_LEVEL, LEVEL_XP, questionsForLevel, xpForLevel, levelFromXp, levelProgress, LEVEL_TITLES, titleForLevel, nextTitle, TITLE_OWL_FROM, titleOwlTier, answerXp, DAILY_XP, DAILY_ALL_XP, streakXp, MASTERY_STEPS, masteryStars, nextMastery,
        UNKNOWN_COUNTRY, INTERNATIONAL_WATERS, CZECHIA_QID, AFTER_SYMBOL_WORD, TILE_SIZE, COUNTRIES, CONTINENT_NAMES,
        SATELLITE_TILES,
        escapeHtml, stripBrackets, isRealPhoto, photoWords, OFF_SUBJECT, OFF_SUBJECT_BUILDINGS, offSubjectRule, commonsPhotoUrl, commonsFileUrl, displayName, plural, formatPoints,
        getDayKey, pragueDayKey, itemsAsOf, dailyPick, hashText, fuzzyTwins, shiftDayKey, formatDayKey, createSeededRandom, pickRandom, pickWeighted, shuffle,
        ELEMENT_FAMILIES, elementFamily, periodicPosition,
        maskLeaks, findLeaks, answerTokens, foldKeys, isPersonName, genericWordsOf, isGenericWord, specificWords, absorbGenericWords, hideNicknames, CHOICE_MARK, hideOtherChoices,
        censorForItem, censorItemName, isFieldWord, MASK_RULES_FROM, withLegacyMasking, SHORT_FORM_FROM, withLegacyShortForms, isShortForm, PEOPLE_FROM, withLegacyPeople, censorPeople, tooManyMasks, MAX_DESCRIPTION_MASKS, MAX_READABLE_MASK_SHARE, answerNamesOf, answerNamesFor, hideAnswer, leadSubject, AGREEMENT_FROM, NOUN_AGREEMENT_FROM, agreementClass, agreementTells, nominalClass, nominalCopula, copulaTells, neutralizeAgreement, leadAliases, aliasWords, sealAnswerWords, answerWordsLeft, leakFreeText, hideAnswerCompounds, OUT_OF_CONTEXT, buildQuestionTexts, factRevealsAnswer, GENERIC_NAME_WORDS,
        JOINING_WORDS, distinctiveTokens, structureLeaks, sealStructure, contentWords, newWords, addsInformation, commonChoiceText,
        choicePoints, choicesView, fitMapToChoices, FIT_SHARE, WORLD_MIN_SPAN, buildHints, planRound, MIN_DESCRIPTION_WORDS, MIN_EXCERPT_WORDS,
        composeRound, retextRound, roundWeakness, RICH_TEXT_FROM, BARE_TEXT_FROM, SUPPORT_FROM, SCANT_TEXT_FROM, STARS_FROM, PLACES_FROM, calmerTexts, isScantText, isBareText, rankLeadFacts, swapSimilar, clueFactsOf, contradicts, identifyAnswer, clueFor, pickClue, clueCandidates, uniqueChoices, uniqueInfo, needsUniqueness, wrongItemsOf, isSpecificText, parseClueFact,
        setCountries, landOf, landsOf, landFromDescription, cultureDistance, CULTURE_GROUPS, cultureScore, cultureLandsFor, getWordStems, censorName, mergeCensored, swallowAliases, censorCountry, isKnownCountry, processWikiText, stripFactSentences, takeLeadFacts, normalizeAnswer, levenshtein, isAnswerMatch, isPartialAnswer, isNearMiss, isKindWord, DEMONYMS, registerNames, isSymbolMatch, isCenturyMatch, isFormulaMatch, formulaCounts, checkAnswer,
        shortAnswerForms, headlessForms, looseAnswerForms, textAnswerAliases, answerWordKey, prepareAnswerScope,
        inCollection, filterItems, levelOf, tierLevel, pickItem, sortItems, getCountryNames, getContinent, continentAt, getCountryAliases,
        distanceKm, nearness, STATE_STEPS, sharesGroup, eraNearness, personSimilarity, rankBySimilarity, takeDistinct, isNamePart, nameStems, sameNameStem,
        buildItemChoices, buildCountryChoices, sameArticle, namedIn, choiceConflict, replaceConflicts, findAnswerItem, findAnswerCountry, updateMistakes, nameAnswers, countryAnswers,
        pointsFor, dropKnownFacts, scaleKnown, timelineKnown, dropChoiceNames, sharesWordRoot, chooseDescription, censoredShare, MAX_CENSORED_SHARE, isFactVisible, formatNumber, formatPopulation, formatYear, eraYear, yearFromEra, formatFacts, getMapSpan, buildBlindMap, blindMapSpan, visibleOutline,
        mercatorY, inverseMercatorY, ringLons, regionalView, buildRegionalMap, mapExtent, REGIONAL_WINDOW, REGIONAL_DIGITS, decodeNumbers,
        buildTimeline, centuryOf, centuryLabel, computeStreak, buildShareText, getTileLayout
    };
});
