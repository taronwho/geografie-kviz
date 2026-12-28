// Testy tématu Biologie na skutečných datech (data/biologie.json): plemena psů a koček a lidské tělo
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const topic = require('../topics/biologie.js');

const ROOT = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'biologie.json'), 'utf8'));
const COUNTRIES = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'countries.json'), 'utf8')).countries;
core.setCountries(COUNTRIES);
const ctx = { topic, items: data.items, collections: data.collections, countries: COUNTRIES, byId: new Map(data.items.map(item => [item.q, item])) };
const find = (name) => {
    const item = data.items.find(candidate => candidate.n === name);
    assert.ok(item, `chybí ${name}`);
    return item;
};
const inCollection = (id) => core.filterItems(data.items, { collection: id }).map(item => item.n);
// Generátor, který poprvé vrátí zadané číslo (volba druhu otázky) a pak pokračuje se semínkem
const rngStartingWith = (first, seed = 'biologie') => {
    const rng = core.createSeededRandom(seed);
    let used = false;
    return () => used ? rng() : (used = true, first);
};
const share = (list) => list.filter(item => item.k === 1).length / list.length;
const wrongChoices = (item, seed) => core.buildItemChoices(item, data.items, core.createSeededRandom(seed), other => topic.similarity(item, other, ctx))
    .filter(choice => !choice.correct).map(choice => ctx.byId.get(choice.id));

test('biologie: plemena psů a koček – data, známost a okruhy', () => {
    const breeds = data.items.filter(item => item.c === 'plemena');
    assert.ok(breeds.length >= 300 && breeds.length <= 420, `plemen ${breeds.length}`);
    assert.ok(share(breeds) >= 0.2 && share(breeds) <= 0.35, `známých ${share(breeds)}`);
    assert.ok(breeds.every(item => item.im && item.ih && ['psí plemeno', 'kočičí plemeno'].includes(item.ty)), 'plemeno se pozná podle fotky');
    for (const name of ['Německý ovčák', 'Labradorský retrívr', 'Siamská kočka', 'Perská kočka', 'Československý vlčák']) assert.equal(find(name).k, 1, `${name} má být známé`);
    // Divoký pes (dingo) plemenem není; plemena nejsou „naší přírodou“
    assert.ok(!breeds.some(item => /dingo/iu.test(item.n)));
    assert.ok(!inCollection('nase-priroda').includes('Československý vlčák'));
    assert.equal(find('Německý ovčák').f.fci, 'ovčáčtí, pasteveční a honáčtí psi');
    assert.equal(find('Čivava').f.fci, 'společenská plemena');
    assert.ok(inCollection('kocici-plemena').includes('Siamská kočka') && !inCollection('psi-plemena').includes('Siamská kočka'));
    assert.ok(inCollection('fci-terieri').includes('Yorkšírský teriér') || inCollection('fci-terieri').length >= 10);
    assert.ok(inCollection('ceska-plemena').includes('Československý vlčák'));
});

test('biologie: plemena – nesprávné možnosti stejného druhu, otázka na zemi původu', () => {
    // Ke kočce kočky, ke psovi psi (nikdy plemeno místo orgánu nebo zvířete)
    for (const seed of ['a', 'b', 'c']) {
        assert.ok(wrongChoices(find('Siamská kočka'), seed).every(other => other.c === 'plemena' && other.f.kind === 'kocka'));
        assert.ok(wrongChoices(find('Rotvajler'), seed).every(other => other.c === 'plemena' && other.f.kind === 'pes'));
    }
    // Ze které země plemeno pochází? Jen když to název neprozradí (Německý ovčák)
    const chihuahua = topic.specialQuestion(find('Čivava'), ctx, rngStartingWith(0.1));
    assert.equal(chihuahua.title, 'Ze které země plemeno pochází?');
    assert.equal(chihuahua.answerLabel, 'Mexiko');
    assert.equal(chihuahua.choices.filter(choice => choice.correct).length, 1);
    assert.ok(core.checkAnswer('Mexiko', chihuahua));
    assert.equal(topic.specialQuestion(find('Německý ovčák'), ctx, rngStartingWith(0.1)), null);
    assert.equal(topic.specialQuestion(find('Čivava'), ctx, rngStartingWith(0.9)), null);
    assert.doesNotMatch(topic.censor('location', 'Čivava je mexické plemeno psa z Mexika.', find('Čivava'), ctx), /mexick|Mexik/i);
    // Nápovědy: fotka, velikost a skupina, nakonec země původu (ta je u otázky na zemi skrytá)
    const hints = topic.hints(find('Čivava'), ctx, 'name');
    assert.deepEqual(hints.map(hint => hint.label || hint.kind), ['photo', 'facts', 'země původu']);
    assert.ok(!topic.hints(find('Čivava'), ctx, 'location').some(hint => (hint.facts || []).some(fact => fact.value === 'Mexiko')));
    // Psaná odpověď: samotné „Německý“ neplatí
    assert.ok(!topic.nameAliases(find('Německý ovčák'), ctx).includes('Německý'));
});

test('biologie: lidské tělo – kosti, svaly, orgány a žlázy', () => {
    const body = data.items.filter(item => item.c === 'telo');
    assert.ok(body.length >= 120 && body.length <= 300, `částí těla ${body.length}`);
    // Základní části těla (hlava, ruka, koleno, krev…) jsou známé vždy, ostatní podle známosti
    assert.ok(share(body) >= 0.2 && share(body) <= 0.45, `známých ${share(body)}`);
    for (const kind of ['kost', 'sval', 'orgán', 'žláza']) assert.ok(body.filter(item => item.ty === kind).length >= 10, `${kind}`);
    assert.ok(body.every(item => item.f.sys || item.ty === 'část těla'), 'každá část těla má soustavu (vnější části těla žádnou)');
    assert.equal(find('Stehenní kost').f.part, 'dolní končetina');
    assert.equal(find('Kyčelní kost').f.part, 'pánev');
    assert.equal(find('Slinivka břišní').f.sys, 'trávicí soustava');
    for (const name of ['Srdce', 'Játra', 'Plíce', 'Stehenní kost', 'Bránice']) assert.equal(find(name).k, 1, `${name} má být známé`);
    // Žádné vnější pohlavní orgány a u rozmnožovací soustavy žádné obrázky; obrázky jsou kresby a schémata
    assert.ok(!body.some(item => /penis|vulva|pochva|klitoris|šourek/iu.test(item.n)));
    assert.ok(body.filter(item => item.f.sys === 'rozmnožovací soustava').every(item => !item.im));
    assert.ok(body.filter(item => item.im).every(item => !/dissect|cadaver|autops|surg|specimen/iu.test(item.im)));
    assert.ok(inCollection('kosti').includes('Stehenní kost') && inCollection('organy').includes('Srdce'));
});

test('biologie: lidské tělo – nápovědy, latinský název a podobné možnosti', () => {
    const femur = find('Stehenní kost');
    assert.deepEqual(topic.hints(femur, ctx, 'name').map(hint => hint.label || hint.kind), ['photo', 'facts', 'latinsky']);
    assert.ok(topic.nameAliases(femur, ctx).includes('os femoris'), 'latinsky jde odpovědět také');
    assert.ok(!topic.facts(femur, ctx, 'name').some(fact => fact.label === 'Latinsky'), 'latinský název až jako poslední nápověda');
    assert.ok(topic.facts(femur, ctx, 'result').some(fact => fact.label === 'Latinsky'));
    // Ke kosti kosti (nejlépe ze stejné části těla), k orgánu orgány; nikdy plemeno
    for (const seed of ['a', 'b', 'c']) {
        const bones = wrongChoices(femur, seed);
        assert.ok(bones.every(other => other.c === 'telo' && other.ty === 'kost'), bones.map(other => other.n).join(', '));
        assert.ok(bones.filter(other => other.f.part === 'dolní končetina').length >= 2, bones.map(other => other.n).join(', '));
        assert.ok(wrongChoices(find('Srdce'), seed).every(other => other.c === 'telo' && other.ty === 'orgán'));
    }
    // Na řád ani čeleď se u těla a plemen neptáme
    assert.equal(topic.specialQuestion(femur, ctx, rngStartingWith(0.1)), null);
    assert.equal(topic.subtitle(find('Srdce'), ctx), 'orgán · oběhová soustava');
});

// Základní části těla (zadání 23. 11.: páteř, koleno, krev, ruka, noha, zuby, vlasy, loket, rameno a další zjevné části):
// scripts/lib/biologie-extra.mjs BASIC_BODY, přestaví je node scripts/build-biologie.mjs --telo
test('biologie: lidské tělo – základní části těla, bez synonym a obecných pojmů', () => {
    const body = data.items.filter(item => item.c === 'telo');
    const basic = ['Páteř', 'Koleno', 'Krev', 'Ruka', 'Noha', 'Zub', 'Vlas', 'Loket', 'Rameno', 'Prst', 'Krk', 'Záda', 'Hlava', 'Obličej', 'Trup',
        'Hrudník', 'Břicho', 'Paže', 'Stehno', 'Kotník', 'Pata', 'Chodidlo', 'Dlaň', 'Zápěstí', 'Kůže', 'Srdce', 'Plíce', 'Mozek', 'Oko', 'Ucho', 'Nos',
        'Jazyk', 'Žaludek', 'Játra', 'Ledvina'];
    for (const name of basic) assert.equal(find(name).k, 1, `${name} má být známé (Základní)`);
    // Vnější části těla: druh „část těla“, bez soustavy, místo v těle (u hlavy, krku a trupu žádné – prozradilo by odpověď)
    const outer = body.filter(item => item.ty === 'část těla');
    assert.ok(outer.length >= 20, `vnějších částí ${outer.length}`);
    assert.ok(outer.every(item => !item.f.sys && (item.g || []).includes('casti-tela')));
    assert.equal(find('Koleno').f.part, 'dolní končetina');
    assert.equal(find('Loket').f.part, 'horní končetina');
    assert.equal(find('Hlava').f.part, undefined);
    assert.equal(topic.subtitle(find('Ruka'), ctx), 'část těla · horní končetina');
    assert.equal(topic.subtitle(find('Hlava'), ctx), 'část těla');
    // Páteř je kost (jako lebka), krev tkáň oběhové soustavy, vlas kožní útvar (jako nehet); kotník má článek Hlezenní kloub
    assert.ok(inCollection('kosti').includes('Páteř'));
    assert.deepEqual([find('Krev').ty, find('Krev').f.sys], ['tkáň', 'oběhová soustava']);
    assert.equal(find('Vlas').f.sys, 'kožní soustava');
    assert.equal(find('Kotník').t, 'Hlezenní kloub');
    assert.equal(find('Pata').f.lat, 'calx', 'pata není talus (hlezenní kost)');
    assert.equal(find('Rameno').f.lat, undefined, 'rameno „umerus“ by se pletlo s pažní kostí (humerus)');
    // Okruhy „Kosti a svaly…“ jen s kostmi a svaly
    assert.ok(!inCollection('koncetiny').includes('Ruka') && !inCollection('lebka').includes('Obličej'));
    assert.ok(inCollection('casti-tela').includes('Ruka') && !inCollection('casti-tela').includes('Srdce'));
    // Žádná synonyma ani nadřazené pojmy (noha = dolní končetina, obličej = tvář, palec je prst) a žádné obecné pojmy
    const lower = new Set(body.map(item => item.n.toLocaleLowerCase('cs')));
    for (const name of ['horní končetina', 'dolní končetina', 'lidská noha', 'tvář', 'hrudní koš', 'palec', 'vlasy', 'zuby', 'kost', 'sval', 'kloub', 'kostra', 'lidská kostra']) {
        assert.ok(!lower.has(name), `${name} v těle nemá být`);
    }
    // K vnější části těla jiné vnější části, nejlépe ze stejné končetiny; nikdy kost či sval toho jména (loket – loketní kost)
    for (const seed of ['a', 'b', 'c']) {
        const elbow = wrongChoices(find('Loket'), seed);
        assert.ok(elbow.every(other => other.ty === 'část těla' && other.f.part === 'horní končetina'), elbow.map(other => other.n).join(', '));
        assert.ok(wrongChoices(find('Krev'), seed).every(other => other.c === 'telo'));
    }
});

// Houby s běžným (často cizím) jménem, které se liší od vědeckého druhového názvu (hlášení hráče 2. 12. 2026: psaná odpověď
// „šiitake“ v Tajemné otázce se nepočítala, i když popis sám říkal „known also as šiitake“): data/biologie.json f.al
test('biologie: houby – běžné jméno jako přijatá odpověď i jako nápověda vedle latinského', () => {
    const shiitake = find('Houževnatec jedlý');
    assert.deepEqual(shiitake.f.al, ['Šiitake']);
    const aliases = topic.nameAliases(shiitake, ctx);
    assert.ok(aliases.includes('Lentinula edodes') && aliases.includes('Šiitake'));
    assert.ok(core.checkAnswer('šiitake', { accepted: core.nameAnswers(shiitake, aliases) }), 'běžné jméno se počítá i bez diakritiky a velkého písmena');
    const champignon = find('Pečárka dvouvýtrusá');
    assert.deepEqual(champignon.f.al, ['Žampion']);
    assert.ok(core.checkAnswer('zampion', { accepted: core.nameAnswers(champignon, topic.nameAliases(champignon, ctx)) }));
    // Houby, které žádné jiné běžné jméno nemají, nedostanou prázdné pole navíc
    assert.equal((find('Hřib smrkový').f || {}).al, undefined);
});

// Délka a hmotnost podle Natural History Museum a Wikipedie (dřív 30 m a 58 tun). Hry dne do konce roku 2026 mají původní hodnoty,
// ať se už zahrané otázky nezmění (scripts/oprava-dat.mjs, pole pu)
test('biologie: brachiosaurus má 22 metrů a 46,9 tuny, hry dne z roku 2026 beze změny', () => {
    const sizes = (items) => { const { f } = items.find(item => item.n === 'Brachiosaurus'); return [f.len, f.mass]; };
    assert.deepEqual(sizes(data.items), [22, 46900]);
    assert.deepEqual(sizes(core.itemsAsOf(data.items, '2026-12-31')), [30, 58000]);
    assert.deepEqual(sizes(core.itemsAsOf(data.items, '2027-01-01')), [22, 46900]);
    // Diplodocus (26 m, 15 t) a Argentinosaurus (35 m, 70 t) stejně, dřív 113 a 100 tun
    const of = (items, name) => { const { f } = items.find(item => item.n === name); return [f.len, f.mass]; };
    assert.deepEqual([of(data.items, 'Diplodocus'), of(data.items, 'Argentinosaurus')], [[26, 15000], [35, 70000]]);
    assert.deepEqual([of(core.itemsAsOf(data.items, '2026-12-31'), 'Diplodocus'), of(core.itemsAsOf(data.items, '2026-12-31'), 'Argentinosaurus')], [[32, 113000], [35, 100000]]);
});
