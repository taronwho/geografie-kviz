// Hnízdo: rod textů o tvorovi = jeho pohlaví (docs/sovicka/37-parovani.md). Nest.isMasc a Nest.sexOf mají jeden zdroj pravdy
// (Nest.creatureSex), takže sameček puštík má „o něj“, „Uspi ho“, „by nosil“, „Naučil se“ a samička ženské tvary. Hýl je vždy
// sameček, slepice vždy samička. Kde je podmětem název druhu (dospělá sova, bydlí dospělý dráček), shoda zůstává podle rodu druhu.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Profile = require('../nest-profile.js');
const TalentUi = require('../nest-talent-ui.js');
const Promena = require('../nest-promena.js');

const DAY = '2026-12-10';
const NOW = 1765400000000;
const ago = (n) => Nest.addDays(DAY, -n);
const young = (sp, extra = {}) => ({
    eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(27), hatched: ago(20), grown: Array.from({ length: 15 }, (_, i) => ago(15 - i)), gn: 7, boost: [],
    done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Zděněk', nameAt: 1, pet: '', w: 'nest', at: 1,
    ln: { [ago(3)]: 'Hlavní město Austrálie je Canberra, ne Sydney.' }, ...extra
});
const adult = (sp, extra = {}) => ({
    eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(90), hatched: ago(83), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {},
    name: 'Les', nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(13), end: '', endDay: '', endCare: '', pe: -1, peAt: 0, col: 'puvodni', ...extra
});
const make = (c) => Nest.parse({
    v: Nest.VERSION, seed: 'rodyseed', start: ago(200), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 50 } }, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
});
const settle = (state) => Nest.settle(state, DAY, NOW).state;
// Id mladého tvora daného druhu s daným pohlavím (pohlaví je pevné podle sériového čísla, to podle semínka a id)
const idOf = (sp, sex) => {
    for (let k = 0; k < 200; k++) if (Nest.sexOf(make({ [`t${k}`]: young(sp) }), `t${k}`) === sex) return `t${k}`;
    throw new Error(`${sp} ${sex}`);
};
const withYoung = (sp, sex) => { const id = idOf(sp, sex); return { id, state: settle(make({ [id]: young(sp) })) }; };

test('isMasc a sexOf: jeden zdroj pravdy, pro tentýž tvor nikdy různý výsledek (s c.no i bez něj)', () => {
    const c = {};
    for (let k = 0; k < 60; k++) c[`a${k}`] = adult(['pustik', 'kalous', 'palena', 'sycek', 'lednacek', 'dracek', 'zelvicka', 'hyl', 'slepice'][k % 9]);
    const raw = make(c);
    const done = settle(raw);
    for (const state of [raw, done]) {
        for (const id of Object.keys(state.c)) {
            const x = state.c[id];
            if (!x.hatched) continue; // vejce (i božské za splněný cíl) pohlaví nemá
            assert.equal(Nest.isMasc(x, state, id), Nest.sexOf(state, id) === 'm', `${id} se stavem`);
            if (x.no) assert.equal(Nest.isMasc(x), Nest.sexOf(state, id) === 'm', `${id} bez stavu`);
        }
    }
    // Po settle má každý vylíhnutý tvor sériové číslo, takže stačí samotný tvor
    const born = Object.keys(done.c).filter(id => done.c[id].hatched);
    for (const id of born) assert.ok(done.c[id].no, id);
    const counts = { m: 0, f: 0 };
    for (const id of born) counts[Nest.sexOf(done, id)]++;
    assert.ok(counts.m > 10 && counts.f > 10, JSON.stringify(counts));
    // Hýl vždy sameček, slepice vždy samička
    for (let k = 0; k < 20; k++) {
        assert.equal(Nest.isMasc(adult('hyl', { no: `HYL-26-${'23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[k]}AAA` })), true);
        assert.equal(Nest.isMasc(adult('slepice', { no: `SLE-26-${'23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[k]}AAA` })), false);
    }
    // Vejce: jako dosud podle druhu (sova ženský, super vejce s druhem jeho rod), pohlaví žádné
    assert.equal(Nest.isMasc({ eg: { s: 'ovalne-hladke' }, hatched: '' }), false);
    assert.equal(Nest.isMasc({ eg: { s: 'ovalne-hladke' }, sp: 'dracek', hatched: '' }), true);
    assert.equal(Nest.creatureSex({ sp: 'pustik', hatched: '' }, 's', 'x'), '');
    // Rod názvu druhu (jen pro shodu s podstatným jménem druhu) se nemění
    assert.equal(Nest.nounMasc({ sp: 'pustik' }), false, 'sova');
    assert.equal(Nest.nounMasc({ sp: 'dracek' }), true, 'dráček');
});

test('sameček puštík: o něj, Uspi ho, by nosil, Naučil se, Dospělý; samička ženské tvary', () => {
    const m = withYoung('pustik', 'm');
    const f = withYoung('pustik', 'f');
    const cm = m.state.c[m.id];
    const cf = f.state.c[f.id];
    assert.equal(Nest.sexOf(m.state, m.id), 'm');
    assert.equal(Nest.isMasc(cm), true);
    assert.equal(Nest.isMasc(cf), false);
    const vm = Nest.creatureView(m.state, m.id, DAY);
    assert.equal(Profile.growsText(vm), 'Roste každý den, kdy se o něj postaráš.');
    assert.equal(Profile.growsText(Nest.creatureView(f.state, f.id, DAY)), 'Roste každý den, kdy se o ni postaráš.');
    assert.equal(TalentUi.careTip(cm, { tip: 'spanek' }, DAY), 'Uspi ho a pak znovu pro radost.');
    assert.equal(TalentUi.careTip(cf, { tip: 'spanek' }, DAY), 'Uspi ji a pak znovu pro radost.');
    assert.equal(TalentUi.careTip(cm, { tip: 'pet' }, DAY), 'Pomazli ho: podrž na něm prst.');
    const tm = Nest.skillsView(m.state, m.id, DAY).talent.line;
    assert.match(tm, /^Jako strážce by nosil /);
    assert.match(Nest.skillsView(f.state, f.id, DAY).talent.line, /^Jako strážce by nosila /);
    const hm = Profile.skillsHtml(m.state, m.id, DAY);
    assert.match(hm, /Naučil se v kvízu: „Hlavní město Austrálie/);
    assert.match(hm, /o něj postaráš/);
    assert.doesNotMatch(hm, /by nosila|o ni postaráš|Naučila/);
    const hf = Profile.skillsHtml(f.state, f.id, DAY);
    assert.match(hf, /Naučila se v kvízu/);
    assert.match(hf, /by nosila/);
    // Dospělost a karta: Dospělý / Dospělá podle pohlaví, karta s fem podle pohlaví
    assert.equal(Nest.phaseNamesOf(cm)[5], 'Dospělý');
    assert.equal(Nest.phaseNamesOf(cf)[5], 'Dospělá');
    assert.equal(Nest.phaseNamesOf(cm)[3], 'Mladá sova', 'mladá sova je název fáze (podstatné jméno sova)');
    assert.equal(Nest.cardData(m.state, m.id, DAY).fem, false);
    assert.equal(Nest.cardData(f.state, f.id, DAY).fem, true);
    // Povaha podle pohlaví
    const pm = Nest.personality(cm, m.id);
    if (pm) assert.equal(pm.name, Nest.PERSONALITIES.find(p => p.id === pm.id).nameM);
    // Nálada a urychlovač
    const happy = { ...cm, sick: { ryma: ago(1) } };
    assert.match(Nest.mood(m.state, happy, DAY).text, /^Nemocný/);
});

test('hýl je vždy sameček, slepice vždy samička (i v textech)', () => {
    const h = withYoung('hyl', 'm');
    const s = withYoung('slepice', 'f');
    assert.equal(Nest.isMasc(h.state.c[h.id]), true);
    assert.equal(Nest.isMasc(s.state.c[s.id]), false);
    assert.match(Nest.skillsView(h.state, h.id, DAY).talent.line, /by nosil /);
    assert.match(Nest.skillsView(s.state, s.id, DAY).talent.line, /by nosila /);
    assert.throws(() => idOf('hyl', 'f'));
    assert.throws(() => idOf('slepice', 'm'));
});

test('název druhu ve větě drží rod druhu: dospělá sova i u samečka, dospělý dráček i u samičky', () => {
    const m = withYoung('pustik', 'm');
    const cm = { ...m.state.c[m.id], col: 'puvodni' };
    // Proměna do dospělosti: zájmeno podle pohlaví, přídavné jméno podle „sova“
    assert.equal(Promena.sayOf(cm, 5).title, 'Je z něj dospělá sova!');
    assert.equal(Promena.sayOf(cm, 3).title, 'Povyrostl!');
    const f = withYoung('dracek', 'f');
    const cf = { ...f.state.c[f.id], col: 'puvodni' };
    assert.equal(Promena.sayOf(cf, 5).title, 'Je z ní dospělý dráček!');
    assert.equal(Promena.sayOf(cf, 2).title, 'Povyrostla!');
});
