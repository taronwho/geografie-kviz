// Hádej, kde jsem: nápovědy od hádanky 23. 12. 2026 (hadej-kde-napovedy.js, hadej-kde.js, přání hráče 22. 12. 2026): víc druhů
// nápověd po stupních od obecných ke konkrétním, pořadí podle semínka kola, nápovědy podle toho, co hráč ví z nápověd a tipů
// (zbytečné se přeskočí), poctivá karta tipu na stát (bez vzdálenosti uvnitř, jinak od středu státu, sousední stát).
// Hádanky dne do 22. 12. 2026 a jejich archiv mají nápovědy beze změny. Popis: docs/sovicka/66-hadej.md.
// Pravidla do 25. 12. 2026 (hádanka dne 24. 12. 2026, mode a day níž), od 26. 12. 2026 je hlídá tests/hadej-kde-revize.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const core = require('../quiz-core.js');
const H = require('../hadej.js');
const Kde = require('../hadej-kde.js');
const KdeUi = require('../hadej-kde-ui.js');
const Napovedy = require('../hadej-kde-napovedy.js');

const OLD = { mode: 'daily', day: '2026-12-24' };
const ROOT = path.join(__dirname, '..');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-kde.json'), 'utf8'));
const data = Kde.prepare(raw);
const byName = (name, kind) => data.items.find(item => item.n === name && (!kind || item.k === kind));
const pool = data.items.filter(item => item.t > 0);
const SEEDS = ['', 'a', 'b', 'hadej-kde|2026-12-23', 'q17'];
const sha = (value) => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const CONTINENT = /^Ležím v (Evropě|Asii|Africe|Severní Americe|Jižní Americe|Austrálii a Oceánii|Antarktidě)/;
const LOCATION = /polokouli|poledníku|obratník|polárním kruhem|rovnoběžkou|než Praha\./;
const STATE = /^Ležím ve státě |^Moje hlavní město začíná/;
const NAME = /^Moje jméno /;
const hard = (hints) => {
    const at = (re) => hints.findIndex(hint => re.test(hint));
    const last = (re) => hints.reduce((found, hint, index) => (re.test(hint) ? index : found), -1);
    return { continent: at(CONTINENT), lastLocation: last(LOCATION), state: at(STATE), prague: at(/^Od Prahy /), firstName: at(NAME) };
};
const roundOf = (name, kind, seed) => Kde.newRound({ item: byName(name, kind), ...OLD, seed, data });
const guessAll = (round, names) => names.reduce((r, [name, kind]) => Kde.guess(r, byName(name, kind).q, data), round);
const visible = (round) => [...Kde.hintList(round), ...Napovedy.reveal(round.plan, Kde.START_HINTS, round.learned).rest];

test('hádanky dne do 22. 12. 2026 a jejich archiv: nápovědy, pořadí i přibývání beze změny', () => {
    // Otisky výstupu před změnou (22. 12. 2026): všechna místa po staru a hádanky dne 13. 11. až 22. 12. 2026
    assert.equal(sha(data.items.map(item => [item.q, Kde.hintsFor(item, data, false)])), '594b3c67987dbfae8d0477cca105af7935b7848558538f11939a3f91284292ee');
    const days = Array.from({ length: 40 }, (_, i) => H.shiftDay('2026-11-13', i));
    assert.equal(days[days.length - 1], '2026-12-22');
    assert.equal(sha(days.map(day => { const round = Kde.dailyRound(data, day); return [day, round.item.q, round.hints]; })), '78c56509600b083e832e318c820b9d67db52a713a03ec55c1da97bda5e5b4c7e');
    for (const day of ['2026-12-22', '2026-11-30']) {
        let round = Kde.dailyRound(data, day);
        assert.ok(!Kde.planned(round) && !round.plan, `${day}: bez plánu`);
        for (const archive of [false, true]) assert.ok(!Kde.planned({ ...round, archive }));
        const far = data.cities.filter(city => city.co !== round.item.co && city.q !== round.item.q && city.q !== round.item.co).slice(0, 3);
        for (const [index, city] of far.entries()) {
            round = Kde.guess(round, city.q, data);
            assert.equal(Kde.shownHints(round), Math.min(round.hints.length, Kde.START_HINTS + index + 1));
            assert.deepEqual(Kde.hintList(round), round.hints.slice(0, Kde.shownHints(round)));
            assert.equal(Kde.hintsTotal(round), round.hints.length);
        }
    }
    // Od 23. 12. 2026 plán, ve volné hře hned
    assert.ok(Kde.planned(Kde.dailyRound(data, '2026-12-23')));
    assert.ok(Kde.planned(Kde.practiceRound(data, 'medium', 'x')));
});

test('plán nápověd: všechna místa a několik semínek, pevná pravidla pořadí, nejvýš 13, bez zbytečných a bez jména', () => {
    let differ = 0;
    for (const item of pool) {
        const name = core.normalizeAnswer(item.n);
        const orders = [];
        for (const seed of SEEDS) {
            const plan = Kde.newRound({ item, ...OLD, seed, data }).plan;
            const hints = plan.map(hint => hint.text);
            const label = `${item.n} (${seed}): ${hints.join(' / ')}`;
            assert.deepEqual(Kde.hintsFor(item, data, true, seed), hints, `${label}: stejné při opakování`);
            assert.ok(hints.length >= 6 && hints.length <= Napovedy.MAX_HINTS, `${label}: ${hints.length} nápověd`);
            assert.match(hints[0], /^Jsem [^ .]+( [^ .]+)*\.$/, label);
            const at = hard(hints);
            assert.ok(at.continent >= 2, `${label}: kontinent až po menších nápovědách`);
            assert.ok(at.lastLocation < at.continent, `${label}: polokoule, pásmo, rovnoběžky a strana od Prahy před kontinentem`);
            if (at.prague >= 0) assert.ok(at.prague < at.continent, `${label}: vzdálenost od Prahy před kontinentem`);
            if (at.state >= 0) assert.ok(at.continent < at.state, `${label}: stát po kontinentu`);
            assert.ok(hints.slice(at.firstName).every(hint => NAME.test(hint)), `${label}: jméno až na konci`);
            for (const hint of hints) {
                assert.match(hint, /\.$/, label);
                assert.ok(!hint.includes('…') && !hint.includes('...') && !hint.includes(';') && !/undefined|NaN|null/.test(hint), label);
                if (name.length >= 3) assert.ok(!` ${core.normalizeAnswer(hint)} `.includes(` ${name} `), `${label}: jméno v nápovědě ${hint}`);
            }
            assert.equal(new Set(hints).size, hints.length, `${label}: opakovaná nápověda`);
            // Plán je bez zbytečných: když se odhalí všechno, nic se nepřeskočí a texty sedí
            assert.deepEqual(Napovedy.reveal(plan, plan.length, []).open, hints, `${label}: zbytečná nápověda v plánu`);
            orders.push(hints.join('|'));
        }
        if (new Set(orders).size > 1) differ++;
    }
    assert.ok(differ / pool.length > 0.95, `semínko mění pořadí nebo výběr: ${differ} z ${pool.length}`);
});

test('nápovědy sedí s daty: Paříž, Praha, Sydney, Quito, Rusko, Česko, Mount Everest, Bajkal, Eiffelova věž, dva kontinenty, ostrov', () => {
    const all = (name, kind) => new Set(SEEDS.flatMap(seed => Kde.hintsFor(byName(name, kind), data, true, seed)));
    const has = (set, re) => [...set].some(hint => re.test(hint));
    const paris = all('Paříž', 'mesto');
    for (const hint of ['Ležím ve státě Francie.', 'Ležím na severní polokouli, východně od nultého poledníku.', 'Ležím mezi obratníkem a polárním kruhem.',
        'Ležím mezi 40. a 50. rovnoběžkou severní šířky.', 'Ležím v Evropě.', 'Ležím v západní Evropě.', 'Mám asi 2,1\u00a0milionu obyvatel.']) assert.ok(paris.has(hint), hint);
    assert.ok(has(paris, /^Ležím (jižněji a )?západněji než Praha\.$/), 'Paříž jižněji a západněji než Praha');
    assert.ok(!has(paris, /jižní polokouli|západně od nultého|severněji|východněji/));
    const praha = all('Praha', 'mesto');
    assert.ok(!has(praha, /^Od Prahy|než Praha/), 'Praha bez vzdálenosti a strany od sebe');
    assert.ok(praha.has('Ležím ve střední Evropě.') && praha.has('Ležím ve státě Česko.'));
    assert.ok(!has(praha, /Nejsem hlavní město/));
    const sydney = all('Sydney');
    for (const hint of ['Ležím mezi 30. a 40. rovnoběžkou jižní šířky.', 'Ležím v Austrálii a Oceánii.', 'Ležím ve státě Austrálie.', 'Nejsem hlavní město státu.']) assert.ok(sydney.has(hint), hint);
    assert.ok(has(sydney, /^Ležím na jižní polokouli, východně od nultého poledníku\.$/));
    assert.ok(!has(sydney, /severní/));
    // Quito leží 0,2° od rovníku: polokoule jen západně od poledníku, bez rovnoběžek
    const quito = all('Quito');
    assert.ok(quito.has('Ležím západně od nultého poledníku.') && quito.has('Ležím v tropech, mezi obratníky.'));
    assert.ok(!has(quito, /severní|jižní polokouli|rovnoběžkou/));
    const russia = all('Rusko', 'stat');
    assert.ok(russia.has('Ležím v Evropě i v Asii.') && russia.has('Moje hlavní město začíná na M.'));
    assert.ok(!has(russia, LOCATION) && !has(russia, /^Ležím ve (východní|severní)/), 'stát přes dva kontinenty bez části kontinentu');
    const czechia = all('Česko', 'stat');
    assert.ok(!has(czechia, /^Od Prahy|Českem|než Česko/), 'Česko bez vzdálenosti od Prahy a srovnání se sebou');
    assert.ok(czechia.has('Ležím ve střední Evropě.') && czechia.has('Nemám přístup k moři.') && czechia.has('Jsem členem Evropské unie.'));
    for (const hint of [...czechia].filter(h => /^Jeden z mých sousedů je /.test(h))) assert.match(hint, /je (Německo|Polsko|Rakousko|Slovensko)\.$/);
    assert.ok(all('Mount Everest').has('Můj vrchol je 8\u00a0849\u00a0m nad mořem.'));
    const baikal = all('Bajkal');
    for (const hint of ['Ležím mezi 50. a 60. rovnoběžkou severní šířky.', 'Ležím v severní Asii.', 'Ležím ve státě Rusko.']) assert.ok(baikal.has(hint), hint);
    assert.ok(has(baikal, /^Ležím (severněji a )?východněji než Praha\.$/));
    const eiffel = all('Eiffelova věž');
    assert.ok(eiffel.has('Stojím v hlavním městě státu.') && eiffel.has('Ležím ve státě Francie.'));
    assert.ok(has(eiffel, /^Stát, ve kterém stojím, /) || has(eiffel, /^Ležím v západní Evropě\.$/));
    // Dva kontinenty: Istanbul v Evropě, Egypt v Africe i v Asii
    assert.ok(all('Istanbul').has('Ležím v Evropě.'));
    assert.ok(all('Egypt', 'stat').has('Ležím v Africe i v Asii.'));
    // Ostrov přes nultý poledník podle obrysu: Velká Británie jen severní polokoule, západněji než Praha
    const britain = all('Velká Británie');
    assert.ok(britain.has('Ležím na severní polokouli.') && britain.has('Ležím západněji než Praha.'));
    assert.ok(!has(britain, /poledníku|severněji|jižněji/));
    // Ostrov přes 180. poledník: bez východu a západu
    assert.ok(!has(all('Wrangelův ostrov'), /poledníku/));
});

test('znalost z tipu na stát: Německo skryje Evropu, část kontinentu, písmeno státu, stát a polokouli, Brazílie polokouli nechá', () => {
    for (const seed of SEEDS) {
        const before = roundOf('Mnichov', 'mesto', seed);
        const open = Kde.hintList(before);
        const round = Kde.guess(before, byName('Německo', 'stat').q, data);
        const [entry] = Kde.guesses(round, data);
        assert.equal(entry.inside, 'stat');
        const known = Kde.knowledgeOf(round);
        assert.ok(known.state && known.continent && known.region);
        const after = visible(round);
        assert.deepEqual(after.slice(0, open.length), open, 'odhalené nápovědy zůstanou');
        const fresh = after.slice(open.length);
        assert.ok(!fresh.some(hint => CONTINENT.test(hint) || /^Stát, ve kterém|^Ležím ve státě|ve střední Evropě|polokouli|obratníkem/.test(hint)), `${seed}: ${fresh.join(' / ')}`);
        assert.ok(fresh.some(hint => NAME.test(hint)) && fresh.some(hint => /^Mám asi |m nad mořem/.test(hint)), 'čísla a jméno zůstanou');
        assert.equal(Kde.shownHints(round), open.length + 1, 'po tipu přibude jedna nápověda');
        assert.equal(Kde.hintsTotal(round), Kde.shownHints(round) + Kde.hintsLeft(round));
        assert.ok(Kde.hintsTotal(round) < round.plan.length, 'méně nápověd, které mají smysl');
    }
    // Brazílie leží přes rovník: jižní polokoule zůstane, západ od poledníku plyne ze státu
    const seed = SEEDS.find(s => { const r = roundOf('Manaus', 'mesto', s); return r.hints.slice(Kde.START_HINTS).some(h => /jižní polokouli/.test(h)); });
    assert.ok(seed !== undefined);
    const brazil = Kde.guess(roundOf('Manaus', 'mesto', seed), byName('Brazílie', 'stat').q, data);
    assert.ok(Kde.knowledgeOf(brazil).state);
    assert.ok(visible(brazil).includes('Ležím na jižní polokouli.'), visible(brazil).join(' / '));
    assert.ok(!visible(brazil).some(hint => /západně od nultého poledníku|Ležím v Jižní Americe/.test(hint)));
    // Rusko kontinent místa neprozradí (Evropa i Asie), Francie s místem v Evropě ano
    const moscow = Kde.guess(roundOf('Moskva', 'mesto', 'a'), byName('Rusko', 'stat').q, data);
    assert.ok(Kde.knowledgeOf(moscow).state && !Kde.knowledgeOf(moscow).continent);
    assert.ok(visible(moscow).includes('Ležím v Evropě.'));
});

test('znalost z tipu: kontinent jen bez jiného kontinentu v okolí, daleký tip dá jen oblast, polokoule z kruhu kolem tipu', () => {
    const vienna = Kde.guess(roundOf('Mnichov', 'mesto', 'b'), byName('Vídeň', 'mesto').q, data);
    const known = Kde.knowledgeOf(vienna);
    assert.ok(known.continent && !known.state, 'Vídeň 350 km od Mnichova: Evropa');
    assert.ok(Napovedy.within(known.lat, [[0, 90]]) && Napovedy.within(known.lon, [[0, 180]]), 'severní a východní polokoule');
    assert.ok(!visible(vienna).slice(Kde.hintList(roundOf('Mnichov', 'mesto', 'b')).length).some(hint => CONTINENT.test(hint) || /polokouli|obratníkem/.test(hint)));
    // Daleký tip: od 23. 12. 2026 jen oblast z mezikruží kolem tipu (hadej-kde-oblast.js), kontinent ne (Evropa, Afrika i Amerika)
    const tokyo = Kde.guess(roundOf('Mnichov', 'mesto', 'b'), byName('Tokio', 'mesto').q, data);
    assert.ok(!Kde.knowledgeOf(tokyo).continent);
    assert.equal(tokyo.learned.length, 1);
    assert.deepEqual(Object.keys(tokyo.learned[0]).sort(), ['lat', 'lon'], 'daleký tip dá jen šířku a délku oblasti');
    const munich = byName('Mnichov', 'mesto');
    assert.ok(Napovedy.within([[munich.la, munich.la]], tokyo.learned[0].lat) && Napovedy.within([[munich.lo, munich.lo]], tokyo.learned[0].lon), 'Mnichov v oblasti');
    // Istanbul 210 km od Edirne: v okolí je Asie, kontinent se neprozradí
    const edirne = byName('Edirne');
    assert.ok(edirne && core.distanceKm(edirne, byName('Istanbul')) < 300);
    const istanbul = Kde.guess(Kde.newRound({ item: edirne, ...OLD, seed: 'a', data }), byName('Istanbul').q, data);
    assert.ok(!Kde.knowledgeOf(istanbul).continent, 'u hranice kontinentů ne');
    // Město kolem místa: město známé, vzdálenost od Prahy a nejbližší město zbytečné
    const brno = byName('Brno', 'mesto');
    const theatre = data.items.find(item => item.cityQ === brno.q && item.t > 0 && item.k === 'stavba');
    let inCity = Kde.newRound({ item: theatre, ...OLD, seed: 'a', data });
    inCity = Kde.guess(inCity, brno.q, data);
    assert.equal(Kde.guesses(inCity, data)[0].inside, 'mesto');
    assert.ok(Kde.knowledgeOf(inCity).city && Kde.knowledgeOf(inCity).state);
    assert.ok(!visible(inCity).slice(Kde.START_HINTS + 1).some(hint => /^Od Prahy|^Stojím ve městě|^Nejblíž mám město|^Ležím ve státě/.test(hint)));
    // Místo v hledaném státě: celek známý, zbudou jen čísla a jméno
    let france = Kde.newRound({ item: byName('Francie', 'stat'), ...OLD, seed: 'a', data });
    const opened = Kde.hintList(france).length;
    france = Kde.guess(france, byName('Lyon', 'mesto').q, data);
    assert.equal(Kde.guesses(france, data)[0].inside, 'misto');
    assert.ok(Kde.knowledgeOf(france).whole);
    assert.ok(visible(france).slice(opened).every(hint => NAME.test(hint) || /^Mám asi |^Moje rozloha /.test(hint)), visible(france).join(' / '));
});

test('odhalení: napsaný tip přidá nápovědu, přehrání zápisu a obnovení dají totéž, nápověda N z M a výsledek', () => {
    let round = roundOf('Taškent', 'mesto', 'hadej-kde|2026-12-23');
    round = Kde.guessText(round, 'Samarkand u moře');
    assert.equal(Kde.shownHints(round), Kde.START_HINTS + 1, 'napsaný tip přidá nápovědu');
    assert.deepEqual(round.learned, [{}]);
    round = guessAll(round, [['Kazachstán', 'stat'], ['Almaty', 'mesto'], ['Uzbekistán', 'stat']]);
    const replayed = Kde.replay(roundOf('Taškent', 'mesto', 'hadej-kde|2026-12-23'), round.log, data);
    assert.deepEqual(Kde.hintList(replayed), Kde.hintList(round));
    assert.deepEqual([Kde.hintsTotal(replayed), Kde.hintsLeft(replayed)], [Kde.hintsTotal(round), Kde.hintsLeft(round)]);
    // Obnovení rozehrané volné hry (nová pravidla od 26. 12. 2026 platí ve volné hře hned)
    const free = guessAll(Kde.newRound({ item: byName('Taškent', 'mesto'), mode: 'practice', level: 'easy', seed: 'a', data }), [['Kazachstán', 'stat'], ['Almaty', 'mesto']]);
    const state = Kde.parse(JSON.parse(JSON.stringify(Kde.savePlay(Kde.parse({}), free))));
    const resumed = Kde.resumeRound(state, data, OLD.day);
    assert.deepEqual(Kde.hintList(resumed), Kde.hintList(free), 'obnovení přehraje zápis');
    // Hra dne 23. 12. 2026: přehrání hotové hry (archiv) dá stejné nápovědy
    let daily = Kde.dailyRound(data, '2026-12-23');
    const far = data.cities.filter(city => city.co !== daily.item.co && city.q !== daily.item.q && city.q !== daily.item.co).slice(0, 3);
    for (const city of far) daily = Kde.guess(daily, city.q, data);
    const done = Kde.giveUp(daily);
    const shown = Kde.doneRound({ q: done.item.q, points: done.points, ms: 1000, won: false, log: done.log }, data, '2026-12-23');
    assert.deepEqual(Kde.hintList({ ...shown, done: false }), Kde.hintList(daily));
    // Obrazovka: nápověda N z M a „Zbývá“ jen se smysluplnými, ve výsledku odhalené i zbylé
    const ui = { uiArt: (name, cls) => `<span class="${cls}" data-art="${name}"></span>`, style: { button: 'b', text: 't', on: 'o' }, card: 'card', cardTitle: 'title',
        day: '2026-12-23', core, streak: 0, xpLeft: 60, archive: false, rankHtml: '', msg: '', confirm: false, xpHtml: '', celebrate: false };
    const html = KdeUi.playHtml(round, Kde.guesses(round, data), ui);
    assert.match(html, new RegExp(`nápověda ${Kde.shownHints(round)} z ${Kde.hintsTotal(round)}`));
    const left = Kde.hintsLeft(round);
    if (left) assert.match(html, new RegExp(`Zbývá ${left}\\.`)); else assert.doesNotMatch(html, /hadej-hint-locked/);
    assert.equal((html.match(/<li class="hadej-hint(?! hadej-hint-locked)/g) || []).length, Kde.shownHints(round));
    const end = Kde.giveUp(round);
    assert.equal(Kde.hintList(end).length, Kde.hintsTotal(round));
    assert.deepEqual(Kde.hintList(end).slice(0, Kde.shownHints(round)), Kde.hintList(round));
});

test('karta tipu: stát kolem místa bez vzdálenosti, jinak od středu státu, sousední stát, hledaný stát', () => {
    const munich = roundOf('Mnichov', 'mesto', 'a');
    const card = (round) => KdeUi.lastCardHtml(round, Kde.guesses(round, data));
    const pills = (round) => KdeUi.guessesHtml(Kde.guesses(round, data));
    // Uvnitř státu: jen věta, žádné km (dřív „350 km“ a „Jsem uvnitř tohoto státu.“ naráz)
    const inside = Kde.guess(munich, byName('Německo', 'stat').q, data);
    assert.match(card(inside), /Jsem uvnitř tohoto státu\./);
    assert.doesNotMatch(card(inside), /data-hadej-km|km</);
    assert.match(pills(inside), /<b>Německo<\/b> uvnitř/);
    // Sousední stát: vzdálenost od středu a věta o sousedovi
    const austria = Kde.guess(munich, byName('Rakousko', 'stat').q, data);
    const [entry] = Kde.guesses(austria, data);
    assert.deepEqual([entry.centre, entry.soused, entry.inside], ['tip', true, undefined]);
    assert.match(card(austria), /data-hadej-km[^>]*>[^<]+<\/span> <span data-hadej-centre[^>]*>od středu<\/span>/);
    assert.match(card(austria), /Ležím v sousedním státě\./);
    assert.match(pills(austria), /<b>Rakousko<\/b> soused · \d[^<]*km od středu/);
    // Stát, který nesousedí: bez věty o sousedovi
    const spain = Kde.guesses(Kde.guess(munich, byName('Španělsko', 'stat').q, data), data)[0];
    assert.ok(spain.centre === 'tip' && !spain.soused);
    // Hledaný stát: tip na město jinde (od mého středu), na jiný stát (mezi středy), na sousední stát, na město v něm
    const poland = Kde.newRound({ item: byName('Polsko', 'stat'), ...OLD, seed: 'a', data });
    const lyon = Kde.guess(poland, byName('Lyon', 'mesto').q, data);
    assert.equal(Kde.guesses(lyon, data)[0].centre, 'ja');
    assert.match(card(lyon), />od mého středu</);
    const czech = Kde.guess(poland, byName('Česko', 'stat').q, data);
    assert.deepEqual([Kde.guesses(czech, data)[0].centre, Kde.guesses(czech, data)[0].soused], ['oba', true]);
    assert.match(card(czech), />mezi středy</);
    assert.match(card(czech), /Sousedím s tímto státem\./);
    const krakow = Kde.guess(poland, byName('Krakov', 'mesto').q, data);
    assert.match(card(krakow), /To místo leží ve mně\./);
    assert.match(card(krakow), /Tipni si stát, ve kterém leží\./);
    assert.doesNotMatch(card(krakow), /data-hadej-km/);
    assert.match(pills(krakow), /<b>Krakov<\/b> leží ve mně/);
    // Směr od třetího tipu ani u celku, ve kterém místo leží (ukazoval by jen ke středu)
    const third = guessAll(poland, [['Lyon', 'mesto'], ['Madrid', 'mesto'], ['Krakov', 'mesto']]);
    assert.equal(Kde.guesses(third, data)[2].side, undefined);
    // Platí i v hádankách dne do 22. 12. 2026 (karta je jen zobrazení, body a nápovědy se nemění)
    const old = Kde.guess({ ...Kde.dailyRound(data, '2026-12-21'), item: byName('Mnichov', 'mesto') }, byName('Německo', 'stat').q, data);
    assert.match(card(old), /Jsem uvnitř tohoto státu\./);
    assert.doesNotMatch(card(old), /data-hadej-km/);
});

test('data: sousedé po souši a obdélník státu', () => {
    const states = data.items.filter(item => item.k === 'stat');
    const names = (state) => (state.nb || []).map(q => data.byQ.get(q).n).sort();
    for (const state of states) for (const q of state.nb || []) assert.ok(data.byQ.get(q).nb.includes(state.q), `${state.n}: soused ${q} oběma směry`);
    assert.deepEqual(names(byName('Česko', 'stat')), ['Německo', 'Polsko', 'Rakousko', 'Slovensko']);
    assert.ok(!byName('Japonsko', 'stat').nb, 'Japonsko bez sousedů po souši (Rusko jen po moři)');
    assert.ok(names(byName('Francie', 'stat')).includes('Brazílie'), 'Francouzská Guyana');
    assert.ok(names(byName('Itálie', 'stat')).includes('San Marino') && names(byName('Itálie', 'stat')).includes('Vatikán'));
    assert.ok(!names(byName('Singapur', 'stat')).length);
    const brazil = byName('Brazílie', 'stat').sx.SA;
    assert.ok(brazil[0] < 0 && brazil[1] > 0, 'Brazílie přes rovník');
    const france = byName('Francie', 'stat').sx.EU;
    assert.ok(france[0] > 40 && france[2] > -6, 'Francie v Evropě bez Guyany');
    const names2 = new Set(states.map(state => state.n));
    for (const [, , list] of Napovedy.PARTS) for (const name of list) assert.ok(names2.has(name), `část kontinentu: ${name}`);
});
