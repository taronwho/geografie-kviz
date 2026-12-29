// Čistý den, dárky na padácích (cisty-den-darky.js, ve scéně sníh a v druhu padáky): odměna jako objekt i pole, rozdělení peříček
// do dárků (celé díly, součet sedí), balíček v prostředním dárku, u hosta přání, zajímavost a věta o přihlášení (nebo note),
// tlačítka dárků s popisem pro čtečky a karta s peříčky i balíčkem. Pohyb a vzhled kontrolují snímky (docs/obrazky/89-cisty-den.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const D = require('../cisty-den-darky.js');
const Anim = require('../cisty-den-anim.js');

const ROOT = path.join(__dirname, '..');
const esc = (v) => String(v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const img = (src, cls) => `<img src="${esc(src)}" alt="" class="${cls}">`;
const h = { esc, img };

test('peříčka do dárků: celé díly, součet sedí, větší díl první', () => {
    assert.deepEqual(D.split(30, 3), [15, 10, 5]);
    assert.deepEqual(D.split(20, 3), [10, 7, 3]);
    assert.deepEqual(D.split(40, 3), [20, 13, 7]);
    assert.deepEqual(D.split(30, 2), [18, 12]);
    assert.deepEqual(D.split(20, 2), [12, 8]);
    assert.deepEqual(D.split(40, 2), [24, 16]);
    assert.deepEqual(D.split(3, 3), [1, 1, 1]);
    assert.deepEqual(D.split(2, 3), [1, 1], 'míň peříček než dárků: jen tolik dílů, kolik je peříček');
    assert.deepEqual(D.split(0, 3), []);
    for (let n = 1; n <= 120; n += 1) {
        for (let k = 1; k <= 4; k += 1) {
            const parts = D.split(n, k);
            assert.equal(parts.reduce((a, b) => a + b, 0), n, `${n} na ${k}`);
            assert.ok(parts.length === Math.min(n, k), `${n} na ${k}: ${parts}`);
            assert.ok(parts.every(p => Number.isInteger(p) && p >= 1), `${n} na ${k}: ${parts}`);
        }
    }
});

test('odměna jako objekt i pole', () => {
    assert.deepEqual(D.rewardList({ kind: 'feathers', amount: 30 }), [{ kind: 'feathers', amount: 30 }]);
    assert.deepEqual(D.rewardList([{ kind: 'feathers', amount: 30 }, { kind: 'pack', title: ' Blankytný balíček ' }]), [{ kind: 'feathers', amount: 30 }, { kind: 'pack', title: 'Blankytný balíček' }]);
    assert.deepEqual(D.rewardList([null, { kind: 'feathers', amount: 0 }, { kind: 'neco' }, 'x']), []);
    assert.deepEqual(D.rewardList(null), []);
    assert.equal(D.feathersOf([{ kind: 'feathers', amount: 20 }, { kind: 'feathers', amount: 10 }, { kind: 'pack' }]), 30);
    // Karta: peříčka i balíček jako dva řádky, součet peříček v počítadle
    assert.equal(Anim.rewardText([{ kind: 'feathers', amount: 30 }, { kind: 'pack', title: 'Blankytný balíček' }]), '+30 peříček a Blankytný balíček');
    const both = Anim.cardHtml('snih', [{ kind: 'feathers', amount: 30 }, { kind: 'pack', title: 'Blankytný balíček' }], '2026-12-24');
    assert.match(both, /data-cdn-rewards[\s\S]*data-cdn-reward="feathers"[\s\S]*\+30 peříček[\s\S]*data-cdn-reward="pack"[\s\S]*Blankytný balíček/);
    assert.match(Anim.cardHtml('pruvod', { kind: 'feathers', amount: 15 }), /data-cdn-reward="feathers"/);
    assert.doesNotMatch(Anim.cardHtml('pruvod', { kind: 'feathers', amount: 15 }), /data-cdn-rewards/);
    assert.match(Anim.sceneHtml('duha', [], [{ kind: 'feathers', amount: 40 }, { kind: 'pack' }]), /data-cdn-count[^>]*>\+40</);
    // note místo věty pro hosta
    assert.match(Anim.cardHtml('dopis', null, '2027-05-05', 'Odměna se uloží, až bude spojení.'), /data-cdn-reward="guest"[^>]*>Odměna se uloží, až bude spojení\.</);
    assert.equal(Anim.rewardText(null, 'Odměna se uloží, až bude spojení.'), 'Odměna se uloží, až bude spojení.');
});

test('obsah dárků: peříčka, balíček uprostřed, host s přáním, zajímavostí a větou o přihlášení', () => {
    const day = '2026-12-24';
    assert.deepEqual(D.contents({ kind: 'feathers', amount: 30 }, { kind: 'snih', day }), [{ type: 'feathers', amount: 15 }, { type: 'feathers', amount: 10 }, { type: 'feathers', amount: 5 }]);
    assert.deepEqual(D.contents([{ kind: 'feathers', amount: 30 }, { kind: 'pack', title: 'Blankytný balíček' }], { kind: 'snih', day }),
        [{ type: 'feathers', amount: 18 }, { type: 'pack', title: 'Blankytný balíček' }, { type: 'feathers', amount: 12 }]);
    const packOnly = D.contents({ kind: 'pack', title: 'X' }, { kind: 'padaky', day });
    assert.deepEqual(packOnly.map(i => i.type), ['wish', 'pack', 'fact']);
    assert.equal(packOnly[0].text, 'Hezký den');
    const guest = D.contents(null, { kind: 'snih', day });
    assert.deepEqual(guest.map(i => i.type), ['wish', 'fact', 'note']);
    assert.equal(guest[0].text, 'Krásné Vánoce');
    assert.ok(D.FACTS.snih.includes(guest[1].text));
    assert.equal(guest[2].text, 'Odměny se ukládají po přihlášení.');
    assert.equal(D.contents(null, { kind: 'snih', day, note: 'Odměna se uloží, až bude spojení.' })[2].text, 'Odměna se uloží, až bude spojení.');
    // Zajímavost je pro stejný den stejná, mimo Vánoce z druhého seznamu
    assert.deepEqual(D.contents(null, { kind: 'padaky', day: '2027-05-05' }), D.contents(null, { kind: 'padaky', day: '2027-05-05' }));
    assert.ok(D.FACTS.padaky.includes(D.contents(null, { kind: 'padaky', day: '2027-05-05' })[1].text));
    // Texty krátké, bez tří teček
    for (const text of [...D.FACTS.snih, ...D.FACTS.padaky, ...Object.values(D.WISH), D.HINT, D.ALL, D.GUEST]) {
        assert.doesNotMatch(text, /…|\.\.\./, text);
        assert.ok(text.length <= 60, text);
    }
});

test('dárky jsou tlačítka s popisem, obrázky existují, žádné inline styly', () => {
    const items = D.contents([{ kind: 'feathers', amount: 30 }, { kind: 'pack', title: '<b>Balíček</b>' }], { kind: 'padaky', day: '2027-05-05' });
    const html = D.playHtml(items, h);
    assert.equal((html.match(/<button type="button" class="cdn-gift"/g) || []).length, 3);
    assert.match(html, /aria-label="Dárek 1 ze 3, rozbalit"/);
    assert.match(html, /aria-label="Dárek 3 ze 3, rozbalit"/);
    assert.match(html, /data-cdn-all>Rozbalit vše</);
    assert.match(html, /class="cdn-hint">Klepni na dárek</);
    assert.match(html, /data-cdn-tray-chip/, 'počítadlo peříček');
    assert.doesNotMatch(html, /style="/);
    assert.doesNotMatch(D.playHtml(D.contents(null, { kind: 'snih' }), h), /data-cdn-tray-chip/, 'bez peříček bez počítadla');
    for (const src of [...html.matchAll(/src="([^"]+)"/g)].map(m => m[1])) assert.ok(fs.existsSync(path.join(ROOT, src)), src);
    assert.equal(D.ariaOpen(items[0], 0, 3), 'Dárek 1 ze 3: +18 peříček');
    assert.equal(D.ariaOpen(items[1], 1, 3), 'Dárek 2 ze 3: Balíček karet: <b>Balíček</b>');
    assert.match(D.prizeHtml(items[1], h), /&lt;b&gt;Balíček&lt;\/b&gt;/, 'název balíčku se escapuje');
    assert.match(D.prizeHtml({ type: 'feathers', amount: 1 }, h), /\+1 peříčko/);
    assert.match(D.prizeHtml({ type: 'fact', text: 'Sova otočí hlavu až o 270 stupňů.' }, h), /Zajímavost[\s\S]*270 stupňů/);
});

test('sníh a padáky mají dárky, padáky jsou běžný druh', () => {
    assert.deepEqual(Anim.GIFT_KINDS, ['snih', 'padaky']);
    assert.ok(Anim.KINDS.includes('padaky') && Anim.REGULAR.includes('padaky'));
    assert.equal(Anim.KICKER.padaky, 'Dárky z nebe');
    // Dárky už nejsou v obrázku scény (jsou ve vrstvě s tlačítky), obrázky k přednačtení je ale mají
    assert.doesNotMatch(Anim.sceneHtml('snih', [], null), /darek/);
    for (const kind of Anim.GIFT_KINDS) {
        const list = Anim.images(kind);
        assert.ok(list.includes('icons/cisty-den/padak-zluty.webp') && list.includes('icons/cisty-den/darek-modry-viko.webp'), kind);
        assert.ok(list.includes('icons/hnizdo/balicek-obal.webp'), `${kind}: obal balíčku dopředu`);
    }
    assert.ok(Anim.images('padaky').includes('icons/cisty-den/les.webp'));
});

// Od schématu 96 (docs/sovicka/77-cisty-den.md): předměty do Hnízda a balíček dne mají každý svůj dárek, obrázek předmětu vyskočí
// z dárku (odznak), karta má řádek Do Hnízda; balíček bez vejce s poznámkou a v barvě balíčku
const MECH = { kind: 'item', id: 'mech', n: 2, name: 'Mech', art: 'icons/hnizdo/predmet-mech.webp', label: 'Na stavbu hnízd' };
const VIT = { kind: 'item', id: 'vitaminy', n: 1, name: 'Vitamíny', art: 'icons/hnizdo/predmet-vitaminy.webp', label: 'Do Hnízda' };
const SAND = { kind: 'pack', title: 'Pískový balíček', egg: false, look: 'cistyk' };

test('předměty do Hnízda: každý ve svém dárku, peříčka v jednom, balíček uprostřed', () => {
    const three = D.contents([{ kind: 'feathers', amount: 15 }, MECH, VIT], { kind: 'padaky', day: '2026-12-21' });
    assert.deepEqual(three.map(D.prizeText), ['+15 peříček', 'Mech 2×', 'Vitamíny']);
    const four = D.contents([{ kind: 'feathers', amount: 10 }, MECH, VIT, SAND], { kind: 'snih', day: '2026-12-21' });
    assert.deepEqual(four.map(i => i.type), ['feathers', 'item', 'pack', 'item']);
    assert.equal(D.prizeText(four[2]), 'Balíček karet: Pískový balíček, jen karty do Sbírky');
    // Jeden předmět: peříčka na dva dárky, ať jsou tři
    assert.deepEqual(D.contents([{ kind: 'feathers', amount: 27 }, VIT], { kind: 'padaky' }).map(D.prizeText), ['+16 peříček', '+11 peříček', 'Vitamíny']);
    // Jen předměty bez peříček: doplní přání a zajímavost
    assert.deepEqual(D.contents([MECH], { kind: 'padaky', day: '2026-12-21' }).map(i => i.type), ['wish', 'item', 'fact']);
    // Nejvýš 5 dárků
    const many = Array.from({ length: 7 }, (_, k) => ({ ...MECH, id: `m${k}` }));
    assert.equal(D.contents([{ kind: 'feathers', amount: 10 }, ...many], { kind: 'padaky' }).length, 5);
    // Obrázek jen z icons/hnizdo, jinak se předmět zahodí
    assert.deepEqual(D.rewardList([{ ...MECH, art: 'https://example.com/x.webp' }, { ...MECH, name: '' }, { ...VIT, art: 'icons/hnizdo/../x.webp' }]), []);
    assert.deepEqual(D.rewardList([SAND, { kind: 'pack', title: 'X', look: 'bad look!' }]), [SAND, { kind: 'pack', title: 'X' }]);
});

test('dárek s předmětem: odznak s obrázkem a počtem, obsah s popiskem, obrázky existují, žádné inline styly', () => {
    const items = D.contents([{ kind: 'feathers', amount: 15 }, MECH, VIT, SAND], { kind: 'padaky', day: '2026-12-21' });
    const html = D.playHtml(items, h);
    assert.match(html, /data-type="item"/);
    assert.match(html, /predmet-mech\.webp" alt="" class="cdn-badge-img cdn-badge-item"><span>\+2<\/span>/);
    assert.match(html, /hn-pack-icon hn-pack-tint-cistyk/);
    assert.doesNotMatch(html, /style="/);
    const prize = D.prizeHtml(items[1], h);
    assert.match(prize, /data-cdn-prize="item"/);
    assert.match(prize, /Na stavbu hnízd/);
    assert.match(prize, /Mech 2×/);
    assert.match(D.prizeHtml(items[2], h), /Jen karty do Sbírky/);
    assert.equal(D.ariaOpen(items[1], 1, 4), 'Dárek 2 ze 4: Mech 2×');
    for (const src of [...html.matchAll(/src="([^"]+)"/g)].map(m => m[1])) assert.ok(fs.existsSync(path.join(ROOT, src)), src);
});

test('karta Čistý den od schématu 96: peříčka, předměty v jednom řádku, balíček, tři řádky menší', () => {
    const reward = [{ kind: 'feathers', amount: 15 }, MECH, VIT, SAND];
    assert.equal(Anim.rewardText(reward), '+15 peříček, Mech 2×, Vitamíny a Pískový balíček');
    const html = Anim.rewardHtml(reward);
    assert.match(html, /data-cdn-rewards data-n="3"/);
    assert.match(html, /data-cdn-reward="items"[\s\S]*Do Hnízda[\s\S]*Mech 2×, Vitamíny/);
    assert.match(html, /Balíček: jen karty do Sbírky/);
    assert.match(html, /hn-pack-tint-cistyk/);
    assert.doesNotMatch(html, /style="/);
    // Starší den: beze změny
    assert.doesNotMatch(Anim.rewardHtml([{ kind: 'feathers', amount: 30 }, { kind: 'pack', title: 'Blankytný balíček' }]), /data-n="3"/);
});
