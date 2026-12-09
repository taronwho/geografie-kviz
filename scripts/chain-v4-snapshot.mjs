#!/usr/bin/env node
// Snímek řetězů dne od chain.js VARIETY_FROM do dne před CALENDAR_FROM (tests/chain-v4-snapshot.json): dny s pestrostí, ale bez doplnění úzkých
// míst a bez kalendáře řetězů. Když se nasazení kalendáře opozdí a CALENDAR_FROM se posune na pozdější den (datum je jen v chain.js),
// doplní hashe chybějících dnů do dne před CALENDAR_FROM. Hashe, které už ve snímku jsou, nikdy nepřepíše: dny před CALENDAR_FROM staví graf
// bez doplnění (Chain.graphOptionsFor) a se semínkem dne stejně jako kód před změnou (0803412), takže doplněné dny vyjdou stejně, jako je
// hráči hráli. Hlídá tests/chain-kalendar.test.js.
//   node scripts/chain-v4-snapshot.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const Chain = require('../chain.js');
const core = require('../quiz-core.js');
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const FILE = path.join(ROOT, 'tests/chain-v4-snapshot.json');

const snapshot = fs.existsSync(FILE) ? read('tests/chain-v4-snapshot.json') : {
    note: 'Řetězovka dne od chain.js VARIETY_FROM do dne před CALENDAR_FROM (pestrost bez doplnění úzkých míst a bez kalendáře, data k danému dni podle '
        + 'core.itemsAsOf): sha256 JSON řetězu sestaveného kódem před doplněním (0803412); full = celý řetěz. Doplňuje scripts/chain-v4-snapshot.mjs.',
    hashes: {}, full: {}
};
const sources = Object.fromEntries(Chain.SOURCES.map(topic => [topic, read(`data/${topic}.json`).items]));
const countries = read('data/countries.json').countries;
const extra = read(Chain.EXTRA_FILE);
const added = [];
for (let day = Chain.VARIETY_FROM; day < Chain.CALENDAR_FROM; day = Chain.addDays(day, 1)) {
    if (snapshot.hashes[day]) continue;
    // Jako ovladač v aplikaci: témata a položky ke dni a graf s pravidly dne
    const daySources = Object.fromEntries(Chain.sourcesFor(day).map(topic => [topic, core.itemsAsOf(sources[topic], day)]));
    const chain = Chain.dailyChain(Chain.buildGraph(daySources, countries, extra, Chain.graphOptionsFor(day)), day);
    snapshot.hashes[day] = crypto.createHash('sha256').update(JSON.stringify(chain)).digest('hex');
    snapshot.full[day] = JSON.parse(JSON.stringify(chain));
    added.push(day);
}
snapshot.hashes = Object.fromEntries(Object.entries(snapshot.hashes).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(FILE, `${JSON.stringify(snapshot)}\n`);
console.log(added.length ? `doplněno ${added.length} dní: ${added.join(', ')}` : `snímek je úplný (do ${Chain.addDays(Chain.CALENDAR_FROM, -1)})`);
