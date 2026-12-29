// Řetězovka (chain.js): graf vazeb ze skutečných dat 16 témat (od TOPICS_FROM i Technika a Jídlo) a vazeb z Wikidat, řetězy dne na 60 dní
// od TOPICS_FROM (stejné pro všechny, správné vazby,
// nesprávné možnosti stejného druhu, které vazbu nesplňují a nejsou si podobné jménem, záchrana na každý článek), žádné odpovědi zadarmo
// (co plyne z dřívějších článků, návrat k uzlu, odpověď mezi možnostmi nebo v textu dřívější otázky), nejvýš dva zeměpisné skoky a nikdy
// dva po sobě, střídání oborů, rozcestníky se do týdne neopakují, původní generátor pro dny před NEW_FROM beze změny (snímek
// tests/chain-legacy-snapshot.json), dny NEW_FROM až TOPICS_FROM ze 14 témat beze změny (snímek tests/chain-v2-snapshot.json), zakrytí úvodu z Wikipedie, hra (body, Záchrana, přetržení), uložený stav, sdílení, dlaždice
// a vykreslení bez inline stylů. Česká slova států (z Francie, ve Francii) a soubory aplikace.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Chain = require('../chain.js');
const core = require('../quiz-core.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const sources = Object.fromEntries(Chain.SOURCES.map(topic => [topic, JSON.parse(read(`data/${topic}.json`)).items]));
const countries = JSON.parse(read('data/countries.json')).countries;
const extra = JSON.parse(read(Chain.EXTRA_FILE));
const started = Date.now();
const graph = Chain.buildGraph(sources, countries, extra);
const graphMs = Date.now() - started;
const DAYS = Array.from({ length: 60 }, (_, i) => Chain.addDays(Chain.TOPICS_FROM, i));
const chains = new Map();
const chainFor = (day) => {
    if (!chains.has(day)) chains.set(day, Chain.dailyChain(graph, day));
    return chains.get(day);
};
const PRACTICE = Array.from({ length: 40 }, (_, i) => Chain.practiceChain(graph, `test-${i}`));
const node = (id) => graph.nodes.get(id);
const linked = (rel, a, x) => (graph.edges.get(rel).get(a) || []).includes(x);
// (graf dne: od VARIETY_FROM a v cvičné řetězovce nesmí být nesprávnou možností ani překrývající se kategorie, dřívější dny beze změny)
const fits = (relId, a, x, g = graph) => Chain.RELATION_BY_ID.get(relId).fits(node(a), node(x), g);
const nodesOf = (chain) => [chain.start.id, ...chain.questions.map(question => question.to.id)];
const plain = (text) => ` ${core.normalizeAnswer(text)} `;
const PERSON_KINDS = new Set(['composer', 'musician', 'writer', 'artist', 'architect', 'director', 'actor', 'athlete', 'ruler', 'statesman', 'figure', 'physicist', 'astronomer', 'chemist', 'inventor', 'chef', 'philosopher']);

test('graf: všechny druhy uzlů a vazeb ze skutečných dat i z Wikidat, rychle', () => {
    assert.ok(graphMs < 12000, `graf za ${graphMs} ms`);
    for (const kind of ['country', 'city', 'landmark', 'peak', 'river', 'composer', 'writer', 'artist', 'architect', 'band', 'music', 'book', 'artwork', 'film', 'club', 'games',
        'actor', 'ruler', 'statesman', 'physicist', 'chemist', 'realm', 'element', 'moon', 'myth', 'gem', 'breed', 'style', 'movement', 'stadium', 'region',
        'inventor', 'chef', 'company', 'product', 'facility', 'food']) {
        assert.ok((graph.byKind.get(kind) || []).length >= 10, `druh ${kind}`);
    }
    for (const rel of Chain.RELATIONS) assert.ok(graph.edges.get(rel.id).size > 0, `vazba ${rel.id}`);
    assert.ok(Chain.RELATIONS.length >= 80, `${Chain.RELATIONS.length} vazeb`);
    // Každá vazba má 1–4 znění otázky a vysvětlení, druhy uzlů hran sedí s definicí vazby
    for (const rel of Chain.RELATIONS) {
        const [from, list] = [...graph.edges.get(rel.id)][0];
        const a = node(from);
        const b = node(list[0]);
        assert.ok(rel.from.includes(a.kind) && rel.to.includes(b.kind), rel.id);
        const texts = rel.ask(a, b, graph);
        assert.ok(texts.length >= 1 && texts.length <= 4, `${rel.id}: ${texts.length} znění`);
        assert.match(rel.explain(a, b, graph), /\.$/, `${rel.id}: vysvětlení`);
    }
    // Ukázky správných vazeb
    const byName = (kind, name) => graph.byKind.get(kind).find(entry => entry.name === name);
    assert.ok(linked('landmarkCity', byName('landmark', 'Sagrada Família').id, byName('city', 'Barcelona').id));
    assert.ok(linked('workAuthor', byName('music', 'Prodaná nevěsta').id, byName('composer', 'Bedřich Smetana').id));
    assert.ok(linked('personCountry', byName('composer', 'Bedřich Smetana').id, byName('country', 'Česko').id));
    assert.ok(linked('artMuseum', byName('artwork', 'Mona Lisa').id, byName('landmark', 'Louvre').id));
    assert.ok(linked('moonPlanet', byName('moon', 'Io').id, byName('planet', 'Jupiter').id));
    assert.ok(linked('gemMineral', byName('gem', 'Rubín').id, byName('mineral', 'Korund').id));
    assert.ok(linked('mythFather', byName('myth', 'Athéna').id, byName('myth', 'Zeus').id));
    assert.ok(linked('personBorn', byName('composer', 'Bedřich Smetana').id, byName('city', 'Litomyšl').id), 'rodiště z Wikidat');
    // Název, který odpověď prozradí, vazbu nemá: Šikmá věž v Pise → Pisa, FC Bayern München → Mnichov, Německý ovčák → Německo
    const pisa = graph.byKind.get('landmark').find(entry => /Pise/.test(entry.name));
    if (pisa) assert.equal((graph.edges.get('landmarkCity').get(pisa.id) || []).length, 0);
    assert.ok(!graph.byKind.get('club').some(entry => /München|Paris|Warszawa|Zagreb|Petěrburg/.test(entry.name)), 'klub s městem v názvu');
    assert.ok(!(graph.byKind.get('breed') || []).some(entry => entry.name === 'Německý ovčák'), 'plemeno s národností v názvu');
    // Stejně pojmenovaná místa (Birmingham, Pantheon) nejsou v řetězu ani mezi možnostmi
    for (const entry of graph.nodes.values()) if (entry.shared) assert.equal((graph.incoming.get(entry.id) || []).length, 0, entry.name);
});

test('Technika a Jídlo (od TOPICS_FROM): vynálezci, firmy, výrobky, technické stavby a jídla s vazbami, které dávají smysl a nic neprozradí', () => {
    const byName = (kind, name) => (graph.byKind.get(kind) || []).find(entry => entry.name === name);
    const to = (rel, id) => (graph.edges.get(rel).get(id) || []).map(target => node(target).name);
    // Vynálezce z Techniky k vynálezu z Fyziky (Žárovka: Edison) i z vlastních děl; vynálezci a kuchaři jsou osobnosti se zemí původu
    assert.ok(linked('inventionInventor', byName('invention', 'Žárovka').id, byName('inventor', 'Thomas Alva Edison').id));
    assert.ok(linked('inventionInventor', byName('invention', 'Vznětový motor').id, byName('inventor', 'Rudolf Diesel').id));
    assert.ok(linked('personCountry', byName('inventor', 'Otto Wichterle').id, byName('country', 'Česko').id));
    assert.ok(linked('countryPerson', byName('country', 'Spojené království').id, byName('chef', 'Gordon Ramsay').id));
    // Firmy: stát, sídlo, kdo stál u zrodu (zakladatelé z dat i vynálezci, kteří firmu mají mezi díly), výrobky
    assert.ok(linked('companyFounder', byName('company', 'Apple').id, byName('inventor', 'Steve Jobs').id));
    assert.ok(linked('companyFounder', byName('company', 'Apple').id, byName('inventor', 'Steve Wozniak').id));
    assert.ok(linked('companyCity', byName('company', 'BMW Group').id, byName('city', 'Mnichov').id));
    assert.ok(linked('companyCountry', byName('company', 'Nokia').id, byName('country', 'Finsko').id));
    assert.ok(linked('productMaker', byName('product', 'Wii').id, byName('company', 'Nintendo').id));
    assert.ok(Chain.RELATION_BY_ID.get('productMaker').photo === false, 'fotka výrobku by ukázala logo');
    // Název, který výrobce nebo zakladatele prozradí, vazbu nemá (Škoda Octavia, Airbus A380, Citroën DS od Peugeotu, Enzo Ferrari – Ferrari)
    for (const name of ['Škoda Octavia', 'Airbus A380', 'Citroën DS', 'Tesla Model 3', 'VAZ 2101/2102']) assert.equal(byName('product', name), undefined, name);
    assert.ok(!to('companyFounder', byName('company', 'Ferrari').id).includes('Enzo Ferrari'));
    assert.ok(!to('companyFounder', byName('company', 'Cadillac').id).includes('Henry Ford'), 'chyták: Cadillac vznikl z firmy, kterou Ford opustil');
    // Evropská firma nemá jednu zemi; technická stavba, jejíž název prozradí město, nemá vazbu na stát (Metro v Praze, Letiště Vídeň)
    assert.deepEqual(to('companyCountry', byName('company', 'Airbus').id), []);
    assert.ok(linked('facilityCountry', byName('facility', 'Kosmodrom Bajkonur').id, byName('country', 'Kazachstán').id));
    assert.deepEqual(to('facilityCountry', byName('facility', 'Letiště Vídeň').id), []);
    assert.ok(!graph.byKind.get('facility').some(entry => /^Metro/.test(entry.name)), 'metra ne');
    // Jídla: země potvrzená popisem, kuchyní nebo skupinou; sporný původ a název, který zemi či její město prozradí, nemají vazbu
    assert.ok(linked('foodCountry', byName('food', 'Feta').id, byName('country', 'Řecko').id));
    assert.ok(linked('foodCountry', byName('food', 'Parmezán').id, byName('country', 'Itálie').id), 'italské sýry (skupina)');
    assert.ok(linked('countryFood', byName('country', 'Česko').id, byName('food', 'Svíčková na smetaně').id));
    for (const name of ['Řízek', 'Slivovice', 'Hořčice', 'Vídeňský řízek', 'Řecký salát', 'Knedlík', 'Olomoucké tvarůžky', 'Jablko', 'Pepř']) assert.equal(byName('food', name), undefined, name);
    assert.ok(graph.byKind.get('food').every(entry => !/y$/.test(entry.typeWord)), 'druh jídla v jednotném čísle');
    // Otázky nových vazeb: věta s otazníkem, druh jen jednou („Černobylská jaderná elektrárna“, ne „jaderná elektrárna Černobylská…“)
    const ask = (rel, a, b) => Chain.RELATION_BY_ID.get(rel).ask(byName(...a), byName(...b), graph);
    assert.deepEqual(ask('facilityCountry', ['facility', 'Černobylská jaderná elektrárna'], ['country', 'Ukrajina']), ['Ve kterém státě je Černobylská jaderná elektrárna?', 'Ve které zemi stojí Černobylská jaderná elektrárna?']);
    assert.equal(ask('productMaker', ['product', 'Wii'], ['company', 'Nintendo'])[0], 'Od které firmy je herní konzole Wii?');
    assert.equal(ask('countryFood', ['country', 'Itálie'], ['food', 'Feta'])[0], 'Který z těchto sýrů pochází z Itálie?');
    assert.equal(ask('foodCountry', ['food', 'Gorgonzola'], ['country', 'Itálie'])[0], 'Ze které země pochází plísňový sýr Gorgonzola?');
    // Nové druhy mají ikonu, obor a popisek
    for (const kind of ['inventor', 'chef', 'company', 'product', 'facility', 'food']) {
        assert.ok(Chain.KIND_LABEL[kind] && Chain.DOMAINS.includes(Chain.KIND_DOMAIN[kind]) && Chain.iconFor(kind) !== 'sparkles', kind);
    }
    // Za 60 dní se nová témata dostanou do řetězu dne aspoň v desetině dní a začne jimi aspoň jeden den
    const fresh = DAYS.filter(day => nodesOf(chainFor(day)).some(id => ['technika', 'jidlo'].includes(node(id).topic)));
    assert.ok(fresh.length >= DAYS.length / 10, `Technika a Jídlo v ${fresh.length} dnech`);
    assert.ok(DAYS.some(day => ['technika', 'jidlo'].includes(node(chainFor(day).start.id).topic)), 'začátek z Techniky nebo Jídla');
});

test('dny před TOPICS_FROM (15.–27. 11.): graf jen ze 14 témat a řetěz dne beze změny (snímek), od TOPICS_FROM i Technika a Jídlo', () => {
    const snapshot = JSON.parse(read('tests/chain-v2-snapshot.json'));
    assert.equal(Chain.TOPICS_FROM, '2026-11-28');
    assert.deepEqual(Chain.sourcesFor('2026-11-27'), Chain.SOURCES_V2);
    assert.deepEqual(Chain.sourcesFor('2026-11-28'), [...Chain.SOURCES_V2, 'technika', 'jidlo']);
    assert.deepEqual(Chain.sourcesFor(''), Chain.SOURCES, 'cvičná řetězovka ze všech témat');
    assert.equal(Chain.START_GROUPS_V2.length, 10);
    const days = Object.keys(snapshot.hashes);
    assert.deepEqual(days, Array.from({ length: 13 }, (_, i) => Chain.addDays(Chain.NEW_FROM, i)));
    for (const day of days) {
        // Jako ovladač v aplikaci: témata a položky ke dni (core.itemsAsOf)
        const daySources = Object.fromEntries(Chain.sourcesFor(day).map(topic => [topic, core.itemsAsOf(sources[topic], day)]));
        const chain = Chain.dailyChain(Chain.buildGraph(daySources, countries, extra), day);
        if (snapshot.full[day]) assert.deepEqual(JSON.parse(JSON.stringify(chain)), snapshot.full[day], day);
        assert.equal(crypto.createHash('sha256').update(JSON.stringify(chain)).digest('hex'), snapshot.hashes[day], `${day}: řetěz dne se změnil`);
        assert.ok(nodesOf(chain).every(id => !/^(inventor|chef|company|product|facility|food):/.test(id)), day);
    }
});

// Ověření jednoho řetězu: správné vazby, možnosti, záchrana, odpovědi zadarmo, zeměpisné skoky a opakování
const checkChain = (chain, where0) => {
    assert.ok(chain, `${where0}: řetěz existuje`);
    assert.equal(chain.questions.length, Chain.LINKS, where0);
    const dayGraph = Chain.graphVariant(graph, String(where0).startsWith('cvičná') ? 4 : Chain.versionFor(where0));
    const ids = nodesOf(chain);
    assert.equal(new Set(ids).size, ids.length, `${where0}: uzly se neopakují`);
    const qids = ids.map(id => node(id).q).filter(Boolean);
    assert.equal(new Set(qids).size, qids.length, `${where0}: stejná osobnost dvakrát (jiný druh uzlu)`);
    let from = chain.start.id;
    const known = new Map();
    const learn = (thing, place) => { if (!known.has(thing)) known.set(thing, new Set()); [place, ...Chain.containersOf(graph, node(place))].forEach(id => known.get(thing).add(id)); };
    const shown = new Set();
    const texts = [plain(chain.start.name)];
    let geo = 0;
    let lastGeo = false;
    const domains = new Map();
    for (const question of chain.questions) {
        const where = `${where0} článek ${question.k} (${question.text})`;
        const a = node(question.from.id);
        const b = node(question.to.id);
        assert.equal(question.from.id, from, `${where}: navazuje na předchozí odpověď`);
        assert.ok(linked(question.rel, question.from.id, question.to.id), `${where}: vazba platí`);
        assert.equal(question.options.length, 4, where);
        assert.equal(question.options[question.answer].id, question.to.id, `${where}: správná odpověď`);
        assert.equal(new Set(question.options.map(option => core.normalizeAnswer(option.name))).size, 4, `${where}: různé názvy`);
        assert.match(question.text, /^[\p{Lu}0-9„].*\?$/u, `${where}: věta s otazníkem`);
        assert.doesNotMatch(question.text, /undefined|null|\s\s|\.\.|ve státě (?:Francie|Česko|Itálie)\b/, `${where}: text`);
        assert.ok(question.explain && /\.$/.test(question.explain) && !/undefined|null|\.\.|\s\s/.test(question.explain), `${where}: vysvětlení ${question.explain}`);
        // Bez sloves ve shodě s rodem hráče
        assert.doesNotMatch(question.text, /\b(jsi|jste|uhodl|věděl|znal)\b/iu, `${where}: rod hráče`);
        const person = PERSON_KINDS.has(b.kind);
        for (const option of question.options) {
            assert.equal(node(option.id).kind, b.kind, `${where}: stejný druh (${option.name})`);
            if (option.id === question.to.id) continue;
            assert.ok(!linked(question.rel, question.from.id, option.id) && !fits(question.rel, question.from.id, option.id, dayGraph), `${where}: ${option.name} vazbu nesplňuje`);
            assert.ok(!ids.slice(0, question.k + 1).includes(option.id), `${where}: ${option.name} není dřívější článek řetězu`);
        }
        // Nesprávné možnosti nejsou jen jiným jménem téže věci (stejný výrazný kmen, jedno jméno součástí druhého)
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
            const [x, y] = [question.options[i].name, question.options[j].name];
            assert.ok(!core.isNamePart(x, y) && !core.sameNameStem(x, y, { person }), `${where}: podobná jména ${x} – ${y}`);
        }
        // Odpověď zadarmo: plyne z dřívějších článků, byla mezi možnostmi nebo v textu dřívější otázky
        assert.ok(!(known.get(a.id) || new Set()).has(b.id), `${where}: ${b.name} plyne z dřívějších článků`);
        assert.ok(!shown.has(b.id), `${where}: ${b.name} byla mezi možnostmi dřívější otázky`);
        assert.ok(plain(b.name).length < 6 || !texts.some(text => text.includes(plain(b.name))), `${where}: ${b.name} stojí v textu dřívější otázky`);
        // Zeměpisné skoky: nejvýš dva, nikdy dva po sobě
        const isGeo = Chain.GEO_KINDS.has(b.kind);
        assert.ok(!(isGeo && lastGeo), `${where}: dva zeměpisné skoky po sobě`);
        if (isGeo) geo += 1;
        lastGeo = isGeo;
        domains.set(question.domain, (domains.get(question.domain) || 0) + 1);
        if (Chain.containersOf(graph, a).includes(b.id)) learn(a.id, b.id);
        if (Chain.containersOf(graph, b).includes(a.id)) learn(b.id, a.id);
        question.options.forEach(option => shown.add(option.id));
        texts.push(plain(question.text), plain(question.explain));
        // Záchrana: jiná otázka na stejný článek
        const rescue = question.rescue;
        assert.ok(rescue && rescue.text && rescue.text !== question.text, `${where}: záchrana`);
        assert.ok(!ids.slice(0, question.k + 1).includes(rescue.from.id) || (!rescue.same && rescue.from.id === question.from.id), `${where}: záchrana není z řetězu`);
        assert.notEqual(rescue.from.id, ids[question.k + 1], `${where}: záchrana neprozradí další článek`);
        if (rescue.same) {
            assert.ok(linked(rescue.rel, rescue.from.id, question.to.id), `${where}: záchrana vede na stejnou odpověď`);
            assert.ok(rescue.keep.length >= 2, `${where}: záchrana si nechá aspoň dvě původní nesprávné možnosti`);
            for (const wrong of [...rescue.keep, ...rescue.extra.map(option => option.id)]) {
                assert.ok(!linked(rescue.rel, rescue.from.id, wrong) && !fits(rescue.rel, rescue.from.id, wrong, dayGraph), `${where}: záchrana ${node(wrong).name}`);
                assert.ok(!ids.slice(0, question.k + 2).includes(wrong), `${where}: záchrana neprozradí článek`);
            }
            for (const option of question.options.filter(entry => entry.id !== question.to.id)) {
                const shownRescue = Chain.rescueOptions(question, option.id, 'test');
                assert.equal(shownRescue.options.length, 4);
                assert.equal(shownRescue.options[shownRescue.answer].id, question.to.id);
                assert.ok(!shownRescue.options.some(entry => entry.id === option.id), `${where}: zvolená špatná odpověď v záchraně není`);
            }
        } else {
            assert.equal(rescue.from.id, question.from.id);
            assert.ok(linked(rescue.rel, rescue.from.id, rescue.to.id) && rescue.options[rescue.answer].id === rescue.to.id, `${where}: jiná záchrana platí`);
            assert.ok(!ids.slice(0, question.k + 2).includes(rescue.to.id), `${where}: záchrana nevede na článek řetězu`);
        }
        from = question.to.id;
    }
    assert.ok(geo <= Chain.MAX_GEO, `${where0}: ${geo} zeměpisných skoků`);
    const kinds = new Map();
    ids.forEach(id => kinds.set(node(id).kind, (kinds.get(node(id).kind) || 0) + 1));
    for (const [kind, count] of kinds) assert.ok(count <= (Chain.KIND_MAX[kind] || 2) + (kind === node(chain.start.id).kind ? 1 : 0), `${where0}: ${count}× ${kind}`);
    assert.ok(domains.size >= 2, `${where0}: obory ${[...domains.keys()].join(', ')}`);
    return { domains: domains.size };
};

test('řetěz dne na 60 dní od TOPICS_FROM: stejný pro všechny, správné vazby, možnosti, záchrana, bez odpovědí zadarmo a s nejvýš dvěma zeměpisnými skoky', () => {
    let domainSum = 0;
    for (const day of DAYS) {
        const begun = Date.now();
        const chain = chainFor(day);
        assert.ok(Date.now() - begun < 20000, `${day}: výpočet ${Date.now() - begun} ms`);
        assert.equal(chain.v, 2, `${day}: nový generátor`);
        domainSum += checkChain(chain, day).domains;
    }
    // (od 17. 11. 2026 nejsou geologické věky mezi známými uzly a jeden den z 60 má jen dva obory: průměr 2,98)
    assert.ok(domainSum / DAYS.length >= 2.95, `průměrně ${domainSum / DAYS.length} oborů v řetězu`);
    // Stejně pro všechny: výpočet znovu (nový graf) dá stejný řetěz
    const again = Chain.buildGraph(sources, countries, extra);
    assert.deepEqual(Chain.dailyChain(again, DAYS[0]), chainFor(DAYS[0]));
    assert.deepEqual(Chain.dailyChain(again, DAYS[17]), chainFor(DAYS[17]));
});

test('cvičná řetězovka: 40 náhodných řetězů se 7 články bez odpovědí zadarmo, pokaždé jiný, ze stejného semínka stejný', () => {
    PRACTICE.forEach((chain, i) => checkChain(chain, `cvičná ${i}`));
    assert.notDeepEqual(nodesOf(PRACTICE[0]), nodesOf(PRACTICE[1]));
    assert.deepEqual(Chain.practiceChain(graph, 'test-0'), PRACTICE[0]);
});

test('odpověď zadarmo ze screenshotu (stavba v Londýně → ve kterém státě) ani návrat k uzlu se nesestaví', () => {
    // Po zeměpisné odpovědi nikdy další zeměpisná (Londýn → Spojené království) a nikdy zpět na předchozí uzel
    for (const chain of [...DAYS.map(chainFor), ...PRACTICE]) {
        chain.questions.forEach((question, i) => {
            const next = chain.questions[i + 1];
            if (!next) return;
            assert.ok(!(Chain.GEO_KINDS.has(question.to.kind) && Chain.GEO_KINDS.has(next.to.kind)), `${chain.seed}: ${question.text} → ${next.text}`);
            assert.notEqual(next.to.id, question.from.id, `${chain.seed}: zpět na ${question.from.name}`);
        });
    }
});

test('řetěz dne: rozcestníky (Francie, Londýn, Louvre) se do týdne neopakují, dny po sobě se liší, obory a vazby se střídají', () => {
    const uses = new Map();
    const rels = new Set();
    const domains = new Set();
    let overlap = 0;
    // Velké rozcestníky (aspoň 20 vazeb) hlídají i volnější úrovně hledání (loose), jen nouzová ne (úrovně dne: od VARIETY_FROM LEVELS_V3)
    // (od CALENDAR_FROM má semínko dne i variantu z kalendáře: „…-2026-12-15#3“)
    const dayOf = (entry) => entry.seed.replace(/^mudrlant-retezovka-/, '').replace(/#.*$/, '');
    const levelOf = (entry) => Chain.levelsFor(Chain.graphVariant(graph, Chain.versionFor(dayOf(entry))))[entry.level];
    const strict = (entry) => levelOf(entry).hubs !== 'any';
    DAYS.forEach((day, i) => {
        const chain = chainFor(day);
        const ids = nodesOf(chain);
        ids.forEach(id => uses.set(id, (uses.get(id) || 0) + 1));
        chain.questions.forEach(question => { rels.add(question.rel); domains.add(question.domain); });
        if (i) {
            const shared = ids.filter(id => nodesOf(chainFor(DAYS[i - 1])).includes(id)).length;
            assert.ok(shared <= 3, `${day}: se včerejškem sdílí ${shared} uzlů`);
            overlap += shared;
            assert.notEqual(chain.start.id, chainFor(DAYS[i - 1]).start.id, `${day}: jiný začátek`);
        }
        // Velký rozcestník je v řetězu dne jen ve svůj den (jeden z osmi): do 7 dní se neopakuje (v rámci jedněch pravidel: od VARIETY_FROM
        // mají nezeměpisné rozcestníky jiný rozpis dnů, takže v prvním týdnu se může vrátit rozcestník z posledních dnů před ním; předposlední
        // úroveň od VARIETY_FROM, hubs 'big', střídá jen rozcestníky s aspoň BIG_HUB vazbami)
        if (!strict(chain)) return;
        const sameRules = (entry) => Chain.varietyDay(dayOf(entry)) === Chain.varietyDay(day);
        const rotated = (entry, hub) => { const hubs = levelOf(entry).hubs; return hubs === 'strict' || hubs === 'loose' || (hubs === 'big' && (hub.degree || 0) >= Chain.BIG_HUB); };
        for (const id of ids.filter(entry => Chain.hubPeriod(node(entry)) === 8 && (node(entry).degree || 0) >= 20 && rotated(chain, node(entry)))) {
            for (const before of DAYS.slice(Math.max(0, i - 7), i).map(chainFor).filter(entry => strict(entry) && sameRules(entry) && rotated(entry, node(id)))) assert.ok(!nodesOf(before).includes(id), `${day}: rozcestník ${node(id).name} i ${before.seed}`);
        }
    });
    assert.ok(overlap / (DAYS.length - 1) < 0.3, `průměrně sdílí ${overlap / (DAYS.length - 1)}`);
    // (od VARIETY_FROM je nouzová úroveň častější: nejvýš tři články z oboru a začátek ze skupiny dne mají přednost, viz tests/chain-pestrost.test.js)
    const before = DAYS.filter(day => !Chain.varietyDay(day));
    assert.ok(before.filter(day => strict(chainFor(day))).length >= before.length * 0.9, 'nouzová úroveň nejvýš v 10 % dní před VARIETY_FROM');
    assert.ok(DAYS.filter(day => strict(chainFor(day))).length >= DAYS.length * 0.8, 'nouzová úroveň nejvýš ve 20 % dní');
    assert.ok(DAYS.filter(day => levelOf(chainFor(day)).hubs === 'strict').length >= DAYS.length * 0.2, 'aspoň 20 % dní s přísným střídáním všech rozcestníků');
    assert.ok(uses.size > 200, `různých uzlů ${uses.size}`);
    assert.ok(rels.size >= 40, `různých vazeb ${rels.size}`);
    assert.ok(domains.size >= 9, `oborů ${[...domains].join(', ')}`);
    // Žádný uzel (ani Londýn či Francie) není ve víc než pětině řetězů (velký rozcestník má svůj den jednou za osm dní; původní generátor
    // měl Spojené království ve 42 % a Londýn ve 35 % řetězů)
    for (const [id, count] of uses) assert.ok(count <= DAYS.length / 5, `${node(id).name} v ${count} řetězech`);
});

test('dny před NEW_FROM: původní generátor beze změny (snímek), nový od NEW_FROM', () => {
    const snapshot = JSON.parse(read('tests/chain-legacy-snapshot.json'));
    const old = Chain.legacy();
    const oldSources = Object.fromEntries(old.SOURCES.map(topic => [topic, sources[topic]]));
    const freeze = JSON.parse(read(Chain.LEGACY_FREEZE_FILE));
    assert.equal(Chain.NEW_FROM, '2026-11-15');
    assert.ok(Chain.isLegacyDay('2026-11-14') && !Chain.isLegacyDay('2026-11-15') && !Chain.isLegacyDay('2027-01-01'));
    for (const [day, chain] of Object.entries(snapshot.full)) assert.deepEqual(JSON.parse(JSON.stringify(Chain.legacyDailyChain(oldSources, countries, day, freeze))), chain, day);
    for (const [day, hash] of Object.entries(snapshot.hashes)) assert.equal(crypto.createHash('sha256').update(JSON.stringify(Chain.legacyDailyChain(oldSources, countries, day, freeze))).digest('hex'), hash, day);
    // Uložený pokus starého dne (bez nových údajů) se načte a vykreslí
    const attempt = Chain.newAttempt('2026-11-14', 'host', snapshot.full['2026-11-14']);
    const state = Chain.parseState(JSON.parse(JSON.stringify({ attempt })));
    assert.deepEqual(state.attempt.chain.questions.map(question => question.to.id), snapshot.full['2026-11-14'].questions.map(question => question.to.id));
    assert.match(Chain.playHtml({ attempt: state.attempt, ask: Chain.currentAsk(state.attempt), phase: 'ask' }), /data-chain-text/);
    assert.ok(!state.attempt.chain.questions[0].explain, 'starý řetěz bez vysvětlení');
    // Nový řetěz se uloží i s vysvětlením, zněním a QID podmětu
    const fresh = Chain.parseState(JSON.parse(JSON.stringify({ attempt: Chain.newAttempt(DAYS[0], 'host', chainFor(DAYS[0])) })));
    assert.equal(fresh.attempt.chain.questions[0].explain, chainFor(DAYS[0]).questions[0].explain);
    assert.equal(fresh.attempt.chain.questions[0].from.q, chainFor(DAYS[0]).questions[0].from.q);
    assert.equal(fresh.attempt.chain.v, 2);
});

test('úvod o předchozí odpovědi: odpověď, její tvary, národnost, obaly místa a pozdější články se zakryjí; jinak se úvod nepoužije', () => {
    const tower = { text: 'Ve kterém státě stojí mrakodrap 30 St Mary Axe?', from: { name: '30 St Mary Axe' }, answer: 0, mask: ['Londýn', 'Spojené království'],
        options: [{ name: 'Spojené království' }, { name: 'Belgie' }, { name: 'Dánsko' }, { name: 'Portugalsko' }] };
    const towerText = Chain.subjectText('30 St Mary Axe je britský mrakodrap v Londýně ve Spojeném království. Byl dokončen v roce 2003 podle návrhu Normana Fostera.', tower, ['Norman Foster']);
    assert.ok(towerText.startsWith('30 St Mary Axe je'), towerText);
    assert.doesNotMatch(towerText, /Londýn|Spojen|britsk|Foster|Belgi|Dánsk/i, towerText);
    assert.match(towerText, /\[\*\*\*\]/);
    const mozart = { text: 'Ve kterém městě se narodil Wolfgang Amadeus Mozart?', from: { name: 'Wolfgang Amadeus Mozart' }, answer: 1, mask: ['Salcburk', 'Rakousko'],
        options: [{ name: 'Vídeň' }, { name: 'Salcburk' }, { name: 'Linec' }, { name: 'Mnichov' }] };
    const mozartText = Chain.subjectText('Wolfgang Amadeus Mozart byl rakouský hudební skladatel a klavírní virtuos. Narodil se v Salcburku, zemřel ve Vídni.', mozart);
    assert.doesNotMatch(mozartText, /Salcbur|Vídn|rakousk/i, mozartText);
    assert.deepEqual(core.answerWordsLeft(mozartText, mozart.options.map((option, i) => ({ label: option.name, correct: i === mozart.answer }))), []);
    // Úvod, který je po zakrytí skoro celý zakrytý, se nepoužije
    assert.equal(Chain.subjectText('Salcburk, Vídeň, Linec.', mozart), '');
    assert.equal(Chain.subjectText('', mozart), '');
    // Úvod nejvýš dvě věty
    assert.equal(Chain.subjectText('První věta o něčem. Druhá věta o něčem. Třetí věta.', { ...mozart, mask: [] }), 'První věta o něčem. Druhá věta o něčem.');
    // Skutečné otázky řetězů: popis z dat (náhrada za Wikipedii) nikdy neprozradí odpověď ani pozdější články
    const item = (brief) => (sources[brief.topic] || []).find(entry => entry.q === brief.q);
    let used = 0;
    for (const chain of DAYS.slice(0, 30).map(chainFor)) {
        chain.questions.forEach((question, i) => {
            const source = item(question.from);
            if (!source || !source.d) return;
            const later = chain.questions.slice(i + 1).map(entry => entry.to.name);
            const text = Chain.subjectText(`${source.n} je ${source.d}.`, question, later);
            if (!text) return;
            used += 1;
            const choices = question.options.map((option, index) => ({ label: option.name, correct: index === question.answer }));
            assert.deepEqual(core.answerWordsLeft(text, choices), [], `${question.text}: ${text}`);
            assert.ok(!text.includes(question.to.name), `${question.text}: ${text}`);
            for (const name of later) if (name.length >= 5) assert.ok(!text.includes(name), `${question.text}: ${text} (pozdější ${name})`);
        });
    }
    assert.ok(used >= 50, `použitých popisů ${used}`);
});

test('české tvary států: z/ze, v/ve/na a 2. pád; národnosti v popisu', () => {
    const names = new Set(sources.zemepis.filter(item => item.c === 'stat').map(item => item.n));
    for (const [name, [from, inside]] of Object.entries(Chain.COUNTRY_WORDS)) {
        assert.ok(names.has(name), `${name} je stát v datech`);
        assert.match(from, /^(z|ze) \p{Lu}/u, name);
        assert.match(inside, /^(v|ve|na) \p{Lu}/u, name);
        // „ze“ před s, z, š, ž (ze Švédska, ze Srbska), jinak „z“
        assert.equal(from.startsWith('ze '), /^[SZŠŽ]/u.test(from.slice(from.indexOf(' ') + 1)), `${name}: ${from}`);
    }
    assert.equal(Chain.fromCountry('Francie'), 'z Francie');
    assert.equal(Chain.inCountry('Slovensko'), 'na Slovensku');
    assert.equal(Chain.ofCountry('Spojené království'), 'Spojeného království');
    assert.equal(Chain.ofCountry('Tuvalu'), 'státu Tuvalu');
    assert.equal(Chain.inCountry('Tuvalu'), 've státě Tuvalu');
    assert.deepEqual(Chain.nationalitiesIn('český a rakouský dirigent a hudební skladatel').sort(), ['Rakousko', 'Česko'].sort());
    assert.deepEqual(Chain.nationalitiesIn('běloruský malíř'), ['Bělorusko'], 'běloruský není ruský');
});

// Malý řetěz do testů hry: A → N1 → … → N7, správná odpověď vždy první
const tiny = () => ({
    seed: 'test', start: { id: 'n0', name: 'Start', kind: 'city', topic: 'zemepis' },
    questions: Array.from({ length: 7 }, (_, i) => ({
        k: i + 1, rel: 'capital', from: { id: `n${i}`, name: `Uzel ${i}`, kind: 'city', topic: 'zemepis' }, to: { id: `n${i + 1}`, name: `Uzel ${i + 1}`, kind: 'city', topic: 'zemepis' },
        text: `Otázka ${i + 1}?`, options: [{ id: `n${i + 1}`, name: `Uzel ${i + 1}` }, { id: `x${i}a`, name: 'A' }, { id: `x${i}b`, name: 'B' }, { id: `x${i}c`, name: 'C' }], answer: 0,
        rescue: { same: true, rel: 'capital', from: { id: `r${i}`, name: `Záchrana ${i}`, kind: 'city', topic: 'zemepis' }, text: `Záchrana ${i + 1}?`, keep: [`x${i}a`, `x${i}b`, `x${i}c`], extra: [{ id: `y${i}a`, name: 'D' }, { id: `y${i}b`, name: 'E' }, { id: `y${i}c`, name: 'F' }] }
    }))
});
const right = (attempt) => { const ask = Chain.currentAsk(attempt); return (ask.rescue || ask.question).options[(ask.rescue || ask.question).answer].id; };

test('hra: článek k dává k bodů, celý řetěz 28; Záchrana jednou (0 bodů), druhá chyba přetrhne', () => {
    let attempt = Chain.newAttempt('2026-11-12', 'host', tiny());
    for (let k = 1; k <= 7; k++) {
        assert.equal(Chain.nextLink(attempt), k);
        const result = Chain.answer(attempt, right(attempt));
        assert.equal(result.outcome, 'right');
        attempt = result.attempt;
    }
    assert.deepEqual(Chain.summaryOf(attempt), { links: 7, score: 28, rescued: false, extra: false, full: true, done: true });
    assert.equal(Chain.nextLink(attempt), -1);
    assert.deepEqual(Chain.xpFor(Chain.summaryOf(attempt)), { total: 66, parts: [{ label: 'za body v Řetězovce dne', xp: 56 }, { label: 'za celý řetěz', xp: 10 }] });
    assert.ok(Chain.validSummary(Chain.summaryOf(attempt)));

    // Chyba na 3. článku → rozhodnutí; Záchrana → jiná otázka (bez zvolené špatné odpovědi), správně → článek za 0 bodů
    attempt = Chain.newAttempt('2026-11-12', 'host', tiny());
    attempt = Chain.answer(attempt, right(attempt)).attempt;
    attempt = Chain.answer(attempt, right(attempt)).attempt;
    let step = Chain.answer(attempt, 'x2a');
    assert.equal(step.outcome, 'decide');
    attempt = step.attempt;
    assert.equal(Chain.answer(attempt, right(attempt)).outcome, null, 'bez rozhodnutí se neodpovídá');
    attempt = Chain.useRescue(attempt);
    const ask = Chain.currentAsk(attempt);
    assert.equal(ask.rescue.text, 'Záchrana 3?');
    assert.ok(!ask.rescue.options.some(option => option.id === 'x2a'));
    step = Chain.answer(attempt, right(attempt));
    assert.equal(step.outcome, 'saved');
    attempt = step.attempt;
    assert.deepEqual(Chain.summaryOf(attempt), { links: 3, score: 3, rescued: true, extra: false, full: false, done: false });
    // Druhá chyba: Záchrana už není, řetěz se přetrhne
    step = Chain.answer(attempt, 'x3b');
    assert.equal(step.outcome, 'broken');
    assert.deepEqual(Chain.summaryOf(step.attempt), { links: 3, score: 3, rescued: true, extra: false, full: false, done: true });
    assert.ok(Chain.validSummary(Chain.summaryOf(step.attempt)));
    assert.equal(Chain.shareGrid(step.attempt.results), '🔗🔗🛟💥');

    // Ukončit řetěz místo Záchrany; Záchrana, která nevyšla
    let stopped = Chain.answer(Chain.newAttempt('2026-11-12', 'host', tiny()), 'x0c').attempt;
    stopped = Chain.giveUp(stopped);
    assert.deepEqual(Chain.summaryOf(stopped), { links: 0, score: 0, rescued: false, extra: false, full: false, done: true });
    let lost = Chain.useRescue(Chain.answer(Chain.newAttempt('2026-11-12', 'host', tiny()), 'x0c').attempt);
    const wrongRescue = Chain.currentAsk(lost).rescue.options.find(option => option.id !== right(lost)).id;
    const outcome = Chain.answer(lost, wrongRescue);
    assert.equal(outcome.outcome, 'lost');
    assert.deepEqual(Chain.summaryOf(outcome.attempt), { links: 0, score: 0, rescued: true, extra: false, full: false, done: true });
});

test('Záchrana navíc (pomůcka, blok 37): až po použité Záchraně, jednou za hru, ne v cvičné; zachráněný článek za 0 bodů', () => {
    const wrong = (attempt) => { const ask = Chain.currentAsk(attempt); return (ask.rescue || ask.question).options.find(option => option.id !== right(attempt)).id; };
    // Bez Záchrany navíc druhá chyba přetrhne (i s pomůckou, dokud je Záchrana nepoužitá, nabídne se nejdřív ona)
    let attempt = Chain.newAttempt('2026-11-12', 'u-1', tiny());
    attempt = Chain.answer(attempt, right(attempt)).attempt;
    let step = Chain.answer(attempt, wrong(attempt), { extra: true });
    assert.deepEqual([step.outcome, step.attempt.pending.extra], ['decide', undefined], 'nejdřív běžná Záchrana');
    attempt = Chain.useRescue(step.attempt);
    attempt = Chain.answer(attempt, right(attempt)).attempt;
    attempt = Chain.answer(attempt, right(attempt)).attempt;
    assert.equal(Chain.answer(attempt, wrong(attempt)).outcome, 'broken', 'bez pomůcky se přetrhne');
    // S pomůckou: nabídka Záchrany navíc, záchranná otázka 4. článku a článek za 0 bodů
    step = Chain.answer(attempt, wrong(attempt), { extra: true });
    assert.equal(step.outcome, 'decide');
    assert.deepEqual(step.attempt.pending, { k: 4, chosen: step.attempt.pending.chosen, phase: 'decide', extra: true });
    assert.equal(Chain.giveUp(step.attempt).done, true, 'Ukončit jde i tady');
    attempt = Chain.useRescue(step.attempt);
    assert.deepEqual([attempt.extraUsed, attempt.pending.phase, Chain.currentAsk(attempt).rescue.text], [true, 'rescue', 'Záchrana 4?']);
    step = Chain.answer(attempt, right(attempt));
    assert.equal(step.outcome, 'saved');
    attempt = step.attempt;
    assert.deepEqual(attempt.results.map(row => [row.k, row.rescued, Boolean(row.extra), row.points]), [[1, false, false, 1], [2, true, false, 0], [3, false, false, 3], [4, true, true, 0]]);
    const summary = Chain.summaryOf(attempt);
    assert.deepEqual(summary, { links: 4, score: 4, rescued: true, extra: true, full: false, done: false });
    assert.ok(Chain.validSummary(summary));
    assert.equal(Chain.validSummary({ ...summary, extra: false }), false, 'bez Záchrany navíc by server body nepřijal');
    // Třetí chyba: už nic, ani s pomůckou
    step = Chain.answer(attempt, wrong(attempt), { extra: true });
    assert.equal(step.outcome, 'broken');
    assert.equal(Chain.shareGrid(step.attempt.results), '🔗🛟🔗🛟💥');
    assert.equal(Chain.cardInput({ day: '2026-11-12', attempt: step.attempt, robe: 'zelena', url: 'u', appName: 'M' }).detail, '4/7 článků · se dvěma Záchranami');
    // Záchrana navíc, která nevyšla
    let first = Chain.useRescue(Chain.answer(Chain.newAttempt('2026-11-12', 'u-1', tiny()), 'x0a').attempt);
    first = Chain.answer(first, right(first)).attempt;
    const lost = Chain.answer(Chain.useRescue(Chain.answer(first, 'x1a', { extra: true }).attempt), 'y1a');
    assert.equal(lost.outcome, 'lost');
    assert.deepEqual(lost.attempt.results.map(row => [row.k, row.correct, row.rescued, Boolean(row.extra)]), [[1, true, true, false], [2, false, true, true]]);
    assert.ok(Chain.validSummary(Chain.summaryOf(lost.attempt)));
    // Cvičná řetězovka pomůcku nepoužívá
    let practice = Chain.useRescue(Chain.answer(Chain.newAttempt('2026-11-12', 'host', tiny(), true), 'x0a').attempt);
    practice = Chain.answer(practice, right(practice)).attempt;
    assert.equal(Chain.answer(practice, 'x1a', { extra: true }).outcome, 'broken');

    // Uložený stav: nabídka i rozehraná otázka Záchrany navíc přežijí, podvržený třetí zachráněný článek ne
    const offered = Chain.parseState(JSON.parse(JSON.stringify({ attempt: Chain.answer(attempt, wrong(attempt), { extra: false }).attempt }))).attempt;
    assert.equal(offered.done, true);
    const before = Chain.answer(Chain.useRescue(Chain.answer(Chain.newAttempt('2026-11-12', 'u-1', tiny()), 'x0a').attempt), 'n1').attempt;
    const pendingExtra = Chain.answer(before, 'x1a', { extra: true }).attempt;
    assert.deepEqual(Chain.parseState(JSON.parse(JSON.stringify({ attempt: pendingExtra }))).attempt.pending, { k: 2, chosen: 'x1a', phase: 'decide', extra: true });
    const inRescue = Chain.parseState(JSON.parse(JSON.stringify({ attempt: Chain.useRescue(pendingExtra) }))).attempt;
    assert.deepEqual([inRescue.extraUsed, inRescue.pending.phase, inRescue.pending.extra], [true, 'rescue', true]);
    assert.equal(Chain.parseState({ attempt: { ...pendingExtra, extraUsed: true } }).attempt.pending, null, 'použitá pomůcka se nenabídne znovu');
    assert.equal(Chain.parseState({ attempt: { ...pendingExtra, rescueUsed: false, results: [{ k: 1, correct: true, rescued: false }] } }).attempt.pending, null, 'Záchrana navíc ne před Záchranou');
    const saved = Chain.parseState(JSON.parse(JSON.stringify({ attempt }))).attempt;
    assert.deepEqual([saved.rescueUsed, saved.extraUsed, saved.results[3].extra, Chain.summaryOf(saved).score], [true, true, true, 4]);
    const forged = Chain.parseState({ attempt: { ...attempt, results: [...attempt.results, { k: 5, correct: true, rescued: true }] } }).attempt;
    assert.equal(forged.results.length, 4, 'třetí zachráněný článek ne');

    // Vykreslení: řádek o Záchraně pod možnostmi (připravená, navíc, použitá), rozhodnutí s nabídkou, výsledek a okno článku.
    // Nikde žádné „+1“ ani jiná rovnice
    const page = (attempt, more = {}) => Chain.playHtml({ attempt, ask: Chain.currentAsk(attempt), phase: 'ask', ...more });
    const fresh = Chain.newAttempt('2026-11-12', 'u-1', tiny());
    assert.match(page(fresh, { extraReady: true }), /data-chain-rescue="ready" data-chain-extra="ready"[\s\S]*?Podrží tě Záchrana a pak i Záchrana navíc</);
    assert.match(page(fresh), /data-chain-rescue="ready"[^>]*>[\s\S]*?Po chybě tě jednou podrží Záchrana</);
    assert.doesNotMatch(page(fresh), /data-chain-extra/);
    assert.match(page(before, { extraReady: true }), /data-chain-rescue="extra"[^>]*><i data-lucide="shield-plus"[^>]*><\/i><span>Záchrana je použitá, máš ještě Záchranu navíc</);
    assert.match(page(before), /data-chain-rescue="used"[\s\S]*?Záchrana je použitá, další chyba řetěz přetrhne</);
    const extraAsk = Chain.useRescue(pendingExtra);
    assert.match(page(extraAsk), /data-chain-worth[^>]*>Záchrana navíc<[\s\S]*ret-karta-zachrana/);
    const decide = (attempt, question) => page(attempt, { phase: 'decide', marks: { chosen: attempt.pending.chosen, right: false, reveal: question && !question.rescue.same ? question.options[question.answer].id : '' } });
    const panel = decide(pendingExtra);
    assert.match(panel, /data-chain-decide data-chain-decide-extra role="alert"[\s\S]*Vedle, článek praská[\s\S]*Záchrana už je použitá, ale máš Záchranu navíc: dostaneš jinou otázku na stejný článek\. Když ji dáš, řetěz drží, jen bez bodů\./);
    assert.match(panel, /data-action="chain-giveup"[\s\S]*Ukončit[\s\S]*zůstane ti 0 bodů[\s\S]*data-chain-extra-use[^>]*><img src="icons\/topics\/zachrana-navic\.webp"[\s\S]*Záchrana navíc[\s\S]*dá novou otázku/);
    // Běžná Záchrana: stejná správná odpověď se ještě neprozradí (řekne se to), jiná svítí zeleně hned
    const plain = Chain.answer(fresh, 'x0a').attempt;
    const same = { ...plain.chain.questions[0], rescue: { ...plain.chain.questions[0].rescue, same: true } };
    const withRescue = (question) => ({ ...plain, chain: { ...plain.chain, questions: [question, ...plain.chain.questions.slice(1)] } });
    const hidden = decide(withRescue(same), same);
    assert.match(hidden, /Můžeš použít Záchranu: dostaneš jinou otázku na stejný článek\. Když ji dáš, řetěz drží, jen bez bodů\. Správnou odpověď uvidíš až potom\./);
    assert.equal((hidden.match(/data-chain-mark="right"/g) || []).length, 0, 'správná odpověď se před Záchranou neprozradí');
    const other = { ...same, rescue: { ...same.rescue, same: false } };
    const shown = decide(withRescue(other), other);
    assert.doesNotMatch(shown, /uvidíš až potom/);
    assert.match(shown, new RegExp(`data-id="${other.options[other.answer].id}"[^>]*data-chain-mark="right"`));
    for (const html of [panel, hidden, shown, page(fresh, { extraReady: true })]) assert.doesNotMatch(html.replace(/<svg[\s\S]*?<\/svg>/g, ''), /\+\d|=\s*\d+\s*bod/, 'žádná rovnice ani +1');
    assert.match(Chain.resultHtml({ attempt: step.attempt, guest: true }, { uiArt: () => '', xpLine: () => '' }), /4 ze 7 článků, dvě Záchrany[\s\S]*4\. článek: Uzel 4, Záchrana navíc/);
    assert.match(Chain.stepHtml(step.attempt, 4), /Zachránila ho Záchrana navíc, takže je bez bodů\./);
    assert.match(Chain.stepHtml(step.attempt, 2), /Zachránila ho Záchrana, takže je bez bodů\./);
    assert.match(Chain.stepHtml(lost.attempt, 2), /Záchrana navíc nevyšla, tady se řetěz přetrhl\./);
    // Dlaždice: má-li hráč pomůcku, u nedohrané hry „Záchrana navíc ✓“
    assert.equal(Chain.homeTile({ status: 'new', extra: true }).text, '7 článků · Záchrana navíc ✓');
    assert.match(Chain.homeTile({ status: 'progress', step: 3, extra: true }).label, /, máš Záchranu navíc$/);
    assert.equal(Chain.homeTile({ status: 'done', summary: { links: 5, score: 15 }, extra: true }).text, '15 bodů · 5/7');
    // Zprávy o zisku (conquest.js ITEMS, grantNews): nová pomůcka i s milníkem, plná zásoba propadne
    const C = require('../conquest.js');
    assert.deepEqual([C.ITEMS.chain_rescue.name, C.ITEMS.chain_rescue.max, C.ITEMS.chain_rescue.icon], ['Záchrana navíc', 1, 'shield-plus']);
    assert.ok(!C.ITEM_IDS.includes('chain_rescue'), 'pruh Pomůcky v Dobývání ji nemá');
    assert.deepEqual(C.grantNews({ kind: 'chain_rescue', granted: true, count: 1 }), { kind: 'new', title: 'Nová pomůcka: Záchrana navíc', text: 'V Řetězovce dne zachrání řetěz ještě jednou, když už je Záchrana použitá.' });
    assert.match(C.grantNews({ kind: 'chain_rescue', granted: true, count: 1, source: 'chain-days', at: 10 }).text, /^Za 10 dohraných Řetězovek dne\. /);
    assert.match(C.grantNews({ kind: 'chain_rescue', granted: true, count: 1, source: 'chain-clean', at: 5 }).text, /^Za 5 celých řetězů bez Záchrany\. /);
    assert.deepEqual(C.grantNews({ kind: 'chain_rescue', granted: false, full: true, count: 1 }), { kind: 'full', text: 'Záchranu navíc už máš. Víc než jednu mít nejde, tahle propadla.' });
    assert.deepEqual(C.grantNews({ kind: 'chain_rescue', granted: true, already: true }), { kind: null });
    // Okno Pomůcky v rozcestníku: Záchrana navíc v řadě Do jiných her, jen když ji databáze zná; ve hře ne
    assert.match(C.itemsDialogHtml({ extra_move: 0, fifty: 1, chain_rescue: 1 }), /Do jiných her[\s\S]*data-cq-item-tab="chain_rescue"[\s\S]*data-cq-item-card="chain_rescue"[\s\S]*Záchrana navíc[\s\S]*1\/1[\s\S]*Do Řetězovky dne/);
    assert.doesNotMatch(C.itemsDialogHtml({ extra_move: 0, fifty: 1 }), /chain_rescue/);
    assert.doesNotMatch(C.itemsDialogHtml({ extra_move: 0, fifty: 1, chain_rescue: 1 }, { game: true }), /chain_rescue/);
    // Pečeť z obrázku č. 360 (icons/topics/zachrana-navic.webp) se značkou „+1“
    assert.match(C.itemSealHtml('chain_rescue', 'h-8 w-8'), /cq-item-seal cq-item-chain_rescue[\s\S]*src="icons\/topics\/zachrana-navic\.webp"[\s\S]*\+1/);
});

test('uložený stav: pokus se vyčistí (nesmysly pryč, body se přepočítají), cache řetězu dne a historie', () => {
    let attempt = Chain.newAttempt('2026-11-12', 'u-1', tiny());
    attempt = Chain.answer(attempt, right(attempt)).attempt;
    attempt = Chain.answer(attempt, 'x1b').attempt;
    const state = Chain.parseState(JSON.parse(JSON.stringify({ intro: true, attempt, days: { '2026-11-11': { links: 9, score: 99, xp: true }, bad: {} }, cache: { day: '2026-11-12', chain: tiny() } })));
    assert.equal(state.intro, true);
    assert.deepEqual(state.days, { '2026-11-11': { links: 7, score: 28, rescued: false, xp: true } });
    assert.deepEqual(state.attempt.pending, { k: 2, chosen: 'x1b', phase: 'decide' });
    assert.equal(state.attempt.owner, 'u-1');
    assert.equal(state.cache.day, '2026-11-12');
    // Podvržené body se nepřevezmou, výsledek po přetržení se dál neprodlužuje
    const forged = Chain.parseState({ attempt: { ...attempt, pending: null, results: [{ k: 1, correct: true, points: 50 }, { k: 2, correct: false }, { k: 3, correct: true }] } });
    assert.deepEqual(forged.attempt.results.map(row => [row.k, row.correct, row.points]), [[1, true, 1], [2, false, 0]]);
    assert.equal(forged.attempt.done, true);
    assert.equal(Chain.parseState({ attempt: { day: '2026-11-12', chain: { questions: [] } } }).attempt, null);
    assert.equal(Chain.parseState(null).attempt, null);
});

test('sdílení textem a obrázkem, dlaždice na úvodu', () => {
    let attempt = Chain.newAttempt('2026-11-12', 'host', tiny());
    for (let k = 1; k <= 4; k++) attempt = Chain.answer(attempt, right(attempt)).attempt;
    attempt = Chain.giveUp(Chain.answer(attempt, 'x4a').attempt);
    assert.equal(Chain.shareText({ appName: 'Mudrlant', day: '2026-11-12', attempt, url: 'https://x.test/' }), 'Mudrlant · Řetězovka 12. 11. 🔗🔗🔗🔗💥 · 10 bodů · https://x.test/');
    const card = Chain.cardInput({ day: '2026-11-12', attempt, rank: { rank: 3, players: 41 }, robe: 'zelena', url: 'u', appName: 'Mudrlant' });
    assert.deepEqual([[7, true], [6], [5], [4], [2], [1], [0]].map(([links, full = false]) => Chain.poseFor({ links, full })), ['vitez', 'radost', 'radost', 'prohra', 'prohra', 'smutek', 'smutek'], 'sova odpovídá délce řetězu');
    assert.deepEqual([card.kicker, card.headline, card.detail, card.note, card.pose], ['Řetězovka dne', '10 bodů', '4/7 článků', '3. místo z 41', 'prohra']);
    assert.deepEqual(card.grid, [true, true, true, true, false, null, null]);
    // Na obrázku je místo čtverců nakreslený řetěz
    assert.deepEqual(card.links, ['done', 'done', 'done', 'done', 'broken', 'todo', 'todo']);
    assert.deepEqual(require('../share-card.js').cardModel(card).links, card.links);
    assert.deepEqual(Chain.homeTile({ status: 'new' }), { text: '7 článků', fresh: true, label: 'Řetězovka dne: 7 článků, odpověď je začátkem další otázky' });
    assert.equal(Chain.homeTile({ status: 'progress', step: 4 }).text, 'Článek 4/7');
    assert.equal(Chain.homeTile({ status: 'done', summary: { links: 5, score: 18 }, rank: 3 }).text, '18 bodů · 3.');
    assert.equal(Chain.homeTile({ status: 'done', summary: { links: 5, score: 15 } }).text, '15 bodů · 5/7');
    for (const tile of [Chain.homeTile({ status: 'new' }), Chain.homeTile({ status: 'done', summary: { links: 7, score: 28 }, rank: 12 })]) assert.ok(tile.text.length <= 14, tile.text);
});

const HTML = { uiArt: (name, cls) => `<img src="icons/topics/${name}.webp" alt="" class="${cls}">`, xpLine: () => '<div>XP</div>', avatarHtml: () => '<span>🦊</span>' };
const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const count = (html, needle) => html.split(needle).length - 1;

test('vykreslení: bez inline stylů a skriptů, ikony z icons.js, obrázky existují, texty bez rodu hráče', () => {
    const h = HTML;
    let attempt = Chain.newAttempt(DAYS[0], 'host', chainFor(DAYS[0]));
    const ask = Chain.currentAsk(attempt);
    const start = attempt;
    const pages = [Chain.playHtml({ attempt, ask, phase: 'ask' }), Chain.playHtml({ attempt, ask, phase: 'ask', subject: { image: 'https://upload.wikimedia.org/x.jpg', text: 'Úvod o [***] stavbě.' } }),
        Chain.aboutHtml(ask.question.from, 'Úvod o [***] stavbě.'), Chain.pathHtml(attempt)];
    attempt = Chain.answer(attempt, right(attempt)).attempt;
    pages.push(Chain.playHtml({ attempt, ask, phase: 'right', marks: { chosen: right(start), right: true }, fresh: 0 }), Chain.pathHtml(attempt));
    const second = Chain.currentAsk(attempt);
    const wrongId = second.question.options.find(option => option.id !== right(attempt)).id;
    attempt = Chain.answer(attempt, wrongId).attempt;
    pages.push(Chain.playHtml({ attempt, ask: second, phase: 'decide', marks: { chosen: wrongId, right: false } }));
    attempt = Chain.giveUp(attempt);
    pages.push(Chain.playHtml({ attempt, ask: second, phase: 'broken', marks: { chosen: wrongId, right: false, reveal: second.question.options[second.question.answer].id } }),
        Chain.introHtml({ day: '2026-11-12' }, h), Chain.introHtml({ day: '2026-11-12', status: 'progress', step: 3, attempt: start, streak: 4, archive: true }, h),
        Chain.introHtml({ day: '2026-11-12', status: 'done', summary: { links: 2, score: 3 }, rank: 5 }, h), Chain.loadingHtml(h), Chain.resultHtml({ attempt, xp: { total: 2, parts: [] }, guest: true, canLogin: true }, h),
        Chain.resultHtml({ attempt, streak: 3, stats: { players: 3, full_pct: 33, best: 28, me: { rank: 2 } } }, h), Chain.stepHtml(attempt, 2), Chain.stepHtml(attempt, 5),
        Chain.rankingHtml({ players: 2, full_pct: 50, best: 28, top: [{ rank: 1, id: 'a', display_name: 'Ana', score: 28, links: 7 }], me: null }, h));
    // Okna N. článek a Pořadí dne se zavírají křížkem v nadpisu okna, bez velkého Zavřít (audit oken, krok 17)
    for (const html of [Chain.stepHtml(attempt, 2), Chain.pathHtml(attempt), Chain.rankingHtml({ players: 2, full_pct: 50, best: 28, top: [], me: null }, h)]) assert.doesNotMatch(html, /data-close|Zavřít/);
    // Ikony všech druhů uzlů jsou v icons.js
    for (const kind of Object.keys(Chain.KIND_LABEL)) pages.push(`<i data-lucide="${Chain.iconFor(kind)}"></i>`);
    const icons = read('icons.js');
    for (const html of pages) {
        assert.doesNotMatch(html, /\sstyle=|\son[a-z]+=|<script/i);
        for (const match of html.matchAll(/data-lucide="([a-z0-9-]+)"/g)) assert.ok(icons.includes(`"${match[1]}":`), `ikona ${match[1]}`);
        for (const match of html.matchAll(/(icons\/[a-z0-9\/-]+\.webp)/g)) assert.ok(fs.existsSync(path.join(ROOT, match[1])), match[1]);
        assert.doesNotMatch(html, /\b(získal jsi|zkusil jsi|hrál jsi|odpověděl jsi|dohrál jsi)\b/i);
        // Středník a tři tečky do textů nepatří (entity z escapování ano)
        const text = html.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, '');
        assert.doesNotMatch(text, /;|…|\.\.\./, text.slice(0, 200));
        assert.doesNotMatch(html, /\b(truncate|line-clamp)/, 'text se neořezává');
    }
    for (const art of Object.values(Chain.ART)) assert.ok(fs.existsSync(path.join(ROOT, 'icons', 'topics', `${art}.webp`)), art);
});

test('řetěz: sedm malovaných článků provlečených do sebe, stav každého článku, samotný článek s ikonou neprozradí příští odpověď', () => {
    const strip = Chain.stripHtml(['done', 'rescued', 'broken', 'current', 'todo', 'todo', 'todo'], { fresh: 1, label: 'Řetěz' });
    // Původní zlatý řetěz z obrázků (přání uživatele 27. 12. 2026): velké články zepředu, tenké z boku je provlékají, prasklý má svůj obrázek
    assert.equal(count(strip, 'data-link="'), 7);
    assert.deepEqual([...strip.matchAll(/data-link="(\d)" data-state="([a-z-]+)"/g)].map(match => `${match[1]} ${match[2]}`).sort(), ['1 done', '2 rescued', '3 broken', '4 current', '5 todo', '6 todo', '7 todo']);
    assert.deepEqual(['celem', 'bokem', 'prasknuty'].map(name => count(strip, `icons/retez/${name}.webp`)), [3, 6, 1], 'tenké články se kreslí dvakrát, za obručí a před ní');
    assert.equal(count(strip, 'data-front="'), 3);
    assert.ok(strip.indexOf('data-link="2"') < strip.indexOf('data-link="1"') && strip.indexOf('data-link="1"') < strip.indexOf('data-front="2"'), 'tenký článek je napůl za obručí');
    assert.equal(count(strip, 'ret-novy'), 2, 'zacvakne celý tenký článek i s bližší polovinou');
    assert.match(strip, /role="img" aria-label="Řetěz"/);
    // Dva řetězy na stránce mají každý svůj výřez
    const ids = [strip, Chain.stripHtml(Array(7).fill('todo'))].map(html => html.match(/clipPath id="([^"]+)"/)[1]);
    assert.notEqual(ids[0], ids[1]);
    // Prasklý článek je stejně velký a provlečený jako ostatní (hlášení hráče 27. 12. 2026): velký leží mezi obručemi, tenký se přelomí,
    // drží v otvorech sousedů a kreslí se taky dvakrát
    const widthOf = (html, name) => Number(html.match(new RegExp(`retez/${name}\\.webp" x="[-\\d.]+" y="[-\\d.]+" width="([\\d.]+)`))[1]);
    assert.ok(widthOf(strip, 'prasknuty') * 160 / 187 >= widthOf(strip, 'celem') - 0.01, 'velký prasklý článek je stejně velký');
    assert.ok(strip.indexOf('data-link="3"') < strip.indexOf('data-front="2"') && strip.indexOf('data-link="4"') < strip.indexOf('data-link="3"'), 'sousední tenké články jím procházejí');
    const thin = Chain.stripHtml(['done', 'broken', 'todo', 'todo', 'todo', 'todo', 'todo']);
    assert.equal(count(thin, 'icons/retez/bokem-prasknuty.webp'), 2);
    assert.equal(count(thin, 'icons/retez/prasknuty.webp'), 0);
    assert.equal(widthOf(thin, 'bokem-prasknuty'), widthOf(thin, 'bokem'), 'tenký prasklý článek je stejně dlouhý');
    assert.ok(thin.indexOf('data-link="2"') < thin.indexOf('data-link="1"') && thin.indexOf('data-link="1"') < thin.indexOf('data-front="2"'));
    for (const name of ['celem', 'bokem', 'prasknuty', 'bokem-prasknuty']) assert.ok(fs.existsSync(path.join(ROOT, 'icons', 'retez', `${name}.webp`)), name);
    assert.match(read('sw.js'), /\['celem', 'bokem', 'prasknuty', 'bokem-prasknuty'\]\.map\(id => `icons\/retez/, 'řetěz je i bez připojení');
});

test('hra: jméno jednou mimo otázku, fotka nebo ikona, po odpovědi zůstanou čtyři možnosti s vyznačením a větou o spojení', () => {
    const attempt = Chain.newAttempt(DAYS[0], 'host', chainFor(DAYS[0]));
    const ask = Chain.currentAsk(attempt);
    const { question } = ask;
    const name = escapeHtml(question.from.name);
    const outside = (html) => html.replace(/<h2 data-chain-text[\s\S]*?<\/h2>/, '').replace(/<[^>]+>/g, ' ');
    const plain = Chain.playHtml({ attempt, ask, phase: 'ask' });
    assert.equal(count(outside(plain), name), 1, 'jméno předmětu mimo otázku jen jednou');
    assert.ok(plain.indexOf('data-chain-from') < plain.indexOf('data-chain-text') && plain.indexOf('data-chain-text') < plain.indexOf('id="chain-options"'), 'odkud, otázka, možnosti');
    assert.doesNotMatch(plain, /watermark|data-chain-photo|chain-about/, 'bez vodoznaku, bez sítě bez prázdné fotky');
    assert.match(plain, /data-chain-kind/, 'bez fotky ikona druhu');
    assert.match(plain, /Článek 1 <span class="ret-misto-z">ze 7<\/span> <span data-chain-worth[^>]*>za 1 bod</);
    const photo = Chain.playHtml({ attempt, ask, phase: 'ask', subject: { image: 'https://upload.wikimedia.org/x.jpg', text: 'Úvod o [***] stavbě.' } });
    assert.match(photo, /<img data-chain-photo src="https:\/\/upload\.wikimedia\.org\/x\.jpg" data-name="[^"]+" alt=""/);
    assert.match(photo, /data-action="chain-about"/);
    assert.doesNotMatch(photo, /Úvod o/, 'úvod z Wikipedie je jen v okně');
    assert.match(Chain.aboutHtml(question.from, 'Úvod o [***] stavbě.'), /data-chain-intro[^>]*>Úvod o \[\*\*\*\] stavbě\./);

    const correct = question.options[question.answer].id;
    const wrong = question.options.find(option => option.id !== correct).id;
    const buttons = (html) => [...html.matchAll(/<button type="button" data-action="chain-choice" data-id="([^"]+)"([^>]*)>([\s\S]*?)<\/button>/g)].map(match => ({ id: match[1], attrs: match[2], html: match[3] }));
    const done = Chain.answer(attempt, correct).attempt;
    const rightPage = Chain.playHtml({ attempt: done, ask, phase: 'right', marks: { chosen: correct, right: true }, fresh: 0 });
    assert.match(rightPage, /data-chain-right role="status"[\s\S]*Správně, máš 1 bod</);
    assert.ok(rightPage.includes(`data-chain-explain class="ret-zprava-text">${escapeHtml(question.explain)}<`), 'věta, čím spolu věci souvisejí');
    assert.match(rightPage, /data-action="chain-next"[^>]*>Dál na 2\. článek/);
    const broken = Chain.giveUp(Chain.answer(attempt, wrong).attempt);
    const brokenPage = Chain.playHtml({ attempt: broken, ask, phase: 'broken', marks: { chosen: wrong, right: false, reveal: correct } });
    assert.match(brokenPage, /data-chain-broken role="alert"[\s\S]*Řetěz se přetrhl na 1\. článku/);
    assert.ok(brokenPage.includes(escapeHtml(question.explain)));
    assert.match(brokenPage, /data-action="chain-result"/);
    for (const [html, expected] of [[rightPage, { [correct]: 'right' }], [brokenPage, { [correct]: 'right', [wrong]: 'wrong' }]]) {
        const list = buttons(html);
        assert.deepEqual(list.map(button => button.id), question.options.map(option => option.id), 'čtyři možnosti zůstanou ve stejném pořadí');
        for (const button of list) {
            assert.match(button.attrs, / disabled/);
            const state = expected[button.id] || 'dim';
            assert.match(button.attrs, new RegExp(`data-chain-mark="${state}"[^>]*chain-${state}`));
            if (state === 'right') assert.match(button.html, /data-lucide="check"[\s\S]*sr-only">, správn/);
            if (state === 'wrong') assert.match(button.html, /data-lucide="x"[\s\S]*sr-only">, tvoje odpověď, špatně/);
        }
    }
});

test('výsledek: všech sedm věcí s větou o spojení i za místem přetržení, body bez rovnic, pořadí a tlačítka, cesta a úvod', () => {
    const chain = chainFor(DAYS[0]);
    let attempt = Chain.newAttempt(DAYS[0], 'host', chain);
    for (let k = 1; k <= 3; k++) attempt = Chain.answer(attempt, right(attempt)).attempt;
    // Cesta ve hře: začátek a jen dosavadní články
    const way = Chain.pathHtml(attempt);
    assert.equal(count(way, 'class="ret-krok ret-krok-'), 4);
    for (const question of chain.questions.slice(0, 3)) assert.ok(way.includes(escapeHtml(question.to.name)) && way.includes(escapeHtml(question.explain)));
    assert.ok(!way.includes(`>${escapeHtml(chain.questions[3].to.name)}<`), 'cesta neprozradí další odpověď');
    attempt = Chain.giveUp(Chain.answer(attempt, Chain.currentAsk(attempt).question.options.find(option => option.id !== right(attempt)).id).attempt);
    const html = Chain.resultHtml({ attempt, streak: 4, guest: false, stats: { players: 3, full_pct: 33, best: 28, me: { rank: 2 } } }, HTML);
    assert.equal(count(html, 'data-action="chain-step"'), 7);
    for (const question of chain.questions) assert.ok(html.includes(`>${escapeHtml(question.to.name)}<`) && html.includes(escapeHtml(question.explain)), question.to.name);
    assert.match(html, /data-chain-score[^>]*>6 bodů<[\s\S]*data-chain-detail[^>]*>3 ze 7 článků<[\s\S]*4 dny v řadě/);
    assert.deepEqual([...html.matchAll(/class="ret-krok-body [^"]*">([^<]+)</g)].map(match => match[1]), ['1 bod', '2 body', '3 body', 'přetrženo']);
    assert.match(html, /<b>2\. místo<\/b> z 3[\s\S]*data-action="chain-ranking"[\s\S]*data-action="chain-practice"[\s\S]*data-action="chain-home"/);
    assert.match(html, /data-action="chain-share"[\s\S]*data-action="chain-share-image"/);
    assert.match(html, /5\. článek: [^"]+, nedohráno"/);
    // Starší řetězy bez vět mají místo ní otázku
    const old = { ...attempt, chain: { ...chain, questions: chain.questions.map(({ explain, ...rest }) => rest) } };
    assert.ok(Chain.resultHtml({ attempt: old, guest: true }, HTML).includes(escapeHtml(chain.questions[6].text)));

    // Úvod: tři řádky pravidel, jedno hlavní tlačítko, stav dne, série, cvičná řetězovka a minulé dny
    const intro = Chain.introHtml({ day: '2026-11-12', streak: 5, archive: true }, HTML);
    assert.equal(count(intro, 'class="ret-pravidlo"'), 3);
    assert.equal(count(intro, 'btn-3d bg-brand-700'), 1);
    assert.match(intro, /5 dní v řadě[\s\S]*Dnes ještě nehráno[\s\S]*data-action="chain-start"[\s\S]*Začít řetěz[\s\S]*data-action="chain-practice"[\s\S]*data-action="archiv-open" data-archiv-game="chain"/);
    assert.match(Chain.introHtml({ day: '2026-11-12', status: 'progress', step: 4 }, HTML), /Rozehráno<\/b> · na řadě je článek 4 ze 7[\s\S]*Hrát dál/);
    assert.doesNotMatch(Chain.introHtml({ day: '2026-11-12', streak: 1 }, HTML), /v řadě|archiv-open/);
    // Série: dny v řadě do dneška, nebo do včerejška, dokud dnešek není dohraný
    const day = { links: 7, score: 28 };
    assert.equal(Chain.streakOf({ '2026-11-10': day, '2026-11-11': day, '2026-11-12': day }, '2026-11-12'), 3);
    assert.equal(Chain.streakOf({ '2026-11-10': day, '2026-11-11': day }, '2026-11-12'), 2);
    assert.equal(Chain.streakOf({ '2026-11-09': day, '2026-11-10': day }, '2026-11-12'), 0);
    assert.equal(Chain.streakOf({}, '2026-11-12'), 0);
});

test('soubory aplikace: index.html, service worker, nasazení, Tailwind a app.js', () => {
    const index = read('index.html');
    const app = read('app.js');
    assert.match(index, /<script src="chain\.js" defer><\/script>/);
    // Obrazovky (chain-ui.js, chain-vysledek-ui.js) se načtou před hlavním souborem a jsou v nasazení i v mezipaměti
    assert.match(index, /<script src="chain-nanecisto\.js" defer><\/script>\s+<script src="chain-ui\.js" defer><\/script>\s+<script src="chain-vysledek-ui\.js" defer><\/script>\s+<script src="chain\.js" defer>/);
    for (const file of ['sw.js', '.github/workflows/pages.yml', 'tailwind.config.js']) for (const part of ['chain-nanecisto.js', 'chain-ui.js', 'chain-vysledek-ui.js']) assert.ok(read(file).includes(part), `${file}: ${part}`);
    assert.ok(index.indexOf('quiz-core.js') < index.indexOf('chain.js') && index.indexOf('chain.js') < index.indexOf('app.js'));
    assert.match(read('sw.js'), /'chain\.js', 'chain-legacy\.js', 'data\/retezovka\.json'/);
    assert.match(read('.github/workflows/pages.yml'), /\bchain\.js chain-legacy\.js\b/);
    // Původní generátor se v prohlížeči načte jen podle potřeby (dny před NEW_FROM), vazby z Wikidat s grafem
    assert.doesNotMatch(index, /chain-legacy\.js/);
    assert.match(app, /loadExtra: \(\) => loadChainExtra\(\), loadCalendar: \(\) => loadChainCalendar\(\), loadReady: \(part\) => loadChainReady\(part\), loadLegacyFreeze: \(\) => loadChainLegacyFreeze\(\), loadScript: \(src\) => loadScript\(src\), chainSubject,/);
    assert.match(app, /Chain\.subjectText\(raw, source, later\)/);
    const extraData = JSON.parse(read(Chain.EXTRA_FILE));
    for (const rel of ['born', 'died', 'spouse', 'parent', 'teacher', 'successor', 'range', 'endemic', 'depicts']) assert.ok(extraData.edges[rel].length > 0, `data/retezovka.json: ${rel}`);
    assert.match(read('tailwind.config.js'), /'\.\/chain\.js'/);
    assert.match(app, /const chainHomeTile = \(\) => \(chainCtl \? chainCtl\.homeTile\(\) : ''\);/);
    assert.match(app, /\.\.\.\(chainCtl \? chainCtl\.actions : \{\}\)/);
    const styles = read('styles.css');
    for (const cls of ['ret-novy', 'chain-shake', 'ret-ring', 'ret-done', 'ret-rescued', 'ret-broken', 'ret-current', 'ret-rada', 'ret-oko', 'ret-oko-rescued', 'ret-oko-current', 'ret-oko-todo', 'ret-oko-trial-right', 'ret-oko-trial-wrong', 'chain-right', 'chain-wrong', 'chain-dim']) assert.ok(styles.includes(cls), `styles.css: ${cls}`);
    const schema = read('supabase/schema.sql');
    assert.ok(schema.indexOf('-- ===== Řetězovka dne (blok 21) — ZAČÁTEK BLOKU =====') > 0 && schema.indexOf('-- ===== Řetězovka dne (blok 21) — ZAČÁTEK BLOKU =====') < schema.indexOf('create or replace function public.schema_version()'), 'blok 21 před verzí schématu');
});

// Odznaky Řetězovky (quiz-core.js, blok 36 ve schema.sql): dohrané dny a celé řetězy bez Záchrany, z počítadel i z historie v zařízení
// (dny před odznaky), postavička Pavouk pletař za Kovář řetězů, dorovnání podle serveru v app.js a social.js
test('odznaky Řetězovky: stupně, texty, počítání z počítadel i historie, Pavouk pletař a dorovnání podle serveru', () => {
    const Look = require('../look.js');
    const groups = Chain.BADGE_GROUPS.map(id => core.BADGE_GROUPS.find(group => group.id === id));
    assert.deepEqual(groups.map(group => group.badges.map(badge => [badge.id, badge.goal])), [
        [['retezovka', 3], ['retezovka-10', 10], ['retezovka-30', 30], ['retezovka-100', 100], ['retezovka-365', 365]],
        [['retezovka-cela', 1], ['retezovka-cela-5', 5], ['retezovka-cela-15', 15], ['retezovka-cela-30', 30], ['retezovka-cela-60', 60]]
    ]);
    assert.deepEqual(groups[0].badges.map(badge => badge.text), ['Dohraj 3 Řetězovky dne.', 'Dohraj 10 Řetězovek dne.', 'Dohraj 30 Řetězovek dne.', 'Dohraj 100 Řetězovek dne.', 'Dohraj 365 Řetězovek dne.']);
    assert.equal(core.BADGE_BY_ID['retezovka-cela'].text, 'Celá Řetězovka dne (všech 7 článků) bez Záchrany.');
    assert.equal(core.BADGE_BY_ID['retezovka-cela-5'].text, '5× celá Řetězovka dne (všech 7 článků) bez Záchrany.');
    assert.deepEqual(groups.map(group => group.title), ['Řetězovka dne', 'Celý řetěz bez Záchrany']);
    for (const key of ['chainDone', 'chainFull', 'chainClean']) assert.equal(core.EMPTY_COUNTERS[key], 0, key);
    // Historie v zařízení: každý den jednou; celý řetěz bez Záchrany jen se 7 články a bez Záchrany
    const state = Chain.parseState({ days: { '2026-11-10': { links: 7, score: 28 }, '2026-11-11': { links: 7, score: 25, rescued: true }, '2026-11-12': { links: 3, score: 6 }, '2026-11-13': { links: 7, score: 28, rescued: false } } });
    assert.deepEqual(Chain.badgeCounts(state), { days: 4, clean: 2 });
    assert.deepEqual(Chain.badgeCounts(Chain.parseState(null)), { days: 0, clean: 0 });
    const x = (chain) => ({ level: 1, learned: 0, topicStars: {}, topicCount: 14, chain });
    const earned = (counters, chain) => core.earnedBadgeIds(counters, x(chain)).filter(id => id.startsWith('retezovka'));
    assert.deepEqual(earned({ chainDone: 2 }, null), []);
    assert.deepEqual(earned({ chainDone: 2 }, { days: 3, clean: 0 }), ['retezovka'], 'historie dní před odznaky stačí');
    assert.deepEqual(earned({ chainDone: 10, chainClean: 1 }, { days: 4, clean: 0 }), ['retezovka', 'retezovka-10', 'retezovka-cela'], 'větší z počítadla a historie');
    assert.deepEqual(earned({}, { days: 0, clean: 5 }), ['retezovka-cela', 'retezovka-cela-5']);
    assert.deepEqual(core.compactBadges(earned({ chainDone: 30, chainClean: 15 }, null)), ['retezovka-30', 'retezovka-cela-15']);
    // Pavouk pletař: za Kovář řetězů (retezovka-10), turnaje ho už nedávají
    const pavouk = Look.find('avatars', 'pavouk');
    assert.equal(pavouk.badge, 'retezovka-10');
    assert.equal(Look.isUnlocked(pavouk, { level: 1, badges: { 'retezovka-10': '2026-11-17' } }), true);
    assert.equal(Look.isUnlocked(pavouk, { level: 1, badges: { 'turnaj-postupy-5': '2026-11-17' } }), false);
    assert.match(Look.badgeRewardText('retezovka-10'), /Pavouk pletař \(profilový obrázek\)/);
    assert.equal(Look.badgeRewardText('turnaj-postupy-5'), '');
    // app.js: počítadla po dohrání dne, historie v souvislostech odznaků, dorovnání podle serveru; social.js: funkce bloku 36
    const app = read('app.js');
    assert.match(app, /if \(summary\.full && !summary\.rescued\) progress\.counters\.chainClean = /);
    assert.match(app, /chain: Chain \? Chain\.badgeCounts\(Chain\.parseState\(readJson\(Chain\.KEY\)\)\) : null/);
    assert.match(app, /progress\.counters\.chainDone = Math\.max\(progress\.counters\.chainDone, remote\.days\);/);
    assert.ok(app.indexOf('const Chain = window.MudrlantChain') < app.indexOf('const badgeContext = '), 'Chain je známý dřív, než ho odznaky potřebují');
    assert.match(read('social.js'), /request\('POST', 'rpc\/chain_badge_counts', \{ body: \{\} \}\)/);
});
