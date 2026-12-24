// Hnízdo, ochrana série a pomůcky v dárku od Mudrlanta (nest-pomucky.js, schéma 105, docs/sovicka/34b-mudrlant.md): druhy, stropy a obrázky
// stejné jako ve hře (conquest.js, rewards.js) i na serveru (supabase/schema.sql), čištění obsahu, samotná pomůcka i balíček věcí,
// věty o plném počtu a zbytku, přijetí bez změny Hnízda a zákaz na Burze.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Conquest = require('../conquest.js');
const Rewards = require('../rewards.js');
const BalicekUi = require('../nest-balicek-ui.js');
const BalickyUi = require('../nest-balicky-ui.js');
const ObsahUi = require('../nest-balicek-obsah-ui.js');
const PomuckyUi = require('../nest-pomucky-ui.js');
const RozbaleniUi = require('../nest-rozbaleni-ui.js');

const ROOT = path.join(__dirname, '..');
const DAY = '2026-12-24';
const GID = '0f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c10';
const player = () => Nest.parse({
    v: Nest.VERSION, seed: 'mudr', start: Nest.addDays(DAY, -100), offer: { n: 0, next: '' }, c: {}, x: {}, g: { 'test|start': { d: Nest.addDays(DAY, -2), f: 50 } }, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'dmudr', play: { d: '', n: 0 }
});
const gift = (payload, extra = {}) => ({ id: GID, key: '', creature: 'mudrlant-0123456789ab', from: 'Mudrlant', to: 'Bobík', system: true, note: '', kind: 'balicek', payload, status: 'sent', ...extra });

test('druhy, názvy, stropy a obrázky sedí s pomůckami ve hře, ochrana série se stropem v odměnách', () => {
    assert.deepEqual(Nest.POMUCKA_IDS.filter(id => id !== 'serie').sort(), Object.keys(Conquest.ITEMS).sort());
    for (const [id, item] of Object.entries(Conquest.ITEMS)) assert.deepEqual([Nest.POMUCKY[id].name, Nest.POMUCKY[id].max, Nest.POMUCKY[id].art], [item.name, item.max, item.art], id);
    assert.equal(Nest.POMUCKY.serie.max, Rewards.MAX_FREEZES);
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    for (const id of Nest.POMUCKA_IDS) {
        assert.ok(fs.existsSync(path.join(ROOT, Nest.pomuckaArt(id))), id);
        assert.ok(sw.includes(`'${Nest.POMUCKY[id].art}'`), `${id} v mezipaměti`);
        assert.ok(Nest.pomuckaGroup(id), id);
        assert.doesNotMatch(Nest.POMUCKY[id].what, /…|\.\.\.|;/);
        assert.ok(Nest.POMUCKY[id].what.length <= 50, id);
    }
});

test('obsah u: jen známé druhy a počty do stropu, jinak balíček nejde přečíst a počká', () => {
    assert.deepEqual(Nest.cleanPomucky({ fifty: 2, serie: 1 }), { serie: 1, fifty: 2 });
    assert.deepEqual(Nest.cleanPomucky(undefined), {});
    for (const bad of [null, [], 'x', { fifty: 3 }, { fifty: 0 }, { fifty: 1.5 }, { fifty: '1' }, { nic: 1 }, { serie: 3 }, { toString: 1 }]) assert.equal(Nest.cleanPomucky(bad), null, JSON.stringify(bad));
    assert.deepEqual(Nest.boxBuild({ u: { fifty: 2 } }).payload, { v: 4, b: { u: { fifty: 2 } } });
    assert.deepEqual(Nest.boxBuild({ f: 10, u: { serie: 1 } }).payload, { v: 4, b: { f: 10, u: { serie: 1 } } });
    assert.equal(Nest.boxBuild({ f: 10, u: {} }).payload.v, 1, 'bez pomůcek zůstává starší verze');
    assert.equal(Nest.boxOf({ v: 4, b: { u: { nova_vec: 1 } } }), null, 'druh z novější aplikace');
    assert.equal(Nest.boxOf({ v: 3, b: { f: 5, u: { fifty: 1 } } }).u, undefined, 'starší verze pomůcky nemá');
    // Zbytek přijatého balíčku zůstává ve verzi 4 i bez pomůcek
    assert.equal(Nest.boxOf({ v: 4, b: { f: 10 } }).f, 10);
    assert.equal(Nest.boxText(Nest.boxOf({ v: 4, b: { f: 10, u: { serie: 2, fifty: 2, heart: 1 } } })), '2 ochrany série, 3 pomůcky a 10 peříček');
});

test('přidání pomůcky: počet roste do stropu, dál věta proč', () => {
    let r = Nest.pomuckaAdd({}, 'fifty');
    r = Nest.pomuckaAdd(r.u, 'fifty');
    assert.deepEqual([r.u, r.error], [{ fifty: 2 }, '']);
    r = Nest.pomuckaAdd(r.u, 'fifty');
    assert.deepEqual([r.u, r.error], [{ fifty: 2 }, '50/50: víc než 2 hráč mít nemůže.']);
    assert.deepEqual(Nest.pomuckaAdd({ serie: 1 }, 'nic').u, { serie: 1 });
});

test('samotná pomůcka: název podle sebe s počtem, s čímkoli navíc zase balíček', () => {
    const one = Nest.mudrlantGift({ kind: 'pomucka', pom: 'serie', pn: 1 }, DAY);
    assert.deepEqual([one.kind, one.payload], ['balicek', { v: 4, b: { u: { serie: 1 } } }]);
    assert.deepEqual(Nest.mudrlantGift({ kind: 'pomucka', pom: 'revive', pn: 9 }, DAY).payload.b, { u: { revive: 3 } }, 'počet do stropu');
    assert.deepEqual(Nest.mudrlantGift({ kind: 'pomucka', pom: 'nic', pn: 'x' }, DAY).payload.b, { u: { serie: 1 } });
    const view = Nest.giftRowView(gift({ v: 4, b: { u: { fifty: 2 } } }));
    assert.deepEqual([view.kind, view.pomucka, view.n, view.title, view.text], ['balicek', 'fifty', 2, '50/50 2×', 'Dobývání']);
    assert.equal(Nest.giftRowView(gift({ v: 4, b: { u: { serie: 1 } } })).title, 'Ochrana série');
    for (const b of [{ u: { fifty: 1, heart: 1 } }, { f: 5, u: { fifty: 1 } }]) assert.deepEqual([Nest.giftRowView(gift({ v: 4, b })).pomucka, Nest.giftRowView(gift({ v: 4, b })).title], [undefined, 'Balíček od Mudrlanta']);
});

test('přijetí: pomůcky ukáže rozbalení, Hnízdo se kvůli nim nemění a podruhé nic nepřibude', () => {
    const only = Nest.giftRowIn(player(), gift({ v: 4, b: { u: { serie: 1 } } }, { status: 'claimed' }), DAY, 1766500000000);
    assert.equal(only.ok, true);
    assert.deepEqual(only.got.u, { serie: 1 });
    assert.equal(Nest.balance(only.state).feathers, 50);
    const mixed = Nest.giftRowIn(player(), gift({ v: 4, b: { f: 10, u: { fifty: 2 } } }, { status: 'claimed' }), DAY, 1766500000000);
    assert.deepEqual([mixed.got.f, mixed.got.u, Nest.balance(mixed.state).feathers], [10, { fifty: 2 }, 60]);
    const again = Nest.giftRowIn(mixed.state, gift({ v: 4, b: { f: 10, u: { fifty: 2 } } }, { status: 'claimed' }), DAY, 1766500000000);
    assert.deepEqual([again.fresh, Nest.balance(again.state).feathers], [false, 60]);
});

test('Burza: balíček s pomůckou se jako nabídka neukáže', () => {
    assert.equal(Nest.marketView({ v: 4, b: { f: 5, u: { fifty: 1 } } }, 'balicek'), null);
    assert.ok(Nest.marketView({ v: 1, b: { f: 5 } }, 'balicek'));
});

test('věty: proč dárek čeká, co se nevešlo a kde přijaté pomůcky jsou', () => {
    assert.equal(Nest.pomuckyWait({ serie: 1 }), 'Ochrana série: máš plný počet (2). Dárek počká, až se nějaká použije.');
    assert.equal(Nest.pomuckyWait({ attempt: 1 }), 'Další pokus: jednu takovou pomůcku už máš a víc mít nejde. Dárek počká, až ji použiješ.');
    assert.equal(Nest.pomuckyWait({ fifty: 1, heart: 1 }), 'Pomůcky máš plné. Dárek počká, až nějakou použiješ.');
    assert.equal(Nest.pomuckyWait({ serie: 1, heart: 1 }), 'Pomůcky i ochrany série máš plné. Dárek počká, až se nějaká použije.');
    assert.equal(Nest.pomuckyWait({}), '');
    assert.equal(Nest.pomuckyLeft({ serie: 1 }), 'Ochrana série se nevejde, máš plný počet. Počká na tebe v Dárcích.');
    assert.equal(Nest.pomuckyLeft({ fifty: 2 }), '50/50 2× se nevejde, máš plný počet. Počká na tebe v Dárcích.');
    assert.equal(Nest.pomuckyLeft({ fifty: 2, heart: 1 }), '3 pomůcky se nevejdou, máš plný počet. Počkají na tebe v Dárcích.');
    assert.equal(Nest.pomuckyLeft(null), '');
    assert.deepEqual(Nest.pomuckyWhere({ serie: 1, fifty: 2 }), ['ochrana série už hlídá tvoji sérii', 'pomůcky jsou připravené do hry']);
    const all = Nest.POMUCKA_IDS.flatMap(id => [Nest.pomuckyWait({ [id]: 1 }), Nest.pomuckyLeft({ [id]: 1 }), ...Nest.pomuckyWhere({ [id]: 1 })]);
    for (const text of all) assert.doesNotMatch(text, /…|\.\.\.|;/);
});

test('zbytek dárku: jméno pomůcky, proč čeká a kdy půjde vzít', () => {
    const wait = (u) => { const v = Nest.pomuckyRest(u, true); return [v.art, v.title, v.text]; };
    assert.deepEqual(wait({ attempt: 1 }), ['attempt', 'Další pokus', 'Jednu takovou pomůcku už máš a víc mít nejde. Tahle počká, až tu svou použiješ.']);
    assert.deepEqual(wait({ fifty: 2 }), ['fifty', '50/50 2×', 'Těchto pomůcek máš plný počet (2). Tyhle počkají, až nějakou použiješ.']);
    assert.deepEqual(wait({ serie: 1 }), ['serie', 'Ochrana série', 'Ochrany série máš 2 a víc mít nejde. Tahle počká, až se nějaká použije.']);
    assert.deepEqual(wait({ fifty: 1, heart: 1 }), ['fifty', '2 pomůcky', 'Takových pomůcek máš plný počet. Tyhle počkají, až nějakou použiješ.']);
    assert.equal(Nest.pomuckyRest({ attempt: 1 }, false).text, 'Předtím se nevešla, teď už na ni místo máš.');
    assert.equal(Nest.pomuckyRest({}, true), null);
    for (const id of Nest.POMUCKA_IDS) for (const stuck of [true, false]) assert.doesNotMatch(Object.values(Nest.pomuckyRest({ [id]: 1 }, stuck)).join(' '), /…|\.\.\.|;/);
});

test('zbytek dárku ve schránce: žádné překvapení ani Odmítnout, Přijmout až s volným místem', () => {
    const row = gift({ v: 4, b: { u: { attempt: 1 } } }, { rest: true, stuck: true, full: { attempt: 1 }, system: true, note: 'Pro tebe' });
    const waits = PomuckyUi.restHtml(h, row, '<button data-gift-claim></button>');
    assert.match(waits, /data-gift-rest/);
    assert.doesNotMatch(waits, /data-gift-claim|Odmítnout|překvap|po rozbalení/);
    assert.match(text(waits), /^Další pokus Zbytek rozbaleného dárku od Mudrlanta Čtvrtý pokus na Bosse týdne\. Jednu takovou/);
    clean(waits);
    assert.match(PomuckyUi.restHtml(h, { ...row, stuck: false }, '<button data-gift-claim></button>'), /data-gift-claim/);
    assert.deepEqual([PomuckyUi.isRest(row), PomuckyUi.isRest({ ...row, rest: undefined }), PomuckyUi.isRest(null)], [true, false, false]);
    assert.equal(PomuckyUi.restHtml(h, { ...row, payload: null }), '');
});

// ----- HTML: rozbalení, seznam obsahu, věta ve schránce -----
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const h = {
    esc, img: (src, cls) => `<img src="${src}" class="${cls}">`, feather: () => '<img src="pericko">', BTN: 'btn', BTN_SOFT: 'soft', Nest, BalicekUi, BalickyUi, PomuckyUi,
    thumb: () => '<span data-thumb></span>', cardThumb: () => '<span data-card></span>', styleName: (s) => s
};
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const clean = (html) => { assert.doesNotMatch(html, /style="/); assert.doesNotMatch(text(html), /…|\.\.\./); };

test('rozbalení: samotná pomůcka velká se jménem a účinkem, v balíčku dlaždice s počtem, zbytek věta', () => {
    const solo = RozbaleniUi.revealHtml(h, { kind: 'balicek', got: { f: 0, i: {}, u: { serie: 2 } } });
    assert.match(solo, /data-box-tool="serie"/);
    assert.doesNotMatch(solo, /data-box-tiles|data-box-left/);
    assert.match(text(solo), /2× Ochrana série Zachrání sérii, když jeden den vynecháš\. .*hlídají tvoji sérii/);
    clean(solo);
    const mixed = RozbaleniUi.revealHtml(h, { kind: 'balicek', box: { f: 5, i: {}, u: { fifty: 1 } }, got: { f: 5, i: {}, u: { fifty: 1 } }, left: { serie: 1 } });
    assert.match(mixed, /data-box-tiles/);
    assert.match(mixed, /data-box-tool="fifty"/);
    assert.match(text(mixed), /Ochrana série se nevejde, máš plný počet\. Počká na tebe v Dárcích\./);
    clean(mixed);
    // Balíček karet s pomůckou už není samotný balíček karet
    assert.match(RozbaleniUi.revealHtml(h, { kind: 'balicek', got: { f: 0, i: {}, p: [{ key: 'liga|dar-1-0', t: 'liga' }], u: { fifty: 1 } } }), /data-box-tiles/);
});

test('schránka: místo Přijmout věta jen u dárku, ze kterého se teď nevejde nic', () => {
    assert.match(text(PomuckyUi.waitHtml(h, { stuck: true, full: { serie: 1 } })), /máš plný počet \(2\)/);
    for (const row of [null, {}, { full: { serie: 1 }, stuck: false }, { stuck: true, full: {} }]) assert.equal(PomuckyUi.waitHtml(h, row), '');
    clean(PomuckyUi.waitHtml(h, { stuck: true, full: { fifty: 1, heart: 1 } }));
});

test('záložky skládačky: Pomůcky jen u dárku, na Burze ne', () => {
    const box = { f: 5, i: {}, e: [], k: [], p: [], t: [], u: { serie: 1, fifty: 2 } };
    const gifts = BalicekUi.tabsHtml(h, box, 'u');
    assert.match(text(gifts), /Pomůcky 3/);
    assert.doesNotMatch(text(BalicekUi.tabsHtml(h, { ...box, u: {} }, 'i', true)), /Pomůcky/);
    assert.ok(ObsahUi);
});
