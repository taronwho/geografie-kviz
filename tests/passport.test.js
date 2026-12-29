// Cestovní pas (passport.js, passport-ui.js, passport-razitko.js): které položky dávají razítko, zápis s dnem, zpětné doplnění z poznaných
// položek, velké razítko světadílu, nová razítka, stránky knihy (jen získaná razítka, nejvýš 12 na stránku), kresba razítek, výběr otázek
// hry Vyrazit na cestu a kontrast inkoustu na papíru. Mapu světa hlídá tests/passport-mapa.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Passport = require('../passport.js');
const Razitko = require('../passport-razitko.js');
const Ui = require('../passport-ui.js');
const COUNTRIES = require('../data/countries.json').countries;
const zemepis = require('../data/zemepis.json').items;
const vlajky = require('../data/vlajky.json').items;

const DAY = '2026-11-20';
const byId = (items) => new Map(items.map(item => [item.q, item]));
const ZEM = byId(zemepis);
const VLA = byId(vlajky);

test('razítko dává stát, hlavní město, vlajka a státní znak, nic jiného', () => {
    assert.equal(Passport.stampOf('zemepis', ZEM.get('Q142'), COUNTRIES), 'Q142');
    assert.equal(Passport.stampOf('zemepis', ZEM.get('Q90'), COUNTRIES), 'Q142', 'Paříž = Francie');
    assert.equal(Passport.stampOf('vlajky', VLA.get('Q101472'), COUNTRIES), 'Q252', 'indonéská vlajka');
    assert.equal(Passport.stampOf('vlajky', VLA.get('Q142845'), COUNTRIES), 'Q252', 'státní znak Indonésie');
    const mountain = zemepis.find(item => item.c === 'hora');
    assert.equal(Passport.stampOf('zemepis', mountain, COUNTRIES), null);
    const town = zemepis.find(item => item.c === 'mesto' && item.ty !== 'hlavní město');
    assert.equal(Passport.stampOf('zemepis', town, COUNTRIES), null);
    const region = vlajky.find(item => item.c === 'regiony');
    assert.equal(Passport.stampOf('vlajky', region, COUNTRIES), null);
    assert.equal(Passport.stampOf('historie', ZEM.get('Q142'), COUNTRIES), null, 'jiné téma razítko nedává');
    // Každý stát jde získat ze Zeměpisu (kategorie Státy má všech 197)
    const fromStates = new Set(zemepis.map(item => Passport.stampOf('zemepis', item, COUNTRIES)).filter(Boolean));
    assert.equal(fromStates.size, Object.keys(COUNTRIES).length);
});

test('zápis razítka: jen poprvé, s dnem; kompletní kontinent dostane velké razítko', () => {
    let { state, stamp } = Passport.record(Passport.EMPTY, 'zemepis', ZEM.get('Q142'), COUNTRIES, DAY);
    assert.equal(stamp, 'Q142');
    assert.equal(state.stamps.Q142, DAY);
    const again = Passport.record(state, 'vlajky', vlajky.find(item => item.c === 'vlajka' && item.co[0] === 'Q142'), COUNTRIES, '2026-11-21');
    assert.equal(again.stamp, null, 'druhé razítko za stejný stát není');
    assert.equal(again.state.stamps.Q142, DAY, 'den prvního získání zůstane');
    assert.deepEqual(Passport.freshStamps(state), ['Q142']);
    state = Passport.markSeen(state, ['Q142']);
    assert.deepEqual(Passport.freshStamps(state), []);
    // Jižní Amerika: poslední stát kontinentu dá velké razítko
    const south = Passport.countriesOf(COUNTRIES, 'SA');
    assert.equal(south.length, 12);
    let last = null;
    for (const country of south) last = Passport.record(state, 'zemepis', ZEM.get(country.id), COUNTRIES, DAY), state = last.state;
    assert.equal(last.continent, 'SA');
    assert.equal(state.done.SA, DAY);
    assert.deepEqual(Passport.freshDone(state), ['SA']);
    assert.deepEqual(Passport.freshDone(Passport.markSeen(state, [], ['SA'])), []);
});

test('zpětné doplnění z poznaných položek: bez data, rovnou viděné, jen jednou za téma', () => {
    const learned = ['Q142', 'Q90', 'Q213', 'Q1', 'Q83392'];
    const { state, added } = Passport.backfill(Passport.EMPTY, 'zemepis', learned, ZEM, COUNTRIES);
    assert.equal(added, 2, 'Francie (stát i Paříž jednou) a Česko');
    assert.equal(state.stamps.Q142, '');
    assert.equal(state.stamps.Q213, '');
    assert.equal(state.filled.zemepis, true);
    assert.deepEqual(Passport.freshStamps(state), []);
    assert.equal(Passport.backfill(state, 'zemepis', ['Q30'], ZEM, COUNTRIES).added, 0, 'podruhé se nedoplňuje');
    // Vlajky zvlášť: alžírská vlajka
    const flags = Passport.backfill(state, 'vlajky', ['Q83392'], VLA, COUNTRIES);
    assert.equal(flags.added, 1);
    assert.equal(flags.state.stamps.Q262, '');
    // Kontinent kompletní už z dřívějška: velké razítko „dřív“ a bez bouchnutí
    const all = Passport.backfill(Passport.EMPTY, 'zemepis', Passport.countriesOf(COUNTRIES, 'OC').map(country => country.id), ZEM, COUNTRIES).state;
    assert.equal(all.done.OC, '');
    assert.deepEqual(Passport.freshDone(all), []);
    assert.equal(Passport.dayLabel(''), 'dřív');
    assert.equal(Passport.dayLabel(DAY), '20. 11. 2026');
});

test('parse odmítne nesmysly', () => {
    const state = Passport.parse({ stamps: { Q142: DAY, Q1: 'včera', x: DAY, Q213: '' }, done: { EU: DAY, XX: DAY }, filled: { zemepis: true, historie: true }, seen: ['Q142', 'Q999'], doneSeen: ['EU', 'AS'] });
    assert.deepEqual(state.stamps, { Q142: DAY, Q213: '' });
    assert.deepEqual(state.done, { EU: DAY });
    assert.deepEqual(state.filled, { zemepis: true });
    assert.deepEqual(state.seen, ['Q142']);
    assert.deepEqual(state.doneSeen, ['EU']);
    assert.deepEqual(Passport.parse(null), Passport.EMPTY);
    assert.deepEqual(Passport.parse('x'), Passport.EMPTY);
});

// Stav s razítky za dané státy (den, nebo den podle pořadí)
const withStamps = (ids, day = DAY) => ids.reduce((state, id, index) => Passport.record(state, 'zemepis', ZEM.get(id), COUNTRIES, typeof day === 'function' ? day(index) : day).state, Passport.EMPTY);
const idsOf = (continent) => Passport.countriesOf(COUNTRIES, continent).map(country => country.id);

test('kniha: osobní stránka a stránky světadílů jen se získanými razítky, co chybí, je v seznamu', () => {
    let state = withStamps(['Q213']);
    const pass = Passport.book(state, COUNTRIES);
    assert.equal(pass.total, Object.keys(COUNTRIES).length);
    assert.equal(Passport.TOTAL, pass.total, 'TOTAL odpovídá data/countries.json');
    assert.equal(pass.have, 1);
    assert.equal(pass.fresh, 1);
    assert.equal(pass.issued, DAY, 'pas je vydaný v den prvního razítka');
    assert.equal(Passport.book(Passport.EMPTY, COUNTRIES).issued, '');
    assert.equal(pass.pages[0].kind, 'cover');
    assert.equal(pass.pages.length, 7, 'světadíl bez razítka má jednu prázdnou stránku');
    assert.deepEqual(pass.continents.map(continent => continent.id), ['EU', 'AS', 'AF', 'NA', 'SA', 'OC']);
    assert.deepEqual(pass.continents.map(continent => continent.total), [47, 47, 54, 23, 12, 14]);
    assert.deepEqual(pass.continents.map(continent => continent.missing.length), [46, 47, 54, 23, 12, 14]);
    assert.ok(!pass.continents[0].missing.some(country => country.id === 'Q213'));
    const cells = pass.pages.flatMap(page => page.cells || []);
    assert.deepEqual(cells.map(cell => cell.name), ['Česko']);
    assert.ok(cells[0].fresh && cells[0].continent === 'EU');
    assert.match(Passport.flagUrl(cells[0]), /^https:\/\/upload\.wikimedia\.org\//);
    // Všech 197 států má vlajku (i Švýcarsko, které ve Vlajkách dřív chybělo)
    assert.deepEqual(Object.values(COUNTRIES).filter(country => !Passport.flagOf(country.name)).map(country => country.name), []);
    assert.equal(pass.pages[Passport.firstFreshPage(pass)].continent.id, 'EU');
    assert.equal(Passport.pageOf(pass, 'AF'), 3);
    assert.equal(Passport.pageOf(pass, ''), 0);
    state = Passport.markSeen(state, ['Q213']);
    assert.equal(Passport.firstFreshPage(Passport.book(state, COUNTRIES)), 0);
});

test('stránky světadílu: nejvýš 12 razítek, nejnovější napřed, u kompletního světadílu místo na velké razítko', () => {
    const africa = idsOf('AF').slice(0, 26);
    // Dvě razítka každý den, první dvě bez data
    const state = withStamps(africa, (index) => `2026-11-${String(1 + (index >> 1)).padStart(2, '0')}`);
    state.stamps[africa[0]] = state.stamps[africa[1]] = '';
    const pages = Passport.book(state, COUNTRIES).pages.filter(page => page.kind === 'continent' && page.continent.id === 'AF');
    assert.deepEqual(pages.map(page => page.cells.length), [12, 12, 2]);
    const order = pages.flatMap(page => page.cells.map(cell => cell.id));
    assert.deepEqual(order.slice(0, 4), [africa[25], africa[24], africa[23], africa[22]], 'nejnovější napřed, ve stejném dni později získané');
    assert.deepEqual(order.slice(-2), [africa[0], africa[1]], 'bez data nakonec podle abecedy');
    const full = Passport.book(withStamps(idsOf('SA')), COUNTRIES).pages.filter(page => page.kind === 'continent' && page.continent.id === 'SA');
    assert.deepEqual(full.map(page => [page.cells.length, page.big]), [[8, true], [4, false]]);
    assert.equal(full[0].cells.length + Passport.BIG_CELLS, Passport.PAGE_MAX);
    // I celý svět: každé razítko právě jednou
    const all = Passport.book(withStamps(Object.keys(COUNTRIES)), COUNTRIES);
    assert.equal(new Set(all.pages.flatMap(page => (page.cells || []).map(cell => cell.id))).size, 197);
    assert.ok(all.pages.every(page => !page.cells || page.cells.length <= Passport.PAGE_MAX));
});

test('HTML pasu: osobní stránka, stránka s razítky, prázdná stránka a chybějící státy, bez inline stylů', () => {
    const state = withStamps(['Q213']);
    const pass = Passport.book(state, COUNTRIES);
    const cover = Ui.passHtml(pass, 0, { canShare: true, holder: { name: 'Jana <b>', photo: '<img alt="">' } });
    assert.match(cover, /data-pas-go="1"/);
    assert.match(cover, /data-pas-share/);
    assert.match(cover, /data-pas-total[^>]*>1 z 197</);
    assert.match(cover, /data-pas-vydano[^>]*>20\. 11\. 2026</);
    assert.match(cover, /Jana &lt;b&gt;/);
    assert.match(cover, /<canvas data-pas-mapa role="img" aria-label="Mapa světa: barevně 1\s+stát s razítkem z 197"/u);
    assert.match(cover, /data-pas-count="EU">1\/47</);
    assert.equal((cover.match(/data-pas-go=/g) || []).length, 6, 'šest světadílů');
    assert.match(Ui.passHtml(Passport.book(Passport.EMPTY, COUNTRIES), 0, {}), /Mudrlant/, 'bez jména patří pas Mudrlantovi');
    assert.doesNotMatch(Ui.passHtml(Passport.book(Passport.EMPTY, COUNTRIES), 0, {}), /Vydáno/, 'bez data prvního razítka řádek chybí');
    const page = Ui.passHtml(pass, 1, {});
    assert.match(page, /data-pas-cell="Q213" data-pas-fresh/);
    assert.match(page, /pas-thud/);
    assert.match(page, /20\. 11\. 2026/);
    assert.match(page, />ČESKO</);
    assert.match(page, /Chybí 46\s+států/u);
    assert.match(page, /data-pas-cesta="EU"/);
    const missing = Ui.passHtml(pass, 1, { missing: true });
    assert.equal((missing.match(/<li>/g) || []).length, 46);
    assert.doesNotMatch(missing, /<li>Česko/);
    assert.match(Ui.passHtml(pass, 2, {}), new RegExp(Ui.EMPTY_PAGE));
    // Omezit pohyb: bez animace, štítek Nové zůstane
    const still = Ui.passHtml(pass, 1, { reduced: true });
    assert.doesNotMatch(still, /pas-thud/);
    assert.match(still, /Nové/);
    // Kompletní světadíl: velké razítko, žádný seznam chybějících, cesta vede celým světem
    const south = Passport.book(withStamps(idsOf('SA')), COUNTRIES);
    const big = Ui.passHtml(south, Passport.pageOf(south, 'SA'), { missing: true });
    assert.match(big, /data-pas-big="SA"[\s\S]*KOMPLETNÍ/);
    assert.doesNotMatch(big, /data-pas-chybi/);
    assert.match(big, /data-pas-cesta=""/);
    // Celý svět: cesta už není kam
    const world = Passport.book(withStamps(Object.keys(COUNTRIES)), COUNTRIES);
    assert.doesNotMatch(Ui.passHtml(world, 0, {}), /data-pas-cesta/);
    assert.match(Ui.passHtml(world, 0, {}), /V pase máš celý svět/);
    for (const html of [cover, page, missing, big, ...world.pages.map((_, index) => Ui.passHtml(world, index, {}))]) assert.doesNotMatch(html, /style=/);
    assert.match(Passport.shareText(pass), /1 \/ 197 států/);
    assert.ok(Passport.RULES.length < 160);
    for (const line of Ui.mrz(world, 'Příliš Žluťoučký Kůň-Úpějící Ďábelské Ódy')) assert.match(line, /^[A-Z0-9<]{30}$/);
});

test('konec cesty: nová razítka pohromadě, velké razítko za doplněný světadíl, bez razítka vlídná věta', () => {
    const ids = idsOf('SA'), before = Passport.markSeen(withStamps(ids.slice(0, 10)), ids.slice(0, 10));
    const one = Passport.record(before, 'zemepis', ZEM.get(ids[10]), COUNTRIES, DAY).state;
    const html = Ui.tripHtml(Passport.book(one, COUNTRIES), { area: 'SA', total: 2, correct: 1, stamps: [ids[10]] });
    assert.match(html, /data-pas-konec[^>]*>1\s+nové razítko z 2\s+otázek</u);
    assert.equal((html.match(/data-pas-cell=/g) || []).length, 1);
    assert.match(html, /Další cesta/);
    assert.match(html, /data-pas-do-pasu/);
    const done = Passport.record(one, 'zemepis', ZEM.get(ids[11]), COUNTRIES, DAY).state;
    const full = Ui.tripHtml(Passport.book(done, COUNTRIES), { area: 'SA', total: 1, correct: 1, stamps: [ids[11]] });
    assert.match(full, /data-pas-big="SA"[\s\S]*pas-thud/);
    assert.doesNotMatch(full, /data-pas-cesta/, 'v kompletním světadílu už další cesta není');
    const none = Ui.tripHtml(Passport.book(before, COUNTRIES), { area: '', total: 10, correct: 0, stamps: [] });
    assert.match(none, /Tentokrát bez razítka/);
    assert.match(none, /Celý svět/);
    assert.match(none, /Chybí ještě 187\s+států/u);
    assert.match(full, /Máš všechna razítka/);
    for (const text of [html, full, none]) assert.doesNotMatch(text, /style=/);
});

test('kresba razítek: tvar a pootočení patří ke státu napořád, text se vejde do razítka', () => {
    const counts = {};
    for (const [id, country] of Object.entries(COUNTRIES)) {
        const cell = { id, name: country.name, day: DAY, flag: Passport.flagOf(country.name) };
        const svg = Razitko.stampSvg(cell);
        assert.equal(svg, Razitko.stampSvg({ ...cell }), `${country.name}: vždy stejné`);
        const shape = /data-pas-tvar="([a-z]+)"/.exec(svg)[1];
        counts[shape] = (counts[shape] || 0) + 1;
        assert.ok(Math.abs(Razitko.tiltOf(id)) <= 9);
        assert.doesNotMatch(svg, /style=|NaN|undefined/);
        // Název čitelně: aspoň 6,8 jednotky z výšky 88 (nejdelší názvy na tři řádky), běžné názvy aspoň 9
        const size = Math.min(...[...svg.matchAll(/font-size="([\d.]+)"[^>]*class="pas-pismo"/g)].map(match => Number(match[1])).filter(value => value !== 8));
        assert.ok(size >= (country.name.length > 16 ? 6.8 : 8), `${country.name} (${shape}): písmo ${size}`);
    }
    assert.deepEqual(Object.keys(counts).sort(), [...Razitko.SHAPES].sort(), 'používají se všechny tvary');
    for (const [shape, count] of Object.entries(counts)) assert.ok(count >= 12, `${shape}: ${count}`);
    assert.deepEqual(Razitko.wordsOf('Bosna a Hercegovina'), ['Bosna', 'a Hercegovina'], 'spojka nestojí na konci řádku');
    assert.equal(Razitko.fitName('Spojené státy americké', 80, 24).rows.join(' '), 'Spojené státy americké');
});

test('nerovnoměrný inkoust: dlaždice je hlavně plná, nikde úplně nezmizí', () => {
    let seed = 7;
    const mask = Razitko.inkMask(96, () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; });
    const mean = mask.reduce((sum, value) => sum + value, 0) / mask.length / 255;
    assert.ok(mean > 0.85 && mean < 0.99, `průměr ${mean}`);
    assert.ok(Math.min(...mask) >= 100);
    assert.ok(Math.max(...mask) === 255);
});

test('cesta: jen státy bez razítka z daného světadílu, každý jednou, nejvýš deset, hlavně známé', () => {
    const items = { zemepis, vlajky };
    const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const kindOf = (key) => { const [topic, id] = key.split(':'); return (topic === 'zemepis' ? ZEM : VLA).get(id).c; };
    const kinds = {};
    for (let seed = 1; seed <= 40; seed++) {
        const state = withStamps(idsOf('EU').slice(0, 20));
        const plan = Passport.tripPlan(state, COUNTRIES, items, 'EU', rng(seed));
        assert.equal(plan.states.length, 10);
        assert.equal(new Set(plan.states.map(entry => entry.id)).size, 10);
        for (const entry of plan.states) {
            assert.equal(COUNTRIES[entry.id].continent, 'EU');
            assert.ok(!(entry.id in state.stamps), 'stát s razítkem se neptá');
            assert.ok(entry.keys.length >= 2, 'ke každému státu je i náhradní otázka');
            for (const key of entry.keys) { const [topic, id] = key.split(':'); assert.equal(Passport.stampOf(topic, (topic === 'zemepis' ? ZEM : VLA).get(id), COUNTRIES), entry.id, 'každá otázka dává razítko téhož státu'); }
            const kind = kindOf(entry.keys[0]);
            kinds[kind] = (kinds[kind] || 0) + 1;
        }
        // Celý svět: osm otázek z deseti na známější státy
        const world = Passport.tripPlan(Passport.EMPTY, COUNTRIES, items, '', rng(seed));
        assert.equal(world.states.length, Passport.TRIP_MAX);
        assert.equal(world.states.filter(entry => ZEM.get(entry.id).k === 1).length, Passport.TRIP_KNOWN);
    }
    for (const kind of ['stat', 'vlajka', 'mesto']) assert.ok(kinds[kind] >= 30, `střídá se i ${kind} (${kinds[kind]})`);
    // Zbývá míň než deset: všechny, i méně známé
    const last = withStamps(idsOf('OC').slice(3));
    assert.deepEqual(Passport.tripPlan(last, COUNTRIES, items, 'OC', rng(3)).states.map(entry => entry.id).sort(), idsOf('OC').slice(0, 3).sort());
    assert.equal(Passport.tripSize(Passport.book(last, COUNTRIES), 'OC'), 3);
    assert.equal(Passport.tripSize(Passport.book(last, COUNTRIES)), 10);
    assert.equal(Passport.tripPlan(withStamps(idsOf('OC')), COUNTRIES, items, 'OC', rng(3)), null, 'kompletní světadíl cestu nemá');
});

test('cesta v ovladači: náhradní otázka na stejný stát, počítadla, popisky a konec', async () => {
    const topics = { zemepis: { byId: ZEM }, vlajky: { byId: VLA } };
    const ctl = Ui.create({ loadTopic: async (id) => topics[id] }).trip;
    const flag = vlajky.find(item => item.c === 'vlajka' && item.co[0] === 'Q142').q;
    const pool = { kind: 'cesta', area: 'EU', states: [{ id: 'Q1', keys: ['zemepis:Q999999'] }, { id: 'Q142', keys: ['zemepis:Q142', `vlajky:${flag}`] }, { id: 'Q213', keys: ['zemepis:Q213'] }], total: 3, done: 0, correct: 0, stamps: [] };
    const first = await ctl.pick(pool);
    assert.equal(first.item.q, 'Q142', 'stát, který v datech není, se přeskočí');
    assert.equal(pool.total, 2);
    assert.equal((await ctl.pick(pool, 1)).item.q, flag, 'chudý popis: vlajka téhož státu');
    assert.equal(await ctl.pick(pool, 2), null);
    assert.deepEqual(ctl.place(pool, false), { icon: 'stamp', art: 'cestovni-pas', text: 'Cesta · Evropa · 1/2' });
    ctl.note(pool, true, true);
    assert.deepEqual([pool.done, pool.correct, pool.stamps], [1, 1, ['Q142']]);
    assert.equal(ctl.place(pool, true).text, 'Cesta · Evropa · 1/2', 've výsledku ještě první otázka');
    assert.equal(ctl.nextLabel(pool), 'Další stát (zbývá 1)');
    assert.equal(ctl.isOver(pool), false);
    ctl.note(pool, false, false);
    assert.equal(ctl.nextLabel(pool), 'Zpět do pasu');
    assert.equal(ctl.isOver(pool), true);
    assert.equal(await ctl.pick(pool), null);
});

test('inkoust a text mají na papíru kontrast aspoň 4,5 : 1 ve světlém i tmavém režimu', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'input.css'), 'utf8');
    const block = css.slice(css.indexOf('.pas-okno {'));
    const light = block.slice(0, block.indexOf('padding')), dark = block.slice(block.indexOf('.pas-okno {', 20), block.indexOf('background-color: #3d0d19'));
    const colors = (text) => Object.fromEntries([...text.matchAll(/--pas-([a-z]+): (#[0-9a-f]{6})/g)].map(match => [match[1], match[2]]));
    const rgb = (hex) => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255);
    const luminance = (color) => color.map(value => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
    const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    // Průměrná barva papíru icons/postup/pas-strana.webp; v tmavém režimu se násobí barvou podkladu (background-blend-mode: multiply)
    const paper = rgb('#f0dfc7'), night = rgb(/\.pas-strana \{ background-color: (#[0-9a-f]{6}); background-blend-mode: multiply/.exec(block)[1]);
    for (const [name, values, sheet] of [['světlý', colors(light), paper], ['tmavý', colors(dark), paper.map((value, index) => value * night[index])]]) {
        assert.deepEqual(Object.keys(values).sort(), ['af', 'as', 'eu', 'na', 'oc', 'sa', 'svet', 'text', 'tlumene'], `${name}: všechny barvy`);
        for (const [key, hex] of Object.entries(values)) assert.ok(contrast(rgb(hex), sheet) >= 4.5, `${name} ${key} ${hex}: ${contrast(rgb(hex), sheet).toFixed(2)}`);
    }
});

test('dlaždice v Mém postupu a souhrn Bleskovky a Přežití', () => {
    const empty = Passport.tile(Passport.EMPTY);
    assert.equal(empty.value, '0 / 197');
    assert.equal(empty.ready, false);
    const state = Passport.record(Passport.record(Passport.EMPTY, 'zemepis', ZEM.get('Q213'), COUNTRIES, DAY).state, 'zemepis', ZEM.get('Q142'), COUNTRIES, DAY).state;
    const fresh = Passport.tile(state);
    assert.match(fresh.value, /^\+2\s+nová$/u);
    assert.match(fresh.label, /2 z 197 států, 2\s+nová razítka/u);
    assert.equal(fresh.ready, true);
    assert.equal(Passport.tile(Passport.markSeen(state, ['Q213', 'Q142'])).value, '2 / 197');
    assert.equal(Passport.modeResultHtml([]), '');
    const html = Passport.modeResultHtml(['Česko', 'Francie'], { card: 'karta', cardTitle: 'nadpis' });
    assert.match(html, /Nová razítka do pasu: 2/);
    assert.match(html, /data-action="open-passport"/);
    assert.match(html, /pas-thud pas-d1/);
    assert.doesNotMatch(Passport.modeResultHtml(['Česko'], { reduced: true }), /pas-thud/);
});

test('Mudrlantův tip na pas: krátký, zmizí po otevření pasu', () => {
    const Tips = require('../tips.js');
    const tip = Tips.BY_ID.get('pas');
    assert.ok(tip && tip.text.length < 260);
    assert.equal(tip.used({ visited: {} }), false);
    assert.equal(tip.used({ visited: Tips.touch(Tips.EMPTY, 'passport').visited }), true);
});
