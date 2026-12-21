// Hádej, co jsem: další otázky od hádanky 22. 12. 2026 (přání hráče 21. 12. 2026: víc typů otázek). Odpovědi spočítal
// scripts/hadej-co-otazky.mjs (scripts/lib/hadej-co-dalsi.mjs) jen z dat témat a z odpovědí věci. Test je ověřuje znovu přímo proti
// datům témat (každá odpověď musí být pravdivá, hodnoty u prahu se nenabízejí), proti ostatním odpovědím věci a na známých
// příkladech. Dále: otázky patří ke správným druhům, mají stupeň, krátký štítek a jsou jen v sadě od 22. 12. 2026.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Co = require('../hadej-co.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const data = Co.prepare(read('data/hadej-co.json'));
const byName = (name) => data.items.find(item => item.n === name);
const topics = {};
const topic = (name) => topics[name] || (topics[name] = read(`data/${name}.json`).items);
const index = (name, filter = () => true) => new Map(topic(name).filter(filter).map(item => [item.q, item]));
const zemepis = index('zemepis');
const buildingSources = [
    index('architektura', item => ['stavby', 'hrady', 'mosty', 'mrakodrapy'].includes(item.c)),
    index('zemepis', item => item.c === 'stavba'), index('sport', item => item.c === 'sportoviste')
];
const buildingOf = (q) => buildingSources.map(map => map.get(q)).find(Boolean);
const persons = new Map();
for (const name of ['historie', 'film', 'hudba', 'literatura', 'fyzika', 'chemie', 'sport', 'umeni', 'technika', 'biologie', 'jidlo', 'architektura', 'zemepis']) {
    for (const item of topic(name)) if (item.f && Number.isInteger(item.f.born) && !persons.has(item.q)) persons.set(item.q, item);
}
const gameByQ = new Map(data.items.map(item => [item.q, item]));

const NEW = ['jih', 'tropy', 'praha', 'pred1500', 'vekUmrti', 'zimni', 'zenaAutor', 'autorZije', 'rezieZije', 'obrazM2', 'naVysku', 'dilu100',
    'ohrozeni', 'selma', 'pevec', 'piti', 'hustota', 'radioaktivni', 'perioda'];
const withAnswer = (id, kinds) => data.items.filter(item => id in item.a && (!kinds || kinds.includes(item.kind)));

test('nové otázky: stupeň, text, krátký štítek, jen v sadě od 22. 12. 2026 a patří k druhům z modulu', async () => {
    const { MORE } = await import('../scripts/lib/hadej-co-dalsi.mjs');
    const CoUi = require('../hadej-co-ui.js');
    for (const id of NEW) {
        assert.ok(Co.QUESTIONS[id], id);
        assert.ok(MORE[id], `${id} chybí v MORE`);
        assert.ok([1, 2].includes(Co.tierOf(id)), `${id}: obecná nebo navádějící`);
        assert.ok(CoUi.SHORT[id], `${id}: krátký štítek`);
        assert.ok(!Co.GENERAL_ALL.includes(id));
        for (const kind of Object.keys(Co.KINDS)) assert.ok(!Co.KINDS[kind].qs.includes(id), `${id} v původní sadě ${kind}`);
    }
    for (const [id, kinds] of Object.entries(MORE)) for (const kind of kinds) assert.ok(Co.KINDS[kind].qs2.includes(id), `${kind}.${id}`);
    for (const item of data.items) {
        for (const id of NEW) if (id in item.a) assert.ok(MORE[id].includes(item.kind), `${item.n}: ${id} u druhu ${item.kind}`);
    }
    // Stará hádanka dne (21. 12. 2026) je nemá, nová (22. 12. 2026) a archiv ano
    const lev = byName('Lev');
    const base = { ...Co.dailyRound(data, '2026-12-21'), item: lev };
    const ids = (round) => Co.questionsFor(Co.ask(round, 'zaco')).map(q => q.id);
    assert.ok(!ids(base).includes('selma'));
    assert.ok(ids({ ...base, day: '2026-12-22' }).includes('selma'));
    assert.ok(ids({ ...base, archive: true }).includes('ohrozeni'));
});

test('polokoule a tropy podle souřadnic z dat témat (s okrajem), Praha podle města, stavby před rokem 1500 podle století', () => {
    let count = 0;
    for (const item of data.items.filter(it => 'jih' in it.a || 'tropy' in it.a)) {
        const src = ['mesto', 'hora', 'jezero', 'ostrov'].includes(item.kind) ? zemepis.get(item.q) : buildingOf(item.q);
        assert.ok(src && Number.isFinite(src.la), `${item.n}: souřadnice`);
        if ('jih' in item.a) {
            assert.equal(item.a.jih, src.la < 0 ? 1 : 0, `${item.n}: jih ${src.la}`);
            assert.ok(Math.abs(src.la) > 0.1, `${item.n}: u rovníku`);
        }
        if ('tropy' in item.a) {
            assert.equal(item.a.tropy, Math.abs(src.la) < 23.44 ? 1 : 0, `${item.n}: tropy ${src.la}`);
            assert.ok(Math.abs(Math.abs(src.la) - 23.44) > 0.1, `${item.n}: u obratníku`);
        }
        if (item.a.jih === 1 || item.a.tropy === 1) assert.equal(item.a.evropa, 0, `${item.n}: v Evropě`);
        count++;
    }
    assert.ok(count > 2000, `míst a staveb ${count}`);
    for (const item of withAnswer('praha')) {
        if (item.a.praha === 1) assert.ok(item.a.mesto === 'Praha' && item.a.stat === 'Česko', item.n);
        else assert.ok(item.a.mesto ? item.a.mesto !== 'Praha' : item.a.stat !== 'Česko', item.n);
    }
    for (const item of withAnswer('pred1500')) {
        if (Number.isInteger(item.a.stoletiDila)) assert.equal(item.a.pred1500, item.a.stoletiDila <= 15 ? 1 : 0, item.n);
        else assert.ok(item.a.pred1500 === 0 && item.a.stari === 0, item.n);
    }
    assert.ok(withAnswer('praha').filter(item => item.a.praha === 1).length >= 50);
});

test('osobnosti: věk při úmrtí z roků v datech témat sedí s věkem 50 a 80 let, zimní sport podle štítku sportovců', () => {
    const sportovci = index('sport', item => item.c === 'sportovci');
    for (const item of withAnswer('vekUmrti')) {
        const v = item.a.vekUmrti;
        if (v === 'zije') { assert.equal(item.a.dnes, 1, item.n); continue; }
        assert.equal(item.a.dnes, 0, item.n);
        const src = persons.get(item.q);
        const low = src.f.died - src.f.born - 1;
        const high = src.f.died - src.f.born;
        assert.ok(low >= v && high <= v + 9, `${item.n}: ${src.f.born} až ${src.f.died}, odpověď ${v}`);
        if (v >= 60) assert.equal(item.a.vek50, 1, item.n);
        if (v <= 40) assert.equal(item.a.vek50, 0, item.n);
        if (v >= 90) assert.equal(item.a.vek80, 1, item.n);
        if (v <= 70) assert.equal(item.a.vek80, 0, item.n);
    }
    assert.ok(withAnswer('vekUmrti').length > 4000);
    for (const item of withAnswer('zimni')) {
        const src = sportovci.get(item.q);
        assert.equal(item.a.zimni, (src.g || []).includes('zimni-sporty') ? 1 : 0, item.n);
        // Všichni sportovci stejného sportu mají stejnou odpověď
        for (const other of sportovci.values()) if (other.f.sport === src.f.sport) assert.equal((other.g || []).includes('zimni-sporty'), item.a.zimni === 1, other.n);
    }
});

test('díla: autor a režie (žena, žije) podle osobností v datech, rozměry obrazů, díly seriálů', () => {
    const books = index('literatura', item => item.c === 'dila');
    for (const item of withAnswer('zenaAutor').concat(withAnswer('autorZije'))) {
        const src = books.get(item.q);
        const author = persons.get(src.f.byq);
        assert.ok(author && author.n && src.f.by === item.a.autor, `${item.n}: autor`);
        if ('zenaAutor' in item.a) assert.equal(item.a.zenaAutor, author.sx === 'f' ? 1 : 0, item.n);
        if ('autorZije' in item.a) {
            const game = gameByQ.get(src.f.byq);
            if (item.a.autorZije === 1) assert.ok(game && game.a.dnes === 1, `${item.n}: ${author.n} žije`);
            else assert.ok((game && game.a.dnes === 0) || Number.isInteger(author.f.died), `${item.n}: ${author.n} nežije`);
        }
    }
    const films = index('film');
    for (const item of withAnswer('rezieZije')) {
        const src = films.get(item.q);
        assert.equal(src.f.dir.length, 1, item.n);
        const game = gameByQ.get(src.f.dirq);
        if (item.a.rezieZije === 1) assert.ok(game && game.a.dnes === 1, item.n);
        else assert.ok((game && game.a.dnes === 0) || Number.isInteger(persons.get(src.f.dirq).f.died), item.n);
    }
    const paintings = index('umeni', item => item.c === 'obrazy');
    for (const item of withAnswer('naVysku')) {
        const [h, w] = paintings.get(item.q).f.cm;
        assert.ok(item.a.naVysku === 'v' ? h > w * 1.05 : w > h * 1.05, item.n);
    }
    for (const item of withAnswer('obrazM2')) {
        const m2 = paintings.get(item.q).f.m2;
        assert.ok(Math.abs(m2 - 1) > 0.1 && item.a.obrazM2 === (m2 > 1 ? 1 : 0), item.n);
    }
    const series = index('film', item => item.c === 'serialy');
    for (const item of withAnswer('dilu100')) {
        const src = series.get(item.q);
        assert.ok(Number.isInteger(src.f.end) && Math.abs(src.f.eps - 100) > 10 && item.a.dilu100 === (src.f.eps > 100 ? 1 : 0), item.n);
    }
});

test('zvířata, jídla, prvky a jezera: červený seznam, řád, nápoje, hustota, radioaktivita, perioda, rozloha a výška', () => {
    const bio = index('biologie');
    for (const item of withAnswer('ohrozeni')) {
        const iucn = bio.get(item.q).f.iucn;
        assert.equal(item.a.ohrozeni, iucn, item.n);
        if ('ohrozeny' in item.a) assert.equal(item.a.ohrozeny, ['VU', 'EN', 'CR'].includes(iucn) ? 1 : 0, item.n);
        assert.equal(item.a.dnes, iucn === 'EX' ? 0 : 1, item.n);
        assert.ok(Co.answerText(item, 'ohrozeni').startsWith('Můj druh'), item.n);
    }
    for (const item of withAnswer('selma')) assert.equal(item.a.selma, item.a.rad === 'šelmy' ? 1 : 0, item.n);
    for (const item of withAnswer('pevec')) assert.equal(item.a.pevec, item.a.rad === 'pěvci' ? 1 : 0, item.n);
    for (const item of data.items.filter(it => it.group === 'jidlo')) assert.equal(item.a.piti, ['napoj', 'alkohol'].includes(item.kind) ? 1 : 0, item.n);
    const chem = index('chemie', item => item.c === 'prvky');
    const PERIOD_START = [1, 3, 11, 19, 37, 55, 87, 119];
    for (const item of data.items.filter(it => it.kind === 'prvek')) {
        const f = chem.get(item.q).f;
        assert.ok(f.z >= PERIOD_START[item.a.perioda - 1] && f.z < PERIOD_START[item.a.perioda], `${item.n}: perioda ${item.a.perioda}`);
        if (f.z === 83) assert.ok(!('radioaktivni' in item.a), 'bismut');
        else assert.equal(item.a.radioaktivni, [43, 61].includes(f.z) || f.z >= 84 ? 1 : 0, item.n);
        if ('hustota' in item.a) {
            if (item.a.skupenstvi === 'plyn') assert.equal(item.a.hustota, 0, item.n);
            else assert.ok(Math.abs(f.dens - 1) > 0.1 && item.a.hustota === (f.dens > 1 ? 1 : 0), item.n);
        }
    }
    for (const item of withAnswer('rozloha1000', ['jezero'])) {
        const area = zemepis.get(item.q).f.area;
        assert.ok(Math.abs(area - 1000) > 100 && item.a.rozloha1000 === (area > 1000 ? 1 : 0), item.n);
    }
    for (const item of withAnswer('vyska500', ['jezero'])) {
        const elev = zemepis.get(item.q).f.elev;
        assert.ok(Math.abs(elev - 500) > 30 && item.a.vyska500 === (elev > 500 ? 1 : 0), item.n);
    }
});

test('známé příklady a texty odpovědí', () => {
    const check = (name, expected) => {
        const item = byName(name);
        assert.ok(item, `${name} chybí ve hře`);
        for (const [id, text] of Object.entries(expected)) assert.equal(Co.answerText(item, id), text, `${name}: ${id}`);
    };
    check('Mona Lisa', { naVysku: 'Na výšku.', obrazM2: 'Ne.' });
    check('Guernica', { naVysku: 'Na šířku.', obrazM2: 'Ano.' });
    check('Jaromír Jágr', { zimni: 'Ano.', vekUmrti: 'Pořád žiju.' });
    check('Lionel Messi', { zimni: 'Ne.' });
    check('Napoleon Bonaparte', { vekUmrti: 'Od 50 do 59 let.' });
    check('Albert Einstein', { vekUmrti: 'Od 70 do 79 let.' });
    check('Lev', { selma: 'Ano.', ohrozeni: 'Můj druh je zranitelný.' });
    check('Vrabec domácí', { pevec: 'Ano.' });
    check('Rtuť', { hustota: 'Ano.', radioaktivni: 'Ne.', perioda: 'V 6. periodě.' });
    check('Kyslík', { hustota: 'Ne.', perioda: 'Ve 2. periodě.' });
    check('Uran', { radioaktivni: 'Ano.', perioda: 'V 7. periodě.' });
    check('Karlův most', { praha: 'Ano.', pred1500: 'Ano.', jih: 'Ne.', tropy: 'Ne.' });
    check('Eiffelova věž', { praha: 'Ne.', pred1500: 'Ne.' });
    check('Titicaca', { jih: 'Ano.', tropy: 'Ano.', rozloha1000: 'Ano.', vyska500: 'Ano.' });
    check('Sydney', { jih: 'Ano.', tropy: 'Ne.' });
    check('Pýcha a předsudek', { zenaAutor: 'Ano.', autorZije: 'Ne.' });
    check('Titanic', { rezieZije: 'Ano.' });
    check('Hra o trůny', { dilu100: 'Ne.' });
    check('Mojito', { piti: 'Ano.' });
    check('Pizza', { piti: 'Ne.' });
    assert.ok(!('radioaktivni' in byName('Bismut').a));
    for (const id of NEW) for (const item of withAnswer(id)) assert.match(Co.answerText(item, id), /^[A-ZČŘŠŽÚŮÝÁÉÍ0-9].*\.$/u, `${item.n}: ${id}`);
});
