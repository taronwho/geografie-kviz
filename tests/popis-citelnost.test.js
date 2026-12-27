// Popis bez záplavy hvězdiček (popis-citelnost.js, quiz-core.js calmerTexts od STARS_FROM) a vlastní zajímavosti měn
// (meny-zajimavosti.js), docs/sovicka/133-otazky-bez-hvezdicek.md. Hlášení: Vietnamský dong, „[***] je měna používaná ve [***]
// od 3. března 1978. Vydává ji Státní banka [***]. Její symbol je [***].“
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadContext } = require('./pipeline.js');
const { readSource } = require('./source-read.js');
const core = require('../quiz-core.js');
const Popis = require('../popis-citelnost.js');
const Zajimavosti = require('../meny-zajimavosti.js');

const vlajky = loadContext('vlajky');
const DONG = 'Q192090';
const DONG_CHOICES = [DONG, 'Q8146', 'Q39099', 'Q202040'];
const DONG_INTRO = 'Dong je měna používaná ve Vietnamu od 3. března 1978. Vydává ji Státní banka Vietnamu. Její symbol je ₫.';
const describeVisual = (spec) => (spec && spec.type ? { name: spec.type === 'image' ? 'vlajka' : spec.type, icon: 'flag' } : null);
const nameQuestion = (ctx, id, choices, title = 'Která měna to je?') => ({
    type: 'name', title, showName: false, accepted: core.nameAnswers(ctx.byId.get(id), []), answerLabel: ctx.byId.get(id).n, placeholder: '',
    choices: choices.map(choice => ({ id: choice, label: ctx.byId.get(choice).n, correct: choice === id }))
});
const article = (intro) => ({ ...core.processWikiText(intro), fallback: false });
const wikidata = (description) => ({ description, funFacts: [], more: '', fallback: true });
const compose = ({ ctx = vlajky, id = DONG, choices = DONG_CHOICES, question = nameQuestion(ctx, id, choices), fetched = article(DONG_INTRO), ...options } = {}) =>
    core.composeRound({ item: ctx.byId.get(id), ctx, question, fetched, stableChoices: true, swaps: false, rng: core.createSeededRandom('hvezdicky'), photoUrl: null,
        describeVisual, textPhotos: new Set(), photoReady: true, ...options });
const labels = (round) => round.question.choices.map(choice => choice.label);
const calm = Popis.create({ contentWords: core.contentWords || ((text) => String(text).toLowerCase().split(/[^\p{L}]+/u).filter(word => word.length > 3)), outOfContext: /^(?:Jeho|Její|Jejich|Tento|Tato|Toto)(?![\p{L}])/u });

test('platí od 29. 12. 2026, otázky dne před tím zůstanou jako dřív', () => {
    assert.equal(core.STARS_FROM, '2026-12-29');
    assert.equal(Popis.FROM, core.STARS_FROM);
    const app = readSource('app.js');
    assert.match(app, /legacyStars: String\(options\.day \|\| \(\(options\.mode \|\| mode\) === 'challenge' \? getDayKey\(\) : STARS_FROM\)\) < STARS_FROM/);
    assert.match(app, /retextRound\(\{[^}]*calmer: Boolean\(data\.calmText\)/);
});

test('hranice podle hustoty: šest zakrytých míst vždy, čtyři a pět na každém devátém slově, tři na sedmém, dvě v krátké větě', () => {
    const starry = [
        '[***] je měna používaná ve [***] od 3. března 1978. Vydává ji Státní banka [***]. Její symbol je [***].',
        'Hlavní město [***] je [***] a úředním jazykem [***].',
        '[***] je druh ryby z čeledi [***].',
        'Řeka v [***], levý přítok [***] a jedna z nejdelších řek poloostrova, která pramení v horách [***] a ústí do [***] u starého přístavu.',
        `${'Klidná věta bez jediného zakrytého místa, která vypráví o krajině kolem. '.repeat(6)}${'Leží v [***]. '.repeat(6)}`
    ];
    const fine = [
        '',
        '[***] je řeka na Sibiři.',
        '[***] je americký filmový režisér, který natočil sedm celovečerních filmů. Za poslední z nich [***] dostal Oscara a cenu kritiků.',
        '[***] byl český malíř a grafik, představitel avantgardy mezi válkami. [***] vystavoval v Paříži i v New Yorku a v roce 1938 odešel do Spojených států, kde [***] učil kreslení na škole v Chicagu až do své smrti.',
        // Čtyři místa v dlouhém popisu, který hodně říká, se čtou dobře
        '[***] je země na východním okraji Indočíny, sousedící na severu s Čínou a na západě s [***]. Na moři sousedí s [***] zálivu a s Filipínami, Indonésií a Malajsií. [***] krajina je převážně kopcovitá, hory tvoří dvě pětiny rozlohy země, stejnou plochu zaujímají tropické lesy.'
    ];
    for (const text of starry) assert.equal(Popis.isStarry(text), true, text);
    for (const text of fine) assert.equal(Popis.isStarry(text), false, text);
});

test('prázdná věta po zakrytí nic neříká, věta s číslem nebo jménem ano', () => {
    for (const text of ['Její symbol je [***].', 'Vydává ji Státní banka [***].', 'Hlavním městem je [***].', 'Její ISO 4217 kód je [***].']) assert.equal(calm.isEmptySentence(text), true, text);
    for (const text of ['Dělí se na 100 [***].', 'Leží u hranic s Rakouskem, na jihu [***].', '[***] je pták.']) assert.equal(calm.isEmptySentence(text), false, text);
});

test('výběr vět: co nejmíň zakrytých míst, prázdné věty vypadnou, věta závislá na předchozí nezůstane sama', () => {
    const pool = [
        { text: '[***] je jezero ve východní Africe na hranicích [***], [***] a [***].', shown: true, fresh: true },
        { text: 'Jeho největším přítokem je [***].', shown: true, fresh: true },
        { text: 'Rozloha dosahuje 68 800 km² a největší hloubka 83 metrů.', shown: false, fresh: true },
        { text: 'Tuto hodnotu naměřila britská výprava v roce 1902.', shown: false, fresh: true }
    ];
    const current = pool.filter(entry => entry.shown).map(entry => entry.text).join(' ');
    const chosen = calm.pick(pool, current).map(entry => entry.text);
    assert.ok(chosen.includes(pool[2].text));
    assert.ok(!chosen.includes(pool[1].text));
    assert.ok(!chosen.includes(pool[3].text), 'nová věta neodkazuje dozadu');
    assert.ok(Popis.marksIn(chosen.join(' ')) < Popis.marksIn(current));
    // Věta, která jmenuje nesprávnou možnost nebo opakuje fakt (fresh false), se nepřidá; bez lepší kombinace popis zůstane
    assert.equal(calm.pick([pool[0], { ...pool[2], fresh: false }], pool[0].text), null);
    // Nikdy prázdný popis
    assert.equal(calm.pick([], current), null);
    assert.equal(calm.pick([pool[1]], pool[1].text), null);
});

test('věta, která něco říká, z popisu nevypadne: definice, rok a datum, výčet jmen', () => {
    const shown = (texts) => texts.map(text => ({ text, shown: true, fresh: true }));
    const kept = (texts) => { const pool = shown(texts); const chosen = calm.pick(pool, texts.join(' ')); return (chosen || pool).map(entry => entry.text); };
    const lead = '[***] byla česká a římská královna, dcera rýnského [***] Rudolfa II. a [***] Korutanské.';
    assert.ok(kept([lead, 'Byla druhou manželkou českého a římského krále Karla IV.', 'Strýcem [***] matky [***] byl [***] král Jindřich Korutanský a bratrem [***].']).includes(lead));
    const dated = 'Invaze začala 27. prosince v [***] a trvala tři týdny.';
    assert.ok(kept(['[***] byla vojenská operace.', 'Mluvčí [***] odmítl [***] i [***] výzvu ke stažení z [***].', dated]).includes(dated));
    const neighbours = 'Jejími sousedy jsou [***], Súdán, Čad, Niger, [***].';
    assert.ok(kept(['[***] je stát v severní Africe u Středozemního moře.', neighbours, 'Hlavním městem [***] je [***], druhým [***].']).includes(neighbours));
});

test('nová věta jen tehdy, když ze samých ukázaných čitelný popis složit nejde, a celý popis nenahradí technickými větami', () => {
    const fresh = { text: 'Nejstarší doklady pocházejí z doby bronzové a našly se v jeskyni nad řekou.', shown: false, fresh: true };
    const law = { text: 'Zákon zachování říká, že se může měnit z jednoho druhu na jiný, nelze ji vytvořit ani zničit.', shown: true, fresh: true };
    const pool = [{ text: '[***] je veličina, která popisuje schopnost hmoty konat práci.', shown: true, fresh: true }, law,
        { text: 'Součet [***], kterou pole vykoná, a tepla se rovná úbytku [***] a [***] i [***] a [***].', shown: true, fresh: true }, fresh];
    const chosen = calm.pick(pool, pool.slice(0, 3).map(entry => entry.text).join(' '));
    assert.deepEqual(chosen.map(entry => entry.text), pool.slice(0, 2).map(entry => entry.text));
});

test('kus věty za řadovou číslovkou patří k předchozí větě', () => {
    assert.deepEqual(Popis.joinOrdinals(['Píseň byla prohlášena v roce 1971 na 1.', 'Mezinárodním sjezdu v Orpingtonu.', 'Text má více verzí.']),
        ['Píseň byla prohlášena v roce 1971 na 1. Mezinárodním sjezdu v Orpingtonu.', 'Text má více verzí.']);
    assert.deepEqual(Popis.joinOrdinals(['Otevřena byla v roce 1971.', 'Mezinárodní sjezd se konal později.']), ['Otevřena byla v roce 1971.', 'Mezinárodní sjezd se konal později.']);
});

// Popisy, které první verze pravidla zhoršila (kontrola 27. 12. 2026): zůstávají, jak byly, nebo si nechají hlavní údaj
const INTROS = JSON.parse(fs.readFileSync(path.join(__dirname, 'wiki-intros.json'), 'utf8')).items;
const introPair = (topic, id, choices) => {
    const ctx = loadContext(topic);
    const options = { ctx, id, choices: [id, ...choices], question: nameQuestion(ctx, id, [id, ...choices], 'Co to je?'), fetched: article(INTROS[`${topic}:${id}`].extract) };
    const [before, after] = [compose({ ...options, legacyStars: true }), compose(options)];
    assert.deepEqual(labels(after), labels(before));
    assert.ok(!after.ambiguous || before.ambiguous);
    return { before: before.texts.questionText, after: after.texts.questionText };
};

test('hlavní údaj zůstane: Výmarská republika roky, Válka v Gaze datum, Pepřovník koření, Vichistická Francie, Morana a Baldr', () => {
    const cases = [
        ['historie', 'Q41304', ['Q713750', 'Q30623', 'Q36704'], [/1918/, /1933/]],
        ['historie', 'Q170682', ['Q545449', 'Q49104', 'Q122962941'], [/třítýdenní/, /27\. prosince/]],
        ['biologie', 'Q43084', ['Q159532', 'Q161067', 'Q43300'], [/koření/]],
        ['historie', 'Q69808', ['Q30623', 'Q153660', 'Q696908'], [/1940 do roku 1944/]],
        ['mytologie', 'Q936979', ['Q258927', 'Q1264443', 'Q817358'], [/zpodobnění smrti či zimy/]],
        ['mytologie', 'Q131658', ['Q199959', 'Q42952', 'Q43610'], [/syn boha \[\*\*\*\] a bohyně Friggy/]]
    ];
    for (const [topic, id, choices, wanted] of cases) {
        const { after } = introPair(topic, id, choices);
        for (const pattern of wanted) assert.match(after, pattern, id);
    }
});

test('Kaolinit si nechá původní popis, Romská hymna nemá útržek věty', () => {
    const kaolinit = introPair('geologie', 'Q223197', ['Q134583', 'Q182264', 'Q422131']);
    assert.equal(kaolinit.after, kaolinit.before);
    assert.match(kaolinit.after, /jílové minerály/);
    const hymna = introPair('hudba', 'Q950385', ['Q1453101', 'Q918029', 'Q331969']);
    assert.match(hymna.after, /na takzvaně 1\. Mezinárodním sjezdu/);
});

test('nečitelný popis nahradí jiné věty, definice veličiny i zákon zachování energie zůstanou', () => {
    const oltar = introPair('umeni', 'Q963460', ['Q261274', 'Q1878666', 'Q1540981']);
    assert.ok(Popis.isStarry(oltar.before));
    assert.equal(Popis.marksIn(oltar.after), 0);
    assert.match(oltar.after, /13 metrů vysoký/);
    const energie = introPair('fyzika', 'Q11379', ['Q42213', 'Q41273', 'Q11500']);
    assert.match(energie.after, /schopnost hmoty konat .* Zákon zachování/);
    assert.ok(Popis.marksIn(energie.after) < Popis.marksIn(energie.before) && !Popis.isStarry(energie.after));
    const anna = introPair('historie', 'Q63373', ['Q254322', 'Q237501', 'Q235487']);
    assert.match(anna.after, /česká a římská královna, dcera rýnského/);
});

test('Vietnamský dong: před pravidlem čtyři zakrytá místa, po něm zajímavost bez jediné; možnosti stejné', () => {
    const before = compose({ legacyStars: true });
    const after = compose();
    assert.ok(Popis.isStarry(before.texts.questionText), before.texts.questionText);
    assert.equal(after.texts.questionText, Zajimavosti.of(DONG));
    assert.equal(after.texts.origin, 'zajimavost');
    assert.equal(Popis.marksIn(after.texts.questionText), 0);
    assert.deepEqual(labels(after), labels(before));
    assert.equal(after.ambiguous, false);
    // Prázdné věty nejsou ani v další nápovědě
    assert.doesNotMatch(after.texts.moreText, /symbol|Státní banka/);
});

test('zajímavost je i bez Wikipedie, u otázky na stát, ne u otázky na symbol', () => {
    assert.equal(compose({ fetched: wikidata('měna') }).texts.questionText, Zajimavosti.of(DONG));
    const item = vlajky.byId.get(DONG);
    const hook = vlajky.topic.zajimavost;
    assert.equal(hook(item, 'location'), Zajimavosti.of(DONG));
    assert.equal(hook(item, 'usymbol'), '');
    assert.equal(hook(vlajky.items.find(entry => entry.c !== 'meny'), 'name'), '');
});

test('zajímavost, která jmenuje jinou možnost, se nepoužije', () => {
    // Slovenská koruna: „… vyměnilo za jedno euro“ mezi možnostmi s eurem
    const id = 'Q178874';
    const intro = 'Slovenská koruna byla měna, kterou používalo Slovensko od roku 1993. Vydávala ji Národní banka Slovenska. Její symbol byl Sk.';
    const withEuro = compose({ id, choices: [id, 'Q4916', 'Q123213', 'Q47190'], fetched: article(intro) });
    assert.notEqual(withEuro.texts.origin, 'zajimavost');
    assert.ok(withEuro.texts.questionText);
    assert.equal(compose({ id, choices: [id, 'Q131016', 'Q123213', 'Q47190'], fetched: article(intro) }).texts.origin, 'zajimavost');
});

test('měna bez zajímavosti: věty bez obsahu vypadnou, úvodní věta zůstane', () => {
    const id = 'Q177875';
    assert.equal(Zajimavosti.of(id), '');
    const round = compose({ id, choices: [id, 'Q172524', 'Q125999', 'Q172540'], fetched: article('Makedonský denár je měna používaná v Severní Makedonii od roku 1993. Její ISO 4217 kód je MKD. Její symbol je ден.') });
    assert.match(round.texts.questionText, /je měna používaná v/);
    assert.doesNotMatch(round.texts.questionText, /symbol|ISO/);
});

test('text načtený později (retextRound) drží stejné pravidlo', () => {
    const round = compose({ fetched: wikidata('měna') });
    const texts = core.retextRound({ item: vlajky.byId.get(DONG), ctx: vlajky, question: round.question, fetched: article(DONG_INTRO), calmer: round.calmText });
    assert.equal(texts.questionText, Zajimavosti.of(DONG));
    assert.equal(compose({ legacyStars: true }).calmText, false);
});

test('žádná zajímavost neprozrazuje měnu, stát ani jejich přídavné jméno', () => {
    const items = vlajky.items.filter(item => item.c === 'meny');
    const ids = new Set(items.map(item => item.q));
    for (const [id, text] of Object.entries(Zajimavosti.FACTS)) {
        assert.ok(ids.has(id), `${id} není v data/vlajky.json`);
        const item = vlajky.byId.get(id);
        const states = (item.co || []).map(country => (vlajky.countries || {})[country]).filter(Boolean).map(country => country.name);
        for (const name of [item.n, item.t, ...(item.al || []), ...states].filter(Boolean)) assert.equal(core.censorName(text, name), text, `${item.n}: ${name}`);
        // Stejná kontrola, kterou zajímavost projde ve hře, u otázky na název i na stát
        for (const type of ['name', 'location']) {
            const question = { ...nameQuestion(vlajky, id, [id]), type, showName: type === 'location' };
            const round = core.calmerTexts({ item, ctx: vlajky, question, fetched: wikidata('měna'), texts: core.buildQuestionTexts(item, vlajky, question, wikidata('měna'), {}) });
            assert.equal(round && round.questionText, text, `${item.n} (${type})`);
        }
    }
});

test('texty zajímavostí: 1–2 věty do 200 znaků, bez výpustky a hvězdiček, každá jiná', () => {
    const texts = Object.values(Zajimavosti.FACTS);
    assert.ok(texts.length >= 100, `${texts.length} zajímavostí`);
    assert.equal(new Set(texts).size, texts.length);
    for (const text of texts) {
        assert.ok(text.length <= 200, `${text.length}: ${text}`);
        assert.ok(text.match(/[.!?](?=\s+\p{Lu}|$)/gu).length <= 2, text);
        assert.match(text, /^\p{Lu}.*\.$/u, text);
        assert.doesNotMatch(text, /…|\.\.\.|\[\*|–|—/, text);
    }
});

test('úvody článků: popisů nad hranicí výrazně ubude, možnosti zůstanou, popis nezmizí', () => {
    const list = Object.entries(INTROS);
    const ctx = loadContext('fyzika');
    let before = 0;
    let after = 0;
    let rounds = 0;
    for (const [key, value] of list) {
        const [topic, id] = key.split(':');
        const item = topic === 'fyzika' ? ctx.byId.get(id) : null;
        if (!item || item.c !== 'veliciny') continue;
        const others = ctx.items.filter(entry => entry.c === item.c && entry.q !== id).slice(0, 3).map(entry => entry.q);
        const options = { ctx, id, choices: [id, ...others], question: nameQuestion(ctx, id, [id, ...others], 'Která veličina to je?'), fetched: article(value.extract) };
        const old = compose({ ...options, legacyStars: true });
        const now = compose(options);
        rounds += 1;
        assert.deepEqual(labels(now), labels(old), item.n);
        assert.ok(now.texts.questionText || !old.texts.questionText, item.n);
        assert.ok(Popis.marksIn(now.texts.questionText) <= Popis.marksIn(old.texts.questionText), item.n);
        before += Popis.isStarry(old.texts.questionText) ? 1 : 0;
        after += Popis.isStarry(now.texts.questionText) ? 1 : 0;
    }
    assert.ok(rounds >= 15, `${rounds} otázek`);
    assert.ok(before >= 10 && after <= before * 0.6, `${before} → ${after}`);
});

test('soubory jsou v aplikaci: index.html před quiz-core.js a tématem, service worker i nasazení', () => {
    const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const index = read('index.html');
    const at = (file) => index.indexOf(`src="${file}"`);
    assert.ok(at('popis-citelnost.js') > 0 && at('popis-citelnost.js') < at('quiz-core.js'));
    assert.ok(at('meny-zajimavosti.js') > 0 && at('meny-zajimavosti.js') < at('topics/vlajky.js'));
    for (const file of ['popis-citelnost.js', 'meny-zajimavosti.js']) {
        assert.ok(read('sw.js').includes(`'${file}'`), `sw.js: ${file}`);
        assert.ok(read('.github/workflows/pages.yml').includes(` ${file} `), `pages.yml: ${file}`);
    }
});
