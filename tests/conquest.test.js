// Dobývání (conquest.js): barvy a znaky shodné se serverem, mapy (data/dobyvani-*.json: tvary, body popisků, souvislý graf sousedů,
// regiony, ozdoby), pravidla v pohledu (cíle útoku, opevnění, zdroje útoku, pořadí se shodou), otázky o území na všech mapách
// a úrovních (4 možnosti, jedna správná, stejné semínko = stejná otázka; podíly oborů a rodin, nezávislé ověření vazby a známosti
// u všech rodin včetně mytologie), kronika tažení s rodem názvů, přehrání, odměny, časy a vykreslení bez inline stylů (CSP).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const C = require('../conquest.js');

const ROOT = path.join(__dirname, '..');
const MAP_IDS = ['evropa', 'afrika', 'asie', 'amerika', 'cesko'];
const load = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `dobyvani-${id}.json`), 'utf8'));
const maps = Object.fromEntries(MAP_IDS.map(id => [id, load(id)]));
const items = (topic) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${topic}.json`), 'utf8')).items;
let topics = null;
const loadTopics = () => (topics = topics || { zemepis: items('zemepis'), vlajky: items('vlajky'), architektura: items('architektura') });
// Všechna témata, ze kterých Dobývání skládá otázky (app.js loadTopics)
const ALL_TOPICS = ['zemepis', 'vlajky', 'architektura', 'historie', 'literatura', 'hudba', 'umeni', 'film', 'sport', 'fyzika', 'chemie', 'biologie', 'mytologie'];
let allTopics = null;
const loadAllTopics = () => (allTopics = allTopics || { ...Object.fromEntries(ALL_TOPICS.map(id => [id, items(id)])), dobyvani: JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dobyvani-otazky.json'), 'utf8')) });
const schema = fs.readFileSync(path.join(ROOT, 'supabase', 'schema.sql'), 'utf8');
const sqlList = (name) => [...new RegExp(`function public\\.${name}\\(\\) returns text\\[\\]\\s+language sql immutable as \\$\\$ select array\\[([^\\]]+)\\]`).exec(schema)[1].matchAll(/'([a-z]+)'/g)].map(m => m[1]);

test('barvy a znaky: 12 co nejodlišnějších barev a 24 znaků, shodné se serverem, platné kresby a barvy', () => {
    assert.equal(C.COLORS.length, 12);
    assert.equal(C.EMBLEMS.length, 24);
    assert.deepEqual(C.COLORS.map(c => c.id), sqlList('conquest_colors'));
    assert.deepEqual(C.EMBLEMS.map(e => e.id), sqlList('conquest_emblems'));
    for (const color of C.COLORS) {
        assert.match(color.hex, /^#[0-9a-f]{6}$/);
        assert.match(C.inkOf(color.id), /^#[0-9a-f]{6}$/);
        assert.ok(['#ffffff', '#2a1d10'].includes(C.emblemInk(color.id)));
    }
    // Znak na vlaječce má proti barvě kontrast (světlé barvy tmavý znak)
    assert.equal(C.emblemInk('zluta'), '#2a1d10');
    assert.equal(C.emblemInk('modra'), '#ffffff');
    // Dřívější barvy (rozehrané hry) se dál vykreslí
    assert.equal(C.colorOf('namornicka').hex, '#1c2a6b');
    // Každé dvě barvy z nabídky jsou od sebe daleko (aby se hráči na mapě nepletli)
    const rgb = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    for (const a of C.COLORS) for (const b of C.COLORS) if (a.id < b.id) {
        const [x, y] = [rgb(a.hex), rgb(b.hex)];
        const mean = (x[0] + y[0]) / 2;
        const dist = Math.sqrt((2 + mean / 256) * (x[0] - y[0]) ** 2 + 4 * (x[1] - y[1]) ** 2 + (2 + (255 - mean) / 256) * (x[2] - y[2]) ** 2);
        assert.ok(dist > 150, `${a.id} a ${b.id} jsou si moc podobné (${Math.round(dist)})`);
    }
    for (const emblem of C.EMBLEMS) {
        const markup = emblem.draw('#fff');
        assert.ok(markup.length > 40 && !/NaN|undefined/.test(markup), emblem.id);
        assert.doesNotMatch(markup, /style=/);
    }
    assert.equal(new Set(C.COLORS.map(c => c.name)).size, 12);
    assert.equal(new Set(C.EMBLEMS.map(e => e.name)).size, 24);
});

test('odemykání výplní území a vzácných znaků (blok 38): katalog shodný se serverem, okno Barva a znak se záložkou Výplň, zamčené se zámkem a postupem, obsazené barevné výplně, oznámení', () => {
    // Katalog conquest_look_catalog() v schema.sql: (kind, item, stat, need, ord) ve stejném pořadí jako conquest.js
    const block = /function public\.conquest_look_catalog\(\)[\s\S]*?\$\$;/.exec(schema)[0];
    const rows = [...block.matchAll(/\('(pattern|emblem)', '([a-z-]+)', '([a-z_0-9]+)', (\d+), (\d+)\)/g)].map(m => `${m[1]}|${m[2]}|${m[3]}|${m[4]}`);
    assert.deepEqual(rows, [...C.PATTERNS.map(p => `pattern|${p.id}|${p.stat}|${p.need}`), ...C.RARE_EMBLEMS.map(e => `emblem|${e.id}|${e.stat}|${e.need}`)]);
    const list = (name) => /select array\[([^\]]+)\]/.exec(new RegExp(`function public\\.${name}\\(\\) returns text\\[\\][\\s\\S]*?\\$\\$;`).exec(schema)[0])[1].match(/'([a-z-]+)'/g).map(v => v.slice(1, -1));
    assert.deepEqual(list('conquest_patterns'), C.PATTERNS.map(p => p.id));
    assert.deepEqual(list('conquest_rare_emblems'), C.RARE_EMBLEMS.map(e => e.id));
    for (const item of [...C.PATTERNS, ...C.RARE_EMBLEMS]) assert.ok(item.how && item.how.length > 8 && item.need >= 1, item.id);
    // Smí se použít: základní znak vždy, vzácný a vzor jen odemčené; bez looks (starší databáze) nic navíc
    const looks = { patterns: ['plameny'], emblems: ['sfinga'], new: [{ kind: 'pattern', item: 'plameny', at: '2026-11-12T10:00:00Z' }, { kind: 'emblem', item: 'neznamy', at: null }], stats: { battles: 12, games: 3, sea: 7 } };
    assert.deepEqual([C.emblemAllowed(null, 'lev'), C.emblemAllowed(null, 'sfinga'), C.emblemAllowed(looks, 'sfinga'), C.emblemAllowed(looks, 'gryf')], [true, false, true, false]);
    assert.deepEqual([C.patternAllowed(null, null), C.patternAllowed(null, 'plameny'), C.patternAllowed(looks, 'plameny'), C.patternAllowed(looks, 'duha')], [true, false, true, false]);
    assert.deepEqual(C.lookProgress(looks, C.PATTERN_BY_ID.sachovnice), { have: 3, need: 5 });
    assert.deepEqual(C.lookProgress(looks, C.PATTERN_BY_ID.plameny), { have: 10, need: 10 }, 'nad hranici se nepočítá');
    assert.equal(C.lookHowText(looks, C.RARE_EMBLEM_BY_ID.kraken), 'Dobuď 40 území přes námořní cestu (7/40)');
    assert.equal(C.lookHowText(looks, C.RARE_EMBLEM_BY_ID.gryf), 'Vyhraj na mapě Evropa', 'jedno splnění bez čísel');
    const news = C.lookNews(looks);
    assert.deepEqual(news.map(n => [n.kind, n.id, n.title]), [['pattern', 'plameny', 'Nová výplň území']], 'neznámé vypadne');
    assert.deepEqual(C.COLORED_PATTERNS, ['hermelin', 'zlato', 'brokat', 'duha']);
    const colored = /select array\[([^\]]+)\]/.exec(/function public\.conquest_colored_patterns\(\)[\s\S]*?\$\$;/.exec(schema)[0])[1].match(/'([a-z-]+)'/g).map(v => v.slice(1, -1));
    assert.deepEqual(colored, C.COLORED_PATTERNS, 'barevné výplně shodné se serverem');
    assert.equal(news[0].text, 'Plameny. Najdeš ji v okně Barva a znak.');
    assert.match(C.lookNewsArt(news[0], 'modra', 'lev'), /icons\/vzory\/plameny\.webp/);
    assert.doesNotMatch(C.lookNewsArt(news[0], 'modra', 'lev'), /M0 0H30L24 11L30 22H0Z/, 'vzorek území, ne praporec');
    assert.match(C.lookNewsArt({ kind: 'emblem', id: 'sfinga' }, 'modra', 'lev'), /icons\/znaky\/sfinga\.webp/);
    // Okno: starší databáze jen Barva a Znak se základními znaky
    const old = C.lookHtml({ color: 'modra', emblem: 'vlk', tab: 'emblem' });
    assert.equal((old.match(/data-cq-look-tab=/g) || []).length, 2);
    assert.doesNotMatch(old, /data-cq-rare|data-cq-locked|data-cq-look-info/);
    // S looks: záložka Vzor; znaky 24 + 12 vzácných, zamčené se zámkem (11), klepnutí na zamčený ukáže, jak ho získat
    const emblems = C.lookHtml({ color: 'modra', emblem: 'sfinga', tab: 'emblem', looks });
    assert.equal((emblems.match(/data-cq-look-tab=/g) || []).length, 3);
    assert.equal((emblems.match(/data-cq-emblem=/g) || []).length, 36);
    assert.equal((emblems.match(/data-cq-locked="emblem"/g) || []).length, 11);
    assert.match(emblems, /data-cq-emblem="sfinga" class="cq-stamp relative/, 'odemčený bez zámku');
    assert.match(emblems, /aria-label="Gryf \(zamčený\)"/);
    assert.match(emblems, /Vzácný znak <b>Sfinga<\/b>/);
    const info = C.lookHtml({ color: 'modra', emblem: 'lev', tab: 'emblem', looks, info: { kind: 'emblem', id: 'kraken' } });
    assert.match(info, /data-cq-look-info[^>]*><i data-lucide="lock"[^>]*><\/i><span class="min-w-0"><b>Kraken<\/b> · Dobuď 40 území přes námořní cestu \(7\/40\)/);
    // Výplně: Jen barva + 12 vzorků území, zamčené se zámkem, vybraná v náhledu i v nadpisu
    const patterns = C.lookHtml({ color: 'modra', emblem: 'lev', pattern: 'plameny', tab: 'pattern', looks, info: { kind: 'pattern', id: 'sachovnice' } });
    assert.match(patterns, /data-cq-look-tab="pattern"[^>]*><i data-lucide="brush"[^>]*><\/i>Výplň</);
    assert.doesNotMatch(patterns.split('data-cq-patterns')[1], /M0 0H30L24 11L30 22H0Z/, 'vzorky území, ne praporky');
    assert.equal((patterns.match(/data-cq-pattern=/g) || []).length, 13);
    assert.equal((patterns.match(/data-cq-locked="pattern"/g) || []).length, 11);
    assert.match(patterns, /aria-checked="true" aria-label="Plameny"/);
    assert.match(patterns, /Modrá · Lev · Plameny/);
    assert.match(patterns, /<b>Šachovnice<\/b> · Dohraj 5 her v Dobývání \(3\/5\)/);
    assert.match(C.lookHtml({ color: 'modra', emblem: 'lev', tab: 'pattern', looks }), /aria-checked="true" aria-label="Jen barva"/);
    // Barevnou výplň, kterou ve hře má jiný hráč, vybrat nejde
    const takenHtml = C.lookHtml({ color: 'modra', emblem: 'lev', tab: 'pattern', looks: { ...looks, patterns: ['plameny', 'duha'] }, takenPatterns: ['duha'] });
    assert.match(takenHtml, /aria-label="Duha \(má jiný hráč\)" title="Duha – už má jiný hráč" data-cq-pattern="duha" disabled data-cq-taken="pattern"/);
    assert.match(takenHtml, /Duha už má jiný hráč\./);
    for (const html of [old, emblems, info, patterns]) assert.doesNotMatch(html, /style=|undefined|NaN/);
});

test('výplně území a vzácné znaky (č. 278–296): obrázky existují, masky a výplně se vykreslí bez inline stylů, každé SVG s vlastními id; praporec a pečeť bez výplně', () => {
    // 12 vzorů a 12 vzácných znaků podle docs/ODMENY-DOBYVANI.md, id se nekryjí se základními znaky
    assert.equal(C.PATTERNS.length, 12);
    assert.equal(C.RARE_EMBLEMS.length, 12);
    assert.equal(new Set(C.PATTERNS.map(p => p.id)).size, 12);
    for (const emblem of C.RARE_EMBLEMS) assert.ok(!C.EMBLEMS.some(e => e.id === emblem.id), emblem.id);
    // Všechny dodané obrázky jsou zapojené (každý zdroj v branding/ikony má svůj znak nebo vzor s obrázkem) a soubory existují
    const delivered = fs.readdirSync(path.join(ROOT, 'branding', 'ikony')).filter(f => /^(znak|vzor)-.+\.png$/.test(f)).map(f => f.replace(/\.png$/, ''));
    const wired = [...C.RARE_EMBLEMS.filter(e => e.art).map(e => `znak-${e.art}`), ...C.PATTERNS.filter(p => p.art && p.art.startsWith('vzory/')).map(p => `vzor-${p.art.slice(6)}`)];
    assert.deepEqual([...delivered].sort(), [...wired].sort());
    const webp = (rel) => {
        const file = path.join(ROOT, rel);
        assert.ok(fs.existsSync(file), `${rel} existuje`);
        const head = fs.readFileSync(file).subarray(0, 12);
        assert.equal(head.toString('ascii', 8, 12), 'WEBP', `${rel} je WebP`);
    };
    for (const emblem of C.RARE_EMBLEMS.filter(e => e.art)) {
        webp(C.emblemArtUrl(emblem.art));
        webp(C.emblemArtUrl(emblem.art, true));
        const markup = emblem.draw('#123456');
        assert.match(markup, new RegExp(`<mask id="(cqm\\w+)"[^>]*><image href="icons/znaky/${emblem.art}\\.webp"[^>]*/></mask><rect [^>]*fill="#123456" mask="url\\(#\\1\\)"/>`));
        assert.match(emblem.halo('#654321'), new RegExp(`icons/znaky/${emblem.art}-obrys\\.webp`));
        // Každé vykreslení má vlastní id masky (víc znaků na jedné stránce se nepomíchá)
        assert.notEqual(emblem.draw('#fff').match(/id="([^"]+)"/)[1], emblem.draw('#fff').match(/id="([^"]+)"/)[1]);
        assert.equal(C.emblemOf(emblem.id), emblem);
        assert.doesNotMatch(C.pennantSvg('modra', emblem.id) + C.sealSvg('zluta', emblem.id) + C.emblemSvg(emblem.id), /style=|undefined|NaN/);
    }
    // Znak, jehož obrázek ještě nedorazil, se kreslí základním znakem
    for (const emblem of C.RARE_EMBLEMS.filter(e => !e.art)) assert.equal(emblem.draw('#fff'), C.emblemOf(emblem.fallback).draw('#fff'));
    for (const pattern of C.PATTERNS) {
        if (pattern.art) webp(`icons/${pattern.art}.webp`);
        assert.ok(pattern.mapTile >= 20 && pattern.mapTile <= 300, `${pattern.id}: dlaždice na mapě`);
        for (const color of ['cervena', 'zluta', 'cerna']) {
            const swatch = C.fillSwatchSvg(color, pattern.id);
            const id = swatch.match(/<pattern id="([^"]+)"/)[1];
            assert.match(swatch, new RegExp(`fill="url\\(#${id}\\)"`), `${pattern.id}: vzorek území ve výplni`);
            if (pattern.art) assert.ok(swatch.includes(`href="icons/${pattern.art}.webp"`));
            // Šedý vzor se násobí barvou hráče (filtr na dlaždici), barevný má sytý lem v barvě hráče
            if (pattern.art && !pattern.colored) assert.match(swatch, new RegExp(`<filter id="${id}f"[^>]*><feColorMatrix`));
            if (pattern.colored) assert.ok(swatch.includes(`stroke="${C.colorOf(color).hex}" stroke-width="6"`), `${pattern.id}: lem v barvě hráče`);
            assert.doesNotMatch(swatch, /style=|undefined|NaN/);
        }
    }
    // Praporec a pečeť zůstávají v barvě hráče (vzácný znak ano, výplň ne)
    assert.equal(C.pennantSvg('modra', 'lev', 'h-6 w-8', 'plameny'), C.pennantSvg('modra', 'lev'));
    assert.equal(C.sealSvg('modra', 'lev', 'h-14 w-14', 'plameny'), C.sealSvg('modra', 'lev'));
    assert.match(C.fillSwatchSvg('modra', null), /fill="#2152d0" fill-opacity="0.55"/, 'bez výplně jen barva');
    // Mapa: území hráče se vzorem mají výplň z jednoho <pattern> na hráče (šrafa odpadá), vlaječka jen barvu a vzácný znak; bez vzoru jako dřív
    const state = sampleState();
    state.players[1] = { ...state.players[1], emblem: 'kraken', pattern: 'led' };
    const view = C.viewOf(state, maps.evropa, 'A');
    const svg = C.mapSvg(maps.evropa, view);
    assert.ok(svg.includes('icons/znaky/kraken.webp'));
    assert.equal((svg.match(/<pattern id="cq-fill-/g) || []).length, 1, 'jeden pattern na hráče se vzorem');
    assert.equal((svg.match(/<filter id="cq-fill-1f"/g) || []).length, 1, 'filtr jen na dlaždici');
    assert.match(svg, /<pattern id="cq-fill-1" x="0.00" y="0.00" width="130" height="130" patternUnits="userSpaceOnUse"><image href="icons\/vzory\/led\.webp"/);
    const owned = state.territories.filter(row => row.o === 'B').map(row => row.t);
    for (const t of owned) {
        assert.match(svg, new RegExp(`<path class="cq-wash cq-wash-fill" data-wash="${t}" d="[^"]+" fill="url\\(#cq-fill-1\\)"/>`), `${t}: výplň`);
        assert.doesNotMatch(svg, new RegExp(`data-hatch="${t}"`), `${t}: bez šrafy`);
    }
    for (const t of state.territories.filter(row => row.o === 'A').map(row => row.t)) {
        assert.match(svg, new RegExp(`<path class="cq-wash" data-wash="${t}" d="[^"]+" fill="#d7263d"/>`), `${t}: bez vzoru barva`);
        assert.match(svg, new RegExp(`data-hatch="${t}"`));
    }
    assert.doesNotMatch(svg, /cq-band-strong/, 'šedý vzor: lem jako dřív');
    // Předbarvená dlaždice z aplikace (blob:) místo filtru
    const tiled = C.mapSvg(maps.evropa, { ...view, tiles: { [C.tileKey('led', 'modra')]: 'blob:https://geo.test/abc' } });
    assert.match(tiled, /<pattern id="cq-fill-1"[^>]*><image href="blob:https:\/\/geo\.test\/abc" width="130" height="130" preserveAspectRatio="none"\/><\/pattern>/);
    assert.doesNotMatch(tiled, /<filter id="cq-fill-1f"/);
    // Barevná výplň: obrázek jak je a sytý lem v barvě hráče
    state.players[1] = { ...state.players[1], pattern: 'duha' };
    const rainbow = C.mapSvg(maps.evropa, C.viewOf(state, maps.evropa, 'A'));
    assert.match(rainbow, /<pattern id="cq-fill-1"[^>]*><image href="icons\/vzory\/duha\.webp" width="180" height="180" preserveAspectRatio="none"\/><\/pattern>/);
    assert.match(rainbow, /class="cq-band cq-band-strong" data-band="Q183" d="[^"]+" stroke="#2152d0"/);
    // Koeficienty předbarvení odpovídají filtru
    assert.equal(C.patternTintRows('modra', C.PATTERN_BY_ID.led.pop).map(([a, b]) => `${a.toFixed(3)} 0 0 0 ${b.toFixed(3)}`).join(' ') + ' 0 0 0 1 0', /values="([^"]+)"/.exec(svg.slice(svg.indexOf('<filter id="cq-fill-1f"')))[1]);
    // Náhled mapy v seznamu her: výplň i tam
    const thumb = C.thumbSvg(maps.evropa, { Q183: 1, Q213: 0 }, { 0: 'cervena', 1: 'modra' }, 'h-12 w-14', { 1: 'plameny' });
    assert.match(thumb, /<defs><filter id="(cqf\w+)f"[\s\S]*<pattern id="\1"/);
    assert.match(thumb, /class="cq-thumb-owned" fill="url\(#cqf\w+\)"/);
    assert.match(thumb, /class="cq-thumb-owned" fill="#d7263d"/);
    assert.doesNotMatch(thumb, /style=|undefined|NaN/);
});

test('mapy: data jsou aktuální (scripts/build-dobyvani.js --check), včetně sousedství a regionů v schema.sql', () => {
    const run = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'build-dobyvani.js'), '--check'], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr || run.stdout);
});

for (const id of MAP_IDS) {
    test(`mapa ${id}: území s cestou, bodem uvnitř, sousedy oboustranně, souvislý graf, regiony, ozdoby`, () => {
        const data = maps[id];
        const index = C.indexMap(data);
        assert.equal(data.id, id);
        assert.ok(data.w > 400 && data.h > 400 && Math.max(data.w, data.h) === 1000);
        assert.ok(data.t.length >= 14 && data.t.length <= 60, `${data.t.length} území`);
        assert.ok(fs.statSync(path.join(ROOT, 'data', `dobyvani-${id}.json`)).size < 60000, 'malý soubor');
        assert.ok(data.maxPlayers >= 2 && data.maxPlayers <= 8);
        assert.ok(data.treasures >= 1 && data.treasures <= 5);
        const ids = new Set(data.t.map(t => t.id));
        assert.equal(ids.size, data.t.length);
        for (const item of data.t) {
            assert.ok(item.n && /\p{Lu}/u.test(item.n[0]), item.id);
            assert.ok(['n', 'f', 'm', 'p'].includes(item.g), item.n);
            assert.match(item.d, /^M[-\d. ]+l/);
            const rings = C.parseRings(item.d);
            assert.ok(rings.length >= 1);
            assert.ok(C.pointInRings(item.a[0], item.a[1], rings), `bod popisku ${item.n} leží v území`);
            const [x0, y0, x1, y1] = item.b;
            assert.ok(item.a[0] >= x0 && item.a[0] <= x1 && item.a[1] >= y0 && item.a[1] <= y1);
            assert.ok(item.r > 0);
            assert.ok(item.nb.length >= 1, `${item.n} má souseda`);
            for (const other of item.nb) {
                assert.ok(ids.has(other), `${item.n} → ${other}`);
                assert.ok(index.neighbours.get(other).has(item.id), `sousedství ${item.n} – ${other} oboustranně`);
            }
            assert.ok(index.regionById.has(item.reg), `${item.n} je v regionu`);
        }
        // Souvislý graf: z prvního území se dá dojít všude
        const seen = new Set([data.t[0].id]);
        const queue = [data.t[0].id];
        while (queue.length) for (const next of index.neighbours.get(queue.shift())) if (!seen.has(next)) { seen.add(next); queue.push(next); }
        assert.equal(seen.size, data.t.length, 'souvislý graf');
        // Regiony: každé území právě v jednom, aspoň dvě území, obrys pro zlatou záři
        const inRegions = data.regions.flatMap(region => region.t);
        assert.equal(inRegions.length, data.t.length);
        assert.equal(new Set(inRegions).size, data.t.length);
        for (const region of data.regions) {
            assert.ok(region.t.length >= 2, region.n);
            assert.match(region.d, /^M/);
            region.t.forEach(t => assert.equal(index.byId.get(t).reg, region.id));
        }
        assert.ok(data.regions.length >= 6 && data.regions.length <= 9);
        for (const [a, b] of data.sea) assert.ok(index.neighbours.get(a).has(b), 'námořní spoj je sousedství');
        for (const [x, y] of data.deco) assert.ok(x > 0 && y > 0 && x < data.w && y < data.h);
    });
}

test('Evropa: zadané území a námořní spoje, bez trpasličích států; Rusko evropské, Turecko celé', () => {
    const data = maps.evropa;
    const index = C.indexMap(data);
    const byName = Object.fromEntries(data.t.map(t => [t.n, t.id]));
    for (const name of ['Česko', 'Německo', 'Rusko', 'Turecko', 'Island', 'Kypr', 'Kosovo', 'Lucembursko', 'Severní Makedonie']) assert.ok(byName[name], name);
    for (const name of ['Vatikán', 'San Marino', 'Monako', 'Lichtenštejnsko', 'Andorra', 'Malta']) assert.ok(!byName[name], name);
    const link = (a, b) => index.neighbours.get(byName[a]).has(byName[b]);
    for (const [a, b] of [['Spojené království', 'Francie'], ['Irsko', 'Spojené království'], ['Island', 'Norsko'], ['Island', 'Spojené království'], ['Dánsko', 'Švédsko'],
        ['Dánsko', 'Norsko'], ['Kypr', 'Řecko'], ['Kypr', 'Turecko'], ['Estonsko', 'Finsko'], ['Itálie', 'Albánie'], ['Česko', 'Německo'], ['Polsko', 'Rusko']]) assert.ok(link(a, b), `${a} – ${b}`);
    assert.ok(!link('Česko', 'Francie'));
    // Rusko je jen evropská část: bod popisku západně od Uralu
    const russia = index.byId.get(byName.Rusko);
    assert.ok(russia.a[0] < data.w && russia.b[2] <= data.w + 30);
    assert.equal(data.t.length, 41);
});

test('Amerika: námořní spoje do Karibiku z jihu i ze Střední Ameriky, Karibik souvislý; Grónsko a Francouzská Guyana jako území', () => {
    const data = maps.amerika;
    const index = C.indexMap(data);
    const byName = Object.fromEntries(data.t.map(t => [t.n, t.id]));
    const link = (a, b) => index.neighbours.get(byName[a]).has(byName[b]);
    const sea = (a, b) => data.sea.some(([x, y]) => (x === byName[a] && y === byName[b]) || (x === byName[b] && y === byName[a]));
    for (const [a, b] of [['Kolumbie', 'Jamajka'], ['Venezuela', 'Dominikánská republika'], ['Nikaragua', 'Jamajka'], ['Bahamy', 'Haiti'],
        ['Dominikánská republika', 'Trinidad a Tobago'], ['Venezuela', 'Trinidad a Tobago'], ['Kuba', 'Mexiko'], ['Grónsko', 'Kanada']]) assert.ok(link(a, b) && sea(a, b), `${a} – ${b} po moři`);
    // Vstupy do Karibiku: z Jižní Ameriky aspoň dvě území Karibiku, ze Střední Ameriky aspoň jedno, ne víc než pár
    const into = (region) => new Set(data.t.filter(t => t.reg === region).flatMap(t => t.nb.filter(n => index.byId.get(n).reg === 'karibik')));
    const fromSouth = new Set([...into('sever-jizni-ameriky'), ...into('andy'), ...into('brazilie-jih')]);
    assert.ok(fromSouth.size >= 2 && fromSouth.size <= 3, `z Jižní Ameriky ${[...fromSouth]}`);
    assert.ok(into('stredni-amerika').size >= 1 && into('stredni-amerika').size <= 2, 'ze Střední Ameriky');
    // Karibik je souvislý i bez pevniny (Trinidad přes Malé Antily)
    const caribbean = data.t.filter(t => t.reg === 'karibik').map(t => t.id);
    const seen = new Set([caribbean[0]]);
    const queue = [caribbean[0]];
    while (queue.length) for (const next of index.neighbours.get(queue.shift())) if (caribbean.includes(next) && !seen.has(next)) { seen.add(next); queue.push(next); }
    assert.equal(seen.size, caribbean.length, 'Karibik souvislý');
    // Grónsko: Severní Amerika, jen po moři s Kanadou, vlajka; Francouzská Guyana: Sever Jižní Ameriky, po souši se Surinamem a Brazílií
    const greenland = index.byId.get('Q223'), guiana = index.byId.get('Q3769');
    assert.deepEqual([greenland.n, greenland.reg, greenland.g, greenland.of, greenland.nb], ['Grónsko', 'severni-amerika', 'n', 'Q35', ['Q16']]);
    assert.ok(greenland.fl, 'vlajka Grónska');
    assert.deepEqual([guiana.n, guiana.reg, guiana.g, guiana.of, guiana.nb], ['Francouzská Guyana', 'sever-jizni-ameriky', 'f', 'Q142', ['Q155', 'Q730']]);
    assert.ok(!sea('Francouzská Guyana', 'Surinam') && !sea('Francouzská Guyana', 'Brazílie'));
    // Na pozadí mapy už nejsou (pozadí je jen pevnina mimo hru); na Evropě je Grónsko dál pozadím, Francie bez Guyany
    assert.ok(!maps.evropa.t.some(t => t.id === 'Q223' || t.id === 'Q3769'));
    assert.ok(index.byId.get('Q16').nb.includes('Q223'));
});

test('Grónsko a Francouzská Guyana: otázky (hlavní město, vlajka, soused, odhad, místa podle polohy), správné tvary názvu, ve státních otázkách nejsou státem', () => {
    const t = loadAllTopics();
    const data = maps.amerika;
    const prompts = (id) => {
        const found = new Map();
        for (const level of [0, 1, 2, 3]) for (let n = 0; n < 25; n++) {
            const q = C.buildQuestion({ data, territory: id, level, topics: t, seed: `part|${id}|${level}|${n}` });
            assert.ok(q && q.choices.length === 4 && q.choices.filter(c => c.correct).length === 1, `${id} ${level} ${n}`);
            assert.doesNotMatch(q.prompt, /státem (Grónsko|Francouzská)|ve státě (Grónsko|Francouzská)|státu (Grónsko|Francouzská)/, q.prompt);
            found.set(q.form, [...(found.get(q.form) || []), q]);
        }
        return found;
    };
    const greenland = prompts('Q223');
    const guiana = prompts('Q3769');
    assert.ok(greenland.size >= 4, `Grónsko: ${[...greenland.keys()]}`);
    assert.ok(guiana.size >= 3, `Francouzská Guyana: ${[...guiana.keys()]}`);
    const answer = (q) => q.choices.find(c => c.correct).label;
    assert.ok(greenland.get('capital').every(q => q.prompt === 'Které město je hlavním městem Grónska?' && answer(q) === 'Nuuk'));
    assert.ok(guiana.get('capital').every(q => q.prompt === 'Které město je hlavním městem Francouzské Guyany?' && answer(q) === 'Cayenne'));
    assert.ok(greenland.get('flag').length && greenland.get('flag').every(q => q.prompt === 'Kterou vlajku má Grónsko?'));
    assert.ok((greenland.get('neighbour') || []).every(q => q.prompt === 'Který z těchto států sousedí s Grónskem?' && answer(q) === 'Kanada'));
    assert.ok((guiana.get('neighbour') || []).every(q => q.prompt === 'Který z těchto států sousedí s Francouzskou Guyanou?' && ['Surinam', 'Brazílie'].includes(answer(q))));
    // Portoriko (území USA): Karibik, spojení po moři s Dominikánskou republikou a Trinidadem, otázky a tvary názvu
    const portoriko = prompts('Q1183');
    assert.ok(portoriko.size >= 3, `Portoriko: ${[...portoriko.keys()]}`);
    const pri = C.indexMap(data).byId.get('Q1183');
    assert.deepEqual([pri.n, pri.reg, pri.g, pri.of], ['Portoriko', 'karibik', 'n', 'Q30']);
    assert.ok(pri.nb.includes('Q786') && pri.nb.includes('Q754') && !pri.nb.includes('Q30'), 'jen po moři');
    assert.ok(portoriko.get('capital').every(q => q.prompt === 'Které město je hlavním městem Portorika?' && answer(q) === 'San Juan'));
    assert.ok(portoriko.get('flag').length && portoriko.get('flag').every(q => q.prompt === 'Kterou vlajku má Portoriko?'));
    // Místa Zeměpisu u Francie a Dánska (nebo bez státu) s polohou v území patří území: Cayenne Guyaně, Gunnbjørn Grónsku
    const places = C.placesOf(data, t);
    assert.ok(places.byTerritory.get('Q3769').some(entry => entry.item.n === 'Cayenne'));
    assert.ok(places.byTerritory.get('Q223').some(entry => entry.item.n === 'Gunnbjørn'));
    assert.ok(C.familyPlan({ data, territory: 'Q223', level: 0, topics: t }).some(entry => entry.id === 'mountain'));
    // Státní otázky jiných území: Francouzská Guyana ani Grónsko nejsou možností „Který z těchto států…“
    for (const id of ['Q730', 'Q155', 'Q734', 'Q16', 'Q30']) for (let n = 0; n < 40; n++) {
        const q = C.buildQuestion({ data, territory: id, level: n % 4, topics: t, seed: `state|${id}|${n}` });
        if (/^Který z těchto států/.test(q.prompt)) assert.ok(!q.choices.some(c => c.label === 'Grónsko' || c.label === 'Francouzská Guyana'), q.prompt);
    }
});

test('Česko: 14 krajů s krajskými městy a tvary, sousedství podle skutečných hranic', () => {
    const data = maps.cesko;
    const index = C.indexMap(data);
    assert.equal(data.t.length, 14);
    const byName = Object.fromEntries(data.t.map(t => [t.n, t]));
    assert.deepEqual(byName.Praha.nb, [byName['Středočeský kraj'].id]);
    assert.equal(byName['Jihomoravský kraj'].seat, 'Brno');
    assert.equal(byName['Kraj Vysočina'].loc, 'v Kraji Vysočina');
    for (const item of data.t) if (item.n !== 'Praha' && item.n !== 'Středočeský kraj') assert.ok(item.seat && item.gen && item.loc, item.n);
    assert.ok(index.neighbours.get(byName['Jihočeský kraj'].id).has(byName['Jihomoravský kraj'].id));
    assert.ok(!index.neighbours.get(byName['Karlovarský kraj'].id).has(byName['Středočeský kraj'].id));
    // Místo v Česku se najde ve správném kraji
    assert.equal(C.territoryAt(data, 49.195, 16.608), byName['Jihomoravský kraj'].id);
    assert.equal(C.territoryAt(data, 50.087, 14.421), byName.Praha.id);
    assert.equal(C.territoryAt(data, 49.738, 13.373), byName['Plzeňský kraj'].id);
});

// Ukázkový stav hry: A (já) Česko a Slovensko, B Německo s hradbou a domovem v Polsku
const sampleState = () => ({
    id: 'g1', map: 'evropa', status: 'running', period: 'day', actions: 5, ends_at: '2026-11-15T10:00:00Z',
    players: [
        { id: 'A', display_name: 'Jana', seat: 0, flag_color: 'cervena', emblem: 'lev', me: true, score: 2, score_at: '2026-11-12T10:00:00Z' },
        { id: 'B', display_name: 'Petr', seat: 1, flag_color: 'modra', emblem: 'orel', score: 2, score_at: '2026-11-12T09:00:00Z' }
    ],
    territories: maps.evropa.t.map(t => ({ t: t.id, o: { Q213: 'A', Q214: 'A', Q183: 'B', Q36: 'B' }[t.id] || null, l: t.id === 'Q183' ? 2 : 0, h: t.id === 'Q213' || t.id === 'Q36', p: t.id === 'Q40' })),
    budget: { period: 0, base: 5, regions: 0, treasures: 0, loot: 0, used: 1, total: 5, left: 4 },
    moves: [
        { id: 1, u: 'A', k: 'home', t: 'Q213', r: 'home', n: 0, at: '2026-11-12T10:00:00Z' },
        { id: 2, u: 'A', k: 'attack', t: 'Q214', s: 'Q213', r: 'capture', n: 0, at: '2026-11-12T10:05:00Z' },
        { id: 3, u: 'B', k: 'fortify', t: 'Q183', r: 'fortify', l: 2, n: 0, at: '2026-11-12T10:06:00Z' },
        { id: 4, u: 'A', k: 'attack', t: 'Q183', s: 'Q213', r: 'breach', v: 'B', l: 1, n: 0, at: '2026-11-12T10:07:00Z' },
        { id: 5, u: 'B', k: 'attack', t: 'Q214', r: 'fail', v: 'A', n: 0, at: '2026-11-12T10:08:00Z' },
        { id: 6, u: 'A', k: 'attack', t: 'Q41', r: 'capture', p: true, n: 0, at: '2026-11-12T10:09:00Z' },
        { id: 7, u: 'B', k: 'attack', t: 'Q213', r: 'capture', h: true, v: 'A', n: 0, at: '2026-11-12T10:10:00Z' },
        { id: 8, u: 'A', k: 'fortify', t: 'Q214', r: 'fortify', l: 1, n: 0, at: '2026-11-12T10:11:00Z' }
    ]
});

test('pohled hry: cíle útoku jen sousedé, opevnění do 2 (domov 3), zdroje útoku od nejbližšího, pořadí se shodou', () => {
    const view = C.viewOf(sampleState(), maps.evropa, 'A');
    assert.equal(view.me.id, 'A');
    assert.ok(view.targets.has('Q183') && view.targets.has('Q40') && view.targets.has('Q36'));
    assert.ok(!view.targets.has('Q142'), 'Francie nesousedí');
    assert.ok(!view.targets.has('Q213'), 'vlastní není cíl');
    assert.deepEqual(C.actionsFor(view, 'Q183'), { attack: true, fortify: false, reason: '' });
    assert.equal(C.actionsFor(view, 'Q142').attack, false);
    assert.match(C.actionsFor(view, 'Q142').reason, /sousedí s tvým/);
    assert.deepEqual(C.actionsFor(view, 'Q213'), { attack: false, fortify: true, reason: '' });
    // Polsko (sousedí s Českem i Slovenskem): zdroje oba, bližší první
    assert.deepEqual(C.sourcesFor(view, 'Q36').sort(), ['Q213', 'Q214']);
    // Hradba na běžném území je maximum
    const walled = C.viewOf({ ...sampleState(), territories: sampleState().territories.map(row => (row.t === 'Q214' ? { ...row, l: 2 } : row)) }, maps.evropa, 'A');
    assert.match(C.actionsFor(walled, 'Q214').reason, /naplno/);
    // Bez tahů nic
    const tired = C.viewOf({ ...sampleState(), budget: { ...sampleState().budget, left: 0 } }, maps.evropa, 'A');
    assert.equal(C.actionsFor(tired, 'Q183').attack, false);
    assert.match(C.actionsFor(tired, 'Q183').reason, /V tomhle kole už nemáš žádný tah/);
    // Pořadí: shoda bodů → kdo dosáhl dřív (B)
    assert.deepEqual(view.ranking.map(p => [p.id, p.place]), [['B', 1], ['A', 2]]);
    assert.equal(C.maxLevel(true), 3);
    assert.equal(C.maxLevel(false), 2);
    // Celý region: Britské ostrovy (2 území) hráče A
    const region = C.viewOf({ ...sampleState(), territories: sampleState().territories.map(row => (['Q145', 'Q27'].includes(row.t) ? { ...row, o: 'A' } : row)) }, maps.evropa, 'A');
    assert.deepEqual(region.regionsOf('A'), ['britske-ostrovy']);
    assert.equal(region.scoreOf('A'), 4 + 2);
});

test('otázky: na každé mapě pro každé území a úroveň 4 možnosti, jedna správná, různé názvy; stejné semínko = stejná otázka', () => {
    const t = loadTopics();
    const kinds = new Map();
    for (const id of MAP_IDS) {
        const data = maps[id];
        for (const item of data.t) {
            for (const level of [0, 1, 2, 3]) {
                const question = C.buildQuestion({ data, territory: item.id, level, topics: t, seed: `test|${level}` });
                assert.ok(question, `${id} ${item.n} úroveň ${level}`);
                assert.equal(question.choices.length, 4);
                assert.equal(question.choices.filter(choice => choice.correct).length, 1, `${item.n}: jedna správná`);
                assert.equal(new Set(question.choices.map(choice => choice.label)).size, 4);
                assert.ok(question.prompt.endsWith('?'), question.prompt);
                assert.ok(question.difficulty >= 1 && question.difficulty <= 3);
                kinds.set(question.form, (kinds.get(question.form) || 0) + 1);
                assert.ok(C.FORM_IDS.includes(question.form), question.form);
                if (question.kind === 'map') {
                    const rings = C.parseRings(item.d);
                    question.choices.forEach(choice => assert.ok(C.pointInRings(choice.point[0], choice.point[1], rings), `${item.n}: bod na mapě v území`));
                }
                if (question.images) question.choices.forEach(choice => assert.match(choice.image, /^https:\/\/upload\.wikimedia\.org\//));
            }
        }
    }
    for (const form of ['capital', 'flag', 'map', 'neighbour', 'text', 'facts', 'year', 'photo', 'estimate']) assert.ok(kinds.get(form) > 10, `forma ${form}: ${kinds.get(form)}`);
    const one = C.buildQuestion({ data: maps.evropa, territory: 'Q142', level: 2, topics: t, seed: 'g|attack|1|3' });
    const two = C.buildQuestion({ data: maps.evropa, territory: 'Q142', level: 2, topics: t, seed: 'g|attack|1|3' });
    assert.deepEqual(one, two);
    // Kraj: krajské město, místo v kraji
    const brno = C.buildQuestion({ data: maps.cesko, territory: 'Q192697', level: 0, topics: t, seed: 'kraj' });
    assert.ok(brno);
    const seat = Array.from({ length: 80 }, (_, n) => C.buildQuestion({ data: maps.cesko, territory: 'Q192697', level: 0, topics: t, seed: `s${n}` })).find(q => q.kind === 'capital');
    assert.ok(seat, 'otázka na krajské město');
    assert.equal(seat.prompt, 'Které město je krajským městem Jihomoravského kraje?');
    assert.equal(seat.choices.find(choice => choice.correct).label, 'Brno');
});

// --- Rodiny otázek ze všech témat: rozložení, jednoznačnost, obtížnost, čeština ---
const Chain = require('../chain.js');
const core = require('../quiz-core.js');
const plain = (text) => core.normalizeAnswer(text);
// Otázky jako při měření: každé území každé mapy × úroveň 0–2 × 6 semínek
let built = null;
const allQuestions = () => {
    if (built) return built;
    const t = loadAllTopics();
    built = [];
    for (const id of MAP_IDS) for (const item of maps[id].t) for (const level of [0, 1, 2]) for (let s = 0; s < 6; s++) {
        built.push({ map: id, item, level, question: C.buildQuestion({ data: maps[id], territory: item.id, level, topics: t, seed: `rozlozeni|${s}` }) });
    }
    return built;
};
// Otázky každé rodiny zvlášť (i vzácné rodiny jako sochy nebo opery): každé území, úroveň 0 a 2
let byFamily = null;
const familyQuestions = () => {
    if (byFamily) return byFamily;
    const t = loadAllTopics();
    byFamily = [];
    for (const id of MAP_IDS) for (const family of C.FAMILY_IDS) for (const item of maps[id].t) for (const level of [0, 2]) {
        const question = C.buildQuestion({ data: maps[id], territory: item.id, level, topics: t, seed: `rodina|${level}`, only: family });
        if (question) byFamily.push({ map: id, item, level, question });
    }
    return byFamily;
};

test('otázky: skupiny a formy (asi třetina otázky Mudrlanta, třetina krátké otázky, zbytek stát, mapa, odhad a vztahové rodiny)', () => {
    const t = loadAllTopics();
    const percent = (value) => `${(value * 100).toFixed(1)} %`;
    const groups = {};
    const forms = {};
    const families = {};
    for (const { map, item, level, question } of allQuestions()) {
        assert.ok(question, `${map} ${item.n} úroveň ${level}`);
        assert.ok(C.FORM_IDS.includes(question.form), question.form);
        if (question.group !== 'kviz') assert.equal(question.domain, C.FAMILY_DOMAIN[question.family] || 'geo', question.family);
        groups[map] = groups[map] || {};
        groups[map][question.group] = (groups[map][question.group] || 0) + 1;
        forms[map] = forms[map] || {};
        forms[map][question.form] = (forms[map][question.form] || 0) + 1;
        if (question.group === 'mudrlant' || question.form === 'photo') { families[map] = families[map] || new Set(); families[map].add(question.family); }
    }
    const share = (counts, key) => (counts[key] || 0) / Object.values(counts).reduce((a, b) => a + b, 0);
    // Rozložení skupin (úrovně 0–2): v Evropě otázky Mudrlanta a krátké otázky půl na půl, žádná skupina nepřevládá; v Asii mají
    // malé státy málo známých položek, takže víc krátkých otázek
    const LIMITS = { evropa: { mudrlant: [0.3, 0.5], kviz: [0.26, 0.45], forms: [0.04, 0.14], state: [0.05, 0.15], relational: [0.03, 0.17] },
        asie: { mudrlant: [0.18, 0.36], kviz: [0.35, 0.55], forms: [0.03, 0.12], state: [0.06, 0.19], relational: [0.05, 0.2] } };
    for (const [map, limits] of Object.entries(LIMITS)) {
        for (const [group, [low, high]] of Object.entries(limits)) {
            const value = share(groups[map], group);
            assert.ok(value >= low && value <= high, `${map}: skupina ${group} ${percent(value)} (${percent(low)}–${percent(high)})`);
        }
        // Na Evropě a v Asii jsou všechny formy a otázky Mudrlanta z mnoha rodin
        for (const form of C.FORM_IDS) assert.ok(MAP_IDS.some(other => forms[other][form] > 0), `forma ${form}`);
        assert.ok(families[map].size >= (map === 'evropa' ? 25 : 15), `${map}: rodiny otázek Mudrlanta ${[...families[map]].join(', ')}`);
    }
    // Žádná forma (kromě popisu) nepřeváží: letopočet, fakta i obrázek nejvýš čtvrtina otázek
    for (const map of MAP_IDS) for (const form of ['year', 'facts', 'photo', 'estimate', 'flag', 'capital', 'neighbour', 'map']) assert.ok(share(forms[map], form) <= 0.25, `${map}: ${form} ${percent(share(forms[map], form))}`);
    // Obrázek (jeden obrázek, čtyři možnosti textem) je asi pětina až čtvrtina otázek skupiny Mudrlant tam, kde to data dovolí
    // (Evropa, Česko; dřív asi 6 % všech otázek), letopočet, odhad, mapa a stát si podíl drží
    for (const map of ['evropa', 'cesko']) {
        const photo = (forms[map].photo || 0) / groups[map].mudrlant;
        assert.ok(photo >= 0.18 && photo <= 0.3, `${map}: obrázek ${percent(photo)} otázek Mudrlanta`);
        assert.ok(share(forms[map], 'photo') >= 0.06, `${map}: obrázek ${percent(share(forms[map], 'photo'))} všech otázek`);
        assert.ok(share(forms[map], 'year') >= 0.05 && share(forms[map], 'estimate') >= 0.02 && share(forms[map], 'map') >= 0.015, `${map}: letopočet, odhad a mapa zůstanou`);
    }
    // Asie a Amerika podobně; v Africe má většina států méně než čtyři použitelná místa či osoby jedné rodiny, obrázek je tam vzácný
    for (const map of ['asie', 'amerika']) {
        const photo = (forms[map].photo || 0) / groups[map].mudrlant;
        assert.ok(photo >= 0.12 && photo <= 0.36, `${map}: obrázek ${percent(photo)} otázek Mudrlanta`);
    }
    assert.ok(forms.afrika.photo > 0, 'afrika: obrázek');
    // Plán Francie: skupiny podle GROUPS, podíly dávají 1; bez sítě (local) jen místní formy
    // a podíl popisu a faktů převezmou vztahové rodiny (nejvýš RELATIONAL_CAP)
    const plan = C.formPlan({ data: maps.evropa, territory: 'Q142', level: 2, topics: t });
    const planGroups = {};
    plan.forEach(entry => { planGroups[entry.group] = (planGroups[entry.group] || 0) + entry.share; });
    assert.ok(Math.abs(plan.reduce((sum, entry) => sum + entry.share, 0) - 1) < 1e-9);
    for (const [group, value] of Object.entries(C.GROUPS)) assert.ok(Math.abs(planGroups[group] - value) < 1e-9, `Francie: ${group} ${percent(planGroups[group])}`);
    assert.ok(plan.length >= 20 && plan.every(entry => C.FORM_IDS.includes(entry.id)), `Francie: ${plan.length} druhů`);
    const local = C.formPlan({ data: maps.evropa, territory: 'Q142', level: 2, topics: t, local: true });
    assert.deepEqual(local.map(entry => entry.id).filter(id => ['text', 'facts', 'photo'].includes(id)), []);
    assert.ok(Math.abs(local.find(entry => entry.id === 'relational').share - C.RELATIONAL_CAP) < 1e-9, JSON.stringify(local));
    // Výš víc popisu a faktů, méně obrázků (těžší formy); obrázek je ve skupině mudrlant, plán Francie asi čtvrtina jejích otázek
    const low = C.formPlan({ data: maps.evropa, territory: 'Q142', level: 0, topics: t });
    const high = C.formPlan({ data: maps.evropa, territory: 'Q142', level: 3, topics: t });
    const of = (list, id) => list.find(entry => entry.id === id).share;
    assert.ok(of(high, 'text') > of(low, 'text') && of(high, 'photo') < of(low, 'photo'), 'úroveň 3: víc popisu, méně obrázků');
    assert.equal(low.find(entry => entry.id === 'photo').group, 'mudrlant');
    for (const [list, lowest, highest] of [[low, 0.24, 0.3], [high, 0.18, 0.24]]) {
        const photo = of(list, 'photo') / C.GROUPS.mudrlant;
        assert.ok(photo >= lowest && photo <= highest, `plán Francie: obrázek ${percent(photo)} skupiny Mudrlant`);
    }
    // Malý stát bez položek pro otázky Mudrlanta (Litva): vztahové rodiny převezmou nejvýš RELATIONAL_CAP, zbytek stát, mapa a odhad
    const small = C.formPlan({ data: maps.evropa, territory: 'Q37', level: 0, topics: t });
    assert.ok(!small.some(entry => ['text', 'facts', 'photo'].includes(entry.id)), small.map(entry => entry.id).join(', '));
    assert.ok(Math.abs(of(small, 'relational') - C.RELATIONAL_CAP) < 1e-9);
    assert.equal(C.RELATIONAL_CAP, 0.18);

    // Vztahové rodiny (záloha) dál podle oborů: plán Francie podle DOMAINS, žádná rodina nad FAMILY_CAP, podíly dávají 1
    const familyPlan = C.familyPlan({ data: maps.evropa, territory: 'Q142', level: 0, topics: t });
    const planDomains = {};
    familyPlan.forEach(entry => { planDomains[entry.domain] = (planDomains[entry.domain] || 0) + entry.share; });
    assert.ok(Math.abs(familyPlan.reduce((sum, entry) => sum + entry.share, 0) - 1) < 1e-9);
    const present = Object.keys(planDomains).reduce((sum, domain) => sum + C.DOMAINS[domain], 0);
    for (const [domain, value] of Object.entries(planDomains)) assert.ok(Math.abs(value - C.DOMAINS[domain] / present) < 0.03, `Francie: ${domain} ${percent(value)}`);
    familyPlan.forEach(entry => assert.ok(entry.share <= C.FAMILY_CAP + 1e-9, `${entry.id} ${percent(entry.share)}`));
    const smallFamilies = C.familyPlan({ data: maps.evropa, territory: 'Q37', level: 0, topics: t });
    assert.ok(smallFamilies.every(entry => entry.domain === 'geo'), smallFamilies.map(entry => entry.id).join(', '));
    // Každá rodina jde aspoň na jedné mapě sestavit (i vzácné: sochy, obrazy, filmy, hudební díla, opery), Česko má i svoje
    const any = new Set(familyQuestions().map(entry => entry.question.family));
    for (const family of C.FAMILY_IDS) assert.ok(any.has(family), `rodina ${family}`);
    const czech = new Set(familyQuestions().filter(entry => entry.map === 'cesko').map(entry => entry.question.family));
    for (const family of ['castle', 'club', 'venue', 'battle', 'band', 'bigcity', 'neighbour']) assert.ok(czech.has(family), `Česko: rodina ${family}`);
});

test('otázky ze všech témat: 4 různé možnosti, jedna správná, odpověď nezazní v otázce a (u vztahových otázek) neprozradí území ani jeho (krajské) hlavní město', () => {
    const capitals = new Map(loadAllTopics().zemepis.filter(it => it.c === 'stat').map(it => [it.q, (it.f || {}).cap]));
    const GENERIC = new Set(['kraj', 'republika', 'demokraticka', 'spojene', 'staty', 'americke', 'kralovstvi', 'severni', 'jizni', 'vychodni', 'zapadni', 'rovnikova', 'arabske', 'emiraty']);
    const stems = (name) => plain(name).split(' ').filter(word => word.length >= 4 && !GENERIC.has(word)).map(word => word.slice(0, 5));
    for (const { map, item, question } of [...allQuestions(), ...familyQuestions()]) {
        const where = `${map} ${item.n}: ${question.prompt}`;
        assert.equal(question.choices.length, 4, where);
        assert.equal(question.choices.filter(choice => choice.correct).length, 1, where);
        assert.equal(new Set(question.choices.map(choice => plain(choice.label))).size, 4, where);
        assert.ok(question.prompt.endsWith('?'), where);
        assert.ok(question.difficulty >= 1 && question.difficulty <= 3);
        // Otázky na položku území (Mudrlant, letopočet, odhad): všechny možnosti jsou z území, takže jméno území nic neprozradí;
        // u letopočtu a odhadu otázka položku jmenuje (odpověď je číslo)
        if (question.answerItem) {
            assert.ok(['mudrlant', 'year', 'number', 'kviz'].includes(question.kind), where);
            // Krátké otázky (conquest-otazky.js) hlídá tests/conquest-otazky.test.js
            if (question.group === 'kviz') continue;
            if (question.kind === 'mudrlant') assert.ok(!` ${plain(question.prompt)} `.includes(` ${plain(question.answerItem)} `), where);
            else assert.ok(plain(question.prompt).includes(plain(question.answerItem)), where);
            continue;
        }
        if (question.kind === 'map' || question.images) continue;
        const answer = question.choices.find(choice => choice.correct).label;
        assert.ok(!` ${plain(question.prompt)} `.includes(` ${plain(answer)} `), `${where} → ${answer}`);
        const words = plain(answer).split(' ');
        const giveaways = [item.n, ...(question.family === 'capital' ? [] : [item.loc ? item.seat : capitals.get(item.id)])].filter(Boolean);
        for (const stem of giveaways.flatMap(stems)) assert.ok(!words.some(word => word.startsWith(stem)), `${where} → ${answer} (${stem})`);
    }
});

test('otázky ze všech témat: vztahové otázky (správná možnost vazbu splňuje, nesprávné ne: ani jmenovec, dvojí národnost, popis), otázky Mudrlanta (všechny možnosti z území), letopočty a odhady, známost podle úrovně', () => {
    const t = loadAllTopics();
    const UK = 'Spojené království';
    const SOVIET = ['Rusko', 'Ukrajina', 'Bělorusko', 'Moldavsko', 'Lotyšsko', 'Litva', 'Estonsko', 'Gruzie', 'Arménie', 'Ázerbájdžán', 'Kazachstán', 'Uzbekistán', 'Turkmenistán', 'Tádžikistán', 'Kyrgyzstán'];
    const YUGO = ['Srbsko', 'Chorvatsko', 'Slovinsko', 'Bosna a Hercegovina', 'Černá Hora', 'Severní Makedonie', 'Kosovo'];
    // Země v datech, které jsou celé dnešním státem (části států, starší názvy, německé a italské země, starověký Egypt)
    const LAND = { USA: ['Spojené státy americké'], Anglie: [UK], Skotsko: [UK], Wales: [UK], 'Severní Irsko': [UK], 'Království Velké Británie': [UK], 'Spojené království Velké Británie a Irska': [UK, 'Irsko'],
        'Západní Německo': ['Německo'], 'Německá demokratická republika': ['Německo'], 'Italské království': ['Itálie'], 'Nizozemské království': ['Nizozemsko'], 'Rumunské království': ['Rumunsko'],
        'Protektorát Čechy a Morava': ['Česko'], 'Československo': ['Česko', 'Slovensko'], 'Sovětský svaz': SOVIET, 'Jugoslávie': YUGO, 'Socialistická federativní republika Jugoslávie': YUGO,
        'Srbsko a Černá Hora': ['Srbsko', 'Černá Hora', 'Kosovo'], Flandry: ['Belgie', 'Nizozemsko', 'Francie'], 'Württemberské království': ['Německo'], 'Bavorské království': ['Německo'],
        'Saské království': ['Německo'], 'Hesenské velkovévodství': ['Německo'], 'Hesensko-Kasselsko': ['Německo'], Hamburk: ['Německo'], 'Sasko-výmarsko-eisenašské vévodství': ['Německo'],
        'Toskánské velkovévodství': ['Itálie'], 'Florentská republika': ['Itálie'], Florencie: ['Itálie'], 'Neapolské království': ['Itálie'], 'Sicilské království': ['Itálie'],
        'Spojené provincie nizozemské': ['Nizozemsko'], 'Gdaňsk': ['Polsko'], 'starověký Egypt': ['Egypt'], 'Ptolemaiovský Egypt': ['Egypt'] };
    const landNames = (land) => (Array.isArray(land) ? land : String(land || '').split(/,\s*/)).filter(Boolean).flatMap(name => LAND[name] || [name]);
    // Stavby Architektury jsou ve čtyřech kategoriích (stavby, hrady a zámky, mosty a tunely, mrakodrapy)
    const ARCHITECTURE_BUILDINGS = ['architektura:stavby', 'architektura:hrady', 'architektura:mosty', 'architektura:mrakodrapy'];
    const SOURCES = { city: ['zemepis:mesto'], building: ['zemepis:stavba', ...ARCHITECTURE_BUILDINGS], castle: ['zemepis:stavba', ...ARCHITECTURE_BUILDINGS], mountain: ['zemepis:hora'], lake: ['zemepis:jezero'],
        island: ['zemepis:ostrov'], nature: ['zemepis:priroda'], river: ['zemepis:reka'], region: ['vlajky:regiony'], writer: ['literatura:spisovatele'], musician: ['hudba:skladatele', 'hudba:hudebnici'],
        band: ['hudba:kapely'], artist: ['umeni:umelci', 'umeni:fotografove', 'umeni:ilustratori'], architect: ['architektura:architekti'], filmmaker: ['film:reziseri'], actor: ['film:herci'],
        athlete: ['sport:sportovci'], ruler: ['historie:statnik', 'historie:panovnik'], politician: ['historie:statnik', 'historie:osobnost'], historic: ['historie:osobnost'],
        event: ['historie:udalosti', 'historie:bitva'], physicist: ['fyzika:fyzici'], astronomer: ['fyzika:astronomove'], chemist: ['chemie:chemici'], invention: ['fyzika:vynalezy'],
        book: ['literatura:dila'], 'music-work': ['hudba:dila', 'hudba:opery'], opera: ['hudba:opery'], painting: ['umeni:obrazy'], sculpture: ['umeni:sochy'],
        film: ['film:filmy', 'film:animovane'], club: ['sport:kluby'], venue: ['sport:sportoviste'], olympics: ['sport:olympiady'], battle: ['historie:bitva'], dog: ['biologie:plemena'] };
    // Místa: odpověď smí být i méně známá (území bez známé řeky), nesprávné možnosti nízko známé
    const PLACES = new Set(['city', 'building', 'castle', 'mountain', 'lake', 'island', 'nature', 'river', 'region']);
    const PERSON_TOPICS = ['literatura', 'hudba', 'umeni', 'architektura', 'film', 'sport', 'historie', 'fyzika', 'chemie'];
    const byName = new Map();
    const byQ = new Map();
    const personNamed = new Map();
    for (const topic of ALL_TOPICS) for (const it of t[topic]) {
        const key = `${topic}:${it.c}|${plain(it.n)}`;
        if (!byName.has(key)) byName.set(key, []);
        byName.get(key).push(it);
        byQ.set(`${topic}:${it.q}`, it);
        if (PERSON_TOPICS.includes(topic) && it.f && it.f.born !== undefined) { if (!personNamed.has(plain(it.n))) personNamed.set(plain(it.n), []); personNamed.get(plain(it.n)).push(it); }
    }
    const named = (family, label) => SOURCES[family].flatMap(source => byName.get(`${source}|${plain(label)}`) || []);
    // Kraj: obec podle Vlajek a znaků (f.kraj), jinak podle polohy
    const krajIds = new Map(maps.cesko.t.map(item => [item.n, item.id]));
    const krajOfTown = new Map();
    for (const it of t.vlajky) if (it.c === 'cesko' && (it.f || {}).kraj) { const key = plain(it.n); krajOfTown.set(key, krajOfTown.has(key) ? null : krajIds.get(it.f.kraj)); }
    const krajOf = (it) => (it.c === 'mesto' && krajOfTown.get(plain(it.n)) !== undefined ? krajOfTown.get(plain(it.n)) : krajIds.get(require('../conquest-otazky.js').krajFromText(it.d)) || (Number.isFinite(it.la) ? C.territoryAt(maps.cesko, it.la, it.lo) : null));
    const czechTown = new Map(t.zemepis.filter(it => it.c === 'mesto' && (it.co || []).includes('Q213')).map(it => [it.n, it]));
    const nations = (text) => Chain.nationalitiesIn(text || '');
    const personFits = (it, item) => Boolean(it) && [...landNames((it.f || {}).land), ...nations(`${it.ty || ''} ${it.d || ''}`)].includes(item.n);
    // Autor díla: Q z dat (malíř a sochař i z jiného tématu, Michelangelo je se zemí jen mezi architekty), u soch i jméno;
    // vynálezce podle jména (všechny osobnosti toho jména)
    const authorsOf = (family, it) => {
        const f = it.f || {};
        if (family === 'painting' || family === 'sculpture') {
            const found = f.bq ? PERSON_TOPICS.map(topic => byQ.get(`${topic}:${f.bq}`)).filter(Boolean) : [];
            return found.length ? found : family === 'sculpture' && f.by ? personNamed.get(plain(f.by)) || [] : [];
        }
        const own = byQ.get({ book: `literatura:${f.byq}`, 'music-work': `hudba:${f.byq}`, opera: `hudba:${f.byq}`, film: `film:${f.dirq}` }[family]);
        if (own) return [own];
        return family === 'invention' && f.by ? personNamed.get(plain(f.by)) || [] : [];
    };
    // Splňuje položka vazbu na území (u nesprávných možností i podle popisu)?
    const fits = (family, it, item, map) => {
        const f = it.f || {};
        if (map === 'cesko') {
            if (family === 'band') return krajOf(czechTown.get(f.city) || {}) === item.id;
            // Osobnosti: kraj narození (data/dobyvani-otazky.json, rodaci)
            if (f.born !== undefined) return ((t.dobyvani.rodaci || {})[item.id] || []).includes(it.q);
            return krajOf(it) === item.id;
        }
        const own = landNames(f.land).includes(item.n) || nations(it.d).includes(item.n);
        if (['book', 'music-work', 'opera', 'painting', 'sculpture', 'film', 'invention'].includes(family)) return own || authorsOf(family, it).some(author => personFits(author, item));
        if (family === 'dog') return own || nations(it.n).includes(item.n);
        // Území, které není státem (of): místo jeho státu nebo bez státu s polohou v území
        const part = item.of && Number.isFinite(it.la) && (!(it.co || []).length || it.co.includes(item.of))
            && C.pointInRings(...C.project(maps[map], it.la, it.lo), C.parseRings(item.d));
        if (SOURCES[family][0].startsWith('zemepis') || ['region', 'olympics', 'battle', 'event', 'building', 'castle'].includes(family)) return (it.co || []).includes(item.id) || own || Boolean(part);
        if (family === 'club' || family === 'venue') return own;
        return personFits(it, item);
    };
    // Rodina mimo zeměpis jde pro území, jen když má mezi daty aspoň jednu známou správnou odpověď (k = 1, ne pro znalce)
    const knownFor = new Map();
    const hasKnown = (family, item, map) => {
        const key = `${family}|${map}|${item.id}`;
        if (!knownFor.has(key)) knownFor.set(key, SOURCES[family].some(source => { const [topic, c] = source.split(':'); return t[topic].some(it => it.c === c && it.k === 1 && it.x !== 1 && fits(family, it, item, map)); }));
        return knownFor.get(key);
    };
    // Mytologie: území → mytologie (f.my), příbuzné mytologie (jejich postavy nesmí být nesprávnou možností) a slova v otázce
    const MYTH_OF = { Řecko: 'řecká', Itálie: 'římská', Egypt: 'egyptská', Norsko: 'severská', Švédsko: 'severská', Dánsko: 'severská', Island: 'severská', Irsko: 'keltská',
        'Spojené království': 'artušovské legendy', Česko: 'české pověsti', Indie: 'indická', Čína: 'čínská', Japonsko: 'japonská', Mexiko: 'aztécká', Peru: 'incká', Irák: 'mezopotámská', Írán: 'perská' };
    const MYTH_RELATED = { řecká: ['římská'], římská: ['řecká'], keltská: ['artušovské legendy'], 'artušovské legendy': ['keltská'], 'české pověsti': ['slovanská'], indická: ['perská'],
        perská: ['indická', 'mezopotámská'], čínská: ['japonská'], japonská: ['čínská'], aztécká: ['mayská'], mezopotámská: ['kanaánská', 'židovsko-křesťanská', 'perská'] };
    const MYTH_WORDS = { 'artušovské legendy': 'artušovských legend', 'české pověsti': 'českých pověstí' };
    const mythWords = (my) => MYTH_WORDS[my] || `${my.replace(/á$/, 'é')} mytologie`;
    const myths = new Map();
    for (const it of t.mytologie) { if (!myths.has(plain(it.n))) myths.set(plain(it.n), []); myths.get(plain(it.n)).push(it); }
    // Území, která nejsou státem (Grónsko, Francouzská Guyana), mají hlavní město, obyvatele a rozlohu v datech mapy
    const parts = MAP_IDS.flatMap(id => maps[id].t.filter(item => item.of)).map(item => [item, { cap: item.cap, pop: item.pop, area: item.area }]);
    const stat = new Map([...t.zemepis.filter(it => it.c === 'stat').map(it => [it.q, it.f]), ...parts.map(([item, f]) => [item.id, f])]);
    const statByName = new Map([...t.zemepis.filter(it => it.c === 'stat').map(it => [it.n, it.f]), ...parts.map(([item, f]) => [item.n, f])]);
    // „68 milionů“, „4,4 milionu“, „620 tisíc“, „9 300 km²“ → číslo
    const parseNumber = (label) => {
        const value = Number(label.replace(/km²/, '').replace(/[^\d,]/g, '').replace(',', '.'));
        return value * (/miliard/.test(label) ? 1e9 : /milion/.test(label) ? 1e6 : /tisíc/.test(label) ? 1e3 : 1);
    };
    const checked = {};
    // Otázky Mudrlanta každé formy zvlášť (i vzácné rodiny a úroveň 3): Evropa, Asie, Česko. Letopočty se dvěma semínky – letopočet
    // filmu je vzácný a s jedním semínkem by na něj stačilo, aby nové položky jiného tématu (astronomové Fyziky) změnily los území
    const mudrlantQuestions = [];
    for (const id of ['evropa', 'asie', 'cesko']) for (const form of ['text', 'facts', 'photo', 'year', 'estimate']) for (const item of maps[id].t) for (const level of [0, 1, 2, 3]) {
        for (const seed of form === 'year' ? ['mudrlant|year', 'mudrlant|letopocet'] : [`mudrlant|${form}`]) {
            const question = C.buildQuestion({ data: maps[id], territory: item.id, level, topics: t, seed, only: form });
            if (question) mudrlantQuestions.push({ map: id, item, level, question });
        }
    }
    const topicOfItem = new Map(ALL_TOPICS.flatMap(topic => t[topic].map(it => [it, topic])));
    const YEAR_FIELDS = ['born', 'year', 'from', 'opened', 'y'];
    const MAGNITUDE_FIELD = { mountain: 'elev', river: 'len', building: 'h', island: 'area', lake: 'area', venue: 'capacity', city: 'pop' };
    const sexOf = (it) => (it.sx === 'f' ? 'f' : 'm');
    const PERSON_FAMILIES = new Set(['writer', 'musician', 'artist', 'architect', 'filmmaker', 'actor', 'athlete', 'ruler', 'politician', 'historic', 'physicist', 'astronomer', 'chemist']);
    const MUDRLANT_PLACES = new Set(['city', 'building', 'castle', 'mountain', 'lake', 'island', 'nature', 'river', 'region', 'venue']);
    for (const { map, item, level, question } of [...allQuestions(), ...familyQuestions(), ...mudrlantQuestions]) {
        const family = question.family;
        if (question.group === 'kviz') continue;
        const where = `${map} ${item.n} L${level}: ${question.prompt} [${question.choices.map(choice => `${choice.correct ? '*' : ''}${choice.label}`).join(' | ')}]`;
        const right = question.choices.find(choice => choice.correct);
        const wrong = question.choices.filter(choice => !choice.correct);
        if (question.kind === 'mudrlant') {
            // Všechny čtyři možnosti patří k území (záhlaví ho prozradí, podle národnosti nesmí jít nic vyloučit), jsou ze stejného tématu,
            // u osob stejného pohlaví; známost: na úrovni 0–1 všechny známé (u míst správná odpověď, nesprávné místo smí být méně známé,
            // když území víc známých míst nemá), výš nikdy pro znalce
            const found = question.choices.map(choice => named(family, choice.label).filter(it => fits(family, it, item, map)));
            found.forEach((list, i) => assert.ok(list.length > 0, `z území: ${question.choices[i].label} (${where})`));
            const topicsOf = (list) => new Set(list.map(it => topicOfItem.get(it)));
            assert.ok([...topicsOf(found[0])].some(topic => found.every(list => topicsOf(list).has(topic))), `stejné téma: ${where}`);
            if (PERSON_FAMILIES.has(family)) assert.equal(new Set(found.map(list => sexOf(list[0]))).size, 1, `stejné pohlaví: ${where}`);
            for (const [i, list] of found.entries()) {
                assert.ok(list.some(it => it.x !== 1), `pro znalce ${question.choices[i].label}: ${where}`);
                if (level <= 1 && !(MUDRLANT_PLACES.has(family) && !question.choices[i].correct)) assert.ok(list.some(it => it.k === 1 && it.x !== 1), `neznámé ${question.choices[i].label}: ${where}`);
            }
            assert.equal(question.answerItem, right.label);
            assert.ok(question.pending && question.request && question.request.q && question.request.wrong.length === 3, where);
            // Žádná možnost není částí jiné (Louvre – Palais du Louvre)
            const labels = question.choices.map(choice => ` ${plain(choice.label)} `);
            labels.forEach((a, i) => labels.forEach((b, j) => assert.ok(i === j || !b.includes(a), `${a} v ${b}: ${where}`)));
        } else if (question.kind === 'year') {
            // Letopočet: položka patří k území, správný rok je její rok z dat, ostatní jiné a žádný v budoucnosti
            const own = named(family, question.answerItem).filter(it => fits(family, it, item, map));
            assert.ok(own.length > 0, `z území: ${where}`);
            assert.ok(own.some(it => YEAR_FIELDS.some(key => core.formatYear((it.f || {})[key]) === right.label)), `rok: ${where}`);
            assert.ok(question.choices.every(choice => parseInt(choice.label, 10) <= new Date().getFullYear()), `budoucnost: ${where}`);
            if (level <= 1) assert.ok(own.some(it => it.k === 1 && it.x !== 1), `neznámé: ${where}`);
            assert.ok(own.some(it => it.x !== 1), `pro znalce: ${where}`);
        } else if (question.kind === 'number' && question.answerItem) {
            // Odhad čísla položky: správná hodnota je ze čtyř nejblíž skutečné (2 platné číslice), ostatní aspoň o pětinu dál
            const own = named(family, question.answerItem).filter(it => fits(family, it, item, map) && (it.f || {})[MAGNITUDE_FIELD[family]] > 0);
            assert.ok(own.length > 0, `z území: ${where}`);
            const value = own[0].f[MAGNITUDE_FIELD[family]];
            const distance = (choice) => Math.abs(Math.log(parseNumber(choice.label) / value));
            assert.ok(distance(right) < Math.log(1.06), where);
            wrong.forEach(choice => assert.ok(distance(choice) > Math.log(1.15), where));
            if (level <= 1) assert.ok(own.some(it => it.k === 1 && it.x !== 1), `neznámé: ${where}`);
        } else if (SOURCES[family] && question.form === 'relational') {
            assert.ok(named(family, right.label).some(it => fits(family, it, item, map)), `správně: ${where}`);
            for (const choice of wrong) {
                const found = named(family, choice.label);
                assert.ok(found.length > 0, `v datech: ${choice.label} (${where})`);
                assert.ok(!found.some(it => fits(family, it, item, map)), `nesprávně ${choice.label}: ${where}`);
            }
            // Známost: nikdy jen pro znalce; na úrovni 0–1 známé (místa: odpověď smí být méně známá); mimo zeměpis jen území se známou odpovědí
            for (const choice of question.choices) {
                const found = named(family, choice.label);
                assert.ok(found.some(it => it.x !== 1), `pro znalce ${choice.label}: ${where}`);
                if (level <= 1 && !(choice.correct && PLACES.has(family))) assert.ok(found.some(it => it.k === 1 && it.x !== 1), `neznámé ${choice.label}: ${where}`);
                if (family === 'invention') assert.ok(found.every(it => !((it.f || {}).xn || []).length), `sporný vynálezce ${choice.label}: ${where}`);
                if (family === 'dog') assert.ok(found.every(it => (it.f || {}).kind === 'pes'), `plemeno psa ${choice.label}: ${where}`);
            }
            if (!PLACES.has(family) && question.domain !== 'geo') assert.ok(hasKnown(family, item, map), `bez známé odpovědi: ${where}`);
        } else if (family === 'myth') {
            const my = MYTH_OF[item.n];
            assert.ok(my, `mytologie území: ${where}`);
            assert.ok(question.prompt.includes(` do ${mythWords(my)}?`), where);
            const mythsOf = (label) => (myths.get(plain(label)) || []).map(it => (it.f || {}).my || '');
            assert.deepEqual(mythsOf(right.label), [my], `správně: ${where}`);
            for (const choice of wrong) {
                const found = mythsOf(choice.label);
                assert.equal(found.length, 1, `jednoznačně: ${choice.label} (${where})`);
                assert.ok(found[0] && found[0] !== my && !(MYTH_RELATED[my] || []).includes(found[0]) && !/ a /.test(found[0]), `nesprávně ${choice.label} (${found[0]}): ${where}`);
            }
            for (const choice of question.choices) {
                const it = myths.get(plain(choice.label))[0];
                assert.ok(it.x !== 1 && (level > 1 || it.k === 1), `známost ${choice.label}: ${where}`);
            }
        } else if (family === 'capital') {
            const own = item.loc ? item.seat : stat.get(item.id).cap;
            assert.equal(right.label, own, where);
        } else if (family === 'neighbour') {
            assert.ok(item.nb.includes(maps[map].t.find(other => other.n === right.label).id), where);
            for (const choice of wrong) assert.ok(!item.nb.includes(maps[map].t.find(other => other.n === choice.label).id), where);
        } else if (family === 'population' || family === 'area') {
            const field = family === 'population' ? 'pop' : 'area';
            const value = stat.get(item.id)[field];
            if (/než/.test(question.prompt)) {
                const more = /víc|větší/.test(question.prompt);
                const side = (choice) => (statByName.get(choice.label)[field] > value) === more;
                assert.ok(side(right), where);
                wrong.forEach(choice => assert.ok(!side(choice), where));
            } else {
                // Správná hodnota je ze čtyř nejblíž skutečné (aspoň dvojnásobek od ostatních)
                const distance = (choice) => Math.abs(Math.log(parseNumber(choice.label) / value));
                wrong.forEach(choice => assert.ok(distance(right) < Math.log(1.5) && distance(choice) > Math.log(1.5), where));
            }
        } else if (family === 'bigcity') {
            const popOf = (label) => (t.zemepis.find(it => it.c === 'mesto' && it.n === label && (map === 'cesko' ? (it.co || []).includes('Q213') : (it.co || [])[0] === item.id)) || {}).f.pop;
            const pops = question.choices.map(choice => popOf(choice.label));
            const most = /nejvíc/.test(question.prompt);
            assert.equal(popOf(right.label), most ? Math.max(...pops) : Math.min(...pops), where);
        }
        checked[family] = (checked[family] || 0) + 1;
    }
    for (const family of [...Object.keys(SOURCES), 'myth', 'capital', 'neighbour', 'population', 'area', 'bigcity']) assert.ok(checked[family] > 0, `ověřeno: ${family}`);
    const kinds = new Set(mudrlantQuestions.map(entry => `${entry.question.kind}:${entry.question.family}`));
    for (const family of ['building', 'city', 'writer', 'painting', 'film', 'castle', 'region', 'athlete']) assert.ok(kinds.has(`mudrlant:${family}`), `otázka Mudrlanta: ${family}`);
    for (const family of ['writer', 'film', 'club', 'battle']) assert.ok(kinds.has(`year:${family}`), `letopočet: ${family}`);
    for (const family of ['mountain', 'river', 'city', 'venue']) assert.ok(kinds.has(`number:${family}`), `odhad: ${family}`);
});

test('otázky: sporné a matoucí případy (dvojí národnost, řeka po hranici, krajské město v názvu kraje, sporné hlavní město, obec u hranice kraje)', () => {
    const t = loadAllTopics();
    // Otázky území ve všech formách a navíc zvlášť vztahové rodiny a otázky Mudrlanta (only)
    const many = (mapId, territory, levels = [0, 1, 2, 3], count = 60, only = [null, 'relational', 'text', 'year']) => {
        const out = [];
        for (const form of only) for (const level of levels) for (let s = 0; s < (form ? Math.ceil(count / 3) : count); s++) {
            const question = C.buildQuestion({ data: maps[mapId], territory, level, topics: t, seed: `spor|${s}`, only: form });
            if (question) out.push(question);
        }
        return out;
    };
    // Krajské město, které prozradí název kraje (Plzeň, Ústí nad Labem, Hradec Králové, Karlovy Vary), se neptá
    for (const kraj of ['Q46070', 'Q192702', 'Q193295', 'Q191091']) assert.ok(!many('cesko', kraj, [0, 1]).some(q => q.family === 'capital'), kraj);
    // Izrael a Jihoafrická republika: hlavní město není jednoznačné
    assert.ok(!many('asie', 'Q801', [0, 1]).some(q => q.family === 'capital'));
    assert.ok(!many('afrika', 'Q258', [0, 1]).some(q => q.family === 'capital'));
    // Černošice leží ve Středočeském kraji těsně u Prahy: nikdy odpovědí pro Prahu
    for (const q of many('cesko', 'Q1085')) assert.ok(!q.choices.some(c => c.correct && c.label === 'Černošice'));
    // Dunaj teče i po hranici Ukrajiny (data ji u něj nemají): pro Ukrajinu nesprávnou možností není
    const ukraine = [...many('evropa', 'Q212'), ...many('evropa', 'Q212', [0, 1, 2, 3], 20, ['river'])];
    assert.ok(ukraine.some(q => q.family === 'river'));
    for (const q of ukraine) assert.ok(!q.choices.some(c => !c.correct && c.label === 'Dunaj'));
    // Dvojí národnost (polsko-česká zpěvačka, český a rakouský skladatel, český německy píšící spisovatel): ani u jedné ze zemí
    const DUAL = { Q36: ['Ewa Farna'], Q213: ['Ewa Farna', 'Gustav Mahler', 'Franz Kafka'], Q40: ['Gustav Mahler', 'Franz Kafka'], Q183: ['Franz Kafka'] };
    for (const [territory, names] of Object.entries(DUAL)) {
        for (const q of many('evropa', territory)) assert.ok(!q.choices.some(c => !c.correct && names.includes(c.label)), `${territory}: ${q.prompt}`);
    }
    // Manželky panovníků podle titulu (Marie Luisa z Vídně „francouzská císařovna“, Maud z Londýna „norská královna“) odpovědí nejsou
    for (const [territory, name] of [['Q142', 'Marie Luisa Habsbursko-Lotrinská'], ['Q20', 'Maud z Walesu'], ['Q34', 'Luisa Ulrika Pruská']]) {
        for (const q of many('evropa', territory, [2, 3])) assert.ok(!q.choices.some(c => c.correct && c.label === name), `${territory}: ${q.prompt}`);
    }
    // Země úmrtí v datech (Trockij „z Mexika“): osobnost politiky bez národnosti v popisu se neptá vůbec
    for (const q of many('amerika', 'Q96', [0, 1, 2, 3], 30)) assert.ok(!q.choices.some(c => /Trockij/.test(c.label)), q.prompt);
    // „Československý politik“ Husák (ze Slovenska) není odpovědí pro Česko; Rilke z Prahy („rakouský básník“) není pro Česko nesprávnou možností
    for (const q of many('evropa', 'Q213')) {
        assert.ok(!q.choices.some(c => c.correct && c.label === 'Gustáv Husák'), q.prompt);
        assert.ok(!q.choices.some(c => !c.correct && c.label === 'Rainer Maria Rilke'), q.prompt);
    }
    // Fermiho reaktor (Ital v Chicagu) není odpovědí pro Itálii ani nesprávnou možností pro USA; Krvavá neděle (Petrohrad i Derry) vůbec
    for (const q of many('evropa', 'Q38')) assert.ok(!q.choices.some(c => c.correct && c.label === 'Jaderný reaktor'), q.prompt);
    for (const q of many('amerika', 'Q30')) assert.ok(!q.choices.some(c => c.label === 'Jaderný reaktor'), q.prompt);
    for (const q of many('evropa', 'Q145')) assert.ok(!q.choices.some(c => c.label === 'Krvavá neděle'), q.prompt);
    // Mytologie: příbuzné postavy nejsou nesprávnou možností (Jupiter u řecké, Merlin u keltské, Perun u českých pověstí)
    const ROMAN = new Set(t.mytologie.filter(it => (it.f || {}).myk === 'rimska').map(it => it.n));
    const ARTHUR = new Set(t.mytologie.filter(it => (it.f || {}).my === 'artušovské legendy').map(it => it.n));
    const SLAVIC = new Set(t.mytologie.filter(it => (it.f || {}).myk === 'slovanska').map(it => it.n));
    for (const [territory, related] of [['Q41', ROMAN], ['Q27', ARTHUR], ['Q213', SLAVIC]]) {
        const asked = many('evropa', territory, [0, 1, 2, 3], 20, ['myth']);
        assert.ok(asked.length > 0, `${territory}: mytologie`);
        for (const q of asked) assert.ok(!q.choices.some(c => !c.correct && related.has(c.label)), `${territory}: ${q.prompt}`);
    }
    // Sporná území (Krym, Západní Sahara) nejsou ani odpovědí, ani nesprávnou možností
    for (const [mapId, territory] of [['evropa', 'Q212'], ['evropa', 'Q159'], ['afrika', 'Q1028']]) {
        for (const q of many(mapId, territory)) assert.ok(!q.choices.some(c => /Krym|Sevastopol|Ajún|Dachla/.test(c.label)), q.prompt);
    }
    // Soused po souši má přednost před námořním spojením mapy
    for (const q of many('asie', 'Q851', [0, 1, 2]).filter(q => q.family === 'neighbour')) assert.notEqual(q.choices.find(c => c.correct).label, 'Írán');
});

test('otázky: obtížnost roste s úrovní (nízko známější odpovědi a vzdálenější nesprávné možnosti)', () => {
    const t = loadAllTopics();
    const known = new Set();
    for (const topic of ALL_TOPICS) for (const it of t[topic]) if (it.k === 1) known.add(plain(it.n));
    const data = maps.evropa;
    const byName = new Map(data.t.map(item => [item.n, item]));
    const stats = [0, 3].map(level => {
        let facts = 0, famous = 0, far = 0, flags = 0;
        for (const item of data.t) for (let s = 0; s < 8; s++) {
            const q = C.buildQuestion({ data, territory: item.id, level, topics: t, seed: `obtiznost|${s}` });
            // Položka, na kterou se otázka ptá (Mudrlant, letopočet, odhad), nebo správná možnost vztahové otázky
            if (q.answerItem || ['place', 'person', 'work', 'sport', 'history'].includes(q.kind)) { facts += 1; if (known.has(plain(q.answerItem || q.choices.find(c => c.correct).label))) famous += 1; }
            if (q.family === 'flag' || q.family === 'neighbour') {
                for (const choice of q.choices.filter(c => !c.correct)) { const other = byName.get(choice.label); far += Math.hypot(other.a[0] - item.a[0], other.a[1] - item.a[1]); flags += 1; }
            }
        }
        return { famous: famous / facts, far: far / flags };
    });
    assert.ok(stats[0].famous > stats[1].famous + 0.15, `známé odpovědi: úroveň 0 ${stats[0].famous.toFixed(2)}, úroveň 3 ${stats[1].famous.toFixed(2)}`);
    assert.ok(stats[0].far > stats[1].far * 1.2, `vzdálenost nesprávných: úroveň 0 ${stats[0].far.toFixed(0)}, úroveň 3 ${stats[1].far.toFixed(0)}`);
});

test('otázky: čeština (tvary názvů států a krajů, otázky na osobnosti bez rodu, obrazy podle malíře, opery podle skladatele, mytologie)', () => {
    const forms = (mapId, name) => { const f = C.formsOf(maps[mapId].t.find(item => item.n === name)); return [f.in, f.from, f.of, f.with]; };
    assert.deepEqual(forms('evropa', 'Francie'), ['ve Francii', 'z Francie', 'Francie', 's Francií']);
    assert.deepEqual(forms('evropa', 'Slovensko'), ['na Slovensku', 'ze Slovenska', 'Slovenska', 'se Slovenskem']);
    assert.deepEqual(forms('amerika', 'Spojené státy americké').slice(0, 3), ['ve Spojených státech amerických', 'ze Spojených států amerických', 'Spojených států amerických']);
    assert.deepEqual(forms('afrika', 'Mali').slice(0, 3), ['v Mali', 'z Mali', 'Mali']);
    assert.deepEqual(forms('cesko', 'Jihočeský kraj'), ['v Jihočeském kraji', 'z Jihočeského kraje', 'Jihočeského kraje', 's Jihočeským krajem']);
    assert.deepEqual(forms('cesko', 'Středočeský kraj'), ['ve Středočeském kraji', 'ze Středočeského kraje', 'Středočeského kraje', 'se Středočeským krajem']);
    assert.deepEqual(forms('cesko', 'Zlínský kraj').slice(1), ['ze Zlínského kraje', 'Zlínského kraje', 'se Zlínským krajem']);
    assert.deepEqual(forms('cesko', 'Praha'), ['v Praze', 'z Prahy', 'Prahy', 's Prahou']);
    assert.deepEqual(forms('cesko', 'Kraj Vysočina'), ['v Kraji Vysočina', 'z Kraje Vysočina', 'Kraje Vysočina', 's Krajem Vysočina']);
    const prompts = new Set([...allQuestions(), ...familyQuestions()].map(entry => entry.question.prompt));
    // Záhlaví otázky: „Útok na Francii“ (4. pád i u víceslovných názvů a v krajích), „Opevnění Francie“
    const title = (kind, mapId, name) => C.moveTitle(kind, maps[mapId].t.find(item => item.n === name));
    assert.equal(title('attack', 'evropa', 'Francie'), 'Útok na Francii');
    assert.equal(title('attack', 'evropa', 'Bosna a Hercegovina'), 'Útok na Bosnu a Hercegovinu');
    assert.equal(title('attack', 'evropa', 'Černá Hora'), 'Útok na Černou Horu');
    assert.equal(title('attack', 'evropa', 'Spojené království'), 'Útok na Spojené království');
    assert.equal(title('attack', 'asie', 'Saúdská Arábie'), 'Útok na Saúdskou Arábii');
    assert.equal(title('attack', 'asie', 'Srí Lanka'), 'Útok na Srí Lanku');
    assert.equal(title('attack', 'asie', 'Filipíny'), 'Útok na Filipíny');
    assert.equal(title('attack', 'afrika', 'Guinea-Bissau'), 'Útok na Guineu-Bissau');
    assert.equal(title('attack', 'afrika', 'Libye'), 'Útok na Libyi');
    assert.equal(title('attack', 'afrika', 'Středoafrická republika'), 'Útok na Středoafrickou republiku');
    assert.equal(title('attack', 'amerika', 'Kostarika'), 'Útok na Kostariku');
    assert.equal(title('attack', 'cesko', 'Praha'), 'Útok na Prahu');
    assert.equal(title('attack', 'cesko', 'Jihočeský kraj'), 'Útok na Jihočeský kraj');
    assert.equal(title('fortify', 'evropa', 'Francie'), 'Opevnění Francie');
    assert.equal(title('fortify', 'cesko', 'Jihočeský kraj'), 'Opevnění Jihočeského kraje');
    assert.equal(title('fortify', 'amerika', 'Spojené státy americké'), 'Opevnění Spojených států amerických');
    for (const prompt of prompts) {
        // Bez rodu u lidí („Kdo z těchto spisovatelů“ by vyloučil spisovatelky), bez zdvojených mezer a neznámých tvarů
        assert.doesNotMatch(prompt, /spisovatelů|skladatelů|hudebníků|sportovců|malířů|herců|režisérů|architektů|státníků|politiků|fyziků|chemiků|astronomů|kosmonautů|vynálezců|sochařů|panovníků/, prompt);
        assert.doesNotMatch(prompt, /^Kdo z (?!nich |\S+ světa |výtvarného umění )/, prompt);
        assert.doesNotMatch(prompt, /\s{2}|undefined|null/, prompt);
        assert.doesNotMatch(prompt, /ve státě (?:Francie|Německo|Česko|Polsko|Rakousko|Itálie|Španělsko|Japonsko|Čína|Indie|Brazílie|Kanada)\b/, prompt);
    }
    // Otázky Mudrlanta a letopočty: rod podle osoby („narodila“ u žen), bez zdvojených mezer
    assert.ok([...prompts].some(prompt => /^Kdo to je\?$/.test(prompt)) && [...prompts].some(prompt => /^Která stavba to je\?$/.test(prompt)));
    assert.ok([...prompts].some(prompt => /^Kdy se narodila /.test(prompt)) && [...prompts].some(prompt => /^Kdy se narodil /.test(prompt)));
    const people = ALL_TOPICS.flatMap(topic => loadAllTopics()[topic]).filter(it => it.f && it.f.born !== undefined);
    const women = new Set(people.filter(it => it.sx === 'f').map(it => it.n));
    const men = new Set(people.filter(it => it.sx !== 'f').map(it => it.n));
    for (const { question } of allQuestions()) {
        if (question.kind !== 'year' || !/^Kdy se narodil/.test(question.prompt) || (women.has(question.answerItem) && men.has(question.answerItem))) continue;
        assert.equal(/narodila /.test(question.prompt), women.has(question.answerItem), question.prompt);
    }
    const familyPrompts = new Set(familyQuestions().map(entry => entry.question.prompt));
    assert.ok([...familyPrompts].some(prompt => /^Která z těchto literárních osobností pochází z /.test(prompt)));
    assert.ok([...prompts].some(prompt => /^Která z těchto řek teče ve Francii\?$/.test(prompt) || /^Která z těchto řek teče v /.test(prompt)));
    assert.ok([...prompts].some(prompt => /^Který z těchto obrazů namaloval malíř nebo malířka z /.test(prompt)));
    assert.ok([...prompts].some(prompt => /^Která z těchto osobností stála v čele /.test(prompt)));
    assert.ok([...prompts].some(prompt => /^Který z těchto krajů sousedí s/.test(prompt)));
    // Nové rodiny: osobnosti oboru (bez rodu), díla podle autora, události, plemena a mytologie
    for (const pattern of [/^Která z těchto osobností politiky pochází z Francie\?$/, /^Která z těchto událostí se odehrála v Německu\?$/, /^Která z těchto osobností fyziky pochází z /,
        /^Která z těchto osobností (?:astronomie|kosmonautiky|astronomie a kosmonautiky) pochází z /, /^Která z těchto osobností chemie pochází z /, /^Který z těchto vynálezů pochází z /,
        /^Kterou z těchto oper(?: a operet)? složil skladatel nebo skladatelka z /, /^Kterou z těchto soch vytvořil sochař nebo sochařka z /, /^Která z těchto hereckých osobností pochází z /,
        /^Která z těchto osobností filmové režie pochází z /, /^Které z těchto plemen psů pochází z Německa\?$/, /^Která z těchto postav patří do řecké mytologie\?$/,
        /^Která z těchto postav patří do severské mytologie\?$/, /^Která z těchto postav patří do českých pověstí\?$/, /^Která z těchto postav patří do egyptské mytologie\?$/]) {
        assert.ok([...prompts].some(prompt => pattern.test(prompt)), String(pattern));
    }
});

test('otázky: vlajky a znaky ve standardní šířce náhledu s původním souborem jako zálohou', () => {
    const flag = allQuestions().find(entry => entry.question.family === 'flag');
    assert.ok(flag);
    for (const choice of flag.question.choices) {
        assert.match(choice.image, /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/[^/]+\/250px-/);
        assert.match(choice.fallback, /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[0-9a-f]\/[0-9a-f]{2}\/[^/]+$/);
    }
    // Adresa z Commons (název souboru = odpověď) v HTML není; náhled i zálohu načte conquest-ui.js jako blob (photo-blob.js)
    const html = C.questionHtml(flag.question, { title: 'Útok', item: flag.item, data: maps[flag.map] });
    assert.doesNotMatch(html, /upload\.wikimedia\.org|data-fallback/);
    assert.equal((html.match(/<img data-cq-img="\d"/g) || []).length, 4);
    assert.doesNotMatch(html, /\sstyle=|\son[a-z]+=/i);
});

test('kronika tažení: rod názvu, opevnění, pobourání, odražený útok, poklad, domov, návrat do hry', () => {
    const view = C.viewOf(sampleState(), maps.evropa, 'A');
    const items = C.feedItems(sampleState().moves, view);
    const texts = items.map(item => `${item.title}: ${item.text}`);
    assert.deepEqual(texts, [
        'Slovensko: Opevněno na Palisádu',
        'Česko: Domovský hrad dobyt',
        'Řecko: Poklad nalezen',
        'Řecko: Dobyto',
        'Slovensko: Útok odražen',
        'Německo: Hradba pobořena',
        'Německo: Opevněno na Hradbu',
        'Slovensko: Dobyto',
        'Česko: Výprava začíná'
    ]);
    assert.equal(items[1].actor.id, 'B');
    assert.equal(items[1].victim.id, 'A');
    // Rod: Francie dobyta, Kypr dobyt, Filipíny dobyty
    const feed = (map, t) => C.feedItems([{ id: 1, u: 'A', r: 'capture', t }], C.viewOf({ ...sampleState(), map }, maps[map], 'A'))[0].text;
    assert.equal(feed('evropa', 'Q142'), 'Dobyta');
    assert.equal(feed('evropa', 'Q229'), 'Dobyt');
    assert.equal(feed('asie', 'Q928'), 'Dobyty');
    assert.equal(feed('cesko', 'Q190930'), 'Dobyt');
    assert.equal(C.capturedWord({ g: 'f' }), 'dobyta');
    const respawn = C.feedItems([{ id: 9, u: 'B', r: 'respawn', t: 'Q20' }], view)[0];
    assert.equal(respawn.text, 'Návrat do hry');
});

test('přehrání podle období a odměny (jen poctivá hra, poslední místo bez XP)', () => {
    const steps = C.replaySteps([
        { r: 'home', t: 'Q213', u: 'A', n: 0 }, { r: 'home', t: 'Q36', u: 'B', n: 0 }, { r: 'capture', t: 'Q214', u: 'A', n: 0 },
        { r: 'fail', t: 'Q183', u: 'A', n: 1 }, { r: 'capture', t: 'Q183', u: 'B', n: 2 }, { r: 'respawn', t: 'Q20', u: 'A', n: 3 }
    ]);
    assert.deepEqual(steps.map(step => [step.period, step.changes.length]), [[0, 3], [2, 1], [3, 1]]);
    assert.deepEqual(C.rewardFor({ place: 1, players: 4, eligible: true }), { badge: true, xp: 150 });
    assert.deepEqual(C.rewardFor({ place: 2, players: 4, eligible: true }), { badge: false, xp: 100 });
    assert.deepEqual(C.rewardFor({ place: 3, players: 4, eligible: true }), { badge: false, xp: 50 });
    assert.deepEqual(C.rewardFor({ place: 3, players: 3, eligible: true }), { badge: false, xp: 0 });
    assert.deepEqual(C.rewardFor({ place: 2, players: 2, eligible: true }), { badge: false, xp: 0 });
    assert.deepEqual(C.rewardFor({ place: 1, players: 2, eligible: false }), { badge: false, xp: 0, reason: 'stara' });
    // Hra s boty (blok 42, schéma 109): XP podle průměru botů
    assert.deepEqual(C.rewardFor({ place: 1, players: 3, eligible: true, xp_share: 20 }), { badge: true, xp: 30, share: 20 });
    assert.deepEqual(C.rewardFor({ place: 2, players: 3, eligible: true, xp_share: 50 }), { badge: false, xp: 50, share: 50 });
    assert.deepEqual(C.rewardFor({ place: 1, players: 3, eligible: true, xp_share: 100 }), { badge: true, xp: 150 });
    assert.deepEqual([C.botXpShare([]), C.botXpShare(['easy', 'easy']), C.botXpShare(['easy', 'medium']), C.botXpShare(['medium', 'hard', 'easy'])], [100, 20, 35, 57]);
    assert.equal(C.botXpShare(['hard', 'easy', 'easy']), 47, 'jeden Super Mudrlant a dvě Mudrlátka nedají plné XP');
    assert.deepEqual(C.BOT_LEVELS.map(level => [level.id, level.name, level.xp]), [['easy', 'Mudrlátko', 20], ['medium', 'Mudrlant', 50], ['hard', 'Super Mudrlant', 100]]);
    assert.deepEqual(C.BOT_ART, { easy: 'rmudra', medium: 'rmudrl', hard: 'rsuper' }, 'Robosovy obtížností (docs/OBRAZKY.md §37, č. 459–461)');
    for (const id of Object.values(C.BOT_ART)) assert.ok(require('node:fs').existsSync(`icons/avatars/${id}.webp`), id);
    assert.match(C.botBadgeHtml('hard'), /data-cq-bot-badge="hard"[^]*rsuper\.webp[^]*Super Mudrlant/);
    assert.match(C.botsDialogHtml({ counts: {}, max: 3 }), /cq-bot-medium[^]*icons\/avatars\/rmudrl\.webp/, 'karta obtížnosti má Robosovu');
    assert.equal(C.botBadgeHtml(null), '', 'člověk štítek nemá');
    assert.deepEqual(C.botLevelsOf({ easy: 1, hard: 2, medium: 'x' }), ['easy', 'hard', 'hard']);
    const dialog = C.botsDialogHtml({ counts: { easy: 1 }, max: 1, have: ['medium'], lobby: true });
    assert.match(dialog, /XP za hru: 35 %/, 'průměr počítá i s boty, kteří už ve hře jsou');
    assert.match(dialog, /data-cq-bot-step="hard" data-delta="1" disabled/, 'nad volná místa ne');
});

test('texty času a nastavení', () => {
    assert.equal(C.timeLeft(2 * 86400000 + 5 * 3600000 + 1000), '2 d 5 h');
    assert.equal(C.timeLeft(3 * 3600000 + 20 * 60000), '3 h 20 min');
    assert.equal(C.timeLeft(12 * 60000), '12 min');
    assert.equal(C.timeLeft(10000), 'méně než minuta');
    assert.deepEqual(C.DURATIONS.map(C.durationLabel), ['6 h', '12 h', '1 den', '2 dny', '3 dny', '5 dní', '7 dní']);
    assert.equal(C.actionsLabel(3, 'hour'), '3 tahy za hodinu');
    assert.equal(C.actionsLabel(5, 'day'), '5 tahů za den');
    assert.equal(C.actionsLabel(1, 'day'), '1 tah za den');
});

test('kolo hry v kartuši: „kolo 3 z 8“, kolo začaté dřív, poslední kolo zvýrazněné, mimo běžící hru nic', () => {
    const start = Date.parse('2026-11-11T10:00:00Z');
    const at = (minutes) => new Date(start + minutes * 60000).toISOString();
    const state = (period, extra = {}) => ({ status: 'running', period: 'min10', started_at: at(0), ends_at: at(80), budget: { period }, ...extra });
    assert.deepEqual(C.roundsInfo(state(0)), { current: 1, total: 8, left: 7, last: false });
    assert.equal(C.roundsText(state(2)), 'kolo 3 z 8');
    assert.equal(C.roundsText(state(6)), 'kolo 7 z 8');
    assert.equal(C.roundsText(state(7)), 'poslední kolo');
    assert.ok(C.roundsInfo(state(7)).last);
    // Kolo 3 začalo dřív (Chci další kolo) a skončí v 23. minutě: do konce hry se vejde ještě 6 kol (poslední kratší)
    assert.equal(C.roundsText(state(2, { round: { ends_at: at(23) } })), 'kolo 3 z 9');
    assert.equal(C.roundsText(state(5, { round: { ends_at: at(80), last: true } })), 'poslední kolo');
    // Denní kola: hra 3 dny
    assert.equal(C.roundsText({ status: 'running', period: 'day', started_at: at(0), ends_at: at(3 * 1440), budget: { period: 1 } }), 'kolo 2 z 3');
    for (const other of [{ ...state(2), status: 'finished' }, { ...state(2), budget: null }, { ...state(2), started_at: null }]) assert.equal(C.roundsInfo(other), null);
    const html = C.roundsHtml(state(7));
    assert.match(html, /data-cq-rounds class="cq-rounds cq-rounds-last max-w-full wrap-anywhere">poslední kolo</);
    assert.match(C.roundsHtml(state(2)), /class="cq-rounds max-w-full wrap-anywhere">kolo 3 z 8</);
    assert.match(C.roundsHtml({ ...state(2), status: 'finished' }), /class="cq-rounds hidden/);
    // V kartuši obrazovky hry pod názvem mapy; kolik zbývá do konce hry, je v záhlaví pořadí
    const game = { ...sampleState(), started_at: '2026-11-12T08:00:00Z', ends_at: '2026-11-15T08:00:00Z', budget: { ...sampleState().budget, period: 0 } };
    assert.match(C.gameScreenHtml(C.viewOf(game, maps.evropa, 'A'), { now: Date.parse('2026-11-12T10:00:00Z') }), /Evropa<\/h1>\s*<span data-cq-rounds class="cq-rounds max-w-full wrap-anywhere">kolo 1 z 3<[\s\S]*Pořadí a body[\s\S]*data-cq-clock[^>]*>zbývá [^<]+</);
});

test('ztracený hrad: nápověda (záložka Stavby) říká, že kdo přijde o domovský hrad, má v příštím kole o tah méně; počítadlo tahů a toast', () => {
    assert.match(C.helpHtml('stavby'), /Kdo přijde o domovský hrad, má v příštím kole o jeden tah méně\./);
    // Tahy navíc zůstaly (poklad, kořist) a žádná záložka nemluví o rodu hráče
    assert.match(C.helpHtml('konec'), /Za dobytí domovského hradu soupeře máš o tah víc v příštím kole\./);
    const all = C.HELP_TABS.map(([id]) => C.helpHtml(id)).join('');
    assert.doesNotMatch(all, /\b(přišel jsi|přišla jsi|ztratil jsi|ztratila jsi|dobyl jsi|dobyla jsi)\b/);
    // Počítadlo v liště: bez postihu jen 4/5, s postihem 3/4 a červené −1 s hradem (i pro čtečku a v nápovědě po najetí)
    const state = sampleState();
    const plain = C.gameScreenHtml(C.viewOf(state, maps.evropa, 'A'));
    assert.match(plain, /data-cq-budget[^>]*title="Tahy v tomto kole\. Klepni pro pomůcky">/);
    assert.doesNotMatch(plain, /data-cq-penalty/);
    const lost = { ...state, budget: { ...state.budget, penalty: 1, total: 4, left: 3 } };
    const html = C.gameScreenHtml(C.viewOf(lost, maps.evropa, 'A'));
    assert.match(html, /title="Tahy v tomto kole \(o 1 méně kvůli ztracenému hradu\)\. Klepni pro pomůcky"/);
    assert.match(html, /3\/4<span data-cq-penalty[^>]*><i data-lucide="castle"[^>]*><\/i><span aria-hidden="true">−1<\/span><span class="sr-only">, o 1 méně kvůli ztracenému hradu<\/span>/);
    assert.doesNotMatch(html, /\sstyle=/);
    // Toast na začátku období: den i hodina, po ztrátě hradu s větou o tahu méně
    assert.equal(C.periodStartText({ ...state, budget: { ...state.budget, period: 2 } }), 'Začal 3. den hry.');
    assert.equal(C.periodStartText({ ...state, period: 'hour', budget: { ...state.budget, period: 0 } }), 'Začala 1. hodina hry.');
    assert.equal(C.periodStartText({ ...lost, budget: { ...lost.budget, period: 2 } }), 'Začal 3. den hry. Kvůli ztracenému hradu máš o tah méně.');
    assert.equal(C.periodStartText({ ...state, budget: null }), 'Začalo další kolo.');
    assert.equal(C.PENALTY_TEXT, 'Kvůli ztracenému hradu máš v tomto kole o tah méně.');
});

test('bitvy o území (blok 25): obléhané území na mapě, okno bitvy s varováním, odpočet a účastníci v otázce, čekání, výsledek, štítky', () => {
    const NOW = Date.parse('2026-11-12T10:20:00Z');
    const at = (seconds) => new Date(NOW + seconds * 1000).toISOString();
    const fighter = (id, name, seat, color, extra = {}) => ({ id, display_name: name, seat, flag_color: color, emblem: 'lev', joined_at: at(-10), deadline: at(50), answered: false, ...extra });
    // Petr (B) obléhá Rakousko; já (A) s ním sousedím (Česko) a můžu se přidat
    const siege = { id: '00000000-0000-4000-8000-000000000099', territory: 'Q40', status: 'open', started_by: 'B', started_at: at(-10), join_until: at(50), ends_at: at(50),
        mine: false, answered: false, can_join: true, participants: [fighter('B', 'Petr', 1, 'modra')] };
    const state = { ...sampleState(), sieges: [siege] };
    const view = C.viewOf(state, maps.evropa, 'A');
    assert.ok(view.battles && view.sieges.get('Q40') === siege);
    assert.ok(C.viewOf(sampleState(), maps.evropa, 'A').battles === false, 'databáze bez bitev: útok postaru');
    // Na obléhané území nejde zaútočit jinak než přidáním, majitel ho neopevní
    assert.deepEqual(C.actionsFor(view, 'Q40'), { attack: false, fortify: false, siege: true, reason: '' });
    const owned = C.viewOf({ ...state, sieges: [{ ...siege, territory: 'Q214' }] }, maps.evropa, 'A');
    assert.equal(C.actionsFor(owned, 'Q214').reason, 'Obléhané území teď nejde opevnit.');
    // Mapa: rudý lem a pečeť s meči a praporkem účastníka
    const svg = C.mapSvg(maps.evropa, view);
    assert.match(svg, /<g class="cq-sieges" pointer-events="none"><path class="cq-siege-zone" data-siege-zone="Q40" d="/);
    assert.match(svg, /data-mark="Q40"[^]*?<g class="cq-siege-badge" data-siege="Q40"[^>]*><circle class="cq-siege-pulse" r="9.5"\/><circle class="cq-siege-seal" r="8.5"\/>/);
    // List území: okno bitvy, kolik zbývá na přidání, varování před rizikem a Přidat se do bitvy (místo Zaútočit)
    const sheet = C.sheetHtml(view, 'Q40', { now: NOW });
    assert.match(sheet, /Probíhá bitva[^]*přidat se: <span data-cq-until="\d+">0:50<\/span>[^]*Petr/);
    assert.match(sheet, /Riskantní: všichni dostanou stejnou otázku a 60 s\. Území získá nejrychlejší správná odpověď\. Kdo odpoví správně, ale pomaleji, nezíská nic a tah ztratí\./);
    assert.match(sheet, /data-cq="siege-join"[^>]*>[^]*Přidat se do bitvy/);
    assert.doesNotMatch(sheet, /data-cq="attack"/);
    // Po uplynutí okna pro přidání, bez sousedství nebo pro majitele vysvětlení
    assert.match(C.sheetHtml(view, 'Q40', { now: NOW + 60000 }), /Přidat se do bitvy už nejde\./);
    assert.match(C.sheetHtml(C.viewOf({ ...state, sieges: [{ ...siege, can_join: false }] }, maps.evropa, 'A'), 'Q40', { now: NOW }), /Přidat se teď nejde\./);
    assert.match(C.sheetHtml(owned, 'Q214', { now: NOW }), /Tvoje území je obléhané\. Opevnit ho teď nejde/);
    // Moje rozehraná bitva: Vrátit se do bitvy; po odpovědi čekání
    const mine = C.viewOf({ ...state, sieges: [{ ...siege, mine: true, can_join: false, participants: [...siege.participants, fighter('A', 'Jana', 0, 'cervena', { me: true })] }] }, maps.evropa, 'A');
    assert.match(C.sheetHtml(mine, 'Q40', { now: NOW }), /data-cq="siege-resume"[^]*Vrátit se do bitvy/);
    // Útok jinam: upozornění, že se ostatní můžou přidat
    assert.match(C.sheetHtml(view, 'Q183', { now: NOW }), /Na odpověď máš 60 s\. Kdo s územím sousedí, může se k bitvě přidat\. Vyhraje nejrychlejší správná odpověď\./);
    assert.doesNotMatch(C.sheetHtml(C.viewOf(sampleState(), maps.evropa, 'A'), 'Q183'), /60 s/);
    // Otázka v bitvě: odpočet, účastníci, místo pro „Do bitvy vstupuje…“; správnou možnost zná jen server (correctIndex)
    const question = { kind: 'text', prompt: 'Hlavní město Rakouska?', difficulty: 1, choices: ['Vídeň', 'Graz', 'Linec', 'Salcburk'].map(label => ({ label })) };
    const battle = { deadline: NOW + 42000, now: NOW, fighters: [fighter('B', 'Petr', 1, 'modra'), fighter('A', 'Jana', 0, 'cervena', { me: true })] };
    const asked = C.questionHtml(question, { title: 'Bitva: Rakousko', item: C.indexMap(maps.evropa).byId.get('Q40'), data: maps.evropa, battle, view });
    assert.match(asked, /data-cq-joined[^]*data-cq-timer>[^]*data-cq-timer-text>0:42<[^]*data-cq-fighters>[^]*Petr[^]*ty/);
    const picked = C.questionHtml(question, { title: 'x', item: C.indexMap(maps.evropa).byId.get('Q40'), data: maps.evropa, battle, view, answered: 2 });
    assert.match(picked, /data-cq-answer="2" disabled class="cq-choice cq-choice-picked/, 'před verdiktem serveru jen vybraná');
    const judged = C.questionHtml(question, { title: 'x', item: C.indexMap(maps.evropa).byId.get('Q40'), data: maps.evropa, battle, view, answered: 2, correctIndex: 0 });
    assert.match(judged, /data-cq-answer="0" disabled class="cq-choice cq-choice-ok/);
    assert.match(judged, /data-cq-answer="2" disabled class="cq-choice cq-choice-bad/);
    assert.match(C.questionHtml(question, { title: 'x', item: C.indexMap(maps.evropa).byId.get('Q40'), data: maps.evropa, battle, view, answered: -1, correctIndex: 0 }), /Čas vypršel\./);
    assert.match(C.joinedHtml(view, fighter('B', 'Petr', 1, 'modra')), /Do bitvy vstupuje Petr!/);
    // Čekání: místo možností jen moje a správná odpověď
    const compact = C.questionHtml(question, { title: 'x', item: C.indexMap(maps.evropa).byId.get('Q40'), data: maps.evropa, battle, view, answered: 2, correctIndex: 0, footer: '<div data-cq-wait></div>', compact: true });
    assert.match(compact, /Tvoje odpověď: Linec[^]*Správně: Vídeň[^]*data-cq-wait/);
    assert.doesNotMatch(compact, /data-cq-answer/);
    // Čekání: moje odpověď a čas, ostatní přemýšlí s odpočtem
    const wait = C.battleWaitHtml(view, { ...siege, participants: [fighter('A', 'Jana', 0, 'cervena', { me: true, answered: true }), fighter('B', 'Petr', 1, 'modra')] }, { correct: true, answerMs: 4200, now: NOW });
    assert.match(wait.replace(/\s+/g, ' '), /Čeká se na ostatní[^]*ty[^]*správně · 4,2 s[^]*Petr[^]*přemýšlí · <span class="tabular-nums" data-cq-until="\d+">0:50<\/span>[^]*Teď rozhoduje čas/);
    assert.match(C.battleWaitHtml(view, siege, { correct: false, now: NOW }), /Tuhle bitvu už nevyhraješ/);
    // Proč se čeká: ještě někdo odpovídá / přidání do bitvy je otevřené (jen já jsem odpověděl) / už se vyhodnocuje
    assert.match(wait, /data-cq-wait-why[^>]*>Ještě odpovídá: Petr\./);
    const bots = { ...view, players: view.players.map(player => (player.id === 'B' ? { ...player, bot: 'medium' } : player)) };
    const alone = C.battleWaitHtml(bots, { ...siege, started_at: at(-4), participants: [fighter('A', 'Jana', 0, 'cervena', { me: true, answered: true })] }, { correct: false, now: NOW });
    assert.match(alone.replace(/\s+/g, ' '), /Do bitvy se ještě můžou přidat boti \(ještě <span class="tabular-nums" data-cq-until="\d+">0:06<\/span>\)\./);
    assert.match(C.battleWaitHtml(view, { ...siege, started_at: at(-11), participants: [fighter('A', 'Jana', 0, 'cervena', { me: true, answered: true })] }, { correct: false, now: NOW }), /Bitva se právě vyhodnocuje\./);
    // Výsledek: vítěz s časem, pomalejší správná odpověď, špatně a bez odpovědi
    const resolved = { ...siege, status: 'resolved', outcome: 'capture', participants: [
        fighter('A', 'Jana', 0, 'cervena', { me: true, answered: true, correct: true, answer_ms: 4200, result: 'outrun', winner: false }),
        fighter('B', 'Petr', 1, 'modra', { answered: true, correct: true, answer_ms: 2100, result: 'capture', winner: true }),
        fighter('C', 'Eva', 2, 'zelena', { answered: false, correct: false, answer_ms: null, result: 'fail', winner: false })] };
    const result = C.battleResultHtml(view, resolved).replace(/\s+/g, ' ');
    assert.match(result, /Výsledek bitvy[^]*Rakousko[^]*Vyhrává Petr a získává území\.[^]*Petr[^]*vítězství · 2,1 s[^]*ty[^]*správně, pomaleji · 4,2 s[^]*Eva[^]*bez odpovědi/);
    assert.match(C.battleResultHtml(view, { ...resolved, outcome: 'fail', participants: resolved.participants.map(p => ({ ...p, winner: false, correct: false, result: 'fail' })) }), /Nikdo neodpověděl správně, útok je odražen\./);
    assert.match(C.battleResultHtml(view, { ...resolved, outcome: 'breach', participants: resolved.participants.map(p => ({ ...p, winner: p.id === 'A' })) }), /Vyhráváš: opevnění je pobořené\./);
    // Štítky na mapě: bitva, do které se můžu přidat, a moje nedokončená bitva
    assert.match(C.siegeChipsHtml(view, { now: NOW }), /data-cq-siege-open="Q40"[^]*Bitva o Rakousko[^]*data-cq-until="\d+">0:50/);
    assert.equal(C.siegeChipsHtml(view, { now: NOW + 60000 }), '', 'po okně pro přidání štítek zmizí');
    assert.match(C.siegeChipsHtml(C.viewOf({ ...state, sieges: [{ ...siege, mine: true, answered: false, deadline: at(30) }] }, maps.evropa, 'A'), { now: NOW }), /Vrátit se do bitvy[^]*0:30/);
    assert.equal(C.clockText(61000), '1:01');
    assert.equal(C.clockText(-5), '0:00');
    for (const html of [svg, sheet, asked, judged, wait, result, C.gameScreenHtml(view, { now: NOW })]) assert.doesNotMatch(html, /\sstyle=/);
});

test('Založit hru: tempo (Blesk, Rychlovka, Odpoledne, Tažení, Vlastní), shrnutí, délky hry podle kola, popisky v minutách', () => {
    const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const draft = { map: 'evropa', period: 'min5', minutes: 20, players: 4, actions: 5, visibility: 'public', color: 'modra', emblem: 'vlk' };
    const blesk = C.createHtml({ draft, maps });
    assert.match(text(blesk), /Evropa Blesk Hra 20 min · 4 kola po 5 min 5 tahů za kolo · až 4 hráčů /);
    assert.deepEqual([...blesk.matchAll(/data-cq-tempo="([^"]+)"/g)].map(m => m[1]), ['blesk', 'rychlovka', 'odpoledne', 'tazeni']);
    assert.match(blesk, /aria-checked="true" data-cq-tempo="blesk"/);
    assert.doesNotMatch(blesk, /data-cq-set="minutes"/, 'předvolby bez řádků délky');
    // Vlastní: délka kola a délka hry z nabídky pro to kolo (vždy aspoň 3 kola)
    const custom = C.createHtml({ draft: { ...draft, custom: true, period: 'hour', minutes: 720 }, maps });
    assert.match(text(custom), /Vlastní tempo[^]*Kolo 5 min 10 min 1 h 1 den Hra 6 h 12 h 1 den 2 dny/);
    assert.match(custom, /aria-checked="true" data-cq-set="minutes" data-value="720"/);
    for (const period of C.PERIODS) for (const minutes of C.LENGTHS[period]) assert.ok(minutes / C.PERIOD_MINUTES[period] >= 3, `${period} ${minutes}`);
    // Hodiny a dny jsou délky, které server zná (hodiny), rychlé hry v minutách
    for (const minutes of [...C.LENGTHS.hour, ...C.LENGTHS.day]) assert.ok(C.DURATIONS.includes(minutes / 60), String(minutes));
    assert.deepEqual(C.TEMPOS.map(tempo => [tempo.period, C.minutesLabel(tempo.minutes)]), [['min5', '20 min'], ['min10', '1 h'], ['hour', '6 h'], ['day', '3 dny']]);
    assert.equal(C.minutesLabel(90), '1 h 30 min');
    assert.equal(C.gameMinutes({ hours: 12 }), 720);
    assert.equal(C.gameMinutes({ minutes: 20, hours: 0 }), 20);
    assert.match(C.lobbyDetailHtml({ game: { id: 'g', map: 'evropa', minutes: 20, max_players: 4, players: [], actions: 5, period: 'min5', visibility: 'public' }, maps }), /20 min · 5 tahů za 5 min</);
    for (const html of [blesk, custom]) { assert.doesNotMatch(html, /\sstyle=|NaN|undefined/); }
});

test('další kolo (blok 26): okno s hráči a fajfkami, Chci další kolo / čekání, odpočet 5 s, štítek; rychlá kola po sekundách', () => {
    const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const NOW = Date.parse('2026-11-12T10:20:00Z');
    const state = { ...sampleState(), period: 'min5', started_at: '2026-11-12T10:00:00Z', ends_at: '2026-11-12T10:40:00Z',
        round: { period: 3, started_at: '2026-11-12T10:15:00Z', ends_at: '2026-11-12T10:22:30Z', done: true, ready: ['B'], next_at: null, can_ready: true } };
    const view = C.viewOf(state, maps.evropa, 'A');
    const open = C.roundHtml(view, state.round, { now: NOW });
    assert.match(text(open), /Kolo 4 dohráno Všichni odehráli své tahy\. Až budou fajfky u všech, další kolo začne za 5 s\./);
    assert.match(open, /data-cq-round-player="A"[^]*cq-tick-off[^]*data-cq-round-player="B"[^]*cq-tick-on[^]*data-lucide="check"/);
    assert.match(open, /data-cq="round-ready"[^>]*>[^]*Chci další kolo/);
    assert.match(text(open), /Jinak začne samo za 2:30/);
    // Já už chci: čekání (1/2 → 2/2 by spustilo odpočet na serveru) a Ještě ne
    const waiting = C.roundHtml(view, { ...state.round, ready: ['A'] }, { now: NOW });
    assert.match(text(waiting), /Čekáš na ostatní · 1\/2 Ještě ne/);
    assert.doesNotMatch(waiting, /data-cq="round-ready"/);
    // Všichni chtějí: odpočet s kruhem a fajfky u všech
    const counting = C.roundHtml(view, { ...state.round, ready: ['A', 'B'], next_at: '2026-11-12T10:20:04Z' }, { now: NOW });
    assert.match(counting, /Další kolo začíná[^]*data-cq-count-ring[^]*data-cq-count data-cq-count-at="\d+">4</);
    assert.equal((counting.match(/cq-tick-on/g) || []).length, 2);
    assert.doesNotMatch(counting, /data-cq-next/, 'hodiny kola (data-cq-next) nesmí přepsat číslo odpočtu');
    // Štítek po zavření okna; po odpočtu ani před dohráním ne
    assert.match(text(C.roundChipHtml(view, state.round)), /Další kolo\? 1\/2/);
    assert.equal(C.roundChipHtml(view, { ...state.round, done: false }), '');
    assert.equal(C.roundChipHtml(view, { ...state.round, next_at: '2026-11-12T10:20:07Z' }), '');
    // Konec kola od serveru (kolo mohlo začít dřív), rychlá kola po sekundách, texty v kolech
    assert.equal(C.nextPeriodAt(state), Date.parse('2026-11-12T10:22:30Z'));
    assert.equal(C.periodLine(view, NOW), 'Další kolo za 2:30');
    assert.equal(C.periodStartText({ ...state, budget: { ...state.budget, period: 4 } }), 'Začalo 5. kolo.');
    assert.equal(C.nextPeriodAt({ ...state, round: null, budget: { ...state.budget, period: 1 } }), Date.parse('2026-11-12T10:10:00Z'));
    for (const html of [open, waiting, counting]) assert.doesNotMatch(html, /\sstyle=|NaN|undefined/);
});

test('další kolo rychlé hry (schéma 128): samo; štítek a okno jen pro toho, kdo má zbylé tahy; řádek Co teď a hodiny přesně podle stavu', () => {
    const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const NOW = Date.parse('2026-11-12T10:20:00Z');
    const base = sampleState();
    const make = (round, budget) => {
        const state = { ...base, period: 'min5', started_at: '2026-11-12T10:00:00Z', ends_at: '2026-11-12T10:40:00Z', budget: { ...base.budget, ...budget },
            round: { period: 3, started_at: '2026-11-12T10:15:00Z', ends_at: '2026-11-12T10:22:30Z', done: false, ready: [], next_at: null, can_ready: true, last: false, auto: true, ...round } };
        return { view: C.viewOf(state, maps.evropa, 'A'), round: state.round };
    };
    const chip = ({ view, round }) => text(C.roundChipHtml(view, round));
    // Začátek kola: nikdo nic nehrál, štítek není; po prvním tahu, nebo když soupeř dohrál, ano
    assert.equal(chip(make({}, { used: 0, left: 5, total: 5 })), '');
    assert.match(chip(make({}, { used: 1, left: 4, total: 5 })), /Další kolo\? 0\/2/);
    const mayPass = make({ ready: ['B'] }, { used: 0, left: 5, total: 5 });
    assert.match(chip(mayPass), /Další kolo\? 1\/2/);
    const open = C.roundHtml(mayPass.view, mayPass.round, { now: NOW });
    assert.match(text(open), /^Další kolo\? Zbývá ti 5 tahů\. Když už hrát nechceš, klepni na „Chci další kolo“\. Nevyužité tahy propadnou\./);
    assert.match(text(open), /Nejpozději začne za 2:30/);
    assert.match(open, /data-cq="round-ready"/);
    assert.match(text(C.roundHtml(make({}, { used: 3, left: 2, total: 5 }).view, mayPass.round, { now: NOW })), /Zbývají ti 2 tahy\./);
    assert.equal(C.nowState(mayPass.view).id, 'hraj');
    // Klepl se zbylými tahy
    const passed = make({ ready: ['A'], can_ready: false }, { used: 4, left: 1, total: 5 });
    assert.match(chip(passed), /Další kolo\? 1\/2/);
    assert.match(text(C.roundHtml(passed.view, passed.round, { now: NOW })), /Do té doby můžeš ještě hrát: zbývá ti 1 tah\..*Čekáš na ostatní · 1\/2 Ještě ne/);
    assert.equal(C.nowState(passed.view).text, 'Čekáš na další kolo. Zbylé tahy můžeš ještě zahrát.');
    // Dohrál: na nic neklepe
    const done = make({ ready: ['A'], can_ready: false }, { used: 5, left: 0, total: 5 });
    assert.equal(chip(done), '');
    assert.equal(C.nowState(done.view).text, 'Tahy máš dohrané. Další kolo začne samo, až dohrají i ostatní.');
    // Odpočet a poslední kolo
    const counting = make({ ready: ['A', 'B'], done: true, can_ready: false, next_at: '2026-11-12T10:20:04Z' }, { used: 5, left: 0, total: 5 });
    assert.equal(chip(counting), '');
    assert.equal(C.nowState(counting.view).text, 'Všichni dohráli. Za chvíli začne další kolo.');
    const last = make({ last: true, can_ready: false, ends_at: '2026-11-12T10:40:00Z' }, { used: 5, left: 0, total: 5 });
    assert.equal(chip(last), '');
    assert.equal(C.nowState(last.view).text, 'Tahy máš dohrané. Hra skončí, až dohrají i ostatní.');
    // Čeká se na vyřazeného s Ankhem
    assert.equal(C.periodLine(make({ done: true, hold_until: '2026-11-12T10:20:45Z' }, { used: 5, left: 0, total: 5 }).view, NOW), 'Další kolo nejpozději za 0:45');
    // Starší databáze (bez auto): okno a štítek jako dřív, i v rychlé hře
    const older = make({ done: true, auto: undefined }, { used: 5, left: 0, total: 5 });
    assert.match(chip(older), /Další kolo\? 0\/2/);
    assert.equal(C.nowState(older.view).text, 'Tahy máš dohrané. Další dostaneš v novém kole.');
    for (const html of [open, C.roundChipHtml(passed.view, passed.round)]) assert.doesNotMatch(html, /\sstyle=|NaN|undefined/);
});

test('pořadí u mapy s tahy každého hráče (schéma 27), kronika ve dvou řádcích s jménem a praporcem vpravo', () => {
    const state = { ...sampleState(), budgets: { A: { left: 4, total: 5 }, B: { left: 0, total: 5 } } };
    const view = C.viewOf(state, maps.evropa, 'A');
    const strip = C.playersStripHtml(view);
    assert.match(strip, /Ty[^]*class="cq-moves flex[^"]*"[^>]*aria-label="tahy 4 z 5">[^]*4\/5/);
    assert.match(strip, /Petr[^]*class="cq-moves cq-moves-done[^"]*"[^>]*aria-label="tahy 0 z 5">[^]*0\/5/);
    assert.doesNotMatch(C.playersStripHtml(C.viewOf(sampleState(), maps.evropa, 'A')), /cq-moves/, 'bez tahů soupeřů (starší databáze) nic');
    assert.doesNotMatch(C.playersStripHtml(C.viewOf({ ...state, status: 'finished' }, maps.evropa, 'A')), /cq-moves/, 'po konci hry ne');
    const many = { ...state, players: [...state.players, { id: 'C', display_name: 'Eva', seat: 2, flag_color: 'zelena', emblem: 'drak' }, { id: 'D', display_name: 'Dan', seat: 3, flag_color: 'zluta', emblem: 'sova' }], budgets: { ...state.budgets, C: { left: 2, total: 5 } } };
    assert.match(C.playersStripHtml(C.viewOf(many, maps.evropa, 'A')), /Eva[^]*2\/5/, 'i v užším pořadí pro víc hráčů');
    // Kronika: území a událost vlevo, vpravo jméno, za ním praporec, pod ním čas
    const recent = C.recentHtml(view, { now: Date.parse('2026-11-12T10:20:00Z') });
    assert.match(recent, /cq-feed-row[^]*<b class="block wrap-anywhere[^>]*>Česko<\/b><span class="block wrap-anywhere[^>]*>[^<]+<\/span><\/span>[^]*<span class="min-w-0 wrap-anywhere">Petr<\/span><svg[^]*před 10 min/);
});

test('stavby: domovský hrad podle úrovně (č. 275–277), střechy a vlaječky v barvě majitele, obrázky v mezipaměti', () => {
    // Domovský hrad roste s opevněním, ostatní území mají palisádu, hradbu a pevnost
    assert.deepEqual([0, 1, 2, 3].map(level => C.levelIcon(level, true)), ['castle', 'castle1', 'castle2', 'castle3']);
    assert.deepEqual([0, 1, 2, 3].map(level => C.levelIcon(level, false)), ['', 'palisade', 'wall', 'fortress']);
    // Každá stavba: základ a vrstva barvy v icons/stavby, obojí v mezipaměti service workeru
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const cached = sw.match(/\.\.\.\[([^\]]+)\]\.flatMap\(id => \[`icons\/stavby/)[1].match(/'[^']+'/g).map(id => id.slice(1, -1));
    for (const kind of ['palisade', 'wall', 'fortress', 'castle', 'castle1', 'castle2', 'castle3']) {
        const markup = C.iconMarkup(kind, 'zelena');
        const [base, tint] = [...markup.matchAll(/href="icons\/stavby\/([^"]+)\.webp"/g)].map(m => m[1]);
        assert.ok(base && tint === `${base}-barva`, `${kind}: základ a vrstva barvy`);
        assert.match(markup, /class="cq-tint"[^>]*filter="url\(#cqb-zelena\)"/);
        for (const file of [base, tint]) assert.ok(fs.existsSync(path.join(ROOT, 'icons', 'stavby', `${file}.webp`)), `${file}.webp existuje`);
        assert.ok(cached.includes(base), `${base}: v mezipaměti`);
        // Bez majitele zůstanou střechy a vlajky v původních barvách obrázku
        assert.doesNotMatch(C.iconMarkup(kind), /cq-tint|filter=/);
    }
    // Mapa: filtr pro barvu každého hráče, ikony domovů a opevnění s vrstvou barvy majitele; kamínky úrovně jen u hradu bez obrázku úrovně
    const state = sampleState();
    state.territories = state.territories.map(t => (t.t === 'Q36' ? { ...t, l: 3 } : t));
    const svg = C.mapSvg(maps.evropa, C.viewOf(state, maps.evropa, 'A'));
    assert.match(svg, /<filter id="cqb-cervena" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="[\d.]+ 0 0 0 0 0 [\d.]+ 0 0 0 0 0 [\d.]+ 0 0 0 0 0 1 0"\/><\/filter>/);
    assert.match(svg, /<filter id="cqb-modra"/);
    assert.match(svg, /data-mark="Q36"[^]*?data-icon="castle3"[^]*?hrad-domov-3-barva\.webp" x="0" y="0" width="24" height="24" filter="url\(#cqb-modra\)"/);
    assert.match(svg, /data-mark="Q183"[^]*?data-icon="wall"[^]*?hradba-barva\.webp"[^>]*filter="url\(#cqb-modra\)"/);
    assert.doesNotMatch(svg.match(/data-mark="Q36"[^]*?<\/g><\/g><\/g>/)[0], /<rect /);
});

test('sady hradů (blok 40, č. 297–308 a 362–367): katalog shodný se serverem, stavby podle sady majitele, obrázky existují, záložka Hrad, oznámení', () => {
    // Katalog: řádky druhu 'castle' v conquest_look_catalog() a seznam conquest_castles() ve stejném pořadí jako conquest.js
    const block = /function public\.conquest_look_catalog\(\)[\s\S]*?\$\$;/.exec(schema)[0];
    const rows = [...block.matchAll(/\('castle', '([a-z-]+)', '([a-z_0-9]+)', (\d+), (\d+)\)/g)].map(m => `${m[1]}|${m[2]}|${m[3]}`);
    assert.deepEqual(rows, C.CASTLE_SETS.map(set => `${set.id}|${set.stat}|${set.need}`));
    assert.deepEqual(sqlList('conquest_castles'), C.CASTLE_SETS.map(set => set.id));
    assert.deepEqual(C.CASTLE_SETS.map(set => [set.id, set.name, set.stat, set.need]), [
        ['goticky', 'Gotický hrad', 'home_fortress', 10], ['orientalni', 'Orientální palác', 'battles', 25], ['japonsky', 'Japonský hrad', 'season15', 3],
        ['pernikovy', 'Perníkový hrad', 'daily_streak', 100], ['parostrojni', 'Parostrojní pevnost', 'battles', 100], ['ledovy', 'Ledový palác', 'boss', 10]]);
    for (const set of C.CASTLE_SETS) assert.doesNotMatch(set.how, /\b(získal|získala|vyhrál|vyhrála|postavil|postavila)\b/);
    // Stavby: domov podle stupně a opevnění ostatních území (Palisáda, Hradba) ve stylu sady; Pevnost jen na domově; neznámá sada = základní
    assert.deepEqual([0, 1, 2, 3].map(level => C.levelIcon(level, true, 'goticky')), ['castle-goticky', 'castle1-goticky', 'castle2-goticky', 'castle3-goticky']);
    assert.deepEqual([0, 1, 2].map(level => C.levelIcon(level, false, 'japonsky')), ['', 'palisade-japonsky', 'wall-japonsky']);
    assert.deepEqual([C.levelIcon(1, false, 'neznama'), C.levelIcon(3, true, null), C.levelIcon(2, false, undefined)], ['palisade', 'castle3', 'wall']);
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const cached = sw.match(/\.\.\.\[([^\]]+)\]\.flatMap\(id => \[`icons\/stavby/)[1];
    for (const set of C.CASTLE_SETS) {
        const files = { [`castle-${set.id}`]: `hrad-${set.id}-0`, [`castle1-${set.id}`]: `hrad-${set.id}-1`, [`castle2-${set.id}`]: `hrad-${set.id}-2`, [`castle3-${set.id}`]: `hrad-${set.id}-3`,
            [`palisade-${set.id}`]: `opevneni-${set.id}-1`, [`wall-${set.id}`]: `opevneni-${set.id}-2` };
        for (const [kind, file] of Object.entries(files)) {
            assert.equal(C.BUILDING_ART[kind], file, kind);
            const markup = C.iconMarkup(kind, 'zelena');
            assert.deepEqual([...markup.matchAll(/href="icons\/stavby\/([^"]+)\.webp"/g)].map(m => m[1]), [file, `${file}-barva`], kind);
            assert.match(markup, /class="cq-tint"[^>]*filter="url\(#cqb-zelena\)"/);
            assert.doesNotMatch(C.iconMarkup(kind), /cq-tint|filter=/, 'bez majitele původní barvy');
            for (const name of [file, `${file}-barva`]) {
                const head = fs.readFileSync(path.join(ROOT, 'icons', 'stavby', `${name}.webp`)).subarray(0, 12);
                assert.equal(head.toString('ascii', 8, 12), 'WEBP', `${name}.webp`);
            }
            // Velikost na mapě jako základní stavba téhož stupně
            const base = kind.replace(`-${set.id}`, '');
            if (kind === 'wall-japonsky') assert.ok(C.ICON_SCALE[kind] > C.ICON_SCALE[base] && C.ICON_SCALE[kind] <= C.ICON_SCALE.castle3, 'nízká japonská hradba o kus větší');
            else assert.equal(C.ICON_SCALE[kind], C.ICON_SCALE[base], kind);
            // Sady jsou odměny jen některých hráčů: do mezipaměti až při použití (jako výplně a vzácné znaky)
            assert.ok(!cached.includes(file), `${file} není v APP_SHELL`);
        }
    }
    // Mapa: domov a opevněná území hráče se sadou v jejím stylu, soupeř bez sady základní; vrstva barvy majitele zůstává
    const state = sampleState();
    state.players = state.players.map(player => (player.id === 'A' ? { ...player, castle: 'orientalni' } : player));
    const view = C.viewOf(state, maps.evropa, 'A');
    const mine = (state.territories || []).filter(t => t.o === 'A');
    const theirs = (state.territories || []).filter(t => t.o && t.o !== 'A');
    assert.ok(mine.some(t => t.h) && theirs.some(t => t.h), 'oba hráči mají domov');
    state.territories = state.territories.map(t => (t.o === 'A' && !t.h ? { ...t, l: 2 } : t.o === 'A' && t.h ? { ...t, l: 3 } : t));
    const svg = C.mapSvg(maps.evropa, C.viewOf(state, maps.evropa, 'A'));
    const homeA = mine.find(t => t.h).t;
    const homeB = theirs.find(t => t.h).t;
    const markOf = (id) => svg.match(new RegExp(`data-mark="${id}"[^]*?</g></g>`))[0];
    assert.match(markOf(homeA), /data-icon="castle3-orientalni"[^]*?hrad-orientalni-3\.webp[^]*?hrad-orientalni-3-barva\.webp"[^>]*filter="url\(#cqb-/);
    assert.doesNotMatch(markOf(homeA), /<rect /, 'bez kamínků úrovně');
    const fortA = mine.find(t => !t.h);
    if (fortA) assert.match(markOf(fortA.t), /data-icon="wall-orientalni"[^]*?opevneni-orientalni-2\.webp/);
    assert.match(markOf(homeB), /data-icon="castle(\d)?"[^]*?hrad-domov/);
    assert.doesNotMatch(svg, /\sstyle=|undefined|NaN/);
    assert.ok(view.byId.get('A').castle === 'orientalni', 'sada hráče je v pohledu');
    // Oznámení nového hradu: obrázek hradu s palisádou v barvě hráče
    const looks = { patterns: [], emblems: [], castles: ['goticky'], stats: { home_fortress: 12, battles: 7, season15: 1 },
        new: [{ kind: 'castle', item: 'goticky', at: '2026-11-15T10:00:00Z' }, { kind: 'castle', item: 'neznamy' }] };
    const news = C.lookNews(looks);
    assert.deepEqual(news.map(n => [n.kind, n.id, n.title, n.text]), [['castle', 'goticky', 'Nový hrad do Dobývání', 'Gotický hrad. Najdeš ho v okně Barva a znak na záložce Hrad.']]);
    const art = C.lookNewsArt(news[0], 'modra', 'lev');
    assert.match(art, /hrad-goticky-0\.webp[^]*hrad-goticky-0-barva\.webp/);
    assert.match(art, /opevneni-goticky-1-barva\.webp/);
    assert.match(art, /<filter id="(cqh\w+)"[^]*filter="url\(#\1\)"/, 'vlastní filtr barvy v každém náhledu');
    // Smí se použít: bez sady vždy, sada jen odemčená; databáze bez bloku 40 (castles chybí) sady nezná
    assert.deepEqual([C.castleAllowed(looks, null), C.castleAllowed(looks, 'goticky'), C.castleAllowed(looks, 'japonsky'), C.castlesOn(looks), C.castlesOn({ patterns: [] }), C.castlesOn(null)],
        [true, true, false, true, false, false]);
    assert.deepEqual(C.lookProgress(looks, C.CASTLE_SET_BY_ID.orientalni), { have: 7, need: 25 });
    assert.equal(C.lookHowText(looks, C.CASTLE_SET_BY_ID.japonsky), 'Sezóna Mudrlanta: 15. stupeň ve 3 různých sezónách (1/3)');
    // Okno: záložka Hrad jen s databází, která sady zná (4 záložky); Základní + 3 sady, zamčené se zámkem a postupem
    assert.equal((C.lookHtml({ color: 'modra', emblem: 'lev', tab: 'castle', looks: { ...looks, castles: undefined } }).match(/data-cq-look-tab=/g) || []).length, 3);
    const html = C.lookHtml({ color: 'modra', emblem: 'lev', castle: 'goticky', tab: 'castle', looks });
    assert.equal((html.match(/data-cq-look-tab=/g) || []).length, 4);
    assert.match(html, /data-cq-look-tab="castle"[^>]*><i data-lucide="castle"[^>]*><\/i>Hrad</);
    assert.equal((html.match(/data-cq-castle=/g) || []).length, 7, 'Základní + 6 sad');
    assert.equal((html.match(/data-cq-locked="castle"/g) || []).length, 5);
    assert.match(html, /aria-checked="false" aria-label="Základní" title="Základní" data-cq-castle=""/);
    assert.match(html, /aria-checked="true" aria-label="Gotický hrad" title="Gotický hrad" data-cq-castle="goticky" class="cq-stamp relative/);
    assert.match(html, /aria-label="Orientální palác \(zamčený, 7 z 25\)"[^]*?<i data-lucide="lock" class="h-3 w-3"><\/i>7\/25/);
    assert.match(html, /aria-label="Japonský hrad \(zamčený, 1 z 3\)"[^]*?1\/3/);
    assert.match(html, /Sada <b>Gotický hrad<\/b>: domovský hrad i opevnění tvých území/);
    // Náhled nahoře: území a na něm hrad ze sady
    assert.match(html.split('role="tablist"')[0], /hrad-goticky-0\.webp/);
    assert.doesNotMatch(C.lookHtml({ color: 'modra', emblem: 'lev', tab: 'castle', looks }).split('role="tablist"')[0], /icons\/stavby/, 'bez sady náhled jako dřív');
    const info = C.lookHtml({ color: 'modra', emblem: 'lev', tab: 'castle', looks, info: { kind: 'castle', id: 'orientalni' } });
    assert.match(info, /<b>Orientální palác<\/b> · Vyhraj 25 bitev o území \(7\/25\)/);
    assert.match(C.lookHtml({ color: 'modra', emblem: 'lev', tab: 'castle', looks }), /aria-checked="true" aria-label="Základní"/);
    assert.match(C.lookHtml({ color: 'modra', emblem: 'lev', tab: 'castle', looks }), /Sady hradů získáš v Dobývání a v Sezóně Mudrlanta\./);
    for (const page of [html, info, art]) assert.doesNotMatch(page, /\sstyle=|undefined|NaN|\son[a-z]+=/i);
});

// Doplněné otázky Mudrlanta (popis, fakta, obrázek) s obsahem jako z app.js conquestRound
const fullQuestions = () => {
    const t = loadAllTopics();
    const data = { text: '[***] je kovová rozhledna v Paříži, postavená pro Světovou výstavu roku 1889 inženýrem Gustavem Eiffelem. Měří 330 metrů a dlouho byla nejvyšší stavbou světa. <b>',
        origin: 'article', facts: [{ label: 'Výška', value: '330 m' }, { label: 'Vznik', value: '1889' }, { label: 'Architekt', value: 'Stephen Sauvestre' }], typeLabel: 'rozhledna',
        image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/Tour_Eiffel_Wikimedia_Commons.jpg/960px-Tour_Eiffel_Wikimedia_Commons.jpg' };
    return ['text', 'facts', 'photo'].map(form => C.completeQuestion(C.buildQuestion({ data: maps.evropa, territory: 'Q142', level: 1, topics: t, seed: 'html', only: form }), data));
};

test('vykreslení: mapa, náhled, obrazovky a okna bez inline stylů (CSP), klepací plocha pro každé území', () => {
    const state = sampleState();
    const view = C.viewOf(state, maps.evropa, 'A');
    const svg = C.mapSvg(maps.evropa, view);
    assert.equal((svg.match(/class="cq-hit" data-t=/g) || []).length, 41);
    assert.ok(svg.includes('cq-hatch-0') && svg.includes('cq-hatch-1'), 'šrafy hráčů');
    assert.ok(svg.includes('data-pin="Q183"') && svg.includes('data-icon="wall"') && svg.includes('data-icon="castle"') && svg.includes('data-icon="treasure"'));
    const html = [
        svg, C.mapSvg(maps.cesko, null), C.thumbSvg(maps.afrika, { Q258: 0 }, { 0: 'modra' }),
        C.gameScreenHtml(view), C.sheetHtml(view, 'Q183'), C.sheetHtml(view, 'Q213'), C.sheetHtml(view, 'Q142'),
        C.questionHtml(C.buildQuestion({ data: maps.evropa, territory: 'Q183', level: 1, topics: loadTopics(), seed: 'x' }), { title: 'Útok', item: C.indexMap(maps.evropa).byId.get('Q183'), data: maps.evropa }),
        C.feedHtml(C.feedItems(state.moves, view)), C.resultHtml(C.viewOf({ ...state, status: 'finished' }, maps.evropa, 'A'), { reward: { badge: true, xp: 150 } }),
        C.homeCardHtml({ games: [], maps }), C.homeCardHtml({ games: [{ ...state, budget: state.budget, owners: { Q213: 0 } }], maps }),
        C.hubHtml({ tab: 'create', body: C.createHtml({ draft: { map: 'cesko', hours: 12, players: 9, actions: 3, period: 'hour', visibility: 'private', color: 'modra', emblem: 'vlk' }, maps }) }),
        C.lookHtml({ color: 'modra', emblem: 'vlk', taken: ['cervena'] }), C.lookHtml({ color: 'modra', emblem: 'vlk', tab: 'emblem' }),
        C.lobbyDetailHtml({ game: { ...state, status: 'lobby', max_players: 4, hours: 72, code: 'K7M2QX', visibility: 'private' }, maps }),
        C.lobbyHtml({ games: [{ ...state, status: 'lobby', max_players: 4, hours: 72, preset: 'evropa-3d', mine: false }], maps }), C.mineHtml({ games: [], maps }), C.helpHtml(),
        ...fullQuestions().map(question => C.questionHtml(question, { title: 'Útok na Francii', item: C.indexMap(maps.evropa).byId.get('Q142'), data: maps.evropa, answered: 1 }))
    ].join('');
    assert.doesNotMatch(html, /\sstyle=/);
    assert.doesNotMatch(html, /\son[a-z]+=/i);
    assert.doesNotMatch(html, /NaN|undefined/);
    // Česko: nejvýš 6 hráčů (tlačítko víc je vypnuté), kraje mají cizinu místo moře
    assert.match(C.createHtml({ draft: { map: 'cesko', hours: 12, players: 9, actions: 3, period: 'hour', visibility: 'public', color: 'modra', emblem: 'vlk' }, maps }), /data-cq-value="players">6</);
    assert.match(C.mapSvg(maps.cesko, null), /cq-abroad/);
    // Karta bez her zve do lobby, s rozehranou hrou ukazuje tahy
    assert.match(C.homeCardHtml({ games: [], maps }), /Najdi hru nebo založ vlastní/);
    assert.match(C.homeCardHtml({ games: [{ ...state, budget: state.budget }], maps }), /Tahy 4\/5/);
});

test('vlajky a znaky v otázkách: náhled ve standardní šířce Commons (160 px Wikimedia odmítá), záloha na původní soubor', () => {
    const fl = ['Flag of Serbia.svg', 'ff'];
    assert.equal(C.THUMB, 250);
    assert.equal(C.flagUrl(fl), 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/ff/Flag_of_Serbia.svg/250px-Flag_of_Serbia.svg.png');
    assert.equal(C.flagFallback(fl), 'https://upload.wikimedia.org/wikipedia/commons/f/ff/Flag_of_Serbia.svg');
    // Otázka na vlajku má u každé možnosti obrázek i zálohu; HTML nenese ani jedno (název souboru by prozradil odpověď), conquest-ui.js
    // je načte jako blob a zálohu použije, když se náhled nenačte
    const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'dobyvani-evropa.json'), 'utf8'));
    const serbia = data.t.find(item => item.n === 'Srbsko');
    let question = null;
    for (let seed = 0; seed < 80 && !(question && question.kind === 'flag'); seed++) question = C.buildQuestion({ data, territory: serbia.id, level: 1, topics: {}, seed: `v${seed}` });
    assert.equal(question && question.kind, 'flag', 'některé semínko dá otázku na vlajku');
    {
        assert.ok(question.choices.every(choice => /\/250px-/.test(choice.image) && /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[0-9a-f]\//.test(choice.fallback)));
        assert.doesNotMatch(C.questionHtml(question, { title: 'Útok', item: serbia, data, answered: null }), /upload\.wikimedia\.org|Flag_of/);
    }
});

// roundFor jako app.js conquestRound, bez sítě: popis z článku (dost slov), dvě fakta, štítek druhu a obrázek
const fakeRound = async ({ q }) => ({
    text: '[***] je známá věc, o které se píše v mnoha knihách, průvodcích a učebnicích; patří k nejnavštěvovanějším a nejčastěji zmiňovaným místům v celé zemi.',
    origin: 'article', facts: [{ label: 'Rok', value: '1900' }, { label: 'Místo', value: 'hlavní město' }], typeLabel: 'věc', image: `https://upload.wikimedia.org/wikipedia/commons/a/ab/${q}.jpg`
});

test('otázky se ve hře neopakují: stejná položka znovu nepřijde a stejná forma otázky nejde dvakrát po sobě', async () => {
    const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'dobyvani-evropa.json'), 'utf8'));
    const topics = loadAllTopics();
    for (const [territory, roundFor] of [['Q142', null], ['Q142', fakeRound], ['Q213', fakeRound]]) {
        const asked = { answers: [], forms: [] };
        for (let i = 0; i < 40; i++) {
            const args = { data, territory, level: i % 3, topics, seed: `hra|${i}`, avoid: asked };
            // Bez roundFor rozpracovaná otázka, s ním doplněná (obě se počítají podle položky)
            const question = roundFor ? await C.prepareQuestion({ ...args, roundFor }) : C.buildQuestion(args);
            assert.ok(question, `otázka ${i + 1}`);
            const key = C.answerKey(question);
            assert.ok(key, question.prompt);
            assert.ok(!asked.answers.includes(key), `${territory}: odpověď ${key} se zopakovala (${i + 1}. otázka)`);
            if (asked.forms.length) assert.notEqual(question.form, asked.forms[asked.forms.length - 1], `${territory}: forma ${question.form} dvakrát po sobě`);
            // Otázka na položku se klíčuje položkou (i letopočet a odhad: ne číslo)
            if (question.answerItem) assert.equal(key, plain(question.answerItem));
            asked.answers.push(key);
            asked.forms.push(question.form);
        }
    }
});

test('prepareQuestion: roundFor doplní popis, fakta nebo obrázek; chyba, prázdný výsledek, chybějící obsah nebo timeout → místní otázka ze stejného semínka', async () => {
    const t = loadAllTopics();
    const base = (seed, extra = {}) => ({ data: maps.evropa, territory: 'Q142', level: 1, topics: t, seed, ...extra });
    // Semínka, která dají rozpracovanou otázku Mudrlanta v každé formě
    const seedFor = (form) => { for (let n = 0; n < 200; n++) { const q = C.buildQuestion(base(`p${n}`)); if (q && q.pending && q.form === form) return `p${n}`; } return null; };
    const seeds = { text: seedFor('text'), facts: seedFor('facts'), photo: seedFor('photo') };
    for (const [form, seed] of Object.entries(seeds)) assert.ok(seed, `semínko pro ${form}`);
    const pending = C.buildQuestion(base(seeds.text));
    assert.equal(pending.kind, 'mudrlant');
    assert.ok(!C.isFullQuestion(pending), 'rozpracovaná otázka se celá obrazovka neukáže');
    // roundFor dostane formu, téma, položku a tři nesprávné možnosti; výsledek má obsah a stejné možnosti
    const requests = [];
    const done = await C.prepareQuestion({ ...base(seeds.text), roundFor: async (request) => { requests.push(request); return fakeRound(request); } });
    assert.deepEqual(requests.map(request => [request.form, request.topic, request.q, request.wrong.length]), [['text', pending.request.topic, pending.request.q, 3]]);
    assert.ok(C.isFullQuestion(done) && done.content.text && done.content.type === (pending.sameType ? 'věc' : ''), JSON.stringify(done.content));
    assert.deepEqual(done.choices, pending.choices);
    assert.ok(!('pending' in done) && !('request' in done) && !done.fallback);
    assert.ok((await C.prepareQuestion({ ...base(seeds.facts), roundFor: fakeRound })).content.facts.length === 2);
    assert.match((await C.prepareQuestion({ ...base(seeds.photo), roundFor: fakeRound })).content.image, /^https:\/\/upload\.wikimedia\.org\//);
    // Selhání: výjimka, null, bez roundFor, prázdný obrázek, krátký popis bez faktů, timeout → místní otázka ze stejného semínka
    const local = C.buildQuestion({ ...base(seeds.text), local: true });
    assert.ok(local && !['text', 'facts', 'photo'].includes(local.form) && !local.pending, local.form);
    const failures = [
        [seeds.text, async () => { throw new Error('síť'); }], [seeds.text, async () => null], [seeds.text, null],
        [seeds.photo, async (request) => ({ ...(await fakeRound(request)), image: null })],
        [seeds.text, async () => ({ text: 'Francouzský spisovatel.', origin: 'fallback', facts: [], typeLabel: 'spisovatel' })],
        [seeds.facts, async () => ({ text: '', origin: 'fallback', facts: [{ label: 'Rok', value: '1900' }], typeLabel: 'věc' })]
    ];
    for (const [seed, roundFor] of failures) {
        const question = await C.prepareQuestion({ ...base(seed), roundFor });
        assert.ok(question && question.fallback && !question.pending && !C.isFullQuestion(question), JSON.stringify(question && question.form));
        assert.deepEqual({ ...question, fallback: undefined }, { ...C.buildQuestion({ ...base(seed), local: true }), fallback: undefined });
    }
    // Jen jedna síťová forma (only, testy v prohlížeči): záloha i tak přijde, jen v jiné formě
    const onlyPhoto = await C.prepareQuestion({ ...base('x', { only: 'photo' }), roundFor: async () => null });
    assert.ok(onlyPhoto && onlyPhoto.fallback && onlyPhoto.form !== 'photo', JSON.stringify(onlyPhoto && onlyPhoto.form));
    const started = Date.now();
    const slow = await C.prepareQuestion({ ...base(seeds.text), roundFor: () => new Promise(() => {}), timeout: 60 });
    assert.ok(slow.fallback && Date.now() - started < 1000, 'po timeoutu hned místní otázka');
    assert.equal(C.ROUND_TIMEOUT, 4000);
    // Krátký popis (Wikidata) se ukáže jen s fakty; otázka na fakta, ke které jsou málo, se zeptá popisem (ne po popisu)
    const thin = C.completeQuestion({ ...pending, sameType: true }, { text: 'Francouzský spisovatel.', origin: 'fallback', facts: [{ label: 'Narození', value: '1802' }, { label: 'Dílo', value: 'Bídníci' }], typeLabel: 'spisovatel' });
    assert.deepEqual(thin.content, { text: 'Francouzský spisovatel.', facts: [{ label: 'Narození', value: '1802' }, { label: 'Dílo', value: 'Bídníci' }], type: 'spisovatel' });
    const factsPending = C.buildQuestion(base(seeds.facts));
    const article = await fakeRound(factsPending.request);
    assert.equal(C.completeQuestion(factsPending, { ...article, facts: article.facts.slice(0, 1) }).form, 'text');
    assert.equal(C.completeQuestion(factsPending, { ...article, facts: article.facts.slice(0, 1) }, 'text'), null);
    assert.equal(C.completeQuestion(pending, { ...article, text: '[***] je věc.' }).content.facts.length, 2, 'krátký popis z článku jen s fakty');
    // Štítek druhu jen tehdy, když ho mají všechny čtyři možnosti (jinak by napověděl)
    assert.equal(C.completeQuestion({ ...pending, sameType: true }, article).content.type, 'věc');
    assert.equal(C.completeQuestion({ ...pending, sameType: false }, article).content.type, '');
    // Popis, který je po zakrytí skoro samé [***], se nepoužije: otázka na fakta (po otázce na fakta místní otázka)
    const masked = { ...article, text: '[***] [***] je [***] [***] v [***]. [***] má [***] a [***], [***] i [***] na každém [***].' };
    assert.equal(C.completeQuestion(pending, masked).form, 'facts');
    assert.equal(C.completeQuestion(pending, masked).content.facts.length, 2);
    assert.equal(C.completeQuestion(pending, masked, 'facts'), null);
    // Pojistka: slovo správné možnosti, které nesprávné nemají, v popisu nezůstane (ani když ho roundFor nezakryl)
    const right = pending.choices.find(choice => choice.correct).label;
    const word = right.split(/\s+/).filter(part => /^\p{Lu}\p{L}{3,}/u.test(part) && !pending.choices.some(choice => !choice.correct && choice.label.includes(part))).pop();
    assert.ok(word, right);
    const leaked = C.completeQuestion(pending, { ...article, text: `${article.text} Ve městě se o ${word} mluví každý den a lidé ho rádi navštěvují znovu a znovu.` });
    assert.ok(!leaked.content.text.includes(word), leaked.content.text);
    // Nezávislá kontrola po zakrytí: kdyby zakrytí slovo odpovědi přesto nechalo, popis se nepoužije (fakta, po faktech místní otázka)
    const seal = core.sealAnswerWords;
    try {
        core.sealAnswerWords = (text) => text;
        const unsealed = { ...article, text: `${article.text} Ve městě se o ${word} mluví každý den a lidé ho rádi navštěvují znovu a znovu.` };
        assert.equal(C.completeQuestion(pending, unsealed).form, 'facts');
        assert.ok(!JSON.stringify(C.completeQuestion(pending, unsealed).content).includes(word));
        assert.equal(C.completeQuestion(pending, unsealed, 'facts'), null);
        assert.equal(C.completeQuestion(pending, article).form, 'text', 'popis bez slova odpovědi zůstane');
    } finally { core.sealAnswerWords = seal; }
});

test('otázky Mudrlanta: známost podle úrovně (0–1 jen známé, u míst známá odpověď, výš i méně známé, nikdy pro znalce) a rodina bez tří možností z území se neptá', () => {
    const t = loadAllTopics();
    const all = ALL_TOPICS.flatMap(topic => t[topic]);
    const byName = new Map();
    all.forEach(it => { if (!byName.has(plain(it.n))) byName.set(plain(it.n), []); byName.get(plain(it.n)).push(it); });
    const known = { low: 0, high: 0, lowAll: 0, highAll: 0 };
    const PLACE_FAMILIES_MUDRLANT = new Set(['city', 'building', 'castle', 'mountain', 'lake', 'island', 'nature', 'river', 'region', 'venue']);
    for (const level of [0, 1, 2, 3]) for (const item of maps.evropa.t) for (let s = 0; s < 3; s++) {
        const q = C.buildQuestion({ data: maps.evropa, territory: item.id, level, topics: t, seed: `znamost|${s}`, only: 'text' });
        if (!q) continue;
        // Místa: na úrovni 0–1 je známá správná odpověď, nesprávné místo smí být méně známé (území s málo známými místy)
        const place = PLACE_FAMILIES_MUDRLANT.has(q.family);
        for (const choice of q.choices) {
            const found = byName.get(plain(choice.label)) || [];
            assert.ok(found.some(it => it.x !== 1), `pro znalce: ${choice.label}`);
            if (level <= 1 && (choice.correct || !place)) assert.ok(found.some(it => it.k === 1 && it.x !== 1), `úroveň ${level}: neznámé ${choice.label}`);
            const side = level <= 1 ? 'low' : 'high';
            known[`${side}All`] += 1;
            if (found.some(it => it.k === 1)) known[side] += 1;
        }
    }
    assert.ok(known.lowAll > 100 && known.highAll > 100, JSON.stringify(known));
    assert.ok(known.high / known.highAll < 0.85, `výš i méně známé: ${(known.high / known.highAll).toFixed(2)}`);
    // Malý stát s jedním známým městem (Litva): otázka Mudrlanta ani obrázek se neptá, nesmí přijít ani s only
    for (const form of ['text', 'facts', 'photo']) assert.equal(C.buildQuestion({ data: maps.evropa, territory: 'Q37', level: 0, topics: t, seed: 'x', only: form }), null, form);
});

test('obrázek: jeden obrázek a čtyři možnosti textem; rodiny, kde obrázek název nenese, a jen položka se skutečnou fotkou (nesprávné možnosti stačí textem)', () => {
    const t = loadAllTopics();
    const byKey = new Map(ALL_TOPICS.flatMap(topic => t[topic].map(it => [`${topic}:${it.q}`, it])));
    // Obal knihy, plakát filmu, znak klubu a emblém olympiády nesou název; bitva, událost a vynález mívají obraz scény, tabuli nebo
    // nákres s popiskem
    const NO_PHOTO = new Set(['book', 'music-work', 'opera', 'film', 'club', 'olympics', 'battle', 'event', 'invention']);
    const families = new Set();
    let count = 0;
    for (const id of ['evropa', 'asie', 'amerika', 'cesko']) for (const item of maps[id].t) for (const level of [0, 2]) for (const seed of ['foto', 'foto|2', 'foto|3', 'foto|4']) {
        const question = C.buildQuestion({ data: maps[id], territory: item.id, level, topics: t, seed, only: 'photo' });
        if (!question) continue;
        count++;
        families.add(question.family);
        const where = `${id} ${item.n} L${level}: ${question.prompt} [${question.choices.map(choice => choice.label).join(' | ')}]`;
        assert.equal(question.group, 'mudrlant', where);
        assert.ok(!NO_PHOTO.has(question.family), where);
        assert.ok(!question.images && question.choices.every(choice => !choice.image && choice.label), `možnosti textem: ${where}`);
        // Fotka správné odpovědi: skutečná fotka (.jpg, .webp), u staveb Architektury, obrazů a soch a vlajek obrázek otázky
        const src = byKey.get(`${question.request.topic}:${question.request.q}`);
        assert.ok(src && src.im && src.ih, where);
        const shown = (question.request.topic === 'architektura' && ['stavby', 'hrady', 'mosty', 'mrakodrapy'].includes(src.c)) || question.request.topic === 'umeni' || question.request.topic === 'vlajky';
        assert.ok(shown || core.isRealPhoto(src.im), `${where}: ${src.im}`);
        if (question.family === 'lake' || question.family === 'river') assert.equal(src.k, 1, `jezero a řeka jen známé: ${where}`);
        // Doplněná otázka: jen obrázek (a štítek druhu), možnosti beze změny
        const done = C.completeQuestion(question, { image: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/x.jpg', text: '[***] je místo.', origin: 'article', facts: [], typeLabel: '' });
        assert.deepEqual(Object.keys(done.content).sort(), ['image', 'type']);
        assert.deepEqual(done.choices, question.choices);
    }
    assert.ok(count > 120, `otázek na obrázek: ${count}`);
    for (const family of ['building', 'castle', 'mountain', 'nature', 'city', 'region', 'venue', 'painting', 'athlete', 'writer', 'ruler', 'musician']) {
        assert.ok(families.has(family), `rodina ${family}: ${[...families].join(', ')}`);
    }
});

test('možnosti: dvě jména téže věci mezi nimi nejsou (stejné místo do 1 km, stejný výrazný kmen jména), různé věci jednoho města ano', () => {
    const t = loadAllTopics();
    // Maďarsko: Puskás Aréna a Stadion Ference Puskáse (nový a starý stadion na stejném místě) nikdy spolu; v datech jsou jen čtyři
    // maďarská sportoviště, bez dvojice zbudou tři: otázka Mudrlanta na sportoviště se tam neptá, vztahová (z ciziny) ano
    let questions = 0;
    for (const form of ['text', 'facts', 'photo', 'relational']) for (const level of [0, 1, 2, 3]) for (let s = 0; s < 12; s++) {
        for (const territory of ['Q28', 'Q36', 'Q40', 'Q214']) {
            const question = C.buildQuestion({ data: maps.evropa, territory, level, topics: t, seed: `puskas|${s}`, only: form });
            if (!question) continue;
            questions++;
            assert.ok(question.choices.filter(choice => /Puskás/.test(choice.label)).length <= 1, question.choices.map(choice => choice.label).join(' | '));
        }
    }
    assert.ok(questions > 300, `otázek: ${questions}`);
    // Vlastní data: dvě katedrály se stejnou polohou a jiným jménem, dva stadiony se stejným kmenem jména jinde, dva kluby jednoho města
    // (Zeměpis jen se státy a městem Poznaň: jméno města z dat se ve jménech klubů nepočítá jako společný kmen)
    const states = t.zemepis.filter(it => it.c === 'stat' || it.n === 'Poznaň');
    const building = (q, n, la, lo) => ({ q, n, t: n, c: 'stavby', k: 1, ty: 'katedrála', co: ['Q213'], la, lo, im: `${q}.jpg`, ih: 'ab' });
    const venue = (q, n, la, lo) => ({ q, n, t: n, c: 'sportoviste', k: 1, ty: 'stadion', la, lo, im: `${q}.jpg`, ih: 'ab', f: { land: 'Maďarsko' } });
    const club = (q, n) => ({ q, n, t: n, c: 'kluby', k: 1, ty: 'fotbalový klub', f: { land: 'Polsko' } });
    const topics = {
        zemepis: states,
        architektura: [building('X1', 'Katedrála svatého Víta v Praze', 50.091, 14.401), building('X2', 'Svatovítský chrám v Praze', 50.0912, 14.4013),
            building('X3', 'Katedrála svatého Bartoloměje v Plzni', 49.748, 13.378), building('X4', 'Katedrála svatého Petra a Pavla v Brně', 49.191, 16.607),
            building('X5', 'Katedrála svatého Václava v Olomouci', 49.596, 17.257), building('X6', 'Katedrála svatého Ducha v Hradci Králové', 50.209, 15.832)],
        sport: [venue('V1', 'Puskás Aréna', 47.503, 19.098), venue('V2', 'Stadion Ference Puskáse', 47.62, 19.3), venue('V3', 'Groupama Arena', 47.48, 19.08),
            venue('V4', 'Hungaroring', 47.58, 19.25), venue('V5', 'Nagyerdei Stadion', 47.55, 21.62), venue('V6', 'ETO Park', 47.68, 17.65),
            club('K1', 'Lech Poznań'), club('K2', 'Warta Poznań'), club('K3', 'Legia Varšava'), club('K4', 'Wisła Kraków'), club('K5', 'Śląsk Wrocław')]
    };
    const sets = (territory) => {
        const found = [];
        for (const form of ['text', 'photo']) for (const level of [0, 2]) for (let s = 0; s < 30; s++) {
            const question = C.buildQuestion({ data: maps.evropa, territory, level, topics, seed: `dvojice|${s}`, only: form });
            if (question) found.push(question.choices.map(choice => choice.label));
        }
        return found;
    };
    const czech = sets('Q213');
    assert.ok(czech.length > 20, `otázek o katedrálách: ${czech.length}`);
    czech.forEach(labels => assert.ok(!(labels.includes('Katedrála svatého Víta v Praze') && labels.includes('Svatovítský chrám v Praze')), labels.join(' | ')));
    assert.ok(czech.some(labels => labels.includes('Svatovítský chrám v Praze')) && czech.some(labels => labels.includes('Katedrála svatého Víta v Praze')), 'obě katedrály se ptají, jen ne spolu');
    const hungary = sets('Q28');
    assert.ok(hungary.length > 20, `otázek o sportovištích: ${hungary.length}`);
    hungary.forEach(labels => assert.ok(labels.filter(label => /Puskás/.test(label)).length <= 1, labels.join(' | ')));
    // Přímo: stejné místo (do 1 km) i jiným jménem, stejný výrazný kmen jména, ne město z dat, ne jmenovci s jiným pořadovým číslem
    const at = (label, la, lo) => ({ label, srcs: { sport: { la, lo } } });
    const plainCtx = { pools: { placeStems: new Set(['pozna']) } };
    assert.equal(C.nearDuplicate(at('Puskás Aréna', 47.503, 19.098), at('Stadion Ference Puskáse', 47.62, 19.3), 'venue', plainCtx), true, 'kmen Puskás');
    assert.equal(C.nearDuplicate(at('Népstadion', 47.503, 19.098), at('Groupama Arena', 47.5055, 19.1), 'venue', plainCtx), true, 'do 1 km');
    assert.equal(C.nearDuplicate(at('Népstadion', 47.503, 19.098), at('Groupama Arena', 47.48, 19.08), 'venue', plainCtx), false);
    assert.equal(C.nearDuplicate(at('Městský stadion v Poznani', 52.39, 16.86), at('Městský stadion ve Vratislavi', 51.14, 16.94), 'venue', plainCtx), false, 'obecná slova a místo');
    assert.equal(C.nearDuplicate({ label: 'Lech Poznań', srcs: {} }, { label: 'Warta Poznań', srcs: {} }, 'club', plainCtx), false, 'jméno města');
    assert.equal(C.nearDuplicate({ label: 'Bobby Charlton', srcs: {} }, { label: 'Jack Charlton', srcs: {} }, 'athlete', plainCtx, true), true, 'stejné příjmení');
    assert.equal(C.nearDuplicate({ label: 'Václav Havel', srcs: {} }, { label: 'Václav Klaus', srcs: {} }, 'politician', plainCtx, true), false, 'jen křestní jméno');
    assert.equal(C.nearDuplicate({ label: 'Přemysl Otakar I.', srcs: {} }, { label: 'Přemysl Otakar II.', srcs: {} }, 'ruler', plainCtx, true), false, 'jiné pořadové číslo');
    // Kluby jednoho města (Poznań) jsou dvě různé věci: jméno města se jako kmen nepočítá
    const poland = sets('Q36');
    assert.ok(poland.some(labels => labels.includes('Lech Poznań') && labels.includes('Warta Poznań')), 'Lech a Warta Poznań spolu smějí');
});

test('Dobývání: název území uprostřed a celý uvnitř (labelSpot, labelMax, labelAt)', () => {
    const evropa = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'dobyvani-evropa.json'), 'utf8'));
    for (const name of ['Rakousko', 'Česko', 'Itálie', 'Norsko', 'Chorvatsko', 'Švýcarsko']) {
        const item = evropa.t.find(t => t.n === name);
        const rings = C.parseRings(item.d);
        const ratio = name.length * 0.56;
        const max = C.labelMax(item, rings, ratio);
        assert.ok(max > 5, `${name} ${max}`);
        for (const marked of [false, true]) {
            const spot = C.labelAt(item, rings, ratio, max * 0.9, max, marked);
            assert.ok(spot.inside, name);
            // Celý pás textu (od vrchu písmen po ocásky, s okrajem) je uvnitř území
            const half = (ratio * spot.size) / 2;
            for (const dy of [-0.74, -0.37, 0, 0.24]) for (const dx of [-half, 0, half]) {
                assert.ok(C.pointInRings(spot.x + dx, spot.y + dy * spot.size, rings), `${name} ${dx} ${dy}`);
            }
        }
    }
    // Rakousko: název vodorovně u středu území, ne posunutý na úzký východní cíp k Vídni
    const at = evropa.t.find(t => t.n === 'Rakousko');
    const spot = C.labelFit(at, C.parseRings(at.d), 8 * 0.56, 4, 30);
    assert.ok(spot.inside && spot.x > at.b[0] + 25 && spot.x < at.b[2] - 25, JSON.stringify(spot));
    // Malé území (Lucembursko): nevejde se, zůstane na středu v nejmenší velikosti
    const lux = evropa.t.find(t => t.n === 'Lucembursko');
    const small = C.labelFit(lux, C.parseRings(lux.d), 11 * 0.56, 7, 18);
    assert.ok(!small.inside && small.size === 7 && Math.abs(small.x - lux.a[0]) < 6);
});

test('bílá barva hráče: krycí lazura mimo násobení (na pergamenu by nebyla vidět), tmavší inkoust okraje; ostatní barvy násobením', () => {
    assert.equal(C.isLight('bila'), true);
    for (const id of C.COLORS.map(c => c.id).filter(id => id !== 'bila')) assert.equal(C.isLight(id), false, id);
    const light = C.inkOf('bila'), dark = C.inkOf('zluta');
    assert.ok(C.luminance(light) < 0.2, `inkoust bílé je dost tmavý (${light})`);
    assert.ok(C.luminance(dark) > 0.1);
    const state = sampleState();
    state.players[1] = { ...state.players[1], flag_color: 'bila' };
    const svg = C.mapSvg(maps.evropa, C.viewOf(state, maps.evropa, 'A'));
    const group = /<g class="cq-washes cq-washes-light"[^>]*>([\s\S]*?)<\/g>/.exec(svg);
    assert.ok(group, 'skupina krycí lazury');
    const owned = state.territories.filter(row => row.o === 'B').map(row => row.t);
    for (const t of owned) {
        assert.ok(group[1].includes(`data-wash="${t}"`), `${t}: bílé území v krycí skupině`);
        assert.ok(svg.includes(`data-ink="${t}" d="`) && new RegExp(`data-ink="${t}" d="[^"]+" stroke="${light}"`).test(svg), `${t}: tmavší inkoust`);
    }
    for (const t of state.territories.filter(row => row.o === 'A').map(row => row.t)) assert.ok(!group[1].includes(`data-wash="${t}"`), `${t}: červená násobením`);
    // Bez bílého hráče žádná krycí skupina
    assert.doesNotMatch(C.mapSvg(maps.evropa, C.viewOf(sampleState(), maps.evropa, 'A')), /cq-washes-light/);
    assert.match(fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8'), /\.cq-washes\.cq-washes-light \{ mix-blend-mode: normal; \}/);
});

// Stavby a ozdoby (blok 41, docs/DOBYVANI-STAVBY.md): stav s b u území (databáze stavby zná), Jana (A) s věží, dolem a zříceninou
const buildingState = () => {
    const state = sampleState();
    state.players[1].castle = 'ledovy';
    const plan = { Q214: 'tower', Q40: 'mine', Q183: 'wall' };
    state.territories = state.territories.map(row => ({ ...row, o: row.t === 'Q40' || row.t === 'Q28' ? 'A' : row.o, l: row.t === 'Q183' ? 2 : row.l, b: plan[row.t] || null }));
    // V tomto kole padla Petrova věž v Maďarsku (zřícenina v jeho stylu), opevnění jinde padlo v minulém kole (už ne)
    state.moves = [...state.moves, { id: 9, u: 'A', k: 'attack', t: 'Q28', r: 'capture', v: 'B', l: 0, n: 0, b: 'tower', at: '2026-11-12T10:12:00Z' },
        { id: 10, u: 'A', k: 'attack', t: 'Q41', r: 'breach', v: 'B', l: 0, n: -1, b: 'wall', at: '2026-11-11T10:12:00Z' }];
    return state;
};

test('stavby (blok 41): obrázky věže, dolu a zříceniny podle sady, ozdoby, velikosti; body s dolem; Postavit; bránit; kronika; pomník', () => {
    // Obrázky: základní a v každé sadě hradů; zřícenina bez vrstvy barvy; tábor a pomník pro všechny stejné
    const head = (name) => fs.readFileSync(path.join(ROOT, 'icons', 'stavby', `${name}.webp`)).subarray(0, 12).toString('ascii', 8, 12);
    for (const [kind, file] of [['tower', 'vez'], ['mine', 'dul'], ['ruins', 'zricenina'], ['camp', 'tabor'], ['monument', 'pomnik']]) {
        assert.equal(C.BUILDING_ART[kind], file);
        assert.equal(head(file), 'WEBP', file);
        if (kind === 'ruins') {
            assert.ok(!fs.existsSync(path.join(ROOT, 'icons', 'stavby', `${file}-barva.webp`)), 'zřícenina nemá vrstvu barvy');
            assert.doesNotMatch(C.iconMarkup(kind, 'zelena'), /cq-tint/, 'zřícenina se nebarví');
        } else {
            assert.equal(head(`${file}-barva`), 'WEBP', `${file}-barva`);
            assert.match(C.iconMarkup(kind, 'zelena'), /class="cq-tint"[^>]* href="icons\/stavby\/[a-z]+-barva\.webp"[^>]*filter="url\(#cqb-zelena\)"/);
        }
        assert.ok(C.ICON_SCALE[kind] > 0, `${kind}: velikost na mapě`);
    }
    for (const set of C.CASTLE_SETS) {
        for (const [kind, file] of [['tower', `vez-${set.id}`], ['mine', `dul-${set.id}`], ['ruins', `zricenina-${set.id}`]]) {
            assert.equal(C.BUILDING_ART[`${kind}-${set.id}`], file);
            assert.equal(head(file), 'WEBP', file);
            assert.equal(C.setIcon(kind, set.id), `${kind}-${set.id}`);
            assert.ok(C.ICON_SCALE[`${kind}-${set.id}`] >= C.ICON_SCALE[kind], `${file}: aspoň jako základní`);
        }
        for (const file of [0, 1, 2, 3].map(n => `hrad-${set.id}-${n}`).concat([`opevneni-${set.id}-1`, `opevneni-${set.id}-2`])) {
            assert.equal(head(file), 'WEBP', file);
            assert.equal(head(`${file}-barva`), 'WEBP', `${file}-barva`);
        }
    }
    assert.deepEqual([C.setIcon('tower', null), C.setIcon('mine', 'neznama'), C.territoryIcon({ home: false, level: 0, building: 'tower' }, 'ledovy'),
        C.territoryIcon({ home: false, level: 1, building: 'wall' }, 'pernikovy'), C.territoryIcon({ home: true, level: 0, building: null }, 'parostrojni')],
    ['tower', 'mine', 'tower-ledovy', 'palisade-pernikovy', 'castle-parostrojni']);
    // Základní stavby a ozdoby v APP_SHELL (sady až při použití)
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    for (const name of ['vez', 'dul', 'tabor', 'pomnik']) assert.match(sw, new RegExp(`'${name}'[^\\]]*\\]\\.flatMap\\(id => \\[\`icons/stavby/`));
    assert.match(sw, /'icons\/stavby\/zricenina\.webp'/);
    assert.doesNotMatch(sw, /vez-ledovy|dul-goticky/);

    // Pohled: stavby, body s dolem (2 místo 1), zříceniny jen z tohoto kola
    const state = buildingState();
    const view = C.viewOf(state, maps.evropa, 'A');
    assert.deepEqual(['Q214', 'Q40', 'Q183', 'Q213'].map(id => view.owners.get(id).building), ['tower', 'mine', 'wall', null]);
    assert.equal(view.minesOf('A'), 1);
    assert.equal(view.scoreOf('A'), view.territoriesOf('A').length + 1, 'důl = bod navíc');
    assert.deepEqual([...view.ruins], [['Q28', 'ledovy']], 'zřícenina Petrovy věže v jeho stylu, jen z tohoto kola');
    // Starší databáze (bez b): opevnění podle úrovně, žádná stavba
    const old = C.viewOf(sampleState(), maps.evropa, 'A');
    assert.equal(old.owners.get('Q183').building, 'wall');
    assert.equal(old.owners.get('Q214').building, null);

    // Mapa: věž, důl, zřícenina (bez barvy), Petrova hradba z Ledového paláce; tábor u obléhaného území v barvě útočníka
    const siege = { id: 's1', territory: 'Q214', status: 'open', started_by: 'B', join_until: '2026-11-12T10:01:00Z', mine: false, can_join: true, can_defend: true, participants: [{ id: 'B', flag_color: 'modra', emblem: 'orel' }] };
    const war = C.viewOf({ ...state, sieges: [siege] }, maps.evropa, 'A');
    const svg = C.mapSvg(maps.evropa, war);
    assert.match(svg, /data-mark="Q214"[^]*?data-icon="tower"[^]*?data-icon="camp"[^>]*>[^]*?filter="url\(#cqb-modra\)"/);
    assert.match(svg, /data-mark="Q40"[^]*?data-icon="mine"/);
    assert.match(svg, /data-mark="Q28"[^]*?<g class="cq-icon" data-icon="ruins-ledovy"[^>]*><image data-b="zricenina-ledovy" href="icons\/stavby\/zricenina-ledovy\.webp"[^>]*\/><\/g>/);
    assert.match(svg, /data-mark="Q183"[^]*?data-icon="wall-ledovy"/);
    assert.doesNotMatch(C.mapSvg(maps.evropa, view), /data-icon="camp"/, 'bez bitvy bez tábora');
    // Na stejné zemi: spodní okraj ikon stavby stejně daleko pod bodem značky
    const ground = (icon) => { const m = new RegExp(`data-icon="${icon}" transform="translate\\([-\\d.]+ ([-\\d.]+)\\) scale\\(([\\d.]+)\\)`).exec(svg); return Math.round((Number(m[1]) + 24 * Number(m[2])) * 10) / 10; };
    assert.equal(new Set(['tower', 'mine', 'ruins-ledovy', 'wall-ledovy', 'camp'].map(ground)).size, 1);

    // List území: Postavit se třemi stavbami (obrázek, název, účinek, 1 tah); věž a důl jsou jednoúrovňové; důl +1 bod
    const plain = { ...state, territories: state.territories.map(row => (row.t === 'Q41' ? { ...row, o: 'A' } : row)) };
    const sheetView = C.viewOf(plain, maps.evropa, 'A');
    assert.deepEqual(C.actionsFor(sheetView, 'Q41'), { attack: false, fortify: false, build: true, reason: '' });
    const sheet = C.sheetHtml(sheetView, 'Q41');
    assert.equal((sheet.match(/data-cq="build" data-build="(fortify|tower|mine)"/g) || []).length, 3);
    const text = sheet.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.match(text, /Postavit Palisáda Útok ji jen pobourá 1 tah Strážní věž Bráníš i zdaleka 1 tah Důl 2 body místo 1 1 tah/);
    assert.match(sheet, /icons\/stavby\/vez\.webp/);
    assert.equal(C.actionsFor(sheetView, 'Q214').reason, 'Na území stojí strážní věž. Na jedno území patří jen jedna stavba.');
    assert.match(C.sheetHtml(sheetView, 'Q40'), /data-cq-building="mine"[^>]*>[^]*?Důl: \+1 bod/);
    assert.deepEqual(C.actionsFor(sheetView, 'Q213'), { attack: false, fortify: true, reason: '' }, 'domov jen opevnit');
    assert.equal(C.actionsFor(C.viewOf({ ...plain, sieges: [{ ...siege, territory: 'Q41' }] }, maps.evropa, 'A'), 'Q41').reason, 'Na obléhaném území teď stavět nejde.');
    const q41 = maps.evropa.t.find(t => t.id === 'Q41');
    assert.equal(C.moveTitle('tower', q41), `Strážní věž · ${q41.n}`);
    // Bránit: okno bitvy i štítek
    const now = Date.parse('2026-11-12T10:00:10Z');
    const defend = C.sheetHtml(war, 'Q214', { now });
    assert.match(defend, /data-cq="siege-join" data-defend="1"[^>]*>[^]*Bránit/);
    assert.match(defend.replace(/<[^>]+>/g, ' '), /bránit: /);
    assert.match(C.siegeChipsHtml(war, { now }), /Bránit: Slovensko/);
    // Výsledek bitvy: odražený útok
    const repel = { ...siege, status: 'resolved', outcome: 'repel', winner: 'A', participants: [{ id: 'A', me: true, winner: true, defender: true, answer_ms: 3000, result: 'repel' }, { id: 'B', result: 'outrun', answered: true, answer_ms: 5000 }] };
    assert.match(C.battleResultHtml(war, repel), /Útok je odražen, území i věž zůstávají tvoje\./);
    // Kronika: stavby, padlá věž, získaný důl, odražený útok
    const feed = C.feedItems([{ id: 1, u: 'A', k: 'fortify', t: 'Q214', r: 'fortify', b: 'tower', l: 0 }, { id: 2, u: 'A', k: 'fortify', t: 'Q40', r: 'fortify', b: 'mine', l: 0 },
        { id: 3, u: 'B', k: 'attack', t: 'Q214', r: 'capture', b: 'tower', v: 'A' }, { id: 4, u: 'B', k: 'attack', t: 'Q40', r: 'capture', b: 'mine', v: 'A' },
        { id: 5, u: 'A', k: 'defend', t: 'Q214', r: 'repel', b: 'tower' }], war).map(item => item.text);
    assert.deepEqual(feed.filter(x => !/^Dobyt/.test(x)), ['Útok odražen', 'Důl získán', 'Strážní věž padla', 'Důl postaven', 'Strážní věž postavena']);
    // Konec hry: pomník na domovském území vítěze (jen když domov drží); body s dolem v pravidlech
    const lost = C.viewOf({ ...state, status: 'finished', territories: state.territories.map(row => (row.t === 'Q213' ? { ...row, o: 'B', h: false } : row)), players: state.players.map((p, i) => ({ ...p, place: i + 1 })) }, maps.evropa, 'A');
    assert.equal(lost.monument, null, 'Jana o domov přišla – bez pomníku');
    const home = C.viewOf({ ...state, status: 'finished', players: state.players.map((p, i) => ({ ...p, place: 2 - i })) }, maps.evropa, 'A');
    assert.equal(home.monument.t, 'Q36');
    assert.match(C.mapSvg(maps.evropa, home), /data-mark="Q36"[^]*?data-icon="monument"[^>]*>[^]*?filter="url\(#cqb-modra\)"/);
    assert.equal(home.ruins.size, 0, 'po konci hry bez zřícenin');
    assert.match(C.thumbSvg(maps.evropa, { Q36: 1 }, { 1: 'modra' }, 'h-12 w-14', {}, 'Q36'), /class="cq-thumb-monument" data-icon="monument"/);
    assert.doesNotMatch(C.thumbSvg(maps.evropa, { Q36: 1 }, { 1: 'modra' }), /monument/);
    assert.match(C.resultHtml(home).replace(/<[^>]+>/g, ''), /1 za každé území \(s dolem 2\)/);
});

test('nápověda Stavby (blok 41): záložka mezi Útokem a Body, pravidla věže a dolu, souvislé věty bez odrážek, pět záložek', () => {
    assert.deepEqual(C.HELP_TABS.map(([id]) => id), ['zaklady', 'utok', 'stavby', 'konec', 'pomucky']);
    const text = C.helpHtml('stavby').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const part of ['palisádu, strážní věž, nebo důl', 'za jeden tah postavit', 'klepni na „Bránit“', 'V rychlé hře na to máš 15 sekund, jinak 30', 'útok odrazíš', 'věž zmizí',
        '2 body místo 1', 'důl mu zůstane']) assert.ok(text.includes(part), part);
    assert.match(C.helpHtml('stavby'), /grid-cols-5/);
    assert.match(C.helpHtml('stavby'), /data-cq-help-tab="konec" class="[^"]*">Dál: Body/);
    assert.match(C.helpHtml('konec').replace(/<[^>]+>/g, ''), /Za každé území, které na konci hry držíš, dostaneš 1 bod\. Území s dolem má 2 body\./);
    // Bez hesel s dvojtečkou a bez odměn
    const all = C.HELP_TABS.map(([id]) => C.helpHtml(id)).join('');
    assert.doesNotMatch(all, /<b[^>]*>[^<]*:<\/b>|Jak získat|XP|odznak/);
    assert.doesNotMatch(C.HELP_TABS.map(([id]) => C.helpHtml(id)).join(''), /\b(získal|získala|ubránil|ubránila|postavil|postavila|zaútočil|zaútočila)\b/);
    assert.doesNotMatch(C.DEFEND_TEXT + C.BUILD_OPTIONS.map(o => o.effect).join(' '), /\b(získal|získala|ubránil|ubránila)\b/);
});

test('Praha ve Středočeském kraji: klepací plocha kraje je evenodd, takže jde klepnout na Prahu, i když kraj dobyl hráč (druhý prstenec téhož směru)', () => {
    const css = fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8');
    assert.match(css, /\.cq-hit, \.cq-wash[^{]*\{ fill-rule: evenodd; \}/);
    const svg = C.mapSvg(maps.cesko, C.viewOf({ status: 'running', players: [{ id: 'A', seat: 0, display_name: 'A', flag_color: 'cervena', emblem: 'lev', me: true }], territories: maps.cesko.t.map(t => ({ t: t.id, o: t.id === 'Q188399' ? 'A' : null, l: 0, h: false })), moves: [], sieges: [], budget: { left: 3, total: 5, period: 1 }, map: 'cesko' }, maps.cesko, 'A'));
    assert.match(svg, /<clipPath id="cq-in-Q188399"><path d="[^"]+" clip-rule="evenodd"\/><\/clipPath>/);
    assert.ok(svg.includes('class="cq-hit" data-t="Q1085"') && svg.includes('class="cq-hit" data-t="Q188399"'));
});

test('stavby s barvou majitele: jakmile aplikace předbarví obrázek (tiles), mapa nepoužije SVG filtr (na telefonu drahý při přiblížení)', () => {
    const key = C.buildingTileKey('vez', 'zelena');
    const ready = C.iconMarkup('tower', 'zelena', null, { [key]: 'blob:https://x/abc' });
    assert.match(ready, /^<image data-b="vez" href="blob:https:\/\/x\/abc" /);
    assert.doesNotMatch(ready, /filter=|cq-tint/);
    assert.match(C.iconMarkup('tower', 'zelena'), /class="cq-tint" data-bb="vez" data-bc="zelena"[^>]*filter="url\(#cqb-zelena\)"/);
    // Náhled s vlastním filtrem (okno Barva a znak) se předbarvením nemění
    assert.match(C.iconMarkup('tower', 'zelena', 'f1', { [key]: 'blob:x' }), /filter="url\(#f1\)"/);
    const [r, g, b] = C.buildingFactors('zelena');
    assert.ok(r > 0 && g > r && b > 0 && g <= 1.28);
});

test('Moje hry: běžící nahoře, dohrané od nejnovější; seznam po stránkách, které se vejdou bez posouvání', () => {
    const game = (id, status, end) => ({ id, status, map: 'cesko', ends_at: end, period: 'day', actions: 5, players: [], owners: {}, budget: { left: 0, total: 5 } });
    const finished = Array.from({ length: 8 }, (_, i) => game(`f${i}`, 'finished', `2026-11-0${i + 1}T10:00:00Z`));
    const html = C.mineHtml({ games: [game('r1', 'running', '2026-12-01T10:00:00Z'), ...finished], maps: {}, now: Date.parse('2026-11-20T10:00:00Z') });
    const ids = [...html.matchAll(/data-cq-game="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(ids, ['r1', 'f7', 'f6', 'f5', 'f4', 'f3', 'f2', 'f1', 'f0'], 'bez stránek všechno, běžící nahoře');
    assert.doesNotMatch(html, /data-cq-pager/);
    // Na stránku se vejdou čtyři díly: 9 her = 3 stránky, číslo stránky mimo rozsah se srovná
    const page = (number, extra = {}) => {
        const part = C.mineHtml({ games: [game('r1', 'running', '2026-12-01T10:00:00Z'), ...finished], maps: {}, now: Date.parse('2026-11-20T10:00:00Z'), per: 4, page: number, ...extra });
        return { html: part, ids: [...part.matchAll(/data-cq-game="([^"]+)"/g)].map(match => match[1]) };
    };
    assert.deepEqual([page(0).ids, page(1).ids, page(2).ids, page(9).ids], [['r1', 'f7', 'f6', 'f5'], ['f4', 'f3', 'f2', 'f1'], ['f0'], ['f0']]);
    assert.match(page(0).html, /data-cq-page="-1" disabled[\s\S]*1 z 3[\s\S]*data-cq-page="1"  class/);
    assert.match(page(2).html, /data-cq-page="1"  class[\s\S]*3 z 3[\s\S]*data-cq-page="3" disabled/);
    // Hra s tlačítkem Opustit hru má dva díly, na stránku se s ní vejde o jednu hru míň
    const out = page(0, { games: [{ ...game('r1', 'running', '2026-12-01T10:00:00Z'), can_quit: true }, ...finished] });
    assert.deepEqual(out.ids, ['r1', 'f7', 'f6']);
    assert.deepEqual(C.pagesOf([2, 1, 1, 2, 1], 3), [[0, 2], [2, 4], [4, 5]]);
    assert.deepEqual(C.pagesOf([], 3), []);
    assert.deepEqual([C.unitsFor(274), C.unitsFor(273), C.unitsFor(0)], [4, 3, 2]);
});

test('boti mají robotí postavičku: Mudrlátko a Super Mudrlant svou, ostatní robota podle id, barva podle vlajky; člověk nic', () => {
    const face = (player) => C.botFaceHtml(player);
    assert.match(face({ id: 'a', bot: 'easy', flag_color: 'modra' }), /rmudra\.webp[^]*rmudra-16\.webp/);
    assert.match(face({ id: 'a', bot: 'hard', flag_color: 'cervena' }), /rsuper\.webp[^]*rsuper-11\.webp/);
    assert.match(face({ id: 'abc', bot: 'medium', flag_color: 'zelena' }), /data-bot-face="r[a-z0-9]+"[^]*-14\.webp/);
    assert.equal(face({ id: 'abc', bot: 'medium', flag_color: 'zelena' }), face({ id: 'abc', bot: 'medium', flag_color: 'zelena' }), 'stejný bot má vždy stejného robota');
    assert.equal(face({ id: 'u1', display_name: 'Jana' }), '');
    const fs = require('node:fs');
    for (const robot of ['rmudra', 'rmudrl', 'rsuper', 'rtucn', 'rliska', 'rmedv', 'rkocka', 'rzelva', 'rchobo', 'rdrak', 'rkudla', 'rpauk', 'rklaun', 'rblaz']) assert.ok(fs.existsSync(`icons/avatars/${robot}.webp`), robot);
    const lobby = C.lobbyDetailHtml({ game: { id: 'g', players: [{ id: 'b1', display_name: 'Otazník', bot: 'medium', flag_color: 'fialova', emblem: 'lev', ready: true }], max_players: 4, status: 'lobby' } });
    assert.match(lobby, /data-bot-face/);
});

test('konec hry: při stejných bodech i čase rozhodne místo ze serveru (víc vyhraných bitev), ne pořadí u stolu', () => {
    const at = '2026-12-24T10:00:00Z';
    const players = [{ id: 'A', seat: 0, score: 5, score_at: at, place: 2 }, { id: 'B', seat: 1, score: 5, score_at: at, place: 1 }, { id: 'C', seat: 2, score: 2, score_at: at, place: 3 }];
    assert.deepEqual(C.rank(players).map(player => [player.id, player.place]), [['B', 1], ['A', 2], ['C', 3]]);
    // V běžící hře (bez míst) zůstává společné místo
    assert.deepEqual(C.rank(players.map(({ place, ...player }) => player)).map(player => player.place), [1, 1, 3]);
});

test('defeatedRobots: roboti botů, které hráč porazil (jednou každý, Robosovy ne)', () => {
    const bots = [{ id: 'b1', bot: 'medium', place: 3, score: 4 }, { id: 'b2', bot: 'medium', place: 4, score: 2 }, { id: 'b3', bot: 'easy', place: 2, score: 9 }, { id: 'h1', place: 1, score: 12 }, { id: 'b4', bot: 'medium', place: 1, score: 99 }];
    const robotId = (id) => C.robotOf({ id, bot: 'medium' }).id;
    assert.deepEqual(C.defeatedRobots(bots.slice(0, 4), 1).sort(), [robotId('b1'), robotId('b2')].filter((id, i, list) => list.indexOf(id) === i).sort());
    assert.deepEqual(C.defeatedRobots(bots.slice(0, 4), 3), [robotId('b2')]);
    assert.deepEqual(C.defeatedRobots(bots.slice(0, 4), 4), []);
    assert.deepEqual(C.defeatedRobots(bots, 0), []);
});
