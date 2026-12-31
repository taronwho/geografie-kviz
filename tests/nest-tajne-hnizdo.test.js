// Tajemné hnízdo (docs/sovicka/72-specialni-domovy.md, nest-domovy.js, přání uživatele 23. 12. 2026): vylíhnutí je vždy překvapení. Dokud
// se vejce nevylíhne, nesmí hráč z místa, textu, obrázku, pořadí míst, popisku pro čtečku ani z odkazu poznat, kdo v něm je. Projdou se
// všechny obrazovky a okna Hnízda (tests/nest-obrazovky.js) pro každý druh a dvojí kontrolou:
// 1. super vzácná a legendární vejce (druh dává tvar vejce, ten zůstává): v HTML není jméno druhu, jméno ani id domova,
// 2. přijatá vejce se stejným vzhledem a různými druhy: HTML všech obrazovek je do písmene stejné, ať má hráč domovy, nebo ne.
// Dál líhnutí a odhalení domova, víc vajec naráz, dar a prodej z Tajemného hnízda a sloučení se starší verzí aplikace tam a zpět.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const { nestScreens } = require('./nest-obrazovky.js');
const BalicekUi = require('../nest-balicek-ui.js');
const BalickyUi = require('../nest-balicky-ui.js');
const ObsahUi = require('../nest-balicek-obsah-ui.js');

// Hodiny stojí v poledne: procházky trvají i minutu a mezi nimi by se jinak mohla změnit denní doba scény (v 5, 7, 17 a 20 hodin)
require('node:test').mock.timers.enable({ apis: ['Date'], now: new Date('2027-01-10T11:00:00Z') });

const D = '2027-01-10';
const day = (n) => Nest.addDays(D, n);
const copy = (value) => JSON.parse(JSON.stringify(value));
const fresh = (seed = 'dev1') => Nest.devEmpty(Nest.acceptOffer(Nest.emptyState(seed), D, 1).state, D, 2).state;
const idOf = (now) => `dev-${now.toString(36)}-0`;
const give = (state, spec, now) => Nest.devGive(state, D, { eggs: [spec] }, now).state;
const superShapes = Nest.SUPER_SHAPES.filter(shape => shape !== 'vanocni');
const HOSTS = [...new Set(Nest.DOMOV_IDS.flatMap(id => Nest.DOMOVY[id].hosts))];
// Druhy pro porovnání vejcí stejného vzhledu: každý druh s domovem, každý host a dva, kteří bydlí jen v hnízdě na stromě
// (hýl jen ve Vánočním vejci)
// Božské vejce není náhodné ani darované a má vlastní vzhled i péči (oddíl 180), do porovnání stejných vajec nepatří
const LIVE = Nest.READY_IDS.filter(sp => !Nest.isDivineSp(sp)).filter(sp => Nest.isDomov(Nest.homeOf(sp)) || HOSTS.includes(sp) || ['sycek', 'sykora'].includes(sp));

// Přijatý dárek jako od jiného hráče: vejce daného vzhledu a druhu projde prepareGift → payload → giftIn
const GID = '0f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c11';
const receive = (state, spec, now) => {
    const from = give(fresh('davajici'), spec, 9);
    const c = from.c[idOf(9)];
    const got = Nest.giftIn(state, { id: GID, creature: 'dar', payload: { v: 1, c: { ...copy(c), w: 'sklad' } }, from: 'Kamarád' }, D, now);
    assert.ok(got.ok, got.reason);
    return { state: got.state, id: got.id };
};

// Všechny domovy s dospělými: po jednom tvorovi na domov (obsazené), nebo všichni v Sovím lese (domovy prázdné)
// (tundra a novozélandský les vlastního tvora nemají, staví se jen pro hosty, oddíl 164)
const OWNED = Nest.DOMOV_IDS.filter(id => Nest.DOMOVY[id].sp.length);
const residents = (away) => {
    let state = fresh('domovy');
    OWNED.forEach((home, i) => {
        const sp = Nest.DOMOVY[home].sp[0];
        const now = 100 + i;
        state = give(state, { s: 'ovalne-hladke', sp }, now);
        const c = state.c[idOf(now)];
        Object.assign(c, { hatched: day(-60), adult: day(-20), gn: Math.max(Nest.GROW[5], Nest.growOf(sp)[5]), got: day(-80), name: `Obyvatel ${i + 1}`, w: away ? 'forest' : home, st: '' });
    });
    state = Nest.settle(Nest.parse(copy(state)), D, 200).state;
    for (const home of OWNED) assert.equal(Boolean(Nest.homeId(state, home)), !away, home);
    return state;
};

// Projde obrazovky a okna, kde se vejce id může ukázat; vrací [název, HTML] (i hlášky a řádek na Dnes)
const trade = { on: () => true, signed: () => true, friends: async () => [], inbox: async () => ({}), trades: async () => ({}), marketList: async () => ({}), marketMine: async () => ({}), avatar: () => '' };
const tour = (state, id, places) => {
    const seen = [];
    const { ctl, out } = nestScreens(state, D, { trade, now: 5000 });
    const step = (name, run) => {
        const from = { html: out.html.length, dialogs: out.dialogs.length, toasts: out.toasts.length };
        run();
        seen.push([name, [...out.html.slice(from.html), ...out.dialogs.slice(from.dialogs).map(d => d.html), ...out.toasts.slice(from.toasts)].join('\n')]);
    };
    for (const place of places) step(`místo ${place}`, () => ctl.open(place));
    step('Soví les', () => ctl.open('forest'));
    for (const tab of ['zbozi', 'vejce', 'sklad', 'prodat']) step(`Tržnice ${tab}`, () => { ctl.open('market'); ctl.actions['nest-market-tab']({ dataset: { tab } }); });
    ctl.open(places[0]);
    for (const action of ['nest-menu', 'nest-places', 'nest-pick-egg', 'nest-burza', 'nest-gifts', 'nest-photo', 'nest-memories']) step(action, () => ctl.actions[action]({ dataset: {} }));
    for (const action of ['nest-profile', 'nest-sell']) step(action, () => ctl.actions[action]({ dataset: { id } }));
    // Z profilu: rodokmen, dar, výměna a nabídka na Burze (první okno každého kroku)
    for (const menu of ['gift', 'trade', 'market']) step(`profil › ${menu}`, () => { ctl.actions['nest-profile']({ dataset: { id } }); out.dialogs.at(-1).click('[data-profile-menu]', { profileMenu: menu }); });
    step('okno Zásoba', () => { ctl.actions['nest-menu'](); out.dialogs.at(-1).click('[data-menu]', { menu: 'items' }); });
    // Výběr ve skladu a přesun do hnízda (hláška i scéna po přesunu)
    if (state.c[id].w === 'sklad') step('Do hnízda', () => ctl.actions['nest-to-nest']({ dataset: { id } }));
    const row = ctl.home();
    seen.push(['řádek na Dnes', row ? `${row.title}\n${row.text}\n${row.cta}\n${typeof row.art === 'function' ? row.art('h-8') : ''}` : '']);
    return seen;
};
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const word = (text) => new RegExp(`(^|[^\\p{L}])${escapeRe(text)}($|[^\\p{L}])`, 'iu');
// Co nesmí být vidět: jméno druhu (celé, krátké a každé jeho delší slovo), jméno domova ve všech tvarech, id domova a druhu
// v odkazech, atributech a adresách obrázků
const secrets = (sp, homes = [Nest.homeOf(sp), ...Nest.hostDomovy(sp)].filter(Nest.isDomov)) => {
    const info = Nest.SPECIES[sp];
    const names = [info.name, info.short, ...info.name.split(' ').filter(part => part.length > 4)].filter(Boolean);
    return [
        ...[...new Set(names)].map(name => ({ what: `druh ${name}`, re: word(name) })),
        { what: `id druhu ${sp}`, re: new RegExp(`["/\\-]${sp}(["\\-.]|$)`) },
        ...homes.flatMap(home => {
            const d = Nest.DOMOVY[home];
            return [...[d.name, d.short, d.where, d.to].map(name => ({ what: `domov ${name}`, re: word(name) })), { what: `id domova ${home}`, re: new RegExp(`"${home}"|domov-${home}(?![a-z])`) }];
        })
    ];
};

// Dvě procházky musí být do písmene stejné, jinak ukáže první rozdíl
const same = (seen, first, label) => seen.forEach(([where, html], i) => {
    const a = first[i][1];
    if (html === a) return;
    let at = 0;
    while (a[at] === html[at]) at++;
    assert.fail(`${label}, ${where}: „${html.slice(Math.max(0, at - 80), at + 120)}“ a „${a.slice(Math.max(0, at - 80), at + 120)}“`);
});

test('neprozradí: super vzácné a legendární vejce každého tvaru na žádné obrazovce neřekne druh ani domov', () => {
    // Vánoční vejce patří dál do Vánočního krmítka a Novoroční na Čtyřlístkovou louku (místo je u nich vidět záměrně, oddíl 186), ale kdo se z něj vylíhne, neřekne taky
    for (const shape of Nest.SUPER_SHAPES) {
        const { sp, name, hint } = Nest.EGG_SHAPES[shape];
        const now = 11;
        const home = shape === 'vanocni' ? 'krmitko' : shape === 'novorocni' || Nest.EGG_SHAPES[shape].divine ? Nest.homeOf(sp) : Nest.tajneSlots({ eg: { s: shape } })[0];
        for (const place of [home, 'sklad']) {
            let state = Nest.devEgg(fresh(), D, { s: shape }, now).state;
            const id = Object.keys(state.c).find(key => state.c[key].eg.s === shape);
            assert.equal(state.c[id].w, home, shape);
            if (place === 'sklad') { state = copy(state); state.c[id].w = 'sklad'; state.c[id].st = D; state = Nest.parse(state); }
            for (const [where, html] of tour(state, id, place === 'sklad' ? ['nest'] : [home, 'nest'])) {
                // Jméno a popis vejce jsou záměrně dál vidět (Goliášovo, Ruměnicové, Šupinaté vejce)
                // Tržnice nabízí všem skutečné vejce náhodného druhu, s vejcem hráče nesouvisí
                const text = html.split(name).join('').split(hint).join('').replace(/vejce-prirodni-[a-z]+/g, '');
                for (const { what, re } of secrets(sp)) if (!((shape === 'novorocni' || Nest.EGG_SHAPES[shape].divine) && /domov/.test(what))) assert.doesNotMatch(text, re, `${name}, ${where}: ${what}`);
            }
        }
        // Kontrola testu: po vylíhnutí jméno druhu i domov na stejných obrazovkách jsou
        const born = Nest.devPhase(Nest.devEgg(fresh(), D, { s: shape }, now).state, D, 1, 12, home).state;
        const id = Object.keys(born.c).find(key => born.c[key].eg.s === shape);
        assert.equal(born.c[id].w, Nest.homeOf(sp), shape);
        const all = tour(born, id, [Nest.homeOf(sp)]).map(([, html]) => html).join('\n');
        assert.ok(secrets(sp).filter(({ what, re }) => /^druh/.test(what) && re.test(all)).length, `${name}: druh po vylíhnutí`);
        if (shape !== 'vanocni') assert.ok(secrets(sp).filter(({ what, re }) => /domov/.test(what) && re.test(all)).length >= 2, `${name}: domov po vylíhnutí`);
    }
});

test('neprozradí: přijaté vejce stejného vzhledu dá pro každý druh stejné obrazovky, bez domovů, s obsazenými i prázdnými', () => {
    const looks = { bezne: { s: 'ovalne-hladke', c: 'kremova' }, vzacne: { s: 'ovalne-mramorovane', c: 'modra' } };
    for (const [home, base] of [['bez domovů', fresh()], ['domovy obsazené', residents(false)], ['domovy prázdné', residents(true)]]) {
        for (const [tier, look] of Object.entries(looks)) {
            if (tier === 'vzacne' && home !== 'domovy prázdné') continue;
            for (const place of ['sklad', 'tajne']) {
                let first = null;
                for (const sp of LIVE) {
                    const got = receive(base, { ...look, sp }, 700);
                    let state = got.state;
                    assert.equal(state.c[got.id].sp, sp);
                    if (place === 'tajne') {
                        const moved = Nest.moveToNest(state, got.id, D, 701);
                        assert.ok(moved.ok, moved.reason);
                        state = moved.state;
                        assert.equal(state.c[got.id].w, 'tajne1', `${sp}: ${home}`);
                    }
                    // V prázdných domovech se projde i každý domov (kdo tu bydlí, U babičky sovy)
                    const homes = home === 'domovy prázdné' && tier === 'bezne' && place === 'sklad' ? OWNED : [];
                    const seen = tour(state, got.id, [...(place === 'tajne' ? ['tajne1', 'nest'] : ['nest']), ...homes]);
                    if (!first) first = { sp, seen };
                    else same(seen, first.seen, `${home}, ${tier}, ${place}: ${sp} se liší od ${first.sp}`);
                }
            }
        }
    }
});

// Dárek od Mudrlanta (schéma 104, docs/sovicka/34b-mudrlant.md)
const mudrlant = (state, kind, payload, now) => {
    const row = { id: GID, key: '', creature: 'mudrlant-0123456789ab', from: 'Mudrlant', system: true, kind, payload, status: 'sent', created_at: `${D}T10:00:00Z` };
    const got = Nest.giftRowIn(state, row, D, now);
    assert.ok(got.ok && got.fresh, got.reason);
    return { row, got };
};

test('neprozradí: skutečné vejce od Mudrlanta s předem daným druhem vypadá všude jako obyčejné vejce toho vzhledu', () => {
    // Druh je jen v re.s s příznakem f, c.sp zůstane prázdné. Kdo se vylíhne, je tak dané, ale hráč to nesmí poznat: všechny obrazovky
    // jsou do písmene stejné jako u stejného vejce bez příznaku a jméno druhu ani domova na nich není
    const base = residents(true);
    for (const sp of Nest.REAL_IDS) {
        const { payload } = Nest.mudrlantBuild({ kind: 'egg', re: sp, nt: 'prirodni' }, D);
        const { got } = mudrlant(base, 'egg', payload, 700);
        const id = got.id;
        assert.deepEqual([got.state.c[id].sp, got.state.c[id].re.s, got.state.c[id].re.f, got.state.c[id].w], ['', sp, 1, 'sklad'], sp);
        const plain = copy(got.state);
        delete plain.c[id].re.f;
        // Podle vzhledu: na strom, do Tajemného hnízda, nebo do tůňky, stejně jako obyčejné vejce toho vzhledu
        const spot = Nest.offTree(sp) ? Nest.tajneSlots(got.state.c[id])[0] : 'nest';
        for (const place of ['sklad', spot]) {
            const [mine, usual] = [got.state, Nest.parse(plain)].map(state => {
                if (place === 'sklad') return state;
                const moved = Nest.moveToNest(state, id, D, 701);
                assert.ok(moved.ok, moved.reason);
                return moved.state;
            });
            assert.equal(mine.c[id].w, place, `${sp}: místo podle vzhledu, do domova nikdy`);
            const at = [...new Set([place === 'sklad' ? 'nest' : spot, 'nest'])];
            const seen = tour(mine, id, at);
            same(seen, tour(usual, id, at), `${sp}, ${place}`);
            for (const [where, html] of seen) {
                // Adresa obrázku přírodního vejce a skořápky nese druh podle vzhledu (oddíl 82), stejně jako u každého přírodního vejce.
                // Obyvatelé prázdných domovů jsou v Sovím lese, jejich obrázky a domovy na obrazovkách být mohou
                const text = html.split(`prirodni-${sp}`).join('');
                const { name, short } = Nest.SPECIES[sp];
                for (const part of [name, short]) if (!Nest.DOMOV_IDS.some(home => Nest.DOMOVY[home].sp[0] === sp)) assert.doesNotMatch(text, word(part), `${sp}, ${place}, ${where}`);
            }
        }
        // Barvu dospělého a kartu vybral správce: vejce o nich ani o druhu neřekne nic, líhnutí dá přesně ten druh
        const hatched = Nest.hatch(Nest.devPhase(Nest.moveToNest(got.state, id, D, 701).state, D, 'ready', 702, spot).state, D, 703, 'x', spot);
        assert.ok(hatched.ok, hatched.reason);
        assert.equal(hatched.state.c[id].sp, sp);
    }
});

test('neprozradí: vejce v balíčku věcí od Mudrlanta jde do skladu, odtud do Tajemného hnízda a obsah balíčku neřekne, kdo v něm je', () => {
    const esc = (v) => String(v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const h = { esc, img: (src, cls) => `<img src="${src}" class="${cls}">`, feather: () => '<i></i>', BTN: 'b', BTN_SOFT: 'bs', Nest, BalickyUi, BalicekUi, cardThumb: null, thumb: (c, cls) => `<span data-look="${c.hatched ? c.sp : c.eg.s}" class="${cls}"></span>` };
    const base = residents(true);
    let first = null;
    for (const sp of LIVE) {
        const egg = Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra', sp }, D).payload.c;
        assert.equal(egg.sp, sp);
        const young = Nest.mudrlantBuild({ kind: 'mlady', sp: 'sycek', phase: 2, name: 'Pírko' }, D).payload.c;
        const { payload } = Nest.boxBuild({ f: 5, e: [egg, egg], t: [young] });
        const { row, got } = mudrlant(base, 'balicek', payload, 700);
        const [a, b] = got.got.e.map(e => e.id);
        assert.deepEqual([a, b].map(id => got.state.c[id].w), ['sklad', 'sklad'], 'balíček: vejce přijdou do skladu');
        assert.equal(got.state.c[got.got.t[0].id].w, 'nest', 'mladý tvor do hnízda na stromě');
        const shown = [['schránka', JSON.stringify([Nest.giftRowView(row).title, Nest.giftRowView(row).text])], ['rozbalení', BalicekUi.revealHtml(h, { box: got.box, got: got.got })],
            ['seznam', ObsahUi.listHtml(h, got.box, 'x')], ['ikony', ObsahUi.stripHtml(h, got.box, 'x')]];
        assert.match(shown[1][1], /Vejce jsou ve skladu, mladý tvor je v hnízdě a ostatní je v zásobě Hnízda\./);
        // Podruhé (druhé zařízení) už vejce mohou ležet jinde, věta to neplete
        const again = Nest.giftRowIn(got.state, row, D, 701);
        assert.equal(again.fresh, false);
        assert.match(BalicekUi.revealHtml(h, { box: again.box, got: again.got }), /Vejce jsou v Hnízdě/);
        let state = got.state;
        for (const [n, id] of [a, b].entries()) {
            const moved = Nest.moveToNest(state, id, D, 710 + n);
            assert.ok(moved.ok, moved.reason);
            state = moved.state;
            assert.equal(state.c[id].w, `tajne${n + 1}`, `${sp}: Tajemné hnízdo`);
        }
        const seen = [...shown, ...tour(state, a, ['tajne1', 'tajne2', 'nest'])];
        if (!first) first = { sp, seen };
        else same(seen, first.seen, `${sp} se liší od ${first.sp}`);
    }
});

test('neprozradí: super vzácné vejce nezmění nic v prázdných domovech, které hráč už zná (jen svou cedulku)', () => {
    // Vzhled a jméno vejce se nahradí společným slovem, zbytek stránek všech domovů, nabídek a okna Všechna místa musí být pro všechny tvary stejný
    const base = residents(true);
    const plain = (html, shape) => [`„${Nest.EGG_SHAPES[shape].name}“`, Nest.EGG_SHAPES[shape].name, Nest.EGG_SHAPES[shape].hint, shape].reduce((text, part) => text.split(part).join('VEJCE'), html);
    const walk = (shape) => {
        const state = Nest.devEgg(base, D, { s: shape }, 700).state;
        const { ctl, out } = nestScreens(state, D, { trade, now: 5000 });
        const seen = [];
        for (const place of ['nest', ...Nest.DOMOV_IDS]) {
            ctl.open(place);
            seen.push([`místo ${place}`, plain(out.html.at(-1), shape)]);
            ctl.actions['nest-pick-egg']({ dataset: { place } });
            seen.push([`výběr ${place}`, plain(out.dialogs.at(-1).html, shape)]);
        }
        ctl.actions['nest-places']();
        seen.push(['Všechna místa', plain(out.dialogs.at(-1).html, shape)]);
        return seen;
    };
    // Tvary se stejnou vzácností (rámeček a značka legendárního vejce se liší vzhledem, ne domovem)
    // a stejným prostředím (voda, nebo zem: to hráč pozná záměrně, oddíl 164)
    for (const [legend, water] of [[false, false], [false, true], [true, false], [true, true]]) {
        const shapes = superShapes.filter(shape => shape !== 'novorocni' && !Nest.EGG_SHAPES[shape].divine && Nest.isLegendEgg({ s: shape }) === legend && Nest.isTunka(Nest.tajneSlots({ eg: { s: shape } })[0]) === water);
        if (shapes.length < 2) continue;
        const first = walk(shapes[0]);
        for (const shape of shapes.slice(1)) same(walk(shape), first, `${shape} se liší od ${shapes[0]}`);
    }
});

// ----- Líhnutí odhalí domov -----
const ready = (state, id) => { const place = state.c[id].w; return Nest.devPhase(state, D, 'ready', 900, place).state; };
const egg = (state, shape, now) => {
    const next = Nest.devEgg(state, D, { s: shape }, now).state;
    return { state: next, id: Object.keys(next.c).find(key => !state.c[key]) };
};

test('líhnutí bez obyvatele, s dospělým i s mládětem v domově: domov se ukáže až po vylíhnutí', () => {
    // Nikdo doma: nový domov, mládě v něm hned bydlí
    const first = egg(fresh(), 'supinate', 20);
    assert.deepEqual([...Nest.ownedDomovy(first.state)], [], 'vejce domov nedá');
    const born = Nest.hatch(ready(first.state, first.id), D, '', 901, 'tajne1');
    assert.deepEqual([born.moved, born.fresh, born.left, born.wait], ['sluj', true, '', '']);
    assert.equal(born.state.c[first.id].w, 'sluj');
    assert.ok(!Nest.homeId(born.state, 'tajne1'), 'Tajemné hnízdo je prázdné a zmizí');
    assert.ok(!Nest.domovShown(born.state, 'tajne1'));
    // Dospělý doma: zůstane, dokud se vejce nevylíhne, pak ustoupí do Sovího lesa
    const adult = Nest.devPhase(born.state, D, 5, 902, 'sluj').state;
    const second = egg(adult, 'supinate', 21);
    assert.equal(second.state.c[first.id].w, 'sluj', 'příchod vejce dospělého nevyhodí');
    assert.equal(Nest.settle(second.state, D, 903).state.c[first.id].w, 'sluj');
    const swap = Nest.hatch(ready(second.state, second.id), D, '', 904, 'tajne1');
    assert.deepEqual([swap.moved, swap.fresh, swap.left], ['sluj', false, first.id]);
    assert.equal(swap.state.c[first.id].w, 'forest');
    // Mládě doma: nové počká v Tajemném hnízdě, hráč o něj pečuje a po uvolnění domova se přestěhuje samo
    const third = egg(swap.state, 'supinate', 22);
    const wait = Nest.hatch(ready(third.state, third.id), D, '', 905, 'tajne1');
    assert.deepEqual([wait.moved, wait.wait], ['', 'sluj']);
    assert.equal(wait.state.c[third.id].w, 'tajne1');
    assert.equal(wait.state.c[second.id].w, 'sluj', 'mládě doma zůstane');
    assert.ok(Nest.creatureView(wait.state, third.id, D).list.total > 0, 'mládě má v Tajemném hnízdě péči');
    const grown = Nest.sendToForest(Nest.devPhase(wait.state, D, 5, 906, 'sluj').state, second.id, D, 907).state;
    const after = Nest.settle(grown, D, 908);
    assert.equal(after.state.c[third.id].w, 'sluj');
});

test('víc vajec naráz: každé má své Tajemné hnízdo, všechna se jmenují stejně a rozezná je obrázek a název vejce', () => {
    const shapes = ['supinate', 'ledove', 'zlate', 'supinate', 'zlate'];
    let state = fresh();
    const ids = [];
    shapes.forEach((shape, i) => { const next = egg(state, shape, 40 + i); state = next.state; ids.push(next.id); });
    assert.deepEqual(ids.map(id => state.c[id].w), ['tajne1', 'tajne2', 'tajne3', 'tajne4', 'tajne5']);
    for (const id of ids) assert.equal(Nest.creatureView(state, id, D).list.total, 1, 'o každé vejce jde pečovat');
    for (const place of Nest.TAJNE_IDS) assert.equal(Nest.SITE_INFO[place].name, Nest.isTunka(place) ? 'Tajemná tůňka' : 'Tajemné hnízdo');
    const { ctl, out } = nestScreens(state, D, { now: 5000 });
    ctl.open('tajne1');
    ctl.actions['nest-places']();
    const tiles = out.dialogs.at(-1).html;
    for (const shape of new Set(shapes)) {
        assert.ok(tiles.includes(`vejce-${shape}.webp`), `obrázek ${shape}`);
        assert.ok(tiles.includes(`aria-label="Tajemné hnízdo: ${Nest.EGG_SHAPES[shape].name}`), `popisek ${shape}`);
    }
    const text = (html) => html.replace(/<[^>]*>/g, ' ');
    for (const html of [...out.html, ...out.dialogs.map(d => d.html)]) assert.doesNotMatch(`${text(html)} ${[...html.matchAll(/(?:aria-label|title|alt)="([^"]*)"/g)].map(m => m[1]).join(' ')}`, /[Tt]ajemn\p{L}*( hnízd\p{L}*)? ?\d/u, 'bez čísel');
    // Na Dnes společná péče bez místa (vypadalo by, že všichni bydlí tam)
    assert.equal(ctl.home().text, 'Co dnes potřebuje 0/5');
    // Líhnutí jednoho nechá ostatní na místě
    const born = Nest.hatch(ready(state, ids[1]), D, '', 910, 'tajne2').state;
    assert.equal(born.c[ids[1]].w, 'kra');
    assert.deepEqual(ids.filter((id, i) => i !== 1).map(id => born.c[id].w), ['tajne1', 'tajne3', 'tajne4', 'tajne5']);
});

test('dar, výměna a prodej z Tajemného hnízda: jde jako vejce ze skladu, nabídka ani odmítnutí nezmíní domov', () => {
    const given = egg(residents(true), 'supinate', 50);
    let { state } = given;
    const { id } = given;
    assert.ok(Nest.isTajne(state.c[id].w));
    state = Nest.care(Nest.devGive(state, D, { items: { [Nest.WARM_ITEM]: 3 } }, 51).state, D, 'teplo', Nest.WARM_ITEM, 52, state.c[id].w).state;
    assert.equal(Nest.growth(state.c[id]), 1);
    assert.ok(Nest.canGift(state, id, D).ok && Nest.canTrade(state, id, D).ok && Nest.canMarket(state, id, D).ok);
    assert.ok(Nest.tradeable(state, D).includes(id) && Nest.marketable(state, D).includes(id));
    // Server bere vejce z Hnízda v účtu: tam je ve skladu a o domově ani Tajemném hnízdě nic
    const account = Nest.forAccount({ ...state, c: { vejce: state.c[id] } }).c.vejce;
    assert.deepEqual([account.w, account.tj], ['sklad', 1]);
    const HOMES = new RegExp(`"(${[...Nest.DOMOV_IDS, 'tajne\\d+'].join('|')})"`);
    // (karta vejce má losovaný styl a ten se může jmenovat stejně jako domov, např. louka: o domově nic neříká)
    const text = (value) => JSON.stringify(value, (key, part) => (key === 'ke' ? undefined : part));
    assert.doesNotMatch(text(account), HOMES);
    for (const offer of [Nest.prepareGift(state, id, D), Nest.prepareTrade(state, id, D)]) {
        assert.ok(offer.ok, offer.reason);
        assert.doesNotMatch(text(offer.payload), HOMES);
    }
    // Příjemce ho má ve skladu i s péčí, od něj může do Tajemného hnízda; dárce vejce už nemá
    const offer = Nest.prepareGift(state, id, D);
    const got = Nest.giftIn(fresh('prijemce'), { id: GID, creature: id, payload: { ...offer.payload, c: { ...offer.payload.c, tj: 1 } }, from: 'Kamarád' }, D, 60);
    assert.equal(got.state.c[got.id].w, 'sklad');
    assert.equal(Nest.growth(got.state.c[got.id]), 1);
    const sent = Nest.giftOut(state, { id, key: offer.key, to: 'Kamarád' }, D, 61);
    assert.ok(sent.ok && !Nest.homeId(sent.state, 'tajne1'));
    // Vrácený dárek je zpátky ve skladu
    const back = Nest.giftBack(sent.state, { id: GID, key: offer.key, creature: id, payload: offer.payload }, day(3), 62);
    assert.ok(back.ok);
    assert.equal(back.state.c[id].w, 'sklad');
    // Důvody odmítnutí u vejce přijatého před chvílí (a z hnízda na stromě)
    const kept = Nest.moveToNest(got.state, got.id, D, 63).state;
    for (const check of ['canGift', 'canTrade', 'canMarket']) {
        const why = Nest[check](kept, got.id, D);
        assert.equal(why.ok, false);
        assert.doesNotMatch(why.reason, /domov|Tajemn/i);
    }
});

// ----- Dvě zařízení: nové × starší verze aplikace -----
// Starší verze pole tj nezná: při načtení ho zahodí a vejce vidí ve skladu, mládě u babičky
const oldRead = (account) => { const s = copy(account); for (const c of Object.values(s.c)) delete c.tj; return s; };

test('sloučení se starší verzí tam a zpět: vejce se nestěhuje, péče, růst a dečky zůstanou, sklad se nezaplní', () => {
    for (const [name, spec] of [['super vzácné', { s: 'supinate' }], ['přijaté běžné', { s: 'ovalne-hladke', sp: 'kachna' }], ['přijaté s domovem', { s: 'ovalne-mramorovane', sp: 'raptor' }]]) {
        let now = 1000;
        const start = give(fresh(), spec, 70);
        // (vejce z nástrojů dev-… se do účtu nepíše, proto obyčejné id)
        const raw = copy(start);
        raw.c.vejce = { ...raw.c[idOf(70)], ...(spec.sp ? { dr: D } : {}) };
        delete raw.c[idOf(70)];
        raw.g.decky = { d: D, i: { [Nest.WARM_ITEM]: 9 } };
        let fresh2 = Nest.moveToNest(Nest.parse(raw), 'vejce', D, now++).state;
        assert.equal(fresh2.c.vejce.w, 'tajne1', name);
        const at = fresh2.c.vejce.at;
        let account = Nest.forAccount(fresh2);
        let old = oldRead(account);
        const syncNew = (d) => { fresh2 = Nest.settle(Nest.merge(fresh2, Nest.parse(account)), d, now++).state; account = copy(Nest.forAccount(fresh2)); };
        const syncOld = () => { old = copy(Nest.merge(Nest.parse(old), Nest.parse(oldRead(account)))); account = oldRead(old); };
        const warm = Nest.balance(fresh2).items[Nest.WARM_ITEM];
        for (let i = 0; i < 6; i++) {
            const d = day(i);
            fresh2 = Nest.care(fresh2, d, 'teplo', Nest.WARM_ITEM, now++, 'tajne1').state;
            // Několik sloučení za sebou z obou stran
            for (let round = 0; round < 4; round++) { syncNew(d); syncOld(); assert.equal(old.c.vejce.w, 'sklad', `${name}: starší verze ho má ve skladu`); assert.equal(old.c.vejce.st, '', `${name}: nevychladne`); }
            syncNew(d);
            const c = fresh2.c.vejce;
            assert.deepEqual([c.w, c.at, Nest.growth(c), c.done.teplo], ['tajne1', at, i + 1, d], `${name}, den ${i}`);
            assert.equal(Nest.balance(fresh2).items[Nest.WARM_ITEM], warm - i - 1, `${name}: dečky`);
            assert.ok(!Nest.stored(fresh2).includes('vejce'), `${name}: do skladu se nepočítá`);
        }
        // Starší zařízení vejce samo vloží do domova (nebo do hnízda) a hned sloučí: v nové verzi je dál v Tajemném hnízdě se vší péčí
        const home = Nest.isDomov(Nest.homeOf(Nest.EGG_SHAPES[spec.s].sp || spec.sp)) ? Nest.homeOf(Nest.EGG_SHAPES[spec.s].sp || spec.sp) : 'nest';
        old.c.vejce.w = home; old.c.vejce.at = now++; account = oldRead(old);
        const moves = [];
        for (let round = 0; round < 6; round++) { syncNew(day(6)); syncOld(); moves.push(fresh2.c.vejce.at); assert.equal(fresh2.c.vejce.w, 'tajne1', `${name}: kolo ${round}`); }
        assert.equal(new Set(moves.slice(1)).size, 1, `${name}: čas přesunu se po usazení nemění (${moves})`);
        assert.equal(Nest.growth(fresh2.c.vejce), 6, `${name}: růst`);
        // Líhnutí v nové verzi: starší vidí mládě doma
        fresh2 = Nest.care(fresh2, day(6), 'teplo', Nest.WARM_ITEM, now++, 'tajne1').state;
        const born = Nest.hatch(fresh2, day(6), '', now++, 'tajne1');
        assert.ok(born.ok, `${name}: ${born.reason}`);
        fresh2 = born.state;
        for (let round = 0; round < 3; round++) { syncNew(day(6)); syncOld(); }
        assert.equal(fresh2.c.vejce.w, born.state.c.vejce.w, name);
        // Mladý pták bez postaveného domova zůstává v Tajemném hnízdě, starší verze ho vidí u babičky
        assert.equal(old.c.vejce.w, Nest.isTajne(fresh2.c.vejce.w) ? 'wait' : fresh2.c.vejce.w, name);
        assert.equal(Object.values(fresh2.c).filter(c => c.w !== 'memory' && (c.sp || '') === born.state.c.vejce.sp).length, 1, `${name}: nezdvojil se`);
    }
});

test('Tajemné hnízdo a sklad: vejce se do limitu skladu nepočítá a přijaté vejce ve skladu nevychladne', () => {
    let state = fresh();
    for (let i = 0; Nest.stored(state).length < Nest.STORE_MAX; i++) state = give(state, { s: 'ovalne-kropenate' }, 80 + i);
    assert.equal(Nest.stored(state).length, Nest.STORE_MAX);
    const got = receive(state, { s: 'ovalne-hladke', sp: 'kachna' }, 700);
    const moved = Nest.moveToNest(got.state, got.id, D, 701);
    assert.ok(moved.ok, moved.reason);
    assert.equal(Nest.stored(moved.state).length, Nest.STORE_MAX);
    // Po STORE_DAYS dnech vejce ze skladu vychladla, opečovávané vejce v Tajemném hnízdě ne (bez péče platí totéž co v každém hnízdě)
    const cared = copy(moved.state);
    cared.c[got.id].done.teplo = day(Nest.STORE_DAYS - 1);
    const later = Nest.settle(Nest.parse(cared), day(Nest.STORE_DAYS), 702).state;
    assert.equal(later.c[got.id].w, 'tajne1');
    assert.equal(Nest.stored(later).length, 0);
    // Super vzácné vejce nevychladne nikdy: bez péče ho Mudrlant uklidí do skladu a domov z něj znovu nevznikne
    const rare = egg(fresh(), 'supinate', 90);
    const tidy = Nest.settle(rare.state, day(40), 704);
    assert.equal(tidy.state.c[rare.id].w, 'sklad');
    assert.ok(tidy.events.some(e => e.kind === 'super-stored'));
    // Ve starší verzi (ve skladu bez dne uložení) přijaté vejce nevychladne ani po měsíci
    const account = Nest.forAccount({ ...moved.state, c: { vejce: moved.state.c[got.id] } });
    const old = Nest.settle(Nest.parse(oldRead(account)), day(30), 703).state;
    assert.ok(old.c.vejce && old.c.vejce.w !== 'memory');
    // Texty o vychladnutí berou stejné pravidlo jako hra: koupené běžné vejce vychladne, přijaté, super vzácné, z balíčku a od páru ne
    const plain = state.c[Nest.stored(state)[0]];
    assert.equal(Nest.storeKeeps(plain), false);
    assert.equal(Nest.storeKeeps(moved.state.c[got.id]), true);
    assert.equal(Nest.storeKeeps(rare.state.c[rare.id]), true);
    assert.equal(Nest.storeKeeps({ ...plain, bal: 1 }), true);
    assert.equal(Nest.storeKeeps({ ...plain, rd: {} }), true);
});
