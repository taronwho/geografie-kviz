// Hádej, kde jsem: jiná jména míst a místa navíc (hadej-kde-jmena.js, scripts/lib/hadej-kde-v4-data.json, revize 24. 12. 2026).
// Běžné české i mezinárodní jméno najde správné místo, stejné jméno víc míst dá nabídku a nic se neuzná omylem.
// Popis: docs/sovicka/111-hadej-kde-revize.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../hadej.js');
const Kde = require('../hadej-kde.js');
const Jmena = require('../hadej-kde-jmena.js');
const Psany = require('../hadej-kde-psany.js');

const ROOT = path.join(__dirname, '..');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-kde.json'), 'utf8'));
const base = Kde.prepare(raw);
const data = Kde.dataOf({ mode: 'practice' }, base);
const read = (text, from = data) => H.readGuess(from.index, text);
const named = (text, from = data) => { const r = read(text, from); return r && r.entry ? r.entry.n : r && r.pick ? 'nabídka' : 'nezná'; };
const menu = (text, limit = 6) => H.suggest(data.index, text, limit);

test('běžná jiná jména ze zprávy najdou správné místo, v našeptávači i u napsaného tipu', () => {
    const CASES = {
        Himedži: ['Himeji'], 'Hooverova přehrada': ['Hoover Dam', 'Hooverova hráz'], Tower: ['Tower of London', 'Londýnský Tower'],
        'Burdž Chalífa': ['Burj Khalifa', 'Burdž Chalifa'], 'Bazilika svatého Petra': ['Svatopetrská bazilika', 'Bazilika sv. Petra'],
        'Katedrála svatého Štěpána ve Vídni': ['Štěpánský dóm', 'Stephansdom', 'Dóm svatého Štěpána'], Dillí: ['Delhi'], Sulawesi: ['Celebes'],
        'Spojené státy americké': ['USA', 'Spojené státy', 'Amerika'], Nizozemsko: ['Holandsko'], Bombaj: ['Mumbai'], Mallorca: ['Malorka', 'Majorka'],
        'Ladožské jezero': ['Ladoga', 'Jezero Ladoga'], 'Petřínská rozhledna': ['Petřínská věž', 'Rozhledna na Petříně'], Balaton: ['Blatenské jezero', 'jezero Balaton'],
        'Kostel svatého Jana Nepomuckého (Žďár nad Sázavou)': ['Kostel na Zelené hoře', 'Poutní kostel svatého Jana Nepomuckého'],
        'Katedrála svatého Víta v Praze': ['Chrám svatého Víta', 'Katedrála sv. Víta', 'Svatý Vít'], 'Mount Everest': ['Everest', 'Čomolungma'],
        'Česko': ['Česká republika'], 'Jihoafrická republika': ['JAR', 'Jižní Afrika'], Myanmar: ['Barma'], Edinburgh: ['Edinburk'], Vídeň: ['Wien'], Florencie: ['Firenze'],
        'Ciudad de México': ['Mexico City'], 'Ho Či Minovo Město': ['Saigon'], Karlštejn: ['hrad Karlštejn', 'zámek Karlštejn'], 'Zámek Konopiště': ['Konopiště'],
        Bajkal: ['Bajkalské jezero', 'jezero Bajkal'], Sněžka: ['hora Sněžka'], Brno: ['město Brno']
    };
    for (const [name, list] of Object.entries(CASES)) {
        for (const text of list) {
            assert.equal(named(text), name, text);
            const first = menu(text)[0];
            assert.equal(first && first.n, name, `našeptávač: ${text}`);
        }
    }
    // Jméno, které patří víc místům, nabídne to nejslavnější první
    assert.deepEqual([named('Chrám svatého Petra'), menu('Chrám svatého Petra')[0].n], ['nabídka', 'Bazilika svatého Petra']);
    // Velikost písmen a diakritika nerozhodují, stejně jako dřív
    for (const text of ['burj khalifa', 'HOOVER DAM', 'stepansky dom']) assert.notEqual(named(text), 'nezná', text);
});

test('sv., svatý, svatá, svatého a další tvary jsou jedno slovo', () => {
    let checked = 0;
    for (const item of data.items.filter(it => /(^| )[Ss]vat(ého|é|ý|á|ých)( |$)/.test(it.n))) {
        const text = item.n.replace(/([Ss])vat(ého|é|ý|á|ých)(?= |$)/g, '$1v.');
        const found = read(text);
        checked++;
        assert.ok(found && (found.entry ? found.entry.q === item.q : found.pick && menu(text).some(entry => entry.q === item.q)), `${text}: ${named(text)}`);
    }
    assert.ok(checked >= 50, String(checked));
    // Rozepsané slovo „kostel svat“ už nabízí kostely svatých
    assert.ok(menu('kostel svat').length > 1 && menu('kostel svat').every(entry => /sv|dóm/i.test(entry.n)));
});

test('žádné jiné jméno neukazuje na víc míst bez nabídky a žádné nevede na cizí místo (všechna jména)', () => {
    // Všechna jména všech míst: klíč → místa
    const owners = new Map();
    const loose = new Set();
    const put = (text, q) => { const key = Jmena.keyOf(text); if (!owners.has(key)) owners.set(key, new Set()); owners.get(key).add(q); return key; };
    for (const item of data.items) {
        put(item.n, item.q);
        for (const name of raw.jmena[item.q] || []) { const only = name.startsWith('~'); const key = put(only ? name.slice(1) : name, item.q); if (only) loose.add(key); }
    }
    let names = 0, menus = 0;
    for (const item of data.items) {
        for (const name of [item.n, ...(raw.jmena[item.q] || [])]) {
            const text = name.replace(/^~/, '');
            const key = Jmena.keyOf(text);
            const found = read(text);
            names++;
            if (found.entry) {
                assert.equal(found.entry.q, item.q, `${text} vede na ${found.entry.n} místo ${item.n}`);
                assert.equal(owners.get(key).size, 1, `${text}: víc míst bez nabídky`);
                assert.ok(!loose.has(key), `${text}: jméno jen do nabídky`);
                continue;
            }
            assert.ok(found.pick, `${text} (${item.n}): ${JSON.stringify(found)}`);
            menus++;
            const list = menu(text, 8).map(entry => entry.q);
            assert.ok(list.includes(item.q), `${text}: v nabídce není ${item.n}`);
        }
    }
    assert.ok(names > 9000 && menus > 50, `${names} ${menus}`);
    // Jména v datech se jmenují jinak než místo samo a každé je u místa jen jednou
    for (const [q, list] of Object.entries(raw.jmena)) {
        const item = data.byQ.get(q);
        assert.ok(item, q);
        const keys = list.map(name => Jmena.keyOf(name.replace(/^~/, '')));
        assert.equal(new Set(keys).size, keys.length, `${item.n}: ${list}`);
        assert.ok(keys.every(key => key && key !== Jmena.keyOf(item.n)), `${item.n}: ${list}`);
    }
});

test('slovo druhu navíc sedí jen na místa toho druhu, stejná jména dají nabídku', () => {
    for (const text of ['Irsko', 'Kuvajt', 'Birmingham', 'Granada', 'Vancouver', 'Braniborská brána', 'Vítězný oblouk', 'Modrá mešita', 'San José']) assert.equal(named(text), 'nabídka', text);
    assert.equal(read('ostrov Irsko').entry.k, 'ostrov');
    assert.equal(read('stát Irsko').entry.k, 'stat');
    assert.equal(read('město Kuvajt').entry.k, 'mesto');
    assert.equal(read('město Birmingham').pick, true);
    // „hrad Praha“ není Praha a „jezero Čad“ není stát Čad
    assert.notEqual(named('hrad Praha'), 'Praha');
    assert.equal(named('jezero Čad'), 'Čadské jezero');
    // Zkomolený nesmysl zůstává neznámý
    for (const text of ['Bradavice', 'Zemplínská', 'qwertz']) assert.ok(!read(text).entry, text);
});

test('město a část státu hledaného místa napsané přesně dají stejnou kartu jako dřív, i když přibyla místa navíc', () => {
    const counts = {};
    for (const old of base.items.filter(item => item.t > 0)) {
        const secret = data.byQ.get(old.q);
        for (const text of [secret.c, secret.rg].filter(Boolean)) {
            if (!H.readGuess(base.index, text).text) continue; // jméno už dřív bylo v nabídce
            const card = Psany.typedFeedback(secret, text, base);
            const now = read(text);
            let kind = 'text';
            if (now.text) {
                const fresh = Psany.typedFeedback(secret, text, data);
                // Město dřív část státu nepoznalo (Boston a napsané Massachusetts daly „Tady nejsem.“)
                if (card || !['mesto', 'stat'].includes(secret.k)) assert.deepEqual(fresh, card, `${secret.n}: ${text}`);
                else assert.equal(fresh && fresh.inside, 'oblast', `${secret.n}: ${text}`);
            }
            else {
                // Nově místo navíc: jeho karta (ve městě, v oblasti), nebo je místo přímo u něj
                assert.ok(now.entry, `${secret.n}: ${text} dá jen nabídku`);
                const seen = Kde.feedback(Kde.newRound({ item: old, mode: 'practice', seed: 's', data: base }), data.byQ.get(now.entry.q), 1);
                assert.ok(['mesto', 'oblast'].includes(seen.inside) || seen.near, `${secret.n}: ${text} → ${now.entry.n} ${seen.kmText}`);
                kind = 'místo';
            }
            counts[kind] = (counts[kind] || 0) + 1;
        }
    }
    assert.ok(counts.text > 1400 && counts['místo'] > 30, JSON.stringify(counts));
    // Nadřazené celky z Wikidat (pole ob): Florencie leží v Toskánsku, Londýn v Anglii, Toskánsko v Itálii, ve Francii ne
    const typed = (name, kind, text) => { const card = Psany.typedFeedback(data.items.find(it => it.n === name && it.k === kind), text, data); return card ? card.inside : 'Tady nejsem.'; };
    assert.deepEqual([typed('Florencie', 'mesto', 'Toskánsko'), typed('Londýn', 'mesto', 'Anglie'), typed('Itálie', 'stat', 'Toskánsko'), typed('Francie', 'stat', 'Toskánsko'), typed('Stuttgart', 'mesto', 'Bavorsko')],
        ['oblast', 'oblast', 'misto', 'Tady nejsem.', 'Tady nejsem.']);
    // Část státu, na kterou začíná jméno jiného místa, se dá tipnout i v nabídce „Colorado Springs“
    assert.deepEqual(read('Colorado'), { text: 'Colorado', key: 'colorado' });
    assert.ok(menu('Colorado').some(entry => entry.n === 'Colorado Springs'));
});

test('místa navíc jsou jen k tipování: známá místa dostanou vzdálenost, hledaným se nestanou a hádanky dne se nehnou', () => {
    for (const name of ['Sicílie', 'Grónsko', 'Kilimandžáro', 'Machu Picchu', 'Žilina', 'Korsika', 'Sardinie', 'Bali', 'Havaj', 'Kanárské ostrovy']) {
        const found = read(name);
        assert.ok(found.entry || (found.pick && menu(name).some(entry => entry.n.startsWith(name))), `${name}: ${named(name)}`);
        const item = data.byQ.get(found.entry ? found.entry.q : menu(name).find(entry => entry.n.startsWith(name)).q);
        assert.ok(item.extra && !item.t, name);
        const round = Kde.guess(Kde.newRound({ item: data.items.find(it => it.n === 'Praha' && it.k === 'mesto'), mode: 'practice', seed: 's', data: base }), item.q, base);
        assert.equal(round.wrong, 1);
        assert.match(Kde.guesses(round, base)[0].kmText, /km$/, name);
    }
    assert.ok(raw.navic.length > 900 && raw.navic.every(row => !row.t && Number.isFinite(row.la) && Number.isFinite(row.lo) && data.byQ.get(row.q).extra));
    // Hádanka dne je stejná jako v datech bez jmen, oprav a míst navíc (rok dopředu)
    const plain = Kde.prepare({ generated: raw.generated, items: raw.items });
    for (let day = '2026-12-20', n = 0; n < 370; n++, day = H.shiftDay(day, 1)) {
        const item = Kde.dailyItem(base, day);
        assert.equal(item.q, Kde.dailyItem(plain, day).q, day);
        assert.ok(!item.extra && item.t > 0);
    }
    // Hrané místo se nikdy neztratí z nabídky kvůli místu navíc se stejným jménem
    for (const item of data.items.filter(it => it.t > 0)) assert.ok(read(item.n).entry || menu(item.n, 8).some(entry => entry.q === item.q), item.n);
});
