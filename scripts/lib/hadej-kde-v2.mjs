// Hádej, kde jsem: doplní do míst (data/hadej-kde.json) krátká pole pro pravidla od hádanky 22. 12. 2026 a pro pohlednici
// ve výsledku (přání hráče 21. 12. 2026, docs/sovicka/75-hadej-kde-pohlednice.md). Místa, jejich úrovně, polohy ani čísla
// do nápověd se nemění, takže hádanky dne do 21. 12. 2026 zůstanou stejné.
//   in: celky, jejichž součástí místo je (kaple → katedrála → Pražský hrad). Z Wikidat P361 (část celku), P276 (umístění)
//       a P706 (leží na útvaru), jen celky z dat do CONTAINER_KM, ne města a státy (ty řeší tip „Jsem v tomto městě“ a „uvnitř
//       tohoto státu“), řetězem uvnitř dat. Kde Wikidata vztah nemají, pomůže jméno („(Pražský hrad)“, „v katedrále svatého
//       Víta“) při shodné poloze (do NAME_KM). Vzájemné vztahy (A v B i B v A) vypadnou.
//   pa: 1 = místo je součástí známějšího celku (celek má aspoň PART_FAME× víc článků ve Wikipedii), jako hledané se od 22. 12. 2026
//       nevybírá (kaple svatého Václava, Daliborka, mostecké věže). Socha Svobody, Big Ben nebo šikmá věž v Pise zůstanou.
//   ci: město z dat, ve kterém místo leží, když ho nedá jméno města v poli c (hadej-kde.js prepare, cityQ). Z Wikidat P131
//       (řetězem), P276 a P706, u velkých měst (od BIG_CITY obyvatel) do CITY_KM, u menších do SMALL_CITY_KM (rozhledna na Pradědu
//       není ve Vrbně pod Pradědem), přírodní místa jen ve velkých městech (Bílá hora v Praze, ne Sněžka v Peci pod Sněžkou).
//   z:  znak města nebo státu z Wikidat (P94): dva znaky hashe cesty na Commons a jméno souboru (hadej-kde.js armsOf).
//   yz: 1 = rok města je první písemná zmínka (P1249), ne založení (P571).
// Použití: scripts/build-hadej-kde-v2.mjs (doplní hotová data) a scripts/lib/hadej-kde-data.mjs (nové sestavení).
import { createRequire } from 'node:module';
import { sparql, values, cached, inBatches, id, fileName, thumbHash } from './wikidata.mjs';

const require = createRequire(import.meta.url);
const core = require('../../quiz-core.js');
const Kde = require('../../hadej-kde.js');

export const V2_FIELDS = ['in', 'pa', 'ci', 'z', 'yz'];
const CONTAINER_KM = 2;
const NAME_KM = 1;
const CITY_KM = 25;
const SMALL_CITY_KM = 5;
const BIG_CITY = 100000;
const PART_FAME = 1.5;
const PART_PROPS = ['P361', 'P276', 'P706'];
const NOT_CONTAINER = new Set(['mesto', 'stat']);
const NATURE = new Set(['hora', 'jezero', 'ostrov', 'priroda']);

// Kmeny slov jména (bez předložek): „v katedrále svatého Víta“ i „Katedrála svatého Víta v Praze“ → kated svate vita
const SMALL = new Set(['v', 've', 'na', 'u', 'nad', 'pod', 'pri', 'z', 'ze', 'a']);
const stems = (text) => core.normalizeAnswer(text).split(' ').filter(word => word.length >= 3 && !SMALL.has(word)).map(word => word.slice(0, 5));
const bare = (name) => String(name).replace(/\s*\([^)]*\)\s*$/, '');
// Celek podle jména: závorka s přesným jménem jiného místa, nebo „v/ve/na“ a jméno se stejnými kmeny slov jako jméno celku
export const containerByName = (item, candidates) => {
    const found = [];
    const paren = /\(([^)]+)\)\s*$/.exec(item.n);
    const phrase = /\s(?:v|ve|na)\s(.+)$/.exec(bare(item.n));
    const want = phrase ? stems(phrase[1]).join(' ') : '';
    for (const other of candidates) {
        if (other.q === item.q || NOT_CONTAINER.has(other.k) || core.distanceKm(item, other) > NAME_KM) continue;
        if (paren && core.normalizeAnswer(paren[1]) === core.normalizeAnswer(other.n)) found.push(other.q);
        else if (want && want.split(' ').length >= 2 && stems(bare(other.n).replace(/\s(?:v|ve|na)\s.+$/, '')).join(' ') === want) found.push(other.q);
    }
    return found;
};

// Celky řetězem uvnitř dat: přímé vztahy → všechny celky (bez sebe a bez vzájemných vztahů)
export const closeContainers = (direct) => {
    const edges = new Map([...direct].map(([q, list]) => [q, new Set(list)]));
    for (const [q, list] of edges) for (const other of [...list]) if (edges.get(other) && edges.get(other).has(q)) { list.delete(other); edges.get(other).delete(q); }
    const result = new Map();
    for (const q of edges.keys()) {
        const seen = new Set();
        const stack = [...edges.get(q)];
        while (stack.length) {
            const next = stack.pop();
            if (next === q || seen.has(next)) continue;
            seen.add(next);
            stack.push(...(edges.get(next) || []));
        }
        if (seen.size) result.set(q, [...seen].sort());
    }
    return result;
};

const yearOf = (value) => {
    const match = /^(-?\d{1,4})-/.exec(String(value || '').replace(/^\+/, ''));
    return match ? Number(match[1]) : undefined;
};

export const extendKde = async (inputItems) => {
    const items = inputItems.map(item => Object.fromEntries(Object.entries(item).filter(([key]) => !V2_FIELDS.includes(key))));
    const byQ = new Map(items.map(item => [item.q, item]));
    const qids = items.map(item => item.q);
    const cities = items.filter(item => item.k === 'mesto');

    // --- Celky (in) a součásti známějších celků (pa) ---
    const partRows = await cached('hadej-kde-casti', async () => {
        const rows = [];
        await inBatches(qids, 150, (batch) => `SELECT ?p ?prop ?o WHERE { VALUES ?p { ${values(batch)} } VALUES ?prop { ${PART_PROPS.map(p => `wdt:${p}`).join(' ')} } ?p ?prop ?o . FILTER(ISIRI(?o)) }`,
            (row) => rows.push([id(row.p.value), id(row.prop.value), id(row.o.value)]));
        return rows;
    });
    const direct = new Map();
    const link = (q, other) => {
        const item = byQ.get(q);
        const container = byQ.get(other);
        if (!item || !container || q === other || NOT_CONTAINER.has(container.k) || core.distanceKm(item, container) > CONTAINER_KM) return;
        if (!direct.has(q)) direct.set(q, new Set());
        direct.get(q).add(other);
    };
    for (const [q, , other] of partRows) link(q, other);
    const named = [];
    for (const item of items) for (const other of containerByName(item, items)) {
        if (!(direct.get(item.q) || new Set()).has(other)) named.push(`${item.n} → ${byQ.get(other).n}`);
        link(item.q, other);
    }
    const containers = closeContainers(direct);
    const involved = [...new Set([...containers.keys(), ...[...containers.values()].flat()])];
    const fameRows = await cached('hadej-kde-casti-clanky', async () => {
        const rows = [];
        await inBatches(involved, 300, (batch) => `SELECT ?p ?sl WHERE { VALUES ?p { ${values(batch)} } ?p wikibase:sitelinks ?sl }`,
            (row) => rows.push([id(row.p.value), Number(row.sl.value)]));
        return rows;
    });
    const fame = new Map(fameRows);
    const parts = [];
    for (const [q, list] of containers) {
        const item = byQ.get(q);
        item.in = list;
        const own = fame.get(q) || 0;
        if (list.some(other => (fame.get(other) || 0) >= PART_FAME * Math.max(1, own))) {
            item.pa = 1;
            if (item.t) parts.push(item.n);
        }
    }

    // --- Město, ve kterém místo leží (ci), když ho nedá jméno v poli c ---
    const placeQids = items.filter(item => !NOT_CONTAINER.has(item.k)).map(item => item.q);
    const cityRows = await cached('hadej-kde-mesta', async () => {
        const rows = [];
        await inBatches(placeQids, 100, (batch) => `SELECT ?p ?o WHERE { VALUES ?p { ${values(batch)} } ?p (wdt:P131|wdt:P276|wdt:P706) ?x . ?x wdt:P131* ?o . VALUES ?o { ${values(cities.map(city => city.q))} } }`,
            (row) => rows.push([id(row.p.value), id(row.o.value)]));
        return rows;
    });
    const prepared = Kde.prepare({ items });
    const cityOptions = new Map();
    for (const [q, cityQ] of cityRows) {
        const item = byQ.get(q);
        const city = byQ.get(cityQ);
        if (!item || !city || NOT_CONTAINER.has(item.k)) continue;
        const km = core.distanceKm(item, city);
        const big = city.p >= BIG_CITY;
        if (km > (big ? CITY_KM : SMALL_CITY_KM) || (NATURE.has(item.k) && !big)) continue;
        const best = cityOptions.get(q);
        if (!best || km < best.km) cityOptions.set(q, { q: cityQ, km });
    }
    let byName = 0;
    for (const [q, best] of cityOptions) {
        const fromName = prepared.byQ.get(q).cityQ;
        if (fromName) { byName++; continue; }
        byQ.get(q).ci = best.q;
    }

    // --- Znaky měst a států (P94) a rok města: založení, nebo první písemná zmínka ---
    const armsQids = items.filter(item => item.t > 0 && NOT_CONTAINER.has(item.k)).map(item => item.q);
    const armsRows = await cached('hadej-kde-znaky', async () => {
        const rows = [];
        await inBatches(armsQids, 200, (batch) => `SELECT ?p ?img WHERE { VALUES ?p { ${values(batch)} } ?p wdt:P94 ?img }`,
            (row) => rows.push([id(row.p.value), fileName(row.img.value)]));
        return rows;
    });
    const arms = new Map();
    for (const [q, file] of [...armsRows].sort((a, b) => a[1].localeCompare(b[1]))) {
        // Víc znaků (starý a nový): přednost má SVG, jinak první podle jména
        const known = arms.get(q);
        if (!known || (!/\.svg$/i.test(known) && /\.svg$/i.test(file))) arms.set(q, file);
    }
    for (const [q, file] of arms) byQ.get(q).z = `${thumbHash(file)}${file}`;
    const yearQids = items.filter(item => item.t > 0 && item.k === 'mesto' && Number.isFinite(item.y)).map(item => item.q);
    const yearRows = await cached('hadej-kde-roky', async () => {
        const rows = [];
        await inBatches(yearQids, 200, (batch) => `SELECT ?p ?inc ?men WHERE { VALUES ?p { ${values(batch)} } OPTIONAL { ?p wdt:P571 ?inc } OPTIONAL { ?p wdt:P1249 ?men } }`,
            (row) => rows.push([id(row.p.value), row.inc && row.inc.value, row.men && row.men.value]));
        return rows;
    });
    const founded = new Map();
    const mentioned = new Map();
    for (const [q, inc, men] of yearRows) {
        if (!founded.has(q)) { founded.set(q, new Set()); mentioned.set(q, new Set()); }
        if (Number.isFinite(yearOf(inc))) founded.get(q).add(yearOf(inc));
        if (Number.isFinite(yearOf(men))) mentioned.get(q).add(yearOf(men));
    }
    let firstMention = 0;
    for (const q of yearQids) {
        const item = byQ.get(q);
        if (founded.get(q) && !founded.get(q).has(item.y) && mentioned.get(q).has(item.y)) { item.yz = 1; firstMention++; }
    }

    const report = {
        celky: containers.size, 'celky podle jména (bez Wikidat)': named, 'součásti známějších celků (hrané)': parts,
        'města z Wikidat': cityOptions.size - byName, 'města podle jména v poli c': byName, znaky: arms.size, 'rok = první zmínka': firstMention
    };
    return { items, report };
};
