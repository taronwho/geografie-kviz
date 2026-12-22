// Hádej, co jsem a Hádej, kde jsem: pravidlo úrovní Lehká (1) a Střední (2) mezi známými věcmi skupiny (přání hráče 22. 12. 2026).
// Údaje o známosti jsou v mezipaměti scripts/hadej-cs-zobrazeni.json: q → [název článku na české Wikipedii (null = článek není),
// zobrazení článku lidmi za rok, počet jazykových verzí Wikipedie (sitelinks), 1 = místo leží v Česku (Wikidata P17)].
// Stahuje je scripts/hadej-urovne.mjs --stahnout.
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

// Podíl Lehké v každé skupině známosti (zbytek známých věcí je Střední). Státy 40 %: učí se ve škole, návštěvnost mají vyrovnaně
// vysokou a Lehká v Kde jsem jich stejně potřebuje asi 60. Místa v Česku 15 %: čtou o nich hlavně místní, takže by jinak zaplnila Lehkou.
export const EASY_SHARE = 0.25;
export const STATE_SHARE = 0.4;
export const CZECH_SHARE = 0.15;
// Lehká má v každé skupině hry aspoň tolik věcí (volná hra), když jich je méně, podíl ve světě se zvedá po procentech
export const EASY_MIN = 60;
// Váha návštěvnosti české Wikipedie v pořadí známosti (zbytek má počet jazykových verzí)
export const PV_WEIGHT = 0.75;

// Pořadí známosti (od nejznámější): vážený geometrický průměr pořadí podle návštěvnosti a podle jazykových verzí
export const fameOrder = (list, pvWeight = PV_WEIGHT) => {
    const rank = (key) => new Map([...list].sort((a, b) => b[key] - a[key] || a.q.localeCompare(b.q)).map((entry, index) => [entry.q, index + 1]));
    const byPv = rank('pv');
    const bySl = rank('sl');
    const score = new Map(list.map(entry => [entry.q, byPv.get(entry.q) ** pvWeight * bySl.get(entry.q) ** (1 - pvWeight)]));
    return [...list].sort((a, b) => score.get(a.q) - score.get(b.q) || a.q.localeCompare(b.q));
};

// Skupina známosti: místa v rámci druhu (stát, město, hora, ostrov, jezero, prvek, druh stavby) a zvlášť v Česku a ve světě,
// ostatní (osobnosti, zvířata, díla, jídlo) v celé skupině hry
const PLACE_GROUPS = new Set(['zeme', 'stavba', 'priroda']);
export const coPool = (kind, group) => (PLACE_GROUPS.has(group) ? { pool: kind, place: true } : { pool: group, place: false });
export const kdePool = (row) => ({ pool: row.k === 'stavba' ? KIND_OF_TYPE.get(row.ty) || 'budova' : row.k, place: true });

// items: [{ q, pool, place }] známé věci jedné skupiny hry (úrovně 1 a 2) → Map q → 1 (Lehká) nebo 2 (Střední).
// Věc bez článku na české Wikipedii Lehká není nikdy.
export const easyTiers = (items, fame) => {
    const pools = new Map();
    for (const { q, pool = '', place = false } of items) {
        const row = fame[q] || [null, 0, 0, 0];
        if (!row[0]) continue;
        const czech = place && row[3] === 1;
        const key = `${pool}|${czech ? 'cz' : 'svet'}`;
        if (!pools.has(key)) pools.set(key, { pool, czech, list: [] });
        pools.get(key).list.push({ q, pv: row[1] || 0, sl: row[2] || 0 });
    }
    const ordered = [...pools.values()].map(({ pool, czech, list }) => ({ pool, czech, list: fameOrder(list) }));
    const shareOf = (pool, czech, world) => (czech ? CZECH_SHARE : Math.max(world, pool === 'stat' ? STATE_SHARE : 0));
    const pick = (world) => ordered.flatMap(({ pool, czech, list }) => list.slice(0, Math.ceil(list.length * shareOf(pool, czech, world) - 1e-9)));
    let world = EASY_SHARE;
    while (pick(world).length < EASY_MIN && world < 1) world = Math.round(world * 100 + 1) / 100;
    const easy = new Set(pick(world).map(entry => entry.q));
    return new Map(items.map(({ q }) => [q, easy.has(q) ? 1 : 2]));
};
