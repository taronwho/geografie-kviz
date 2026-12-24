// Hádej, kde jsem: jiná jména, opravy a místa navíc ze scripts/lib/hadej-kde-v4-data.json do dat hry (build-hadej-kde-v4.mjs).
// Seznam má u každého místa i jeho jméno (n), aby se dal číst a upravovat ručně. Do dat hry jde bez něj.
//   jmena:  [{ q, n, j: [jiná jména] }], jméno s „~“ na začátku ukáže jen nabídku (patří víc místům)
//   opravy: [{ q, n, …pole }], null = údaj pryč
//   navic:  [{ q, n, k, la, lo, co, … }], místa jen pro tipování
const KINDS = ['stat', 'mesto', 'hora', 'jezero', 'ostrov', 'priroda', 'stavba'];
const FIELDS = ['ct', 'ty', 'y', 'ys', 'a', 'st', 'co', 'in', 'ob'];

export const applyKdeV4 = (raw, source) => {
    const report = [];
    const byQ = new Map(raw.items.map(item => [item.q, item]));
    const check = (row) => {
        const item = byQ.get(row.q);
        if (!item) throw new Error(`${row.n} (${row.q}): v datech není`);
        if (item.n !== row.n) throw new Error(`${row.q}: v datech je ${item.n}, v seznamu ${row.n}`);
        return item;
    };
    const opravy = {};
    for (const { q, n, ...fields } of source.opravy) {
        const item = check({ q, n });
        const next = {};
        for (const [key, value] of Object.entries(fields)) {
            if (!FIELDS.includes(key)) throw new Error(`${n}: neznámé pole ${key}`);
            if (key === 'st' && value.some(state => !byQ.has(state) || byQ.get(state).k !== 'stat')) throw new Error(`${n}: neznámý stát`);
            // Stejný údaj jako v datech se nezapisuje
            if (value === null ? item[key] !== undefined : JSON.stringify(item[key]) !== JSON.stringify(value)) next[key] = value;
        }
        if (Object.keys(next).length) opravy[q] = next;
    }
    const navic = source.navic.filter(row => {
        if (!/^Q\d+$/.test(row.q) || !row.n || !KINDS.includes(row.k) || !Number.isFinite(row.la) || !Number.isFinite(row.lo)) throw new Error(`Místo navíc: ${JSON.stringify(row)}`);
        if (byQ.has(row.q)) report.push(`${row.n}: místo navíc už v datech je`);
        return !byQ.has(row.q);
    });
    const extra = new Map(navic.map(row => [row.q, row]));
    if (extra.size !== navic.length) throw new Error('Místo navíc dvakrát');
    const jmena = {};
    for (const { q, n, j } of source.jmena) {
        if (extra.has(q) ? extra.get(q).n !== n : !check({ q, n })) throw new Error(`${q}: jiné jméno místa navíc než ${n}`);
        jmena[q] = j;
    }
    report.push(`jiná jména: ${Object.values(jmena).flat().length} u ${Object.keys(jmena).length} míst, opravy: ${Object.keys(opravy).length} míst, navíc: ${navic.length} míst`);
    return { data: { ...raw, jmena, opravy, navic }, report };
};
