// Váhy (vahy.js): zadání na skutečných datech témat (Váhy dne na 120 dní dopředu, volná hra pro všechny vlastnosti a obtížnosti)
// se zárukami generátoru (nejlepší kombinace do 1,5 %, z 2 až 5 karet, rozumný počet dobrých kombinací, žádná karta sama blízko cíle,
// návnady, triviální postupy nedají trefu), zvážení nejvýš třikrát s náklonem podle rozdílu, hodnocení vůči nejlepší kombinaci,
// skóre a hodnota pro pořadí dne, XP s denním stropem, uložený stav a české formátování čísel. Obrazovky přijdou s UI v dalším kroku.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const Vahy = require('../vahy.js');
const Zname = require('../vahy-zname.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const cache = {};
const items = (topic) => cache[topic] || (cache[topic] = JSON.parse(read(`data/${topic}.json`)).items);
const countries = JSON.parse(read('data/countries.json')).countries;
const ctx = { countries };
const loadItems = async (topic) => ({ items: items(topic), ctx });
const NBSP = '\u00a0';
const FROM = '2026-12-21';
const dayAfter = (day, count) => {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d) + count * 86400000).toISOString().slice(0, 10);
};
const norm = (text) => core.normalizeAnswer(text);

// Záruky jednoho zadání; vrátí rozbor
const checkRound = (round, label, { maxBest = 0.015 } = {}) => {
    assert.ok(round, `${label}: zadání vzniklo`);
    const level = Vahy.LEVELS[round.level];
    const t = round.target.value;
    const values = round.cards.map(card => card.value);
    assert.equal(round.cards.length, level.cards, `${label}: počet karet`);
    assert.ok(round.question.toLowerCase().includes(round.target.name.toLowerCase()) && round.question.endsWith('?'), `${label}: otázka s cílem`);
    // Všechny karty různé položky a různé názvy, cíl mezi nimi není
    const ids = round.cards.map(card => card.id);
    assert.equal(new Set(ids).size, ids.length, `${label}: různé položky`);
    assert.ok(!ids.includes(round.target.id), `${label}: cíl není mezi kartami`);
    const names = round.cards.map(card => norm(card.name));
    assert.equal(new Set([...names, norm(round.target.name)]).size, names.length + 1, `${label}: různé názvy`);
    assert.ok(values.every(value => Number.isFinite(value) && value > 0), `${label}: kladná čísla`);
    assert.ok(round.cards.every(card => card.label && card.name), `${label}: popisky`);
    // Žádná karta sama do 25 % od cíle
    for (const card of round.cards) assert.ok(Vahy.deviation(card.value, t) > Vahy.SINGLE_DEV, `${label}: ${card.name} je moc blízko cíli`);
    // Nejlepší kombinace spočítaná přesně (všechny podmnožiny) a uložená v kole
    const analysis = Vahy.analyze(values, t);
    assert.deepEqual(round.best.picks, analysis.best.picks, `${label}: uložená nejlepší kombinace`);
    assert.equal(round.good, analysis.good, `${label}: počet dobrých kombinací`);
    assert.ok(analysis.best.dev <= maxBest, `${label}: nejlepší kombinace ${analysis.best.dev}`);
    assert.ok(analysis.best.picks.length >= 2 && analysis.best.picks.length <= 5, `${label}: nejlepší kombinace z ${analysis.best.picks.length} karet`);
    assert.ok(analysis.good >= level.good[0] && analysis.good <= level.good[1], `${label}: dobrých kombinací ${analysis.good}`);
    // Triviální postupy (od největší, dokud se vejde, a další) nedají trefu
    for (const [name, picks] of Object.entries(Vahy.greedyPicks(values, t))) {
        const dev = Vahy.deviation(Vahy.sumOf(values, picks), t);
        assert.ok(!Vahy.isTrefa(dev, analysis.best.dev) && picks.join() !== analysis.best.picks.join(), `${label}: ${name} by dal trefu`);
    }
    // Návnady: mimo nejlepší kombinaci je aspoň jedna velká (sama přetíží) nebo malá karta
    const inBest = new Set(analysis.best.picks);
    assert.ok(values.some((value, index) => !inBest.has(index) && (value > t * 1.25 || value < t * 0.1)), `${label}: návnada`);
    for (let i = 0; i < values.length; i++) {
        for (let j = 0; j < i; j++) assert.ok(Math.max(values[i], values[j]) >= Math.min(values[i], values[j]) * level.minRatio * 0.9999, `${label}: čísla ${values[i]} a ${values[j]} moc blízko`);
    }
    if (!round.eased && level.known) assert.ok(round.cards.every(card => card.known), `${label}: jen známé položky`);
    return analysis;
};

test('vlastnosti: aspoň 14, aspoň polovina mimo zeměpis, sčítatelná čísla s jednotkou a otázkou, dost položek', () => {
    assert.ok(Vahy.PROPS.length >= 14, `${Vahy.PROPS.length} vlastností`);
    const outside = Vahy.PROPS.filter(prop => prop.topic !== 'zemepis');
    assert.ok(outside.length * 2 >= Vahy.PROPS.length, 'aspoň polovina mimo zeměpis');
    assert.ok(new Set(outside.map(prop => prop.topic)).size >= 6, 'mimo zeměpis aspoň šest témat');
    for (const prop of Vahy.PROPS) {
        assert.match(prop.id, /^[a-z0-9-]{1,30}$/, prop.id);
        assert.ok(Vahy.UNITS[prop.unit], `${prop.id}: jednotka`);
        assert.ok(prop.title && /x/i.test(prop.ask('X')) && prop.ask('X').endsWith('?'), `${prop.id}: otázka`);
        assert.ok(!/rok|pořad|tvrdost/i.test(prop.title), `${prop.id}: jen sčítatelné veličiny`);
        const eligible = Vahy.itemsOf(prop, items(prop.topic)).filter(item => Vahy.isEligible(prop, item));
        assert.ok(eligible.length >= 40, `${prop.id}: ${eligible.length} položek`);
        assert.ok(eligible.filter(item => item.k === 1).length >= 15, `${prop.id}: známé položky`);
    }
});

// Spolehlivost dat: u každé vlastnosti pár známých položek se skutečnou hodnotou (rozpětí kvůli zdrojům a zaokrouhlení)
const ANCHORS = {
    'biologie-zvirata-hmotnost': [['Slon africký', 5000, 7000], ['Kůň', 400, 600], ['Kočka domácí', 3.5, 5.5]],
    'biologie-brezost-delka': [['Slon africký', 640, 680], ['Pes', 58, 68], ['Kráva', 275, 290]],
    'jidlo-kalorie': [['Máslo', 700, 750], ['Rohlík', 270, 310], ['Jablko', 45, 60]],
    'zemepis-svet-od-prahy': [['Vídeň', 240, 260], ['Londýn', 1000, 1060], ['Tokio', 8950, 9200]],
    'zemepis-cesko-od-prahy': [['Brno', 180, 190], ['Ostrava', 270, 285], ['Plzeň', 80, 90]],
    'zemepis-stat-obyvatele': [['Německo', 80e6, 86e6], ['Česko', 10.4e6, 11e6], ['Čína', 1.38e9, 1.42e9]],
    'zemepis-stat-rozloha': [['Česko', 78000, 79500], ['Rusko', 17e6, 17.2e6]],
    'zemepis-reka-delka': [['Nil', 6500, 6900], ['Vltava', 420, 440]],
    'zemepis-ostrov-rozloha': [['Nová Guinea', 780000, 790000], ['Borneo', 740000, 750000]],
    'zemepis-jezero-rozloha': [['Bajkal', 31000, 32000], ['Hořejší jezero', 82000, 82500]],
    'zemepis-mesto-obyvatele': [['Brno', 380000, 410000], ['Olomouc', 95000, 105000]],
    'zemepis-hora-vyska': [['Mount Everest', 8840, 8850], ['Sněžka', 1600, 1610]],
    'architektura-mrakodrapy-vyska': [['Burdž Chalífa', 828, 830], ['Eiffelova věž', 300, 331]],
    'architektura-mosty-delka': [['Karlův most', 500, 520], ['Eurotunel', 50000, 51000]],
    'sport-sportoviste-kapacita': [['Camp Nou', 99000, 106000], ['Stadion Wembley', 90000, 90000]],
    'sport-olympiady-sportovci': [['Letní olympijské hry 1896', 170, 250], ['Letní olympijské hry 2020', 11000, 11700]],
    'film-serialy-dily': [['Simpsonovi', 700, 850], ['Přátelé', 236, 236]],
    'biologie-psi-hmotnost': [['Čivava', 1.5, 3], ['Německá doga', 50, 90]],
    'biologie-ptaci-hmotnost': [['Pštros dvouprstý', 90, 160], ['Labuť velká', 9, 13]],
    'biologie-pravek-delka': [['Tyrannosaurus rex', 11, 13], ['Velociraptor', 1.5, 2.1]],
    'biologie-pravek-hmotnost': [['Tyrannosaurus rex', 5000, 10000], ['Velociraptor', 10, 20]],
    'chemie-prvky-hmotnost': [['Vodík', 1, 1.01], ['Zlato', 196.9, 197], ['Uran', 238, 238.1]],
    'technika-lode-delka': [['Titanic', 268, 270], ['Queen Mary 2', 340, 346]],
    'technika-elektrarny-vykon': [['Elektrárna Mělník', 500, 1200], ['Vodní elektrárna Lipno I', 100, 130]],
    // Od 22. 12. 2026 (přání uživatele 20. 12. 2026: víc vlastností)
    'historie-staty-trvani': [['Římská říše', 421, 421], ['Byzantská říše', 1058, 1058], ['Rakousko-Uhersko', 51, 51], ['Sovětský svaz', 69, 69], ['Československo', 74, 74]],
    'vlajky-regiony-rozloha': [['Bavorsko', 70000, 71000], ['Kalifornie', 420000, 425000], ['Anglie', 130000, 130500]],
    'vlajky-regiony-obyvatele': [['Bavorsko', 12.5e6, 13.5e6], ['Kalifornie', 39e6, 40e6], ['Skotsko', 5.3e6, 5.5e6]],
    'chemie-latky-hmotnost': [['Voda', 18, 18.03], ['Oxid uhličitý', 44, 44.02], ['Glukóza', 180.1, 180.2], ['Sacharóza', 342.2, 342.4]],
    'technika-letadla-kusy': [['Concorde', 20, 20], ['Airbus A380', 251, 251], ['Supermarine Spitfire', 20000, 20500], ['Antonov An-225', 1, 1]],
    'zemepis-more-rozloha': [['Středozemní moře', 2.45e6, 2.55e6], ['Baltské moře', 370000, 390000], ['Černé moře', 430000, 440000]],
    'zemepis-np-rozloha': [['Krkonošský národní park', 360, 370], ['Národní park Šumava', 680, 690], ['Yellowstonský národní park', 8900, 9000]],
    'zemepis-ostrov-obyvatele': [['Kréta', 600000, 640000], ['Irsko', 6.9e6, 7.3e6], ['Tchaj-wan', 23e6, 24e6]],
    // Z nových dat 20. 12. 2026: plocha obrazů (Poslední večeře opravená na 460 × 880 cm), stran knih (medián vydání), délka hudby v s
    'umeni-obrazy-plocha': [['Mona Lisa', 0.42, 0.43], ['Poslední večeře', 40.4, 40.6], ['Guernica', 27, 27.2], ['Dívka s perlou', 0.17, 0.18], ['Noční hlídka', 15.8, 16]],
    'literatura-dila-strany': [['Hobit aneb Cesta tam a zase zpátky', 300, 320], ['R.U.R.', 90, 110], ['Vojna a mír', 1200, 1600], ['Pán prstenů', 1100, 1300]],
    'hudba-dila-delka': [['Thriller', 2535, 2545], ['The Dark Side of the Moon', 2570, 2590], ['Billie Jean', 285, 300], ['Stairway to Heaven', 475, 490], ['The Wall', 4860, 4880]]
};
test('spolehlivost dat: známé položky každé vlastnosti mají skutečné hodnoty', () => {
    for (const prop of Vahy.PROPS) {
        const anchors = ANCHORS[prop.id];
        assert.ok(anchors, `${prop.id}: kontrolní položky`);
        const eligible = Vahy.itemsOf(prop, items(prop.topic)).filter(item => Vahy.isEligible(prop, item));
        for (const [name, min, max] of anchors) {
            const item = eligible.find(other => other.n === name);
            assert.ok(item, `${prop.id}: ${name} v datech`);
            const value = Vahy.valueOf(prop, item);
            assert.ok(value >= min && value <= max, `${prop.id}: ${name} = ${value}`);
        }
    }
});

test('názvy na závažích: krátký obecný název s místem, bez upřesnění typu; Stalinovy mrakodrapy od 21. 12. 2026 vynechané', () => {
    // Přání uživatele 20. 12. 2026: samotný „Minaret“ je moc obecný
    const name = (n, t) => Vahy.nameOf({ n, t });
    assert.equal(name('Minaret', 'Minaret (Lednicko-valtický areál)'), 'Minaret (Lednicko-valtický areál)');
    assert.equal(name('Starý most', 'Starý most (Mostar)'), 'Starý most (Mostar)');
    assert.equal(name('Národní stadion', 'Národní stadion (Varšava)'), 'Národní stadion (Varšava)');
    assert.equal(name('Kongo', 'Kongo (řeka)'), 'Kongo', 'typ plyne z tématu');
    assert.equal(name('Příbor', 'Příbor (okres Nový Jičín)'), 'Příbor');
    assert.equal(name('USS Missouri', 'USS Missouri (BB-63)'), 'USS Missouri', 'bez čísel trupu a roků');
    assert.equal(name('Bismarck', 'Bismarck (1939)'), 'Bismarck');
    assert.equal(name('Trump International Hotel and Tower', 'Trump International Hotel and Tower (Chicago)'), 'Trump International Hotel and Tower');
    assert.equal(name('AZ Tower', 'AZ Tower'), 'AZ Tower');
    assert.equal(name('Tokyo Sky Tree', 'Tokyo Skytree'), 'Tokyo Sky Tree');
    const prop = Vahy.PROP_BY_ID.get('architektura-mrakodrapy-vyska');
    const all = items('architektura');
    const stalin = all.find(item => item.n === 'Stalinovy mrakodrapy');
    assert.ok(stalin && Vahy.isEligible(prop, stalin) && Vahy.LEFT_OUT[stalin.q] === '2026-12-21');
    const ids = (day) => {
        const round = Vahy.makeRound({ spec: prop.id, items: all, level: 'easy', seed: 'nazvy', ctx, day });
        return [round.target, ...round.cards];
    };
    for (let i = 0; i < 40; i++) {
        const round = Vahy.makeRound({ spec: prop.id, items: all, level: 'medium', seed: `nazvy-${i}`, ctx, day: '2026-12-21' });
        assert.ok(![round.target, ...round.cards].some(card => card.id === stalin.q), 'od 21. 12. Stalinovy mrakodrapy nejsou');
        assert.ok(![round.target, ...round.cards].some(card => card.name === 'Minaret'), 'Minaret jen s místem');
    }
    assert.ok(ids('2026-12-21').every(card => card.name && card.id));
});

test('nové vlastnosti z 20. 12. 2026: vyřazené chybné položky, rodiny se na váze nepotkají, národní parky zkráceně', () => {
    const eligible = (id) => items(Vahy.PROP_BY_ID.get(id).topic).filter(item => Vahy.isEligible(Vahy.PROP_BY_ID.get(id), item));
    const names = (id) => new Set(eligible(id).map(item => item.n));
    // Mlhavá starověká data a trvání přes 1 500 let, Kaspické moře (jezero), Severovýchodní Grónsko, chybné rozlohy v datech
    const states = names('historie-staty-trvani');
    for (const name of ['Starověký Egypt', 'Ugarit', 'Perská říše', 'Asýrie', 'Babylonie', 'Aksumské království']) assert.ok(!states.has(name), name);
    for (const name of ['Římská říše', 'Starověký Řím', 'Byzantská říše', 'Velkomoravská říše']) assert.ok(states.has(name), name);
    assert.ok(eligible('historie-staty-trvani').every(item => Vahy.valueOf(Vahy.PROP_BY_ID.get('historie-staty-trvani'), item) <= 1500));
    assert.ok(!names('zemepis-more-rozloha').has('Kaspické moře'));
    assert.ok(!names('zemepis-np-rozloha').has('Národní park Severovýchodní Grónsko'));
    assert.ok(!names('zemepis-np-rozloha').has('Ojcowský národní park'));
    assert.ok(!names('vlajky-regiony-rozloha').has('Csongrád-Csanád') && names('vlajky-regiony-obyvatele').has('Csongrád-Csanád'), 'jen chybná rozloha');
    assert.ok(!names('vlajky-regiony-rozloha').has('Ohňová země'));
    assert.ok(eligible('chemie-latky-hmotnost').every(item => item.f.molar <= 1000));
    assert.ok(eligible('zemepis-ostrov-obyvatele').every(item => item.ty === 'ostrov'), 'bez souostroví');
    // Rodiny (Starověký Řím a Římská říše, Baltské moře a Finský záliv, Boeing 737 a 737 MAX): na jedné váze nejvýš jedna položka
    for (const id of ['historie-staty-trvani', 'zemepis-more-rozloha', 'technika-letadla-kusy']) {
        const prop = Vahy.PROP_BY_ID.get(id);
        const byId = new Map(items(prop.topic).map(item => [item.q, item]));
        let together = 0;
        for (let i = 0; i < 60; i++) {
            for (const level of ['medium', 'hard']) {
                const round = Vahy.makeRound({ spec: id, items: items(prop.topic), level, seed: `rodiny|${i}`, ctx });
                const families = [round.target, ...round.cards].map(card => prop.family(byId.get(card.id))).filter(Boolean);
                together += families.length;
                assert.equal(new Set(families).size, families.length, `${id} ${level} ${i}: dvě položky z jedné rodiny`);
            }
        }
        assert.ok(together > 0, `${id}: rodiny se v zadáních vyskytují`);
    }
    const family = Vahy.PROP_BY_ID.get('historie-staty-trvani').family;
    assert.equal(family({ q: 'Q1747689' }), family({ q: 'Q2277' }), 'Starověký Řím a Římská říše');
    assert.equal(family({ q: 'Q33946' }), family({ q: 'Q853348' }), 'Československo a ČSSR');
    // Národní parky: „NP Šumava“, „Krkonošský NP“, v otázce i na závažích
    const parks = Vahy.PROP_BY_ID.get('zemepis-np-rozloha');
    assert.equal(parks.short('Národní park Šumava'), 'NP Šumava');
    assert.equal(parks.short('Krkonošský národní park'), 'Krkonošský NP');
    assert.equal(parks.short('Tatranský národní park (Polsko)'), 'Tatranský NP (Polsko)');
    assert.equal(parks.short('Royal National Park'), 'Royal NP');
    assert.equal(parks.short('Salonga'), 'Salonga');
    const shortState = Vahy.PROP_BY_ID.get('historie-staty-trvani').short;
    assert.equal(shortState('Československá socialistická republika'), 'ČSSR');
    assert.equal(shortState('Ruská sovětská federativní socialistická republika'), 'Ruská SFSR');
    assert.equal(shortState('Římská říše'), 'Římská říše');
    for (let i = 0; i < 20; i++) {
        const round = Vahy.makeRound({ spec: parks.id, items: items('zemepis'), level: 'medium', seed: `parky|${i}`, ctx });
        assert.ok(round.question.endsWith(`jako ${round.target.name}?`), round.question);
        assert.ok(![round.target.name, ...round.cards.map(card => card.name)].some(text => /národní park|National Park/i.test(text)), round.question);
    }
    // Popisky: země u regionů, ostrovů, moří a parků, vzorec u látek, hlavní město u států, rok u letadel
    const sample = (id) => Vahy.makeRound({ spec: id, items: items(Vahy.PROP_BY_ID.get(id).topic), level: 'easy', seed: 'popisky', ctx });
    assert.ok(sample('chemie-latky-hmotnost').cards.every(card => /[A-Z]/.test(card.detail)), 'vzorec');
    assert.ok(sample('technika-letadla-kusy').cards.every(card => /^\d{4}$/.test(card.detail)), 'rok prvního letu');
    assert.ok(sample('vlajky-regiony-obyvatele').cards.every(card => card.detail), 'země');
});

test('vlastnosti z nových dat 20. 12. 2026: obrazy, knihy a hudba bez chybných údajů, cíle hudby od 50 minut, rodiny a zkrácené názvy', () => {
    const prop = (id) => Vahy.PROP_BY_ID.get(id);
    const eligible = (id) => items(prop(id).topic).filter(item => Vahy.isEligible(prop(id), item));
    const names = (id) => new Set(eligible(id).map(item => item.n));
    // Obrazy: bez sérií obrazů (víc verzí) a nad 100 m², Poslední večeře jen malba (460 × 880 cm, Váhy ji počítají přesně)
    const paintings = names('umeni-obrazy-plocha');
    for (const name of ['Výkřik', 'Slunečnice', 'Lekníny', 'Poslední soud', 'Stropní fresky v Sixtinské kapli']) assert.ok(!paintings.has(name), name);
    for (const name of ['Mona Lisa', 'Stvoření Adama', 'Zahrada pozemských rozkoší']) assert.ok(paintings.has(name), name);
    const supper = items('umeni').find(item => item.n === 'Poslední večeře');
    assert.equal(supper.f.m2, 40.5, 'data témat opravená (scripts/oprava-dat.mjs)');
    assert.equal(Vahy.valueOf(prop('umeni-obrazy-plocha'), supper), 40.48);
    assert.ok(eligible('umeni-obrazy-plocha').every(item => item.ty !== 'série obrazů' && Vahy.valueOf(prop('umeni-obrazy-plocha'), item) <= 100));
    // Knihy: bez pohádek, básní a povídek, bez Anny Kareninové (390 stran) a Dona Quijota (509 stran)
    const books = names('literatura-dila-strany');
    assert.ok(!books.has('Anna Kareninová') && !books.has('Důmyslný rytíř Don Quijote de la Mancha'));
    assert.ok(eligible('literatura-dila-strany').every(item => !['pohádka', 'báseň', 'povídka'].includes(item.ty)));
    assert.equal(prop('literatura-dila-strany').short('Hobit aneb Cesta tam a zase zpátky'), 'Hobit');
    assert.equal(prop('literatura-dila-strany').short('Proces'), 'Proces');
    // Hudba: alba a písně, vážná hudba s odhadem délky ne, chybné délky ne, 4′33″ ne (název je délka)
    const music = names('hudba-dila-delka');
    for (const name of ['Reputation', 'Fallen', 'Breakaway', 'Help!', '4\'33"', 'Má vlast', 'Louskáček', 'Čtvero ročních dob']) assert.ok(!music.has(name), name);
    for (const name of ['Thriller', 'Billie Jean', 'Believe']) assert.ok(music.has(name), name);
    // Rodiny (Pán prstenů a jeho svazky, album a jeho písně) se na váze nepotkají, cíl hudby je album od 50 minut
    for (const id of ['literatura-dila-strany', 'hudba-dila-delka']) {
        const byId = new Map(items(prop(id).topic).map(item => [item.q, item]));
        let together = 0;
        for (let i = 0; i < 60; i++) {
            for (const level of ['medium', 'hard']) {
                const round = Vahy.makeRound({ spec: id, items: items(prop(id).topic), level, seed: `rodiny|${i}`, ctx });
                const families = [round.target, ...round.cards].map(card => prop(id).family(byId.get(card.id))).filter(Boolean);
                together += families.length;
                assert.equal(new Set(families).size, families.length, `${id} ${level} ${i}: dvě položky z jedné rodiny`);
                if (id === 'hudba-dila-delka') assert.ok(round.target.value >= 3000, `${id} ${level} ${i}: cíl ${round.target.label}`);
                if (id === 'literatura-dila-strany') assert.ok(![round.target.name, ...round.cards.map(card => card.name)].some(text => / aneb /.test(text)), round.question);
            }
        }
        assert.ok(together > 0, `${id}: rodiny se v zadáních vyskytují`);
    }
    assert.equal(prop('hudba-dila-delka').family({ q: 'Q44320' }), prop('hudba-dila-delka').family({ q: 'Q193319' }), 'Thriller a Billie Jean');
    // Popisky: autor nebo interpret (u anonymních obrazů sbírka), nikdy s hledaným číslem
    const sample = (id) => Vahy.makeRound({ spec: id, items: items(prop(id).topic), level: 'easy', seed: 'popisky', ctx });
    for (const id of ['umeni-obrazy-plocha', 'literatura-dila-strany', 'hudba-dila-delka']) {
        const round = sample(id);
        assert.ok(round.cards.every(card => !/\d/.test(card.detail)), `${id}: popisek bez čísla`);
        assert.ok(round.cards.filter(card => card.detail).length >= round.cards.length - 1, `${id}: popisky`);
    }
});

test('formátování: mezery mezi tisíci, desetinná čárka, jednotky a tvary slov', () => {
    assert.equal(Vahy.num(6650), `6${NBSP}650`);
    assert.equal(Vahy.num(1234567.891, 2), `1${NBSP}234${NBSP}567,89`);
    assert.equal(Vahy.num(2.5, 2), '2,5');
    assert.equal(Vahy.num(999), '999');
    const unit = (name, value) => Vahy.UNITS[name](value);
    assert.equal(unit('people', 83237124), '83,2 mil. obyvatel');
    assert.equal(unit('people', 1404890000), '1,4 mld. obyvatel');
    assert.equal(unit('people', 402739), `402${NBSP}739 obyvatel`);
    assert.equal(unit('people', 3), '3 obyvatelé');
    assert.equal(unit('km', 6650), `6${NBSP}650${NBSP}km`);
    assert.equal(unit('km', 8.3), `8,3${NBSP}km`);
    assert.equal(unit('seats', 81000), `81${NBSP}000 diváků`);
    assert.equal(unit('athletes', 176), '176 sportovců');
    assert.equal(unit('episodes', 814), '814 dílů');
    assert.equal(unit('episodes', 4), '4 díly');
    assert.equal(unit('km2', 357022), `357${NBSP}022${NBSP}km²`);
    assert.equal(unit('km2', 0.44), `0,44${NBSP}km²`);
    assert.equal(unit('m', 8849), `8${NBSP}849${NBSP}m`);
    assert.equal(unit('m', 2.07), `2,1${NBSP}m`);
    assert.equal(unit('mkm', 516), `516${NBSP}m`);
    assert.equal(unit('mkm', 50450), `50,45${NBSP}km`);
    assert.equal(unit('kg', 68), `68${NBSP}kg`);
    assert.equal(unit('kg', 3.69), `3,69${NBSP}kg`);
    assert.equal(unit('kg', 9070), `9,07${NBSP}t`);
    assert.equal(unit('u', 196.967), `196,97${NBSP}u`);
    assert.equal(unit('u', 1.008), `1,008${NBSP}u`);
    assert.equal(unit('mw', 13860), `13${NBSP}860${NBSP}MW`);
    assert.equal(unit('years', 421), '421 let');
    assert.equal(unit('years', 1058), `1${NBSP}058 let`);
    assert.equal(unit('years', 2), '2 roky');
    assert.equal(unit('years', 1), '1 rok');
    assert.equal(unit('pieces', 44000), `44${NBSP}000 kusů`);
    assert.equal(unit('pieces', 3), '3 kusy');
    assert.equal(unit('pieces', 1), '1 kus');
    assert.equal(unit('gmol', 18.02), `18,02${NBSP}g/mol`);
    assert.equal(unit('gmol', 342.3), `342,3${NBSP}g/mol`);
    assert.equal(unit('gmol', 7.95), `7,95${NBSP}g/mol`);
    assert.equal(unit('m2', 0.424), `0,424${NBSP}m²`);
    assert.equal(unit('m2', 0.0882), `0,0882${NBSP}m²`);
    assert.equal(unit('m2', 4.8041), `4,8${NBSP}m²`);
    assert.equal(unit('m2', 67.2938), `67,3${NBSP}m²`);
    assert.equal(unit('pages', 310), 'asi 310 stran');
    assert.equal(unit('pages', 1424), `asi 1${NBSP}424 stran`);
    assert.equal(unit('pages', 3), 'asi 3 strany');
    assert.equal(unit('duration', 2539), `42${NBSP}min 19${NBSP}s`);
    assert.equal(unit('duration', 290), `4${NBSP}min 50${NBSP}s`);
    assert.equal(unit('duration', 180), `3${NBSP}min`);
    assert.equal(unit('duration', 45), `45${NBSP}s`);
    assert.equal(unit('duration', 4869), `1${NBSP}h 21${NBSP}min`);
    assert.equal(unit('duration', 7200), `2${NBSP}h`);
    assert.equal(Vahy.percentText(0.0037), `0,37${NBSP}%`);
    assert.equal(Vahy.percentText(0.125), `12,5${NBSP}%`);
    assert.equal(Vahy.percentText(0), `0${NBSP}%`);
});

// Vlastnosti Vah do 21. 12. 2026 (DAILY_SPECS a první plán okruhů); nové vlastnosti hrají Váhy dne až od 22. 12. 2026
const ORIGINAL = [
    'zemepis-stat-obyvatele', 'zemepis-stat-rozloha', 'zemepis-reka-delka', 'zemepis-ostrov-rozloha', 'zemepis-jezero-rozloha', 'zemepis-mesto-obyvatele',
    'zemepis-hora-vyska', 'architektura-mrakodrapy-vyska', 'architektura-mosty-delka', 'sport-sportoviste-kapacita', 'sport-olympiady-sportovci',
    'film-serialy-dily', 'biologie-psi-hmotnost', 'biologie-ptaci-hmotnost', 'biologie-pravek-delka', 'biologie-pravek-hmotnost', 'chemie-prvky-hmotnost',
    'technika-lode-delka', 'technika-elektrarny-vykon'
];
// Nové vlastnosti z 20. 12. 2026, ve Vahách dne od 22. 12. 2026
const ADDED_2212 = [
    'historie-staty-trvani', 'vlajky-regiony-rozloha', 'vlajky-regiony-obyvatele', 'chemie-latky-hmotnost', 'technika-letadla-kusy',
    'zemepis-more-rozloha', 'zemepis-np-rozloha', 'zemepis-ostrov-obyvatele', 'umeni-obrazy-plocha', 'literatura-dila-strany', 'hudba-dila-delka'
];
const topicOf = (id) => Vahy.PROP_BY_ID.get(id).topic;

test('Váhy dne: pevný seznam po dnech dokola, každá původní vlastnost jednou, sousední dny z různých témat', () => {
    assert.equal(new Set(Vahy.DAILY_SPECS).size, Vahy.DAILY_SPECS.length);
    assert.deepEqual([...Vahy.DAILY_SPECS].sort(), [...ORIGINAL].sort(), 'každá původní vlastnost v seznamu dne');
    Vahy.DAILY_SPECS.forEach((id, index) => {
        const next = Vahy.DAILY_SPECS[(index + 1) % Vahy.DAILY_SPECS.length];
        assert.notEqual(topicOf(id), topicOf(next), `${id} a ${next}`);
    });
    // Seznam se nesmí měnit (změnil by hrané dny): den a pořadí jsou pevné
    assert.equal(Vahy.dailySpecId('2026-12-20'), 'architektura-mrakodrapy-vyska');
    assert.equal(Vahy.dailySpecId('2026-12-01'), 'architektura-mrakodrapy-vyska');
    assert.equal(Vahy.dailySpecId('2026-12-19'), 'biologie-psi-hmotnost');
    assert.equal(Vahy.dailyPlan('2026-12-20'), null, 'před 21. 12. bez plánu okruhů');
    // Záložní pořadí (když by se zadání nesestavilo) je do 21. 12. dál DAILY_SPECS od vlastnosti dne
    for (const day of ['2026-12-01', '2026-12-20', '2026-12-21']) {
        const order = Vahy.dailyOrder(day);
        const start = Vahy.DAILY_SPECS.indexOf(Vahy.dailySpecId(day));
        assert.deepEqual(order, Vahy.DAILY_SPECS.map((id, step) => Vahy.DAILY_SPECS[(start + step) % Vahy.DAILY_SPECS.length]), day);
    }
});

test('Váhy dne 21. 12. 2026: první plán okruhů (sedm okruhů, původní vlastnosti) beze změny, platí jen ten den', () => {
    // Přání uživatele 20. 12. 2026: okruhy co nejvíc obměňovat
    const rotation = Vahy.DAILY_ROTATION;
    assert.equal(rotation.from, '2026-12-21');
    assert.equal(Vahy.DAILY_PLANS[0], rotation);
    assert.deepEqual(rotation.topics.flat().sort(), [...ORIGINAL].sort(), 'každá původní vlastnost v plánu jednou');
    for (const specs of rotation.topics) assert.equal(new Set(specs.map(topicOf)).size, 1, `jeden okruh: ${specs}`);
    assert.equal(new Set(rotation.topics.map(specs => topicOf(specs[0]))).size, rotation.topics.length, 'každý okruh jednou');
    assert.deepEqual(rotation.topics.map(specs => specs[0]), ['zemepis-reka-delka', 'chemie-prvky-hmotnost', 'biologie-psi-hmotnost', 'architektura-mrakodrapy-vyska', 'film-serialy-dily', 'sport-sportoviste-kapacita', 'technika-lode-delka'], 'pořadí okruhů beze změny');
    assert.equal(Vahy.dailyPlan('2026-12-21'), rotation);
    assert.equal(Vahy.dailySpecId('2026-12-21'), 'zemepis-reka-delka');
    assert.notEqual(Vahy.dailyPlan('2026-12-22'), rotation, 'od 22. 12. další plán');
});

test('Váhy dne od 22. 12. 2026: všechny vlastnosti včetně nových, každý den jiný okruh, okruh nejdřív po projití všech', () => {
    // Přání uživatele 20. 12. 2026: víc vlastností a okruhy co nejvíc obměňovat
    const plans = Vahy.DAILY_PLANS;
    const plan = plans[1];
    assert.equal(plan.from, '2026-12-22');
    assert.deepEqual(plan.topics.flat().sort(), [...ORIGINAL, ...ADDED_2212].sort(), 'každá vlastnost v plánu jednou');
    // Pevné pořadí (změnilo by hrané dny)
    assert.equal(Vahy.dailySpecId('2026-12-22'), 'historie-staty-trvani');
    assert.equal(Vahy.dailySpecId('2026-12-23'), 'chemie-latky-hmotnost');
    assert.equal(Vahy.dailySpecId('2026-12-24'), 'umeni-obrazy-plocha');
    assert.equal(Vahy.dailySpecId('2026-12-25'), 'vlajky-regiony-obyvatele', 'poslední den plánu');
    // Okruhy kultury (umění, hudba, literatura, film, architektura) nikdy dva dny po sobě
    const culture = new Set(['umeni', 'hudba', 'literatura', 'film', 'architektura']);
    for (let i = 0; i < plan.topics.length; i++) {
        const [a, b] = [plan.topics[i], plan.topics[(i + 1) % plan.topics.length]].map(specs => topicOf(specs[0]));
        assert.ok(!(culture.has(a) && culture.has(b)), `${a} a ${b} po sobě`);
    }
    for (const one of plans) for (const id of one.topics.flat()) assert.ok(Vahy.PROP_BY_ID.has(id), `${one.from}: ${id}`);
    assert.deepEqual(plans.map(one => one.from), [...plans.map(one => one.from)].sort(), 'plány podle dne');
});

test('Váhy dne od 26. 12. 2026: jen odhadnutelné vlastnosti a ručně vybrané známé věci, cíle se dlouho neopakují', async () => {
    // Přání uživatele 25. 12. 2026: denní otázky byly moc těžké (Ida-Virumaa, Vas, Alba), chce fakt známé věci a aby se to neopakovalo
    const plan = Vahy.dailyPlan('2026-12-26');
    assert.equal(plan, Vahy.DAILY_PLANS[Vahy.DAILY_PLANS.length - 1]);
    assert.equal(plan.from, '2026-12-26');
    assert.equal(plan.level, 'zname');
    assert.deepEqual([Vahy.dailyLevel('2026-12-25').id, Vahy.dailyLevel('2026-12-26').id], ['daily', 'zname']);
    const specs = plan.topics.flat();
    assert.equal(new Set(specs).size, specs.length, 'každá vlastnost jednou');
    for (const id of ['vlajky-regiony-obyvatele', 'vlajky-regiony-rozloha', 'chemie-latky-hmotnost', 'historie-staty-trvani', 'umeni-obrazy-plocha', 'hudba-dila-delka']) assert.ok(!specs.includes(id), `${id} jen ve volné hře`);
    for (const id of specs) {
        const prop = Vahy.PROP_BY_ID.get(id);
        const all = Vahy.itemsOf(prop, items(prop.topic)).filter(item => Vahy.isEligible(prop, item));
        const listed = all.filter(item => Vahy.isListed(prop, item));
        assert.ok(prop.own || Zname.KNOWN[id], `${id}: ruční výběr`);
        assert.ok(listed.length >= 26, `${id}: ${listed.length} známých věcí`);
        if (Zname.KNOWN[id]) assert.equal(listed.length, Zname.KNOWN[id].size, `${id}: všechny vybrané věci jsou v datech`);
        assert.ok(Zname.TARGETS[id].length >= 10, `${id}: cíle`);
        const ids = new Set(listed.map(item => item.q));
        assert.ok(Zname.TARGETS[id].every(q => ids.has(q)), `${id}: cíle jen ze známých věcí`);
    }
    const targets = new Map();
    let previous = 'vlajky';
    for (let i = 0; i < 400; i++) {
        const day = dayAfter(plan.from, i);
        const round = await Vahy.dailyRound(day, loadItems);
        checkRound(round, day);
        assert.equal(round.spec, Vahy.dailySpecId(day), `${day}: vlastnost dne`);
        assert.equal(round.level, 'zname');
        assert.equal(round.eased, false, `${day}: bez povolování`);
        const prop = Vahy.PROP_BY_ID.get(round.spec);
        if (!prop.own) for (const card of [round.target, ...round.cards]) assert.ok(Zname.KNOWN[round.spec].has(card.id), `${day}: ${card.name} není známá věc`);
        assert.notEqual(round.topic, previous, `${day}: jiné téma než včera`);
        previous = round.topic;
        const seen = targets.get(round.spec) || [];
        assert.ok(!seen.slice(-4).includes(round.target.id), `${day}: cíl ${round.target.name} se vrací moc brzy`);
        targets.set(round.spec, [...seen, round.target.id]);
    }
    // Záložní pořadí: vlastnost dne první, pak další dny plánu, každá vlastnost plánu jednou
    for (const day of ['2026-12-22', '2027-01-15']) {
        const order = Vahy.dailyOrder(day);
        assert.equal(order[0], Vahy.dailySpecId(day));
        assert.deepEqual([...order].sort(), Vahy.dailyPlan(day).topics.flat().sort(), `${day}: všechny vlastnosti plánu jednou`);
    }
});

const HRANE = [
    'Mode Gakuen Cocoon Tower 10 432 Park Avenue', 'Oranžská řeka 10 Jamuna', 'Republika Arcach 10 Protektorát Čechy a Morava', 'Riboflavin 10 Fosfan',
    'Klanění tří králů – Sandro Botticelli 10 Jedlíci brambor', 'Ženeva 10 Penang'
];
test('už hrané Váhy dne se novým plánem nezměnily', async () => {
    const targets = [];
    for (const day of ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25']) {
        const round = await Vahy.dailyRound(day, loadItems);
        targets.push(`${round.target.name} ${round.cards.length} ${round.cards[0].name}`);
    }
    assert.deepEqual(targets, HRANE);
});

test('krátká čísla na cedulkách: bez slova z otázky a bez „asi“, vždy do 12 znaků', () => {
    assert.equal(Vahy.shortValue('people', 249513), `249${NBSP}513`);
    assert.equal(Vahy.shortValue('people', 1740405), `1,7${NBSP}mil.`);
    assert.equal(Vahy.shortValue('people', 1404890000), `1,4${NBSP}mld.`);
    assert.equal(Vahy.shortValue('km2', 17098246), `17,1${NBSP}mil.`);
    assert.equal(Vahy.shortValue('km2', 78867), `78${NBSP}867${NBSP}km²`);
    assert.equal(Vahy.shortValue('pages', 1424), `1${NBSP}424`);
    assert.equal(Vahy.shortValue('akg', 6000), `6${NBSP}t`);
    assert.equal(Vahy.shortValue('akg', 0.35), `350${NBSP}g`);
    assert.equal(Vahy.formatValue({ unit: 'adays' }, 63), 'asi 63 dní');
    for (const prop of Vahy.PROPS) {
        for (const item of Vahy.itemsOf(prop, items(prop.topic)).filter(one => Vahy.isEligible(prop, one))) {
            const text = Vahy.shortValue(prop.unit, Vahy.valueOf(prop, item));
            assert.ok(text.length <= 12, `${prop.id}: ${text}`);
        }
    }
});

test('Váhy dne od 21. 12. na 60 dní: platné zadání se zárukami, stejné semínko dá stejné zadání, sousední dny jiné téma', async () => {
    let previous = null;
    let eased = 0;
    let over = 0;
    for (let i = 0; i < 60; i++) {
        const day = dayAfter(FROM, i);
        const round = await Vahy.dailyRound(day, loadItems);
        checkRound(round, day);
        assert.equal(round.mode, 'daily');
        assert.equal(round.day, day);
        assert.equal(round.seed, Vahy.dailySeed(day, round.spec));
        assert.equal(round.spec, Vahy.dailySpecId(day), `${day}: vlastnost dne`);
        if (round.eased) eased++;
        if (round.best.dev > 0.01) over++;
        if (previous) assert.notEqual(round.topic, previous.topic, `${day}: jiné téma než včera`);
        previous = round;
        if (i % 10 === 0) assert.deepEqual(await Vahy.dailyRound(day, loadItems), round, `${day}: stejné zadání`);
    }
    assert.ok(eased <= 6, `povolená zadání: ${eased}`);
    assert.ok(over <= 3, `nejlepší kombinace nad 1 %: ${over}`);
});

test('volná hra: každá vlastnost na všech obtížnostech, stejné semínko = stejné zadání, Lehká má čísla daleko od sebe', () => {
    for (const prop of Vahy.PROPS) {
        for (const level of Vahy.LEVEL_IDS) {
            for (const seed of ['a', 'b', 'c']) {
                const round = Vahy.makeRound({ spec: prop.id, items: items(prop.topic), level, seed: `test|${seed}`, ctx });
                checkRound(round, `${prop.id} ${level} ${seed}`, { maxBest: level === 'easy' ? 0.02 : 0.015 });
                assert.equal(round.mode, 'practice');
                assert.deepEqual(Vahy.makeRound({ spec: prop.id, items: items(prop.topic), level, seed: `test|${seed}`, ctx }), round);
            }
        }
    }
    assert.deepEqual([Vahy.LEVELS.easy.cards, Vahy.LEVELS.medium.cards, Vahy.LEVELS.hard.cards, Vahy.LEVELS.daily.cards], [6, 8, 10, 10]);
    assert.equal(Vahy.LEVELS.zname.cards, 8);
    assert.equal(Vahy.LEVELS.easy.minRatio, 1.3);
    assert.equal(Vahy.makeRound({ spec: 'neni', items: [], level: 'easy' }), null);
    assert.equal(Vahy.pickSpec({ spec: 'film-serialy-dily' }), 'film-serialy-dily');
    // Všechna témata: každé kolo jiné téma než minule a časem všechna; jedno téma: jiná vlastnost, když jich má víc
    const seen = new Set();
    for (let i = 0, avoid = ''; i < 400; i++) {
        const id = Vahy.pickSpec({ avoid });
        const topic = Vahy.PROP_BY_ID.get(id).topic;
        if (avoid) assert.notEqual(topic, Vahy.PROP_BY_ID.get(avoid).topic);
        seen.add(topic);
        avoid = id;
    }
    assert.equal(seen.size, Vahy.TOPIC_IDS.length);
    assert.equal(Vahy.pickSpec({ topic: 'film', avoid: 'film-serialy-dily' }), 'film-serialy-dily');
    for (let i = 0; i < 50; i++) assert.notEqual(Vahy.pickSpec({ topic: 'biologie', avoid: Vahy.propsFor('biologie')[0].id }), Vahy.propsFor('biologie')[0].id);
    // Uložený stav ze starší verze: dohraná vlastnost u Všech témat se zahodí
    assert.equal(Vahy.parse({ last: { topic: 'mix', spec: 'film-serialy-dily', level: 'easy' } }).last.spec, '');
    assert.equal(Vahy.parse({ last: { topic: 'film', spec: 'film-serialy-dily', level: 'easy' } }).last.spec, 'film-serialy-dily');
    assert.equal(Vahy.PROP_BY_ID.get(Vahy.pickSpec({ topic: 'biologie' }, core.createSeededRandom('t'))).topic, 'biologie');
});

test('obtížnost: dobré kombinace i nejlepší odchylka v rozumném rozmezí, Těžká bere méně známé a čísla blíž u sebe', () => {
    const stats = {};
    for (const level of [...Vahy.LEVEL_IDS, 'daily']) {
        const sum = { good: 0, best: 0, unknown: 0, spread: 0, rounds: 0 };
        for (const prop of Vahy.PROPS) {
            for (let i = 0; i < 4; i++) {
                const round = Vahy.makeRound({ spec: prop.id, items: items(prop.topic), level, seed: `stat|${i}`, ctx });
                sum.good += round.good;
                sum.best += round.best.dev;
                sum.unknown += round.cards.filter(card => !card.known).length / round.cards.length;
                // Prostřední logaritmický krok mezi sousedními čísly karet (menší = čísla blíž u sebe)
                const logs = round.cards.map(card => Math.log(card.value)).sort((a, b) => a - b);
                const gaps = logs.slice(1).map((value, index) => value - logs[index]).sort((a, b) => a - b);
                sum.spread += gaps[Math.floor(gaps.length / 2)];
                sum.rounds++;
            }
        }
        stats[level] = Object.fromEntries(['good', 'best', 'unknown', 'spread'].map(key => [key, sum[key] / sum.rounds]));
    }
    // Ani moc lehké (moc kombinací do 5 %), ani náhoda (aspoň dvě)
    assert.ok(stats.easy.good >= 2 && stats.easy.good <= 5, `Lehká: ${stats.easy.good}`);
    assert.ok(stats.medium.good >= 5 && stats.medium.good <= 14, `Střední: ${stats.medium.good}`);
    assert.ok(stats.hard.good >= 8 && stats.hard.good <= 20, `Těžká: ${stats.hard.good}`);
    assert.ok(stats.daily.good >= 8 && stats.daily.good <= 20, `Váhy dne: ${stats.daily.good}`);
    for (const level of Object.keys(stats)) assert.ok(stats[level].best < 0.008, `${level}: průměrná nejlepší odchylka ${stats[level].best}`);
    assert.ok(stats.hard.unknown > 0.4 && stats.daily.unknown < 0.1 && stats.medium.unknown < 0.1, 'Těžká z méně známých');
    assert.ok(stats.hard.spread < stats.daily.spread && stats.hard.spread < stats.medium.spread && stats.medium.spread < stats.easy.spread, `Těžká má čísla blíž u sebe, Lehká dál: ${JSON.stringify(stats)}`);
});

test('zvážení: nejvýš třikrát, i prázdná miska, náklon podle rozdílu se správným znaménkem a omezený, zachvění pod 2 %', () => {
    const round = Vahy.makeRound({ spec: 'zemepis-stat-obyvatele', items: items('zemepis'), level: 'medium', seed: 'vazeni', ctx });
    const t = round.target.value;
    // Prázdná miska: cíl je těžší, plný náklon doleva
    let step = Vahy.weigh(round);
    assert.deepEqual(step.tilt, { angle: -Vahy.MAX_ANGLE, tremble: false, side: 'left' });
    assert.equal(Vahy.weighingsLeft(step.round), 2);
    // Nejlepší kombinace (do 1,5 % od cíle): jen zachvění
    let current = step.round;
    for (const index of round.best.picks) current = Vahy.toggleCard(current, index);
    step = Vahy.weigh(current);
    assert.equal(step.tilt.tremble, true);
    assert.equal(step.tilt.angle, 0);
    assert.deepEqual(step.round.weighings[1].pan, current.pan);
    current = step.round;
    assert.ok(Vahy.sameAsLastWeighing(current));
    // Třetí zvážení jde, čtvrté už ne
    current = Vahy.clearPan(current);
    assert.ok(!Vahy.sameAsLastWeighing(current));
    step = Vahy.weigh(current);
    assert.ok(step);
    assert.equal(Vahy.weighingsLeft(step.round), 0);
    assert.equal(Vahy.canWeigh(step.round), false);
    assert.equal(Vahy.weigh(step.round), null);
    assert.equal(Vahy.WEIGHINGS, 3);
    // Náklon: znaménko podle strany, roste s rozdílem, nejvýš 18°, zachvění pod 2 %, nad tím aspoň 1,5°
    assert.ok(Vahy.tilt(t * 1.5, t).angle > 0 && Vahy.tilt(t * 1.5, t).side === 'right');
    assert.ok(Vahy.tilt(t * 0.6, t).angle < 0 && Vahy.tilt(t * 0.6, t).side === 'left');
    assert.equal(Vahy.tilt(t * 1.019, t).tremble, true);
    assert.equal(Vahy.tilt(t * 0.981, t).tremble, true);
    assert.equal(Vahy.tilt(t * 1.021, t).tremble, false);
    assert.ok(Vahy.tilt(t * 1.021, t).angle >= Vahy.MIN_ANGLE && Vahy.tilt(t * 1.021, t).angle < 2);
    let last = 0;
    for (const ratio of [1.03, 1.1, 1.25, 1.5, 2, 4, 100, 1e6]) {
        const angle = Vahy.tilt(t * ratio, t).angle;
        assert.ok(angle >= last && angle <= Vahy.MAX_ANGLE, `${ratio}: ${angle}`);
        assert.equal(Vahy.tilt(t / ratio, t).angle, -angle, `${ratio}: souměrně`);
        last = angle;
    }
    assert.ok(Vahy.tilt(t * 2, t).angle > 15, 'dvojnásobek skoro naplno');
    assert.ok(Vahy.tilt(t * 1.1, t).angle < 6, 'o desetinu jen trochu');
});

test('karty na misce: přidat, sundat, vyprázdnit; po potvrzení se nic nemění', () => {
    const round = Vahy.makeRound({ spec: 'biologie-psi-hmotnost', items: items('biologie'), level: 'easy', seed: 'miska', ctx });
    let current = Vahy.toggleCard(round, 2);
    current = Vahy.toggleCard(current, 0);
    assert.deepEqual(current.pan, [2, 0]);
    assert.equal(Vahy.panSum(current), round.cards[2].value + round.cards[0].value);
    current = Vahy.addCard(current, 2);
    assert.deepEqual(current.pan, [2, 0], 'každá karta nejvýš jednou');
    current = Vahy.removeCard(current, 2);
    assert.deepEqual(current.pan, [0]);
    assert.equal(Vahy.toggleCard(current, 99), current, 'neplatná karta');
    assert.deepEqual(Vahy.clearPan(current).pan, []);
    const done = Vahy.confirm(current, 1234);
    assert.equal(done.done, true);
    assert.deepEqual(done.result.picks, [0]);
    assert.equal(Vahy.toggleCard(done, 1), done);
    assert.equal(Vahy.clearPan(done), done);
    assert.equal(Vahy.weigh(done), null);
    assert.equal(Vahy.confirm(done), done);
});

test('výsledek: odchylka hráče i nejlepší kombinace, trefa, stupně hodnocení, bonus a hodnota pro pořadí', () => {
    const round = Vahy.makeRound({ spec: 'zemepis-reka-delka', items: items('zemepis'), level: 'hard', seed: 'vysledek', ctx });
    const t = round.target.value;
    // Nejlepší kombinace = trefa
    let current = round;
    for (const index of round.best.picks) current = Vahy.toggleCard(current, index);
    current = Vahy.weigh(current).round;
    const best = Vahy.confirm(current, 61400);
    assert.equal(best.result.grade, 'trefa');
    assert.equal(best.result.gradeTitle, 'Trefa!');
    assert.equal(best.result.trefa, true);
    assert.equal(best.result.bonus, true);
    assert.ok(Math.abs(best.result.dev - round.best.dev) < 1e-12);
    assert.equal(best.result.bestDev, round.best.dev);
    assert.equal(best.result.weighings, 1);
    assert.equal(best.result.ms, 61400);
    assert.equal(best.result.score, Vahy.rankScore(round.best.dev, 1));
    assert.equal(best.result.value, best.result.score * 1000 + 61);
    assert.equal(best.result.variant, `zemepis-reka-delka:${Math.round(round.best.dev * 10000)}`);
    assert.match(best.result.variant, Vahy.RANK_VARIANT_RE);
    assert.equal(best.result.label, Vahy.UNITS.km(best.result.sum));
    // Prázdná miska: odchylka 100 %, nejhorší stupeň, bez bonusu
    const empty = Vahy.confirm(round);
    assert.equal(empty.result.dev, 1);
    assert.equal(empty.result.grade, 'priste');
    assert.equal(empty.result.bonus, false);
    assert.equal(empty.result.score, Vahy.RANK_DEV_CAP * 10);
    // Stupně podle toho, o kolik procentních bodů je výsledek horší než nejlepší kombinace
    assert.equal(Vahy.gradeOf(0.004, 0.003).id, 'trefa');
    assert.equal(Vahy.gradeOf(0.005, 0.003).id, 'trefa', 'o 0,2 p. b. horší je ještě trefa');
    assert.equal(Vahy.gradeOf(0.006, 0.003).id, 'skoro');
    assert.equal(Vahy.gradeOf(0.04, 0.003).id, 'blizko');
    assert.equal(Vahy.gradeOf(0.1, 0.003).id, 'odhad');
    assert.equal(Vahy.gradeOf(0.3, 0.003).id, 'priste');
    assert.equal(Vahy.gradeOf(0.3, 0.003, true).id, 'trefa', 'stejné karty jako nejlepší kombinace');
    assert.deepEqual(Vahy.GRADES.map(grade => grade.title), ['Trefa!', 'Skoro trefa', 'Blízko', 'Slušný odhad', 'Příště líp']);
    // Bonus: trefa, nebo odchylka do 2 % i bez trefy
    const close = Vahy.confirm({ ...round, best: { ...round.best, dev: 0.001 }, cards: [...round.cards, { id: 'x', name: 'x', value: t * 1.015, label: '' }], pan: [round.cards.length] });
    assert.equal(close.result.trefa, false);
    assert.equal(close.result.bonus, true);
    // Trefa podle serveru (floor(hodnota / 10000) <= nejlepší + 20) sedí s trefou v aplikaci
    const bestUnits = Number(Vahy.rankVariant('x', 0.003).split(':')[1]);
    for (const dev of [0.001, 0.0029, 0.003, 0.0031, 0.005, 0.00504, 0.0051, 0.02, 0.5]) {
        const value = Vahy.rankValue(Vahy.rankScore(dev, 3), 999000);
        assert.equal(Math.floor(value / 10000) <= bestUnits + 20, Vahy.gradeOf(dev, 0.003).id === 'trefa', `odchylka ${dev}`);
    }
});

test('pořadí dne: skóre a hodnota řadí podle přesnosti, pak zvážení, pak času; strop, dekódování a varianta', () => {
    assert.equal(Vahy.rankScore(0.0037, 2), 372);
    assert.deepEqual(Vahy.decodeRankScore(372), { dev: 0.0037, weighings: 2 });
    assert.equal(Vahy.rankScore(5, 0), Vahy.RANK_DEV_CAP * 10, 'strop odchylky 100 %');
    assert.equal(Vahy.rankScore(0, 7), 3, 'nejvýš tři zvážení');
    assert.equal(Vahy.rankScore(NaN, 1), Vahy.RANK_DEV_CAP * 10 + 1);
    const entries = [
        { dev: 0.002, weighings: 3, ms: 90000 }, { dev: 0.002, weighings: 1, ms: 200000 }, { dev: 0.002, weighings: 1, ms: 30000 },
        { dev: 0.0001, weighings: 3, ms: 999999 }, { dev: 0.05, weighings: 0, ms: 1000 }, { dev: 1, weighings: 0, ms: 0 }
    ];
    const valueOf = (entry) => Vahy.rankValue(Vahy.rankScore(entry.dev, entry.weighings), entry.ms);
    const sorted = [...entries].sort((a, b) => valueOf(a) - valueOf(b));
    assert.deepEqual(sorted, [entries[3], entries[2], entries[1], entries[0], entries[4], entries[5]]);
    assert.equal(Vahy.rankValue(372, 61400), 372061);
    assert.equal(Vahy.rankValue(372, 5e6), 372999, 'čas nejvýš 999 s');
    assert.equal(Vahy.rankValue(372, -5), 372000);
    assert.deepEqual(Vahy.decodeRankValue(372061), { dev: 0.0037, weighings: 2, seconds: 61 });
    assert.equal(Vahy.RANK_VALUE_MAX, 100003999);
    assert.equal(Vahy.rankValue(Vahy.rankScore(9, 3), 1e9), Vahy.RANK_VALUE_MAX);
    assert.equal(Vahy.rankValue(1e12, 0), Vahy.RANK_SCORE_MAX * 1000, 'strop skóre');
    assert.ok(Number.isInteger(Vahy.RANK_VALUE_MAX) && Vahy.RANK_VALUE_MAX < 2 ** 31, 'vejde se do integer');
    assert.equal(Vahy.rankVariant('zemepis-stat-obyvatele', 0.0037), 'zemepis-stat-obyvatele:37');
    assert.equal(Vahy.rankVariant('zemepis-stat-obyvatele', 3), 'zemepis-stat-obyvatele:10000');
    for (const prop of Vahy.PROPS) assert.match(Vahy.rankVariant(prop.id, 0.0149), Vahy.RANK_VARIANT_RE);
    assert.doesNotMatch('Zeměpis:1', Vahy.RANK_VARIANT_RE);
});

test('XP: Váhy dne 20 a 10 za trefu nebo do 2 % jen poprvé, volná hra podle obtížnosti s bonusem a denním stropem 60', () => {
    const day = '2026-12-21';
    const daily = Vahy.makeRound({ spec: 'zemepis-stat-obyvatele', items: items('zemepis'), level: 'daily', seed: Vahy.dailySeed(day, 'zemepis-stat-obyvatele'), ctx, mode: 'daily', day });
    let won = daily;
    for (const index of [...daily.best.picks].reverse()) won = Vahy.toggleCard(won, index);
    won = Vahy.confirm(won, 45000);
    const first = Vahy.finish({}, won, day);
    assert.equal(first.xp.total, Vahy.DAILY_XP + Vahy.DAILY_BONUS_XP);
    assert.deepEqual(first.xp.parts.map(part => part.label), ['za Váhy dne', 'za trefu']);
    const entry = first.state.daily[day];
    assert.equal(entry.grade, 'trefa');
    assert.equal(entry.weighings, 0);
    assert.equal(entry.ms, 45000);
    assert.equal(entry.score, won.result.score);
    assert.deepEqual(entry.picks, daily.best.picks, 'karty hráče (seřazené)');
    assert.equal(Vahy.entryVariant(entry), won.result.variant);
    assert.equal(first.state.trefy, 1);
    assert.equal(Vahy.finish(first.state, won, day).xp.total, 0, 'Váhy dne jen jednou');
    // Hotové Váhy dne znovu: stejné kolo s kartami hráče a výsledkem
    const again = Vahy.doneRound(Vahy.parse(JSON.parse(JSON.stringify(first.state))).daily[day], daily);
    assert.equal(again.done, true);
    assert.deepEqual(again.result.picks, daily.best.picks);
    assert.equal(again.result.score, won.result.score);
    assert.equal(again.result.grade, 'trefa');
    assert.equal(Vahy.doneRound({ ...entry, spec: 'technika-lode-delka' }, daily), null);
    const miss = Vahy.finish({}, Vahy.confirm(daily), day);
    assert.equal(miss.xp.total, Vahy.DAILY_XP);
    // Volná hra
    let state = {};
    const practice = Vahy.makeRound({ spec: 'chemie-prvky-hmotnost', items: items('chemie'), level: 'hard', seed: 'xp', ctx });
    let hit = practice;
    for (const index of practice.best.picks) hit = Vahy.toggleCard(hit, index);
    hit = Vahy.confirm(hit);
    const one = Vahy.finish(state, hit, day);
    assert.equal(one.xp.total, Vahy.LEVELS.hard.xp + Vahy.PRACTICE_BONUS_XP);
    assert.deepEqual(one.state.last, { topic: 'mix', spec: '', level: 'hard' }, 'dohraná vlastnost se neuloží jako vybraná');
    state = one.state;
    let total = one.xp.total;
    for (let i = 0; i < 6; i++) { const next = Vahy.finish(state, hit, day); total += next.xp.total; state = next.state; }
    assert.equal(total, Vahy.DAILY_XP_CAP, 'denní strop');
    assert.equal(Vahy.xpLeftToday(state, day), 0);
    const over = Vahy.finish(state, hit, day);
    assert.equal(over.xp.total, 0);
    assert.match(over.xp.note, /vyčerpaný/);
    assert.equal(Vahy.xpLeftToday(state, '2026-12-22'), Vahy.DAILY_XP_CAP, 'další den znovu');
    assert.equal(Vahy.finish({}, practice, day).xp.total, 0, 'nedohraná hra nic');
});

test('uložený stav: rozehraná hra jde obnovit (i po zavření), historie 60 dní, série a řádek na záložce Dnes', async () => {
    const day = '2026-12-23';
    const round = await Vahy.dailyRound(day, loadItems);
    let current = Vahy.toggleCard(Vahy.toggleCard(round, 1), 4);
    current = Vahy.weigh(current).round;
    current = Vahy.setTime(current, 52000);
    const state = Vahy.parse(JSON.parse(JSON.stringify(Vahy.savePlay(Vahy.parse({}), current))));
    assert.equal(state.play.mode, 'daily');
    const restored = Vahy.restorePlay(state, round);
    assert.deepEqual(restored.pan, [1, 4]);
    assert.equal(restored.weighings.length, 1);
    assert.equal(restored.ms, 52000);
    assert.equal(Vahy.homeView(state, day).status, 'progress');
    assert.deepEqual(await Vahy.resumeRound(state, loadItems, day), restored);
    assert.equal(await Vahy.resumeRound(state, loadItems, '2026-12-24'), null, 'jiný den se neobnoví');
    // Volná hra se obnoví ze semínka
    const practice = await Vahy.practiceRound({ topic: 'sport', level: 'easy', seed: 'vahy|volna|test', loadItems });
    assert.equal(practice.topic, 'sport');
    assert.equal(practice.level, 'easy');
    const playing = Vahy.toggleCard(practice, 0);
    const practiceState = Vahy.parse(JSON.parse(JSON.stringify(Vahy.savePlay(Vahy.parse({}), playing))));
    const resumed = await Vahy.resumeRound(practiceState, loadItems, day);
    assert.deepEqual(resumed.pan, [0]);
    assert.equal(resumed.target.id, practice.target.id);
    // Jiné karty (změněná data) = nic k obnovení
    assert.equal(Vahy.restorePlay({ play: { ...practiceState.play, cards: ['Q1'] } }, practice), practice);
    assert.equal(Vahy.savePlay(practiceState, Vahy.confirm(playing)).play, null, 'dohraná hra se nepamatuje');
    // Neplatný stav
    const broken = Vahy.parse({ xp: -5, daily: { nic: {}, '2026-12-01': { dev: 'x' }, '2026-12-02': { dev: 0.01, weighings: 9, grade: 'zlato', spec: 'neni', picks: [3, 3, -1, 1.5, 12, 0] } }, play: { spec: 'neni' }, last: { level: 'daily' } });
    assert.equal(broken.xp, 0);
    assert.deepEqual(Object.keys(broken.daily), ['2026-12-02']);
    assert.equal(broken.daily['2026-12-02'].weighings, 3);
    assert.equal(broken.daily['2026-12-02'].grade, 'priste');
    assert.deepEqual(broken.daily['2026-12-02'].picks, [0, 3]);
    assert.equal(broken.play, null);
    assert.equal(broken.last.level, 'medium');
    assert.deepEqual(Vahy.parse(null).daily, {});
    // Historie 60 dní a série
    let history = Vahy.parse({});
    for (let i = 0; i <= 70; i++) {
        const playDay = dayAfter('2026-10-01', i);
        const played = Vahy.confirm(Vahy.makeRound({ spec: 'technika-lode-delka', items: items('technika'), level: 'daily', seed: `h|${i}`, ctx, mode: 'daily', day: playDay }));
        history = Vahy.finish(history, played, playDay).state;
    }
    const lastDay = dayAfter('2026-10-01', 70);
    assert.ok(Object.keys(history.daily).length <= Vahy.HISTORY_DAYS + 1);
    assert.equal(Vahy.dailyStreak(history, lastDay), Vahy.HISTORY_DAYS);
    const view = Vahy.homeView(history, lastDay);
    assert.equal(view.status, 'done');
    assert.match(view.text, /^Příště líp · odchylka 100/);
    const fresh = Vahy.homeView(Vahy.parse({}), day);
    assert.equal(fresh.status, 'new');
    assert.equal(fresh.text, Vahy.PROP_BY_ID.get(Vahy.dailySpecId(day)).title);
    // Hrací kusy jsou pro hráče závaží s nápisem (v kódu cards)
    assert.equal(fresh.short, `${Vahy.dailyLevel(day).cards} závaží`);
    assert.match(fresh.label, /Vyrovnej váhu závažími/);
    for (const level of Object.values(Vahy.LEVELS)) assert.ok(level.note.includes('závaží') && !/kart/i.test(level.note), level.id);
    assert.ok(Vahy.PROPS.every(prop => prop.title.length <= 28), 'název vlastnosti se vejde do řádku');
});

test('modul: čistá logika bez DOMu a úložiště, rozhraní v prohlížeči i v Node, texty bez tří teček', () => {
    const source = read('vahy.js');
    assert.ok(!/document\.|window\.|localStorage/.test(source), 'stav ukládá aplikace');
    assert.match(source, /root\.MudrlantVahy = api/);
    assert.ok(!/…|\.\.\.['`"]/.test(source), 'texty nekončí třemi tečkami');
    assert.equal(Vahy.KEY, 'mudrlant.vahy');
});
