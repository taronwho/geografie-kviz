#!/usr/bin/env node
// Audit slov se stejným kořenem jako odpověď: node scripts/audit-koren.mjs [-- --topic=chemie,zemepis --examples=20 --wiki=uvody.json
//   --json=reports/koren.json]
//
// Sestaví otázku na název stejně jako hra (quiz-core.js composeRound, možnosti ze semínka položky) a porovná text, který hráč vidí
// před odpovědí (popis a další věty), před SHORT_FORM_FROM (legacyShort: zkrácený tvar slova odpovědi se nezakrývá) a po něm.
// Texty (všechny datové sady témat s popisy):
//   1. úvody článků z tests/wiki-intros.json (a --wiki=další soubor stejného tvaru) a úvod z hlášení (Tetrachlormethan),
//   2. krátké popisy z Wikidat (pole d) všech položek, jako při výpadku Wikipedie.
// Slovo se stejným kořenem jako odpověď (nezávislá kontrola, širší než pravidlo zakrývání): stejná kontrola jako u faktů nápověd
// (sharesWordRoot: začátek aspoň 4 písmena a aspoň 65 % kratšího slova) se slovem odpovědi bez obecných slov (specificWords).
// Slova, která hráč vidí v zadání (otázka, druh položky), se nepočítají. Zvlášť se počítá zkrácený tvar slova odpovědi
// (isShortForm: začátek slova odpovědi aspoň SHORT_FORM_MIN písmen a nejvýš pádová koncovka navíc), na který úprava míří: po ní nemá
// zůstat žádný.
// Texty bez slova se stejným kořenem (ani v nezakrytém textu) se nesestavují, výsledek by byl před i po stejný.
// Bez sítě.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { core, visualInfo, categoryOf } from './lib/audit.mjs';
import { TOPIC_IDS, loadIntros, contextOf, nameQuestionOf } from './lib/jednoznacnost.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).map(arg => { const m = /^--([^=]+)(?:=(.*))?$/.exec(arg); return m ? [m[1], m[2] ?? 'true'] : [arg, 'true']; }));
const topics = args.topic ? args.topic.split(',').filter(id => TOPIC_IDS.includes(id)) : TOPIC_IDS;
const EXAMPLES = Number(args.examples ?? 20);
const intros = loadIntros(args.wiki ? [path.resolve(args.wiki)] : []);
// Hlášení hráče: Kvíz dne, Chemie, otázka 8/16, možnosti Xylen, Galaktóza, Hexen, Tetrachlormethan; „tetrachlór“ zůstal vidět
const REPORTED = { 'chemie:Q225045': 'Tetrachlormethan neboli chlorid uhličitý, v technické hantýrce někdy označovaný tetrachlór, je bezbarvá kapalina sladkého éterického zápachu.' };
const REPORTED_CHOICES = { 'chemie:Q225045': ['Xylen', 'Galaktóza', 'Hexen', 'Tetrachlormethan'] };
for (const [key, extract] of Object.entries(REPORTED)) if (!intros.has(key)) intros.set(key, extract);

const LETTERS = /[\p{L}\p{M}]+/gu;
const fold = (word) => core.foldKeys(word)[0];
// Zkrácený tvar slova odpovědi podle quiz-core.js isShortForm (mimo withLegacyShortForms, tedy pravidlo od SHORT_FORM_FROM)
const shortFormOf = (word, answerKeys) => answerKeys.some(t => core.isShortForm(fold(word), t));

const build = (legacyShort, item, ctx, fetched) => {
    const rng = core.createSeededRandom(`koren:${ctx.topic.id}:${item.q}`);
    const reported = REPORTED_CHOICES[`${ctx.topic.id}:${item.q}`];
    const base = nameQuestionOf(item, ctx, rng);
    const question = reported ? { ...base, choices: reported.map(label => { const other = ctx.items.find(entry => entry.n === label); return { id: other ? other.q : label, label, correct: label === item.n }; }) } : base;
    const shown = ctx.topic.questionImage ? ctx.topic.questionImage(item, ctx, question.type) : null;
    const composed = core.composeRound({ item, ctx, question, special: false, fetched, shown, rng, photoUrl: null, describeVisual: visualInfo,
        photoMasks: ctx.photoMasks || {}, textPhotos: ctx.textPhotos || new Set(), swaps: false, plain: true, legacyShort });
    return { question: composed.question, visible: [composed.texts.questionText, composed.texts.moreText].filter(Boolean).join(' ') };
};

// Slova se stejným kořenem jako odpověď, která hráč v textu vidí: [{ word, short }]
const rootWords = (text, scope) => (String(text || '').match(LETTERS) || [])
    .filter(word => word.length >= 4 && !scope.keep.has(fold(word)) && core.sharesWordRoot(word, scope.rootNames))
    .map(word => ({ word, short: shortFormOf(word, scope.answerKeys) }));
const scopeOf = (item, ctx, question) => {
    const extra = core.genericWordsOf(ctx);
    const names = core.answerNamesFor(question, item, ctx);
    const rootNames = core.specificWords(names, extra);
    const answerKeys = [...new Set(names.flatMap(name => String(name).match(LETTERS) || []).filter(word => /^\p{Lu}/u.test(word) && !core.isGenericWord(word, extra)).map(fold))];
    const keep = new Set([question.title, item.ty].filter(Boolean).flatMap(text => String(text).match(LETTERS) || []).map(fold));
    return { rootNames, answerKeys, keep };
};
// Slova, která v textu po úpravě nejsou (nově zakrytá), a slova, která přibyla (text se změnil jinak než zakrytím)
const bag = (text) => { const counts = new Map(); for (const word of String(text || '').match(LETTERS) || []) counts.set(word, (counts.get(word) || 0) + 1); return counts; };
const minus = (a, b) => [...a].flatMap(([word, count]) => Array(Math.max(0, count - (b.get(word) || 0))).fill(word));
const around = (text, word) => {
    const index = text.search(new RegExp(`(?<![\\p{L}\\p{M}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}])`, 'u'));
    if (index < 0) return text.slice(0, 120);
    // Okolí slova (60 znaků na každou stranu, po celá slova)
    const left = text.slice(Math.max(0, index - 60), index).replace(/^\S*\s/, '');
    const right = text.slice(index + word.length, index + word.length + 60).replace(/\s\S*$/, '');
    return `${left}${word}${right}`.trim();
};

const fresh = () => ({ questions: 0, withRoot: 0, rootWords: 0, withShort: 0, shortWords: 0 });
const sets = { article: { before: fresh(), after: fresh(), composed: 0 }, short: { before: fresh(), after: fresh(), composed: 0 } };
const newlyMasked = [];
const otherChanges = [];
const remaining = new Map();
const remainingExamples = [];
const reportedOut = [];
const count = (stats, words) => {
    stats.questions += 1;
    if (words.length) { stats.withRoot += 1; stats.rootWords += words.length; }
    const short = words.filter(entry => entry.short);
    if (short.length) { stats.withShort += 1; stats.shortWords += short.length; }
};
const compare = (set, topicId, item, ctx, fetched, raw) => {
    // Odpověď a zadání otázky na název nezávisí na možnostech: kontrola bez nich (možnosti se losují jen u sestavovaných otázek)
    const category = categoryOf(ctx.topic, item.c);
    const scope = scopeOf(item, ctx, { type: 'name', showName: false, choices: [], answerLabel: item.n,
        title: (ctx.topic.questionTitle && ctx.topic.questionTitle(item)) || category.question || ctx.topic.words.question });
    // Bez slova se stejným kořenem v nezakrytém textu se nic nezmění: počítá se jako otázka bez nálezu
    if (!scope.rootNames || !rootWords(raw, scope).length) { count(sets[set].before, []); count(sets[set].after, []); return; }
    sets[set].composed += 1;
    const before = build(true, item, ctx, fetched);
    const after = build(false, item, ctx, fetched);
    const wordsBefore = rootWords(before.visible, scope);
    const wordsAfter = rootWords(after.visible, scope);
    count(sets[set].before, wordsBefore);
    count(sets[set].after, wordsAfter);
    const entry = { topic: topicId, name: item.n, set, choices: after.question.choices.map(choice => choice.label) };
    const gone = minus(bag(before.visible), bag(after.visible));
    const added = minus(bag(after.visible), bag(before.visible));
    if (added.length) otherChanges.push({ ...entry, gone, added, before: before.visible.slice(0, 240), after: after.visible.slice(0, 240) });
    else for (const word of gone) newlyMasked.push({ ...entry, word, context: around(before.visible, word) });
    for (const { word } of wordsAfter) {
        const key = word.toLocaleLowerCase('cs');
        remaining.set(key, (remaining.get(key) || 0) + 1);
        if (remainingExamples.length < EXAMPLES && !remainingExamples.some(other => other.word.toLocaleLowerCase('cs') === key)) remainingExamples.push({ ...entry, word, context: around(after.visible, word) });
    }
    if (REPORTED[`${topicId}:${item.q}`]) reportedOut.push({ ...entry, before: before.visible, after: after.visible });
};

for (const topicId of topics) {
    const ctx = contextOf(topicId);
    for (const item of ctx.items) {
        const extract = intros.get(`${topicId}:${item.q}`);
        if (extract && extract.length > 40) compare('article', topicId, item, ctx, { ...core.processWikiText(extract), fallback: false }, extract);
        if (item.d && !item.nq) {
            const short = `${item.d.charAt(0).toUpperCase()}${item.d.slice(1)}.`;
            compare('short', topicId, item, ctx, { description: short, funFacts: [], more: '', fallback: true }, short);
        }
    }
}

// --- Slovník: zkouška falešných zásahů na všech slovech, která v textech otázek mohou stát ---
// Slova z úvodů článků, krátkých popisů a názvů položek všech témat (aspoň 8 písmen, kandidáti podle prvních osmi) se porovnají se
// slovy odpovědí všech položek (otázka na název): co by kontrola prozrazujících slov (findLeaks, stejná jako zakrytí maskLeaks) našla
// až s pravidlem zkráceného tvaru, kdyby to slovo stálo v textu otázky na tu položku. Nezávisí na tom, které úvody máme uložené.
// --min=8 (a --share=0.5): stejná zkouška s volnější mezí, jen pro porovnání (ukáže, co by mez SHORT_FORM_MIN zakryla navíc)
const vocabulary = new Map();
const addWords = (text) => {
    for (const word of String(text || '').match(LETTERS) || []) {
        if (word.length < 8) continue;
        const key = fold(word).slice(0, 8);
        if (!vocabulary.has(key)) vocabulary.set(key, new Set());
        vocabulary.get(key).add(word);
    }
};
for (const extract of intros.values()) addWords(extract);
for (const topicId of TOPIC_IDS) for (const item of contextOf(topicId).items) addWords(`${item.d || ''} ${item.n || ''} ${item.t || ''}`);
const vocabularyHits = [];
const looseHits = [];
const LOOSE_MIN = args.min ? Number(args.min) : 0;
const LOOSE_SHARE = Number(args.share ?? 0.5);
const looseForm = (a, t) => { let common = 0; while (common < a.length && a[common] === t[common]) common++; return a.length < t.length && common >= LOOSE_MIN && common >= t.length * LOOSE_SHARE && a.length - common <= 3; };
for (const topicId of topics) {
    const ctx = contextOf(topicId);
    const extra = core.genericWordsOf(ctx);
    const isGeneric = (word) => core.isGenericWord(word, extra) || core.isFieldWord(word);
    for (const item of ctx.items.filter(entry => !entry.nq)) {
        const names = core.answerNamesFor({ type: 'name', showName: false, choices: [] }, item, ctx);
        const keys = [...new Set(names.flatMap(name => String(name).match(LETTERS) || []).filter(word => /^\p{Lu}/u.test(word) && !isGeneric(word)).map(fold))];
        for (const t of keys.filter(key => key.length >= 9)) {
            for (const word of vocabulary.get(t.slice(0, 8)) || []) {
                const rule = shortFormOf(word, [t]);
                const loose = LOOSE_MIN > 0 && looseForm(fold(word), t);
                if (!rule && !loose) continue;
                const before = core.withLegacyShortForms(true, () => core.findLeaks(word, names, { isGeneric }).length > 0);
                if (before) continue;
                if (rule && core.findLeaks(word, names, { isGeneric }).length > 0) vocabularyHits.push({ topic: topicId, name: item.n, word });
                else if (loose) looseHits.push({ topic: topicId, name: item.n, word });
            }
        }
    }
}

const row = (stats, label, key) => `| ${label} | ${stats.before[key]} | ${stats.after[key]} |`;
const table = (title, stats) => [
    `### ${title}: ${stats.after.questions} otázek (sestaveno ${stats.composed} se slovem se stejným kořenem v nezakrytém textu)`, '', '| | před | po |', '|---|---|---|',
    row(stats, 'otázky s nezakrytým slovem se stejným kořenem', 'withRoot'), row(stats, 'takových slov', 'rootWords'),
    row(stats, 'otázky se zkráceným tvarem slova odpovědi', 'withShort'), row(stats, 'zkrácených tvarů', 'shortWords'), ''];
const distinct = [...new Set(newlyMasked.map(entry => entry.word.toLocaleLowerCase('cs')))];
console.log([`Témata: ${topics.join(', ')}`, '',
    ...table('Úvody článků (tests/wiki-intros.json + hlášení)', sets.article), ...table('Krátké popisy z Wikidat (pole d)', sets.short),
    `Nově zakrytá slova: ${newlyMasked.length} (různých ${distinct.length}), text změněný jinak než zakrytím: ${otherChanges.length}`].join('\n'));
console.log('\n## Případ z hlášení');
for (const pair of reportedOut) console.log(`- ${pair.topic} · ${pair.name} [${pair.choices.join(' | ')}]\n  před: ${pair.before}\n  po:   ${pair.after}`);
console.log('\n## Nově zakrytá slova (před → po)');
for (const entry of newlyMasked.slice(0, Math.max(EXAMPLES, 40))) console.log(`- ${entry.topic} · ${entry.name} (${entry.set === 'article' ? 'úvod' : 'krátký popis'}): „${entry.word}“ – ${entry.context}`);
if (otherChanges.length) {
    console.log('\n## Text změněný jinak než zakrytím');
    for (const entry of otherChanges.slice(0, EXAMPLES)) console.log(`- ${entry.topic} · ${entry.name}: pryč ${entry.gone.join(', ')}; navíc ${entry.added.join(', ')}\n  před: ${entry.before}\n  po:   ${entry.after}`);
}
const vocabularyWords = [...new Set(vocabularyHits.map(hit => hit.word))];
console.log(`\n## Slovník: slova, která by se nově zakryla u otázky na položku (${vocabularyHits.length} dvojic, ${vocabularyWords.length} různých slov, ${[...vocabulary.values()].reduce((sum, set) => sum + set.size, 0)} slov slovníku)`);
for (const hit of vocabularyHits) console.log(`- ${hit.topic} · ${hit.name}: ${hit.word}`);
if (LOOSE_MIN) {
    console.log(`\n## Volnější mez (společný začátek aspoň ${LOOSE_MIN} písmen a ${Math.round(LOOSE_SHARE * 100)} % slova odpovědi): navíc ${looseHits.length} dvojic`);
    for (const hit of looseHits.slice(0, EXAMPLES * 3)) console.log(`- ${hit.topic} · ${hit.name}: ${hit.word}`);
}
console.log('\n## Zůstává vidět (po): nejčastější slova se stejným kořenem');
console.log([...remaining].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([word, times]) => `${word} ${times}×`).join(', '));
for (const entry of remainingExamples) console.log(`- ${entry.topic} · ${entry.name}: „${entry.word}“ – ${entry.context}`);
if (args.json) fs.writeFileSync(path.resolve(ROOT, args.json), JSON.stringify({ sets, newlyMasked, otherChanges, vocabularyHits, remaining: Object.fromEntries(remaining) }, null, 1));
