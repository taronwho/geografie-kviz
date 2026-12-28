// Psané odpovědi: co všechno ještě uznat a kdy říct, že je hráč blízko (docs/sovicka/156-psany-tip.md). Tři otázky nad textem hráče:
// clubMatch = klub stačí poznat podle města nebo přezdívky (Třinec, Oceláři u HC Oceláři Třinec), když ve stejném sportu nesedí na
// jiný stejně známý klub; kindMatch = otázka na druh věci (sport, veličina, studio) s odpovědí příbuzným slovem (atlet u atletiky);
// isClose = Tajemná otázka: tip sdílí výrazné slovo s názvem a zbytek na hledanou věc sedí (Česká extraliga u Extraligy ledního
// hokeje), takže nestojí pokus. Nic z toho nemění zadání ani přijímané názvy otázky, jen posouzení napsaného textu.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore);
    if (isNode) module.exports = api;
    else root.MudrlantPsanyTip = api;
})(typeof self !== 'undefined' ? self : this, (Core) => {
    'use strict';
    const { normalizeAnswer, answerWordKey, levenshtein, isNearMiss, isPartialAnswer, isKindWord, landsOf } = Core;
    const wordsOf = (text) => normalizeAnswer(text).split(' ').filter(Boolean);
    const tolerance = (word) => (/\d/.test(word) || word.length <= 4 ? 0 : word.length <= 8 ? 1 : 2);
    // Kmen slova bez koncovky a bez přípony přídavného jména: hokejová i hokeje = hokej, petřínská i Petřín = petrin, pražský i Praha = prah
    const rootsOf = (word) => {
        const key = answerWordKey(word);
        const roots = [key];
        for (const [pattern, to, min] of [[/(?:ov|in|n)$/, '', 5], [/sk$/, '', 4], [/ck$/, 'c', 4], [/zsk$/, 'h', 4]]) {
            const root = pattern.test(key) ? key.replace(pattern, to) : '';
            if (root.length >= min) roots.push(root);
        }
        return roots.filter(value => value.length >= 4);
    };
    const sameWord = (given, own) => {
        if (given === own || answerWordKey(given) === answerWordKey(own)) return true;
        if (given.length < 4 || own.length < 4) return false;
        if (levenshtein(given, own) <= tolerance(own)) return true;
        const roots = rootsOf(own);
        return rootsOf(given).some(value => roots.includes(value));
    };

    // --- Kluby ---
    // Zkratky a obecná slova klubu, která nejsou jménem; čísla (1. FC, 1905) se vynechají také
    const CLUB_TAGS = new Set(['fc', 'ac', 'as', 'sc', 'sk', 'fk', 'cf', 'ssc', 'hc', 'bk', 'bc', 'tj', 'afc', 'ca', 'cd', 'ud', 'rc', 'ks', 'kk', 'hk', 'fbc', 'mfk', 'sfc', 'fsv',
        'tsg', 'sv', 'vfb', 'vfl', 'rcd', 'acf', 'dfk', 'fa', 'pfc', 'rsc', 'ogc', 'osc', 'gnk', 'msk', 'hfk', 'skf', 'dac', 'vhk', 'lhk', 'ihc', 'sklh', 'hkm', 'nh', 'era', 'kv', 'cp', 'jk',
        'ff', 'cfc', 'bsc', 'tc', 'uc', 'ss', 'us', 'club', 'klub', 'fotbalovy', 'hokejovy', 'basketbalovy', 'sportovni', 'football', 'foot', 'ball', 'calcio', 'baloncesto', 'basketball',
        'grand', 'prix', 'engineering', 'scuderia', 'de', 'da', 'del', 'la', 'el', 'al', 'nad', 'pod', 'of', 'the', 'and', 'tym', 'team']);
    // Slova, která samotná klub neurčí (United, City, barvy) nebo je to město mnoha klubů (Praha)
    const CLUB_PLAIN = new Set(['united', 'city', 'town', 'county', 'real', 'sporting', 'union', 'rovers', 'wanderers', 'athletic', 'albion', 'golden', 'state', 'maple', 'trail', 'blue',
        'red', 'white', 'green', 'black', 'bay', 'new', 'york', 'los', 'angeles', 'san', 'stadion', 'energie', 'praha', 'praze', 'london', 'londyn', 'park', 'queens', 'west', 'forest', 'crystal', 'villa', 'aston']);
    const clubWords = (name) => wordsOf(name).filter(word => !CLUB_TAGS.has(word) && !/^\d/.test(word));
    // Přídavné jméno před dalším slovem názvu (Bílí, České, Hanácká, Havlíčkův) samo klub neurčí
    const plainClubWord = (word, name) => CLUB_PLAIN.has(word) || String(name).split(/[\s-]+/).slice(0, -1).some(own => normalizeAnswer(own) === word && /(?:[ýáéí]|ův)$/u.test(own));
    const inClub = (given, own) => given.every(word => own.some(other => other === word || answerWordKey(other) === answerWordKey(word) || (word.length >= 5 && other.length >= 5 && levenshtein(word, other) <= tolerance(other))));
    const clubMatch = (text, item, items = []) => {
        if (!item || item.c !== 'kluby' || !item.f) return false;
        const given = clubWords(text);
        const own = clubWords(item.n);
        if (!given.length || !own.length || !inClub(given, own)) return false;
        const whole = given.length === own.length;
        if (!whole && given.length === 1 && !given.some(word => word.length >= 4 && !own.some(other => plainClubWord(other, item.n) && answerWordKey(other) === answerWordKey(word)))) return false;
        // Jiný klub stejného sportu se stejným jménem nebo městem: uzná se jen známý klub, když žádný z ostatních známý není (Baník)
        const others = items.filter(other => other.c === 'kluby' && other.q !== item.q && other.f && other.f.sport === item.f.sport);
        // Přesné slovo jiného klubu není překlep (Spartak u Sparty)
        if (given.some(word => !own.includes(word) && others.some(other => clubWords(other.n).includes(word)))) return false;
        // Přesně napsané slovo (Kings) není překlep jména jiného klubu (Red Wings)
        const exact = (words) => given.every(word => words.some(other => other === word || answerWordKey(other) === answerWordKey(word)));
        const rival = exact(own) ? exact : (words) => inClub(given, words);
        const rivals = others.filter(other => rival(clubWords(other.n)) && (!whole || clubWords(other.n).length === own.length));
        return !rivals.length || (item.k === 1 && !rivals.some(other => other.k === 1));
    };

    // --- Otázky na druh věci ---
    // Další běžná slova pro sport; k tomu platí označení sportovce a jeho disciplína z dat položky (atlet, desetiboj)
    const SPORT_WORDS = {
        'atletika': ['lehká atletika', 'víceboj', 'vícebojař', 'běh', 'běhání', 'běžec', 'běžkyně', 'sprint', 'sprinter', 'sprinterka', 'maraton', 'maratonec', 'desetibojař', 'sedmibojařka', 'oštěp', 'oštěpař', 'oštěpařka', 'chůze', 'chodec'], 'lední hokej': ['hokejista'], 'automobilové závody': ['formule', 'závodník', 'závodní jezdec', 'pilot formule 1', 'auta', 'automobily'],
        'motocyklové závody': ['motocykly', 'motocyklista', 'motorkář', 'motogp'], 'cyklistika': ['kolo', 'jízda na kole'], 'plavání': ['plavec', 'plavkyně'], 'stolní tenis': ['ping pong', 'pingpong'],
        'americký fotbal': ['NFL', 'americký fotbalista'], 'smíšená bojová umění': ['bojová umění', 'UFC'], 'zápas': ['zápasení', 'řecko-římský zápas'], 'jezdectví': ['jízda na koni', 'koně', 'parkur'],
        'jachting': ['plachtění', 'jachty'], 'vzpírání': ['těžká atletika'], 'běh na lyžích': ['klasické lyžování', 'běžkař', 'běžkařka'], 'skoky na lyžích': ['skokan', 'skokanka'], 'gymnastika': ['sportovní gymnasta'],
        'veslování': ['veslo'], 'triatlon': ['triatlet'], 'judo': ['džudo'], 'ragby': ['rugbista'], 'akrobatické lyžování': ['skikros'], 'sportovní lezení': ['horolezec', 'lezec']
    };
    // Druhy otázek, u kterých stačí část názvu odpovědi (proud u elektrického proudu, Škoda u Škoda Transportation)
    const PART_TYPES = new Set(['measures', 'studio', 'maker']);
    const PART_PLAIN = new Set(['velicina', 'velikost', 'studio', 'studios', 'games', 'game', 'team', 'software', 'productions', 'entertainment', 'interactive', 'group', 'company', 'corporation',
        'industries', 'industry', 'aircraft', 'animation', 'pictures', 'letecky', 'zavod', 'sdruzeni', 'vyrobni', 'institute', 'foundation', 'research', 'transportation', 'american', 'national', 'development', 'elektricky', 'elektricka', 'magneticky']);
    const kindMatch = (text, question, item, items = []) => {
        const given = wordsOf(text);
        if (!question || !given.length) return false;
        const others = (question.choices || []).filter(choice => choice && !choice.correct).map(choice => choice.label);
        if (question.type === 'sport' && item && item.f && item.f.sport) {
            const { sport } = item.f;
            const named = (name) => { const words = wordsOf(name); return words.length === given.length && words.every((word, i) => word === given[i] || (word.length >= 5 && levenshtein(word, given[i]) <= tolerance(word)) || answerWordKey(word) === answerWordKey(given[i])); };
            const titles = new Set(items.filter(other => other.f && other.f.sport === sport && other.ty).map(other => other.ty));
            // Disciplína atletiky u sportovce jiného sportu (skok do výšky u basketbalisty) není odpověď na otázku
            const disciplines = String(item.f.disc || '').split(',').map(value => value.trim()).filter(value => value && (sport === 'atletika' || !/^(?:běh|skok |hod |vrh )|boj$/iu.test(value)));
            return !others.some(named) && [item.ty, ...titles, ...disciplines, ...(SPORT_WORDS[sport] || [])].filter(Boolean).some(named);
        }
        if (PART_TYPES.has(question.type)) {
            const inside = (name) => { const words = wordsOf(name); return given.every(word => words.some(own => own === word || answerWordKey(own) === answerWordKey(word) || (own.length >= 5 && levenshtein(own, word) <= tolerance(own)))); };
            return given.some(word => word.length >= 3 && !PART_PLAIN.has(word)) && [question.answerLabel, ...(question.accepted || [])].filter(Boolean).some(inside) && !others.some(inside);
        }
        return false;
    };

    // --- Blízko (Tajemná otázka) ---
    // Slova pro stejný druh věci: mistrovství, liga i pohár jsou soutěž, takže tip se slovem ze skupiny položky na ni sedí
    const KIND_GROUPS = [
        ['liga', 'extraliga', 'soutez', 'mistrovstvi', 'sampionat', 'pohar', 'turnaj', 'prebor'], ['reka', 'tok', 'veletok', 'ricka', 'potok'], ['hora', 'vrch', 'kopec', 'vrchol', 'stit', 'sopka', 'vulkan'],
        ['jezero', 'pleso', 'nadrz', 'prehrada', 'rybnik'], ['ostrov', 'ostrovy', 'souostrovi'], ['mesto', 'metropole', 'velkomesto'], ['zamek', 'hrad', 'palac', 'pevnost', 'tvrz', 'sidlo'],
        ['kostel', 'katedrala', 'chram', 'bazilika', 'klaster', 'kaple', 'dom'], ['most', 'lavka', 'viadukt'], ['film', 'snimek', 'serial', 'pohadka', 'animak', 'vecernicek', 'porad'], ['kniha', 'roman', 'povidka', 'novela', 'pribeh', 'dilo', 'basen', 'hra', 'drama'],
        ['pisen', 'pisnicka', 'skladba', 'opera', 'symfonie', 'album', 'singl'], ['skupina', 'kapela', 'orchestr', 'sbor'], ['bitva', 'valka', 'boj', 'povstani', 'oblehani', 'stretnuti'], ['muzeum', 'galerie'], ['socha', 'pomnik', 'pamatnik', 'sousosi'],
        ['obraz', 'malba', 'kresba', 'freska'], ['dalekohled', 'teleskop', 'observator'], ['raketa', 'druzice', 'sonda', 'satelit', 'stanice', 'lod'], ['nemoc', 'choroba', 'syndrom'], ['zakon', 'princip', 'pravidlo', 'teorie', 'veta', 'jev', 'efekt'],
        ['klub', 'tym', 'muzstvo'], ['stadion', 'hala', 'arena', 'hriste'], ['vez', 'rozhledna', 'vysilac', 'mrakodrap', 'budova', 'stavba'], ['kral', 'panovnik', 'cisar', 'vladce', 'kralovna', 'cisarovna'], ['park', 'rezervace'], ['polevka', 'jidlo', 'pokrm', 'omacka'], ['dort', 'zakusek', 'moucnik', 'kolac', 'dezert']
    ];
    // Slova bez významu pro posouzení (předložky, spojky) a stát jako takový (mistrovství republiky)
    const FILLER = new Set(['a', 'i', 'o', 'u', 'v', 've', 'z', 'ze', 's', 'se', 'k', 'ke', 'na', 'do', 'od', 'po', 'pro', 'pri', 'nad', 'pod', 'the', 'of', 'de', 'la', 'le', 'republika', 'republiky', 'republice', 'statu', 'ten', 'ta', 'to']);
    const LAND_WORDS = Core.DEMONYMS || [];
    const landWords = (item) => { const lands = item ? landsOf(item) : []; return LAND_WORDS.filter(([, land]) => lands.includes(land)).map(([stem]) => normalizeAnswer(stem)); };
    const isLandWord = (word) => LAND_WORDS.some(([stem]) => { const key = normalizeAnswer(stem); return word.startsWith(key) && word.length <= key.length + 3; });
    // Číslo nebo římská číslice v tipu (Karel V.); samotné v a i uprostřed tipu je předložka a spojka
    const numbersIn = (text) => {
        const parts = String(text).replace(/[.,]/g, ' ').trim().split(/\s+/);
        return parts.map((part, i) => ({ word: normalizeAnswer(part), upper: /^[IVXLCDM]+$/.test(part), last: i === parts.length - 1 && i > 0 }))
            .filter(({ word, upper, last }) => /\d/.test(word) || (/^[ivxlcdm]+$/.test(word) && (upper || last) && word !== 'mix' && word !== 'civil')).map(({ word }) => word);
    };
    const infoWords = (item, question) => {
        const facts = item && item.f ? Object.values(item.f).flat().filter(value => typeof value === 'string' && !/^Q\d+$/.test(value)) : [];
        return new Set([item && item.ty, item && item.d, question.kind, ...facts].filter(Boolean).flatMap(wordsOf).filter(word => word.length >= 3));
    };
    const isClose = (text, question, item = null) => {
        if (!question || question.match || question.type !== 'name') return '';
        const accepted = question.accepted || [];
        const numbers = numbersIn(text);
        if (numbers.length && !accepted.some(answer => { const own = numbersIn(answer); return numbers.every(value => own.includes(value)); })) return '';
        if (isPartialAnswer(text, question)) return 'cast';
        // Chybí jen číslo v názvu (Karel u Karla IV.): není to překlep, název není celý
        const plainText = normalizeAnswer(text);
        if (!numbers.length && accepted.some(answer => { const own = numbersIn(answer); return own.length && wordsOf(answer).filter(word => !own.includes(word)).join(' ') === plainText; })) return 'cast';
        if (isNearMiss(text, question)) return 'preklep';
        const given = wordsOf(text).filter(word => !FILLER.has(word) && !numbers.includes(word));
        if (!given.length) return '';
        const info = [...infoWords(item, question)];
        const lands = landWords(item);
        const person = Boolean(item && item.f && (item.f.born !== undefined || item.f.died !== undefined || item.sx));
        const supported = (word) => lands.some(stem => word.startsWith(stem)) || info.some(own => sameWord(word, own))
            || KIND_GROUPS.some(group => group.includes(word) && info.some(own => group.includes(own)));
        const plain = (word) => isKindWord(word) || isLandWord(word) || KIND_GROUPS.some(group => group.includes(word) && word !== 'extraliga');
        for (const answer of accepted) {
            const own = wordsOf(answer).filter(word => !FILLER.has(word));
            const names = own.filter(word => word.length >= 3 && !/^[ivxlcdm]+$|\d/.test(word));
            if (!names.length) continue;
            const shared = names.filter(word => given.some(other => sameWord(other, word)));
            const strong = shared.filter(word => word.length >= 4 && !plain(word));
            const extra = given.filter(word => !own.some(other => sameWord(word, other)));
            const odd = extra.filter(word => !supported(word));
            // Výrazné slovo názvu a zbytek tipu na hledanou věc sedí
            if (!odd.length && (strong.length || shared.length >= 2)) return 'blizko';
            // Celý název a jedno slovo navíc (Doktor Faust u Fausta), ale ne u názvu s číslem (Karel Čapek u Karla IV.) a ne u pouhého
            // příjmení nebo jména osoby (David Dvořák u Tomáše Dvořáka)
            if (!numbersIn(answer).length && (!person || names.length > 1) && shared.length === names.length && strong.length && strong.some(word => word.length >= 5) && odd.length === 1 && !isLandWord(odd[0])) return 'blizko';
        }
        return '';
    };
    // Hláška k tipu, který je blízko a nepočítá se
    const closeNotice = (text, kind) => (kind === 'preklep' ? `„${text}“ je velmi blízko, ale něco tam nesedí. Zkontroluj pravopis, tenhle tip se nepočítá.`
        : kind === 'cast' ? `„${text}“ je blízko, ale není to celý název. Zkus to znovu trochu jinak, tenhle tip se nepočítá.`
            : `„${text}“ je blízko, ale název zní jinak. Zkus to znovu trochu jinak, tenhle tip se nepočítá.`);

    return { clubMatch, kindMatch, isClose, closeNotice, clubWords, SPORT_WORDS };
});
