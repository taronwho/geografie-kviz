// Téma Architektura: slavné stavby (s jasným slohem i bez něj: muzea, divadla, kostely…), hrady a zámky, mosty a tunely, mrakodrapy
// a rekordní stavby (věže, přehrady), architektonické slohy, prvky a architekti (data/architektura.json)
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const topic = factory(isNode ? require('../quiz-core.js') : root.MudrlantCore);
    if (isNode) module.exports = topic;
    else (root.MudrlantTopics = root.MudrlantTopics || []).push(topic);
})(typeof self !== 'undefined' ? self : this, (core) => {
    'use strict';

    const {
        formatYear, formatFacts, censorName, mergeCensored, stripBrackets, shuffle, normalizeAnswer, isAnswerMatch, rankBySimilarity, takeDistinct,
        personSimilarity, eraNearness, getCountryNames, nameAnswers
    } = core;

    // Hlavní obrázek z Wikidat, který neukazuje stavbu samotnou: sad s poníkem u Jasné Poljany, model, rytina, plán, interiér,
    // panorama města z rozhledny, jiná stavba v areálu (madrasa u Kutub Minaru), solné jezero u mešity; u osobností architektury hrob
    // nebo pamětní deska. Otázka „Co je to za stavbu?“ by s ním nedávala smysl – stavba se pak pozná podle popisu (app.js loadTopic
    // obrázek u položky vynechá všude: otázka, nápověda, atlas, Dobývání; pravidlo v quiz-core.js offSubjectRule, audit npm run audit:obrazky)
    // Stavby jsou ve čtyřech kategoriích: Stavby, Hrady a zámky, Mosty a tunely, Mrakodrapy a rekordní stavby – všechny se ptají stejně
    // (fotka, sloh, architekt, místo); jen v názvu otázky a v rozměrech (výška, délka) se liší
    const BUILDING_CATEGORIES = ['stavby', 'hrady', 'mosty', 'mrakodrapy'];
    const isBuilding = (item) => BUILDING_CATEGORIES.includes(item.c);
    const offSubjectPhoto = core.offSubjectRule({
        words: { ...Object.fromEntries(BUILDING_CATEGORIES.map(key => [key, core.OFF_SUBJECT_BUILDINGS.words()])), architekti: core.OFF_SUBJECT.memorial },
        ids: core.OFF_SUBJECT_BUILDINGS.ids,
        keep: core.OFF_SUBJECT_BUILDINGS.keep,
        views: BUILDING_CATEGORIES
    });
    // Položka mezi stavbami, která je spíš místo (obec se sídlem, park se sochami, opuštěné město): „Co je to za místo?“
    const PLACE_TYPE = /^(obec|vesnice|město|městys|osada|park|zahrada|zahrady)\b/iu;

    const CATEGORIES = [
        { key: 'stavby', label: 'Stavby', one: 'stavba', icon: 'church', question: 'Co je to za stavbu?', placeholder: 'Napiš název stavby…', sort: { by: 'y' } },
        { key: 'prvky', label: 'Prvky', one: 'architektonický prvek', icon: 'building', question: 'Který architektonický prvek to je?', placeholder: 'Napiš název prvku…', sort: { by: 'name' } },
        { key: 'slohy', label: 'Slohy', one: 'sloh', icon: 'columns-3', question: 'Který sloh to je?', placeholder: 'Napiš sloh…', sort: { by: 'y' } },
        { key: 'architekti', label: 'Architekti', one: 'architekt', icon: 'pen-tool', question: 'Kdo to je?', placeholder: 'Napiš jméno…', sort: { by: 'y' } },
        { key: 'hrady', label: 'Hrady a zámky', one: 'hrad nebo zámek', icon: 'castle', question: 'Který hrad nebo zámek to je?', placeholder: 'Napiš název hradu nebo zámku…', sort: { by: 'y' } },
        { key: 'mosty', label: 'Mosty a tunely', one: 'most nebo tunel', icon: 'bridge', question: 'Který most nebo tunel to je?', placeholder: 'Napiš název mostu nebo tunelu…', sort: { by: 'y' } },
        { key: 'mrakodrapy', label: 'Mrakodrapy a rekordní stavby', one: 'stavba', icon: 'building-2', question: 'Která stavba to je?', placeholder: 'Napiš název stavby…', sort: { by: 'h', desc: true } }
    ];
    // Ikona stavby u obrázku otázky podle kategorie
    const BUILDING_ICONS = { stavby: 'church', hrady: 'castle', mosty: 'bridge', mrakodrapy: 'building-2' };
    // Otázka podle druhu stavby, když je kategorie širší (palác mezi hrady a zámky, tunel mezi mosty, přehrada mezi mrakodrapy);
    // nesprávné možnosti jsou přednostně téhož druhu (similarity)
    const TYPE_QUESTIONS = { 'palác': 'Který palác to je?', most: 'Který most to je?', tunel: 'Který tunel to je?', mrakodrap: 'Který mrakodrap to je?',
        'věž': 'Která věž to je?', 'přehrada': 'Která přehrada to je?' };

    // U stavby se nejčastěji ptáme na sloh, u stavby se slavným architektem i na autora; název stavby zná i zeměpis
    const ARCHITECT_QUIZ_SHARE = 0.3;
    const STYLE_QUIZ_SHARE = 0.8;

    // Slohy: slova, která sloh v popisu prozradí (začátky slov, i novogotický, rokokový…), další přijímané odpovědi
    // a slohy, které se s ním nesmí sejít mezi možnostmi (gotika × novogotika – na fotce by šlo o obojí)
    const STYLE_INFO = {
        recko: { words: ['řeck', 'antick', 'antik', 'helén', 'starověk'], aliases: ['řecká architektura', 'antická architektura', 'antika', 'řecký sloh', 'starověké Řecko'] },
        rim: { words: ['řím', 'antick', 'antik', 'starověk'], aliases: ['římská architektura', 'antická architektura', 'antika', 'římský sloh', 'starověký Řím'] },
        byzantsky: { words: ['byzan', 'novobyzan', 'neobyzan'], aliases: ['byzantská architektura', 'byzantský', 'Byzanc'] },
        islamska: { words: ['islám', 'maursk', 'mudéjar', 'mughal', 'mughál', 'mogul', 'osmansk', 'seldžu'], aliases: ['islámský sloh', 'islámská', 'maurský sloh', 'osmanská architektura', 'mughalská architektura'] },
        romansky: { words: ['román', 'romanik', 'novorom', 'neorom'], aliases: ['románská architektura', 'romanika', 'románský', 'románský styl'] },
        gotika: { words: ['gotik', 'gotic', 'gotič', 'gotis', 'novogot', 'neogot', 'pseudogot'], aliases: ['gotický sloh', 'gotická architektura', 'gotický', 'gotická'] },
        renesance: { words: ['renesan', 'novorenesan', 'neorenesan', 'manýris'], aliases: ['renesanční', 'renesanční architektura', 'renesanční sloh'] },
        baroko: { words: ['barok', 'novobarok', 'neobarok', 'rokok'], aliases: ['barokní', 'barokní architektura', 'barokní sloh'] },
        'barokni-gotika': { words: ['barok', 'gotik', 'gotic', 'gotič', 'santiniho'], aliases: ['barokně gotický sloh', 'Santiniho gotika'] },
        rokoko: { words: ['rokok', 'barok'], aliases: ['rokokový', 'rokoková architektura', 'rokokový sloh'] },
        klasicismus: { words: ['klasici', 'neoklasici', 'empír', 'palladi'], aliases: ['klasicistní', 'klasicistní architektura', 'neoklasicismus', 'klasicistní sloh'] },
        empir: { words: ['empír', 'klasici'], aliases: ['empírový', 'empírový sloh', 'empire'] },
        historismus: { words: ['historis', 'historizu', 'eklekti', 'novogot', 'novorenesan', 'novobarok', 'novorom', 'neogot', 'neorenesan', 'neobarok', 'pseudo'],
            aliases: ['historizující sloh', 'eklektismus', 'eklekticismus'] },
        novogotika: { words: ['novogot', 'neogot', 'pseudogot', 'gotik', 'gotic', 'gotič', 'historis'], aliases: ['novogotický', 'neogotika', 'pseudogotika', 'novogotický sloh'] },
        novoromansky: { words: ['novorom', 'neorom', 'román', 'historis'], aliases: ['novorománský', 'neorománský sloh', 'novoromanika'] },
        novorenesance: { words: ['novorenesan', 'neorenesan', 'renesan', 'historis'], aliases: ['novorenesanční', 'neorenesance', 'novorenesanční sloh'] },
        novobaroko: { words: ['novobarok', 'neobarok', 'barok', 'historis'], aliases: ['novobarokní', 'neobaroko', 'novobarokní sloh'] },
        novobyzantsky: { words: ['novobyzan', 'neobyzan', 'byzan', 'historis', 'rusk'], aliases: ['novobyzantský', 'neobyzantský sloh', 'rusko-byzantský sloh'] },
        secese: { words: ['secesn', 'secese', 'secesi', 'art nouveau', 'jugendstil', 'modernism', 'modernist', 'katalán'], aliases: ['secesní', 'secesní sloh', 'art nouveau', 'katalánský modernismus', 'jugendstil'] },
        kubismus: { words: ['kubis', 'rondokubis'], aliases: ['kubistický', 'rondokubismus', 'kubistický sloh'] },
        artdeco: { words: ['art deco', 'art-deco', 'artdeco', 'rondokubis'], aliases: ['artdeco', 'art-deco'] },
        funkcionalismus: { words: ['funkcional', 'internacionál', 'mezinárodní sloh', 'mezinárodní styl', 'bauhaus'], aliases: ['funkcionalistický', 'mezinárodní sloh', 'internacionální styl', 'funkcionalistický sloh'] },
        socrealismus: { words: ['socialistick', 'socrealis', 'sorel', 'stalinsk'], aliases: ['sorela', 'socrealismus', 'stalinský empír', 'socialistický klasicismus'] },
        brutalismus: { words: ['brutalis'], aliases: ['brutalistický', 'brutalistní'] },
        postmodernismus: { words: ['postmodern'], aliases: ['postmoderna', 'postmoderní', 'postmoderní architektura'] },
        hightech: { words: ['high-tech', 'high tech', 'hightech'], aliases: ['high tech', 'hightech', 'high-tech architektura'] },
        dekonstruktivismus: { words: ['dekonstruktiv', 'dekonstrukc'], aliases: ['dekonstruktivistický', 'dekonstrukce'] }
    };
    const CONFLICTS = [
        ['gotika', 'novogotika'], ['gotika', 'barokni-gotika'], ['baroko', 'barokni-gotika'], ['baroko', 'novobaroko'], ['baroko', 'rokoko'],
        ['novobaroko', 'rokoko'], ['renesance', 'novorenesance'], ['romansky', 'novoromansky'], ['byzantsky', 'novobyzantsky'], ['byzantsky', 'islamska'],
        ['klasicismus', 'empir'], ['recko', 'rim'], ['kubismus', 'artdeco'], ['postmodernismus', 'dekonstruktivismus'], ['postmodernismus', 'hightech'],
        ['funkcionalismus', 'hightech'], ['funkcionalismus', 'brutalismus'], ['funkcionalismus', 'postmodernismus'],
        ...['novogotika', 'novoromansky', 'novorenesance', 'novobaroko', 'novobyzantsky'].map(key => ['historismus', key])
    ];
    // Fotky slohu se střídají (přání uživatele 30. 12. 2026): k původní ukázce ručně vybrané známé stavby, na kterých je sloh dobře vidět
    const EXAMPLES_FROM = '2026-12-31';
    const EXAMPLES = {
        recko: ['Erechtheion', 'Parthenón'],
        rim: ['Pantheon', 'Porta Nigra', 'Amfiteátr Verona'],
        islamska: ['Mešita sultána Ahmeda', 'Humájúnova hrobka', 'Sulejmanova mešita', 'Bádišáhova mešita'],
        romansky: ['Katedrála Panny Marie a svatého Štěpána ve Špýru', 'Baptisterium San Giovanni', 'Katedrála Nanebevzetí Panny Marie (Pisa)'],
        gotika: ['Katedrála svatého Petra v Kolíně nad Rýnem', 'Katedrála Narození Panny Marie v Miláně', 'Katedrála Notre-Dame (Remeš)', 'Katedrála Notre-Dame (Amiens)', 'Katedrála svatého Víta v Praze', 'Sainte-Chapelle'],
        renesance: ['La Rotonda', 'Zámek Litomyšl', 'Palác Pitti', 'Medicejský palác'],
        baroko: ['Katedrála svatého Pavla', 'Schönbrunn', 'Belveder (palác)', 'Blenheimský palác', 'Bazilika Panny Marie zdraví'],
        rokoko: ['Palác Kinských', 'Sanssouci'],
        klasicismus: ['Bílý dům', 'Kapitol Spojených států amerických', 'Bolšoj těatr', 'Pantheon (Paříž)', 'Altes Museum'],
        empir: ['Kolonáda na Rajstně'],
        historismus: ['Neuschwanstein', 'Velká synagoga', 'Zámek Hluboká nad Vltavou'],
        novogotika: ['Westminsterský palác', 'Tower Bridge', 'Országház', 'Katedrála svatého Patrika (New York)', 'Vídeňská radnice', 'Votivní kostel', 'Zámek Lednice'],
        novorenesance: ['Vídeňská státní opera', 'Semperova opera', 'Rudolfinum', 'Státní opera Praha'],
        novobaroko: ['Hanavský pavilon'],
        secese: ['Casa Milà', 'Obecní dům'],
        artdeco: ['Chrysler Building', 'Rockefeller Center'],
        funkcionalismus: ['Vila Tugendhat', 'Müllerova vila', 'Veletržní palác', 'Seagram Building'],
        brutalismus: ['Kotva'],
        postmodernismus: ['Tchaj-pej 101']
    };
    // key = pořadí možností otázky, usable = fotka smí být v otázce (bez nápisů a rozmazaných míst). Vrátí položku slohu s jinou fotkou
    const exampleVariant = (item, ctx, key, usable = () => true) => {
        if (item.c !== 'slohy') return item;
        const found = (EXAMPLES[item.f.key] || []).map(name => ctx.items.find(other => other.n === name && isBuilding(other) && other.im && other.ih)).filter(other => other && usable(other.im));
        const pick = core.hashText(`ukazka|${item.q}|${key}`) % (found.length + 1);
        const building = found[pick - 1];
        return building ? { ...item, im: building.im, ih: building.ih, f: { ...item.f, ex: building.n } } : item;
    };
    const isConflict = (a, b) => a === b || CONFLICTS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

    const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const stylePatterns = new Map();
    const stylePattern = (key) => {
        if (!stylePatterns.has(key)) {
            const words = (STYLE_INFO[key] || { words: [] }).words.map(word => escapeRegExp(word).replace(/[ -]/g, '[ -]?'));
            stylePatterns.set(key, words.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.join('|')})[\\p{L}-]*`, 'giu') : null);
        }
        return stylePatterns.get(key);
    };
    const tidy = (text) => stripBrackets(text).replace(/\s{2,}/g, ' ').replace(/\s+([,;.?!])/g, '$1');
    // Popis bez slohu (gotický, novogotický, gotiky…)
    const hideStyle = (text, key) => {
        const pattern = stylePattern(key);
        return pattern ? mergeCensored(tidy(text).replace(pattern, '[***]')) : tidy(text);
    };
    const revealsStyle = (text, key) => hideStyle(text, key).includes('[***]');

    // Rejstříky položek podle ID a slohů podle klíče (ctx.items se během hry nemění)
    const indexes = new WeakMap();
    const indexOf = (ctx) => {
        if (!indexes.has(ctx.items)) {
            const byId = new Map(ctx.items.map(item => [item.q, item]));
            const styles = new Map(ctx.items.filter(item => item.c === 'slohy').map(item => [item.f.key, item]));
            const fame = new Map(ctx.items.map((item, index) => [item.q, index]));
            indexes.set(ctx.items, { byId, styles, fame });
        }
        return indexes.get(ctx.items);
    };
    const styleItem = (key, ctx) => key ? indexOf(ctx).styles.get(key) || null : null;
    const styleName = (key, ctx) => {
        const style = styleItem(key, ctx);
        return style ? style.n : '';
    };
    // Sloh architekta jen tehdy, když v jeho době žil: z Wikidat má architekt sloh stavby, na které pracoval, a u přestaveb
    // a dostaveb je to sloh dávno minulý (Carlo Fontana – románský, Bernhard Grueber – gotika)
    const architectStyle = (person, ctx) => {
        const f = person.f || {};
        const style = styleItem(f.st, ctx);
        if (!style || f.born === undefined) return style ? f.st : null;
        const from = style.f.from ?? -Infinity;
        const to = style.f.to ?? Infinity;
        const active = [f.born + 15, f.died ?? f.born + 90];
        return active[1] >= from - 15 && active[0] <= to + 15 ? f.st : null;
    };
    const architectOf = (item, ctx) => {
        const architect = item.f && item.f.aq ? indexOf(ctx).byId.get(item.f.aq) : null;
        return architect && architect.c === 'architekti' ? architect : null;
    };
    // Nejznámější položky podle podmínky: nejdřív známé, pak v pořadí dat (podle počtu jazykových verzí)
    const famous = (ctx, test, count) => ctx.items.filter(test)
        .sort((a, b) => (b.k || 0) - (a.k || 0) || indexOf(ctx).fame.get(a.q) - indexOf(ctx).fame.get(b.q))
        .slice(0, count);

    // Příjmení slavného architekta jako psaná odpověď (Gaudí, Santini), jen když ho nemá jiný architekt v datech
    const surnames = new WeakMap();
    const surnameOf = (name) => {
        const words = name.replace(/\s*\(.*\)$/, '').split(' ').filter(word => !/^(von|van|der|de|da|di|del|z|ze)$/i.test(word));
        return words.length > 1 ? words[words.length - 1] : '';
    };
    const architectAliases = (item, ctx) => {
        if (!ctx || !ctx.items) return [];
        if (!surnames.has(ctx.items)) {
            const counts = new Map();
            for (const other of ctx.items.filter(candidate => candidate.c === 'architekti')) {
                const surname = surnameOf(other.n);
                for (const form of new Set([surname, surname.split('-')[0]].filter(Boolean))) counts.set(normalizeAnswer(form), (counts.get(normalizeAnswer(form)) || 0) + 1);
            }
            surnames.set(ctx.items, counts);
        }
        const counts = surnames.get(ctx.items);
        const surname = surnameOf(item.n);
        return [...new Set([surname, surname.split('-')[0]])].filter(form => form && form.length >= 4 && counts.get(normalizeAnswer(form)) === 1);
    };
    // Upřesnění v závorce („Kostel svatého Michala (Olomouc)“) je součástí odpovědi: nabízené možnosti se liší jen jím,
    // a proto ho nesmí prozradit popis ani nápověda s místem (stejně jako zbytek názvu)
    const qualifierOf = (item) => {
        const match = isBuilding(item) ? /\(([^()]+)\)\s*$/.exec(item.n) : null;
        return match ? match[1] : '';
    };
    const answerWords = (item) => [item.n, qualifierOf(item)].filter(Boolean);
    // Fakt o místě, který prozrazuje název stavby (Město: Sibiu u „Katedrála Nejsvětější Trojice (Sibiu)“, Země: Česko u „… (Český Krumlov)“)
    const placeFact = (label, value, item) => core.factRevealsAnswer({ value }, answerWords(item)) ? null : { label, value };
    // Štítek „Město“ by prozradil slovo města v názvu (Městská spořitelna, Nové Město)
    const cityLabel = (item) => /měst/iu.test(item.n) ? 'Místo' : 'Město';
    const styleAnswers = (style) => [style.n, ...((STYLE_INFO[style.f.key] || {}).aliases || [])];

    // --- Časová osa: rok stavby, období slohu, život architekta – se světovými (u českých položek českými) událostmi ---
    const WORLD_EVENTS = [
        [-776, 'první olympijské hry'], [-509, 'vznik římské republiky'], [-44, 'zavraždění Caesara'], [1, 'počátek letopočtu'],
        [476, 'pád Západořímské říše'], [622, 'počátek islámu'], [800, 'korunovace Karla Velikého'], [1066, 'bitva u Hastingsu'],
        [1096, 'první křížová výprava'], [1347, 'morová epidemie v Evropě'], [1453, 'pád Konstantinopole'], [1492, 'objevení Ameriky'],
        [1517, 'počátek reformace'], [1618, 'začátek třicetileté války'], [1648, 'konec třicetileté války'], [1776, 'nezávislost USA'],
        [1789, 'Velká francouzská revoluce'], [1815, 'bitva u Waterloo'], [1848, 'revoluce v Evropě'], [1914, 'začátek 1. světové války'],
        [1939, 'začátek 2. světové války'], [1969, 'přistání na Měsíci'], [1989, 'pád Berlínské zdi'], [2001, 'útoky 11. září']
    ];
    const CZECH_EVENTS = [
        [863, 'příchod Cyrila a Metoděje'], [935, 'zavraždění sv. Václava'], [1212, 'Zlatá bula sicilská'], [1306, 'vymření Přemyslovců'],
        [1348, 'založení Karlovy univerzity'], [1415, 'upálení Jana Husa'], [1526, 'nástup Habsburků'], [1620, 'bitva na Bílé hoře'],
        [1781, 'zrušení nevolnictví'], [1918, 'vznik Československa'], [1948, 'komunistický převrat'], [1968, 'pražské jaro'], [1989, 'sametová revoluce']
    ];
    const anchorsFor = (item) => [...(item.cz === 1 ? CZECH_EVENTS.map(([year, text]) => [year, text, 1]) : []), ...WORLD_EVENTS];
    const timeline = (item, spans, points, extra = {}) => (spans.length || points.length)
        ? { type: 'timeline', spans, points, hide: item.n, anchors: anchorsFor(item), ...extra } : null;

    const styleSpan = (style) => style ? [{ kind: 'reign', from: style.f.from, to: Math.min(style.f.to, new Date().getFullYear()) }] : [];
    const visualOf = (item, ctx, mode) => {
        const f = item.f || {};
        if (isBuilding(item)) {
            // U otázky na název slepá mapa, u otázky na sloh rok stavby na ose; po odpovědi stavba v období svého slohu
            if (mode === 'name') return item.la !== undefined ? { type: 'map', lat: item.la, lon: item.lo, span: 24, highlightIso: '', label: 'Stavba je uprostřed' } : null;
            if (mode === 'style') return f.y !== undefined ? timeline(item, [], [f.y]) : null;
            if (mode === 'architect' || mode === 'century') return null;
            const style = styleItem(f.st, ctx);
            return timeline(item, styleSpan(style), f.y !== undefined ? [f.y] : [], { spanLabel: style ? style.n.toLowerCase() : 'sloh' });
        }
        if (item.c === 'slohy') return timeline(item, styleSpan(item), [], { spanLabel: 'období' });
        if (f.born === undefined) return null;
        return timeline(item, [{ kind: 'life', from: f.born, to: f.died ?? Math.min(f.born + 90, new Date().getFullYear()) }], []);
    };

    const lifeRange = (f) => f.born === undefined ? '' : f.died === undefined ? `nar. ${formatYear(f.born)}` : `${formatYear(f.born)}–${formatYear(f.died)}`;
    // Další slavná stavba architekta (kromě té, na kterou se ptáme)
    const otherWorkOf = (architect, item, ctx) => {
        const works = famous(ctx, other => isBuilding(other) && other.q !== item.q && other.f.aq === architect.q, 2).map(other => other.n);
        return works.length ? works : architect.f.work && architect.f.work !== item.n ? [architect.f.work] : [];
    };

    // Výška mrakodrapu či věže, délka mostu či tunelu (metry, od kilometru v kilometrech)
    const formatNumber = (value, digits = 0) => Number(value).toLocaleString('cs-CZ', { maximumFractionDigits: digits });
    const formatLength = (value) => value >= 1000 ? `${formatNumber(value / 1000, value >= 10000 ? 0 : 1)} km` : `${formatNumber(value)} m`;
    const measureFacts = (item) => {
        const f = item.f || {};
        return [
            ...(item.c === 'mrakodrapy' && f.h ? [{ label: 'Výška', value: `${formatNumber(f.h)} m` }] : []),
            ...(item.c === 'mosty' && f.len ? [{ label: 'Délka', value: formatLength(f.len) }] : [])
        ];
    };
    const factsOf = (item, ctx, mode) => {
        const f = item.f || {};
        const countries = ctx.countries || {};
        if (isBuilding(item)) {
            const facts = [];
            if (mode !== 'style' && styleName(f.st, ctx)) facts.push({ label: 'Sloh', value: styleName(f.st, ctx) });
            if (f.y !== undefined && mode !== 'century') facts.push({ label: 'Vznik', value: formatYear(f.y) });
            facts.push(...measureFacts(item));
            if (mode !== 'architect' && f.arch) facts.push((mode === 'name' ? placeFact : (label, value) => ({ label, value }))(f.arch.includes(',') ? 'Architekti' : 'Architekt', f.arch, item));
            const countryNames = getCountryNames(item, countries);
            const place = (label, value) => mode === 'name' ? placeFact(label, value, item) : { label, value };
            // Otázka na stát: země ani město mezi fakty nejsou (jsou odpovědí)
            if (mode === 'location') return facts.filter(Boolean);
            if (countryNames.length) facts.push(place('Země', countryNames.join(', ')));
            if (f.city) facts.push(place(cityLabel(item), f.city));
            return facts.filter(Boolean);
        }
        if (item.c === 'slohy') {
            const facts = [{ label: 'Období', value: f.per }];
            if (mode === 'result' || mode === 'card') {
                const buildings = famous(ctx, other => isBuilding(other) && other.f.st === f.key, 3).map(other => other.n);
                const architects = famous(ctx, other => other.c === 'architekti' && architectStyle(other, ctx) === f.key, 3).map(other => other.n);
                if (f.ex) facts.push({ label: 'Na obrázku', value: f.ex });
                if (buildings.length) facts.push({ label: 'Slavné stavby', value: buildings.join(', ') });
                if (architects.length) facts.push({ label: 'Architekti', value: architects.join(', ') });
            }
            return facts;
        }
        if (item.c === 'prvky') return [];
        return [
            ...formatFacts(item, [['born', 'Narození', formatYear], ['died', 'Úmrtí', formatYear], ['land', 'Země', v => v]], ['born', 'died']),
            ...(styleName(architectStyle(item, ctx), ctx) ? [{ label: 'Sloh', value: styleName(architectStyle(item, ctx), ctx) }] : []),
            ...formatFacts(item, [['work', 'Slavná stavba', v => v]])
        ];
    };

    // --- Zvláštní otázky u staveb ---
    const canAskStyle = (item, ctx) => isBuilding(item) && Boolean(styleItem(item.f.st, ctx)) && !revealsStyle(item.n, item.f.st);
    const canAskArchitect = (item, ctx) => {
        const architect = architectOf(item, ctx);
        // Ne když název architekta prozradí (Kotěrova vila, Gaudího palác)
        return Boolean(architect) && !censorName(item.n, [architect.n, ...architectAliases(architect, ctx)].join(', ')).includes('[***]');
    };
    const styleQuestion = (item, ctx, rng) => {
        const answer = styleItem(item.f.st, ctx);
        // Nesprávné slohy: z blízké doby (ke gotice románský sloh, renesance), ne sporné dvojice; přednostně známé
        const mid = (style) => (style.f.from + style.f.to) / 2;
        const secondary = item.f.no || [];
        const candidates = ctx.items.filter(other => other.c === 'slohy' && !isConflict(other.f.key, answer.f.key) && !secondary.includes(other.f.key));
        const score = (other) => -Math.round(Math.abs(mid(other) - mid(answer)) / 120) + (other.k === 1 ? 1 : 0);
        // Ani nesprávné možnosti mezi sebou nejsou sporná dvojice (klasicismus a empír by vedle sebe jen mátly)
        const wrong = [];
        for (const other of rankBySimilarity(candidates, score, rng)) {
            if (wrong.length < 3 && !wrong.some(picked => isConflict(picked.f.key, other.f.key))) wrong.push(other);
        }
        return {
            type: 'style',
            title: 'Jaký je to sloh?',
            showName: true,
            choices: shuffle([answer, ...wrong], rng).map(style => ({ id: style.q, label: style.n, correct: style.q === answer.q })),
            accepted: styleAnswers(answer),
            placeholder: 'Napiš sloh, třeba gotika',
            answerLabel: answer.n
        };
    };
    const architectQuestion = (item, ctx, rng) => {
        const answer = architectOf(item, ctx);
        const g = answer.f;
        // Nesprávní architekti: stejné doby a pohlaví, stejného slohu a země
        const candidates = ctx.items.filter(other => other.c === 'architekti' && other.q !== answer.q);
        const score = (other) => personSimilarity(answer, other) + (g.st && other.f.st === g.st ? 2 : 0) + (g.land && other.f.land === g.land ? 1 : 0)
            + (other.k === answer.k ? 1 : 0) + core.cultureScore(answer, other);
        const wrong = takeDistinct(rankBySimilarity(candidates, score, rng), 3, new Set([normalizeAnswer(answer.n)]), other => other.n);
        return {
            type: 'architect',
            title: 'Kdo ji navrhl?',
            showName: true,
            choices: shuffle([answer, ...wrong], rng).map(other => ({ id: other.q, label: other.n, correct: other.q === answer.q })),
            accepted: nameAnswers(answer, architectAliases(answer, ctx)),
            placeholder: 'Napiš jméno architekta…',
            answerLabel: answer.n
        };
    };

    // Ve kterém státě stojí? (Víkendový kvíz, weekendKinds): zahraniční stavba v jednom státě, jehož jméno ani přídavné jméno není
    // v názvu stavby (Velká čínská zeď ne); nesprávné možnosti jsou státy blízko stavby (podle středu staveb v tom státě)
    const countryOfBuilding = (item, ctx) => {
        const co = item.co || [];
        return isBuilding(item) && item.cz !== 1 && co.length === 1 && (ctx.countries || {})[co[0]] ? co[0] : null;
    };
    const canAskCountry = (item, ctx) => {
        const id = countryOfBuilding(item, ctx);
        return Boolean(id) && !core.censorCountry(item.n, ctx.countries[id].name, core.getCountryAliases([id]), { places: false }).includes('[***]');
    };
    const centresCache = new WeakMap();
    const countryCentres = (items) => {
        if (!centresCache.has(items)) {
            const sums = new Map();
            for (const other of items) {
                if (!isBuilding(other) || other.la === undefined || (other.co || []).length !== 1) continue;
                const sum = sums.get(other.co[0]) || { lat: 0, lon: 0, n: 0 };
                sums.set(other.co[0], { lat: sum.lat + other.la, lon: sum.lon + other.lo, n: sum.n + 1 });
            }
            centresCache.set(items, new Map([...sums].map(([qid, sum]) => [qid, { la: sum.lat / sum.n, lo: sum.lon / sum.n }])));
        }
        return centresCache.get(items);
    };
    const countryQuestion = (item, ctx, rng) => {
        const id = countryOfBuilding(item, ctx);
        const name = ctx.countries[id].name;
        const centres = item.la !== undefined ? countryCentres(ctx.items || []) : new Map();
        return {
            type: 'location',
            title: 'Ve kterém státě stojí?',
            showName: true,
            choices: core.buildCountryChoices(id, ctx.countries, rng, (other) => (centres.has(other) ? core.distanceKm(item, centres.get(other)) : undefined))
                .map(choice => ({ ...choice, topic: 'zemepis' })),
            accepted: core.countryAnswers([id], [name]),
            placeholder: 'Napiš stát…',
            answerLabel: name
        };
    };
    // Ve kterém století vznikla? (Víkendový kvíz, weekendKinds): stavba s rokem vzniku, který není kulatý (rok 1300 patří do 13. století,
    // většina by ale řekla 14.) a není v názvu; nesprávná století co nejbližší, nejvýš to dnešní
    const LAST_CENTURY = core.centuryOf(new Date().getFullYear());
    const canAskCentury = (item) => isBuilding(item) && Number.isInteger(item.f.y) && item.f.y % 100 !== 0 && !/\d{3,4}/.test(item.n);
    const centuryQuestion = (item, rng) => {
        const century = core.centuryOf(item.f.y);
        const shift = (offset) => { let result = century + offset; if (century > 0 && result <= 0) result -= 1; if (century < 0 && result >= 0) result += 1; return result; };
        const wrong = [...shuffle([-1, 1], rng), ...shuffle([-2, 2], rng), ...shuffle([-3, 3], rng)].map(shift)
            .filter((other, index, all) => other <= LAST_CENTURY && other !== century && all.indexOf(other) === index).slice(0, 3);
        return {
            type: 'century',
            title: 'Ve kterém století to vzniklo?',
            showName: true,
            choices: shuffle([century, ...wrong], rng).map(other => ({ id: `stoleti-${other}`, label: core.centuryLabel(other), correct: other === century })),
            match: 'century',
            century,
            accepted: [core.centuryLabel(century)],
            placeholder: 'Napiš století, třeba 19',
            answerLabel: core.centuryLabel(century)
        };
    };
    // Letopočty a století v popisu („postaven v letech 1386–1420“, „ve 14. století“, „př. n. l.“) zmizí
    const hideYears = (text) => mergeCensored(String(text).replace(/(?<![\p{L}\d])\d{1,4}(?!\d)(?:\.\s*(?:století|stol\.))?(?:\s*(?:př\.|n\.)\s*n\.\s*l\.)?/gu, '[***]'));

    // Druhy otázek, na které se jde u stavby zeptat kromě názvu (Víkendový kvíz je střídá, weekend-quiz.js kindsFor)
    const weekendKinds = (item, ctx) => (isBuilding(item) ? [
        ...(canAskStyle(item, ctx) ? ['style'] : []),
        ...(canAskArchitect(item, ctx) ? ['architect'] : []),
        ...(canAskCountry(item, ctx) ? ['location'] : []),
        ...(canAskCentury(item) ? ['century'] : [])
    ] : []);
    const kindQuestion = (kind, item, ctx, rng) => {
        if (!weekendKinds(item, ctx).includes(kind)) return null;
        if (kind === 'style') return styleQuestion(item, ctx, rng);
        if (kind === 'architect') return architectQuestion(item, ctx, rng);
        if (kind === 'location') return countryQuestion(item, ctx, rng);
        if (kind === 'century') return centuryQuestion(item, rng);
        return null;
    };

    // Nápovědy podle druhu otázky (od nejméně po nejvíc prozrazující)
    const hintsOf = (item, ctx, type) => {
        const f = item.f || {};
        const countries = ctx.countries || {};
        const placeOf = (label, value) => type === 'name' ? placeFact(label, value, item) : { label, value };
        const place = [
            ...(getCountryNames(item, countries).length ? [placeOf('Země', getCountryNames(item, countries).join(', '))] : []),
            ...(f.city ? [placeOf(cityLabel(item), f.city)] : [])
        ].filter(Boolean);
        if (isBuilding(item) && type === 'style') {
            // Kde stavba stojí, kdo ji navrhl, kdy vznikla (doba sloh skoro prozradí) a nakonec slavné stavby stejného slohu
            // U české stavby přednostně české (k Obecnímu domu Hlavní nádraží, ne Casa Milà)
            const alike = famous(ctx, other => isBuilding(other) && other.q !== item.q && other.f.st === f.st && other.k === 1, 30)
                .sort((a, b) => ((b.cz === 1) === (item.cz === 1)) - ((a.cz === 1) === (item.cz === 1))).slice(0, 2).map(other => other.n);
            return [
                { kind: 'facts', label: 'místo', icon: 'map-pin', facts: place },
                { kind: 'facts', label: 'architekt', icon: 'pen-tool', facts: f.arch ? [{ label: f.arch.includes(',') ? 'Architekti' : 'Architekt', value: f.arch }] : [] },
                { kind: 'visual', spec: visualOf(item, ctx, 'style') },
                { kind: 'facts', label: 'stejný sloh', icon: 'church', facts: alike.length ? [{ label: 'Ve stejném slohu', value: alike.join(', ') }] : [] }
            ];
        }
        if (isBuilding(item) && type === 'architect') {
            const architect = architectOf(item, ctx);
            const other = architect ? otherWorkOf(architect, item, ctx) : [];
            return [
                { kind: 'facts', label: 'sloh a doba', icon: 'columns-3', facts: [
                    ...(styleName(f.st, ctx) ? [{ label: 'Sloh', value: styleName(f.st, ctx) }] : []),
                    ...(f.y !== undefined ? [{ label: 'Vznik', value: formatYear(f.y) }] : [])
                ] },
                { kind: 'facts', label: 'architekt', icon: 'user', facts: architect ? [
                    ...(architect.f.land ? [{ label: 'Země původu', value: architect.f.land }] : []),
                    ...(lifeRange(architect.f) ? [{ label: architect.sx === 'f' ? 'Žila' : 'Žil', value: lifeRange(architect.f) }] : [])
                ] : [] },
                { kind: 'facts', label: 'další stavba', icon: 'church', facts: other.length ? [{ label: architect.sx === 'f' ? 'Navrhla také' : 'Navrhl také', value: other.join(', ') }] : [] }
            ];
        }
        if (isBuilding(item) && type === 'location') {
            // Ve kterém státě: sloh, doba a rozměr, architekt, nakonec slepá mapa kolem stavby (stát ani město ne, ty jsou odpovědí)
            return [
                { kind: 'facts', facts: factsOf(item, ctx, type).filter(fact => ['Sloh', 'Vznik', 'Výška', 'Délka'].includes(fact.label)) },
                { kind: 'facts', label: 'architekt', icon: 'pen-tool', facts: f.arch ? [{ label: f.arch.includes(',') ? 'Architekti' : 'Architekt', value: f.arch }] : [] },
                { kind: 'visual', spec: visualOf(item, ctx, 'name') }
            ];
        }
        if (isBuilding(item) && type === 'century') {
            // Ve kterém století: místo a rozměr, architekt s roky života, nakonec sloh (ten století skoro prozradí)
            const architect = architectOf(item, ctx);
            return [
                { kind: 'facts', label: 'místo', icon: 'map-pin', facts: [...place, ...measureFacts(item)] },
                { kind: 'facts', label: 'architekt', icon: 'pen-tool', facts: f.arch ? [
                    { label: f.arch.includes(',') ? 'Architekti' : 'Architekt', value: f.arch },
                    ...(architect && lifeRange(architect.f) ? [{ label: architect.sx === 'f' ? 'Žila' : 'Žil', value: lifeRange(architect.f) }] : [])
                ] : [] },
                { kind: 'facts', label: 'sloh', icon: 'columns-3', facts: styleName(f.st, ctx) ? [{ label: 'Sloh', value: styleName(f.st, ctx) }] : [] }
            ];
        }
        if (isBuilding(item)) {
            // Sloh, doba a rozměr (sloh mají nesprávné možnosti často stejný – takový fakt aplikace vynechá), slepá mapa, místo a autor
            return [
                { kind: 'facts', facts: factsOf(item, ctx, type).filter(fact => ['Sloh', 'Vznik', 'Výška', 'Délka'].includes(fact.label)) },
                { kind: 'visual', spec: visualOf(item, ctx, 'name') },
                { kind: 'facts', label: 'místo', icon: 'map-pin', facts: place },
                { kind: 'facts', label: 'architekt', icon: 'pen-tool', facts: f.arch ? [placeFact(f.arch.includes(',') ? 'Architekti' : 'Architekt', f.arch, item)].filter(Boolean) : [] }
            ];
        }
        if (item.c === 'slohy') {
            // Architekti slohu, slavné stavby, nakonec období na časové ose
            const architects = famous(ctx, other => other.c === 'architekti' && architectStyle(other, ctx) === f.key, 3).map(other => other.n);
            const buildings = famous(ctx, other => isBuilding(other) && other.f.st === f.key && other.n !== f.ex, 3).map(other => other.n);
            return [
                { kind: 'facts', label: 'architekti', icon: 'pen-tool', facts: architects.length ? [{ label: 'Architekti', value: architects.join(', ') }] : [] },
                { kind: 'facts', label: 'slavné stavby', icon: 'church', facts: buildings.length ? [{ label: 'Slavné stavby', value: buildings.join(', ') }] : [] },
                { kind: 'visual', spec: visualOf(item, ctx, type) }
            ];
        }
        return null;
    };

    const subtitle = (item, ctx) => {
        const f = item.f || {};
        if (isBuilding(item)) {
            return [styleName(f.st, ctx), f.y !== undefined ? formatYear(f.y) : '', f.city || getCountryNames(item, ctx.countries || {})[0]].filter(Boolean).join(' · ');
        }
        if (item.c === 'slohy') return f.per || '';
        if (item.c === 'prvky') return item.ty || '';
        return [lifeRange(f), f.land].filter(Boolean).join(' · ') || item.ty || '';
    };

    return {
        id: 'architektura',
        title: 'Architektura',
        icon: 'landmark',
        emoji: '🏛️',
        color: 'stone',
        dataFile: 'data/architektura.json',
        subtitleIcon: 'columns-3',
        words: {
            question: 'Co je to?',
            one: 'stavba',
            next: 'Další otázka',
            atlas: 'Atlas architektury',
            placeholder: 'Napiš odpověď…',
            tierKnown: 'Slavné stavby, hlavní slohy a architekti',
            czechBadge: 'Česká stopa'
        },
        categories: CATEGORIES,

        // Stavby se řadí podle státu, kde stojí (architekti podle země původu)
        culture: (item, ctx) => isBuilding(item) ? core.getCountryNames(item, (ctx && ctx.countries) || {}).slice(0, 3) : undefined,

        // Nesprávné možnosti: stavby stejného slohu, druhu a země (k Notre-Dame gotické katedrály), slohy z blízké doby
        // (nikdy sporná dvojice), architekti stejné doby, slohu a země
        similarity: (item, other) => {
            const f = item.f || {};
            const g = other.f || {};
            if (isBuilding(item)) {
                // Druh (most, věž, knihovna) je vidět u otázky a často i v názvu možnosti: stejný druh z blízké kultury má přednost
                // před jiným druhem ze stejné země (k mostu Akaši-Kaikjó mosty, ne japonská parlamentní knihovna)
                return (f.st && f.st === g.st ? 3 : f.st && g.st && isConflict(f.st, g.st) ? -2 : 0) + (item.ty && item.ty === other.ty ? 6 : 0) + eraNearness(f.y, g.y)
                    + ((item.co || []).some(country => (other.co || []).includes(country)) ? 1 : 0) + ((item.cz === 1) === (other.cz === 1) ? 1 : 0);
            }
            if (item.c === 'prvky') return 0;
            if (item.c === 'slohy') {
                if (isConflict(f.key, g.key)) return -Infinity;
                return -Math.round(Math.abs((f.from + f.to) / 2 - (g.from + g.to) / 2) / 120);
            }
            return personSimilarity(item, other) + (f.st && f.st === g.st ? 2 : 0) + (f.land && f.land === g.land ? 4 : 0)
                + ((item.cz === 1) === (other.cz === 1) ? 1 : -3);
        },
        nameAliases: (item, ctx) => {
            if (item.c === 'slohy') return (STYLE_INFO[item.f.key] || {}).aliases || [];
            if (item.c === 'architekti') return architectAliases(item, ctx);
            return [];
        },

        // U stavby „Jaký je to sloh?“ (fotka v otázce), u stavby se slavným autorem i „Kdo ji navrhl?“
        specialQuestion: (item, ctx, rng) => {
            if (!isBuilding(item)) return null;
            const roll = rng();
            if (roll < ARCHITECT_QUIZ_SHARE && canAskArchitect(item, ctx)) return architectQuestion(item, ctx, rng);
            if (roll < STYLE_QUIZ_SHARE && canAskStyle(item, ctx)) return styleQuestion(item, ctx, rng);
            return null;
        },
        // Víkendový kvíz: druhy otázek u položky a otázka daného druhu (weekend-quiz.js kindsFor, app.js createRoundData options.kind)
        weekendKinds,
        kindQuestion,
        offSubjectPhoto,
        questionTitle: (item) => {
            if (!isBuilding(item)) return null;
            if (PLACE_TYPE.test(item.d || '')) return 'Co je to za místo?';
            return item.c !== 'stavby' && TYPE_QUESTIONS[item.ty] ? TYPE_QUESTIONS[item.ty] : null;
        },
        // Ukázka slohu je jen jedna stavba z mnoha (a mívá rysy i jiných slohů): odpověď mezi podobnými slohy musí určit i rozlišující
        // údaj z dat (období, slavné stavby); prvek (vikýř, apsida) fotka ukazuje sám
        EXAMPLES,
        EXAMPLES_FROM,
        exampleVariant,
        exampleImage: (item) => item.c === 'slohy',
        // Obrázek, na který se otázka ptá: stavba, u slohu jeho ukázka
        questionImage: (item) => {
            if (!item.im || !item.ih) return null;
            if (isBuilding(item)) return { file: item.im, hash: item.ih, label: 'Stavba', icon: BUILDING_ICONS[item.c] };
            if (item.c === 'slohy') return { file: item.im, hash: item.ih, label: 'Ukázka', icon: 'columns-3' };
            if (item.c === 'prvky') return { file: item.im, hash: item.ih, label: 'Prvek', icon: 'building' };
            return null;
        },
        censor: (type, text, item, ctx) => {
            if (type === 'style') return hideStyle(text, item.f.st);
            // Otázka na století: z popisu zmizí letopočty, století i sloh (gotický hrad by století prozradil)
            if (type === 'century') return hideStyle(hideYears(text), item.f.st);
            // Otázka na stát: z popisu zmizí stát, národnost, místa ve státě (Bavorsko u Německa) i město stavby
            if (type === 'location') {
                const id = countryOfBuilding(item, ctx);
                if (!id) return null;
                const hidden = core.censorCountry(text, ctx.countries[id].name, core.getCountryAliases([id]));
                return item.f && item.f.city ? mergeCensored(censorName(hidden, item.f.city)) : hidden;
            }
            if (type === 'architect') {
                const architect = architectOf(item, ctx);
                return architect ? censorName(text, [architect.n, ...architectAliases(architect, ctx)].join(', ')) : null;
            }
            if (type === 'name' && item.c === 'slohy') return hideStyle(censorName(text, styleAnswers(item).join(', ')), item.f.key);
            if (type === 'name' && (qualifierOf(item) || item.c === 'prvky')) {
                // Jako běžné zakrytí názvu, k tomu místo v závorce (Kostel v [***]) a odvozená slova (schodišťový u prvku Schodiště)
                const names = [item.n, core.displayName(item.t || '')];
                const generic = core.genericWordsOf(ctx);
                const qualifier = qualifierOf(item);
                const hidden = qualifier ? core.maskLeaks(core.censorName(text, qualifier), [qualifier]) : text;
                const censored = core.hideNicknames(core.mergeCensored(core.absorbGenericWords(core.censorItemName(hidden, names, generic), names, '[***]', generic)), item, generic);
                return core.maskLeaks(censored, names);
            }
            return null;
        },
        findAnswer: (type, answer, item, ctx) => {
            if (type === 'location') {
                const id = core.findAnswerCountry(answer, item.co || [], ctx.countries || {});
                return id ? { topic: 'zemepis', id } : null;
            }
            const category = type === 'style' ? 'slohy' : type === 'architect' ? 'architekti' : null;
            if (!category) return null;
            const found = ctx.items.find(other => other.c === category
                && isAnswerMatch(answer, category === 'slohy' ? styleAnswers(other) : nameAnswers(other, architectAliases(other, ctx))));
            return found ? { topic: 'architektura', id: found.q } : null;
        },
        hints: hintsOf,
        visual: visualOf,
        facts: factsOf,
        subtitle,
        coords: (item) => item.la !== undefined ? { lat: item.la, lon: item.lo } : null,
        isCzech: (item) => item.cz === 1
    };
});
