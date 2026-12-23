// Karta Hraj dál na záložce Dnes (dnes-hraj-dal.js): střídání karet (Hrát a Soupeři napřeskáčku, bez Soupeřů jen Hrát), nová karta
// při příchodu na Dnes a stejná při překreslení zobrazené záložky, zápis poslední karty, texty bez tří teček a HTML bez inline stylů.
// Obrázky karet existují a mají poměr 4 : 3.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const HrajDal = require('../dnes-hraj-dal.js');

const ROOT = path.join(__dirname, '..');
const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
// Obsah záložek: shown = karta je právě vidět (překreslení), jinak příchod na Dnes
const setup = ({ multi = true, duel = true, saved = null } = {}) => {
    const store = saved ? { [HrajDal.KEY]: saved } : {};
    const content = { shown: false, querySelector: (selector) => (selector === '#dnes-hraj-dal' && content.shown ? {} : null), addEventListener: () => {} };
    const ctl = HrajDal.create({ escapeHtml: esc, readJson: (key) => store[key] || null, writeJson: (key, value) => { store[key] = value; }, multi: () => multi, duel: () => duel, appContent: content });
    return { ctl, store, content };
};
// Rozměry obrázku WEBP (VP8, VP8L i VP8X)
const webpSize = (file) => {
    const buf = fs.readFileSync(file);
    assert.equal(buf.toString('ascii', 0, 4), 'RIFF');
    const kind = buf.toString('ascii', 12, 16);
    if (kind === 'VP8X') return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
    if (kind === 'VP8L') { const bits = buf.readUInt32LE(21); return [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)]; }
    return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
};

test('karty: Hrát a Soupeři střídavě, každá má obrázek 4 : 3, krátké texty bez tří teček', () => {
    assert.deepEqual(HrajDal.CARDS.map(card => card.tab), ['hrat', 'souperi', 'hrat', 'souperi', 'souperi']);
    assert.equal(new Set(HrajDal.CARDS.map(card => card.id)).size, HrajDal.CARDS.length, 'id karet se neopakují');
    for (const card of HrajDal.CARDS) {
        const file = path.join(ROOT, card.art);
        assert.ok(fs.existsSync(file), `${card.art} existuje`);
        const [w, h] = webpSize(file);
        assert.ok(Math.abs(w / h - 4 / 3) < 0.01, `${card.art} má poměr 4 : 3 (${w}×${h})`);
        assert.match(card.pos, /^object-\[\d+%_\d+%\]$/, `${card.id}: výřez obrázku jako třída`);
        for (const text of [card.label, card.title, card.text, card.cta]) {
            assert.ok(text && !/…|\.\.\.|;/.test(text), `${card.id}: „${text}“ bez tří teček a středníku`);
        }
        assert.ok(card.title.length <= 20, `${card.id}: krátký nadpis`);
        assert.ok(card.text.length <= 42, `${card.id}: krátká věta`);
        assert.ok(card.cta.length <= 7, `${card.id}: krátké tlačítko`);
    }
});

test('střídání: další po naposledy ukázané, dokola; bez Soupeřů jen Hrát, duel jen s jeho dlaždicí', () => {
    const ids = (multi, start, n, duel = false) => { const out = []; let last = start; for (let i = 0; i < n; i++) { last = HrajDal.nextCard(last, multi, duel).id; out.push(last); } return out; };
    assert.deepEqual(ids(true, '', 5), ['karty', 'houpacka', 'souboj', 'mapa', 'karty']);
    assert.deepEqual(ids(true, '', 6, true), ['karty', 'duel', 'houpacka', 'souboj', 'mapa', 'karty']);
    // Obrázky duelu a souboje mají stejný les, nesmí být za sebou
    const order = ids(true, 'mapa', 6, true);
    order.slice(1).forEach((id, i) => assert.ok(!(['duel', 'souboj'].includes(id) && ['duel', 'souboj'].includes(order[i])), `${order[i]} a ${id} za sebou`));
    // Bez Soupeřů není ani duel a poslední karta duelu bez dlaždice (odhlášení, jiný účet) začne od začátku
    assert.deepEqual(HrajDal.pool(false, true).map(card => card.id), ['karty', 'houpacka']);
    assert.equal(HrajDal.nextCard('duel', true, false).id, 'karty');
    assert.deepEqual(ids(false, '', 3), ['karty', 'houpacka', 'karty']);
    // Poslední karta byla na Soupeře a záložka Soupeři zmizela: pokračuje se od začátku karet na Hrát
    assert.equal(HrajDal.nextCard('souboj', false).id, 'karty');
    assert.equal(HrajDal.nextCard('neznama', true).id, 'karty');
    assert.deepEqual(HrajDal.pool(false).map(card => card.tab), ['hrat', 'hrat']);
    assert.deepEqual(HrajDal.parse(null), { v: 1, last: '' });
    assert.deepEqual(HrajDal.parse({ v: 1, last: 7 }), { v: 1, last: '' });
    assert.deepEqual(HrajDal.parse({ v: 1, last: 'mapa' }), { v: 1, last: 'mapa' });
});

test('nová karta při příchodu na Dnes, stejná při překreslení; poslední se zapíše', () => {
    const { ctl, store, content } = setup({ saved: { v: 1, last: 'karty' } });
    const first = ctl.pick();
    assert.equal(first.card.id, 'duel');
    assert.equal(first.fresh, true);
    assert.deepEqual(store[HrajDal.KEY], { v: 1, last: 'duel' });
    // Karta je vidět a záložka se jen překreslí (doplněná data): stejná karta bez náběhu
    content.shown = true;
    const again = ctl.pick();
    assert.equal(again.card.id, 'duel');
    assert.equal(again.fresh, false);
    // Hráč odešel (jiná záložka, hra) a vrátil se: další karta
    content.shown = false;
    assert.equal(ctl.pick().card.id, 'houpacka');
    assert.equal(ctl.pick().card.id, 'souboj');
    assert.deepEqual(store[HrajDal.KEY], { v: 1, last: 'souboj' });
});

test('bez záložky Soupeři: karta na Soupeře se nepoužije ani při překreslení', () => {
    let multi = true;
    const store = {};
    const content = { shown: false, querySelector: () => (content.shown ? {} : null), addEventListener: () => {} };
    const ctl = HrajDal.create({ escapeHtml: esc, readJson: (key) => store[key] || null, writeJson: (key, value) => { store[key] = value; }, multi: () => multi, duel: () => multi, appContent: content });
    assert.equal(ctl.pick().card.id, 'karty');
    assert.equal(ctl.pick().card.id, 'duel');
    content.shown = true;
    multi = false;
    assert.equal(ctl.pick().card.tab, 'hrat', 'překreslení po odhlášení databáze nenechá kartu na Soupeře');
});

test('HTML karty: akce hraj-dal se záložkou, skrytá do změření, náběh jen u nové, bez inline stylů', () => {
    const { ctl, content } = setup({ saved: { v: 1, last: 'duel' } });
    const html = ctl.html();
    assert.match(html, /id="dnes-hraj-dal"/);
    assert.match(html, /data-action="hraj-dal"/);
    assert.match(html, /data-tab="hrat"/);
    assert.match(html, /data-card="houpacka"/);
    assert.match(html, /class="hraj-dal hraj-dal-in hidden /, 'nová karta: náběh a skrytá, dokud ji neukáže měření');
    assert.match(html, /src="icons\/dnes\/hraj-houpacka\.webp" alt=""/);
    assert.match(html, /aria-label="Ještě chvilku\?: Vyber si téma nebo režim podle nálady\. Hrát"/);
    assert.match(html, /object-\[85%_45%\]/);
    assert.doesNotMatch(html, /style=/, 'žádný inline styl (CSP)');
    content.shown = true;
    assert.match(ctl.html(), /class="hraj-dal hidden /, 'překreslení bez náběhu');
    // Bez Soupeřů vede karta jen na Hrát
    const solo = setup({ multi: false, duel: false, saved: { v: 1, last: 'karty' } });
    assert.match(solo.ctl.html(), /data-tab="hrat"[^>]*data-card="houpacka"/);
});

test('zapojení: app.js předá kartu záložce Dnes a akce hraj-dal přepne záložku, karta duelu otevře duel', () => {
    const app = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
    assert.match(app, /MudrlantDnesHrajDal\.create\(\{[^}]*multi: \(\) => multiOn\(\)/);
    assert.match(app, /hrajDal: hrajDalCtl/);
    assert.match(app, /MudrlantDnesHrajDal\.create\(\{.*duel: \(\) => Boolean\(duelEntry && duelEntry\.allowed\(\)\)/);
    assert.match(app, /'hraj-dal': \(button\) => button\.dataset\.card === 'duel' && duelEntry \? playDuel\(\) : goTab\(button\.dataset\.tab === 'souperi' && multiOn\(\) \? 'souperi' : 'hrat'\)/);
    const dnes = fs.readFileSync(path.join(ROOT, 'dnes-ui.js'), 'utf8');
    assert.match(dnes, /ctx\.hrajDal\.html\(\)/);
    assert.match(dnes, /fitCard\(wrap, banner, over\)/);
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    for (const card of HrajDal.CARDS) assert.ok(sw.includes(`'${card.art.replace('icons/dnes/', '').replace('.webp', '')}'`), `${card.art} v sw.js`);
});
