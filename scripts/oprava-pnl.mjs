// Přibližné roky před naším letopočtem zaokrouhlené na desítky: Wikidata je mají jako −480 (kolem 480 př. n. l.), v astronomickém
// číslování dat ale patří −479, aby formatYear ukázal 480. Přesné roky (bitva u Actia −30 = 31 př. n. l.) zůstávají.
// Po novém sestavení dat témat pustit znovu: node scripts/oprava-pnl.mjs (opakované spuštění nic nezmění).
// Popis: docs/sovicka/125-roky-pred-letopoctem.md
import fs from 'node:fs';

const FIXES = {
    // Ručně zapsané roky, které nebyly astronomicky: Kýrův válec 539 př. n. l., denár 211 př. n. l.
    vlajky: { Q187776: { from: -211 } },
    historie: { Q405008: { made: -539 }, Q185068: { from: -860, y: -860 }, Q311835: { died: -570 }, Q312548: { died: -290 } },
    literatura: {
        Q48305: { born: -480 }, Q41683: { born: -460 }, Q129772: { born: -430 }, Q52166: { born: -20 }, Q212872: { born: -630 },
        Q10261: { died: -490 }, Q41155: { died: -470 }, Q41980: { born: -460, died: -360 }, Q216072: { died: -230 }, Q272411: { died: -390 }
    },
    zemepis: { Q11959: { year: -230 }, Q129072: { year: -510 }, Q46239: { year: -430 }, Q192541: { year: -120 }, Q151952: { year: -140 } }
};
for (const [topic, items] of Object.entries(FIXES)) {
    const file = new URL(`../data/${topic}.json`, import.meta.url);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    let changed = 0;
    for (const item of data.items) {
        for (const [key, value] of Object.entries(items[item.q] || {})) {
            if (item.f && item.f[key] === value) { item.f[key] = value + 1; changed++; }
        }
    }
    if (changed) fs.writeFileSync(file, JSON.stringify(data));
    console.log(`${topic}: ${changed} oprav`);
}
