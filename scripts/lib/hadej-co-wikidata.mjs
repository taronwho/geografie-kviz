// Hádej, co jsem (otázky od 22. 12. 2026): údaje z Wikidat k věcem, které už ve hře jsou (data/hadej-co.json).
// Osobnosti: dnešní stát místa úmrtí (P20 → P17) a rok úmrtí (P570). Místa a stavby: část státu první úrovně (kraj, spolková
// země, stát USA), do které věc patří (P131 až k části, kterou stát uvádí v P150), s českým názvem.
import { sparql, qlever, values, cached, inBatches, id } from './wikidata.mjs';

const yearOf = (value) => {
    const match = /^([+-]?\d{1,4})-/.exec(String(value || ''));
    return match ? Number(match[1]) : undefined;
};

// [[q, [stát úmrtí…], [rok úmrtí…]], …]
export const deathRows = (qids) => cached('hadej-co-umrti', async () => {
    const byQ = new Map();
    await inBatches(qids, 150, (batch) => `SELECT ?p ?dc ?dd WHERE {
        VALUES ?p { ${values(batch)} }
        OPTIONAL { ?p wdt:P20 ?dp . ?dp wdt:P17 ?dc }
        OPTIONAL { ?p wdt:P570 ?dd }
    }`, (row) => {
        const q = id(row.p.value);
        const entry = byQ.get(q) || { states: new Set(), years: new Set() };
        if (row.dc) entry.states.add(id(row.dc.value));
        const year = row.dd && yearOf(row.dd.value);
        if (Number.isFinite(year)) entry.years.add(year);
        byQ.set(q, entry);
    });
    return [...byQ].map(([q, entry]) => [q, [...entry.states], [...entry.years]]);
});

// [[q, stát (QID), oblast (QID), český název oblasti], …]: všechny celky, které věc obsahují a které nějaký celek uvádí v P150
// (i světadíly a Evropská unie), stát věci vybere až sestavení. Přes QLever, na query.wikidata.org cesta P131+ vyprší.
export const regionRows = (qids) => cached('hadej-co-oblasti', async () => {
    const rows = [];
    await inBatches(qids, 200, (batch) => `SELECT DISTINCT ?p ?c ?r ?rl WHERE {
        VALUES ?p { ${values(batch)} }
        ?p wdt:P131+ ?r . ?c wdt:P150 ?r .
        ?r rdfs:label ?rl . FILTER(LANG(?rl) = "cs")
    }`, (row) => rows.push([id(row.p.value), id(row.c.value), id(row.r.value), row.rl.value]), qlever);
    return rows;
});

export { sparql };

// [[q, hmotnost v kg…], …]: hmotnost zvířete (P2067, převedená na kilogramy)
export const massRows = (qids) => cached('hadej-co-hmotnost', async () => {
    const byQ = new Map();
    await inBatches(qids, 300, (batch) => `SELECT ?p ?m WHERE {
        VALUES ?p { ${values(batch)} }
        ?p p:P2067/psn:P2067/wikibase:quantityAmount ?m .
    }`, (row) => {
        const q = id(row.p.value);
        const list = byQ.get(q) || [];
        list.push(Number(row.m.value));
        byQ.set(q, list);
    }, qlever);
    return [...byQ];
});
