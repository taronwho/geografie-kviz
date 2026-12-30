// Hnízdo, oddíl 25 (docs/SOVICKA.md): další hnízda ze stavby. Materiál (větvičky, mech, vlna) z her, péče, Sovího lesa a strážce,
// denní strop her, šest kroků stavby (pořadí, materiál, dokončení; od 14. 12. 2026, dřív tři etapy), převod rozestavěných hnízd
// (každý dřívější stav dá stejný zůstatek a stejná hnízda), ceny kroků (součet = stará etapa, nic dvakrát, ani se starší aplikací),
// více hnízd naráz (péče podle místa, vejce do volného hnízda, dospělý z lesa domů, Tržnice), oprava stavu (tvor v nepostaveném
// hnízdě uhne), migrace uložení na verzi 7, sloučení zařízení (stavba a materiál se nezdvojí ani neztratí) a tempo stavby (simulace
// běžného hraní: od 16. 12. 2026 za polovinu materiálu lípa za 1–1,5 měsíce, skála celkem za 2–3 měsíce; se šesti kroky přesně
// stejně jako se třemi etapami).
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const DAY = '2026-11-20';
const NOW = 1764000000000;
const ago = (n) => Nest.addDays(DAY, -n);
const base = (extra) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: '', got: ago(2), hatched: '', st: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'sklad', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
const owl = (w, extra = {}) => base({ sp: 'sycek', got: ago(30), hatched: ago(23), grown: Array.from({ length: 10 }, (_, i) => ago(10 - i)), gn: 6, done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, name: 'Pírko', nameAt: 1, w, ...extra });
const make = ({ c = { tvor: owl('nest') }, g = {}, bd = null, v = Nest.VERSION } = {}) => Nest.parse({
    v, seed: 'testseed', start: ago(60), offer: { n: 0, next: '' }, c, x: {},
    g: { 'test|start': { d: ago(2), f: 300, i: { brouci: 5, koupel: 3, klubicko: 3, lampicka: 3, decka: 5 } }, ...g },
    dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, ...(bd ? { bd } : {})
});
const mats = (state) => Object.fromEntries(Nest.MATERIALS.map(id => [id, Nest.balance(state).items[id] || 0]));
// Materiál v odměnách (strop 100 kusů na položku v jedné odměně): kolik čeho, rozdělené do více klíčů
const give = (counts) => {
    const out = {};
    let n = 0;
    for (const [id, total] of Object.entries(counts)) for (let left = total; left > 0; left -= 100) out[`test|mat${n++}`] = { d: ago(1), i: { [id]: Math.min(100, left) } };
    return out;
};
const LIPA = { 'lipa|1': ago(9), 'lipa|2': ago(8), 'lipa|3': ago(7) };
const LIPA_COST = { vetvicky: 70, mech: 55, vlna: 20 };
// Ceny tří etap (dvojic kroků, hraniční klíč „místo|k“ v bd); od 16. 12. 2026 poloviční: dřív lípa 80 V + 20 M, 40 V + 60 M,
// 20 V + 30 M + 40 Vl, skála 90 V + 25 M, 50 V + 75 M, 20 V + 30 M + 50 Vl (u skály se půlka kusu mechu zaokrouhlí dolů)
const OLD = {
    lipa: [{ vetvicky: 40, mech: 10 }, { vetvicky: 20, mech: 30 }, { vetvicky: 10, mech: 15, vlna: 20 }],
    skala: [{ vetvicky: 45, mech: 12 }, { vetvicky: 25, mech: 37 }, { vetvicky: 10, mech: 15, vlna: 25 }]
};
const minus = (a, ...costs) => { const out = { ...a }; for (const c of costs) for (const [id, n] of Object.entries(c)) out[id] = (out[id] || 0) - n; return out; };
// Co uloží a přečte starší aplikace (bez kroků): poloviční klíče zahodí (dřívější cleanBuild)
const oldView = (state) => Nest.parse({ ...state, bd: Object.fromEntries(Object.entries(state.bd || {}).filter(([key]) => /^(lipa|skala)\|[1-3]$/.test(key))) });
const oldBuild = (state, key, day) => Nest.parse({ ...state, bd: { ...(state.bd || {}), [key]: day } });

test('materiál: tři druhy, předměty bez ceny, jen do zásoby; místa a etapy', () => {
    assert.deepEqual(Nest.MATERIALS, ['vetvicky', 'mech', 'vlna']);
    for (const id of Nest.MATERIALS) {
        const item = Nest.ITEMS[id];
        assert.ok(item.mat && item.tier === 'mat' && !item.price && !item.need && !item.cure, id);
        assert.ok(!Nest.MARKET_ITEMS.includes(id), `${id} se neprodává`);
        assert.equal(Nest.itemArt(id), `icons/hnizdo/predmet-${id}.webp`);
    }
    // Za hnízdy a krmítkem jsou speciální domovy tvorů a na konci Tajemná hnízda vajec (docs/sovicka/72-specialni-domovy.md)
    assert.deepEqual(Nest.HOMES, ['nest', 'lipa', 'skala', 'krmitko', ...Nest.DOMOV_IDS, ...Nest.TAJNE_IDS]);
    assert.deepEqual(Nest.SITES, ['lipa', 'skala']);
    assert.equal(Nest.STAGE_COUNT, 6);
    for (const site of Nest.SITES) {
        assert.equal(Nest.STAGES[site].length, Nest.STAGE_COUNT);
        assert.ok(Nest.SITE_INFO[site].name && Nest.SITE_INFO[site].text);
        assert.equal(Nest.sceneArt(site, 'noc'), `icons/hnizdo/${site}-noc.webp`);
        assert.equal(Nest.emptyArt(site), `icons/hnizdo/${site}-prazdna.webp`);
        // Kroky: krátký název a věta (z čeho a proč), bez tří teček; obrázek kroku ve stejném rámečku
        for (const [i, st] of Nest.STAGES[site].entries()) {
            assert.ok(st.name.length <= 20 && st.text.length <= 80 && /\.$/.test(st.text) && !/…|\.\.\./.test(st.name + st.text), `${site} ${i + 1}: ${st.name} / ${st.text}`);
            assert.equal(Nest.stageArt(site, i + 1), `icons/hnizdo/stavba-${site}-${i + 1}.webp`);
            assert.equal(Nest.stepKey(site, i + 1), `${site}|${Math.ceil((i + 1) / 2)}${i % 2 ? '' : 'a'}`);
        }
        // Dva kroky dají dohromady přesně starou etapu (tempo se nemění) a první krok je nejvýš celá etapa
        for (let k = 1; k <= 3; k++) {
            const [a, b] = [Nest.STAGES[site][2 * k - 2].need, Nest.STAGES[site][2 * k - 1].need];
            assert.deepEqual(minus(OLD[site][k - 1], a, b), Object.fromEntries(Object.keys(OLD[site][k - 1]).map(id => [id, 0])), `${site} etapa ${k}`);
            assert.ok(Object.keys(a).every(id => id in OLD[site][k - 1]) && Object.keys(b).every(id => id in OLD[site][k - 1]), `${site} etapa ${k}: jen materiál staré etapy`);
            assert.deepEqual(Nest.stageNeed(`${site}|${k}`), OLD[site][k - 1], `${site}|${k} stojí jako dřív`);
            assert.deepEqual(Nest.stageNeed(`${site}|${k}a`), a, `${site}|${k}a stojí první krok`);
            assert.deepEqual(Nest.stageNeed(`${site}|${k}a`, { [`${site}|${k}`]: DAY }), {}, `${site}|${k}a vedle ${site}|${k} nestojí nic`);
        }
    }
    // Rozdělení cen (V = větvičky, M = mech, Vl = vlna)
    const need = (site) => Nest.STAGES[site].map(st => [st.need.vetvicky || 0, st.need.mech || 0, st.need.vlna || 0]);
    assert.deepEqual(need('lipa'), [[25, 0, 0], [15, 10, 0], [15, 12, 0], [5, 18, 0], [5, 7, 7], [5, 8, 13]]);
    assert.deepEqual(need('skala'), [[28, 0, 0], [17, 12, 0], [18, 15, 0], [7, 22, 0], [5, 7, 10], [5, 8, 15]]);
    assert.deepEqual(Nest.STAGES.lipa.map(st => st.name), ['Základ z větviček', 'Věnec z větviček', 'Mech do mezer', 'Mechový polštář', 'Chomáčky vlny', 'Teplá výstelka']);
    // Skála je dražší než lípa
    const sum = (site) => Nest.STAGES[site].reduce((n, st) => n + Object.values(st.need).reduce((a, b) => a + b, 0), 0);
    // Od 16. 12. 2026 za polovinu (dřív 290 a 340)
    assert.equal(sum('lipa'), 145);
    assert.equal(sum('skala'), 169);
    assert.equal(Nest.sceneArt('nest', 'den'), 'icons/hnizdo/hnizdo-den.webp');
    assert.equal(Nest.sceneArt('krmitko', 'den'), 'icons/hnizdo/krmitko-den.webp');
});

test('materiál z her: Kvíz dne vždy větvičky a kus navíc, ostatní hry kus; strop 5 kusů z her denně', () => {
    let s = make();
    const kviz = Nest.reward(s, 'kviz', { today: DAY });
    assert.ok(kviz.grant.i.vetvicky >= 1, 'Kvíz dne dá větvičky');
    assert.equal(Nest.MATERIALS.reduce((n, id) => n + (kviz.grant.i[id] || 0), 0), 2);
    s = kviz.state;
    for (const game of ['dnes', 'retezovka', 'tajemna', 'razeni', 'skladacka']) s = Nest.reward(s, game, { today: DAY, count: 3 }).state;
    for (let i = 0; i < 15; i++) s = Nest.reward(s, 'trenink', { today: DAY }).state;
    assert.equal(Nest.matsOn(s, DAY), Nest.MAT_DAY_CAP, 'z her nejvýš 5 kusů denně');
    // Druhý den zase
    const next = Nest.reward(s, 'kviz', { today: Nest.addDays(DAY, 1) });
    assert.equal(Nest.matsOn(next.state, Nest.addDays(DAY, 1)), 2);
    // Bez Hnízda nic, po dostavění všeho už materiál nepřichází
    assert.equal(Nest.reward(Nest.emptyState('dx'), 'kviz', { today: DAY }).grant, null);
    const done = make({ bd: { ...LIPA, 'skala|1': ago(3), 'skala|2': ago(2), 'skala|3': ago(1) } });
    assert.equal(Nest.building(done), false);
    const after = Nest.reward(done, 'kviz', { today: DAY });
    assert.ok(Nest.MATERIALS.every(id => !(after.grant.i || {})[id]), 'všechno stojí: žádný materiál');
});

test('materiál z péče (jednou denně), z dárku Sovího lesa (jednou denně) a od strážce hnízda', () => {
    // Péče: poslední potřeba dne dá kus mechu nebo vlny, další tvor téhož dne už ne
    let s = make({ c: { tvor: owl('nest'), druha: owl('lipa', { name: 'Lístek' }) }, bd: LIPA, g: give(LIPA_COST) });
    let mat = null;
    for (const need of ['hlad', 'cistota', 'nalada', 'odpocinek', 'voda']) {
        const item = { hlad: 'brouci', cistota: 'koupel', nalada: 'klubicko', odpocinek: 'lampicka', voda: null }[need];
        const r = Nest.care(s, DAY, need, item, NOW, 'nest');
        assert.ok(r.ok, need);
        s = r.state;
        if (r.mats) mat = r.mats;
    }
    assert.ok(mat && (mat.mech || mat.vlna), 'hotová péče dala mech nebo vlnu');
    assert.ok(s.g[`${DAY}|mat|pece`]);
    let second = null;
    for (const need of ['hlad', 'cistota', 'nalada', 'odpocinek', 'voda']) {
        const item = { hlad: 'brouci', cistota: 'koupel', nalada: 'klubicko', odpocinek: 'lampicka', voda: null }[need];
        const r = Nest.care(s, DAY, need, item, NOW, 'lipa');
        assert.ok(r.ok, `lípa ${need}`);
        s = r.state;
        if (r.mats) second = r.mats;
    }
    assert.equal(second, null, 'materiál za péči jen jednou denně');
    // Soví les: první dárek dne s materiálem, další dárek téhož dne už bez
    const forest = make({ c: Object.fromEntries(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id, i) => [id, base({ sp: 'kalous', got: ago(100), hatched: ago(93), gn: 70, w: 'forest', at: i + 1, adult: ago(20), name: id })])) });
    let fs = forest;
    let withMat = 0;
    for (let k = 0; k < 40; k++) {
        const day = Nest.addDays(DAY, k);
        for (const id of Nest.forest(fs)) if (Nest.giftReady(fs, id, day)) {
            const r = Nest.claimGift(fs, id, day);
            fs = r.state;
        }
        const got = Nest.matsOn(fs, day, 'les');
        assert.ok(got <= 1, `les nejvýš 1 kus denně (${day}: ${got})`);
        withMat += got;
    }
    assert.ok(withMat >= 10, `za 40 dní z lesa materiál (${withMat})`);
    // Strážce: k dárku talentu chomáček vlny
    const guard = make({ c: { tvor: owl('nest'), pust: base({ sp: 'pustik', got: ago(100), hatched: ago(93), gn: 70, w: 'forest', at: 2, adult: ago(20), name: 'Hlídač', sb: { p: 30 } }) } });
    const chosen = Nest.setHelper(guard, 'gd', 'pust', DAY, NOW).state;
    const settled = Nest.settle(chosen, DAY, NOW);
    const ev = settled.events.find(e => e.kind === 'talent');
    assert.ok(ev, 'strážce dal dárek');
    assert.equal(ev.items.vlna, 1, 'a k němu chomáček vlny');
});

test('stavba: šest kroků po pořadí, chybějící materiál, dokončení lípy, pak skála; materiál se odečte po krocích', () => {
    const start = { vetvicky: 400, mech: 300, vlna: 100 };
    let s = make({ g: give(start) });
    let info = Nest.buildInfo(s, DAY);
    assert.equal(info.site, 'lipa');
    assert.equal(info.stage, 0);
    assert.equal(info.stages.length, 6);
    assert.equal(info.current.name, 'Základ z větviček');
    assert.equal(info.pct, Math.floor(25 / 145 * 100), 'na 1. krok je všechno (25 z 145)');
    assert.deepEqual(info.day, { got: 0, cap: 5, all: 0, duel: 0, duelCap: 6, conquest: 0, conquestCap: 5 });
    assert.ok(info.can);
    const keys = ['lipa|1a', 'lipa|1', 'lipa|2a', 'lipa|2', 'lipa|3a', 'lipa|3'];
    let spent = {};
    for (let n = 1; n <= 6; n++) {
        const r = Nest.buildStage(s, DAY, NOW);
        assert.ok(r.ok, `krok ${n}`);
        assert.equal(r.stage, n);
        assert.equal(r.done, n === 6);
        assert.deepEqual(Object.keys(r.state.bd), keys.slice(0, n), `krok ${n} zapíše ${keys[n - 1]}`);
        // Každý krok stojí právě svou cenu (sudý = plná cena etapy minus už zaplacená polovina)
        spent = minus(spent, Nest.STAGES.lipa[n - 1].need);
        assert.deepEqual(mats(r.state), minus(start, ...Object.entries(spent).map(([id, v]) => ({ [id]: -v }))), `krok ${n}: zůstatek`);
        assert.equal(Nest.siteBuilt(r.state, 'lipa'), n === 6, 'hnízdo stojí až po 6. kroku');
        if (n < 6) assert.equal(Nest.buildInfo(r.state, DAY).stages.filter(st => st.done).length, n);
        s = r.state;
    }
    assert.deepEqual(mats(s), { vetvicky: 330, mech: 245, vlna: 80 }, 'celkem jako za tři etapy');
    assert.deepEqual(Nest.builtNests(s), ['nest', 'lipa']);
    info = Nest.buildInfo(s, DAY);
    assert.equal(info.site, 'skala');
    assert.equal(info.index, 3, 'třetí hnízdo');
    // Chybí materiál: neprojde a řekne co
    const poor = make({ g: give({ vetvicky: 10 }) });
    const no = Nest.buildStage(poor, DAY, NOW);
    assert.equal(no.ok, false);
    assert.match(no.reason, /krok/);
    assert.deepEqual(Nest.buildInfo(poor, DAY).missing, { vetvicky: 15, mech: 0, vlna: 0 });
    // Skála celá a pak už nic
    for (let n = 1; n <= 6; n++) s = Nest.buildStage(s, DAY, NOW).state;
    assert.deepEqual(Nest.builtNests(s), ['nest', 'lipa', 'skala']);
    assert.equal(Nest.buildStage(s, DAY, NOW).ok, false);
    assert.equal(Nest.buildInfo(s, DAY).done, true);
    assert.deepEqual(mats(s), { vetvicky: 250, mech: 181, vlna: 55 });
    // Bez Hnízda nejde stavět
    assert.equal(Nest.buildStage(Nest.emptyState('d'), DAY, NOW).ok, false);
});

test('rozestavěná hnízda: každý dřívější stav bd dá stejný zůstatek materiálu a stejná hnízda, hotová etapa = dva kroky', () => {
    const start = { vetvicky: 500, mech: 400, vlna: 200 };
    const prefixes = (site) => [0, 1, 2, 3].map(k => Object.fromEntries(Array.from({ length: k }, (_, i) => [`${site}|${i + 1}`, ago(20 - i)])));
    // Všechny dřívější stavy (etapy po sobě u lípy i skály) a dva poškozené (etapa přeskočená)
    const states = [];
    for (const lipa of prefixes('lipa')) for (const skala of prefixes('skala')) states.push({ ...lipa, ...skala });
    states.push({ 'lipa|1': ago(9), 'lipa|3': ago(7) }, { ...LIPA, 'skala|2': ago(3) });
    for (const bd of states) {
        const s = make({ bd: Object.keys(bd).length ? bd : null, g: give(start) });
        const oldCost = Object.keys(bd).map(key => OLD[key.split('|')[0]][Number(key.split('|')[1]) - 1]);
        assert.deepEqual(mats(s), minus(start, ...oldCost), `${Object.keys(bd)}: zůstatek jako dřív`);
        const oldBuilt = ['nest', ...Nest.SITES.filter(site => [1, 2, 3].every(k => bd[`${site}|${k}`]))];
        assert.deepEqual(Nest.builtNests(s), oldBuilt, `${Object.keys(bd)}: postavená hnízda jako dřív`);
        for (const site of Nest.SITES) {
            let k = 0;
            while (k < 3 && bd[`${site}|${k + 1}`]) k++;
            assert.equal(Nest.stagesDone(s, site), 2 * k, `${site}: ${k} etap = ${2 * k} kroků`);
        }
        // Uložení a sloučení se starší aplikací nic nemění
        assert.deepEqual(Nest.parse(JSON.parse(JSON.stringify(s))).bd, s.bd);
        assert.deepEqual(mats(Nest.merge(s, oldView(s), DAY, NOW)), mats(s));
    }
    // Hotová 1. etapa ze 3: hráč je na 3. kroku ze 6 a staví dřív (na 3. krok stačí polovina dřívější 2. etapy)
    const one = make({ bd: { 'lipa|1': ago(9) }, g: give({ vetvicky: 15 + 40, mech: 12 + 10 }) });
    const info = Nest.buildInfo(one, DAY);
    assert.equal(info.stage, 2);
    assert.equal(info.current.name, 'Mech do mezer');
    assert.deepEqual(info.stages.map(st => st.done), [true, true, false, false, false, false]);
    assert.equal(info.stages[0].day, ago(9), 'den první poloviny = den staré etapy');
    assert.ok(info.can, 'na 3. krok stačí V15 M12 (celá 2. etapa stojí V20 M30)');
    const built = Nest.buildStage(one, DAY, NOW);
    assert.ok(built.ok && built.stage === 3);
    assert.deepEqual(built.state.bd, { 'lipa|1': ago(9), 'lipa|2a': DAY });
    // Materiál na celou starou etapu: dva kroky za sebou, pak už ne
    let two = make({ bd: { 'lipa|1': ago(9) }, g: give({ vetvicky: 40 + 20, mech: 10 + 30 }) });
    for (const n of [3, 4]) { const r = Nest.buildStage(two, DAY, NOW); assert.ok(r.ok && r.stage === n, `krok ${n}`); two = r.state; }
    assert.equal(Nest.buildStage(two, DAY, NOW).ok, false);
    assert.deepEqual(mats(two), { vetvicky: 0, mech: 0, vlna: 0 });
});

test('starší aplikace a sloučení: poloviční klíč starší aplikace zahodí, sloučení ho vrátí, nic se nestrhne dvakrát; zůstatek pod nulou je 0', () => {
    const start = { vetvicky: 200, mech: 150, vlna: 60 };
    const fresh = make({ g: give(start) });
    // Nová aplikace postaví 1. krok (poloviční klíč), starší aplikace na druhém zařízení ho nevidí a postaví celou 1. etapu
    const a = Nest.buildStage(fresh, DAY, NOW).state;
    assert.deepEqual(a.bd, { 'lipa|1a': DAY });
    const old = oldView(a);
    assert.equal(old.bd, undefined, 'starší aplikace poloviční klíč zahodí');
    assert.deepEqual(mats(old), start);
    const b = oldBuild(old, 'lipa|1', Nest.addDays(DAY, 1));
    const m = Nest.merge(a, b, Nest.addDays(DAY, 1), NOW);
    assert.deepEqual(m.bd, { 'lipa|1a': DAY, 'lipa|1': Nest.addDays(DAY, 1) }, 'sloučení poloviční klíč vrátí');
    assert.deepEqual(mats(m), minus(start, OLD.lipa[0]), 'zaplacená jen celá etapa, polovina ne dvakrát');
    assert.equal(Nest.stagesDone(m, 'lipa'), 2);
    assert.deepEqual(Nest.merge(b, a, DAY, NOW).bd, m.bd, 'pořadí sloučení nehraje roli');
    // Starší aplikace, která uložila sloučený stav, poloviční klíč znovu zahodí: zůstatek tam i tady stejný
    assert.deepEqual(mats(oldView(m)), mats(m));
    // Dvě nová zařízení postaví stejné kroky: zaplaceno jednou
    const c1 = [1, 2, 3].reduce(st => Nest.buildStage(st, DAY, NOW).state, fresh);
    const c2 = [1, 2, 3, 4].reduce(st => Nest.buildStage(st, Nest.addDays(DAY, 1), NOW).state, fresh);
    const cm = Nest.merge(c1, c2, Nest.addDays(DAY, 1), NOW);
    assert.deepEqual(cm.bd, { 'lipa|1a': DAY, 'lipa|1': DAY, 'lipa|2a': DAY, 'lipa|2': Nest.addDays(DAY, 1) });
    assert.deepEqual(mats(cm), minus(start, OLD.lipa[0], OLD.lipa[1]));
    assert.equal(Nest.stagesDone(cm, 'lipa'), 4);
    // Souběh se starší aplikací, která materiál mezitím utratila jinak: zůstatek by vyšel pod nulou (V −10, M −12), zásoba i okno
    // ukážou 0 a nic nespadne
    const broke = make({ bd: { 'lipa|1a': DAY, 'lipa|1': DAY, 'lipa|2a': DAY }, g: give({ vetvicky: 45, mech: 10 }) });
    assert.deepEqual(mats(broke), { vetvicky: 0, mech: 0, vlna: 0 });
    const bi = Nest.buildInfo(broke, DAY);
    assert.deepEqual(bi.have, { vetvicky: 0, mech: 0, vlna: 0 });
    assert.deepEqual(bi.missing, { vetvicky: 5, mech: 18, vlna: 0 });
    assert.equal(bi.can, false);
    assert.ok(bi.pct >= 0 && bi.pct <= 100);
    assert.equal(Nest.buildStage(broke, DAY, NOW).ok, false);
});

test('více hnízd: péče podle místa, vejce ze skladu do volného hnízda i do vybraného, Tržnice, Půlnoční výzva, dospělý z lesa', () => {
    const s = make({
        c: { tvor: owl('nest'), e1: base({ st: ago(1), at: 2 }), e2: base({ st: ago(1), at: 3, eg: { s: 'kulate-hladke', c: 'modra' } }), kal: base({ sp: 'kalous', got: ago(100), hatched: ago(93), gn: 70, w: 'forest', at: 4, adult: ago(20), name: 'Hůhů' }) },
        bd: { ...LIPA, 'skala|1': ago(3), 'skala|2': ago(2), 'skala|3': ago(1) }, g: give({ vetvicky: 300, mech: 240, vlna: 90 })
    });
    assert.equal(Nest.freeHome(s), 'lipa');
    // Bez cíle do prvního volného hnízda (lípa), s cílem do vybraného (skála)
    const a = Nest.moveToNest(s, 'e1', DAY, NOW);
    assert.ok(a.ok);
    assert.equal(a.place, 'lipa');
    const b = Nest.moveToNest(a.state, 'e2', DAY, NOW, 'skala');
    assert.ok(b.ok);
    assert.equal(b.place, 'skala');
    assert.equal(b.state.c.tvor.w, 'nest', 'sovička v dubu zůstala');
    // Krmítko jen pro Vánočního tvora, nepostavené hnízdo nikdo
    assert.equal(Nest.moveToNest(s, 'e1', DAY, NOW, 'krmitko').ok, false);
    const unbuilt = make({ c: { e1: base({ st: ago(1) }) } });
    assert.equal(Nest.moveToNest(unbuilt, 'e1', DAY, NOW, 'lipa').ok, false);
    // Péče v lípě: jen vejce v lípě, dub se nemění
    const warm = Nest.care(b.state, DAY, 'teplo', 'decka', NOW, 'lipa');
    assert.ok(warm.ok);
    assert.equal(warm.state.c.e1.done.teplo, DAY);
    assert.deepEqual(warm.state.c.tvor.done, b.state.c.tvor.done);
    assert.equal(Nest.care(b.state, DAY, 'teplo', 'decka', NOW, 'nest').ok, false, 'sovička v dubu teplo nepotřebuje');
    // Denní balíček: dečka za každé vejce (lípa i skála)
    const quiz = Nest.reward(b.state, 'kviz', { today: DAY });
    assert.equal(quiz.grant.i.decka, 2);
    // Přehled pro Dnes: všechna hnízda
    const home = Nest.homeView(b.state, DAY, 10);
    assert.deepEqual(home.homes.map(h => [h.place, h.id]), [['nest', 'tvor'], ['lipa', 'e1'], ['skala', 'e2']]);
    assert.deepEqual(home.others.map(h => h.place), ['lipa', 'skala']);
    // Všechna hnízda plná: dospělý z lesa nemá kam, Tržnice prodá vejce do skladu
    assert.equal(Nest.canBringHome(b.state, 'kal'), false);
    const market = Nest.marketEggs(b.state, DAY)[0];
    const bought = Nest.buyEgg(b.state, DAY, market.id, NOW);
    assert.ok(bought.ok);
    assert.equal(bought.place, 'sklad');
    // Volná skála: Tržnice dá vejce do ní, dospělý z lesa jde do ní
    const freeSkala = Nest.moveToNest(s, 'e1', DAY, NOW).state;
    assert.equal(Nest.freeHome(freeSkala), 'skala');
    const bought2 = Nest.buyEgg(freeSkala, DAY, market.id, NOW);
    assert.equal(bought2.place, 'skala');
    assert.equal(bought2.state.c[market.id].w, 'skala');
    const home2 = Nest.bringHome(freeSkala, 'kal', DAY, NOW);
    assert.ok(home2.ok);
    assert.equal(home2.place, 'skala');
    assert.equal(Nest.buyEgg(s, DAY, market.id, NOW, 'skala').place, 'skala', 'Tržnice do hnízda, odkud hráč přišel');
    assert.equal(Nest.buyEgg(s, DAY, market.id, NOW, 'nest').place, 'lipa', 'obsazený dub: první volné hnízdo');
    const toLipa = Nest.bringHome(s, 'kal', DAY, NOW, 'skala');
    assert.equal(toLipa.place, 'skala', 'z lesa do vybraného hnízda');
    // Půlnoční výzva: Novoroční vejce na svou louku, hnízda na stromě zůstanou volná
    const mid = Nest.midnightReward(s, { today: DAY, season: 2026, now: NOW });
    assert.equal(mid.grant.place, 'ctyrlistky');
    assert.equal(mid.state.c[mid.grant.id].w, 'ctyrlistky');
    // Strážce hlídá všechna hnízda (dárek jde do společné zásoby)
    assert.deepEqual(Nest.HOMES.map(p => Nest.homeId(b.state, p)).filter(Boolean), ['tvor', 'e1', 'e2']);
});

test('oprava stavu: tvor v nepostaveném hnízdě uhne (vejce do skladu, mládě k babičce, dospělý do lesa), Vánoční tvor nesmí do lípy', () => {
    const s = make({ c: { tvor: owl('nest'), e1: base({ w: 'lipa' }), o: owl('skala', { name: 'Mládě' }), hyl: base({ sp: 'hyl', eg: { s: 'vanocni', c: 'kremova' }, w: 'krmitko', at: 3 }) } });
    const out = Nest.settle(s, DAY, NOW).state;
    assert.equal(out.c.e1.w, 'sklad');
    assert.equal(out.c.o.w, 'wait');
    assert.equal(out.c.hyl.w, 'krmitko');
    const built = make({ c: { hyl: base({ sp: 'hyl', eg: { s: 'vanocni', c: 'kremova' }, w: 'lipa', at: 3 }) }, bd: LIPA, g: give(LIPA_COST) });
    assert.equal(Nest.settle(built, DAY, NOW).state.c.hyl.w, 'sklad', 'hýlek do lípy nepatří');
});

test('migrace: uložení verze 6 se nezmění (jen verze 7), nová pole projdou čištěním, cizí klíče stavby zmizí', () => {
    const old = make({ v: 6 });
    const out = Nest.settle(old, DAY, NOW).state;
    assert.equal(out.v, Nest.VERSION, 'nejnovější verze (od oddílu 27 verze 8)');
    assert.equal(out.bd, undefined);
    assert.deepEqual(Nest.builtNests(out), ['nest']);
    assert.equal(Nest.buildInfo(out, DAY).site, 'lipa');
    const raw = { ...make({ bd: LIPA }), bd: { ...LIPA, 'skala|4': DAY, 'dub|1': DAY, 'lipa|2': 'zitra', 'skala|2a': DAY, 'skala|4a': DAY, 'lipa|1b': DAY, 'lipa|a': DAY } };
    const parsed = Nest.parse(raw);
    assert.deepEqual(Object.keys(parsed.bd).sort(), ['lipa|1', 'lipa|3', 'skala|2a']);
    assert.equal(Nest.stagesDone(parsed, 'lipa'), 2, 'kroky se počítají po sobě (etapa 1 = kroky 1 a 2, etapa 2 chybí)');
    assert.equal(Nest.stagesDone(parsed, 'skala'), 0, 'poloviční klíč 2. etapy bez 1. etapy nic nepostaví');
    // Do účtu stavba jde (forAccount), místa tvorů lipa a skala projdou čištěním
    const acc = Nest.forAccount(make({ c: { tvor: owl('lipa') }, bd: LIPA, g: give(LIPA_COST) }));
    assert.deepEqual(acc.bd, LIPA);
    assert.equal(acc.c.tvor.w, 'lipa');
});

test('sloučení zařízení: stavba z obou, krok postavený na obou se zaplatí jednou, materiál a tvorové se neztratí', () => {
    const start = make({ g: give({ vetvicky: 200, mech: 150, vlna: 60 }) });
    // Zařízení A postaví 1. a 2. krok, zařízení B offline také 1. a 2. krok a ještě 3. a 4.
    const a = [1, 2].reduce(st => Nest.buildStage(st, DAY, NOW).state, start);
    const b = [1, 2, 3, 4].reduce(st => Nest.buildStage(st, Nest.addDays(DAY, 1), NOW).state, start);
    const m = Nest.merge(a, b, Nest.addDays(DAY, 1), NOW);
    assert.deepEqual(m.bd, { 'lipa|1a': DAY, 'lipa|1': DAY, 'lipa|2a': Nest.addDays(DAY, 1), 'lipa|2': Nest.addDays(DAY, 1) });
    assert.deepEqual(mats(m), { vetvicky: 140, mech: 110, vlna: 60 }, 'kroky 1 až 4 zaplacené jen jednou');
    assert.deepEqual(Nest.merge(b, a, DAY, NOW).bd, m.bd, 'pořadí sloučení nehraje roli');
    // Materiál z her pod pevným klíčem se po sloučení nesečte
    const r = Nest.reward(start, 'kviz', { today: DAY }).state;
    assert.deepEqual(mats(Nest.merge(r, r, DAY, NOW)), mats(r));
    // Tvor v lípě na jednom zařízení, druhé (starší aplikace) ho má ve skladu se stejným časem: zůstane v lípě
    const withLipa = make({ c: { tvor: owl('nest'), e1: base({ w: 'lipa', at: 9 }) }, bd: LIPA, g: give(LIPA_COST) });
    const oldApp = make({ c: { tvor: owl('nest'), e1: base({ w: 'sklad', st: ago(1), at: 9 }) } });
    const both = Nest.merge(oldApp, withLipa, DAY, NOW);
    assert.equal(both.c.e1.w, 'lipa');
    assert.deepEqual(both.bd, LIPA);
    // Dva tvorové v téže lípě (z dvou zařízení): zůstane ten, kdo potřebuje péči, druhý uhne, nic se neztratí
    const x = make({ c: { tvor: owl('nest'), e1: base({ w: 'lipa', at: 5 }) }, bd: LIPA, g: give(LIPA_COST) });
    const y = make({ c: { tvor: owl('nest'), o2: owl('lipa', { name: 'Druhá', at: 6 }) }, bd: LIPA, g: give(LIPA_COST) });
    const xy = Nest.merge(x, y, DAY, NOW);
    assert.deepEqual([xy.c.e1.w, xy.c.o2.w].sort(), ['lipa', 'sklad']);
});

test('tempo stavby: běžné hraní (Kvíz dne, péče a 1–2 hry denně) postaví lípu za 1–1,5 měsíce a skálu celkem za 2–3 měsíce', () => {
    const sim = (games, careShare, label, duels = 0) => {
        let s = Nest.acceptOffer(Nest.emptyState('dsim'), '2026-01-01', 1).state;
        s.seed = 'simulace';
        const built = {};
        for (let i = 0; i < 420 && Nest.buildSite(s); i++) {
            const day = Nest.addDays('2026-01-01', i);
            s = Nest.reward(s, 'kviz', { today: day }).state;
            for (const game of games) s = Nest.reward(s, game, { today: day, count: 3 }).state;
            if (Nest.rand(s.seed, `pece|${day}`) < careShare) Nest.careMats(s, day);
            for (let k = 0; k < duels; k++) s = Nest.duelReward(s, { id: `${day}-${k}`, level: 'medium', result: 'win' }, { today: day, now: Date.parse(`${day}T1${k}:00:00Z`) }).state;
            for (;;) { const r = Nest.buildStage(s, day); if (!r.ok) break; s = r.state; if (r.done) built[r.site] = i + 1; }
        }
        return built;
    };
    // Stejná simulace se třemi etapami jako do 13. 12. 2026 (etapa = hraniční klíč s plnou cenou, staví se, jakmile je na ni všechno)
    const simOld = (games, careShare) => {
        let s = Nest.acceptOffer(Nest.emptyState('dsim'), '2026-01-01', 1).state;
        s.seed = 'simulace';
        const built = {};
        for (let i = 0; i < 420 && Nest.buildSite(s); i++) {
            const day = Nest.addDays('2026-01-01', i);
            s = Nest.reward(s, 'kviz', { today: day }).state;
            for (const game of games) s = Nest.reward(s, game, { today: day, count: 3 }).state;
            if (Nest.rand(s.seed, `pece|${day}`) < careShare) Nest.careMats(s, day);
            for (;;) {
                const site = Nest.buildSite(s);
                const k = site ? [1, 2, 3].find(n => !(s.bd || {})[`${site}|${n}`]) : 0;
                if (!k) break;
                const have = Nest.balance(s).items;
                if (!Object.entries(OLD[site][k - 1]).every(([id, n]) => (have[id] || 0) >= n)) break;
                s = { ...s, bd: { ...(s.bd || {}), [`${site}|${k}`]: day } };
                if (Nest.siteBuilt(s, site)) built[site] = i + 1;
            }
        }
        return built;
    };
    const one = sim(['dnes'], 0.9, 'jedna hra');
    const two = sim(['dnes', 'retezovka'], 0.9, 'dvě hry');
    const lots = sim(['dnes', 'retezovka', 'razeni', 'skladacka', 'tajemna', 'trenink'], 1, 'hodně');
    for (const run of [one, two]) {
        // Od 16. 12. 2026 za polovinu materiálu (dřív lípa 55–95 dní, skála 120–195)
        assert.ok(run.lipa >= 28 && run.lipa <= 50, `lípa za 1–1,5 měsíce (${run.lipa} dní)`);
        assert.ok(run.skala >= 60 && run.skala <= 100, `skála za 2–3 měsíce (${run.skala} dní)`);
    }
    // Strop her drží i hodně hrající hráče kolem měsíce
    assert.ok(lots.lipa >= 25, `strop: lípa nejdřív asi za měsíc (${lots.lipa} dní)`);
    // S Karetním duelem (oddíl 114) je stavba rychlejší, ale pořád na týdny: dvě výhry denně lípa asi za 3,5 týdne a skála za 7 týdnů,
    // hodně her a pět výher denně obě hnízda nejdřív za měsíc
    const duel = sim(['dnes'], 0.9, 'dvě výhry v duelu', 2);
    assert.ok(duel.lipa >= 21 && duel.lipa <= 28 && duel.skala >= 45 && duel.skala <= 58, `dvě výhry denně: ${duel.lipa} a ${duel.skala} dní`);
    const top = sim(['dnes', 'retezovka', 'razeni', 'skladacka', 'tajemna', 'trenink'], 1, 'hodně a duel', 5);
    assert.ok(top.lipa >= 14 && top.skala >= 30, `strop i s duelem: ${top.lipa} a ${top.skala} dní`);
    // Šest kroků: hnízda stojí přesně ve stejný den jako se třemi etapami
    assert.deepEqual(one, simOld(['dnes'], 0.9));
    assert.deepEqual(two, simOld(['dnes', 'retezovka'], 0.9));
    assert.deepEqual(lots, simOld(['dnes', 'retezovka', 'razeni', 'skladacka', 'tajemna', 'trenink'], 1));
});

test('vývojář: Postavit dostaví rozestavěné hnízdo zdarma (i od polovičního kroku), Zbourat vrátí stav před stavbou', () => {
    const start = { vetvicky: 300, mech: 200, vlna: 100 };
    // Rozestavěná lípa: 3 kroky (1. etapa a polovina 2.)
    const s = [1, 2, 3].reduce(st => Nest.buildStage(st, DAY, NOW).state, make({ g: give(start) }));
    const before = mats(s);
    const built = Nest.devBuild(s, DAY, NOW);
    assert.ok(built.ok);
    assert.ok(Nest.siteBuilt(built.state, 'lipa'));
    assert.equal(Nest.stagesDone(built.state, 'lipa'), 6);
    assert.deepEqual(mats(built.state), before, 'zbylé kroky zdarma, zůstatek se nezmění');
    assert.deepEqual(built.state.g['dev|stavba|lipa|2'].i, Nest.STAGES.lipa[3].need, 'za 2. etapu jen to, co polovina nezaplatila');
    assert.deepEqual(built.state.g['dev|stavba|lipa|3'].i, OLD.lipa[2], '3. etapa celá');
    assert.equal(built.state.g['dev|stavba|lipa|1'], undefined, '1. etapa už zaplacená');
    // Zbourat: kroky i vývojářský materiál pryč, zaplacený materiál zpět
    const down = Nest.devUnbuild(built.state, DAY, NOW);
    assert.ok(down.ok);
    assert.equal(down.state.bd, undefined);
    assert.deepEqual(mats(down.state), start);
    assert.equal(Nest.stagesDone(down.state, 'lipa'), 0);
});
