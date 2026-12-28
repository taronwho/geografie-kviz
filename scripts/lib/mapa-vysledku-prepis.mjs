// Přepis cizích zeměpisných jmen do češtiny pro mapu ve výsledku (scripts/build-mapa-vysledku.mjs): Natural Earth česká jména nemá.
// Místo, které hra nezná (data/zemepis.json a další), se přepíše podle pravidel české transkripce: ruština a ukrajinština z azbuky,
// čínština z pinyinu, japonština z Hepburnova přepisu, arabština, perština a indické jazyky z anglického přepisu.
// Čisté funkce, testy v tests/mapa-vysledku.test.js.

const cap = (word) => word.charAt(0).toUpperCase() + word.slice(1);
// Každé slovo (i po spojovníku) velkým písmenem, malé předložky zůstanou
const capAll = (text) => text.replace(/(^|[\s-])(\p{Ll})/gu, (_, before, letter) => before + letter.toUpperCase()).replace(/([-\s])(Na|E|I|Al|El|An|Az|As|At|Ath|Et)(?=[-\s])/g, (_, before, word) => before + word.toLowerCase());

const RU = { а: 'a', б: 'b', в: 'v', г: 'g', ґ: 'g', д: 'd', ж: 'ž', з: 'z', и: 'i', й: 'j', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'ch', ц: 'c', ч: 'č', ш: 'š', щ: 'šč', ы: 'y', э: 'e', ў: 'u', і: 'i', ө: 'ö', ү: 'ü' };
const UK = { ...RU, г: 'h', и: 'y', е: 'e' };
const SOFT = { д: 'ď', т: 'ť', н: 'ň' };
const IOTED = { е: 'e', є: 'e', ё: 'o', ю: 'u', я: 'a', ї: 'i' };
const VOWELS = 'аеёиоуыэюяіїє';
export const fromCyrillic = (text, { ukrainian = false } = {}) => {
    const table = ukrainian ? UK : RU;
    const convert = (word) => {
        let out = '';
        for (let i = 0; i < word.length; i++) {
            const letter = word[i], previous = word[i - 1] || '', next = word[i + 1] || '';
            if (letter === 'ь') { out += next && 'еёюя'.includes(next) ? '' : SOFT[previous] ? 'ʹ' : ''; continue; }
            if (letter === 'ъ' || letter === '’' || letter === '\'') continue;
            if (ukrainian && letter === 'е') { out += 'e'; continue; }
            if (IOTED[letter]) {
                const fresh = !previous || VOWELS.includes(previous) || 'ьъ’\''.includes(previous) || letter === 'ї';
                if (fresh) out += `j${IOTED[letter]}`;
                else if (letter === 'е' || letter === 'є') out += SOFT[previous] ? 'ě' : 'e';
                else if (SOFT[previous]) out += `ʹ${IOTED[letter]}`;
                else if (letter === 'ё' && 'жчшщ'.includes(previous)) out += 'o';
                else out += `j${IOTED[letter]}`;
                continue;
            }
            out += table[letter] === undefined ? letter : table[letter];
        }
        // Měkké ď, ť, ň: znak ʹ se spojí s předchozí souhláskou
        return out.replace(/dʹ/g, 'ď').replace(/tʹ/g, 'ť').replace(/nʹ/g, 'ň').replace(/ʹ/g, '');
    };
    return capAll(text.toLowerCase().split(/([\s-]+)/).map(part => /^[\s-]*$/.test(part) ? part : convert(part)).join(''));
};

// Ruská a běloruská jména v anglickém přepisu (řeky mají ve zdroji jen ten): „Bol’shaya Laba“ → „Bolšaja Laba“
export const fromRussianLatin = (text) => {
    let out = text.toLowerCase().replace(/[`'‘]/g, '’');
    out = out.replace(/shch/g, 'šč').replace(/zh/g, 'ž').replace(/kh/g, '\u0001').replace(/ch/g, 'č').replace(/sh/g, 'š').replace(/ts/g, 'c').replace(/\u0001/g, 'ch');
    // Koncovky -yy, -iy, -oy; y před samohláskou nebo po ní je j
    out = out.replace(/yy(?=$|[\s-])/g, 'yj').replace(/iy(?=$|[\s-])/g, 'ij').replace(/([bcdfghklmnprstvzčšž])ye/g, '$1e').replace(/([aeiou])y/g, '$1j').replace(/y(?=[aeiou])/g, 'j').replace(/ё|ë/g, 'jo');
    out = out.replace(/t’/g, 'ť').replace(/d’/g, 'ď').replace(/n’/g, 'ň').replace(/’/g, '');
    return capAll(out);
};

// Pinyin → česká transkripce po slabikách („Shenzhen“ → „Šen-čen“). Název, který se na čínské slabiky nerozloží (ujgurské,
// tibetské a mongolské názvy), zůstane, jak je.
const INITIALS = { b: 'p', p: 'pch', m: 'm', f: 'f', d: 't', t: 'tch', n: 'n', l: 'l', g: 'k', k: 'kch', h: 'ch', j: 'ť', q: 'čch', x: 's', zh: 'č', ch: 'čch', sh: 'š', r: 'ž', z: 'c', c: 'cch', s: 's' };
const FINALS = { a: 'a', o: 'o', e: 'e', ai: 'aj', ei: 'ej', ao: 'ao', ou: 'ou', an: 'an', en: 'en', ang: 'ang', eng: 'eng', ong: 'ung', i: 'i', ia: 'ia', ie: 'ie', iao: 'iao', iu: 'iou', ian: 'ien', in: 'in', iang: 'iang', ing: 'ing', iong: 'iung', u: 'u', ua: 'ua', uo: 'uo', uai: 'uaj', ui: 'uej', uan: 'uan', un: 'un', uang: 'uang', ü: 'ü', üe: 'üe' };
const J_FINALS = { u: 'ü', ue: 'üe', uan: 'üan', un: 'ün' };
const Y_SYLLABLES = { yi: 'i', ya: 'ja', yo: 'jo', ye: 'jie', yao: 'jao', you: 'jou', yan: 'jen', yin: 'jin', yang: 'jang', ying: 'jing', yong: 'jung', yu: 'jü', yue: 'jüe', yuan: 'jüan', yun: 'jün', er: 'er', a: 'a', ai: 'aj', an: 'an', ang: 'ang', ao: 'ao', e: 'e', en: 'en', ou: 'ou' };
const SYLLABLES = new Map(Object.entries(Y_SYLLABLES));
for (const [final, czech] of Object.entries({ a: 'a', o: 'o', ai: 'aj', ei: 'ej', an: 'an', en: 'en', ang: 'ang', eng: 'eng', u: 'u' })) SYLLABLES.set(`w${final}`, `w${czech}`);
for (const [initial, czech] of Object.entries(INITIALS)) {
    const palatal = ['j', 'q', 'x'].includes(initial);
    const hissing = ['zh', 'ch', 'sh', 'r', 'z', 'c', 's'].includes(initial);
    for (const [final, sound] of Object.entries(FINALS)) {
        if (palatal && !final.startsWith('i')) continue;
        if (hissing && final.startsWith('i') && final !== 'i') continue;
        SYLLABLES.set(initial + final, czech + (hissing && final === 'i' ? '’' : sound));
    }
    if (palatal) for (const [final, sound] of Object.entries(J_FINALS)) SYLLABLES.set(initial + final, czech + sound);
}
SYLLABLES.set('lü', 'lü');
const splitPinyin = (word, first = true) => {
    if (!word) return [];
    for (let length = Math.min(6, word.length); length > 0; length--) {
        const syllable = word.slice(0, length);
        // Slabika začínající samohláskou uvnitř slova by v pinyinu měla před sebou apostrof
        if (!SYLLABLES.has(syllable) || (!first && /^[aeo]/.test(syllable))) continue;
        const rest = splitPinyin(word.slice(length), false);
        if (rest) return [syllable, ...rest];
    }
    return null;
};
export const fromPinyin = (text) => {
    const words = text.normalize('NFC').replace(/[āáǎà]/g, 'a').replace(/[ēéěè]/g, 'e').replace(/[īíǐì]/g, 'i').replace(/[ōóǒò]/g, 'o').replace(/[ūúǔù]/g, 'u').split(/[\s-]+/);
    const out = [];
    for (const word of words) {
        const parts = [];
        for (const piece of word.toLowerCase().split(/['’‘]/)) {
            const syllables = splitPinyin(piece);
            if (!syllables) return null;
            parts.push(...syllables.map(syllable => SYLLABLES.get(syllable)));
        }
        out.push(cap(parts.join('-')));
    }
    return out.join(' ');
};

export const fromHepburn = (text) => capAll(text.toLowerCase()
    .replace(/[ōô]/g, 'ó').replace(/[ūû]/g, 'ú').replace(/-?(shi|ken)$/, (all) => all.startsWith('-') ? '' : all)
    .replace(/tch|cch/g, 'čč').replace(/ssh/g, 'šš').replace(/tts/g, 'cc').replace(/ch/g, 'č').replace(/sh/g, 'š').replace(/ts/g, 'c').replace(/j/g, 'dž').replace(/y/g, 'j'));

// Anglický přepis arabštiny, perštiny a indických jazyků. india: kh, ch a gh jsou přídechové hlásky (Khammam, Čirala)
export const fromEnglish = (text, { india = false } = {}) => {
    let out = text.toLowerCase().replace(/[‘’'`]/g, '').replace(/^(?:al|el|ad|ed|ar|as|ash|at|ath|az|an|en)[\s-]+(?=\p{L}{3})/u, '');
    out = out.replace(/j/g, '\u0002').replace(/aa/g, 'á').replace(/ee/g, 'í').replace(/oo/g, 'ú').replace(/iyah?(?=$|[\s-])/g, 'íja').replace(/aw(?![aeiou])/g, 'au').replace(/(\p{L})ah(?=$|[\s-])/gu, '$1a');
    if (!india) out = out.replace(/kh/g, '\u0001').replace(/ai(?![aeiou])/g, 'aj');
    out = out.replace(/ch/g, 'č').replace(/sh/g, 'š').replace(/zh/g, 'ž').replace(/\u0001/g, 'ch').replace(/dh(?=[aeiou])/g, india ? 'dh' : 'd').replace(/q/g, 'k').replace(/(\p{L})y(?=$|[\s-])/gu, (_, before) => 'aeou'.includes(before) ? `${before}j` : `${before}i`)
        .replace(/([^aeiou\s-])y(?![aeiou])/g, '$1i').replace(/y/g, 'j').replace(/\u0002/g, 'dž').replace(/w/g, 'v');
    return capAll(out);
};

// Jen latinka (s diakritikou), číslice a běžná interpunkce – nic jiného se na mapu nesmí dostat
export const isLatin = (text) => /^[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]+$/u.test(text) && /\p{Script=Latin}/u.test(text);
