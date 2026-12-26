// Kalendář řetězů a doplnění úzkých míst Řetězovky (chain-doplneni.js, řetěz dne od Chain.CALENDAR_FROM, cvičná řetězovka hned):
// dny před CALENDAR_FROM beze změny (snímek tests/chain-v4-snapshot.json, sestavený kódem před změnou), graf těch dnů bez doplněných uzlů
// a vazeb, každá doplněná hrana dává jednoznačnou otázku, kalendář odpovídá aktuálním datům a kódu (otisk dat, řetězy dnů, žádný úsek
// dvou kroků do 30 dní) a den mimo kalendář postaví generátor se semínkem dne bez chyby.
// Datum CALENDAR_FROM je jen v chain.js: test ho čte z exportu. Když test kalendáře selže po změně dat nebo generátoru, přepočítej kalendář:
// node scripts/build-retezovka-kalendar.mjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Chain = require('../chain.js');
const Doplneni = require('../chain-doplneni.js');
const core = require('../quiz-core.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const sources = Object.fromEntries(Chain.SOURCES.map(topic => [topic, JSON.parse(read(`data/${topic}.json`)).items]));
const countries = JSON.parse(read('data/countries.json')).countries;
const extra = JSON.parse(read(Chain.EXTRA_FILE));
const calendar = JSON.parse(read(Chain.CALENDAR_FILE));
const graph = Chain.buildGraph(sources, countries, extra);
const before = Chain.graphVariant(graph, 3);
const hash = (chain) => crypto.createHash('sha256').update(JSON.stringify(chain)).digest('hex');
const nodesOf = (chain) => [chain.start.id, ...chain.questions.map(question => question.to.id)];
const dayIndex = (day) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86400000);
// Řetěz dne jako v aplikaci: témata a položky ke dni (core.itemsAsOf) a graf s pravidly dne
const graphs = new Map();
const dayChain = (day, cal = calendar) => {
    const topics = Chain.sourcesFor(day);
    const daySources = Object.fromEntries(topics.map(topic => [topic, core.itemsAsOf(sources[topic], day)]));
    const key = `${Chain.versionFor(day)}|${topics.map(topic => (daySources[topic] === sources[topic] ? 'a' : day)).join(',')}`;
    if (!graphs.has(key)) graphs.set(key, Chain.buildGraph(daySources, countries, extra, Chain.graphOptionsFor(day)));
    return Chain.dailyChain(graphs.get(key), day, cal);
};

test('CALENDAR_FROM: jediné datum v chain.js, dny před ním beze změny (snímek kódu před doplněním), cvičná řetězovka s doplněním hned', () => {
    const snapshot = JSON.parse(read('tests/chain-v4-snapshot.json'));
    const lastOld = Chain.addDays(Chain.CALENDAR_FROM, -1);
    assert.ok(Chain.VARIETY_FROM < Chain.CALENDAR_FROM);
    assert.deepEqual(Chain.graphOptionsFor(lastOld), { variety: true, more: false });
    assert.deepEqual(Chain.graphOptionsFor(Chain.CALENDAR_FROM), { variety: true, more: true });
    assert.equal(Chain.versionFor(lastOld), 3);
    assert.equal(Chain.versionFor(Chain.CALENDAR_FROM), 4);
    assert.equal(Chain.versionFor(''), 4, 'cvičná řetězovka má doplnění hned');
    // Snímek pokrývá všechny dny od VARIETY_FROM do posledního dne před CALENDAR_FROM (scripts/chain-v4-snapshot.mjs je doplní po posunu data)
    const expected = [];
    for (let day = Chain.VARIETY_FROM; day < Chain.CALENDAR_FROM; day = Chain.addDays(day, 1)) expected.push(day);
    assert.deepEqual(Object.keys(snapshot.hashes), expected);
    // Den před CALENDAR_FROM nebere variantu z kalendáře, ani kdyby v něm byla
    const everyDay = { from: Chain.VARIETY_FROM, days: 'z'.repeat(400) };
    for (const day of expected) {
        assert.equal(Chain.dailyVariant(day, everyDay), 0, day);
        const chain = dayChain(day);
        assert.equal(hash(chain), snapshot.hashes[day], `${day}: řetěz dne se změnil`);
        if (snapshot.full[day]) assert.deepEqual(JSON.parse(JSON.stringify(chain)), snapshot.full[day], day);
        assert.equal(hash(dayChain(day, everyDay)), snapshot.hashes[day], `${day}: s jiným kalendářem`);
        // Graf s doplněním dá starému dni stejný řetěz, když jsou data stejná (dailyChain si vezme graf dne, graphVariant)
        const daySources = Object.fromEntries(Chain.sourcesFor(day).map(topic => [topic, core.itemsAsOf(sources[topic], day)]));
        const dayGraph = Chain.buildGraph(daySources, countries, extra);
        assert.equal(dayGraph.version, 4);
        assert.equal(hash(Chain.dailyChain(dayGraph, day)), snapshot.hashes[day], `${day}: řetěz z grafu s doplněním`);
        assert.ok(nodesOf(chain).every(id => before.nodes.has(id)), day);
        assert.ok(chain.questions.every(question => Chain.RELATION_BY_ID.get(question.rel).since !== 'doplneni'), day);
    }
    // Cvičná řetězovka staví z grafu s doplněním, ať dostane jakýkoli graf
    assert.equal(hash(Chain.practiceChain(before, 'doplneni-1')), hash(Chain.practiceChain(graph, 'doplneni-1')));
});

test('graf bez doplnění (dny před CALENDAR_FROM) nemá doplněné uzly ani vazby, graf s doplněním je nadmnožinou', () => {
    assert.equal(graph.version, 4);
    assert.equal(before.version, 3);
    assert.equal(Chain.graphVariant(before, 4), graph, 'druhý graf se postaví jednou a pamatuje se');
    assert.equal(Chain.graphVariant(before, true), graph);
    assert.equal(Chain.graphVariant(graph, 2).version, 2);
    const added = [...graph.nodes.values()].filter(node => !before.nodes.has(node.id));
    const kinds = new Set(added.map(node => node.kind));
    assert.deepEqual([...kinds].sort(), ['athlete', 'landmark']);
    assert.ok(added.length >= 200, `doplněných uzlů ${added.length}`);
    // Doplněné uzly jsou méně známé položky dat (k = 0) s článkem na české Wikipedii (data/retezovka.json more)
    const eligible = new Set([...extra.more.landmarks, ...extra.more.athletes].map(([q]) => q));
    for (const node of added) {
        assert.ok(eligible.has(node.q), node.name);
        const item = sources[node.topic].find(entry => entry.q === node.q);
        assert.ok(item && item.k !== 1 && item.t, `${node.name}: položka s článkem`);
        assert.ok(node.fame >= 0.45 && node.fame <= 0.85, `${node.name}: známost ${node.fame}`);
        // Jednoznačný název (žádný Kostel svaté Anny, Národní muzeum ani Malované kostely v pohoří Troodos)
        if (node.kind === 'landmark') assert.ok(!Doplneni.genericName(node.name) && !Doplneni.genericName(item.n), `${node.name}: obecný název`);
    }
    // Město z Wikidat jen u staveb s jednoznačným názvem, které nejsou výtvarným dílem (David), a ne celá provincie (Čchung-čching)
    const artworks = new Set(sources.umeni.map(entry => entry.q));
    for (const node of graph.byKind.get('landmark')) {
        if (node.cityFrom !== 'wikidata') continue;
        assert.ok(!Doplneni.genericName(node.name) && !artworks.has(node.q), node.name);
        assert.ok(!['Čchung-čching', 'Danang'].includes(graph.nodes.get(node.city).name), node.name);
    }
    assert.ok(!graph.nodes.get('landmark:Q179900') || !graph.nodes.get('landmark:Q179900').city || graph.nodes.get('landmark:Q179900').cityFrom !== 'wikidata', 'David');
    for (const rel of Chain.RELATIONS.filter(entry => entry.since === 'doplneni')) {
        assert.equal(before.edges.get(rel.id).size, 0, `${rel.id} v grafu bez doplnění`);
        assert.ok(graph.edges.get(rel.id).size > 0, `${rel.id} v grafu s doplněním`);
    }
    // Staré vazby mezi starými uzly zůstaly (kromě státu stavby, která dostala město z Wikidat a jejíž název ho prozrazuje: Katedrála svatého
    // Václava v Olomouci → otázka na stát by byla zadarmo)
    const cityNamed = (id) => { const node = graph.nodes.get(id); return node && node.cityFrom === 'wikidata'; };
    for (const [rel, map] of before.edges) {
        for (const [from, list] of map) {
            for (const to of list) {
                if ((rel === 'landmarkCountry' && cityNamed(from)) || (rel === 'countryLandmark' && cityNamed(to))) continue;
                assert.ok((graph.edges.get(rel).get(from) || []).includes(to), `${rel}: ${from} → ${to}`);
            }
        }
    }
    // Úzká místa z auditu dostala cesty navíc
    const named = (name) => [...graph.nodes.values()].find(node => node.name === name);
    const more = (name, rel) => (graph.edges.get(rel).get(named(name).id) || []).length - (before.edges.get(rel).get(named(name).id) || []).length;
    assert.ok(more('Madrid', 'cityLandmark') >= 2, 'Madrid');
    assert.ok(more('Turín', 'cityLandmark') >= 1, 'Turín');
    assert.ok(more('Drážďany', 'cityLandmark') >= 2, 'Drážďany');
    assert.ok(more('Chorvatsko', 'countryLandmark') >= 2, 'Chorvatsko');
    assert.ok(more('Zimní olympijské hry 2006', 'goldAthlete') >= 2, 'ZOH 2006');
    assert.ok(more('Svoboda vede lid na barikády', 'artworkMovement') >= 1, 'Svoboda vede lid na barikády');
});

test('doplněné vazby: každá hrana dává jednoznačnou otázku (nesprávné možnosti vazbu nesplňují, stejný druh, nepodobná jména, čeština)', () => {
    const rng = Chain.seededRandom('doplneni-hrany');
    let checked = 0;
    const byRel = new Map();
    for (const [rel, map] of graph.edges) {
        for (const [from, list] of map) {
            for (const to of list) {
                if ((before.edges.get(rel).get(from) || []).includes(to)) continue;
                const a = graph.nodes.get(from);
                const b = graph.nodes.get(to);
                const where = `${rel}: ${a.name} → ${b.name}`;
                const question = Chain.buildQuestion(graph, rel, a, b, rng, new Set([a.id, b.id]));
                assert.ok(question, `${where}: otázka se sestaví`);
                checked += 1;
                byRel.set(rel, (byRel.get(rel) || 0) + 1);
                assert.equal(question.options.length, 4, where);
                assert.equal(question.options[question.answer].id, b.id, where);
                assert.ok(!/undefined|null|NaN|\s\s|\.\./.test(question.text) && /\?$/.test(question.text), `${where}: ${question.text}`);
                assert.ok(/\.$/.test(question.explain) && !/undefined|null|NaN|\s\s|\(\s|\s\)/.test(question.explain), `${where}: ${question.explain}`);
                const def = Chain.RELATION_BY_ID.get(rel);
                for (const option of question.options.filter(entry => entry.id !== b.id)) {
                    const x = graph.nodes.get(option.id);
                    assert.equal(x.kind, b.kind, `${where}: ${x.name} jiného druhu`);
                    assert.ok(!def.fits(a, x, graph), `${where}: ${x.name} vazbu splňuje`);
                    // Obsah: nesprávná možnost vazbu opravdu nesplňuje
                    if (rel === 'landmarkCity') assert.notEqual(x.id, a.city, where);
                    if (rel === 'cityLandmark') assert.ok(x.city !== a.id && (x.city || x.country !== a.country), `${where}: ${x.name}`);
                    if (rel === 'landmarkCountry') assert.notEqual(x.id, a.country, where);
                    if (rel === 'countryLandmark') assert.notEqual(x.country, a.id, `${where}: ${x.name}`);
                    if (rel === 'goldAthlete') assert.ok(!x.goldAt.includes(a.q) && !x.og.includes(a.q), `${where}: ${x.name}`);
                    if (rel === 'athleteGold') assert.ok(!a.goldAt.includes(x.q) && !a.og.includes(x.q), `${where}: ${x.name}`);
                }
                assert.equal(new Set(question.options.map(option => core.normalizeAnswer(option.name))).size, 4, `${where}: stejná jména`);
            }
        }
    }
    assert.ok(checked >= 1000, `doplněných hran ${checked}`);
    for (const rel of ['landmarkCity', 'cityLandmark', 'countryLandmark', 'goldAthlete', 'athleteGold', 'artworkMovement', 'movementArtwork']) assert.ok(byRel.get(rel) > 0, rel);
});

test('směr výtvarného díla: nesprávná možnost se nepřekrývá se směrem díla a nepokrývá rok vzniku (Svoboda vede lid na barikády: romantismus)', () => {
    const named = (kind, name) => graph.byKind.get(kind).find(node => node.name === name);
    const liberty = named('artwork', 'Svoboda vede lid na barikády');
    const romanticism = named('movement', 'Romantismus');
    assert.ok(liberty.year >= 1830 && liberty.movementIds.includes(romanticism.id));
    const rel = Chain.RELATION_BY_ID.get('artworkMovement');
    // Realismus (od 1830) se s romantismem překrývá a pokrývá rok 1830: nesmí být nesprávnou možností; gotika a pop-art ano
    for (const name of ['Realismus', 'Klasicismus']) { const x = named('movement', name); if (x) assert.ok(rel.fits(liberty, x, graph), name); }
    for (const name of ['Gotika', 'Kubismus', 'Pop-art']) { const x = named('movement', name); if (x) assert.ok(!rel.fits(liberty, x, graph), name); }
    // Jen dílo s jediným směrem (Žlutý Kristus má tři: otázka by byla sporná)
    for (const [from] of graph.edges.get('artworkMovement')) assert.equal(graph.nodes.get(from).movementIds.length, 1, graph.nodes.get(from).name);
    const yellow = named('artwork', 'Žlutý Kristus');
    if (yellow) assert.ok(!(graph.edges.get('artworkMovement').get(yellow.id) || []).length);
    const back = Chain.RELATION_BY_ID.get('movementArtwork');
    for (const work of graph.byKind.get('artwork').filter(x => (x.movementIds || []).length)) {
        if (back.fits(romanticism, work, graph)) continue;
        assert.ok(!(work.movementIds || []).includes(romanticism.id) && (work.year < 1770 || work.year > 1880), work.name);
    }
});

test('kalendář řetězů: odpovídá aktuálním datům a kódu (otisk, řetězy dnů), žádný úsek dvou kroků do 30 dní, do konce roku 2027', () => {
    assert.equal(calendar.from, Chain.CALENDAR_FROM, 'kalendář začíná CALENDAR_FROM');
    assert.ok(calendar.to >= '2027-12-31', `kalendář končí ${calendar.to}`);
    const length = dayIndex(calendar.to) - dayIndex(calendar.from) + 1;
    assert.equal(calendar.days.length, length);
    assert.equal(calendar.hashes.length, length * 8);
    assert.match(calendar.days, /^[0-9a-z]+$/);
    // Otisk dat (stejný seznam souborů jako scripts/build-retezovka-kalendar.mjs INPUTS)
    const inputs = [...Chain.SOURCES.map(topic => `data/${topic}.json`), 'data/countries.json', Chain.EXTRA_FILE];
    const print = crypto.createHash('sha256');
    for (const file of inputs) print.update(`${file}\n`).update(fs.readFileSync(path.join(ROOT, file)));
    assert.equal(calendar.fingerprint, print.digest('hex').slice(0, 16), 'data se změnila: přepočítej kalendář (node scripts/build-retezovka-kalendar.mjs)');
    // Řetězy dnů: prvních 30 dní (s 30 dny před nimi) a každý 29. den do konce kalendáře
    const days = [];
    for (let i = -30; i < 30; i++) days.push(Chain.addDays(calendar.from, i));
    for (let i = 30; i < length; i += 29) days.push(Chain.addDays(calendar.from, i));
    const chains = new Map();
    for (const day of days) {
        const chain = dayChain(day);
        assert.ok(chain && chain.questions.length === Chain.LINKS, `${day}: řetěz se postaví`);
        chains.set(day, chain);
        if (day < calendar.from) continue;
        const at = dayIndex(day) - dayIndex(calendar.from);
        assert.equal(hash(chain).slice(0, 8), calendar.hashes.slice(at * 8, at * 8 + 8), `${day}: řetěz se liší od kalendáře – přepočítej ho (node scripts/build-retezovka-kalendar.mjs)`);
        assert.equal(chain.seed, Doplneni.variantSeed(Chain.seedFor(day), Doplneni.variantOf(calendar, day)), day);
    }
    // Žádný úsek dvou kroků (x → y → z, i obráceně) z předchozích 30 dnů
    const seen = new Map();
    for (let i = -30; i < 30; i++) {
        const day = Chain.addDays(calendar.from, i);
        const ids = nodesOf(chains.get(day));
        for (let k = 0; k + 2 < ids.length; k++) {
            const triple = ids.slice(k, k + 3);
            if (day >= calendar.from) {
                for (const key of [triple.join('>'), [...triple].reverse().join('>')]) {
                    const at = seen.get(key);
                    assert.ok(!at || dayIndex(day) - dayIndex(at) > 30, `${day}: úsek ${triple.join(' → ')} i ${at}`);
                }
            }
            seen.set(triple.join('>'), day);
        }
    }
    // Varianty se opravdu střídají (jinak by kalendář nic nedělal)
    assert.ok(new Set(calendar.days).size >= 3, `varianty ${[...new Set(calendar.days)].join('')}`);
});

test('den mimo kalendář: generátor se semínkem dne (varianta 0) bez chyby; bez kalendáře také', () => {
    const after = Chain.addDays(calendar.to, 40);
    assert.equal(Doplneni.variantOf(calendar, after), 0);
    assert.equal(Chain.dailyVariant(after, calendar), 0);
    const chain = dayChain(after);
    assert.ok(chain && chain.questions.length === Chain.LINKS);
    assert.equal(chain.seed, Chain.seedFor(after));
    assert.equal(hash(dayChain(after, null)), hash(chain));
    // Den v kalendáři bez kalendáře: semínko dne (tak to bylo před kalendářem)
    const day = Chain.addDays(calendar.from, 3);
    assert.equal(dayChain(day, null).seed, Chain.seedFor(day));
    // Poškozený kalendář nic nerozbije
    for (const broken of [{}, { from: 5, days: 7 }, { from: calendar.from, days: '' }, { from: calendar.from, days: '!!!!' }]) assert.equal(Doplneni.variantOf(broken, day), 0);
    assert.equal(Doplneni.variantSeed('x', 0), 'x');
    assert.equal(Doplneni.variantSeed('x', 3), 'x#3');
    // V Node se kalendář načte ze souboru sám (jako v aplikaci ho dá ovladač)
    assert.deepEqual(Chain.defaultCalendar(), calendar);
});

test('oprava položky od data (pu, quiz-core itemsAsOf): Svatá rodina se svatou Annou má rok kolem 1503, odehrané dny vidí původní data', () => {
    const items = sources.umeni;
    const item = items.find(entry => entry.q === 'Q563727');
    assert.ok(item && item.pu && /^\d{4}-\d{2}-\d{2}$/.test(item.pu.do));
    assert.equal(item.f.year, 1503);
    assert.equal(item.f.ya, 1);
    assert.equal(item.f.y, 1503);
    const fixDay = item.pu.do;
    assert.ok(fixDay <= Chain.CALENDAR_FROM, 'oprava platí nejpozději od CALENDAR_FROM (kalendář počítá s opravenými daty)');
    const old = core.itemsAsOf(items, Chain.addDays(fixDay, -1));
    const oldItem = old.find(entry => entry.q === 'Q563727');
    assert.notEqual(old, items);
    assert.equal(oldItem.f.y, 1550);
    assert.equal(oldItem.f.yc, 16);
    assert.equal(oldItem.f.year, undefined);
    assert.equal(oldItem.pu, undefined);
    // Stejné pořadí polí položky jako před opravou, ostatní položky beze změny
    assert.deepEqual(Object.keys(oldItem), Object.keys(item).filter(key => key !== 'pu'));
    assert.ok(old.every((entry, i) => entry === items[i] || entry.q === 'Q563727' || items[i].ku || items[i].ks || items[i].xs || items[i].pu));
    assert.equal(core.itemsAsOf(items, fixDay).find(entry => entry.q === 'Q563727'), item);
    assert.equal(core.itemsAsOf(items, Chain.addDays(fixDay, -1)), old, 'mezipaměť');
});
