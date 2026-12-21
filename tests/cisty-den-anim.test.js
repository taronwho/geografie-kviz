// Čistý den, oslava (cisty-den-anim.js): výběr druhu podle dne (Vánoce, Silvestr a Nový rok, Velikonoční neděle a pondělí, jinak
// běžné druhy podle data bez opakování a stejně na všech zařízeních), tvorové pro průvod, texty karty s odměnou a obrázky scén.
// Pohyb a vzhled se kontrolují snímky v prohlížeči (docs/obrazky/89-cisty-den.md), tady jen čisté funkce.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Anim = require('../cisty-den-anim.js');

const ROOT = path.join(__dirname, '..');
const pad = (n) => String(n).padStart(2, '0');
// Všechny dny od from do to včetně ('RRRR-MM-DD')
const days = (from, to) => {
    const out = [];
    for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += 86400000) {
        const d = new Date(t);
        out.push(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`);
    }
    return out;
};

test('Velikonoční neděle a pondělí podle kalendáře', () => {
    const known = {
        2008: '2008-03-23', 2019: '2019-04-21', 2024: '2024-03-31', 2025: '2025-04-20', 2026: '2026-04-05', 2027: '2027-03-28',
        2028: '2028-04-16', 2029: '2029-04-01', 2030: '2030-04-21', 2038: '2038-04-25', 2045: '2045-04-09',
    };
    for (const [year, sunday] of Object.entries(known)) assert.equal(Anim.easter(Number(year)), sunday, `rok ${year}`);
    assert.equal(Anim.easterMonday(2024), '2024-04-01');
    assert.equal(Anim.easterMonday(2027), '2027-03-29');
    assert.equal(Anim.easterMonday(2029), '2029-04-02');
    assert.equal(Anim.easterMonday(2038), '2038-04-26');
    for (const year of [2025, 2026, 2027, 2028, 2030]) {
        assert.equal(Anim.pick(Anim.easter(year), 'dopis'), 'vajicka');
        assert.equal(Anim.pick(Anim.easterMonday(year), 'vajicka'), 'vajicka', 'svátek se opakovat smí');
    }
    assert.notEqual(Anim.pick('2027-03-27', ''), 'vajicka', 'Bílá sobota ne');
    assert.notEqual(Anim.pick('2027-03-30', ''), 'vajicka', 'úterý po Velikonocích ne');
});

test('Vánoce 20. až 26. 12. sníh, Silvestr a Nový rok ohňostroj', () => {
    for (const year of [2026, 2027, 2031]) {
        for (let d = 20; d <= 26; d += 1) assert.equal(Anim.pick(`${year}-12-${d}`, 'snih'), 'snih', `${d}. 12. ${year}`);
        assert.equal(Anim.holidayKind(`${year}-12-19`), '');
        assert.equal(Anim.holidayKind(`${year}-12-27`), '');
        assert.equal(Anim.holidayKind(`${year}-12-30`), '');
        assert.equal(Anim.pick(`${year}-12-31`, 'ohnostroj-silvestr'), 'ohnostroj-silvestr');
        assert.equal(Anim.pick(`${year + 1}-01-01`, 'ohnostroj-silvestr'), 'ohnostroj-silvestr');
        assert.equal(Anim.holidayKind(`${year + 1}-01-02`), '');
    }
    // Na Silvestra i na Nový rok se přeje stejný rok
    assert.equal(Anim.newYearOf('2026-12-31'), 2027);
    assert.equal(Anim.newYearOf('2027-01-01'), 2027);
    assert.match(Anim.cardHtml('ohnostroj-silvestr', null, '2026-12-31'), /Šťastný nový rok 2027/);
    assert.match(Anim.cardHtml('ohnostroj-silvestr', null, '2027-01-01'), /Šťastný nový rok 2027/);
});

test('běžné dny: stálý druh podle data, nikdy dvakrát za sebou, všechny druhy se střídají', () => {
    const list = days('2027-01-02', '2027-12-19').filter(day => !Anim.holidayKind(day));
    const counts = Object.fromEntries(Anim.REGULAR.map(kind => [kind, 0]));
    let prev = '';
    for (const day of list) {
        const kind = Anim.pick(day, prev);
        assert.ok(Anim.REGULAR.includes(kind), `${day}: ${kind}`);
        assert.notEqual(kind, prev, `${day} opakuje ${prev}`);
        assert.equal(Anim.pick(day, prev), kind, 'stejný den a předchozí druh = stejný výsledek');
        counts[kind] += 1;
        prev = kind;
    }
    // Každý z pěti druhů asi pětina dní (žádný se neztratí ani nepřevládne)
    assert.equal(Anim.REGULAR.length, 5);
    for (const [kind, n] of Object.entries(counts)) assert.ok(n > list.length * 0.13 && n < list.length * 0.28, `${kind}: ${n} z ${list.length}`);
    // Bez předchozího druhu i s neznámým je výsledek běžný druh
    assert.ok(Anim.REGULAR.includes(Anim.pick('2027-05-05')));
    assert.ok(Anim.REGULAR.includes(Anim.pick('2027-05-05', 'neco')));
    // Po svátku (předchozí druh je svátkový) se vybírá ze všech pěti
    assert.ok(Anim.REGULAR.includes(Anim.pick('2027-12-27', 'snih')));
});

test('průvod jen s vylíhnutým tvorem', () => {
    const eggOnly = [{ species: 'kos', phase: 0, color: '', name: 'Vejce' }];
    const list = days('2027-02-01', '2027-11-30').filter(day => !Anim.holidayKind(day));
    for (const day of list) {
        assert.notEqual(Anim.pick(day, 'dopis', { creatures: [] }), 'pruvod', day);
        assert.notEqual(Anim.pick(day, 'dopis', { creatures: eggOnly }), 'pruvod', day);
    }
    assert.ok(list.some(day => Anim.pick(day, 'dopis', { creatures: [{ species: 'kos', phase: 3 }] }) === 'pruvod'));
    // Bez údaje o tvorech se průvod vybrat smí (rozhodne až play: bez tvorů hraje dopis)
    assert.ok(list.some(day => Anim.pick(day, 'dopis') === 'pruvod'));
    // usable: jen platný druh, fáze 1 až 5, nejvýš šest
    const many = Array.from({ length: 9 }, (_, i) => ({ species: 'kos', phase: 1 + (i % 5) }));
    assert.equal(Anim.usable(many).length, 6);
    assert.equal(Anim.usable([{ species: '../x', phase: 3 }, { species: 'kos', phase: 0 }, null, { phase: 2 }]).length, 0);
    assert.equal(Anim.usable('nic').length, 0);
});

test('obrázek tvora v průvodu: barva a náhradní původní barva', () => {
    assert.deepEqual(Anim.creatureArt({ species: 'kos', phase: 3, color: '' }), { src: 'icons/hnizdo/hnizdo-kos-3.webp', fallback: 'icons/hnizdo/hnizdo-kos-3.webp' });
    assert.deepEqual(Anim.creatureArt({ species: 'pav', phase: 5, color: 'zlata' }), { src: 'icons/hnizdo/barvy/hnizdo-pav-5-zlata.webp', fallback: 'icons/hnizdo/hnizdo-pav-5.webp' });
    assert.equal(Anim.creatureArt({ species: 'pav', phase: 5, color: 'puvodni' }).src, 'icons/hnizdo/hnizdo-pav-5.webp');
    assert.equal(Anim.creatureArt({ species: 'pav', phase: 1, color: 'zlata' }).src, 'icons/hnizdo/hnizdo-pav-1.webp', 'holátko barvu nemá');
    // S Hnízdem rozhoduje MudrlantNest.owlArt (stejná cesta jako v Hnízdě)
    const Nest = { owlArt: (look, phase) => `x/${look}/${phase}` };
    assert.equal(Anim.creatureArt({ species: 'pav', phase: 4, color: 'zlata' }, Nest).src, 'x/pav~zlata/4');
    assert.equal(Anim.creatureArt({ species: 'pav', phase: 9 }, Nest).src, 'x/pav/5');
    for (const file of ['icons/hnizdo/hnizdo-kos-3.webp', 'icons/hnizdo/barvy/hnizdo-pav-5-zlata.webp', 'icons/hnizdo/hnizdo-pav-5.webp']) {
        assert.ok(fs.existsSync(path.join(ROOT, file)), file);
    }
});

test('karta Čistý den: odměna peříčka, balíček, host', () => {
    assert.equal(Anim.rewardText({ kind: 'feathers', amount: 1 }), '+1 peříčko');
    assert.equal(Anim.rewardText({ kind: 'feathers', amount: 3 }), '+3 peříčka');
    assert.equal(Anim.rewardText({ kind: 'feathers', amount: 15 }), '+15 peříček');
    assert.equal(Anim.rewardText({ kind: 'pack', title: 'Balíček Lesní přátelé' }), 'Balíček Lesní přátelé');
    assert.equal(Anim.rewardText({ kind: 'pack' }), 'Balíček karet');
    assert.equal(Anim.rewardText(null), 'Odměny se ukládají po přihlášení.');
    assert.equal(Anim.rewardText({ kind: 'feathers', amount: 0 }), 'Odměny se ukládají po přihlášení.');
    const guest = Anim.cardHtml('dopis', null, '2027-05-05');
    assert.match(guest, /data-cdn-reward="guest"/);
    assert.match(guest, /Odměny se ukládají po přihlášení\./);
    assert.match(guest, /<h2 id="cdn-title" class="cdn-title">Čistý den<\/h2>/);
    assert.match(guest, /data-cdn-close[^>]*>Hurá<\/button>/);
    assert.match(guest, /Dopis od Mudrlanta/);
    assert.match(Anim.cardHtml('pruvod', { kind: 'feathers', amount: 15 }), /data-cdn-reward="feathers"[\s\S]*\+15 peříček/);
    // Název balíčku se escapuje
    const pack = Anim.cardHtml('duha', { kind: 'pack', title: '<b>Pozor</b>' });
    assert.match(pack, /&lt;b&gt;Pozor&lt;\/b&gt;/);
    assert.doesNotMatch(pack, /<b>Pozor/);
    for (const kind of Anim.KINDS) {
        const html = Anim.cardHtml(kind, { kind: 'feathers', amount: 2 }, '2027-05-05') + Anim.sceneHtml(kind, [{ species: 'kos', phase: 3 }], { kind: 'feathers', amount: 2 });
        assert.ok(Anim.KICKER[kind], kind);
        assert.doesNotMatch(html, /…|\.\.\./, `${kind}: bez tří teček`);
        assert.doesNotMatch(html, /style="/, `${kind}: žádné inline styly (CSP)`);
    }
});

test('obrázky scén existují a dlouhé oslavy trvají 3 až 5 s', () => {
    const creatures = [{ species: 'kos', phase: 3 }, { species: 'pav', phase: 5, color: 'zlata' }];
    for (const kind of Anim.KINDS) {
        const list = Anim.images(kind, creatures);
        for (const file of list) assert.ok(fs.existsSync(path.join(ROOT, file)), `${kind}: ${file}`);
        assert.ok(Anim.CARD_AT[kind] >= 3000 && Anim.CARD_AT[kind] <= 5000, `${kind}: ${Anim.CARD_AT[kind]} ms`);
    }
    assert.equal(Anim.images('pruvod', creatures).length, 2);
    assert.ok(Anim.images('dopis').includes('icons/cisty-den/mudrlant-leti.webp'));
    // Všechny obrázky icons/cisty-den jsou v precache service workeru
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    for (const file of fs.readdirSync(path.join(ROOT, 'icons/cisty-den'))) assert.match(sw, new RegExp(`'${file.replace('.webp', '')}'`), file);
    // play bez prohlížeče nic nedělá a vyřeší se
    return Anim.play({ kind: 'dopis' }).then(kind => assert.equal(kind, ''));
});
