// Učení v Hnízdě (docs/sovicka/22-oblibene-veci-vyzdoba-fotak.md a 26-moudrost.md), část ovladače nest-ui.js: otázka z kvízu pro
// mládě doma i dospělého v Sovím lese. Z připravené otázky (app.js prepareModeQuestion, stejná příprava jako Jednohubka) vezme
// jednu větu popisu se zakrytou odpovědí a k ní pravdivou větu k zapamatování z nezakrytého textu. Otázku z kvízu zkusí víckrát
// v časovém limitu, teprve pak sáhne po záložní otázce z nest.js (LEARN_BANK, ručně psané nové otázky se nepřidávají: záložní se
// jen střídají, nejdřív všechny a nikdy dvakrát po sobě). Položky, které se při učení už objevily, si pamatuje trvale (MEMORY_KEY
// v úložišti aplikace, posledních MEMORY_IDS), takže se neopakují ani po restartu. Tvor doma i sovy v lese berou z jedné paměti.
// Bez DOMu, testy tests/nest-uceni.test.js.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestUceniUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Nest = typeof module === 'object' && module.exports ? require('./nest.js') : root.MudrlantNest;
    const MARK = '[***]';
    // Věta v okně nejvýš SHOWN_MAX znaků (vejde se na 360×640); vybírá se z prvních SENTENCES vět popisu
    const SHOWN_MAX = 200;
    const SENTENCES = 2;
    // Otázka z kvízu: nejvýš TRIES pokusů, všechny dohromady nejvýš QUESTION_WAIT ms
    const TRIES = 3;
    const QUESTION_WAIT = 8000;
    const MEMORY_KEY = 'mudrlant.nestLearn';
    const MEMORY_IDS = 200;
    const MIN_WORDS = 4;
    // Zkratky, za kterými věta nekončí (sv. Vít, hl. m. Praha, r. 1920, iniciály); zkratky z Wikipedie (např., tzv.) přepíše už quiz-core.js
    const ABBR = /(?:^|[\s(„])(?:sv|st|č|ul|odd|mt|dr|ing|gen|resp|příp|cca|hl|m|n|r|p|\p{Lu})\.$/u;
    const sentences = (text) => {
        const out = [];
        for (const part of String(text || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=[\p{Lu}\d„[])/u)) {
            if (out.length && ABBR.test(out[out.length - 1])) out[out.length - 1] += ` ${part}`;
            else if (part) out.push(part);
        }
        return out;
    };
    // Věta vytržená z kontextu („Jeho…“, „Tam…“) bez předchozí věty nedává smysl (stejně jako quiz-core.js OUT_OF_CONTEXT)
    const OUT_OF_CONTEXT = /^(?:ten|ta|to|ti|ty|tento|tato|toto|tito|tyto|tomuto|tohoto|této|těchto|tuto|tím|jeho|její|jejich|on|ona|ono|oni|ony|část|ostatní|také|rovněž|dále|však|proto|tam|zde|odtud|později|nicméně|přesto)(?![\p{L}])/iu;
    // Konec celé věty uvnitř souvětí: čárka před vedlejší větou (který, kde, protože…), středník, nebo pomlčka mezi slovy (ne mezi
    // čísly, 1990 – 2000). Vedlejší věta se odřízne celá, hlavní věta zůstane pravdivá.
    const CLAUSE = /,\s+(?=(?:který|která|které|kterého|kterému|kterým|kterou|kteří|kterých|kterými|jenž|jež|jehož|jejíž|jejichž|jemuž|jímž|níž|nichž|což|kde|kdy|když|kam|odkud|protože|neboť|ale|avšak|přičemž|zatímco|ačkoli|ačkoliv|přestože|jelikož|takže|načež)(?![\p{L}]))|;\s+|(?<!\d)\s+[–—]\s+(?!\d)/giu;
    // Před vztažnou větou, která teprve říká, o jakou věc jde („první člověk, který…“, „jediný stát, kde…“), se neodřezává
    const RESTRICTIVE = /(?:^|\s)(?:nej\p{L}+|prvn\p{L}*|druh[ýáéí]\p{L}*|třetí\p{L}*|jedin\p{L}+|posledn\p{L}+|ten|ta|to|ty|ti|tak\p{L}*|\d+\.)(?:\s+\p{L}+){0,3}$/iu;
    const RELATIVE = /^,\s+(?:kter|jenž|jež|jehož|jejíž|jejichž|jemuž|jímž|níž|nichž|kde|kdy|kam|odkud)/iu;
    const words = (text) => String(text || '').split(/\s+/).filter(word => /[\p{L}\d]/u.test(word.replaceAll(MARK, '')));
    // Celá věta a její zkrácení na celou hlavní větu (od nejdelšího), každé nejvýš SHOWN_MAX znaků a se zakrytou odpovědí
    const variants = (sentence) => {
        const out = [{ text: sentence, cut: false }];
        for (const match of sentence.matchAll(CLAUSE)) {
            const head = sentence.slice(0, match.index).replace(/[\s,;:–—-]+$/u, '');
            if (RELATIVE.test(match[0] + sentence.slice(match.index + match[0].length)) && RESTRICTIVE.test(head)) continue;
            out.push({ text: `${head}.`, cut: true });
        }
        return out.filter(v => v.text.length <= SHOWN_MAX && v.text.includes(MARK) && words(v.text).length >= MIN_WORDS)
            .sort((a, b) => b.text.length - a.text.length);
    };
    const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Nezakrytá podoba věty: zakrytá místa (tvary názvu, přívlastky, iniciály) jsou v textu odpovědi (answerText, popis, zajímavosti)
    // na začátku některé věty; zakryté místo nesmí přesáhnout do další věty. Vrátí větu a co zakrytá místa skrývala, nebo null
    const unmask = (masked, source, cut) => {
        const core = masked.replace(/[.!?]+$/u, '');
        const parts = core.split(MARK).map(part => escapeRe(part).replace(/\s+/g, '\\s+'));
        const tail = cut ? '' : '[.!?]*';
        const re = new RegExp(`${parts.join('(.{1,80}?)')}${tail}`, 'uy');
        const starts = [0, ...[...source.matchAll(/[.!?]\s+/gu)].map(m => m.index + m[0].length)];
        for (const at of starts) {
            re.lastIndex = at;
            const found = re.exec(source);
            if (!found || found.slice(1).some(part => /[.!?]\s+[\p{Lu}\d„]/u.test(part))) continue;
            const text = found[0].trim();
            return { text: /[.!?]$/u.test(text) ? text : `${text}.`, hidden: found.slice(1) };
        }
        return null;
    };
    // Slova a jejich příbuznost (stejný kmen: Paříž a Paříži, Čapek a Čapkův, Německo a Německem)
    const fold = (text) => String(text || '').toLocaleLowerCase('cs').normalize('NFD').replace(/[̀-ͯ]/g, '');
    const wordsOf = (text) => fold(text).split(/[^\p{L}\p{N}]+/u).filter(word => word.length >= 3);
    const related = (a, b) => {
        const k = Math.max(3, Math.min(a.length, b.length) - 3);
        return a.length >= k && b.length >= k && a.slice(0, k) === b.slice(0, k);
    };
    const relates = (text, list) => wordsOf(text).some(word => list.some(other => related(word, other)));
    // Bezpečnost: zakrytá místa smí skrývat jen odpověď (a slova k ní), nikdy jinou možnost, jinak by věta k zapamatování lhala
    // („Paříž je větší než Paříž“) nebo by otázka ukazovala na jinou odpověď. Aspoň jedno zakryté místo musí být odpověď.
    const safeHidden = (hidden, data) => {
        const choices = data.question.choices;
        const right = [data.name, data.title, (choices.find(ch => ch && ch.correct) || {}).label].filter(Boolean).flatMap(wordsOf);
        const others = choices.filter(ch => ch && !ch.correct).flatMap(ch => wordsOf(ch.label)).filter(word => !right.some(own => related(word, own)));
        if (hidden.some(text => relates(text, others))) return false;
        return hidden.some(text => relates(text, right));
    };
    // Otázka pro učení z připravené otázky z kvízu: { q } nebo { why } (proč se nehodí; měření a testy)
    const pick = (data) => {
        const choices = data && data.question && data.question.choices;
        if (!Array.isArray(choices) || choices.length < 2 || choices.filter(ch => ch && ch.correct).length !== 1) return { why: 'tvar' };
        // Otázka, u které ani kvíz neví, že odpověď mezi možnostmi jde určit (app.js ambiguous, choiceConflict), se nebere
        if (data.ambiguous || data.choiceConflict) return { why: 'nejednoznačná' };
        if (!data.questionText) return { why: 'bez textu' };
        const source = [data.answerText, data.description, ...(Array.isArray(data.funFacts) ? data.funFacts : [])].filter(Boolean).join(' ').replace(/\s+/g, ' ');
        const list = sentences(data.questionText).slice(0, SENTENCES);
        const index = list.findIndex(sentence => sentence.includes(MARK));
        if (index < 0) return { why: 'bez zakrytí' };
        const sentence = list[index];
        if (OUT_OF_CONTEXT.test(sentence)) return { why: 'vytržená věta' };
        const options = variants(sentence);
        if (!options.length) return { why: 'dlouhá věta' };
        let why = 'nesedí s textem';
        for (const option of options) {
            const open = source ? unmask(option.text, source, option.cut) : null;
            let fact = '';
            if (open) {
                if (!safeHidden(open.hidden, data)) { why = 'zakrytá jiná možnost'; continue; }
                fact = open.text;
            } else if (index === 0 && !option.cut && option.text.startsWith(MARK) && option.text.split(MARK).length === 2) {
                // Bez textu odpovědi: jen úvodní věta se zakrytým podmětem (název v 1. pádě), jako dřív
                fact = `${data.name || ''}${option.text.slice(MARK.length)}`;
            } else continue;
            const clean = Nest.cleanFact(fact);
            if (!clean) { why = 'dlouhý fakt'; continue; }
            return {
                q: {
                    title: data.question.title || 'Co je to?', text: option.text.replaceAll(MARK, '___'), fact: clean, topic: data.topic || '',
                    id: data.topic && data.id ? `${data.topic}:${data.id}` : '', choices: choices.map(ch => ({ label: String(ch.label), correct: Boolean(ch.correct) }))
                }
            };
        }
        return { why };
    };
    const learnFromQuiz = (data) => pick(data).q || null;
    // Otázka z kvízu: až tries pokusů v časovém limitu wait (pokus po limitu se už nečeká), seen = paměť položek (Set, app.js ji
    // doplňuje). { q, log } – q null = vzít záložní; log = proč který pokus nevyšel a odkud byl text (měření, testy)
    const fromQuiz = async (question, seen, { wait = QUESTION_WAIT, tries = TRIES, now = () => Date.now() } = {}) => {
        const end = now() + wait;
        const log = [];
        for (let attempt = 0; attempt < tries; attempt++) {
            const left = end - now();
            if (left <= 0) break;
            let timer = null;
            try {
                const data = await Promise.race([question(seen), new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error('čas')), left); })]);
                const result = pick(data);
                log.push({ why: result.why || '', origin: (data && data.textOrigin) || '' });
                if (result.q) return { q: result.q, log };
            } catch (error) {
                const late = error && error.message === 'čas';
                log.push({ why: late ? 'časový limit' : 'chyba' });
                if (late) break;
            } finally { clearTimeout(timer); }
        }
        return { q: null, log };
    };
    // Paměť učení v úložišti aplikace: { ids: posledních MEMORY_IDS položek z kvízu („téma:položka“), bank: záložní otázky
    // v tomto kole (indexy LEARN_BANK, poslední je naposledy položená) }
    const ID_RE = /^[\p{L}\p{N}_.:|-]{1,120}$/u;
    const cleanMemory = (raw) => {
        const size = Nest.LEARN_BANK.length;
        const ids = raw && Array.isArray(raw.ids) ? raw.ids.filter(id => typeof id === 'string' && ID_RE.test(id)) : [];
        const bank = raw && Array.isArray(raw.bank) ? raw.bank.filter(n => Number.isInteger(n) && n >= 0 && n < size) : [];
        return { ids: [...new Set(ids)].slice(-MEMORY_IDS), bank: [...new Set(bank)].slice(-size) };
    };
    const readMemory = (readJson) => { try { return cleanMemory(readJson(MEMORY_KEY)); } catch (error) { return cleanMemory(null); } };
    // Paměť po otázce z kvízu: položky ze seen (Set, v pořadí, jak přibývaly)
    const remember = (memory, seen) => cleanMemory({ ...memory, ids: [...(seen || [])] });
    // Záložní otázka: nejdřív se vystřídají všechny (v pořadí ze semínka a dne), pak nové kolo, nikdy dvakrát po sobě.
    // Vrátí { q (jako Nest.learnQuestion), memory (s touto otázkou) }
    const fallback = (memory, seed, day, tries = 0) => {
        const size = Nest.LEARN_BANK.length;
        const mem = cleanMemory(memory);
        const used = mem.bank.length >= size ? mem.bank.slice(-1) : mem.bank;
        let q = null;
        let index = -1;
        for (let k = 0; k < size && index < 0; k++) {
            const next = Nest.learnQuestion(seed, day, tries + k);
            const at = Nest.LEARN_BANK.findIndex(item => item.q === next.title);
            if (!used.includes(at)) { q = next; index = at; }
        }
        const bank = mem.bank.length >= size ? [index] : [...mem.bank, index];
        return { q, memory: { ...mem, bank } };
    };
    return { MARK, SHOWN_MAX, SENTENCES, TRIES, QUESTION_WAIT, MEMORY_KEY, MEMORY_IDS, sentences, variants, unmask, pick, learnFromQuiz, fromQuiz, cleanMemory, readMemory, remember, fallback };
});
