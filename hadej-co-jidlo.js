// Hádej, co jsem: otázky o jídle a pití (část hadej-co.js, od hádanky dne 28. 12. 2026, ve volné hře a v archivu hned).
// Hlášení hráče 27. 12. 2026: u Svíčkové na smetaně došly po Z Česka? Ano otázky za bod a nabídka chtěla 3 body za Zemi původu, i když ji hráč
// už znal. Slaná jídla měla jen dvě levné otázky, které něco rozlišily, ostatní okruhy jich mají 4 až 13. Přibyly otázky za bod na to, co do jídla
// patří, jak a kdy se jí, u sýrů, nápojů a alkoholu na jejich vlastnosti, a dvě navádějící: z čeho hlavně je a jak se připravuje.
// Odpovědi jsou ručně sepsané v scripts/hadej-co-jidlo.mjs (zapíše je do data/hadej-co.json). BOTH = někdy ano, někdy ne (podle receptu).
// Test: tests/hadej-co-jidlo.test.js. Popis: docs/sovicka/146-hadej-co-jidlo.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory();
    if (isNode) module.exports = api;
    else root.MudrlantHadejCoJidlo = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';

    const QUESTIONS_V6_FROM = '2026-12-28';
    const BOTH = 'j';
    const RECIPE = 'Někdy ano, záleží na receptu.';

    // Otázky ano a ne (1 bod): [text, krátký štítek, co odpovědět při BOTH]
    const YES_NO = {
        // Slaná jídla
        maso: ['Patří do tebe maso?', 'Maso?', RECIPE],
        rybaVe: ['Patří do tebe ryby nebo mořské plody?', 'Ryby?', RECIPE],
        testo: ['Patří do tebe těsto, chléb, těstoviny nebo nudle?', 'Těsto, těstoviny?', 'Někdy ano, třeba jako příloha.'],
        ryzeVe: ['Patří do tebe rýže?', 'Rýže?', RECIPE],
        bramboryVe: ['Patří do tebe brambory?', 'Brambory?', RECIPE],
        syrVe: ['Patří do tebe sýr?', 'Sýr uvnitř?', RECIPE],
        vejceVe: ['Patří do tebe vejce?', 'Vejce?', RECIPE],
        rajcata: ['Patří do tebe rajčata?', 'Rajčata?', RECIPE],
        zeli: ['Patří do tebe zelí?', 'Zelí?', RECIPE],
        omacka: ['Jsi omáčka, dip nebo pomazánka?', 'Omáčka, dip?', 'Zčásti, omáčka ke mně patří.'],
        polevka: ['Jsi polévka?', 'Polévka?'],
        knedlik: ['Jíme tě v Česku s knedlíkem?', 'S knedlíkem?', 'Někdy ano, častěji s jinou přílohou.'],
        ruce: ['Jíme tě hlavně rukama?', 'Jí se rukama?', 'Někdy ano, někdy příborem nebo hůlkami.'],
        teple: ['Podáváš se za tepla?', 'Teplé?', 'Podávám se teplé i studené.'],
        smazene: ['Smažíš se?', 'Smažené?', 'Někdy ano, záleží na přípravě.'],
        palive: ['Býváš pálivé jídlo?', 'Pálivé?', 'Někdy ano, někdy jen jemně kořeněné.'],
        // Pečivo a sladkosti
        sladkeP: ['Chutnáš sladce?', 'Sladké?', 'Někdy ano, někdy ne.'],
        cokolada: ['Patří do tebe čokoláda nebo kakao?', 'Čokoláda?', RECIPE],
        kremVe: ['Patří do tebe krém, šlehačka nebo pudink?', 'Krém, šlehačka?', RECIPE],
        orechyVe: ['Patří do tebe ořechy nebo mandle?', 'Ořechy, mandle?', RECIPE],
        ovoceVe: ['Patří do tebe ovoce, rozinky nebo marmeláda?', 'Ovoce, marmeláda?', RECIPE],
        kynute: ['Jsi z kynutého těsta?', 'Kynuté těsto?', RECIPE],
        studene: ['Podáváš se studené z lednice nebo mrazáku?', 'Studené?', 'Někdy ano, někdy ne.'],
        vanoce: ['Patříš k Vánocům?', 'K Vánocům?'],
        dorticek: ['Jsi dort, řez nebo zákusek?', 'Dort, zákusek?', 'Dá se to tak říct, ale spíš jsem dezert nebo moučník.'],
        // Sýry
        plisen: ['Máš ušlechtilou plíseň?', 'Plíseň?', 'Jen trochu na povrchu.'],
        modraPlisen: ['Máš uvnitř modrou nebo zelenou plíseň?', 'Modrá plíseň?'],
        strouhat: ['Dáš se dobře nastrouhat?', 'Na strouhání?', 'Někdy ano, někdy ne.'],
        diry: ['Máš v sobě velké díry?', 'Velké díry?', 'Díry mám, ale malé nebo jen někdy.'],
        mazat: ['Dáš se namazat na chléb?', 'Na mazání?', 'Někdy ano, když jsem hodně zralý nebo rozmačkaný.'],
        zapach: ['Proslavil tě silný zápach?', 'Silný zápach?', 'Trochu, voním výrazně.'],
        udit: ['Udí tě lidé kouřem?', 'Uzený?', 'Někdy ano, někdy ne.'],
        cerstvy: ['Jsi čerstvý sýr, který nemusí zrát?', 'Čerstvý?', 'Někdy ano, někdy ne.'],
        pizza: ['Dáváme tě často na pizzu?', 'Na pizzu?', 'Občas ano.'],
        // Nápoje bez alkoholu
        kavaVe: ['Jsi z kávy?', 'Káva?'],
        cajVe: ['Jsi z čaje?', 'Čaj?'],
        mlekoVe: ['Patří do tebe mléko nebo jogurt?', 'Mléko?', 'Někdy ano, někdy ne.'],
        bublinky: ['Máš bublinky?', 'Bublinky?'],
        sladkeN: ['Patří do tebe cukr?', 'Cukr?', 'Někdy ano, podle chuti.'],
        kofein: ['Povzbudíš kofeinem?', 'Kofein?', 'Jen trochu, nebo podle receptu.'],
        zelene: ['Je do tebe potřeba zelený čaj?', 'Zelený čaj?', 'Někdy ano, někdy ne.'],
        // Alkohol
        michane: ['Jsi míchaný nápoj, tedy koktejl?', 'Koktejl?'],
        hrozny: ['Jsi z vinných hroznů?', 'Z hroznů?', 'Jen zčásti nebo někdy.'],
        silne: ['Máš aspoň 35 procent alkoholu?', 'Přes 35 % alkoholu?', 'Někdy ano, někdy ne.'],
        byliny: ['Patří do tebe bylinky nebo anýz, kmín či jalovec?', 'Bylinky?', RECIPE],
        ovoceZ: ['Jsi z ovoce?', 'Z ovoce?', 'Jen zčásti nebo někdy.'],
        rumVe: ['Je v tobě rum?', 'Rum?'],
        ciry: ['Býváš průhledný jako voda?', 'Průhledný?', 'Někdy ano, někdy ne.'],
        sladkeA: ['Chutnáš hodně sladce?', 'Sladké?', 'Někdy ano, někdy ne.']
    };
    // Navádějící (3 body)
    const WORDS = {
        surovina: ['Z čeho hlavně jsi?', 'Hlavní surovina', (v) => `Hlavně ${v}.`],
        priprava: ['Jak tě lidé připravují?', 'Příprava', (v) => String(v)]
    };
    const IDS = [...Object.keys(WORDS), ...Object.keys(YES_NO)];
    const SHORT = Object.fromEntries([...Object.entries(YES_NO), ...Object.entries(WORDS)].map(([id, def]) => [id, def[1]]));
    const questions = (yesNo) => ({
        ...Object.fromEntries(Object.entries(YES_NO).map(([id, [text, , both]]) => [id, { tier: 1, text, fmt: (v) => (v === BOTH && both ? both : yesNo(v)) }])),
        ...Object.fromEntries(Object.entries(WORDS).map(([id, [text, , fmt]]) => [id, { tier: 2, text, fmt }]))
    });
    // Otázky druhu (KINDS[druh].qs3)
    const BY_KIND = {
        pokrm: ['maso', 'teple', 'testo', 'ruce', 'omacka', 'polevka', 'smazene', 'rajcata', 'syrVe', 'vejceVe', 'bramboryVe', 'rybaVe', 'ryzeVe', 'zeli', 'knedlik', 'palive', 'surovina', 'priprava'],
        sladkost: ['kynute', 'dorticek', 'sladkeP', 'kremVe', 'cokolada', 'ovoceVe', 'orechyVe', 'smazene', 'studene', 'vanoce', 'surovina', 'priprava'],
        syr: ['strouhat', 'cerstvy', 'mazat', 'zapach', 'plisen', 'modraPlisen', 'pizza', 'udit', 'diry'],
        napoj: ['cajVe', 'kavaVe', 'mlekoVe', 'teple', 'bublinky', 'sladkeN', 'kofein', 'zelene', 'surovina', 'priprava'],
        alkohol: ['michane', 'silne', 'ovoceZ', 'hrozny', 'byliny', 'bublinky', 'sladkeA', 'ciry', 'rumVe', 'surovina', 'priprava']
    };

    // Co z odpovědi o jídle plyne: [otázka, hodnota, { otázka: hodnota }]. Test ověří každý závěr na všech jídlech.
    const FOLLOWS = [
        ['modraPlisen', 1, { plisen: 1 }], ['plisen', 0, { modraPlisen: 0 }],
        ['polevka', 1, { druhJidla: 'polévka', omacka: 0, ruce: 0, smazene: 0 }], ['omacka', 1, { druhJidla: 'omáčka', polevka: 0, ruce: 0, smazene: 0 }],
        ['druhJidla', 'polévka', { polevka: 1, omacka: 0 }], ['druhJidla', 'omáčka', { omacka: 1, polevka: 0 }], ['druhJidla', 'těstoviny', { testo: 1, omacka: 0, polevka: 0 }],
        ['druhJidla', 'salát', { omacka: 0, polevka: 0 }],
        ['zelene', 1, { cajVe: 1 }], ['cajVe', 0, { zelene: 0 }], ['cajVe', 1, { kavaVe: 0, druhJidla: 'čaj', kofein: 1, surovina: 'z čajových lístků' }],
        ['kavaVe', 1, { cajVe: 0, zelene: 0, druhJidla: 'kávový nápoj', kofein: 1, surovina: 'z kávových zrn' }],
        ['druhJidla', 'čaj', { cajVe: 1 }], ['druhJidla', 'kávový nápoj', { kavaVe: 1 }], ['druhJidla', 'nealkoholický nápoj', { cajVe: 0, kavaVe: 0, bublinky: 1 }], ['druhJidla', 'mléčný nápoj', { cajVe: 0, kavaVe: 0 }],
        ['michane', 1, { druhJidla: 'koktejl' }], ['druhJidla', 'koktejl', { michane: 1 }], ['druhJidla', 'víno', { michane: 0, hrozny: 1, ovoceZ: 1, silne: 0, rumVe: 0 }],
        ['druhJidla', 'pivo', { michane: 0, bublinky: 1, silne: 0, rumVe: 0, hrozny: 0 }], ['druhJidla', 'likér', { michane: 0, bublinky: 0, rumVe: 0, hrozny: 0 }], ['druhJidla', 'destilát', { michane: 0, bublinky: 0 }],
        ['hrozny', 1, { ovoceZ: 1 }], ['ovoceZ', 0, { hrozny: 0 }],
        ['surovina', 'z ryb nebo mořských plodů', { rybaVe: 1 }], ['surovina', 'ze sýra', { syrVe: 1 }], ['surovina', 'z vajec', { vejceVe: 1 }], ['surovina', 'z těstovin nebo nudlí', { testo: 1 }],
        ['surovina', 'z kávových zrn', { kavaVe: 1 }], ['surovina', 'z čajových lístků', { cajVe: 1 }], ['surovina', 'z vinných hroznů', { hrozny: 1 }],
        ['surovina', 'z brambor', { bramboryVe: 1 }],
        ...['z hovězího masa', 'z vepřového masa', 'z telecího masa', 'z drůbežího masa', 'z jehněčího nebo skopového masa'].map(value => ['surovina', value, { maso: 1 }]),
        ['priprava', 'Smaží mě.', { smazene: 1 }], ['priprava', 'Zmrazí mě.', { studene: 1 }],
        ['priprava', 'Destilují mě.', { michane: 0, bublinky: 0 }]
    ];
    const rule = (val, put) => { for (const [id, value, out] of FOLLOWS) if (val(id) === value) for (const [other, answer] of Object.entries(out)) put(other, answer); };

    return { QUESTIONS_V6_FROM, BOTH, IDS, YES_NO, WORDS, SHORT, BY_KIND, FOLLOWS, questions, rule };
});
