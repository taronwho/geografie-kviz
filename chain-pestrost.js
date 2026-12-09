// Pestrost Řetězovky (od chain.js VARIETY_FROM): nové druhy uzlů a vazby a pravidla hledání, která řetěz dne víc promíchají.
// Uzly: filozofové (Literatura), bitvy a války (Historie), Nobelovy ceny. Vazby: spisovatel a skladatel ↔ umělecký směr či období a architekt ↔ sloh
// (nesprávná možnost je jen směr, který se životem osobnosti vůbec nepotká), Nobelova cena ↔ laureát (s rokem), Oscar za hlavní či vedlejší
// roli a za režii ↔ film, film či hudební dílo ↔ literární předloha, bitva ↔ dnešní stát a kdo se bitvy či války účastnil (nesprávné možnosti
// jen z jiné doby). Údaje z Wikidat jsou v data/retezovka.json v části variety (scripts/build-retezovka.mjs), ostatní z dat témat.
// Pravidla hledání (search v chain.js, jen řetěz od VARIETY_FROM a cvičný): nejvýš dvě životopisné vazby (rodiště, místo úmrtí, země původu),
// malé skupiny uzlů (směry, slohy, muzea, kluby, ceny) se po dnech střídají a otázka se nesmí ptát na to, co plyne z příbuzenské vazby
// v řetězu (nástupce, manžel, rodič, učitel: Roosevelt → Truman a pak „Ze které země pochází Truman?“).
// Graf starších dnů tyto uzly ani vazby nemá (chain.js buildGraph s options.variety === false), ať se jejich řetěz nezmění.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory();
    if (isNode) module.exports = api;
    else root.MudrlantChainPestrost = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Nové druhy uzlů: popisek, obor, známost, kolikrát v řetězu, ikona, ženský tvar a 2. pád množného čísla
    const KINDS = {
        philosopher: { label: 'filozof', domain: 'literatura', fame: 0.6, icon: 'graduation-cap', female: 'filozofka', many: 'filozofů' },
        battle: { label: 'bitva či válka', domain: 'historie', fame: 0.55, max: 1, icon: 'swords' },
        prize: { label: 'Nobelova cena', domain: 'veda', fame: 1, max: 1, icon: 'award' }
    };
    const PHILOSOPHERS = { topic: 'literatura', c: 'filozofove', kind: 'philosopher', many: 'filozofů', variety: true };
    // Nobelovy ceny (klíč z build-retezovka.mjs): název, 4. pád a obor uzlu
    const PRIZES = {
        fyzika: { q: 'Q38104', name: 'Nobelova cena za fyziku', acc: 'Nobelovu cenu za fyziku', domain: 'veda' },
        chemie: { q: 'Q44585', name: 'Nobelova cena za chemii', acc: 'Nobelovu cenu za chemii', domain: 'veda' },
        literatura: { q: 'Q37922', name: 'Nobelova cena za literaturu', acc: 'Nobelovu cenu za literaturu', domain: 'literatura' },
        medicina: { q: 'Q80061', name: 'Nobelova cena za fyziologii a lékařství', acc: 'Nobelovu cenu za fyziologii a lékařství', domain: 'veda' }
    };
    // Osobnosti, u kterých data Nobelových cen jistě znají (build-retezovka.mjs je bere ze stejných kategorií); vynálezci a kuchaři ne
    const PRIZE_KINDS = ['composer', 'musician', 'writer', 'artist', 'architect', 'director', 'actor', 'athlete', 'ruler', 'statesman', 'figure', 'physicist', 'astronomer', 'chemist', 'philosopher'];
    // Oscar: kategorie → „za hlavní roli“ (otázka) a „za hlavní roli ve filmu“ (vysvětlení)
    const OSCAR = {
        herec: ['za hlavní roli', 'za hlavní roli ve filmu'], herecka: ['za hlavní roli', 'za hlavní roli ve filmu'],
        'vedlejsi-herec': ['za vedlejší roli', 'za vedlejší roli ve filmu'], 'vedlejsi-herecka': ['za vedlejší roli', 'za vedlejší roli ve filmu'], rezie: ['za režii', 'za režii filmu']
    };
    // Hudební dílo jako předloha: 2. pád druhu („předlohou opery …“)
    const MUSIC_GEN = { opera: 'opery', 'muzikál': 'muzikálu', opereta: 'operety', balet: 'baletu', skladba: 'skladby', symfonie: 'symfonie', 'píseň': 'písně', album: 'alba', oratorium: 'oratoria', koncert: 'koncertu' };
    // Směry, které jsou i obdobím hudby (nesprávné možnosti u skladatelů), a jejich 2. pád („do období baroka“)
    const MUSIC_PERIODS = { gotika: 'gotiky', renesance: 'renesance', baroko: 'baroka', romantismus: 'romantismu', impresionismus: 'impresionismu', expresionismus: 'expresionismu' };
    // Předlohy z Wikidat, které nejsou jednoznačné (Orfeus a Eurydika: příběh vypráví Vergilius i Ovidiovy Proměny; Così fan tutte a Já, robot
    // podle uvedené předlohy nevznikly)
    const SKIP_SOURCES = new Set(['Orfeus a Eurydika', 'Così fan tutte', 'Já, robot']);

    // Bitvy a války: hlavní slovo názvu → 2. pád a rod (sloveso „odehrál/a/o/y“); přídavná jména před ním se skloňují, zbytek názvu zůstane
    const HEADS = {
        bitva: ['bitvy', 'f'], 'válka': ['války', 'f'], 'války': ['válek', 'p'], revoluce: ['revoluce', 'f'], fronta: ['fronty', 'f'], 'výprava': ['výpravy', 'f'],
        invaze: ['invaze', 'f'], operace: ['operace', 'f'], krize: ['krize', 'f'], 'obléhání': ['obléhání', 'n'], 'povstání': ['povstání', 'n'], 'tažení': ['tažení', 'n'],
        'vylodění': ['vylodění', 'n'], 'dobytí': ['dobytí', 'n'], 'bombardování': ['bombardování', 'n'], 'útok': ['útoku', 'm'], 'pád': ['pádu', 'm'], konflikt: ['konfliktu', 'm'],
        'nálet': ['náletu', 'm'], incident: ['incidentu', 'm']
    };
    // Názvy, které česky píšeme s malým písmenem (bitva u Slavkova, korejská válka); revoluce, povstání a krize bývají vlastní jména (Sametová revoluce)
    const COMMON_HEADS = new Set(['bitva', 'válka', 'války', 'fronta', 'výprava', 'invaze', 'operace', 'obléhání', 'tažení', 'vylodění', 'dobytí', 'bombardování', 'útok', 'pád', 'nálet', 'incident', 'konflikt']);
    const ORDINALS = /^(první|druhá|druhé|třetí|čtvrtá|pátá|šestá|sedmá|osmá|devátá)$/i;
    const VERB = { f: 'odehrála', n: 'odehrálo', m: 'odehrál', p: 'odehrály' };
    const adjective = (word, gender) => {
        if (gender === 'f') return /á$/.test(word) ? `${word.slice(0, -1)}é` : /í$/.test(word) ? word : /ova$/.test(word) ? `${word.slice(0, -1)}y` : null;
        if (gender === 'p') return /é$/.test(word) ? `${word.slice(0, -1)}ých` : /í$/.test(word) ? `${word}ch` : null;
        if (gender === 'n') return /é$/.test(word) ? `${word.slice(0, -1)}ého` : /í$/.test(word) ? `${word}ho` : /ovo$/.test(word) ? `${word.slice(0, -1)}a` : null;
        return /ý$/.test(word) ? `${word.slice(0, -1)}ého` : /í$/.test(word) ? `${word}ho` : /ův$/.test(word) ? `${word.slice(0, -2)}ova` : null;
    };
    // Název bitvy či války → { nom (1. pád do věty), gen (2. pád), gender }; null = název neumíme skloňovat (taková bitva vazby nemá)
    const battleForms = (name) => {
        const words = String(name || '').split(' ');
        const at = words.findIndex(word => Object.hasOwn(HEADS, word.toLocaleLowerCase('cs')));
        if (at < 0 || /[()]/.test(name)) return null;
        const head = words[at].toLocaleLowerCase('cs');
        const [genHead, gender] = HEADS[head];
        const before = words.slice(0, at).map(word => adjective(word, gender));
        if (before.some(word => !word)) return null;
        const lower = COMMON_HEADS.has(head) && !/(ovo|ova|ův)$/.test(words[0]);
        const first = (list) => (lower || ORDINALS.test(list[0]) ? [list[0].toLocaleLowerCase('cs'), ...list.slice(1)] : list);
        return { nom: first(words).join(' '), gen: first([...before, genHead, ...words.slice(at + 1)]).join(' '), gender };
    };
    // Jména dvou věcí tak podobná, že by jedna prozradila druhou (Dracula – Drákula)
    const distance = (a, b) => {
        if (Math.abs(a.length - b.length) > 2) return 3;
        let row = Array.from({ length: b.length + 1 }, (_, i) => i);
        for (let i = 1; i <= a.length; i++) {
            const next = [i];
            for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            row = next;
        }
        return row[b.length];
    };

    // Životopisné vazby (rodiště, místo úmrtí, země původu): v řetězu nejvýš dvě
    const BIO_RELS = new Set(['personBorn', 'cityBorn', 'personDied', 'cityDied', 'personCountry', 'countryPerson']);
    const BIO_MAX = 2;
    // Vazby mezi osobnostmi, které obvykle sdílejí zemi (nástupce, manžel, rodič, učitel, člen kapely), a otázky na zemi či říši:
    // když je osobnost v řetězu napojená na jinou osobnost ze stejné země, otázka na její zemi je zadarmo
    const KIN_RELS = new Set(['successor', 'predecessor', 'spouse', 'parentOf', 'childOf', 'teacherOf', 'studentOf', 'memberBand', 'bandMember']);
    const ORIGIN_RELS = new Set(['personCountry', 'rulerRealm', 'personBorn', 'personDied']);
    const sharesOrigin = (person, place, linkOf) => Boolean(person && place) && (person.country === place.id || person.realm === place.id
        || (person.nations || []).includes(place.name) || linkOf(person, 'born').has(place.id) || linkOf(person, 'died').has(place.id));
    // Malé skupiny uzlů a mosty, které by se jinak vracely den co den (Romantismus, Louvre, Nobelova cena, firmy a jejich zakladatelé jako
    // OpenAI a Elon Musk, díla s tím, kdo je na nich, jako Smrt Sokratova, manželské dvojice jako Kurt Cobain a Courtney Love):
    // k dispozici jeden den z ROTATE_PERIOD
    const ROTATE_KINDS = new Set(['movement', 'style', 'club', 'games', 'stadium', 'prize', 'realm', 'company', 'inventor', 'product']);
    const ROTATE_PERIOD = 5;
    const rotates = (node) => ROTATE_KINDS.has(node.kind) || node.museum === true || Boolean(node.depicts && node.depicts.length)
        || Boolean(node.link && node.link.spouse && node.link.spouse.size);
    // Nezeměpisné rozcestníky (aspoň 10 vazeb) v řetězu dne jen jeden den z HUB_PERIOD (dřív menší jeden den ze čtyř)
    const HUB_PERIOD = 8;

    const create = (ctx) => {
        const { she, low, cap, norm, reveals, samePrefix, kindOf, linkOf, yearNote, inCountry, personRole, MANY, STYLE_IN, nearDuplicate } = ctx;
        // Překryv života osobnosti (od 15 let do smrti, u žijících nanejvýš 85 let) s obdobím; bez údajů se bere jako překryv (taková možnost
        // nesmí být nesprávná)
        const lifeOverlaps = (person, from, to) => {
            if (!person.born || !from) return true;
            const start = person.born + 15;
            const end = person.died || person.born + 85;
            return start <= (to || 2026) && from <= end;
        };
        // (válka, revoluce či operace bez roku konce může trvat dál – Konflikt v Kašmíru od 1947 –, bere se proto jako otevřená; jen bitva
        // a obléhání bez konce trvaly jeden rok)
        const eraOverlaps = (person, event) => {
            if (!person.born || !event.year) return true;
            return person.born <= (event.end || (event.fight ? event.year : 9999)) && event.year <= (person.died || person.born + 90);
        };
        const ids = (node, key) => (node && node[key]) || [];
        const battleYear = (b) => (b.year <= 0 ? '' : b.year < 1000 ? ` (roku ${b.year})` : b.end && b.end !== b.year ? ` (${b.year}–${b.end})` : yearNote(b.year));
        const periodOf = (node) => MUSIC_PERIODS[norm(node.name)];
        const composerGen = (node) => `${node.sex === 'f' ? 'skladatelky' : 'skladatele'} ${node.name}`;
        const prizeYear = (person, prize) => { const year = (person.prizeYears || {})[prize.id]; return year ? ` roku ${year}` : ''; };
        const workGen = (work) => (work.kind === 'film' ? 'filmu' : MUSIC_GEN[work.typeWord] || 'hudebního díla');
        const authorNote = (graph, book) => { const author = book.author && graph.nodes.get(book.author); return author ? ` (${author.name})` : ''; };

        const relations = [
            // Spisovatel a umělecký směr (Wikidata P135 v datech Literatury): nesprávná možnost je jen směr, který se životem nepotká
            { id: 'writerMovement', since: true, from: ['writer'], to: ['movement'], ask: (a) => [`Ke kterému uměleckému směru patřil${she(a)} ${personRole(a)} ${a.name}?`, `Ke kterému směru se řadí tvorba ${a.sex === 'f' ? 'autorky' : 'autora'} ${a.name}?`],
                explain: (a, b) => `${a.name} patřil${she(a)} ke směru ${low(b.name)}.`, pool: (b, graph) => kindOf(graph, 'movement').filter(x => x.year),
                fits: (a, x) => ids(a, 'movementIds').includes(x.id) || lifeOverlaps(a, x.year, x.end) },
            { id: 'movementWriter', since: true, from: ['movement'], to: ['writer'], ask: (a) => [`Kdo z těchto spisovatelů patřil ke směru ${low(a.name)}?`, `Kdo z těchto autorů je představitelem směru ${low(a.name)}?`],
                explain: (a, b) => `${b.name} patřil${she(b)} ke směru ${low(a.name)}.`, pool: (b, graph) => kindOf(graph, 'writer').filter(x => x.born),
                fits: (a, x) => ids(x, 'movementIds').includes(a.id) || lifeOverlaps(x, a.year, a.end) },
            // Skladatel a období (renesance, baroko, romantismus)
            { id: 'composerPeriod', since: true, from: ['composer'], to: ['movement'], ask: (a) => [`Do kterého uměleckého období patří tvorba ${composerGen(a)}?`],
                explain: (a, b) => `Tvorba ${composerGen(a)} patří do období ${periodOf(b)}.`,
                pool: (b, graph) => kindOf(graph, 'movement').filter(x => x.year && periodOf(x)),
                fits: (a, x) => ids(a, 'periodIds').includes(x.id) || lifeOverlaps(a, x.year, x.end) },
            { id: 'periodComposer', since: true, from: ['movement'], to: ['composer'], ask: (a) => [`Kdo z těchto skladatelů patří do období ${periodOf(a)}?`, `Tvorba kterého z těchto skladatelů patří do období ${periodOf(a)}?`],
                explain: (a, b) => `Tvorba ${composerGen(b)} patří do období ${periodOf(a)}.`, pool: (b, graph) => kindOf(graph, 'composer').filter(x => x.born),
                fits: (a, x) => ids(x, 'periodIds').includes(a.id) || lifeOverlaps(x, a.year, a.end) },
            // Architekt a sloh (data Architektury f.st)
            { id: 'architectStyle', since: true, from: ['architect'], to: ['style'], ask: (a) => [`Ve kterém slohu tvořil${she(a)} ${personRole(a)} ${a.name}?`],
                explain: (a, b) => `${a.name} tvořil${she(a)} ${STYLE_IN[b.key]}.`, pool: (b, graph) => kindOf(graph, 'style').filter(x => x.year && STYLE_IN[x.key]),
                fits: (a, x) => ids(a, 'styleIds').includes(x.id) || lifeOverlaps(a, x.year, x.end) },
            { id: 'styleArchitect', since: true, from: ['style'], to: ['architect'], ask: (a) => [`Kdo z těchto architektů tvořil ${STYLE_IN[a.key]}?`],
                explain: (a, b) => `${b.name} tvořil${she(b)} ${STYLE_IN[a.key]}.`, pool: (b, graph) => kindOf(graph, 'architect').filter(x => x.born),
                fits: (a, x) => ids(x, 'styleIds').includes(a.id) || lifeOverlaps(x, a.year, a.end) },
            // Nobelovy ceny (Wikidata P166 s rokem): kdo z osobností cenu získal (cena je začátkem řetězu; otázka „jakou cenu“ by měla možnosti
            // podobné jménem, Nobelova cena za fyziku – za chemii)
            { id: 'prizePerson', since: true, from: ['prize'], to: PRIZE_KINDS, ask: (a, b) => [`Kdo z těchto ${MANY[b.kind]} získal ${a.acc}?`],
                explain: (a, b) => `${b.name} získal${she(b)} ${a.acc}${prizeYear(b, a)}.`, pool: (b, graph) => kindOf(graph, b.kind), fits: (a, x) => ids(x, 'prizeIds').includes(a.id) },
            // Oscar za hlavní či vedlejší roli a za režii (Wikidata P166 s filmem P1686; kdo má některý z nich bez filmu, není ani nesprávnou možností)
            { id: 'personOscar', since: true, from: ['actor', 'director'], to: ['film'], ask: (a, b) => [`Za který film dostal${she(a)} ${a.name} Oscara ${OSCAR[a.oscars[b.id]][0]}?`],
                explain: (a, b) => `${a.name} dostal${she(a)} Oscara ${OSCAR[a.oscars[b.id]][1]} ${b.name}${yearNote(b.year)}.`, pool: (b, graph) => kindOf(graph, 'film').filter(x => !x.animated),
                fits: (a, x) => Object.hasOwn(a.oscars || {}, x.id) },
            { id: 'filmOscar', since: true, from: ['film'], to: ['actor', 'director'], photo: false, ask: (a, b) => [`Kdo dostal Oscara ${OSCAR[b.oscars[a.id]][1]} ${a.name}?`],
                explain: (a, b) => `${b.name} dostal${she(b)} Oscara ${OSCAR[b.oscars[a.id]][1]} ${a.name}${yearNote(a.year)}.`,
                pool: (b, graph) => kindOf(graph, b.kind).filter(x => !x.oscarUnknown && (b.kind !== 'actor' || (x.sex === 'f') === (b.sex === 'f'))), key: (b) => b.sex,
                fits: (a, x) => Object.hasOwn(x.oscars || {}, a.id) || x.oscarUnknown === true },
            // Film či hudební dílo podle literární předlohy (Wikidata P144; název díla nesmí předlohu prozradit)
            { id: 'workSource', since: true, from: ['film', 'music'], to: ['book'], ask: (a) => [`Které literární dílo je předlohou ${workGen(a)} ${a.name}?`, ...(a.kind === 'film' ? [`Podle kterého literárního díla vznikl film ${a.name}?`] : [])],
                explain: (a, b, graph) => `Předlohou ${workGen(a)} ${a.name} je dílo ${b.name}${authorNote(graph, b)}.`, pool: (b, graph) => kindOf(graph, 'book'),
                // (jiné dílo autora předlohy ne: Troja vychází z Iliady, ale i Odysseia vypráví o Tróji)
                fits: (a, x, graph) => ids(a, 'sourceIds').includes(x.id) || Boolean(x.author && ids(a, 'sourceIds').some(id => (graph.nodes.get(id) || {}).author === x.author)) },
            { id: 'sourceWork', since: true, from: ['book'], to: ['film', 'music'], photo: false,
                ask: (a, b) => [b.kind === 'film' ? `Který z těchto filmů vznikl podle díla ${a.name}?` : `Které z těchto hudebních děl vzniklo podle díla ${a.name}?`],
                explain: (a, b, graph) => `Předlohou ${workGen(b)} ${b.name} je dílo ${a.name}${authorNote(graph, a)}.`, pool: (b, graph) => kindOf(graph, b.kind).filter(x => ids(x, 'sourceIds').length),
                fits: (a, x) => ids(x, 'sourceIds').includes(a.id) },
            // Bitva a dnešní stát (Wikidata P17, jen jediný stát a název ho nesmí prozradit)
            { id: 'battleCountry', since: true, from: ['battle'], to: ['country'], ask: (a) => [`Na území kterého dnešního státu se ${VERB[a.gender]} ${a.nom}?`],
                explain: (a, b) => `${cap(a.nom)} se ${VERB[a.gender]} ${inCountry(b.name)}${battleYear(a)}.`, pool: (b, graph) => kindOf(graph, 'country'), fits: (a, x) => x.id === a.country },
            { id: 'countryBattle', since: true, from: ['country'], to: ['battle'], ask: (a) => [`Která z těchto válečných událostí se odehrála ${inCountry(a.name)}?`],
                explain: (a, b) => `${cap(b.nom)} se ${VERB[b.gender]} ${inCountry(a.name)}${battleYear(b)}.`, pool: (b, graph) => kindOf(graph, 'battle').filter(x => x.country && x.fight),
                fits: (a, x) => x.country === a.id || !x.country },
            // Kdo se bitvy či války účastnil (Wikidata P1344, P607, P710): nesprávná možnost jen z jiné doby
            { id: 'personBattle', since: true, from: PRIZE_KINDS, to: ['battle'], ask: (a) => [`Které z těchto událostí se účastnil${she(a)} ${a.name}?`],
                explain: (a, b) => `${a.name} se účastnil${she(a)} ${b.gen}${battleYear(b)}.`, pool: (b, graph) => kindOf(graph, 'battle').filter(x => x.year),
                fits: (a, x) => ids(a, 'battleIds').includes(x.id) || eraOverlaps(a, x) },
            { id: 'battlePerson', since: true, from: ['battle'], to: PRIZE_KINDS, ask: (a, b) => [`Kdo z těchto ${MANY[b.kind]} se účastnil ${a.gen}?`],
                explain: (a, b) => `${b.name} se účastnil${she(b)} ${a.gen}${battleYear(a)}.`, pool: (b, graph) => kindOf(graph, b.kind).filter(x => x.born),
                fits: (a, x) => ids(x, 'battleIds').includes(a.id) || eraOverlaps(x, a) }
        ];
        // Vazby ze stejné skupiny jen jednou v řetězu (chain.js REL_GROUP)
        const REL_GROUP = { writerMovement: 'school', movementWriter: 'school', composerPeriod: 'school', periodComposer: 'school', architectStyle: 'school', styleArchitect: 'school',
            prizePerson: 'prize', personOscar: 'oscar', filmOscar: 'oscar', workSource: 'source', sourceWork: 'source',
            battleCountry: 'where', countryBattle: 'where', personBattle: 'battle', battlePerson: 'battle' };

        // Uzly bitev a cen (volá buildGraph před hranami)
        const nodes = (g) => {
            const variety = g.variety || {};
            const countryOf = new Map((variety.battleCountry || []).map(([b, c]) => [b, c]));
            for (const item of g.known('historie', 'bitva')) {
                const forms = battleForms(item.n);
                if (!forms) continue;
                const f = item.f || {};
                const country = g.countryByQ.get(countryOf.get(item.q));
                // Jen bitvy a obléhání (válka nebo revoluce se odehrála ve víc státech); název ani město v něm nesmí stát prozradit
                const fight = /^(bitva|námořní bitva|obléhání|útok)$/.test(item.ty || '') || /^(bitva|obléhání|vylodění|dobytí)$/.test(forms.nom.split(' ')[0]);
                // (název, který zmiňuje jiný stát – Bitva o Francii s údajem Belgie –, je sporný)
                const clear = country && fight && !g.hintsCountry(item.n, country) && !g.countries.some(other => g.revealsCountry(item.n, other.name));
                g.add({ id: `battle:${item.q}`, kind: 'battle', name: item.n, topic: 'historie', q: item.q, fame: g.fame('historie', item), year: f.year || f.y || 0, end: f.end || 0,
                    typeWord: item.ty || '', group: fight ? 'fight' : 'war', fight, nom: forms.nom, gen: forms.gen, gender: forms.gender, country: clear ? country.id : null, continent: clear ? country.continent : '' });
            }
            for (const [key, prize] of Object.entries(PRIZES)) g.add({ id: `prize:${prize.q}`, kind: 'prize', name: prize.name, topic: prize.domain === 'veda' ? 'fyzika' : 'literatura', q: prize.q, fame: 0, acc: prize.acc, field: key, domain: prize.domain });
            // Konec směru a slohu (pro nesprávné možnosti z jiné doby)
            const ends = new Map([...g.itemsOf('umeni'), ...g.itemsOf('architektura')].filter(item => item && item.f && item.f.to).map(item => [item.q, item.f.to]));
            for (const kind of ['movement', 'style']) for (const node of g.byKind.get(kind) || []) node.end = ends.get(node.q) || 0;
        };
        // Vazby z Wikidat mezi osobnostmi (filozofové: rodiště, místo úmrtí, učitelé); volá buildGraph spolu s ostatními vazbami osobností
        const links = (g) => {
            const variety = g.variety || {};
            for (const [p, c] of variety.born || []) { const person = g.personOf(p); const city = g.nodes.get(`city:${c}`); if (person && city) { g.linkSet(person, 'born', city.id); if (!person.city) person.city = city.id; } }
            for (const [p, c] of variety.died || []) { const person = g.personOf(p); const city = g.nodes.get(`city:${c}`); if (person && city) g.linkSet(person, 'died', city.id); }
            for (const [a, b] of variety.teacher || []) { const x = g.personOf(a); const y = g.personOf(b); if (x && y) { g.linkSet(x, 'student', y.id); g.linkSet(y, 'teacher', x.id); } }
        };
        // Hrany nových vazeb (volá buildGraph po ostatních hranách)
        const edges = (g) => {
            const variety = g.variety || {};
            const { byKind, nodes, pair, link, personOf } = g;
            const movementNamed = g.nameIndex(['movement']);
            const itemOf = new Map();
            for (const topic of ['literatura', 'hudba', 'architektura']) for (const item of g.itemsOf(topic)) if (item && item.k === 1 && !itemOf.has(`${topic}:${item.q}`)) itemOf.set(`${topic}:${item.q}`, item);
            const fieldOf = (node, topic, key) => String(((itemOf.get(`${topic}:${node.q}`) || {}).f || {})[key] || '');
            for (const writer of byKind.get('writer') || []) {
                const movement = movementNamed(fieldOf(writer, 'literatura', 'mov'));
                if (movement && movement.year && !reveals(writer.name, movement.name)) { writer.movementIds = [movement.id]; pair('writerMovement', 'movementWriter', writer, movement); }
            }
            for (const composer of byKind.get('composer') || []) {
                const period = movementNamed(fieldOf(composer, 'hudba', 'per'));
                if (period && period.year) { composer.periodIds = [period.id]; pair('composerPeriod', 'periodComposer', composer, period); }
            }
            const styleOf = new Map((byKind.get('style') || []).map(style => [style.key, style]));
            for (const architect of byKind.get('architect') || []) {
                const style = styleOf.get(fieldOf(architect, 'architektura', 'st'));
                if (style && style.year) { architect.styleIds = [style.id]; pair('architectStyle', 'styleArchitect', architect, style); }
            }
            // Nobelovy ceny
            for (const [p, field, year] of variety.nobel || []) {
                const person = personOf(p);
                const prize = PRIZES[field] && nodes.get(`prize:${PRIZES[field].q}`);
                if (!person || !prize || !PRIZE_KINDS.includes(person.kind)) continue;
                // (osobnost ve dvou tématech – Svante Arrhenius fyzik i chemik – má cenu u obou uzlů, jinak by byla nesprávnou možností)
                for (const kind of PRIZE_KINDS) {
                    const same = nodes.get(`${kind}:${p}`);
                    if (!same) continue;
                    same.prizeIds = [...ids(same, 'prizeIds'), prize.id];
                    same.prizeYears = { ...(same.prizeYears || {}), [prize.id]: year || 0 };
                }
                link('prizePerson', prize, person);
            }
            // Oscary (oscarUnknown: osobnost s Oscarem bez filmu v datech není ani nesprávnou možností)
            for (const q of variety.oscarUnknown || []) for (const kind of ['actor', 'director']) { const person = nodes.get(`${kind}:${q}`); if (person) person.oscarUnknown = true; }
            for (const [p, f, category] of variety.oscar || []) {
                const film = nodes.get(`film:${f}`);
                for (const kind of category === 'rezie' ? ['director'] : ['actor']) {
                    const person = nodes.get(`${kind}:${p}`);
                    if (!person || !film || person.oscarUnknown || !OSCAR[category] || reveals(film.name, person.name)) continue;
                    person.oscars = { ...(person.oscars || {}), [film.id]: category };
                    pair('personOscar', 'filmOscar', person, film);
                }
            }
            // Předlohy filmů a hudebních děl
            for (const [w, b] of variety.basedOn || []) {
                const book = nodes.get(`book:${b}`);
                const work = nodes.get(`film:${w}`) || nodes.get(`music:${w}`);
                if (!book || !work || SKIP_SOURCES.has(work.name)) continue;
                work.sourceIds = [...ids(work, 'sourceIds'), book.id];
                const x = norm(work.name);
                const y = norm(book.name);
                if (reveals(work.name, book.name) || reveals(book.name, work.name) || samePrefix(work.name, book.name) || nearDuplicate(work, book, false) || distance(x, y) <= 2) continue;
                pair('workSource', 'sourceWork', work, book);
            }
            // Bitvy: dnešní stát a účastníci
            for (const battle of byKind.get('battle') || []) if (battle.country) pair('battleCountry', 'countryBattle', battle, nodes.get(battle.country));
            for (const [p, b] of variety.participant || []) {
                const person = personOf(p);
                const battle = nodes.get(`battle:${b}`);
                if (!person || !battle || !PRIZE_KINDS.includes(person.kind) || !battle.year || reveals(battle.name, person.name)) continue;
                person.battleIds = [...ids(person, 'battleIds'), battle.id];
                // Účast musí sedět i s daty narození a úmrtí (údaj z Wikidat bez nich nejde ověřit)
                if (!person.born || !eraOverlaps(person, battle)) continue;
                pair('personBattle', 'battlePerson', person, battle);
            }
        };
        return { relations, REL_GROUP, nodes, links, edges, lifeOverlaps, eraOverlaps };
    };

    return { KINDS, PHILOSOPHERS, PRIZES, PRIZE_KINDS, OSCAR, BIO_RELS, BIO_MAX, KIN_RELS, ORIGIN_RELS, ROTATE_KINDS, ROTATE_PERIOD, rotates, HUB_PERIOD, sharesOrigin, battleForms, create };
});
