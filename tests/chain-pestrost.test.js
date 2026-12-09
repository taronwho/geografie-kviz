// Pestrost Řetězovky (chain-pestrost.js a pravidla hledání v chain.js, řetěz dne od Chain.VARIETY_FROM a cvičná řetězovka hned):
// dny před VARIETY_FROM beze změny (snímek tests/chain-v3-snapshot.json, sestavený kódem před změnou), graf těch dnů bez nových uzlů a vazeb,
// každá hrana nové vazby dává správnou otázku (nesprávné možnosti vazbu nesplňují, stejný druh, nepodobná jména, čeština), české tvary
// názvů bitev, žádná otázka, na kterou odpověď plyne z příbuzenské vazby (Roosevelt → Truman → „Ze které země pochází Truman?“),
// u kategorických vazeb (sloh, směr, období, pohoří, nerost, stát) žádná nesprávná možnost z kategorie, která se se správnou překrývá,
// a ukazatele 60 dní od VARIETY_FROM a cvičných řetězů: nejvýš tři články z jednoho oboru, nejvýš dvě životopisné vazby, začátek ze
// skupiny dne, nové vazby v řetězech a málo opakovaných dvoukrokových úseků do 14 dní.
// Datum VARIETY_FROM je jen v chain.js: test ho čte z exportu.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Chain = require('../chain.js');
const Pestrost = require('../chain-pestrost.js');
const core = require('../quiz-core.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const sources = Object.fromEntries(Chain.SOURCES.map(topic => [topic, JSON.parse(read(`data/${topic}.json`)).items]));
const countries = JSON.parse(read('data/countries.json')).countries;
const extra = JSON.parse(read(Chain.EXTRA_FILE));
const graph = Chain.buildGraph(sources, countries, extra);
const old = Chain.graphVariant(graph, 2);
const FRESH = Chain.RELATIONS.filter(rel => rel.since === true);
const NEW_KINDS = Object.keys(Pestrost.KINDS).concat('philosopher');
const PERSON_KINDS = new Set([...Pestrost.PRIZE_KINDS, 'inventor', 'chef']);
const linkOf = (node, key) => (node && node.link && node.link[key]) || new Set();
const plain = (text) => ` ${core.normalizeAnswer(text)} `;
const hash = (chain) => crypto.createHash('sha256').update(JSON.stringify(chain)).digest('hex');
const dayIndex = (day) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86400000);
const DAYS = Array.from({ length: 60 }, (_, i) => Chain.addDays(Chain.VARIETY_FROM, i));

// Odpověď plyne z příbuzenské vazby dřívějšího článku: osobnost spojená nástupcem, manželstvím, rodičem, učitelem či kapelou s jinou
// osobností a pak otázka na její zemi, říši, rodiště či místo úmrtí, které má i ta druhá
const kinReveals = (g, chain) => {
    const kin = new Map();
    const found = [];
    for (const question of chain.questions) {
        if (Pestrost.ORIGIN_RELS.has(question.rel)) {
            for (const id of kin.get(question.from.id) || []) if (Pestrost.sharesOrigin(g.nodes.get(id), g.nodes.get(question.to.id), linkOf)) found.push(`${g.nodes.get(id).name} → ${question.from.name} → ${question.text}`);
        }
        if (Pestrost.KIN_RELS.has(question.rel)) kin.set(question.to.id, [...new Set([...(kin.get(question.to.id) || []), question.from.id, ...(kin.get(question.from.id) || [])])]);
    }
    return found;
};

test('VARIETY_FROM: jediné datum v chain.js, dny před ním beze změny (snímek kódu před změnou), cvičná řetězovka s pestrostí hned', () => {
    const snapshot = JSON.parse(read('tests/chain-v3-snapshot.json'));
    const lastOld = Chain.addDays(Chain.VARIETY_FROM, -1);
    assert.ok(!Chain.varietyDay(lastOld) && Chain.varietyDay(Chain.VARIETY_FROM) && Chain.varietyDay(Chain.addDays(Chain.VARIETY_FROM, 400)));
    assert.ok(Chain.varietyDay('') && Chain.varietyDay(undefined), 'cvičná řetězovka (bez dne) má pestrost hned');
    assert.deepEqual(Chain.graphOptionsFor(lastOld), { variety: false, more: false });
    assert.deepEqual(Chain.graphOptionsFor(Chain.VARIETY_FROM).variety, true);
    // Snímek pokrývá všechny dny od NEW_FROM do posledního dne před VARIETY_FROM
    const days = Object.keys(snapshot.hashes);
    const expected = [];
    for (let day = Chain.NEW_FROM; day < Chain.VARIETY_FROM; day = Chain.addDays(day, 1)) expected.push(day);
    assert.deepEqual(days, expected);
    for (const day of days) {
        // Jako ovladač v aplikaci: témata a položky ke dni (core.itemsAsOf) a graf s pravidly dne
        const daySources = Object.fromEntries(Chain.sourcesFor(day).map(topic => [topic, core.itemsAsOf(sources[topic], day)]));
        const dayGraph = Chain.buildGraph(daySources, countries, extra, Chain.graphOptionsFor(day));
        assert.equal(dayGraph.variety, false, day);
        const chain = Chain.dailyChain(dayGraph, day);
        assert.equal(hash(chain), snapshot.hashes[day], `${day}: řetěz dne se změnil`);
        if (snapshot.full[day]) {
            assert.deepEqual(JSON.parse(JSON.stringify(chain)), snapshot.full[day], day);
            // Graf s pestrostí (výchozí buildGraph) dá starému dni stejný řetěz: dailyChain si vezme graf bez pestrosti (graphVariant)
            const fresh = Chain.buildGraph(daySources, countries, extra);
            assert.equal(hash(Chain.dailyChain(fresh, day)), snapshot.hashes[day], `${day}: řetěz z výchozího grafu`);
        }
        assert.ok([chain.start, ...chain.questions.map(question => question.to)].every(entry => !NEW_KINDS.includes(entry.kind)), day);
        assert.ok(chain.questions.every(question => Chain.RELATION_BY_ID.get(question.rel).since !== true), day);
    }
    // Cvičná řetězovka staví z grafu s pestrostí, ať dostane jakýkoli graf
    assert.equal(hash(Chain.practiceChain(old, 'pestrost-1')), hash(Chain.practiceChain(graph, 'pestrost-1')));
});

test('graf bez pestrosti (dny před VARIETY_FROM) nemá nové uzly ani vazby, graf s pestrostí je má', () => {
    assert.equal(graph.variety, true);
    assert.equal(old.variety, false);
    assert.equal(Chain.graphVariant(old, true), graph, 'druhý graf se postaví jednou a pamatuje se');
    for (const kind of NEW_KINDS) {
        assert.equal((old.byKind.get(kind) || []).length, 0, `${kind} v grafu bez pestrosti`);
        assert.ok((graph.byKind.get(kind) || []).length > 0, `${kind} v grafu s pestrostí`);
    }
    assert.equal(FRESH.length, 15);
    for (const rel of FRESH) {
        assert.equal(old.edges.get(rel.id).size, 0, `${rel.id} v grafu bez pestrosti`);
        assert.ok(graph.edges.get(rel.id).size > 0, `${rel.id} v grafu s pestrostí`);
    }
    // Staré vazby mezi starými uzly zůstaly (graf s pestrostí je nadmnožinou; bez doplnění od CALENDAR_FROM, to hlídá chain-kalendar.test.js)
    const v3 = Chain.graphVariant(old, 3);
    for (const [rel, map] of old.edges) {
        for (const [from, list] of map) for (const to of list) assert.ok((v3.edges.get(rel).get(from) || []).includes(to), `${rel}: ${from} → ${to}`);
    }
});

test('nové vazby: každá hrana dává jednoznačnou otázku (nesprávné možnosti vazbu nesplňují, stejný druh, nepodobná jména, čeština)', () => {
    const rng = Chain.seededRandom('pestrost-hrany');
    const counts = {};
    for (const rel of FRESH) {
        let edges = 0;
        let built = 0;
        for (const [fromId, list] of graph.edges.get(rel.id)) {
            for (const toId of list) {
                edges += 1;
                const a = graph.nodes.get(fromId);
                const b = graph.nodes.get(toId);
                const where = `${rel.id}: ${a.name} → ${b.name}`;
                assert.ok(rel.from.includes(a.kind) && rel.to.includes(b.kind), `${where}: druhy uzlů`);
                // (v grafu i opačný směr, kde ho vazba má)
                const question = Chain.buildQuestion(graph, rel.id, a, b, rng, new Set([a.id]));
                if (!question) continue;
                built += 1;
                assert.equal(question.options.length, 4, where);
                assert.equal(question.options[question.answer].id, b.id, `${where}: správná odpověď`);
                assert.equal(new Set(question.options.map(option => core.normalizeAnswer(option.name))).size, 4, `${where}: různé názvy`);
                const person = PERSON_KINDS.has(b.kind);
                for (const option of question.options) {
                    const x = graph.nodes.get(option.id);
                    assert.equal(x.kind, b.kind, `${where}: stejný druh (${option.name})`);
                    if (option.id === b.id) continue;
                    assert.ok(!(graph.edges.get(rel.id).get(a.id) || []).includes(x.id) && !rel.fits(a, x, graph), `${where}: ${option.name} vazbu nesplňuje`);
                }
                for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
                    const [x, y] = [question.options[i].name, question.options[j].name];
                    assert.ok(!core.isNamePart(x, y) && !core.sameNameStem(x, y, { person }), `${where}: podobná jména ${x} – ${y}`);
                }
                assert.match(question.text, /^[\p{Lu}0-9„].*\?$/u, `${where}: věta s otazníkem (${question.text})`);
                assert.doesNotMatch(question.text, /undefined|null|NaN|\s\s|\.\.|\s[,.?]/, `${where}: text ${question.text}`);
                assert.ok(/\.$/.test(question.explain) && !/undefined|null|NaN|\.\.|\s\s|\(\s|\s\)/.test(question.explain), `${where}: vysvětlení ${question.explain}`);
                // Otázka odpověď neprozradí (jméno odpovědi v ní nestojí)
                assert.ok(plain(b.name).length < 6 || !plain(question.text).includes(plain(b.name)), `${where}: odpověď v otázce ${question.text}`);
                assert.ok(question.domain, `${where}: obor`);
            }
        }
        counts[rel.id] = { edges, built };
        // Otázka se sestaví u skoro každé hrany (jinak chybí dost nesprávných možností)
        assert.ok(built >= edges * 0.9, `${rel.id}: otázka u ${built} z ${edges} hran`);
    }
    // Počty hran (data/retezovka.json variety a data témat)
    const sum = (...ids) => ids.reduce((total, id) => total + counts[id].edges, 0);
    assert.ok(sum('writerMovement') >= 40 && sum('composerPeriod') >= 25 && sum('architectStyle') >= 40, JSON.stringify(counts));
    assert.ok(sum('prizePerson') >= 120 && sum('personOscar') >= 25 && sum('battleCountry') >= 25 && sum('personBattle') >= 150, JSON.stringify(counts));
    assert.ok(sum('workSource') >= 4, JSON.stringify(counts));
});

test('nové vazby: obsah sedí (rok ceny, Oscar podle kategorie, směr jen ze života osobnosti, předloha jiného autora není nesprávnou možností)', () => {
    const named = (kind, name) => (graph.byKind.get(kind) || []).find(node => node.name === name);
    const rel = (id) => Chain.RELATION_BY_ID.get(id);
    // Marie Curie-Skłodowská: Nobelova cena za fyziku i za chemii (obě s rokem)
    const curie = ['physicist', 'chemist'].map(kind => graph.nodes.get(`${kind}:Q7186`));
    assert.ok(curie.every(node => node && node.prizeIds.length === 2), 'Marie Curie-Skłodowská (fyzička i chemička): dvě Nobelovy ceny');
    const physics = graph.nodes.get(`prize:${Pestrost.PRIZES.fyzika.q}`);
    assert.match(rel('prizePerson').explain(physics, curie[0], graph), /získala Nobelovu cenu za fyziku roku 1903\.$/);
    // Osobnost ve dvou tématech má cenu u obou uzlů (jinak by byla nesprávnou možností)
    for (const node of graph.nodes.values()) {
        if (!node.q || !(node.prizeIds || []).length) continue;
        for (const kind of Pestrost.PRIZE_KINDS) {
            const same = graph.nodes.get(`${kind}:${node.q}`);
            if (same) assert.deepEqual(same.prizeIds, node.prizeIds, `${node.name}: ${kind}`);
        }
    }
    // Směr: nesprávná možnost je jen směr, který se životem spisovatele nepotká (dadaismus až po smrti Victora Huga)
    const hugo = named('writer', 'Victor Hugo');
    const romanticism = named('movement', 'Romantismus');
    assert.ok(hugo && romanticism && (graph.edges.get('writerMovement').get(hugo.id) || []).includes(romanticism.id));
    const dada = named('movement', 'Dadaismus');
    assert.ok(dada && !rel('writerMovement').fits(hugo, dada, graph), 'dadaismus po smrti Huga je nesprávná možnost');
    // Oscar: kategorie v otázce (za režii, za hlavní či vedlejší roli), herečky jen mezi herečkami
    const spielberg = graph.nodes.get('director:Q8877');
    const ryan = graph.nodes.get(Object.keys(spielberg.oscars)[0]);
    assert.match(rel('personOscar').ask(spielberg, ryan)[0], /^Za který film dostal Steven Spielberg Oscara za režii\?$/);
    const deNiro = graph.nodes.get('actor:Q36949');
    const godfather = graph.nodes.get(Object.keys(deNiro.oscars)[0]);
    assert.match(rel('filmOscar').ask(godfather, deNiro)[0], /^Kdo dostal Oscara za vedlejší roli ve filmu Kmotr II\?$/);
    const hepburn = graph.nodes.get('actor:Q42786');
    assert.ok(rel('filmOscar').pool(hepburn, graph).every(node => node.sex === 'f'), 'herečky jen mezi herečkami');
    // Předloha: jiné dílo autora předlohy nesprávnou možností není (Troja podle Iliady, ale Odysseia vypráví také o Tróji)
    const troy = named('film', 'Troja');
    const odyssey = named('book', 'Odysseia');
    assert.ok(troy && odyssey && (graph.edges.get('workSource').get(troy.id) || []).includes(named('book', 'Ilias').id));
    assert.ok(rel('workSource').fits(troy, odyssey, graph), 'Odysseia nesmí být nesprávnou možností k Troje');
    // Předloha se jménem díla (Kmotr – Kmotr, Drákula – Dracula) vazbu nemá: otázka by odpověď prozradila
    for (const [film, list] of graph.edges.get('workSource')) for (const id of list) assert.ok(!plain(graph.nodes.get(id).name).includes(plain(graph.nodes.get(film).name)), film);
    // Bitvy: jen jediný dnešní stát, název ho neprozradí, dvě znění sedí s rodem
    for (const battle of graph.byKind.get('battle')) {
        if (!battle.country) continue;
        const country = graph.nodes.get(battle.country);
        assert.ok(!plain(battle.name).includes(plain(country.name)), `${battle.name}: stát v názvu`);
        assert.ok(battle.fight, `${battle.name}: jen bitva či obléhání má stát`);
    }
});

test('bitvy a války: české tvary názvu (věta a 2. pád) a rod slovesa', () => {
    assert.deepEqual(Pestrost.battleForms('Bitva u Slavkova'), { nom: 'bitva u Slavkova', gen: 'bitvy u Slavkova', gender: 'f' });
    assert.deepEqual(Pestrost.battleForms('Třicetiletá válka'), { nom: 'třicetiletá válka', gen: 'třicetileté války', gender: 'f' });
    assert.deepEqual(Pestrost.battleForms('Druhá světová válka'), { nom: 'druhá světová válka', gen: 'druhé světové války', gender: 'f' });
    assert.deepEqual(Pestrost.battleForms('Obléhání Vídně'), { nom: 'obléhání Vídně', gen: 'obléhání Vídně', gender: 'n' });
    assert.deepEqual(Pestrost.battleForms('Napoleonské války'), { nom: 'napoleonské války', gen: 'napoleonských válek', gender: 'p' });
    assert.deepEqual(Pestrost.battleForms('Útok na Pearl Harbor'), { nom: 'útok na Pearl Harbor', gen: 'útoku na Pearl Harbor', gender: 'm' });
    // Vlastní jména s velkým písmenem zůstanou (Sametová revoluce)
    assert.deepEqual(Pestrost.battleForms('Sametová revoluce'), { nom: 'Sametová revoluce', gen: 'Sametové revoluce', gender: 'f' });
    // Název, který neumíme skloňovat, vazby nemá
    assert.equal(Pestrost.battleForms('Operace Overlord (1944)'), null);
    assert.equal(Pestrost.battleForms('Waterloo'), null);
    // V grafu: každá bitva s vazbou má oba tvary a otázka i vysvětlení sedí s rodem
    const verbs = { f: 'odehrála', n: 'odehrálo', m: 'odehrál', p: 'odehrály' };
    for (const battle of graph.byKind.get('battle')) {
        assert.ok(battle.nom && battle.gen && verbs[battle.gender], battle.name);
        if (!battle.country) continue;
        const country = graph.nodes.get(battle.country);
        const ask = Chain.RELATION_BY_ID.get('battleCountry').ask(battle, country);
        assert.ok(ask.every(text => text.includes(` se ${verbs[battle.gender]} ${battle.nom}?`)), ask.join(' | '));
    }
});

// Kategorické vazby: kategorie (sloh, směr, období, pohoří, nerost, historický stát) podmětu, odpovědi či možnosti
const styleOf = (g, key) => (g.byKind.get('style') || []).find(style => style.key === key);
const CATEGORY = {
    landmarkStyle: (g, x) => [x], styleLandmark: (g, x) => [styleOf(g, x.style)], architectStyle: (g, x) => [x], styleArchitect: (g, x) => (x.styleIds || []).map(id => g.nodes.get(id)),
    artistMovement: (g, x) => [x], movementArtist: (g, x) => (x.movementIds || []).map(id => g.nodes.get(id)),
    writerMovement: (g, x) => [x], movementWriter: (g, x) => (x.movementIds || []).map(id => g.nodes.get(id)),
    composerPeriod: (g, x) => [x], periodComposer: (g, x) => (x.periodIds || []).map(id => g.nodes.get(id)),
    periodEra: (g, x) => [x], eraPeriod: (g, x) => [x], peakRange: (g, x) => [x], rangePeak: (g, x) => [g.nodes.get(x.range)],
    gemMineral: (g, x) => [x], mineralGem: (g, x) => [g.nodes.get(x.mineral)], rulerRealm: (g, x) => [x], realmRuler: (g, x) => [g.nodes.get(x.realm)],
    capitalRealm: (g, x) => [x], realmCapital: (g, x) => (g.byKind.get('realm') || []).filter(realm => realm.capitalCity === x.id)
};
const TO_CATEGORY = new Set(['landmarkStyle', 'architectStyle', 'artistMovement', 'writerMovement', 'composerPeriod', 'periodEra', 'eraPeriod', 'peakRange', 'gemMineral', 'rulerRealm', 'capitalRealm']);

test('překryv kategorií: nesprávná možnost není sloh, směr, období, pohoří, nerost ani stát, který se se správnou odpovědí překrývá (od VARIETY_FROM)', () => {
    const named = (g, kind, name) => (g.byKind.get(kind) || []).find(node => node.name === name);
    const over = (kind, x, y) => Pestrost.overlaps(graph, named(graph, kind, x), named(graph, kind, y));
    // Nadřazená, podřazená, sousední fáze, časově se překrývající směr; i opačně
    for (const [kind, x, y] of [['style', 'Klasicismus', 'Empír'], ['style', 'Historismus', 'Novogotika'], ['style', 'Novorenesance', 'Novogotika'], ['style', 'Baroko', 'Rokoko'],
        ['style', 'Gotika', 'Novogotika'], ['style', 'Gotika', 'Renesance'], ['style', 'Islámská architektura', 'Byzantský sloh'], ['movement', 'Avantgarda', 'Kubismus'],
        ['movement', 'Impresionismus', 'Postimpresionismus'], ['movement', 'Romantismus', 'Impresionismus'], ['movement', 'Renesance', 'Manýrismus'], ['movement', 'Abstraktní umění', 'Expresionismus'],
        ['range', 'Kavkaz', 'Velký Kavkaz'], ['range', 'Krkonošsko-jesenická subprovincie', 'Krkonoše'], ['range', 'Karpaty', 'Moravskoslezské Beskydy'], ['mineral', 'Křemen', 'Chalcedon'],
        ['period', 'Kenozoikum', 'Třetihory'], ['period', 'Druhohory', 'Jura'], ['realm', 'Svatá říše římská', 'České království'], ['realm', 'Ruské carství', 'Ruské impérium'],
        ['realm', 'Starověký Řím', 'Byzantská říše'], ['realm', 'Franská říše', 'Karolínská říše']]) {
        assert.ok(over(kind, x, y) && over(kind, y, x), `${x} – ${y} se překrývají`);
    }
    for (const [kind, x, y] of [['style', 'Gotika', 'Baroko'], ['style', 'Empír', 'Historismus'], ['style', 'Islámská architektura', 'Funkcionalismus'], ['movement', 'Impresionismus', 'Surrealismus'],
        ['movement', 'Renesance', 'Romantismus'], ['range', 'Krkonoše', 'Jizerské hory'], ['range', 'Velký Kavkaz', 'Malý Kavkaz'], ['period', 'Trias', 'Jura'],
        ['realm', 'Starověký Egypt', 'Svatá říše římská'], ['mineral', 'Korund', 'Beryl']]) {
        assert.ok(!over(kind, x, y), `${x} – ${y} se nepřekrývají`);
    }
    // Glyptotéka (klasicismus): empír je nesprávná možnost jen v grafu dnů před VARIETY_FROM (ty se nemění)
    const rel = (id) => Chain.RELATION_BY_ID.get(id);
    const glypto = named(graph, 'landmark', 'Glyptotéka');
    assert.equal(glypto.style, 'klasicismus');
    assert.ok(rel('landmarkStyle').fits(glypto, named(graph, 'style', 'Empír'), graph), 'empír u Glyptotéky');
    assert.ok(!rel('landmarkStyle').fits(named(old, 'landmark', 'Glyptotéka'), named(old, 'style', 'Empír'), old), 'starý graf beze změny');
    // Každá hrana kategorické vazby: žádná nesprávná možnost (ani záchranná) se se správnou kategorií nepřekrývá
    const rng = Chain.seededRandom('prekryv-hrany');
    let questions = 0;
    for (const [relId, categoryOf] of Object.entries(CATEGORY)) {
        let built = 0;
        let edges = 0;
        for (const [fromId, list] of graph.edges.get(relId)) {
            for (const toId of list) {
                edges += 1;
                const a = graph.nodes.get(fromId);
                const b = graph.nodes.get(toId);
                const question = Chain.buildQuestion(graph, relId, a, b, rng, new Set([a.id]));
                if (!question) continue;
                built += 1;
                const right = TO_CATEGORY.has(relId) ? [b] : [a];
                for (const option of question.options) {
                    if (option.id === b.id) continue;
                    const cats = categoryOf(graph, graph.nodes.get(option.id)).filter(Boolean);
                    const hit = cats.find(cat => right.some(r => Pestrost.overlaps(graph, r, cat)));
                    assert.ok(!hit, `${relId}: ${question.text} – ${option.name} (${hit && hit.name})`);
                }
            }
        }
        questions += built;
        // (období ve druhohorách nemají tři nesprávné možnosti ani bez překryvu)
        if (edges >= 10) assert.ok(built >= edges * 0.9, `${relId}: sestaveno ${built} z ${edges}`);
    }
    assert.ok(questions > 1500, `${questions} otázek`);
});

test('příbuzenské prozrazení: Roosevelt → Truman a pak „Ve které zemi působil Truman?“ se nesestaví (bez pravidla to bylo v každém čtvrtém cvičném řetězu)', () => {
    const roosevelt = graph.nodes.get('statesman:Q8007');
    const truman = graph.nodes.get('statesman:Q11613');
    const usa = graph.nodes.get(truman.country);
    assert.equal(roosevelt.name, 'Franklin Delano Roosevelt');
    assert.ok((graph.edges.get('successor').get(roosevelt.id) || []).includes(truman.id), 'Roosevelt → nástupce Truman');
    assert.ok((graph.edges.get('personCountry').get(truman.id) || []).includes(usa.id), 'Truman → Spojené státy');
    assert.ok(Pestrost.KIN_RELS.has('successor') && Pestrost.ORIGIN_RELS.has('personCountry'));
    assert.ok(Pestrost.sharesOrigin(roosevelt, usa, linkOf), 'Roosevelt je ze stejné země');
    // Ruční řetěz Roosevelt → Truman → Spojené státy kontrola najde
    const handmade = { questions: [
        { rel: 'successor', from: { id: roosevelt.id, name: roosevelt.name }, to: { id: truman.id }, text: 'Kdo nastoupil po Rooseveltovi?' },
        { rel: 'personCountry', from: { id: truman.id, name: truman.name }, to: { id: usa.id }, text: 'Ve které zemi působil Harry S. Truman?' }
    ] };
    assert.equal(kinReveals(graph, handmade).length, 1);
    // Hledání bez pravidla (graf dnů před VARIETY_FROM) takové řetězy stavělo, s pravidlem ne
    let before = 0;
    for (let i = 0; i < 40; i++) {
        const chain = Chain.generate(old, { seed: `pribuzni-${i}`, practice: true });
        if (chain && kinReveals(old, chain).length) before += 1;
    }
    assert.ok(before >= 3, `bez pravidla ${before} ze 40`);
    for (let i = 0; i < 40; i++) {
        const chain = Chain.generate(graph, { seed: `pribuzni-${i}`, practice: true });
        assert.deepEqual(kinReveals(graph, chain), [], chain.seed);
    }
});

test('60 dní od VARIETY_FROM a 100 cvičných řetězů: obory, životopisné vazby, skupina dne, nové vazby, opakované úseky', () => {
    const daily = [];
    let slowest = 0;
    for (const day of DAYS) {
        const started = Date.now();
        const chain = Chain.dailyChain(graph, day);
        slowest = Math.max(slowest, Date.now() - started);
        assert.ok(chain && chain.questions.length === Chain.LINKS, `${day}: řetěz se postaví`);
        daily.push({ day, chain });
    }
    assert.ok(slowest < 20000, `nejpomalejší den ${slowest} ms`);
    // Nouzová úroveň (rozcestníky kdykoli) skoro nikdy: předposlední úroveň střídá aspoň velké rozcestníky (Paříž, Londýn, Francie)
    const levels = Chain.levelsFor(graph);
    assert.equal(levels[levels.length - 2].hubs, 'big');
    assert.ok(daily.filter(({ chain }) => levels[chain.level].hubs === 'any').length <= 2, 'nouzová úroveň nejvýš ve 2 dnech z 60');
    const practice = Array.from({ length: 100 }, (_, i) => Chain.practiceChain(graph, `pestrost-${i}`));
    const stats = (chains) => {
        let domains = 0;
        let worst = 0;
        let bioWorst = 0;
        let fresh = 0;
        const freshRels = new Set();
        for (const chain of chains) {
            const perDomain = new Map();
            chain.questions.forEach(question => perDomain.set(question.domain, (perDomain.get(question.domain) || 0) + 1));
            domains += perDomain.size;
            worst = Math.max(worst, ...perDomain.values());
            bioWorst = Math.max(bioWorst, chain.questions.filter(question => Pestrost.BIO_RELS.has(question.rel)).length);
            const own = chain.questions.filter(question => Chain.RELATION_BY_ID.get(question.rel).since === true);
            if (own.length) fresh += 1;
            own.forEach(question => freshRels.add(question.rel));
            assert.deepEqual(kinReveals(graph, chain), [], chain.seed);
        }
        return { domains: domains / chains.length, worst, bioWorst, fresh, freshRels };
    };
    const day = stats(daily.map(entry => entry.chain));
    const free = stats(practice);
    for (const [name, value] of [['den', day], ['cvičná', free]]) {
        // Nejvýš tři články z jednoho oboru (dřív čtyři i pět v každém čtvrtém řetězu) a nejvýš dvě životopisné vazby
        assert.ok(value.worst <= 3, `${name}: ${value.worst} články z jednoho oboru`);
        assert.ok(value.bioWorst <= Pestrost.BIO_MAX, `${name}: ${value.bioWorst} životopisných vazeb`);
        assert.ok(value.domains >= 3.1, `${name}: průměrně ${value.domains} oborů`);
    }
    // Nové vazby: v řetězech dne i cvičných
    assert.ok(day.fresh >= 15 && day.freshRels.size >= 6, `den: nové vazby v ${day.fresh} řetězech (${[...day.freshRels].join(', ')})`);
    assert.ok(free.fresh >= 30 && free.freshRels.size >= 8, `cvičná: nové vazby v ${free.fresh} řetězech (${[...free.freshRels].join(', ')})`);
    // Začátek ze skupiny dne (dřív jen 18 % dní)
    const groupStarts = daily.filter(({ day: date, chain }) => {
        const groups = Chain.START_GROUPS_V3;
        return groups[((dayIndex(date) % groups.length) + groups.length) % groups.length].includes(chain.start.kind);
    }).length;
    assert.ok(groupStarts >= DAYS.length * 0.4, `začátek ze skupiny dne ${groupStarts} z ${DAYS.length}`);
    // Stejný úsek dvou kroků (x → y → z, i obráceně) do 14 dní: dřív ve 13 až 18 dnech z 60
    const seen = new Map();
    let repeated = 0;
    for (const { day: date, chain } of daily) {
        const ids = [chain.start.id, ...chain.questions.map(question => question.to.id)];
        let hit = false;
        for (let i = 0; i + 2 < ids.length; i++) {
            const key = ids.slice(i, i + 3).join('>');
            for (const k of [key, ids.slice(i, i + 3).reverse().join('>')]) if (seen.has(k) && dayIndex(date) - dayIndex(seen.get(k)) <= 14) hit = true;
            seen.set(key, date);
        }
        if (hit) repeated += 1;
    }
    assert.ok(repeated <= 12, `dní s opakovaným úsekem do 14 dní: ${repeated}`);
});
