// Hotové řetězy Řetězovky (od dne FROM, docs/sovicka/141-retezovka-zname-veci.md): řetěz dne se už v telefonu neskládá z dat témat, je předem
// sestavený z ruční sítě známých věcí (scripts/retezovka-sit/, scripts/build-retezovka-hotove.mjs) a uložený po měsících v data/retezovka/.
// Telefon si stáhne jen měsíc, který potřebuje, a řetěz z něj přečte. Dny před FROM se dál skládají jako dřív (chain.js).
// Texty v souborech jsou zapsané záměnou písmen (jiná pro každý soubor), ať se při pohledu do souboru neprozradí odpovědi dalších dnů. Není
// to šifra: kdo chce podvádět, dostane se k odpovědím stejně jako u ostatních denních her, které je počítají přímo v telefonu.
// Zápis řetězu (řádky oddělené \n, pole |):
//   začátek:  jméno|druh|téma|Q
//   článek:   vazba|okruh|správná odpověď (jméno|druh|téma|Q)|otázka|tři nesprávné možnosti (|)|místo správné 0–3|vysvětlení|ukázat fotku (f), jen úvod (t), nic ('')
//   Záchrana: s = stejná odpověď: s|vazba|z čeho se ptá (jméno|druh|téma|Q)|otázka|ponechané možnosti (čísla)|tři nové možnosti|vysvětlení|f/t/''
//             j = jiná otázka:    j|vazba|z čeho (4)|správná (4)|otázka|tři nesprávné|místo správné|vysvětlení|f/t/''
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory();
    if (isNode) module.exports = api;
    else root.MudrlantChainHotove = api;
})(typeof self !== 'undefined' ? self : this, function () {
    const FROM = '2026-12-30';
    const LAST = '2031-12-31';
    const FOLDER = 'data/retezovka/';
    const PRACTICE = 'cvicna';
    const LINKS = 7;
    const covers = (day) => day >= FROM && day <= LAST;
    const partOf = (day) => day.slice(0, 7);
    const fileOf = (part) => `${FOLDER}${part}.json`;
    // Soubor dalšího měsíce, když se blíží jeho konec (uloží se předem, ať jde hrát i první den měsíce bez internetu)
    const nextPart = (day) => {
        const [year, month, date] = day.split('-').map(Number);
        if (date < 22) return '';
        const next = month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, '0')}`;
        return next <= partOf(LAST) ? next : '';
    };

    // --- Záměna písmen ---
    const LETTERS = 'aábcčdďeéěfghiíjklmnňoópqrřsštťuúůvwxyýzž';
    const hash = (text) => { let h = 2166136261; for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h >>> 0; };
    const tables = new Map();
    const table = (part) => {
        if (!tables.has(part)) {
            const from = [...LETTERS];
            const to = [...LETTERS];
            let state = hash(`mudrlant:${part}`) || 1;
            const next = () => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return (state >>> 0) / 4294967296; };
            for (let i = to.length - 1; i > 0; i -= 1) { const j = Math.floor(next() * (i + 1)); [to[i], to[j]] = [to[j], to[i]]; }
            const write = new Map();
            const read = new Map();
            from.forEach((letter, i) => {
                write.set(letter, to[i]); write.set(letter.toUpperCase(), to[i].toUpperCase());
                read.set(to[i], letter); read.set(to[i].toUpperCase(), letter.toUpperCase());
            });
            tables.set(part, { write, read });
        }
        return tables.get(part);
    };
    const swap = (text, map) => { let out = ''; for (const letter of text) out += map.get(letter) || letter; return out; };
    const encode = (text, part) => swap(text, table(part).write);
    const decode = (text, part) => swap(text, table(part).read);

    // --- Zápis a čtení ---
    // id možnosti je její jméno bez háčků; v řetězu se žádná dvě jména neshodují
    const idOf = (name) => name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
    const option = (name) => ({ id: idOf(name), name });
    const node = ([name, kind, topic, q]) => ({ id: idOf(name), name, kind, topic, ...(q ? { q: `Q${q}` } : {}) });
    const cells = (brief) => [brief.name, brief.kind, brief.topic || '', brief.q ? brief.q.slice(1) : ''];
    // Fotka a úvod předchozí odpovědi: f = obojí, t = jen úvod, '' = nic (bez Q se nic nehledá)
    const subject = (from, mode) => { const { q, ...bare } = from; return mode ? from : bare; };
    const modeOf = (question) => (!question.from.q ? '' : question.photo === false ? 't' : 'f');
    const pack = (chain) => {
        const lines = [cells(chain.start)];
        for (const question of chain.questions) {
            const wrong = question.options.filter((x, i) => i !== question.answer).map(x => x.name);
            lines.push([question.rel, question.domain, ...cells(question.to), question.text, ...wrong, question.answer, question.explain, modeOf(question)]);
            const r = question.rescue;
            if (!r) lines.push(['']);
            else if (r.same) lines.push(['s', r.rel, ...cells(r.from), r.text, r.keep.map(id => question.options.findIndex(x => x.id === id)).join(''), ...[0, 1, 2].map(i => (r.extra[i] ? r.extra[i].name : '')), r.explain, modeOf(r)]);
            else lines.push(['j', r.rel, ...cells(r.from), ...cells(r.to), r.text, ...r.options.filter((x, i) => i !== r.answer).map(x => x.name), r.answer, r.explain, modeOf(r)]);
        }
        for (const line of lines) for (const cell of line) if (/[|\n]/.test(String(cell))) throw new Error(`Znak | nebo konec řádku v textu: ${cell}`);
        return lines.map(line => line.join('|')).join('\n');
    };
    const choices = (wrong, right, answer) => { const list = wrong.map(option); list.splice(answer, 0, option(right)); return list; };
    const unpack = (text, seed) => {
        const lines = text.split('\n').map(line => line.split('|'));
        if (lines.length !== 1 + 2 * LINKS) return null;
        const start = node(lines[0]);
        let last = start;
        const questions = [];
        for (let k = 1; k <= LINKS; k += 1) {
            const line = lines[2 * k - 1];
            if (line.length !== 13) return null;
            const to = node(line.slice(2, 6));
            const answer = Number(line[10]);
            const question = { k, rel: line[0], tpl: 0, domain: line[1], from: subject(last, line[12]), to, text: line[6], options: choices(line.slice(7, 10), to.name, answer), answer, explain: line[11], rescue: null };
            if (line[12] !== 'f') question.photo = false;
            const r = lines[2 * k];
            if (r[0] === 's') {
                question.rescue = { same: true, rel: r[1], from: subject(node(r.slice(2, 6)), r[12]), text: r[6], keep: [...r[7]].map(i => question.options[Number(i)].id), extra: r.slice(8, 11).filter(Boolean).map(option), explain: r[11] };
                if (r[12] !== 'f') question.rescue.photo = false;
            } else if (r[0] === 'j') {
                const right = node(r.slice(6, 10));
                question.rescue = { same: false, rel: r[1], from: subject(node(r.slice(2, 6)), r[16]), to: right, text: r[10], options: choices(r.slice(11, 14), right.name, Number(r[14])), answer: Number(r[14]), explain: r[15] };
                if (r[16] !== 'f') question.rescue.photo = false;
            }
            questions.push(question);
            last = to;
        }
        return { seed, v: 2, start, questions };
    };
    // Řetěz z načteného souboru měsíce; null = v souboru není
    const read = (file, day) => {
        const text = file && file.days && file.days[day];
        return typeof text === 'string' ? unpack(decode(text, partOf(day)), `retezovka:${day}`) : null;
    };
    // Cvičné řetězy: soubor s předem sestavenými, číslo řetězu 0 až count - 1
    const practiceCount = (file) => (file && Array.isArray(file.chains) ? file.chains.length : 0);
    const readPractice = (file, index) => {
        const text = file && Array.isArray(file.chains) ? file.chains[index] : null;
        return typeof text === 'string' ? unpack(decode(text, PRACTICE), `cvicna:${index}`) : null;
    };
    // Který cvičný řetěz příště: náhodně z těch, které na tomto zařízení ještě nebyly (seen = seznam čísel); po vyčerpání znovu od začátku
    const nextPractice = (count, seen, random = Math.random) => {
        const used = new Set((Array.isArray(seen) ? seen : []).filter(i => Number.isInteger(i) && i >= 0 && i < count));
        const last = Array.isArray(seen) && seen.length ? seen[seen.length - 1] : -1;
        const fresh = [];
        for (let i = 0; i < count; i += 1) if (!used.has(i)) fresh.push(i);
        const pool = fresh.length ? fresh : Array.from({ length: count }, (_, i) => i).filter(i => i !== last || count === 1);
        const index = pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
        return { index, seen: fresh.length ? [...used, index] : [index] };
    };

    return { FROM, LAST, FOLDER, PRACTICE, LINKS, covers, partOf, fileOf, nextPart, encode, decode, idOf, pack, unpack, read, practiceCount, readPractice, nextPractice };
});
