// Hádej, co jsem a Hádej, kde jsem: pravidlo úrovní Lehká (1) a Střední (2) mezi známými věcmi skupiny (přání hráče 22. 12. 2026).
// Údaje o známosti jsou v mezipaměti scripts/hadej-cs-zobrazeni.json: q → [název článku na české Wikipedii (null = článek není),
// zobrazení článku lidmi za rok, počet jazykových verzí Wikipedie (sitelinks), 1 = česká věc (místo v Česku podle Wikidat P17,
// dílo nebo jídlo z Česka či Československa podle P495, P364 a P407), { p: počet obyvatel, a: rozloha v km², e: nadmořská výška
// v m, cap: hlavní města státu }]. Stahuje je scripts/hadej-urovne.mjs --stahnout.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

export const FAME_FILE = new URL('../hadej-cs-zobrazeni.json', import.meta.url);
// Návštěvnost za celý rok (kvůli sezónnosti: hory a ostrovy v létě, Vánoce, výročí)
export const PAGEVIEWS_FROM = '2025120100';
export const PAGEVIEWS_TO = '2026113000';
// Měsíce období (pro dumpy pageview_complete)
export const MONTHS = ['2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
export const FAME_SOURCE = 'Wikidata (článek na cs.wikipedia.org a počet jazykových verzí, 22. 12. 2026), zobrazení článku lidmi (user) na cs.wikipedia za 12/2025 až 11/2026 z měsíčních dumpů Wikimedia pageview_complete (stejné údaje jako REST API pageviews)';

export const readFame = () => (existsSync(FAME_FILE) ? JSON.parse(readFileSync(FAME_FILE, 'utf8')).polozky : {});
// Jedna věc na řádek, ať jsou rozdíly v gitu čitelné
export const writeFame = (fame) => {
    const lines = Object.keys(fame).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1))).map(q => `${JSON.stringify(q)}:${JSON.stringify(fame[q])}`);
    writeFileSync(FAME_FILE, `{"zdroj":${JSON.stringify(FAME_SOURCE)},"obdobi":"${PAGEVIEWS_FROM.slice(0, 6)}-${PAGEVIEWS_TO.slice(0, 6)}","polozky":{\n${lines.join(',\n')}\n}}\n`);
};

// Stavby: druh podle typu z dat (Hádej, co jsem: druh věci, Hádej, kde jsem: skupina, ve které se porovnává známost)
export const BUILDING_KIND = {
    most: ['most', 'visutý most', 'obloukový most'],
    hrad: ['hrad', 'zámek', 'pevnost', 'zřícenina hradu'],
    vez: ['mrakodrap', 'věž', 'rozhledna', 'šikmá věž'],
    chram: ['kostel', 'katedrála', 'katolická katedrála', 'bazilika', 'mešita', 'chrám', 'synagoga', 'klášter', 'kaple', 'rotunda', 'buddhistický chrám', 'mandir', 'řecký chrám', 'klášterní kostel'],
    palac: ['palác', 'královský palác'],
    stadion: ['stadion', 'aréna'],
    budova: ['divadlo', 'operní scéna', 'radnice', 'budova parlamentu', 'knihovna', 'hrobka', 'mauzoleum', 'brána', 'městská brána', 'vítězný oblouk', 'nádraží', 'vila', 'obchodní dům', 'hotel', 'kancelářská budova', 'Egyptské pyramidy', 'přehrada']
};
export const KIND_OF_TYPE = new Map(Object.entries(BUILDING_KIND).flatMap(([kind, types]) => types.map(type => [type, kind])));

// Skupina známosti: místa, díla a zvířata v rámci druhu (stát, město, hora, ostrov, jezero, prvek, druh stavby, film, kniha, savec,
// pták, hmyz), osobnosti a jídlo v celé skupině hry. Místa, díla a jídlo zvlášť v Česku a ve světě: o českých věcech čtou hlavně
// místní, takže by ve srovnání se světem zaplnily Lehkou.
const BY_KIND = new Set(['zeme', 'stavba', 'priroda', 'dilo', 'zvire']);
const CZECH_SPLIT = new Set(['zeme', 'stavba', 'priroda', 'dilo', 'jidlo']);
export const coPool = (kind, group) => ({ pool: BY_KIND.has(group) ? kind : group, split: CZECH_SPLIT.has(group) });
export const kdePool = (row) => ({ pool: row.k === 'stavba' ? KIND_OF_TYPE.get(row.ty) || 'budova' : row.k, split: true });

// Váhy pořadí ve skóre známosti (vážený geometrický průměr pořadí): pv = zobrazení na české Wikipedii za rok, sl = počet jazykových
// verzí, p = počet obyvatel, a = rozloha, e = nadmořská výška. Osobnosti a české věci podle české návštěvnosti (3 : 1), tam je
// známost v Česku to hlavní. Ve světě rozhodují hlavně jazykové verze a velikost (1 : 2): česká návštěvnost je citlivá na zprávy
// a sezónu a u světových věcí se rozpadá mezi rozcestníky a druhy (žirafa, Popelka). Díla a hmyz 1 : 3 (nový film, štěnice
// a krtonožka v novinách), města 1 : 1 (tam návštěvnost nelže a jazykové verze nafukují automaticky založené články o obcích).
const SL3 = { pv: 1, sl: 3 };
export const WEIGHTS = {
    svet: { pv: 1, sl: 2 },
    cesko: { pv: 3, sl: 1 },
    osobnost: { pv: 3, sl: 1 },
    stat: { pv: 1, sl: 3, p: 1 },
    mesto: { pv: 1, sl: 1 },
    ostrov: { pv: 1, sl: 2, a: 1 },
    jezero: { pv: 1, sl: 2, a: 1 },
    hora: { pv: 1, sl: 2, e: 1 },
    hmyz: SL3, film: SL3, animak: SL3, serial: SL3, kniha: SL3, obraz: SL3
};
// Podíl Lehké ve skupině známosti (zbytek známých věcí je Střední), ve světě 30 %. Jinak: osobnosti 25 % (beze změny), státy 44 %
// (učí se ve škole), města 33 % (a k tomu hlavní města a velkoměsta níž), jezera 45 % (velkých jezer je málo), animované filmy 40 %,
// savci a dinosauři 45 % (zná je každé dítě a v datech je víc druhů téhož zvířete, slon africký a indický), hmyz 10 % (známá je
// jen hrstka), chrámy 20 % (kostelů a katedrál je mnoho a podobných), stadiony a arény 5 % (jen ty nejslavnější).
export const EASY_SHARE = 0.3;
export const SHARES = { osobnost: 0.25, stat: 0.44, mesto: 0.33, jezero: 0.45, animak: 0.4, savec: 0.45, pravek: 0.45, hmyz: 0.1, chram: 0.2, stadion: 0.05 };
// V Česku: místa 15 % (čtou o nich hlavně místní, malá města a hrady by jinak zaplnila Lehkou), díla a jídla 30 %, stadiony 5 %
export const CZECH_SHARE = 0.15;
export const CZECH_SHARES = { stadion: 0.05, film: 0.3, animak: 0.3, serial: 0.3, kniha: 0.3, obraz: 0.3, jidlo: 0.3 };
// Věc, kterou na české Wikipedii za rok otevře méně lidí, Lehká není (v Česku ji skoro nikdo nehledá, např. Mode Gakuen Cocoon Tower)
export const MIN_VIEWS = 1000;
// Lehká má v každé skupině hry aspoň tolik věcí (volná hra), když jich je méně, podíl ve světě se zvedá po procentech
export const EASY_MIN = 60;
// Města ve světě: vždy Lehká hlavní město státu z Lehké a velkoměsto (aspoň 5 milionů obyvatel) se 200 a víc jazykovými verzemi
// (bez té podmínky by do Lehké přišla málo známá čínská a indická milionová města)
export const BIG_CITY = { p: 5e6, sl: 200 };
// Ruční výjimky (poslední možnost, každá s důvodem): q → [úroveň, důvod]
export const EXCEPTIONS = {
    Q237: [1, 'Vatikán: světoznámý (sídlo papeže), ale nejmenší stát světa, takže ho pořadí s počtem obyvatel nevybere']
};

const weightsOf = (pool, czech) => (czech ? WEIGHTS.cesko : WEIGHTS[pool] || WEIGHTS.svet);
const VALUE = { pv: row => row[1] || 0, sl: row => row[2] || 0, p: row => (row[4] && row[4].p) || 0, a: row => (row[4] && row[4].a) || 0, e: row => (row[4] && row[4].e) || 0 };

// Pořadí známosti (od nejznámější) seznamu { q, row } podle vah
export const fameOrder = (list, weights) => {
    const keys = Object.keys(weights);
    const total = keys.reduce((sum, key) => sum + weights[key], 0);
    const ranks = keys.map(key => new Map([...list].sort((a, b) => VALUE[key](b.row) - VALUE[key](a.row) || a.q.localeCompare(b.q)).map((entry, index) => [entry.q, index + 1])));
    const score = new Map(list.map(entry => [entry.q, keys.reduce((product, key, i) => product * ranks[i].get(entry.q) ** (weights[key] / total), 1)]));
    return [...list].sort((a, b) => score.get(a.q) - score.get(b.q) || a.q.localeCompare(b.q));
};

// items: [{ q, pool, split }] známé věci jedné skupiny hry (úrovně 1 a 2) → Map q → 1 (Lehká) nebo 2 (Střední).
// options.easyStates: státy z Lehké (pro hlavní města v Hádej, kde jsem, kde jsou státy v jiné skupině hry). Státy z Lehké
// v téže skupině (Hádej, co jsem: státy a města) se přidají samy. Věc bez článku na české Wikipedii Lehká není nikdy.
export const easyTiers = (items, fame, options = {}) => {
    const pools = new Map();
    for (const { q, pool = '', split = false } of items) {
        const row = fame[q] || [null, 0, 0, 0];
        if (!row[0]) continue;
        const czech = split && row[3] === 1;
        const key = `${pool}|${czech ? 'cz' : 'svet'}`;
        if (!pools.has(key)) pools.set(key, { pool, czech, list: [] });
        pools.get(key).list.push({ q, row });
    }
    const ordered = [...pools.values()].map(({ pool, czech, list }) => ({ pool, czech, list: fameOrder(list, weightsOf(pool, czech)) }));
    const shareOf = (pool, czech, world) => (czech ? CZECH_SHARES[pool] ?? CZECH_SHARE : SHARES[pool] ?? world);
    const pick = (world) => {
        const easy = new Set();
        const states = new Set(options.easyStates || []);
        // Státy dřív než města (hlavní města států z Lehké)
        for (const { pool, czech, list } of [...ordered].sort((a, b) => (a.pool === 'stat' ? 0 : 1) - (b.pool === 'stat' ? 0 : 1))) {
            const top = list.slice(0, Math.ceil(list.length * shareOf(pool, czech, world) - 1e-9));
            if (pool === 'mesto' && !czech) {
                // Stát s víc hlavními městy (Jihoafrická republika): to, které Češi nejvíc čtou
                const capitals = new Set([...states].map(state => (((fame[state] || [])[4] || {}).cap || [])
                    .sort((a, b) => VALUE.pv(fame[b] || []) - VALUE.pv(fame[a] || []) || a.localeCompare(b))[0]).filter(Boolean));
                top.push(...list.filter(({ q, row }) => capitals.has(q) || (VALUE.p(row) >= BIG_CITY.p && VALUE.sl(row) >= BIG_CITY.sl)));
            }
            for (const { q, row } of top) {
                if (VALUE.pv(row) < MIN_VIEWS) continue;
                easy.add(q);
                if (pool === 'stat') states.add(q);
            }
            for (const { q } of list) {
                if (!EXCEPTIONS[q]) continue;
                const add = EXCEPTIONS[q][0] === 1;
                for (const set of pool === 'stat' ? [easy, states] : [easy]) if (add) set.add(q); else set.delete(q);
            }
        }
        return easy;
    };
    let world = EASY_SHARE;
    while (pick(world).size < EASY_MIN && world < 1) world = Math.round(world * 100 + 1) / 100;
    const easy = pick(world);
    return new Map(items.map(({ q }) => [q, easy.has(q) ? 1 : 2]));
};

// Celá hra: items [{ q, group, pool, split }] → Map q → 1 nebo 2. Skupiny se státy jdou první, aby jejich Lehká určila hlavní města.
export const gameTiers = (items, fame) => {
    const groups = new Map();
    for (const item of items) {
        if (!groups.has(item.group)) groups.set(item.group, []);
        groups.get(item.group).push(item);
    }
    const order = [...groups.keys()].sort((a, b) => (groups.get(a).some(item => item.pool === 'stat') ? 0 : 1) - (groups.get(b).some(item => item.pool === 'stat') ? 0 : 1));
    const result = new Map();
    const easyStates = new Set();
    const poolOf = new Map(items.map(item => [item.q, item.pool]));
    for (const group of order) {
        for (const [q, tier] of easyTiers(groups.get(group), fame, { easyStates })) {
            result.set(q, tier);
            if (tier === 1 && poolOf.get(q) === 'stat') easyStates.add(q);
        }
    }
    return result;
};
