// Hádej, co jsem: otázky na druh od 23. 12. 2026 (hadej-co-druhy.js, ve volné hře hned, v archivu podle dne).
// Přání hráče 22. 12. 2026: po Jsi zvíře? Ne, Máš na mapě své pevné místo? Ano, Na kterém kontinentu ležíš? V Evropě, Pocházíš
// z Česka? Ne, Jsi stavba? Ne a Pocházíš z doby před rokem 1900? Ano zbyla v nabídce jen Co jsi zač? za 6 bodů. Teď se druh zúží
// levnými otázkami Jsi město?, Jsi hora?, Jsi savec? a dalšími. Testy: odpovědi plynou z druhu (výjimky řeknou obojí), hlavní
// pravidlo na všech věcech (dokud hráč nezná druh, nabídka má otázku, která ho zúží, a Co jsi zač? není nutná), závěry sedí,
// cena cesty k druhu, odhalení druhu bez Co jsi zač?, hádanky dne do 22. 12. 2026 a jejich archiv beze změny. Popis:
// docs/sovicka/74-hadej-stupne.md (Otázky na druh).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const Co = require('../hadej-co.js');
const Druhy = require('../hadej-co-druhy.js');

const ROOT = path.join(__dirname, '..');
const data = Co.prepare(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-co.json'), 'utf8')));
const byName = (name) => data.items.find(item => item.n === name);
const V2 = '2026-12-22';
const V3 = '2026-12-23';
const CATEGORIES = ['clovek', 'zvire', 'mapa', 'stavba', 'dilo', 'jidlo'];
const withItem = (item, day = V3, mode = 'daily') => ({ ...Co.dailyRound(data, day), item, mode, day });
const practice = (item) => ({ ...Co.practiceRound(data, 'easy', 'x', [], V2), item });
const offerIds = (round) => Co.offerFor(round, data).map(q => q.id);
const askAll = (round, ids) => ids.reduce((r, id) => {
    assert.ok(Co.canAsk(r, id), `${r.item.n}: ${id} jde položit`);
    return Co.ask(r, id);
}, round);
const classOf = (kind) => Co.KINDS[kind].group;

test('otázky na druh: ano a ne za bod, krátký text, každý druh okruhu jde od ostatních odlišit', () => {
    assert.equal(Co.QUESTIONS_V3_FROM, V3);
    for (const id of Druhy.NEW_IDS) {
        const def = Co.QUESTIONS[id];
        assert.ok(def, id);
        assert.equal(def.tier, 1, `${id}: obecná otázka za bod`);
        assert.match(def.text, /^\S.*\?$/, id);
        assert.ok(!def.text.includes('…') && !def.text.includes('...') && !def.text.includes(';'), id);
        assert.ok(def.text.length <= 70, `${id}: stručně`);
    }
    assert.deepEqual(Object.keys(Druhy.Q).filter(id => !Druhy.NEW_IDS.includes(id)), ['piti'], 'Jsi nápoj? už v datech je');
    // Ano jen u druhů ve scope, otázka okruhu (Jsi chemický prvek?) dává smysl u všech druhů
    for (const [id, def] of Object.entries(Druhy.Q)) {
        for (const kind of def.yes) assert.ok(Co.KINDS[kind], `${id}: druh ${kind}`);
        if (def.scope) for (const kind of def.yes) assert.ok(def.scope.includes(kind), `${id}: ${kind} ve scope`);
        if (def.scope) assert.ok(def.scope.some(kind => !def.yes.includes(kind)), `${id}: někdo odpoví Ne`);
    }
    // Dva druhy téhož okruhu vždy odliší aspoň jedna otázka na druh (bez Co jsi zač?)
    const kinds = Object.keys(Co.KINDS);
    for (const a of kinds) {
        for (const b of kinds) {
            if (a >= b || classOf(a) !== classOf(b)) continue;
            assert.ok(Druhy.IDS.some(id => Druhy.kindValue(a, id) !== undefined && Druhy.kindValue(b, id) !== undefined && Druhy.kindValue(a, id) !== Druhy.kindValue(b, id)), `${a} a ${b}`);
        }
    }
    assert.equal(Druhy.kindValue('prvek', 'jePrvek'), 1);
    assert.equal(Druhy.kindValue('mesto', 'jePrvek'), 0);
});

test('odpovědi plynou z druhu věci, výjimky odpoví podle druhu a řeknou obojí, nic dalšího se v datech nemění', () => {
    const bent = { jinam: [], sem: [] };
    for (const item of data.items) {
        for (const id of Druhy.NEW_IDS) {
            const kindValue = Druhy.kindValue(item.kind, id);
            if (kindValue === undefined) { assert.ok(!(id in item.a), `${item.n}: ${id} mimo scope`); continue; }
            assert.ok(id in item.a, `${item.n}: chybí ${id}`);
            const value = item.a[id];
            assert.equal(Druhy.valueOf(value), kindValue, `${item.n}: ${id} podle druhu`);
            if (value === 'jinam' || value === 'sem') bent[value].push(`${item.n}: ${id}`);
            const text = Co.answerText(item, id);
            assert.match(text, /\.$/);
            assert.ok(!text.includes('…') && !text.includes(';'), text);
        }
        // Jsi nápoj? má věc z dat (od 22. 12. 2026), odpověď sedí s druhem
        if ('piti' in item.a) assert.equal(item.a.piti, Druhy.kindValue(item.kind, 'piti'), `${item.n}: piti`);
    }
    assert.equal(Co.answerText(byName('Charles Darwin'), 'osVeda'), Druhy.BENT.jinam);
    assert.equal(Co.answerText(byName('Charles Darwin'), 'osDejiny'), 'Ano.');
    assert.equal(Co.answerText(byName('Kofi Annan'), 'osHlava'), Druhy.BENT.sem);
    assert.equal(Co.answerText(byName('Baťův mrakodrap'), 'jeVez'), Druhy.BENT.jinam);
    assert.equal(Co.answerText(byName('Monako'), 'jeMesto'), Druhy.BENT.jinam);
    assert.equal(Co.answerText(byName('Archaeopteryx'), 'jePtak'), Druhy.BENT.jinam);
    assert.equal(Co.answerText(byName('Archaeopteryx'), 'jePlaz'), 'Ano.');
    assert.equal(Co.answerText(byName('Gotland'), 'jeOstrov'), 'Ano.');
    assert.equal(Co.answerText(byName('Gotland'), 'jeMesto'), 'Ne.');
    assert.equal(Co.answerText(byName('Vodík'), 'jePrvek'), 'Ano.');
    assert.equal(Co.answerText(byName('Gotland'), 'jePrvek'), 'Ne.');
    // Výjimek je málo (věci, u kterých druh v datech sedí jen zčásti), text u nich není holé Ano ani Ne (žlutá značka v zápisu)
    const count = bent.jinam.length + bent.sem.length;
    console.log(`Výjimky: ${count} odpovědí (${bent.jinam.length}× ${Druhy.BENT.jinam} ${bent.sem.length}× ${Druhy.BENT.sem})`);
    assert.ok(count > 50 && count < 300, String(count));
    for (const value of Object.values(Druhy.BENT)) assert.ok(!/^(Ano|Ne)\b/.test(value), value);
});

test('kdy platí: hádanka dne od 23. 12. 2026, volná hra hned, archiv podle dne, hádanka 22. 12. a starší beze změny', () => {
    const item = byName('Gotland');
    assert.equal(Co.usesV3(withItem(item, V3)), true);
    assert.equal(Co.usesV3(withItem(item, '2026-12-31')), true);
    assert.equal(Co.usesV3(withItem(item, V2)), false, 'hádanka dne 22. 12. po staru');
    assert.equal(Co.usesV3(withItem(item, '2026-12-21')), false);
    assert.equal(Co.usesV3({ ...withItem(item, V2), archive: true }), false, 'archiv za 22. 12. po staru');
    assert.equal(Co.usesV3({ ...withItem(item, V3), archive: true }), true, 'archiv za 23. 12.');
    assert.equal(Co.usesV3(practice(item)), true, 'volná hra hned');
    assert.equal(Co.usesV3({ ...practice(item), day: '' }), false, 'kolo bez stupňů (bez dne) beze změny');
    // Obecné otázky: od 23. 12. navíc Jsi chemický prvek? hned za Jsi jídlo nebo pití?
    const general = Co.GENERAL_V3;
    assert.equal(general[general.indexOf('jidlo') + 1], 'jePrvek');
    assert.ok(Co.questionsFor(withItem(item, V3)).some(q => q.id === 'jePrvek' && !q.kind));
    assert.ok(!Co.questionsFor(withItem(item, V2)).some(q => q.id === 'jePrvek'));
    // Otázky na druh v hádance 22. 12. a archivu za ni nejdou položit ani přes uložený zápis
    for (const round of [withItem(item, V2), { ...withItem(item, V2), archive: true }]) {
        const after = askAll(round, ['zvire', 'mapa']);
        for (const id of Druhy.IDS) if (id !== 'piti') assert.equal(Co.canAsk(after, id), false, `${id} 22. 12.`);
        assert.ok(!offerIds(after).some(id => Druhy.NEW_IDS.includes(id)));
        assert.equal(Co.step(after, ['q', 'jeOstrov']), after);
    }
});

test('hlášení hráče 22. 12. 2026: po Ne na zvíře a stavbu a Ano na mapu už nabídka nevyschne na Co jsi zač?', () => {
    const ids = ['zvire', 'mapa', 'kontinent', 'cesko', 'stavba', 'stari'];
    const items = data.items.filter(item => item.tier === 1 && ['mesto', 'hora', 'jezero', 'ostrov', 'stat'].includes(item.kind)
        && item.a.kontinent === 'EU' && item.a.cesko === 0 && item.a.stari === 1);
    assert.ok(items.length >= 4, String(items.length));
    for (const item of items) {
        // Hádanka 22. 12. 2026 beze změny: jen Co jsi zač? (stav, na který si hráč stěžoval)
        const old = askAll(withItem(item, V2), ids);
        assert.equal(old.revealed, false);
        assert.deepEqual(offerIds(old), ['zaco'], `${item.n}: 22. 12. po staru`);
        // Od 23. 12. 2026: Jsi město?, Jsi stát?, potom Jsi hora?, Jsi ostrov?, Jsi jezero? za bod
        let round = askAll(withItem(item, V3), ids);
        const offer = Co.offerFor(round, data);
        assert.ok(offer.some(q => q.id === 'jeMesto' || q.id === 'jeStat'), `${item.n}: ${offer.map(q => q.id)}`);
        assert.ok(offer.some(q => q.id === 'zaco'), 'Co jsi zač? zůstává');
        let cost = 0;
        while (!round.revealed) {
            const next = Co.offerFor(round, data).find(q => Druhy.IDS.includes(q.id));
            assert.ok(next, `${item.n}: otázka na druh v nabídce`);
            assert.equal(next.cost, 1);
            round = Co.ask(round, next.id);
            cost += next.cost;
        }
        assert.ok(cost <= 4, `${item.n}: druh za ${cost} body`);
        assert.equal(Co.candidatesFor(round).join(), item.kind);
        assert.ok(!round.log.some(entry => entry[1] === 'zaco'), 'bez Co jsi zač?');
    }
});

test('hlavní pravidlo na všech věcech: dokud hráč nezná druh, nabídka má otázku, která ho zúží, a závěry sedí (náhodná hra bez Co jsi zač?)', () => {
    let steps = 0;
    for (const [i, item] of data.items.entries()) {
        const rng = core.createSeededRandom(`druhy|${item.q}`);
        // Každá osmá věc podle nabídky od 26. 12. 2026 (volná hra, počítá se ze všech věcí a je pomalejší), ostatní podle nabídky od 23. 12.
        let round = i % 8 ? withItem(item, V3) : practice(item);
        for (let n = 0; n < 40 && !round.revealed; n++) {
            const kinds = Co.candidatesFor(round);
            assert.ok(kinds.includes(item.kind), `${item.n}: druh mezi možnými`);
            const offer = Co.offerFor(round, data);
            // Jediný možný druh je odhalený, jen po Ne na všechny okruhy zbude chemický prvek a Jsi chemický prvek? za bod
            if (kinds.length === 1) assert.ok(kinds[0] === 'prvek' && offer.some(q => q.id === 'jePrvek'), `${item.n}: jediný možný druh ${kinds}`);
            const narrowing = offer.filter(q => CATEGORIES.includes(q.id) || Druhy.IDS.includes(q.id));
            assert.ok(narrowing.length, `${item.n}: nabídka bez otázky na druh (${round.log.map(entry => entry[1])})`);
            assert.ok(offer.some(q => q.id === 'zaco'), `${item.n}: Co jsi zač? v nabídce`);
            // Závěry nabídky sedí s odpověďmi věci (otázky na druh podle druhu)
            const settled = Co.settledFor(round, data);
            for (const [id, value] of settled) if (id in item.a) assert.equal(value, Druhy.valueOf(item.a[id]), `${item.n}: závěr ${id}`);
            const pool = offer.filter(q => q.id !== 'zaco');
            round = Co.ask(round, pool[Math.floor(rng() * pool.length)].id);
            steps++;
        }
        assert.equal(round.revealed, true, `${item.n}: druh odhalený bez Co jsi zač?`);
        assert.deepEqual(Co.candidatesFor(round), [item.kind]);
        // Po odhalení: Co jsi zač? je zbytečná (už nic neřekne), otázky druhu odemčené jako po ní
        assert.ok(!offerIds(round).includes('zaco'), `${item.n}: Co jsi zač? po odhalení`);
        assert.ok(Co.questionsFor(round, data).some(q => q.id === 'zaco' && q.settled));
    }
    assert.ok(steps > data.items.length * 3, String(steps));
});

test('cesta k druhu: otázkami na druh vyjde levněji než Co jsi zač? (6 bodů), ale ne zadarmo', () => {
    const byGroup = new Map();
    for (const [i, item] of data.items.entries()) {
        // Hráč zná okruh (Ano na otázku na okruh, u chemického prvku Ne na všechny a Jsi chemický prvek?) a ptá se jen na druh
        const group = item.group;
        const start = item.kind === 'prvek' ? ['clovek', 'zvire', 'mapa', 'dilo', 'jidlo']
            : [CATEGORIES.find(id => item.a[id] === 1 && (id !== 'mapa' || group !== 'stavba'))];
        let round = askAll(i % 8 ? withItem(item, V3) : practice(item), start);
        let cost = 0;
        while (!round.revealed) {
            const next = Co.offerFor(round, data).find(q => Druhy.IDS.includes(q.id));
            assert.ok(next, `${item.n}: otázka na druh (${round.log.map(entry => entry[1])})`);
            round = Co.ask(round, next.id);
            cost += next.cost;
        }
        const key = Co.KINDS[item.kind].group;
        if (!byGroup.has(key)) byGroup.set(key, []);
        byGroup.get(key).push(cost);
    }
    const lines = [];
    let all = [];
    for (const [group, costs] of byGroup) {
        const mean = costs.reduce((a, b) => a + b, 0) / costs.length;
        lines.push(`${group} ${mean.toFixed(1)} (nejvýš ${Math.max(...costs)})`);
        all = all.concat(costs);
        assert.ok(mean < Co.TIER_COST_V2[3], `${group}: průměr ${mean}`);
        assert.ok(Math.min(...costs) >= 1, `${group}: zadarmo`);
    }
    const mean = all.reduce((a, b) => a + b, 0) / all.length;
    console.log(`Cesta k druhu (body, průměr a nejvýš): ${lines.join(', ')}, celkem ${mean.toFixed(2)}`);
    assert.ok(mean > 1.5 && mean < 4.5, String(mean));
});

test('chemický prvek: po Ne na všechny okruhy Jsi chemický prvek? a po Ano otázky prvků bez Co jsi zač?', () => {
    const element = byName('Vodík');
    const none = askAll(withItem(element, V3), ['clovek', 'zvire', 'mapa', 'dilo', 'jidlo']);
    assert.equal(none.revealed, false);
    assert.ok(offerIds(none).includes('jePrvek'), String(offerIds(none)));
    const known = Co.ask(none, 'jePrvek');
    assert.equal(known.revealed, true);
    assert.equal(known.points, none.points + 1);
    assert.equal(Co.canAsk(known, 'skupenstvi'), true);
    assert.ok(!offerIds(known).includes('zaco'));
    // Hádanka 22. 12. beze změny: otázky prvků až po Co jsi zač?
    const old = askAll(withItem(element, V2), ['clovek', 'zvire', 'mapa', 'dilo', 'jidlo']);
    assert.deepEqual(Co.questionsFor(old, data).filter(q => q.kind), []);
    assert.equal(Co.canAsk(old, 'jePrvek'), false);
    // Jsi chemický prvek? Ano hned na začátku: druh je jasný
    assert.equal(Co.ask(withItem(element, V3), 'jePrvek').revealed, true);
    assert.equal(Co.ask(withItem(byName('Praha'), V3), 'jePrvek').revealed, false);
});

test('odhalení druhu otázkami: body, zápis a přehrání stejné, uložená hra i řádek Dnes sedí', () => {
    const item = byName('Medvěd hnědý') || data.items.find(entry => entry.kind === 'savec');
    let round = askAll(withItem(item, V3), ['zvire', 'jeSavec']);
    assert.equal(round.revealed, true);
    assert.equal(round.points, 2);
    // Otázky druhu jsou odemčené, velké za 6 bodů, Co jsi zač? je zbytečná
    assert.ok(Co.questionsFor(round, data).some(q => q.kind && q.tier === 3 && !q.settled));
    const replay = round.log.reduce((r, entry) => Co.step(r, entry), withItem(item, V3));
    assert.deepEqual({ ...replay, ms: 0 }, { ...round, ms: 0 });
    assert.equal(Co.logPoints(round.log, { day: V3, q: item.q }), round.points);
    const saved = Co.parse(JSON.parse(JSON.stringify(Co.savePlay(Co.parse(null), round))));
    assert.deepEqual(saved.play.log, round.log);
    // Zápis ukazuje otázky na druh s plným zněním a odpovědí
    const history = Co.history(round, data);
    assert.deepEqual(history.map(entry => entry.question), ['Jsi zvíře?', 'Jsi savec?']);
    assert.deepEqual(history.map(entry => entry.answer), ['Ano.', 'Ano.']);
});
