// Hnízdo: nepořádek podle tvora a místa (nest-neporadek-ui.js, docs/sovicka/90-neporadek.md). Hlídá úplnost tabulek: nový druh nebo
// nový domov bez řádku má jen obecnou zálohu, test proto přesně řekne, co a kam doplnit.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const Nest = require('../nest.js');
const Domovy = require('../nest-domovy.js');
const DomovyUi = require('../nest-domovy-ui.js');
const Neporadek = require('../nest-neporadek-ui.js');
const { BACK_COUNT, BACK_ROWS, FRONT_ROW, GROUPS, MESS_PLACE, MESS_SP, messCard, messDone, messGroup, messPlace } = Neporadek;
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
const webp = (name) => path.join(ROOT, 'icons', 'hnizdo', `${name}.webp`);
const png = (name) => path.join(ROOT, 'branding', 'hnizdo', `${name}.png`);
const SPECIES = Object.keys(Nest.SPECIES);

test('každý druh má skupinu nepořádku a žádný není dvakrát', () => {
    const missing = SPECIES.filter(sp => !MESS_SP[sp]);
    assert.deepEqual(missing, [], missing.map(sp => `Druh „${sp}“ nemá nepořádek: přidej ho do některé skupiny v GROUPS v nest-neporadek-ui.js (záloha by teď dala „${messGroup(sp, Nest.SPECIES[sp])}“).`).join('\n'));
    const listed = Object.values(GROUPS).flat();
    assert.deepEqual(listed.filter((sp, i) => listed.indexOf(sp) !== i), [], 'druh ve dvou skupinách');
    assert.deepEqual(listed.filter(sp => !Nest.SPECIES[sp]), [], 'druh v GROUPS, který v nest.js SPECIES není');
    for (const sp of SPECIES) assert.equal(messGroup(sp, Nest.SPECIES[sp]), MESS_SP[sp], sp);
});

test('každé místo má čáru pelíšku, kartu, nástroj a hlášku', () => {
    // Tajemná hnízda (oddíl 72) mají jeden společný řádek s nepořádkem dubu: sedí v nich jen mládě, které čeká na svůj domov
    const places = Nest.HOMES.filter(place => !Nest.isTajne(place));
    const tajne = messPlace('tajne1');
    assert.deepEqual([tajne.art, tajne.tool, messPlace('tajne31') === tajne], ['nest', MESS_PLACE.nest.tool, true]);
    assert.ok(tajne.y >= 1150 && tajne.y <= 1280 && tajne.done.length <= 62, `${tajne.y}: ${tajne.done}`);
    const missing = places.filter(place => !MESS_PLACE[place]);
    assert.deepEqual(missing, [], missing.map(place => `Domov „${place}“ nemá nepořádek: přidej řádek do MESS_PLACE v nest-neporadek-ui.js a obrázek branding/hnizdo/neporadek-misto-${place}.png (python3 scripts/hnizdo-art.py neporadek-misto-${place}).`).join('\n'));
    assert.deepEqual(Object.keys(MESS_PLACE).filter(place => !Nest.HOMES.includes(place)), [], 'místo v MESS_PLACE, které v nest.js HOMES není');
    const names = {};
    for (const place of places) {
        const p = messPlace(place);
        assert.equal(p, MESS_PLACE[place], place);
        // Název se musí vejít na úzkou kartu Navíc (dva řádky), hláška do jednoho oznámení
        assert.ok(p.name.length <= 14, `${place}: název karty „${p.name}“ je delší než 14 znaků`);
        assert.ok(p.done.length <= 62 && p.done.endsWith('.'), `${place}: hláška „${p.done}“`);
        for (const text of [p.name, p.done]) assert.doesNotMatch(text, /…|\.\.\.|;/, `${place}: ${text}`);
        assert.deepEqual(messCard(place), { name: p.name, art: p.tool });
        assert.equal(messDone(place), p.done);
        assert.match(p.tool, /^predmet-/);
        assert.ok(fs.existsSync(webp(p.tool)) && fs.existsSync(png(p.tool)), `${place}: nástroj ${p.tool}`);
        (names[p.done] = names[p.done] || []).push(place);
    }
    // Stejnou hlášku smí mít jen dub a lípa (stejné hnízdo s mechem)
    assert.deepEqual(Object.values(names).filter(list => list.length > 1), [['nest', 'lipa']]);
});

test('každé místo a každá skupina má zdroj i WebP, žádný pás nezbývá', () => {
    // Místo s art si pás půjčuje od jiného (hnízdo ve větvích od dubu)
    assert.deepEqual(Object.keys(MESS_PLACE).filter(place => MESS_PLACE[place].art).map(place => [place, MESS_PLACE[place].art]), [['koruna', 'nest']]);
    const wanted = [...Object.keys(MESS_PLACE).filter(place => !MESS_PLACE[place].art).map(place => `neporadek-misto-${place}`), ...Object.keys(GROUPS).map(group => `neporadek-tvor-${group}`)].sort();
    for (const name of wanted) {
        assert.ok(fs.existsSync(png(name)), `chybí zdroj branding/hnizdo/${name}.png`);
        assert.ok(fs.existsSync(webp(name)), `chybí icons/hnizdo/${name}.webp: spusť python3 scripts/hnizdo-art.py ${name}`);
    }
    const have = fs.readdirSync(path.join(ROOT, 'icons', 'hnizdo')).filter(f => f.startsWith('neporadek-')).map(f => f.replace(/\.webp$/, '')).sort();
    assert.deepEqual(have, wanted);
    // Starý společný obrázek (pírka a stébla všude stejně) je pryč
    assert.ok(!fs.existsSync(webp('hnizdo-neporadek')));
});

test('obrázky nepořádku se nestahují při instalaci, ukládají se až při použití', () => {
    const sw = read('sw.js');
    assert.doesNotMatch(sw, /neporadek-(misto|tvor)-|predmet-(lopatka|hrabicky|sitko)/);
    assert.match(sw, /nest-neporadek-ui\.js/, 'modul v seznamu je');
});

test('řada leží těsně pod čárou pelíšku, uvnitř scény a drží krok s usazením tvora', () => {
    const BG = { w: 1080, h: 1912 };
    for (const place of Nest.HOMES) {
        const p = messPlace(place);
        assert.ok(p.y >= 1000 && p.y <= 1280, `${place}: čára ${p.y}`);
        // Posun do strany stejný jako u tvora (nest-domovy-ui.js BED_X), jinak by řada ležela mimo pelíšek
        assert.equal(p.x || 0, DomovyUi.bedX(place), `${place}: posun x je v BED_X jiný, uprav MESS_PLACE`);
        for (const [what, dx, dy, w] of [...FRONT_ROW, ...BACK_ROWS, ...(p.more || [])]) {
            assert.ok(['misto', 'tvor'].includes(what), what);
            const mid = BG.w / 2 + (p.x || 0) + dx;
            assert.ok(mid - w / 2 >= 150 && mid + w / 2 <= BG.w - 150, `${place}: pás ${what} ${dx} uvnitř úzkého telefonu`);
            assert.ok(p.y + dy <= 1360, `${place}: pás ${what} ${dy} nad ovládáním`);
        }
    }
    assert.deepEqual(BACK_COUNT, [0, 0, 1, 2, 4]);
    assert.equal(BACK_ROWS.length, BACK_COUNT[4]);
    assert.equal(MESS_PLACE.krmitko.more.length, BACK_COUNT[4]);
});

test('vrstvy: pásy podle místa a tvora, víc pásů s vyšším stupněm, polohy bez inline stylů', () => {
    const at = (x, y, w, h) => `data-at="${[x, y, w, h].map(n => Math.round(n * 1e5) / 1e5).join(',')}"`;
    const ui = Neporadek.create({ Nest, ART: 'icons/hnizdo', at });
    const strips = (html) => [...html.matchAll(/<img src="icons\/hnizdo\/([a-z-]+)\.webp"/g)].map(m => m[1]);
    assert.deepEqual(strips(ui.front('dilna', 1, 'robot')), ['neporadek-misto-dilna', 'neporadek-tvor-robot']);
    assert.deepEqual(strips(ui.front('nest', 4, 'kos')), ['neporadek-misto-nest', 'neporadek-tvor-ptak'], 'kos v dubu: kousky dubu a slupky semínek');
    for (const [level, count] of [[1, 0], [2, 1], [3, 2], [4, 4]]) {
        assert.equal(strips(ui.back('louka', level, 'snek')).length, count, `za tvorem, stupeň ${level}`);
        // Krmítko má vyšší stupně na prkénku před hnízdem
        assert.equal(ui.back('krmitko', level, 'hyl'), '');
        assert.equal(strips(ui.front('krmitko', level, 'hyl')).length, 2 + count);
    }
    const front = ui.front('kra', 3, 'tucnak');
    assert.match(front, /data-nest-layer="neporadek"/);
    assert.match(front, /data-nest-mess="3"/);
    assert.match(front, /data-nest-dirty/);
    assert.doesNotMatch(ui.front('kra', 2, 'tucnak'), /data-nest-dirty|hn-mess-grime/);
    assert.match(ui.front('kra', 4, 'tucnak'), /hn-mess-grime/);
    for (const html of [front, ui.back('kra', 4, 'tucnak')]) {
        assert.doesNotMatch(html, /style=/);
        assert.match(html, /aria-hidden="true"/);
        assert.match(html, /pointer-events-none/);
    }
});

test('záloha pro nový druh i nový domov je rozumná', () => {
    // Bez řádku v tabulce: pták slupky semínek, plaz svlečená kůže, jinak soused ze stejného domova, sova prachové peří
    assert.equal(messGroup('novy-ptak', { bird: true, wings: true }), 'ptak');
    assert.equal(messGroup('novy-plaz', { reptile: true, wings: false }), 'plaz');
    assert.equal(messGroup('nova-pohadka', { kind: 'pohadka', wings: true }), 'bajny');
    assert.equal(messGroup('novy-brouk', { wings: true }), 'hmyz');
    assert.equal(messGroup('nova-sova', {}), 'sova');
    for (const sp of [undefined, 'neznamy']) assert.ok(GROUPS[messGroup(sp, undefined)], `${sp}`);
    for (const home of Domovy.DOMOV_IDS) for (const sp of Domovy.DOMOVY[home].sp) assert.ok(GROUPS[messGroup(sp, Nest.SPECIES[sp])], sp);
    const p = messPlace('novy-domov');
    assert.ok(MESS_PLACE[p.art], 'pás místa existuje');
    assert.ok(p.name && p.done && fs.existsSync(webp(p.tool)));
    assert.ok(p.y >= 1050 && p.y <= 1280);
});

test('úklid odnese kousky ze scény: efekt má nástroj místa, starý smeták z CSS je pryč', () => {
    const pece = read('nest-pece-ui.js');
    assert.match(pece, /neporadek\.take\(/);
    assert.match(pece, /neporadek\.play\(/);
    const css = read('src/input.css');
    for (const name of ['.hn-swept', '.hn-swept-tool', '@keyframes hnSweptOff', '@keyframes hnSweptTool']) assert.ok(css.includes(name), name);
    assert.doesNotMatch(css, /\.hn-sweep\b|\.hn-straw\b|@keyframes hnSweep\b/);
});
