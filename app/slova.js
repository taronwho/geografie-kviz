// Sprostá slova ve jménech, která vidí ostatní hráči (docs/sovicka/99-sprosta-slova.md): jméno tvora, přezdívka a název skupiny.
// Slova.bad(text) = true, když v textu je vyloženě sprosté české, slovenské nebo nejhorší anglické slovo. Mírná slova (debil, hajzl,
// prdelka, hovínko) projdou. Stejné rozhodnutí dělá databáze (slova_spatne v bloku 102 supabase/schema.sql), aplikaci tak nejde obejít.
// Seznamy níž jsou v obou souborech znak po znaku stejné a hlídá to tests/slova.test.js: při změně uprav aplikaci, databázi i test.
//
// Jak to rozhoduje:
// 1. Text se převede na malá písmena bez háčků a čárek, i a y je totéž, v a w také. Opakovaná písmena se spojí.
// 2. Číslice se zkusí jako písmena (0 = o, 1 = i, 3 = e, 4 = a, 5 = s, 7 = t) i jako mezery.
// 3. Zkusí se i slova rozdělená velkým písmenem uprostřed, jednotlivá písmena oddělená mezerou nebo tečkou a celý text dohromady.
// 4. Kde se nevinné slovo skládá ze stejných písmen, je mezi výjimkami. Kontrola se hádá podle celých slov, ne podle kousků uvnitř:
//    jinak by neprošla Kapička, Opičák, Sekunda ani Smrdutka.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantSlova = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Písmena s háčkem a čárkou: malá, velká a jejich základ
    const LOW = 'áàâäãåąăčćçďđéèêëęěíìîïĺľłňńñóòôöõőøŕřšśșťțúùûüűůýÿžźż';
    const UP = 'ÁÀÂÄÃÅĄĂČĆÇĎĐÉÈÊËĘĚÍÌÎÏĹĽŁŇŃÑÓÒÔÖÕŐØŔŘŠŚȘŤȚÚÙÛÜŰŮÝŸŽŹŻ';
    const BASE = 'aaaaaaaacccddeeeeeeiiiilllnnnooooooorrsssttuuuuuuyyzzz';

    // Kořeny jsou bez háčků, y je psané jako i, w jako v a zdvojená písmena jednou.
    // ANY = stačí kousek slova, WORD = celé slovo s koncovkou, VERB = totéž, ale i po předponě START, TWIN = slova, u kterých zdvojené
    // písmeno mění význam (jinak by neprošel Niger ani fagot).
    const ANY = 'kurv|kokot|zmrd|fuck|cocksuck';
    const WORD = 'kund(?:a|e|i|o|u|ou|am|ami|ach|ick[aeiou]|icek)'
        + '|curak(?:a|e|i|o|u|em|um|ov[a-z]*)?|curac(?:i|ek|k[a-z]*|in[a-z]*|sk[a-z]*)'
        + '|(?:do|na|vi|za)?pic(?:a|e|i|o|u|am|ami|ach|us[a-z]*|k[aieou]|ovin[a-z]*|ifuk[a-z]*)|(?:na|vi|za)picen[a-z]*'
        + '|chuj(?:a|e|i|u|em|ov[a-z]*|ak)?'
        + '|hovn(?:o[a-z]*|a|e|u|em|ous)'
        + '|buzerant?[a-z]*|buzn(?:a|e|i|o|ou)'
        + '|cunts?|bitch(?:es|i)?|(?:bul)?shit(?:s|i|head|hole)?|dickheads?';
    const START = 'do|na|ne|ob|od|o|pod|po|pre|pri|pro|roz|u|vi|v|za|z';
    const VERB = 'mrd(?:a[a-z]*|k[aieou]|n[a-z]*)'
        + '|jeb(?:a[ckmlnt][a-z]*|n[a-z]*|en[a-z]*|em|es|e|o|u|k[aiou]|l[aio]?)'
        + '|pizd[a-z]*'
        + '|srac(?:i|e|u|em|um|ek|k[a-z]*|sk[a-z]*)?|sra(?:t|n[aeio]|nej|nec[a-z]*|l[aio]?)'
        + '|suk(?:at|ac|am|as|ani|ane|anim|ej)'
        + '|chca(?:n|t|l)[a-z]*'
        + '|prdel(?:e|i|ich|ma)?';
    const TWIN = 'nig{2,}(?:er|ers|a|as|az)|fag{2,}ots?|as{2,}holes?';
    // Nevinná slova přesně tak, jak se píšou (malými písmeny s háčky)
    const FREE = 'píc[eií]|píck[ay]|pica pica|pico|dopico|picky|fučk[aouyeů][a-zýáéíů]*|sukač[a-z]*|sukan[ýáé]|kokotic[a-z]*|kokotsk[ou]|kokotek|kokotkov[áé]|jebá[čl]ek|jebá[čl]kov[áé]'
        + '|gorskokotarsk[a-zýáéí]*|kurvat[uú]r[a-z]*|kurvahošigutntag|hovno hoří|(?:shopping and|norman) fucking';

    const swap = (text, from, to) => { let out = ''; for (const ch of text) { const at = from.indexOf(ch); out += at < 0 ? ch : to[at]; } return out; };
    const AZ = 'abcdefghijklmnopqrstuvwxyz';
    const freeRe = new RegExp(`(^|[^a-z${LOW}])(?:${FREE})(?![a-z${LOW}])`, 'g');
    const partRe = new RegExp(ANY);
    const WHOLE = `(?:super|mega|ultra)?(?:${WORD}|(?:${START}){0,2}(?:${VERB}))`;
    const wordRe = new RegExp(`(?:^| )${WHOLE}(?: |$)`);
    const twinRe = new RegExp(`(?:^| )(?:${TWIN})(?: |$)`);
    const splitRe = new RegExp(`([a-z${LOW}])([A-Z${UP}])`, 'g');
    const wholeRe = new RegExp(`^(?:${WHOLE}|(?:${ANY})[a-z]{0,3})$`);

    const bad = (text) => {
        const raw = String(text === null || text === undefined ? '' : text).normalize('NFC').replace(/[\u0300-\u036f]/g, '');
        const split = raw.replace(splitRe, '$1 $2');
        for (const form of split === raw ? [raw] : [raw, split]) {
            const plain = swap(swap(form, UP + AZ.toUpperCase(), LOW + AZ).replace(freeRe, '$1 '), LOW, BASE);
            for (const [from, to] of [['013457@$', 'oieastas'], ['', '']]) {
                const twin = swap(swap(plain, from, to), 'yw', 'iv').replace(/[^a-z]+/g, ' ').trim();
                const line = twin.replace(/([a-z])\1+/g, '$1');
                if (twinRe.test(twin) || partRe.test(line) || wordRe.test(line)) return true;
                // Písmena po jednom či po dvou („k u r a“) a krátký text dohromady („ku ra“)
                const words = line.split(' ');
                let run = '';
                let count = 0;
                for (const word of [...words, '']) {
                    if (word && word.length <= 2) { run += word; count++; continue; }
                    if (count >= 3 && wholeRe.test(run.replace(/([a-z])\1+/g, '$1'))) return true;
                    run = ''; count = 0;
                }
                // Iniciála a příjmení (J. Eben) ani Náš ráček se neskládají
                const whole = words.join('');
                if (words.length > 1 && whole.length < 9 && wholeRe.test(whole) && (partRe.test(whole) || (words[0].length > 1 && !whole.includes('sra')))) return true;
            }
        }
        return false;
    };
    // Hláška pro okna: stejná jako z databáze
    const MESSAGE = 'Tohle jméno použít nejde.';
    return { LOW, UP, BASE, ANY, WORD, START, VERB, TWIN, FREE, MESSAGE, bad };
});
