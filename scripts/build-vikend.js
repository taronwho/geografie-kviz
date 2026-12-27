// Sestaví data/vikend/<téma>.json: otázky Víkendového kvízu od 1. 1. 2027 (vikend-vyber.js, docs/sovicka/148-vikendovy-kviz-zname-veci.md).
// Zdroj jsou ručně psané soubory scripts/vikend/<téma>.txt, jeden na téma. Okruhy a jejich pořadí jsou ve vikend-vyber.js (OKRUHY).
//   ## klíč | Název okruhu
//   nazev: Položka; Položka        otázka na název z dat tématu (popis nebo obrázek)
//   mapa: Položka; Položka         klepnutí na mapu (číslo za druhem, „nazev 3:“, zvedne počet otázek ve víkendu)
//   author: Položka; Položka       zvláštní druh otázky tématu (author, director, capital, taxon …, jak ho sestaví topics/<téma>.js)
//   rada|úroveň|Seřaď od …|podle čeho|první=popisek|druhá=popisek|třetí=popisek|čtvrtá=popisek   (Jméno@Položka=popisek)
//   druh|úroveň|otázka|správná|špatná|špatná|špatná|vysvětlení|položka|nápověda      ručně psaná otázka, druhy viz KINDS
// Úroveň 1 = ví skoro každý, 2 = těžší. U položek z dat platí úroveň ze seznamu denni-zname.js, jinou určí „1:“ nebo „2:“ před názvem.
// Položka ručně psané otázky = čeho se týká (článek, statistiky, odkaz), „+“ za názvem = její fotka je u otázky hned vidět, „-“ = žádná taková položka v datech není.
// Stejný název ve více kategoriích: kategorie/Název. Spuštění: node scripts/build-vikend.js [--kontrola]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const Vyber = require('../vikend-vyber.js');
const Denni = require('../denni-vyber.js');

const ROOT = path.join(__dirname, '..');
const SOURCE = path.join(__dirname, 'vikend');
const TARGET = path.join(ROOT, 'data', 'vikend');
const LIMITS = { title: 95, choice: 30, text: 240, hint: 125 };
const SPECIAL = /^[a-z]+$/;

const errors = [];
const missing = [];
const fold = (text) => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const hash = (text) => { let h = 2166136261; for (const ch of text) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36).slice(-5).padStart(5, '0'); };

const build = (topic) => {
    const file = path.join(SOURCE, `${topic}.txt`);
    const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${topic}.json`), 'utf8'));
    const byName = new Map();
    for (const item of data.items) { if (!byName.has(item.n)) byName.set(item.n, []); byName.get(item.n).push(item); }
    const fail = (line, text) => errors.push(`${topic}.txt:${line} ${text}`);
    const find = (name, line, quiet = false) => {
        const [, category, plain] = name.match(/^(?:([a-z]+)\/)?(.+)$/u) || [];
        if (/^Q\d+$/.test(plain)) return data.items.find(item => item.q === plain) || null;
        const found = (byName.get(plain) || byName.get(name) || []).filter(item => !category || item.c === category || byName.has(name));
        if (found.length === 1) return found[0];
        const known = found.filter(item => item.k === 1);
        if (known.length === 1) return known[0];
        if (!quiet) {
            const near = data.items.filter(item => fold(item.n).includes(fold(plain)) || fold(plain).includes(fold(item.n))).slice(0, 6).map(item => `${item.c}/${item.n}`);
            fail(line, `${found.length ? 'nejednoznačná' : 'neznámá'} položka „${name}“${near.length ? ` (podobné: ${near.join(', ')})` : ''}`);
        }
        return null;
    };
    const clean = (text, line, what, max) => {
        const value = text.trim();
        if (!value) fail(line, `chybí ${what}`);
        if (value.length > max) fail(line, `${what} je moc dlouhé (${value.length} z ${max}): ${value}`);
        if (/;|…|\.\.\.|<|"/.test(value)) fail(line, `${what}: středník, tři tečky nebo rovné uvozovky: ${value}`);
        if (/ {2}/.test(value)) fail(line, `${what}: dvojitá mezera`);
        return value;
    };
    const okruhy = {};
    let current = null;
    fs.readFileSync(file, 'utf8').split('\n').forEach((raw, index) => {
        const line = index + 1;
        const text = raw.trim();
        if (!text || text.startsWith('//')) return;
        if (text.startsWith('## ')) {
            const [key, label] = text.slice(3).split('|').map(part => part.trim());
            const known = (Vyber.OKRUHY[topic] || []).find(entry => entry.key === key);
            if (!known || known.label !== label) fail(line, `okruh ${key} | ${label} není ve vikend-vyber.js`);
            if (okruhy[key]) fail(line, `okruh ${key} je tu dvakrát`);
            current = okruhy[key] = { data: {}, otazky: [] };
            return;
        }
        if (!current) { fail(line, 'řádek mimo okruh'); return; }
        const engine = text.match(/^([a-z]+)(?: (\d))?: (.+)$/);
        if (engine && SPECIAL.test(engine[1])) {
            const rows = engine[3].split(';').map(part => part.trim()).filter(Boolean).map(part => {
                const [, level, name] = part.match(/^(?:([12]):)?(.+)$/);
                const item = find(name.trim(), line);
                return item ? [item.q, Number(level) || Denni.levelOf(topic, item.q) || 2] : null;
            }).filter(Boolean);
            if (engine[2]) current.max = { ...current.max, [engine[1]]: Number(engine[2]) };
            current.data[engine[1]] = [...(current.data[engine[1]] || []), ...rows];
            return;
        }
        const cells = text.split('|').map(part => part.trim());
        const [kind, level] = cells;
        if (!['1', '2'].includes(level)) { fail(line, `úroveň „${level}“`); return; }
        if (kind === 'rada') {
            if (cells.length !== 8) { fail(line, `Seřaď má ${cells.length} polí místo 8`); return; }
            const rows = cells.slice(4).map(cell => { const at = cell.lastIndexOf('='); const [name, link] = cell.slice(0, at).split('@').map(part => part.trim()); const item = find(link || name, line, !link); return [clean(name, line, 'název', 40), clean(cell.slice(at + 1), line, 'popisek', 24), ...(item ? [item.q] : [])]; });
            const title = clean(cells[2], line, 'nadpis', 60);
            current.otazky.push({ i: hash(`${title}|${cells[3]}|${rows.map(row => row[0])}`), k: 'rada', l: Number(level), t: title, d: clean(cells[3], line, 'podle čeho', 70), r: rows, q: (rows.find(row => row[2]) || [])[2] || '' });
            if (!rows.some(row => row[2])) fail(line, 'žádná položka řady není v datech tématu');
            return;
        }
        if (!Vyber.KINDS[kind]) { fail(line, `neznámý druh „${kind}“`); return; }
        if (cells.length !== 10) { fail(line, `otázka má ${cells.length} polí místo 10`); return; }
        const title = clean(cells[2], line, 'otázka', LIMITS.title);
        if (!/[?.]$/.test(title)) fail(line, 'otázka nekončí otazníkem ani tečkou');
        const labels = cells.slice(3, 7).map(cell => clean(cell, line, 'možnost', LIMITS.choice));
        if (new Set(labels.map(fold)).size !== 4) fail(line, 'možnosti nejsou čtyři různé');
        const photo = cells[8].endsWith('+');
        const item = cells[8] === '-' ? null : find(photo ? cells[8].slice(0, -1).trim() : cells[8], line);
        const ids = labels.map(label => { const other = find(label, line, true); return other ? other.q : ''; });
        const why = clean(cells[7], line, 'vysvětlení', LIMITS.text);
        const hint = clean(cells[9], line, 'nápověda', LIMITS.hint);
        if (!/[.!?“]$/.test(why) || !/[.!?“]$/.test(hint)) fail(line, 'vysvětlení i nápověda končí tečkou');
        if (fold(labels[0]).length > 3 && ` ${fold(title)} ${fold(hint)} `.includes(` ${fold(labels[0])} `)) fail(line, `odpověď „${labels[0]}“ je v otázce nebo v nápovědě`);
        current.otazky.push({ i: hash(title), k: kind, l: Number(level), t: title, o: labels, ...(ids.some(Boolean) ? { c: ids } : {}), v: why, q: item ? item.q : '', ...(photo ? { f: 1 } : {}), n: hint });
    });
    for (const { key } of Vyber.OKRUHY[topic]) if (!okruhy[key]) missing.push(`${topic}/${key}`);
    const ids = Object.values(okruhy).flatMap(okruh => okruh.otazky.map(row => row.i));
    if (new Set(ids).size !== ids.length) errors.push(`${topic}: dvě otázky mají stejný otisk (stejné znění?)`);
    return okruhy;
};

const main = () => {
    const check = process.argv.includes('--kontrola');
    fs.mkdirSync(TARGET, { recursive: true });
    const rows = [];
    for (const topic of Object.keys(Vyber.OKRUHY)) {
        if (!fs.existsSync(path.join(SOURCE, `${topic}.txt`))) { errors.push(`chybí scripts/vikend/${topic}.txt`); continue; }
        const okruhy = build(topic);
        const target = path.join(TARGET, `${topic}.json`);
        const json = `${JSON.stringify({ okruhy }).replace(/(\{"i":)/g, '\n$1')}\n`;
        if (check) { if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== json) errors.push(`data/vikend/${topic}.json neodpovídá zdroji, spusť skript bez --kontrola`); }
        else if (!errors.length) fs.writeFileSync(target, json);
        rows.push(`${topic} ${Object.values(okruhy).reduce((sum, okruh) => sum + okruh.otazky.length, 0)}`);
    }
    if (missing.length) (check ? errors : { push: text => console.warn(text) }).push(`chybí okruhy (${missing.length}): ${missing.join(', ')}`);
    if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
    console.log(`ručně psané otázky: ${rows.join(', ')}`);
};
main();
