// Dárek pro tebe (gift-notice.js, docs/sovicka/34b-mudrlant.md): čekající dárky z nest_gift_inbox, texty čipu na Dnes, paměť v zařízení
// jen pro přihlášený účet, ověření nejvýš jednou za minutu, přijatý dárek hned pryč, bez sítě poslední stav. Okno s novým dárkem
// od Mudrlanta: jen nové dárky (zapamatovaná id pro účet), víc dárků v jednom okně s počtem, jiný účet, zkouška vývojáře, klid na Dnes.
const test = require('node:test');
const assert = require('node:assert/strict');
const GiftNotice = require('../gift-notice.js');

const row = (id, extra = {}) => ({ id, status: 'sent', from: 'Petr', created_at: '2026-12-06T10:00:00Z', ...extra });
const sys = (id, kind, extra = {}) => row(id, { system: true, from: 'Mudrlant', kind, wrap: 'vanoce', note: '', ...extra });

test('summary: jen nepřijaté došlé dárky, nejnovější odesílatel, Mudrlant u dárku od správce', () => {
    assert.deepEqual(GiftNotice.summary(null), { n: 0, from: '', system: false, ids: [], sys: [] });
    assert.deepEqual(GiftNotice.summary({ in: [row('a', { status: 'claimed' }), row('b', { status: 'declined' })] }).n, 0);
    const s = GiftNotice.summary({ in: [row('a', { created_at: '2026-12-05T10:00:00Z' }), row('b', { system: true, from: 'Mudrlant', kind: 'balicek', wrap: 'narozeniny', note: ' Vítej  v Hnízdě! ', created_at: '2026-12-06T09:00:00Z' }), row('c', { status: 'expired' })] });
    assert.deepEqual(s, { n: 2, from: 'Mudrlant', system: true, ids: ['b', 'a'], sys: [{ id: 'b', k: 'balicek', w: 'narozeniny', note: 'Vítej v Hnízdě!' }] });
    assert.equal(GiftNotice.summary({ in: [row('a', { from: 'Eva Mistr' })] }).from, 'Eva Mistr');
    // Obsah dárku od Mudrlanta (payload) se nepamatuje: je to překvapení
    assert.equal(JSON.stringify(GiftNotice.summary({ in: [sys('x', 'egg', { payload: { sp: 'dracek' } })] })).includes('dracek'), false);
});

test('view: texty řádku a čipu bez tří teček, české tvary počtu', () => {
    assert.equal(GiftNotice.view({ n: 0 }), null);
    assert.equal(GiftNotice.view(null), null);
    assert.deepEqual(GiftNotice.view({ n: 1, from: 'Mudrlant', system: true }), { title: 'Dárek pro tebe', text: 'Od: Mudrlant · čeká na Burze', chip: 'Dárek od Mudrlanta' });
    assert.deepEqual(GiftNotice.view({ n: 1, from: 'Petr', system: false }), { title: 'Dárek pro tebe', text: 'Od: Petr · čeká na Burze', chip: 'Dárek pro tebe' });
    assert.deepEqual(GiftNotice.view({ n: 3, from: 'Petr' }), { title: '3 dárky pro tebe', text: 'Nejnovější od: Petr · čekají na Burze', chip: '3 dárky' });
    assert.equal(GiftNotice.view({ n: 5, from: 'Petr' }).title, '5 dárků pro tebe');
    for (const n of [1, 2, 5, 21]) for (const text of Object.values(GiftNotice.view({ n, from: 'Petr' }))) assert.doesNotMatch(text, /…|\.\.\./);
});

test('popupView: titulek podle druhu a počtu, obsah neprozradí, poznámka jen u jednoho dárku', () => {
    assert.equal(GiftNotice.popupView([]), null);
    assert.equal(GiftNotice.popupView(null), null);
    const box = { id: 'b', k: 'balicek', w: 'vanoce', note: 'Vítej v Hnízdě!' };
    const egg = { id: 'e', k: 'egg', w: 'narozeniny', note: 'Na zkoušku' };
    assert.deepEqual(GiftNotice.popupView([box]), { n: 1, ids: ['b'], title: 'Mudrlant ti poslal balíček', text: 'Čeká na Burze mezi dárky. Co je uvnitř, uvidíš po rozbalení.', note: 'Vítej v Hnízdě!', wrap: 'vanoce', kind: 'balicek' });
    assert.deepEqual(GiftNotice.popupView([egg]), { n: 1, ids: ['e'], title: 'Mudrlant ti poslal dárek', text: 'Čeká na Burze mezi dárky. Co je uvnitř, uvidíš po rozbalení.', note: 'Na zkoušku', wrap: 'narozeniny', kind: 'egg' });
    const two = GiftNotice.popupView([egg, box]);
    assert.deepEqual([two.n, two.title, two.text, two.note, two.wrap, two.kind], [2, 'Mudrlant ti poslal 2 dárky', 'Čekají na Burze mezi dárky. Co je uvnitř, uvidíš po rozbalení.', '', 'narozeniny', 'darky']);
    assert.equal(GiftNotice.popupView([box, { ...box, id: 'c' }]).title, 'Mudrlant ti poslal 2 balíčky');
    assert.equal(GiftNotice.popupView(Array.from({ length: 5 }, (_, i) => ({ ...egg, id: `e${i}` }))).title, 'Mudrlant ti poslal 5 dárků');
    assert.equal(GiftNotice.popupView(Array.from({ length: 5 }, (_, i) => ({ ...box, id: `b${i}` }))).title, 'Mudrlant ti poslal 5 balíčků');
    for (const list of [[box], [egg], [egg, box], [box, box, box, box, box]]) {
        const v = GiftNotice.popupView(list);
        for (const text of [v.title, v.text, v.note]) { assert.doesNotMatch(text, /…|\.\.\./); assert.doesNotMatch(text, /;/); }
    }
});

// Prostředí jako v app.js: úložiště, hodiny, ručně spouštěné časovače (okno s dárkem) a záznam otevřených oken
const setup = ({ uid = 'u1', live = true, inbox, here = true, calm = true, allowed = true } = {}) => {
    const store = {};
    const env = { uid, live, ready: live, here, calm, allowed, clock: 1000000, changes: 0, calls: 0, inbox: inbox || { in: [row('a')] }, timers: [], dialogs: [], closed: 0, opened: 0 };
    const notice = GiftNotice.create({
        inbox: () => { env.calls++; return env.inbox instanceof Error ? Promise.reject(env.inbox) : Promise.resolve(env.inbox); },
        userId: () => env.uid, live: () => env.live, ready: () => env.ready, changed: () => { env.changes++; }, now: () => env.clock,
        readJson: (key) => (key in store ? JSON.parse(store[key]) : null), writeJson: (key, value) => { store[key] = JSON.stringify(value); },
        escapeHtml: (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
        actionRow: (o) => `<row id="${o.id}" ${o.attrs} title="${o.title}" text="${o.text}" cta="${o.cta}" gold="${o.gold}">${o.art}</row>`,
        ROW_ART: 'row-art', CHIP_ART: 'chip-art', HOME_CHIP: 'chip',
        here: () => env.here, calm: () => env.calm, allowed: () => env.allowed,
        timer: (fn, ms) => { const t = { fn, ms }; env.timers.push(t); return t; },
        showDialog: (title, body, opts) => { env.dialogs.push({ title, body, opts }); },
        closeDialog: () => { env.closed++; }, open: () => { env.opened++; },
        wrapArt: (wrap) => `icons/hnizdo/darek-${wrap}.webp`, PRIMARY_BUTTON: 'primary', SECONDARY_BUTTON: 'secondary'
    });
    // Spustí všechny naplánované pokusy o okno (jako by uběhl čas)
    const tick = () => { const due = env.timers.splice(0); due.forEach(t => t.fn()); return due.length; };
    const seenIds = () => (store[GiftNotice.SEEN_KEY] ? JSON.parse(store[GiftNotice.SEEN_KEY])[env.uid] || [] : []);
    return { notice, env, store, tick, seenIds };
};

test('create: ověření, paměť pro účet, čip s předností, limit jedné minuty, hotový dárek pryč', async () => {
    const { notice, env, store } = setup({ inbox: { in: [sys('a', 'egg', { note: 'Ahoj' }), row('b', { from: 'Petr <b>', created_at: '2026-12-05T10:00:00Z' })] } });
    assert.equal(notice.item(), null, 'před ověřením nic');
    await notice.check();
    assert.equal(env.calls, 1);
    assert.equal(env.changes, 1, 'nový stav překreslí Dnes');
    assert.equal(notice.count(), 2);
    assert.deepEqual(JSON.parse(store[GiftNotice.KEY]), { u: 'u1', n: 2, from: 'Mudrlant', system: true, ids: ['a', 'b'], sys: [{ id: 'a', k: 'egg', w: 'vanoce', note: 'Ahoj' }] });
    const item = notice.item();
    assert.match(item.strip, /id="gift-row" data-action="nest-gifts" data-gift-count="2"/);
    assert.match(item.strip, /title="2 dárky pro tebe" text="Nejnovější od: Mudrlant · čekají na Burze" cta="Ukázat" gold="true"/);
    assert.match(item.strip, /<img src="icons\/hnizdo\/darek-od-sovy\.webp" alt="" class="row-art gift-art /);
    assert.match(item.chip, /data-action="nest-gifts" data-gift-chip class="chip"[^]*chip-art[^]*>2 dárky</);
    // Čip na banneru Hnízda: přednost (pin), krátký název, popis pro čtečku
    assert.equal(item.reward.pin, true);
    assert.equal(item.reward.id, 'gift-row');
    assert.equal(item.reward.chip, '2 dárky');
    assert.match(item.reward.art('h-6 w-6'), /class="h-6 w-6 gift-art /);
    // Do minuty se znovu neověřuje (kromě vynuceného ověření), stejný stav nepřekresluje
    assert.equal(GiftNotice.CHECK_MS, 60000);
    await notice.check();
    assert.equal(env.calls, 1);
    env.clock += GiftNotice.CHECK_MS - 1;
    await notice.check();
    assert.equal(env.calls, 1, 'ani těsně před minutou');
    env.clock += 1;
    await notice.check();
    assert.equal(env.calls, 2);
    assert.equal(env.changes, 1, 'beze změny se nepřekresluje');
    await notice.check(true);
    assert.equal(env.calls, 3);
    // Přijatý dárek zmizí hned, druhý taky, neznámé id nic
    notice.done('zzz');
    assert.equal(env.changes, 1);
    notice.done('a');
    assert.equal(notice.count(), 1);
    assert.equal(env.changes, 2);
    assert.deepEqual(JSON.parse(store[GiftNotice.KEY]).sys, [], 'přijatý dárek od Mudrlanta i z okna');
    notice.done('b');
    assert.equal(notice.count(), 0);
    assert.equal(notice.item(), null);
});

test('create: Dnes vykreslená bez čipu se po odpovědi serveru překreslí, i když se stav v zařízení nezměnil', async () => {
    const { notice, env, store } = setup();
    store[GiftNotice.KEY] = JSON.stringify({ u: 'u1', n: 1, from: 'Petr', system: false, ids: ['a'], sys: [] });
    // Studený start: výměny ještě neběží (verze schématu není známá), Dnes se vykreslí bez čipu
    env.live = false;
    assert.equal(notice.item(), null);
    env.live = true;
    await notice.check(true);
    assert.equal(env.changes, 1, 'čip chyběl, Dnes se překreslí');
    assert.ok(notice.item());
    await notice.check(true);
    assert.equal(env.changes, 1, 'čip už je vidět, nepřekresluje se');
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
    env.ready = false;
    assert.equal(notice.count(), 0, 'bez výměn čip není');
    await notice.check(true);
    assert.equal(env.calls, 1);
    env.live = true;
    env.ready = true;
    env.inbox = new Error('offline');
    await notice.check(true);
    assert.equal(notice.count(), 1, 'bez spojení zůstane poslední známý stav');
    // Načtení na Burze (feed) aktualizuje stav i bez ověřování
    notice.feed({ in: [] });
    assert.equal(notice.count(), 0);
    // Poslední známý stav se ukáže hned (live), ale na serveru se ověřuje až s ready (známá verze schématu)
    env.ready = false;
    env.clock += GiftNotice.CHECK_MS;
    await notice.check(true);
    assert.equal(env.calls, 2, 'bez ready se neověřuje');
});

test('create: souběžné ověření jen jednou', async () => {
    const { notice, env } = setup();
    await Promise.all([notice.check(true), notice.check(true), notice.check(true)]);
    assert.equal(env.calls, 1);
});

test('okno s dárkem: jen nový dárek od Mudrlanta, jednou, Ukázat otevře dárky, Později nic dalšího', async () => {
    const { notice, env, tick, seenIds } = setup({ inbox: { in: [sys('box', 'balicek', { note: 'Vítej v Hnízdě!', wrap: 'narozeniny' }), row('friend', { created_at: '2026-12-05T10:00:00Z' })] } });
    // Bez potvrzení serverem v této relaci se nic neukazuje
    assert.equal(notice.offer(), false);
    await notice.check(true);
    assert.deepEqual(notice.fresh().map(g => g.id), ['box'], 'dárek od kamaráda okno nemá');
    assert.equal(env.timers.length, 1, 'odpověď serveru naplánuje okno');
    assert.equal(env.timers[0].ms, GiftNotice.OFFER_DELAY);
    assert.equal(notice.offer(), false, 'naplánované jen jednou');
    tick();
    assert.equal(env.dialogs.length, 1);
    const dialog = env.dialogs[0];
    assert.equal(dialog.title, 'Mudrlant ti poslal balíček');
    assert.match(dialog.body, /id="gift-popup" data-gift-popup="1" data-gift-popup-kind="balicek"/);
    assert.match(dialog.body, /<img src="icons\/hnizdo\/darek-narozeniny\.webp" alt="" data-gift-popup-art class="gift-pop-art /);
    assert.match(dialog.body, /Čeká na Burze mezi dárky\. Co je uvnitř, uvidíš po rozbalení\./);
    assert.match(dialog.body, /data-gift-popup-note[^>]*>„Vítej v Hnízdě!“</);
    assert.match(dialog.body, /data-gift-popup-go class="primary">Ukázat</);
    assert.match(dialog.body, /data-close data-gift-popup-later class="secondary">Později</);
    assert.doesNotMatch(dialog.body, /…|\.\.\./);
    assert.deepEqual(seenIds(), ['box'], 'ukázaný dárek se zapamatuje hned');
    // Ukázat: zavře okno a otevře seznam dárků
    const target = (go) => ({ target: { closest: (sel) => (go && sel === '[data-gift-popup-go]' ? {} : null) } });
    dialog.opts.onClick(target(false));
    assert.deepEqual([env.closed, env.opened], [0, 0], 'klepnutí mimo tlačítko nic');
    dialog.opts.onClick(target(true));
    assert.deepEqual([env.closed, env.opened], [1, 1]);
    // Znovu vykreslená Dnes ani další odpověď serveru okno znovu neukáže
    assert.equal(notice.offer(), false);
    notice.feed(env.inbox);
    assert.equal(tick(), 0);
    assert.equal(env.dialogs.length, 1);
});

test('okno s dárkem: víc nových dárků v jednom okně s počtem, další nový dárek zase, starší ne', async () => {
    const { notice, env, tick, seenIds } = setup({ inbox: { in: [sys('a', 'egg', { created_at: '2026-12-06T10:00:00Z' }), sys('b', 'karta', { created_at: '2026-12-05T10:00:00Z', wrap: 'leto' }), sys('c', 'balicek', { created_at: '2026-12-04T10:00:00Z' })] } });
    await notice.check(true);
    tick();
    assert.equal(env.dialogs.length, 1, 'jedno okno');
    assert.equal(env.dialogs[0].title, 'Mudrlant ti poslal 3 dárky');
    assert.match(env.dialogs[0].body, /data-gift-popup="3"[^]*darek-vanoce\.webp[^]*>3<\/span>/, 'obal nejnovějšího dárku a počet');
    assert.doesNotMatch(env.dialogs[0].body, /data-gift-popup-note/, 'u víc dárků bez poznámky');
    assert.deepEqual(seenIds().slice().sort(), ['a', 'b', 'c']);
    // Přijde další dárek: okno jen s ním
    env.inbox = { in: [sys('d', 'tvor', { created_at: '2026-12-07T10:00:00Z' }), ...env.inbox.in] };
    env.clock += GiftNotice.CHECK_MS;
    await notice.check();
    tick();
    assert.equal(env.dialogs.length, 2);
    assert.equal(env.dialogs[1].title, 'Mudrlant ti poslal dárek');
    assert.equal(seenIds()[0], 'd', 'nejnovější první');
});

test('okno s dárkem: počká na klid a na Dnes, odchod z Dnes zkoušení ukončí, testy jen s klíčem', async () => {
    const { notice, env, tick } = setup({ inbox: { in: [sys('a', 'egg')] }, calm: false });
    await notice.check(true);
    tick();
    assert.equal(env.dialogs.length, 0, 'jiné okno nebo hra: počká');
    assert.equal(env.timers.length, 1);
    assert.equal(env.timers[0].ms, GiftNotice.OFFER_RETRY);
    tick();
    env.calm = true;
    tick();
    assert.equal(env.dialogs.length, 1, 'v klidu se ukáže');
    // Hráč odešel z Dnes: zkoušení skončí, při dalším vykreslení Dnes se naplánuje znovu
    const other = setup({ inbox: { in: [sys('a', 'egg')] }, calm: false });
    await other.notice.check(true);
    other.env.here = false;
    other.tick();
    assert.equal(other.env.timers.length, 0, 'mimo Dnes se dál nezkouší');
    other.env.here = true;
    other.env.calm = true;
    assert.equal(other.notice.offer(), true);
    other.tick();
    assert.equal(other.env.dialogs.length, 1);
    // Zkoušení po OFFER_TRIES pokusech skončí (okno přijde při dalším vykreslení Dnes)
    const busy = setup({ inbox: { in: [sys('a', 'egg')] }, calm: false });
    await busy.notice.check(true);
    let rounds = 0;
    while (busy.tick()) rounds++;
    assert.equal(rounds, GiftNotice.OFFER_TRIES);
    assert.equal(busy.env.dialogs.length, 0);
    // Automatické testy bez klíče (allowed): okno se vůbec nenaplánuje
    const auto = setup({ inbox: { in: [sys('a', 'egg')] }, allowed: false });
    await auto.notice.check(true);
    assert.equal(auto.env.timers.length, 0);
    assert.equal(auto.notice.fresh().length, 1, 'dárek zůstane nový');
});

test('okno s dárkem: seznam dárků otevřený z čipu nebo na Burze dárky zapamatuje, okno pro ně nepřijde', async () => {
    const { notice, env, tick, seenIds } = setup({ inbox: { in: [sys('a', 'egg')] }, here: false });
    await notice.check(true);
    notice.seen();
    assert.deepEqual(seenIds(), ['a']);
    env.here = true;
    assert.equal(notice.offer(), false);
    // Seznam dárků na Burze je otevřený, když přijde odpověď serveru: nový dárek je rovnou viděný
    env.inbox = { in: [sys('b', 'balicek', { created_at: '2026-12-07T10:00:00Z' }), sys('a', 'egg')] };
    notice.feed(env.inbox, { seen: true });
    assert.deepEqual(seenIds(), ['b', 'a']);
    assert.equal(tick(), 0);
    assert.equal(env.dialogs.length, 0);
});

test('okno s dárkem: jiný účet má vlastní viděné dárky, zkouška vývojáře nic neukáže ani nezapamatuje', async () => {
    const { notice, env, tick, store } = setup({ inbox: { in: [sys('a', 'egg')] } });
    await notice.check(true);
    tick();
    assert.equal(env.dialogs.length, 1);
    // Na stejném zařízení jiný účet se stejným dárkem (třeba sdílený dárek v testu): jeho okno přijde
    env.uid = 'u2';
    await notice.check(true);
    tick();
    assert.equal(env.dialogs.length, 2, 'u druhého účtu je dárek nový');
    assert.deepEqual(Object.keys(JSON.parse(store[GiftNotice.SEEN_KEY])).sort(), ['u1', 'u2']);
    // Zpátky první účet: okno už nepřijde
    env.uid = 'u1';
    await notice.check(true);
    assert.equal(tick(), 0);
    // Pamatuje se nejvýš pro 4 účty (nejstarší odpadne)
    for (const uid of ['u3', 'u4', 'u5']) { env.uid = uid; await notice.check(true); tick(); }
    assert.deepEqual(Object.keys(JSON.parse(store[GiftNotice.SEEN_KEY])), ['u2', 'u3', 'u4', 'u5']);
    // Zkouška ve vývojářském režimu (live a ready nepravdivé): čip ani okno, viděné dárky se nemění
    const trial = setup({ inbox: { in: [sys('t', 'egg')] } });
    trial.env.live = false;
    trial.env.ready = false;
    await trial.notice.check(true);
    assert.equal(trial.env.calls, 0, 've zkoušce se neověřuje');
    trial.notice.feed(trial.env.inbox);
    assert.equal(trial.notice.item(), null);
    assert.deepEqual(trial.notice.fresh(), []);
    assert.equal(trial.notice.offer(), false);
    assert.equal(trial.tick(), 0);
    assert.equal(trial.store[GiftNotice.SEEN_KEY], undefined, 'nic si nepamatuje');
    // Po zkoušce se okno ukáže jako obvykle
    trial.env.live = true;
    trial.env.ready = true;
    assert.equal(trial.notice.offer(), true);
    trial.tick();
    assert.equal(trial.env.dialogs.length, 1);
});

// Schéma 105: dárek s ochranou série či pomůckou, na kterou teď není místo (stuck), a zbytek dárku (rest, docs/sovicka/34b-mudrlant.md)
test('plný počet pomůcek: čip nepřipomíná dárek, který teď nejde přijmout, a ukáže se znovu, až se místo uvolní', () => {
    const full = sys('p', 'balicek', { full: { serie: 1 }, stuck: true });
    // Nový dárek se ohlásí, i když se teď nevejde
    assert.equal(GiftNotice.summary({ in: [full] }).n, 1);
    // Jakmile ho hráč viděl, čip mlčí; s volným místem je zpátky
    assert.equal(GiftNotice.summary({ in: [full] }, ['p']).n, 0);
    assert.equal(GiftNotice.summary({ in: [{ ...full, full: {}, stuck: false }] }, ['p']).n, 1);
    // Zbytek po rozbalení neohlašuje okno a bez místa ani čip
    const rest = sys('z', 'balicek', { rest: true, full: { serie: 1 }, stuck: true });
    assert.equal(GiftNotice.summary({ in: [rest] }).n, 0);
    const free = GiftNotice.summary({ in: [{ ...rest, stuck: false }] });
    assert.deepEqual([free.n, free.sys], [1, []]);
});
