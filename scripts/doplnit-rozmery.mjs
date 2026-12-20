// Doplní do hotových dat témat číselné rozměry děl z Wikidat pro hru Váhy (pravidla v scripts/lib/rozmery.mjs):
// umeni.json (obrazy: cm = [výška, šířka], m2 = plocha), literatura.json (díla, hry, pohádky: pages = počet stran),
// hudba.json (díla, opery, tance: sec = délka v sekundách).
// Ostatní údaje, pořadí položek i klíčů a datum sestavení zůstávají beze změny (jinak by se změnily otázky odehraných dnů
// v Dnešních otázkách, Řetězovce a Řazení); skript to před zápisem ověří.
// Spuštění: node scripts/doplnit-rozmery.mjs [umeni] [literatura] [hudba] (bez argumentu všechna tři; BUILD_CACHE=složka ukládá
// stažené řádky, ROZMERY_PAUSE_MS mění pauzu mezi dotazy)
import { readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { ROZMERY, doplnitRozmery } from './lib/rozmery.mjs';

const topics = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(ROZMERY);
for (const topicId of topics) {
    if (!ROZMERY[topicId]) throw new Error(`Neznámé téma ${topicId}`);
    const file = new URL(`../data/${topicId}.json`, import.meta.url);
    const text = readFileSync(file, 'utf8');
    const before = JSON.parse(text);
    if (JSON.stringify(before) !== text) throw new Error(`data/${topicId}.json není v podobě JSON.stringify, zápis by změnil formátování`);
    const data = JSON.parse(text);
    await doplnitRozmery(topicId, data.items);
    // Kontrola: bez nových polí je vše stejné jako dřív (i pořadí klíčů), nová pole jsou jen v kategoriích tématu a na konci f
    const { categories, keys } = ROZMERY[topicId];
    const stripped = JSON.parse(JSON.stringify(data));
    const strippedBefore = JSON.parse(text);
    for (const list of [stripped.items, strippedBefore.items]) for (const item of list) for (const key of keys) if (item.f) delete item.f[key];
    if (JSON.stringify(stripped) !== JSON.stringify(strippedBefore) || !isDeepStrictEqual(stripped, strippedBefore)) {
        throw new Error(`data/${topicId}.json: změnilo by se i něco jiného než ${keys.join(', ')}`);
    }
    for (const item of data.items) {
        const own = Object.keys(item.f || {});
        const added = own.filter(key => keys.includes(key));
        if (added.length && !categories.includes(item.c)) throw new Error(`${item.q}: pole ${added.join(', ')} mimo kategorie ${categories.join(', ')}`);
        if (added.length && own.slice(-added.length).join() !== added.join()) throw new Error(`${item.q}: nová pole nejsou na konci f`);
    }
    writeFileSync(file, JSON.stringify(data));
    const changed = data.items.filter((item, index) => JSON.stringify(item) !== JSON.stringify(before.items[index])).length;
    console.log(`Zapsáno data/${topicId}.json: změněno ${changed} položek`);
}
