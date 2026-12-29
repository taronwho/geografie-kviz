// Seřaď to: klidná minihra bez časovače. Hráč seřadí 5–7 karet podle jedné vlastnosti z dat témat (výška hory, rok narození, rozloha státu,
// délka řeky, rok premiéry, protonové číslo…). Karty jde přetáhnout, posunout šipkami (i klávesami nahoru a dolů) nebo prohodit dvěma klepnutími.
// Tlačítko Zkontrolovat: karty na správném místě zezelenají a zamknou se, ostatní se jen jemně zhoupnou a dál se přesouvají mezi volnými místy
// (zamčené karty stojí). Žádný trest, počítají se jen pokusy. Na konci karty ukážou skutečné hodnoty a postupně „zapadnou“.
// Vlastnosti a hodnoty jsou ty spolehlivé z numeric-questions.js (SPECS: stejné jako u otázek Seřaď uvnitř kvízu), obtížnost = počet karet
// a jak blízko jsou hodnoty u sebe. Řazení dne: každý den jedna sada stejná pro všechny (semínko = pražský den, pevný seznam vlastností),
// od 27. 12. 2026 jen z ručně vybraných známých věcí (serad-zname.js, 51 druhů dokola). Vzhled: Mudrlantova knihovna, karty jsou ležící
// knihy ve skříni (třídy raz-* v src/input.css, icons/razeni, docs/sovicka/123-serad-to-knihovna.md).
// Čistá logika bez DOMu (výběr karet, přesuny, kontrola, XP s denním stropem, uložený stav) a vykreslení s ovládáním (createController);
// app.js jen napojí data témat (loadTopic), XP (awardModeXp) a klepnutí. Stav je jen v zařízení (mudrlant.sorting).
// Testy: tests/sorting.test.js (logika na skutečných datech), tests/e2e-sorting.test.js (v prohlížeči, 360×640 i 390×780).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./numeric-questions.js') : root.MudrlantNumeric,
        isNode ? require('./serad-zname.js') : root.MudrlantSeradZname);
    if (isNode) module.exports = api;
    else root.MudrlantSorting = api;
})(typeof self !== 'undefined' ? self : this, (core, Numeric, Zname) => {
    'use strict';
    const { escapeHtml, shuffle, normalizeAnswer, createSeededRandom } = core;

    const KEY = 'mudrlant.sorting';
    // Obrázek režimu (dlaždice Seřaď to, Řazení dne, štítek v hlavičce): icons/topics/serad-to.webp (docs/OBRAZKY.md č. 1305)
    const ART = 'serad-to';
    // Scéna v kartě Řazení dne: Mudrlant knihovník se stohem knih, vpravo tmavá knihovna pod text (docs/obrazky/118-razeni-knihovna.md). Chybová obrazovka (karty se nepřipravily, radí zkontrolovat připojení): sova s vytaženým
    // kabelem (č. 2516, přebarví se podle obleku, look-robes.js)
    const ICONS = 'icons/razeni/';
    const BOOKS = 7; // barev knih (kniha-0 až kniha-6, třídy raz-kniha-N)
    const ERROR_ART = 'sova-bez-signalu';
    const HISTORY_DAYS = 60;
    // Obtížnost: počet karet, jen známé položky a jak daleko od sebe hodnoty jsou (spread násobí odstup z numeric-questions.js SPECS.gap;
    // close = karty kolem jedné hodnoty, ne z celé škály)
    const LEVELS = {
        easy: { id: 'easy', title: 'Lehká', cards: 5, known: true, spread: 2, close: false, note: '5 karet, hodnoty daleko od sebe' },
        medium: { id: 'medium', title: 'Střední', cards: 6, known: true, spread: 1.35, close: false, note: '6 karet' },
        hard: { id: 'hard', title: 'Těžká', cards: 7, known: false, spread: 1, close: true, note: '7 karet, hodnoty blízko u sebe' },
        // Řazení dne od 27. 12. 2026: jen ručně vybrané opravdu známé věci (serad-zname.js), méně známá položka se nevezme nikdy
        zname: { id: 'zname', title: 'Známé', cards: 6, known: true, spread: 1.5, close: false, picked: true, note: '6 karet, jen známé věci' }
    };
    const LEVEL_IDS = ['easy', 'medium', 'hard'];
    // XP: volná hra 2 XP za kartu a 4 XP navíc za seřazení napoprvé, nejvýš 60 XP denně; Řazení dne 20 XP a 10 XP navíc napoprvé (jednou denně,
    // mimo strop). Záměrně málo: kolo trvá chvilku a hraje se pro radost
    const XP_PER_CARD = 2;
    const FIRST_TRY_XP = 4;
    const DAILY_XP_CAP = 60;
    const DAILY_XP = 20;
    const DAILY_FIRST_XP = 10;
    const DAILY_LEVEL = 'medium';
    // Řazení dne: pevný seznam vlastností s dostatkem známých položek, den po dni dokola (den d hraje DAILY_SPECS[d mod 21]); sousední
    // vlastnosti jsou z různých témat (i poslední a první), takže dva dny po sobě nejsou ze stejného tématu. Seznam neměnit: změnil by už
    // hrané dny (rozšíření jen s dnem, od kterého platí nový seznam)
    const DAILY_SPECS = [
        'zemepis-hora-vyska', 'historie-panovnik-narozeni', 'zemepis-reka-delka', 'chemie-prvky-z', 'film-filmy-year', 'zemepis-stat-obyvatele',
        'literatura-spisovatele-narozeni', 'architektura-stavby-y', 'zemepis-mesto-obyvatele', 'hudba-dila-year', 'sport-kluby-from',
        'zemepis-stat-rozloha', 'umeni-obrazy-year', 'historie-bitva-rok', 'fyzika-fyzici-narozeni', 'zemepis-ostrov-rozloha',
        'architektura-mrakodrapy-vyska', 'geologie-nerosty-tvrdost', 'hudba-kapely-from', 'sport-sportoviste-kapacita', 'literatura-dila-year'
    ];

    // Od 27. 12. 2026 (přání uživatele 26. 12. 2026: denní řazení má zvládnout běžný hráč a druhy se nemají opakovat): 51 druhů řazení
    // jen ze známých věcí (docs/sovicka/123-serad-to-knihovna.md). Každý druh se vrátí nejdřív za 51 dní, sousední dny jsou z jiného
    // tématu a stejná věc (rozloha států, hmotnost zvířat) není v ten den ani den vedle ve Váhách dne (jejich plán má 17 dní, 51 = 3 × 17).
    // Pořadí NEMĚNIT, jiný seznam = další plán na konec s dnem, od kterého platí
    const DAILY_PLANS = [{ from: '2026-12-27', level: 'zname', specs: [
        'znam-hustota', 'znam-teploty', 'znam-brezost', 'znam-severjih', 'znam-prikon', 'znam-skladby',
        'znam-hlasitost', 'zemepis-stat-obyvatele', 'znam-panovnici', 'znam-mice', 'znam-animovane', 'znam-jezera',
        'znam-cukr', 'znam-telesa', 'znam-vyska', 'zemepis-mesto-obyvatele', 'znam-pravek', 'znam-serialy',
        'znam-nohy', 'znam-kapely', 'znam-sousede', 'znam-olympiady', 'znam-pocty', 'znam-rozpeti',
        'znam-svetadily', 'znam-lide', 'znam-jidlo', 'znam-velikosti', 'znam-odprahy', 'znam-doziti',
        'znam-trate', 'znam-prezidenti', 'zemepis-reka-delka', 'znam-planety', 'literatura-dila-year', 'znam-zvirata',
        'znam-udalosti', 'zemepis-stat-rozloha', 'film-filmy-year', 'znam-hraci', 'znam-stavby', 'znam-ostrovy',
        'znam-rychlosti', 'znam-znacky', 'znam-rychlostzvirat', 'znam-zapadvychod', 'znam-obrazy', 'znam-trvani',
        'znam-uspechy', 'zemepis-hora-vyska', 'znam-vynalezy'
    ] }, {
        // Od 28. 12. 2026 dalších 108 druhů (docs/sovicka/126-razeni-vic-druhu.md): stejný druh se vrátí až za 153 dní a s jinými kartami (fresh).
        // Pořadí spočítal scripts/serad-poradi.js, délka je násobek kola Vah dne (17)
        from: '2026-12-28', level: 'zname', fresh: true, specs: [
        'znam-lesy', 'znam-oscary', 'znam-hudbadelka', 'znam-pravek', 'znam-hracky', 'znam-hlavnivyska',
        'znam-organy', 'znam-spisovatele', 'znam-bilkoviny', 'znam-rychlostsport', 'znam-telesa', 'znam-delkavozidel',
        'znam-kapacita', 'znam-detskeserialy', 'znam-struny', 'znam-nosice', 'znam-odprahy', 'znam-bitvy',
        'znam-hraci', 'znam-pocty', 'znam-sousede', 'znam-ceskeveze', 'znam-olympiady', 'znam-zvirata',
        'znam-ostrovy', 'znam-zivot', 'znam-filmserie', 'znam-rychlostzvirat', 'znam-vesmir', 'znam-vitaminc',
        'znam-hradyzamky', 'znam-prvky', 'znam-pohadkyfilm', 'znam-jidlorok', 'znam-brezost', 'literatura-dila-year',
        'zemepis-hora-vyska', 'znam-nastrojevel', 'znam-znacky', 'znam-hloubky', 'znam-obdobi', 'znam-hlasitost',
        'znam-postavyvek', 'znam-rybniky', 'znam-spanek', 'znam-udalosti', 'znam-ovocekus', 'znam-vyskyveci',
        'znam-vykon', 'znam-souteze', 'zemepis-mesto-obyvatele', 'znam-zuby', 'znam-patra', 'znam-animovane',
        'znam-cukr', 'znam-pobrezi', 'znam-telocisla', 'znam-planety', 'znam-skladby', 'znam-svetserialy',
        'znam-stavby', 'znam-teplotymest', 'znam-hvezdyvlajek', 'znam-herci', 'znam-sportcas', 'znam-delkaveci',
        'zemepis-stat-rozloha', 'znam-vysko', 'znam-kyselost', 'znam-rostliny', 'znam-vznikjidel', 'znam-naradi',
        'znam-velkomesta', 'znam-panovnici', 'znam-pohadkypocty', 'znam-videohry', 'znam-velikosti', 'znam-trate',
        'znam-serialy', 'znam-tvrdost', 'znam-kapely', 'znam-rozpeti', 'znam-dobastavby', 'znam-filmdelka',
        'znam-uspechy', 'znam-sochy', 'znam-mladata', 'znam-casvareni', 'znam-delkavlady', 'znam-teploty',
        'znam-novyrok', 'znam-kola', 'znam-porevoluce', 'znam-jidlo', 'znam-obrazy', 'zemepis-reka-delka',
        'znam-doziti', 'znam-zpevaci', 'znam-cervenavlajek', 'znam-hektary', 'znam-ceskeserialy', 'znam-schody',
        'znam-vynalezy', 'znam-gramy', 'znam-delkazvirat', 'znam-pochutiny', 'znam-mice', 'znam-rimske',
        'film-filmy-year', 'znam-psi', 'znam-zapadvychod', 'znam-prezidenti', 'znam-trvani', 'znam-olympsporty',
        'znam-skupiny', 'znam-postavyvyska', 'znam-svetadily', 'znam-alkohol', 'znam-obrazysirka', 'znam-mosty',
        'znam-spaleno', 'znam-srazky', 'znam-jmeniny', 'znam-auta', 'znam-rekordy', 'znam-zalozenimest',
        'znam-nohy', 'znam-kresleni', 'znam-body', 'znam-hudebnicivek', 'znam-vyska', 'znam-vahydoma',
        'znam-hustota', 'znam-lide', 'znam-jezera', 'znam-weby', 'znam-vejceptaku', 'znam-katastrofy',
        'znam-spotreba', 'znam-prikon', 'znam-svatky', 'znam-nezavislost', 'znam-rychlosti', 'znam-skaly',
        'znam-praha', 'znam-severjih', 'znam-filmpisne', 'znam-hrypocty', 'znam-voda', 'zemepis-stat-obyvatele',
        'znam-sportovci', 'znam-objemy', 'znam-cesko20'
        ] }];

    // --- Vlastnosti ---
    // Vlastní vlastnosti ze serad-zname.js (události, prezidenti, hlasitost, sousedé států…): stejný tvar jako SPECS v numeric-questions.js,
    // k tomu own (všechny karty) a label (jak ukázat hodnotu). Přibližné hodnoty mají „asi“
    const num = (value, digits = 0) => Number(value).toLocaleString('cs-CZ', { maximumFractionDigits: digits });
    const many = (value, one, few, more) => `${num(value, 1)} ${value === 1 ? one : value >= 2 && value <= 4 ? few : more}`;
    const lengthText = (m) => (m >= 1000 ? `${num(m / 1000, m < 100000 ? 1 : 0)} km` : m >= 1 ? `${num(m, m < 100 ? 1 : 0)} m` : m >= 0.01 ? `${num(m * 100)} cm` : m >= 0.0005 ? `${num(m * 1000, 1)} mm` : `${num(m * 1000, 4)} mm`);
    const timeText = (s) => (s < 60 ? `${num(s, 1)} s` : s < 3600 ? `${num(s / 60, 1)} min` : s < 86400 ? `${num(s / 3600)} h` : s < 40 * 86400 ? many(Math.round(s / 86400), 'den', 'dny', 'dní')
        : s < 31e6 ? `${num(s / 86400)} dní` : many(Math.round(s / 31557600), 'rok', 'roky', 'let'));
    const MONTHS = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
    const dateText = (dayOfYear) => { const date = new Date(Date.UTC(2026, 0, dayOfYear)); return `${date.getUTCDate()}. ${MONTHS[date.getUTCMonth()]}`; };
    const OWN_UNITS = {
        // Vlastní data mají rok, jak se píše (−44 = 44 př. n. l.), data témat astronomický (core.formatYear)
        rok: value => (value < 0 ? `${-value} př. n. l.` : core.formatYear(value)),
        mil: value => (value < 1 ? `asi ${num(value * 1e6)} let` : `asi ${num(value, 1)} mil. let`),
        km2: value => (value >= 1e6 ? `${num(value / 1e6, 1)} mil. km²` : `${num(value, value < 100 ? 1 : 0)} km²`),
        milkm2: value => `${num(value, 1)} mil. km²`,
        sousedi: value => (value ? many(value, 'soused', 'sousedi', 'sousedů') : 'žádný soused'),
        asikmh: value => (value > 1e8 ? `${num(value / 1e6)} mil. km/h` : `asi ${num(value, 2)} km/h`),
        asilet: value => (value < 0.01 ? 'asi 1 den' : value < 1 ? `asi ${num(value * 365)} dní` : `asi ${many(value, 'rok', 'roky', 'let').replace(/^2,5 roky$/, '2,5 roku')}`),
        nohy: value => (value ? `${num(value)} ${value <= 4 ? 'nohy' : 'nohou'}` : 'žádné nohy'),
        asicm: value => `asi ${num(value)} cm`,
        asikg: value => (value >= 1000 ? `asi ${num(value / 1000, 1)} t` : value >= 1 ? `asi ${num(value, 1)} kg` : `asi ${num(value * 1000)} g`),
        asidni: value => `asi ${num(value)} dní`,
        metru: value => `${num(value)} m`,
        milkm: value => `${num(value)} mil. km`,
        kmsig: value => `${num(value)} km`,
        kmvzduchem: value => `${num(value)} km`,
        sirka: value => `${num(Math.abs(value), 1)}° ${value < 0 ? 'jižně' : 'severně'}`,
        delkaz: value => `${num(value, 1)}° východně`,
        stupne: value => `${num(value)} °C`.replace('-', '−'),
        asidb: value => `asi ${num(value)} dB`,
        delka: lengthText,
        cas: timeText,
        kusy: value => num(value),
        kglitr: value => `${num(value, 2)} kg`,
        asiw: value => (value >= 1e6 ? `asi ${num(value / 1e6)} MW` : value >= 1000 ? `asi ${num(value / 1000, 1)} kW` : `asi ${num(value)} W`),
        kcal: value => `asi ${num(value)} kcal`,
        cukr: value => `asi ${num(value, 1)} g`,
        cm: value => `${num(value, 1)} cm`,
        hraci: value => many(value, 'hráč', 'hráči', 'hráčů'),
        // Pořadí dne v nepřestupném roce jako datum (svátky, jmeniny, sezónní jídla)
        datum: value => dateText(value),
        asidatum: value => `kolem ${dateText(value)}`
    };
    // Vzor jednotky v datech: # = číslo (velká čísla slovy), {jeden|dva|pět} = tvar podle počtu („asi # {den|dny|dnů}“)
    const bigNum = (value) => (value >= 1e9 ? `${num(value / 1e9, 1)} mld.` : value >= 1e6 ? `${num(value / 1e6, 1)} mil.` : num(value, 2).replace('-', '−'));
    const patternText = (pattern, value) => pattern.replace('#', bigNum(value)).replace(/\{([^|}]*)\|([^|}]*)\|([^}]*)\}/, (all, one, few, more) => (value === 1 ? one : [2, 3, 4].includes(value) ? few : more));
    const ownText = (unit, value) => (unit.includes('#') ? patternText(unit, value) : OWN_UNITS[unit](value));
    const OWN_SPECS = Object.entries(Zname.OWN).map(([id, one]) => ({
        id: `znam-${id}`, topic: one.topic, category: id, key: 'v', unit: one.unit, gap: { mode: one.gap[0], min: one.gap[1] },
        order: { [one.dir]: [one.title, one.label] }, own: one.items, label: item => ownText(one.unit, item.f.v)
    }));
    const SPEC_BY_ID = new Map([...Numeric.SPECS.filter(spec => spec.order), ...OWN_SPECS].map(spec => [spec.id, spec]));
    const valueOf = (spec, item) => (spec.own ? item.f.v : Numeric.valueOf(spec, item));
    // Má vlastnost ručně vybrané známé položky? (Lehká a Řazení dne berou jen je)
    const hasKnown = (spec) => Boolean(spec.own || Zname.KNOWN[spec.id]);
    const TOPIC_IDS = [...new Set([...SPEC_BY_ID.values()].map(spec => spec.topic))];
    const specsFor = (topicId) => [...SPEC_BY_ID.values()].filter(spec => spec.topic === topicId);
    // Okruhy volné hry: podobná témata pohromadě, ať se výběr vejde na jednu obrazovku
    const GROUPS = [
        { id: 'zemepis', title: 'Zeměpis', icon: 'globe', topics: ['zemepis', 'vlajky', 'geologie'] },
        { id: 'historie', title: 'Historie', icon: 'landmark', topics: ['historie'] },
        { id: 'zvirata', title: 'Zvířata', icon: 'paw-print', topics: ['biologie'] },
        { id: 'jidlo', title: 'Jídlo', icon: 'utensils', topics: ['jidlo'] },
        { id: 'veda', title: 'Věda', icon: 'flask-conical', topics: ['fyzika', 'chemie'] },
        { id: 'technika', title: 'Technika', icon: 'cog', topics: ['technika'] },
        { id: 'stavby', title: 'Stavby', icon: 'building-2', topics: ['architektura'] },
        { id: 'umeni', title: 'Umění', icon: 'palette', topics: ['umeni', 'literatura'] },
        { id: 'hudba', title: 'Hudba', icon: 'music', topics: ['hudba'] },
        { id: 'film', title: 'Film', icon: 'film', topics: ['film'] },
        { id: 'sport', title: 'Sport', icon: 'trophy', topics: ['sport'] }
    ];
    // Platná volba okruhů v pevném pořadí; prázdná = všechny
    const cleanGroups = (list) => { const ids = GROUPS.map(group => group.id).filter(id => Array.isArray(list) && list.includes(id)); return ids.length === GROUPS.length ? [] : ids; };
    const toggleGroup = (groups, id) => cleanGroups(groups.includes(id) ? groups.filter(one => one !== id) : [...groups, id]);
    const groupTopics = (groups) => GROUPS.filter(group => !groups.length || groups.includes(group.id)).flatMap(group => group.topics);
    // Dřívější volba jednoho tématu → okruh, do kterého patří
    const groupOfTopic = (topicId) => (GROUPS.find(group => group.topics.includes(topicId)) || {}).id || '';
    const groupSpecs = (groups) => groupTopics(groups).flatMap(topicId => specsFor(topicId));
    // Druh řazení pro volnou hru: náhodné téma z okruhů a v něm druh, který nebyl v posledních kolech (recent). Lehká jen druhy s vybranými
    // známými položkami, když je téma má
    const pickSpec = ({ groups = [], level = 'medium', recent = [], rng = Math.random }) => {
        const usable = (topicId) => { const all = specsFor(topicId); const known = level === 'easy' ? all.filter(hasKnown) : all; return known.length ? known : level === 'easy' && groupTopics(groups).some(id => specsFor(id).some(hasKnown)) ? [] : all; };
        const pools = groupTopics(groups).map(usable).filter(list => list.length);
        // Když už se vystřídaly všechny, ubírá se od nejstaršího: naposled hraný druh se nevrátí hned
        let fresh = [];
        for (let skip = 0; skip < Math.max(1, recent.length) && !fresh.length; skip++) fresh = pools.map(list => list.filter(spec => !recent.slice(skip).includes(spec.id))).filter(list => list.length);
        const last = recent.length ? (SPEC_BY_ID.get(recent[recent.length - 1]) || {}).topic : '';
        // Dvě kola po sobě ne ze stejného tématu, když je z čeho vybírat
        const other = fresh.filter(list => list[0].topic !== last);
        const from = other.length ? other : fresh.length ? fresh : pools;
        const list = from[Math.floor(rng() * from.length)];
        return list[Math.floor(rng() * list.length)].id;
    };
    // Směr řazení: vždy první uvedený u vlastnosti (hory od nejvyšší, roky od nejstaršího), ať je pravidlo předvídatelné
    const dirOf = (spec) => Object.keys(spec.order)[0];
    const pickText = (value, group) => value && typeof value === 'object' ? value[group] || '' : value || '';
    // Název vlastnosti do výběru („Hory podle nadmořské výšky“); u geologických období jeden název pro éry, periody i epochy
    const specLabel = (spec) => {
        const text = spec.order[dirOf(spec)][1];
        return typeof text === 'string' ? text : 'Éry, periody a epochy podle stáří';
    };
    const specTitle = (spec) => spec.order[dirOf(spec)][0];
    const groupOf = (spec, item) => (spec.group ? spec.group(item) : '');

    // --- Dny ---
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const dayNumber = (day) => { const [y, m, d] = String(day).split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
    const shiftDay = (day, count) => new Date((dayNumber(day) + count) * 86400000).toISOString().slice(0, 10);
    // Plán platný v daný den (null = dny před 27. 12. 2026, DAILY_SPECS)
    const dailyPlan = (day) => DAILY_PLANS.filter(plan => dayNumber(plan.from) <= dayNumber(day)).pop() || null;
    const dailyLevel = (day) => (dailyPlan(day) || {}).level || DAILY_LEVEL;
    // Druhy, které se zkusí (první = druh dne, další jen kdyby se z dat nesestavil)
    const dailyOrder = (day) => {
        const plan = dailyPlan(day);
        const list = plan ? plan.specs : DAILY_SPECS;
        const start = ((dayNumber(day) - (plan ? dayNumber(plan.from) : 0)) % list.length + list.length) % list.length;
        return list.map((id, step) => list[(start + step) % list.length]);
    };
    const dailySpecId = (day) => dailyOrder(day)[0];

    // --- Výběr karet ---
    // Dvě hodnoty jsou dost daleko od sebe: odstup vlastnosti (SPECS.gap) násobený obtížností
    const apart = (gap, a, b, spread) => {
        if (gap.mode === 'ratio') return Math.max(a, b) >= Math.min(a, b) * gap.min ** spread;
        if (gap.mode === 'year') return Math.abs(a - b) >= Numeric.yearGap(Math.min(a, b)) * spread;
        return Math.abs(a - b) >= gap.min * spread;
    };
    const distance = (gap, a, b) => (gap.mode === 'ratio' ? Math.abs(Math.log(a / b)) : Math.abs(a - b));
    // knownOnly: známé položky (k: 1), pickedOnly: jen ručně vybrané (serad-zname.js)
    const eligibleFor = (spec, items, knownOnly, pickedOnly = false) => (spec.own ? spec.own : items.filter(item => Numeric.isEligible(spec, item)
        && (pickedOnly && Zname.KNOWN[spec.id] ? Zname.KNOWN[spec.id].has(item.q) : !knownOnly || item.k === 1)));

    // count položek se stejnou skupinou, různými názvy a hodnotami dost daleko od sebe (close: nejbližší k výchozí, jinak náhodně)
    const pickCards = (spec, eligible, count, spread, close, rng) => {
        if (eligible.length < count) return null;
        const value = (item) => valueOf(spec, item);
        for (const anchor of shuffle(eligible, rng).slice(0, 16)) {
            const group = groupOf(spec, anchor);
            const chosen = [anchor];
            const names = new Set([normalizeAnswer(anchor.n)]);
            let candidates = shuffle(eligible, rng);
            if (close) candidates = candidates.map(item => [item, distance(spec.gap, value(anchor), value(item))]).sort((a, b) => a[1] - b[1]).map(([item]) => item);
            for (const candidate of candidates) {
                if (chosen.length === count) break;
                if (candidate.q === anchor.q || groupOf(spec, candidate) !== group || names.has(normalizeAnswer(candidate.n))) continue;
                if (!chosen.every(other => apart(spec.gap, value(other), value(candidate), spread))) continue;
                chosen.push(candidate);
                names.add(normalizeAnswer(candidate.n));
            }
            if (chosen.length === count) return chosen;
        }
        return null;
    };

    // Karty pro vlastnost a obtížnost. Když se z dat nedají sestavit (málo známých položek), postupně se povolí: menší odstup, méně známé
    // položky, nakonec méně karet (nejméně 5). Vrátí { items, cards, eased } nebo null
    // avoid: karty z minulých výskytů druhu (nejnovější první), vynechají se, dokud to jde
    const chooseCards = (spec, items, level, rng, avoid = []) => {
        const tries = [];
        if (level.picked) {
            // Řazení dne ze známých věcí: povolí se jen menší odstup, nikdy méně známá položka ani méně karet
            tries.push({ cards: level.cards, known: true, picked: true, spread: level.spread }, { cards: level.cards, known: true, picked: true, spread: 1 });
        } else {
            // Lehká bere nejdřív ručně vybrané známé položky, když je vlastnost má
            if (level.id === 'easy' && hasKnown(spec)) tries.push({ cards: level.cards, known: true, picked: true, spread: level.spread }, { cards: level.cards, known: true, picked: true, spread: 1 });
            for (let cards = level.cards; cards >= 5; cards--) {
                tries.push({ cards, known: level.known, spread: level.spread });
                if (level.spread > 1) tries.push({ cards, known: level.known, spread: 1 });
                if (level.known) tries.push({ cards, known: false, spread: 1 });
            }
        }
        for (let used = avoid.length; used >= 0; used--) {
            const skip = new Set(avoid.slice(0, used).flat());
            for (const [index, attempt] of tries.entries()) {
                const eligible = eligibleFor(spec, items, attempt.known, attempt.picked);
                const chosen = pickCards(spec, skip.size ? eligible.filter(item => !skip.has(item.q)) : eligible, attempt.cards, attempt.spread, level.close, rng);
                if (chosen) return { items: chosen, cards: attempt.cards, eased: index > 0 };
            }
        }
        return null;
    };

    // Kolik karet je na správném místě
    const placedCount = (order, correct) => order.filter((index, position) => index === correct[position]).length;

    // Kolo: karty (název, popisek, hodnota), správné pořadí a zamíchané pořadí na začátku.
    // order[pozice] = index karty, correct[pozice] = index karty ve správném pořadí, locked[pozice] = karta je zkontrolovaná na správném místě
    const makeRound = ({ spec: specId, items, level: levelId = 'medium', rng = Math.random, ctx = null, mode = 'practice', day = '', avoid = [] }) => {
        const spec = SPEC_BY_ID.get(specId);
        const level = LEVELS[levelId] || LEVELS.medium;
        if (!spec || !Array.isArray(items)) return null;
        const picked = chooseCards(spec, items, level, rng, avoid);
        if (!picked) return null;
        const dir = dirOf(spec);
        const unit = spec.own ? null : Numeric.UNITS[spec.unit];
        // Popisek pod názvem jen tehdy, když ho mají všechny karty a je stejného druhu (jako u otázky Seřaď) a nic neopakuje
        const details = picked.items.map(item => String((spec.own ? '' : spec.detail ? spec.detail(item, ctx) : item.ty) || ''));
        const keys = spec.detail && spec.detail.keyOf ? picked.items.map(item => spec.detail.keyOf(item)) : null;
        const sameDetail = details.every(Boolean) && (!keys || keys.every(key => key === keys[0]));
        const cards = picked.items.map((item, index) => {
            const value = valueOf(spec, item);
            const detail = sameDetail && !normalizeAnswer(item.n).includes(normalizeAnswer(details[index])) ? details[index] : '';
            // link = položka tématu, jejíž popis jde ve výsledku otevřít (vlastní karty ho mít nemusí)
            return { id: item.q, link: spec.own ? item.link : item.q, name: item.n, detail, value, label: spec.label ? spec.label(item) : unit.format(value) };
        });
        const correct = cards.map((card, index) => index).sort((a, b) => (dir === 'desc' ? cards[b].value - cards[a].value : cards[a].value - cards[b].value));
        // Začíná se zamícháno: nejvýš jedna karta náhodou na správném místě, nikdy celé pořadí ani obrácené
        let order = shuffle(cards.map((card, index) => index), rng);
        for (let i = 0; i < 30 && placedCount(order, correct) > 1; i++) order = shuffle(order, rng);
        if (placedCount(order, correct) > 1 || order.join() === [...correct].reverse().join()) order = [...correct.slice(1), correct[0]];
        return {
            v: 1, mode, day, topic: spec.topic, spec: spec.id, dir, level: level.id, eased: picked.eased,
            title: specTitle(spec), subtitle: pickText(spec.order[dir][1], groupOf(spec, picked.items[0])),
            items: cards, correct, order, locked: cards.map(() => false), attempts: 0, checks: [], done: false
        };
    };

    // Řazení dne: stejné pro všechny (semínko = den); položky tak, jak byly v ten den (core.itemsAsOf).
    // Když by se druh dne z dat nesestavil, vezme se další ze seznamu
    // Plán s fresh: karty z posledních dvou výskytů téhož druhu (nejnovější první) se vynechají, takže se druh vrátí s jinými věcmi.
    // Dřívější dny se dopočítají stejně, jak se tehdy hrály
    const lastCards = (day, spec, items) => {
        const plan = dailyPlan(day);
        if (!plan || !plan.fresh) return [];
        const before = (one) => [1, 2].map(back => shiftDay(one, -back * plan.specs.length)).filter(past => dayNumber(past) >= dayNumber(plan.from)).map(cardsOf);
        const known = new Map();
        const cardsOf = (one) => {
            if (!known.has(one)) {
                const picked = chooseCards(spec, core.itemsAsOf ? core.itemsAsOf(items, one) : items, LEVELS[plan.level], createSeededRandom(`serad-to|${one}|${spec.id}`), before(one));
                known.set(one, picked ? picked.items.map(item => item.q) : []);
            }
            return known.get(one);
        };
        return before(day);
    };
    const dailyRound = async (day, loadItems) => {
        for (const specId of dailyOrder(day)) {
            const spec = SPEC_BY_ID.get(specId);
            if (!spec) continue;
            const { items, ctx } = spec.own ? { items: [], ctx: null } : await loadItems(spec.topic);
            const dayItems = core.itemsAsOf ? core.itemsAsOf(items, day) : items;
            const round = makeRound({ spec: specId, items: dayItems, level: dailyLevel(day), rng: createSeededRandom(`serad-to|${day}|${specId}`), ctx, mode: 'daily', day, avoid: lastCards(day, spec, items) });
            if (round) return round;
        }
        return null;
    };

    // --- Přesuny (jen mezi volnými místy; zamčené karty stojí) ---
    const freePositions = (round) => round.locked.map((locked, position) => (locked ? -1 : position)).filter(position => position >= 0);
    const isFree = (round, position) => Number.isInteger(position) && position >= 0 && position < round.order.length && !round.locked[position];
    // Nové pořadí po přesunu karty z volného místa from na volné místo to (karty mezi nimi se posunou o volné místo)
    const movedOrder = (round, from, to) => {
        if (round.done || !isFree(round, from) || !isFree(round, to) || from === to) return round.order;
        const free = freePositions(round);
        const sequence = free.map(position => round.order[position]);
        const [card] = sequence.splice(free.indexOf(from), 1);
        sequence.splice(free.indexOf(to), 0, card);
        const order = [...round.order];
        free.forEach((position, index) => { order[position] = sequence[index]; });
        return order;
    };
    const moveCard = (round, from, to) => ({ ...round, order: movedOrder(round, from, to) });
    // O jedno volné místo nahoru (delta −1) či dolů (+1); na kraji se nic nestane
    const neighbour = (round, position, delta) => {
        const free = freePositions(round);
        const index = free.indexOf(position);
        return index < 0 ? -1 : free[index + delta] === undefined ? -1 : free[index + delta];
    };
    const stepCard = (round, position, delta) => {
        const to = neighbour(round, position, delta);
        return to < 0 ? round : moveCard(round, position, to);
    };
    const swapCards = (round, a, b) => {
        if (round.done || !isFree(round, a) || !isFree(round, b) || a === b) return round;
        const order = [...round.order];
        [order[a], order[b]] = [order[b], order[a]];
        return { ...round, order };
    };

    // Kontrola: karty na správném místě se zamknou (newly = nově zamčené pozice), ostatní zůstanou volné (wrong)
    const check = (round) => {
        if (round.done) return { round, newly: [], wrong: [], placed: round.order.length, done: true };
        const locked = round.order.map((index, position) => round.locked[position] || index === round.correct[position]);
        const newly = locked.map((on, position) => (on && !round.locked[position] ? position : -1)).filter(position => position >= 0);
        const wrong = locked.map((on, position) => (on ? -1 : position)).filter(position => position >= 0);
        const placed = locked.filter(Boolean).length;
        const done = placed === round.order.length;
        const next = { ...round, locked, attempts: round.attempts + 1, checks: [...round.checks, placed], done };
        return { round: next, newly, wrong, placed, done };
    };

    // --- Uložený stav: dnešní XP volné hry, Řazení dne (historie a rozehraný den), počty a poslední výběr ---
    const count = (value, max = 1e7) => (Number.isFinite(value) && value > 0 ? Math.min(max, Math.floor(value)) : 0);
    const permutation = (list, length) => Array.isArray(list) && list.length === length && list.every(Number.isInteger) && new Set(list).size === length && list.every(index => index >= 0 && index < length);
    const parse = (raw) => {
        const data = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
        const daily = {};
        for (const [day, entry] of Object.entries(data.daily && typeof data.daily === 'object' ? data.daily : {})) {
            if (DAY.test(day) && entry && typeof entry === 'object' && count(entry.attempts, 1000)) daily[day] = { attempts: count(entry.attempts, 1000), spec: SPEC_BY_ID.has(entry.spec) ? entry.spec : '' };
        }
        const last = data.last && typeof data.last === 'object' ? data.last : {};
        const groups = cleanGroups(Array.isArray(last.groups) ? last.groups : [groupOfTopic(last.topic)]);
        const play = data.play && typeof data.play === 'object' && DAY.test(data.play.day) ? data.play : null;
        return {
            v: 1, day: typeof data.day === 'string' && DAY.test(data.day) ? data.day : '', xp: count(data.xp, 100000),
            games: count(data.games), perfect: count(data.perfect), cards: count(data.cards), daily,
            // Rozehrané Řazení dne (odchod z obrazovky ho nezahodí): pořadí, zamčené karty a pokusy
            play: play && Array.isArray(play.order) && Array.isArray(play.locked) ? { day: play.day, order: play.order.slice(0, 9), locked: play.locked.slice(0, 9).map(Boolean), attempts: count(play.attempts, 1000), checks: Array.isArray(play.checks) ? play.checks.slice(0, 1000).map(value => count(value, 9)) : [] } : null,
            last: { groups, spec: groups.length === 1 && groupSpecs(groups).some(spec => spec.id === last.spec) ? last.spec : '', level: LEVEL_IDS.includes(last.level) ? last.level : 'medium' }
        };
    };
    const forDay = (state, day) => (state.day === day ? state : { ...state, day, xp: 0 });
    const xpLeftToday = (state, day) => Math.max(0, DAILY_XP_CAP - forDay(state, day).xp);
    const dailyDone = (state, day) => state.daily[day] || null;
    // Série Řazení dne: dny v řadě končící dneškem (nebo včerejškem, když dnešní ještě nehrál)
    const dailyStreak = (state, day) => {
        let cursor = state.daily[day] ? day : shiftDay(day, -1);
        let streak = 0;
        while (state.daily[cursor] && streak < HISTORY_DAYS) { streak++; cursor = shiftDay(cursor, -1); }
        return streak;
    };
    // Rozehrané Řazení dne do kola (jen stejný den a platné pořadí)
    const restorePlay = (state, round) => {
        const play = state.play;
        const n = round.order.length;
        if (!play || play.day !== round.day || !permutation(play.order, n) || play.locked.length !== n) return round;
        // Zamčená smí být jen karta, která na tom místě opravdu je správně
        const locked = play.locked.map((on, position) => on && play.order[position] === round.correct[position]);
        return { ...round, order: play.order, locked, attempts: play.attempts, checks: play.checks };
    };
    const savePlay = (state, round) => (round.mode === 'daily' && !round.done
        ? { ...state, play: { day: round.day, order: round.order, locked: round.locked, attempts: round.attempts, checks: round.checks } } : state);

    const xpPart = (label, xp) => ({ label, xp });
    const cardWord = (n) => (n === 1 ? 'kartu' : n >= 2 && n <= 4 ? 'karty' : 'karet');
    // Seřazené kolo: zapíše počty, Řazení dne a dnešní XP. Vrátí nový stav a XP s rozpisem ({ total, parts, note } jako Bleskovka)
    const finish = (stateInput, round, day) => {
        const state = forDay(parse(stateInput), day);
        const n = round.items.length;
        const first = round.attempts === 1;
        const base = { ...state, games: state.games + 1, perfect: state.perfect + (first ? 1 : 0), cards: state.cards + n };
        if (round.mode === 'daily') {
            if (state.daily[round.day]) return { state: { ...base, play: null }, xp: { total: 0, parts: [], note: '' }, first };
            const daily = { ...state.daily, [round.day]: { attempts: round.attempts, spec: round.spec } };
            for (const key of Object.keys(daily)) if (dayNumber(key) < dayNumber(day) - HISTORY_DAYS) delete daily[key];
            const parts = [xpPart('za Řazení dne', DAILY_XP), ...(first ? [xpPart('napoprvé', DAILY_FIRST_XP)] : [])];
            return { state: { ...base, daily, play: null }, xp: { total: parts.reduce((sum, part) => sum + part.xp, 0), parts, note: '' }, first };
        }
        const earned = n * XP_PER_CARD + (first ? FIRST_TRY_XP : 0);
        const room = Math.max(0, DAILY_XP_CAP - state.xp);
        const paid = Math.min(earned, room);
        const parts = [];
        if (paid > 0) parts.push(xpPart(`za ${n} ${cardWord(n)}${first ? ' napoprvé' : ''}${paid < earned ? ` (dnešní strop ${DAILY_XP_CAP} XP)` : ''}`, paid));
        const note = earned > paid ? (paid > 0 ? `Dnešní strop ${DAILY_XP_CAP} XP za volné řazení je naplněný.` : `Dnešní strop ${DAILY_XP_CAP} XP za volné řazení je vyčerpaný – hrát můžeš dál pro radost.`) : '';
        return { state: { ...base, xp: state.xp + paid }, xp: { total: paid, parts, note }, first };
    };

    // --- Vzhled (HTML) ---
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    const attemptsText = (n) => plural(n, 'pokus', 'pokusy', 'pokusů');
    // Řazení dne mezi dnešními výzvami na záložce Dnes (app.js, Minihry dne): stav dne, text řádku, krátký text pro polovinu řádku
    // (short, když je vedle Skládačka dne), popisek pro čtečku a tlačítko.
    // new = ještě nehráno (vlastnost dne), progress = rozehráno (kolik karet už sedí), done = seřazeno (počet pokusů, fajfka)
    // Krátký název vlastnosti do řádku na záložce Dnes: text se nesmí useknout a na 360 i 390 px se vejde jen asi 28 znaků. Bez závorky,
    // dlouhé názvy Řazení dne mají kratší podobu; celý název je v popisku pro čtečku (e2e-sorting kontroluje, že se vejdou všechny)
    const ROW_TEXT = {
        'literatura-spisovatele-narozeni': 'Spisovatelé podle narození', 'zemepis-mesto-obyvatele': 'Česká města podle velikosti',
        'architektura-mrakodrapy-vyska': 'Mrakodrapy podle výšky', 'sport-sportoviste-kapacita': 'Stadiony podle kapacity',
        'znam-svetadily': 'Rozloha světadílů a moří', 'znam-odprahy': 'Jak daleko je z Prahy', 'znam-rychlostzvirat': 'Zvířata podle rychlosti',
        'znam-serialy': 'Seriály podle začátku', 'znam-planety': 'Planety od Slunce', 'znam-cukr': 'Jídla a pití podle cukru', 'znam-trate': 'Sportoviště podle délky',
        'znam-praha': 'Praha podle roku otevření', 'znam-teplotymest': 'Místa podle průměrné teploty', 'znam-cervenavlajek': 'Vlajky podle podílu červené',
        'znam-hradyzamky': 'Hrady a zámky podle stáří', 'znam-novyrok': 'Kde dřív odbije Nový rok', 'znam-lesy': 'Státy podle podílu lesů',
        'znam-nezavislost': 'Státy podle nezávislosti', 'znam-pobrezi': 'Státy podle délky pobřeží', 'znam-rybniky': 'České vodní plochy',
        'znam-katastrofy': 'Sopky a zemětřesení', 'znam-velkomesta': 'Evropská města podle obyvatel', 'znam-ceskeveze': 'České věže podle výšky',
        'znam-hlavnivyska': 'Výška hlavních měst nad mořem', 'znam-hektary': 'Známá místa podle rozlohy', 'znam-svatky': 'Svátky podle data',
        'znam-nosice': 'Elektronika podle roku', 'znam-cesko20': 'Česko ve 20. století', 'znam-weby': 'Weby a aplikace podle roku',
        'znam-auta': 'Auta podle začátku výroby', 'znam-jmeniny': 'Jmeniny podle kalendáře', 'znam-delkavozidel': 'Vozidla podle délky',
        'znam-prvky': 'Prvky podle čísla v tabulce', 'znam-zivot': 'V kolika letech to přijde', 'znam-delkavlady': 'Vládci podle délky vlády',
        'znam-obdobi': 'Období podle délky trvání', 'znam-vahydoma': 'Domácnost podle hmotnosti', 'znam-sportovci': 'Sportovci podle narození',
        'znam-delkazvirat': 'Zvířata podle délky', 'znam-vitaminc': 'Ovoce podle vitaminu C', 'znam-naradi': 'Náčiní podle hmotnosti',
        'znam-rekordy': 'Světové rekordy', 'znam-casvareni': 'Jak dlouho se jídlo vaří', 'znam-mladata': 'Zvířata podle počtu mláďat',
        'znam-pochutiny': 'Dobroty podle prvního prodeje', 'znam-olympsporty': 'Sporty podle první olympiády', 'znam-spotreba': 'Spotřeba jídla v Česku',
        'znam-ovocekus': 'Ovoce podle hmotnosti kusu', 'znam-organy': 'Části těla podle hmotnosti', 'znam-jidlorok': 'Dobroty během roku',
        'znam-souteze': 'Soutěže podle prvního ročníku', 'znam-zuby': 'Zvířata podle počtu zubů', 'znam-vznikjidel': 'Dobroty podle vzniku',
        'znam-detskeserialy': 'Dětské seriály podle roku', 'znam-pohadkyfilm': 'Filmové pohádky podle roku', 'znam-ceskeserialy': 'České seriály podle dílů',
        'znam-svetserialy': 'Světové seriály podle dílů', 'znam-oscary': 'Filmy podle počtu Oscarů', 'znam-filmserie': 'Série podle počtu filmů',
        'znam-postavyvyska': 'Postavy podle výšky', 'znam-herci': 'Herečky a herci podle věku', 'znam-struny': 'Nástroje podle počtu strun',
        'znam-nastrojevel': 'Nástroje podle velikosti', 'znam-skupiny': 'Kapely podle počtu členů', 'znam-hudbadelka': 'Slavná hudba podle délky',
        'znam-hudebnicivek': 'Dožitý věk hudebníků', 'znam-filmpisne': 'Písničky z filmů podle roku', 'znam-zpevaci': 'Zpěváci podle narození',
        'znam-spisovatele': 'Dožitý věk spisovatelů', 'znam-sochy': 'Sochy podle výšky', 'znam-kresleni': 'Kreslení hrdinové podle roku',
        'znam-hrypocty': 'Kolik čeho je ve hrách', 'znam-hracky': 'Hračky a hry podle roku', 'znam-videohry': 'Počítačové hry podle roku'
    };
    const rowText = (spec) => ROW_TEXT[spec.id] || specLabel(spec).replace(/\s*\([^)]*\)$/, '');
    const homeView = (state, day) => {
        const spec = SPEC_BY_ID.get(dailySpecId(day));
        const what = spec ? specLabel(spec) : 'Řazení dne';
        const cards = LEVELS[dailyLevel(day)].cards;
        const done = dailyDone(state, day);
        const streak = dailyStreak(state, day);
        const series = streak > 1 ? `, série ${streak} dní` : '';
        if (done) {
            const result = done.attempts === 1 ? 'napoprvé' : attemptsText(done.attempts);
            return { status: 'done', text: `Seřazeno ${result}`, short: done.attempts === 1 ? 'Napoprvé' : attemptsText(done.attempts), cta: 'Ukázat', label: `Řazení dne: hotovo, seřazeno ${result}${series}. Ukázat výsledek` };
        }
        const play = state.play && state.play.day === day ? state.play : null;
        if (play) {
            const placed = play.locked.filter(Boolean).length;
            return { status: 'progress', text: `Rozehráno · ${placed}/${cards} na místě`, short: `${placed}/${cards} na místě`, cta: 'Hrát dál', label: `Řazení dne: rozehráno, ${placed} z ${cards} karet na místě (${what}). Hrát dál` };
        }
        return { status: 'new', text: spec ? rowText(spec) : what, short: `${cards} karet`, cta: 'Hrát', label: `Řazení dne: seřaď ${cards} karet – ${what}. Stejné pro všechny, bez časovače${series}. Hrát` };
    };
    const ARROW = 'raz-sipka flex h-10 w-9 shrink-0 items-center justify-center disabled:opacity-30';
    const bookClass = (index) => `raz-kniha raz-kniha-${index % BOOKS}`;

    // Řádek postupu: jeden dílek za každou kartu, zelený za zamčenou (viditelný postup ke 100 %)
    const progressHtml = (round) => {
        const placed = round.locked.filter(Boolean).length;
        return `
            <div class="flex shrink-0 items-center gap-2 px-1" data-sorting-progress="${placed}">
                <span class="flex min-w-0 flex-1 gap-1" aria-hidden="true">${round.locked.map(on => `<span class="raz-dilek${on ? ' raz-dilek-on' : ''}"></span>`).join('')}</span>
                <span class="shrink-0 text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300">Na místě ${placed} z ${round.order.length}</span>
            </div>`;
    };
    const cardLabel = (round, position) => {
        const card = round.items[round.order[position]];
        const where = `${position + 1}. místo: ${card.name}${card.detail ? `, ${card.detail}` : ''}`;
        return round.locked[position] ? `${where}. Na správném místě.` : `${where}. Šipkou nahoru nebo dolů kartu posuneš, klepnutím ji vybereš k prohození.`;
    };
    const cardText = (card) => `<span class="sort-name block wrap-anywhere break-words text-[15px] font-bold leading-tight">${escapeHtml(card.name)}</span>
                        ${card.detail ? `<span class="sort-detail block wrap-anywhere text-[11px] font-semibold leading-tight">${escapeHtml(card.detail)}</span>` : ''}`;
    // Číslo místa na hřbetu; zamčená kniha je celá smaragdová se zlatou pečetí a fajfkou
    const placeHtml = (position, locked) => `<span class="raz-cislo${locked ? ' raz-cislo-ok' : ''}" aria-hidden="true">${locked ? '<i data-lucide="check" class="h-4 w-4"></i>' : position + 1}</span>`;
    const cardHtml = (round, position, ui, marks) => {
        const index = round.order[position];
        const card = round.items[index];
        const locked = round.locked[position];
        const picked = ui.picked === position;
        const anim = marks.newly.includes(position) ? 'sort-snap' : marks.wrong.includes(position) ? 'sort-nudge' : '';
        return `
            <li data-sort-slot="${position}">
                <div data-sort-card data-pos="${position}" data-item="${index}" class="sort-card ${bookClass(index)}${locked ? ' raz-kniha-ok' : picked ? ' raz-kniha-vybrana' : ''} ${anim} flex min-h-[3rem] touch-none select-none items-center">
                    ${placeHtml(position, locked)}
                    <button type="button" data-action="sorting-card" data-pos="${position}" ${locked ? 'aria-disabled="true"' : `aria-pressed="${picked}"`} aria-label="${escapeHtml(cardLabel(round, position))}" class="raz-nazev sort-text min-w-0 flex-1 self-stretch py-1 text-left ${locked ? 'cursor-default' : 'cursor-grab'}">
                        ${cardText(card)}
                    </button>
                    ${locked ? '' : `
                    <span class="flex shrink-0" data-sort-arrow>
                        <button type="button" data-action="sorting-up" data-pos="${position}" ${neighbour(round, position, -1) < 0 ? 'disabled' : ''} aria-label="${escapeHtml(`Posunout ${card.name} výš`)}" class="${ARROW}"><i data-lucide="chevron-up" class="h-5 w-5"></i></button>
                        <button type="button" data-action="sorting-down" data-pos="${position}" ${neighbour(round, position, 1) < 0 ? 'disabled' : ''} aria-label="${escapeHtml(`Posunout ${card.name} níž`)}" class="${ARROW}"><i data-lucide="chevron-down" class="h-5 w-5"></i></button>
                    </span>`}
                </div>
            </li>`;
    };
    // Rada pod knihami: jak se ovládá a co dělat dál (bez nápovědy, která kniha kam patří)
    const hintText = (round, ui) => {
        if (ui.picked !== null && ui.picked !== undefined && round.items[round.order[ui.picked]]) return `Vybráno: ${round.items[round.order[ui.picked]].name}. Klepni na knihu, se kterou ji prohodit.`;
        if (!round.attempts) return 'Přetáhni knihy, nebo je posuň šipkami. Pak klepni na Zkontrolovat.';
        const placed = round.locked.filter(Boolean).length;
        const left = round.order.length - placed;
        return placed ? `Zelené knihy s fajfkou sedí. Zbylé ${left <= 4 ? left : 'knihy'} přesuň mezi sebou a zkontroluj znovu.` : 'Zatím žádná nesedí. Přesuň knihy a zkontroluj znovu.';
    };
    // Hlavička: Mudrlant knihovník v medailonu, co se řadí a mosazný štítek s počtem pokusů
    const headerHtml = (round) => `
        <div class="hadej-head raz-head flex shrink-0 items-center gap-2">
            <span class="hadej-avatar" aria-hidden="true"><img src="${ICONS}knihovnik-hlava.webp" alt="" draggable="false"></span>
            <div class="min-w-0 flex-1">
                <h2 class="text-lg font-black leading-tight tracking-tight text-slate-800 dark:text-slate-50">${escapeHtml(round.title)}</h2>
                <p class="wrap-anywhere text-[12.5px] font-semibold leading-tight text-slate-600 dark:text-slate-300">${escapeHtml(round.subtitle)}</p>
            </div>
            <span class="hadej-counter flex h-9 shrink-0 items-center text-[15px] font-black tabular-nums" data-sort-attempts="${round.attempts}" title="Pokusy" aria-label="Pokusy: ${round.attempts}">${round.attempts}</span>
        </div>`;

    const playHtml = (round, ui, marks = { newly: [], wrong: [] }) => `
        <div data-sorting="play" class="flex min-h-full w-full flex-col gap-2 bg-slate-50 p-2 short:gap-1.5 short:py-1.5 dark:bg-slate-900">
            ${headerHtml(round)}
            ${progressHtml(round)}
            <ol data-sort-list class="raz-skrin" aria-label="Karty k seřazení">${round.order.map((index, position) => cardHtml(round, position, ui, marks)).join('')}</ol>
            <p data-sort-hint class="min-h-[2rem] px-1 text-center text-xs font-semibold leading-snug text-slate-600 dark:text-slate-300">${escapeHtml(hintText(round, ui))}</p>
            <p data-sort-live class="sr-only" aria-live="polite">${escapeHtml(ui.live || '')}</p>
            <button type="button" data-action="sorting-check" class="btn-3d mt-auto flex min-h-[3rem] w-full shrink-0 items-center justify-center gap-2 rounded-2xl px-4 text-base font-black text-white ${ui.style.button}">
                <i data-lucide="check" class="h-5 w-5"></i> Zkontrolovat
            </button>
        </div>`;

    // Seřazeno: knihy se skutečnými hodnotami na papírových štítcích postupně „zapadnou“ (sort-reveal se zpožděním sort-d1…).
    // Klepnutím popis položky, když ji téma má (card.link); vlastní karta bez popisu je jen řádek
    const doneHtml = (round, ui) => {
        const first = round.attempts === 1;
        const linked = (card) => (card.link === undefined ? card.id : card.link);
        const rows = round.correct.map((index, position) => {
            const card = round.items[index];
            const shape = `sort-reveal sort-d${Math.min(7, position + 1)} ${bookClass(index)} flex ${round.order.length >= 7 || ui.rankHtml ? 'min-h-[2.75rem]' : 'min-h-[3rem]'} w-full items-center text-left`;
            const inside = `${placeHtml(position, false)}
                        <span class="raz-nazev sort-text min-w-0 flex-1 py-0.5">${cardText(card)}</span>
                        <span class="raz-hodnota">${escapeHtml(card.label)}</span>`;
            return `
                <li>${linked(card)
                    ? `<button type="button" data-action="item-info" data-topic="${escapeHtml(round.topic)}" data-id="${escapeHtml(linked(card))}" aria-label="${escapeHtml(`${position + 1}. ${card.name}, ${card.label}. Klepnutím zobrazíš popis.`)}" class="${shape}">${inside}</button>`
                    : `<div class="${shape}">${inside}</div>`}</li>`;
        }).join('');
        const anyLink = round.items.some(linked);
        const streak = round.mode === 'daily' && !round.archive && ui.streak > 1 ? ` · série ${ui.streak} dní` : '';
        const verdict = first ? 'Seřazeno napoprvé!' : `Seřazeno! ${attemptsText(round.attempts)}`;
        const light = 'btn-3d-light flex min-h-[3rem] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-white px-4 text-base font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-100';
        // Na nízkém displeji (short:) věta „Klepnutím na knihu…“ chybí, ať se výsledek s pořadím dne a tlačítky vejde bez posouvání
        // (knihy ji mají v aria-label)
        return `
        <div data-sorting="done" class="flex min-h-full w-full flex-col gap-2 bg-slate-50 p-2 short:gap-1.5 short:py-1.5 dark:bg-slate-900">
            ${headerHtml(round)}
            <div data-verdict tabindex="-1" class="sort-pop mapa-verdikt mapa-verdikt-full shrink-0 outline-none">
                ${ui.uiArt(first ? 'sova-vitez' : 'sova-radost', 'h-12 w-12 -my-1')}
                <div class="min-w-0 flex-1">
                    <p class="font-black leading-tight text-emerald-800 dark:text-emerald-200">${verdict}${escapeHtml(streak)}</p>
                    ${ui.xpHtml || ''}
                </div>
            </div>
            <ol class="raz-skrin" aria-label="Správné pořadí s hodnotami">${rows}</ol>
            ${anyLink ? '<p class="text-center text-[11px] font-semibold text-slate-500 short:hidden dark:text-slate-400">Klepnutím na knihu se dozvíš víc.</p>' : ''}
            ${round.mode === 'daily' && ui.rankHtml ? ui.rankHtml : ''}
            <div class="mt-auto flex gap-2">
                ${round.archive ? `<button type="button" data-action="archiv-back" data-archiv-day="${escapeHtml(round.day)}" class="${light}"><i data-lucide="calendar-range" class="h-5 w-5"></i> Archiv</button>`
                    : `<button type="button" data-action="sorting-intro" class="${light}"><i data-lucide="list-ordered" class="h-5 w-5"></i> Výběr</button>`}
                <button type="button" data-action="sorting-start" class="btn-3d flex min-h-[3rem] min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-base font-black text-white ${ui.style.button}"><i data-lucide="shuffle" class="h-5 w-5"></i> ${round.mode === 'daily' ? 'Hrát volně' : 'Další řazení'}</button>
            </div>
        </div>`;
    };

    // Úvod: Řazení dne ve scéně knihovny a volná hra (okruhy, u jednoho okruhu i druh řazení, obtížnost)
    const introHtml = (state, ui) => {
        const day = ui.day;
        const done = dailyDone(state, day);
        const spec = SPEC_BY_ID.get(dailySpecId(day));
        const playing = state.play && state.play.day === day && !done;
        const streak = dailyStreak(state, day);
        const { groups, spec: chosen, level } = state.last;
        const one = groups.length === 1;
        const specs = one ? groupSpecs(groups) : [];
        const left = xpLeftToday(state, day);
        const tile = (id, title, icon, on) => `<button type="button" data-action="sorting-group" data-group="${id}" aria-pressed="${on}" class="mapa-okruh raz-okruh${on ? ' mapa-okruh-on raz-okruh-on' : ''}"><i data-lucide="${icon}" class="h-5 w-5 shrink-0"></i><span>${title}</span></button>`;
        return `
        <div data-sorting="intro" class="flex min-h-full w-full flex-col gap-2.5 bg-slate-50 p-3 short:gap-2 short:py-2 dark:bg-slate-900">
            <h1 class="sr-only">Seřaď to</h1>
            <section class="raz-dnes shrink-0" data-raz-scena aria-labelledby="sorting-daily-title">
                <img src="${ICONS}knihovnik.webp" alt="" class="raz-dnes-scena" draggable="false">
                <div class="raz-dnes-text">
                    <h2 id="sorting-daily-title" class="raz-dnes-nadpis">Řazení dne${streak > 1 ? ` <span class="raz-dnes-serie">série ${streak}</span>` : ''}</h2>
                    <p class="wrap-anywhere text-[15px] font-bold leading-tight">${escapeHtml(spec ? specLabel(spec) : '')}</p>
                    <p class="raz-dnes-pozn">${done ? `Hotovo · ${attemptsText(done.attempts)}` : `${LEVELS[dailyLevel(day)].cards} karet · stejné pro všechny`}</p>
                    <div class="raz-dnes-akce">
                        <button type="button" data-action="sorting-daily" class="btn-3d flex min-h-[2.75rem] items-center gap-1.5 rounded-2xl px-5 text-base font-black text-white ${ui.style.button}">
                            <i data-lucide="${done ? 'check' : 'play'}" class="h-4 w-4"></i> ${done ? 'Ukázat' : playing ? 'Pokračovat' : 'Hrát'}
                        </button>
                        ${ui.archive ? '<button type="button" data-action="archiv-open" data-archiv-game="sorting" class="raz-dnes-archiv"><i data-lucide="calendar-range" class="h-4 w-4"></i> Minulé dny</button>' : ''}
                    </div>
                </div>
            </section>
            <section class="${ui.card} flex shrink-0 flex-col gap-2 p-3 short:gap-1.5 short:py-2" aria-labelledby="sorting-free-title">
                <h2 id="sorting-free-title" class="${ui.cardTitle}"><i data-lucide="shuffle" class="h-4 w-4 ${ui.style.text}"></i> Volná hra</h2>
                <div role="group" aria-label="Okruhy" class="mapa-okruhy">
                    ${tile('', 'Vše', 'library', !groups.length)}
                    ${GROUPS.map(group => tile(group.id, group.title, group.icon, groups.includes(group.id))).join('')}
                </div>
                <select id="sorting-spec" aria-label="Podle čeho řadit" class="raz-vyber" ${one ? '' : 'disabled'}><option value="">${one ? 'Podle čeho: náhodně' : 'Podle čeho: vyber jeden okruh'}</option>${specs.map(item => `<option value="${escapeHtml(item.id)}"${item.id === chosen ? ' selected' : ''}>${escapeHtml(specLabel(item))}</option>`).join('')}</select>
                <div role="group" aria-label="Obtížnost" class="grid grid-cols-3 gap-1.5">
                    ${LEVEL_IDS.map(id => `<button type="button" data-action="sorting-level" data-level="${id}" aria-pressed="${level === id}" title="${escapeHtml(LEVELS[id].note)}" class="mapa-okruh raz-uroven${level === id ? ' mapa-okruh-on raz-okruh-on' : ''}"><b class="text-sm font-black leading-tight">${LEVELS[id].title}</b><span class="text-[11px] font-semibold leading-tight">${LEVELS[id].cards} karet</span></button>`).join('')}
                </div>
                <button type="button" data-action="sorting-start" class="btn-3d flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-2xl px-4 text-base font-black text-white ${ui.style.button}"><i data-lucide="play" class="h-5 w-5"></i> Hrát volně</button>
            </section>
            <p class="text-center text-[11px] font-semibold leading-snug text-slate-500 dark:text-slate-400">${left > 0 ? `${XP_PER_CARD} XP za kartu, napoprvé +${FIRST_TRY_XP} XP · dnes ještě až ${left} XP` : `Dnešní strop ${DAILY_XP_CAP} XP je vyčerpaný, hraj dál pro radost.`}</p>
        </div>`;
    };
    const loadingHtml = (ui) => `
        <div data-sorting="loading" class="flex min-h-full w-full flex-col items-center justify-center gap-3 bg-slate-50 p-6 dark:bg-slate-900">
            ${ui.uiArt('sova-premysleni', 'bob h-20 w-20')}
            <p class="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Chystám knihy</p>
        </div>`;
    const errorHtml = (ui) => `
        <div data-sorting="error" class="fade-in flex min-h-full flex-col items-center justify-center gap-2 bg-slate-50 p-8 text-center dark:bg-slate-900">
            ${ui.uiArt(ERROR_ART, 'mb-1 h-28 w-28')}
            <h2 class="text-xl font-bold text-slate-700 dark:text-slate-200">Karty se nepodařilo připravit</h2>
            <p class="mb-3 text-slate-500 dark:text-slate-400">Zkontroluj připojení k internetu a zkus to znovu.</p>
            <button type="button" data-action="sorting-intro" class="btn-3d rounded-2xl px-6 py-3 font-bold text-white ${ui.style.button}">Zpět na výběr</button>
        </div>`;

    // --- Ovladač obrazovky (prohlížeč) ---
    // deps: appContent, setScreen, getScreen, renderHome, renderIcons, updateControlsUI, closePlaceInfo, uiArt, topics (seznam témat
    // { id, title }), loadTopic, readJson, writeJson, getDayKey, xpLine, awardXp(xp) → xp s odznaky, style (barvy tlačítek), card, cardTitle, sound,
    // rank (minigame-rank.js: pořadí dne ve výsledku Řazení dne; bez něj se srovnání neukáže)
    const createController = (deps) => {
        let view = null; // 'intro' | 'loading' | 'play' | 'done' | 'error'
        let round = null;
        let picked = null;
        let live = '';
        let xpHtml = '';
        let token = 0;
        let drag = null;
        let draggedAt = 0;
        let fromHome = false; // Řazení dne otevřené ze záložky Dnes: Zpět vede zpátky tam, ne na úvod Seřaď to
        const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        const load = () => parse(deps.readJson(KEY));
        const save = (state) => deps.writeJson(KEY, state);
        const today = () => deps.getDayKey();
        const recent = []; // poslední druhy volné hry, ať se neopakují
        // Pořadí dne (minigame-rank.js, deps.rank): pruh ve výsledku Řazení dne; výsledek se pošle na server při každém zobrazení (server vezme první)
        // Archiv (deps.archive, dnes-archiv.js): Řazení minulého dne, pořadí toho dne jen ke čtení
        const rankHtml = () => (deps.rank && round && round.mode === 'daily' && view === 'done' ? deps.rank.strip('sorting', round.day, { archive: Boolean(round.archive) }) : '');
        const ui = () => ({ uiArt: deps.uiArt, style: deps.style, card: deps.card, cardTitle: deps.cardTitle, picked, live, xpHtml, day: today(), streak: dailyStreak(load(), today()), rankHtml: rankHtml(), archive: Boolean(deps.archive && deps.archive.has('sorting')) });
        const root = () => deps.appContent.firstElementChild;

        // FLIP: karty se z původního místa plynule přesunou na nové (při „omezit pohyb“ hned)
        const rects = () => new Map([...deps.appContent.querySelectorAll('[data-sort-card]')].map(el => [el.dataset.item, el.getBoundingClientRect().top]));
        const glide = (before) => {
            if (!before || calm()) return;
            deps.appContent.querySelectorAll('[data-sort-card]').forEach(el => {
                const from = before.get(el.dataset.item);
                const dy = from === undefined ? 0 : from - el.getBoundingClientRect().top;
                if (!dy) return;
                el.style.transition = 'none';
                el.style.transform = `translateY(${dy}px)`;
                requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = 'transform 220ms ease-out'; el.style.transform = ''; }));
            });
        };
        const paint = (html, { focus = null, before = null, top = true } = {}) => {
            deps.setScreen('sorting');
            deps.closePlaceInfo();
            deps.appContent.innerHTML = html;
            deps.renderIcons(deps.appContent);
            if (top) deps.appContent.scrollTo(0, 0);
            deps.updateControlsUI();
            const wrap = root();
            // Karty s dlouhými názvy (sedm karet, názvy na dva řádky) by se na nízkém telefonu nevešly: zhustí se po krocích,
            // nejdřív popis za název do jednoho řádku (sort-fit), pak i menší písmo a mezery (sort-fit-2), nakonec menší mezery celé
            // obrazovky a nápověda (sort-fit-3). Před FLIP přesunem,
            // ať karty plynou na svá konečná místa.
            if (wrap && (view === 'play' || view === 'done')) {
                const fit = () => {
                    let fitted = false;
                    for (const step of ['sort-fit', 'sort-fit-2', 'sort-fit-3']) {
                        if (wrap.scrollHeight <= deps.appContent.clientHeight + 1) break;
                        if (wrap.classList.contains(step)) continue;
                        wrap.classList.add(step);
                        fitted = true;
                    }
                    if (fitted) deps.updateControlsUI();
                };
                fit();
                // Pruh s pořadím dne se doplní až po odpovědi serveru a může být vyšší: pak se výsledek zhustí znovu
                const strip = view === 'done' && wrap.querySelector('[data-mg-rank]');
                if (strip && typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(strip);
            }
            glide(before);
            if (!wrap) return;
            // Scéna v úvodu se zmenší (raz-dnes-nizka), když by se s ní úvod nevešel bez posouvání nebo kvůli ní zmizela spodní lišta
            // (app.js placeBar ji schová, když by se obsah s ní nevešel); lišta se pak vrátí. Obal úvodu je vysoký
            // jako #app-content a obsah navíc přetéká: měří se scrollHeight obalu, ne posunutý náběh fade-in.
            const hero = view === 'intro' ? wrap.querySelector('[data-raz-scena]') : null;
            const bar = document.getElementById('app-nav');
            if (hero && hero.offsetHeight && !hero.classList.contains('raz-dnes-nizka') && (wrap.scrollHeight > deps.appContent.clientHeight + 1 || (bar && bar.classList.contains('hidden')))) {
                hero.classList.add('raz-dnes-nizka');
                deps.updateControlsUI();
            }
            if (view === 'intro') wrap.addEventListener('change', onChange);
            if (view === 'play') {
                const list = wrap.querySelector('[data-sort-list]');
                list.addEventListener('pointerdown', onDown);
                list.addEventListener('keydown', onKey);
            }
            if (focus) { const el = wrap.querySelector(focus); if (el) el.focus({ preventScroll: true }); }
            if (view === 'done') { const verdict = wrap.querySelector('[data-verdict]'); if (verdict) verdict.focus({ preventScroll: true }); }
            if (view === 'done' && round && round.mode === 'daily' && deps.rank) deps.rank.sync('sorting', round.day, { value: round.attempts, variant: round.spec }, { archive: Boolean(round.archive) });
        };
        const render = (options = {}) => {
            if (view === 'intro') paint(introHtml(load(), ui()), options);
            else if (view === 'loading') paint(loadingHtml(ui()), options);
            else if (view === 'error') paint(errorHtml(ui()), options);
            else if (view === 'done' && round) paint(doneHtml(round, ui()), options);
            else if (round) paint(playHtml(round, ui(), options.marks), { top: false, ...options });
        };

        const open = () => { stopDrag(); fromHome = false; view = 'intro'; round = null; picked = null; render(); };
        const leave = () => { stopDrag(); token++; fromHome = false; view = null; round = null; deps.renderHome(); };
        // Ze hry v archivu Zpět do okna archivu (rozehrané kolo z archivu se neukládá)
        const back = () => {
            if (round && round.archive && view !== 'intro') { const day = round.day; leave(); if (deps.archive) deps.archive.back(day); return; }
            if (view === 'intro' || view === null || fromHome) leave(); else open();
        };

        // Uloží rozehrané Řazení dne (po každém přesunu i kontrole); kolo z archivu ne (dnešní rozehrané zůstane)
        const keep = () => { if (round && round.mode === 'daily' && !round.archive) save(savePlay(load(), round)); };
        const loadItems = async (topicId) => { const ctx = await deps.loadTopic(topicId); return { items: ctx.items, ctx }; };

        // archiveDay = minulý den z archivu: stejné karty jako ten den, vždy od začátku, nic se neukládá
        const startDaily = async (archiveDay = '') => {
            const day = archiveDay || today();
            const mine = ++token;
            view = 'loading';
            render();
            try {
                const made = await dailyRound(day, loadItems);
                if (mine !== token) return;
                if (!made) throw new Error('Řazení dne nejde sestavit');
                if (archiveDay) { round = { ...made, archive: true }; xpHtml = ''; view = 'play'; picked = null; live = ''; render(); return; }
                const state = load();
                round = restorePlay(state, made);
                const done = dailyDone(state, day);
                // Už seřazené: ukáže se výsledek (bez dalších XP)
                if (done) { round = { ...round, order: [...round.correct], locked: round.correct.map(() => true), attempts: done.attempts, done: true }; xpHtml = ''; view = 'done'; }
                else view = 'play';
                picked = null;
                live = '';
                render();
            } catch (error) {
                if (mine !== token) return;
                view = 'error';
                render();
            }
        };
        const startPractice = async () => {
            fromHome = false;
            const state = load();
            const settings = state.last;
            const mine = ++token;
            view = 'loading';
            render();
            try {
                let made = null;
                for (let attempt = 0; attempt < 6 && !made; attempt++) {
                    const specId = settings.spec && attempt === 0 ? settings.spec : pickSpec({ groups: settings.groups, level: settings.level, recent });
                    const spec = SPEC_BY_ID.get(specId);
                    const { items, ctx } = spec.own ? { items: [], ctx: null } : await loadItems(spec.topic);
                    made = makeRound({ spec: specId, items, level: settings.level, ctx, mode: 'practice' });
                    recent.push(specId);
                    if (recent.length > 12) recent.shift();
                }
                if (mine !== token) return;
                if (!made) throw new Error('Karty nejde sestavit');
                round = made;
                picked = null;
                live = '';
                view = 'play';
                render();
            } catch (error) {
                if (mine !== token) return;
                view = 'error';
                render();
            }
        };

        const sound = (name) => { if (deps.sound) deps.sound.play(name); };
        const announce = (text) => { live = text; const el = deps.appContent.querySelector('[data-sort-live]'); if (el) el.textContent = text; };
        const positionOf = (itemIndex) => round.order.indexOf(itemIndex);
        // Přesun s plynulým posunem karet, ohlášením pro čtečku a zachovaným fokusem
        const apply = (next, itemIndex, focusSel) => {
            if (!next || next.order === round.order) return;
            const before = rects();
            round = next;
            picked = null;
            keep();
            const card = round.items[itemIndex];
            sound('razeni-poloz');
            live = card ? `${card.name} je teď na ${positionOf(itemIndex) + 1}. místě.` : '';
            render({ before, focus: focusSel ? focusSel(positionOf(itemIndex)) : null });
        };
        const step = (position, delta, arrow = false) => {
            if (!round || round.done || !isFree(round, position)) return;
            const itemIndex = round.order[position];
            const next = stepCard(round, position, delta);
            if (next === round) return;
            apply(next, itemIndex, (to) => {
                const own = `[data-action="${delta < 0 ? 'sorting-up' : 'sorting-down'}"][data-pos="${to}"]`;
                return arrow && neighbour(next, to, delta) >= 0 ? own : `[data-action="sorting-card"][data-pos="${to}"]`;
            });
        };
        const tap = (position) => {
            if (Date.now() - draggedAt < 400 || !round || round.done || !isFree(round, position)) return;
            if (picked === null) { picked = position; sound('razeni-zvedni'); live = `Vybráno: ${round.items[round.order[position]].name}.`; render({ focus: `[data-action="sorting-card"][data-pos="${position}"]` }); return; }
            if (picked === position) { picked = null; live = 'Výběr zrušen.'; render({ focus: `[data-action="sorting-card"][data-pos="${position}"]` }); return; }
            const itemIndex = round.order[picked];
            apply(swapCards(round, picked, position), itemIndex, () => `[data-action="sorting-card"][data-pos="${position}"]`);
        };
        const checkNow = () => {
            if (!round || round.done) return;
            stopDrag();
            const result = check(round);
            round = result.round;
            picked = null;
            if (result.done && round.archive) {
                // Archiv: XP a záznam jen do archivu (dnes-archiv.js), statistiky Řazení a Řazení dne zůstanou
                const first = round.attempts === 1;
                const xp = deps.archive ? deps.archive.finish('sorting', round.day, { base: DAILY_XP + (first ? DAILY_FIRST_XP : 0), note: attemptsText(round.attempts), ok: first }) : { total: 0, parts: [], note: '' };
                xpHtml = deps.xpLine(xp, 'text-emerald-800 dark:text-emerald-300') + (xp.note ? `<p data-archiv-note class="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">${escapeHtml(xp.note)}</p>` : '');
                if (deps.sound) deps.sound.play('razeni-spravne');
                view = 'done';
                render();
                return;
            }
            if (result.done) {
                const outcome = finish(deps.readJson(KEY), round, today());
                save(outcome.state);
                const xp = outcome.xp.total || outcome.xp.note ? deps.awardXp(outcome.xp, round.mode === 'daily' ? round.day : '') : outcome.xp;
                xpHtml = deps.xpLine(xp, 'text-emerald-800 dark:text-emerald-300') + (xp.note ? `<p class="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">${escapeHtml(xp.note)}</p>` : '');
                if (deps.sound) deps.sound.play('razeni-spravne');
                view = 'done';
                render();
                return;
            }
            keep();
            if (deps.sound && result.newly.length) deps.sound.play('correct');
            live = `Na místě ${result.placed} z ${round.order.length}.`;
            render({ marks: { newly: result.newly, wrong: result.wrong } });
        };

        // --- Přetahování (Pointer Events): karta jede za prstem, ostatní volné uhýbají; zamčené stojí ---
        const cards = () => [...deps.appContent.querySelectorAll('[data-sort-card]')];
        const stopDrag = () => {
            if (!drag) return;
            cards().forEach(el => { el.style.transform = ''; el.style.transition = ''; el.classList.remove('sort-lift'); });
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onCancel);
            drag = null;
        };
        const onDown = (event) => {
            if (drag || !round || round.done || (event.button !== undefined && event.button > 0) || event.target.closest('[data-sort-arrow]')) return;
            const el = event.target.closest('[data-sort-card]');
            const position = el ? Number(el.dataset.pos) : -1;
            if (!el || !isFree(round, position)) return;
            const slots = cards().map(card => { const rect = card.getBoundingClientRect(); return { pos: Number(card.dataset.pos), top: rect.top, mid: rect.top + rect.height / 2, el: card }; }).sort((a, b) => a.pos - b.pos);
            drag = { pointer: event.pointerId, from: position, startY: event.clientY, active: false, target: position, slots, el };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
            window.addEventListener('pointercancel', onCancel);
        };
        const onMove = (event) => {
            if (!drag || event.pointerId !== drag.pointer) return;
            const dy = event.clientY - drag.startY;
            if (!drag.active && Math.abs(dy) < 8) return;
            if (!drag.active) { drag.active = true; drag.el.classList.add('sort-lift'); picked = null; sound('razeni-zvedni'); }
            event.preventDefault();
            drag.el.style.transition = 'none';
            drag.el.style.transform = `translateY(${dy}px)`;
            const mid = drag.slots[drag.from].mid + dy;
            const free = freePositions(round);
            const target = free.reduce((best, position) => (Math.abs(drag.slots[position].mid - mid) < Math.abs(drag.slots[best].mid - mid) ? position : best), drag.from);
            if (target === drag.target) return;
            drag.target = target;
            const preview = movedOrder(round, drag.from, target);
            drag.slots.forEach(slot => {
                if (slot.pos === drag.from || round.locked[slot.pos]) return;
                const to = preview.indexOf(round.order[slot.pos]);
                slot.el.style.transition = calm() ? 'none' : 'transform 150ms ease-out';
                slot.el.style.transform = to === slot.pos ? '' : `translateY(${drag.slots[to].top - slot.top}px)`;
            });
        };
        const onUp = (event) => {
            if (!drag || event.pointerId !== drag.pointer) return;
            const { active, from, target } = drag;
            if (!active) { stopDrag(); return; }
            draggedAt = Date.now();
            const before = rects();
            const itemIndex = round.order[from];
            stopDrag();
            if (target === from) { render({ before }); return; }
            const next = moveCard(round, from, target);
            round = next;
            keep();
            sound('razeni-poloz');
            live = `${round.items[itemIndex].name} je teď na ${positionOf(itemIndex) + 1}. místě.`;
            render({ before });
        };
        const onCancel = (event) => { if (drag && event.pointerId === drag.pointer) stopDrag(); };
        const onKey = (event) => {
            const button = event.target.closest('[data-action="sorting-card"]');
            if (!button || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
            event.preventDefault();
            step(Number(button.dataset.pos), event.key === 'ArrowUp' ? -1 : 1);
        };
        const onChange = (event) => {
            if (event.target.id !== 'sorting-spec') return;
            const state = load();
            save({ ...state, last: { ...state.last, spec: event.target.value } });
            render({ focus: '#sorting-spec', top: false });
        };

        const actions = {
            'sorting-open': () => { if (!deps.isLoading || !deps.isLoading()) open(); },
            'sorting-intro': () => open(),
            'sorting-daily': () => startDaily(),
            // Řádek Řazení dne na záložce Dnes: rovnou kolo (nebo výsledek), bez úvodu
            'sorting-today': () => { if (deps.isLoading && deps.isLoading()) return; stopDrag(); fromHome = true; startDaily(); },
            'sorting-start': () => startPractice(),
            'sorting-group': (button) => {
                const state = load();
                const id = button.dataset.group || '';
                save({ ...state, last: { ...state.last, groups: id ? toggleGroup(state.last.groups, id) : [], spec: '' } });
                render({ focus: `[data-action="sorting-group"][data-group="${id}"]`, top: false });
            },
            'sorting-level': (button) => {
                const state = load();
                if (!LEVEL_IDS.includes(button.dataset.level)) return;
                save({ ...state, last: { ...state.last, level: button.dataset.level } });
                render({ focus: `[data-level="${button.dataset.level}"]`, top: false });
            },
            'sorting-card': (button) => tap(Number(button.dataset.pos)),
            'sorting-up': (button) => step(Number(button.dataset.pos), -1, true),
            'sorting-down': (button) => step(Number(button.dataset.pos), 1, true),
            'sorting-check': () => checkNow()
        };
        return {
            actions, open, leave, back,
            // Řazení dne pro záložku Dnes (Minihry dne v app.js): stav a texty; akce sorting-today otevře rovnou kolo
            today: () => ({ ...homeView(load(), today()), action: 'sorting-today' }),
            // Archiv denních her: Řazení minulého dne (Zpět vede do okna archivu)
            startArchive: (day) => { if (deps.isLoading && deps.isLoading()) return; stopDrag(); fromHome = false; startDaily(day); },
            // Rozehrané kolo (oslavy úrovně počkají na výsledek); spodní lišta je jen na úvodu (app.js CALM_SCREENS), ať se 7 karet vejde
            isPlaying: () => deps.getScreen() === 'sorting' && (view === 'play' || view === 'loading'),
            place: () => ({ icon: 'list-ordered', art: ART, text: round && view !== 'intro' && round.archive && deps.archive ? deps.archive.label(round.day) : round && view !== 'intro' && round.mode === 'daily' ? 'Řazení dne' : 'Seřaď to' }),
            games: () => load().games,
            // Jen pro testy: stav kola
            debug: () => ({ view, round })
        };
    };

    return {
        KEY, ART, LEVELS, LEVEL_IDS, XP_PER_CARD, FIRST_TRY_XP, DAILY_XP_CAP, DAILY_XP, DAILY_FIRST_XP, DAILY_SPECS, DAILY_LEVEL, DAILY_PLANS, TOPIC_IDS, GROUPS,
        SPEC_BY_ID, OWN_SPECS, hasKnown, dailyPlan, dailyLevel, dailyOrder, cleanGroups, toggleGroup, groupTopics, pickSpec, specsFor, specLabel, dirOf, dailySpecId, apart, chooseCards, makeRound, dailyRound, placedCount,
        freePositions, movedOrder, moveCard, stepCard, swapCards, neighbour, check,
        parse, forDay, xpLeftToday, dailyDone, dailyStreak, restorePlay, savePlay, finish, homeView, rowText,
        introHtml, playHtml, doneHtml, createController
    };
});
