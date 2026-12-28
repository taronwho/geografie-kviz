// Čitelnost popisu otázky: méně zakrytých míst [***] (přání hráče 27. 12. 2026, docs/sovicka/133-otazky-bez-hvezdicek.md).
// Popis, ve kterém je zakrytých míst moc, se poskládá z jiných vět úvodu článku: přednost mají věty s co nejmenším počtem zakrytých
// míst a věta, která po zakrytí nic neříká („Její symbol je [***].“), vypadne. Mění se jen zobrazený text, možnosti nikdy.
// Čistá logika nad už zakrytými větami (zakrývá je quiz-core.js, které modul skládá). Testy: tests/popis-citelnost.test.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPopis = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';

    // Otázky dne od tohoto dne, trénink hned (quiz-core.js composeRound: legacyStars)
    const FROM = '2026-12-29';

    // Zakryté místo na začátku věty („[***] je řeka“) čtení neruší, je to její podmět. Ruší místa uvnitř vět.
    const SUBJECT = /(^|[.!?]\s+)\[\*\*\*\](?=[\s,])/g;
    const marksIn = (text) => (String(text || '').match(/\[\*\*\*\]/g) || []).length;
    const subjectsIn = (text) => (String(text || '').match(SUBJECT) || []).length;
    const holesIn = (text) => marksIn(text) - subjectsIn(text);
    const wordsIn = (text) => String(text || '').replace(/\[\*\*\*\]/g, ' ').split(/\s+/).filter(word => /\p{L}/u.test(word)).length;
    const shareIn = (text) => { const marks = marksIn(text); return marks ? marks / (marks + wordsIn(text)) : 0; };

    // Popis se špatně čte podle hustoty: dvě nebo tři zakrytá místa na každém sedmém slově a hustěji (dvě zhruba do jedenácti slov, tři do
    // osmnácti), čtyři a pět na každém devátém, šest a víc vždy. Dlouhý popis se čtyřmi místy se čte dobře a říká hodně, proto zůstane
    const TOO_MANY = 6;
    const MANY = 4;
    const MANY_SHARE = 0.11;
    const SOME_SHARE = 0.14;
    const SHORT_SHARE = 0.15;
    const isStarry = (text) => {
        const marks = marksIn(text);
        if (marks >= TOO_MANY) return true;
        if (marks >= MANY) return shareIn(text) >= MANY_SHARE;
        return marks === 3 ? shareIn(text) >= SOME_SHARE : marks === 2 && shareIn(text) > SHORT_SHARE;
    };

    // Kolik vět úvodu se zkouší, kolik jich popis smí mít a jak smí být dlouhý (stejná délka jako bohatší popis, quiz-core.js RICH_TEXT_*)
    const POOL = 12;
    const MAX_SENTENCES = 5;
    const MAX_LENGTH = 620;
    const MAX_MARKS = TOO_MANY - 1;
    // Věta, kterou popis dosud neukazoval, se přidá, jen dokud je popis bez ní kratší než tolik slov
    const ENOUGH_WORDS = 20;
    // Popis má mít aspoň tolik slov jako dostatečný popis (quiz-core.js MIN_DESCRIPTION_WORDS), nebo většinu slov původního
    const MIN_WORDS = 14;
    const KEPT_SHARE = 0.6;
    // Tolik slov popisu zůstane vždy, i když ho tvoří samé věty bez obsahu
    const LEFT_WORDS = 8;
    // Věta, která něco říká a dobře se čte, z popisu nevypadne. Úvodní: zakrytý má jen podmět, nebo má aspoň LEAD_WORDS obsahových slov,
    // číslo či jméno a zakrytá místa tvoří nejvýš dvě jedenáctiny slov (u definice „[***] je…“ nejvýš čtvrtinu). Další: má rok, datum
    // nebo století a zakrytou nejvýš šestinu, nebo je to výčet jmen (sousedé, dynastie) zakrytý nejvýš ze čtvrtiny. Často je to jediný
    // údaj, který odliší nesprávnou možnost. Celý popis smí nahradit jen nové věty bez zakrytých míst (nejvýš podmět), a to když je
    // v něm zakrytých míst víc než šestina
    const LEAD_WORDS = 5;
    const LEAD_SHARE = 2 / 11;
    const READABLE_SHARE = 1 / 6;
    const LIST_SHARE = 0.25;
    const DEFINITION_SHARE = 0.25;
    const DEFINITION = /^\[\*\*\*\],? (?:je|jsou|byl|byla|bylo|byli|byly)(?![\p{L}])/u;
    const DATED = /(?<![\p{L}\d])(?:1?\d{3}|20\d\d)(?![\d\p{L}])(?!\s*(?:m|km|kg|cm|mm|metr|kilometr|obyvatel)(?![\p{L}]))|\d{1,2}\.\s*(?:ledna|února|března|dubna|května|června|července|srpna|září|října|listopadu|prosince|století|stol\.)/u;
    // Výčet jmen (sousední státy, spoluhráči) pomáhá i s dvěma zakrytými: místa v něm váží polovinu
    const LISTED_NAMES = 3;
    // Věta, která po zakrytí nic neříká, má nejvýš tolik obsahových slov
    const MAX_EMPTY_WORDS = 3;
    // Hodnota věty (obsahová slova, jména, čísla) proti ceně zakrytých míst: místo uvnitř věty stojí HOLE_COST, podmět jen SUBJECT_COST,
    // takže věta, která něco říká, spíš zůstane. Úvodní věta říká, o co jde, a má LEAD_BONUS
    const HOLE_COST = 4;
    const SUBJECT_COST = 1;
    const LEAD_BONUS = 6;
    const FRESH_SHARE = 0.8;
    // Složení, které zůstalo nad hranicí, vyhraje, jen když jiné není
    const STARRY_COST = 100;

    // deps = { contentWords, outOfContext } z quiz-core.js
    const create = ({ contentWords, outOfContext }) => {
        // Vlastní jména uprostřed věty (ne Státní banka a podobné obecné názvy úřadů)
        const properNames = (text) => String(text || '').replace(/\[\*\*\*\]/g, ' ').split(/\s+/).slice(1)
            .filter(word => /^[„"(]?\p{Lu}\p{Ll}/u.test(word) && !/^(?:Státní|Národní|Centrální|Federální|Královsk|Republik)/u.test(word));
        // Věta, která po zakrytí nic neříká: má zakryté místo mimo podmět, nejvýš tři obsahová slova a žádné číslo ani jméno
        // („Její symbol je [***].“, „Vydává ji Státní banka [***].“, „Hlavním městem je [***].“)
        const isEmptySentence = (text) => {
            const value = String(text || '').replace(/(?<![\p{L}])ISO(?:\s+\d{4})?(?![\p{L}\d])/gu, ' ');
            if (/\d/.test(value) || properNames(value).length) return false;
            return contentWords(value).length <= (holesIn(value) ? MAX_EMPTY_WORDS : 0);
        };
        // Smysl věty stojí na větě před ní („Jeho jméno…“, „Po tomto neúspěchu…“)
        const POINTER = '(?:tento|tato|toto|tomuto|tomto|tímto|této|tuto|tohoto|těchto|těmto|těmito|tyto|tito)';
        const CONTEXT = new RegExp(`(?<![\\p{L}])(?:${POINTER}\\s+(?:\\p{Ll}+\\s+)?(?:moment|událost|období|době|roce|roku|krok|důvod|způsob|případ|proces|jev|boj|válk|bitv)\\p{L}*|téhož|tentýž|tehdy|přitom|proto(?!,? že)|(?:pod|nad|s|v|ve|na|za|před|u|od|do|po|k|z|ze|bez|pro|mezi)\\s+(?:ním|ní|něm|nim|nimi|nich|něj|ně|něho))(?![\\p{L}])`, 'iu');
        const CONTEXT_START = /^(?:naopak|ovšem|avšak|ale|tak|a tak|díky tomu|kvůli tomu|přes to|mimo to|kromě toho|navíc|poté|potom|následně|od té doby|do té doby|v té době|v tomto|v této|při tom|podobně|stejně tak|druh(?:ý|á|é) z)(?![\p{L}])/iu;
        const dependent = (text) => outOfContext.test(text) || CONTEXT.test(text) || CONTEXT_START.test(text);
        // Věta bez vlastního podmětu („Byla vydána…“, „Při hladině moře je…“) a bez zakrytého místa mluví o tom, o čem věta před ní. Když to není odpověď
        // (úvodní věta, věta začínající zakrytým názvem a věty bez podmětu za nimi), bez předchozí věty by říkala něco nepravdivého
        const NO_SUBJECT = /^(?:v|ve|na|nad|při|po|pod|od|do|z|ze|s|se|pro|za|před|mezi|podle|dle|k|ke|o|u|během|dnes|dříve|později|též|také|často|obvykle|většinou|zpravidla|přirozeně|původně|někdy|je|jsou|není|nejsou|má|bývá|jde|lze|\p{L}*(?:[aeiouyíáůě]l[aioy]?|uje|ává|ívá|ní|í))(?![\p{L}])/iu;
        const DEFINING = /^(?:jedná se|jde o|jednalo se|šlo o|to )/iu;
        const linkSubjects = (texts) => {
            let own = true;
            return texts.map((text, index) => {
                const loose = index > 0 && !text.startsWith('[***]');
                const inherits = loose && !marksIn(text) && NO_SUBJECT.test(text);
                const linked = (inherits && !own) || (loose && index > 1 && DEFINING.test(text));
                if (!inherits) own = !loose;
                return linked;
            });
        };
        // Nová věta z hloubi článku nesmí odkazovat dozadu vůbec a stojí hned za vybranou větou, nebo sama říká, o čem mluví
        const NAMING = /^(?:\[\*\*\*\]|název|jméno|označení|pojmenován)/iu;
        const LOOSE_POINTER = new RegExp(`(?<![\\p{L}])(?:${POINTER}|tak|tedy|však|tím|ten|ta|ti|ty|dále|poté|potom|později|naopak|zmíněn\\p{L}+|uveden\\p{L}+)(?![\\p{L}])`, 'iu');

        const isTelling = (text, share = READABLE_SHARE) => shareIn(text) <= share && !isEmptySentence(text)
            && (contentWords(text).length >= LEAD_WORDS || /\d/.test(text) || properNames(text).length > 0);
        const isLead = (text) => (!holesIn(text) && !isEmptySentence(text)) || isTelling(text, DEFINITION.test(text) ? DEFINITION_SHARE : LEAD_SHARE);
        // Výčet aspoň tří jmen: „Súdán, Čad, Niger“
        const isList = (text) => properNames(text).length >= LISTED_NAMES && (text.match(/\p{Lu}[\p{L}-]+(?=,| a | i )/gu) || []).length >= 2;
        const isFact = (text) => (DATED.test(text) && isTelling(text)) || (isList(text) && shareIn(text) <= LIST_SHARE);
        const describe = (entry, index, list) => {
            const names = properNames(entry.text).length;
            const holes = holesIn(entry.text);
            const numbers = (entry.text.match(/\d[\d\s,.]*/g) || []).length;
            const gain = Math.min(12, contentWords(entry.text).length) + 2.5 * Math.min(5, names) + 2 * Math.min(2, numbers);
            return { entry, index, holes: isList(entry.text) ? holes / 2 : holes, subjects: subjectsIn(entry.text), marks: marksIn(entry.text), words: wordsIn(entry.text), length: entry.text.length,
                must: Boolean(entry.shown) && (index === list.findIndex(other => other.shown) ? isLead(entry.text) : isFact(entry.text)),
                gain: (entry.shown ? gain : gain * FRESH_SHARE) + (index ? 0 : LEAD_BONUS), dependent: index > 0 && dependent(entry.text),
                usable: Boolean(entry.text) && !isEmptySentence(entry.text) && (entry.shown || (entry.fresh && !LOOSE_POINTER.test(entry.text))) };
        };
        const sum = (list, key) => list.reduce((total, part) => total + part[key], 0);
        const scoreOf = (list) => {
            const holes = sum(list, 'holes');
            return sum(list, 'gain') - HOLE_COST * holes - SUBJECT_COST * sum(list, 'subjects');
        };
        // Věty popisu s co nejlepším poměrem toho, co říkají, a zakrytých míst, nebo null (popis zůstane). pool = [{ text = zakrytá věta,
        // shown = je v dosavadním popisu, fresh = smí se nově přidat }] v pořadí článku, current = dosavadní popis, max = kratší popis pro hru
        // s časem na odpověď (quiz-core.js textMax, 0 = jen MAX_LENGTH)
        const pick = (pool, current, max = 0) => {
            const longest = max ? Math.min(max, MAX_LENGTH) : MAX_LENGTH;
            const entries = pool.slice(0, POOL);
            const linked = linkSubjects(entries.map(entry => entry.text));
            const parts = entries.map(describe).map((part, index) => ({ ...part, dependent: part.dependent || linked[index] }));
            // Slova vět, které po zakrytí nic neříkají, se do délky dosavadního popisu nepočítají: vypadnout smějí vždy
            const hollow = pool.filter(entry => entry.shown && isEmptySentence(entry.text)).reduce((total, entry) => total + wordsIn(entry.text), 0);
            const all = wordsIn(current);
            const now = { marks: marksIn(current), words: Math.max(all - hollow, Math.min(all, LEFT_WORDS)) };
            // Dvě zakrytá místa v krátkém popisu: vyměnit, jen když nic neubude
            const enough = Math.min(MIN_WORDS, now.words * (now.marks <= 2 ? 1 : KEPT_SHARE));
            const readable = shareIn(current) <= READABLE_SHARE;
            let best = null;
            let fresh = false;
            const walk = (index, chosen) => {
                if (index === parts.length) {
                    const words = sum(chosen, 'words');
                    const marks = sum(chosen, 'marks');
                    if (!chosen.length || words < enough || marks >= now.marks || marks > MAX_MARKS) return;
                    if (!chosen.some(part => part.entry.shown) && (readable || marks > 1 || sum(chosen, 'holes'))) return;
                    // Výsledek se má číst dobře, nebo mít aspoň o polovinu míst méně
                    const starry = isStarry(chosen.map(part => part.entry.text).join(' '));
                    if (starry && marks > now.marks / 2) return;
                    if (chosen.some(part => !part.entry.shown && words - part.words >= ENOUGH_WORDS)) return;
                    const score = scoreOf(chosen) - (starry ? STARRY_COST : 0);
                    if (!best || score > best.score) best = { score, chosen, starry };
                    return;
                }
                const part = parts[index];
                const last = chosen[chosen.length - 1];
                if (part.usable && (fresh || part.entry.shown) && chosen.length < MAX_SENTENCES && sum(chosen, 'length') + chosen.length + part.length <= longest && sum(chosen, 'marks') + part.marks <= MAX_MARKS
                    && (last && last.index === index - 1 ? true : !part.dependent && (part.entry.shown || NAMING.test(part.entry.text) || !chosen.length))) walk(index + 1, [...chosen, part]);
                if (!part.must) walk(index + 1, chosen);
            };
            walk(0, []);
            // Nové věty z úvodu až tehdy, když ze samých ukázaných čitelný popis složit nejde
            if (!best || best.starry) {
                fresh = true;
                walk(0, []);
            }
            return best ? best.chosen.map(part => part.entry) : null;
        };
        // Další věty pro nápovědu: ze zbytku úvodu jen čitelné, nejvýš tři do ~420 znaků
        const rest = (pool, chosen) => {
            const out = [];
            pool.slice(0, POOL).forEach((entry, index) => {
                const { text } = entry;
                if (chosen.includes(entry) || !entry.more || !text || out.length >= 3 || isEmptySentence(text) || holesIn(text) > 1 || (holesIn(text) && shareIn(text) > SHORT_SHARE)) return;
                const before = pool[index - 1];
                if (index && dependent(text) && !chosen.includes(before) && !out.includes(before)) return;
                if ([...out, entry].map(part => part.text).join(' ').length <= 420) out.push(entry);
            });
            return out;
        };
        return { isEmptySentence, isTelling, pick, rest };
    };

    // Věta rozdělená za řadovou číslovkou („na 1. | Mezinárodním sjezdu“, „5. | –10. června“, „Ivan IV. | Vasiljevič“) patří k sobě
    const joinOrdinals = (sentences) => sentences.reduce((list, sentence) => {
        const last = list[list.length - 1];
        if (last && (/(?<![\p{L}\d.,:−-])\d{1,2}\.$/u.test(last) || /^[–-]/.test(sentence) || /^(?:[\p{Lu}\[][\p{L}*\]]*\s+){1,2}[IVX]+\.$/u.test(last))) return [...list.slice(0, -1), `${last} ${sentence}`];
        return [...list, sentence];
    }, []);

    return { FROM, create, joinOrdinals, isStarry, marksIn, holesIn, wordsIn, shareIn, POOL };
});
