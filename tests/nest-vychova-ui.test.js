'use strict';
// Výchova na obrazovkách (docs/sovicka/135-vychova-a-predmety.md, oddíl 135.6): štítky, výchova v profilu, volba u dospělých tvorů,
// oznámení a jednorázové věty. Prohlížečový test je tests/e2e-vychova.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Ui = require('../nest-vychova-ui.js');
const Zasoba = require('../nest-zasoba-ui.js');

const D0 = '2027-01-01';
const ago = (n) => Nest.addDays(D0, -n);
const one = (over = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(120), hatched: ago(110), gn: 20, name: 'Pírko', w: 'nest', at: 1, ...over });
const grown = (over = {}) => one({ gn: 70, adult: ago(10), w: 'forest', ...over });
const stateOf = (c, more = {}) => Nest.parse({ v: Nest.VERSION, start: ago(150), dev: 'aa', seed: 'semeno', g: { zasoba: { d: D0, i: {}, f: 100 } }, c, ...more });
const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
// Slovo „tělo“ hráč nikde neuvidí (přání uživatele 27. 12. 2026): píše se rovnou útok a výdrž
const BODY_WORD = /(?<!\p{L})těl(o|a|u|em|e|esn\p{L}*)(?!\p{L})/iu;
const clean = (html, label) => { assert.doesNotMatch(html, / style=|…|\.\.\.|undefined|null|NaN/, label); assert.doesNotMatch(html, BODY_WORD, label); };
const SKILLS = ['r', 'l', 's', 'p', 'b', 'c'];
const KEYS = ['a', 'h', ...SKILLS];
const viewOf = (over) => { const s = stateOf({ t1: one(over) }); return Nest.vychovaOf(s.c.t1, 't1'); };

test('štítek: ikona i slovo, stejný klíč má všude stejnou barvu a obrázek, v tmavém režimu taky', () => {
    const css = fs.readFileSync(path.join(__dirname, '../src/input.css'), 'utf8');
    for (const k of KEYS) {
        const html = Ui.chipHtml(k);
        const src = html.match(/src="([^"]+)"/)[1];
        assert.ok(fs.existsSync(path.join(__dirname, '..', src)), src);
        assert.match(plain(html), /^(Posílí|Učí) \S+$/);
        assert.match(html, new RegExp(`vy-${k}"`));
        assert.equal((css.match(new RegExp(`\\.vy-${k} \\{ --vy:`, 'g')) || []).length, 2, `${k}: barva světle i tmavě`);
        clean(html, k);
    }
    assert.equal(Ui.chipHtml(''), '');
    assert.equal(Ui.keyOf(null), '');
    assert.equal(Ui.keyOf({ t: 'a' }), 'a');
    assert.equal(Ui.keyOf({ s: 'l' }), 'l');
});

test('Zásoba a Tržnice: každé jídlo a hračka řekne, co dělá, ať je doma kdokoli', () => {
    for (const id of Nest.ITEM_IDS) {
        const text = Zasoba.purpose(Nest, id);
        const says = Ui.purpose(id);
        if (says) assert.ok(text.includes(says), `${id}: ${text}`);
        else assert.doesNotMatch(text, /posílí (útok|výdrž)|Učí schopnost/, id);
    }
    assert.equal(Ui.purpose('maso'), 'V Karetním duelu posílí útok.');
    assert.equal(Ui.purpose('siska'), 'Učí schopnost Lov do Karetního duelu.');
    assert.equal(Ui.purpose('koupel'), '');
});

test('profil rostoucího tvora: posuvník, dny, co by získal teď a z čeho se schopnost učí', () => {
    const v = viewOf({ vc: { [ago(3)]: 'ar', [ago(2)]: 'al', [ago(1)]: 'hl' } });
    const { growing, settled } = Ui.panels(v, { texts: Ui.textsOf(null, 'sycek') });
    assert.equal(settled, '');
    clean(growing, 'mládě');
    const words = plain(growing);
    assert.match(words, /Útok, nebo výdrž rozhodne se za 29 dní Výdrž 1 den 2 dny Útok rostliny, semínka, sušenky maso, ryby, hmyz /);
    assert.match(words, /výdrž o 2 obojí o 1 útok o 2 Co posílíš aspoň ve dvou třetinách dnů, bude v duelu o 2 vyšší\. Jinak bude obojí vyšší o 1\. Teď by tvor získal o 2 vyšší útok ?\./);
    assert.doesNotMatch(words, /hodí/);
    assert.match(words, /Schopnost do duelu rozhodne se za 50 dní Rychlost hráno 1 den Lov hráno 2 dny Uspávání hráno 0 dní Pomoc hráno 0 dní Ochrana hráno 0 dní Léčení hráno 0 dní/);
    assert.match(words, /Lov v duelu: Když tvora zahraješ po správné odpovědi, tvor soupeře s nejvyšším útokem ztratí 1 výdrž\. Učí ji: Peříčko na proutku, Šiška, Papírový drak nebo Schovaný poklad\. Získá tu, kterou se učí nejvíc dní ?, zatím vede Lov ?\./);
    assert.match(growing, /data-vychova-skill="l" aria-pressed="true"/);
    assert.equal((growing.match(/aria-pressed="true"/g) || []).length, 1);
    // Jezdec je vždy celý v pásmu, které zatím platí, a uvnitř pásma se s dny posouvá
    const bands = { h: [5, 28], V: [39, 61], a: [72, 95] };
    for (let a = 0; a <= 20; a++) for (let h = a ? 0 : 1; h <= 20; h++) {
        const t = a >= 2 * h ? 'a' : h >= 2 * a ? 'h' : 'V';
        const at = Ui.bodyAt({ h, a });
        assert.ok(at >= bands[t][0] && at <= bands[t][1], `${a} : ${h} = ${at}`);
        assert.ok(Ui.bodyAt({ h, a: a + 1 }) >= at, `${a} : ${h}`);
    }
    assert.equal(Ui.bodyAt({ h: 3, a: 3 }), 50);
    const even = Ui.panels(viewOf({ vc: { [ago(3)]: 'a.', [ago(2)]: 'h.' } })).growing;
    assert.match(plain(even), /Teď by tvor získal o 1 vyšší útok i výdrž ?\./);
    assert.match(even, /vy-band-V vy-band-on/);
    assert.equal((even.match(/vy-band-on/g) || []).length, 1);
    // Bez dnů nic nevede: žádný jezdec ani zvýrazněné pásmo
    const none = Ui.panels(viewOf({})).growing;
    assert.match(plain(none), /Bez těchto jídel získá o 2 vyšší výdrž ?\./);
    assert.doesNotMatch(none, /vy-pin|vy-band-on|vy-band-now/);
});

// Každý text výchovy v profilu řekne, co se rozhoduje, čím to hráč ovlivní, kdy se to rozhodne a co to v duelu udělá (přání uživatele 27. 12. 2026)
test('hráč bez znalosti pravidel: základ je vidět i na nízkém displeji, povaha i bez povahy', () => {
    const low = (html) => { let out = html; for (let was = ''; was !== out;) { was = out; out = out.replace(/<span class="hn-pf-hide-short">(?:(?!<span)[^])*?<\/span>/g, ''); } return plain(out); };
    for (const over of [{}, { gn: 2 }, { gn: 30 }, { vc: { [ago(1)]: 'as' } }, { gn: 55, vy: { t: 'h' } }, { gn: 55, vy: { t: 'h' }, vc: { [ago(1)]: '.p' } }]) {
        const v = viewOf(over);
        const p = Ui.panels(v);
        clean(p.growing, JSON.stringify(over));
        const words = low(p.growing);
        if (v.phase < 4) {
            assert.match(words, /Útok, nebo výdrž rozhodne se za \d+ (den|dny|dní)/);
            for (const k of ['a', 'h']) assert.ok(words.includes(Nest.BODY_INFO[k].from), 'jídlo, které útok nebo výdrž zvýší');
            assert.match(words, /Co posílíš aspoň ve dvou třetinách dnů, bude v duelu o 2 vyšší\. Jinak bude obojí vyšší o 1\./);
        }
        assert.match(words, /Schopnost do duelu rozhodne se za \d+ (den|dny|dní).*Získá tu, kterou se učí nejvíc dní\./);
        if (v.nature) assert.match(words, v.s ? new RegExp(`Bez hraní bude mít podle povahy ${Nest.SKILL_INFO[v.s].name} ?\\.`) : /Bez hraní ji určí povaha\./);
        if (v.s) assert.match(words, new RegExp(`${Nest.SKILL_INFO[v.s].name} v duelu: Když tvora zahraješ po správné odpovědi, .+\\. Učí ji: ${Nest.SKILL_INFO[v.s].from}\\. Získá tu`));
        else assert.match(words, /Klepni na schopnost a uvidíš, která hračka ji učí a co v duelu udělá\. Získá tu/);
    }
});

test('holátko bez povahy a skloňování dnů', () => {
    const v = viewOf({ gn: 2 });
    const words = plain(Ui.panels(v).growing);
    assert.match(words, /Jinak bude obojí vyšší o 1\. Bez těchto jídel získá o 2 vyšší výdrž ?\./);
    assert.match(words, /Klepni na schopnost a uvidíš, která hračka ji učí a co v duelu udělá\. Získá tu, kterou se učí nejvíc dní\..*Bez hraní ji určí povaha\./);
    assert.doesNotMatch(Ui.panels(v).growing, /aria-pressed="true"/);
    assert.equal(Ui.summary(v), 'Teprve se rozhodne');
    assert.match(plain(Ui.panels(viewOf({ gn: 48 })).growing), /rozhodne se za 1 den/);
    assert.match(plain(Ui.panels(viewOf({ gn: 47 })).growing), /rozhodne se za 2 dny/);
});

test('ustálený a dospívající tvor: co má a co to v duelu dělá, dospívající se dál učí schopnost', () => {
    const teen = Ui.panels(viewOf({ gn: 55, vy: { t: 'a' }, vc: { [ago(1)]: '.r' } }));
    assert.match(plain(teen.settled), /^Posílený útok: o 2 vyšší\.$/);
    assert.match(teen.growing, /data-vychova-skills="r"/);
    assert.doesNotMatch(teen.growing, /data-vychova-body/);
    const v = Nest.vychovaOf(stateOf({ t1: grown({ vy: { t: 'h', s: 'p' } }) }).c.t1, 't1');
    const adult = Ui.panels(v);
    assert.equal(adult.growing, '');
    assert.match(plain(adult.settled), /^Posílená výdrž: o 2 vyšší, a když tvora zahraješ po správné odpovědi, o 4\. Schopnost Pomoc: když tvora zahraješ po správné odpovědi, /);
    assert.equal(Ui.summary(v), 'Vyšší výdrž a schopnost Pomoc');
    const even = viewOf({ gn: 55, vy: { t: 'V' }, vc: { [ago(1)]: '.r' } });
    assert.equal(Ui.summary(even), 'Vyšší útok i výdrž, zatím vede Rychlost');
    assert.match(plain(Ui.panels(even).settled), /^Posílený útok i výdrž: o 1 vyšší, a když tvora zahraješ po správné odpovědi, tvůj hrdina dostane 1 výdrž\.$/);
    assert.equal(Ui.summary(viewOf({ gn: 55, vy: { t: 'a' }, vc: { [ago(1)]: '.r' } })), 'Vyšší útok, zatím vede Rychlost');
});

test('věty z duelu mají přednost před záložními, bez duelu platí tabulka z oddílu 135.1', () => {
    const T = { bodyText: (k) => `síla ${k}`, skillText: (k, sp) => `schopnost ${k} druhu ${sp}` };
    const texts = Ui.textsOf(T, 'kalous');
    assert.equal(texts.body('h'), 'Síla h.');
    assert.equal(texts.skill('r'), 'Schopnost r druhu kalous.');
    // Volba nabídne všechny tři možnosti a neradí, co je lepší
    const wait = Nest.vychovaOf(stateOf({ t1: grown() }).c.t1, 't1');
    const ask = (t) => plain(Ui.choiceHtml({ id: 't1', v: wait, name: 'Ája', species: 'Kalous', pic: '', at: 1, total: 1, left: 1, pick: { t: 'a', s: 'p' }, texts: t }, { BTN: 'b', BTN_SOFT: 's' }));
    assert.match(ask(texts), /Vyšší výdrž, útok, nebo obojí\? Výdrž o 2 vyšší Obojí o 1 vyšší Útok o 2 vyšší Útok: síla a\. Schopnost po správné odpovědi /);
    assert.doesNotMatch(ask(texts) + ask(Ui.PLAIN), /hodí/);
    for (const k of ['a', 'h', 'V']) assert.equal(Ui.PLAIN.body(k), Ui.BODY_FX[k]);
    for (const k of SKILLS) assert.ok(Ui.SKILL_FX[k] && Ui.PLAIN.skill(k) === Ui.SKILL_FX[k], k);
    // Krátké znění do dlaždice volby říká totéž, čím začíná celá věta
    for (const k of ['a', 'h', 'V']) assert.ok(Ui.BODY_FX[k].includes(Ui.BODY_SHORT[k]), k);
    // V prohlížeči se skripty spouštějí v pořadí index.html: kdo modul potřebuje hned při načtení, je až za ním
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
    const at = (name) => html.indexOf(`src="${name}"`);
    assert.ok(at('nest.js') > 0 && at('nest.js') < at('nest-vychova-ui.js'));
    for (const name of ['nest-sbirka-ui.js', 'nest-duel-ui.js', 'nest-ui.js']) assert.ok(at('nest-vychova-ui.js') < at(name), name);
    // Nic z Hnízda nesmí čekat na skripty duelu
    const source = fs.readFileSync(path.join(__dirname, '../nest-vychova-ui.js'), 'utf8');
    assert.doesNotMatch(source, /require\('\.\/duel|root\.MudrlantDuel/);
});

test('řádek O tvorovi: volba, cesta na záložku Duel, jen text bez duelu a na Burze', () => {
    const v = viewOf({ vc: { [ago(1)]: 'ar' } });
    assert.match(Ui.aboutRow(v, { duel: true }), /^<button[^>]*data-profile-vychova="duel"/);
    assert.match(plain(Ui.aboutRow(v, { duel: true })), /^Výchova do duelu Zatím vede útok a Rychlost$/);
    // Na nízkém displeji řádek ustoupí jen tam, kde je záložka Duel
    assert.match(Ui.aboutRow(v, { duel: true }), /hn-pf-hide-short/);
    assert.doesNotMatch(Ui.aboutRow(v), /hn-pf-hide-short/);
    assert.match(Ui.aboutRow(v), /^<div data-profile-vychova=""/);
    const wait = Nest.vychovaOf(stateOf({ t1: grown() }).c.t1, 't1');
    assert.match(plain(Ui.aboutRow(wait)), /^Výchova do duelu Posílení i schopnost vybereš ty Vybrat$/);
    assert.match(plain(Ui.aboutRow(wait, { masc: false })), /Posílení i schopnost vybereš ty Vybrat$/);
    assert.match(plain(Ui.aboutRow(wait, { ro: true })), /^Výchova do duelu Půjde ještě jednou vybrat$/);
    assert.match(Ui.aboutRow(wait), /^<button[^>]*data-profile-vychova="volba"/);
    assert.doesNotMatch(Ui.aboutRow(wait, { ro: true, duel: true }), /<button|Vybrat/);
    assert.equal(Ui.aboutRow(null), '');
});

// Uživatel nepochopil, proč si vybírá, když se to má určit krmením: každé místo s volbou říká důvod (přání uživatele 27. 12. 2026)
test('jednorázová volba řekne proč: tvor vyrostl dřív, než byla ve hře výchova, u ostatních rozhoduje jídlo a hraní', () => {
    const waits = (over) => Nest.vychovaOf(stateOf({ t1: grown(over) }).c.t1, 't1');
    const both = waits({});
    const teen = viewOf({ gn: 55 });
    const skill = waits({ vy: { t: 'a' } });
    const REASON = [
        [both, 'Vyrostl dřív, než byla ve hře výchova, proto mu posílení i schopnost jednou vybereš. U ostatních rozhoduje jídlo a hraní.', 'Vyrostla dřív, než byla ve hře výchova, proto jí posílení i schopnost jednou vybereš. U ostatních rozhoduje jídlo a hraní.'],
        [teen, 'Dospíval dřív, než byla ve hře výchova, proto mu posílení jednou vybereš. U ostatních rozhoduje jídlo.', 'Dospívala dřív, než byla ve hře výchova, proto jí posílení jednou vybereš. U ostatních rozhoduje jídlo.'],
        [skill, 'Schopnost se hraním naučit nestihl, proto ji jednou vybereš. U ostatních rozhoduje hraní.', 'Schopnost se hraním naučit nestihla, proto ji jednou vybereš. U ostatních rozhoduje hraní.']
    ];
    for (const [v, him, her] of REASON) for (const [masc, text] of [[true, him], [false, her]]) {
        assert.ok(plain(Ui.panels(v, { masc }).settled).includes(`${text} Vybrat`), text);
        const html = Ui.choiceHtml({ id: 't1', v, masc, name: 'Ája', species: 'Kalous', pic: '', at: 1, total: 1, left: 1, pick: { t: 'a', s: 'p' }, texts: Ui.PLAIN }, { BTN: 'b', BTN_SOFT: 's' });
        assert.ok(plain(html).includes(text), text);
        assert.match(plain(html), /Volba je napořád\./);
        clean(html, text);
    }
    assert.match(plain(Ui.panels(both, { ro: true, masc: false }).settled), /Vyrostla dřív, než byla ve hře výchova, proto to půjde ještě jednou změnit\.$/);
    // S Bylinkou zapomnění vybírá hráč z jiného důvodu, tenhle by tam nebyl pravda
    const herb = Ui.choiceHtml({ id: 't1', name: 'Ája', species: 'Kalous', pic: '', total: 1, left: 1, pick: { t: 'a', s: 'p' }, texts: Ui.PLAIN, forget: { t: 'a', s: 'p' } }, { BTN: 'b', BTN_SOFT: 's' });
    assert.doesNotMatch(plain(herb), /výchova začala|napořád/);
    assert.equal((herb.match(/data-vychova-pick="s:/g) || []).length, SKILLS.length);
});

test('oznámení: tělo, schopnost, obojí, nic', () => {
    assert.equal(Ui.newsText('Pírko', { t: 'a', s: '' }), 'Pírko má v Karetním duelu o 2 vyšší útok.');
    assert.equal(Ui.newsText('Pírko', { t: 'V', s: 'l' }), 'Pírko má v Karetním duelu o 1 vyšší útok i výdrž a schopnost Lov.');
    assert.equal(Ui.newsText('Pírko', { t: '', s: 'l' }), 'Pírko má v Karetním duelu schopnost Lov.');
    assert.equal(Ui.newsText('Pírko', { t: 'h', s: 'p' }), 'Pírko má v Karetním duelu o 2 vyšší výdrž a schopnost Pomoc.');
    assert.equal(Ui.newsText('Pírko', { t: '', s: '' }), '');
});

// ----- Ovladač bez prohlížeče: okno a bublina jsou jen záznam -----
const setup = (state) => {
    const log = { dialogs: [], said: [], toasts: [], closed: 0, saves: 0 };
    let now = state;
    const ctx = {
        BTN: 'b', BTN_SOFT: 's', ROW: 'r', Nest, today: () => D0, load: () => now, save: (s) => { now = Nest.parse(JSON.parse(JSON.stringify(s))); log.saves += 1; },
        dialog: (title, html, onClick) => { log.dialogs.push({ title, html, onClick }); return null; }, step: () => {}, thumb: () => '<i></i>', busy: () => false, here: () => 'nest', isHome: () => true,
        pruvodce: { pending: () => false }, bublina: { say: (text) => log.said.push(text), shown: '' },
        deps: { closeDialog: () => { log.closed += 1; }, showToast: (text) => log.toasts.push(text), renderIcons: () => {} }
    };
    const ui = Ui.create(ctx);
    const last = () => log.dialogs[log.dialogs.length - 1];
    // Klepnutí na prvek podle selektoru: closest vrátí jen ten jeden
    const tap = (sel, dataset = {}) => last().onClick({ target: { closest: (q) => (q === sel ? { dataset, closest: () => ({ querySelectorAll: () => [], querySelector: () => null }) } : null) } });
    return { log, ui, last, tap, get state() { return now; } };
};

test('volba: tvor po tvorovi, napořád, dospívající jen tělo, na konci nikdo nečeká', () => {
    const h = setup(stateOf({ t1: grown({ name: 'Ája' }), t2: grown({ name: 'Bob', sp: 'kalous' }), t3: one({ gn: 55, name: 'Cilka' }) }));
    h.ui.open();
    const names = [];
    for (let i = 1; i <= 3; i++) {
        const { html, title } = h.last();
        clean(html, `okno ${i}`);
        assert.equal(title, 'Výchova do duelu');
        assert.match(plain(html), new RegExp(`${i} z 3`));
        assert.match(plain(html), /Volba je napořád\./);
        assert.match(plain(html), i < 3 ? /Potvrdit a další/ : /Nechat na později Potvrdit$/);
        names.push(plain(html).split(' ')[0]);
        assert.equal(/data-vychova-pick="s:/.test(html), names[i - 1] !== 'Cilka', 'dospívající vybírá jen tělo');
        // Vždy je předvybrané tělo i schopnost, jde rovnou potvrdit
        assert.equal((html.match(/aria-pressed="true"/g) || []).length, names[i - 1] === 'Cilka' ? 1 : 2);
        h.tap('[data-vychova-pick]', { vychovaPick: 't:a' });
        h.tap('[data-vychova-yes]');
    }
    assert.deepEqual([...names].sort(), ['Bob', 'Cilka', 'Ája'].sort());
    assert.equal(names[0], 'Cilka', 'kdo je doma, jde první');
    assert.deepEqual(Nest.vychovaWaiting(h.state), []);
    for (const id of ['t1', 't2', 't3']) {
        assert.equal(h.state.c[id].vy.t, 'a', id);
        assert.deepEqual(Nest.vychovaNews(h.state.c[id]), { t: '', s: '' }, 'co hráč vybral, se mu neoznamuje');
    }
    assert.equal(h.state.c.t3.vy.s, undefined);
    assert.equal(h.log.closed, 1);
    assert.equal(h.log.toasts.length, 1);
});

test('volba: věta pod schopnostmi říká, co dělá ta vybraná, a celé okno mluví o tvorovi v jednom rodě', () => {
    const Texty = require('../duel-texty.js');
    const v = { tWait: true, sWait: true };
    const html = (sp, masc, s) => Ui.choiceHtml({ id: 't1', v, masc, name: 'Ája', species: 'Kalous', pic: '', at: 1, total: 1, left: 1, pick: { t: 'a', s }, texts: Ui.textsOf(Texty, sp, masc) }, { BTN: 'b', BTN_SOFT: 's' });
    const said = (text) => plain(text.match(/data-vychova-said role[^>]*>(.*?)<\/p>/)[1]);
    assert.equal(said(html('kalous', false, 'b')), 'Ochrana: štít jí v příštím tahu soupeře jednou zachrání až 3 výdrže.');
    assert.equal(said(html('palena', true, 'b')), 'Ochrana: štít mu v příštím tahu soupeře jednou zachrání až 3 výdrže.');
    assert.equal(said(html('kalous', true, 'c')), 'Léčení: vrátí tvému hrdinovi 2 výdrže.');
    assert.match(plain(html('kalous', false, 'p')), /Vyrostla dřív.*Štít jí v příštím/);
    const saidT = (t) => plain(Ui.choiceHtml({ id: 't1', v, masc: false, name: 'Ája', species: 'Kalous', pic: '', at: 1, total: 1, left: 1, pick: { t, s: 'r' }, texts: Ui.textsOf(Texty, 'kalous', false) }, { BTN: 'b', BTN_SOFT: 's' }).match(/data-vychova-said-t[^>]*>(.*?)<\/p>/)[1]);
    assert.deepEqual(['a', 'h', 'V'].map(saidT), ['Útok: útok o 2 vyšší.', 'Výdrž: výdrž o 2 vyšší, a když ji zahraješ po správné odpovědi, o 4.', 'Obojí: útok i výdrž o 1 vyšší, a když ji zahraješ po správné odpovědi, tvůj hrdina dostane 1 výdrž.']);
    // Bez rodu tvora rod druhu jako na kartě
    assert.match(Ui.textsOf(Texty, 'palena').skill('b'), /^Když ji zahraješ/);
    assert.match(Ui.textsOf(Texty, 'palena', true).skill('b'), /^Když ho zahraješ/);
    // Klepnutí na dlaždici větu vymění na místě
    const h = setup(stateOf({ t1: grown({ name: 'Ája' }) }));
    h.ui.open({ id: 't1' });
    const line = { innerHTML: '' };
    const tile = { dataset: { vychovaPick: 's:c' }, closest: (q) => (q === '.vy-group' ? { querySelector: () => line } : { querySelectorAll: () => [] }) };
    h.last().onClick({ target: { closest: (q) => (q === '[data-vychova-pick]' ? tile : null) } });
    assert.match(plain(line.innerHTML), /^Léčení: vrátí tvému hrdinovi 2 výdrže\.$/);
});

test('volba: nechat na později nic nezapíše, nechat všem zapíše, co mají teď, až po potvrzení', () => {
    const c = {};
    for (let i = 10; i < 40; i++) c[`t${i}`] = grown({ name: `Tvor ${i}` });
    const h = setup(stateOf(c));
    h.ui.open();
    assert.match(plain(h.last().html), /1 z 30/);
    h.tap('[data-vychova-later]');
    assert.equal(h.log.saves, 0);
    assert.equal(h.log.closed, 1);
    h.ui.open();
    const before = Object.fromEntries(Object.keys(h.state.c).map(id => [id, Nest.vychovaOf(h.state.c[id], id)]));
    h.tap('[data-vychova-all]');
    const ask = plain(h.last().html);
    assert.match(ask, /Zbylých 30 tvorů si nechá, co má v Karetním duelu teď: vyšší výdrž a schopnost podle povahy\./);
    assert.match(ask, /Výdrž 30×/);
    assert.match(ask, /napořád/);
    assert.equal(h.log.saves, 0, 'samotné klepnutí nic nezapíše');
    h.tap('[data-vychova-all-no]');
    assert.match(plain(h.last().html), /1 z 30/);
    h.tap('[data-vychova-all]');
    h.tap('[data-vychova-all-yes]');
    assert.deepEqual(Nest.vychovaWaiting(h.state), []);
    for (const id of Object.keys(c)) assert.deepEqual([h.state.c[id].vy.t, h.state.c[id].vy.s], [before[id].t, before[id].s], id);
    assert.equal(h.log.closed, 2);
});

test('volba z profilu: jen ten tvor a zpátky do profilu', () => {
    const h = setup(stateOf({ t1: grown({ name: 'Ája' }), t2: grown({ name: 'Bob' }) }));
    let back = 0;
    h.ui.open({ id: 't2', back: () => { back += 1; } });
    assert.match(plain(h.last().html), /^Bob/);
    assert.doesNotMatch(h.last().html, /data-vychova-all|data-vychova-count/);
    assert.match(h.last().html, /data-vychova-later data-x-back/);
    h.tap('[data-vychova-yes]');
    assert.equal(back, 1);
    assert.equal(h.log.closed, 0);
    assert.deepEqual(Nest.vychovaWaiting(h.state), ['t1']);
});

test('volba na druhém zařízení mezitím: tvor se přeskočí a nic se nepřepíše', () => {
    const h = setup(stateOf({ t1: grown({ name: 'Ája' }), t2: grown({ name: 'Bob' }) }));
    h.ui.open();
    const other = Nest.chooseVychova(h.state, 't1', { t: 'a', s: 's' }).state;
    Object.assign(h.state.c.t1, { vy: other.c.t1.vy });
    h.tap('[data-vychova-pick]', { vychovaPick: 't:h' });
    h.tap('[data-vychova-yes]');
    assert.deepEqual(h.state.c.t1.vy, { t: 'a', s: 's' });
    assert.match(plain(h.last().html), /^Bob/);
});

test('po krmení: poprvé jednou věta Mudrlanta, pak jen štítek, objev a fakt mají přednost', () => {
    const h = setup(stateOf({ t1: one() }));
    assert.equal(h.ui.afterCare(null, false), '', 'kulička nic neučí');
    assert.equal(h.ui.afterCare({ t: 'a' }, true), '', 'při objevu nic');
    assert.deepEqual(h.log.said, []);
    assert.equal(h.ui.afterCare({ t: 'a' }, false), '');
    assert.deepEqual(h.log.said, [Ui.HINT]);
    assert.equal(Nest.hintSeen(h.state, 'vychova'), D0);
    assert.match(h.ui.afterCare({ s: 'l' }, false), /data-vychova-chip="l"[^]*Učí lovu/);
    assert.equal(h.log.said.length, 1);
    assert.doesNotMatch(Ui.HINT, /\+|…|;/);
});

test('připomínka volby v bublině: krátké věty, které se na úzkém displeji vejdou celé', () => {
    const text = (n, c = grown) => { const h = setup(stateOf(Object.fromEntries(Array.from({ length: n }, (_, i) => [`t${i}`, c()])))); return h.ui.waitText(h.state); };
    assert.equal(text(30), '30 tvorů může zesílit do duelu. Vyber jim posílení a schopnost. Najdeš to pod Víc.');
    assert.equal(text(3), '3 tvorové můžou zesílit do duelu. Vyber jim posílení a schopnost. Najdeš to pod Víc.');
    assert.equal(text(2, () => one({ gn: 55 })), '2 tvorové můžou zesílit do duelu. Vyber jim posílení. Najdeš to pod Víc.');
    assert.equal(text(4, () => grown({ vy: { t: 'h' } })), '4 tvorové můžou zesílit do duelu. Vyber jim schopnost. Najdeš to pod Víc.');
    assert.match(text(1), /^\S+ může zesílit do duelu\. Vyber (mu|jí) posílení a schopnost\./);
    for (const n of [2, 5, 30, 99]) for (const line of text(n).match(/[^.]+\./g)) assert.ok(line.trim().length <= 34, line);
});

test('řádek ve Víc jen dokud někdo čeká, se správným tvarem', () => {
    const say = (n) => plain(setup(stateOf(Object.fromEntries(Array.from({ length: n }, (_, i) => [`t${i}`, grown()])))).ui.menuHtml());
    assert.equal(say(0), '');
    assert.match(say(1), /^Výchova do duelu \S+ vyrostl dřív, než byla ve hře výchova\. Vyber mu posílení a schopnost\.$|^Výchova do duelu \S+ vyrostla dřív, než byla ve hře výchova\. Vyber jí posílení a schopnost\.$/);
    assert.equal(say(3), 'Výchova do duelu 3 tvorové vyrostli dřív, než byla ve hře výchova. Vyber jim posílení a schopnost.');
    assert.equal(say(30), 'Výchova do duelu 30 tvorů vyrostlo dřív, než byla ve hře výchova. Vyber jim posílení a schopnost.');
    const teens = (n) => plain(setup(stateOf(Object.fromEntries(Array.from({ length: n }, (_, i) => [`t${i}`, one({ gn: 55 })])))).ui.menuHtml());
    assert.equal(teens(2), 'Výchova do duelu 2 tvorové dospívali dřív, než byla ve hře výchova. Vyber jim posílení.');
});

test('slovo „tělo“ se v žádném textu výchovy hráči neukáže', () => {
    const h = setup(stateOf({ t1: grown({ name: 'Ája' }), t2: grown({ name: 'Bob' }), t3: one({ gn: 55, name: 'Cilka' }), t4: one({ vc: { [ago(1)]: 'ar' }, name: 'Dora' }) }));
    const texts = [Ui.HINT, Ui.TITLE, h.ui.menuHtml(), ...KEYS.map(k => Ui.chipHtml(k)), ...Object.values(Ui.BODY_FX), ...Object.values(Ui.SKILL_FX)];
    for (const id of Nest.ITEM_IDS) texts.push(Ui.purpose(id));
    for (const [id, c] of Object.entries(h.state.c)) {
        const v = Nest.vychovaOf(c, id);
        for (const ro of [true, false]) { const p = Ui.panels(v, { ro }); texts.push(p.settled, p.growing, Ui.aboutRow(v, { ro, duel: true })); }
    }
    for (const t of ['a', 'h', 'V', '']) for (const s of ['r', '']) texts.push(Ui.newsText('Pírko', { t, s }));
    for (const info of [...Object.values(Nest.BODY_INFO), ...Object.values(Nest.SKILL_INFO)]) texts.push(...Object.values(info));
    // Okna volby i potvrzení, odmítnutá volba a tip
    h.ui.open(); texts.push(h.last().html);
    h.tap('[data-vychova-all]'); texts.push(h.last().html);
    const bad = Nest.chooseVychova(h.state, 't1', {});
    assert.ok(!bad.ok && bad.reason, 'neúplná volba má vysvětlení');
    texts.push(bad.reason, require('../tips.js').BY_ID.get('hnizdo-vychova').text);
    for (const text of texts) assert.doesNotMatch(String(text), BODY_WORD, String(text).slice(0, 80));
    assert.match(Ui.HINT, /^Jídlo posiluje útok, nebo výdrž pro Karetní duel\. Hraní učí schopnost\. Jak na tom tvor je, uvidíš v jeho profilu pod Duel\.$/);
});

test('Bylinka zapomnění: tlačítko jen u hotové výchovy, když ji hráč má, na Burze nikdy', () => {
    const v = Nest.vychovaOf(stateOf({ t1: grown({ vy: { t: 'h', s: 'p' } }) }).c.t1, 't1');
    const { settled } = Ui.panels(v, { forget: true });
    clean(settled, 'řádek s Bylinkou');
    assert.match(plain(settled), /S Bylinkou zapomnění můžeš posílení i schopnost změnit\. Změnit$/);
    assert.match(settled, /data-vychova-forget/);
    for (const opts of [{}, { forget: true, ro: true }]) assert.doesNotMatch(Ui.panels(v, opts).settled, /Bylink|data-vychova-forget/);
    // Dospívající má hotovou jen polovinu, kdo čeká na volbu, Bylinku nepotřebuje
    assert.doesNotMatch(Ui.panels(viewOf({ gn: 55, vy: { t: 'a' }, vc: { [ago(1)]: '.r' } }), { forget: true }).settled, /Bylink/);
    assert.doesNotMatch(Ui.panels(Nest.vychovaOf(stateOf({ t1: grown() }).c.t1, 't1'), { forget: true }).settled, /Bylink/);
});

test('Bylinka zapomnění: spotřebuje se až potvrzením, stejnou volbu nevezme a řekne proč', () => {
    const state = stateOf({ t1: grown({ name: 'Ája', vy: { t: 'h', s: 'p', o: 'ts' } }), t2: grown({ name: 'Bob', vy: { t: 'h', s: 'p', o: 'ts' } }) });
    state.g['test|bylinka'] = { d: ago(1), f: 0, i: { [Nest.FORGET_ITEM]: 1 } };
    const h = setup(Nest.parse(JSON.parse(JSON.stringify(state))));
    const have = () => Nest.balance(h.state).items[Nest.FORGET_ITEM] || 0;
    assert.equal(have(), 1);
    let back = 0;
    const go = () => h.ui.forget({ id: 't1', back: () => { back += 1; } });
    go();
    const { html, title } = h.last();
    clean(html, 'okno Bylinky');
    assert.equal(title, 'Bylinka zapomnění');
    assert.match(plain(html), /Bylinka se spotřebuje, až volbu potvrdíš\. Nechat, jak to je Potvrdit$/);
    assert.doesNotMatch(html, /napořád|data-vychova-all|data-vychova-count/);
    // Předvolené a označené je to, co umí teď
    assert.deepEqual([...html.matchAll(/data-vychova-pick="(\w:\w)" aria-pressed="true"/g)].map(m => m[1]), ['t:h', 's:p']);
    assert.equal((html.match(/data-vychova-now/g) || []).length, 2);
    // Kdo okno zavře, o nic nepřijde
    h.tap('[data-vychova-later]');
    assert.equal(back, 1);
    assert.equal(h.log.saves, 0);
    // Stejná volba: nic se nespotřebuje a okno zůstane s vysvětlením
    go();
    const line = { textContent: '' };
    h.last().onClick({ target: { closest: (q) => (q === '[data-vychova-yes]' ? { closest: () => ({ querySelector: () => line }) } : null) } });
    assert.match(line.textContent, /^Tohle už umí\./);
    assert.equal(h.log.saves, 0);
    assert.equal(back, 1);
    h.tap('[data-vychova-pick]', { vychovaPick: 's:l' });
    h.tap('[data-vychova-yes]');
    assert.deepEqual(h.state.c.t1.vy, { t: 'h', s: 'l', n: 1, o: 'ts' });
    assert.deepEqual(h.state.c.t2.vy, { t: 'h', s: 'p', o: 'ts' });
    assert.equal(have(), 0);
    assert.equal(back, 2);
    assert.equal(h.log.toasts[0], `Hotovo. ${Ui.newsText('Ája', { t: 'h', s: 'l' })}`);
    assert.match(h.log.toasts[0], /výdrž a schopnost Lov\.$/);
    // Bez Bylinky se okno neotevře
    const n = h.log.dialogs.length;
    go();
    assert.equal(h.log.dialogs.length, n);
});
