#!/usr/bin/env node
// Audit čitelnosti popisů s [***]: node scripts/audit-hvezdicky.mjs [-- --topic=biologie,vlajky --examples=8 --left --meny=vse --json=reports/hvezdicky.json]
//
// Sestaví otázku na název stejně jako hra (quiz-core.js composeRound, možnosti ze semínka položky) před STARS_FROM (legacyStars) a po něm
// a porovná popis: kolik má zakrytých míst, jestli je nad hranicí čitelnosti (popis-citelnost.js isStarry), kolik mu zbylo slov a jestli
// se nezměnily možnosti ani jednoznačnost otázky.
//   1. úvody článků z tests/wiki-intros.json po tématech a kategoriích,
//   2. měny a mince (žádný uložený úvod nemají, Wikipedie bez sítě není): vlastní ukázkový úvod sestavený z údajů položky podle úvodů
//      na Wikipedii („Dong je měna používaná ve Vietnamu… Vydává ji Státní banka Vietnamu. Její symbol je ₫.“).
// --left vypíše popisy, které zůstaly nad hranicí, --examples počet ukázek před a po, --meny=vse popis každé měny. Bez sítě.
// Dvě vlákna, asi 45 s.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { core, visualInfo } from './lib/audit.mjs';
import { TOPIC_IDS, loadIntros, fetchedTextOf, contextOf, nameQuestionOf } from './lib/jednoznacnost.mjs';

const require = createRequire(import.meta.url);
const Popis = require('../popis-citelnost.js');
const Zajimavosti = require('../meny-zajimavosti.js');
const FILE = fileURLToPath(import.meta.url);

const sampleIntro = (item, countries) => {
    const f = item.f || {};
    const states = (item.co || []).map(id => (countries[id] || {}).name).filter(Boolean);
    const home = states[0] || f.land || '';
    const old = item.ty !== 'měna';
    return [
        `${item.n} ${old ? 'byla' : 'je'} ${item.ty === 'historická mince' ? 'historická mince' : item.ty === 'drobná jednotka' ? 'drobná jednotka měny' : 'měna'}${home ? `, kterou ${old ? 'používal' : 'používá'} stát ${home}` : ''}${f.from ? ` od roku ${f.from}` : ''}.`,
        f.iso ? `Její ISO 4217 kód je ${f.iso}.` : '',
        f.bank ? `Vydává ji ${f.bank}.` : '',
        f.part ? `Jedna setina ${item.n} se nazývá ${f.part}.` : '',
        f.sym ? `Její symbol je ${String(f.sym).split(', ')[0]}.` : ''
    ].filter(Boolean).join(' ');
};
const compose = (item, ctx, fetched, legacyStars) => {
    const rng = core.createSeededRandom(`hvezdicky:${ctx.topic.id}:${item.q}`);
    const question = nameQuestionOf(item, ctx, rng);
    const shown = ctx.topic.questionImage ? ctx.topic.questionImage(item, ctx, question.type) : null;
    const round = core.composeRound({ item, ctx, question, special: false, fetched, shown, rng, photoUrl: null, describeVisual: visualInfo, photoMasks: ctx.photoMasks || {},
        textPhotos: ctx.textPhotos || new Set(), swaps: false, photoReady: true, legacyStars });
    return { text: round.texts.questionText, more: round.texts.moreText, origin: round.texts.origin, ambiguous: Boolean(round.ambiguous), choices: round.question.choices.map(choice => choice.label),
        facts: [...round.plan.leadFacts, ...round.plan.clue].map(fact => `${fact.label}: ${fact.value}`) };
};
const rowsOf = (topics) => {
    const intros = loadIntros([]);
    const rows = [];
    for (const id of topics) {
        const ctx = contextOf(id);
        for (const item of ctx.items) {
            const currency = id === 'vlajky' && item.c === 'meny';
            if (!currency && !intros.has(`${id}:${item.q}`)) continue;
            const fetched = currency ? { ...core.processWikiText(sampleIntro(item, ctx.countries || {})), fallback: false } : fetchedTextOf(id, item, intros);
            rows.push({ topic: id, category: item.c, name: item.n, currency, before: compose(item, ctx, fetched, true), after: compose(item, ctx, fetched, false) });
        }
    }
    return rows;
};

if (!isMainThread) {
    parentPort.postMessage(rowsOf(workerData));
} else {
    const args = Object.fromEntries(process.argv.slice(2).map(arg => { const m = /^--([^=]+)(?:=(.*))?$/.exec(arg); return m ? [m[1], m[2] ?? 'true'] : [arg, 'true']; }));
    const topics = args.topic ? args.topic.split(',').filter(id => TOPIC_IDS.includes(id)) : TOPIC_IDS;
    const halves = [topics.filter((_, i) => i % 2 === 0), topics.filter((_, i) => i % 2 === 1)].filter(list => list.length);
    const rows = (await Promise.all(halves.map(list => new Promise((resolve, reject) => new Worker(FILE, { workerData: list }).once('message', resolve).once('error', reject))))).flat()
        .sort((a, b) => topics.indexOf(a.topic) - topics.indexOf(b.topic));
    const starry = (side) => Popis.isStarry(side.text);
    const average = (list, value) => (list.length ? (list.reduce((sum, entry) => sum + value(entry), 0) / list.length).toFixed(2) : '–');
    const line = (label, list) => `${label.padEnd(30)} ${String(list.length).padStart(5)}  ${String(list.filter(row => starry(row.before)).length).padStart(4)} → ${String(list.filter(row => starry(row.after)).length).padEnd(4)}`
        + `  ${average(list, row => Popis.marksIn(row.before.text)).padStart(5)} → ${average(list, row => Popis.marksIn(row.after.text)).padEnd(5)}`;
    const print = (title, list, groupOf) => {
        console.log(`\n${title}\n${'skupina'.padEnd(30)} otázek  nad hranicí  průměr [***]`);
        for (const group of new Set(list.map(groupOf))) console.log(line(group, list.filter(row => groupOf(row) === group)));
        console.log(line('celkem', list));
    };
    const articles = rows.filter(row => !row.currency);
    const currencies = rows.filter(row => row.currency);
    if (articles.length) {
        print('Úvody článků podle témat', articles, row => row.topic);
        print('Kategorie s popisy nad hranicí', articles.filter((row, _, list) => list.some(other => other.topic === row.topic && other.category === row.category && starry(other.before))), row => `${row.topic} / ${row.category}`);
    }
    if (currencies.length) {
        print('Měny a mince (ukázkové úvody z údajů položky)', currencies, row => (row.after.origin === 'zajimavost' ? 'vlastní zajímavost' : 'bez zajímavosti'));
        console.log(`Zajímavostí: ${Object.keys(Zajimavosti.FACTS).length} z ${currencies.length}`);
    }
    const changed = rows.filter(row => row.before.text !== row.after.text);
    const differs = (row) => JSON.stringify(row.before.choices) !== JSON.stringify(row.after.choices);
    console.log(`\nZměněných popisů: ${changed.length} (slov ${average(changed, row => Popis.wordsIn(row.before.text))} → ${average(changed, row => Popis.wordsIn(row.after.text))}),`
        + ` změněných možností: ${rows.filter(differs).length}, nejednoznačných otázek: ${rows.filter(row => row.before.ambiguous).length} → ${rows.filter(row => row.after.ambiguous).length},`
        + ` bez popisu: ${rows.filter(row => !row.before.text).length} → ${rows.filter(row => !row.after.text).length}`);
    const show = (row) => console.log(`\n${row.topic}: ${row.name} (${row.after.choices.join(', ')})\n  před: ${row.before.text}\n  po:   ${row.after.text}${row.after.facts.length ? `\n  hned: ${row.after.facts.join('; ')}` : ''}`);
    const picked = changed.filter(row => !row.currency);
    const step = Math.max(1, Math.floor(picked.length / Number(args.examples ?? 6)));
    picked.filter((_, index) => index % step === 0).slice(0, Number(args.examples ?? 6)).forEach(show);
    if (args.meny === 'vse') currencies.forEach(show);
    if (args.left) { console.log('\n--- Zůstalo nad hranicí ---'); rows.filter(row => starry(row.after)).forEach(show); }
    if (args.json) { fs.mkdirSync(path.dirname(path.resolve(args.json)), { recursive: true }); fs.writeFileSync(path.resolve(args.json), JSON.stringify(rows, null, 1)); }
}
