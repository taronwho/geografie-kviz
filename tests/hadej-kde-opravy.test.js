// Hádej, kde jsem: opravené údaje, místa na hranici, stejně pojmenovaná místa, neznámé jméno a nápovědy, které nic nepřidávaly
// (hadej-kde-opravy.js, revize 24. 12. 2026). Platí v hádance dne od 26. 12. 2026 a ve volné hře hned, starší dny a archiv beze
// změny (tests/hadej-kde-revize.test.js). Popis: docs/sovicka/111-hadej-kde-revize.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const H = require('../hadej.js');
const Kde = require('../hadej-kde.js');
const KdeUi = require('../hadej-kde-ui.js');
const Opravy = require('../hadej-kde-opravy.js');
const Napovedy = require('../hadej-kde-napovedy.js');

const ROOT = path.join(__dirname, '..');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-kde.json'), 'utf8'));
const base = Kde.prepare(raw);
const data = Kde.dataOf({ mode: 'practice' }, base);
const pool = data.items.filter(item => item.t > 0);
const byName = (name, kind) => pool.find(item => item.n === name && (!kind || item.k === kind));
const free = (item, seed = 's') => Kde.newRound({ item, mode: 'practice', seed, data: base });
const daily = (item, day, seed = 's') => Kde.newRound({ item, mode: 'daily', day, seed, data: base });
const tip = (round, ...items) => items.reduce((r, item) => Kde.guess(r, item.q, base), round);
const last = (round) => Kde.guesses(round, base).at(-1);
const card = (round) => KdeUi.lastCardHtml(round, Kde.guesses(round, base));
const allHints = (item, seeds = ['', 'a']) => new Set(seeds.flatMap(seed => Kde.hintsFor(item, data, true, seed)));
const plain = (text) => text.replace(/\u00a0/g, ' ');

test('platnost: opravy platí ve volné hře hned a u hádanky dne od 26. 12. 2026', () => {
    assert.equal(Kde.RULES_V4_FROM || Opravy.RULES_V4_FROM, '2026-12-26');
    const secret = byName('Koloseum');
    for (const [round, from] of [[daily(secret, '2026-12-25'), base], [daily(secret, '2026-12-26'), data], [free(secret), data]]) assert.equal(Kde.dataOf(round, base), from);
    const kind = (round) => [...round.hints].find(text => /^Jsem \S+\.$/.test(text)) || '';
    assert.notEqual(kind(daily(secret, '2026-12-25')), 'Jsem amfiteátr.');
    assert.equal(kind(free(secret)), 'Jsem amfiteátr.');
    // Původní položky zůstaly v datech beze změny, opravy jsou vedle nich
    assert.ok(raw.items.every(item => item.ys === undefined && item.st === undefined && item.ob === undefined));
});

test('kontinent: Indonésie v Asii, Velikonoční ostrov v Oceánii, španělské državy u Maroka v Africe', () => {
    const CT = {
        AS: ['Sulawesi', 'Lombok', 'Borobudur', 'Prambanan', 'Flores', 'Komodo', 'Sumbawa', 'Merapi', 'Tambora', 'Hora Sinaj', 'Klášter svaté Kateřiny'],
        OC: ['Velikonoční ostrov'], AF: ['Melilla', 'Peñón de Vélez de la Gomera']
    };
    for (const [ct, names] of Object.entries(CT)) for (const name of names) assert.equal(byName(name).ct, ct, name);
    // Indonéské místo západně od Molucké linie není v Oceánii
    const indonesia = data.items.find(item => item.n === 'Indonésie').q;
    for (const item of pool.filter(it => it.k !== 'stat' && it.co === indonesia && it.lo < 126)) assert.equal(item.ct, 'AS', item.n);
});

test('rozloha: nikde 0 km², malé plochy v hektarech, opravené hodnoty', () => {
    for (const item of pool) for (const text of allHints(item, [''])) assert.doesNotMatch(plain(text), /asi 0 (km²|hektar)|asi 0,\d km²|NaN|undefined|null/, `${item.n}: ${text}`);
    const area = (name, kind) => plain([...allHints(byName(name, kind))].find(text => /rozloha/.test(text)) || '');
    assert.equal(area('Laka'), 'Moje rozloha je asi 2,5 hektaru.');
    assert.equal(area('Hašima'), 'Moje rozloha je asi 6 hektarů.');
    assert.equal(area('Seram'), 'Moje rozloha je asi 17 tisíc km².');
    assert.match(area('Bosna a Hercegovina', 'stat'), /51/);
    assert.equal(area('Skadarské jezero'), '', 'zdroje se rozcházejí, nápověda vypadla');
    // Pohlednice stejně
    const facts = (item) => Kde.postcardFacts(item, data).map(fact => plain(String(fact.value))).join(' | ');
    for (const item of pool.filter(it => ['jezero', 'ostrov', 'stat'].includes(it.k))) assert.doesNotMatch(facts(item), /(^| )0 (km²|ha)/, item.n);
    assert.match(facts(byName('Laka')), /2,5 ha/);
});

test('druh slavných staveb', () => {
    const TY = {
        Koloseum: 'amfiteátr', 'Šikmá věž v Pise': 'zvonice', 'Socha Svobody': 'socha', 'Buckinghamský palác': 'palác', 'Moskevský Kreml': 'pevnost', Alhambra: 'palác',
        'Westminsterské opatství': 'kostel', 'Katedrála svatého Václava v Olomouci': 'katedrála', Pantheon: 'chrám', Neuschwanstein: 'zámek', Rudolfinum: 'koncertní síň', Macocha: 'propast'
    };
    for (const [name, ty] of Object.entries(TY)) assert.ok(allHints(byName(name)).has(`Jsem ${ty}.`) || byName(name).ty === ty, `${name}: ${byName(name).ty}`);
    // Stavba, která se jmenuje pevnost, mešita nebo amfiteátr, má i takový druh; každý druh jde do věty „Jsem …“
    for (const [word, ty] of [['pevnost', 'pevnost'], ['mešita', 'mešita'], ['Amfiteátr', 'amfiteátr'], ['Letohrádek', 'letohrádek']]) {
        for (const item of pool.filter(it => it.k === 'stavba' && it.n.split(' ').includes(word))) assert.equal(item.ty, ty, item.n);
    }
    for (const item of pool.filter(it => it.k === 'stavba')) assert.match(item.ty, /^\p{L}[\p{L} ]+$/u, `${item.n}: ${item.ty}`);
});

test('rok: u novodobých staveb otevření, nejistý rok jen jako století, sporný vypadne', () => {
    const born = (name) => plain([...allHints(byName(name))].find(text => /vznik/.test(text)) || '');
    assert.equal(born('Burdž Chalífa'), 'Můj vznik spadá do roku 2010.');
    assert.equal(born('Hooverova přehrada'), 'Můj vznik spadá do roku 1936.');
    assert.equal(born('Eiffelova věž'), 'Můj vznik spadá do roku 1889.');
    assert.equal(born('Tři soutěsky'), '');
    assert.equal(born('Parthenón'), 'Můj vznik spadá do 5. století před naším letopočtem.');
    assert.equal(born('Zvíkov'), 'Můj vznik spadá do 13. století.');
    assert.match(plain(Kde.postcardFacts(byName('Zvíkov'), data).map(fact => fact.value).join(' ')), /13\. století/);
    // Rok a století se nikdy neukážou zároveň
    assert.ok(pool.every(item => !(Number.isFinite(item.y) && Number.isFinite(item.ys))));
    // Rok končící 00 nebo 01 zůstal jen tam, kde ho potvrdily aspoň dva zdroje (Wikidata a článek)
    const round = pool.filter(item => item.k === 'stavba' && Number.isFinite(item.y) && [0, 1].includes(Math.abs(item.y) % 100)).map(item => item.n);
    const before = base.items.filter(item => item.t > 0 && item.k === 'stavba' && Number.isFinite(item.y) && [0, 1].includes(Math.abs(item.y) % 100)).length;
    assert.ok(round.length < before / 2, `${before} → ${round.length}: ${round}`);
});

test('nejbližší město: stavba ve městě z dat v něm stojí, neukáže jiné město', () => {
    let inside = 0;
    for (const item of pool.filter(it => it.k === 'stavba' && it.cityQ)) {
        const city = data.byQ.get(item.cityQ);
        for (const text of allHints(item, [''])) {
            assert.doesNotMatch(text, /^Nejblíž mám město|^Nejbližší známé město/, `${item.n}: ${text}`);
            if (text === `Stojím ve městě ${city.n}.`) inside++;
        }
    }
    assert.ok(inside > 300, String(inside));
});

test('nápovědy, které nic nepřidají: světadíl po malé vzdálenosti od Prahy, sousedství s Českem, mírné pásmo na začátku, písmeno z druhu', () => {
    const prague = byName('Praha', 'mesto');
    let near = 0;
    for (const item of pool) {
        for (const seed of ['']) {
            const plan = free(item, seed).plan;
            const texts = plan.map(hint => hint.text);
            assert.ok(texts.every(text => !/sousedí s Českem/.test(text)), item.n);
            const zone = texts.indexOf('Ležím mezi obratníkem a polárním kruhem.');
            assert.ok(zone < 0 || zone >= Kde.START_HINTS, `${item.n}: pásmo na začátku`);
            // Po vzdálenosti od Prahy do 1 300 km se světadíl už neukáže
            const at = texts.findIndex(text => /^Od Prahy /.test(text));
            if (at >= 0 && item.ct === 'EU' && core.distanceKm(prague, item) < 1200) {
                near++;
                const shown = Napovedy.reveal(plan, plan.length, []).open;
                const from = shown.findIndex(text => /^Od Prahy /.test(text));
                assert.ok(shown.slice(from + 1).every(text => text !== 'Ležím v Evropě.'), item.n);
            }
        }
        // Písmeno: jméno, které začíná slovem druhu, dá písmeno dalšího slova
        const letter = [...allHints(item, [''])].find(text => /začíná na/.test(text) && /jmén/.test(text));
        if (letter && item.k === 'stavba' && /^(Kostel|Katedrála|Zámek|Hrad|Stadion|Klášter|Palác|Bazilika) /.test(item.n) && item.n.split(' ')[0].toLowerCase() === item.ty) {
            assert.doesNotMatch(letter, /^Moje jméno začíná/, `${item.n}: ${letter}`);
        }
    }
    assert.ok(near > 300, String(near));
});

test('místo na hranici: seznam států, karta u každého z nich a pohlednice se všemi', () => {
    const BORDERS = {
        'Mont Blanc': ['Francie', 'Itálie'], 'Mount Everest': ['Nepál', 'Čína'], 'Niagarské vodopády': ['Kanada', 'Spojené státy americké'], Sněžka: ['Česko', 'Polsko'],
        Matterhorn: ['Itálie', 'Švýcarsko'], Rysy: ['Slovensko', 'Polsko'], 'Viktoriiny vodopády': ['Zambie', 'Zimbabwe'], Titicaca: ['Peru', 'Bolívie'], 'Viktoriino jezero': ['Keňa', 'Uganda', 'Tanzanie']
    };
    for (const [name, states] of Object.entries(BORDERS)) {
        const secret = byName(name);
        assert.deepEqual(Kde.statesOf(secret, data).map(state => state.n).sort(), [...states].sort(), name);
        for (const state of states) {
            const round = tip(free(secret), byName(state, 'stat'));
            assert.equal(last(round).inside, 'hranice', `${name} ← ${state}`);
            assert.match(card(round), /Ležím na hranici tohoto státu\./);
        }
        const hints = [...allHints(secret)].join(' ');
        for (const state of states) assert.ok(hints.includes(state), `${name}: ${state}`);
    }
    // Pohlednice: všechny státy a všechny vlajky
    const done = tip(free(byName('Mont Blanc')), byName('Mont Blanc'));
    const html = KdeUi.postcardHtml(done, { data, core, style: {} });
    assert.match(html, /hora, (Francie a Itálie|Itálie a Francie)/);
    assert.match(html, /class="hadej-flags hadej-flags-2/);
    assert.equal((html.match(/hadej-postcard-flag/g) || []).length, 2);
    // Obráceně: hledaný stát a tip na místo na jeho hranici
    const france = tip(free(byName('Francie', 'stat')), byName('Mont Blanc'));
    assert.match(card(france), /To místo leží na mé hranici\./);
    // Ostrov dvou států leží v obou jen zčásti
    assert.match(card(tip(free(byName('Hispaniola')), byName('Haiti', 'stat'))), /Do tohoto státu patřím jen zčásti\./);
    // Dřív: hádanka do 25. 12. 2026 beze změny
    assert.notEqual(last(tip(daily(byName('Mont Blanc'), '2026-12-25'), byName('Francie', 'stat'))).inside, 'hranice');
});

test('stejně pojmenované místo uznané jen tehdy, když je jedno v druhém', () => {
    const island = byName('Irsko', 'ostrov'), state = byName('Irsko', 'stat');
    assert.ok(tip(free(island), state).won && tip(free(state), island).won, 'ostrov a stát Irsko');
    assert.ok(!tip(daily(island, '2026-12-25'), state).won, 'dřív ne');
    assert.ok(tip(daily(island, '2026-12-26'), state).won);
    // Malawi (jezero a stát), Vancouver, Birmingham a San José jsou jiná místa
    for (const [name, a, b] of [['Malawi', 'jezero', 'stat'], ['Vancouver', 'ostrov', 'mesto']]) {
        const one = byName(name, a), two = data.items.find(item => item.n === name && item.k === b);
        assert.ok(!tip(free(one), two).won && !tip(free(two.t ? two : one), two.t ? one : two).won, name);
    }
    // Každá uznaná dvojice: stejné jméno a jedno v druhém (stát, město nebo celek)
    const pairs = [];
    const groups = new Map();
    for (const item of data.items) { const key = core.normalizeAnswer(item.n); groups.set(key, [...(groups.get(key) || []), item]); }
    for (const list of groups.values()) for (const secret of list.filter(item => item.t > 0)) for (const other of list) {
        if (other === secret || !Opravy.sameNamed(secret, other)) continue;
        pairs.push(`${secret.n} (${secret.k}, ${other.k})`);
        const inside = (a, b) => (b.k === 'stat' && a.co === b.q) || a.cityQ === b.q || (a.in || []).includes(b.q);
        assert.ok(inside(secret, other) || inside(other, secret), pairs.at(-1));
        assert.ok(tip(free(secret), other).won, pairs.at(-1));
    }
    assert.ok(pairs.length >= 10 && pairs.length < 80, String(pairs));
});

test('neznámé jméno nestojí tip: nic se nezapíše, známá oblast a špatné místo stojí dál', () => {
    const secret = byName('Koloseum');
    for (const round of [free(secret), daily(secret, '2026-12-26')]) {
        assert.equal(Kde.unknownText(round, 'Bradavice', base), true);
        const same = Kde.guessText(round, 'Bradavice', base);
        assert.equal(same, round, 'kolo se nezměnilo');
        assert.deepEqual([same.points, same.wrong, same.log, Kde.guesses(same, base)], [0, 0, [], []]);
        // Napsané Toskánsko hra zná, místo v něm neleží: tip to stojí
        const region = Kde.guessText(round, 'Toskánsko', base);
        assert.deepEqual([region.points, region.wrong], [1, 1]);
    }
    // Hádanka dne do 25. 12. 2026 a její archiv: tip jako dřív, zápis se přehraje se stejným výsledkem i po 26. 12.
    const old = Kde.guessText(daily(secret, '2026-12-25'), 'Bradavice', base);
    assert.deepEqual([old.points, old.wrong], [1, 1]);
    const saved = Kde.replay(free(secret), [['t', 'Bradavice']], base);
    assert.deepEqual([saved.points, saved.wrong], [1, 1], 'rozehraná hra, kde už tip je, se přehraje beze změny');
});
