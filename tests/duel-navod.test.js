// Návod Jak se hraje (duel-navod-ui.js, docs/sovicka/85-karetni-duel.md oddíl 85.31): třináct stránek, na každé nejvýš tři krátké věty,
// slova jako na kartách, čísla podle pravidel a katalogu a stejné chování, jaké má engine.
const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../duel-katalog.js');
const Duel = require('../duel.js');
const Karta = require('../duel-karta-ui.js');
const Navod = require('../duel-navod-ui.js');
const Tahani = require('../duel-tahani-ui.js');
const Texty = require('../duel-texty.js');

const R = K.RULES;
const info = { hero: { name: 'Hůhů', sp: 'kalous', st: 5 }, foe: 'lstivka', last: { act: 'start', text: 'Hrát' }, close: true };
const page = (id) => Navod.PAGES.find(p => p.id === id);
const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const words = (p) => [p.title, p.alt, plain(p.art(info)), ...p.lines].join(' ');

test('Návod: třináct stránek od cíle hry po ikony, na každé nejvýš tři věty', () => {
    assert.deepEqual(Navod.PAGES.map(p => p.id), ['cil', 'karta', 'tah', 'utok', 'odkryti', 'hlidka', 'karty', 'meze', 'skupiny', 'vychova', 'schopnosti', 'hrdina', 'symboly', 'ikony']);
    for (const p of Navod.PAGES) {
        assert.ok(p.title && p.lines.length <= 3, p.id);
        for (const line of p.lines) assert.ok(/^\p{Lu}.*\.$/u.test(line) && line.length <= 115, line);
        assert.equal(Boolean(p.scroll), ['symboly', 'ikony'].includes(p.id), 'posouvat se smí jen seznamy symbolů a ikon');
    }
});

test('Návod: žádná zakázaná slova, trojtečky, středníky ani styly v HTML', () => {
    for (const p of Navod.PAGES) {
        const text = words(p);
        assert.doesNotMatch(text, /…|\.\.\.|;|undefined|zraněn|zásah|vyléč|při příchodu|vrací se domů|aura/i, p.id);
        assert.doesNotMatch(p.art(info), /\sstyle=/, p.id);
    }
    Navod.PAGES.forEach((p, i) => assert.doesNotMatch(Navod.boxHtml(info, i), /\sstyle=/));
});

test('Návod: stránky o výchově mají posílení i schopnosti stejnými slovy a symboly jako karta', () => {
    const [p, more] = [page('vychova'), page('schopnosti')];
    const text = plain(p.art(info) + more.art(info));
    for (const vy of Object.keys(R.BODY_FROM_NEST)) assert.ok(text.includes(`${Texty.bodyName(vy)}. ${Texty.bodyText(vy)}`), vy);
    for (const sk of Object.keys(R.SKILLS)) assert.ok(text.includes(`${Texty.skillDone(sk, 'kos', false).name}. `), sk);
    assert.equal((more.art(info).match(/ds-c1/g) || []).length, Object.keys(R.SKILLS).length, 'každá schopnost má svůj symbol');
    assert.match(p.lines.join(' '), /^Jídlo posiluje útok, nebo výdrž\. .* Hraní učí schopnost\. .* Posílení má tvor, až dospívá, schopnost až v dospělosti\.$/);
    for (const one of [p, more]) assert.doesNotMatch(words(one), /(^|[^\p{L}])těl(o|a|em)([^\p{L}]|$)|hvězdič|Pouto/iu);
});

// Hra v hlavní části tahu hráče 0, na poli jsou vyjmenovaní tvorové [strana, druh, smí hned útočit]
const position = (list) => {
    const deck = [...['sycek', 'pustik', 'palena', 'kalous', 'kulisek', 'sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'vyrecek'], ...['rybicka', 'decka', 'mapa', 'louka', 'ostruzini', 'lupa']].map(id => ({ id }));
    let st = Duel.newGame({ seed: 'navod', first: 0, sides: [{ name: 'A', deck, hero: {} }, { name: 'B', deck, hero: {} }] });
    for (const action of [{ type: 'mulligan', side: 0, cards: [] }, { type: 'mulligan', side: 1, cards: [] }, { type: 'topic', i: 0 }, { type: 'answer', correct: true }]) {
        const res = Duel.apply(st, action);
        assert.equal(res.error, '');
        st = res.state;
    }
    const units = list.map(([side, id, ready = true]) => { const res = Duel.place(st, side, { id }, { ready }); st = res.state; return res.u; });
    return { st, units };
};

test('Návod: čísla podle pravidel a zkouška útoku, čekání a Hlídky v enginu', () => {
    assert.match(words(page('tah')), new RegExp(`do ${R.ANSWER_SECONDS} sekund`));
    assert.match(words(page('tah')), new RegExp(`nejvýš ${R.MANA_MAX}\\.`));
    assert.match(words(page('utok')), new RegExp(`−${K.SPECIES.kalous.a} výdrže.*Poražený.*−${K.SPECIES.kos.a} výdrže`));
    // Obrázek útoku: kos je poražený, kalous ztratí tolik výdrže, kolik má kos útok
    const a = position([[0, 'kalous'], [1, 'kos']]);
    const after = Duel.apply(a.st, { type: 'attack', u: a.units[0], target: a.units[1] });
    assert.equal(after.error, '');
    assert.ok(!after.state.p[1].board.some(c => c.u === a.units[1]), 'kos je poražený');
    assert.equal(after.state.p[0].board.find(c => c.u === a.units[0]).h, K.SPECIES.kalous.h - K.SPECIES.kos.a);
    assert.ok(Duel.apply(after.state, { type: 'attack', u: a.units[0], target: 'hero' }).error, 'podruhé v tahu zaútočit nejde');
    // Hrdina útok nevrací a ztratí tolik, kolik má tvor útok
    const hero = Duel.apply(a.st, { type: 'attack', u: a.units[0], target: 'hero' }).state;
    assert.deepEqual([a.st.p[1].hp - hero.p[1].hp, hero.p[0].board.find(c => c.u === a.units[0]).h], [K.SPECIES.kalous.a, K.SPECIES.kalous.h]);
    // Právě zahraný tvor čeká na další tah
    const fresh = position([[0, 'kalous', false], [1, 'kos']]);
    assert.ok(Duel.apply(fresh.st, { type: 'attack', u: fresh.units[0], target: fresh.units[1] }).error);
    // Obrázek odkrytí: kos zaútočil na mého hrdinu a odkryl se, právě zahraný kalous na něj smí hned a neztratí nic. Za kosa ztratí
    // výdrž jeho hrdina, za mého tvora můj
    const { odkryti } = Object.fromEntries(Navod.PAGES.map(p => [p.id, words(p)]));
    assert.match(odkryti, new RegExp(`odkrytý.*−${K.SPECIES.kalous.a} výdrže Neztratí nic`));
    let raid = position([[1, 'kos'], [0, 'kalous', false]]);
    for (const action of [{ type: 'end' }, { type: 'topic', i: 0 }, { type: 'answer', correct: false }, { type: 'attack', u: raid.units[0], target: 'hero' }]) raid = { ...raid, st: Duel.apply(raid.st, action).state };
    const [kos, kalous] = [raid.st.p[1].board[0], raid.st.p[0].board[0]];
    assert.ok(kos.op, 'kos je odkrytý');
    const open = position([[1, 'kos'], [0, 'kalous', false]]);
    open.st.p[1].board[0].op = true;
    const strike = Duel.apply(open.st, { type: 'attack', u: open.units[1], target: open.units[0] });
    assert.equal(strike.error, '');
    assert.deepEqual([strike.state.p[0].board[0].h, strike.state.p[1].board.length, open.st.p[1].hp - strike.state.p[1].hp], [kalous.m, 0, R.ODKRYTI.loss]);
    assert.match(words(page('cil')), new RegExp(`Za každého tvého poraženého tvora ztratí tvůj hrdina ${R.ODKRYTI.loss} výdrže\\. Totéž platí pro soupeře\\.`));
    // Obrázek Hlídky: na kosa ani na hrdinu to nejde, na labuť ano
    const g = position([[0, 'kalous'], [1, 'kos'], [1, 'labut']]);
    for (const [target, ok] of [[g.units[1], false], ['hero', false], [g.units[2], true]]) assert.equal(!Duel.apply(g.st, { type: 'attack', u: g.units[0], target }).error, ok, String(target));
});

test('Návod: vejce má kartu s pravidly podle enginu a položku ve slovníčku', () => {
    const text = plain(page('karty').art(info));
    assert.match(text, new RegExp(`Leží na poli a neútočí\\. Nejpozději za ${R.EGG_WAIT} tahy se z něj vylíhne náhodný tvor\\. Soupeř ho může předtím rozbít útokem\\.`));
    assert.equal(R.EGG_MAX, 1);
    assert.match(page('karty').lines.join(' '), /nejvýš jedno vejce/);
    assert.ok(Navod.ICONS().some(row => /^Vejce\./.test(plain(row)) && /Popraskané/.test(row)));
});

test('Návod: stránka Na co si dát pozor má čísla z pravidel a sedí s enginem', () => {
    const text = plain(page('meze').art(info));
    for (const part of [`nejvýš ${R.HAND_MAX} karet`, `mít ${R.SECRETS_MAX} různé Lsti`, `na poli smíš mít ${R.BOARD_MAX} karty`, `Po ${R.TURN_CAP} tazích`]) assert.ok(text.toLowerCase().includes(part.toLowerCase()), part);
    assert.equal(page('meze').art(info).match(/<li>/g).length, 5);
    // Prázdný balíček: Encyklopedie po špatné odpovědi 1 karta, Mapa 2 karty, dohromady 1 + 2 + 3 výdrže
    let { st } = position([[0, 'kalous'], [1, 'kos']]);
    st.p[0].deck = [];
    const hp = st.p[0].hp;
    st.p[0].correct = false;
    st.p[0].mana = 10;
    for (const id of ['encyklopedie', 'mapa']) { const g = Duel.giveCard(st, 0, { id }); st = Duel.apply(g.state, { type: 'play', u: g.u }).state; }
    assert.equal(hp - st.p[0].hp, 1 + 2 + 3);
    // Kuřátko a vrabec z hejna: hrdina neztratí nic, ani když je někdo zahrál z ruky
    for (const id of ['kure', 'vrabcik']) {
        const { st: s, units } = position([[0, 'kalous'], [1, id]]);
        const after = Duel.apply(s, { type: 'attack', u: units[0], target: units[1] }).state;
        assert.deepEqual([after.p[1].board.length, after.p[1].hp], [0, s.p[1].hp], id);
    }
});

test('Návod: stránka o skupinách ukazuje všechny skupiny a koho loví', () => {
    const rows = page('skupiny').art(info).split('<li>').slice(1).map(plain);
    const groups = Object.values(K.GROUPS);
    assert.equal(rows.length, groups.length);
    // Nejdelší jméno je tu jinak seřazené, ať se vejde na dva řádky: stejná slova jako jinde ve hře
    const short = 'Plazi, ryby a obojživelníci';
    const words = (text) => text.replace(',', '').split(' ').sort().join(' ');
    assert.equal(words(short), words(K.GROUPS.plaz.name));
    const name = (g) => (g === K.GROUPS.plaz ? short : g.name);
    groups.forEach((g, i) => assert.equal(rows[i], [name(g), ...g.prey.map(p => name(K.GROUPS[p]))].join(' ')));
});

test('Návod: slovníček vysvětlí každou ikonu ze hry a každá věta končí tečkou', () => {
    const rows = Navod.ICONS();
    const html = rows.join('');
    for (const art of ['stav-spanek', 'stav-lest', 'stat-utok', 'stat-vydrz', 'lucerna-sviti', 'lucerna-zhasnuta', 'lucerna-zlata', 'ctyrlistek']) assert.ok(html.includes(`/${art}.webp`), art);
    rows.forEach(row => assert.match(plain(row), /\.$/));
});

test('Návod: tlačítka podle místa, odkud se otevřel', () => {
    const end = Navod.PAGES.length - 1;
    assert.match(Navod.boxHtml(info, end), /data-duel-act="close">Zavřít<.*data-duel-act="start">Hrát</s);
    assert.doesNotMatch(Navod.boxHtml(info, 0), /Zpět/);
    assert.match(Navod.boxHtml({ ...info, clock: () => true }, 0), /Čas na otázku běží dál/);
    assert.doesNotMatch(Navod.boxHtml({ ...info, clock: () => false }, 0), /Čas na otázku běží dál/);
});

test('Návod: šipka začíná a končí u okrajů prvků, ne pod nimi', () => {
    assert.deepEqual(Navod.edge({ x: 50, y: 50, w: 40, h: 20 }, 150, 50, 3), [73, 50]);
    assert.deepEqual(Navod.edge({ x: 50, y: 50, w: 40, h: 20 }, 50, 0, 2), [50, 38]);
    const { line, head } = Navod.arrowPath([0, 0], [100, 0], 0);
    assert.match(line, /^M0\.0 0\.0Q50\.0 0\.0 100\.0 0\.0$/);
    assert.match(head, /L100\.0 0\.0L/);
});

test('Návod: přetahování popisuje tak, jak ho hra opravdu dělá', () => {
    assert.match(words(page('tah')), /Přetáhni kartu do pole, nebo na ni klepni a potom na Zahrát\./);
    assert.match(words(page('utok')), /Táhni prstem od svého tvora na tvora nebo hrdinu soupeře\./);
    // Plocha shora dolů: soupeřovo pole, střed, moje pole, já a ruka. Karta bez cíle se nad mým polem vždy zahraje nebo počká na výběr
    const { st, units } = position([[0, 'kalous'], [1, 'kos']]);
    const zones = { field: { top: 320, bottom: 470 }, mid: { top: 270, bottom: 470 }, lest: { top: 270, bottom: 560 }, hand: 600 };
    const places = [{ key: units[1], x: 180, y: 180, w: 80, h: 110 }, { key: units[0], x: 100, y: 400, w: 80, h: 110 }];
    for (const id of [...K.SPECIES_IDS, ...K.OTHER_IDS]) {
        const card = { u: 900, id };
        if (K.OTHERS[id] && Duel.rules.playTargetKind(card)) continue; // Pomůcka na vybraného tvora se pouští na něj
        const drop = (x, y) => Tahani.dropOf({ plan: Tahani.planFor(st, card), finger: { x, y }, card: { x, y }, places, zones }).act;
        assert.notEqual(drop(280, 400), 'back', `${id}: do pole`);
        assert.equal(drop(280, 640), 'back', `${id}: nad rukou se vrátí`);
    }
});

test('Nová pravidla: jednorázové okno má čísla z pravidel, celé věty a žádná zakázaná slova', () => {
    const html = Navod.newRulesHtml();
    const text = plain(html);
    assert.doesNotMatch(html, /\sstyle=|undefined|…|\.\.\.|;/);
    assert.match(text, new RegExp(`ztratí tvůj hrdina ${R.ODKRYTI.loss} výdrže, u soupeře to platí stejně\\.`));
    const rows = [...html.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(m => plain(m[1]));
    assert.equal(rows.length, 3, 'nejvýš tři věty');
    for (const row of rows) { assert.equal((row.match(/\./g) || []).length, 1, row); assert.ok(row.length <= 100, row); }
    assert.equal((html.match(/<button/g) || []).length, 1, 'jedno tlačítko');
    assert.match(text, new RegExp(`do konce tahu útok o ${R.ODKRYTI.atk} vyšší\\.`));
    assert.match(html, /data-duel-act="close">Rozumím</);
});
