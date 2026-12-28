// Plánovač hotových řetězů Řetězovky (volá ho build-retezovka-hotove.mjs): z ruční sítě vybere na každý den cestu o sedmi vazbách tak, aby
// první dvě byly lehké, okruhy se střídaly, stejná otázka se vrátila nejdřív za 400 dní a věc nejdřív za měsíc. Dny staví popořadě a dny, na které
// cesta nezbyla, dostaví tak, že uvolní pár jiných dnů a postaví je znovu.
import { createRequire } from 'node:module';
import { TYPES, leakNames } from './retezovka-sit.mjs';

const Chain = createRequire(import.meta.url)('../chain.js');

export const LINKS = 7;
// Stejná otázka (dvojice ve stejném směru) se vrací nejdřív za PAIR_REST dní, plánovač se napřed snaží o PAIR_WISH. Obrácená otázka na tutéž
// dvojici je jiná otázka: napřed má také počkat PAIR_REST dní, nejméně ale TURN_REST. Kdyby se směr nerozlišoval, cesty by v síti došly
export const PAIR_REST = 400;
export const TURN_REST = 180;
export const PAIR_WISH = 450;
// Věc se vrací nejdřív za NODE_REST dní, plánovač se napřed snaží o NODE_WISH a čtyři různé okruhy v řetězu. Když den jinak postavit nejde, zkusí kratší odstup
// a teprve potom jen tři okruhy
export const NODE_REST = 30;
export const NODE_WISH = 40;
export const PLACE_REST = 6;
export const HUB_REST = 7;
// U zemí a měst se plánovač napřed snaží o deset dní, u století a desetiletí o dva týdny
export const PLACE_WISH = 10;
export const ERA_WISH = 14;
const ERA_KINDS = new Set(['stoleti', 'leta']);
// Doba, událost z té doby a zase doba: druhá odpověď by vyšla z první otázky (rok 1989, sametová revoluce, 20. století)
export const TIME_KINDS = new Set(['stoleti', 'leta', 'rok']);
const START_MAX = 34;
// Kolikrát se u prázdného dne zkusí výměna s jiným dnem (podle toho, kolik výměn za sebou smí být), než se jiný den uvolní naslepo
const SWAPS = [0, 80, 12];
const PATIENCE = 12;
const THIN = 0.08;
// --- Obtížnost ---
// Základ otázky = úroveň vazby (1 zná skoro každý, 2 většina, 3 těžší) + přirážka typu. Meze podle článku a součet za celý řetěz:
export const LIMITS = [[1, 1.5], [1, 1.5], [1, 2.5], [1, 2.75], [1, 2.75], [1, 3.5], [1.75, 3.75]];
export const SUM = [10.2, 12.6];
export const base = (edge) => edge.level + (TYPES[edge.type].hard || 0) + (TYPES[edge.type].expert ? 0.75 : 0);
// Rozcestníky (země, město, obor, století, desetiletí, surovina) se vracejí dřív, ale vždy s jinou dvojicí
export const HUB_KINDS = new Set(['obor', 'stoleti', 'leta', 'surovina', 'zanr', 'mesicroku', 'cislo', 'jazyk', 'sport', 'cena']);
// Skupiny (řecká mytologie, savci, dechové nástroje) jsou také rozcestníky, jen o něco vzácnější
export const GROUP_TYPES = new Set(['pantheon', 'skupina', 'nastrojdruh', 'hornina', 'kamenbarva', 'doba', 'celed', 'jidlodruh', 'rostlinaskupina', 'barvaznacky', 'barvakvetu', 'zivel']);
export const GROUP_REST = 12;
const isGroup = (node) => { if (node.group === undefined) node.group = node.edges.some(edge => edge.a === node && GROUP_TYPES.has(edge.type)); return node.group; };
export const isHub = (node) => HUB_KINDS.has(node.kind) || isGroup(node);
export const restNeeded = (node) => (node.geo ? PLACE_REST : HUB_KINDS.has(node.kind) ? HUB_REST : isGroup(node) ? GROUP_REST : NODE_REST);

const GENERAL = new Set(['osobazeme', 'obor', 'stoleti', 'psaljazyk', 'napoveda', 'osobamesto', 'telocast', 'chutna']);
// Země, obor, století a rodné město osoby otázku z okruhu odvádějí jinam: nepočítají se do řady otázek ze stejného okruhu
const BRIDGE = new Set(['osobazeme', 'obor', 'stoleti', 'osobamesto']);
// Obor nebo sport osoby by po otázce z téhož oboru (kdo složil, kdo hrál) byl jasný: po takové otázce smí být jen v prvních třech článcích, a to nerad (OBVIOUS)
const NEUTRAL = new Set(['osobazeme', 'osobamesto', 'stoleti', 'manzele', 'rodic', 'sourozenci', 'cena', 'telocast', 'chutna', 'letiste', 'hrob', 'vyrok', 'slavnyhrad', 'zivotopis', 'postavamisto', 'bankovka', 'civil']);
const obvious = (before, type, to) => (type === 'obor' && to.kind === 'obor' && !NEUTRAL.has(before)) || (type === 'sportovec' && to.kind === 'sport' && !NEUTRAL.has(before) && before !== 'sportzeme');
const OBVIOUS = 4;
// Méně zajímavé vazby přes století a obory: plánovač po nich sahá, až když není nic lepšího
const DULL = { obor: 4, stoleti: 4, stoletiveci: 3, stoletiudalosti: 1.5, leta: 2.5, kapelaleta: 2.5, osobazeme: 2.4, stavbazeme: 0.6, hudebnikzeme: 0.6 };
export const personDomain = (node) => { for (const edge of node.edges) if (!GENERAL.has(edge.type)) return TYPES[edge.type].domain; return 'historie'; };

// Otázka, která už v kalendáři je, má počkat, dokud jsou jiné
const USED = 0.8;
// Dvojice podle jmen: kniha a film Karlík a továrna na čokoládu jsou pro ni jedno
const keyOf = (a, b) => [a, b].map(node => node.name.toLocaleLowerCase('cs')).sort().join('#');
export const pairKey = (edge) => keyOf(edge.a, edge.b);
// Dva řetězy smějí mít společné nejvýš tolik věcí za sebou (v kterémkoli směru), takže se žádná cesta neopakuje ani po roce
export const SHARED = 3;
export const pieces = (names) => names.slice(SHARED).map((_, i) => { const piece = names.slice(i, i + SHARED + 1); return piece[0] < piece[SHARED] ? piece.join('>') : piece.reverse().join('>'); });
// banned: dvojice (pairKey), které se použít nesmí (cvičné řetězy neopakují řetězy dne), taken: úseky cest (pieces), které už mají jiné řetězy
export const createPlanner = (builder, { seed = 'hotove', banned = new Set(), taken = new Set() } = {}) => {
    const around = new Map();
    const pairIds = new Map();
    // Otázka = dvojice a směr: obrácená otázka má číslo o jedna vedle (id ^ 1)
    const askId = (pair, from, to) => pair * 2 + (from.name.toLocaleLowerCase('cs') < to.name.toLocaleLowerCase('cs') ? 0 : 1);
    const pairId = (a, b) => { const key = keyOf(a, b); if (!pairIds.has(key)) pairIds.set(key, pairIds.size); return pairIds.get(key); };
    for (const edge of builder.net.edges) {
        if (edge.truth || banned.has(pairKey(edge))) continue;
        const ab = builder.canAsk(edge, true);
        const ba = builder.canAsk(edge, false);
        if (!ab && !ba) continue;
        const info = TYPES[edge.type];
        const shared = { edge, type: edge.type, level: base(edge), pair: pairId(edge.a, edge.b), hub: Boolean(info.hub), expert: Boolean(info.expert), origin: Boolean(info.origin), bridge: BRIDGE.has(edge.type),
            domain: ['osobazeme', 'obor'].includes(edge.type) ? personDomain(edge.b) : edge.type === 'napoveda' ? personDomain(edge.a) : info.domain };
        for (const [node, other, out, into] of [[edge.a, edge.b, ab, ba], [edge.b, edge.a, ba, ab]]) {
            if (!around.has(node)) around.set(node, []);
            around.get(node).push({ ...shared, from: node, other, out, into, asks: askId(shared.pair, node, other), asked: askId(shared.pair, other, node) });
        }
    }
    const degree = new Map([...around].map(([node, list]) => [node, new Set(list.map(entry => entry.other)).size]));
    const leakCache = new Map();
    const leak = (a, b) => {
        let row = leakCache.get(a);
        if (!row) leakCache.set(a, row = new Map());
        let known = row.get(b);
        if (known === undefined) row.set(b, known = leakNames(a, b) || leakNames(b, a));
        return known;
    };
    // Otázka nesmí prozradit pozdější věc řetězu a odpověď spojená s věcí o dva dřív potřebuje aspoň jednu nesprávnou možnost spojenou také.
    // Celou cestu ověří až check, tohle vyřadí většinu slepých cest hned (paměť podle vazby, směru a věci)
    const remember = (test) => { const known = [new Map(), new Map()]; return (edge, forward, node) => {
        const side = known[forward ? 1 : 0];
        let row = side.get(edge);
        if (!row) side.set(edge, row = new Map());
        let value = row.get(node);
        if (value === undefined) row.set(node, value = test(edge, forward, node));
        return value;
    }; };
    const quiet = remember((edge, forward, node) => Boolean(builder.speak(edge, forward, { later: [node] })));
    // Totéž pro odpověď hned další otázky: nesmí v otázce ani ve vysvětlení být ani jiným tvarem (Praha a v Praze)
    const silent = remember((edge, forward, node) => Boolean(builder.speak(edge, forward, { later: [node], next: node, times: TIME_KINDS.has(node.kind) })));
    const veiled = remember((edge, forward, node) => !builder.linked(node, forward ? edge.b : edge.a) || builder.wrongPool(edge, forward).some(x => x !== node && builder.linked(node, x)));
    const inside = new Set([...degree].filter(([, count]) => count > 1).map(([node]) => node));
    const inner = (node) => inside.has(node);
    // Začátek řetězu je věc, nebo krátká nápověda („Mládě v kapse“)
    // Začátek je věc, kterou zná skoro každý: ne obor a ne nic ze seznamu „nezacina“ (tvary.txt)
    const barred = new Set(Object.keys((builder.net.forms || {}).nezacina || {}));
    const canStart = (node) => node.kind !== 'obor' && !barred.has(node.name) && (!node.phrase || node.name.length <= START_MAX);
    const leafStart = new Map();
    const easyLeaf = (node) => { let known = leafStart.get(node); if (known === undefined) leafStart.set(node, known = around.get(node).filter(entry => entry.into && entry.level <= LIMITS[0][1] && !inner(entry.other) && canStart(entry.other))); return known; };
    // --- Kalendář ---
    // Věc podle jména: kniha a muzikál Bídníci se počítají jako jedna
    const nodeDays = new Map();
    const lowered = new Map();
    const nameOf = (node) => { let name = lowered.get(node); if (!name) lowered.set(node, name = node.name.toLocaleLowerCase('cs')); return name; };
    const askDays = [];
    const askFar = (id, day, rest = PAIR_REST, turn = TURN_REST) => far(askDays[id], day, rest) && far(askDays[id ^ 1], day, turn);
    const pieceDays = new Map();
    const fresh = (names) => pieces(names).every(piece => !taken.has(piece) && !(pieceDays.get(piece) || []).length);
    // Úsek, který by v cestě vznikl přidáním další (first: první) věci
    const pieceWith = (seen, other, first) => (seen.length < SHARED ? '' : pieces([...(first ? seen.slice(0, SHARED).reverse() : seen.slice(-SHARED)), other].map(nameOf))[0]);
    const typeDays = new Map();
    const domainUse = new Map();
    const plan = [];
    // Zamčené dny (už odehrané) se při opravách nikdy neuvolní
    const locked = new Set();
    // Kolikrát se den při opravách uvolnil: znovu se bere, až když není jiný
    const moved = new Map();
    const far = (list, day, rest) => { if (list) for (const used of list) if (Math.abs(used - day) < rest) return false; return true; };
    const push = (map, key, day) => { const list = map.get(key); if (list) list.push(day); else map.set(key, [day]); };
    const pull = (list, day) => list.splice(list.indexOf(day), 1);
    const nodesOf = (path) => [path[0].from, ...path.map(link => link.to)];
    const put = (day, path) => {
        plan[day] = path;
        for (const node of nodesOf(path)) push(nodeDays, nameOf(node), day);
        for (const piece of pieces(nodesOf(path).map(nameOf))) push(pieceDays, piece, day);
        for (const link of path) {
            (askDays[askId(link.entry.pair, link.from, link.to)] ||= []).push(day);
            push(typeDays, link.entry.type, day);
            domainUse.set(link.entry.domain, (domainUse.get(link.entry.domain) || 0) + 1);
        }
    };
    const take = (day) => {
        const path = plan[day];
        plan[day] = null;
        if (!path) return null;
        for (const node of nodesOf(path)) pull(nodeDays.get(nameOf(node)), day);
        for (const piece of pieces(nodesOf(path).map(nameOf))) pull(pieceDays.get(piece), day);
        for (const link of path) { pull(askDays[askId(link.entry.pair, link.from, link.to)], day); pull(typeDays.get(link.entry.type), day); domainUse.set(link.entry.domain, domainUse.get(link.entry.domain) - 1); }
        return path;
    };
    const restDays = (list, day) => { let best = 40; if (list) for (const used of list) best = Math.min(best, Math.abs(used - day)); return best; };

    // --- Cesta jednoho dne ---
    // Pravidla mezi sousedy a v celém řetězu; links je cesta od začátku (bez prvního článku, dokud se nevybere)
    const search = (day, rng, { tries = 6, budget: limit = 260, evict = 0, avoid = locked, check = null, wish = false, rest: pairRest = PAIR_REST, turn = TURN_REST, spread: wide = 3 } = {}) => {
        const restOf = (node) => { const rest = restNeeded(node); return !wish ? rest : rest === NODE_REST ? NODE_WISH : node.geo ? PLACE_WISH : ERA_KINDS.has(node.kind) ? ERA_WISH : rest; };
        // check(cesta) = dá se cesta opravdu sestavit (zbývají k ní jistě špatné možnosti)
        // evict > 0: cesta smí použít i věc nebo dvojici, kterou drží nejvýš tolik jiných dnů (ty se pak postaví znovu)
        const nodeFree = (node) => evict > 0 || far(nodeDays.get(nameOf(node)), day, restOf(node));
        const askFree = (id) => evict > 0 || askFar(id, day, pairRest, turn);
        const clashOf = [new Map(), new Map()];
        const clash = (list, rest) => (list ? list.filter(used => Math.abs(used - day) < rest) : []);
        // Dny, které brání vazbě ven z cesty (nebo dovnitř, když first)
        const clashes = (entry, first = false) => {
            const known = clashOf[first ? 1 : 0];
            const id = first ? entry.asked : entry.asks;
            if (!known.has(entry)) known.set(entry, [...new Set([...clash(askDays[id], PAIR_REST), ...clash(askDays[id ^ 1], TURN_REST), ...clash(nodeDays.get(nameOf(entry.other)), restOf(entry.other))])]);
            return known.get(entry);
        };
        let held = [];
        const owners = (entry, first) => { const piece = pieceWith(seen, entry.other, first); return (piece && pieceDays.get(piece)) || []; };
        const widen = (entry, first = false) => { const more = [...new Set([...clashes(entry, first), ...owners(entry, first)])].filter(used => !held.includes(used)); return held.length + more.length > evict || more.some(used => locked.has(used) || avoid.has(used)) ? null : more; };
        const freeCache = new Map();
        const free = (node) => { let known = freeCache.get(node); if (known === undefined) freeCache.set(node, known = nodeFree(node)); return known; };
        const total = [...domainUse.values()].reduce((sum, value) => sum + value, 0) || 1;
        const worthOf = new Map();
        const worth = (entry) => {
            let known = worthOf.get(entry);
            if (known === undefined) {
                const low = Math.min(degree.get(entry.other), degree.get(entry.from));
                known = 1.6 / low + restDays(typeDays.get(entry.type), day) / 20 + (0.1 - (domainUse.get(entry.domain) || 0) / total) * 16 - (entry.other.kind === 'zeme' ? 0.35 : 0)
                    - (DULL[entry.type] || 0) - ((askDays[entry.asks] || []).length || (askDays[entry.asked] || []).length ? USED : 0);
                worthOf.set(entry, known);
            }
            return known;
        };
        // Vazby uzlu, které dnes jdou použít (nezávisle na cestě)
        const lists = new Map();
        const open = (node) => {
            let list = lists.get(node);
            if (!list) lists.set(node, list = around.get(node).filter(entry => (entry.out || entry.into) && free(entry.other)).map(entry => ({ ...entry, out: entry.out && askFree(entry.asks), into: entry.into && askFree(entry.asked) })).filter(entry => entry.out || entry.into));
            return list;
        };
        const links = [];
        const seen = [];
        const fits = (entry, k, first = false) => {
            const other = entry.other;
            if (entry.level < LIMITS[k - 1][0] || entry.level > LIMITS[k - 1][1]) return false;
            if (seen.includes(other)) return false;
            let sameType = 0; let hubs = 0; let origins = 0; let experts = 0; let domain = 0; let geo = 0; let sameKind = 0; let runs = 0;
            for (const node of seen) { if (node.geo) geo += 1; if (node.kind === other.kind) sameKind += 1; }
            for (let i = 0; i < links.length; i += 1) {
                const link = links[i];
                if (link.type === entry.type) sameType += 1;
                if (link.hub) hubs += 1;
                if (link.origin) origins += 1;
                if (link.expert) experts += 1;
                if (link.domain === entry.domain && !link.bridge) domain += 1;
                if (i && links[i - 1].type === link.type) runs += 1;
            }
            if (sameType >= 2 || (domain >= 3 && !entry.bridge) || (entry.domain === 'zemepis' && domain)) return false;
            if (entry.hub && hubs >= 2) return false;
            if (entry.origin && origins >= 2) return false;
            if (entry.expert && (k < 6 || experts)) return false;
            // Přes obor vede jen náhradní cesta: stojí dvě obecné otázky za sebou, na konci řetězu ale obor nevadí
            if (wish && k < LINKS && entry.type === 'obor') return false;
            if (other.geo ? geo >= 2 || sameKind : sameKind >= (other.kind === 'osoba' ? 4 : 2)) return false;
            const near = first ? links[0] : links[links.length - 1];
            const next = first ? links[1] : links[links.length - 2];
            // Stejný druh otázky hned za sebou nejvýš jednou v řetězu, tři články ze stejného okruhu za sebou nikdy
            if (near && near.type === entry.type && (entry.expert || runs)) return false;
            if (near && next && !entry.bridge && !near.bridge && !next.bridge && near.domain === entry.domain && next.domain === entry.domain) return false;
            // Věc spojená s uzlem o dva dál by se dala uhodnout z cesty, stejně tak odpověď, jejíž jméno už v cestě je. U země, města a jiných
            // rozcestníků to nevadí: nesprávné možnosti se k nim berou také spojené (viz „also“ v question)
            const two = first ? seen[1] : seen[seen.length - 2];
            if (two && !two.geo && !isHub(two) && !(first && (other.geo || isHub(other))) && builder.linked(other, two)) return false;
            if (two && two !== other && TIME_KINDS.has(two.kind) && TIME_KINDS.has(other.kind)) return false;
            for (const node of seen) if (leak(node, other)) return false;
            if (first) {
                if (near && !silent(entry.edge, entry.edge.a === other, near.other)) return false;
                if (near && !veiled(near.edge, near.edge.a === near.from, other)) return false;
                for (const node of seen) if (node !== entry.from && !quiet(entry.edge, entry.edge.a === other, node)) return false;
            } else {
                if (two && !veiled(entry.edge, entry.edge.a === entry.from, two)) return false;
                if (near && !silent(near.edge, near.edge.a === near.from, other)) return false;
                for (const link of links) if (!quiet(link.edge, link.edge.a === link.from, other)) return false;
            }
            // Tentýž úsek cesty už má jiný den
            const piece = pieceWith(seen, other, first);
            return !piece || (!taken.has(piece) && (evict > 0 || !(pieceDays.get(piece) || []).length));
        };
        let best = null;
        let found = 0;
        let budget = 0;
        const finish = (second, value, hard) => {
            // První článek: nejradši věc, která nikde jinde použít nejde (list)
            let first = null;
            const plainFirst = (entry) => obvious(entry.type, links[0].type, links[0].other);
            for (const entry of open(second)) {
                if (!entry.into || !canStart(entry.other) || (evict && !widen(entry, true)) || !fits(entry, 1, true) || (wish && plainFirst(entry))) continue;
                const score = worth(entry) + (inner(entry.other) ? 0 : 1.2) + rng() * 1.2 - (plainFirst(entry) ? OBVIOUS : 0);
                if (!first || score > first.score) first = { entry, score };
            }
            if (!first) return false;
            const sum = hard + first.entry.level;
            const spread = new Set([first.entry.domain, ...links.map(link => link.domain)]).size;
            if (sum < SUM[0] || sum > SUM[1] || spread < wide) return false;
            const score = value + first.score + (spread - 4) * -0.6;
            if (!best || score > best.score) {
                const path = [{ entry: first.entry, from: first.entry.other, to: second }, ...links.map(entry => ({ entry, from: entry.from, to: entry.other }))];
                if (check && !check(steps(path))) return false;
                best = { score, path, held: evict ? [...held, ...widen(first.entry, true)] : [] };
            }
            found += 1;
            return true;
        };
        const hasFirst = (second) => open(second).some(entry => entry.into && canStart(entry.other) && (!evict || widen(entry, true)) && fits(entry, 1, true));
        const extend = (node, k, value, hard, second) => {
            if (k > 2 && k < LINKS && !hasFirst(second)) return false;
            if (k > LINKS) return finish(second, value, hard);
            const list = [];
            for (const entry of open(node)) {
                if (!entry.out || (k < LINKS && !inner(entry.other)) || (evict && !widen(entry)) || !fits(entry, k)) continue;
                const clear = k > 2 && obvious(links[links.length - 1].type, entry.type, entry.other);
                if (clear && (wish || k > 3)) continue;
                const leaf = k === LINKS && !inner(entry.other) ? 1.2 : 0;
                const spare = k > 2 && entry.level <= LIMITS[1][1] ? (k === 6 ? -2 : -1.5) : 0;
                const gain = worth(entry) + leaf + spare - (evict ? clashes(entry).reduce((sum, used) => sum + 4 + Math.min(8, moved.get(used) || 0), 0) : 0) - (clear ? OBVIOUS : 0);
                list.push({ entry, gain, score: gain + rng() * 1.6 });
            }
            list.sort((p, q) => q.score - p.score);
            for (const { entry, gain } of list.slice(0, 12)) {
                if ((budget -= 1) < 0) return false;
                const before = held;
                if (evict) held = [...held, ...widen(entry)];
                links.push(entry); seen.push(entry.other);
                const done = extend(entry.other, k + 1, value + gain, hard + entry.level, second);
                links.pop(); seen.pop(); held = before;
                if (done) return true;
            }
            return false;
        };
        // Napřed druhé věci, do kterých vede lehká vazba od věci, která se jinde použít nedá: vazby mezi věcmi uprostřed sítě se tak šetří
        const seconds = Chain.shuffle([...around.keys()].filter(node => inner(node) && free(node)), rng)
            .map(node => ({ node, order: easyLeaf(node).some(entry => askFree(entry.asked) && free(entry.other)) ? 0 : 1 })).sort((p, q) => p.order - q.order).map(({ node }) => node);
        for (const second of seconds) {
            // Bez lehké vazby dovnitř a lehké vazby ven tu řetěz začít nejde
            let into = 0; let out = 0; let both = 0;
            for (const entry of open(second)) if (entry.level <= LIMITS[1][1]) { const i = entry.into && canStart(entry.other); const o = entry.out && inner(entry.other); if (i) into += 1; if (o) out += 1; if (i && o) both += 1; }
            if (!into || !out || (into === 1 && out === 1 && both === 1)) continue;
            budget = limit;
            held = evict ? clash(nodeDays.get(nameOf(second)), restOf(second)) : [];
            if (held.length > evict || held.some(used => locked.has(used) || avoid.has(used))) continue;
            seen.push(second);
            extend(second, 2, 0, 0, second);
            seen.pop();
            if (found >= tries) break;
        }
        return best;
    };
    const rngFor = (label) => Chain.seededRandom(`${seed}:${label}`);
    // Dny popořadě, pak dostavění prázdných
    const run = ({ days, tries = 6, repairs = 4000, check = null, log = () => {} }) => {
        const spare = [0, 0];
        const again = (day, rng, options) => {
            const found = search(day, rng, { ...options, spread: 4 });
            spare[found ? 0 : 1] += 1;
            return found || search(day, rng, options);
        };
        for (let day = 0; day < days; day += 1) {
            if (plan[day] || locked.has(day)) continue;
            const found = search(day, rngFor(day), { tries, check, wish: true, spread: 4, rest: PAIR_WISH, turn: PAIR_REST }) || search(day, rngFor(`${day}:dvojice`), { tries, check, wish: true, spread: 4, turn: PAIR_REST })
                || search(day, rngFor(`${day}:smer`), { tries, check, wish: true, spread: 4 }) || again(day, rngFor(`${day}:dřív`), { tries, check });
            if (found) put(day, found.path); else plan[day] = null;
            if (day % 50 === 49) log(`den ${day + 1}, prázdných ${plan.filter(path => !path).length}, s kratším odstupem ${spare[0]}, se třemi okruhy ${spare[1]}`);
        }
        const queue = [];
        for (let day = 0; day < days; day += 1) if (!plan[day] && !locked.has(day)) queue.push(day);
        // Den dostane volnou cestu, nebo cestu na úkor jediného dne, který hned najde jinou (depth = kolik takových výměn smí jít za sebou).
        // Když to nejde, zůstane všechno, jak bylo. Den, který jinou cestu nenašel, se podruhé nezkouší
        const settle = (day, label, depth, { swaps = SWAPS[depth], varied = false } = {}) => {
            const rng = rngFor(label);
            const look = (random, options) => search(day, random, { ...options, check, spread: 4 }) || (varied ? null : search(day, random, { ...options, check }));
            const free = look(rng, { tries: 2 });
            if (free) { put(day, free.path); return true; }
            // Než cesta sáhne na jiný den, zkusí se pečlivěji hledat volná
            for (let i = 0; depth && !varied && i < PATIENCE; i += 1) {
                const other = look(rngFor(`${label}:volna:${i}`), { tries: 1, budget: 2500 });
                if (other) { put(day, other.path); return true; }
            }
            const avoid = new Set();
            for (let i = 0; depth && i < swaps; i += 1) {
                const found = look(rngFor(`${label}:${i}`), { tries: 1, evict: 1, avoid });
                if (!found) return false;
                const [other] = found.held;
                const path = other === undefined ? null : take(other);
                put(day, found.path);
                if (!path || settle(other, `${label}:${i}:${other}`, depth - 1, { varied })) return true;
                take(day);
                put(other, path);
                avoid.add(other);
            }
            return false;
        };
        for (let round = 0; queue.length && round < repairs; round += 1) {
            const day = queue.shift();
            let found = null;
            if (settle(day, `oprava:${round}`, 1) || (queue.length < 3 && settle(day, `oprava:${round}`, 2))) { log(`oprava ${round + 1}, prázdných ${queue.length}`); continue; }
            const rng = rngFor(`oprava:${round}`);
            for (let evict = 1; !found && evict <= 3; evict += 1) found = search(day, rng, { tries: 3, evict, check, spread: 4 }) || search(day, rng, { tries: 3, evict, check });
            if (!found) { queue.push(day); continue; }
            for (const other of found.held) { take(other); moved.set(other, (moved.get(other) || 0) + 1); queue.push(other); }
            put(day, found.path);
            log(`oprava ${round + 1}, prázdných ${queue.length}`);
        }
        // Dnů jen se třemi okruhy smí zbýt nejvýš THIN, ostatní dostanou pestřejší cestu
        const thin = () => plan.flatMap((path, day) => (path && !locked.has(day) && new Set(path.map(link => link.entry.domain)).size < 4 ? [day] : []));
        let left = thin();
        for (const day of left.length > days * THIN ? Chain.shuffle(left, rngFor('pestrost')) : []) {
            const path = take(day);
            if (!settle(day, `pestrost:${day}`, 1, { swaps: 12, varied: true })) put(day, path);
            left = thin();
            log(`pestrost, se třemi okruhy ${left.length}`);
            if (left.length <= days * THIN) break;
        }
        return plan;
    };
    // Cesta uložená z minula ([{ edge, forward }]): použije se znovu, dokud všechny její vazby platí a drží rozestupy a obtížnost
    const keep = (day, steps, { lock = false } = {}) => {
        const path = [];
        for (const [index, { edge, forward }] of steps.entries()) {
            const from = forward ? edge.a : edge.b;
            const to = forward ? edge.b : edge.a;
            const entry = (around.get(from) || []).find(item => item.edge === edge && item.other === to);
            if (!entry || (!lock && !index && !canStart(from))) return false;
            if (!lock && (!entry.out || entry.level < LIMITS[index][0] || entry.level > LIMITS[index][1] || !askFar(entry.asks, day))) return false;
            if (!lock && index > 2 && obvious(steps[index - 1].edge.type, edge.type, to)) return false;
            path.push({ entry, from, to });
        }
        const sum = path.reduce((total, link) => total + link.entry.level, 0);
        if (!lock && (!fresh(nodesOf(path).map(nameOf)) || sum < SUM[0] || sum > SUM[1] || nodesOf(path).some(node => !far(nodeDays.get(nameOf(node)), day, restNeeded(node))))) return false;
        put(day, path);
        return true;
    };
    const steps = (path) => path && path.map(({ entry, from, to }) => ({ edge: entry.edge, forward: entry.edge.a === from, from, to, domain: entry.domain }));
    return { run, search, put, take, keep, locked, plan, links: steps, degree, domainUse, nodeDays, askDays, around, rngFor, inner,
        // Úseky všech naplánovaných cest pro další kalendář (cvičné řetězy)
        used: () => new Set(plan.filter(Boolean).flatMap(path => pieces(nodesOf(path).map(nameOf)))) };
};
