// Hotové řetězy Řetězovky od 30. 12. 2026 (chain-hotove.js, data/retezovka/, docs/sovicka/141-retezovka-zname-veci.md): každý den má řetěz,
// každá otázka právě jednu správnou možnost, obtížnost drží v mezích, stejná otázka se vrací nejdřív za 400 dní a věc nejdřív za měsíc.
// Řetězy staví scripts/build-retezovka-hotove.mjs z ruční sítě scripts/retezovka-sit/. Po změně sítě se musí spustit znovu.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const Chain = require('../chain.js');
const Hotove = require('../chain-hotove.js');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const load = (part) => JSON.parse(read(Hotove.fileOf(part)));

const DAYS = [];
for (let day = Hotove.FROM; day <= Hotove.LAST; day = Chain.addDays(day, 1)) DAYS.push(day);
const files = new Map();
const month = (part) => { if (!files.has(part)) files.set(part, load(part)); return files.get(part); };
const CHAINS = DAYS.map(day => ({ day, chain: Hotove.read(month(Hotove.partOf(day)), day) }));
const cvicna = load(Hotove.PRACTICE);
const PRACTICE = Array.from({ length: Hotove.practiceCount(cvicna) }, (_, i) => ({ day: `cvičný ${i}`, chain: Hotove.readPractice(cvicna, i) }));
const ALL = [...CHAINS, ...PRACTICE];
const gapOf = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const sit = Promise.all([import('../scripts/retezovka-sit.mjs'), import('../scripts/retezovka-plan.mjs'), import('../scripts/build-retezovka-hotove.mjs')]).then(([{ buildNet, TYPES, sameRoot, twinNames, betrays, saysShort }, plan, { createBuilder }]) => {
    const net = buildNet();
    const nodes = new Map();
    const truths = new Set();
    const edges = new Map();
    for (const edge of net.edges) {
        for (const node of [edge.a, edge.b]) { if (!nodes.has(node.name)) nodes.set(node.name, new Set()); nodes.get(node.name).add(node); }
        truths.add(`${edge.a.name}#${edge.b.name}`).add(`${edge.b.name}#${edge.a.name}`);
        if (!edge.truth) for (const key of [`${edge.type}|${edge.a.name}|${edge.b.name}`, `${edge.type}|${edge.b.name}|${edge.a.name}`]) if (!edges.has(key)) edges.set(key, edge);
    }
    return { net, nodes, truths, edges, TYPES, plan, sameRoot, twinNames, betrays, saysShort, builder: createBuilder(net) };
});

test('každý den od 30. 12. 2026 má pět let dopředu svůj řetěz a cvičných je aspoň sto', () => {
    assert.equal(Hotove.FROM, '2026-12-30');
    assert.equal(Chain.READY_FROM, Hotove.FROM);
    assert.equal(Hotove.LAST, '2031-12-31');
    assert.equal(DAYS.length, 1828);
    for (const { day, chain } of CHAINS) assert.ok(chain, `${day} nemá řetěz`);
    assert.ok(PRACTICE.length >= 100 && PRACTICE.every(({ chain }) => chain));
    // V souboru měsíce jsou jen jeho dny
    for (const [part, file] of files) for (const day of Object.keys(file.days)) assert.equal(day.slice(0, 7), part);
    const listed = fs.readdirSync(path.join(ROOT, Hotove.FOLDER)).sort();
    assert.deepEqual(listed, [...files.keys()].map(part => `${part}.json`).concat(`${Hotove.PRACTICE}.json`).sort());
});

test('řetěz má stejný tvar jako dřív: projde kontrolou uloženého řetězu beze ztráty', () => {
    for (const { day, chain } of ALL) {
        const clean = Chain.cleanChain(JSON.parse(JSON.stringify(chain)));
        assert.ok(clean, day);
        assert.deepEqual(clean, chain, day);
        assert.ok(chain.questions.every(question => question.domain), day);
        chain.questions.forEach((question, i) => {
            assert.equal(question.k, i + 1);
            assert.equal(question.from.id, i ? chain.questions[i - 1].to.id : chain.start.id, 'odpověď je začátkem další otázky');
        });
    }
});

test('čtyři různé možnosti a mezi nimi jedna správná, Záchrana je jiný druh otázky', () => {
    for (const { day, chain } of ALL) {
        const path = new Set([chain.start.id, ...chain.questions.map(question => question.to.id)]);
        assert.equal(path.size, 8, `${day}: osm různých věcí`);
        for (const question of chain.questions) {
            const at = `${day} č. ${question.k}`;
            assert.equal(new Set(question.options.map(x => x.id)).size, 4, at);
            assert.equal(question.options[question.answer].id, question.to.id, at);
            for (const x of question.options) if (x.id !== question.to.id) assert.ok(!path.has(x.id), `${at}: ${x.name} je v řetězu`);
            const r = question.rescue;
            assert.ok(r, `${at}: chybí Záchrana`);
            assert.notEqual(r.rel, question.rel, at);
            assert.notEqual(r.text, question.text, at);
            if (r.same) {
                assert.ok(r.keep.length >= 2 && r.extra.length === 3, at);
                assert.ok(!r.keep.includes(question.to.id), at);
                assert.equal(new Set([question.to.id, ...r.keep, ...r.extra.map(x => x.id)]).size, 1 + r.keep.length + 3, at);
            } else {
                assert.equal(new Set(r.options.map(x => x.id)).size, 4, at);
                assert.equal(r.options[r.answer].id, r.to.id, at);
                assert.ok(!path.has(r.to.id), `${at}: Záchrana neprozradí další článek`);
            }
        }
    }
});

test('každá vazba je v síti a žádná nesprávná možnost v ní s otázkou spojená není', async () => {
    const { edges, truths } = await sit;
    const check = (rel, from, to, options, at) => {
        assert.ok(edges.has(`${rel}|${from}|${to}`), `${at}: v síti není ${rel} ${from} – ${to} (po změně sítě spusť scripts/build-retezovka-hotove.mjs)`);
        for (const name of options) if (name !== to) assert.ok(!truths.has(`${from}#${name}`), `${at}: ${from} – ${name} je také pravda`);
    };
    for (const { day, chain } of ALL) for (const question of chain.questions) {
        const at = `${day} č. ${question.k}`;
        check(question.rel, question.from.name, question.to.name, question.options.map(x => x.name), at);
        const r = question.rescue;
        if (r.same) check(r.rel, r.from.name, question.to.name, [...question.options.filter(x => r.keep.includes(x.id)), ...r.extra].map(x => x.name), `${at} Záchrana`);
        else check(r.rel, r.from.name, r.to.name, r.options.map(x => x.name), `${at} Záchrana`);
    }
});

// Všechny otázky i Záchrany jako { rel, from, to, options, text, at }
const ASKED = ALL.flatMap(({ day, chain }) => chain.questions.flatMap(question => {
    const r = question.rescue;
    const at = `${day} č. ${question.k}`;
    const names = (list) => list.map(x => x.name);
    return [{ rel: question.rel, from: question.from.name, to: question.to.name, options: names(question.options), text: question.text, explain: question.explain, at },
        { rel: r.rel, from: r.from.name, to: r.same ? question.to.name : r.to.name, text: r.text, explain: r.explain, at: `${at} Záchrana`,
            options: r.same ? names([...question.options.filter(x => r.keep.includes(x.id)), ...r.extra, question.to]) : names(r.options) }];
}));

test('otázka a správná odpověď nemají stejný kořen slova (box a boxerské rukavice)', async () => {
    const { net, sameRoot } = await sit;
    assert.ok(sameRoot('Box', 'Boxerské rukavice') && sameRoot('Rýn', 'Kolín nad Rýnem') && sameRoot('Buk', 'Bukvice'));
    assert.ok(!sameRoot('Box', 'Ring') && !sameRoot('Praha', 'Brno'));
    // Hlásky se střídají a některé kořeny jsou vypsané (tvary.txt, oddíl pribuzne)
    for (const [one, other] of [['Praha', 'Pražské jaro'], ['Praha', 'Pražský hrad'], ['Volha', 'Volgograd'], ['Pavouk', 'Pavučina'], ['Budapešť', 'Budínský hrad'], ['Krakonoš', 'Krkonošské pohádky'],
        ['Karel IV.', 'Karlštejn'], ['Karel IV.', 'Karlův most'], ['Václav Havel', 'Olga Havlová'], ['Irsko', 'Irština'], ['Turecko', 'Dobytí Konstantinopole Turky'], ['Růže šípková', 'Šípek'], ['Srnec', 'Srnče'],
        ['Růžová', 'Růženín'], ['Radon', 'Radioaktivní plyn ze sklepů'], ['Polsko', 'Polonéza'], ['Brazílie', 'Brasília'], ['Salzach', 'Salcburk']]) {
        assert.ok(sameRoot(one, other, '', net.forms) && sameRoot(other, one, '', net.forms), `${one} a ${other}`);
    }
    for (const { from, to, text, at } of ASKED) assert.equal(sameRoot(from, to, text, net.forms), '', `${at}: ${text} ${to}`);
});

test('odpověď další otázky není ani jiným tvarem v otázce, vysvětlení ani Záchraně toho předchozího článku', async () => {
    const { net, nodes, edges, betrays, saysShort } = await sit;
    const node = (name, kind) => [...nodes.get(name)].find(x => !kind || x.kind === kind);
    const told = (name, text, kind) => betrays(node(name, kind), text, net.forms);
    assert.ok(told('Praha', 'Růžový tank: přebarvený pomník v Praze.') && told('Karel IV.', 'Václav IV.: syn a nástupce Karla IV.') && told('Říp', 'Praotec Čech: příchod na horu Říp.'));
    assert.ok(told('Býk', 'Európa: únos Diem v podobě býka.', 'zvire') && told('Lev', 'Mufasa patří do filmu Lví král z roku 1994.', 'zvire') && told('Oko', 'Ódin: obětoval oko za moudrost.'));
    // Křestní jméno, obecná slova a jen podobná slova nic neprozradí
    assert.ok(!told('Karel Gott', 'Dílo R.U.R. napsal Karel Čapek.') && !told('Praha', 'Dílo Prase na farmě') && !told('Spojené státy americké', 'Která část těla je spojená se jménem Zeus?'));
    // Krátké jméno na kmen nestačí, hlídá se jako celé slovo a u všech dalších článků
    assert.ok(saysShort(node('Řím'), 'Vlk patří ke klubu AS Řím.') && !saysShort(node('Řím'), 'Římská mytologie'));
    for (const { day, chain } of ALL) chain.questions.forEach((question, index) => {
        const texts = [question.text, question.explain, question.rescue.text, question.rescue.explain];
        const answer = (q) => { const edge = edges.get(`${q.rel}|${q.from.name}|${q.to.name}`); return edge.a.name === q.to.name ? edge.a : edge.b; };
        chain.questions.slice(index + 1).forEach((later, step) => {
            const to = answer(later);
            for (const text of texts) assert.ok(!(step === 0 && betrays(to, text, net.forms)) && !saysShort(to, text), `${day} č. ${question.k}: „${text}“ prozradí ${to.name}`);
        });
    });
});

test('nadřazená a podřazená věc nejsou nikdy spolu v možnostech (víno a Chianti, ucho a hlava)', async () => {
    const { nodes, net, builder } = await sit;
    for (const part of ['nadrazene', 'nenabizet']) {
        assert.ok(Object.keys(net.forms[part]).length, part);
        for (const [one, others] of Object.entries(net.forms[part])) for (const name of [one, ...others.split(';').map(x => x.trim())]) assert.ok(nodes.has(name) || [...net.nodes.values()].some(x => x.key === name), `tvary.txt, ${part}: ${name} v síti není`);
    }
    const node = (name) => [...nodes.get(name)][0];
    assert.ok(builder.nested(node('Víno'), node('Chianti')) && builder.nested(node('Chianti'), node('Víno')) && !builder.nested(node('Víno'), node('Pivo')));
    for (const { options, text, at } of ASKED) assert.ok(!builder.crowded(options.map(node)), `${at}: ${text} ${options.join(' | ')}`);
});

test('otázka na dobu nestojí hned vedle jiné otázky na dobu téže věci (rok, událost, století)', async () => {
    const { nodes, plan } = await sit;
    const time = (name) => [...nodes.get(name)].some(x => plan.TIME_KINDS.has(x.kind));
    for (const { day, chain } of ALL) chain.questions.forEach((question, index) => {
        if (index) assert.ok(!(time(chain.questions[index - 1].from.name) && time(question.to.name)), `${day} č. ${question.k}: ${chain.questions[index - 1].from.name}, ${question.from.name}, ${question.to.name}`);
        // Vysvětlení neřekne rok, když se další otázka ptá na dobu
        const next = chain.questions[index + 1];
        if (next && time(next.to.name)) for (const text of [question.explain, question.rescue.explain]) assert.doesNotMatch(text, /vznikla roku \d|z roku \d|vznik \d{4}/, `${day} č. ${question.k}`);
    });
});

test('jména v množném čísle mají sloveso v množném čísle', async () => {
    const { nodes, net, TYPES } = await sit;
    for (const name of Object.keys(net.forms.mnozne)) assert.ok(nodes.has(name) && [...nodes.get(name)].some(x => x.plural), `tvary.txt, mnozne: ${name}`);
    const node = (name) => [...nodes.get(name)][0];
    assert.equal(TYPES.stavbamesto.rev(node('Španělské schody')), 'Ve kterém městě se nacházejí Španělské schody?');
    assert.equal(TYPES.stavbamesto.rev(node('Koloseum')), 'Ve kterém městě se nachází Koloseum?');
    assert.match(TYPES.postava.why({ name: 'Sněhová královna' }, node('Kaj a Gerda')), /^Kaj a Gerda jsou postavy z díla/);
    const many = [...nodes].filter(([, set]) => [...set].some(x => x.plural)).map(([name]) => name);
    for (const { from, to, text, explain, at } of ASKED) for (const name of [from, to]) if (many.includes(name)) {
        for (const verb of ['nachází se', 'se nachází', 'pochází', 'má', 'je', 'pochází z']) assert.ok(!text.includes(`${verb} ${name}`) && !explain.startsWith(`${name} ${verb} `), `${at}: ${text} ${explain}`);
    }
});

test('části těla, děti bohů a názvy filmů mají jednoznačné znění', async () => {
    const { nodes, edges, TYPES, builder } = await sit;
    const node = (name) => [...nodes.get(name)][0];
    assert.equal(TYPES.telocast.fwd(node('Albert Einstein')), 'Která část těla je spojená se jménem Albert Einstein?');
    assert.equal(TYPES.mytrodic.fwd(node('Zeus')), 'Koho má v mýtech, legendách nebo bibli mezi svými dětmi Zeus?');
    for (const { text, explain, at } of ASKED) for (const part of [text, explain]) assert.doesNotMatch(part, /potom[ek]|proslulost/, at);
    // Rodič a dítě, vnuk nikdy
    for (const edge of edges.values()) if (edge.type === 'mytrodic') assert.match(TYPES.mytrodic.why(edge.a, edge.b, edge), /(dítě|děti) (postavy|postav) jménem/);
    // Název uvnitř věty začíná malým písmenem jen u věci, ne u filmu nebo knihy (tvary.txt, malymi)
    for (const { from, to, text, explain, at } of ASKED) for (const name of [from, to]) if ([...nodes.get(name)].some(x => ['film', 'kniha', 'serial'].includes(x.kind)) && [...nodes.get(name)].length === 1) {
        const small = name.charAt(0).toLocaleLowerCase('cs') + name.slice(1);
        if (small !== name) for (const part of [text, explain]) assert.ok(!part.includes(`filmu ${small}`) && !part.includes(`knize ${small}`) && !part.includes(`dílo ${small}`), `${at}: ${part}`);
    }
    assert.ok(builder);
});

test('nápověda ke jménu má mezi nesprávnými možnostmi aspoň dvě jména ze stejného oboru', async () => {
    const { edges, builder } = await sit;
    let checked = 0;
    for (const { day, chain } of CHAINS) for (const question of chain.questions) {
        const edge = edges.get(`${question.rel}|${question.from.name}|${question.to.name}`);
        const to = edge.a.name === question.to.name ? edge.a : edge.b;
        const need = builder.fieldNeed(edge, to, builder.wrongPool(edge, to === edge.b));
        if (!need) continue;
        checked += 1;
        const same = question.options.map(x => x.name).filter(name => name !== to.name).filter(name => builder.wrongPool(edge, to === edge.b).some(x => x.name === name && builder.sameField(x, to)));
        assert.ok(same.length >= need, `${day} č. ${question.k}: ${question.text} ${question.options.map(x => x.name).join(' | ')}`);
    }
    assert.ok(checked > 30, String(checked));
});

test('jedna věc nemá v síti dva názvy (Obraz a Portrét Doriana Graye)', async () => {
    const { net, twinNames } = await sit;
    assert.deepEqual(twinNames(net), [], 'sjednoť název, nebo zapiš dvojici různých věcí do tvary.txt do oddílu ruzne');
    const twins = twinNames({ forms: {}, nodes: new Map(['Obraz Doriana Graye', 'Portrét Doriana Graye', 'Házmburk', 'Hazmburk', 'Pretorie', 'Pretoria', 'Hamlet', 'Hobit'].map(key => [key, { key, kind: 'kniha' }])) });
    assert.equal(twins.length, 3, twins.join(', '));
});

test('tragédie není nesprávnou možností u zábavných otázek, jen u dějin', async () => {
    const { net, edges } = await sit;
    const sad = new Set([...net.nodes.values()].filter(node => net.forms.tragedie[node.key]).map(node => node.name));
    for (const name of ['Koncentrační tábor Osvětim', 'Útoky na Světové obchodní centrum', 'Nápis Arbeit macht frei', 'Vražda ve sprše']) assert.ok(sad.has(name), name);
    const fun = new Set(['sport', 'film', 'jidlo', 'hudba', 'architektura', 'zemepis', 'umeni', 'technika', 'veda', 'priroda', 'mytologie']);
    const fiction = new Set([...net.nodes.values()].filter(node => net.forms.tragedie[node.key] === 'příběh').map(node => node.name));
    const { TYPES } = await sit;
    for (const { rel, from, to, options, at } of ASKED) {
        if (sad.has(from) || sad.has(to)) continue;
        const edge = edges.get(`${rel}|${from}|${to}`);
        const domain = TYPES[rel].domain;
        for (const name of options) if (sad.has(name) && !(fiction.has(name) && (['film', 'literatura'].includes(domain) || rel === 'napoveda'))) {
            assert.ok(!fun.has(domain), `${at}: ${name} u otázky ${from} – ${to}`);
            if (rel === 'mesic' || rel === 'napoveda') assert.ok([edge.a, edge.b].some(node => ['udalost', 'osoba'].includes(node.kind)), `${at}: ${name} u otázky ${from} – ${to}`);
        }
    }
});

test('názvy, které mají víc významů, jsou v řetězech rozlišené', async () => {
    const { net } = await sit;
    const vague = ['Alžběta I.', 'Povodně v Praze', 'Povodně na Moravě', 'Colombo', 'Zrušení nevolnictví', 'Stmelený písek', 'Mlži a škeble', 'Karel III. Britský'];
    for (const { from, to, options, text, at } of ASKED) for (const name of vague) assert.ok(![from, to, ...options].includes(name), `${at}: ${name} (${text})`);
    // Biblický David smí zůstat, socha je vždycky Michelangelův David
    for (const { rel, from, to, options, at } of ASKED) if (['sochar', 'sochamesto', 'malir', 'material'].includes(rel)) assert.ok(![from, to, ...options].some(name => name === 'David' || name === 'Pieta'), at);
    for (const { text, at } of ASKED) assert.doesNotMatch(text, /slavný člověk nebo hrdina|Mluvíš na mě/, at);
    // Stejnojmenný film z jiné doby nebo země: Život je krásný (1946 a 1997), Titanic (1943, 1953 a 1997), Wolverine (2009 a 2013)
    for (const [title, wrong] of [['Život je krásný', ['40. léta 20. století', 'Spojené státy americké']], ['Titanic', ['40. léta 20. století', '50. léta 20. století']], ['Wolverine', ['Léta 2000 až 2009']]]) {
        for (const { from, to, options, at } of ASKED) if (from === title || options.includes(title)) for (const name of wrong) assert.ok(from === title ? to === name || !options.includes(name) : from !== name, `${at}: ${title} a ${name}`);
    }
    // Zdeněk Svěrák je u Járy Cimrmana odpověď, Ladislav Smoljak a Jiří Šebánek nikdy špatná možnost
    assert.ok(net.edges.some(edge => edge.truth && edge.a.name === 'Ladislav Smoljak' && edge.b.name === 'Jára Cimrman'));
});

test('obtížnost: první dva články zná skoro každý, dny se liší jen málo a Záchrana není těžší než otázka', async () => {
    const { edges, plan } = await sit;
    const level = (rel, from, to) => plan.base(edges.get(`${rel}|${from}|${to}`));
    for (const { day, chain } of ALL) {
        const levels = chain.questions.map(question => level(question.rel, question.from.name, question.to.name));
        levels.forEach((value, i) => assert.ok(value >= plan.LIMITS[i][0] && value <= plan.LIMITS[i][1], `${day} č. ${i + 1}: ${value}`));
        assert.ok(levels[0] <= 1.5 && levels[1] <= 1.5, day);
        const sum = levels.reduce((total, value) => total + value, 0);
        assert.ok(sum >= plan.SUM[0] - 1e-9 && sum <= plan.SUM[1] + 1e-9, `${day}: ${sum}`);
        chain.questions.forEach((question, i) => {
            const r = question.rescue;
            assert.ok(level(r.rel, r.from.name, r.same ? question.to.name : r.to.name) <= Math.max(1, levels[i]), `${day} č. ${i + 1}: těžší Záchrana`);
        });
    }
});

test('odbornější vazba nejvýš jedna, jen v článcích 6 a 7, a nikdy učitelé, bitvy ani slohy tam a zpět', async () => {
    const { TYPES } = await sit;
    for (const { day, chain } of ALL) {
        const expert = chain.questions.filter(question => TYPES[question.rel].expert);
        assert.ok(expert.length <= 1 && expert.every(question => question.k >= 6), day);
    }
    for (const type of ['ucitel', 'zak', 'bitva', 'umrti']) assert.ok(!TYPES[type], type);
});

test('dvojice se vrací nejdřív za půl roku a jen obráceně, věc nejdřív za měsíc (země, města a obory dřív, vždy s jinou dvojicí)', async () => {
    const { nodes, plan } = await sit;
    assert.ok(plan.NODE_REST >= 30 && plan.PAIR_REST >= 400 && plan.TURN_REST >= 180);
    const restOf = (name) => Math.min(...[...nodes.get(name)].map(node => plan.restNeeded(node)));
    const pairs = new Map();
    const seen = new Map();
    for (const { day, chain } of CHAINS) {
        for (const question of chain.questions) {
            const pair = [question.from.name, question.to.name].sort().join('#');
            const back = question.from.name > question.to.name;
            for (const past of pairs.get(pair) || []) assert.ok(gapOf(past.day, day) >= (past.back === back ? plan.PAIR_REST : plan.TURN_REST), `${pair}: ${past.day} a ${day}`);
            pairs.set(pair, [...(pairs.get(pair) || []), { day, back }]);
        }
        for (const { name } of [chain.start, ...chain.questions.map(question => question.to)]) {
            if (seen.has(name)) assert.ok(gapOf(seen.get(name), day) >= restOf(name), `${name}: ${seen.get(name)} a ${day}`);
            seen.set(name, day);
        }
    }
    // Cvičná řetězovka neprozradí nic z nejbližších řetězů dne
    const near = new Set(CHAINS.slice(0, plan.TURN_REST).flatMap(({ chain }) => chain.questions.map(question => [question.from.name, question.to.name].sort().join('#'))));
    for (const { day, chain } of PRACTICE) for (const question of chain.questions) assert.ok(!near.has([question.from.name, question.to.name].sort().join('#')), `${day}: ${question.from.name} – ${question.to.name}`);
});

test('žádné dva řetězy nemají stejnou cestu ani víc než tři společné věci za sebou, ani cvičné', async () => {
    const { plan } = await sit;
    assert.equal(plan.SHARED, 3);
    assert.deepEqual(plan.pieces(['a', 'b', 'c', 'd', 'e']), ['a>b>c>d', 'b>c>d>e']);
    assert.deepEqual(plan.pieces(['d', 'c', 'b', 'a']), ['a>b>c>d'], 'úsek čtený pozpátku je stejný');
    const paths = new Map();
    const pieces = new Map();
    for (const { day, chain } of ALL) {
        const names = [chain.start, ...chain.questions.map(question => question.to)].map(({ name }) => name.toLocaleLowerCase('cs'));
        const path = names.join('>');
        assert.ok(!paths.has(path), `${day} má stejnou cestu jako ${paths.get(path)}`);
        paths.set(path, day);
        for (const piece of plan.pieces(names)) {
            assert.ok(!pieces.has(piece), `${day} a ${pieces.get(piece)}: společné ${piece}`);
            pieces.set(piece, day);
        }
    }
    assert.equal(paths.size, CHAINS.length + PRACTICE.length);
});

test('stejná otázka se stejnou odpovědí se v řetězu dne vrátí nejdřív za 400 dní, v Záchraně za 45', async () => {
    const { plan } = await sit;
    const last = new Map();
    const rescues = new Map();
    for (const { day, chain } of CHAINS) for (const { text, to } of chain.questions) {
        const key = `${text} ${to.name}`;
        if (last.has(key)) assert.ok(gapOf(last.get(key), day) >= plan.PAIR_REST, `${key}: ${last.get(key)} a ${day}`);
        last.set(key, day);
    }
    for (const { day, chain } of CHAINS) for (const { rescue, to } of chain.questions) {
        const key = `${rescue.text} ${(rescue.same ? to : rescue.to).name}`;
        if (rescues.has(key)) assert.ok(gapOf(rescues.get(key), day) >= 45, `Záchrana ${key}: ${rescues.get(key)} a ${day}`);
        rescues.set(key, day);
    }
});

test('řetěz střídá okruhy: skoro vždy aspoň čtyři, nikdy méně než tři', () => {
    const kinds = ALL.map(({ chain }) => new Set(chain.questions.map(question => question.domain)).size);
    ALL.forEach(({ day }, i) => assert.ok(kinds[i] >= 3, day));
    assert.ok(kinds.filter(count => count >= 4).length >= ALL.length * 0.9, `čtyři a více: ${kinds.filter(count => count >= 4).length} z ${ALL.length}`);
});

test('texty: bez chyb v šabloně, bez „osobnosti X“, bez středníků a tří teček, správná odpověď není v otázce', () => {
    for (const { day, chain } of ALL) for (const question of chain.questions) for (const part of [question, question.rescue]) {
        const at = `${day} č. ${question.k}`;
        assert.match(part.text, /^\p{Lu}.*\?$/u, at);
        assert.match(part.explain, /^[\p{L}\p{N}„].*[.!?“]$/u, `${at}: ${part.explain}`);
        for (const text of [part.text, part.explain]) assert.doesNotMatch(text, /undefined|null|NaN|\.\.|…|;|osobnost[ií] \p{Lu}| {2}|\p{L}\.\.|\( /u, `${at}: ${text}`);
        assert.ok(part.text.length <= 130 && part.explain.length <= 220, `${at}: ${part.text} ${part.explain}`);
        for (const { name } of question.options) assert.ok(name.length <= 60 && !/[;…]/.test(name), `${at}: ${name}`);
    }
    for (const { day, chain } of ALL) assert.ok(chain.questions.every(question => question.from.kind && Chain.iconFor(question.to.kind)), day);
});

test('soubory neprozrazují odpovědi na první pohled a zápis tam a zpět nic neztratí', () => {
    const plain = CHAINS.slice(0, 40).flatMap(({ day, chain }) => chain.questions.map(question => ({ day, name: question.to.name })).filter(({ name }) => name.length > 5));
    for (const { day, name } of plain) assert.ok(!month(Hotove.partOf(day)).days[day].includes(name), `${day}: ${name}`);
    assert.notEqual(Hotove.encode('Karlův most', '2027-01'), Hotove.encode('Karlův most', '2027-02'));
    for (const text of ['Příliš žluťoučký kůň úpěl ďábelské ódy 123', 'QWX „Čapek“']) assert.equal(Hotove.decode(Hotove.encode(text, '2027-01'), '2027-01'), text);
    for (const { chain } of [CHAINS[0], CHAINS[100], PRACTICE[0]]) assert.deepEqual(Hotove.unpack(Hotove.pack(chain), chain.seed), chain);
    assert.equal(Hotove.read(null, '2027-01-01'), null);
    assert.equal(Hotove.read({ days: {} }, '2027-01-01'), null);
    assert.equal(Hotove.read({ days: { '2027-01-01': 'nesmysl' } }, '2027-01-01'), null);
});

test('soubor měsíce je malý a další měsíc se stahuje předem až koncem měsíce', () => {
    for (const part of files.keys()) assert.ok(fs.statSync(path.join(ROOT, Hotove.fileOf(part))).size < 150000, part);
    assert.equal(Hotove.nextPart('2027-01-10'), '');
    assert.equal(Hotove.nextPart('2027-01-22'), '2027-02');
    assert.equal(Hotove.nextPart('2027-12-31'), '2028-01');
    assert.equal(Hotove.nextPart(Hotove.LAST), '');
    assert.ok(!Hotove.covers('2026-12-29') && Hotove.covers('2026-12-30') && Hotove.covers(Hotove.LAST) && !Hotove.covers(Chain.addDays(Hotove.LAST, 1)));
});

test('service worker má předem jen soubor tohoto a příštího měsíce a oba existují', () => {
    const shellAt = (now) => {
        class Clock extends Date { constructor(...args) { super(...(args.length ? args : [now])); } }
        const sandbox = { self: { addEventListener() {}, location: { href: 'https://app.test/sw.js', origin: 'https://app.test' } }, caches: {}, URL, Date: Clock, fetch() {}, Request: class {}, Response: class {} };
        vm.createContext(sandbox);
        vm.runInContext(`${read('sw.js')}\n;globalThis.__shell = APP_SHELL;`, sandbox);
        return [...sandbox.__shell].filter(entry => entry.startsWith(Hotove.FOLDER));
    };
    assert.deepEqual(shellAt('2026-12-28T10:00:00Z'), ['data/retezovka/2026-12.json', 'data/retezovka/2027-01.json']);
    assert.deepEqual(shellAt('2027-12-31T10:00:00Z'), ['data/retezovka/2027-12.json', 'data/retezovka/2028-01.json']);
    assert.deepEqual(shellAt('2028-12-05T10:00:00Z'), ['data/retezovka/2028-12.json', 'data/retezovka/2029-01.json']);
    assert.deepEqual(shellAt('2031-12-05T10:00:00Z'), ['data/retezovka/2031-12.json']);
    assert.deepEqual(shellAt('2032-06-05T10:00:00Z'), []);
    for (const file of [...shellAt('2026-12-28T10:00:00Z'), ...shellAt('2028-12-05T10:00:00Z'), ...shellAt('2031-12-05T10:00:00Z')]) assert.ok(fs.existsSync(path.join(ROOT, file)), file);
});

test('cvičná řetězovka: napřed řetězy, které na zařízení ještě nebyly, dvakrát za sebou nikdy stejný', () => {
    let seen;
    const played = [];
    for (let i = 0; i < 12; i += 1) { const next = Hotove.nextPractice(5, seen, () => 0.99); played.push(next.index); seen = next.seen; }
    assert.deepEqual([...played.slice(0, 5)].sort(), [0, 1, 2, 3, 4]);
    for (let i = 1; i < played.length; i += 1) assert.notEqual(played[i], played[i - 1]);
    assert.deepEqual(Chain.parseState({ practice: [3, 'x', -1, 2] }).practice, [3, 2]);
    assert.equal('practice' in Chain.parseState({}), false);
});

// Ovladač s náhradním okolím: řetěz dne, archiv a cvičná se čtou ze souborů, uložený řetěz ze serveru má přednost a bez dat je hláška
const controller = (over = {}) => {
    const log = { toasts: [], loaded: [], claimed: [], html: '' };
    let screen = '';
    const store = {};
    const element = { set innerHTML(html) { log.html = html; }, get innerHTML() { return log.html; }, scrollTo() {}, querySelector: () => null, querySelectorAll: () => [] };
    const nothing = () => {};
    const ctl = Chain.createController({
        appContent: element, setScreen: (name) => { screen = name; }, getScreen: () => screen, renderHome: () => { screen = 'home'; }, renderIcons: nothing, updateControlsUI: nothing, closePlaceInfo: nothing,
        showToast: (text) => log.toasts.push(text), showDialog: nothing, closeDialog: nothing, uiArt: () => '', avatarHtml: () => '', xpLine: () => '', isLoading: () => false,
        readJson: (key) => (store[key] ? JSON.parse(store[key]) : null), writeJson: (key, value) => { store[key] = JSON.stringify(value); }, signedUser: () => null, social: null,
        loadTopic: () => { throw new Error('téma se načítat nemá'); }, loadCountries: () => { throw new Error('data se načítat nemají'); },
        loadReady: async (part) => { log.loaded.push(part); return load(part); }, frozenChain: async () => null, claimChain: async (day, chain) => { log.claimed.push(day); return chain; },
        paintHome: nothing, archive: null, ...over
    });
    return { ctl, log, store };
};
const plain = (html) => html.replace(/<[^>]+>/g, ' ');

test('archiv čte den z předem sestaveného souboru a bez něj nic neskládá, jen to srozumitelně řekne', async () => {
    const { ctl, log } = controller();
    await ctl.openArchive('2027-06-05');
    assert.equal(log.loaded[0], '2027-06');
    const chain = CHAINS.find(({ day }) => day === '2027-06-05').chain;
    for (const { name } of chain.questions[0].options) assert.ok(log.html.includes(name.replace(/&/g, '&amp;')) || plain(log.html).includes(name), name);
    assert.deepEqual(log.claimed, [], 'archiv nic neukládá na server');
    const offline = controller({ loadReady: async () => { throw new Error('bez internetu'); } });
    const quiet = console.error;
    console.error = () => {};
    try { await offline.ctl.openArchive('2027-01-05'); } finally { console.error = quiet; }
    assert.deepEqual(offline.log.toasts, ['Řetězovku toho dne se teď nepodařilo načíst. Zkus to za chvíli.']);
});

test('řetěz uložený na serveru má přednost před souborem', async () => {
    const other = CHAINS[3].chain;
    const { ctl, log } = controller({ frozenChain: async () => other });
    await ctl.openArchive('2027-01-05');
    assert.deepEqual(log.loaded, []);
    assert.ok(plain(log.html).includes(other.questions[0].options[0].name));
});

test('cvičná řetězovka se bere ze souboru a pamatuje si, co už bylo', async () => {
    const { ctl, log, store } = controller();
    await ctl.actions['chain-practice']();
    assert.deepEqual(log.loaded, [Hotove.PRACTICE]);
    assert.equal(JSON.parse(store[Chain.KEY]).practice.length, 1);
    await ctl.actions['chain-practice']();
    assert.equal(new Set(JSON.parse(store[Chain.KEY]).practice).size, 2);
});
