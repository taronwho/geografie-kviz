// Hledání a Jen co si můžu dovolit v Burze › Nabídky (nest-burza-filtr-ui.js, docs/sovicka/34-burza.md): normalizace textu (bez diakritiky
// a velkých písmen), překlad textu na seznamy id pro server (druhy, vejce podle názvu, předměty, druh nabídky), zásoba pro server,
// shoda nabídky a „můžu si dovolit“ (pevná cena, dražba, vedoucí dražba, vlastní nabídka), filtr stránky ze starší databáze,
// HTML řádku (CSP, bez tří teček) a social.js nestMarketList: nest_market_find s filtrem, se starší databází (404) nest_market_list
// a local.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const Nest = require('../nest.js');
const F = require('../nest-burza-filtr-ui.js');

const DAY = '2026-11-20';
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const adult = (sp, extra = {}) => ({ ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: '2026-08-01', hatched: '2026-08-08', gn: 70, w: 'forest', at: 2, adult: '2026-11-01', col: 'puvodni', ...extra });
const egg = (s, c, extra = {}) => ({ ...base, eg: { s, c }, sp: 'dracek', got: '2026-11-17', hatched: '', st: '2026-11-17', w: 'sklad', at: 3, ...extra });
const pay = (c) => ({ v: 1, c });
const state = (f, i = {}, extra = {}) => ({ ...Nest.emptyState(), g: { 'test|start': { d: '2026-11-18', f, i } }, ...extra });
const row = (extra) => ({ id: '00000000-0000-4000-8000-000000000001', kind: 'tvor', mode: 'fixed', price: { f: 50 }, payload: pay(adult('kalous')), ...extra });
const ROWS = {
    kal: row({ payload: pay(adult('kalous')), price: { f: 80 } }),
    pus: row({ payload: pay(adult('pustik')), price: { f: 50, i: { vetvicky: 10 } } }),
    dra: row({ kind: 'egg', payload: pay(egg('ovalne-hladke', 'zlata')), price: { f: 500 } }),
    sup: row({ kind: 'egg', payload: pay(egg('supinate', 'kremova')), price: { i: { vetvicky: 3 } } }),
    karta: row({ kind: 'karta', payload: { v: 1, k: { sp: 'palena', s: 'zlato' } }, price: { f: 30 } }),
    auc: row({ mode: 'auction', payload: pay(adult('sycek')), price: { f: 60 }, bid: 0 })
};

test('normalizace: bez diakritiky, malými písmeny, slova zvlášť; pole nejvýš 40 znaků', () => {
    assert.equal(F.fold('  Šupinaté   VEJCE! '), 'supinate vejce');
    assert.equal(F.fold('Ďábelsky žluťoučký kůň'), 'dabelsky zlutoucky kun');
    assert.equal(F.fold(null), '');
    assert.deepEqual(F.words(' Puš  tík '), ['pus', 'tik']);
    assert.equal(F.cleanQ('a'.repeat(60)).length, F.Q_MAX);
    assert.equal(F.cleanQ('  sýček\n  '), 'sýček ');
    assert.equal(F.matches('Sýček obecný', 'SYCEK'), true);
    assert.equal(F.matches('Zlatavé vzácné', 'vzac zlat'), true, 'pořadí slov nevadí');
    assert.equal(F.matches('Zlatavé vzácné', 'modrá'), false);
    assert.equal(F.matches('Cokoli', '   '), false, 'prázdné hledání nic nenajde');
    assert.equal(F.active({ q: ' ', afford: false }), false);
    assert.equal(F.active({ q: 'x', afford: false }), true);
    assert.equal(F.active({ q: '', afford: true }), true);
});

test('text → seznamy id pro server: druhy, vejce podle názvu (tvor ve vejci ne), předměty, druh nabídky', () => {
    assert.equal(F.findOf(Nest, '  '), null);
    const kal = F.findOf(Nest, 'kalous ušatý');
    assert.deepEqual(kal.sp, ['kalous']);
    assert.deepEqual([kal.eg, kal.i, kal.k], [[], [], []]);
    assert.ok(F.findOf(Nest, 'sova').sp.includes('palena'), 'i plný název druhu (Sova pálená)');
    // Super vejce jen podle tvaru, ostatní podle tvaru a barvy
    assert.deepEqual(F.findOf(Nest, 'šupinaté').eg, ['supinate']);
    const zlat = F.findOf(Nest, 'zlatavé');
    assert.ok(zlat.eg.length > 0 && zlat.eg.every(e => /~zlata$/.test(e)), JSON.stringify(zlat.eg));
    assert.ok(F.findOf(Nest, 'krémové vzácné').eg.includes('ovalne-kropenate~kremova'));
    assert.equal(F.findOf(Nest, 'krémové vzácné').eg.includes('ovalne-hladke~kremova'), false);
    // Dráček se ve vejci neprozradí: hledá se jen druh dospělého a karty
    const drak = F.findOf(Nest, 'dráček');
    assert.deepEqual([drak.sp.includes('dracek'), drak.eg.length], [true, 0]);
    assert.deepEqual(F.findOf(Nest, 'větvičky').i, ['vetvicky']);
    assert.deepEqual(F.findOf(Nest, 'vejce').k, ['egg']);
    assert.deepEqual(F.findOf(Nest, 'KARTA').k, ['karta']);
    assert.deepEqual(F.findOf(Nest, 'mlady').k, ['mlady']);
    const none = F.findOf(Nest, 'xyzqw');
    assert.deepEqual([none.sp, none.eg, none.i, none.k], [[], [], [], []]);
    // Každé id projde i kontrolou serveru (nest_market_ids)
    const all = F.findOf(Nest, 'e');
    for (const idv of [...all.sp, ...all.eg, ...all.i, ...all.k]) assert.match(idv, /^[a-z0-9-]{1,40}(~[a-z0-9-]{1,40})?$/);
    assert.ok(all.eg.length <= 400 && all.sp.length <= 300 && all.i.length <= 300);
});

test('zásoba a dotaz pro server: bez blokovaných příhozů, jen kladné počty', () => {
    const s = state(200, { vetvicky: 5, mech: 0 });
    assert.deepEqual(F.walletOf(Nest, s), { f: 200, i: { vetvicky: 5 } });
    // Blokovaný příhoz (vedu v dražbě) se odečte
    const held = { ...s, bh: { t: 1, m: { 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa': { f: 150 } } } };
    assert.equal(F.walletOf(Nest, held).f, 50);
    assert.equal(F.queryOf(Nest, s, { q: '', afford: false }), null);
    assert.deepEqual(F.queryOf(Nest, s, { q: '', afford: true }), { af: { f: 200, i: { vetvicky: 5 } } });
    const both = F.queryOf(Nest, s, { q: 'kalous ušatý', afford: true });
    assert.deepEqual([both.q, both.sp, both.af.f], [true, ['kalous'], 200]);
    assert.equal(F.queryOf(Nest, s, { q: 'xyzqw' }).q, true, 'nic nenalezeno = hledá se a server vrátí prázdno');
});

test('shoda nabídky (stejně jako server)', () => {
    const hits = (q) => Object.entries(ROWS).filter(([, r]) => F.rowMatches(Nest, r, F.findOf(Nest, q))).map(([k]) => k);
    assert.deepEqual(hits('kalous'), ['kal']);
    assert.deepEqual(hits('palena'), ['karta']);
    assert.deepEqual(hits('dracek'), [], 'vejce s dráčkem se podle dráčka nenajde');
    assert.deepEqual(hits('supinate'), ['sup']);
    assert.deepEqual(hits('zlatave'), ['dra']);
    assert.deepEqual(hits('vetvicky'), ['pus', 'sup']);
    assert.deepEqual(hits('vejce'), ['dra', 'sup']);
    assert.deepEqual(hits('karta'), ['karta']);
    assert.equal(F.rowMatches(Nest, ROWS.kal, null), true);
    assert.equal(F.rowMatches(Nest, { kind: 'tvor', payload: null, price: { f: 1 } }, F.findOf(Nest, 'kalous')), false);
});

test('můžu si dovolit: pevná cena celá, dražba nejmenší příhoz, vedoucí dražba zůstává, vlastní ne', () => {
    const s = state(100, { vetvicky: 5 });
    const can = (r, st = s) => F.affordable(Nest, st, r);
    assert.equal(can(ROWS.kal), true, '80 ze 100');
    assert.equal(can(ROWS.pus), false, 'chybí 5 větviček');
    assert.equal(can(ROWS.pus, state(100, { vetvicky: 10 })), true);
    assert.equal(can(ROWS.dra), false);
    assert.equal(can(ROWS.sup), true, 'jen předměty');
    assert.equal(can(ROWS.auc), true, 'vyvolávací cena 60');
    assert.equal(can({ ...ROWS.auc, bid: 95 }), false, 'další příhoz aspoň 105');
    assert.equal(can({ ...ROWS.auc, bid: 90 }), true, 'další příhoz aspoň 100');
    assert.equal(can({ ...ROWS.auc, bid: 95, leading: true }), true, 'vedu');
    assert.equal(can({ ...ROWS.kal, mine: true }), false, 'vlastní nabídka');
    assert.equal(can({ ...ROWS.kal, price: null }), false);
    // Blokovaný příhoz zmenší, na co mám
    assert.equal(can(ROWS.kal, { ...s, bh: { t: 1, m: { 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa': { f: 30 } } } }), false);
});

test('stránka ze starší databáze: filtr jen nad tím, co server poslal', () => {
    const rows = Object.values(ROWS);
    const s = state(100, { vetvicky: 5 });
    assert.equal(F.filterRows(Nest, s, rows, { q: '', afford: false }).length, rows.length);
    assert.deepEqual(F.filterRows(Nest, s, rows, { q: 'vejce', afford: true }), [ROWS.sup]);
    assert.deepEqual(F.filterRows(Nest, s, rows, { q: '', afford: true }), [ROWS.kal, ROWS.sup, ROWS.karta, ROWS.auc]);
    assert.deepEqual(F.filterRows(Nest, s, null, { q: 'x' }), []);
});

test('řádek nad seznamem: hledání a zaškrtávátko, bez inline stylů a tří teček, text escapovaný', () => {
    const html = F.rowHtml({ q: '"><img src=x>', afford: true });
    assert.match(html, /data-market-search/);
    assert.match(html, /type="search" data-market-q value="&quot;&gt;&lt;img src=x&gt;"/);
    assert.match(html, /type="checkbox" data-market-afford checked/);
    assert.match(html, /Jen co si můžu dovolit/);
    assert.match(html, /maxlength="40"/);
    assert.doesNotMatch(html, /style=|…|\.\.\./);
    assert.doesNotMatch(F.rowHtml({ q: '', afford: false }), /checked/);
    assert.equal(F.EMPTY, 'Nic tomu neodpovídá.');
});

// ===== social.js: nest_market_find, se starší databází nest_market_list =====
const setup = (handler) => {
    const calls = [];
    globalThis.self = globalThis;
    globalThis.MUDRLANT_CONFIG = { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'sb_publishable_test' };
    globalThis.MudrlantAuth = { accessToken: async () => 'tok' };
    globalThis.fetch = async (url, init = {}) => {
        const call = { url: String(url).replace('https://x.supabase.co/rest/v1/', ''), body: init.body ? JSON.parse(init.body) : undefined };
        calls.push(call);
        const result = await handler(call);
        return { ok: result.status < 400, status: result.status, json: async () => result.body, text: async () => result.body === undefined ? '' : JSON.stringify(result.body) };
    };
    delete require.cache[require.resolve(path.join('..', 'social.js'))];
    return { Social: require('../social.js'), calls };
};
const LIST = { rows: [], total: 0, size: 20 };

test('social: s filtrem nest_market_find (vyčištěný p_find), bez filtru nest_market_list', async () => {
    const { Social, calls } = setup(() => ({ status: 200, body: LIST }));
    assert.equal((await Social.nestMarketList({ cls: 'karta', page: 1 })).local, undefined);
    assert.deepEqual([calls[0].url, calls[0].body], ['rpc/nest_market_list', { p_cls: 'karta', p_page: 1 }]);
    const find = { q: true, sp: ['kalous', 'kalous', 'ZLE', "x'y"], eg: ['supinate', 'ovalne-hladke~zlata'], i: ['vetvicky'], k: ['egg', 'pack'], pt: ['liga', 'liga', 'Zlata'], af: { f: 12.7, i: { vetvicky: 5, mech: 0, 'a b': 3 } } };
    const res = await Social.nestMarketList({ cls: '', page: 0, find });
    assert.equal(res.local, undefined);
    assert.equal(calls[1].url, 'rpc/nest_market_find');
    // pt: typy balíčků karet od Mudrlanta (blok 67), stejně vyčištěné jako ostatní seznamy id
    assert.deepEqual(calls[1].body, { p_cls: null, p_page: 0, p_find: { q: true, sp: ['kalous'], eg: ['supinate', 'ovalne-hladke~zlata'], i: ['vetvicky'], k: ['egg', 'pack'], pt: ['liga'], af: { f: 12, i: { vetvicky: 5 } } } });
    // Jen co si můžu dovolit
    await Social.nestMarketList({ find: { af: { f: 3, i: {} } } });
    assert.deepEqual(calls[2].body.p_find, { af: { f: 3, i: {} } });
    // Prázdný filtr = bez filtru
    await Social.nestMarketList({ find: {} });
    assert.equal(calls[3].url, 'rpc/nest_market_list');
});

test('social: starší databáze (nest_market_find 404) → nest_market_list a local, příště rovnou list', async () => {
    const { Social, calls } = setup((call) => (call.url === 'rpc/nest_market_find' ? { status: 404, body: { message: 'not found' } } : { status: 200, body: { rows: [], total: 7, size: 20 } }));
    const res = await Social.nestMarketList({ find: { q: true, sp: ['kalous'], eg: [], i: [], k: [] } });
    assert.deepEqual([res.local, res.total], [true, 7]);
    assert.deepEqual(calls.map(c => c.url), ['rpc/nest_market_find', 'rpc/nest_market_list']);
    await Social.nestMarketList({ find: { af: { f: 1, i: {} } } });
    assert.deepEqual(calls.map(c => c.url).slice(2), ['rpc/nest_market_list'], 'podruhé se find nezkouší');
    // Jiná chyba než 404 se nepřekryje
    const other = setup(() => ({ status: 500, body: { message: 'x' } }));
    await assert.rejects(() => other.Social.nestMarketList({ find: { af: { f: 1, i: {} } } }), /Nabídky se nepodařilo načíst/);
});

// Balíčky karet od Mudrlanta (blok 67): druh nabídky pack podle slova balíček, typ podle názvu (pt), shoda i Jen co si můžu dovolit
test('balíček karet od Mudrlanta: hledání podle slova balíček a názvu typu, shoda nabídky', () => {
    const all = F.findOf(Nest, 'balíček');
    assert.deepEqual(all.k, ['pack', 'balicek'], 'balíček karet i balíček věcí (blok 68)');
    assert.deepEqual(all.pt, Nest.PACK_TYPES);
    // Názvy podle barvy obalu: vínový, zelený, červený, modrý, zlatý; staré názvy podle místa už nic nenajdou
    assert.deepEqual(F.findOf(Nest, 'vinovy').pt, ['liga']);
    assert.deepEqual(F.findOf(Nest, 'Zelený').pt, ['mistr']);
    assert.deepEqual(F.findOf(Nest, 'červený balíček').pt, ['serie']);
    assert.deepEqual(F.findOf(Nest, 'modry').pt, ['dnes-serie']);
    assert.deepEqual(F.findOf(Nest, 'ZLATÝ balíček').pt, ['zlata']);
    assert.deepEqual(F.findOf(Nest, 'ligovy').pt, []);
    assert.deepEqual(F.findOf(Nest, 'dnesnich').pt, []);
    assert.deepEqual(F.findOf(Nest, 'kar').k, ['karta', 'pack'], 'karta i balíček karet');
    assert.deepEqual(F.findOf(Nest, 'kalous').pt, []);
    const pack = row({ kind: 'pack', cls: 'karta', payload: { v: 1, p: { t: 'zlata' } }, price: { f: 40 } });
    assert.equal(F.rowMatches(Nest, pack, F.findOf(Nest, 'zlaty')), true);
    assert.equal(F.rowMatches(Nest, pack, F.findOf(Nest, 'vinovy')), false);
    assert.equal(F.rowMatches(Nest, pack, F.findOf(Nest, 'balicek karet')), true);
    assert.equal(F.rowMatches(Nest, pack, F.findOf(Nest, 'kalous')), false);
    assert.equal(F.rowMatches(Nest, row({ kind: 'pack', payload: { v: 1, p: { t: 'drak' } } }), F.findOf(Nest, 'balicek')), false, 'neplatný typ');
    assert.deepEqual(F.filterRows(Nest, state(50), [pack, ROWS.kal], { q: '', afford: true }).map(r => r.kind), ['pack'], 'na 40 peříček má, na 80 ne');
    assert.deepEqual(F.queryOf(Nest, state(0), { q: 'zlatý balíček' }).pt, ['zlata']);
});

// Balíček věcí od Mudrlanta (blok 68): slovo balíček či věcí najde každý, překvapení jen balíček překvapení; balíček bez překvapení
// i podle obsahu (vejce, karty, balíčky karet, předměty), překvapení podle obsahu nikdy (server ho ostatním posílá jen jako { v: 1, s: 1 })
test('balíček věcí od Mudrlanta: hledání podle slova, překvapení jen podle slova, obsah jen u balíčku bez překvapení', () => {
    const eggC = Nest.mudrlantBuild({ kind: 'egg', s: 'ohnive', ec: 'kremova' }, DAY).payload.c;
    const card = { sp: 'fenix', s: 'zlato' };
    const plain = row({ kind: 'balicek', cls: 'balicek', payload: Nest.boxBuild({ i: { vitaminy: 2 }, e: [eggC], k: [card], p: ['mistr'] }).payload, price: { f: 40 } });
    const masked = row({ kind: 'balicek', cls: 'balicek', payload: { v: 1, s: 1 }, price: { f: 40 } });
    // Kdyby obsah překvapení přece jen přišel (správce, starší server), aplikace podle něj stejně nehledá
    const full = row({ kind: 'balicek', cls: 'balicek', payload: Nest.boxBuild({ i: { vitaminy: 2 }, e: [eggC], k: [card], p: ['mistr'] }, true).payload, price: { f: 40 } });
    assert.deepEqual(F.findOf(Nest, 'věcí').k, ['balicek']);
    assert.deepEqual([F.findOf(Nest, 'překvapení').bs, F.findOf(Nest, 'překvapení').k], [true, []]);
    assert.equal(F.findOf(Nest, 'fénix').bs, false);
    const hit = (r, text) => F.rowMatches(Nest, r, F.findOf(Nest, text));
    for (const text of ['fénix', 'ohnivé', 'vitamíny', 'zelený balíček', 'balíček věcí', 'balicek']) assert.equal(hit(plain, text), true, `bez překvapení: ${text}`);
    assert.equal(hit(plain, 'překvapení'), false);
    for (const r of [masked, full]) {
        for (const text of ['fénix', 'ohnivé', 'vitamíny', 'zelený', 'kalous']) assert.equal(hit(r, text), false, `překvapení: ${text}`);
        for (const text of ['překvapení', 'balíček', 'věcí', 'balíček překvapení']) assert.equal(hit(r, text), true, `překvapení: ${text}`);
    }
    assert.equal(hit(row({ ...masked, price: { f: 10, i: { vitaminy: 1 } } }), 'vitamíny'), true, 'předmět v ceně je vidět vždycky');
    // Jen co si můžu dovolit: cena je veřejná i u překvapení
    assert.deepEqual(F.filterRows(Nest, state(50), [masked, ROWS.kal], { q: '', afford: true }).map(r => r.kind), ['balicek']);
    assert.equal(F.queryOf(Nest, state(0), { q: 'překvapení' }).bs, true);
});

// Blok 68: jméno tvora jde s ním i na Burzu, hledání ho najde (bez diakritiky, každé slovo ve jméně); vejce jméno nemá
test('hledání podle jména tvora (blok 68): n = slova hledání, shoda jen u vylíhnutého tvora, social posílá vyčištěná slova', async () => {
    assert.deepEqual(F.findOf(Nest, 'Šťoural').n, ['stoural']);
    assert.deepEqual(F.findOf(Nest, 'a b c d e f g').n, ['a', 'b', 'c', 'd', 'e'], 'nejvýš 5 slov');
    assert.deepEqual(F.findOf(Nest, 'x'.repeat(17)).n, [], 'delší slovo než jméno nic');
    const named = row({ payload: pay(adult('kalous', { name: 'Šťoural Bubu' })) });
    const young = row({ kind: 'mlady', payload: pay(adult('sycek', { name: 'Jiskra', adult: '', w: 'nest', gn: 20 })) });
    const eggRow = row({ kind: 'egg', payload: pay(egg('ovalne-hladke', 'zlata', { name: 'Jiskra' })) });
    const hit = (r, text) => F.rowMatches(Nest, r, F.findOf(Nest, text));
    for (const text of ['stoural', 'Šťou', 'bubu stou', 'kalous']) assert.equal(hit(named, text), true, text);
    for (const text of ['stoural x', 'jiskra']) assert.equal(hit(named, text), false, text);
    assert.equal(hit(young, 'jisk'), true, 'mladý tvor podle jména');
    assert.equal(hit(eggRow, 'jiskra'), false, 'vejce jméno nemá');
    assert.equal(Nest.marketView(eggRow.payload, 'egg').name, '');
    assert.equal(Nest.marketView(named.payload, 'tvor').name, 'Šťoural Bubu');
    const { Social, calls } = setup(() => ({ status: 200, body: LIST }));
    await Social.nestMarketList({ find: { q: true, n: ['jiskra', 'jiskra', 'JIS', "x'y", 'a'.repeat(17), 7, 'b', 'c', 'd', 'e', 'f'] } });
    assert.deepEqual(calls[0].body.p_find.n, ['jiskra', 'b', 'c', 'd', 'e'], 'jen [a-z0-9] do 16 znaků, bez opakování, nejvýš 5');
    await Social.nestMarketList({ find: { q: true, sp: ['kalous'] } });
    assert.equal('n' in calls[1].body.p_find, false, 'bez slov n chybí (starší databáze ho nezná)');
});
