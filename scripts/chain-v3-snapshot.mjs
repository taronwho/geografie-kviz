#!/usr/bin/env node
// Snímek řetězů dne před chain.js VARIETY_FROM (tests/chain-v3-snapshot.json). Když se nasazení pestrosti opozdí a VARIETY_FROM se posune
// na pozdější den (datum je jen v chain.js), doplní hashe chybějících dnů od NEW_FROM do dne před VARIETY_FROM. Hashe, které už ve snímku
// jsou, nikdy nepřepíše: dny před VARIETY_FROM staví graf bez pestrosti (Chain.graphOptionsFor) stejně jako kód před změnou (eb44620),
// takže doplněné dny vyjdou stejně, jako je hráči hráli. Hlídá tests/chain-pestrost.test.js.
//   node scripts/chain-v3-snapshot.mjs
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
const FILE = path.join(ROOT, 'tests/chain-v3-snapshot.json');

const snapshot = read('tests/chain-v3-snapshot.json');
const sources = Object.fromEntries(Chain.SOURCES.map(topic => [topic, read(`data/${topic}.json`).items]));
const countries = read('data/countries.json').countries;
const extra = read(Chain.EXTRA_FILE);
const added = [];
for (let day = Chain.NEW_FROM; day < Chain.VARIETY_FROM; day = Chain.addDays(day, 1)) {
    if (snapshot.hashes[day]) continue;
    // Jako ovladač v aplikaci: témata a položky ke dni a graf s pravidly dne
    const daySources = Object.fromEntries(Chain.sourcesFor(day).map(topic => [topic, core.itemsAsOf(sources[topic], day)]));
    const chain = Chain.dailyChain(Chain.buildGraph(daySources, countries, extra, Chain.graphOptionsFor(day)), day);
    snapshot.hashes[day] = crypto.createHash('sha256').update(JSON.stringify(chain)).digest('hex');
    added.push(day);
}
snapshot.hashes = Object.fromEntries(Object.entries(snapshot.hashes).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(FILE, `${JSON.stringify(snapshot)}\n`);
console.log(added.length ? `doplněno ${added.length} dní: ${added.join(', ')}` : `snímek je úplný (do ${Chain.addDays(Chain.VARIETY_FROM, -1)})`);
