// Odpověď se nesmí prozradit v popisu ani v nápovědách: zakrývají se všechny tvary jména (skloňování, přepisy, rodná jména).
// Jedna společná funkce (maskLeaks v quiz-core.js) pro všechna témata a druhy otázek; test na skutečných datech všech témat
// používá vzorek úvodů článků české Wikipedie (tests/wiki-intros.json).
const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../quiz-core.js');
const P = require('./pipeline.js');

// Zbytky jména po zakrytí: slova, která po odstranění diakritiky začínají jedním z kmenů
const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const stems = (text, list) => list.filter(stem => plain(text).includes(stem));

test('krátké příjmení se zakryje i ve skloněném tvaru: Poe, Poea, Poeovi, Poeova', () => {
    const names = ['Edgar Allan Poe'];
    const text = 'Havran je jedna z nejznámějších básní významného amerického básníka Edgara Allana Poea. Poeovi přinesla slávu; Poeova báseň vyšla roku 1845.';
    const masked = core.maskLeaks(text, names, { lead: true });
    assert.deepEqual(stems(masked, ['poe']), [], masked);
    assert.match(masked, /^Havran je jedna z nejznámějších básní/);
    // Běžná slova podobná krátkému jménu zůstanou (poezie, poetika, Poznaň)
    assert.equal(core.maskLeaks('Poezie, poetika a Poznaň.', names), 'Poezie, poetika a Poznaň.');
    // Starý postup (jen zakrytí názvu) skloněné příjmení nechal
    assert.match(core.censorName(text, 'Edgar Allan Poe'), /Poea/);
});

test('všechny zápisy jména: Beneš = Beneș = Benes = Benesch, rodná jména a řada jmen', () => {
    const names = ['Carol Benesch'];
    const text = 'Benesch, Carol Benesch (také Carol Beneș nebo Carol Beneš) byl architekt. Karl Benesch Böhnich se narodil v Bukurešti, rodným jménem Karl Böhnich, německy Karl Benesch.';
    const masked = core.maskLeaks(text, names, { lead: true });
    assert.deepEqual(stems(masked, ['benes', 'carol', 'karl', 'bohnich']), [], masked);
    assert.match(masked, /byl architekt\./);
    assert.match(masked, /se narodil v Bukurešti/);
    // Opačně: v datech Beneš, v textu Benesch a Beneș
    const reversed = core.maskLeaks('Rodák Carol Benesch a Beneș.', ['Karel Beneš']);
    assert.deepEqual(stems(reversed, ['benes']), [], reversed);
    // Německé přepisy přehlásek a psaní bez diakritiky
    assert.deepEqual(stems(core.maskLeaks('Mueller i Müller a Muller.', ['Müller']), ['mu']), []);
    assert.deepEqual(stems(core.maskLeaks('Antonin Dvorak, Dvořák, Dvořákovi.', ['Antonín Dvořák']), ['dvor', 'anton']), []);
});

test('zakrývání nešetří běžná slova ani to, co hráč vidí v zadání', () => {
    // Obecná slova názvu zůstanou (park, řeka), římské číslice a předložky také
    const generic = (word) => ['park', 'národní'].includes(word.toLowerCase());
    assert.equal(core.maskLeaks('Národní park Šumava leží v Česku.', ['Národní park Šumava'], { isGeneric: generic }), 'Národní park [***] leží v Česku.');
    // Malé slovo ve víceslovném názvu je přívlastek: hudební skladatel zůstane, i když je odpovědí „hudební romantismus“
    assert.equal(core.maskLeaks('Byl to hudební skladatel romantismu.', ['hudební romantismus', 'romantismus']), 'Byl to hudební skladatel romantismu.');
    // Název díla vidí hráč v zadání (Kdo to napsal? Havran) a nezakrývá se
    // (dvě zakrytá místa oddělená jen čárkou jsou jeden blok)
    assert.equal(core.maskLeaks('Havran Poeův, Poe.', ['Edgar Allan Poe'], { keep: ['Havran'] }), 'Havran [***].');
    assert.equal(core.maskLeaks('Havran Poeův je slavný, Poe ho psal.', ['Edgar Allan Poe'], { keep: ['Havran'] }), 'Havran [***] je slavný, [***] ho psal.');
    assert.equal(core.maskLeaks('Havran je báseň.', ['Havran'], { keep: ['Havran'] }), 'Havran je báseň.');
    // Název série vedle autora se nezakryje (jen jména v řadě na začátku úvodu)
    assert.equal(core.maskLeaks('Kniha Letopisy Narnie Lewise.', ['Clive Staples Lewis']), 'Kniha Letopisy Narnie [***].');
    // Jiné osoby s příbuzným jménem nezmizí s ostatními větami: Nobelovu cenu zůstane
    assert.equal(core.maskLeaks('Se svým manželem Frédéricem Joliotem získala Nobelovu cenu.', ['Irène Joliot-Curie']), 'Se svým manželem Frédéricem [***] získala Nobelovu cenu.');
});

test('slova v popisu, která prozrazují odpověď, najde findLeaks', () => {
    assert.deepEqual(core.findLeaks('Poprvé vydal Poea roku 1845.', ['Edgar Allan Poe']).map(leak => leak.word), ['Poea']);
    assert.deepEqual(core.findLeaks('Dílo vyšlo v Praze.', ['Edgar Allan Poe']), []);
    // Fakt s odpovědí se jako nápověda nenabídne
    assert.equal(core.factRevealsAnswer({ label: 'Autor', value: 'Edgara Allana Poea' }, ['Edgar Allan Poe']), true);
    assert.equal(core.factRevealsAnswer({ label: 'Rok', value: '1845' }, ['Edgar Allan Poe']), false);
});

// Skutečná položka a zvláštní otázka tématu: u díla se ptá na autora, popis nesmí obsahovat žádný tvar jména autora
test('otázka „Kdo to napsal?“: autor se zakryje i ve skloněném tvaru, název díla zůstane', () => {
    const ctx = P.loadContext('literatura');
    const item = ctx.items.find(other => other.n === 'Havran');
    assert.ok(item);
    const question = P.questionsFor(ctx, item).find(q => q.type === 'author');
    assert.ok(question, 'Havran má otázku na autora');
    const extract = 'Havran je jedna z nejznámějších básní významného amerického básníka Edgara Allana Poea. Poprvé byla vydána 29. ledna 1845 v novinách New York Evening Mirror.';
    const texts = P.textsFor(ctx, item, question, extract);
    assert.deepEqual(stems(texts.questionText, ['poe']), [], texts.questionText);
    assert.match(texts.questionText, /^Havran je jedna z nejznámějších básní/);
    // Starý postup skloněné příjmení nechal
    assert.deepEqual(stems(P.legacyTextsFor(ctx, item, question, extract).questionText, ['poe']), ['poe']);
});

test('otázka na osobu: všechny tvary jména architekta, i rodné jméno', () => {
    const base = P.loadContext('architektura');
    const item = { q: 'Q999990', t: 'Carol Benesch', n: 'Carol Benesch', c: 'architekti', k: 0, ty: 'architekt', sx: 'm', d: 'rumunský architekt', f: { born: 1822, died: 1896, land: 'Rumunsko', y: 1860 } };
    const ctx = { ...base, items: [...base.items, item], genericWords: undefined, itemNames: undefined };
    const question = { type: 'name', title: 'Kdo to je?', showName: false, choices: [{ id: item.q, label: item.n, correct: true }], accepted: core.nameAnswers(item, []), answerLabel: item.n };
    const extract = 'Carol Benesch (Karl Böhnich Benesch) byl rumunský architekt. Narodil se jako Karl Benesch Böhnich ve Vídni, v Rumunsku používal jméno Carol Beneș. Je podepsán jako Benesch, Carol.';
    const texts = P.textsFor(ctx, item, question, extract);
    assert.deepEqual(stems(`${texts.questionText} ${texts.moreText}`, ['benes', 'carol', 'karl', 'bohnich']), [], `${texts.questionText} | ${texts.moreText}`);
    assert.match(texts.questionText, /byl rumunský architekt/);
});

test('popis, který je po zakrytí skoro samá mezera, se zahodí', () => {
    const ctx = P.loadContext('film');
    const item = ctx.items.find(other => other.n === 'Kmotr');
    const question = P.questionsFor(ctx, item)[0];
    const texts = core.buildQuestionTexts(item, ctx, question, { description: 'Kmotr Kmotr Kmotr Kmotr.', more: '', funFacts: [] });
    assert.equal(texts.questionText, '');
});

// --- Vlastnost na všech tématech: v zobrazeném popisu, dalších větách ani faktech nápověd není žádný token odpovědi ---
test('všechna témata: popis ani nápovědy neobsahují žádné slovo odpovědi (skutečné úvody Wikipedie)', () => {
    // Každý třetí článek vzorku (celý vzorek ověřuje skript při přípravě testu; tady kvůli rychlosti)
    const intros = P.loadIntros();
    let questions = 0;
    const failures = [];
    for (const [key, entry] of Object.entries(intros).filter((_, index) => index % 3 === 0)) {
        const [topicId, qid] = key.split(':');
        const ctx = P.loadContext(topicId);
        const item = ctx.byId.get(qid);
        if (!item) continue;
        for (const question of P.questionsFor(ctx, item)) {
            questions++;
            const shown = P.shownTextFor(ctx, item, question);
            const texts = P.textsFor(ctx, item, question, entry.extract);
            for (const [kind, text] of [['popis', texts.questionText], ['další věty', texts.moreText], ...texts.facts.map(fact => [`fakt ${fact.label}`, fact.value])]) {
                const leaked = P.leakedWords(text, texts.names, ctx, shown);
                if (leaked.length) failures.push(`${item.n} [${question.type}] ${kind}: ${leaked.join(', ')} – ${text}`);
            }
        }
    }
    assert.ok(questions >= 500, `vzorek má jen ${questions} otázek`);
    assert.deepEqual(failures.slice(0, 5), [], `${failures.length} úniků z ${questions} otázek`);
});

test('starý postup měl v tomto vzorku netěsnosti, nový žádné', () => {
    const intros = P.loadIntros();
    // Jen osoby a díla (tam odpověď prozrazují tvary jména nejčastěji); starý postup má v tomto vzorku netěsnosti, nový žádné
    let legacy = 0;
    let current = 0;
    for (const [key, entry] of Object.entries(intros).filter((_, index) => index % 2 === 0)) {
        const [topicId, qid] = key.split(':');
        if (!['literatura', 'hudba', 'sport', 'umeni'].includes(topicId)) continue;
        const ctx = P.loadContext(topicId);
        const item = ctx.byId.get(qid);
        if (!item) continue;
        for (const question of P.questionsFor(ctx, item)) {
            const shown = P.shownTextFor(ctx, item, question);
            const old = P.legacyTextsFor(ctx, item, question, entry.extract);
            const now = P.textsFor(ctx, item, question, entry.extract);
            if (P.leakedWords(old.questionText, old.names, ctx, shown).length) legacy++;
            if (P.leakedWords(now.questionText, now.names, ctx, shown).length) current++;
        }
    }
    assert.ok(legacy > 0, 'starý postup má ve vzorku aspoň jednu netěsnost (Poea u Havrana, sportovci…)');
    assert.equal(current, 0);
});

// --- Dobývání a hlavní hra: podmět úvodu je název, jiné názvy a původní jazyk, obecná slova druhu zůstanou ---
// Otázka „Co je to?“ se čtyřmi danými možnostmi (jako app.js createRoundData s options.wrong) a popis z daného úvodu článku
const describe = (topicId, qid, wrongIds, extract) => {
    const ctx = P.loadContext(topicId);
    const item = ctx.byId.get(qid);
    const others = wrongIds.map(id => ctx.byId.get(id));
    const category = P.categoryOf(ctx.topic, item.c);
    const question = { type: 'name', title: category.question || ctx.topic.words.question, showName: false, answerLabel: item.n,
        choices: [item, ...others].map(other => ({ id: other.q, label: other.n, correct: other === item })), accepted: [item.n] };
    const { questionText, moreText } = core.buildQuestionTexts(item, ctx, question, core.processWikiText(extract));
    return `${questionText} ${moreText}`.trim();
};

test('podmět úvodní věty je název: jeden blok i s „nebo také“ a původním názvem, „fotbalový stadion“ zůstane čitelný (Městský stadion v Poznani)', () => {
    // Skutečná otázka z Dobývání (Polsko): Městský stadion v Poznani | Městský stadion ve Vratislavi | PGE Arena | Slezský stadion
    const wrong = ['Q188706', 'Q182385', 'Q599592'];
    const text = 'Stadion Miejski nebo také INEA Stadion je fotbalový stadion v Poznani. Na tomto stadionu hraje své domácí zápasy polský fotbalový klub Lech Poznań.';
    assert.equal(describe('sport', 'Q188699', wrong, text),
        '[***] je fotbalový stadion [***]. Na tomto stadionu hraje své domácí zápasy polský fotbalový klub Lech [***].');
    // Úvod z Wikipedie i se závorkou (česky …) a dalšími větami: Miejski, INEA ani Poznań nikde, žádné „[***] [***]“
    const article = describe('sport', 'Q188699', wrong, 'Stadion Miejski (česky Městský stadion) nebo také INEA Stadion je fotbalový stadion v Poznani. Na tomto stadionu hraje své domácí zápasy polský fotbalový klub Lech Poznań. Rekordní návštěva byla v roce 1984 při zápase Lech Poznań – Widzew Łódź, kdy přišlo 45 000 diváků.');
    assert.match(article, /^\[\*\*\*\] je fotbalový stadion/);
    assert.doesNotMatch(article, /Miejski|INEA|Pozna|fotbalový \[\*\*\*\]|\[\*\*\*\]\s+\[\*\*\*\]/);
    // Původní název dál v textu se zakryje, obecné „Stadion“ ne
    const later = describe('sport', 'Q188699', wrong, 'Stadion Miejski nebo také INEA Stadion je fotbalový stadion v Poznani. Miejski byl otevřen v osmdesátých letech a INEA ho později přejmenovala. Stadion leží blízko řeky Warty.');
    assert.doesNotMatch(later, /Miejski|INEA/, later);
    assert.match(later, /Stadion leží blízko řeky Warty/, later);
});

test('jiné názvy odpovědi: katedrála (německy …), osobnost s přezdívkou a rodným jménem, řeka (latinsky …)', () => {
    // Katedrála svatého Petra v Kolíně nad Rýnem | v Řezně | Neuschwanstein | Katedrála svatého Víta v Praze
    const dom = describe('architektura', 'Q4176', ['Q280268', 'Q4152', 'Q5949'], 'Katedrála svatého Petra (německy Kölner Dom, krátce Kolínský dóm) je gotická katedrála v Kolíně nad Rýnem a sídlo kolínského arcibiskupa. Stojí na západním břehu Rýna. Kölner Dom patří k nejnavštěvovanějším památkám Německa.');
    // Úvod má po zakrytí čtyři [***] (MAX_DESCRIPTION_MASKS): hra místo něj ukáže krátký popis z Wikidat, tady (bez něj) žádný
    assert.ok(dom === '' || /^\[\*\*\*\] je gotická katedrála/.test(dom), dom);
    assert.doesNotMatch(dom, /Kölner|Kolín|kolín|Rýn/, dom);
    // Pelé | Neymar | Ronaldo | Ronaldinho: přezdívka je název, vlastní jméno se zakryje i dál v textu
    const pele = describe('sport', 'Q12897', ['Q142794', 'Q529207', 'Q39444'], 'Pelé, vlastním jménem Edson Arantes do Nascimento, byl brazilský fotbalista, který je často označován jako nejlepší fotbalista všech dob. Edson Arantes se narodil v Três Corações.');
    assert.match(pele, /^\[\*\*\*\] byl brazilský fotbalista/, pele);
    assert.doesNotMatch(pele, /Edson|Arantes|Nascimento|Pel/, pele);
    // Přezdívka dál v textu (úvody z Wikipedie): za čárkou ve větě se zakrytou odpovědí a ve větě bez podmětu; „oblast zvaná Arkádie“ ne
    const intro = (key) => P.loadIntros()[key].extract;
    const korbut = describe('sport', 'Q221575', ['Q10118', 'Q23448791', 'Q210879'], intro('sport:Q221575'));
    assert.match(korbut, /Byla často přezdívána \[\*\*\*\]\./, korbut);
    assert.doesNotMatch(korbut, /Vrabec|Minsk/, korbut);
    const pantani = describe('sport', 'Q273860', ['Q219912', 'Q155010', 'Q312322'], intro('sport:Q273860'));
    assert.match(pantani, /^\[\*\*\*\] byl italský profesionální cyklista, přezdívaný \[\*\*\*\]\./, pantani);
    const goat = describe('sport', 'Q7520267', ['Q10118', 'Q23448791', 'Q210879'], 'Simone Arianne Bilesová je americká sportovní gymnastka. Získala rovněž přezdívku G.O.A.T., z anglického „Greatest Of All Time“.');
    assert.match(goat, /Získala rovněž přezdívku \[\*\*\*\], z anglického/, goat);
    assert.equal(core.hideAnswer('[***] je nymfa. Žila v jižní oblasti Řecka zvané Arkádie.', { type: 'name', choices: [] }, { n: 'Pleione', t: 'Pleione' }, P.loadContext('mytologie')),
        '[***] je nymfa. Žila v jižní oblasti Řecka zvané Arkádie.');
    // Dlouhý podmět se všemi podobami jména je jeden blok (John Fitzgerald Kennedy, známý jako John F. Kennedy, J. F. Kennedy, Jack Kennedy či JFK)
    const jfk = describe('historie', 'Q9696', [], intro('historie:Q9696'));
    assert.match(jfk, /^\[\*\*\*\] byl americký politik/, jfk);
    assert.doesNotMatch(jfk, /JFK|Jack|Kennedy/, jfk);
    // Ferenc Puskás: přezdívka, maďarské pořadí jména a rodné jméno v závorce
    const puskas = describe('sport', 'Q482931', ['Q233572', 'Q667655', 'Q12897'], 'Ferenc Puskás, přezdívaný Cválající major (maďarsky Puskás Ferenc, rozený Purczeld Ferenc), byl maďarský fotbalista a trenér. Purczeld začínal v Kispestu.');
    assert.match(puskas, /^\[\*\*\*\] byl maďarský fotbalista a trenér/, puskas);
    assert.doesNotMatch(puskas, /Puskás|Purczeld|Ferenc|Cválající/, puskas);
    // Visla | Odra | Varta | Západní Bug: polský, německý a latinský název ze závorky zakrytý v celém textu, „řeka“ zůstane
    const visla = describe('zemepis', 'Q548', ['Q552', 'Q201823', 'Q156237'], 'Visla (polsky Wisła, německy Weichsel, latinsky Vistula) je nejdůležitější a nejdelší řeka v Polsku. Do Baltského moře se Wisła vlévá u Gdaňsku. Římané ji nazývali Vistula, Němci Weichsel.');
    assert.match(visla, /^\[\*\*\*\] je nejdůležitější a nejdelší řeka v Polsku/, visla);
    assert.doesNotMatch(visla, /Wis|Weichsel|Vistul/, visla);
});

test('podmět úvodu: druh před názvem zůstane, popisná přístavka také, věta s dalším slovesem se nezakryje celá; pojistka slov odpovědi', () => {
    assert.equal(core.leadSubject('Vlajka Ghany je list o poměru stran 2:3.', ['Ghana', 'Vlajka Ghany'], { label: 'Ghana' }).text, 'Vlajka [***] je list o poměru stran 2:3.');
    assert.equal(core.leadSubject('Vltava, nejdelší česká řeka, je řeka v Čechách.', ['Vltava']).text, '[***], nejdelší česká řeka, je řeka v Čechách.');
    assert.equal(core.leadSubject('Ladislav Pohrobek, nebo Holec z rodu Habsburků, byl český král.', ['Ladislav Pohrobek']).text, '[***] byl český král.');
    assert.equal(core.leadSubject('Ghana je stát.', ['Ghana']).text, '[***] je stát.');
    // Podmět bez názvu, s jiným slovesem nebo předložkou na začátku se nechá na běžném zakrývání
    assert.equal(core.leadSubject('Alexandrit patří mezi nejcennější drahokamy a je varietou chryzoberylu.', ['Alexandrit']), null);
    assert.equal(core.leadSubject('Nejvyšší horou Česka je Sněžka.', ['Sněžka']), null);
    assert.equal(core.leadSubject('V Poznani je fotbalový stadion.', ['Městský stadion v Poznani']), null);
    // Další názvy ze závorky úvodu (processWikiText): jen se značkou jazyka nebo jiného názvu, bez dat
    assert.deepEqual(core.processWikiText('Visla (polsky Wisła, německy Weichsel, latinsky Vistula) je nejdelší řeka v Polsku.').aliases, ['Wisła', 'Weichsel', 'Vistula']);
    assert.deepEqual(core.processWikiText('Ferenc Puskás (1. dubna 1927 Budapešť – 17. listopadu 2006 Budapešť) byl maďarský fotbalista.').aliases, []);
    // Pojistka: slovo správné možnosti, které nesprávné nemají, v textu nezůstane ani v jiném pádě (v Kolíně → Kolína, nad Rýnem → Rýna)
    const choices = [{ label: 'Katedrála svatého Petra v Kolíně nad Rýnem', correct: true }, { label: 'Katedrála svatého Petra v Řezně' }, { label: 'Neuschwanstein' }, { label: 'Katedrála svatého Víta v Praze' }];
    assert.equal(core.sealAnswerWords('Katedrála svatého Petra stojí blízko Rýna. Je sídlem kolínského arcibiskupa.', choices, { isGeneric: (word) => core.isGenericWord(word) }),
        'Katedrála svatého Petra stojí blízko [***]. Je sídlem [***] arcibiskupa.');
    // Nezávislá kontrola po zakrytí (Dobývání: jinak fakta nebo místní otázka): tvary výrazných slov správné možnosti, ne obecná slova,
    // slova nesprávných možností, slova zadání ani běžná slova se stejným začátkem malým písmenem (poznat u Poznaně)
    const isGeneric = (word) => core.isGenericWord(word);
    const stadium = [{ label: 'Městský stadion v Poznani', correct: true }, { label: 'Městský stadion ve Vratislavi' }, { label: 'PGE Arena' }, { label: 'Slezský stadion' }];
    assert.deepEqual(core.answerWordsLeft('[***] je fotbalový stadion [***]. Hraje tu Lech Poznań a poznaňští fanoušci ho poznají zdaleka.', stadium, { isGeneric }), ['Poznań', 'poznaňští']);
    assert.deepEqual(core.answerWordsLeft('[***] je fotbalový stadion [***]. Městský stadion je poznat zdaleka.', stadium, { isGeneric }), []);
    assert.deepEqual(core.answerWordsLeft('Stojí na západním břehu Rýna, v Kolíně. Je sídlem kolínského arcibiskupa.', choices, { isGeneric }), ['Rýna', 'Kolíně', 'kolínského']);
    assert.deepEqual(core.answerWordsLeft('Stojí na západním břehu Rýna.', choices, { isGeneric, keep: ['Která stavba stojí blízko Rýna?'] }), []);
    assert.deepEqual(core.answerWordsLeft(describe('sport', 'Q188699', ['Q188706', 'Q182385', 'Q599592'], 'Stadion Miejski nebo také INEA Stadion je fotbalový stadion v Poznani. Na tomto stadionu hraje své domácí zápasy polský fotbalový klub Lech Poznań.'), stadium, { isGeneric }), []);
    // Stejná pojistka i ve společném sestavení otázky (buildQuestionTexts → leakFreeText) pro hlavní hru, Bosse, Bleskovku, Přežití,
    // Kvíz dne, výzvy a Tajemnou otázku: text, ve kterém kontrola něco najde, se neukáže vůbec (otázku nesou fakta a nápovědy)
    const sport = P.loadContext('sport');
    const arena = sport.byId.get('Q188699');
    const arenaQuestion = { type: 'name', title: 'Které sportoviště to je?', showName: false, answerLabel: arena.n,
        choices: [arena, ...['Q188706', 'Q182385', 'Q599592'].map(id => sport.byId.get(id))].map(other => ({ id: other.q, label: other.n, correct: other === arena })) };
    assert.equal(core.leakFreeText('[***] je fotbalový stadion. Hrají tu poznaňští fotbalisté.', arenaQuestion, arena, sport), '');
    assert.equal(core.leakFreeText('[***] je fotbalový stadion [***].', arenaQuestion, arena, sport), '[***] je fotbalový stadion [***].');
    assert.equal(core.leakFreeText('', arenaQuestion, arena, sport), '');
    // Otázka bez možností (na mapě) pojistku nepotřebuje
    assert.equal(core.leakFreeText('Hrají tu poznaňští fotbalisté.', { ...arenaQuestion, choices: undefined }, arena, sport), 'Hrají tu poznaňští fotbalisté.');
});

// --- Víc z úvodu článku přímo v otázce (buildQuestionTexts, rich): další věty zakryté jako popis, odpověď je ukáže celé ---
test('bohatší otázka: další věty úvodu v otázce zakryté, věty s údaji z Fakt se přeskočí, nápověda Další věty dostane zbytek', () => {
    const ctx = P.loadContext('fyzika');
    const item = ctx.byId.get('Q8750');
    const question = { type: 'name', title: 'Kdo je to?', showName: false, answerLabel: item.n, accepted: [item.n],
        choices: [item, ...['Q937', 'Q935', 'Q307'].map(id => ctx.byId.get(id))].map(other => ({ id: other.q, label: other.n, correct: other === item })) };
    const extract = 'Michael Faraday (22. září 1791 Newington Butts – 25. srpna 1867 Hampton Court) byl anglický fyzik a chemik, který významně přispěl k poznání elektromagnetismu a elektrochemie. '
        + 'Mezi jeho hlavní objevy patří elektromagnetická indukce, diamagnetismus a zákony elektrolýzy. '
        + 'Přestože měl jen základní vzdělání, stal se jedním z nejvlivnějších vědců v historii. '
        + 'Faradayovy pokusy s magnetickým polem kolem vodiče s proudem položily základy pojmu elektromagnetického pole. '
        + 'Roku 1831 objevil elektromagnetickou indukci. '
        + 'Zjistil také, že magnetismus může ovlivnit světelné paprsky. '
        + 'Jeho vynálezy elektromagnetických rotačních zařízení se staly základem technologie elektromotoru. '
        + 'Jako chemik objevil benzen a zavedl názvosloví jako anoda, katoda, elektroda a iont.';
    const fetched = core.processWikiText(extract);
    const before = core.buildQuestionTexts(item, ctx, question, fetched, { rich: false });
    const rich = core.buildQuestionTexts(item, ctx, question, fetched);
    // Dřív jen popis, teď i další věty (celé, zakryté, bez letopočtu z Fakt)
    assert.ok(rich.questionText.startsWith(before.questionText.trim()), rich.questionText);
    assert.ok(rich.questionText.length > before.questionText.length + 150, rich.questionText);
    assert.match(rich.questionText, /\[\*\*\*\] pokusy s magnetickým polem/);
    assert.match(rich.questionText, /Zjistil také, že magnetismus může ovlivnit světelné paprsky\./);
    assert.doesNotMatch(rich.questionText, /Faraday|1831|1791/);
    assert.ok(rich.questionText.length <= 620 && /[.!?]$/.test(rich.questionText.trim()) && !/(…|\.\.\.)$/.test(rich.questionText.trim()), rich.questionText);
    assert.deepEqual(P.leakedWords(rich.questionText, [item.n], ctx, ''), []);
    // extra = ukázané věty bez zakrytí (výsledek je ukáže celé); přeskočená věta s rokem a zbytek jsou nápověda Další věty
    assert.ok(rich.extra.includes('Faradayovy pokusy s magnetickým polem kolem vodiče s proudem položily základy pojmu elektromagnetického pole.'), rich.extra.join(' | '));
    assert.ok(!rich.extra.some(sentence => /1831/.test(sentence)));
    assert.ok(rich.extra.every(sentence => fetched.following.includes(sentence)));
    assert.doesNotMatch(rich.moreText, /Zjistil také/);
    // Stav „před“ (extend: false) a otázka zvláštního druhu zůstávají bez dalších vět
    assert.deepEqual(core.buildQuestionTexts(item, ctx, question, fetched, { extend: false }).extra, []);
    assert.deepEqual(core.buildQuestionTexts(item, ctx, question, fetched, { special: true }).extra, []);
    // Dodatečné texty rozehrané otázky (retextRound): stejné věty, jméno nesprávné možnosti v textu se jen zakryje
    const later = core.retextRound({ item, ctx, question, fetched: core.processWikiText(`${extract} Spolupracoval s Isaacem Newtonem na optice.`) });
    assert.doesNotMatch(`${later.questionText} ${later.moreText}`, /Newton/);
    assert.equal(later.origin, 'article');
});

test('slovo druhu společné všem možnostem se nezakryje: souhvězdí u Pastýře mezi souhvězdími, planeta mezi nimi ano', () => {
    const fyzika = require('../topics/fyzika.js');
    const data = require('../data/fyzika.json');
    const ctx = { topic: fyzika, items: data.items, byId: new Map(data.items.map(item => [item.q, item])) };
    const find = (name) => data.items.find(item => item.n === name);
    const item = find('Pastýř');
    assert.equal(item.t, 'Souhvězdí Pastýře');
    const questionWith = (others) => ({ type: 'name', title: 'Co je to za těleso?',
        choices: [item, ...others.map(find)].map((other, index) => ({ id: other.q, label: other.n, correct: index === 0 })) });
    const text = 'Pastýř je souhvězdí severní nebeské polokoule.';
    // Všechny možnosti jsou souhvězdí: druh nic neprozradí, zůstane v popisu i ve štítku pod otázkou
    const same = questionWith(['Kentaur', 'Perseus', 'Malá medvědice']);
    assert.equal(core.hideAnswer(text, same, item, ctx, { lead: true }), '[***] je souhvězdí severní nebeské polokoule.');
    const round = core.composeRound({ item, ctx, question: same, fetched: { description: text, more: '' } });
    assert.equal(round.typeLabel, 'souhvězdí');
    assert.match(round.texts.questionText, /souhvězdí severní/);
    // Mezi možnostmi je i planeta: druh by možnosti zúžil, zůstane zakrytý
    const mixed = questionWith(['Mars', 'Kentaur', 'Perseus']);
    assert.doesNotMatch(core.hideAnswer(text, mixed, item, ctx, { lead: true }), /souhvězdí/);
    assert.notEqual(core.composeRound({ item, ctx, question: mixed, fetched: { description: text, more: '' } }).typeLabel, 'souhvězdí');
    // Jméno samo zakryté zůstane i ve tvaru z titulku (Souhvězdí Pastýře)
    assert.doesNotMatch(core.hideAnswer('Souhvězdí Pastýře leží u Velké medvědice.', same, item, ctx), /Pastýř/);
});

// --- Jména obyvatel (jmena-obyvatel.js, quiz-core.js censorPeople od PEOPLE_FROM). Hlášení hráče z turnaje 28. 12. 2026: „Co je to za
// místo?“ s možnostmi Slovinsko, Slovensko, Rakousko, Česko prozradilo odpověď větou „Většinu obyvatel tvoří Rakušané“ ---
const { formsOf } = require('./obyvatele-tvary.js');
const PEOPLE = require('./jmena-obyvatel.json');
const AUSTRIA = 'Rakousko je vnitrozemský stát ve střední Evropě. Většinu obyvatel tvoří Rakušané, největšími menšinami jsou Němci, Rumuni a Turci; úředním jazykem je němčina, používá se její rakouská varianta.';

// Otázka na název položky (bez losování možností); wrong = názvy nesprávných možností
const placeQuestion = (topicId, name, wrong = []) => {
    const ctx = P.loadContext(topicId);
    const find = (label) => ctx.items.find(item => item.n === label);
    const item = find(name);
    assert.ok(item, `${topicId}: ${name}`);
    const question = { type: 'name', title: 'Co je to za místo?', showName: false,
        choices: [...wrong.map(find), item].map(other => ({ id: other.q, label: other.n, correct: other === item })),
        accepted: core.nameAnswers(item, ctx.topic.nameAliases ? ctx.topic.nameAliases(item, ctx) : []), answerLabel: item.n };
    return { ctx, item, question };
};
const hideFor = (topicId, name, text, wrong) => { const { ctx, item, question } = placeQuestion(topicId, name, wrong); return core.hideAnswer(text, question, item, ctx); };
const wordsIn = (text) => new Set(text.match(/[\p{L}\p{N}]+/gu) || []);

test('jména obyvatel: „Rakušané“ v popisu Rakouska se zakryje, Němci, Rumuni a Turci zůstanou (hlášení z turnaje)', () => {
    const wrong = ['Slovinsko', 'Slovensko', 'Česko'];
    const { ctx, item, question } = placeQuestion('zemepis', 'Rakousko', wrong);
    const shown = '[***] je vnitrozemský stát ve střední Evropě. Většinu obyvatel tvoří [***], největšími menšinami jsou Němci, Rumuni a Turci; úředním jazykem je němčina, používá se její [***] varianta.';
    const fetched = core.processWikiText(AUSTRIA);
    assert.equal(core.buildQuestionTexts(item, ctx, question, fetched).questionText, shown);
    const compose = (options) => core.composeRound({ item, ctx, question: { ...question, choices: question.choices.map(choice => ({ ...choice })) },
        fetched: { ...fetched, fallback: false }, rng: core.createSeededRandom('rakousko'), swaps: false, plain: true, ...options });
    const now = compose({});
    assert.equal(now.texts.questionText, shown);
    assert.equal(now.people, true);
    // Otázka dne před PEOPLE_FROM (legacyPeople) celá jako dřív, možnosti stejné
    assert.equal(core.PEOPLE_FROM, '2026-12-29');
    const before = compose({ legacyPeople: true });
    assert.equal(before.texts.questionText, shown.replace('tvoří [***]', 'tvoří Rakušané'));
    assert.equal(before.people, false);
    assert.deepEqual(before.question.choices, now.question.choices);
    // Text načtený až po sestavení otázky (Wikipedie neodpověděla) se řídí stejně
    assert.equal(core.retextRound({ item, ctx, question, fetched }).questionText, shown);
    assert.match(core.retextRound({ item, ctx, question, fetched, people: false }).questionText, /Rakušané/);
    // Aplikace: den otázky, u výzev a turnaje dnešek, a přenesení do textu načteného později a do Tajemné otázky
    const app = require('./source-read.js').readSource('app.js');
    assert.match(app, /legacyPeople: String\(options\.day \|\| \(\(options\.mode \|\| mode\) === 'challenge' \? getDayKey\(\) : PEOPLE_FROM\)\) < PEOPLE_FROM/);
    assert.match(app, /people: Boolean\(data\.peopleText\)/);
    assert.match(app, /withLegacyPeople\(!composed\.people, \(\) => Riddles\.riddleOf/);
});

test('jména obyvatel nesprávné možnosti zůstanou: „Češi“ a „Slovinci“ v popisu Rakouska vedle Česka a Slovinska', () => {
    const text = 'Žijí tu i Češi, Slovinci a Maďaři.';
    assert.equal(hideFor('zemepis', 'Rakousko', text, ['Slovinsko', 'Slovensko', 'Česko']), text);
    assert.equal(hideFor('zemepis', 'Česko', text, ['Slovinsko', 'Slovensko', 'Rakousko']), 'Žijí tu i [***], Slovinci a Maďaři.');
    assert.equal(hideFor('zemepis', 'Slovinsko', text, ['Rakousko', 'Slovensko', 'Česko']), 'Žijí tu i Češi, [***] a Maďaři.');
    // Zakrytí názvu, podle kterého se vybírají možnosti (censorName), jména obyvatel nezná
    assert.equal(core.censorName('Většinu tvoří Rakušané.', 'Rakousko'), 'Většinu tvoří Rakušané.');
});

test('jména obyvatel, přídavná jména a jazyky všech států ve všech pádech (tests/jmena-obyvatel.json)', () => {
    const names = P.loadContext('zemepis').items.filter(item => item.c === 'stat').map(item => item.n);
    assert.deepEqual(names.filter(name => PEOPLE.staty[name] === undefined), [], 'nový stát patří i do tests/jmena-obyvatel.json');
    const legacy = [];
    for (const name of names) {
        // Řeka a Řeku na začátku věty je řeka, v seznamu slov se nepoznají (vlastní test níž)
        const forms = formsOf(PEOPLE.staty[name]).filter(form => !['Řeka', 'Řeku', 'Řeky'].includes(form));
        const text = `Slova: ${forms.join(', ')}.`;
        const left = wordsIn(hideFor('zemepis', name, text));
        assert.deepEqual(forms.filter(form => left.has(form)), [], name);
        const before = wordsIn(core.withLegacyPeople(true, () => hideFor('zemepis', name, text)));
        if (forms.some(form => before.has(form))) legacy.push(name);
    }
    // Dřív zůstalo něco vidět u každého šestého státu
    assert.ok(legacy.length >= 30, `${legacy.length}`);
    for (const name of ['Rakousko', 'Polsko', 'Turecko', 'Norsko', 'Finsko', 'Dánsko', 'Srbsko', 'Irsko', 'Řecko', 'Německo', 'Rusko', 'Česko', 'Belgie', 'Spojené království',
        'Írán', 'Kambodža', 'Madagaskar', 'Bangladéš', 'Sýrie']) assert.ok(legacy.includes(name), name);
});

test('jména obyvatel území, krajů, měst, ostrovů a zaniklých států', () => {
    const topics = ['zemepis', 'vlajky'];
    let checked = 0;
    for (const [name, line] of Object.entries(PEOPLE.ostatni)) {
        const topicId = topics.find(id => P.loadContext(id).items.some(item => item.n === name));
        if (!topicId) continue;
        checked++;
        const forms = formsOf(line);
        const left = wordsIn(hideFor(topicId, name, `Slova: ${forms.join(', ')}.`));
        assert.deepEqual(forms.filter(form => left.has(form)), [], name);
    }
    assert.ok(checked >= 110, `${checked}`);
    // Zaniklý stát pojmenovaný přídavným jménem; Anglické království není Skotsko
    assert.equal(hideFor('historie', 'Rakouské císařství', 'Rakušané a Uhři, němčina a maďarština.'), '[***] a Uhři, němčina a maďarština.');
    assert.equal(hideFor('historie', 'Anglické království', 'Angličané bojovali se skotským vojskem a Velšany ve Skotsku.'), '[***] bojovali se skotským vojskem a Velšany ve Skotsku.');
});

test('jména obyvatel: krátké jméno nezakryje běžná slova ani cizí národy', () => {
    for (const [name, text] of [
        ['Norsko', 'Norma, noří se, nora, norek, normální, norovirus, Normané.'],
        ['Finsko', 'Finále, finance, finty, Fingal, finiš.'],
        ['Dánsko', 'Měsíček a dánek, daně, Daniel, Dante.'],
        ['Srbsko', 'Srbeček, srbochorvatština, srst.'],
        ['Česko', 'Čechrat, česat, čest, Slováci, sovětský.'],
        ['Irsko', 'Irák, Íránci, ironie, Irena, iris, Britové.'],
        ['Indie', 'Indonésané, hinduisté, Pákistánci.'],
        ['Rusko', 'Prusové, Bělorusové, Rusíni, Rusalka, rusovlasý, sovětský.'],
        ['Turecko', 'Turkmeni, Turkestán, turkické jazyky, turnaj, Turín.'],
        ['Řecko', 'Řeka teče na jih. Řeky jsou krátké. Kromě řeky i řeka.'],
        ['Spojené království', 'Britva, skot, Bretonci, Irové, kreveta.'],
        ['Belgie', 'Valný, Valencie, vlámat se.'],
        ['Kazachstán', 'Kozáci, kázání, kaz.'],
        ['Polsko', 'Lidová polka, polní, poledne, Polabí, Poláček.'],
        ['Německo', 'Božena Němcová, němý, němota.'],
        ['Spojené státy americké', 'Afroameričané, latinskoamerický.'],
        ['Turecko', 'Osmané, Kurdové a Řekové.'],
        ['Kypr', 'Řekové a Turci.']
    ]) assert.equal(hideFor('zemepis', name, text), text, name);
    // Řek uprostřed věty ano, řeka na jejím začátku ne
    assert.equal(hideFor('zemepis', 'Řecko', 'Řeka Acheloos teče na západě. Peršané Řeky neporazili.'), 'Řeka Acheloos teče na západě. Peršané [***] neporazili.');
    // Skotsko a Wales jsou u Spojeného království jiná místa, jejich obyvatelé a přídavná jména k odpovědi patří
    assert.equal(hideFor('zemepis', 'Spojené království', 'Leží tu Skotsko i Wales. Skotové mluví skotskou gaelštinou, Velšané velšsky.'),
        'Leží tu Skotsko i Wales. [***] mluví [***] gaelštinou, [***].');
});

test('jména obyvatel v otázce na stát a v nápovědách: úřední jazyk se jménem odpovědi neprojde', () => {
    // Otázka „Ve kterém státě?“ zakrývá přes censorCountry; rozhodování, jestli stát neprozradí už název položky (places: false), se nemění
    assert.equal(core.censorCountry('Postavili ho Poláci a Němci.', 'Polsko', []), 'Postavili ho [***] a Němci.');
    assert.equal(core.censorCountry('Postavili ho Poláci a Němci.', 'Polsko', [], { places: false }), 'Postavili ho Poláci a Němci.');
    const reveals = (value, name) => core.factRevealsAnswer({ label: 'Úřední jazyk', value }, [name]);
    assert.ok(reveals('němčina', 'Německo') && reveals('řečtina', 'Řecko') && reveals('angličtina, irština', 'Irsko') && reveals('khmerština', 'Kambodža'));
    assert.ok(!reveals('němčina', 'Rakousko') && !reveals('angličtina', 'Nový Zéland') && !reveals('francouzština', 'Belgie'));
    assert.equal(core.withLegacyPeople(true, () => reveals('němčina', 'Německo')), false);
});

test('jedna pravda o přídavných jménech: kmeny národností z Řetězovky (COUNTRY_WORDS) se u svého státu zakryjí', () => {
    const { COUNTRY_WORDS } = require('../chain.js');
    const names = new Set(P.loadContext('zemepis').items.filter(item => item.c === 'stat').map(item => item.n));
    for (const [country, words] of Object.entries(COUNTRY_WORDS)) {
        if (!names.has(country)) continue;
        // Uherský není přídavné jméno od názvu Maďarsko: „Uherské království“ v popisu je poctivé vodítko (platí i pro Slovensko)
        for (const stem of words.slice(2)) if (/[sc]k$/.test(stem) && stem !== 'uhersk') assert.equal(hideFor('zemepis', country, `Zde je ${stem}ý vzor.`), 'Zde je [***] vzor.', `${country}: ${stem}`);
    }
});
