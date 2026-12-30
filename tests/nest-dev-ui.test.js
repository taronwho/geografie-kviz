// Hnízdo, okno Vývojář (docs/sovicka/95-okno-vyvojar.md): každý druh se skutečným vejcem jde přidat do hnízda i do skladu (s re,
// ve všech třech podobách převzetí), mřížky vajec a druhů se berou z Nest a nic v nich nechybí ani není dvakrát, hledání nevnímá háčky
// a HTML je bez inline stylů a s líným načítáním. Klikání v okně zkouší tests/e2e-nest.test.js a tests/e2e-nest-mudrlant.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Ui = require('../nest-dev-vejce-ui.js');

const ROOT = path.join(__dirname, '..');
const DAY = '2026-12-23';
const NOW = Date.UTC(2026, 11, 23, 10);
const fresh = () => Nest.emptyState('dev1');
const dev = (state) => Object.entries(state.c).filter(([id]) => id.startsWith('dev-'));
const ids = (groups) => groups.flatMap(g => g.items.map(item => item.id));
const sorted = (list) => [...list].sort();

for (const [where, w, add] of [
    ['do hnízda', 'nest', (state, spec, now) => Nest.devEgg(state, DAY, spec, now, 'nest')],
    ['do skladu', 'sklad', (state, spec, now) => Nest.devGive(state, DAY, { eggs: [spec] }, now)]
]) {
    test(`skutečné vejce každého druhu jde ${where}, s volbou převzetí`, () => {
        assert.deepEqual(sorted(Nest.REAL_IDS), sorted(Object.keys(Nest.REAL_EGGS)));
        for (const sp of Nest.REAL_IDS) {
            for (const look of [undefined, ...Ui.LOOKS.map(([key]) => key)]) {
                const label = `${sp} ${where} (${look || 'bez volby'})`;
                const out = add(fresh(), { sp, re: 1, look }, NOW);
                assert.ok(out.ok, label);
                const list = dev(out.state);
                assert.equal(list.length, 1, label);
                const [id, c] = list[0];
                assert.equal(c.w, w === 'nest' && Nest.offTree(sp) ? Nest.tajneSlots(c)[0] : w, label);
                assert.deepEqual([c.re.s, c.re.t, c.sp, c.hatched], [sp, Nest.SPECIES[sp].tier, '', ''], `${label}: vypadá jako druh a druh neprozradí`);
                assert.equal(Nest.eggTier(c), Nest.SPECIES[sp].tier, `${label}: vzácnost podle druhu`);
                const taken = look === 'prirodni' || look === 'nater';
                assert.equal(c.re.v, taken ? 1 : 0, `${label}: okno převzetí ${taken ? 'už bylo' : 'se teprve ukáže'}`);
                assert.equal(Nest.realPending(out.state).includes(id), !taken, label);
                assert.equal(Nest.isNatural(c), look !== 'nater', `${label}: ${look === 'nater' ? 'nabarvené' : 'přírodní'}`);
                // Uložení a načtení (jako po zavření aplikace) nic nezmění
                assert.deepEqual(Nest.parse(JSON.parse(JSON.stringify(out.state))).c[id].re, c.re, label);
            }
        }
    });
}

test('skutečné vejce ve skladu jde do hnízda a vylíhne se z něj tvor', () => {
    const out = Nest.devGive(fresh(), DAY, { eggs: [{ sp: 'plamenak', re: 1, look: 'prirodni' }, { sp: 'kos', re: 1 }] }, NOW);
    const [[rare], [common]] = dev(out.state);
    assert.deepEqual([out.state.c[rare].re.s, out.state.c[common].re.s], ['plamenak', 'kos'], 'víc vajec naráz');
    const moved = Nest.moveToNest(out.state, rare, DAY, NOW + 1);
    assert.ok(moved.ok, moved.reason);
    assert.equal(moved.place, 'tajne1', 'plameňák nehnízdí na stromě');
    const hatched = Nest.devPhase(moved.state, DAY, 1, NOW + 2, 'tajne1').state.c[rare];
    assert.ok(hatched.hatched && Nest.READY_IDS.includes(hatched.sp));
});

test('ostatní vejce z vývojáře jsou stejná jako dřív (bez re, druh podle zadání)', () => {
    const plain = dev(Nest.devEgg(fresh(), DAY, { s: 'ovalne-mramorovane', c: 'zlata', sp: 'palena', look: 'nater' }, NOW).state)[0][1];
    assert.deepEqual([plain.eg.s, plain.eg.c, plain.sp, plain.re], ['ovalne-mramorovane', 'zlata', 'palena', undefined]);
    const basic = dev(Nest.devGive(fresh(), DAY, { eggs: [{}] }, NOW).state)[0][1];
    assert.deepEqual([basic.eg.s, basic.eg.c, basic.sp, basic.re, basic.w], ['ovalne-hladke', 'kremova', '', undefined, 'sklad']);
    // Druh bez skutečného vejce (super vzácný) re nedostane
    assert.equal(dev(Nest.devEgg(fresh(), DAY, { sp: 'fenix', re: 1 }, NOW).state)[0][1].re, undefined);
});

test('mřížky: všechny druhy a všechna vejce z Nest, každé právě jednou a s názvem', () => {
    assert.deepEqual(sorted(ids(Ui.realGroups(Nest))), sorted(Nest.REAL_IDS), 'skutečná vejce');
    assert.deepEqual(sorted(ids(Ui.speciesGroups(Nest, true))), sorted(Nest.READY_IDS), 'druhy na záložce Tvor');
    assert.deepEqual(sorted([...ids(Ui.paintGroups(Nest)), ...ids(Ui.superGroups(Nest, true)), ...ids(Ui.seasonGroups(Nest))]), sorted(Object.keys(Nest.EGG_SHAPES).filter(s => !Nest.EGG_SHAPES[s].old)), 'nabarvená, super vzácná a sváteční (starší vejce bezobratlých už nepadají)');
    for (const group of [...Ui.realGroups(Nest), ...Ui.speciesGroups(Nest), ...Ui.superGroups(Nest), ...Ui.seasonGroups(Nest)]) {
        assert.ok(group.items.length, group.title);
        for (const item of group.items) assert.ok(item.name && item.label && !/undefined/.test(item.name), item.id);
    }
    for (const [tier, group] of [['bezne', Ui.realGroups(Nest)[0]], ['vzacne', Ui.realGroups(Nest)[1]]]) assert.ok(group.items.every(item => Nest.SPECIES[item.id].tier === tier), group.title);
    for (const sp of Nest.REAL_IDS) assert.ok(fs.existsSync(path.join(ROOT, Nest.ART, `vejce-prirodni-${sp}.webp`)), `obrázek vejce ${sp}`);
});

test('hledání bez háčků a HTML okna: líné obrázky, vybrané vejce a tlačítka, žádné inline styly', () => {
    assert.equal(Ui.plain('  Plameňák Růžový '), 'plamenak ruzovy');
    const h = { button: (attrs, label, cls = '') => `<button ${attrs} class="${cls}">${label}</button>`, opt: (value, label) => `<option value="${value}">${label}</option>`, main: 'hlavni', field: 'pole', title: 'nadpis', hint: 'popis' };
    const ui = Ui.create({ eggImg: (eg, cls) => `<span class="${cls}"><img src="${Nest.eggArt(eg.s)}" alt=""></span>`, esc: (x) => String(x), h, Nest, now: () => NOW, tint: () => {} });
    for (const [kind, , hint] of Ui.KINDS) {
        ui.form.kind = kind;
        const html = ui.eggHtml();
        assert.ok(!/\sstyle=/.test(html), `${kind}: bez inline stylů`);
        assert.ok(html.includes('data-nest-dev="egg"') && html.includes('data-nest-dev="egg-store"'), `${kind}: Do hnízda i Do skladu`);
        assert.equal((html.match(/data-dev-egg="/g) || []).length, (html.match(/loading="lazy"/g) || []).length, `${kind}: každý obrázek se načte až při posunu`);
        assert.equal(html.includes('data-dev-look'), kind === 'real', `${kind}: volba převzetí jen u skutečných`);
        assert.ok(!/…|\.\.\./.test(hint));
        // Přidat, co je vybrané: do hnízda i do skladu
        for (const store of [false, true]) {
            const added = ui.add(fresh(), DAY, 'nest', store);
            assert.ok(added.result.ok && added.id, `${kind}: přidáno`);
            assert.equal(added.take, kind === 'real', `${kind}: okno převzetí jen u skutečného vejce`);
            assert.match(added.note, store ? /ve skladu \(1 z \d+\)$/ : /vejce je v/, kind);
        }
    }
    assert.equal((ui.speciesHtml().match(/data-nest-dev="species"/g) || []).length, Nest.READY_IDS.length);
});
