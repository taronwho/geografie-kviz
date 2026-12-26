// Hádej, co jsem: opravy odpovědí, které se při sestavení dat z témat a Wikidat zapsaly špatně (revize 24. 12. 2026,
// docs/sovicka/112-hadej-co-revize.md). Přepíše jen vyjmenovaná pole věcí v data/hadej-co.json, věci, úrovně ani pořadí nemění, takže
// hádanky dne zůstanou stejné. Spuštění po každém sestavení dat: node scripts/hadej-co-opravy.mjs (pak hadej-co-jmena.mjs).
//   scripts/hadej-co-opravy.json   "Q…": [název pro kontrolu, { otázka: správná hodnota }] (Indonésie v Asii, Westminsterský palác)
//   scripts/hadej-co-priroda.json  Žiješ volně v české přírodě? podle záznamů výskytu v GBIF: polozky "Q…": [název, latinsky nebo rod
//                                  v GBIF, počet záznamů v Česku, odpověď (1 ano, '-' nedá se jednoznačně říct, 0 ne)]
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../data/hadej-co.json', import.meta.url);
const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const raw = JSON.parse(readFileSync(file, 'utf8'));
const rows = new Map(raw.items.map(row => [row[0], row]));
const fixes = [
    ...Object.entries(read('./hadej-co-opravy.json')),
    ...Object.entries(read('./hadej-co-priroda.json').polozky).map(([q, [name, , , value]]) => [q, [name, { priroda: value }]])
];
// Opravený název věci (překlep nebo jiný přepis z Wikidat), starý zůstane přijímanou odpovědí
const NAMES = { Q470519: ['Moči', 'Mochi'], Q3013: ['ICarly', 'iCarly'], Q39071378: ['Blue', 'Bluey'] };
for (const [q, [old, name]] of Object.entries(NAMES)) {
    const row = rows.get(q);
    if (!row || (row[1] !== old && row[1] !== name)) throw new Error(`Název nesedí s daty: ${q} ${old}`);
    row[1] = name;
    raw.alt[q] = [...new Set([...(raw.alt[q] || []).filter(other => other !== name), old])];
}
const wrong = [];
let changed = 0;
for (const [q, [name, fields]] of fixes) {
    const row = rows.get(q);
    if (!row || row[1] !== name) { wrong.push(`${q} ${name}: ve hře ${row ? `jako ${row[1]}` : 'není'}`); continue; }
    for (const [id, value] of Object.entries(fields)) {
        const at = (raw.qs[row[2]] || []).indexOf(id);
        if (at < 0 || row[4][at] === null || row[4][at] === undefined) { wrong.push(`${name}: otázku ${id} nemá`); continue; }
        if (row[4][at] !== value) { row[4][at] = value; changed += 1; }
    }
}
if (wrong.length) throw new Error(`Opravy nesedí s daty: ${wrong.join('; ')}`);
writeFileSync(file, JSON.stringify(raw));
console.log(`Opraveno ${changed} odpovědí u ${fixes.length} věcí`);
