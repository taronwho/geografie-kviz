// Vlastní mapa ve výsledku otázky (mapa-vysledku.js, data/mapa-vysledku.json a dílky data/mapa-vysledku/): projekce, přechod přes
// 180. poledník, výběr dílků, stát místa, popisky bez překryvů, česká jména bez cizího písma a velikost souborů.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const Mapa = require('../mapa-vysledku.js');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const TILES = path.join(ROOT, 'data/mapa-vysledku');
const raw = JSON.parse(read('data/mapa-vysledku.json'));
const overview = Mapa.decodeOverview(raw);
const countries = JSON.parse(read('data/countries.json')).countries;
const zemepis = JSON.parse(read('data/zemepis.json')).items;
const decoded = new Map();
const tile = (name) => { if (!decoded.has(name)) decoded.set(name, Mapa.decodeTile(name, JSON.parse(read(`data/mapa-vysledku/${name}.json`)))); return decoded.get(name); };

const PLACES = {
    praha: [50.087, 14.421], obec: [49.107, 16.374], island: [64.98, -18.6], vatikan: [41.9029, 12.4534], fidzi: [-17.8, 178.0], taveuni: [-16.8, -179.97], karibik: [17.33, -62.75],
    japonsko: [35.68, 139.77], antarktida: [-77.85, 166.67], pacifik: [0, -150], rusko: [62, 105], jizniPol: [-90, 0], severniPol: [89.9, 0], cukotka: [66.3, -172], snezka: [50.736, 15.74]
};
const nameOf = (spot) => spot.state >= 0 ? overview.names[spot.state] : '';
const at = ([lat, lon], prefer = '') => Mapa.stateAt(overview.cell, lat, lon, prefer ? overview.names.indexOf(prefer) : -1);
// Šířka textu bez plátna: horní odhad pro písmo Inter
const measure = (text, style) => text.length * style.size * 0.58;
const layout = ([lat, lon], zoom, { width = 358, height = 327 } = {}) => {
    const view = Mapa.createView({ lat, lon, zoom, width, height }), spot = at([lat, lon]);
    const cells = zoom >= Mapa.DETAIL_ZOOM ? Mapa.tilesFor(view, overview.tiles).map(tile) : [overview.cell];
    return { view, spot, labels: Mapa.layoutLabels({ view, cells, seas: [overview.cell], names: overview.names, pinState: spot.own ? spot.state : -1, measure }) };
};

test('projekce: tam a zpět, místo uprostřed výřezu, póly nepřetečou', () => {
    for (const [lat, lon] of Object.values(PLACES)) {
        if (Math.abs(lat) > 85) continue;
        const [x, y] = Mapa.project(lat, lon), back = Mapa.unproject(x, y);
        assert.ok(Math.abs(back[0] - lat) < 1e-9 && Math.abs(back[1] - lon) < 1e-9, `${lat}, ${lon}`);
        const view = Mapa.createView({ lat, lon, zoom: 5, width: 358, height: 327 });
        assert.ok(Math.abs(view.left + 179 - x * view.size) < 1e-6 && Math.abs(view.top + 163.5 - y * view.size) < 1e-6);
    }
    for (const lat of [-90, 90]) { const [, y] = Mapa.project(lat, 0); assert.ok(y > -1e-6 && y < 1 + 1e-6, `pól ${lat}: ${y}`); }
    // Délka mimo ±180° je totéž místo
    assert.deepEqual(Mapa.project(10, 190).map(value => value.toFixed(9)), Mapa.project(10, -170).map(value => value.toFixed(9)));
});

test('přechod přes 180. poledník: výřez na Fidži a Čukotce kreslí obě strany světa', () => {
    for (const [place, zoom] of [['taveuni', 5], ['taveuni', 8], ['cukotka', 3], ['fidzi', 5]]) {
        const [lat, lon] = PLACES[place], view = Mapa.createView({ lat, lon, zoom, width: 358, height: 327 });
        assert.equal(Mapa.worldCopies(view).length, 2, `${place} ${zoom}`);
        const world = 2 ** Mapa.OVERVIEW_BITS, seen = Mapa.placements(overview.cell, view).map(place => [place.dx, place.dx + world * place.scale]);
        // Kopie na sebe navazují bez mezery a společně pokryjí celý výřez
        assert.ok(Math.abs(seen[0][1] - seen[1][0]) < 1e-6);
        assert.ok(seen[0][0] <= 0 && seen[1][1] >= view.width);
    }
    const tiles = Mapa.tilesFor(Mapa.createView({ lat: -16.8, lon: -179.97, zoom: 8, width: 358, height: 327 }), overview.tiles).map(Mapa.tileOrigin);
    const world = 2 ** Mapa.DETAIL_BITS;
    assert.ok(tiles.some(([x]) => x === 0) && tiles.some(([x]) => x > world / 2), 'dílky z obou okrajů světa');
    // Obrys Čukotky se u švu nedotkne vedlejší kopie s mezerou: body na okraji jsou vysunuté o jednotku a při kreslení o pixel a půl
    const calls = [], target = { moveTo: (x) => calls.push(x), lineTo: (x) => calls.push(x), closePath() {} };
    Mapa.trace(target, Int32Array.from([-1, 0, 100, 0, 100, 100, -1, 100]), { scale: 1, dx: 0, dy: 0, west: 0, east: 1000 }, true);
    assert.equal(Math.min(...calls), -2.5);
});

test('dílky: pokryjí každý výřez, jména sedí se soubory, kde dílek chybí, je jen moře', () => {
    const files = fs.readdirSync(TILES).map(file => file.replace(/\.json$/, '')).sort();
    assert.deepEqual([...overview.tiles].sort(), files);
    const world = 2 ** Mapa.DETAIL_BITS;
    const sizeOf = (name) => world / 2 ** Number(name.split('-')[0]);
    for (const [place, [lat, lon]] of Object.entries(PLACES)) for (const zoom of [6, 7, 8]) {
        const view = Mapa.createView({ lat, lon, zoom, width: 358, height: 327 }), names = Mapa.tilesFor(view, overview.tiles);
        assert.ok(names.length <= 9, `${place} ${zoom}: ${names.length} dílků`);
        assert.equal(new Set(names).size, names.length);
        // Bod uprostřed výřezu leží na pevnině jen tehdy, když ho nějaký dílek pokrývá
        const [x, y] = Mapa.project(lat, lon).map(value => value * world);
        const covered = names.some(name => { const [left, top] = Mapa.tileOrigin(name), size = sizeOf(name); return x >= left && x <= left + size && y >= top && y <= top + size; });
        if (at([lat, lon]).km === 0 && Math.abs(lat) < 85) assert.ok(covered, `${place} ${zoom}`);
    }
    // Každé místo z tématu Zeměpis na pevnině má svůj dílek
    const missing = zemepis.filter(item => ['mesto', 'hora'].includes(item.c) && Number.isFinite(item.la)).filter(item => !Mapa.tilesFor(Mapa.createView({ lat: item.la, lon: item.lo, zoom: 8, width: 40, height: 40 }), overview.tiles).length);
    assert.deepEqual(missing.map(item => item.n), []);
});

test('velikost: přehled do 256 kB, dílky do 6 MB a 250 souborů, žádný přes 60 kB; do precache jen přehled', () => {
    const files = fs.readdirSync(TILES), sizes = files.map(file => fs.statSync(path.join(TILES, file)).size);
    const base = fs.statSync(path.join(ROOT, 'data/mapa-vysledku.json')).size;
    assert.ok(base <= 256 * 1024, `přehled ${base} B`);
    assert.ok(files.length + 1 <= 250, `${files.length} souborů`);
    assert.ok(sizes.reduce((sum, size) => sum + size, base) <= 6 * 1024 * 1024);
    assert.ok(Math.max(...sizes) <= 60 * 1024, `největší dílek ${Math.max(...sizes)} B`);
    const worker = read('sw.js');
    assert.ok(worker.includes("'data/mapa-vysledku.json'"));
    assert.ok(!worker.includes('data/mapa-vysledku/'));
});

test('stát místa: pevnina, pobřeží, státečky, hranice, oceán a šev', () => {
    assert.equal(nameOf(at(PLACES.praha)), 'Česko');
    assert.equal(nameOf(at(PLACES.vatikan)), 'Vatikán');
    assert.equal(nameOf(at([41.9, 12.6])), 'Itálie');
    assert.equal(nameOf(at([43.738, 7.425])), 'Monako');
    assert.equal(nameOf(at(PLACES.fidzi)), 'Fidži');
    assert.equal(nameOf(at(PLACES.taveuni)), 'Fidži');
    assert.equal(nameOf(at(PLACES.cukotka)), 'Rusko');
    assert.equal(nameOf(at(PLACES.antarktida)), 'Antarktida');
    assert.equal(nameOf(at(PLACES.jizniPol)), 'Antarktida');
    // Krym patří ve hře k Ukrajině
    assert.equal(nameOf(at([44.5, 34.17])), 'Ukrajina');
    // Na hranici rozhodne hra: Sněžka je pro ni v Česku, jinde přednost nic nemění
    assert.equal(nameOf(at(PLACES.snezka, 'Česko')), 'Česko');
    assert.equal(nameOf(at(PLACES.japonsko, 'Česko')), 'Japonsko');
    assert.equal(at(PLACES.pacifik).own, false);
    assert.equal(Mapa.describe(overview.names, at(PLACES.praha)), 'Mapa s polohou: Česko');
    assert.match(Mapa.describe(overview.names, at(PLACES.pacifik)), /^Mapa s polohou, nejblíž je \S/);
    assert.equal(Mapa.describe(overview.names, null), 'Mapa s polohou');
});

test('místa ze hry leží na mapě ve státě, do kterého je řadí hra', () => {
    const list = zemepis.filter(item => ['mesto', 'hora'].includes(item.c) && Number.isFinite(item.la) && (item.co || []).length && item.co.every(id => countries[id]));
    const wrong = list.filter(item => { const spot = at([item.la, item.lo]); return !item.co.some(id => countries[id].name === nameOf(spot)); });
    // Zbytek jsou hory na hranicích a území závislá na jiném státě
    assert.ok(list.length > 2000, `${list.length} míst`);
    assert.ok(wrong.length / list.length < 0.05, `${wrong.length} z ${list.length}: ${wrong.slice(0, 20).map(item => `${item.n} (${nameOf(at([item.la, item.lo]))})`).join(', ')}`);
});

test('jména: státy jako ve hře, latinka, česky, bez anglických obecných slov', () => {
    const names = new Set(overview.names);
    for (const country of Object.values(countries)) assert.ok(names.has(country.name), country.name);
    const capitals = new Set(overview.cell.cities.filter(city => city.capital).map(city => city.name));
    // Východní Jeruzalém na mapě není, na jeho místě je Jeruzalém (hlavní město Izraele)
    const missing = zemepis.filter(item => item.c === 'stat' && item.f && item.f.cap && !capitals.has(item.f.cap)).map(item => item.f.cap);
    assert.deepEqual(missing, ['Východní Jeruzalém']);
    const cells = [overview.cell, ...[...overview.tiles].map(tile)];
    const all = new Set([...overview.names.filter(Boolean), ...cells.flatMap(cell => ['cities', 'peaks', 'rivers', 'areas'].flatMap(key => cell[key].map(item => item.name)).filter(Boolean))]);
    assert.ok(all.size > 8000, `${all.size} jmen`);
    const foreign = [...all].filter(name => !/^[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]+$/u.test(name) || !/\p{Script=Latin}/u.test(name) || /[?\uFFFD]/.test(name));
    assert.deepEqual(foreign, []);
    const waters = new Set(overview.cell.areas.filter(area => 'om'.includes(area.kind)).map(area => area.name));
    assert.deepEqual([...waters].filter(name => /\b(?:Ocean|Sea|Bay|Gulf|Strait|Sound|Channel)\b/.test(name)), []);
    for (const name of ['Atlantský oceán', 'Tichý oceán', 'Středozemní moře', 'Baltské moře']) assert.ok(waters.has(name), name);
    for (const name of ['Labe', 'Vltava', 'Dunaj', 'Alpy', 'Krkonoše', 'Jihomoravský kraj', 'Mnichov', 'Benátky', 'Šanghaj', 'Tokio', 'Bajkal', 'Kamčatka']) assert.ok(all.has(name), name);
    // Žádný text nekončí třemi tečkami
    assert.deepEqual([...all].filter(name => /…|\.\.\./.test(name)), []);
});

test('popisky: nepřekrývají se navzájem, s připínáčkem ani s tlačítky, nejsou uříznuté, písmo nejmíň 11 px', () => {
    for (const style of Object.values(Mapa.STYLES)) assert.ok(style.size >= Mapa.MIN_FONT && Mapa.MIN_FONT >= 11);
    const sample = [...Object.entries(PLACES), ...zemepis.filter(item => Number.isFinite(item.la)).filter((_, index) => index % 97 === 0).map(item => [item.n, [item.la, item.lo]])];
    let count = 0;
    for (const [place, point] of sample) for (const zoom of [2, 3, 5, 6, 8]) for (const size of [{ width: 358, height: 327 }, { width: 328, height: 269 }]) {
        const { view, spot, labels } = layout(point, zoom, size), label = `${place} ${zoom}`;
        assert.ok(labels.length, `${label}: prázdná mapa`);
        assert.equal(new Set(labels.map(item => item.name)).size, labels.length, `${label}: jméno dvakrát`);
        if (spot.own && nameOf(spot)) assert.ok(labels.some(item => item.name === nameOf(spot)), `${label}: chybí ${nameOf(spot)}`);
        const reserved = Mapa.reservedBoxes(view), boxes = labels.map(item => item.boxes);
        boxes.forEach((own, index) => own.forEach(box => {
            assert.ok(box[0] >= 0 && box[1] >= 0 && box[2] <= view.width && box[3] <= view.height, `${label}: ${labels[index].name} je uříznuté`);
            for (const other of [...reserved, ...boxes.slice(index + 1).flat()]) assert.ok(!Mapa.overlaps(box, other, 0), `${label}: ${labels[index].name} se překrývá`);
        }));
        count += labels.length;
    }
    assert.ok(count > 3000, `${count} popisků`);
});

test('místa v Česku mají zblízka okolní města, řeku a kraj', () => {
    const { labels } = layout(PLACES.praha, 8), kinds = labels.map(label => label.style);
    assert.ok(labels.some(label => label.name === 'Praha'));
    assert.ok(kinds.filter(kind => kind === 'city' || kind === 'town').length >= 6, labels.map(label => label.name).join(', '));
    assert.ok(kinds.includes('river') && kinds.includes('kraj'));
    const czech = zemepis.filter(item => (item.co || []).includes('Q213') && Number.isFinite(item.la) && item.c !== 'stat').filter((_, index) => index % 25 === 0);
    for (const item of czech) {
        const near = layout([item.la, item.lo], 8).labels;
        assert.ok(near.filter(label => ['city', 'town', 'capital'].includes(label.style)).length >= 3, `${item.n}: ${near.map(label => label.name).join(', ')}`);
    }
});

test('velké město hned u připínáčku je popsané, jméno velkého státu mu uhne', () => {
    // Zemětřesení v S’-čchuanu, Velká čínská zeď u Pekingu, Uluru u Alice Springs
    // Tečka Brna je u Kounic v přiblížení 6 schovaná za připínáčkem, jméno přesto stojí vedle něj
    const beside = layout([49.1286, 16.3036], 6).labels.find(label => label.name === 'Brno');
    assert.ok(beside && Math.hypot(beside.x - 179, beside.y - 163) < 60, JSON.stringify(beside));
    for (const [point, city, state] of [[[30.99, 103.36], 'Čcheng-tu', 'Čína'], [[40.68, 117.23], 'Peking', 'Čína'], [[-23.0, 133.2], 'Alice Springs', 'Austrálie']]) {
        const names = layout(point, 5).labels.map(label => label.name);
        assert.ok(names.includes(city) && names.includes(state), `${city}: ${names.join(', ')}`);
    }
});

test('zámořské části států mají svoje jméno, ne jméno vzdáleného státu', () => {
    const cases = [['Martinik', 'Francie', [13.9, -60.98]], ['Svatý Eustach', 'Nizozemsko', [17.33, -62.75]], ['Francouzská Guyana', 'Francie', [4, -56]], ['Bonaire', 'Nizozemsko', [12.17, -68.98]]];
    for (const [part, state, point] of cases) {
        const shown = [5, 6, 7, 8].map(zoom => layout(point, zoom).labels.map(label => label.name));
        assert.ok(shown.some(names => names.includes(part)), `${part}: ${shown.map(names => names.join(', ')).join(' | ')}`);
        assert.ok(shown.every(names => !names.includes(state)), `${state} u ${part}: ${shown.map(names => names.join(', ')).join(' | ')}`);
    }
    // Skutečné území státu má dál jeho jméno
    assert.ok(layout([46.5, 6.6], 5).labels.some(label => label.name === 'Francie'));
    assert.ok(layout([50.8, 4.35], 6).labels.some(label => label.name === 'Nizozemsko'));
});

test('přepis cizích jmen do češtiny', async () => {
    const { fromCyrillic, fromRussianLatin, fromPinyin, fromHepburn, fromEnglish, isLatin } = await import('../scripts/lib/mapa-vysledku-prepis.mjs');
    const { waterName, cityName } = await import('../scripts/lib/mapa-vysledku-jmena.mjs');
    assert.equal(fromCyrillic('Челябинск'), 'Čeljabinsk');
    assert.equal(fromCyrillic('Хмельницький', { ukrainian: true }).slice(0, 5), 'Chmel');
    assert.equal(fromRussianLatin('Bol’shaya Laba'), 'Bolšaja Laba');
    assert.equal(fromPinyin('Shenzhen'), 'Šen-čen');
    assert.equal(fromPinyin('Ürümqi'), null);
    assert.equal(fromHepburn('Fukushima'), 'Fukušima');
    assert.equal(fromEnglish('Khorramabad'), 'Chorramabad');
    assert.ok(isLatin('Şanlıurfa') && !isLatin('Москва') && !isLatin('東京') && !isLatin(''));
    assert.equal(waterName('Saratov Reservoir', 'RUS', { lake: true }), 'Saratovská nádrž');
    assert.equal(waterName('Ozero Ozhogino', 'RUS', { russian: 'Ожогино', lake: true }), 'Ožogino');
    assert.equal(waterName('Dongping Hu', 'CHN', { lake: true }), 'Tung-pching-chu');
    assert.equal(waterName('Lake Chamo', 'ETH', { lake: true }), 'Chamo');
    assert.equal(waterName('Flathead Lake', 'USA', { lake: true }), 'Flathead Lake');
    assert.equal(cityName({ ADM0_A3: 'SAU', NAME: 'Makkah' }), 'Mekka');
});

test('mapa je zapsaná všude, kde má být, a cizí dlaždice nikde nezůstaly', () => {
    for (const file of ['index.html', 'sw.js', '.github/workflows/pages.yml', 'tailwind.config.js']) assert.ok(read(file).includes('mapa-vysledku-ui.js'), file);
    for (const file of ['index.html', 'sw.js', '.github/workflows/pages.yml']) assert.ok(/mapa-vysledku\.js/.test(read(file)), file);
    const html = read('index.html');
    assert.ok(html.indexOf('"quiz-core.js"') < html.indexOf('"mapa-vysledku.js"') && html.indexOf('"mapa-vysledku.js"') < html.indexOf('"mapa-vysledku-ui.js"') && html.indexOf('"mapa-vysledku-ui.js"') < html.indexOf('"app.js"'));
    for (const file of ['index.html', 'soukromi.html', 'licence.html', '_headers', 'app.js', 'quiz-core.js', 'mapa-vysledku.js', 'mapa-vysledku-ui.js', 'sw.js']) assert.doesNotMatch(read(file), /tile\.openstreetmap\.org|OSM_TILES/, file);
    const pane = require('../mapa-vysledku-ui.js').pane();
    assert.match(pane, /Mapa: Natural Earth/);
    assert.doesNotMatch(pane, /style=/);
    assert.match(read('licence.html'), /Natural Earth/);
});

test('dekodér souřadnic dává totéž co decodeNumbers hry, části cest mimo výřez se vynechají a tvar uvnitř zůstane', () => {
    const { REGIONAL_DIGITS, decodeNumbers } = require('../quiz-core.js');
    const encode = (number) => { let value = number < 0 ? -number * 2 - 1 : number * 2, text = ''; do { const chunk = value % 32; value = Math.floor(value / 32); text += REGIONAL_DIGITS[chunk + (value ? 32 : 0)]; } while (value); return text; };
    const numbers = [0, 0, 5, -7, -31, 32, 16384, -16383, 131072, -131072, 1, -1], text = numbers.map(encode).join('');
    assert.deepEqual(decodeNumbers(text), numbers);
    const sums = numbers.map((_, index) => numbers.filter((__, at) => at <= index && at % 2 === index % 2).reduce((sum, value) => sum + value, 0));
    assert.deepEqual([...Mapa.decodePath(text)], sums);
    const at = { scale: 1, dx: 0, dy: 0, wide: 100, high: 100 };
    const drawn = (path) => { const points = []; Mapa.trace({ moveTo: (x, y) => points.push([x, y]), lineTo: (x, y) => points.push([x, y]), closePath() {} }, path, at, true); return points; };
    // Obdélník přes levou půlku výřezu s členitým okrajem daleko vlevo: z okraje zbudou krajní body
    const far = Array.from({ length: 40 }, (_, step) => [-200 - (step % 2) * 9, 90 - step * 2]).flat();
    assert.deepEqual(drawn([50, 10, 50, 90, ...far]), [[50, 10], [50, 90], [-200, 90], [-209, 12]]);
    // Cesta kolem dokola výřezu nesmí rohy zkrátit: výřez leží celý uvnitř
    const around = [[-50, -50], [50, -60], [150, -50], [160, 50], [150, 150], [50, 160], [-50, 150], [-60, 50]];
    const kept = drawn(around.flat()), inside = kept.reduce((odd, [bx, by], index) => { const [ax, ay] = kept[(index + kept.length - 1) % kept.length]; return (ay > 50 !== by > 50 && 50 < (ax - bx) * (50 - by) / (ay - by) + bx) !== odd; }, false);
    assert.ok(inside, JSON.stringify(kept));
    for (const [index, [bx, by]] of kept.entries()) { const [ax, ay] = kept[(index + kept.length - 1) % kept.length]; for (let step = 0; step <= 10; step++) { const x = ax + (bx - ax) * step / 10, y = ay + (by - ay) * step / 10; assert.ok(x < 0 || x > 100 || y < 0 || y > 100, `${x} ${y}`); } }
});
