// Testy tématu Architektura na skutečných datech (data/architektura.json)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const topic = require('../topics/architektura.js');

const ROOT = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'architektura.json'), 'utf8'));
const countries = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'countries.json'), 'utf8')).countries;
const ctx = { topic, items: data.items, collections: data.collections, countries };
const find = (name) => data.items.find(item => item.n === name);
// Stavby jsou ve čtyřech kategoriích: stavby, hrady a zámky, mosty a tunely, mrakodrapy a rekordní stavby
const BUILDINGS = ['stavby', 'hrady', 'mosty', 'mrakodrapy'];
const isBuilding = (item) => BUILDINGS.includes(item.c);
const styleKeyOf = (label) => (data.items.find(item => item.c === 'slohy' && item.n === label) || { f: {} }).f.key;
// Generátor, který napoprvé vrátí zadané číslo (volba druhu otázky) a dál náhodná čísla se semínkem
const firstThen = (first, seed) => {
    const rng = core.createSeededRandom(seed);
    let used = false;
    return () => used ? rng() : (used = true, first);
};
const SPORNE = [['Gotika', 'Novogotika'], ['Gotika', 'Barokní gotika'], ['Baroko', 'Rokoko'], ['Baroko', 'Novobaroko'], ['Renesance', 'Novorenesance'],
    ['Románský sloh', 'Novorománský sloh'], ['Klasicismus', 'Empír'], ['Řecká antika', 'Římská antika'], ['Historismus', 'Novogotika']];

test('architektura: slavné a české stavby, slohy a architekti v datech', () => {
    for (const [name, style] of [['Katedrála svatého Víta v Praze', 'Gotika'], ['Karlův most', 'Gotika'], ['Vila Tugendhat', 'Funkcionalismus'],
        ['Tančící dům', 'Dekonstruktivismus'], ['Dům U Černé Matky Boží', 'Kubismus'], ['Sagrada Família', 'Secese'], ['Koloseum', 'Římská antika']]) {
        const item = find(name);
        assert.ok(item && item.k === 1 && isBuilding(item), `chybí známá stavba ${name}`);
        assert.equal(item.f.st, styleKeyOf(style), `${name}: sloh`);
    }
    assert.equal(find('Karlův most').cz, 1);
    for (const name of ['Gotika', 'Baroko', 'Renesance', 'Románský sloh', 'Secese', 'Kubismus', 'Funkcionalismus']) assert.ok(find(name) && find(name).k === 1, name);
    for (const name of ['Antoni Gaudí', 'Le Corbusier', 'Petr Parléř', 'Jan Blažej Santini-Aichel', 'Josef Gočár', 'Jan Kotěra']) {
        assert.ok(find(name) && find(name).c === 'architekti' && find(name).k === 1, `chybí architekt ${name}`);
    }
    assert.ok(find('Josef Gočár').cz === 1 && find('Antoni Gaudí').cz === undefined);
    assert.ok(!data.items.some(item => ['Raoul Wallenberg', 'George Washington', 'Leonardo da Vinci', 'Socha Svobody', 'Svatopetrské náměstí'].includes(item.n)),
        'jen skuteční architekti a stavby');
    // Jedna položka na název (stejně pojmenované stavby s upřesněním), roky bez rozporů a budoucnosti
    assert.equal(new Set(data.items.map(item => item.n.toLowerCase())).size, data.items.length);
    assert.ok(find('Pantheon (Řím)') || find('Pantheon'), 'Pantheon');
    assert.ok(!find('Kostel Všech svatých'), 'obecný název kostela jen s upřesněním');
    const year = new Date().getFullYear();
    for (const item of data.items) {
        const f = item.f || {};
        if (f.y !== undefined) assert.ok(f.y <= year, `${item.n}: rok`);
        if (f.died !== undefined) assert.ok(f.born < f.died && f.died <= year, `${item.n}: život`);
    }
    // Rok stavby sedí k období slohu
    for (const item of data.items.filter(other => isBuilding(other) && other.f.st && other.f.y !== undefined)) {
        const style = data.items.find(other => other.c === 'slohy' && other.f.key === item.f.st);
        assert.ok(item.f.y >= style.f.from - 150 && item.f.y <= style.f.to + 60, `${item.n}: ${item.f.y} × ${style.n}`);
    }
    const inCollection = (id) => core.filterItems(data.items, { collection: id }).map(item => item.n);
    assert.ok(inCollection('cesko').includes('Karlův most') && !inCollection('cesko').includes('Koloseum'));
    assert.ok(inCollection('praha').includes('Tančící dům') && !inCollection('praha').includes('Vila Tugendhat'));
    assert.ok(inCollection('gotika').includes('Gotika') && inCollection('gotika').includes('Petr Parléř'));
    assert.ok(inCollection('moderna').includes('Dům U Černé Matky Boží'));
    assert.ok(inCollection('cesti-architekti').includes('Josef Gočár'));
});

test('architektura: otázka na sloh – fotka, jedna správná možnost, žádné sporné dvojice, sloh zakrytý', () => {
    const cathedral = find('Katedrála svatého Víta v Praze');
    const question = topic.specialQuestion(cathedral, ctx, firstThen(0.5, 'vit'));
    assert.equal(question.type, 'style');
    assert.equal(question.title, 'Jaký je to sloh?');
    assert.ok(question.showName);
    assert.equal(question.answerLabel, 'Gotika');
    assert.equal(question.choices.filter(choice => choice.correct).length, 1);
    assert.ok(!question.choices.some(choice => ['Novogotika', 'Barokní gotika'].includes(choice.label)), question.choices.map(c => c.label).join(', '));
    assert.ok(core.checkAnswer('gotický', question) && core.checkAnswer('gotika', question) && !core.checkAnswer('baroko', question));
    assert.deepEqual(topic.questionImage(cathedral, ctx, 'style'), { file: cathedral.im, hash: cathedral.ih, label: 'Stavba', icon: 'church' });
    const text = topic.censor('style', 'Gotická katedrála s novogotickým západním průčelím, dostavěná v duchu gotiky.', cathedral, ctx);
    assert.doesNotMatch(text, /goti/i);
    // Nápovědy: sloh mezi nimi není, rok jako poslední (časová osa)
    const plan = topic.hints(cathedral, ctx, 'style');
    assert.ok(!plan.some(step => (step.facts || []).some(fact => fact.label === 'Sloh')));
    assert.equal(plan[plan.length - 2].spec.type, 'timeline');
    assert.ok(plan[plan.length - 1].facts[0].value.split(', ').every(name => find(name).cz === 1), 'k české stavbě české ukázky slohu');
    assert.ok(!topic.facts(cathedral, ctx, 'style').some(fact => fact.label === 'Sloh'));
    // Ve všech stavbách: možnosti bez sporných dvojic a název stavby sloh neprozradí
    let asked = 0;
    for (const item of data.items.filter(other => isBuilding(other))) {
        const special = topic.specialQuestion(item, ctx, firstThen(0.5, item.q));
        if (!special) continue;
        asked++;
        const labels = special.choices.map(choice => choice.label);
        assert.equal(new Set(labels).size, 4, `${item.n}: ${labels}`);
        for (const [a, b] of SPORNE) assert.ok(!(labels.includes(a) && labels.includes(b)), `${item.n}: ${labels.join(', ')}`);
        assert.doesNotMatch(item.n, /gotick|barokn|renesanční|secesní/i);
    }
    assert.ok(asked > 500);
    // Novogotická stavba v názvu (Novogotický kostel…) se na sloh neptá
    const named = data.items.find(item => isBuilding(item) && /gotick|barokn/i.test(item.n));
    if (named) assert.notEqual((topic.specialQuestion(named, ctx, firstThen(0.5, 'x')) || {}).type, 'style');
});

test('architektura: otázka „Kdo ji navrhl?“ jen u jediného autora, se jménem zakrytým', () => {
    const paul = find('Katedrála svatého Pavla');
    const question = topic.specialQuestion(paul, ctx, firstThen(0.1, 'pavel'));
    assert.equal(question.type, 'architect');
    assert.equal(question.answerLabel, 'Christopher Wren');
    assert.ok(core.checkAnswer('Wren', question) && core.checkAnswer('Christopher Wren', question));
    assert.ok(!core.checkAnswer('Bernini', question));
    assert.doesNotMatch(topic.censor('architect', 'Katedrálu navrhl Christopher Wren, Wrenovo dílo je…', paul, ctx), /Wren/);
    assert.deepEqual(topic.findAnswer('architect', 'Gian Lorenzo Bernini', paul, ctx), { topic: 'architektura', id: find('Gian Lorenzo Bernini').q });
    // Katedrála sv. Víta má víc autorů – na autora se neptá
    assert.notEqual((topic.specialQuestion(find('Katedrála svatého Víta v Praze'), ctx, firstThen(0.1, 'vit')) || {}).type, 'architect');
    // Nápověda „další stavba“ jméno architekta neobsahuje
    const plan = topic.hints(paul, ctx, 'architect');
    assert.ok(plan.every(step => (step.facts || []).every(fact => !/Wren/.test(fact.value))));
    assert.equal(topic.specialQuestion(paul, ctx, firstThen(0.95, 'pavel')), null, 'někdy i otázka na název');
});

test('architektura: sloh jako otázka, architekti, psané odpovědi', () => {
    const gothic = find('Gotika');
    for (const seed of ['a', 'b', 'c', 'd']) {
        const choices = core.buildItemChoices(gothic, data.items, core.createSeededRandom(seed), other => topic.similarity(gothic, other, ctx));
        assert.ok(!choices.some(choice => ['Novogotika', 'Barokní gotika'].includes(choice.label)), choices.map(c => c.label).join(', '));
    }
    assert.ok(core.isAnswerMatch('gotický sloh', core.nameAnswers(gothic, topic.nameAliases(gothic, ctx))));
    assert.doesNotMatch(topic.censor('name', 'Gotická architektura navazuje na románskou, novogotika ji napodobuje.', gothic, ctx), /goti/i);
    assert.match(topic.censor('name', 'Gotická architektura navazuje na románskou.', gothic, ctx), /románskou/);
    assert.equal(topic.questionImage(gothic, ctx, 'name').label, 'Ukázka');
    assert.ok(topic.facts(gothic, ctx, 'result').some(fact => fact.label === 'Období'));
    assert.equal(topic.visual(gothic, ctx, 'name').type, 'timeline');
    // Architekt: příjmení jako odpověď jen jednoznačné (Dientzenhoferů je víc)
    assert.ok(topic.nameAliases(find('Antoni Gaudí'), ctx).includes('Gaudí'));
    assert.ok(!topic.nameAliases(find('Kryštof Dientzenhofer'), ctx).includes('Dientzenhofer'));
    assert.ok(topic.nameAliases(find('Jan Blažej Santini-Aichel'), ctx).includes('Santini'));
    assert.equal(topic.questionImage(find('Antoni Gaudí'), ctx, 'name'), null, 'portrét je nápověda, ne obrázek otázky');
    assert.match(topic.subtitle(find('Josef Gočár'), ctx), /^1880–1945/);
    // K české stavbě i české události na časové ose
    const anchors = core.buildTimeline(topic.visual(find('Karlův most'), ctx, 'result'), 360).anchors.map(anchor => anchor.label).join(' ');
    assert.ok(anchors.length > 0);
});

test('architektura: stavby bez slohu (mosty, věže, muzea) a architektonické prvky', () => {
    const known = data.items.filter(item => item.k === 1).length;
    assert.ok(data.items.length >= 1500 && known >= 400, `${data.items.length} položek, ${known} známých`);
    for (const name of ['Eiffelova věž', 'Golden Gate Bridge', 'Louvre', 'Angkor Vat']) {
        const item = find(name);
        assert.ok(item && isBuilding(item) && item.k === 1 && !item.f.st && item.im, `chybí známá stavba bez slohu ${name}`);
    }
    // Stavba bez slohu: na sloh se neptáme, sloh mezi fakty ani na časové ose není
    const tower = find('Eiffelova věž');
    for (const seed of ['a', 'b', 'c', 'd', 'e']) assert.notEqual((topic.specialQuestion(tower, ctx, firstThen(0.5, seed)) || {}).type, 'style');
    assert.ok(!topic.facts(tower, ctx, 'name').some(fact => fact.label === 'Sloh'));
    assert.equal(topic.visual(tower, ctx, 'name').type, 'map');
    assert.ok(topic.visual(tower, ctx, 'result').points.length > 0);
    const collection = (id) => core.filterItems(data.items, { collection: id }).map(item => item.n);
    assert.ok(collection('mosty').includes('Golden Gate Bridge') && collection('veze').includes('Eiffelova věž'), 'okruhy mostů a věží');
    assert.ok(collection('muzea-divadla').includes('Louvre'));
    // Prvky: fotka je v otázce, název se v popisu zakryje
    const prvky = data.items.filter(item => item.c === 'prvky');
    assert.ok(prvky.length >= 60 && prvky.every(item => item.im && item.ih), 'prvky s fotkou');
    const dome = find('Kupole');
    assert.equal(dome.k, 1);
    assert.equal(topic.questionImage(dome, ctx, 'name').label, 'Prvek');
    assert.equal(collection('prvky').length, prvky.length);
    assert.doesNotMatch(core.hideAnswer('Kupole je architektonický prvek ve tvaru polokoule, kupolovitá střecha.', { type: 'name', title: '', choices: [] }, dome, ctx), /kupol/i);
    // Stadiony a nádraží bez slohu sem nepatří
    assert.ok(!data.items.some(item => isBuilding(item) && ['stadion', 'nádraží'].includes(item.ty) && !item.f.st));
});

test('architektura: upřesnění v závorce (město, stát) neprozradí popis ani nápověda', () => {
    const items = data.items.filter(item => isBuilding(item) && /\(([^()]+)\)$/.test(item.n));
    assert.ok(items.length > 20);
    for (const item of items) {
        const qualifier = /\(([^()]+)\)$/.exec(item.n)[1];
        const censored = topic.censor('name', `Stavba v ${qualifier} a okolí, ${qualifier.toLowerCase()}.`, item, ctx);
        assert.ok(censored.includes('[***]'), `${item.n}: ${censored}`);
        for (const fact of topic.facts(item, ctx, 'name').filter(fact => ['Země', 'Město', 'Místo'].includes(fact.label))) {
            assert.ok(!core.factRevealsAnswer(fact, [item.n, qualifier]), `${item.n}: ${fact.label} ${fact.value}`);
        }
    }
    const notre = find('Katedrála Notre-Dame (Paříž)');
    if (notre) assert.doesNotMatch(topic.censor('name', 'Gotická katedrála v Paříži na ostrově Cité, nejznámější pařížský chrám.', notre, ctx), /Paříž|Paříži|pařížsk/i);
    // Štítek „Město“ by prozradil slovo města v názvu
    const spor = data.items.find(item => isBuilding(item) && /Městská/.test(item.n) && item.f.city);
    if (spor) assert.ok(!topic.facts(spor, ctx, 'name').some(fact => fact.label === 'Město'));
});

test('architektura: obrázek, který neukazuje stavbu (sad, model, rytina, jiná stavba v areálu), se nepoužije', () => {
    const poljana = find('Jasná Poljana');
    assert.ok(poljana && topic.offSubjectPhoto(poljana), 'sad s poníkem u Jasné Poljany');
    assert.equal(topic.questionTitle(poljana), 'Co je to za místo?');
    assert.ok(topic.offSubjectPhoto({ c: 'stavby', q: 'Q1', n: 'Chrám', t: 'Chrám', im: 'Temple model - 2013.jpg' }));
    assert.ok(topic.offSubjectPhoto({ c: 'stavby', q: 'Q1', n: 'Dům', t: 'Dům', im: 'House, 1825 engraving.png' }));
    // Slovo z vlastního názvu stavby obrázek nevyřadí, ostatní kategorie a běžné fotky zůstanou
    assert.ok(!topic.offSubjectPhoto({ c: 'stavby', q: 'Q1', n: 'Horse Guards', t: 'Horse Guards', im: 'Horse Guards Parade.jpg' }));
    assert.ok(!topic.offSubjectPhoto({ c: 'architekti', q: 'Q1', n: 'I. M. Pei', t: 'I. M. Pei', im: 'Pei looking at model.jpg' }));
    const sound = data.items.filter(item => isBuilding(item) && item.im && item.k === 1 && !topic.offSubjectPhoto(item));
    assert.ok(sound.length > 400, `${sound.length} známých staveb s obrázkem`);
    assert.ok(data.items.filter(item => topic.offSubjectPhoto(item)).length < 40);
    assert.equal(topic.questionTitle(find('Karlův most')), 'Který most to je?', 'most mezi mosty a tunely');
    assert.equal(topic.questionTitle(find('Katedrála svatého Víta v Praze')), null);
});

// Víkendový kvíz (weekend-quiz.js kindsFor, hlášení hráče 19. 12. 2026): u staveb kromě názvu sloh, architekt a „Ve kterém státě stojí?“
test('architektura: druhy otázek pro Víkendový kvíz a otázka „Ve kterém státě stojí?“', () => {
    core.setCountries(countries);
    const castle = find('Neuschwanstein');
    assert.deepEqual(topic.weekendKinds(castle, ctx), ['location', 'century']);
    assert.deepEqual(topic.weekendKinds(find('Versailles'), ctx), ['style', 'location', 'century']);
    assert.ok(!topic.weekendKinds(find('Karlštejn'), ctx).includes('location'), 'česká stavba ne (kde leží, ukáže mapa)');
    assert.ok(!topic.weekendKinds(find('Britské muzeum'), ctx).includes('location'), 'stát v názvu stavby ne');
    assert.deepEqual(topic.weekendKinds(find('Gotika'), ctx), [], 'sloh ani architekt nemají druhy');
    assert.equal(topic.kindQuestion('style', castle, ctx, core.createSeededRandom('x')), null, 'druh, který u položky nejde, nic nevrátí');
    const question = topic.kindQuestion('location', castle, ctx, core.createSeededRandom('vikend'));
    assert.equal(question.type, 'location');
    assert.equal(question.title, 'Ve kterém státě stojí?');
    assert.equal(question.showName, true);
    assert.equal(question.answerLabel, 'Německo');
    assert.equal(question.choices.length, 4);
    assert.deepEqual(question.choices.filter(choice => choice.correct).map(choice => choice.label), ['Německo']);
    assert.ok(question.choices.every(choice => choice.topic === 'zemepis'));
    assert.ok(question.accepted.includes('Německo'));
    // Nesprávné možnosti: státy blízko (Evropa), ne z druhého konce světa
    assert.ok(question.choices.every(choice => countries[choice.id].continent === 'EU'), question.choices.map(choice => choice.label).join(', '));
    // Popis bez státu, národnosti, místa ve státě a města stavby
    const text = topic.censor('location', 'Neuschwanstein je zámek v Bavorsku v Německu u obce Schwangau, německý romantismus.', castle, ctx);
    assert.doesNotMatch(text, /Bavorsk|Německ|německ|Schwangau/);
    assert.match(text, /Neuschwanstein je zámek/);
    // Fakta a nápovědy bez země a města (jsou odpovědí), slepá mapa až na konec
    assert.ok(!topic.facts(castle, ctx, 'location').some(fact => ['Země', 'Město', 'Místo'].includes(fact.label)));
    const hints = topic.hints(castle, ctx, 'location');
    assert.ok(hints.flatMap(hint => hint.facts || []).every(fact => !['Země', 'Město', 'Místo'].includes(fact.label)));
    assert.equal(hints[hints.length - 1].spec.type, 'map');
    assert.deepEqual(topic.findAnswer('location', 'Rakousko', castle, ctx), { topic: 'zemepis', id: 'Q40' });
    assert.equal(topic.findAnswer('location', 'Německo', castle, ctx), null, 'správná odpověď není jiná položka');
    // Na stát se jde zeptat u většiny zahraničních staveb
    const foreign = data.items.filter(item => isBuilding(item) && item.k === 1 && item.cz !== 1 && (item.co || []).length === 1);
    const asked = foreign.filter(item => topic.weekendKinds(item, ctx).includes('location'));
    assert.ok(asked.length > foreign.length * 0.9, `${asked.length} z ${foreign.length}`);
});

test('architektura: otázka „Ve kterém století to vzniklo?“ pro Víkendový kvíz', () => {
    const castle = find('Karlštejn');
    assert.ok(topic.weekendKinds(castle, ctx).includes('century'));
    // Bez roku vzniku, s kulatým rokem (1300 by většina dala do 14. století) nebo s letopočtem v názvu ne
    assert.ok(!topic.weekendKinds(find('Pražský hrad'), ctx).includes('century'), 'bez roku vzniku');
    assert.ok(data.items.filter(item => isBuilding(item) && topic.weekendKinds(item, ctx).includes('century'))
        .every(item => item.f.y % 100 !== 0 && !/\d{3,4}/.test(item.n)));
    const again = topic.kindQuestion('century', castle, ctx, core.createSeededRandom('vikend'));
    assert.equal(again.type, 'century');
    assert.equal(again.title, 'Ve kterém století to vzniklo?');
    assert.equal(again.match, 'century');
    assert.equal(again.century, 14);
    assert.equal(again.answerLabel, '14. století');
    assert.equal(again.choices.length, 4);
    assert.equal(new Set(again.choices.map(choice => choice.label)).size, 4);
    assert.deepEqual(again.choices.filter(choice => choice.correct).map(choice => choice.label), ['14. století']);
    assert.ok(core.checkAnswer('14', again), 'století jde napsat číslem');
    // Nesprávná století nejvýš to dnešní, u staveb před naším letopočtem bez „nultého“ století
    for (const item of data.items.filter(one => isBuilding(one) && topic.weekendKinds(one, ctx).includes('century'))) {
        const one = topic.kindQuestion('century', item, ctx, core.createSeededRandom(item.q));
        assert.equal(one.choices.length, 4, item.n);
        assert.equal(new Set(one.choices.map(choice => choice.id)).size, 4, item.n);
        assert.ok(one.choices.every(choice => !/^0\./.test(choice.label) && Number(choice.id.replace('stoleti-', '')) <= 21), `${item.n}: ${one.choices.map(choice => choice.label)}`);
    }
    // Popis bez letopočtů, století i slohu stavby; fakta bez roku vzniku, bez časové osy, sloh až v poslední nápovědě
    const text = topic.censor('century', 'Karlštejn je gotický hrad založený roku 1348 Karlem IV., ve 14. století sloužil k uložení korunovačních klenotů.', castle, ctx);
    assert.doesNotMatch(text, /1348|14\.|gotick/);
    assert.match(text, /Karlem IV\./, 'římská čísla panovníků zůstanou');
    assert.ok(!topic.facts(castle, ctx, 'century').some(fact => fact.label === 'Vznik'));
    assert.equal(topic.visual(castle, ctx, 'century'), null);
    const hints = topic.hints(castle, ctx, 'century');
    assert.ok(hints.flatMap(hint => hint.facts || []).every(fact => fact.label !== 'Vznik'));
    assert.deepEqual(hints[hints.length - 1].facts.map(fact => fact.label), ['Sloh']);
});

test('ukázka slohu se střídá mezi ručně vybranými stavbami, u ostatních položek se nemění nic', () => {
    const Core = require('../quiz-core.js');
    const mod = require('../topics/architektura.js');
    const topicOf = mod.topic || mod;
    const list = require('../data/architektura.json').items;
    const context = { topic: topicOf, items: list, byId: new Map(list.map(item => [item.q, item])) };
    for (const [key, names] of Object.entries(topicOf.EXAMPLES)) {
        const style = list.find(item => item.c === 'slohy' && item.f.key === key);
        assert.ok(style, key);
        for (const name of names) assert.equal(list.filter(item => item.n === name && item.im && item.ih).length, 1, name);
        const seen = new Set(Array.from({ length: 200 }, (_, i) => topicOf.exampleVariant(style, context, `k${i}`).f.ex));
        assert.equal(seen.size, names.length + 1, key);
        const other = topicOf.exampleVariant(style, context, 'k1');
        assert.deepEqual(topicOf.exampleVariant(style, context, 'k1'), other);
        assert.equal(topicOf.questionImage(other, context, 'name').file, other.im);
        assert.equal(topicOf.exampleVariant(style, context, 'k1', () => false), style);
    }
    const building = list.find(item => item.c === 'stavby');
    assert.equal(topicOf.exampleVariant(building, context, 'x'), building);
    assert.ok(Core.hashText('a') >= 0);
});
