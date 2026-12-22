// Shoda přísudku se zakrytým názvem (quiz-core.js agreementClass, neutralizeAgreement, composeRound: od AGREEMENT_FROM): tvar
// přísudku hned za zakrytým podmětem, který sedí jen na správnou možnost, se přepíše na tvar podle většiny možností. Hlášení:
// Kvíz dne, Zeměpis, „[***] jsou město, které se nachází v okrese Praha-východ…“ mezi Pískem, Kyjovem, Mikulovem a Říčany.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadContext } = require('./pipeline.js');
const core = require('../quiz-core.js');

const zemepis = loadContext('zemepis');
const byName = (name) => zemepis.items.find(item => item.n === name);
const choicesOf = (labels, correct) => labels.map(label => ({ id: (byName(label) || {}).q || label, label, correct: label === correct }));
const RICANY_INTRO = 'Říčany jsou město, které se nachází v okrese Praha-východ ve Středočeském kraji, asi 20 km jihovýchodně od centra Prahy. Žije zde přibližně 17 tisíc obyvatel.';
const ricanyRound = (options = {}) => {
    const item = byName('Říčany');
    const question = { type: 'name', title: 'Které je to místo?', showName: false, accepted: core.nameAnswers(item, []), answerLabel: item.n, placeholder: '',
        choices: choicesOf(['Písek', 'Kyjov', 'Mikulov', 'Říčany'], 'Říčany') };
    return core.composeRound({ item, ctx: zemepis, question, fetched: { ...core.processWikiText(RICANY_INTRO), fallback: false }, fallback: null,
        stableChoices: true, rng: core.createSeededRandom('ricany'), photoMasks: zemepis.photoMasks, textPhotos: zemepis.textPhotos, ...options });
};

test('pravidlo platí od dneška (2026-11-26)', () => {
    assert.equal(core.AGREEMENT_FROM, '2026-11-26');
    assert.ok(core.AGREEMENT_FROM < core.BARE_TEXT_FROM);
});

test('agreementClass: pomnožné názvy, rod v jednotném čísle, osoby', () => {
    for (const label of ['Říčany', 'Pardubice', 'Teplice', 'České Budějovice', 'Mariánské Lázně', 'Alpy', 'Vysoké Tatry', 'Krkonoše', 'Spojené státy americké', 'Filipíny', 'Seychely', 'Athény', 'Karlovy Vary']) {
        assert.equal(core.agreementClass(label), 'pl', label);
    }
    for (const label of ['Písek', 'Kyjov', 'Mikulov', 'Hradec Králové', 'Henry Ford', 'Jan Neruda']) assert.equal(core.agreementClass(label), 'm', label);
    for (const label of ['Praha', 'Plzeň', 'Paříž', 'Itálie', 'Gotika', 'Marie Curie-Skłodowská']) assert.equal(core.agreementClass(label), 'f', label);
    for (const label of ['Brno', 'Peru', 'Ústí nad Labem', 'Nové Město na Moravě', 'Rokoko']) assert.equal(core.agreementClass(label), 'n', label);
});

test('Říčany: před pravidlem „[***] jsou město…“ prozradí pomnožný název, po pravidle „[***] je město…“ a možnosti stejné', () => {
    const before = ricanyRound({ legacyAgreement: true });
    const after = ricanyRound();
    assert.match(before.texts.questionText, /^\[\*\*\*\] jsou město, které se nachází v okrese Praha-východ/);
    assert.equal(core.agreementTells(before.texts.questionText, before.question.choices).length, 1);
    assert.ok(core.agreementTells(before.texts.questionText, before.question.choices)[0].only, '„jsou“ sedí jen na Říčany');
    assert.match(after.texts.questionText, /^\[\*\*\*\] je město, které se nachází v okrese Praha-východ/);
    assert.deepEqual(core.agreementTells(after.texts.questionText, after.question.choices), []);
    assert.deepEqual(after.question.choices.map(choice => choice.label), before.question.choices.map(choice => choice.label), 'jen zobrazení: možnosti stejné');
    assert.deepEqual(after.question.choices.map(choice => choice.label), ['Písek', 'Kyjov', 'Mikulov', 'Říčany']);
});

test('neutralizeAgreement: množné číslo přísudku a příčestí za pomnožným názvem mezi jednotnými', () => {
    const choices = choicesOf(['Písek', 'Kyjov', 'Mikulov', 'Říčany'], 'Říčany');
    assert.equal(core.neutralizeAgreement('[***] byly založeny ve 13. století. [***] se nacházejí na řece.', choices), '[***] byl založen ve 13. století. [***] se nachází na řece.');
    assert.equal(core.neutralizeAgreement('Město leží u Prahy. [***] vznikly kolem roku 1200 a [***] mají 16 tisíc obyvatel.', choices),
        'Město leží u Prahy. [***] vznikl kolem roku 1200 a [***] má 16 tisíc obyvatel.');
    // Uprostřed věty (předmět, ne podmět) ani jinde se nic nemění
    assert.equal(core.neutralizeAgreement('Leží mezi městy [***] jsou blízko.', choices), 'Leží mezi městy [***] jsou blízko.');
    // Tvar, který sedí na většinu možností, zůstane
    assert.equal(core.neutralizeAgreement('[***] je město.', choices), '[***] je město.');
});

test('neutralizeAgreement: obráceně – jednotné číslo mezi většinou pomnožných názvů, a shoda bez prozrazení zůstane', () => {
    // Před NOUN_AGREEMENT_FROM (nouns: false) rozhodovala u spony se jmenným přísudkem většina možností; od něj tvar podle přísudku
    // (test „spona podle jmenného přísudku“ níž)
    const legacy = { nouns: false };
    assert.equal(core.neutralizeAgreement('[***] je město v jižních Čechách.', choicesOf(['Písek', 'Říčany', 'Pardubice', 'Teplice'], 'Písek'), legacy), '[***] jsou město v jižních Čechách.');
    // Dva a dva: tvar nesedí na víc možností než druhý, nemění se
    assert.equal(core.neutralizeAgreement('[***] jsou město.', choicesOf(['Písek', 'Kyjov', 'Pardubice', 'Říčany'], 'Říčany'), legacy), '[***] jsou město.');
    // Obecné množné číslo („Tygři jsou samotáři“) u názvu v jednotném čísle nic neprozradí: tvar na správnou možnost nesedí
    assert.equal(core.neutralizeAgreement('[***] jsou obvykle samotáři.', [{ label: 'Tygr', correct: true }, { label: 'Lev' }, { label: 'Gepard štíhlý' }, { label: 'Levhart obláčkový' }]),
        '[***] jsou obvykle samotáři.');
    // Nejistá třída možnosti: nic se nemění
    assert.equal(core.neutralizeAgreement('[***] jsou město.', [{ label: 'Říčany', correct: true }, { label: 'Písek' }, { label: '1984' }], legacy), '[***] jsou město.');
});

test('neutralizeAgreement: rod v minulém čase u míst, ne když ho nese jmenný přísudek, a ne u osob', () => {
    const praha = choicesOf(['Praha', 'Kyjov', 'Mikulov', 'Písek'], 'Praha');
    assert.equal(core.neutralizeAgreement('[***] byla založena v 9. století. [***] vznikla na Vltavě.', praha), '[***] byl založen v 9. století. [***] vznikl na Vltavě.');
    // „byla metropole“, „byla královská“: rod nese i následující slovo, přepis slovesa by nepomohl
    assert.equal(core.neutralizeAgreement('[***] byla metropole říše.', praha), '[***] byla metropole říše.');
    assert.equal(core.neutralizeAgreement('[***] byla královská rezidence.', praha), '[***] byla královská rezidence.');
    // Osoby: rod nese i podstatné jméno (vědkyně, herečka) – nemění se
    assert.equal(core.neutralizeAgreement('[***] byla v roce 1903 oceněna.', [{ label: 'Marie Curie-Skłodowská', correct: true }, { label: 'Albert Einstein' }, { label: 'Niels Bohr' }, { label: 'Max Planck' }]),
        '[***] byla v roce 1903 oceněna.');
    // Přítomný čas (je) se rodem neliší
    assert.equal(core.neutralizeAgreement('[***] je hlavní město.', praha), '[***] je hlavní město.');
});

// --- Spona podle jmenného přísudku (od NOUN_AGREEMENT_FROM) ---
// Hlášení: Kvíz dne, Film, „[***] jsou československý kriminální televizní seriál…“ mezi Byli jednou dva písaři, Hříšní lidé města
// pražského, 30 případů majora Zemana a Malým pitavalem z velkého města – sloveso v množném čísle u zakrytého názvu prozradilo
// pomnožný název. Třídy názvů děl jsou nejisté (30 případů…) nebo špatně (Hříšní lidé… = střední rod), proto většina možností nic
// neměnila; spona se teď shoduje se jmenným přísudkem (seriál), který vidí každý.
const film = loadContext('film');
const filmItem = (name) => film.items.find(item => item.n === name);
const filmChoices = (labels, correct) => labels.map(label => ({ id: (filmItem(label) || {}).q || label, label, correct: label === correct }));
const HRISNI_INTRO = 'Hříšní lidé města pražského jsou československý kriminální televizní seriál vzniklý v produkci Československé televize, která jej také '
    + 'v roce 1969 vysílala. Třináctidílný seriál je adaptací povídek Jiřího Marka ze sbírek Panoptikum starých kriminálních příběhů a Panoptikum '
    + 'hříšných lidí. Děj se odehrává kolem roku 1928. Natočil jej podle vlastního scénáře režisér Jiří Sequens. Vrchního policejního radu Vacátka '
    + 'ztvárnil Jaroslav Marvan.';
const REPORTED_SERIES = ['Byli jednou dva písaři', 'Hříšní lidé města pražského', '30 případů majora Zemana', 'Malý pitaval z velkého města'];
const hrisniRound = (options = {}) => {
    const item = filmItem('Hříšní lidé města pražského');
    const question = { type: 'name', title: 'Který seriál to je?', showName: false, accepted: core.nameAnswers(item, []), answerLabel: item.n, placeholder: '',
        choices: filmChoices(REPORTED_SERIES, item.n) };
    return core.composeRound({ item, ctx: film, question, fetched: { ...core.processWikiText(HRISNI_INTRO), fallback: false }, fallback: null,
        stableChoices: true, rng: core.createSeededRandom('hrisni'), photoMasks: {}, textPhotos: new Set(), ...options });
};
test('spona podle jmenného přísudku: platí od 23. 12. 2026', () => {
    assert.equal(core.NOUN_AGREEMENT_FROM, '2026-12-23');
    assert.ok(core.NOUN_AGREEMENT_FROM > core.AGREEMENT_FROM);
    // Třídy možností z hlášení: odhad z názvu je nejistý nebo špatně, proto dřív nic
    assert.equal(core.agreementClass('30 případů majora Zemana'), null);
    assert.notEqual(core.agreementClass('Hříšní lidé města pražského'), 'pl');
});

test('Hříšní lidé města pražského: před pravidlem „[***] jsou … seriál“, po něm „[***] je … seriál“, možnosti stejné', () => {
    const before = hrisniRound({ legacyNouns: true });
    const after = hrisniRound();
    assert.match(before.texts.questionText, /^\[\*\*\*\] jsou československý kriminální televizní seriál vzniklý v produkci/);
    assert.deepEqual(core.copulaTells(before.texts.questionText, before.question.choices), [{ verb: 'jsou', copula: 'je' }]);
    assert.match(after.texts.questionText, /^\[\*\*\*\] je československý kriminální televizní seriál vzniklý v produkci/);
    assert.deepEqual(core.copulaTells([after.texts.questionText, after.texts.moreText].join(' '), after.question.choices), []);
    assert.doesNotMatch(`${after.texts.questionText} ${after.texts.moreText}`, /\[\*\*\*\] (?:jsou|byli|byly)\b/u);
    assert.deepEqual(after.question.choices.map(choice => choice.label), before.question.choices.map(choice => choice.label), 'jen zobrazení: možnosti stejné');
    assert.deepEqual(after.question.choices.map(choice => choice.label), REPORTED_SERIES);
});

test('nominalClass: jmenný přísudek v jednotném čísle s rodem, jinak null', () => {
    const cases = {
        ' československý kriminální televizní seriál vzniklý v produkci': 'm', ' britsko-americký film z roku 1990': 'm', ' kantáta od Carla Orffa': 'f',
        ' česká rocková skupina': 'f', ' zábavný televizní pořad': 'm', ' jedna z disciplín': 'f', ' jeden z nejznámějších': 'm', ' souostroví v Atlantiku': 'n',
        ' historické území v Malé Asii': 'n', ' dnes městská část': 'f', ' americký sci-fi film': 'm', ' hlavní město': 'n', ' metropole říše': 'f',
        ' humoristická fantasy kniha Terryho Pratchetta': 'f', ' americká televizní talk show': 'f', ' próza českého spisovatele': 'f',
        // Množné číslo, trpné příčestí, 7. pád, přídavné jméno bez podstatného, nic jistého
        ' americké komedie': null, ' česká města': null, ' dcery Forkyna': null, ' obvykle samotáři': null, ' založeny ve 13. století': null,
        ' známí jako': null, ' jedním z nejznámějších': null, ' označení užívaná pro stát': null, ' v roce 1990': null, ' pár kilometrů': null, '': null
    };
    for (const [rest, expected] of Object.entries(cases)) assert.equal(core.nominalClass(rest), expected, rest);
});

test('neutralizeAgreement: spona podle jmenného přísudku u názvů děl, nejistých i špatně odhadnutých', () => {
    const series = filmChoices(REPORTED_SERIES, 'Hříšní lidé města pražského');
    const reported = '[***] jsou československý kriminální televizní seriál. Natočil jej podle vlastního scénáře režisér Jiří Sequens.';
    assert.equal(core.neutralizeAgreement(reported, series), '[***] je československý kriminální televizní seriál. Natočil jej podle vlastního scénáře režisér Jiří Sequens.');
    // Před NOUN_AGREEMENT_FROM beze změny (třída 30 případů… nejistá)
    assert.equal(core.neutralizeAgreement(reported, series, { nouns: false }), reported);
    // Třídy jisté, ale špatně (Vratné lahve = ženský rod, Účastníci zájezdu = střední): tvar z textu na správnou nesedí
    const lahve = filmChoices(['Účastníci zájezdu', 'Občanský průkaz', 'Vratné lahve', 'Jak se krotí krokodýli'], 'Vratné lahve');
    assert.equal(core.neutralizeAgreement('[***] jsou český film režiséra Jana Svěráka.', lahve), '[***] je český film režiséra Jana Svěráka.');
    assert.equal(core.neutralizeAgreement('[***] jsou kantáta od německého skladatele.', [{ label: 'Carmina Burana', correct: true }, { label: 'Pro Elišku' }, { label: 'Bolero' }, { label: 'Mesiáš' }]),
        '[***] je kantáta od německého skladatele.');
    // Rod v minulém čase: „byla … pořad“ mezi pořady různého rodu prozradil jediný ženský název
    const sarada = filmChoices(['Šaráda', 'Hogo Fogo', 'Televarieté', 'Veselé příhody z natáčení'], 'Šaráda');
    assert.equal(core.neutralizeAgreement('[***] byla zábavný televizní pořad s hlavními protagonisty.', sarada), '[***] byl zábavný televizní pořad s hlavními protagonisty.');
    assert.equal(core.neutralizeAgreement('[***] byli britsko-americký film.', lahve), '[***] byl britsko-americký film.');
    // Spona, která se se jmenným přísudkem už shoduje, zůstane (většina možností ji nepřepíše na „jsou … film“)
    const poupata = [{ label: 'Poupata', correct: true }, { label: 'Líbánky' }, { label: 'Sněženky a machři po 25 letech' }, { label: 'Hezké chvilky bez záruky' }];
    assert.equal(core.neutralizeAgreement('[***] je český film z roku 2011.', poupata), '[***] je český film z roku 2011.');
    assert.equal(core.neutralizeAgreement('[***] je český film z roku 2011.', poupata, { nouns: false }), '[***] jsou český film z roku 2011.');
});

test('neutralizeAgreement: přísudek v 7. pádě jednotného čísla jen v přítomném čase („[***] jsou epistolárním románem“ → „je“)', () => {
    const novels = choicesOf(['Nebezpečné známosti', 'Chrám Matky Boží v Paříži', 'Manon Lescaut', 'Cesta kolem světa za osmdesát dní'], 'Nebezpečné známosti');
    assert.equal(core.neutralizeAgreement('[***] jsou epistolárním románem francouzského spisovatele.', novels), '[***] je epistolárním románem francouzského spisovatele.');
    const plays = choicesOf(['Hráči', 'Ženitba', 'Petrohradské povídky', 'Revizor'], 'Hráči');
    assert.equal(core.neutralizeAgreement('[***] jsou jednou ze tří dokončených divadelních her.', plays), '[***] je jednou ze tří dokončených divadelních her.');
    assert.equal(core.neutralizeAgreement('[***] jsou součástí sbírky povídek.', plays), '[***] je součástí sbírky povídek.');
    // Množné číslo přísudku, příslovce a minulý čas: beze změny (v minulém čase dál většina možností)
    assert.equal(core.nominalCopula({ kind: 'present', own: 'pl' }, ' hlavními městy'), null);
    assert.equal(core.nominalCopula({ kind: 'present', own: 'pl' }, ' celkem tři ostrovy'), null);
    assert.equal(core.nominalCopula({ kind: 'past', own: 'pl' }, ' čtenářským klubem'), null);
});

test('copulaTells: spona, která jistě nesedí na všechny možnosti', () => {
    const sarada = filmChoices(['Šaráda', 'Hogo Fogo', 'Televarieté', 'Veselé příhody z natáčení'], 'Šaráda');
    assert.deepEqual(core.copulaTells('[***] byla zábavný televizní pořad. [***] je pořad.', sarada), [{ verb: 'byla', copula: 'byl' }]);
    // Jistě sedí na všechny (pomnožná pohoří), přísudek se sponou souhlasí, nebo jmenný přísudek není: nic
    assert.deepEqual(core.copulaTells('[***] jsou pohoří.', choicesOf(['Tatry', 'Západní Karpaty', 'Beskydy', 'Slezské Beskydy'], 'Tatry')), []);
    assert.deepEqual(core.copulaTells('[***] byl zábavný pořad. [***] byla vysílána v letech 1990–1996.', sarada), []);
});

test('neutralizeAgreement: spona podle jmenného přísudku nezmění, co nic neprozradí, a nerozbije místa ani osoby', () => {
    // Pomnožná pohoří mezi pomnožnými: „jsou“ jistě sedí na všechny možnosti, zůstane
    const tatry = choicesOf(['Tatry', 'Západní Karpaty', 'Beskydy', 'Slezské Beskydy'], 'Tatry');
    assert.equal(core.neutralizeAgreement('[***] jsou pohoří na severu Slovenska.', tatry), '[***] jsou pohoří na severu Slovenska.');
    // Místa: Říčany mezi jednotnými názvy dál „je město“, Písek mezi pomnožnými zůstane „je město“ (dřív „jsou město“)
    assert.equal(core.neutralizeAgreement('[***] jsou město v okrese Praha-východ.', choicesOf(['Písek', 'Kyjov', 'Mikulov', 'Říčany'], 'Říčany')), '[***] je město v okrese Praha-východ.');
    assert.equal(core.neutralizeAgreement('[***] je město v jižních Čechách.', choicesOf(['Písek', 'Říčany', 'Pardubice', 'Teplice'], 'Písek')), '[***] je město v jižních Čechách.');
    assert.equal(core.neutralizeAgreement('[***] jsou město.', choicesOf(['Písek', 'Kyjov', 'Pardubice', 'Říčany'], 'Říčany')), '[***] je město.');
    // Bez jmenného přísudku dál většina možností (trpné příčestí, sloveso)
    assert.equal(core.neutralizeAgreement('[***] byly založeny ve 13. století.', choicesOf(['Písek', 'Kyjov', 'Mikulov', 'Říčany'], 'Říčany')), '[***] byl založen ve 13. století.');
    // Množné číslo přísudku a obecné množné číslo zůstanou
    const tygr = [{ label: 'Tygr', correct: true }, { label: 'Lev' }, { label: 'Gepard štíhlý' }, { label: 'Levhart obláčkový' }];
    assert.equal(core.neutralizeAgreement('[***] jsou obvykle samotáři.', tygr), '[***] jsou obvykle samotáři.');
    assert.equal(core.neutralizeAgreement('[***] jsou označení užívaná pro státní útvar.', [{ label: 'Vichistická Francie', correct: true }, { label: 'Mandžukuo' }, { label: 'Polské království' }]),
        '[***] jsou označení užívaná pro státní útvar.');
    // Osoby: spona se jmenným přísudkem shoduje sama (byla česká herečka, byl americký herec)
    const persons = [{ label: 'Marie Curie-Skłodowská', correct: true }, { label: 'Albert Einstein' }, { label: 'Niels Bohr' }, { label: 'Max Planck' }];
    assert.equal(core.neutralizeAgreement('[***] byla polská fyzička a chemička.', persons), '[***] byla polská fyzička a chemička.');
    assert.equal(core.neutralizeAgreement('[***] byl německý fyzik.', [{ label: 'Max Planck', correct: true }, { label: 'Marie Curie-Skłodowská' }, { label: 'Lise Meitnerová' }]),
        '[***] byl německý fyzik.');
});

// Vzorek úvodů všech témat (tests/wiki-intros.json): úvody se sponou za názvem v jiném tvaru než jmenný přísudek („Vratné lahve jsou
// český film“, „Carmina Burana jsou kantáta“) se sestaví jako otázka na název (možnosti jako v aplikaci) před pravidlem a po něm
test('vzorek úvodů všech témat: od NOUN_AGREEMENT_FROM žádná spona proti jmennému přísudku za zakrytým názvem', () => {
    const P = require('./pipeline.js');
    const LEAD = /^[^.]{1,150}?\s(jsou|byla|bylo|byli|byly)\s(.*)$/su;
    const before = [];
    const after = [];
    for (const [key, entry] of Object.entries(P.loadIntros())) {
        const [topicId, id] = key.split(':');
        if (!P.TOPIC_IDS.includes(topicId)) continue;
        const lead = LEAD.exec(entry.extract || '');
        const copula = lead && core.nominalCopula({ kind: lead[1] === 'jsou' ? 'present' : 'past', own: null }, ` ${lead[2]}`);
        if (!copula || copula === lead[1]) continue;
        const ctx = P.loadContext(topicId);
        const item = ctx.byId.get(id);
        if (!item) continue;
        const [question] = P.questionsFor(ctx, item);
        const round = (legacyNouns) => {
            const composed = core.composeRound({ item, ctx, question: { ...question, choices: question.choices.map(choice => ({ ...choice })) },
                fetched: { ...core.processWikiText(entry.extract), fallback: false }, fallback: null, stableChoices: true, rng: core.createSeededRandom(key),
                photoMasks: {}, textPhotos: new Set(), legacyNouns });
            return { visible: [composed.texts.questionText, composed.texts.moreText].filter(Boolean).join(' '), choices: composed.question.choices };
        };
        const old = round(true);
        if (core.copulaTells(old.visible, old.choices).length) before.push(item.n);
        const now = round(false);
        if (core.copulaTells(now.visible, now.choices).length) after.push(`${item.n}: ${now.visible.slice(0, 80)}`);
    }
    assert.ok(before.includes('Vratné lahve') && before.includes('Carmina Burana'), before.join(', '));
    assert.deepEqual(after, []);
});
