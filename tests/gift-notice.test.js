// Dárek pro tebe (gift-notice.js, docs/sovicka/34b-mudrlant.md): čekající dárky z nest_gift_inbox, texty řádku na Dnes a čipu,
// paměť v zařízení jen pro přihlášený účet, ověření nejvýš jednou za 3 minuty, přijatý dárek hned pryč, bez sítě poslední stav.
const test = require('node:test');
const assert = require('node:assert/strict');
const GiftNotice = require('../gift-notice.js');

const row = (id, extra = {}) => ({ id, status: 'sent', from: 'Petr', created_at: '2026-12-06T10:00:00Z', ...extra });

test('summary: jen nepřijaté došlé dárky, nejnovější odesílatel, Mudrlant u dárku od správce', () => {
    assert.deepEqual(GiftNotice.summary(null), { n: 0, from: '', system: false, ids: [] });
    assert.deepEqual(GiftNotice.summary({ in: [row('a', { status: 'claimed' }), row('b', { status: 'declined' })] }).n, 0);
    const s = GiftNotice.summary({ in: [row('a', { created_at: '2026-12-05T10:00:00Z' }), row('b', { system: true, from: 'Mudrlant', created_at: '2026-12-06T09:00:00Z' }), row('c', { status: 'expired' })] });
    assert.deepEqual(s, { n: 2, from: 'Mudrlant', system: true, ids: ['b', 'a'] });
    assert.equal(GiftNotice.summary({ in: [row('a', { from: 'Eva Mistr' })] }).from, 'Eva Mistr');
});

test('view: texty řádku a čipu bez tří teček, české tvary počtu', () => {
    assert.equal(GiftNotice.view({ n: 0 }), null);
    assert.equal(GiftNotice.view(null), null);
    assert.deepEqual(GiftNotice.view({ n: 1, from: 'Mudrlant', system: true }), { title: 'Dárek pro tebe', text: 'Od: Mudrlant · čeká v Burze', chip: 'Dárek od Mudrlanta' });
    assert.deepEqual(GiftNotice.view({ n: 1, from: 'Petr', system: false }), { title: 'Dárek pro tebe', text: 'Od: Petr · čeká v Burze', chip: 'Dárek pro tebe' });
    assert.deepEqual(GiftNotice.view({ n: 3, from: 'Petr' }), { title: '3 dárky pro tebe', text: 'Nejnovější od: Petr · čekají v Burze', chip: '3 dárky' });
    assert.equal(GiftNotice.view({ n: 5, from: 'Petr' }).title, '5 dárků pro tebe');
    for (const n of [1, 2, 5, 21]) for (const text of Object.values(GiftNotice.view({ n, from: 'Petr' }))) assert.doesNotMatch(text, /…|\.\.\./);
});

const setup = ({ uid = 'u1', live = true, inbox } = {}) => {
    const store = {};
    const env = { uid, live, clock: 1000000, changes: 0, calls: 0, inbox: inbox || { in: [row('a')] } };
    const notice = GiftNotice.create({
        inbox: () => { env.calls++; return env.inbox instanceof Error ? Promise.reject(env.inbox) : Promise.resolve(env.inbox); },
        userId: () => env.uid, live: () => env.live, changed: () => { env.changes++; }, now: () => env.clock,
        readJson: (key) => (key in store ? JSON.parse(store[key]) : null), writeJson: (key, value) => { store[key] = JSON.stringify(value); },
        escapeHtml: (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
        actionRow: (o) => `<row id="${o.id}" ${o.attrs} title="${o.title}" text="${o.text}" cta="${o.cta}" gold="${o.gold}">${o.art}</row>`,
        ROW_ART: 'row-art', CHIP_ART: 'chip-art', HOME_CHIP: 'chip'
    });
    return { notice, env, store };
};

test('create: ověření, paměť pro účet, řádek a čip, limit 3 minut, hotový dárek pryč', async () => {
    const { notice, env, store } = setup({ inbox: { in: [row('a', { system: true, from: 'Mudrlant' }), row('b', { from: 'Petr <b>', created_at: '2026-12-05T10:00:00Z' })] } });
    assert.equal(notice.item(), null, 'před ověřením nic');
    await notice.check();
    assert.equal(env.calls, 1);
    assert.equal(env.changes, 1, 'nový stav překreslí Dnes');
    assert.equal(notice.count(), 2);
    assert.deepEqual(JSON.parse(store[GiftNotice.KEY]), { u: 'u1', n: 2, from: 'Mudrlant', system: true, ids: ['a', 'b'] });
    const item = notice.item();
    assert.match(item.strip, /id="gift-row" data-action="nest-gifts" data-gift-count="2"/);
    assert.match(item.strip, /title="2 dárky pro tebe" text="Nejnovější od: Mudrlant · čekají v Burze" cta="Ukázat" gold="true"/);
    assert.match(item.strip, /<img src="icons\/hnizdo\/darek-od-sovy\.webp" alt="" class="row-art /);
    assert.match(item.chip, /data-action="nest-gifts" data-gift-chip class="chip"[^]*chip-art[^]*>2 dárky</);
    // Do 3 minut se znovu neověřuje (kromě vynuceného ověření), stejný stav nepřekresluje
    await notice.check();
    assert.equal(env.calls, 1);
    env.clock += GiftNotice.CHECK_MS;
    await notice.check();
    assert.equal(env.calls, 2);
    assert.equal(env.changes, 1, 'beze změny se nepřekresluje');
    await notice.check(true);
    assert.equal(env.calls, 3);
    // Přijatý dárek zmizí hned, druhý taky; neznámé id nic
    notice.done('zzz');
    assert.equal(env.changes, 1);
    notice.done('a');
    assert.equal(notice.count(), 1);
    assert.equal(env.changes, 2);
    notice.done('b');
    assert.equal(notice.count(), 0);
    assert.equal(notice.item(), null);
});

test('create: jiný účet, odhlášení, vypnuté výměny a chyba sítě', async () => {
    const { notice, env } = setup();
    await notice.check();
    assert.equal(notice.count(), 1);
    env.uid = 'u2';
    assert.equal(notice.count(), 0, 'cizí účet stav nevidí');
    assert.equal(notice.item(), null);
    env.uid = '';
    env.clock += GiftNotice.CHECK_MS;
    await notice.check();
    assert.equal(env.calls, 1, 'odhlášený se neověřuje');
    env.uid = 'u1';
    env.live = false;
    assert.equal(notice.count(), 0, 'bez výměn řádek není');
    await notice.check(true);
    assert.equal(env.calls, 1);
    env.live = true;
    env.inbox = new Error('offline');
    await notice.check(true);
    assert.equal(notice.count(), 1, 'bez spojení zůstane poslední známý stav');
    // Načtení v Burze (feed) aktualizuje stav i bez ověřování
    notice.feed({ in: [] });
    assert.equal(notice.count(), 0);
});

test('create: souběžné ověření jen jednou', async () => {
    const { notice, env } = setup();
    await Promise.all([notice.check(true), notice.check(true), notice.check(true)]);
    assert.equal(env.calls, 1);
});
