#!/usr/bin/env node
// Prohlížečové testy (tests/e2e*.test.js) na GitHubu po částech: node scripts/ci-testy.js <část> <počet částí>
// (.github/workflows/testy.yml). Část 1 pouští jen velký tests/e2e-nest.test.js (jako v CLAUDE.md samostatně), ostatní soubory
// se rozdělí do zbylých částí podle délky ze scripts/ci-trvani.json (neznámý soubor 60 s) tak, aby části skončily zhruba naráz.
// Každá část pouští dva soubory souběžně (jako místní běh po dvou). Soubor, který spadne, se na konci pustí ještě jednou sám:
// když projde, je to nestabilita testu (varování), když spadne znovu, je to chyba (anotace ::error a konec s kódem 1).
// Bez Playwrightu a Chromia se prohlížečové testy samy přeskočí, proto skript bez nich hned skončí chybou.
// Vybrané soubory: node scripts/ci-testy.js --soubory e2e-duel-lekce,e2e-duel --opakovat 5 je pustí po jednom, každý pětkrát po sobě,
// a vypíše celý výstup každého pádu. --test „čas stojí“ z nich pustí jen testy s tímhle textem v názvu (hledání pádů, které se jinde neukážou).
// Na konci vypíše řádek CI_TRVANI s naměřenými délkami (k doplnění scripts/ci-trvani.json) a souhrn do $GITHUB_STEP_SUMMARY.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const ALONE = ['e2e-nest'];
const DEFAULT_SECONDS = 60;
const TIMEOUT_MS = 30 * 60 * 1000;

const option = (name) => { const at = process.argv.indexOf(name); return at > 0 ? process.argv[at + 1] || '' : ''; };
const chosen = option('--soubory').split(/[\s,]+/).filter(Boolean).map(name => name.replace(/^tests\//, '').replace(/\.test\.js$/, ''));
const pattern = process.argv.includes('--soubory') ? option('--test').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
const repeat = Math.max(1, Math.min(40, Math.trunc(Number(option('--opakovat'))) || 1));
const part = Number(process.argv[2]);
const parts = Number(process.argv[3]);
if (!process.argv.includes('--soubory') && (!Number.isInteger(part) || !Number.isInteger(parts) || parts < 2 || part < 1 || part > parts)) {
    console.error('Použití: node scripts/ci-testy.js <část 1…N> <počet částí N ≥ 2>');
    process.exit(2);
}

// Rozdělení: část 1 = soubory, které běží samy; ostatní soubory od nejdelšího do nejméně vytížené fronty (2 fronty na část)
const plan = (names, seconds, count) => {
    const queues = Array.from({ length: (count - 1) * 2 }, () => ({ total: 0, files: [] }));
    const rest = names.filter(name => !ALONE.includes(name)).sort((a, b) => (seconds[b] || DEFAULT_SECONDS) - (seconds[a] || DEFAULT_SECONDS) || a.localeCompare(b));
    for (const name of rest) {
        const queue = queues.reduce((best, one) => (one.total < best.total ? one : best));
        queue.files.push(name);
        queue.total += seconds[name] || DEFAULT_SECONDS;
    }
    return (index) => (index === 1 ? [names.filter(name => ALONE.includes(name))] : queues.slice((index - 2) * 2, (index - 2) * 2 + 2).map(queue => queue.files));
};

const runFile = (name) => new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(process.execPath, ['--test', '--test-reporter=dot', ...(pattern ? [`--test-name-pattern=${pattern}`] : []), `tests/${name}.test.js`], { cwd: ROOT, env: process.env });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    const timer = setTimeout(() => { output += `\nČasový limit ${TIMEOUT_MS / 60000} min vypršel.\n`; child.kill('SIGKILL'); }, TIMEOUT_MS);
    child.on('close', (code) => {
        clearTimeout(timer);
        const seconds = Math.round((Date.now() - started) / 1000);
        console.log(`${code === 0 ? '✔' : '✖'} ${name} (${seconds} s)`);
        resolve({ name, code: code === null ? 1 : code, seconds, output });
    });
});

const runQueue = async (files, results) => {
    for (const name of files) results.push(await runFile(name));
};

// Text pro anotaci: od „Failed tests:“ (reporter dot), jinak konec výstupu; GitHub chce místo konců řádků %0A
const excerpt = (output) => {
    const at = output.indexOf('Failed tests:');
    const text = (at >= 0 ? output.slice(at) : output.slice(-4000)).split('\n').slice(0, 40).join('\n');
    return text.slice(0, 3500);
};
const escapeData = (text) => text.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const escapeProp = (text) => escapeData(text).replace(/:/g, '%3A').replace(/,/g, '%2C');

// Jen vybrané soubory, po jednom a víckrát po sobě. Jeden pád stačí, aby běh skončil chybou
const runChosen = async (names) => {
    const unknown = chosen.filter(name => !names.includes(name));
    if (!chosen.length || unknown.length) {
        console.error(`::error title=Soubory::${escapeData(unknown.length ? `Neznámé soubory: ${unknown.join(', ')}` : 'Žádné soubory')}`);
        process.exit(2);
    }
    let failed = 0;
    for (const name of chosen) {
        for (let i = 1; i <= repeat; i++) {
            const result = await runFile(name);
            if (result.code === 0) continue;
            failed += 1;
            console.log(`::group::Výstup ${name}, pokus ${i}`);
            console.log(result.output);
            console.log('::endgroup::');
            console.log(`::error file=tests/${name}.test.js,title=${escapeProp(`${name}, pokus ${i} z ${repeat}`)}::${escapeData(excerpt(result.output))}`);
        }
    }
    console.log(`Hotovo: ${chosen.length * repeat} běhů, ${failed} pádů.`);
    process.exit(failed ? 1 : 0);
};

const main = async () => {
    // node scripts/ci-testy.js <část> <počet> --plan: jen vypíše rozdělení s odhadem délky, nic nepouští
    if (process.argv.includes('--plan')) {
        const seconds = JSON.parse(fs.readFileSync(path.join(__dirname, 'ci-trvani.json'), 'utf8'));
        const names = fs.readdirSync(path.join(ROOT, 'tests')).filter(file => /^e2e.*\.test\.js$/.test(file)).map(file => file.replace(/\.test\.js$/, '')).sort();
        for (const files of plan(names, seconds, parts)(part)) console.log(`${files.reduce((sum, name) => sum + (seconds[name] || DEFAULT_SECONDS), 0)} s: ${files.join(', ')}`);
        return;
    }
    try {
        const { chromium } = require('playwright');
        const browser = await chromium.launch();
        await browser.close();
    } catch (error) {
        console.error(`::error title=Playwright::Playwright nebo Chromium chybí, prohlížečové testy by se jen přeskočily (${escapeData(String(error && error.message || error))})`);
        process.exit(1);
    }
    const seconds = JSON.parse(fs.readFileSync(path.join(__dirname, 'ci-trvani.json'), 'utf8'));
    const names = fs.readdirSync(path.join(ROOT, 'tests')).filter(file => /^e2e.*\.test\.js$/.test(file)).map(file => file.replace(/\.test\.js$/, '')).sort();
    if (process.argv.includes('--soubory')) { await runChosen(names); return; }
    const queues = plan(names, seconds, parts)(part).filter(files => files.length);
    console.log(`Část ${part}/${parts}: ${queues.map(files => files.join(', ')).join(' | ') || 'nic'}`);
    const results = [];
    await Promise.all(queues.map(files => runQueue(files, results)));
    // Spadlé soubory ještě jednou samostatně (souběh na sdíleném stroji umí dělat falešné pády na časový limit)
    const failed = results.filter(result => result.code !== 0);
    const flaky = [];
    const broken = [];
    for (const first of failed) {
        console.log(`Znovu samostatně: ${first.name}`);
        const again = await runFile(first.name);
        if (again.code === 0) flaky.push(first);
        else broken.push(again);
    }
    for (const result of broken) {
        console.log(`::group::Výstup ${result.name}`);
        console.log(result.output);
        console.log('::endgroup::');
        console.log(`::error file=tests/${result.name}.test.js,title=${escapeProp(`${result.name} spadl i samostatně`)}::${escapeData(excerpt(result.output))}`);
    }
    for (const result of flaky) {
        console.log(`::warning file=tests/${result.name}.test.js,title=${escapeProp(`${result.name} je nestabilní`)}::${escapeData(`Spadl v souběhu, samostatně prošel.\n${excerpt(result.output)}`)}`);
    }
    const measured = Object.fromEntries(results.map(result => [result.name, result.seconds]));
    console.log(`CI_TRVANI ${JSON.stringify(measured)}`);
    if (process.env.GITHUB_STEP_SUMMARY) {
        const rows = results.slice().sort((a, b) => a.name.localeCompare(b.name)).map(result => {
            const state = result.code === 0 ? '✔' : broken.some(one => one.name === result.name) ? '✖ chyba' : '⚠ nestabilní';
            return `| ${result.name} | ${state} | ${result.seconds} s |`;
        });
        fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Prohlížečové testy, část ${part}/${parts}\n\n| Soubor | Výsledek | Délka |\n|---|---|---|\n${rows.join('\n')}\n\n`);
    }
    console.log(`Hotovo: ${results.length} souborů, ${broken.length} chyb, ${flaky.length} nestabilních.`);
    process.exit(broken.length ? 1 : 0);
};

main();
