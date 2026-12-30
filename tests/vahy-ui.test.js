// Váhy, obrazovky (vahy-ui.js): vzhledy závaží podle semínka, police, geometrie scény (váha a Mudrlant se vejdou), pohyb vahadla
// (tlumený kmit, zachvění, klid po SETTLE), věty Mudrlanta a HTML úvodu, hry a výsledku (bez inline stylů, štítky se jmény,
// po potvrzení čísla, hvězdičky u nejlepší kombinace). Obrázky závaží a třídy štítků v CSS existují pro každý vzhled.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Vahy = require('../vahy.js');
const Ui = require('../vahy-ui.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const cache = {};
const items = (topic) => cache[topic] || (cache[topic] = JSON.parse(read(`data/${topic}.json`)).items);
const countries = JSON.parse(read('data/countries.json')).countries;
const loadItems = async (topic) => ({ items: items(topic), ctx: { countries } });
const ui = {
    uiArt: (name, cls) => `<span class="${cls}" data-art="${name}"></span>`,
    style: { button: 'bg-brand-700', text: 'text-brand-700', on: 'border-brand-600' }, card: 'card', cardTitle: 'title',
    live: '', speech: '', hint: '', deal: true, xpHtml: '', day: '2026-12-21', topics: [{ id: 'zemepis', title: 'Zeměpis' }], streak: 0, rankHtml: ''
};

test('Vzhledy závaží: podle semínka stejné, v kole různé, cíl královský; obrázky a třídy štítků existují', () => {
    const css = read('src/input.css');
    for (const look of [...Ui.LOOKS, Ui.TARGET_LOOK]) {
        assert.ok(fs.existsSync(path.join(ROOT, `icons/vahy/zavazi-${look}.webp`)), `obrázek ${look}`);
        assert.match(css, new RegExp(`\\.vahy-w-${look} \\.vahy-plaque \\{ left: [\\d.]+%; top: [\\d.]+%; \\}`), `štítek ${look}`);
    }
    assert.ok(!Ui.LOOKS.includes(Ui.TARGET_LOOK));
    // Přední okraj misky (kreslí se přes spodek závaží) je v obrázcích, v precache i ve scéně
    assert.ok(fs.existsSync(path.join(ROOT, 'icons/vahy/miska-okraj.webp')), 'přední okraj misky');
    assert.match(read('sw.js'), /'miska-okraj'/);
    assert.match(css, /\.vahy-lip \{/);
    const a = Ui.looksFor('vahy|den|2026-12-21', 10);
    assert.deepEqual(a, Ui.looksFor('vahy|den|2026-12-21', 10));
    assert.equal(new Set(a).size, 10, 'deset různých vzhledů');
    assert.ok(a.every(look => Ui.LOOKS.includes(look)));
    assert.notDeepEqual(a, Ui.looksFor('vahy|den|2026-12-22', 10), 'jiný den jiné pořadí');
    assert.equal(Ui.looksFor('x', 12).length, 12, 'víc závaží než vzhledů se opakuje');
});

test('Police a štítky: dvě řady, menší písmo u dlouhých názvů', () => {
    assert.deepEqual(Ui.rowsOf(10).map(row => row.length), [5, 5]);
    assert.deepEqual(Ui.rowsOf(8).map(row => row.length), [4, 4]);
    assert.deepEqual(Ui.rowsOf(6).map(row => row.length), [3, 3]);
    assert.deepEqual(Ui.rowsOf(10).flat(), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.equal(Ui.plaqueSize('Peru'), '');
    assert.equal(Ui.plaqueSize('Nizozemsko a'), 'vahy-sm');
    assert.equal(Ui.plaqueSize('Bosna a Hercegovina'), 'vahy-xs');
});

test('Geometrie scény: váha stojí na pultu, misky i v plném náklonu ve scéně, Mudrlant vidět', () => {
    for (const [w, h] of [[336, 252], [366, 339], [336, 150], [600, 400], [220, 130]]) {
        const geo = Ui.sceneGeometry(w, h);
        const label = `${w}×${h}`;
        assert.ok(geo.H <= h && geo.H <= Ui.maxSceneHeight(w) + 0.5, `${label}: výška scény`);
        assert.ok(geo.zoom >= 1 && geo.zoom <= Ui.MAX_ZOOM + 1e-9, `${label}: přiblížení`);
        assert.ok(Math.abs(geo.stand.top + geo.stand.h - geo.foot) < 1e-6, `${label}: stojan na pultu`);
        assert.ok(geo.bg.left <= 0 && geo.bg.left + geo.bg.w >= geo.W - 1e-6, `${label}: pozadí přes celou šířku`);
        assert.ok(geo.face.x > geo.W * 0.6 && geo.face.x < geo.W, `${label}: Mudrlant ve scéně`);
        for (const angle of [-Vahy.MAX_ANGLE, 0, Vahy.MAX_ANGLE]) {
            for (const pan of Ui.panPlaces(geo, angle)) {
                assert.ok(pan.left >= -1 && pan.left + geo.pan.w <= geo.W + 1, `${label}: miska v šířce (${angle}°)`);
                assert.ok(pan.top + geo.pan.h <= geo.H + 2, `${label}: miska nad spodním okrajem (${angle}°)`);
            }
        }
        const [left, right] = Ui.panPlaces(geo, 10);
        assert.ok(right.y > left.y, `${label}: kladný úhel = pravá dolů`);
        const [l0, r0] = Ui.panPlaces(geo, 0);
        assert.ok(Math.abs(l0.y - r0.y) < 1e-9 && Math.abs((geo.pivot.x - l0.x) - (r0.x - geo.pivot.x)) < 1e-9, `${label}: souměrně`);
    }
});

test('Pohyb vahadla: tlumený kmit do náklonu, zachvění kolem nuly, za SETTLE klid; miska se zhoupne nejvýš o SWING_MAX', () => {
    const motion = { from: 0, to: 12 };
    assert.equal(Ui.angleAt(motion, 0), 0);
    assert.equal(Ui.angleAt(motion, Ui.SETTLE), 12);
    assert.equal(Ui.angleAt(motion, Ui.SETTLE + 3), 12);
    let max = 0;
    let crossings = 0;
    let prev = 0;
    for (let t = 0.01; t < Ui.SETTLE; t += 0.01) {
        const angle = Ui.angleAt(motion, t);
        max = Math.max(max, angle);
        if ((prev - 12) * (angle - 12) < 0) crossings++;
        prev = angle;
    }
    assert.ok(max > 12 && max < 12 * 1.5, `překmit ${max}`);
    assert.ok(crossings >= 2, 'kmitá kolem cíle');
    assert.ok(Math.abs(Ui.angleAt(motion, Ui.SETTLE - 0.01) - 12) < 0.3, 'na konci skoro v klidu');
    const tremble = { from: -8, to: 0, tremble: true };
    const values = Array.from({ length: 100 }, (_, i) => Ui.angleAt(tremble, 0.4 + i * 0.01));
    assert.ok(values.every(value => Math.abs(value) < 3), 'zachvění jen malé');
    assert.ok(Math.max(...values) > 0.2 && Math.min(...values) < -0.2, 'chvěje se na obě strany');
    assert.equal(Ui.swingOf(10000), -Ui.SWING_MAX);
    assert.equal(Ui.swingOf(-10000), Ui.SWING_MAX);
    assert.equal(Ui.swingOf(0), -0);
});

test('Mudrlant říká, která miska je těžší', () => {
    assert.equal(Ui.tiltSpeech(null), '');
    assert.equal(Ui.tiltSpeech({ angle: -18, tremble: false }, true), 'Prázdná miska nic neváží.');
    assert.equal(Ui.tiltSpeech({ angle: 0, tremble: true }), 'Skoro stejně!');
    assert.equal(Ui.tiltSpeech({ angle: 15, tremble: false }), 'Pravá miska je mnohem těžší.');
    assert.equal(Ui.tiltSpeech({ angle: -8, tremble: false }), 'Levá miska je těžší.');
    assert.equal(Ui.tiltSpeech({ angle: 3, tremble: false }), 'Pravá miska je o kousek těžší.');
    for (const text of [...Object.values(Ui.GRADE_SPEECH), Ui.START_SPEECH]) assert.ok(!/…|\.\.\.$/.test(text), text);
    assert.deepEqual(Object.keys(Ui.GRADE_SPEECH).sort(), Vahy.GRADES.map(grade => grade.id).sort());
});

test('Okno Jak se hraje: tři krátká jednoznačná pravidla s ikonami, bez inline stylů', () => {
    const html = Ui.rulesHtml(ui);
    assert.ok(!/\sstyle="/.test(html));
    assert.equal(Ui.RULES.length, 3);
    const icons = fs.readFileSync(path.join(__dirname, '..', 'icons.js'), 'utf8');
    for (const [icon, text] of Ui.RULES) {
        assert.ok(icons.includes(`"${icon}":`), `ikona ${icon}`);
        assert.ok(html.includes(text), text);
        assert.ok(text.length <= 115 && !/;|…|\.\.\./.test(text), text);
    }
    assert.match(Ui.RULES[1][1], new RegExp(`${Vahy.WEIGHINGS} vážení`));
    assert.match(html, /data-close[^>]*>[\s\S]*Rozumím/);
});

test('HTML: hra, výsledek a úvod bez inline stylů, se štítky a čísly až po potvrzení', async () => {
    const round = await Vahy.dailyRound('2026-12-21', loadItems);
    assert.ok(round);
    const looks = Ui.looksFor(round.seed, round.cards.length);
    const play = Ui.playHtml(round, looks, ui);
    assert.ok(!/\sstyle="/.test(play), 'hra bez inline stylů');
    assert.equal((play.match(/data-vahy-weight="/g) || []).length, round.cards.length);
    assert.equal((play.match(/class="vahy-plaque/g) || []).length, round.cards.length + 1, 'štítky závaží a cíle');
    assert.ok(play.includes('vahy-w-kralovske'), 'cíl je královské závaží');
    for (const card of round.cards) assert.ok(!play.includes(card.label), `číslo ${card.label} skryté`);
    assert.ok(!play.includes(round.target.label), 'číslo cíle skryté');
    assert.ok(play.includes('vahy-deal'), 'závaží dopadnou na police');
    assert.ok(play.includes('data-action="vahy-weigh"') && play.includes('data-action="vahy-confirm"'));

    let on = Vahy.addCard(Vahy.addCard(round, round.best.picks[0]), round.best.picks[1]);
    const withPan = Ui.playHtml(on, looks, { ...ui, deal: false });
    assert.equal((withPan.match(/data-vahy-pw="/g) || []).length, 2, 'dvě závaží na misce');
    assert.equal((withPan.match(/class="vahy-lip"/g) || []).length, 2, 'obě misky mají přední okraj přes náklad');
    assert.ok(withPan.indexOf('data-vahy-load="1"') < withPan.lastIndexOf('class="vahy-lip"'), 'okraj až po nákladu (kreslí se přes něj)');
    assert.equal((withPan.match(/vahy-away/g) || []).length, 2, 'na polici zůstane stín');
    on = Vahy.weigh(on).round;
    const weighed = Ui.playHtml(on, looks, ui);
    assert.ok(weighed.includes('data-action="vahy-recall" data-index="0"'), 'zvážení jde vrátit');

    const done = Vahy.confirm(on, 61000);
    const doneHtml = Ui.doneHtml(done, looks, { ...ui, speech: Ui.GRADE_SPEECH[done.result.grade], xpHtml: '<p>+20 XP</p>' });
    assert.ok(!/\sstyle="/.test(doneHtml), 'výsledek bez inline stylů');
    for (const card of done.cards) assert.ok(doneHtml.includes(card.label), `číslo ${card.label}`);
    assert.ok(doneHtml.includes(done.target.label) && doneHtml.includes(done.result.label));
    assert.equal((doneHtml.match(/class="vahy-star"/g) || []).length, done.best.picks.length, 'hvězdičky u nejlepší kombinace');
    assert.equal((doneHtml.match(/vahy-mine/g) || []).length, done.result.picks.length, 'moje závaží');
    assert.ok(doneHtml.includes(done.result.gradeTitle) && doneHtml.includes('data-verdict'));

    const intro = Ui.introHtml(Vahy.parse(null), ui);
    assert.ok(!/\sstyle="/.test(intro), 'úvod bez inline stylů');
    assert.ok(intro.includes('data-action="vahy-daily"') && intro.includes('id="vahy-topic"'));
    for (const html of [play, doneHtml, intro]) assert.ok(!/…|\.\.\.</.test(html), 'žádné trojtečky');
});

test('živý stánek: Mudrlant se raduje jen z dobrého výsledku, u špatného se drbe na hlavě, a místo má celý v záběru', () => {
    const Stanek = require('../vahy-stanek-ui.js');
    assert.equal(Stanek.afterResult('trefa'), 'radost');
    assert.equal(Stanek.afterResult('priste'), 'drbe');
    assert.notEqual(Stanek.afterResult('odhad'), 'radost');
    for (const grade of Vahy.GRADES) assert.ok(Stanek.POSES.includes(Stanek.afterResult(grade.id)), grade.id);
    assert.equal(Stanek.afterWeighing({ tremble: true, angle: 0 }), 'radost');
    assert.equal(Stanek.afterWeighing({ tremble: false, angle: -14 }), 'drbe');
    assert.equal(Stanek.placeLeft(100), 62.5);
    assert.equal(Stanek.placeLeft(70), 57);
    const html = Stanek.stallHtml('drbe');
    assert.match(html, /data-poza="drbe"/);
    assert.doesNotMatch(html, /style=/);
    for (const [, file] of html.matchAll(/src="([^"]+)"/g)) assert.ok(fs.existsSync(path.join(ROOT, file)), file);
    assert.ok(fs.existsSync(path.join(ROOT, 'icons/vahy/lem.webp')));
});

test('napětí před výsledkem vážení: vahadlo se rozkývá na obě strany, začne v náklonu a skončí vodorovně', () => {
    assert.equal(Ui.teaseAt(-12, 0), -12);
    assert.ok(Math.abs(Ui.teaseAt(-12, Ui.TEASE)) < 1e-9);
    const path01 = Array.from({ length: 40 }, (_, i) => Ui.teaseAt(0, (Ui.TEASE * i) / 40));
    assert.ok(Math.max(...path01) > 3 && Math.min(...path01) < -3);
});
