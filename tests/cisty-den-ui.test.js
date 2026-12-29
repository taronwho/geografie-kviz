// Čistý den na záložce Dnes (cisty-den-ui.js, docs/sovicka/77-cisty-den.md) bez prohlížeče: překvapení bez čipu a věty, co chybí,
// oslava jednou za den jen v klidu, zápis na server s peříčky a balíčkem do Hnízda, host bez odměny a odznaky Čistý měsíc
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../cisty-den.js');
const Ui = require('../cisty-den-ui.js');

const DAY = '2026-12-20';
const fakeCtx = (over = {}) => {
    const store = {};
    const log = { claims: [], feathers: [], packs: [], plays: [], repaints: 0, celebrations: [], badges: 0 };
    const ctx = {
        escapeHtml: (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
        uiArt: (name, cls) => `<img src="icons/topics/${name}.webp" alt="" class="${cls}">`, renderIcons: () => {},
        readJson: (key) => (key in store ? JSON.parse(store[key]) : null), writeJson: (key, value) => { store[key] = JSON.stringify(value); },
        getDayKey: () => DAY, showDialog: () => {}, closeDialog: () => {}, dialogBackButton: () => '',
        userId: () => '', serverOn: () => false,
        claim: async (day) => { log.claims.push(day); return { day, feathers: 30, streak: 7, pack: true, fresh: true }; },
        list: async () => ({ today: DAY, streak: 0, days: [] }),
        alerts: () => 0, nestCleanDays: (rows) => log.feathers.push(...rows), grantPack: (id) => { log.packs.push(id); return { title: 'Blankytný balíček' }; },
        celebratePack: () => {}, nestState: () => null, Nest: null, calm: () => true,
        showCelebration: (...args) => log.celebrations.push(args), repaint: () => { log.repaints += 1; }, badges: () => { log.badges += 1; }, reduced: () => false,
        ...over
    };
    return { ctx, store, log };
};
const settle = () => new Promise(resolve => setTimeout(resolve, 20));
const nestDone = { done: true, clean: true, care: { done: 5, total: 5 } };

test('překvapení: bez čipu s podmínkami a bez věty, co chybí, jen stav dne', () => {
    const { ctx } = fakeCtx({ alerts: () => 2 });
    const ui = Ui.create(ctx);
    const v = ui.view({ games: { done: 7, total: 9 }, nest: { clean: false, care: { done: 1, total: 4 } } });
    assert.equal(v.status.clean, false);
    assert.deepEqual(Object.keys(v).sort(), ['panel', 'status']);
    assert.equal(v.panel, '');
    assert.equal(ui.chipHtml, undefined);
    assert.equal(ui.hintText, undefined);
    const done = Ui.create(fakeCtx().ctx).view({ games: { done: 9, total: 9 }, nest: null });
    assert.equal(done.status.clean, true);
    assert.deepEqual(Object.keys(done).sort(), ['panel', 'status']);
});

test('po odhlášení patří čisté dny poslednímu účtu a po přihlášení druhého začíná jeho vlastní záznam', async () => {
    let user = 'a', last = '';
    const { ctx, store } = fakeCtx({ userId: () => user, lastUser: () => last });
    ctx.writeJson(C.KEY, C.markLocal(C.forUser(null, 'a'), '2026-12-19'));
    user = ''; last = 'a';
    const ui = Ui.create(ctx);
    ui.view({ games: { done: 9, total: 9 }, nest: nestDone });
    ui.check();
    await settle();
    const state = JSON.parse(store[C.KEY]);
    assert.deepEqual([state.u, Object.keys(state.days).sort()], ['a', ['2026-12-19', DAY]]);
    // Druhý účet cizí dny nevidí
    assert.deepEqual(C.forUser(state, 'b').days, {});
});

test('po aktualizaci se den, který odhlášený hráč už slavil ve starší verzi, neslaví podruhé', async () => {
    const { ctx, store, log } = fakeCtx({ lastUser: () => 'a' });
    ctx.writeJson(C.KEY, C.markSeen(C.markLocal(C.forUser(null, 'host'), DAY), DAY));
    const ui = Ui.create(ctx);
    ui.view({ games: { done: 9, total: 9 }, nest: nestDone });
    ui.check();
    await settle();
    assert.equal(log.celebrations.length, 0);
    assert.match(ui.panelHtml(), /id="cisty-den-panel"/);
    // Přihlášený účet na novém telefonu si dnešek po hostovi oslaví i s odměnou
    const signed = fakeCtx({ userId: () => 'a', lastUser: () => 'a', serverOn: () => true });
    signed.ctx.writeJson(C.KEY, JSON.parse(store[C.KEY]));
    const again = Ui.create(signed.ctx);
    again.view({ games: { done: 9, total: 9 }, nest: nestDone });
    again.check();
    await settle();
    assert.deepEqual([signed.log.celebrations.length, signed.log.claims], [1, [DAY]]);
});

test('host: oslava jednou za den, bez odměny, panel s větou o přihlášení', async () => {
    const plays = [];
    const picks = [];
    const preloads = [];
    // Průvod bez tvorů hraje dopis: hraný druh je příští prevKind
    global.CistyDenAnim = {
        pick: (day, prev, opts) => { picks.push([day, prev, opts]); return prev === 'pruvod' ? 'duha' : 'pruvod'; },
        preload: (kind, creatures) => preloads.push([kind, creatures]),
        play: async (opts) => { plays.push(opts); return opts.creatures.length ? opts.kind : 'dopis'; }
    };
    try {
        const { ctx, store, log } = fakeCtx();
        const ui = Ui.create(ctx);
        ui.view({ games: { done: 9, total: 9 }, nest: nestDone });
        ui.check();
        await settle();
        assert.equal(plays.length, 1);
        assert.equal(plays[0].kind, 'pruvod');
        assert.equal(plays[0].day, DAY);
        assert.equal(plays[0].reward, null, 'host odměnu nemá');
        assert.equal(plays[0].note, undefined, 'host má v animaci větu o přihlášení');
        assert.deepEqual(plays[0].creatures, []);
        assert.deepEqual(picks, [[DAY, '', { creatures: [] }]]);
        assert.deepEqual(preloads, [['pruvod', []]], 'obrázky dopředu');
        assert.equal(log.claims.length, 0);
        const state = JSON.parse(store[C.KEY]);
        assert.equal(state.seen, DAY);
        assert.equal(state.u, 'host');
        assert.equal(state.kind, 'dopis', 'uloží se druh, který se opravdu hrál');
        assert.ok(state.days[DAY]);
        assert.ok(log.repaints >= 1);
        // Podruhé nic
        ui.view({ games: { done: 9, total: 9 }, nest: nestDone });
        ui.check();
        await settle();
        assert.equal(plays.length, 1);
        const panel = ui.panelHtml();
        assert.match(panel, /id="cisty-den-panel"/);
        assert.match(panel, /Odměny se ukládají po přihlášení/);
        assert.match(panel, /data-action="cisty-kalendar"/);
        assert.doesNotMatch(panel, /peříček/, 'odměnu ukázala oslava, v panelu není');
        assert.match(ui.panelHtml('<b>tlačítka</b>'), /<b>tlačítka<\/b>/, 'tlačítka Přehledu dne jsou uvnitř panelu');
        assert.deepEqual(ui.badgeContext(), { months: 0 });
    } finally { delete global.CistyDenAnim; }
});

test('odpověď pro hráče, kterého mezitím vystřídal jiný účet v druhé kartě, nejde do cizího Hnízda a přijde po návratu', async () => {
    // slow = který dotaz se zdrží, než se přihlásí druhý účet
    for (const slow of ['claim', 'list']) {
        let user = 'a';
        const asked = [];
        const answer = (name, value) => async (...args) => { asked.push([user, name]); if (name === slow && user === 'a' && !back) user = ''; return value(...args); };
        let back = false;
        const { ctx, store, log } = fakeCtx({
            userId: () => user, lastUser: () => 'a', serverOn: () => Boolean(user),
            claim: answer('claim', (day) => ({ day, feathers: 30, streak: 7, pack: true, fresh: true })),
            list: answer('list', () => ({ today: DAY, streak: 7, days: [{ d: DAY, f: 30, s: 7, p: true }] }))
        });
        ctx.writeJson(C.KEY, C.markSeen(C.markLocal(C.forUser(null, 'a'), DAY), DAY));
        const ui = Ui.create(ctx);
        await ui.refresh(true);
        const first = slow === 'claim' ? 0 : 1; // první dotaz doběhl ještě za prvního hráče
        assert.deepEqual([log.feathers.length, log.packs.length], [first, first], slow);
        assert.ok(asked.every(([who]) => who === 'a'), 'pod druhým účtem se nic neptá');
        assert.equal(JSON.parse(store[C.KEY]).u, 'a');
        back = true;
        user = 'a';
        await ui.refresh(true);
        assert.ok(log.feathers.length > first && log.packs.length > first, 'po návratu odměna přijde');
        assert.deepEqual(C.pending(C.forUser(JSON.parse(store[C.KEY]), 'a')), []);
    }
});

test('bez klidu oslava počká, nečistý den nic nespustí', async () => {
    let calm = false;
    const { ctx, store, log } = fakeCtx({ calm: () => calm });
    const ui = Ui.create(ctx);
    ui.view({ games: { done: 8, total: 9 }, nest: nestDone });
    ui.check();
    await settle();
    assert.equal(store[C.KEY], undefined);
    ui.view({ games: { done: 9, total: 9 }, nest: nestDone });
    ui.check();
    await settle();
    assert.equal(store[C.KEY], undefined, 'okno nebo jiná oslava: zatím nic');
    calm = true;
    ui.check();
    await settle();
    assert.equal(JSON.parse(store[C.KEY]).seen, DAY);
    assert.equal(log.celebrations.length, 1, 'bez CistyDenAnim obyčejná oslava aplikace');
    assert.equal(log.celebrations[0][1], 'Čistý den');
});

test('přihlášený: zápis na server, peříčka a balíček do Hnízda, odměna do animace', async () => {
    const plays = [];
    global.CistyDenAnim = { pick: () => 'konfety', play: async (opts) => { plays.push(opts); } };
    try {
        const { ctx, store, log } = fakeCtx({ userId: () => 'u1', serverOn: () => true });
        const ui = Ui.create(ctx);
        ui.view({ games: { done: 9, total: 9 }, nest: nestDone });
        ui.check();
        await settle();
        assert.deepEqual(log.claims, [DAY]);
        assert.deepEqual(log.feathers, [{ day: DAY, feathers: 30, streak: 7, pack: true, fresh: true }]);
        assert.deepEqual(log.packs, [`cisty-${DAY}`]);
        // Sedmý den v řadě (starší den, schéma 92): peříčka i balíček (dárky v animaci je rozdělí)
        assert.deepEqual(plays[0].reward, [{ kind: 'feathers', amount: 30 }, { kind: 'pack', title: 'Blankytný balíček', egg: true, look: 'cisty' }]);
        assert.equal(plays[0].note, undefined);
        const state = JSON.parse(store[C.KEY]);
        assert.deepEqual(state.days[DAY], { srv: 1, f: 30, s: 7, p: 1 });
        assert.equal(state.kind, 'konfety');
        assert.match(ui.panelHtml(), /7 dní v řadě/);
    } finally { delete global.CistyDenAnim; }
    // Bez balíčku jen peříčka
    const plain = fakeCtx({ userId: () => 'u2', serverOn: () => true, claim: async (day) => ({ day, feathers: 20, streak: 2, pack: false, fresh: true }) });
    const plays2 = [];
    global.CistyDenAnim = { pick: () => '', play: async (opts) => { plays2.push(opts); } };
    try {
        const ui = Ui.create(plain.ctx);
        ui.view({ games: { done: 3, total: 3 }, nest: null });
        ui.check();
        await settle();
        assert.deepEqual(plays2[0].reward, { kind: 'feathers', amount: 20 });
        assert.deepEqual(plain.log.packs, []);
    } finally { delete global.CistyDenAnim; }
});

test('přihlášený, nový den (blok 96): peříčka, předměty a balíček dne do Hnízda, odměna podle toho, co opravdu přibylo', async () => {
    const Nest = require('../nest.js');
    const plays = [];
    global.CistyDenAnim = { pick: () => 'padaky', play: async (opts) => { plays.push(opts); } };
    try {
        // Hnízdo: materiál se už nestaví (mech jako 6 peříček navíc), vitamíny zůstanou
        const grants = {};
        const { ctx, store, log } = fakeCtx({
            userId: () => 'u1', serverOn: () => true, Nest,
            claim: async (day) => { log.claims.push(day); return { day, feathers: 15, streak: 60, pack: false, fresh: true, items: { mech: 2, vitaminy: 1 }, pk: 'm60' }; },
            nestCleanDays: (rows) => { log.feathers.push(...rows); for (const r of rows) grants[`cisty|${r.day}`] = { d: r.day, f: 21, i: { vitaminy: 1 } }; return null; },
            grantPack: (id) => { log.packs.push(id); return { key: `liga|${id}`, title: 'Bronzový balíček', egg: true }; },
            nestState: () => ({ g: grants })
        });
        const ui = Ui.create(ctx);
        ui.view({ games: { done: 9, total: 9 }, nest: nestDone });
        ui.check();
        await settle();
        assert.deepEqual(log.packs, [`cisty-${DAY}-m60`]);
        assert.deepEqual(plays[0].reward, [
            { kind: 'feathers', amount: 21 },
            { kind: 'item', id: 'vitaminy', n: 1, name: 'Vitamíny', art: 'icons/hnizdo/predmet-vitaminy.webp', label: 'Do Hnízda' },
            { kind: 'pack', title: 'Bronzový balíček', egg: true, look: 'cisty60' }
        ]);
        const state = JSON.parse(store[C.KEY]);
        assert.deepEqual(state.days[DAY], { srv: 1, f: 15, s: 60, i: { mech: 2, vitaminy: 1 }, k: 'm60' });
        assert.match(ui.panelHtml(), /60 dní v řadě/);
    } finally { delete global.CistyDenAnim; }
    // Bez Hnízda (nezačaté): podle serveru, Pískový balíček bez vejce, ozdoba obecně
    const plays2 = [];
    global.CistyDenAnim = { pick: () => '', play: async (opts) => { plays2.push(opts); } };
    try {
        const plain = fakeCtx({
            userId: () => 'u2', serverOn: () => true, Nest,
            claim: async (day) => ({ day, feathers: 10, streak: 3, pack: false, fresh: true, items: { vetvicky: 3, ozdoba: 1 }, pk: 'karty' }),
            grantPack: () => null
        });
        const ui = Ui.create(plain.ctx);
        ui.view({ games: { done: 3, total: 3 }, nest: null });
        ui.check();
        await settle();
        assert.deepEqual(plays2[0].reward.map(r => r.kind === 'item' ? `${r.id}:${r.n}:${r.label}` : r.kind === 'pack' ? `${r.title}:${r.egg}:${r.look}` : r.amount),
            [10, 'vetvicky:3:Na stavbu hnízd', 'ozdoba:1:Do Hnízda', 'Pískový balíček:false:cistyk']);
        assert.match(ui.panelHtml(), /3 dny v řadě/);
    } finally { delete global.CistyDenAnim; }
});

test('načtení ze serveru: balíčky dne nových dnů (Pískový a milníky) i starších, každý jen jednou', async () => {
    const days = [{ d: '2026-11-01', f: 20, s: 7, p: true }, { d: '2026-11-02', f: 10, s: 8, p: false, i: { mech: 2 }, k: 'karty' }, { d: '2026-11-03', f: 15, s: 60, p: false, i: { vlna: 3 }, k: 'm60' }, { d: '2026-11-04', f: 15, s: 61, p: false, i: { vlna: 3 } }];
    const { ctx, store, log } = fakeCtx({ userId: () => 'u1', serverOn: () => true, list: async () => ({ today: DAY, streak: 0, days }) });
    const ui = Ui.create(ctx);
    await ui.refresh(true);
    assert.deepEqual(log.packs, ['cisty-2026-11-01', 'cisty-2026-11-02-karty', 'cisty-2026-11-03-m60']);
    const state = JSON.parse(store[C.KEY]);
    assert.deepEqual(state.days['2026-11-03'], { srv: 1, f: 15, s: 60, i: { vlna: 3 }, k: 'm60' });
});

test('načtení ze serveru: razítka, peříčka a balíčky starších dnů, odznaky', async () => {
    const days = [];
    for (let d = '2026-11-01'; d <= '2026-11-30'; d = C.addDays(d, 1)) days.push({ d, f: 20, s: days.length + 1, p: (days.length + 1) % 7 === 0 });
    const { ctx, store, log } = fakeCtx({ userId: () => 'u1', serverOn: () => true, list: async () => ({ today: DAY, streak: 0, days }) });
    const ui = Ui.create(ctx);
    const data = await ui.refresh(true);
    assert.equal(data.days.length, 30);
    assert.equal(Object.keys(JSON.parse(store[C.KEY]).days).length, 30);
    assert.equal(log.feathers.length, 30);
    assert.deepEqual(log.packs, ['cisty-2026-11-07', 'cisty-2026-11-14', 'cisty-2026-11-21', 'cisty-2026-11-28']);
    assert.equal(log.badges, 1);
    assert.deepEqual(ui.badgeContext(), { months: 1 });
    // Hned znovu nic (jednou za pět minut)
    assert.equal(await ui.refresh(), null);
});

test('přihlášený bez spojení: animace bez odměny, panel slíbí uložení', async () => {
    const plays = [];
    global.CistyDenAnim = { pick: () => 'duha', play: async (opts) => { plays.push(opts); return 'duha'; } };
    try {
        const { ctx, store } = fakeCtx({ userId: () => 'u1', serverOn: () => true, claim: async () => null });
        const ui = Ui.create(ctx);
        ui.view({ games: { done: 9, total: 9 }, nest: nestDone });
        ui.check();
        await settle();
        assert.equal(plays.length, 1);
        assert.equal(plays[0].reward, null);
        assert.equal(plays[0].note, 'Odměna se uloží, až bude spojení.', 'věta místo „Odměny se ukládají po přihlášení.“');
        assert.deepEqual(C.pending(JSON.parse(store[C.KEY])), [DAY], 'zápis počká na spojení');
        assert.match(ui.panelHtml(), /Odměna se uloží, až bude spojení/);
    } finally { delete global.CistyDenAnim; }
});

test('tapeta za čistou neděli: připraví se předem, klepnutí ji hned uloží', async () => {
    const makes = [];
    const downloads = [];
    let fail = true;
    global.CistyDenTapeta = {
        make: async (input) => { makes.push(input); if (fail) throw new Error('bez plátna'); return { size: 1 }; },
        download: (blob, name) => { downloads.push([blob, name]); return Promise.resolve('downloaded'); }
    };
    try {
        const dialogs = [];
        const { ctx, store } = fakeCtx({ showDialog: (title, body, opts) => dialogs.push({ title, body, opts }) });
        store[C.KEY] = JSON.stringify(C.markLocal(C.forUser(null, 'host'), '2026-12-13'));
        const ui = Ui.create(ctx);
        const wallOf = (body) => (body.match(/<button[^>]*data-cisty-tapeta="2026-12-13"[^>]*>/) || [''])[0];
        const click = (opts) => opts.onClick({ target: { closest: (sel) => (sel === '[data-cisty-tapeta]' ? { dataset: { cistyTapeta: '2026-12-13' } } : null) } });
        ui.openCalendar();
        assert.match(wallOf(dialogs[0].body), /data-state="busy" disabled/, 'nejdřív se připravuje');
        assert.match(dialogs[0].body, /Připravuji tapetu/);
        assert.deepEqual(makes, [{ creatures: [], home: null, day: '2026-12-13' }]);
        await settle();
        // Nepovedla se: klepnutí ji připraví znovu, nic neuloží
        ui.openCalendar();
        assert.match(wallOf(dialogs[1].body), /data-state="failed"/);
        assert.doesNotMatch(wallOf(dialogs[1].body), /data-state="\w+" disabled/);
        assert.equal(makes.length, 1, 'samo se znovu nekreslí');
        fail = false;
        click(dialogs[1].opts);
        assert.equal(downloads.length, 0);
        assert.equal(makes.length, 2);
        await settle();
        ui.openCalendar();
        assert.match(wallOf(dialogs[2].body), /data-state="ready"/);
        assert.match(dialogs[2].body, /Stáhnout tapetu/);
        assert.equal(makes.length, 2, 'hotová tapeta se znovu nekreslí');
        // Klepnutí uloží hned, bez čekání (gesto na iOS)
        click(dialogs[2].opts);
        assert.deepEqual(downloads, [[{ size: 1 }, 'mudrlant-tapeta-2026-12-13.png']]);
    } finally { delete global.CistyDenTapeta; }
});
