// Hádej, kde jsem: výsledek (hadej-kde-vysledek-ui.js) – okno Mapa tipů a sdílení hádanky dne. Směr na mapě souhlasí se šipkou na štítku
// (všechna hledaná místa, i přes datovou hranici), všechny tipy i místo jsou ve výřezu a čísla se nepřekrývají, uložené hry starších dnů
// mapu mají, sdílený text neobsahuje jména a z řady vzdáleností místo dopočítat nejde. Popis: docs/sovicka/111-hadej-kde-revize.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Kde = require('../hadej-kde.js');
const KdeUi = require('../hadej-kde-ui.js');
const Mapa = require('../hadej-kde-mapa.js');
const H = require('../hadej.js');
const core = require('../quiz-core.js');
const V = require('../hadej-kde-vysledek-ui.js');

const read = (file) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'));
const data = Kde.prepare(read('data/hadej-kde.json'));
const v4 = Kde.dataOf({ mode: 'practice' }, data);
const world = read('data/mapa.json').regions.svet;
const targets = v4.items.filter(item => item.t);
const by = (name) => targets.find(item => item.n === name && item.t === 1) || targets.find(item => item.n === name);
const days = (from, count) => Array.from({ length: count }, (_, i) => new Date(Date.parse(`${from}T12:00:00Z`) + i * 864e5).toISOString().slice(0, 10));
const play = (round, items, won = true) => {
    const after = items.filter(item => item.q !== round.item.q).reduce((state, item) => Kde.guess(state, item.q, data), round);
    return won ? Kde.guess(after, after.item.q, data) : Kde.giveUp(after);
};
const practice = (item) => Kde.newRound({ item, mode: 'practice', level: 'hard', seed: 'test', data });

test('směr na mapě tipů souhlasí se šipkou u všech hledaných míst, přes datovou hranici i u pólů', () => {
    const tips = ['Praha', 'New York', 'Tokio', 'Sydney', 'Kapské Město', 'Rio de Janeiro', 'Suva', 'Honolulu', 'Reykjavík'].map(by).filter(Boolean);
    assert.ok(tips.length >= 7, 'tipy v datech');
    let checked = 0;
    targets.forEach((secret, index) => {
        const tip = tips[index % tips.length];
        if (tip.q === secret.q) return;
        const view = V.viewOf(secret, [{ no: 1, la: tip.la, lo: tip.lo }]);
        const [dot] = view.tips;
        const angle = (Math.atan2(view.target.x - dot.x, dot.y - view.target.y) * 180 / Math.PI + 360) % 360;
        const diff = Math.abs(((angle - Mapa.bearing(tip, secret)) % 360 + 540) % 360 - 180);
        assert.ok(diff < 0.6, `${tip.n} → ${secret.n}: na mapě ${angle.toFixed(1)}°, šipka ${Mapa.bearing(tip, secret).toFixed(1)}°`);
        checked++;
    });
    assert.ok(checked > 2800, `ověřeno ${checked} míst`);
});

test('tipy i místo jsou ve výřezu, čísla se nepřekrývají ani se špendlíkem', () => {
    const near = (secret) => targets.filter(item => item.q !== secret.q).map(item => ({ item, km: core.distanceKm(item, secret) })).sort((a, b) => a.km - b.km).map(entry => entry.item);
    const vila = by('Vila Tugendhat');
    const sets = [
        [vila, near(vila).slice(0, 12)], [vila, near(vila).slice(0, 25)],
        [by('Severní ostrov'), ['Praha', 'New York', 'Tokio', 'Sydney', 'Rio de Janeiro', 'Londýn', 'Vídeň', 'Berlín'].map(by)],
        ...targets.filter((_, index) => index % 60 === 0).map((secret, index) => [secret, targets.filter((_, n) => n % 211 === index)])
    ];
    for (const [secret, tips] of sets) {
        const view = V.layout(V.viewOf(secret, tips.map((tip, index) => ({ no: index + 1, la: tip.la, lo: tip.lo }))));
        const inside = (x, y, pad) => x >= pad && x <= V.SIZE.width - pad && y >= pad && y <= V.SIZE.height - pad;
        assert.ok(inside(view.target.x, view.target.y, 10), `${secret.n}: místo ve výřezu`);
        view.tips.forEach((tip, index) => {
            assert.ok(inside(tip.x, tip.y, 10) && inside(tip.bx, tip.by, V.BADGE), `${secret.n}: tip ${tip.no} ve výřezu`);
            assert.ok(Math.hypot(tip.bx - view.target.x, tip.by - view.target.y) > V.BADGE + 1, `${secret.n}: tip ${tip.no} nezakrývá místo`);
            view.tips.slice(0, index).forEach(other => assert.ok(Math.hypot(other.bx - tip.bx, other.by - tip.by) >= 2 * V.BADGE, `${secret.n}: čísla ${other.no} a ${tip.no} se nepřekrývají`));
        });
    }
});

test('výřez se přiblíží k tipům, blízké tipy jsou na podkladu s kruhy, daleké na celém světě', () => {
    const secret = by('Vila Tugendhat');
    const view = (names) => V.viewOf(secret, names.map((name, index) => ({ no: index + 1, la: by(name).la, lo: by(name).lo })));
    const [close, middle, far] = [view(['Městské divadlo Brno', 'Janáčkovo divadlo']), view(['Praha', 'Vídeň']), view(['Tokio', 'New York'])];
    assert.ok(close.scale > middle.scale * 5 && middle.scale > far.scale * 5);
    assert.deepEqual([close.plan, middle.plan, far.plan], [true, false, false]);
    assert.match(V.mapSvg(close, world, secret), /data-kde-plan/);
    // Popisek kruhu souhlasí se vzdáleností tipu
    const [, r, label, unit] = V.mapSvg(close, world, secret).match(/data-kde-kruh="1"[^>]* r="([\d.]+)"[\s\S]*?>(\d+)\u00a0(m|km)<\/text>/);
    const [dot] = close.tips;
    const km = Math.hypot(dot.x - close.target.x, dot.y - close.target.y) / Number(r) * Number(label) / (unit === 'm' ? 1000 : 1);
    assert.ok(Math.abs(km / core.distanceKm(by('Městské divadlo Brno'), secret) - 1) < 0.03, `${km} km`);
    assert.match(V.mapSvg(middle, world, secret), /id="kde-mapa-svet"/);
    // Přes datovou hranici mapa pokračuje druhým okrajem
    const pacific = V.viewOf(by('Severní ostrov'), [{ no: 1, la: by('New York').la, lo: by('New York').lo }, { no: 2, la: by('Praha').la, lo: by('Praha').lo }]);
    assert.ok(pacific.copies.length > 1);
    assert.match(V.mapSvg(pacific, world, by('Severní ostrov')), /<use href="#kde-mapa-svet"/);
});

test('okno Mapa tipů: čísla, jména, popis pro čtečku, výhra i prohra, volná hra, archiv i uložené hry starších dnů', () => {
    const tips = ['Praha', 'Londýn', 'Tokio'].map(by);
    const rounds = [
        play(practice(by('Vila Tugendhat')), tips), play(practice(by('Vila Tugendhat')), tips, false),
        play(Kde.dailyRound(data, '2026-12-27'), tips), { ...play(Kde.dailyRound(data, '2026-12-27'), tips), archive: true }, play(Kde.dailyRound(data, '2026-12-21'), tips),
        // Hra uložená dřív: znovu složená ze záznamu dne
        (() => { const day = '2026-12-22'; const state = Kde.finish(null, play(Kde.dailyRound(data, day), tips), day).state; return Kde.doneRound(Kde.dailyDone(state, day), data, day); })()
    ];
    for (const round of rounds) {
        const list = Kde.guesses(round, data);
        const html = V.mapHtml(round, list, data, world);
        assert.equal((html.match(/data-kde-tip="/g) || []).length, 3);
        assert.match(html, /data-kde-target/);
        assert.match(html, /role="img" aria-label="Mapa světa: hledané místo [^"]+ a 3 očíslované tipy\."/);
        ['Praha', 'Londýn', 'Tokio', round.item.n].forEach(name => assert.ok(html.includes(name)));
        assert.doesNotMatch(html, /style="/);
        assert.match(KdeUi.doneHtml(round, list, { data: Kde.dataOf(round, data), core, style: {}, uiArt: () => '', card: '', cardTitle: '' }), /data-action="hadej-kde-mapa"/);
        // U dnů do 25. 12. 2026 šipka z nejkratší cesty po kouli s mapou nesouhlasí, v okně proto není
        assert.equal(/[↑↗→↘↓↙←↖]/.test(html), Kde.rulesV4(round), round.day);
    }
    // Bez špatného tipu není co kreslit
    const first = play(practice(by('Vila Tugendhat')), []);
    assert.equal(V.mapButton(first, Kde.guesses(first, data), data), '');
    // Napsaná oblast polohu nemá: v seznamu ano, na mapě ne
    const typed = Kde.giveUp(Kde.replay(practice(by('Vila Tugendhat')), [['g', by('Praha').q], ['t', 'Toskánsko']], data));
    const list = Kde.guesses(typed, data);
    assert.equal(V.tipsOf(typed, list, data).length, 2);
    assert.match(V.mapHtml(typed, list, data, world), /Toskánsko[\s\S]*na mapě není/);
    assert.equal((V.mapHtml(typed, list, data, world).match(/data-kde-tip="/g) || []).length, 1);
    assert.match(V.mapHtml(typed, list, data, null), /Kreslím mapu/);
    assert.match(V.mapHtml(typed, list, data, false), /Mapa se nenačetla/);
});

test('sdílení: název hry, datum, počet tipů a řada pásem se šipkami, bez jmen, jen u hádanky dne', () => {
    const day = '2027-01-03';
    const round = play(Kde.dailyRound(data, day), ['Praha', 'Londýn', 'Madrid', 'Tokio'].map(by));
    const list = Kde.guesses(round, data);
    const text = V.shareText({ round, list, url: 'https://example.test/' });
    assert.equal(text, 'Mudrlant · Hádej, kde jsem 3.\u00a01.\u00a02027 · 5\u00a0tipů · do\u00a02\u00a0000\u00a0km\u00a0←, do\u00a02\u00a0000\u00a0km\u00a0←, do\u00a02\u00a0000\u00a0km\u00a0↑, přes\u00a05\u00a0000\u00a0km\u00a0←, ✅ · https://example.test/');
    [round.item.n, 'Praha', 'Londýn', 'Madrid', 'Tokio'].forEach(name => assert.ok(!text.includes(name), name));
    assert.ok(!text.includes('…'));
    const lost = play(Kde.dailyRound(data, day), ['Praha'].map(by), false);
    assert.match(V.shareText({ round: lost, list: Kde.guesses(lost, data) }), /tentokrát nenalezeno · .*, ❌$/);
    const long = play(Kde.dailyRound(data, day), targets.filter(item => item.t === 1 && item.k === 'mesto').slice(0, 12));
    assert.match(V.shareText({ round: long, list: Kde.guesses(long, data) }), /, a\u00a04\u00a0další, ✅$/);
    assert.equal(V.canShare(round), true);
    assert.equal(V.canShare({ ...round, archive: true }), false);
    assert.equal(V.canShare(play(practice(by('Praha')), [])), false);
    assert.match(V.shareButton(round), /data-action="hadej-kde-share"/);
    assert.equal(V.shareButton(play(practice(by('Praha')), [])), '');
});

test('sdílení: tlačítko pošle text přes ShareCard se zkopírováním do schránky', () => {
    const round = play(Kde.dailyRound(data, '2027-01-03'), ['Praha'].map(by));
    const sent = [];
    const controller = V.createController({ shareCard: { shareText: (input, options) => sent.push([input, options]) }, showToast: () => {}, appName: 'Mudrlant', appUrl: () => 'https://example.test/' }, () => ({ round, list: Kde.guesses(round, data), data }));
    controller.actions['hadej-kde-share']();
    assert.equal(sent.length, 1);
    assert.match(sent[0][0].text, /^Mudrlant · Hádej, kde jsem 3/);
    assert.equal(sent[0][1].copied, 'Výsledek je zkopírovaný ve schránce');
});

test('ze sdíleného řádku nejde místo dopočítat: 60 dní, sedí na něj vždy desítky známých míst', () => {
    // Kdo zná hru, ale ne tipy: místo sedí, když ke každému kroku řady existuje slavné místo nebo stát v tom pásmu a směru
    const pool = targets.filter(item => item.t <= 2);
    const famous = v4.items.filter(item => item.t === 1 || item.k === 'stat');
    const step = (km, side) => `${V.shareKm(km)}${side || ''}`;
    const seen = pool.map(place => {
        const set = new Set();
        for (const tip of famous) {
            if (tip.q === place.q) continue;
            const km = core.distanceKm(tip, place);
            set.add(step(km));
            set.add(step(km, H.sideOf(Mapa.bearing(tip, place)).id));
        }
        return set;
    });
    const counts = days('2026-12-26', 60).map((day, index) => {
        const tips = famous.filter(item => item.t === 1).filter((_, n) => n % 37 === index % 37).slice(0, 12);
        const round = play(Kde.dailyRound(data, day), [by('Praha'), ...tips]);
        const row = Kde.guesses(round, data).filter(tip => !tip.right).slice(0, V.SHARE_TIPS).filter(tip => !tip.inside).map(tip => step(tip.km, tip.side && tip.side.id));
        assert.ok(row.length > 3);
        return pool.filter((_, n) => row.every(entry => seen[n].has(entry))).length;
    }).sort((a, b) => a - b);
    assert.ok(counts[0] >= 30, `nejmíň míst, která sedí: ${counts[0]}`);
    assert.ok(counts[30] >= 200, `medián míst, která sedí: ${counts[30]}`);
});
