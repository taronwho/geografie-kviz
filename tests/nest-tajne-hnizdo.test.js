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
const LIVE = Nest.READY_IDS.filter(sp => Nest.isDomov(Nest.homeOf(sp)) || HOSTS.includes(sp) || ['sycek', 'sykora'].includes(sp));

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
const residents = (away) => {
    let state = fresh('domovy');
    Nest.DOMOV_IDS.forEach((home, i) => {
        const sp = Nest.DOMOVY[home].sp[0];
        const now = 100 + i;
        state = give(state, { s: 'ovalne-hladke', sp }, now);
        const c = state.c[idOf(now)];
        Object.assign(c, { hatched: day(-60), adult: day(-20), gn: Nest.growOf(sp)[5], got: day(-80), name: `Obyvatel ${i + 1}`, w: away ? 'forest' : home, st: '' });
    });
    state = Nest.settle(Nest.parse(copy(state)), D, 200).state;
    for (const home of Nest.DOMOV_IDS) assert.equal(Boolean(Nest.homeId(state, home)), !away, home);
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
            return [...[d.name, d.short, d.where, d.to].map(name => ({ what: `domov ${name}`, re: word(name) })), { what: `id domova ${home}`, re: new RegExp(`"${home}"|domov-${home}`) }];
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
    for (const shape of superShapes) {
        const { sp, name, hint } = Nest.EGG_SHAPES[shape];
        const now = 11;
        for (const place of ['tajne', 'sklad']) {
            let state = Nest.devEgg(fresh(), D, { s: shape }, now).state;
            const id = Object.keys(state.c).find(key => state.c[key].eg.s === shape);
            assert.equal(state.c[id].w, 'tajne1', shape);
            if (place === 'sklad') { state = copy(state); state.c[id].w = 'sklad'; state.c[id].st = D; state = Nest.parse(state); }
            for (const [where, html] of tour(state, id, place === 'tajne' ? ['tajne1', 'nest'] : ['nest'])) {
                // Jméno a popis vejce jsou záměrně dál vidět (Goliášovo, Ruměnicové, Šupinaté vejce)
                const text = html.split(name).join('').split(hint).join('');
                for (const { what, re } of secrets(sp)) assert.doesNotMatch(text, re, `${name}, ${where}: ${what}`);
            }
        }
        // Kontrola testu: po vylíhnutí jméno druhu i domov na stejných obrazovkách jsou
        const born = Nest.devPhase(Nest.devEgg(fresh(), D, { s: shape }, now).state, D, 1, 12, 'tajne1').state;
        const id = Object.keys(born.c).find(key => born.c[key].eg.s === shape);
        assert.equal(born.c[id].w, Nest.homeOf(sp), shape);
        const all = tour(born, id, [Nest.homeOf(sp)]).map(([, html]) => html).join('\n');
        assert.ok(secrets(sp).filter(({ what, re }) => /^druh/.test(what) && re.test(all)).length, `${name}: druh po vylíhnutí`);
        assert.ok(secrets(sp).filter(({ what, re }) => /domov/.test(what) && re.test(all)).length >= 2, `${name}: domov po vylíhnutí`);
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
                    const homes = home === 'domovy prázdné' && tier === 'bezne' && place === 'sklad' ? Nest.DOMOV_IDS : [];
                    const seen = tour(state, got.id, [...(place === 'tajne' ? ['tajne1', 'nest'] : ['nest']), ...homes]);
                    if (!first) first = { sp, seen };
                    else same(seen, first.seen, `${home}, ${tier}, ${place}: ${sp} se liší od ${first.sp}`);
                }
            }
        }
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
    for (const legend of [false, true]) {
        const shapes = superShapes.filter(shape => Nest.isLegendEgg({ s: shape }) === legend);
        const first = walk(shapes[0]);
        for (const shape of shapes.slice(1)) same(walk(shape), first, `${shape} se liší od ${shapes[0]}`);
    }
});
