// Hádej, co jsem: nabídka po stupních s cenou (hadej-co.js TIERS_FROM, od hádanky dne 22. 12. 2026, ve volné hře i rozehrané před tím
// dnem a v archivu).
// Naráz 5 otázek: 2 obecné za 1 bod, 2 navádějící za 2 body, 1 velká za 4 body (dokud hráč nezná druh, je to Co jsi zač?).
// Testy: stupně otázek, které dny pravidla mají, nabídka (nejvýš jedna velká, nic položeného ani zbytečného, otázky okruhu po Ano),
// body podle ceny a stejné body při přehrání, hádanky dne do 21. 12. 2026 a jejich archiv beze změny, XP a hranice výsledku,
// závěry nabídky sedí s odpověďmi i při hře po stupních a simulace, ze které jsou nové hranice výsledku. Popis:
// docs/sovicka/74-hadej-stupne.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const H = require('../hadej.js');
const Co = require('../hadej-co.js');
const Nabidka = require('../hadej-co-nabidka.js');
const Druhy = require('../hadej-co-druhy.js');

const ROOT = path.join(__dirname, '..');
const data = Co.prepare(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-co.json'), 'utf8')));
const byName = (name) => data.items.find(item => item.n === name);
const OLD = '2026-12-21';
const NEW = '2026-12-22';
const withItem = (item, day = NEW, mode = 'daily') => ({ ...Co.dailyRound(data, day), item, mode, day });
const offerIds = (round) => Co.offerFor(round, data).map(q => q.id);
const askAll = (round, ids) => ids.reduce((r, id) => Co.ask(r, id), round);
const YES_NO = ['clovek', 'zvire', 'mapa', 'stavba', 'dilo', 'jidlo', 'zena', 'nobel', 'velky', 'more', 'hlavni', 'vek50', 'eu', 'rady5', 'kov'];
const BIG = ['zaco', 'pismeno', 'slova', 'pismeno2', 'autor', 'rezie', 'malir', 'architekt', 'mesto', 'sbirka', 'studio', 'stanice', 'hlavniPismeno', 'znacka', 'rod', 'region', 'celed', 'jazyk', 'urad'];

test('stupně: každá otázka má stupeň 1 až 3, ano a ne obecné, jména, tvůrci a místa velké, ceny 1, 2 a 4, od 23. 12. 1, 3 a 6', () => {
    for (const [id, def] of Object.entries(Co.QUESTIONS)) assert.ok([1, 2, 3].includes(def.tier), `${id}: stupeň ${def.tier}`);
    for (const id of YES_NO) assert.equal(Co.tierOf(id), 1, id);
    for (const id of BIG) assert.equal(Co.tierOf(id), 3, id);
    for (const id of ['odkud', 'stat', 'stoleti', 'zanr', 'obor', 'rad', 'sloh', 'kontinent', 'desetileti', 'rodiste']) assert.equal(Co.tierOf(id), 2, id);
    assert.deepEqual(Co.TIER_COST, { 1: 1, 2: 2, 3: 4 });
    // Přání hráče 22. 12. 2026: Co jsi zač? hodně posune, navádějící taky, proto dráž (volná hra hned, hádanka dne od 23. 12.)
    assert.deepEqual(Co.TIER_COST_V2, { 1: 1, 2: 3, 3: 6 });
    assert.equal(Co.COST_V2_FROM, '2026-12-23');
    assert.deepEqual(Co.costsOf({ mode: 'daily', day: NEW }), Co.TIER_COST, 'hádanka dne 22. 12. po staru');
    assert.deepEqual(Co.costsOf({ mode: 'daily', day: NEW, archive: true }), Co.TIER_COST, 'archiv 22. 12. po staru');
    assert.deepEqual(Co.costsOf({ mode: 'daily', day: '2026-12-23' }), Co.TIER_COST_V2);
    assert.deepEqual(Co.costsOf({ mode: 'daily', day: '2026-12-23', archive: true }), Co.TIER_COST_V2);
    assert.deepEqual(Co.costsOf({ mode: 'practice', day: NEW }), Co.TIER_COST_V2, 'volná hra hned');
    assert.equal(Co.costOf({ mode: 'daily', day: '2026-12-23' }, 'zaco'), 6);
    assert.equal(Co.costOf({ mode: 'daily', day: OLD }, 'zaco'), 1, 'před 22. 12. otázka za bod');
    assert.deepEqual(Co.OFFER_SLOTS, { 1: 2, 2: 2, 3: 1 });
    // Ano a ne s téměř jistou odpovědí jsou na konci fronty, ale ve stupni 1
    for (const [id, def] of Object.entries(Co.QUESTIONS)) if (def.late) assert.equal(def.tier, 1, id);
});

test('kdy platí: hra dne od 22. 12. 2026, archiv za kterýkoli den, volná hra podle dne začátku, dřívější hra dne beze změny', () => {
    assert.equal(Co.TIERS_FROM, '2026-12-22');
    assert.equal(Co.usesTiers(Co.dailyRound(data, OLD)), false);
    assert.equal(Co.usesTiers(Co.dailyRound(data, NEW)), true);
    assert.equal(Co.usesTiers({ ...Co.dailyRound(data, NEW), archive: true }), true);
    assert.equal(Co.usesTiers(Co.dailyRound(data, '2026-12-20')), false);
    // Hra z archivu má nová pravidla za kterýkoli den (i před 22. 12.), hra dne 20. a 21. 12. zůstává po staru
    for (const day of ['2026-11-13', '2026-12-20', OLD]) {
        assert.equal(Co.usesTiers(Co.archiveRound(data, day)), true, `archiv ${day}`);
        assert.equal(Co.usesV2(Co.archiveRound(data, day)), true, `archiv ${day}: otázky od 22. 12.`);
        assert.equal(Co.archiveRound(data, day).item.q, Co.dailyRound(data, day).item.q, `archiv ${day}: věc toho dne`);
    }
    assert.equal(Co.usesTiers(Co.practiceRound(data, 'medium', 'abc')), false, 'volná hra bez dne (rozehraná před 22. 12.)');
    assert.equal(Co.usesTiers(Co.practiceRound(data, 'medium', 'abc', [], OLD)), false);
    const practice = Co.practiceRound(data, 'medium', 'abc', [], NEW);
    assert.equal(Co.usesTiers(practice), true);
    assert.equal(practice.item.q, Co.practiceRound(data, 'medium', 'abc').item.q, 'den nemění vybranou věc');
    // Den začátku se uloží s rozehranou volnou hrou a obnoví se s ní
    const played = Co.ask(practice, 'clovek');
    const state = Co.parse(JSON.parse(JSON.stringify(Co.savePlay(Co.parse({}), played))));
    assert.equal(state.play.day, NEW);
    const resumed = Co.resumeRound(state, data, '2026-12-23');
    assert.equal(resumed.day, NEW);
    assert.equal(resumed.points, played.points);
    assert.equal(Co.usesTiers(resumed), true);
    // Stará rozehraná volná hra bez dne se obnoví s dnešním dnem a dohraje po stupních (podrobně test níž)
    const oldPlay = Co.parse(JSON.parse(JSON.stringify(Co.savePlay(Co.parse({}), Co.ask(Co.practiceRound(data, 'medium', 'abc'), 'mapa')))));
    assert.equal(oldPlay.play.day, '');
    assert.equal(Co.usesTiers(Co.resumeRound(oldPlay, data, NEW)), true);
});

test('rozehraná volná hra začatá před 22. 12. 2026 přejde na nová pravidla: dnešní den, body podle ceny, řádek i výsledek stejně', () => {
    const item = byName('Albert Einstein');
    const fresh = { ...Co.practiceRound(data, 'easy', 'abc'), item };
    // Zápis ze staré hry (otázka za bod): První písmeno před Co jsi zač? (po novu velká, až po Co jsi zač?), pak Co jsi zač?,
    // Stát rodiště, napsaný špatný tip a Kontinent původu
    const log = [['q', 'mapa'], ['q', 'pismeno'], ['q', 'zaco'], ['q', 'rodiste'], ['t', 'Nesmysl'], ['q', 'odkud']];
    const old = Co.replay(fresh, log);
    assert.equal(Co.usesTiers(old), false);
    assert.equal(old.points, 6, 'po staru 5 otázek a 1 tip za bod');
    for (const day of ['', OLD]) {
        const state = Co.parse({ play: { mode: 'practice', day, seed: 'abc', q: item.q, level: 'easy', log, ms: 42000 } });
        assert.equal(state.play.day, day);
        const resumed = Co.resumeRound(state, data, NEW);
        assert.equal(resumed.day, NEW, `den ${day || 'žádný'} → dnešní`);
        assert.equal(Co.usesTiers(resumed), true);
        assert.equal(resumed.ms, 42000, 'čas zůstane');
        // První písmeno před Co jsi zač? nová pravidla nepustí, zbytek se přehraje (volná hra s cenami od 23. 12.): 1 + 6 + 3 + 1 + 3
        assert.deepEqual(resumed.log, [['q', 'mapa'], ['q', 'zaco'], ['q', 'rodiste'], ['t', 'Nesmysl'], ['q', 'odkud']]);
        assert.equal(resumed.points, 14);
        assert.equal(resumed.questions, 4);
        assert.equal(resumed.revealed, true);
        // Nabídka po stupních: nejvýš 5 otázek, jedna velká, ceny 1, 3 a 6, První písmeno jde položit znovu (za 6 bodů)
        const offer = Co.offerFor(resumed, data);
        assert.ok(offer.length <= 5);
        assert.equal(offer.filter(q => q.slot === 3).length, 1);
        assert.ok(offer.every(q => q.cost === Co.TIER_COST_V2[q.tier]));
        assert.equal(Co.canAsk(resumed, 'pismeno'), true);
        assert.equal(Co.ask(resumed, 'pismeno').points, 20);
        // Body ze zápisu (řádek na Dnes, logPoints) a body kola dají totéž
        assert.equal(Co.logPoints(resumed.log, { day: resumed.day, q: item.q, mode: resumed.mode }), resumed.points);
        // Uložená hra si nový den nese dál (ovladač ji po obnovení hned uloží), další obnovení zítra dá totéž
        const saved = Co.parse(JSON.parse(JSON.stringify(Co.savePlay(state, resumed))));
        assert.equal(saved.play.day, NEW);
        assert.deepEqual(saved.play.log, resumed.log);
        assert.equal(Co.logPoints(saved.play.log, saved.play), resumed.points);
        const again = Co.resumeRound(saved, data, '2026-12-23');
        assert.equal(again.day, NEW);
        assert.equal(again.points, resumed.points);
        // Výsledek: vyřešení přičte jen správný tip (nic), hranice XP navíc podle cen volné hry (28 bodů)
        const won = Co.guess(again, item.q);
        assert.equal(won.won, true);
        assert.equal(won.points, 14);
        assert.equal(Co.isBonus(won), true);
        assert.ok(Co.finish({}, won, NEW).xp.parts.some(part => part.label === 'za vyřešení do 28 bodů'));
    }
    assert.equal(Co.practiceDay({ day: '' }, NEW), NEW);
    assert.equal(Co.practiceDay({ day: OLD }, NEW), NEW);
    assert.equal(Co.practiceDay({ day: NEW }, '2026-12-24'), NEW);
    // Hra dne se nemění: rozehraná hádanka 21. 12. se 21. 12. dohraje po staru, 22. 12. už se neobnoví
    const daily = Co.replay(Co.dailyRound(data, OLD), [['q', 'mapa'], ['q', 'pismeno']]);
    const dailyState = Co.parse(JSON.parse(JSON.stringify(Co.savePlay(Co.parse({}), daily))));
    const dailyBack = Co.resumeRound(dailyState, data, OLD);
    assert.equal(dailyBack.day, OLD);
    assert.equal(Co.usesTiers(dailyBack), false);
    assert.equal(dailyBack.points, 2);
    assert.equal(Co.resumeRound(dailyState, data, NEW), null);
});

test('nabídka na začátku: čtyři obecné otázky za bod a velká Co jsi zač? za 4 body', () => {
    const round = Co.dailyRound(data, NEW);
    const offer = Co.offerFor(round, data);
    assert.deepEqual(offer.map(q => q.id), ['clovek', 'zvire', 'mapa', 'stavba', 'zaco']);
    assert.deepEqual(offer.map(q => q.cost), [1, 1, 1, 1, 4]);
    assert.deepEqual(offer.map(q => q.slot), [1, 1, 2, 2, 3], 'prázdná místa navádějících zaplní obecné');
    // Před Co jsi zač? žádná velká otázka na jméno a žádná otázka druhu
    for (const id of ['pismeno', 'slova', 'pismeno2', 'zena', 'stat']) assert.equal(Co.canAsk(round, id), false, id);
    assert.equal(Co.canAsk(round, 'zaco'), true);
});

test('položená otázka uvolní místo další otázce stejného stupně, Co jsi zač? odemkne velké otázky druhu', () => {
    const item = byName('Albert Einstein');
    let round = withItem(item);
    round = Co.ask(round, 'clovek');
    assert.equal(round.points, 1);
    // Ano na Jsi člověk?: otázky všech osobností, okruhy zmizí, velká zůstává Co jsi zač?
    let offer = Co.offerFor(round, data);
    assert.deepEqual(offer.map(q => q.tier), [1, 1, 2, 2, 3]);
    assert.equal(offer[4].id, 'zaco');
    for (const q of offer) assert.ok(!Nabidka.CATEGORIES.includes(q.id), q.id);
    const leading = offer.filter(q => q.tier === 2).map(q => q.id);
    assert.deepEqual(leading, ['odkud', 'rodiste']);
    round = Co.ask(round, 'odkud');
    assert.equal(round.points, 3);
    offer = Co.offerFor(round, data);
    assert.deepEqual(offer.filter(q => q.tier === 2).map(q => q.id), ['rodiste', 'stoleti'], 'na místo kontinentu přišlo století');
    assert.equal(Co.canAsk(round, 'pismeno'), false, 'velká na jméno až po Co jsi zač?');
    round = Co.ask(round, 'zaco');
    assert.equal(round.points, 7);
    assert.ok(round.revealed);
    offer = Co.offerFor(round, data);
    assert.equal(offer.filter(q => q.tier === 3).length, 1);
    assert.equal(offer.find(q => q.tier === 3).id, 'pismeno');
    round = Co.ask(round, 'pismeno');
    assert.equal(round.points, 11);
    assert.equal(Co.offerFor(round, data).find(q => q.tier === 3).id, 'slova');
    // Kniha: po Co jsi zač? je velká otázka autor, Dílo? Ano odemkne zemi a kontinent
    const book = data.items.find(i => i.kind === 'kniha' && 'autor' in i.a && i.tier === 1);
    let r = askAll(withItem(book), ['clovek', 'zvire', 'mapa', 'dilo']);
    assert.ok(Co.offerFor(r, data).some(q => q.id === 'zeme' && q.cost === 2));
    assert.equal(Co.canAsk(r, 'autor'), false);
    r = Co.ask(r, 'zaco');
    assert.equal(Co.offerFor(r, data).find(q => q.tier === 3).id, 'autor');
    assert.equal(Co.ask(r, 'autor').points, r.points + 4);
});

test('otázky okruhu po Ano jsou jen ty společné všem druhům okruhu (nic neprozradí), Ne na všechno nic neodemkne', () => {
    const PERSON = new Set([...Co.KINDS.fyzik.qs, ...Co.KINDS.fyzik.qs2]);
    for (const kind of Object.keys(Co.KINDS).filter(k => Co.KINDS[k].group === 'osobnost')) {
        const item = data.items.find(i => i.kind === kind && i.tier < 3);
        const round = Co.ask(withItem(item), 'clovek');
        const kindIds = Co.questionsFor(round, data).filter(q => q.kind).map(q => q.id);
        assert.ok(kindIds.length >= 3, `${kind}: ${kindIds}`);
        for (const id of kindIds) assert.ok(PERSON.has(id), `${kind}: ${id} není u všech osobností`);
        for (const id of ['oscar', 'sport', 'titul', 'obor']) assert.ok(!kindIds.includes(id), `${kind}: ${id}`);
    }
    const building = data.items.find(i => i.kind === 'most' && i.tier < 3 && 'stat' in i.a && 'sloh' in i.a && 'delka1000' in i.a && 'mesto' in i.a);
    const afterBuilding = Co.questionsFor(Co.ask(withItem(building), 'stavba'), data).filter(q => q.kind).map(q => q.id);
    assert.ok(afterBuilding.includes('stat') && afterBuilding.includes('sloh'));
    assert.ok(!afterBuilding.includes('delka1000'), 'otázka jen pro mosty až po Co jsi zač?');
    assert.ok(!afterBuilding.includes('mesto') && !afterBuilding.includes('architekt'), 'velké až po Co jsi zač?');
    // Chemický prvek: Ne na všechny okruhy, otázky prvků až po Co jsi zač?
    const element = byName('Vodík');
    const none = askAll(withItem(element), ['clovek', 'zvire', 'mapa', 'dilo', 'jidlo']);
    assert.deepEqual(Co.questionsFor(none, data).filter(q => q.kind), []);
    assert.equal(Co.canAsk(none, 'skupenstvi'), false);
});

test('hra po stupních na 300 věcech: nejvýš 5 otázek a jedna velká, nic položeného ani zbytečného, body podle ceny, přehrání stejné', () => {
    const pool = data.items.filter(item => Co.DAILY_TIERS.includes(item.tier));
    let checked = 0;
    for (let i = 0; i < 300; i++) {
        const item = pool[(i * 7919) % pool.length];
        const rng = core.createSeededRandom(`stupne|${item.q}`);
        let round = withItem(item, H.shiftDay(NEW, i % 40));
        let expected = 0;
        for (let n = 0; n < 25 && !round.done; n++) {
            const offer = Co.offerFor(round, data);
            assert.ok(offer.length <= 5, `${item.n}: ${offer.length} otázek`);
            assert.ok(offer.filter(q => q.tier === 3).length <= 1, `${item.n}: víc velkých`);
            assert.equal(new Set(offer.map(q => q.id)).size, offer.length);
            const settled = Co.settledFor(round, data);
            for (const q of offer) {
                assert.ok(!q.asked && !settled.has(q.id), `${item.n}: ${q.id} položená nebo zbytečná`);
                assert.ok(q.id in item.a || q.id === 'zaco', `${item.n}: ${q.id} bez odpovědi`);
                assert.equal(q.cost, Co.costsOf(round)[q.tier]);
            }
            // Otázky na druh: věc, u které skutečnost nesedí s druhem, odpoví podle druhu (Svým způsobem ano, ale druhem patřím jinam.)
            for (const [id, value] of settled) if (id in item.a) assert.equal(value, Druhy.valueOf(item.a[id]), `${item.n}: závěr ${id}`);
            if (!round.revealed && offer.some(q => q.id !== 'zaco')) assert.ok(offer.some(q => q.id === 'zaco'), `${item.n}: Co jsi zač? v nabídce`);
            if (!offer.length || rng() < 0.12) {
                const other = pool[Math.floor(rng() * pool.length)];
                const before = round.points;
                round = Co.guess(round, other.q);
                if (other.q !== item.q && round.points > before) expected += 1;
                continue;
            }
            const pick = offer[Math.floor(rng() * offer.length)];
            round = Co.ask(round, pick.id);
            expected += pick.cost;
            checked++;
        }
        round = Co.guess(round, item.q);
        assert.equal(round.points, expected, `${item.n}: body`);
        assert.equal(Co.replay(withItem(item, round.day), round.log).points, round.points, `${item.n}: přehrání`);
        assert.equal(Co.replay({ ...withItem(item, round.day), archive: true }, round.log).points, round.points, `${item.n}: archiv`);
    }
    assert.ok(checked > 2000, `položených otázek ${checked}`);
});

test('hra z archivu za 13. 11. a 21. 12. 2026: nová pravidla, nabídka 2× za 1, 2× za 2 a 1× za 4 body', () => {
    for (const day of ['2026-11-13', OLD]) {
        const round = Co.archiveRound(data, day);
        assert.ok(round && round.archive && round.mode === 'daily' && round.day === day);
        const start = Co.offerFor(round, data);
        assert.deepEqual(start.map(q => q.slot), [1, 1, 2, 2, 3], `${day}: pět míst po stupních`);
        assert.deepEqual(start.map(q => q.cost), [1, 1, 1, 1, 4], `${day}: navádějící místa před Co jsi zač? zastoupí obecné`);
        assert.equal(start[4].id, 'zaco');
        const known = Co.ask(round, 'zaco');
        const offer = Co.offerFor(known, data);
        assert.deepEqual(offer.map(q => q.cost), [1, 1, 2, 2, 4], `${day}: po Co jsi zač? 2× za 1, 2× za 2 a 1× za 4 body`);
        assert.ok(offer.every(q => q.cost === Co.TIER_COST[q.tier]));
        // Body podle ceny, výsledek podle nových hranic
        const asked = Co.ask(known, offer[2].id);
        assert.equal(asked.points, 4 + 2);
        const won = Co.guess(asked, round.item.q);
        assert.equal(Co.isMaster(won), true, `${day}: 6 bodů je mistrovská dedukce (do 9)`);
        assert.equal(Co.isBonus(won), true);
        // Hra dne téhož dne (ne z archivu) zůstává po staru: celá nabídka za bod
        if (day === OLD) assert.ok(Co.offerFor(Co.dailyRound(data, day), data).every(q => q.cost === 1));
    }
});

test('hádanky dne do 21. 12. 2026: celá nabídka za bod, zápis i body beze změny (archiv už podle nových pravidel)', () => {
    const round = Co.dailyRound(data, OLD);
    const offer = Co.offerFor(round, data);
    assert.ok(offer.length > 5, 'celá nabídka');
    assert.ok(offer.every(q => q.cost === 1));
    assert.ok(offer.some(q => q.id === 'pismeno'), 'otázka na jméno hned');
    const log = [['q', 'clovek'], ['q', 'zaco'], ['q', 'pismeno'], ['g', data.items[5].q], ['g', round.item.q]];
    for (const day of ['2026-12-20', OLD]) {
        const old = Co.replay(Co.dailyRound(data, day), [['q', 'clovek'], ['q', 'zaco'], ['q', 'pismeno']]);
        assert.equal(old.points, 3, `${day}: otázka za bod`);
        const archived = Co.replay(Co.archiveRound(data, day), [['q', 'clovek'], ['q', 'zaco'], ['q', 'pismeno']]);
        assert.equal(archived.points, 1 + 4 + 4, `${day}: archiv podle nových pravidel`);
    }
    // Uložená hra dne 21. 12. se ukáže se stejnými body a pořadím
    const done = Co.replay(round, log);
    const saved = Co.parse(JSON.parse(JSON.stringify(Co.finish({}, Co.setTime(done, 30000), OLD).state)));
    const shown = Co.doneRound(saved.daily[OLD], data, OLD);
    assert.equal(shown.points, done.points);
    assert.equal(Co.rankValue(shown), Co.rankValue(Co.setTime(done, 30000)));
    // Zápis od 22. 12. s velkou otázkou před Co jsi zač? (nemůže vzniknout) se přehraje bez ní
    const forged = Co.replay(Co.dailyRound(data, NEW), [['q', 'pismeno'], ['q', 'zaco'], ['q', 'pismeno']]);
    assert.equal(forged.points, 8);
    assert.deepEqual(forged.log, [['q', 'zaco'], ['q', 'pismeno']]);
});

test('XP a výsledek: hranice podle sady pravidel kola (do 21. 12. 3 a 8 bodů, od 22. 12. 9 a 20 bodů, od 23. 12. a ve volné hře 12 a 28)', () => {
    assert.deepEqual(Co.LIMITS_OLD, { master: 3, bonus: 8 });
    assert.deepEqual(Co.LIMITS_TIERS, { master: 9, bonus: 20 });
    const item = byName('Praha');
    const won = (day, ids, wrong = 0, mode = 'daily') => {
        let round = withItem(item, day, mode);
        round = askAll(round, ids);
        for (const other of data.items.filter(i => i.q !== item.q).slice(0, wrong)) round = Co.guess(round, other.q);
        return Co.guess(round, item.q);
    };
    // Nová pravidla: zaco (4) + stat (2) + hlavni (1) = 7 bodů → mistrovská dedukce, XP navíc
    const master = won(NEW, ['zaco', 'stat', 'hlavni']);
    assert.equal(master.points, 7);
    assert.ok(Co.isMaster(master) && Co.isBonus(master));
    assert.equal(Co.resultTitle(master), 'Mistrovská dedukce');
    const daily = Co.finish({}, master, NEW);
    assert.equal(daily.xp.total, Co.XP.daily + Co.XP.bonus);
    assert.ok(daily.xp.parts.some(part => part.label === 'za vyřešení do 20 bodů'));
    const good = won(NEW, ['zaco', 'stat', 'hlavni'], 10);
    assert.equal(good.points, 17);
    assert.equal(Co.resultTitle(good), 'Skvělé pátrání');
    assert.equal(Co.finish({}, good, NEW).xp.total, Co.XP.daily + Co.XP.bonus);
    const slow = won(NEW, ['zaco', 'stat', 'hlavni'], 14);
    assert.equal(slow.points, 21);
    assert.equal(Co.resultTitle(slow), 'Vyřešeno');
    assert.equal(Co.finish({}, slow, NEW).xp.total, Co.XP.daily);
    // Stará pravidla beze změny: 9 bodů už bez XP navíc, popisek do 8 bodů
    const old = won(OLD, ['zaco', 'stat', 'hlavni'], 6);
    assert.equal(old.points, 9);
    assert.equal(Co.resultTitle(old), 'Vyřešeno');
    assert.equal(Co.finish({}, old, OLD).xp.total, Co.XP.daily);
    const oldBonus = Co.finish({}, won(OLD, ['zaco']), OLD).xp;
    assert.ok(oldBonus.parts.some(part => part.label === 'za vyřešení do 8 bodů'));
    // Volná hra: ceny a hranice od 23. 12. (6 + 3 + 1 + 5 špatných tipů = 15 bodů, XP navíc do 28)
    const practiceRound = { ...won(NEW, ['zaco', 'stat', 'hlavni'], 5, 'practice'), level: 'medium' };
    assert.equal(practiceRound.points, 15);
    const practice = Co.finish({}, practiceRound, NEW);
    assert.ok(practice.xp.parts.some(part => part.label === 'za vyřešení do 28 bodů'));
    // Hádanka dne od 23. 12.: dražší otázky a otázky na druh, hranice 12 a 28 bodů (simulace v testu níž)
    assert.deepEqual(Co.LIMITS_V2, { master: 12, bonus: 28 });
    const NEXT = '2026-12-23';
    const masterV2 = won(NEXT, ['zaco', 'stat', 'hlavni'], 2);
    assert.equal(masterV2.points, 12);
    assert.equal(Co.resultTitle(masterV2), 'Mistrovská dedukce');
    assert.ok(Co.finish({}, masterV2, NEXT).xp.parts.some(part => part.label === 'za vyřešení do 28 bodů'));
    const goodV2 = won(NEXT, ['zaco', 'stat', 'hlavni'], 3);
    assert.equal(Co.resultTitle(goodV2), 'Skvělé pátrání');
    const slowV2 = won(NEXT, ['zaco', 'stat', 'hlavni'], 19);
    assert.equal(slowV2.points, 29);
    assert.equal(Co.resultTitle(slowV2), 'Vyřešeno');
    assert.equal(Co.finish({}, slowV2, NEXT).xp.total, Co.XP.daily);
});

test('řádek na záložce Dnes počítá rozehranou hru podle ceny otázek', () => {
    let round = Co.dailyRound(data, NEW);
    round = askAll(round, ['clovek', 'zaco']);
    round = Co.guessText(round, 'Eduard Bass');
    assert.equal(round.points, 6);
    const view = Co.homeView(Co.savePlay(Co.parse({}), round), NEW);
    assert.match(view.text, /Rozehráno · 6\u00a0bodů/);
    assert.equal(Co.logPoints(round.log, { day: NEW, q: round.item.q }), 6);
    assert.equal(Co.logPoints(round.log, { day: OLD, q: round.item.q }), 3);
});

// Zkušený simulovaný hráč: zná všechny věci hry dne, ptá se otázkou s nejvíc informace na bod a tipuje, když zbudou nejvýš 3 věci
const simulate = (items, day) => {
    const pool = data.items.filter(item => Co.DAILY_TIERS.includes(item.tier));
    const keys = new Map();
    const key = (item, id) => {
        const k = `${item.q}|${id}`;
        if (!keys.has(k)) keys.set(k, id === 'zaco' ? item.kind : (id in item.a ? Co.answerText(item, id) : null));
        return keys.get(k);
    };
    return items.map(item => {
        let round = withItem(item, day);
        let cand = pool;
        for (let step = 0; step < 60 && !round.done; step++) {
            const offer = Co.offerFor(round, data);
            let best = null;
            for (const q of cand.length > 3 ? offer : []) {
                const groups = new Map();
                let wild = 0;
                for (const c of cand) { const a = key(c, q.id); if (a === null) wild++; else groups.set(a, (groups.get(a) || 0) + 1); }
                let left = 0;
                for (const n of groups.values()) left += (n + wild) * n / cand.length;
                const bits = Math.log2(cand.length / Math.max(1, left));
                if (bits > 0.05 && (!best || bits / q.cost > best.value)) best = { id: q.id, value: bits / q.cost };
            }
            if (!best) {
                for (const c of [...cand].sort((a, b) => a.tier - b.tier).slice(0, 30)) { round = Co.guess(round, c.q); if (round.done) break; }
                if (!round.done) round = Co.guess(round, item.q);
                break;
            }
            round = Co.ask(round, best.id);
            const answer = key(item, best.id);
            cand = cand.filter(c => c === item || key(c, best.id) === null || key(c, best.id) === answer);
        }
        return round.points;
    });
};

test('simulace: nové hranice výsledku odpovídají starým (body asi 3× vyšší, od 23. 12. ještě asi 1,3×, XP navíc ve stejné části rozdělení)', () => {
    const pool = data.items.filter(item => Co.DAILY_TIERS.includes(item.tier));
    const items = Array.from({ length: 60 }, (_, i) => pool[(i * 7919) % pool.length]);
    const old = simulate(items, OLD);
    const tiers = simulate(items, NEW);
    const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
    const share = (list, limit) => list.filter(points => points <= limit).length / list.length;
    const ratio = mean(tiers) / mean(old);
    console.log(`Simulace 60 věcí: průměr ${mean(old).toFixed(1)} → ${mean(tiers).toFixed(1)} bodu (${ratio.toFixed(1)}×), mistrovská ${(share(old, Co.LIMITS_OLD.master) * 100).toFixed(0)} % → ${(share(tiers, Co.LIMITS_TIERS.master) * 100).toFixed(0)} %, XP navíc ${(share(old, Co.LIMITS_OLD.bonus) * 100).toFixed(0)} % → ${(share(tiers, Co.LIMITS_TIERS.bonus) * 100).toFixed(0)} %`);
    assert.ok(ratio > 2.2 && ratio < 3.8, `poměr bodů ${ratio}`);
    assert.ok(Math.abs(share(old, Co.LIMITS_OLD.master) - share(tiers, Co.LIMITS_TIERS.master)) < 0.3, 'mistrovská dedukce zhruba stejně často');
    assert.ok(share(tiers, Co.LIMITS_TIERS.bonus) >= 0.9, 'XP navíc má zkušený hráč skoro vždy, jako dřív');
    // Dražší otázky od 23. 12. 2026 (navádějící 3, velká 6) a levné otázky na druh: body asi 1,3× vyšší, hranice 12 a 28 ve stejné
    // části rozdělení (bez otázek na druh to bylo 1,5× a hranice 14 a 30)
    const v2 = simulate(items, '2026-12-23');
    const ratioV2 = mean(v2) / mean(tiers);
    console.log(`Simulace dražších otázek: průměr ${mean(tiers).toFixed(1)} → ${mean(v2).toFixed(1)} bodu (${ratioV2.toFixed(2)}×), mistrovská ${(share(tiers, Co.LIMITS_TIERS.master) * 100).toFixed(0)} % → ${(share(v2, Co.LIMITS_V2.master) * 100).toFixed(0)} %, XP navíc ${(share(v2, Co.LIMITS_V2.bonus) * 100).toFixed(0)} %`);
    assert.ok(ratioV2 > 1.2 && ratioV2 < 1.9, `poměr bodů ${ratioV2}`);
    // Hranice 12 je mezi zkušeným hráčem (otázky na druh mu pomohou víc, mistrovská dedukce o něco častěji) a hráčem, který volí
    // náhodně mezi dobrými otázkami (o něco méně často), docs/sovicka/74-hadej-stupne.md
    assert.ok(Math.abs(share(tiers, Co.LIMITS_TIERS.master) - share(v2, Co.LIMITS_V2.master)) < 0.25, 'mistrovská dedukce zhruba stejně často');
    assert.ok(share(v2, Co.LIMITS_V2.bonus) >= 0.9, 'XP navíc má zkušený hráč skoro vždy');
});
