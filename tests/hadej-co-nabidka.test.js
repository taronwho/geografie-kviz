// Hádej, co jsem: nabídka otázek (hadej-co-nabidka.js, hadej-co.js offerFor). Nabídka nesmí ukázat otázku, jejíž odpověď už plyne
// z toho, co hráč zjistil, a každý takový závěr musí sedět s opravdovou odpovědí věci (u všech věcí ve hře a v různém pořadí otázek).
// Dále sada otázek podle dne (od 22. 12. 2026 nové otázky, starší hádanky a archiv beze změny), stejné body při přehrání starších
// zápisů a rozlišitelnost: u každé věci hry dne zbude po všech otázkách nejvýš 5 věcí stejného druhu se stejnými odpověďmi.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Co = require('../hadej-co.js');
const Nabidka = require('../hadej-co-nabidka.js');

const ROOT = path.join(__dirname, '..');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-co.json'), 'utf8'));
const data = Co.prepare(raw);
const byName = (name) => data.items.find(item => item.n === name);
const CATEGORY_IDS = ['clovek', 'zvire', 'mapa', 'stavba', 'dilo', 'jidlo'];

// Kolo s danou věcí (volná hra = otázky od 22. 12. 2026, hra dne podle dne) a otázkami v daném pořadí. Volná hra bez dne začátku
// (začatá před 22. 12. 2026) má všechny otázky v nabídce za bod, takže tu jde zkoušet celá nabídka; nabídku po stupních s cenou
// zkouší tests/hadej-co-stupne.test.js.
const roundWith = (item, { mode = 'practice', day = '' } = {}) => ({ ...Co.practiceRound(data, 'medium', 'x'), item, mode, day, log: [], revealed: false });
const askAll = (round, ids) => ids.reduce((r, id) => Co.ask(r, id), round);
const offerIds = (round) => Co.offerFor(round, data).map(q => q.id);

test('nabídka: po Ano na Jsi člověk? u osobnosti z dějin zmizí otázky na ostatní okruhy', () => {
    const item = data.items.find(i => i.kind === 'dejiny' && i.a.dnes === 0);
    const round = askAll(roundWith(item), ['clovek']);
    const offer = offerIds(round);
    for (const id of ['zvire', 'mapa', 'stavba', 'dilo', 'jidlo', 'clovek']) assert.ok(!offer.includes(id), `${id} v nabídce`);
    for (const id of ['dnes', 'stari', 'evropa', 'pismeno']) assert.ok(offer.includes(id), `${id} chybí`);
    // Po Co jsi zač? (osobnost z dějin) zůstanou otázky k osobnostem a ani pak se nevrátí otázky na okruhy
    const revealed = askAll(roundWith(item), ['zaco']);
    const after = offerIds(revealed);
    for (const id of ['clovek', 'zvire', 'mapa', 'stavba', 'dilo', 'jidlo']) assert.ok(!after.includes(id), `${id} po Co jsi zač?`);
    for (const id of ['zena', 'odkud', 'obor']) if (id in item.a) assert.ok(after.includes(id), `${id} chybí po Co jsi zač?`);
});

test('nabídka: po kontinentu, státu a století zmizí otázky, na které už je odpověď', () => {
    const person = data.items.find(i => i.kind === 'dejiny' && i.a.odkud === 'EU' && i.a.rodiste !== 'Česko' && typeof i.a.stoleti === 'number' && i.a.stoleti === 19);
    let round = askAll(roundWith(person), ['zaco', 'odkud']);
    assert.ok(!offerIds(round).includes('evropa'), 'Z Evropy? po Z Evropy.');
    round = askAll(roundWith(person), ['zaco', 'stoleti']);
    assert.ok(!offerIds(round).includes('stari'), 'Před rokem 1900? po 19. století');
    round = askAll(roundWith(person), ['zaco', 'rodiste']);
    for (const id of ['evropa', 'cesko', 'odkud']) assert.ok(!offerIds(round).includes(id), `${id} po státu rodiště`);
    // Česko: Ano na Pocházíš z Česka? → Z Evropy? i stát rodiště zmizí
    const czech = data.items.find(i => i.kind === 'dejiny' && i.a.rodiste === 'Česko');
    round = askAll(roundWith(czech), ['zaco', 'cesko']);
    for (const id of ['evropa', 'rodiste', 'odkud']) assert.ok(!offerIds(round).includes(id), `${id} po Česku`);
    // Žijící osobnost: otázky na úmrtí zmizí po Ano na Ještě dnes?
    const alive = data.items.find(i => i.kind === 'herec' && i.a.dnes === 1 && 'stoletiUmrti' in i.a);
    round = askAll(roundWith(alive), ['zaco', 'dnes']);
    for (const id of ['stoletiUmrti', 'statUmrti', 'umrtiJinde', 'stari']) assert.ok(!offerIds(round).includes(id), `${id} u žijící osobnosti`);
});

test('nabídka: zvíře, místo, dílo a jídlo (otázky, které se k okruhu nehodí, zmizí)', () => {
    const animal = byName('Lev');
    let round = askAll(roundWith(animal), ['zvire']);
    for (const id of ['clovek', 'mapa', 'stavba', 'dilo', 'jidlo', 'stari', 'evropa', 'cesko']) assert.ok(!offerIds(round).includes(id), `${id} u zvířete`);
    assert.ok(offerIds(round).includes('dnes'), 'Ještě dnes? u zvířete zůstane (vyhynulá zvířata)');
    const city = data.items.find(i => i.kind === 'mesto' && i.a.kontinent === 'EU');
    round = askAll(roundWith(city), ['mapa']);
    for (const id of ['clovek', 'zvire', 'dilo', 'jidlo']) assert.ok(!offerIds(round).includes(id), `${id} u místa`);
    assert.ok(offerIds(round).includes('stavba'), 'Stavba? zůstane (na mapě jsou i stavby)');
    round = askAll(roundWith(city), ['zaco']);
    for (const id of ['stavba', 'dnes']) assert.ok(!offerIds(round).includes(id), `${id} u města`);
    round = askAll(roundWith(city), ['zaco', 'stat']);
    for (const id of ['kontinent', 'evropa', 'cesko']) assert.ok(!offerIds(round).includes(id), `${id} po státu města`);
    const food = data.items.find(i => i.kind === 'pokrm');
    round = askAll(roundWith(food), ['jidlo']);
    for (const id of ['clovek', 'zvire', 'mapa', 'stavba', 'dilo', 'dnes', 'stari']) assert.ok(!offerIds(round).includes(id), `${id} u jídla`);
    const film = data.items.find(i => i.kind === 'film');
    round = askAll(roundWith(film), ['zaco']);
    for (const id of ['dnes', 'stari']) assert.ok(!offerIds(round).includes(id), `${id} u filmu`);
});

test('nabídka: Ne na Jsi člověk? nechá ostatní okruhy, Ne na všechno nechá jen věc mimo okruhy', () => {
    const animal = byName('Lev');
    const round = askAll(roundWith(animal), ['clovek']);
    const offer = offerIds(round);
    for (const id of ['zvire', 'mapa', 'stavba', 'dilo', 'jidlo', 'dnes', 'stari', 'evropa']) assert.ok(offer.includes(id), `${id} po Ne na Jsi člověk?`);
    // Prvek: Ne na všechny okruhy, ale okruh to není (otázky Ještě dnes? a další zůstanou, dokud hráč nezná druh)
    const element = data.items.find(i => i.kind === 'prvek');
    const none = askAll(roundWith(element), ['clovek', 'zvire', 'mapa', 'dilo', 'jidlo']);
    assert.ok(!offerIds(none).includes('stavba'), 'Stavba? po Ne na Místo na mapě?');
    assert.ok(offerIds(none).includes('dnes'));
});

// Hlášení hráče 24. 12. 2026: po odpovědi Ve městě Londýn. nabízela hra za 6 bodů Část státu
test('nabídka: po Ve kterém městě stojíš? od 25. 12. 2026 žádná další otázka na polohu (všechny stavby), hra dne 24. 12. beze změny', () => {
    const PLACE = ['stat', 'kontinent', 'evropa', 'cesko', 'region', 'severPraha', 'vychodPraha', 'jih', 'tropy', 'praha'];
    const openAfterCity = (item, options) => Co.openFor(askAll(roundWith(item, options), ['zaco', 'mesto']), data).map(q => q.id).filter(id => PLACE.includes(id));
    const left = data.items.filter(item => item.a && item.a.mesto).map(item => [item.n, openAfterCity(item, { mode: 'daily', day: '2026-12-25' })]).filter(([, ids]) => ids.length);
    // Dvě města ve hře jsou ve dvou státech (Řím a Vatikán, anglický a americký Richmond): tam otázka na stát ještě něco řekne
    left.forEach(([name, ids]) => {
        const city = byName(name).a.mesto;
        assert.deepEqual(ids, ['stat'], name);
        const states = data.items.filter(item => item.a && (item.a.mesto === city || (item.kind === 'mesto' && item.n === city))).map(item => item.a.stat);
        assert.ok(new Set(states).size > 1, `${name}: ${city}`);
    });
    const palace = data.items.find(item => item.q === 'Q62408');
    assert.deepEqual(openAfterCity(palace, { mode: 'daily', day: '2026-12-25' }), []);
    assert.ok(openAfterCity(palace, { mode: 'daily', day: '2026-12-24' }).includes('region'), 'hádanka 24. 12. 2026 má nabídku jako dřív');
    assert.equal(Co.usesV4({ mode: 'daily', day: '2026-12-24' }), false);
    assert.equal(Co.usesV4({ mode: 'practice', day: '2026-12-24' }), true);
});

test('nabídka: každý závěr sedí s opravdovou odpovědí věci (všechny věci, různé pořadí otázek)', () => {
    const errors = [];
    let checked = 0;
    const check = (round, item, order) => {
        for (const [id, value] of Co.settledFor(round, data)) {
            if (!(id in item.a)) continue;
            checked++;
            if (item.a[id] !== value && errors.length < 20) errors.push(`${item.n} (${item.kind}, ${order}): ${id} = ${JSON.stringify(item.a[id])}, odvozeno ${JSON.stringify(value)}`);
        }
    };
    data.items.forEach((item, index) => {
        const round = roundWith(item);
        const general = Co.questionsFor(round).map(q => q.id).filter(id => id !== 'zaco');
        const kind = () => Co.questionsFor(Co.ask(round, 'zaco')).filter(q => q.kind).map(q => q.id);
        const orders = { 'obecné, druh': [...general, 'zaco', ...kind()] };
        if (index % 3 === 0) orders['druh, obecné pozpátku'] = ['zaco', ...kind().reverse(), ...general.slice().reverse()];
        if (index % 3 === 1) orders['bez okruhu'] = [...general.filter(id => !CATEGORY_IDS.includes(id)), 'zaco', ...kind()];
        for (const [order, ids] of Object.entries(orders)) {
            let r = round;
            for (const id of ids) {
                r = Co.ask(r, id);
                check(r, item, order);
            }
        }
    });
    assert.deepEqual(errors, []);
    assert.ok(checked > 100000, `ověřených závěrů ${checked}`);
});

test('sada otázek: hádanky dne do 21. 12. 2026 (i archiv) beze změny, od 22. 12. 2026 a volná hra s novými otázkami', () => {
    assert.equal(Co.QUESTIONS_V2_FROM, '2026-12-22');
    const item = byName('Lev');
    const old = Co.ask(roundWith(item, { mode: 'daily', day: '2026-12-21' }), 'zaco');
    const oldIds = Co.questionsFor(old).map(q => q.id);
    for (const id of [...Co.GENERAL2, ...Co.KINDS.savec.qs2]) assert.ok(!oldIds.includes(id), `${id} v hádance 21. 12.`);
    assert.deepEqual(oldIds, ['zaco', ...Co.GENERAL.filter(id => id in item.a), ...Co.KINDS.savec.qs.filter(id => id in item.a)]);
    for (const [mode, day] of [['daily', '2026-12-22'], ['practice', '2026-12-21']]) {
        const round = Co.ask(roundWith(item, { mode, day }), 'zaco');
        const ids = Co.questionsFor(round).map(q => q.id);
        for (const id of ['cesko', 'pismeno2', 'priroda', 'domaci', 'letani']) if (id in item.a) assert.ok(ids.includes(id), `${id} (${mode} ${day})`);
        assert.ok(ids.indexOf('cesko') === ids.indexOf('evropa') + 1, 'Pocházíš z Česka? hned za Z Evropy?');
    }
    // Hra dne: stejná věc jako dřív (sada věcí a úrovně se nezměnily)
    for (const day of ['2026-12-20', '2026-12-21', '2026-12-22']) assert.ok(Co.dailyRound(data, day).item.q);
});

test('body: přehrání zápisu z hry dne do 21. 12. 2026 dá stejné body a pořadí, otázka mimo nabídku jde přehrát', () => {
    const daily = Co.dailyRound(data, '2026-12-21');
    const item = daily.item;
    const ids = Co.questionsFor(daily).map(q => q.id).filter(id => id !== 'zaco');
    let round = daily;
    for (const id of ['clovek', 'zvire', ...ids.slice(0, 4), 'zaco']) round = Co.ask(round, id);
    round = Co.guess(round, item.q);
    assert.ok(round.done && round.won);
    const replayed = Co.replay(Co.dailyRound(data, '2026-12-21'), round.log);
    assert.equal(replayed.points, round.points);
    assert.equal(Co.rankValue({ ...replayed, ms: 5000 }), Co.rankValue({ ...round, ms: 5000 }));
    // Otázka, kterou nabídka už nenabízí (odpověď plyne z předchozí), jde v zápisu přehrát a stojí bod
    const person = data.items.find(i => i.kind === 'dejiny');
    let r = askAll(roundWith(person), ['clovek']);
    assert.ok(!offerIds(r).includes('zvire'));
    assert.ok(Co.canAsk(r, 'zvire'));
    r = Co.ask(r, 'zvire');
    assert.equal(r.points, 2);
});

test('rozlišitelnost: u každé věci hry dne zbude po všech otázkách nejvýš 5 věcí stejného druhu (Lehká a Střední)', () => {
    const LIMIT = 5;
    const pool = data.items.filter(item => Co.DAILY_TIERS.includes(item.tier));
    const byKind = new Map();
    for (const item of pool) byKind.set(item.kind, [...(byKind.get(item.kind) || []), item]);
    // Kandidáti: věci stejného druhu, které se s odpověďmi věci neliší (chybějící odpověď nevylučuje)
    const candidates = (item, skip = new Set(), list = byKind.get(item.kind)) => list.filter(other =>
        Object.entries(item.a).every(([id, value]) => skip.has(id) || !(id in other.a) || other.a[id] === value));
    const count = (items, options) => items.filter(item => candidates(item, ...options).length > LIMIT);
    const all = data.items.filter(item => true);
    const allByKind = new Map();
    for (const item of all) allByKind.set(item.kind, [...(allByKind.get(item.kind) || []), item]);
    const failing = count(pool, []);
    const names = new Set(['pismeno', 'slova', 'pismeno2']);
    const withoutNames = count(pool, [names]);
    const withHard = pool.filter(item => candidates(item, new Set(), allByKind.get(item.kind)).length > LIMIT);
    console.log(`Rozlišitelnost (víc než ${LIMIT} kandidátů): ${failing.length} z ${pool.length} věcí hry dne, bez otázek na jméno ${withoutNames.length}, `
        + `s Těžkou mezi kandidáty ${withHard.length}`);
    assert.deepEqual(failing.map(item => `${item.n}: ${candidates(item).map(other => other.n).join(', ')}`), []);
    // Hádanky dne na 60 dní od 22. 12. 2026
    const start = Date.parse('2026-12-22T12:00:00Z');
    for (let i = 0; i < 60; i++) {
        const day = new Date(start + i * 86400000).toISOString().slice(0, 10);
        const item = Co.dailyRound(data, day).item;
        assert.ok(candidates(item).length <= LIMIT, `${day} ${item.n}: ${candidates(item).length}`);
    }
});

test('Pocházíš z Česka? u děl a jídel podle seznamu zemí', () => {
    assert.equal(Nabidka.ceskoOfLands(['Česko']), 1);
    assert.equal(Nabidka.ceskoOfLands(['Československo']), 'cs');
    assert.equal(Nabidka.ceskoOfLands(['Česko', 'Slovensko']), 'cast');
    assert.equal(Nabidka.ceskoOfLands(['Francie']), 0);
    assert.equal(Nabidka.ceskoOfLands(['Rakousko-Uhersko']), undefined);
    assert.equal(Nabidka.ceskoOfLands([]), undefined);
});
