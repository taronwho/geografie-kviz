// Hádej, co jsem (otázky od 22. 12. 2026): kontinenty, kde žijí zvířata ze hry (u pravěkých zvířat nálezy), podle počtu záznamů
// výskytu v GBIF (api.gbif.org, veřejná data o druzích). Druh se najde podle latinského jména, záznamy se sečtou po kontinentech.
// Výsledek se ukládá do BUILD_CACHE (hadej-co-gbif.json), sestavení z něj vybere kontinenty s dost velkým podílem záznamů.
import { cached, sleep } from './wikidata.mjs';

const API = 'https://api.gbif.org/v1';
const USER_AGENT = process.env.WIKIDATA_USER_AGENT || 'quiz-data-builder/1.0';
const CONTINENT = { EUROPE: 'EU', ASIA: 'AS', AFRICA: 'AF', NORTH_AMERICA: 'NA', SOUTH_AMERICA: 'SA', OCEANIA: 'OC', ANTARCTICA: 'AN' };

const getJson = async (url) => {
    for (let attempt = 1; attempt <= 6; attempt++) {
        try {
            const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(60000) });
            if (response.ok) return await response.json();
            if (response.status !== 429 && response.status < 500) return null;
        } catch (error) {
            if (attempt === 6) throw error;
        }
        await sleep(3000 * attempt);
    }
    throw new Error('GBIF neodpovídá');
};

// [[q, klíč druhu v GBIF | null, { EU: počet, … }], …] pro [[q, latinské jméno], …]
export const continentRows = (entries) => cached('hadej-co-gbif', async () => {
    const rows = [];
    let next = 0;
    const worker = async () => {
        while (next < entries.length) {
            const [q, latin] = entries[next++];
            const match = await getJson(`${API}/species/match?kingdom=Animalia&strict=true&name=${encodeURIComponent(latin)}`);
            const key = match && ['EXACT', 'FUZZY'].includes(match.matchType) && ['SPECIES', 'SUBSPECIES', 'GENUS'].includes(match.rank)
                ? (match.acceptedUsageKey || match.usageKey) : null;
            const counts = {};
            if (key) {
                const result = await getJson(`${API}/occurrence/search?taxonKey=${key}&facet=continent&facetLimit=10&limit=0&occurrenceStatus=PRESENT`);
                for (const facet of (result && result.facets) || []) for (const { name, count } of facet.counts) if (CONTINENT[name]) counts[CONTINENT[name]] = count;
            }
            rows.push([q, key, counts]);
            if (rows.length % 100 === 0) console.log(`  GBIF ${rows.length}/${entries.length}`);
        }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    return rows.sort((x, y) => x[0].localeCompare(y[0]));
});
