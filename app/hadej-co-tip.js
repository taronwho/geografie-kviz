// Hádej, co jsem: psaný tip bez našeptávače (nová pravidla: hra dne od 22. 12. 2026, hra z archivu, volná hra začatá od 22. 12.,
// hadej-co.js usesTiers). Hráč napíše, co si myslí, a hra sama pozná, kterou věc z dat hry myslí: bez diakritiky, velikosti písmen
// a interpunkce, s drobným překlepem a v jiném pádě (pravidla psaných odpovědí z quiz-core.js), i bez upřesnění v závorce,
// bez obecného slova druhu (Katedrála, Hrad), u osobností samým příjmením, u států i dalším názvem (USA) a dalšími názvy z dat
// (data.alt, scripts/hadej-co-jmena.mjs). Výsledek tipu:
//   { q }            = věc z dat hry (správná nebo špatný tip, v zápisu ['g', q])
//   { q, genus }     = rodové jméno hledaného zvířete v hádance dne od 23. 12. 2026 (volavka), uhodnutí, v zápisu ['g', q, 'rod']
//   { text }         = tip mimo data hry nebo nejasný tip, který nesedí na hledanou věc (špatný tip, v zápisu ['t', text])
//   { reject: … }    = nic nestojí a do zápisu nejde: 'empty' (prázdný), 'used' (tenhle tip už padl), 'near' (hodně blízko:
//                      větší překlep nebo slovo navíc), 'cele' (sedí na hledanou věc i na jinou stejně známou, třeba samotné
//                      příjmení nebo název bez místa v závorce, nebo v názvu chybí slovo: Kleopatra u Kleopatry VII.)
// Od 24. 12. 2026 (revize hratelnosti, docs/sovicka/112-hadej-co-revize.md) hra uzná i jméno bez prostředních jmen (Wolfgang Mozart),
// slovo druhu navíc (hrad Křivoklát, město Kadaň), zkratku sv. a tvar společný s méně známou věcí (Darwin u Charlese Darwina, i když je
// ve hře i město Darwin). Platí hned: hádanku ani nabídku to nemění, do zápisu jde rozpoznaná věc.
// Do zápisu jde vždy už rozpoznaná věc (['g', q]), takže přehrání zápisu nic znovu nerozpoznává a dá stejné body.
// Špatný tip se při zobrazení vyhodnotí (closeness, 22. 12. 2026): část názvu hledané věci (medvěd u Medvěda ušatého) je
// Ano, ale buď přesnější, jiný druh stejného rodu a čeledi Blízko, ale jiný druh. Body ani zápis se tím nemění.
// Testy: tests/hadej-co-tip.test.js. Popis: docs/sovicka/74-hadej-stupne.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./hadej.js') : root.MudrlantHadej);
    if (isNode) module.exports = api;
    else root.MudrlantHadejCoTip = api;
})(typeof self !== 'undefined' ? self : this, (core, H) => {
    'use strict';
    const { normalizeAnswer, isAnswerMatch, shortAnswerForms, answerWordKey, nameAnswers, levenshtein } = core;

    const MESSAGES = {
        empty: 'Napiš svůj tip.',
        used: 'Tenhle tip už padl.',
        near: 'Hodně blízko, zkus to napsat jinak.',
        cele: 'Blízko, ale napiš celý název.'
    };
    // Druhy osobností (příjmení jako tvar jména) a děl (vlastní jméno díla se nezkracuje, shortAnswerForms podle item.ty)
    const PERSON_KINDS = new Set(['panovnik', 'statnik', 'dejiny', 'herec', 'reziser', 'skladatel', 'hudebnik', 'spisovatel', 'filozof', 'fyzik',
        'astronom', 'chemik', 'sportovec', 'umelec', 'vynalezce']);
    const WORK_TYPES = { film: 'film', animak: 'animovaný film', serial: 'seriál', kniha: 'kniha', obraz: 'obraz' };
    // Cizí obecné slovo na začátku názvu hory, jezera a ostrova (Mount Everest, Lago Maggiore, Isla Margarita)
    const GEO_KINDS = new Set(['hora', 'jezero', 'ostrov']);
    const GEO_HEADS = new Set(['mount', 'mont', 'monte', 'mt', 'pico', 'pik', 'cerro', 'lake', 'lago', 'loch', 'isla', 'isle', 'ile', 'piz', 'puy']);
    // Slovo druhu, které hráč přidá k názvu (hrad Křivoklát, město Kadaň, film Vetřelci): bez něj se zkusí název znovu, jen když
    // se k druhu hledané věci hodí. Normalizované, víc slov s mezerou.
    const PERSON_WORDS = {
        panovnik: 'kral kralovna cisar cisarovna car carevna sultan farao faraon knize knezna vevoda vevodkyne princ princezna',
        statnik: 'prezident prezidentka premier premierka kancler kanclerka politik politicka', dejiny: 'svaty svata papez kardinal general marsal admiral cestovatel cestovatelka',
        herec: 'herec herecka', reziser: 'reziser reziserka', skladatel: 'skladatel skladatelka', hudebnik: 'zpevak zpevacka hudebnik hudebnice raper kytarista',
        spisovatel: 'spisovatel spisovatelka basnik basnirka dramatik autor autorka', filozof: 'filozof filozofka filosof', fyzik: 'fyzik fyzicka vedec vedkyne',
        astronom: 'astronom astronomka astronaut astronautka kosmonaut kosmonautka', chemik: 'chemik chemicka vedec vedkyne',
        sportovec: 'sportovec sportovkyne fotbalista hokejista tenista tenistka lyzar lyzarka bezec bezkyne plavec plavkyne', umelec: 'malir malirka sochar socharka umelec umelkyne',
        vynalezce: 'vynalezce vynalezkyne podnikatel'
    };
    const KIND_WORDS = {
        savec: 'zvire savec', ptak: 'zvire ptak', plaz: 'zvire plaz had', obojzivelnik: 'zvire obojzivelnik zaba', ryba: 'zvire ryba', hmyz: 'zvire hmyz brouk motyl', pravek: 'zvire dinosaurus',
        stat: 'stat zeme republika ostrov', mesto: 'mesto|hlavni mesto|krajske mesto', hora: 'hora vrch kopec sopka vulkan', jezero: 'jezero prehrada', ostrov: 'ostrov', prvek: 'prvek kov plyn|chemicky prvek',
        most: 'most', hrad: 'hrad zamek pevnost zricenina', vez: 'vez mrakodrap rozhledna', chram: 'kostel katedrala chram bazilika klaster kaple mesita synagoga dom', palac: 'palac zamek',
        stadion: 'stadion arena hala', budova: 'budova stavba palac divadlo', film: 'film', animak: 'film pohadka|animovany film', serial: 'serial', kniha: 'kniha roman pohadka povidka hra',
        obraz: 'obraz malba freska', pokrm: 'jidlo pokrm', sladkost: 'dezert zakusek sladkost', syr: 'syr', napoj: 'napoj piti caj kava', alkohol: 'napoj alkohol koktejl liker', ...PERSON_WORDS
    };
    const kindWordsOf = (kind) => String(KIND_WORDS[kind] || '').split('|').flatMap(part => (part.includes('mesto') || /^(chemicky|animovany) /.test(part) ? [part] : part.split(' '))).filter(Boolean);
    // Tip bez slova druhu na začátku nebo na konci, '' když tam žádné není
    const withoutKindWord = (text, kind) => {
        const tokens = String(text).split(/\s+/).filter(Boolean);
        for (const word of kindWordsOf(kind).sort((a, b) => b.length - a.length)) {
            const size = word.split(' ').length;
            if (tokens.length <= size) continue;
            if (normalizeAnswer(tokens.slice(0, size).join(' ')) === word) return tokens.slice(size).join(' ');
            if (normalizeAnswer(tokens.slice(-size).join(' ')) === word) return tokens.slice(0, -size).join(' ');
        }
        return '';
    };
    // Zkratka sv. (kostel sv. Mikuláše): slovy v tvarech, které názvy používají
    const SAINT_RE = /(^|\s)sv\.?(?=\s)/gi;
    const SAINT_FORMS = ['svatého', 'svaté', 'svatý', 'svatá', 'svatých'];
    // Síla tvaru: když tip nesedí na hledanou věc, ale na víc jiných, platí věc se silnějším tvarem (celý název před dalším názvem,
    // názvem bez závorky a kratším tvarem). Jen jedna věc s nejsilnějším tvarem je špatný tip na ni, jinak špatný tip textem.
    const STRENGTH = { full: 0, alias: 1, name: 1, base: 2, short: 3 };
    // Předložky před místem (Notre-Dame v Paříži = Notre-Dame (Paříž)): porovnání bez nich, kmen slova pak pozná jiný pád
    const PREPOSITIONS = new Set(['v', 've', 'na', 'u', 'z', 'ze', 'nad', 'pod', 'pri', 'od', 'do']);
    // Tip s chybějícím nebo přebývajícím slovem je hodně blízko, jen když jeho společná slova jsou nejvýš ve 3 názvech věcí
    const RARE_WORD = 3;

    const isExactToken = (word) => /\d/.test(word) || /^[ivxlcdm]+$/.test(word);
    const wordTolerance = (word) => (isExactToken(word) || word.length <= 4 ? 0 : word.length <= 8 ? 1 : 2);
    // Tip bez předložek (hráč píše malými písmeny, takže i „v“ je předložka); u názvu věci jen předložka malým písmenem
    // (Karel V. Habsburský si římské číslo nechá)
    const looseOf = (text) => { const words = text.split(' ').filter(Boolean); const kept = words.filter(word => !PREPOSITIONS.has(word)); return kept.length >= 2 ? kept.join(' ') : words.join(' '); };
    const looseName = (text, key) => {
        const tokens = String(text).split(/\s+/);
        if (!tokens.some(token => token.length <= 3 && /^\p{Ll}/u.test(token) && PREPOSITIONS.has(normalizeAnswer(token)))) return key;
        const kept = normalizeAnswer(tokens.filter(token => !(token.length <= 3 && /^\p{Ll}/u.test(token) && PREPOSITIONS.has(normalizeAnswer(token)))).join(' '));
        return kept.split(' ').length >= 2 ? kept : key;
    };
    const compactOf = (text) => text.replace(/ /g, '');
    // Začátky slov (první dvě písmena): rychlý výběr názvů k porovnání s překlepem
    const headsOf = (words) => new Set(words.filter(word => word.length >= 2).map(word => word.slice(0, 2)));
    // Čísla a římské číslice ve slovech (Karel V. × Karel IV.): hodně blízko jen se stejnými
    const ROMAN = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };
    const romanValue = (word) => [...word].reduce((sum, letter, i) => { const value = ROMAN[letter]; const next = ROMAN[word[i + 1]] || 0; return sum + (value < next ? -value : value); }, 0);
    // Čísla v názvu věci: číslice a římská čísla velkými písmeny (Karel V., ne Will.i.am)
    const numbersIn = (text) => numbersOf(String(text).split(/\s+/).map(token => token.replace(/[.,:;!?()]+$/, '').replace(/^\(/, ''))
        .filter(token => /^\d+$/.test(token) || /^[IVXLCDM]+$/.test(token)).map(token => token.toLowerCase()), false);
    // Čísla v tipu (hráč píše malými písmeny): číslice, římské číslo aspoň o dvou písmenech, jednopísmenné i, v a x jen když
    // je číslo i v názvu (plain = false)
    const REGNAL = /^x{0,3}(?:ix|iv|v?i{0,3})$/;
    const numbersOf = (words, plain) => words.filter(word => /\d/.test(word) || (REGNAL.test(word) && (word.length >= 2 || (!plain && /^[ivx]$/.test(word)))))
        .map(word => (/^\d+$/.test(word) ? String(Number(word)) : /^[ivxlcdm]+$/.test(word) ? String(romanValue(word)) : word)).sort().join(' ');
    // Stejné slovo v jiném pádě nebo s drobným překlepem (Paříži × Paříž, Pařž × Paříž); čísla a římské číslice přesně
    const sameWord = (a, b) => {
        if (a === b) return true;
        if (isExactToken(a) || isExactToken(b) || a.length < 4 || b.length < 4) return false;
        const key = answerWordKey(a);
        if (key.length >= 3 && key === answerWordKey(b)) return true;
        return levenshtein(a, b) <= wordTolerance(b);
    };
    const sameWords = (a, b) => a.length === b.length && a.every((word, i) => sameWord(word, b[i]));
    const wordKey = (word) => (word.length >= 4 && !isExactToken(word) ? answerWordKey(word) : word);

    // --- Tvary jmen všech věcí (spočítají se jednou pro data hry) ---
    const formsOfItem = (item, alt) => {
        const out = [];
        const add = (text, type) => {
            const key = normalizeAnswer(text);
            if (!key || out.some(form => form.key === key)) return;
            const loose = looseName(text, key);
            const words = loose.split(' ');
            out.push({ q: item.q, key, type, strength: STRENGTH[type], loose, words, heads: headsOf([...words, compactOf(key)]), numbers: numbersIn(text), compact: compactOf(key), raw: key });
        };
        const name = String(item.n || '');
        const bracket = /\([^()]*\)/.test(name);
        const inline = name.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
        // Celý název: s upřesněním v závorce jako slovy (Katedrála Notre-Dame Paříž), bez závorky jen u názvu bez ní
        add(inline, 'full');
        if (!bracket) add(name, 'full');
        // Název bez upřesnění v závorce a název díla před pomlčkou nebo dvojtečkou (E.T., Star Wars: Epizoda IV)
        const base = core.stripBrackets(name).replace(/\s+/g, ' ').trim();
        if (bracket) add(base, 'base');
        const parts = [base];
        // Stavba i bez místa za předložkou (Katedrála svatého Víta v Praze: Katedrála svatého Víta), když zbydou aspoň dvě slova
        const at = item.group === 'stavba' ? base.match(/^(\S+(?:\s+\S+)+?)\s+(?:v|ve|na|nad|pod|u)\s+\p{Lu}/u) : null;
        if (at) { add(at[1], 'base'); parts.push(at[1]); }
        // Název před čárkou (Washington, D.C.: Washington, Princ Harry, vévoda ze Sussexu: Princ Harry), u osob aspoň dvě slova
        const comma = base.split(', ');
        if (comma.length === 2 && (item.kind === 'mesto' || comma[0].includes(' ')) && normalizeAnswer(comma[0]).length >= 4) add(comma[0], 'base');
        const dash = base.split(' – ');
        if (dash.length === 2) {
            add(dash[0], 'base');
            parts.push(dash[0]);
            // Podtitul díla jako další název (Nová naděje, Watchmen), ne autor obrazu ani obecný dovětek (část 1, město hříchu)
            if (WORK_TYPES[item.kind] && item.kind !== 'obraz' && /^\p{Lu}/u.test(dash[1]) && !/\d/.test(dash[1]) && normalizeAnswer(dash[1]).replace(/ /g, '').length >= 6) add(dash[1], 'base');
        }
        // Dílo i krátce před dvojtečkou nebo „aneb“ (Borat, Dr. Divnoláska), dlouhý název i tak, jak se vejde do pole tipu
        if (WORK_TYPES[item.kind]) {
            const last = parts[parts.length - 1];
            if (/: /.test(last)) add(last.split(': ')[0], 'short');
            if (/ aneb /.test(last)) add(last.split(' aneb ')[0], 'short');
        }
        if (name.length > H.TEXT_MAX) add(H.cleanGuessText(name), 'full');
        // Další názvy: státy (USA, Holandsko) a názvy z dat témat (data.alt)
        for (const text of alt) add(text, 'alias');
        // Kratší tvar bez obecného slova druhu (Notre-Dame, Konopiště), u názvu se závorkou i s místem (Notre-Dame Paříž)
        const ty = WORK_TYPES[item.kind] ? { ty: WORK_TYPES[item.kind] } : null;
        const place = bracket ? normalizeAnswer(name.match(/\(([^()]*)\)/)[1]) : '';
        for (const part of parts) {
            for (const form of shortAnswerForms(part, ty)) {
                add(form.text, 'short');
                if (place) add(`${form.text} ${place}`, 'base');
            }
        }
        // Osobnost samým příjmením nebo s iniciálou (Einstein, A. Einstein); panovník s číslem a přízviskem ne (Karel IV.).
        // Dvojité příjmení i každou částí (Curie-Skłodowská: Curie i Skłodowská)
        if (PERSON_KINDS.has(item.kind)) {
            for (const text of nameAnswers({ n: base, f: { born: 1 }, c: item.kind === 'panovnik' ? 'panovnik' : item.kind })) add(text, 'short');
            // Mladší a starší nejsou příjmení (Johann Strauss mladší: Strauss, Alexandre Dumas mladší: Alexandre Dumas i Dumas)
            const younger = base.replace(/ (?:mladší|starší|Jr\.|Sr\.)$/, '');
            if (younger !== base) {
                add(younger, 'name');
                for (const text of nameAnswers({ n: younger, f: { born: 1 }, c: item.kind })) add(text, 'short');
            }
            const words = base.split(' ');
            const last = words.pop();
            if (words.length && /^\p{Lu}\p{Ll}+-\p{Lu}\p{Ll}+$/u.test(last)) {
                for (const part of last.split('-')) {
                    if (part.length < 4) continue;
                    add(`${words.join(' ')} ${part}`, 'base');
                    add(part, 'short');
                }
            }
        }
        // Osobnost bez prostředních jmen (Wolfgang Mozart, Amadeus Mozart, Edgar Poe, Robert Downey). Ne u jmen s číslem (Karel V.
        // Habsburský), s čárkou a s místem na konci (Radecký z Radče).
        if (PERSON_KINDS.has(item.kind) && !base.includes(',')) {
            const words = base.split(' ').filter(word => !/^(?:Jr\.|Sr\.|ml\.|st\.|mladší|starší)$/u.test(word));
            const last = words[words.length - 1];
            if (words.length >= 3 && /^\p{Lu}\p{L}/u.test(last) && !words.some(word => /^[IVXL]+\.?$/.test(word)) && !/^(?:z|ze)$/.test(words[words.length - 2])) {
                for (const word of words.slice(0, -1)) if (/^\p{Lu}\p{L}{2,}/u.test(word)) add(`${word} ${last}`, 'name');
            } else if (words.length === 2 && words.join(' ') !== base) add(words.join(' '), 'name');
        }
        // Hora, jezero a ostrov i bez cizího obecného slova na začátku (Mount Everest: Everest, Lago di Garda: di Garda ne, jen Garda)
        if (GEO_KINDS.has(item.kind)) {
            const words = base.split(' ');
            if (words.length >= 2 && GEO_HEADS.has(normalizeAnswer(words[0]))) {
                const rest = words.slice(1).filter((word, i) => !(i === 0 && /^\p{Ll}/u.test(word) && words.length > 2));
                add(rest.join(' '), 'short');
            }
        }
        return out;
    };
    const indexes = new WeakMap();
    const indexOf = (data) => {
        if (indexes.has(data)) return indexes.get(data);
        const alt = data.alt && typeof data.alt === 'object' ? data.alt : {};
        const countries = new Map((core.COUNTRIES || []).map(country => [country.id, country.aliases || []]));
        const forms = [];
        const byQ = new Map();
        const exact = new Map();
        const put = (key, form) => { if (!key) return; if (!exact.has(key)) exact.set(key, []); exact.get(key).push(form); };
        for (const item of data.items) {
            const extra = [...(item.kind === 'stat' ? countries.get(item.q) || [] : []), ...(Array.isArray(alt[item.q]) ? alt[item.q] : [])].filter(text => typeof text === 'string');
            const own = formsOfItem(item, extra);
            byQ.set(item.q, own);
            for (const form of own) {
                forms.push(form);
                put(form.key, form);
                if (form.loose !== form.key) put(form.loose, form);
                if (form.compact !== form.key) put(form.compact, form);
            }
        }
        // Slova názvů věcí (kmeny): tip se slovem navíc nebo bez slova je hodně blízko, jen když jeho společná slova jsou
        // nejvýš ve 3 názvech (Karel V. ano, samotné Karel ne)
        const nameWords = data.items.map(item => new Set(normalizeAnswer(core.stripBrackets(String(item.n || ''))).split(' ').filter(Boolean).map(wordKey)));
        const tiers = new Map(data.items.map(item => [item.q, item.tier]));
        const index = { forms, byQ, exact, nameWords, tiers };
        indexes.set(data, index);
        return index;
    };

    // Shody tipu: napřed přesné (i bez předložek a mezer), jinak s překlepem nebo v jiném pádě (nejbližší). Tvary hledané věci
    // (target) se s překlepem porovnají vždy, ostatní jen se stejným začátkem některého slova (rychlost na telefonu)
    const matchesOf = (index, text, target = null) => {
        const given = normalizeAnswer(text);
        const loose = looseOf(given);
        const compact = compactOf(given);
        const found = new Map();
        const keep = (form, distance) => {
            const best = found.get(form.q);
            if (!best || distance < best.distance || (distance === best.distance && form.strength < best.form.strength)) found.set(form.q, { form, distance });
        };
        // Tip se závorkou (Katedrála Notre-Dame (Amiens)) napřed se slovy ze závorky, pak bez nich
        const inline = normalizeAnswer(String(text).replace(/[()]/g, ' '));
        if (inline !== given) for (const key of new Set([inline, looseOf(inline), compactOf(inline)])) for (const form of index.exact.get(key) || []) keep(form, 0);
        if (found.size) return { exact: true, found };
        // Napřed přesně napsané, teprve pak bez předložek a mezer (Filip V. Francouzský není Ludvík Filip Francouzský)
        for (const keys of [[given], [loose, compact]]) {
            for (const key of new Set(keys)) for (const form of index.exact.get(key) || []) keep(form, 0);
            if (found.size) return { exact: true, found };
        }
        const words = loose.split(' ');
        const heads = headsOf([...words, compact]);
        const close = (form) => Math.abs(form.compact.length - compact.length) <= 2 + 2 * form.words.length
            && (sameWords(words, form.words) || isAnswerMatch(text, [form.raw]));
        for (const form of (target && index.byQ.get(target.q)) || []) if (close(form)) keep(form, Math.max(1, levenshtein(compact, form.compact)));
        for (const form of index.forms) {
            if ((target && form.q === target.q) || ![...form.heads].some(head => heads.has(head)) || !close(form)) continue;
            keep(form, Math.max(1, levenshtein(compact, form.compact)));
        }
        // Jen nejbližší shody (Slovinskoo je Slovinsko, ne Slovensko)
        const least = Math.min(...[...found.values()].map(hit => hit.distance));
        for (const [q, hit] of found) if (hit.distance > least) found.delete(q);
        return { exact: false, found };
    };

    // Hodně blízko hledané věci: větší překlep (jako isNearMiss v quiz-core.js) nebo o jedno slovo víc či míň se vzácným slovem
    // Vrací 'near', 'cele' (v tipu chybí slovo názvu: Kleopatra u Kleopatry VII.) nebo ''
    const nearOf = (index, text, target) => {
        const given = normalizeAnswer(text);
        const compact = compactOf(given);
        if (compact.length < 4) return '';
        const words = looseOf(given).split(' ');
        const all = given.split(' ');
        let result = '';
        for (const form of index.byQ.get(target.q) || []) {
            // Větší překlep jen se stejnými čísly (Karel V. není skoro Karel IV.)
            if (form.compact.length >= 4 && numbersOf(all, !form.numbers) === form.numbers) {
                const distance = levenshtein(compact, form.compact);
                if (distance <= Math.max(2, wordTolerance(form.compact) + 1) && distance * 2 < form.compact.length) return 'near';
            }
            if (form.type === 'short' || form.type === 'name') continue;
            const [longer, shorter] = words.length === form.words.length + 1 ? [words, form.words] : words.length + 1 === form.words.length ? [form.words, words] : [null, null];
            if (!longer || !shorter.length) continue;
            const keys = shorter.map(wordKey);
            let seen = 0;
            for (const set of index.nameWords) if (keys.every(key => set.has(key)) && ++seen > RARE_WORD) break;
            if (seen > RARE_WORD || !longer.some((_, skip) => sameWords(longer.filter((__, i) => i !== skip), shorter))) continue;
            result = result || (shorter === words ? 'cele' : 'near');
        }
        return result;
    };

    // Napsaný tip v kole (round = kolo hry, data = prepare(…) z hadej-co.js). V hádance dne od 23. 12. 2026 (i z archivu) navíc
    // rodové jméno hledaného zvířete: { q, genus: true } (genusTip níž), když běžné rozpoznání hledanou věc nenašlo.
    const read = (data, round, text) => {
        const tip = readName(data, round, text);
        if (tip.reject === 'empty') return tip;
        const right = (result) => result.q === round.item.q;
        if (right(tip)) return tip;
        if (genusTip(data, round, text)) return { q: round.item.q, genus: true };
        const clean = H.cleanGuessText(text);
        // Zkratka sv. slovy, pak slovo druhu navíc: jen když to vyjde na hledanou věc (nebo jí chybí kus názvu), jinak platí první čtení
        if (clean.search(SAINT_RE) >= 0) {
            for (const word of SAINT_FORMS) {
                const again = readName(data, round, clean.replace(SAINT_RE, `$1${word}`));
                if (right(again)) return again;
            }
        }
        const bare = withoutKindWord(clean, round.item.kind);
        if (bare) {
            const again = read(data, round, bare);
            // stát Slovinsko u Slovenska je tip na Slovinsko, ne hodně blízko
            if (right(again) || again.reject === 'cele' || (tip.reject === 'near' && again.q)) return again;
        }
        return tip;
    };
    const readName = (data, round, text) => {
        const clean = H.cleanGuessText(text);
        const key = normalizeAnswer(clean);
        if (!key || !round || !round.item) return { reject: 'empty' };
        const index = indexOf(data);
        const target = round.item;
        const guessed = new Set(round.log.filter(entry => entry[0] === 'g').map(entry => entry[1]));
        const { exact, found } = matchesOf(index, clean, target);
        const hits = [...found.values()];
        // Nejsilnější shody (celý název před dalším názvem, názvem bez závorky a kratším tvarem)
        const strongest = Math.min(...hits.map(hit => hit.form.strength));
        const top = hits.filter(hit => hit.form.strength === strongest);
        const mine = found.get(target.q);
        if (mine) {
            // Celý název hledané věci, nebo nejsilnější tvar, který nesedí na nic jiného: správně. Tvar společný s jinou věcí,
            // nebo slabší tvar, když jiná věc má tak celý název (Washington u George Washingtona): hodně blízko
            if ((exact && mine.form.type === 'full') || (top.length === 1 && top[0] === mine)) return { q: target.q };
            // Stejný tvar má i jiná věc, ale méně známá (nižší úroveň): Darwin je Charles Darwin, ne město Darwin, Bach je Johann Sebastian
            // Výjimka: dva podobně známí (Armstrong, Alexandre Dumas, seznam dvoji v datech), tam ať hráč napíše celý název
            if (exact && !(data.dvoji || []).includes(key) && hits.every(hit => hit === mine || index.tiers.get(hit.form.q) > target.tier)) return { q: target.q };
            return { reject: exact ? 'cele' : 'near' };
        }
        // Přesný celý nebo další název jedné jiné věci: špatný tip na ni (Slovinsko u Slovenska, Karel VI. u Karla IV., USA).
        // Shoda jen s překlepem nebo jen kratším tvarem se zapíše textem, jak ho hráč napsal (Albert není Josef Albers, Everest
        // u Mount Everestu není George Everest)
        // Další název jiné věci, který je zároveň kusem názvu hledané (Napoleon u Napoleona III.), zůstane textem: Ano, ale buď přesnější
        const partial = top.length === 1 && top[0].form.strength === STRENGTH.alias && isPart(closeIndexOf(data), target, clean);
        if (exact && top.length === 1 && !partial && top[0].form.strength <= STRENGTH.alias) return guessed.has(top[0].form.q) ? { reject: 'used' } : { q: top[0].form.q };
        // Hodně blízko jen tip, který nesedí na žádnou jinou věc (Slovinskoo je překlep Slovinska, ne skoro Slovensko)
        const near = hits.length ? '' : nearOf(index, clean, target);
        if (near) return { reject: near };
        if (H.textKeys(round.log).has(H.guessTextKey(clean))) return { reject: 'used' };
        return { text: clean };
    };
    // Shody tipu bez kola (testy, kontrola dat): q věcí, na které tip sedí nejlépe
    const matches = (data, text) => [...matchesOf(indexOf(data), H.cleanGuessText(text)).found.keys()];
    const formsOf = (data, q) => (indexOf(data).byQ.get(q) || []).map(form => ({ key: form.key, type: form.type }));

    // --- Částečný tip (přání hráče 22. 12. 2026: medvěd u Medvěda ušatého se jen škrtl) ---
    // Špatný tip (stojí bod jako dřív, zápis i body beze změny) se jen jinak vyhodnotí a ukáže:
    //   'part' = Ano, ale buď přesnější: všechna slova tipu jsou celá slova vlastního názvu hledané věci (bez upřesnění v závorce,
    //            u stavby bez místa za předložkou: Katedrála svatého Víta v Praze), tip má méně slov než název a aspoň jedno jeho
    //            slovo je nosné (nosneSlovo níž)
    //   'kin'  = Blízko, ale jiný druh: jiné zvíře z dat se stejným rodovým jménem (první slovo názvu) a ze stejné čeledi (Medvěd hnědý
    //            u Medvěda ušatého), i napsané v jiném pořadí (hnědý medvěd)
    //   ''     = obyčejný špatný tip
    // Obecná slova nikdy nosná nejsou: předložky a členy, tituly, slova druhu a běžné přívlastky (normalizované, bez diakritiky).
    // Od 24. 12. 2026 i další slova druhu a přídavná jména států (Francouzský, česká): skoro správný tip nestojí bod a nesmí zadarmo
    // prozradit, co se kupuje otázkou.
    // Ohnuté tvary (svatého, katedrály) pozná kmen slova.
    const GENERIC = new Set(`a an and the of de del della delle dei degli di da das dos do du des von van der den ter ten la le les el al il lo los las
        y e i o u v ve z ze s se k ke na nad pod pri od za ibn bin ben bint abu mac aneb nebo und et en au aux sur upon on jako jeho
        svaty svata svate svateho svatych sv saint sainte sankt santa santo san sao papez kral kralovna princ princezna cisar cisarovna
        vevoda vevodkyne arcivevoda knize knezna hrabe hrabenka markyz baron lord lady sir pan pani mistr doktor kapitan general admiral
        marsal prezident kancler car carevna sultan chalifa farao kardinal biskup arcibiskup opat veliky velika velike mladsi starsi ctihodny
        hora hory vrch stit sopka jezero jezera rybnik prehrada nadrz ostrov ostrovy souostrovi poloostrov reka zaliv udoli
        mount mont monte mt pico pik cerro lake lago loch isla isle ile island islands
        most lavka bridge ponte pont puente brucke hrad zamek castle castello chateau schloss burg zricenina tvrz pevnost
        palac palace palazzo palais palacio vez tower torre tour turm mrakodrap rozhledna kostel katedrala chram bazilika kaple klaster
        mesita synagoga pagoda svatyne church cathedral cathedrale duomo dom basilica temple tempel mosque abbey stadion stadium stadio
        stade estadio arena hala divadlo theatre theater opera muzeum museum galerie gallery budova building center centre hotel nadrazi
        letiste pristav namesti park zahrada radnice brana mesto city stat republika kralovstvi knizectvi lazne
        film serial kniha obraz pokrm polevka omacka salat kolac dort pivo vino syr caj kava liker napoj
        obecny obecna obecne velky velka velke maly mala male novy nova nove stary stara stare narodni kralovsky kralovska kralovske
        mestsky mestska horni dolni stredni severni jizni vychodni zapadni cerny cerna cerne bily bila bile zlaty zlata zlate
        statni statue knihovna library vila villa pyramida rotunda mauzoleum mausoleum viadukt akvadukt zvonice vysilac amfiteatr monastyr lavra
        rezidence residence oblouk vitezny pomnik socha maja televizni telekomunikacni fotbalovy olympijsky olimpico olympique zimni vodni
        ceska cesky ceske slovensky slovenska polsky polska nemecky nemecka rakousky rakouska madarsky madarska uhersky uherska italsky italska
        francouzsky francouzska spanelsky spanelska portugalsky portugalska anglicky anglicka skotsky skotska britsky britska irsky irska
        rusky ruska recky recka rimsky rimska turecky turecka americky americka cinsky cinska japonsky japonska indicky indicka`.split(/\s+/).filter(Boolean));
    const GENERIC_KEYS = new Set([...GENERIC].map(word => answerWordKey(word)).filter(key => key.length >= 4));
    const isGeneric = (word) => GENERIC.has(word) || (word.length >= 5 && GENERIC_KEYS.has(answerWordKey(word)));
    // Skupiny s obecnými slovy v názvech (stavby, státy a města, příroda, jídlo): slovo z názvů aspoň 8 věcí skupiny není nosné
    // (Panny Marie, Notre-Dame, svatého), u osobností a děl ano (křestní jméno, Star Wars, Harry Potter)
    const DENSE_GROUPS = new Set(['stavba', 'zeme', 'priroda', 'jidlo']);
    const DENSE_MIN = 8;
    const ownWordsOf = (item) => {
        let name = core.stripBrackets(String(item.n || '')).replace(/\s+/g, ' ').trim();
        const at = item.group === 'stavba' ? name.match(/^(\S+(?:\s+\S+)+?)\s+(?:v|ve|na|nad|pod|u)\s+\p{Lu}/u) : null;
        if (at) name = at[1];
        return normalizeAnswer(name).split(' ').filter(Boolean);
    };
    const closeIndexes = new WeakMap();
    const closeIndexOf = (data) => {
        if (closeIndexes.has(data)) return closeIndexes.get(data);
        const own = new Map();
        const dense = new Map();
        const animals = new Map();
        for (const item of data.items) {
            const words = ownWordsOf(item);
            own.set(item.q, words);
            if (DENSE_GROUPS.has(item.group)) {
                if (!dense.has(item.group)) dense.set(item.group, new Map());
                const counts = dense.get(item.group);
                for (const word of new Set(words)) counts.set(word, (counts.get(word) || 0) + 1);
            }
            if (item.group === 'zvire') {
                const key = [...new Set(words)].sort().join(' ');
                if (!animals.has(key)) animals.set(key, []);
                animals.get(key).push(item);
            }
        }
        const index = { own, dense, animals };
        closeIndexes.set(data, index);
        return index;
    };
    // Nosné slovo názvu: u zvířete rodové jméno (první slovo víceslovného názvu, i o 3 písmenech: lev, vlk), jinak slovo aspoň o 4
    // písmenech; nikdy číslo, římská číslice ani obecné slovo
    // Rodová jména, která jsou jinde obecným slovem (španělský člen los, německý das, církevní kardinál)
    const GENUS_WORDS = new Set(['los', 'das', 'kardinal']);
    const isPlainWord = (item, word) => isExactToken(word) || (isGeneric(word) && !(item.group === 'zvire' && GENUS_WORDS.has(word)));
    const isCarrying = (index, item, words, word) => {
        if (isPlainWord(item, word)) return false;
        if (item.group === 'zvire') return words.length >= 2 && words[0] === word && word.length >= 3;
        if (word.length < 4) return false;
        const counts = index.dense.get(item.group);
        return !(counts && (counts.get(word) || 0) >= DENSE_MIN);
    };
    const isPart = (index, item, text) => {
        const words = index.own.get(item.q) || ownWordsOf(item);
        const own = new Set(words);
        const guess = [...new Set(normalizeAnswer(text).split(' ').filter(Boolean))];
        if (!guess.length || guess.length >= own.size || !guess.every(word => own.has(word))) return false;
        return guess.some(word => isCarrying(index, item, words, word));
    };
    const isKin = (index, item, other) => {
        if (!other || other.q === item.q || item.group !== 'zvire' || other.group !== 'zvire') return false;
        const mine = index.own.get(item.q) || [];
        const theirs = index.own.get(other.q) || [];
        const family = item.a && item.a.celed;
        return mine.length >= 2 && theirs.length >= 2 && mine[0] === theirs[0] && !isGeneric(mine[0])
            && typeof family === 'string' && family !== '' && family !== '-' && other.a && other.a.celed === family;
    };
    // Vyhodnocení špatného tipu ze zápisu (entry = položka z history v hadej-co.js: { q, name }), item = hledaná věc
    const closeness = (data, item, entry) => {
        if (!data || !item || !entry || entry.right) return '';
        const index = closeIndexOf(data);
        const name = String(entry.name || '');
        if (isPart(index, item, name)) return 'part';
        const other = entry.q ? data.byQ.get(entry.q)
            : (index.animals.get([...new Set(normalizeAnswer(name).split(' ').filter(Boolean))].sort().join(' ')) || []).find(animal => isKin(index, item, animal));
        return isKin(index, item, other) ? 'kin' : '';
    };
    const CLOSE_TEXT = { part: 'Ano, ale buď přesnější!', kin: 'Blízko, ale jiný druh.' };

    // --- Rodové jméno v hádance dne (přání hráče 22. 12. 2026: „možná bude stačit, když hráč napíše volavka v denních“) ---
    // V hádance dne od GENUS_FROM (i v archivu za takový den) a ve volné hře v Lehké a Střední je tip na rodové jméno hledaného zvířete uhodnutí:
    // volavka u Volavky rusohlavé. Rodové jméno je první slovo víceslovného názvu zvířete (jako nosné slovo částečného tipu:
    // aspoň 3 písmena, ne číslo ani obecné slovo). Tip je jediné slovo: rodové jméno přesně, v jiném pádě (volavku) nebo s drobným
    // překlepem, který nesedí na jiné rodové jméno ani jiné jednoslovné zvíře z dat (liška není lyska) ani na jiný název z dat.
    // Platí i u rodu s víc druhy v datech (volavka popelavá, bílá): hádanka dne má jedinou věc a hráč tím dokázal, že ji poznal.
    // Celý název jiného druhu (Volavka popelavá) je dál špatný tip a Blízko, ale jiný druh. Lidé, místa, díla a jídla rodové
    // jméno nemají, rostliny v datech hry nejsou. Do zápisu jde ['g', q, 'rod'] (hadej-co.js), body jako u celého jména.
    const GENUS_FROM = '2026-12-23';
    const GENUS_GROUPS = new Set(['zvire']);
    // Ve volné hře od 24. 12. 2026 podle obtížnosti (přání hráče: „v lehké a střední stačí rodové, a těžká celé jméno“). V Těžké je
    // rodové jméno skoro správný tip (Ano, ale buď přesnější, bez bodu)
    const genusRule = (round) => Boolean(round) && (round.mode === 'practice' ? round.level !== 'hard'
        : round.mode === 'daily' && H.DAY.test(String(round.day || '')) && round.day >= GENUS_FROM);
    // Rodové jméno věci (normalizované) nebo ''
    const genusOf = (item) => {
        if (!item || !GENUS_GROUPS.has(item.group)) return '';
        const words = ownWordsOf(item);
        const word = words[0] || '';
        return words.length >= 2 && word.length >= 3 && !isPlainWord(item, word) ? word : '';
    };
    // Rodové jméno, jak ho píše název (Volavka u Volavky rusohlavé), pro kartu tipu
    const genusLabel = (item) => (genusOf(item) ? String(item.n).trim().split(/\s+/)[0] : '');
    // Slova, která v datech pojmenovávají zvíře: rodová jména a jednoslovné názvy zvířat (rozlišení překlepu od jiného zvířete)
    const animalWordsOf = (data) => {
        const index = closeIndexOf(data);
        if (!index.animalWords) {
            index.animalWords = new Set();
            for (const item of data.items) {
                if (!GENUS_GROUPS.has(item.group)) continue;
                const words = index.own.get(item.q) || ownWordsOf(item);
                if (words.length) index.animalWords.add(words[0]);
            }
        }
        return index.animalWords;
    };
    const genusTip = (data, round, text) => {
        if (!genusRule(round) || !round.item || !data) return false;
        const genus = genusOf(round.item);
        if (!genus) return false;
        const words = normalizeAnswer(H.cleanGuessText(text)).split(' ').filter(Boolean);
        if (words.length !== 1) return false;
        const [word] = words;
        if (word === genus) return true;
        if (!sameWord(word, genus)) return false;
        // Jiný pád nebo překlep: jen když slovo není jiné zvíře ani přesný název jiné věci z dat
        if ([...animalWordsOf(data)].some(other => other !== genus && sameWord(word, other))) return false;
        return !(indexOf(data).exact.get(word) || []).some(form => form.q !== round.item.q);
    };
    // Výsledek tipu rodovým jménem: karta tipu a zápis
    const genusText = (item) => `Ano, je to ${String(item.n).trim()}!`;

    return { MESSAGES, CLOSE_TEXT, GENUS_FROM, KIND_WORDS, withoutKindWord, read, matches, formsOf, indexOf, closeness, isGeneric, genusRule, genusOf, genusLabel, genusTip, genusText };
});
