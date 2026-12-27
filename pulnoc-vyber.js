// Půlnoční výzva: co se v jedné hře ptá (docs/sovicka/149-pulnocni-vyzva-revize.md). Hra má 12 otázek pěti druhů: podle popisu, podle
// obrázku, na údaj (režisér, země, století), časová souvislost a silvestrovská (data/pulnoc.json, ručně psané). Stejný druh nejde nikdy
// dvakrát po sobě, stejné znění je ve hře nejvýš dvakrát a každé téma nejvýš jednou. Věci jen z ručního seznamu známých (denni-vyber.js):
// prvních osm otázek z těch, které zná skoro každý, poslední čtyři z ostatních známých. První čtyři otázky jsou jen podle popisu, obrázku
// nebo lehké silvestrovské. Co už hráč v zařízení dostal (videne), se nevrátí, dokud je něco nového, a pak se vrací nejstarší.
// Čistá logika bez DOMu a sítě. Testy: tests/pulnoc-vyber.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = isNode ? factory(require('./quiz-core.js'), require('./denni-vyber.js')) : factory(root.MudrlantCore, root.MudrlantDenniVyber);
    if (isNode) module.exports = api;
    else root.MudrlantPulnocVyber = api;
})(typeof self !== 'undefined' ? self : this, (core, DenniVyber) => {
    'use strict';

    const QUESTIONS = 12;
    // Do které otázky (od 0) jsou jen lehké druhy a od které se berou i méně snadné věci (úroveň 2 ručního seznamu)
    const EASY_TO = 4;
    const HARD_FROM = 8;
    const DRUHY = ['popis', 'obraz', 'udaj', 'cas', 'svatecni'];
    const EASY_DRUHY = ['popis', 'obraz', 'svatecni'];
    // Kde se který druh otázky dá sestavit (dost známých věcí). Vlajky, stavby a nerosty mají vždy obrázek, takže popis nemají
    const TOPICS_OF = {
        obraz: ['architektura', 'biologie', 'geologie', 'sport', 'technika', 'umeni', 'vlajky'],
        cas: ['film', 'historie', 'hudba', 'literatura', 'technika', 'umeni'],
        udaj: ['architektura', 'biologie', 'chemie', 'film', 'fyzika', 'historie', 'hudba', 'jidlo', 'literatura', 'mytologie', 'sport', 'technika', 'umeni', 'zemepis'],
        popis: ['biologie', 'chemie', 'film', 'fyzika', 'historie', 'hudba', 'jidlo', 'literatura', 'mytologie', 'sport', 'technika', 'umeni', 'zemepis']
    };
    // Co slavnostní kvíz vynechává z věcí ručního seznamu: tragédie, dnešní války a diktátoři (na Silvestra se nehodí), věci, které fotka neurčí
    // (hora, kopec a pohoří), a zastaralé názvy. Kategorie nemocí se neptá celá
    const VYNECHAT_KATEGORIE = new Set(['biologie:nemoci']);
    const VYNECHAT = new Set(Object.entries({
        historie: ['Q2763', 'Q839710', 'Q10806', 'Q188371', 'Q486', 'Q36756', 'Q134301', 'Q488', 'Q170334',
            'Q165058', 'Q151860', 'Q163891', 'Q99717', 'Q171178', 'Q130754', 'Q43777', 'Q19830062', 'Q191055',
            'Q211386', 'Q16422', 'Q264', 'Q131311', 'Q15989108', 'Q1262739', 'Q122976243', 'Q110999040', 'Q111017791',
            'Q134900605', 'Q42005', 'Q178275',
            // Diktátoři a váleční zločinci
            'Q352', 'Q7747', 'Q1394', 'Q855', 'Q5816', 'Q23559', 'Q19878', 'Q7318', 'Q56226', 'Q1316', 'Q2866', 'Q41749', 'Q28085', 'Q101886',
            'Q296054', 'Q154346'],
        architektura: ['Q4392418'], mytologie: ['Q43963'],
        geologie: ['Q109391', 'Q8502', 'Q54050', 'Q39816', 'Q46831', 'Q75520', 'Q623319', 'Q2042028', 'Q80026',
            'Q7944', 'Q8070', 'Q169358', 'Q204324', 'Q211302', 'Q177380'],
        zemepis: ['Q7341', 'Q1706629'], technika: ['Q75', 'Q114295', 'Q862589', 'Q215419'], literatura: ['Q214132']
    }).flatMap(([topic, ids]) => ids.map(q => `${topic}:${q}`)));
    // Věci bez otázky na údaj: údaj je sporný (parní stroj, nástup Petra Velikého), má dvě správné odpovědi (stejný námět malovalo víc
    // malířů) nebo je zastaralý
    const BEZ_UDAJE = new Set(Object.entries({
        biologie: ['Q37716', 'Q38726', 'Q38571', 'Q7955', 'Q21098', 'Q38287', 'Q39322'],
        film: ['Q33162'], fyzika: ['Q12760', 'Q46335'], historie: ['Q182865', 'Q8479', 'Q329888', 'Q2363601'], hudba: ['Q2711934'],
        jidlo: ['Q272198', 'Q354021'], literatura: ['Q50868', 'Q477823'], technika: ['Q17501733', 'Q67'],
        umeni: ['Q567861', 'Q1217213', 'Q2470123', 'Q2727560', 'Q699091', 'Q185255', 'Q179900', 'Q2011510'],
        zemepis: ['Q26262', 'Q41150', 'Q6870388']
    }).flatMap(([topic, ids]) => ids.map(q => `${topic}:${q}`)));
    // Odpovědi, které zná málokdo (řády jednoho či dvou známých zvířat), a věci bez časové otázky (rok narození se jen odhaduje)
    const NEZNAME_ODPOVEDI = new Set(['kasuárové', 'zoborožci', 'srostloprstí', 'krátkokřídlí', 'dvojitozubci']);
    const BEZ_CASU = new Set(['umeni:Q133600']);
    // Druhy údajů, které běžný hráč nezná, ptají se jen u vyjmenovaných věcí (architekti, vynálezci, výrobci) nebo vůbec (nástup do úřadu,
    // autor deskové hry)
    const UDAJ_JEN = [
        ['architektura', /navrhl/, ['Q48435', 'Q204871', 'Q207870', 'Q2717859', 'Q173882']],
        ['fyzika', /vynalezl\?/, ['Q7973', 'Q11633', 'Q15046596', 'Q22811379', 'Q1042920', 'Q11035', 'Q47616', 'Q1420', 'Q174174', 'Q197', 'Q466', 'Q23797', 'Q133036']],
        ['technika', /vyvinul|vyrobil/, ['Q2796', 'Q8079', 'Q63184502', 'Q75687', 'Q10680', 'Q23882', 'Q186437', 'Q207786', 'Q622493', 'Q94', 'Q9334', 'Q48493', 'Q14116', 'Q35773', 'Q115564437']],
        ['film', /večerníček vytvořil/, ['Q724491']],
        ['historie', /do úřadu|začala vznikat/, []],
        ['sport', /vymyslel/, []]
    ];
    // Témata, kde méně snadné věci zná málokdo (vlajky malých ostrovních států): i ke konci hry jen ty nejznámější
    const JEN_ZNAME = new Set(['vlajky']);
    // Kdo koho mohl potkat: u osobností narozených dřív je to pro běžného hráče hádání
    const MEET_FROM = 1400;
    const MAX_SAME_TITLE = 2;
    const MAX_JUBILEES = 2;

    // Kulatá výročí v roce Silvestra: jen jistá a zajímavá, každé ověřené ve dvou zdrojích (starověk, odhady a sporné roky tu nejsou).
    // Příští Silvestr potřebuje vlastní seznam, bez něj hra výročí nepřipomíná
    const VYROCI = {
        2026: {
            'architektura:Q134883': '50 let od otevření', 'architektura:Q25328': '100 let od úmrtí',
            'film:Q188652': '50 let od premiéry', 'film:Q2679556': '50 let od premiéry', 'film:Q11082617': '50 let od premiéry', 'film:Q6711196': '50 let od premiéry',
            'film:Q6944568': '50 let od premiéry', 'film:Q4616': '100 let od narození', 'film:Q44063': '50 let od narození', 'film:Q202589': '50 let od narození',
            'film:Q440954': '50 let od narození', 'film:Q3509625': '100 let od narození',
            'fyzika:Q40904': '50 let od úmrtí', 'fyzika:Q43476': '250 let od narození', 'fyzika:Q11035': '150 let od patentu', 'fyzika:Q289': '100 let od prvního předvedení',
            'historie:Q9682': '100 let od narození', 'historie:Q5816': '50 let od úmrtí', 'historie:Q11812': '200 let od úmrtí', 'historie:Q11256': '100 let od narození',
            'historie:Q2492': '150 let od narození', 'historie:Q676555': '800 let od úmrtí', 'historie:Q178510': '500 let od bitvy', 'historie:Q157092': '500 let od úmrtí',
            'historie:Q127912': '250 let od přijetí',
            'hudba:Q3508501': '50 let od narození', 'hudba:Q5921': '100 let od narození', 'hudba:Q93341': '100 let od narození', 'hudba:Q4558421': '50 let od založení',
            'hudba:Q396': '50 let od založení', 'hudba:Q125603': '50 let od založení', 'hudba:Q190237': '150 let od prvního uvedení', 'hudba:Q207990': '100 let od premiéry',
            'hudba:Q1142221': '100 let od premiéry', 'hudba:Q1195062': '150 let od premiéry',
            'literatura:Q258715': '100 let od narození', 'literatura:Q55825': '50 let od úmrtí', 'literatura:Q35064': '50 let od úmrtí', 'literatura:Q45765': '150 let od narození',
            'literatura:Q76483': '100 let od úmrtí', 'literatura:Q182658': '100 let od narození', 'literatura:Q682733': '100 let od vydání', 'literatura:Q3507349': '150 let od vydání',
            'literatura:Q181488': '300 let od vydání', 'literatura:Q326914': '150 let od vydání', 'literatura:Q224078': '100 let od vydání', 'literatura:Q13222492': '100 let od vydání',
            'sport:Q20110': '50 let od narození', 'sport:Q529207': '50 let od narození', 'sport:Q18797': '50 let od narození', 'sport:Q960566': '50 let od narození', 'sport:Q283100': '50 let od narození',
            'technika:Q1359893': '150 let od narození', 'technika:Q78926': '150 let od narození', 'technika:Q183976': '50 let od uvedení', 'technika:Q312': '50 let od založení',
            'umeni:Q296': '100 let od úmrtí', 'umeni:Q47551': '450 let od úmrtí', 'umeni:Q2865144': '100 let od narození', 'umeni:Q1356243': '50 let od úmrtí'
        }
    };
    const jubilee = (topic, q, season) => (VYROCI[season] || {})[`${topic}:${q}`] || '';
    const jubileeText = (topic, q, season) => { const text = jubilee(topic, q, season); return text ? `V roce ${season} uplynulo ${text}.` : ''; };

    const pick = (list, rng) => list[Math.floor(rng() * list.length)];
    const shuffle = (list, rng) => core.shuffle(list, rng);
    const levelAt = (slot) => (slot >= HARD_FROM ? 2 : 1);

    // --- Plán hry ---
    // Silvestrovské otázky: dvě až tři, každá v jiné třetině hry a nikdy vedle sebe
    const festiveSlots = (rng) => {
        const count = rng() < 0.4 ? 2 : 3;
        for (;;) {
            const thirds = shuffle([0, 1, 2], rng).slice(0, count);
            const slots = thirds.map(third => third * 4 + Math.floor(rng() * 4)).sort((a, b) => a - b);
            if (slots.every((slot, index) => !index || slot - slots[index - 1] > 1)) return slots;
        }
    };
    // Druhy 12 otázek: lehké druhy v první třetině, stejný druh nikdy dvakrát po sobě
    const planKinds = (rng) => {
        for (;;) {
            const festive = new Set(festiveSlots(rng));
            const rest = QUESTIONS - festive.size;
            const bag = ['popis', 'popis', 'obraz', 'obraz', 'udaj', 'udaj', 'udaj', 'cas', ...shuffle(['popis', 'obraz', 'cas'], rng).slice(0, rest - 8)];
            for (let attempt = 0; attempt < 40; attempt++) {
                const left = shuffle(bag, rng);
                const out = [];
                while (out.length < QUESTIONS) {
                    const slot = out.length;
                    if (festive.has(slot)) { out.push('svatecni'); continue; }
                    const at = left.findIndex(kind => kind !== out[slot - 1] && (slot >= EASY_TO || EASY_DRUHY.includes(kind)));
                    if (at < 0) break;
                    out.push(left.splice(at, 1)[0]);
                }
                if (out.length === QUESTIONS) return out;
            }
        }
    };
    // Celý plán: [{ druh, topic, uroven }]. Téma dostanou nejdřív druhy, které umí málo témat
    const plan = (topicIds, rng = Math.random) => {
        const kinds = planKinds(rng);
        const free = new Set(topicIds);
        const topics = new Array(QUESTIONS).fill('');
        for (const kind of ['cas', 'obraz', 'udaj', 'popis']) {
            kinds.forEach((found, slot) => {
                if (found !== kind) return;
                const fits = TOPICS_OF[kind].filter(id => free.has(id));
                const topic = pick(fits.length ? fits : TOPICS_OF[kind].filter(id => topicIds.includes(id)), rng) || '';
                topics[slot] = topic;
                free.delete(topic);
            });
        }
        return kinds.map((druh, slot) => ({ druh, topic: topics[slot], uroven: levelAt(slot) }));
    };

    // --- Paměť otázek v zařízení (videne = klíče od nejstaršího) ---
    const itemKey = (topic, q) => `${topic}:${q}`;
    const festiveKey = (id) => `s:${id}`;
    // Nejdřív nové, pak podle toho, jak dávno byly: [{ entry, order }]
    const freshest = (list, keyOf, videne, count) => {
        const order = new Map(videne.map((key, index) => [key, index]));
        const fresh = list.filter(entry => !order.has(keyOf(entry)));
        if (fresh.length >= count) return fresh;
        const seen = list.filter(entry => order.has(keyOf(entry))).sort((a, b) => order.get(keyOf(a)) - order.get(keyOf(b)));
        return fresh.length ? fresh : seen.slice(0, Math.max(count, Math.ceil(seen.length / 4)));
    };

    // --- Silvestrovská otázka ---
    // used = id otázek téhle hry (ani dvě ze stejného okruhu či skupiny), rok = jen pro ten Silvestr
    const festive = (questions, { slot = 0, season, videne = [], used = [], rng = Math.random }) => {
        const byId = new Map(questions.map(question => [question.id, question]));
        const taken = used.map(id => byId.get(id)).filter(Boolean);
        const open = questions.filter(question => !used.includes(question.id) && (!question.rok || question.rok === season));
        const apart = open.filter(question => !taken.some(other => other.okruh === question.okruh || (question.skupina && other.skupina === question.skupina)));
        const pool = apart.length ? apart : open;
        const level = pool.filter(question => question.uroven === levelAt(slot));
        const seen = new Set(videne);
        const fresh = (list) => list.filter(question => !seen.has(festiveKey(question.id)));
        const list = fresh(level).length ? fresh(level) : fresh(pool).length ? fresh(pool) : freshest(level.length ? level : pool, question => festiveKey(question.id), videne, 1);
        // Nejdřív okruh, pak otázka: velký okruh (zvyky světa) nepřebije malé
        const okruhy = [...new Set(list.map(question => question.okruh))];
        const weights = okruhy.map(okruh => Math.sqrt(list.filter(question => question.okruh === okruh).length));
        const okruh = core.pickWeighted(okruhy, option => weights[okruhy.indexOf(option)], rng);
        return pick(list.filter(question => question.okruh === okruh), rng) || null;
    };
    // Data otázky pro obrazovku hry (stejný tvar jako otázka tématu, jen bez tématu: nepočítá se do chyb ani do poznaných položek)
    const festiveRound = (question, okruhy, rng = Math.random) => ({
        topic: '', id: festiveKey(question.id), svatecni: true, title: '', name: question.spravne, typeLabel: (okruhy[question.okruh] || {}).nazev || 'Silvestr',
        ikona: (okruhy[question.okruh] || {}).ikona || 'sparkles',
        question: {
            type: 'svatecni', title: question.otazka, answerLabel: question.spravne, accepted: [question.spravne],
            choices: shuffle([{ id: 'a', label: question.spravne, correct: true }, ...question.spatne.map((label, index) => ({ id: `w${index}`, label, correct: false }))], rng)
        },
        questionText: '', hints: [], leadFacts: [], vysvetleni: question.vysvetleni, zajimavost: question.zajimavost
    });

    // --- Otázka z tématu ---
    const realPhoto = (item) => Boolean(item.im && item.ih);
    // Ukazuje otázka na název obrázek hned? (obraz, vlajka, stavba, u zvířat a rostlin fotka)
    const pictured = (item, ctx) => {
        const { topic } = ctx;
        const shown = topic.questionImage ? topic.questionImage(item, ctx, 'name') : null;
        return Boolean(shown || (topic.leadPhoto && topic.leadPhoto(item, ctx, 'name') && realPhoto(item)));
    };
    const plain = (text) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    // Prozrazuje název věci odpověď? (Maroldovo panorama, aramejština: stejný začátek slova)
    const givesAway = (name, answer) => {
        const starts = (text) => plain(text).split(/[^a-z0-9]+/).filter(word => word.length >= 5).map(word => word.slice(0, 5));
        const own = new Set(starts(name));
        return starts(answer).some(start => own.has(start));
    };
    // Smí se na tenhle údaj ptát? (title = znění otázky, answer = správná odpověď)
    const fairFact = (topic, item, title, answer) => !VYNECHAT.has(itemKey(topic, item.q)) && !BEZ_UDAJE.has(itemKey(topic, item.q)) && !givesAway(item.n, answer) && !NEZNAME_ODPOVEDI.has(answer)
        && !UDAJ_JEN.some(([id, pattern, only]) => id === topic && pattern.test(title) && !only.includes(item.q));
    // Smí se časová souvislost ptát? people = rejstřík osobností (time-questions.js), aby se neptala na potkání ve starověku
    const fairTime = (topic, plan, people = []) => {
        if (!plan || (plan.ids || []).concat(plan.subject || []).some(q => VYNECHAT.has(itemKey(topic, q)) || BEZ_CASU.has(itemKey(topic, q)))) return false;
        if (plan.type !== 'meet' && plan.type !== 'nomeet') return true;
        const subject = people.find(person => person.q === plan.subject);
        return Boolean(subject && subject.b >= MEET_FROM);
    };
    // Otázka na údaj (kdo režíroval, ve kterém státě, ve kterém století) podle pravidel Kvízu dne, nebo null; téma druh losuje, proto víc pokusů
    const factQuestion = (item, ctx, rng, day) => {
        for (let attempt = 0; attempt < 5; attempt++) {
            const question = DenniVyber.specialQuestion(item, ctx, rng, day);
            if (question && question.type !== 'map' && fairFact(ctx.topic.id, item, question.title, (question.choices.find(choice => choice.correct) || {}).label)) return question;
        }
        return null;
    };
    // Kategorie se střídají (velká má víc váhy, ale malá se dostane také)
    const spread = (list, rng) => {
        const groups = new Map();
        shuffle(list, rng).forEach(item => { if (!groups.has(item.c)) groups.set(item.c, []); groups.get(item.c).push(item); });
        const out = [];
        while (groups.size) {
            const category = core.pickWeighted([...groups.keys()], key => Math.sqrt(groups.get(key).length), rng);
            out.push(groups.get(category).pop());
            if (!groups.get(category).length) groups.delete(category);
        }
        return out;
    };
    // --- Znění otázky: „Kdo to je?“, „Co je to za stavbu?“ a „Který film to je?“ jsou pro hráče pořád stejná otázka ---
    const DOBA = new Set(['decade', 'century', 'period']);
    const wordingOf = ({ type, title = '', time = '' }) => {
        if (type === 'time') return `cas|${time}`;
        if (type !== 'name') return DOBA.has(type) ? 'doba' : `${type}|${title}`;
        if (/^Kdo to (je|jsou)|apoštol|evangelista|světec|světice/.test(title)) return 'kdo';
        return /^(Co|Čí) /.test(title) ? 'co' : 'který';
    };
    const wording = (data) => (data.svatecni ? data.id : wordingOf({ type: data.question.type, title: data.question.title, time: (data.time || {}).type }));
    const fitsWording = (mine, used) => used.filter(entry => entry === mine).length < MAX_SAME_TITLE && used[used.length - 1] !== mine;
    // Znění otázky na název ještě před sestavením (app.js createRoundData)
    const nameTitle = (item, ctx) => {
        const { topic } = ctx;
        const category = topic.categories.find(entry => entry.key === item.c) || {};
        return (topic.questionTitle && topic.questionTitle(item)) || category.question || topic.words.question;
    };

    // Kandidáti na otázku podle plánu (nejlepší první): [{ item, druh, zneni, otazka?, cas? }]. makeTime(item) = plán časové souvislosti
    // nebo null, zneni = znění dosavadních otázek hry (fitsWording)
    const candidates = (ctx, { druh, uroven }, { day, season, videne = [], jubilees = 0, zneni = [], rng = Math.random, makeTime = null, count = 4 }) => {
        const topic = ctx.topic.id;
        const known = DenniVyber.knownItems(topic, ctx.items).filter(item => !VYNECHAT.has(itemKey(topic, item.q)) && !VYNECHAT_KATEGORIE.has(itemKey(topic, item.c)));
        const wanted = JEN_ZNAME.has(topic) ? 1 : uroven;
        const keyOf = (item) => itemKey(topic, item.q);
        const make = (item) => {
            if (druh === 'udaj') {
                const otazka = factQuestion(item, ctx, rng, day);
                return otazka ? { item, druh, otazka, zneni: wordingOf({ type: otazka.type, title: String(otazka.title).replace(item.n, '') }) } : null;
            }
            if (druh === 'cas') { const cas = makeTime ? makeTime(item) : null; return cas ? { item, druh, cas, zneni: wordingOf({ type: 'time', time: cas.type }) } : null; }
            return pictured(item, ctx) === (druh === 'obraz') ? { item, druh, zneni: wordingOf({ type: 'name', title: nameTitle(item, ctx) }) } : null;
        };
        const seen = new Set(videne);
        const level = known.filter(item => DenniVyber.levelOf(topic, item.q) === wanted);
        const fresh = level.filter(item => !seen.has(keyOf(item)));
        // Přednost má věc s kulatým výročím (nejvýš dvě ve hře), pak nové věci své úrovně, pak nové druhé úrovně a nakonec nejdávnější
        const anniversary = jubilees < MAX_JUBILEES && rng() < 0.5 ? fresh.filter(item => jubilee(topic, item.q, season)) : [];
        const other = known.filter(item => !level.includes(item) && !seen.has(keyOf(item)));
        const old = freshest(known.filter(item => seen.has(keyOf(item))), keyOf, videne, 12);
        const out = [];
        const spare = [];
        const tried = new Set();
        for (const list of [spread(anniversary, rng), spread(fresh, rng), spread(other, rng), old]) {
            for (const item of list) {
                if (tried.has(item)) continue;
                tried.add(item);
                const made = make(item);
                if (made) (fitsWording(made.zneni, zneni) ? out : spare).push(made);
                if (out.length >= count) return out;
            }
            // Víc než pár marných pokusů s celým seznamem stojí čas: stačí i méně kandidátů
            if (out.length) return out;
        }
        return out.length ? out : spare.slice(0, count);
    };

    return {
        QUESTIONS, EASY_TO, HARD_FROM, DRUHY, EASY_DRUHY, TOPICS_OF, MAX_SAME_TITLE, MAX_JUBILEES, VYROCI,
        jubilee, jubileeText, levelAt, planKinds, plan, itemKey, festiveKey, festive, festiveRound, pictured, givesAway, fairFact, fairTime, factQuestion, nameTitle, wordingOf, wording, fitsWording, candidates
    };
});
