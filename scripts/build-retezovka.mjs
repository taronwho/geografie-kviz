#!/usr/bin/env node
// Vazby pro Řetězovku z Wikidat (data/retezovka.json), které data témat nemají: rodiště a místo úmrtí osobností (P19, P20),
// manželé, rodiče a děti (P26, P22, P25, P40), učitel a žák (P1066, P802), nástupce v úřadu či na trůně (P39 s kvalifikátory
// P1365, P1366), pohoří hory (P4552, i nadřazené pohoří), stát, kde druh žije jako endemit (P183), a koho zobrazuje obraz či socha
// (P180: postavy mytologie a osobnosti, Zrození Venuše → Venuše, Napoleonova korunovace → Napoleon).
// Jen mezi známými položkami témat (k = 1, stejný práh známosti jako zbytek aplikace): obě strany vazby musí být v datech, takže
// soubor neobsahuje nic, co hra neumí ukázat. Řetězovka (chain.js buildGraph) z těchto dvojic QID staví hrany grafu.
// Vazby pro pestrost řetězu (variety, graf od chain.js VARIETY_FROM): filozofové (rodiště, místo úmrtí, učitelé a žáci), herecké a režijní
// Oscary s filmem (P166 + P1686), místo děje knihy (P840), filmy a hudební díla podle knihy (P144), Nobelovy ceny (P166 s rokem P585),
// stát bitvy (P17) a kdo se bitvy či války účastnil (P1344, P607, P710).
// Doplnění úzkých míst (more, graf od chain.js CALENDAR_FROM, chain-doplneni.js): město staveb z Wikidat (P131, nejvýš o patro výš)
// a které méně známé stavby a olympijští vítězové z dat témat (k = 0) mají článek na české Wikipedii (jen ty smí do grafu; s počtem článků
// na všech Wikipediích, podle kterého se doplňují).
//   node scripts/build-retezovka.mjs              jen část more; edges a variety zůstanou (řetězy odehraných dnů se nezmění)
//   node scripts/build-retezovka.mjs --pestrost   i variety znovu: změní řetězy dnů od VARIETY_FROM (snímek tests/chain-v4-snapshot.json)
//   node scripts/build-retezovka.mjs --vse        i edges znovu: změní řetězy dnů před VARIETY_FROM (snímek tests/chain-v3-snapshot.json)
// Po každé změně souboru přepočítej kalendář řetězů: node scripts/build-retezovka-kalendar.mjs (hlídá tests/chain-kalendar.test.js).
// (BUILD_CACHE=složka: mezivýsledky dotazů do souborů; WIKIDATA_USER_AGENT=obecný název klienta)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { inBatches, id, cached, values, readCountries, sparql } from './lib/wikidata.mjs';

const read = (topic) => JSON.parse(readFileSync(new URL(`../data/${topic}.json`, import.meta.url), 'utf8')).items;
const known = (topic, categories) => read(topic).filter(item => item && item.k === 1 && categories.includes(item.c) && /^Q\d+$/.test(item.q));

// Osobnosti všech témat (jako uzly Řetězovky)
const PEOPLE = {
    hudba: ['skladatele', 'hudebnici'], literatura: ['spisovatele'], umeni: ['umelci', 'fotografove', 'ilustratori'], architektura: ['architekti'],
    film: ['herci', 'reziseri'], sport: ['sportovci'], historie: ['statnik', 'osobnost', 'panovnik'], fyzika: ['fyzici', 'astronomove'], chemie: ['chemici']
};
const people = [...new Set(Object.entries(PEOPLE).flatMap(([topic, categories]) => known(topic, categories).map(item => item.q)))];
const FILE = new URL('../data/retezovka.json', import.meta.url);
const ALL = process.argv.includes('--vse');
const VARIETY = ALL || process.argv.includes('--pestrost');
const previous = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : null;
const personSet = new Set(people);
// Města (všechna ze Zeměpisu: rodiště nemusí být mezi nejznámějšími městy, hra si známost ohlídá sama)
const cities = new Set(read('zemepis').filter(item => item && item.c === 'mesto' && /^Q\d+$/.test(item.q)).map(item => item.q));
const mountains = read('zemepis').filter(item => item && item.c === 'hora' && /^Q\d+$/.test(item.q));
const peaks = mountains.filter(item => item.k === 1 && item.ty !== 'pohoří').map(item => item.q);
const ranges = new Set(mountains.filter(item => item.ty === 'pohoří').map(item => item.q));
const BIO = ['savci', 'ptaci', 'ryby', 'plazi', 'hmyz', 'bezobratli', 'rostliny', 'houby'];
const species = known('biologie', BIO).map(item => item.q);
const countries = new Set(Object.keys(readCountries()));
const artworks = known('umeni', ['obrazy', 'sochy']).map(item => item.q);
const myths = new Set(read('mytologie').filter(item => item && item.k === 1 && /^Q\d+$/.test(item.q)).map(item => item.q));

const buildEdges = async () => {
console.log(`Osobnosti ${people.length}, města ${cities.size}, hory ${peaks.length}, pohoří ${ranges.size}, druhy ${species.length}`);
    const edges = { born: [], died: [], spouse: [], parent: [], teacher: [], successor: [], range: [], endemic: [], depicts: [], depictsAlso: [] };
    const seen = new Set();
    const add = (rel, a, b) => {
        if (!a || !b || a === b) return;
        const key = `${rel}|${a}|${b}`;
        if (seen.has(key)) return;
        seen.add(key);
        edges[rel].push([a, b]);
    };
    
    // 1. Osobnosti: místa a vztahy mezi nimi
    const PERSON_PROPS = { P19: 'born', P20: 'died', P26: 'spouse', P22: 'father', P25: 'mother', P40: 'child', P1066: 'studentOf', P802: 'student' };
    const personRows = await cached('retezovka-osobnosti', async () => {
        const rows = [];
        await inBatches(people, 120, (batch) => `SELECT ?p ?prop ?o WHERE { VALUES ?p { ${values(batch)} } VALUES ?prop { ${Object.keys(PERSON_PROPS).map(p => `wdt:${p}`).join(' ')} } ?p ?prop ?o . FILTER(isIRI(?o)) }`,
            (row) => rows.push([id(row.p.value), id(row.prop.value), id(row.o.value)]));
        return rows;
    });
    for (const [p, prop, o] of personRows) {
        const kind = PERSON_PROPS[prop];
        if (kind === 'born' && cities.has(o)) add('born', p, o);
        else if (kind === 'died' && cities.has(o)) add('died', p, o);
        else if (!personSet.has(o)) continue;
        else if (kind === 'spouse') add('spouse', p < o ? p : o, p < o ? o : p);
        else if (kind === 'father' || kind === 'mother') add('parent', o, p);
        else if (kind === 'child') add('parent', p, o);
        else if (kind === 'studentOf') add('teacher', o, p);
        else if (kind === 'student') add('teacher', p, o);
    }
    
    // 2. Nástupci v úřadu (panovníci, prezidenti): kvalifikátory výroku „zastávaná funkce“
    const successionRows = await cached('retezovka-nastupci', async () => {
        const rows = [];
        await inBatches(people, 120, (batch) => `SELECT ?p ?succ ?pred WHERE { VALUES ?p { ${values(batch)} } ?p p:P39 ?st . OPTIONAL { ?st pq:P1366 ?succ } OPTIONAL { ?st pq:P1365 ?pred } }`,
            (row) => rows.push([id(row.p.value), row.succ ? id(row.succ.value) : '', row.pred ? id(row.pred.value) : '']));
        return rows;
    });
    for (const [p, succ, pred] of successionRows) {
        if (succ && personSet.has(succ)) add('successor', p, succ);
        if (pred && personSet.has(pred)) add('successor', pred, p);
    }
    
    // 3. Pohoří hor: nejbližší pohoří v datech (Mont Blanc → masiv Mont Blanc → … → Alpy); nadřazená pohoří se hledají po patrech
    const rangeRows = await cached('retezovka-pohori', async () => {
        const parents = new Map();
        let frontier = [...peaks];
        for (let level = 0; level < 5 && frontier.length; level++) {
            const found = [];
            await inBatches(frontier, 150, (batch) => `SELECT ?x ?r WHERE { VALUES ?x { ${values(batch)} } ?x wdt:P4552 ?r . }`, (row) => found.push([id(row.x.value), id(row.r.value)]));
            found.forEach(([x, r]) => parents.set(x, [...(parents.get(x) || []), r]));
            frontier = [...new Set(found.map(([, r]) => r))].filter(r => !parents.has(r));
        }
        return [...parents].map(([x, list]) => [x, list]);
    });
    const parentsOf = new Map(rangeRows);
    for (const peak of peaks) {
        let level = parentsOf.get(peak) || [];
        for (let depth = 0; depth < 5 && level.length; depth++) {
            const hit = level.find(r => ranges.has(r));
            if (hit) { add('range', peak, hit); break; }
            level = [...new Set(level.flatMap(r => parentsOf.get(r) || []))];
        }
    }
    
    // 4. Endemity: stát, kde druh žije a nikde jinde (jen státy z tabulky států)
    const endemicRows = await cached('retezovka-endemity', async () => {
        const rows = [];
        await inBatches(species, 150, (batch) => `SELECT ?s ?c WHERE { VALUES ?s { ${values(batch)} } ?s wdt:P183 ?c . }`, (row) => rows.push([id(row.s.value), id(row.c.value)]));
        return rows;
    });
    const endemicBy = new Map();
    for (const [s, c] of endemicRows) endemicBy.set(s, [...(endemicBy.get(s) || []), c]);
    // Jen druhy s jediným údajem, který je státem (endemit ostrova nebo pohoří by byl sporný)
    for (const [s, list] of endemicBy) if (list.length === 1 && countries.has(list[0])) add('endemic', s, list[0]);
    
    // 5. Koho zobrazuje výtvarné dílo (jen postavy mytologie a osobnosti z dat; dílo s víc než třemi zobrazenými nejde jednoznačně ptát)
    const depictRows = await cached('retezovka-zobrazuje', async () => {
        const rows = [];
        await inBatches(artworks, 150, (batch) => `SELECT ?a ?d WHERE { VALUES ?a { ${values(batch)} } ?a wdt:P180 ?d . }`, (row) => rows.push([id(row.a.value), id(row.d.value)]));
        return rows;
    });
    // Lidé, které dílo zobrazuje: když mezi nimi je někdo mimo data (Smrt Sokratova: Sókratés), hlavní postavou může být právě on.
    // Zobrazení z dat (Platón) pak jdou do depictsAlso a hra se ptá „Kdo z nich je na díle…?“, ne na hlavní postavu.
    const depictedHumans = await cached('retezovka-zobrazuje-lide', async () => {
        const rows = [];
        await inBatches(artworks, 150, (batch) => `SELECT ?a ?d WHERE { VALUES ?a { ${values(batch)} } ?a wdt:P180 ?d . ?d wdt:P31 wd:Q5 . }`, (row) => rows.push([id(row.a.value), id(row.d.value)]));
        return rows;
    });
    const unknownHuman = new Set(depictedHumans.filter(([, d]) => !personSet.has(d) && !myths.has(d)).map(([a]) => a));
    const depicted = new Map();
    for (const [a, d] of depictRows) if (myths.has(d) || personSet.has(d)) depicted.set(a, [...(depicted.get(a) || []), d]);
    for (const [a, list] of depicted) if (list.length <= 3) list.forEach(d => add(unknownHuman.has(a) ? 'depictsAlso' : 'depicts', a, d));
    for (const list of Object.values(edges)) list.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
    return edges;
};

// --- Pestrost řetězu (variety): jen mezi známými položkami témat a jen vazby, u kterých jsou data úplná (hra z nich vybírá nesprávné možnosti) ---
const qids = (list) => list.map(item => item.q);
const philosophers = qids(known('literatura', ['filozofove']));
const actorsAndDirectors = new Set(qids(known('film', ['herci', 'reziseri'])));
const films = new Set(qids(known('film', ['filmy', 'animovane'])));
const books = qids(known('literatura', ['dila', 'hry']));
const bookSet = new Set(books);
const musicWorks = new Set(qids(known('hudba', ['opery', 'dila'])));
const battles = qids(known('historie', ['bitva']));
const battleSet = new Set(battles);
const NOBEL = { Q38104: 'fyzika', Q44585: 'chemie', Q37922: 'literatura', Q80061: 'medicina' };
const OSCAR = { Q103916: 'herec', Q103618: 'herecka', Q106291: 'vedlejsi-herec', Q106301: 'vedlejsi-herecka', Q103360: 'rezie' };
const sortRows = (list) => list.sort((a, b) => [].concat(a).join('|').localeCompare([].concat(b).join('|')));
const buildVariety = async () => {
    const philosopherSet = new Set(philosophers);
    const everyone = new Set([...personSet, ...philosopherSet]);
    const variety = { born: [], died: [], teacher: [], oscar: [], setting: [], basedOn: [], nobel: [], battleCountry: [], participant: [] };
    const seen = new Set();
    const put = (rel, row) => { const key = `${rel}|${row.join('|')}`; if (!seen.has(key)) { seen.add(key); variety[rel].push(row); } };
    console.log(`Pestrost: filozofové ${philosophers.length}, filmy ${films.size}, knihy ${books.length}, bitvy ${battles.length}`);
    // 1. Filozofové: rodiště, místo úmrtí, učitelé a žáci (i s osobností jiného tématu: Aristotelés → Alexandr Veliký)
    const philosopherRows = await cached('pestrost-filozofove', async () => {
        const rows = [];
        await inBatches(philosophers, 120, (batch) => `SELECT ?p ?prop ?o WHERE { VALUES ?p { ${values(batch)} } VALUES ?prop { wdt:P19 wdt:P20 wdt:P1066 wdt:P802 } ?p ?prop ?o . FILTER(isIRI(?o)) }`,
            (row) => rows.push([id(row.p.value), id(row.prop.value), id(row.o.value)]));
        await inBatches(philosophers, 120, (batch) => `SELECT ?x ?prop ?p WHERE { VALUES ?p { ${values(batch)} } VALUES ?prop { wdt:P1066 wdt:P802 } ?x ?prop ?p . }`,
            (row) => rows.push([id(row.x.value), id(row.prop.value), id(row.p.value)]));
        return rows;
    });
    for (const [p, prop, o] of philosopherRows) {
        if (prop === 'P19' && philosopherSet.has(p) && cities.has(o)) put('born', [p, o]);
        else if (prop === 'P20' && philosopherSet.has(p) && cities.has(o)) put('died', [p, o]);
        else if (!everyone.has(p) || !everyone.has(o) || p === o || (!philosopherSet.has(p) && !philosopherSet.has(o))) continue;
        else if (prop === 'P1066') put('teacher', [o, p]);
        else if (prop === 'P802') put('teacher', [p, o]);
    }
    // 2. Oscar za hlavní či vedlejší roli a za režii i s filmem (P1686); kdo má některý z těchto Oscarů bez filmu, vynechá se celý
    const oscarRows = await cached('pestrost-oscary', async () => (await sparql(`SELECT ?p ?award ?film WHERE { VALUES ?award { ${values(Object.keys(OSCAR))} } ?p p:P166 ?st . ?st ps:P166 ?award . OPTIONAL { ?st pq:P1686 ?film } }`))
        .map(row => [id(row.p.value), id(row.award.value), row.film ? id(row.film.value) : '']));
    const incomplete = new Set(oscarRows.filter(([, , film]) => !film).map(([p]) => p));
    for (const [p, award, film] of oscarRows) if (actorsAndDirectors.has(p) && !incomplete.has(p) && films.has(film)) put('oscar', [p, film, OSCAR[award]]);
    variety.oscarUnknown = [...incomplete].filter(p => actorsAndDirectors.has(p)).sort();
    // 3. Místo děje knihy (P840): jen kniha s jediným místem, které je městem nebo státem z dat
    const settingRows = await cached('pestrost-misto-deje', async () => {
        const rows = [];
        await inBatches(books, 150, (batch) => `SELECT ?b ?l WHERE { VALUES ?b { ${values(batch)} } ?b wdt:P840 ?l . }`, (row) => rows.push([id(row.b.value), id(row.l.value)]));
        return rows;
    });
    const settingsOf = new Map();
    for (const [b, l] of settingRows) settingsOf.set(b, [...new Set([...(settingsOf.get(b) || []), l])]);
    for (const [b, list] of settingsOf) if (list.length === 1 && (cities.has(list[0]) || countries.has(list[0]))) put('setting', [b, list[0]]);
    // 4. Film, opera či jiné hudební dílo podle knihy (P144)
    const basedRows = await cached('pestrost-podle-knihy', async () => {
        const rows = [];
        await inBatches(books, 150, (batch) => `SELECT ?w ?b WHERE { VALUES ?b { ${values(batch)} } ?w wdt:P144 ?b . }`, (row) => rows.push([id(row.w.value), id(row.b.value)]));
        return rows;
    });
    for (const [w, b] of basedRows) if ((films.has(w) || musicWorks.has(w)) && bookSet.has(b)) put('basedOn', [w, b]);
    // 5. Nobelovy ceny (fyzika, chemie, literatura, lékařství) s rokem udělení (P585)
    const nobelRows = await cached('pestrost-nobel', async () => (await sparql(`SELECT ?p ?prize ?date WHERE { VALUES ?prize { ${values(Object.keys(NOBEL))} } ?p p:P166 ?st . ?st ps:P166 ?prize . OPTIONAL { ?st pq:P585 ?date } }`))
        .map(row => [id(row.p.value), id(row.prize.value), row.date ? Number(row.date.value.slice(0, 4)) : 0]));
    for (const [p, prize, year] of nobelRows) if (everyone.has(p)) put('nobel', [p, NOBEL[prize], year]);
    // 6. Bitvy a války: stát (P17, jen jediný a z tabulky států) a kdo se jich účastnil (osobnost: P1344, P607; bitva: P710)
    const battleRows = await cached('pestrost-bitvy', async () => {
        const rows = [];
        await inBatches(battles, 110, (batch) => `SELECT ?b ?c WHERE { VALUES ?b { ${values(batch)} } ?b wdt:P17 ?c . }`, (row) => rows.push(['P17', id(row.b.value), id(row.c.value)]));
        await inBatches(battles, 110, (batch) => `SELECT ?b ?p WHERE { VALUES ?b { ${values(batch)} } { ?p wdt:P1344 ?b } UNION { ?p wdt:P607 ?b } UNION { ?b wdt:P710 ?p } ?p wdt:P31 wd:Q5 . }`,
            (row) => rows.push(['who', id(row.b.value), id(row.p.value)]));
        return rows;
    });
    const countriesOf = new Map();
    for (const [kind, b, x] of battleRows) if (kind === 'P17') countriesOf.set(b, [...new Set([...(countriesOf.get(b) || []), x])]);
    for (const [b, list] of countriesOf) if (list.length === 1 && countries.has(list[0])) put('battleCountry', [b, list[0]]);
    for (const [kind, b, p] of battleRows) if (kind === 'who' && battleSet.has(b) && everyone.has(p)) put('participant', [p, b]);
    Object.values(variety).forEach(sortRows);
    return variety;
};

// --- Doplnění úzkých míst (more): jen údaje, které hra ověří proti datům témat (město musí být v Zeměpisu a ve stejném státě jako stavba) ---
const LANDMARK_CATEGORIES = { architektura: ['stavby', 'hrady', 'mosty', 'mrakodrapy'], zemepis: ['stavba'] };
const buildMore = async () => {
    const landmarkItems = Object.entries(LANDMARK_CATEGORIES).flatMap(([topic, categories]) => read(topic).filter(item => item && categories.includes(item.c) && /^Q\d+$/.test(item.q)));
    const landmarkQs = [...new Set(landmarkItems.map(item => item.q))].sort();
    const unknownQs = [...new Set(landmarkItems.filter(item => item.k !== 1).map(item => item.q))].sort();
    const athleteQs = read('sport').filter(item => item && item.c === 'sportovci' && item.k !== 1 && /^Q\d+$/.test(item.q) && ((item.f || {}).goldAt || []).length).map(item => item.q).sort();
    console.log(`Doplnění: stavby ${landmarkQs.length} (méně známé ${unknownQs.length}), olympijští vítězové ${athleteQs.length}`);
    // 1. Město stavby: P131 (správní celek) a o patro výš (čtvrť → město); jen jediné město z dat
    const placeRows = await cached('doplneni-stavby-mesto', async () => {
        const rows = [];
        await inBatches(landmarkQs, 150, (batch) => `SELECT ?x ?a ?b WHERE { VALUES ?x { ${values(batch)} } ?x wdt:P131 ?a . OPTIONAL { ?a wdt:P131 ?b } }`,
            (row) => rows.push([id(row.x.value), id(row.a.value), row.b ? id(row.b.value) : '']));
        return rows;
    });
    const direct = new Map();
    const above = new Map();
    for (const [x, a, b] of placeRows) {
        if (!direct.has(x)) { direct.set(x, new Set()); above.set(x, new Set()); }
        if (cities.has(a)) direct.get(x).add(a);
        else if (b && cities.has(b)) above.get(x).add(b);
    }
    const landmarkCity = [];
    for (const [x, set] of direct) {
        const list = set.size ? [...set] : [...above.get(x)];
        if (list.length === 1) landmarkCity.push([x, list[0]]);
    }
    // 2. Článek na české Wikipedii (méně známé stavby a sportovci, které hra smí doplnit)
    const csRows = await cached('doplneni-cs-clanek', async () => {
        const rows = [];
        await inBatches([...unknownQs, ...athleteQs], 150, (batch) => `SELECT ?x WHERE { VALUES ?x { ${values(batch)} } ?article schema:about ?x ; schema:isPartOf <https://cs.wikipedia.org/> . }`,
            (row) => rows.push(id(row.x.value)));
        return rows;
    });
    const cs = new Set(csRows);
    // 3. Počet článků na Wikipediích (známost méně známých položek: doplní se nejdřív ty s nejvíc články)
    const linkRows = await cached('doplneni-clanky', async () => {
        const rows = [];
        await inBatches([...unknownQs, ...athleteQs], 150, (batch) => `SELECT ?x ?n WHERE { VALUES ?x { ${values(batch)} } ?x wikibase:sitelinks ?n . }`,
            (row) => rows.push([id(row.x.value), Number(row.n.value)]));
        return rows;
    });
    const links = new Map(linkRows);
    const more = { landmarkCity, landmarks: unknownQs.filter(q => cs.has(q)).map(q => [q, links.get(q) || 0]), athletes: athleteQs.filter(q => cs.has(q)).map(q => [q, links.get(q) || 0]) };
    Object.values(more).forEach(sortRows);
    return more;
};

const edges = ALL || !previous ? await buildEdges() : previous.edges;
const variety = VARIETY || !previous || !previous.variety ? await buildVariety() : previous.variety;
const more = await buildMore();
const today = new Date().toISOString().slice(0, 10);
const out = { generated: ALL || !previous ? today : previous.generated, varietyGenerated: VARIETY || !previous ? today : previous.varietyGenerated, moreGenerated: today,
    source: 'Wikidata (CC0)', edges, variety, more };
writeFileSync(FILE, `${JSON.stringify(out)}\n`);
console.log(Object.entries(edges).map(([rel, list]) => `${rel} ${list.length}`).join(', '));
console.log(`pestrost: ${Object.entries(variety).map(([rel, list]) => `${rel} ${list.length}`).join(', ')}`);
console.log(`doplnění: ${Object.entries(more).map(([rel, list]) => `${rel} ${list.length}`).join(', ')}`);
console.log('Přepočítej kalendář řetězů: node scripts/build-retezovka-kalendar.mjs');
