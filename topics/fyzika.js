// Téma Fyzika: fyzikální veličiny, jednotky, zákony a jevy, částice, vesmír, kosmické mise a přístroje, vynálezy, fyzici a astronomové,
// astronomické jevy a pojmy, rakety a kosmické lodě (data/fyzika.json)
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const topic = factory(isNode ? require('../quiz-core.js') : root.MudrlantCore);
    if (isNode) module.exports = topic;
    else (root.MudrlantTopics = root.MudrlantTopics || []).push(topic);
})(typeof self !== 'undefined' ? self : this, (core) => {
    'use strict';

    const {
        formatFacts, formatNumber, formatYear, censorName, stripBrackets, shuffle, normalizeAnswer,
        personSimilarity, rankBySimilarity, takeDistinct, eraNearness, centuryOf, centuryLabel
    } = core;

    const CATEGORIES = [
        { key: 'veliciny', label: 'Fyzikální veličiny', one: 'veličina', icon: 'gauge', question: 'Která veličina to je?', placeholder: 'Napiš název veličiny…', sort: { by: 'name' } },
        { key: 'jednotky', label: 'Jednotky', one: 'jednotka', icon: 'ruler', question: 'Která jednotka to je?', placeholder: 'Napiš název jednotky…', sort: { by: 'name' } },
        { key: 'pojmy', label: 'Zákony a jevy', one: 'pojem', icon: 'scale', question: 'Který zákon, jev nebo pojem to je?', placeholder: 'Napiš název…', sort: { by: 'name' } },
        { key: 'castice', label: 'Částice', one: 'částice', icon: 'atom', question: 'Která částice to je?', placeholder: 'Napiš název částice…', sort: { by: 'name' } },
        { key: 'vesmir', label: 'Vesmír', one: 'vesmírné těleso', icon: 'orbit', question: 'Co je to za těleso?', placeholder: 'Napiš název…', sort: { by: 'name' } },
        { key: 'mise', label: 'Mise a přístroje', one: 'sonda či přístroj', icon: 'satellite', question: 'Co je to za sondu nebo přístroj?', placeholder: 'Napiš název…', sort: { by: 'name' } },
        { key: 'vynalezy', label: 'Vynálezy a vynálezci', one: 'vynález', icon: 'lightbulb', question: 'Co je to za vynález?', placeholder: 'Napiš název vynálezu…', sort: { by: 'year' } },
        { key: 'fyzici', label: 'Fyzici', one: 'fyzik', icon: 'user', question: 'Kdo to je?', placeholder: 'Napiš jméno…', sort: { by: 'y' } },
        { key: 'astronomove', label: 'Astronomové a kosmonauti', one: 'astronom', icon: 'telescope', question: 'Kdo to je?', placeholder: 'Napiš jméno…', sort: { by: 'y' } },
        // Rozšíření o astronomii a kosmonautiku (scripts/lib/fyzika-vesmir.mjs)
        { key: 'astronomie', label: 'Astronomické jevy a pojmy', one: 'astronomický pojem', icon: 'moon-star', question: 'Který astronomický jev nebo pojem to je?', placeholder: 'Napiš název…', sort: { by: 'name' } },
        { key: 'rakety', label: 'Rakety a kosmické lodě', one: 'raketa či loď', icon: 'rocket', question: 'Co je to za raketu nebo loď?', placeholder: 'Napiš název…', sort: { by: 'year' } }
    ];

    // Jak často se u veličiny ptáme na jednotku a u jednotky na značku nebo na to, co měří
    const UNIT_QUIZ_SHARE = 0.4;
    const SYMBOL_QUIZ_SHARE = 0.25;
    const MEASURES_QUIZ_SHARE = 0.2;
    // U vynálezu otázka na vynálezce a na dobu vynálezu (hranice podílů)
    const INVENTOR_QUIZ_SHARE = 0.3;
    const INVENTION_TIME_SHARE = 0.55;

    // Velká čísla vědecky: 5,97 × 10²⁴
    const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
    const scientific = (value) => {
        if (value < 1e7) return formatNumber(Math.round(value * 100) / 100);
        const exponent = Math.floor(Math.log10(value));
        const mantissa = Math.round(value / 10 ** exponent * 100) / 100;
        return `${formatNumber(mantissa)} × 10${String(exponent).split('').map(digit => SUPERSCRIPTS[digit]).join('')}`;
    };
    const days = (value) => value >= 730 ? `${formatNumber(Math.round(value / 365.25 * 10) / 10)} let` : `${formatNumber(Math.round(value * 10) / 10)} dní`;
    const unitLabel = (f) => f.usym ? `${f.unit} (${f.usym})` : f.unit;

    // Jméno osoby v názvu pojmu (Ohm v Ohmově zákonu): společný začátek aspoň tří písmen
    const namedInName = (item) => {
        const words = normalizeAnswer(item.n).split(' ');
        return ((item.f || {}).named || '').split(/\s+/).map(normalizeAnswer).filter(word => word.length >= 3).some(word => words.some(other => other.startsWith(word.slice(0, 3))));
    };
    const factsOf = (item, mode, ctx) => {
        const f = item.f || {};
        if (item.c === 'veliciny') {
            const facts = formatFacts(item, [['sym', 'Značka', v => v]]);
            if (mode !== 'unit' && f.unit) facts.push({ label: isSIUnit(f.unit, ctx) ? 'Jednotka SI' : 'Jednotka', value: unitLabel(f) });
            return facts;
        }
        if (item.c === 'jednotky') {
            return formatFacts(item, [
                ...(mode === 'usymbol' ? [] : [['usym', 'Značka', v => v]]),
                ...(mode === 'measures' ? [] : [['measures', 'Veličina', v => v]]),
                ['system', 'Soustava', v => v],
                ...(mode === 'result' || mode === 'card' ? [['named', 'Pojmenována po', v => v]] : [])
            ]);
        }
        // Po kom je pojem pojmenován, prozradí už jeho název (Ohmův zákon – Georg Ohm): před odpovědí se neukáže
        if (item.c === 'pojmy') {
            return formatFacts(item, [['named', 'Pojmenováno po', v => v], ['year', 'Rok', formatYear]])
                .filter(fact => fact.label !== 'Pojmenováno po' || ['result', 'card'].includes(mode) || !namedInName(item));
        }
        // Skupina u třídy částic (Fermion – „lepton“) nedává smysl
        if (item.c === 'castice') return PARTICLE_CLASSES[item.n] ? [] : formatFacts(item, [['group', 'Skupina', v => v]]);
        if (item.c === 'mise') return formatFacts(item, [['year', 'Rok', formatYear], ['op', 'Provozovatel', v => v]]);
        // Meteorický roj: radiant, který jméno prozradí (Perseidy – Perseus), až po odpovědi
        if (item.c === 'astronomie') {
            return formatFacts(item, [['on', 'Kde', v => v], ['max', 'Maximum', v => v], ['rad', 'Radiant v souhvězdí', v => v], ['from', 'Mateřské těleso', v => v]])
                .filter(fact => fact.label !== 'Radiant v souhvězdí' || ['result', 'card'].includes(mode) || !sharesStem(item.n, f.rad));
        }
        // Raketa a loď: u otázky na zemi bez země a výrobce (SpaceX, NASA prozradí USA), u otázky na desetiletí bez roku
        if (item.c === 'rakety') {
            return formatFacts(item, [
                ...(mode === 'land' ? [] : [['land', 'Země', landLabel]]),
                ...(mode === 'decade' ? [] : [['year', 'První let', formatYear]]),
                ...(mode === 'land' || (sharesStem(item.n, f.by) && !['result', 'card'].includes(mode)) ? [] : [['by', 'Výrobce', v => v]])
            ]);
        }
        if (item.c === 'vynalezy') {
            return formatFacts(item, [
                ...(mode === 'inventor' ? [] : [['by', 'Vynálezce', v => v]]),
                ...(mode === 'century' || mode === 'decade' ? [] : [['year', 'Rok', formatYear]]),
                ['land', 'Země vynálezce', v => v]
            ]);
        }
        if (item.c === 'vesmir') {
            return formatFacts(item, [['parent', 'Obíhá kolem', v => v], ['const', 'Souhvězdí', v => v], ['diam', 'Průměr', v => `${scientific(v)} km`], ['mass', 'Hmotnost', v => `${scientific(v)} kg`],
                ['ly', 'Vzdálenost', v => `${scientific(v)} světelných let`], ['period', 'Oběžná doba', days], ['year', 'Objeveno', formatYear], ['disc', 'Objevitel', v => v]]);
        }
        const facts = formatFacts(item, [['born', 'Narození', formatYear], ['died', 'Úmrtí', formatYear], ['land', 'Země', v => v]], ['born', 'died']);
        if (f.nobel) facts.push({ label: 'Nobelova cena', value: 'za fyziku' });
        return facts;
    };

    // Časová osa fyzika s milníky fyziky a pár světovými událostmi
    const PHYSICS_EVENTS = [
        [-250, 'Archimédův zákon', 1], [1543, 'Koperníkova soustava', 1], [1609, 'Galileiho dalekohled', 1], [1687, 'Newtonovy zákony pohybu', 1],
        [1752, 'pokus s drakem v bouřce', 1], [1800, 'první elektrický článek', 1], [1831, 'elektromagnetická indukce', 1],
        [1865, 'Maxwellovy rovnice', 1], [1895, 'objev rentgenového záření', 1], [1896, 'objev radioaktivity', 1],
        [1905, 'speciální teorie relativity', 1], [1915, 'obecná teorie relativity', 1], [1925, 'kvantová mechanika', 1],
        [1945, 'první jaderný výbuch', 1], [1957, 'první umělá družice', 1], [1969, 'přistání na Měsíci', 1],
        [2012, 'objev Higgsova bosonu', 1], [2015, 'zachycení gravitačních vln', 1],
        [1492, 'objevení Ameriky'], [1618, 'začátek třicetileté války'], [1789, 'Velká francouzská revoluce'],
        [1914, 'začátek 1. světové války'], [1939, 'začátek 2. světové války'], [1989, 'pád Berlínské zdi']
    ];
    const visualOf = (item, mode) => {
        const f = item.f || {};
        // Vynález na ose s milníky fyziky (u otázky na dobu vynálezu by osa prozradila odpověď)
        if (item.c === 'vynalezy') return f.year !== undefined && mode !== 'century' && mode !== 'decade'
            ? { type: 'timeline', spans: [], points: [f.year], hide: [item.n, f.by].filter(Boolean).join(', '), anchors: PHYSICS_EVENTS } : null;
        if (!['fyzici', 'astronomove'].includes(item.c) || f.born === undefined || f.died === undefined) return null;
        return { type: 'timeline', spans: [{ kind: 'life', from: f.born, to: f.died }], points: [], hide: item.n, anchors: PHYSICS_EVENTS };
    };

    // Obor fyziky (mechanika, elektřina a magnetismus, teplo): u veličiny z jejích okruhů, u jednotky z veličiny, kterou měří
    const FIELDS = ['mechanika', 'elektrina-magnetismus', 'teplo'];
    const quantityIndex = new WeakMap();
    const fieldsOf = (item, ctx) => {
        const own = (item.g || []).filter(group => FIELDS.includes(group));
        if (item.c !== 'jednotky' || !ctx || !ctx.items) return own;
        if (!quantityIndex.has(ctx.items)) {
            quantityIndex.set(ctx.items, new Map(ctx.items.filter(other => other.c === 'veliciny').map(other => [other.n.toLowerCase(), other])));
        }
        const quantity = quantityIndex.get(ctx.items).get(((item.f || {}).measures || '').toLowerCase());
        return [...new Set([...own, ...(quantity ? (quantity.g || []).filter(group => FIELDS.includes(group)) : [])])];
    };
    const sameField = (a, b, ctx) => {
        const fields = fieldsOf(a, ctx);
        return fields.length > 0 && fieldsOf(b, ctx).some(field => fields.includes(field));
    };

    // Nápovědy k otázkám, kde je název vidět: fotka ani čísla o tělese tu nepomohou, pomůže značka a obor veličiny,
    // u jednotky co měří (nebo jaká je její značka) a po kom je pojmenovaná (newton – Isaac Newton)
    const fieldLabels = (item, ctx) => fieldsOf(item, ctx)
        .map(field => ((ctx.collections || []).find(collection => collection.id === field) || {}).label)
        .filter(Boolean).map(label => label.toLowerCase());
    const eponymHint = (named) => ({ kind: 'facts', label: 'pojmenována po', icon: 'user', facts: named ? [{ label: 'Pojmenována po', value: named }] : [] });
    const hintsFor = (item, ctx, type) => {
        const f = item.f || {};
        const field = fieldLabels(item, ctx);
        const fieldFact = field.length ? [{ label: 'Obor', value: field.join(', ') }] : [];
        if (type === 'unit') {
            const unit = unitNamed(f.unit, ctx);
            return [
                { kind: 'facts', label: 'o veličině', icon: 'gauge', facts: [...(f.sym ? [{ label: 'Značka veličiny', value: f.sym }] : []), ...fieldFact] },
                eponymHint(unit && unit.f.named)
            ];
        }
        if (type === 'usymbol') {
            // Po kom je pojmenovaná, prozradí už název (pascal); pomůže tvar značky – po osobě velkým písmenem
            const symbol = f.usym || '';
            const shape = `${symbol.length} ${symbol.length === 1 ? 'znak' : symbol.length < 5 ? 'znaky' : 'znaků'}, ${/^\p{Lu}/u.test(symbol) ? 'začíná velkým písmenem' : 'malými písmeny'}`;
            return [
                { kind: 'facts', label: 'o jednotce', icon: 'ruler', facts: [{ label: 'Měří', value: f.measures }, { label: 'Soustava', value: f.system }].filter(fact => fact.value) },
                { kind: 'facts', label: 'tvar značky', icon: 'type', facts: symbol ? [{ label: 'Značka', value: shape }] : [] }
            ];
        }
        if (type === 'measures') {
            return [
                { kind: 'facts', label: 'o jednotce', icon: 'ruler', facts: [{ label: 'Značka', value: f.usym }, { label: 'Soustava', value: f.system }].filter(fact => fact.value).concat(fieldFact) },
                eponymHint(f.named)
            ];
        }
        return null;
    };

    const SYNONYMS = { 'vzdalenost': 'delka', 'termodynamicka teplota': 'teplota', 'velikost rychlosti': 'rychlost', 'cas': 'doba' };
    const TYPEABLE_SYMBOL = /^[A-Za-z0-9/.·⋅²³⁻¹ ]+$/;
    const SI_SYSTEMS = new Set(['základní jednotka SI', 'odvozená jednotka SI']);
    const unitIndex = new WeakMap();
    const unitNamed = (name, ctx) => {
        if (!ctx || !ctx.items) return null;
        if (!unitIndex.has(ctx.items)) unitIndex.set(ctx.items, new Map(ctx.items.filter(other => other.c === 'jednotky').map(other => [other.n.toLowerCase(), other])));
        return unitIndex.get(ctx.items).get((name || '').toLowerCase()) || null;
    };
    // Jednotka SI: podle údaje u jednotky; složenou jednotku, která mezi položkami není (metr za sekundu na druhou),
    // poznáme podle slov – jen jednotky SI a spojky (gram na mol ani mol na litr SI nejsou)
    const SI_WORDS = new Set(['metr', 'metru', 'kilogram', 'kilogramu', 'sekunda', 'sekundu', 'sekund', 'amper', 'kelvin', 'kelvinu', 'mol', 'molu',
        'kandela', 'newton', 'joule', 'watt', 'pascal', 'hertz', 'coulomb', 'volt', 'ohm', 'farad', 'siemens', 'weber', 'tesla', 'henry',
        'lumen', 'lux', 'becquerel', 'gray', 'sievert', 'katal', 'radian', 'steradian',
        'na', 'za', 'druhou', 'ctverecni', 'krychlovy', 'reciproky', 'reciproka', 'ctvrtou']);
    const isSIUnit = (name, ctx) => {
        const unit = unitNamed(name, ctx);
        if (unit) return SI_SYSTEMS.has(unit.f.system);
        return normalizeAnswer(name).split(' ').every(word => SI_WORDS.has(word));
    };

    // Značka jednotky, která se od jiné liší jen velikostí písmen (m – M), se musí napsat přesně
    const hasCaseTwin = (symbol, ctx) => Boolean(symbol) && ctx.items.some(other => other.f && other.f.usym
        && other.f.usym !== symbol && other.f.usym.toLowerCase() === symbol.toLowerCase());

    // Značka jednotky v textu: víceznaková jako samostatné slovo, jednoznaková (V, N, J) jen za číslem („230 V“), ať nezmizí předložka
    const hideSymbol = (text, symbol) => {
        if (!symbol) return text;
        const escaped = symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const pattern = symbol.length > 1
            ? new RegExp(`(?<![\\p{L}])${escaped}(?![\\p{L}])`, 'gu')
            : new RegExp(`(?<=\\d\\s?|${core.AFTER_SYMBOL_WORD})${escaped}(?![\\p{L}])`, 'gu');
        return text.replace(pattern, '[***]');
    };

    const EXTRA_MASK = { Q13082: ['Jádro'], Q11429: ['Jádro'], Q206037: ['Otáčení'], Q11412: ['Gravitační'], Q172858: ['Rezonanční'], Q181465: ['Indukce', 'Indukční'] };

    // Třídy částic: které skupiny (pole group) nebo částice zahrnují a ve kterých širších třídách jsou samy
    const PARTICLE_CLASSES = {
        'Subatomární částice': { groups: ['lepton', 'kvark', 'boson', 'baryon', 'mezon', 'hadron'], names: ['Atomové jádro', 'Alfa částice', 'Antičástice'], parents: [] },
        'Elementární částice': { groups: ['lepton', 'kvark', 'boson'], parents: ['Subatomární částice'] },
        'Fermion': { groups: ['lepton', 'kvark', 'baryon'], parents: ['Subatomární částice'] },
        'Boson': { groups: ['boson', 'mezon'], parents: ['Subatomární částice'] },
        'Lepton': { groups: ['lepton'], parents: ['Elementární částice', 'Fermion'] },
        'Kvark': { groups: ['kvark'], parents: ['Elementární částice', 'Fermion'] },
        'Hadron': { groups: ['baryon', 'mezon'], parents: ['Subatomární částice'] },
        'Baryon': { groups: ['baryon'], parents: ['Hadron', 'Fermion'] },
        'Mezon': { groups: ['mezon'], parents: ['Hadron', 'Boson'] },
        'Nukleon': { names: ['Proton', 'Neutron'], parents: ['Baryon'] },
        'Antičástice': { names: ['Pozitron', 'Antiproton'], parents: ['Subatomární částice'] },
        'Atomové jádro': { names: ['Alfa částice', 'Proton'], parents: ['Subatomární částice'] }
    };
    // Vázané soustavy (pozitronium je exotický atom) do tříd elementárních částic nepatří
    const NOT_PARTICLE_MEMBERS = new Set(['Pozitronium', 'Atom', 'Molekula', 'Ion']);
    const ancestorsOf = (name, seen = new Set()) => {
        for (const parent of (PARTICLE_CLASSES[name] || {}).parents || []) if (!seen.has(parent)) { seen.add(parent); ancestorsOf(parent, seen); }
        return seen;
    };
    const particleContains = (cls, other) => {
        const spec = PARTICLE_CLASSES[cls.n];
        if (!spec || cls.q === other.q) return false;
        if (PARTICLE_CLASSES[other.n]) return ancestorsOf(other.n).has(cls.n);
        if (NOT_PARTICLE_MEMBERS.has(other.n)) return false;
        const group = (other.f || {}).group;
        return (spec.names || []).includes(other.n) || (Boolean(group) && (spec.groups || []).includes(group));
    };
    const particlesOverlap = (a, b) => particleContains(a, b) || particleContains(b, a);

    // --- Vynálezy: kdo to vynalezl a kdy ---
    // Bratři a bratranci (bratři Wrightové) jdou napsat i samotným příjmením (Wrightové, Wright), osoba i příjmením, které nemá jiný vynálezce
    const inventorSurname = (name) => {
        const words = String(name || '').split(' ');
        return words.length >= 2 && words[words.length - 1].length >= 3 ? words[words.length - 1] : null;
    };
    const inventorAnswers = (name, ctx) => {
        const family = /^(bratři|bratranci) (\p{L}+)$/u.exec(name);
        if (family) return [name, family[2], family[2].replace(/(ové|ovi)$/u, '')];
        const surname = inventorSurname(name);
        const shared = surname && ((ctx && ctx.items) || []).some(other => other.c === 'vynalezy' && other.f.by !== name
            && normalizeAnswer(inventorSurname(other.f.by) || '') === normalizeAnswer(surname));
        return [name, ...(surname && !shared ? [surname] : [])];
    };
    const inventorQuestion = (item, ctx, rng) => {
        const f = item.f || {};
        // Jméno vynálezce v názvu vynálezu (Rubikova kostka) by odpověď prozradilo
        if (!f.by || !ctx.items || censorName(item.n, inventorAnswers(f.by, ctx).join(', ')).includes('[***]')) return null;
        const excluded = new Set([f.by, ...(f.xn || [])].map(normalizeAnswer));
        // Vynálezci z podobné doby a ze stejné země (k Edisonovi Bell a Tesla, ne Gutenberg)
        const candidates = ctx.items.filter(other => other.c === 'vynalezy' && other.q !== item.q && other.f.by && !excluded.has(normalizeAnswer(other.f.by)));
        const score = (other) => eraNearness(f.year, other.f.year) * 2 + Math.max(0, 3 - Math.abs(f.year - other.f.year) / 25) + (f.land === other.f.land ? 2 : 0)
            + (/^(bratři|bratranci) /u.test(f.by) === /^(bratři|bratranci) /u.test(other.f.by) ? 1 : 0);
        const wrong = takeDistinct(rankBySimilarity(candidates, score, rng), 3, excluded, other => other.f.by).map(other => other.f.by);
        if (wrong.length < 3) return null;
        return {
            type: 'inventor',
            title: 'Kdo to vynalezl?',
            showName: true,
            choices: shuffle([f.by, ...wrong], rng).map(name => ({ id: `vynalezce-${name}`, label: name, correct: name === f.by })),
            accepted: inventorAnswers(f.by, ctx),
            placeholder: 'Napiš jméno vynálezce…',
            answerLabel: f.by
        };
    };
    // Doba vynálezu: do roku 1900 století, potom desetiletí (ve 20. století by „20. století“ bylo moc hrubé)
    const decadeLabel = (decade) => decade >= 1910 && decade < 2000 ? `${decade % 100}. léta` : `${decade}. léta`;
    const decadeAnswers = (decade) => [...new Set([decadeLabel(decade), `${decade}. léta`, `${decade}`, ...(decade >= 1910 && decade < 2000 ? [`${decade % 100}`] : []),
        ...Array.from({ length: 10 }, (_, i) => String(decade + i))])];
    const inventionTimeQuestion = (item, rng) => {
        const f = item.f || {};
        if (f.year === undefined || /\d{3,4}/.test(item.n)) return null;
        if (f.year >= 1900) {
            const decade = Math.floor(f.year / 10) * 10;
            const last = Math.floor(new Date().getFullYear() / 10) * 10;
            const wrong = [...shuffle([-10, 10], rng), ...shuffle([-20, 20], rng), ...shuffle([-30, 30], rng)].map(offset => decade + offset)
                .filter(other => other >= 1900 && other <= last).slice(0, 3);
            return {
                type: 'decade',
                title: 'Ve kterém desetiletí to bylo vynalezeno?',
                showName: true,
                choices: shuffle([decade, ...wrong], rng).map(other => ({ id: `desetileti-${other}`, label: decadeLabel(other), correct: other === decade })),
                accepted: decadeAnswers(decade),
                match: 'symbol',
                placeholder: 'Napiš desetiletí, třeba 60. léta',
                answerLabel: decadeLabel(decade)
            };
        }
        // Rok 1700 patří do 17. století, většina by ale řekla 18. – takovou otázku vynecháme
        if (f.year % 100 === 0) return null;
        const century = centuryOf(f.year);
        const shift = (offset) => { let result = century + offset; if (century > 0 && result <= 0) result -= 1; return result; };
        const wrong = [...shuffle([-1, 1], rng), ...shuffle([-2, 2], rng), ...shuffle([-3, 3], rng)].map(shift).filter(other => other <= 19).slice(0, 3);
        return {
            type: 'century',
            title: 'Ve kterém století to bylo vynalezeno?',
            showName: true,
            choices: shuffle([century, ...wrong], rng).map(other => ({ id: `stoleti-${other}`, label: centuryLabel(other), correct: other === century })),
            match: 'century',
            century,
            accepted: [centuryLabel(century)],
            placeholder: 'Napiš století, třeba 19',
            answerLabel: centuryLabel(century)
        };
    };
    // Vynálezy z let kolem (bez letopočtu v názvu) a další vynálezy téhož vynálezce – nápovědy
    const inventionsAround = (item, ctx) => ctx.items.filter(other => other.c === 'vynalezy' && other.q !== item.q && other.k === 1 && !/\d/.test(other.n)
        && Math.abs(other.f.year - item.f.year) <= (item.f.year >= 1900 ? 4 : 30)).sort((a, b) => Math.abs(a.f.year - item.f.year) - Math.abs(b.f.year - item.f.year))
        .slice(0, 3).map(other => other.n);
    const otherInventions = (item, ctx) => ctx.items.filter(other => other.c === 'vynalezy' && other.q !== item.q && other.f.by === item.f.by).slice(0, 2).map(other => other.n);
    const inventionHints = (item, ctx, type) => {
        const facts = factsOf(item, type, ctx);
        const by = facts.filter(fact => fact.label === 'Vynálezce');
        const rest = facts.filter(fact => fact.label !== 'Vynálezce');
        if (type === 'inventor') {
            const others = otherInventions(item, ctx);
            return [
                { kind: 'facts', label: 'doba a země', icon: 'calendar', facts: rest },
                { kind: 'facts', label: 'další vynálezy', icon: 'lightbulb', facts: others.length ? [{ label: 'Další vynálezy', value: others.join(', ') }] : [] }
            ];
        }
        if (type === 'century' || type === 'decade') {
            const around = inventionsAround(item, ctx);
            return [
                { kind: 'facts', label: 'vynálezce', icon: 'user', facts: facts },
                { kind: 'facts', label: 've stejné době', icon: 'calendar-range', facts: around.length ? [{ label: 'Ve stejné době', value: around.join(', ') }] : [] }
            ];
        }
        // Otázka na název: fotka, rok a země, osa a nakonec vynálezce
        return [{ kind: 'photo' }, { kind: 'facts', facts: rest }, { kind: 'visual', spec: visualOf(item, type) }, { kind: 'facts', label: 'vynálezce', icon: 'user', facts: by }];
    };
    // --- Rakety a kosmické lodě: země a desetiletí prvního letu ---
    const LAND_QUIZ_SHARE = 0.25;
    const FLIGHT_TIME_SHARE = 0.2;
    // Země v datech a v otázce; Evropa (ESA) se nenabízí vedle evropských zemí (Ariane je i francouzská)
    const LANDS = {
        'USA': { label: 'Spojené státy', aliases: ['USA', 'Spojené státy americké', 'Amerika'] },
        'SSSR a Rusko': { label: 'SSSR a Rusko', aliases: ['SSSR', 'Rusko', 'Sovětský svaz'] },
        'Evropa': { label: 'Evropa (ESA)', aliases: ['Evropa', 'ESA'] },
        'Čína': { label: 'Čína', aliases: [] }, 'Japonsko': { label: 'Japonsko', aliases: [] }, 'Indie': { label: 'Indie', aliases: [] },
        'Izrael': { label: 'Izrael', aliases: [] }, 'Írán': { label: 'Írán', aliases: [] },
        'Velká Británie': { label: 'Velká Británie', aliases: ['Spojené království', 'Británie'] },
        'Francie': { label: 'Francie', aliases: [] }, 'Německo': { label: 'Německo', aliases: [] }
    };
    const EUROPEAN = new Set(['Evropa', 'Velká Británie', 'Francie', 'Německo']);
    const landLabel = (land) => (LANDS[land] || { label: land }).label;
    // Dvě verze téže řady nebo stejné jméno rakety a lodi (Ariane 4 – Ariane 6, Sojuz (nosná raketa) – Sojuz (kosmická loď))
    const seriesWord = (name) => normalizeAnswer(stripBrackets(name)).split(' ')[0];
    const sameSeries = (a, b) => seriesWord(a.n) === seriesWord(b.n) || core.levenshtein(normalizeAnswer(a.n), normalizeAnswer(b.n)) <= 1;
    // Mise téže řady s číslem (Apollo 1 – Apollo 13, Luna 1 – Luna 3) se liší jen číslem: jedna druhé nesprávnou možností nebude
    const numberedSeries = (a, b) => /\d$/.test(a.n) && /\d$/.test(b.n) && sameSeries(a, b);
    // Poslední nápověda u astronomického pojmu: počet slov a první písmeno názvu (pojem bez fotky a faktů tak bez nápovědy nezůstane)
    const nameShapeHint = (item) => {
        const words = stripBrackets(item.n).trim().split(/\s+/).length;
        return { kind: 'facts', label: 'tvar názvu', icon: 'type', facts: [{ label: 'Název', value: `${words} ${words === 1 ? 'slovo' : words < 5 ? 'slova' : 'slov'}, začíná na ${item.n.charAt(0).toUpperCase()}` }] };
    };
    // Jméno, které začíná stejně (aspoň tři písmena) jako souhvězdí radiantu (Perseidy – Perseus, Lyridy – Lyra)
    const sharesStem = (name, other) => Boolean(other) && normalizeAnswer(other).split(' ').some(word => word.length >= 3 && normalizeAnswer(name).startsWith(word.slice(0, 3)));
    // Slova, která zemi prozradí (americká, sovětská, NASA, SpaceX…)
    const LAND_WORDS = /(?<![\p{L}])(?:americk|sovětsk|rusk|evropsk|čínsk|japonsk|indick|izraelsk|íránsk|britsk|francouzsk|německ|nacistick|SSSR|USA|NASA|ESA|JAXA|ISRO|CNSA|SpaceX|Roskosmos|Boeing|Blue Origin|United Launch Alliance|Lockheed|Arianespace|Spojen\p{L}* stát|Sovětsk\p{L}* svaz|Rusk\p{L}* federac|Čín|Indi|Japonsk|Evrop|Rusk|Franci|Británi|Izrael|Írán|Německ)\p{L}*/giu;
    const hideLand = (text) => core.mergeCensored(text.replace(LAND_WORDS, '[***]'));
    const landQuestion = (item, ctx, rng) => {
        const f = item.f || {};
        if (!LANDS[f.land] || !ctx.items) return null;
        // Jiné země (z raket a lodí v datech), častější dřív; k evropské jen neevropské
        const counts = new Map();
        for (const other of ctx.items) if (other.c === 'rakety' && LANDS[other.f.land]) counts.set(other.f.land, (counts.get(other.f.land) || 0) + 1);
        const candidates = [...counts.keys()].filter(land => land !== f.land && !(EUROPEAN.has(f.land) && EUROPEAN.has(land)));
        const wrong = rankBySimilarity(candidates.map(land => ({ land })), entry => Math.min(counts.get(entry.land), 6), rng).slice(0, 3).map(entry => entry.land);
        if (wrong.length < 3) return null;
        const answer = LANDS[f.land];
        return {
            type: 'land',
            title: `Ze které země je ${item.ty === 'raketa' ? 'tato raketa' : item.ty === 'raketoplán' ? 'tento raketoplán' : 'tato kosmická loď'}?`,
            showName: true,
            choices: shuffle([f.land, ...wrong], rng).map(land => ({ id: `zeme-${land}`, label: landLabel(land), correct: land === f.land })),
            accepted: [answer.label, f.land, ...answer.aliases],
            placeholder: 'Napiš zemi…',
            answerLabel: answer.label
        };
    };
    const flightDecadeQuestion = (item, rng) => {
        const f = item.f || {};
        if (f.year === undefined || f.year < 1940 || f.ns || /\d{3,4}/.test(item.n)) return null;
        const decade = Math.floor(f.year / 10) * 10;
        const last = Math.floor(new Date().getFullYear() / 10) * 10;
        const wrong = [...shuffle([-10, 10], rng), ...shuffle([-20, 20], rng), ...shuffle([-30, 30], rng)].map(offset => decade + offset)
            .filter(other => other >= 1940 && other <= last).slice(0, 3);
        const subject = item.ty === 'raketa' ? 'tato raketa poprvé letěla' : item.ty === 'raketoplán' ? 'tento raketoplán poprvé letěl' : 'tato loď poprvé letěla';
        return {
            type: 'decade',
            title: `Ve kterém desetiletí ${subject}?`,
            showName: true,
            choices: shuffle([decade, ...wrong], rng).map(other => ({ id: `desetileti-${other}`, label: decadeLabel(other), correct: other === decade })),
            accepted: decadeAnswers(decade),
            match: 'symbol',
            placeholder: 'Napiš desetiletí, třeba 60. léta',
            answerLabel: decadeLabel(decade)
        };
    };
    // Nápovědy: u země fotka a doba prvního letu; u desetiletí země a výrobce a známé rakety a lodě z let kolem
    const rocketHints = (item, ctx, type) => {
        const f = item.f || {};
        if (type === 'land') return [{ kind: 'photo' }, { kind: 'facts', label: 'první let', icon: 'calendar', facts: factsOf(item, 'land', ctx) }];
        const around = ctx.items.filter(other => other.c === 'rakety' && other.q !== item.q && other.k === 1 && !/\d{3,4}/.test(other.n) && other.f.year !== undefined
            && Math.abs(other.f.year - f.year) <= 4).sort((a, b) => Math.abs(a.f.year - f.year) - Math.abs(b.f.year - f.year)).slice(0, 3).map(other => other.n);
        return [
            { kind: 'facts', label: 'země a výrobce', icon: 'flag', facts: factsOf(item, 'decade', ctx) },
            { kind: 'facts', label: 've stejné době', icon: 'calendar-range', facts: around.length ? [{ label: 'Ve stejné době', value: around.join(', ') }] : [] }
        ];
    };
    const ERA_WORDS = /(?<![\p{L}])(?:středověk|novověk|starověk|antick|renesan|barok|osvícen|průmyslov\p{L}* revoluc|(?:první|druh\p{L}*|1\.|2\.) světov\p{L}* válk)\p{L}*/giu;
    const hideYears = (text) => core.mergeCensored(stripBrackets(text).replace(/\s{2,}/g, ' ')
        .replace(/(?<![\p{L}\d])\d{1,4}(?:\.\s*(?:let\p{L}*|lét\p{L}*|století|stol\.))?(?!\d)/gu, '[***]').replace(ERA_WORDS, '[***]'));

    // Hlavní obrázek osobnosti, který ji neukazuje (quiz-core.js offSubjectRule, npm run audit:obrazky): hrob, pamětní deska, známka,
    // elektronový mikroskop místo Ernsta Rusky, medaile se jménem, pamětní kámen
    const offSubjectPhoto = core.offSubjectRule({
        words: { fyzici: core.OFF_SUBJECT.memorial, astronomove: core.OFF_SUBJECT.memorial },
        ids: ['Q71022', 'Q247486', 'Q60204']
    });

    // Otázka podle druhu (štítek nad otázkou ukazuje druh, otázka mu musí odpovídat): program letů není „sonda nebo přístroj“
    const KIND_QUESTIONS = {
        vesmir: { 'souhvězdí': 'Které souhvězdí to je?', 'mlhovina': 'Která mlhovina to je?', 'galaxie': 'Která galaxie to je?', 'hvězdokupa': 'Která hvězdokupa to je?' },
        astronomie: {
            'jev': 'Který astronomický jev to je?', 'meteorický roj': 'Který meteorický roj to je?', 'druh tělesa': 'Jaký druh vesmírného tělesa to je?',
            'oblast vesmíru': 'Která oblast vesmíru to je?', 'útvar': 'Který útvar to je?', 'hvězdný obrazec': 'Který hvězdný obrazec to je?',
            'pojem': 'Který astronomický pojem to je?'
        },
        rakety: { 'raketa': 'Která raketa to je?', 'kosmická loď': 'Která kosmická loď to je?', 'raketoplán': 'Který raketoplán to je?' }
    };
    const MISSION_QUESTIONS = {
        'kosmická sonda': 'Co je to za sondu?', 'družice': 'Co je to za družici?', 'pilotovaný let': 'Co je to za let?',
        'kosmická stanice': 'Co je to za vesmírnou stanici?', 'kosmická loď': 'Co je to za kosmickou loď?', 'kosmický program': 'Co je to za vesmírný program?',
        'raketa': 'Co je to za raketu?', 'dalekohled': 'Co je to za dalekohled?', 'observatoř': 'Co je to za observatoř?',
        'urychlovač částic': 'Co je to za urychlovač?', 'přístroj': 'Co je to za přístroj?', 'vozítko': 'Co je to za vozítko?',
        'kosmický let': 'Co je to za let?', 'družicová síť': 'Co je to za družicový systém?', 'planetárium': 'Co je to za planetárium?'
    };
    return {
        id: 'fyzika',
        title: 'Fyzika',
        icon: 'atom',
        emoji: '🔭',
        color: 'violet',
        dataFile: 'data/fyzika.json',
        subtitleIcon: 'gauge',
        words: {
            question: 'Co je to?',
            one: 'pojem',
            next: 'Další otázka',
            atlas: 'Atlas fyziky',
            placeholder: 'Napiš odpověď…',
            tierKnown: 'Základní veličiny a jednotky, známé zákony, částice, tělesa a jevy na obloze, mise a rakety, vynálezy a vědci'
        },
        categories: CATEGORIES,
        offSubjectPhoto,

        particlesOverlap,
        // U vynálezu rozhoduje doba, ne země vynálezce (k Bluetooth ne kyvadlové hodiny jen proto, že jsou také z Nizozemska)
        culture: (item) => item.c === 'vynalezy' ? [] : undefined,
        // Nesprávné možnosti: veličiny se stejnou jednotkou nebo z téhož oboru (energie – práce – teplo), jednotky téže
        // veličiny (metr – stopa – palec), tělesa téhož druhu kolem téhož tělesa (měsíce Jupiteru), fyzici stejného pohlaví a doby
        questionTitle: (item) => (item.c === 'mise' && MISSION_QUESTIONS[item.ty]) || (KIND_QUESTIONS[item.c] && KIND_QUESTIONS[item.c][item.ty]) || null,
        similarity: (item, other, ctx) => {
            const f = item.f || {};
            const g = other.f || {};
            if (item.c === 'veliciny') return (f.unit && f.unit === g.unit ? 3 : 0) + (sameField(item, other, ctx) ? 2 : 0);
            if (item.c === 'jednotky') return (f.measures && f.measures === g.measures ? 4 : 0) + (f.system === g.system ? 1 : 0) + (sameField(item, other, ctx) ? 2 : 0);
            if (item.c === 'vesmir') return (f.kind === g.kind ? 3 : 0) + (f.parent && f.parent === g.parent ? 3 : 0) + (f.const && f.const === g.const ? 1 : 0);
            // Zákony, jevy a konstanty podle druhu; částice podle skupiny; sondy a přístroje podle druhu a doby
            if (item.c === 'pojmy') return item.ty === other.ty ? 3 : 0;
            // Třída, do které částice patří (Elektron – Lepton, Fermion; Neutron – Nukleon, Baryon), by byla druhá správná odpověď
            if (item.c === 'castice') return particlesOverlap(item, other) ? -Infinity : f.group && f.group === g.group ? 3 : 0;
            if (item.c === 'mise') return numberedSeries(item, other) ? -Infinity : (item.ty === other.ty ? 3 : 0) + eraNearness(f.year, g.year)
                - (item.cz === 1 && other.cz === 1 && item.ty !== other.ty ? 6 : 0);
            // Astronomické pojmy podle druhu (útvary na témže tělese); rakety a lodě podle druhu, země a doby – ne dvě verze téže řady
            // (Ariane 4 a Ariane 6, Sojuz raketa a loď), které by na fotce nešly rozlišit
            if (item.c === 'astronomie') return (item.ty === other.ty ? 3 : 0) + (f.on && f.on === g.on ? 1 : 0);
            if (item.c === 'rakety') return sameSeries(item, other) ? -Infinity
                : (item.ty === other.ty ? 3 : -3) + (f.land === g.land ? 1 : 0) + eraNearness(f.year, g.year);
            // Vynálezy z podobné doby (k telefonu fonograf a žárovka), stejné země vynálezce
            if (item.c === 'vynalezy') return eraNearness(f.year, g.year) + Math.max(0, 3 - Math.abs(f.year - g.year) / 30) + (f.land === g.land ? 1 : 0) - (f.by === g.by ? 2 : 0);
            // Osoby: pohlaví a doba, k tomu stejná země (k Sacharovovi sovětští vědci, ne Descartes) a Čech k Čechům
            return personSimilarity(item, other) + (item.ty === other.ty ? 2 : 0) + (Boolean(f.nobel) === Boolean(g.nobel) ? 1 : 0)
                - (item.c === 'astronomove' && /kosmonaut/.test(item.ty) !== /kosmonaut/.test(other.ty || '') ? 4 : 0)
                + (f.land && f.land === g.land ? 3 : 0) + ((item.cz === 1) === (other.cz === 1) ? 0 : -3);
        },

        specialQuestion: (item, ctx, rng) => {
            const f = item.f || {};
            if (item.c === 'rakety') {
                const roll = rng();
                if (roll < LAND_QUIZ_SHARE) return landQuestion(item, ctx, rng);
                if (roll < LAND_QUIZ_SHARE + FLIGHT_TIME_SHARE) return flightDecadeQuestion(item, rng);
                return null;
            }
            if (item.c === 'vynalezy') {
                const roll = rng();
                if (roll < INVENTOR_QUIZ_SHARE) return inventorQuestion(item, ctx, rng);
                if (roll < INVENTION_TIME_SHARE) return inventionTimeQuestion(item, rng);
                return null;
            }
            const same = ctx.items.filter(other => other.c === item.c && other.q !== item.q);
            // Nejpodobnější položky téže kategorie (z téhož oboru), jejich hodnota key jako nesprávné možnosti
            // Značky se porovnávají přesně (m a m² jsou různé), názvy bez diakritiky a velikosti písmen
            const rankedValues = (key, correct, extra = () => 0) => {
                // Synonyma (délka – vzdálenost) by byla dvě správné odpovědi, proto se porovnávají jako jedno
                const keyOf = key === 'usym' ? (value) => value : (value) => SYNONYMS[normalizeAnswer(value)] || normalizeAnswer(value);
                return takeDistinct(rankBySimilarity(same.filter(other => other.f[key]), other => (sameField(item, other, ctx) ? 2 : 0) + extra(other), rng),
                    3, new Set([keyOf(correct)]), other => other.f[key], keyOf).map(other => other.f[key]);
            };
            if (item.c === 'veliciny') {
                // Jen u jednotky SI – „Jaká je jednotka SI elektrické energie?“ by s kilowatthodinou neplatilo
                if (!(rng() < UNIT_QUIZ_SHARE) || !f.unit || !isSIUnit(f.unit, ctx)) return null;
                // Jednotky z téhož oboru a podobně složené (k newtonu joule, pascal, watt; ne bit za sekundu)
                const wrong = rankedValues('unit', f.unit, other => (/[/·⋅ ]/.test(other.f.usym || '') === /[/·⋅ ]/.test(f.usym || '') ? 1 : 0));
                if (wrong.length < 3) return null;
                const symbols = new Map(same.map(other => [other.f.unit, other.f.usym]));
                // Značky v závorce jen tehdy, když je mají všechny možnosti – jinak by se správná lišila na první pohled
                const symbolOf = (unit) => unit === f.unit ? f.usym : symbols.get(unit);
                const withSymbols = [f.unit, ...wrong].every(unit => symbolOf(unit));
                const label = (unit) => withSymbols ? `${unit} (${symbolOf(unit)})` : unit;
                return {
                    type: 'unit',
                    title: 'Jaká je jednotka SI této veličiny?',
                    showName: true,
                    choices: shuffle([f.unit, ...wrong], rng).map(unit => ({ id: `jednotka-${unit}`, label: label(unit), correct: unit === f.unit })),
                    accepted: [f.unit],
                    symbols: [f.usym].filter(Boolean),
                    caseSensitive: hasCaseTwin(f.usym, ctx),
                    placeholder: 'Napiš jednotku, třeba newton',
                    answerLabel: unitLabel(f)
                };
            }
            if (item.c === 'jednotky') {
                const roll = rng();
                // Značka, která nejde napsat na klávesnici telefonu (Ω, °, ℥), by při psaní byla neřešitelná
                if (roll < SYMBOL_QUIZ_SHARE && f.usym && TYPEABLE_SYMBOL.test(f.usym)) {
                    // Značky jednotek téže veličiny nebo oboru a stejné soustavy (k Pa: bar, atm, N…)
                    const wrong = rankedValues('usym', f.usym, other => (other.f.measures === f.measures ? 3 : 0) + (other.f.system === f.system ? 1 : 0));
                    if (wrong.length < 3) return null;
                    return {
                        type: 'usymbol',
                        title: 'Jakou značku má tato jednotka?',
                        showName: true,
                        choices: shuffle([f.usym, ...wrong], rng).map(symbol => ({ id: `znacka-${symbol}`, label: symbol, correct: symbol === f.usym })),
                        match: 'symbol',
                        accepted: [f.usym],
                        caseSensitive: hasCaseTwin(f.usym, ctx),
                        placeholder: 'Napiš značku, třeba Pa',
                        answerLabel: f.usym
                    };
                }
                if (roll < SYMBOL_QUIZ_SHARE + MEASURES_QUIZ_SHARE && f.measures) {
                    // Veličiny z téhož oboru (k tlaku síla, energie, výkon), ne „počet“ nebo „informace“
                    const wrong = rankedValues('measures', f.measures, other => (other.f.system === f.system ? 1 : 0));
                    if (wrong.length < 3) return null;
                    return {
                        type: 'measures',
                        title: 'Co měří tato jednotka?',
                        showName: true,
                        choices: shuffle([f.measures, ...wrong], rng).map(measures => ({ id: `velicina-${measures}`, label: measures, correct: measures === f.measures })),
                        accepted: [f.measures],
                        placeholder: 'Napiš veličinu, třeba tlak',
                        answerLabel: f.measures
                    };
                }
            }
            return null;
        },
        // Popis bez hledané jednotky, značky nebo veličiny (název položky u těchto otázek zůstane)
        censor: (type, text, item, ctx) => {
            const f = item.f || {};
            if (item.c === 'rakety') {
                if (type === 'land') return hideLand(stripBrackets(text).replace(/\s{2,}/g, ' '));
                if (type === 'decade') return hideYears(text);
                return null;
            }
            if (item.c === 'vynalezy') {
                if (type === 'inventor') return censorName(stripBrackets(text).replace(/\s{2,}/g, ' '), inventorAnswers(f.by, ctx).join(', '));
                if (type === 'century' || type === 'decade') return hideYears(text);
                return null;
            }
            const plain = stripBrackets(text).replace(/\s{2,}/g, ' ').replace(/\s+([,;.?!])/g, '$1');
            // Slova popisu odvozená od názvu jinak, než zakrytí tvarů pozná (jádra u Jaderné fúze, otáčení u Otáček za minutu)
            if (type === 'name' && EXTRA_MASK[item.q]) {
                const masked = core.maskLeaks(censorName(plain, [item.n, item.t].join(', ')), [item.n, item.t, ...EXTRA_MASK[item.q]]);
                return item.c === 'jednotky' ? hideSymbol(masked, f.usym) : masked;
            }
            // Pojem pojmenovaný po osobě: v popisu nesmí zůstat ani ona (Georg Ohm u Ohmova zákona)
            if (type === 'name' && item.c === 'pojmy' && f.named) {
                const names = [item.n, item.t, f.named];
                return core.maskLeaks(censorName(plain, names.join(', ')), names);
            }
            if (type === 'unit') return hideSymbol(censorName(plain, f.unit), f.usym);
            if (type === 'usymbol') return hideSymbol(plain, f.usym);
            if (type === 'measures') return censorName(plain, f.measures);
            // U otázky na jednotku nesmí zůstat ani její značka
            if (type === 'name' && item.c === 'jednotky') return hideSymbol(censorName(plain, [item.n, item.t].join(', ')), f.usym);
            return null;
        },

        hints: (item, ctx, type) => item.c === 'vynalezy' ? inventionHints(item, ctx, type) : item.c === 'rakety' && ['land', 'decade'].includes(type)
            ? rocketHints(item, ctx, type) : item.c === 'astronomie' && type === 'name'
                ? [{ kind: 'photo' }, { kind: 'facts', facts: factsOf(item, type, ctx) }, nameShapeHint(item)] : hintsFor(item, ctx, type),
        visual: (item, ctx, mode) => visualOf(item, mode),
        facts: (item, ctx, mode) => factsOf(item, mode, ctx),
        subtitle: (item) => {
            const f = item.f || {};
            if (item.c === 'veliciny') return [f.sym ? `značka ${f.sym}` : '', f.unit ? `jednotka ${f.usym || f.unit}` : ''].filter(Boolean).join(' · ');
            if (item.c === 'jednotky') return [f.usym, f.measures].filter(Boolean).join(' · ');
            if (item.c === 'vesmir') return [f.kind, f.parent ? `obíhá kolem: ${f.parent}` : f.const ? `souhvězdí ${f.const}` : ''].filter(Boolean).join(' · ');
            if (item.c === 'pojmy') return [item.ty, f.named ? `po: ${f.named}` : ''].filter(Boolean).join(' · ');
            if (item.c === 'castice') return f.group || 'částice';
            if (item.c === 'mise') return [item.ty, f.year !== undefined ? formatYear(f.year) : ''].filter(Boolean).join(' · ');
            if (item.c === 'vynalezy') return [f.by, f.year !== undefined ? formatYear(f.year) : ''].filter(Boolean).join(' · ');
            if (item.c === 'astronomie') return [item.ty, f.on ? `na tělese ${f.on}` : ''].filter(Boolean).join(' · ');
            if (item.c === 'rakety') return [item.ty, landLabel(f.land), f.year !== undefined ? formatYear(f.year) : ''].filter(Boolean).join(' · ');
            return [f.born !== undefined ? `${formatYear(f.born)}–${f.died !== undefined ? formatYear(f.died) : ''}` : '', f.land].filter(Boolean).join(' · ');
        },
        isCzech: (item) => item.cz === 1
    };
});
