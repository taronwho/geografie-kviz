// Hádej, co jsem a Hádej, kde jsem: pravidlo úrovní Lehká (1) a Střední (2) mezi známými věcmi skupiny (přání hráče 22. 12. 2026).
// Údaje o známosti jsou v mezipaměti scripts/hadej-cs-zobrazeni.json: q → [název článku na české Wikipedii (null = článek není),
// zobrazení článku lidmi za rok, počet jazykových verzí Wikipedie (sitelinks), 1 = česká věc (místo v Česku podle Wikidat P17,
// dílo nebo jídlo z Česka či Československa podle P495, P364 a P407, zvíře se štítkem nase-priroda v data/biologie.json),
// { p: počet obyvatel, a: rozloha v km², e: nadmořská výška v m, cap: hlavní města státu, eu: 1 = stát v Evropě nebo v Evropské
// unii, st: státy města s aspoň půl milionem obyvatel, gb: záznamy výskytu ptáka v Česku v GBIF }]. Stahuje je
// scripts/hadej-urovne.mjs --stahnout.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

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
// Ptáci zvlášť ti, kteří žijí volně v české přírodě (je jich hodně a Češi je znají z domova, takže rozhoduje česká návštěvnost)
const CZECH_SPLIT_KINDS = new Set(['ptak']);
export const coPool = (kind, group) => ({ pool: BY_KIND.has(group) ? kind : group, split: CZECH_SPLIT.has(group) || CZECH_SPLIT_KINDS.has(kind) });
export const kdePool = (row) => ({ pool: row.k === 'stavba' ? KIND_OF_TYPE.get(row.ty) || 'budova' : row.k, split: true });

// Váhy pořadí ve skóre známosti (vážený geometrický průměr pořadí): pv = zobrazení na české Wikipedii za rok, sl = počet jazykových
// verzí, p = počet obyvatel, a = rozloha, e = nadmořská výška, gb = záznamy výskytu ptáka v Česku (GBIF). Osobnosti a české věci
// podle české návštěvnosti (3 : 1), tam je známost v Česku to hlavní. Ve světě rozhodují hlavně jazykové verze a velikost (1 : 2):
// česká návštěvnost je citlivá na zprávy a sezónu a u světových věcí se rozpadá mezi rozcestníky a druhy (žirafa, Popelka).
// Díla a hmyz 1 : 3 (nový film, štěnice a krtonožka v novinách), města a stadiony 1 : 1 (tam návštěvnost nelže a jazykové verze
// nafukují automaticky založené články o obcích a klubových stadionech). best = lepší ze dvou pořadí: ostrov je známý, když je
// velký, nebo když ho lidé znají (Santorini a Capri jsou malé, ale světoznámé).
const SL3 = { pv: 1, sl: 3 };
export const WEIGHTS = {
    svet: { pv: 1, sl: 2 },
    cesko: { pv: 3, sl: 1 },
    osobnost: { pv: 3, sl: 1 },
    stat: { pv: 3, sl: 3, p: 1 },
    mesto: { pv: 1, sl: 1 },
    ostrov: { best: [{ a: 1 }, { pv: 1 }] },
    jezero: { pv: 1, sl: 2, a: 1 },
    hora: { pv: 1, sl: 2, e: 1 },
    stadion: { pv: 1, sl: 1 },
    hmyz: SL3, film: SL3, animak: SL3, serial: SL3, kniha: SL3, obraz: SL3
};
// Česká část skupiny: ptáci žijící v Česku podle české návštěvnosti a podle toho, jak často je lidé v Česku vidí (záznamy GBIF), 2 : 1
export const CZECH_WEIGHTS = { ptak: { pv: 2, sl: 1, gb: 1 } };
// Podíl Lehké ve skupině známosti (zbytek známých věcí je Střední), ve světě 30 %. Jinak: osobnosti 25 % (beze změny), státy mimo
// Evropu 40 % (evropské státy jsou Lehká vždy), města 33 % (a k tomu hlavní a největší města níž), jezera 45 % (velkých jezer je
// málo), animované filmy 40 %, savci a dinosauři 45 % (zná je každé dítě a v datech je víc druhů téhož zvířete, slon africký
// a indický), ptáci ze světa 40 % (tučňák, plameňák, kivi ze zoo), hmyz 10 % (známá je jen hrstka), chrámy 20 % (kostelů a katedrál
// je mnoho a podobných), stadiony a arény 8 % (asi šest nejslavnějších).
export const EASY_SHARE = 0.3;
export const SHARES = { osobnost: 0.25, stat: 0.45, mesto: 0.33, ostrov: 0.62, jezero: 0.45, animak: 0.4, savec: 0.45, pravek: 0.45, ptak: 0.4, hmyz: 0.1, chram: 0.2, stadion: 0.08 };
// V Česku: místa 15 % (čtou o nich hlavně místní, malá města a hrady by jinak zaplnila Lehkou), díla a jídla 30 %, stadiony 5 %,
// ptáci 44 % (běžní ptáci, které zná každé dítě)
export const CZECH_SHARE = 0.15;
export const CZECH_SHARES = { stadion: 0.05, film: 0.3, animak: 0.3, serial: 0.3, kniha: 0.3, obraz: 0.3, jidlo: 0.3, ptak: 0.55 };
// Věc, kterou na české Wikipedii za rok otevře méně lidí, Lehká není (v Česku ji skoro nikdo nehledá, např. Mode Gakuen Cocoon Tower)
export const MIN_VIEWS = 1000;
// Lehká má v každé skupině hry aspoň tolik věcí (volná hra), když jich je méně, podíl ve světě se zvedá po procentech
export const EASY_MIN = 60;
// Města ve světě: vždy Lehká hlavní město státu z Lehké a velkoměsto (aspoň 5 milionů obyvatel) se 200 a víc jazykovými verzemi
// (bez té podmínky by do Lehké přišla málo známá čínská a indická milionová města)
export const BIG_CITY = { p: 5e6, sl: 200 };
// Vždy Lehká i dvě největší města každého státu z Lehké (Montréal, Milán, Marseille), když mají aspoň 800 tisíc obyvatel ve městě
// (Marseille má 870 tisíc) a 160 jazykových verzí (jinak by přibyla málo známá města jako Čchung-čching nebo Láhaur)
export const SECOND_CITY = { p: 8e5, sl: 160, count: 2 };
// Z mezipaměti: státy měst aspoň s tolika obyvateli (pro největší města státu)
export const MIN_CITY_POP = 5e5;
// Pták je česká věc, když má v GBIF aspoň tolik záznamů výskytu v Česku (u mezipaměti gb), nebo štítek nase-priroda
// v data/biologie.json (1 ve sloupci české věci). Pod hranicí zůstanou ptáci ze zoo, zámeckých parků a uprchlí papoušci (plameňák 5,
// andulka 107, páv 269).
export const WILD_BIRD_RECORDS = 300;
// Ruční výjimky (poslední možnost, každá s důvodem): q → [úroveň, důvod]. Platí v obou hrách (věc v obou má v obou stejnou úroveň).
// Džidda, alexandr malý a drop velký: rozhodnutí hráče 22. 12. 2026, na Lehkou moc těžké (Neipyijto, Jokohama a volavka rusohlavá
// zůstaly v Lehké). Hádanky dne do 22. 12. 2026 se tím nemění (sjednocení Lehké a Střední zůstává), plán od 23. 12. ano.
export const EXCEPTIONS = {
    Q18700: [2, 'Člunozobec africký: internetová kuriozita, má víc zobrazení i jazykových verzí než tučňák císařský, ale děti ho neznají'],
    Q170831: [2, 'Mlynařík dlouhoocasý: návštěvností, jazykovými verzemi i počtem pozorování stejný jako jiřička nebo vrána černá, jménem ho ale zná málokdo'],
    Q374365: [2, 'Džidda: do Lehké ji dalo pravidlo dvou největších měst státu (Saúdská Arábie), český hráč ji ale nezná'],
    Q208060: [2, 'Alexandr malý: papoušek s velkou návštěvností od chovatelů, jménem ho ale zná málokdo'],
    Q171655: [2, 'Drop velký: v Česku vyhynulý pták, článek čtou hlavně ochránci přírody, jménem ho zná málokdo']
};

const weightsOf = (pool, czech) => (czech ? CZECH_WEIGHTS[pool] || WEIGHTS.cesko : WEIGHTS[pool] || WEIGHTS.svet);
const extra = (row) => row[4] || {};
const VALUE = { pv: row => row[1] || 0, sl: row => row[2] || 0, p: row => extra(row).p || 0, a: row => extra(row).a || 0, e: row => extra(row).e || 0, gb: row => extra(row).gb || 0 };

// Pořadí známosti (od nejznámější) seznamu { q, row } podle vah (u { best: [váhy, …] } rozhoduje lepší z pořadí)
export const fameOrder = (list, weights) => {
    const rankOf = (key) => new Map([...list].sort((a, b) => VALUE[key](b.row) - VALUE[key](a.row) || a.q.localeCompare(b.q)).map((entry, index) => [entry.q, index + 1]));
    const scores = (weights.best || [weights]).map(part => {
        const keys = Object.keys(part);
        const total = keys.reduce((sum, key) => sum + part[key], 0);
        const ranks = keys.map(rankOf);
        return new Map(list.map(entry => [entry.q, keys.reduce((product, key, i) => product * ranks[i].get(entry.q) ** (part[key] / total), 1)]));
    });
    const score = new Map(list.map(entry => [entry.q, Math.min(...scores.map(map => map.get(entry.q)))]));
    return [...list].sort((a, b) => score.get(a.q) - score.get(b.q) || a.q.localeCompare(b.q));
};

// items: [{ q, pool, split }] známé věci jedné skupiny hry (úrovně 1 a 2) → Map q → 1 (Lehká) nebo 2 (Střední).
// options.easyStates: státy z Lehké (pro hlavní a největší města v Hádej, kde jsem, kde jsou státy v jiné skupině hry). Státy
// z Lehké v téže skupině (Hádej, co jsem: státy a města) se přidají samy. Věc bez článku na české Wikipedii Lehká není nikdy.
export const easyTiers = (items, fame, options = {}) => {
    const pools = new Map();
    for (const { q, pool = '', split = false } of items) {
        const row = fame[q] || [null, 0, 0, 0];
        if (!row[0]) continue;
        const czech = split && (row[3] === 1 || VALUE.gb(row) >= WILD_BIRD_RECORDS);
        const key = `${pool}|${czech ? 'cz' : 'svet'}`;
        if (!pools.has(key)) pools.set(key, { pool, czech, list: [] });
        pools.get(key).list.push({ q, row });
    }
    const ordered = [...pools.values()].map(({ pool, czech, list }) => ({ pool, czech, list: fameOrder(list, weightsOf(pool, czech)) }));
    const shareOf = (pool, czech, world) => (czech ? CZECH_SHARES[pool] ?? CZECH_SHARE : SHARES[pool] ?? world);
    const head = (list, share) => list.slice(0, Math.ceil(list.length * share - 1e-9));
    const pick = (world) => {
        const easy = new Set();
        const states = new Set(options.easyStates || []);
        // Státy dřív než města (hlavní a největší města států z Lehké)
        for (const { pool, czech, list } of [...ordered].sort((a, b) => (a.pool === 'stat' ? 0 : 1) - (b.pool === 'stat' ? 0 : 1))) {
            const share = shareOf(pool, czech, world);
            let top = head(list, share);
            if (pool === 'stat' && !czech) {
                // Evropské státy (a státy Evropské unie) vždy, ostatní podle známosti a velikosti
                top = [...list.filter(({ row }) => extra(row).eu), ...head(fameOrder(list.filter(({ row }) => !extra(row).eu), weightsOf(pool, czech)), share)];
            }
            if (pool === 'mesto' && !czech) {
                // Stát s víc hlavními městy (Jihoafrická republika): to, které Češi nejvíc čtou
                const capitals = new Set([...states].map(state => (extra(fame[state] || []).cap || [])
                    .sort((a, b) => VALUE.pv(fame[b] || []) - VALUE.pv(fame[a] || []) || a.localeCompare(b))[0]).filter(Boolean));
                top.push(...list.filter(({ q, row }) => capitals.has(q) || (VALUE.p(row) >= BIG_CITY.p && VALUE.sl(row) >= BIG_CITY.sl)));
                for (const state of states) {
                    const largest = list.filter(({ row }) => (extra(row).st || []).includes(state) && VALUE.p(row) >= SECOND_CITY.p)
                        .sort((a, b) => VALUE.p(b.row) - VALUE.p(a.row) || a.q.localeCompare(b.q)).slice(0, SECOND_CITY.count);
                    top.push(...largest.filter(({ row }) => VALUE.sl(row) >= SECOND_CITY.sl));
                }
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

// Obě hry naráz: věc, která je v obou, má v obou stejnou úroveň, Lehkou, když je Lehká aspoň v jedné z nich (hry mají jiné věci,
// takže stejný podíl dá na hranici trochu jiný výsledek, např. Bazilika Sacré-Cœur). → { co: Map, kde: Map }
export const bothTiers = (coItems, kdeItems, fame) => {
    const co = gameTiers(coItems, fame);
    const kde = gameTiers(kdeItems, fame);
    for (const [q, tier] of co) if (kde.has(q) && (tier === 1 || kde.get(q) === 1)) { co.set(q, 1); kde.set(q, 1); }
    return { co, kde };
};

// Známé věci her pro pravidlo z dat (řádky data/hadej-co.json a items data/hadej-kde.json)
export const coItems = (rows, kinds) => rows.filter(row => row[3] === 1 || row[3] === 2)
    .map(row => ({ q: row[0], group: kinds[row[2]].group, ...coPool(row[2], kinds[row[2]].group) }));
export const kdeItems = (rows, groups) => {
    const groupOf = new Map(groups.flatMap(group => group.kinds.map(kind => [kind, group.id])));
    return rows.filter(row => (row.t === 1 || row.t === 2) && groupOf.has(row.k)).map(row => ({ q: row.q, group: groupOf.get(row.k), ...kdePool(row) }));
};

// Úrovně jedné hry při sestavení dat: druhá hra se čte z jejích dat (data/hadej-co.json nebo data/hadej-kde.json), aby věc v obou
// hrách měla v obou stejnou úroveň
const readData = (file) => JSON.parse(readFileSync(new URL(`../../data/${file}`, import.meta.url), 'utf8')).items;
export const coTiers = (items, fame) => bothTiers(items, kdeItems(readData('hadej-kde.json'), require('../../hadej-kde.js').GROUPS), fame).co;
export const kdeTiers = (items, fame) => bothTiers(coItems(readData('hadej-co.json'), require('../../hadej-co.js').KINDS), items, fame).kde;
