// Náhrady obrázků v hotových datech: npm run build:fotky (bez sítě, po sestavení dat; pak node scripts/build-licenses.mjs)
// Soubor z Wikidat, který je v PHOTO_REPLACEMENTS (scripts/lib/wikidata.mjs: mapa nebo plán místo fotky, soubor bez licence,
// smazaný soubor, licence mimo povolené pro komerční užití), nahradí stejně jako sestavení dat (imageFields): nový název a hash náhledu,
// prázdná náhrada obrázek z položky odebere. Platí pro všechna pole s obrázky z Commons (scripts/build-licenses.mjs itemImages):
// fotka im (ih), mapa rozšíření rm (rh), strukturní vzorec sv (sh), paleogeografická mapa f.map (f.mh), znak města z (hash před názvem),
// vlajka nebo znak území Dobývání fl ([název, hash]) a obrázek Hádej, co jsem (pole položky na indexu 5: [název, hash]).
// Ostatní údaje i pořadí položek zůstanou, takže se nezmění výběr dnešních otázek ani Kvízu dne.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PHOTO_REPLACEMENTS, thumbHash } from './lib/wikidata.mjs';

// Náhrada pro název souboru: undefined = beze změny, '' = odebrat, jinak nový název (podtržítka jako mezery, jako v datech)
const plain = (name) => String(name || '').replace(/_/g, ' ').trim();
export const replacementFor = (name, table = PHOTO_REPLACEMENTS) => {
    const key = plain(name);
    if (Object.hasOwn(table, key)) return table[key];
    const upper = key ? key[0].toUpperCase() + key.slice(1) : key;
    return Object.hasOwn(table, upper) ? table[upper] : undefined;
};

// Jedna položka dat (objekt, nebo pole Hádej, co jsem): vrací počet náhrad, položku mění na místě
export const replaceInItem = (item, table = PHOTO_REPLACEMENTS) => {
    let count = 0;
    if (Array.isArray(item)) {
        if (!Array.isArray(item[5]) || typeof item[5][0] !== 'string') return 0;
        const next = replacementFor(item[5][0], table);
        if (next === undefined) return 0;
        if (next) item[5] = [next, thumbHash(next)];
        else item.length = 5;
        return 1;
    }
    if (!item || typeof item !== 'object') return 0;
    for (const [key, hashKey] of [['im', 'ih'], ['rm', 'rh'], ['sv', 'sh']]) {
        if (typeof item[key] !== 'string') continue;
        const next = replacementFor(item[key], table);
        if (next === undefined) continue;
        if (next) { item[key] = next; item[hashKey] = thumbHash(next); } else { delete item[key]; delete item[hashKey]; }
        count++;
    }
    if (item.f && typeof item.f === 'object' && typeof item.f.map === 'string') {
        const next = replacementFor(item.f.map, table);
        if (next !== undefined) {
            if (next) { item.f.map = next; item.f.mh = thumbHash(next); } else { delete item.f.map; delete item.f.mh; }
            count++;
        }
    }
    if (typeof item.z === 'string' && /^[0-9a-f]{2}./.test(item.z)) {
        const next = replacementFor(item.z.slice(2), table);
        if (next !== undefined) {
            if (next) item.z = `${thumbHash(next)}${next}`; else delete item.z;
            count++;
        }
    }
    if (Array.isArray(item.fl) && typeof item.fl[0] === 'string') {
        const next = replacementFor(item.fl[0], table);
        if (next !== undefined) {
            if (next) item.fl = [next, thumbHash(next)]; else delete item.fl;
            count++;
        }
    }
    return count;
};

// Seznamy položek jako scripts/build-licenses.mjs itemListsOf: items, dated (Časové souvislosti), t (území Dobývání)
const listsOf = (data) => (Array.isArray(data) ? [data] : ['items', 'dated', 't'].map(key => data && data[key]).filter(Array.isArray));

export const main = (dir = new URL('../data/', import.meta.url), log = console) => {
    let changed = 0;
    for (const file of readdirSync(dir).filter(name => name.endsWith('.json') && !['licenses.json', 'photo-masks.json', 'photo-text.json'].includes(name)).sort()) {
        const url = new URL(file, dir);
        const text = readFileSync(url, 'utf8');
        const data = JSON.parse(text);
        let count = 0;
        for (const list of listsOf(data)) for (const item of list) count += replaceInItem(item);
        if (!count) continue;
        // Stejný zápis jako sestavení dat: JSON na jednom řádku (s koncem řádku, pokud ho soubor měl), jinak odsazený po dvou mezerách
        const compact = JSON.stringify(JSON.parse(text));
        const out = text === compact ? JSON.stringify(data) : text === `${compact}\n` ? `${JSON.stringify(data)}\n` : `${JSON.stringify(data, null, 2)}\n`;
        writeFileSync(url, out);
        log.log(`data/${file}: ${count} ${count === 1 ? 'náhrada' : count < 5 ? 'náhrady' : 'náhrad'}`);
        changed += count;
    }
    log.log(`Hotovo: ${changed} obrázků nahrazeno nebo odebráno`);
    return changed;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
