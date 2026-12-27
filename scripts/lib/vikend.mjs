// Víkendový kvíz od 1. 1. 2027 sestavený v Node stejně jako ve hře (weekend-quiz-ui.js buildKnown): pro test tests/vikend-vyber.test.js
// a pro kontrolní výpis otázek při úpravách. Výpis budoucích víkendů do repozitáře nepatří.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import * as J from './jednoznacnost.mjs';
import { core } from './audit.mjs';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(path.join(ROOT, 'x.js'));
export const Weekend = require('./weekend.js');
export const Vyber = require('./vikend-vyber.js');
export const Otazka = require('./vikend-otazka.js');
export const WeekendQuiz = require('./weekend-quiz.js');
const MapQuestion = require('./question-map.js');
const { DailyQuiz } = J;
const js = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', file), 'utf8'));
// Skupiny témat jako v aplikaci (app.js quizGroups)
export const GROUPS = [['zemepis', 'vlajky', 'historie', 'mytologie'], ['biologie', 'geologie', 'chemie', 'fyzika', 'technika'], ['umeni', 'architektura', 'hudba', 'literatura', 'film', 'sport', 'jidlo']];
export const addDays = DailyQuiz.addDays;
export const fridays = (from, to) => { const out = []; for (let day = from; day <= to; day = addDays(day, 7)) out.push(day); return out; };
const banks = new Map();
export const bankOf = (topic) => { if (!banks.has(topic)) banks.set(topic, js(`vikend/${topic}.json`)); return banks.get(topic); };
let map = null;
const mapData = () => { if (!map) { const fixes = js('mapa-opravy.json'); map = { ...js('mapa.json'), shapes: js('mapa-tvary.json').shapes, skip: fixes.skip || {}, points: fixes.points || {} }; } return map; };
export const bannedOn = (friday, topic) => DailyQuiz.around(friday, topic, GROUPS, { items: J.contextOf(topic).items }, Vyber.APART, Vyber.APART);
export const planOn = (friday) => { const topic = Weekend.topicOf(friday); return Vyber.planFor(friday, topic, bankOf(topic), bannedOn(friday, topic)); };
// Otázky víkendu: { entry, kind (skutečný druh: 'nazev', když se zvláštní druh nehodí), title, answer, wrong, hints, note, ambiguous }
export const roundsOn = (friday, intros = J.loadIntros()) => {
    const topic = Weekend.topicOf(friday);
    const ctx = J.contextOf(topic);
    const { okruh, plan } = planOn(friday);
    return { friday, topic, okruh, rounds: plan.map((entry, index) => {
        const seed = WeekendQuiz.questionSeed(friday, index);
        const rng = core.createSeededRandom(seed);
        if (entry.own) {
            const data = entry.kind === 'rada' ? Otazka.radaRound(entry, ctx, okruh, rng) : Otazka.ownRound(entry, ctx, okruh, rng);
            return { entry, data, kind: entry.kind, title: data.question.title, answer: data.question.answerLabel, wrong: (data.question.choices || []).filter(choice => !choice.correct).map(choice => choice.label), hints: data.hints.map(hint => hint.facts[0].value), note: entry.own.v || data.numeric.detail };
        }
        const item = ctx.byId.get(entry.q);
        const easy = Otazka.knownCtx(ctx, item);
        if (entry.kind === 'mapa') {
            const question = MapQuestion.buildQuestion(item, ctx, mapData());
            if (question) return { entry, item, kind: 'mapa', title: question.title, answer: question.answerLabel, wrong: [], hints: [], note: item.d };
        }
        const special = entry.kind === 'mapa' || entry.kind === 'nazev' ? null : Otazka.specialQuestion(entry.kind, item, easy, seed, friday);
        const question = special || J.nameQuestionOf(item, easy, rng);
        const round = J.assemble({ item, ctx: easy, question, special: Boolean(special), fetched: J.fetchedTextOf(topic, item, intros), stableChoices: true, rng, day: friday });
        return { entry, item, kind: special ? entry.kind : round.question.type === 'name' ? 'nazev' : round.question.type, title: round.question.title, showName: round.question.showName, answer: round.question.answerLabel, wrong: round.question.choices.filter(choice => !choice.correct).map(choice => choice.label),
            hints: round.plan.hints.map(hint => hint.text || (hint.facts || []).map(fact => `${fact.label}: ${fact.value}`).join(', ') || hint.kind), text: round.texts.questionText, image: Boolean(round.shown), ambiguous: Boolean(round.ambiguous) };
    }) };
};
