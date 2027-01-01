// Váhy: na levé misce je jedna věc (cíl, třeba Německo a jeho obyvatelé), její číslo je skryté. Hráč skládá na pravou misku karty se
// stejnou vlastností (jiné státy), každou nejvýš jednou, a snaží se, aby součet byl co nejblíž cíli. Čísla jsou skrytá, hráč má tři
// zkušební zvážení: váha se nakloní podle rozdílu (při skoro stejné váze se jen zachvěje). Pak potvrdí a ukážou se všechna čísla.
// Hodnotí se jen přesnost (odchylka |součet − cíl| / cíl) a výsledek se porovná s nejlepší kombinací, kterou nabízené karty dovolí.
// Váhy dne: jedno zadání denně stejné pro všechny (semínko = pražský den, pevný seznam vlastností), od 26. 12. 2026
// 8 karet jen z ručně vybraných známých věcí (vahy-zname.js), dřív 10. Volná hra: Lehká 6,
// Střední 8, Těžká 10 karet. Vlastnosti jsou jen sčítatelná čísla z dat témat (obyvatelé, rozlohy, délky, hmotnosti, kapacity, díly,
// výkon a další), roky, pořadí ani tvrdost ne. Vlastnosti, které už mají otázky Seřaď (numeric-questions.js SPECS), berou stejný výběr
// spolehlivých položek (base), ostatní mají vlastní filtr tady.
// Hrací kusy vidí hráč jako závaží s nápisem, která přetahuje na misku (v kódu se jim říká karty: cards, toggleCard).
// Čistá logika bez DOMu: generátor zadání (s jistotou dobré nejlepší kombinace a hlídáním obtížnosti), zvážení, výsledek, XP s denním
// stropem, skóre pro pořadí dne a uložený stav (mudrlant.vahy). Vykreslení a napojení na app.js přijde v dalším kroku.
// Testy: tests/vahy.test.js (na skutečných datech). Popis: docs/sovicka/64-vahy.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./numeric-questions.js') : root.MudrlantNumeric,
        isNode ? require('./vahy-zname.js') : root.MudrlantVahyZname);
    if (isNode) module.exports = api;
    else root.MudrlantVahy = api;
})(typeof self !== 'undefined' ? self : this, (core, Numeric, Zname) => {
    'use strict';
    const { shuffle, normalizeAnswer, createSeededRandom } = core;

    const KEY = 'mudrlant.vahy';
    const ART = 'vahy';
    const HISTORY_DAYS = 60;
    // Zkušební zvážení na jedno zadání
    const WEIGHINGS = 3;
    // Náklon vahadla ve stupních: kladný = pravá miska (karty) je těžší a klesá (CSS rotate(+úhel) otočí vahadlo po směru hodin).
    // Do TREMBLE odchylky se váha jen zachvěje (úhel 0), nad ní nejméně MIN_ANGLE a plynule (tanh logaritmu poměru) až k MAX_ANGLE
    const MAX_ANGLE = 18;
    const MIN_ANGLE = 1.5;
    const TREMBLE = 0.02;
    const TILT_SCALE = 0.4;
    // Kombinace s odchylkou do 5 % je „dobrá“ (hlídá obtížnost), karta sama nesmí být od cíle blíž než 25 %
    const GOOD_DEV = 0.05;
    const SINGLE_DEV = 0.25;
    // Trefa = nejlepší kombinace, nebo od ní nejvýš o 0,2 procentního bodu horší (v jednotkách skóre 20 desetin promile, stejně
    // počítá server z hodnoty pro pořadí)
    const TREFA_GAP = 0.002;
    // Bonus XP za trefu nebo za odchylku do 2 % (co je pro hráče výhodnější)
    const BONUS_DEV = 0.02;
    // Hodnocení podle toho, o kolik procentních bodů je výsledek horší než nejlepší kombinace (gap); první, kam se vejde
    const GRADES = [
        { id: 'trefa', title: 'Trefa!', gap: TREFA_GAP },
        { id: 'skoro', title: 'Skoro trefa', gap: 0.02 },
        { id: 'blizko', title: 'Blízko', gap: 0.05 },
        { id: 'odhad', title: 'Slušný odhad', gap: 0.15 },
        { id: 'priste', title: 'Příště líp', gap: Infinity }
    ];
    // XP: Váhy dne 20 XP a 10 XP navíc za trefu nebo odchylku do 2 % (jednou denně, mimo strop). Volná hra 6/8/10 XP za kolo podle
    // obtížnosti a 4 XP navíc za trefu nebo odchylku do 2 %, nejvýš 60 XP denně (jako Řazení)
    const DAILY_XP = 20;
    const DAILY_BONUS_XP = 10;
    const PRACTICE_BONUS_XP = 4;
    const DAILY_XP_CAP = 60;
    // Pořadí dne. Skóre (rankScore): odchylka hráče v desetinách promile (0,01 % = 1, strop 10000 = 100 % a víc) × 10 + počet použitých
    // zvážení (0–3), menší = lepší. Hodnota pro server (rankValue): skóre × 1000 + čas hry v sekundách (nejvýš 999), jedno celé číslo
    // 0 až 100 003 999, server řadí jen podle ní (přesnost > zvážení > čas). Varianta (rankVariant) = vlastnost a odchylka nejlepší
    // kombinace: pořadí se počítá jen mezi stejnou variantou a server z ní pozná trefu (floor(hodnota / 10000) <= nejlepší + 20)
    const RANK_DEV_CAP = 10000;
    const RANK_SECONDS_CAP = 999;
    const RANK_SCORE_MAX = RANK_DEV_CAP * 10 + WEIGHINGS;
    const RANK_VALUE_MAX = RANK_SCORE_MAX * 1000 + RANK_SECONDS_CAP;
    const RANK_VARIANT_RE = /^[a-z0-9-]{1,30}:[0-9]{1,5}$/;
    const RANK_TREFA = Math.round(TREFA_GAP * 10000);

    // Obtížnost: počet karet, jen známé položky, nejmenší poměr hodnot dvou karet (minRatio, Lehká má čísla daleko od sebe),
    // near = návnady s hodnotami blízko kartám nejlepší kombinace (Těžká), sizes = z kolika karet se skládá připravená kombinace
    // (los), good = kolik kombinací smí mít odchylku do 5 % (ani moc lehké, ani náhoda), best = nejvyšší odchylka nejlepší kombinace
    // (zkouší se postupně: nejdřív do 1 %, když se zadání nesestaví, povolí se víc)
    const LEVELS = {
        easy: { id: 'easy', title: 'Lehká', cards: 6, known: true, listed: true, minRatio: 1.3, near: false, sizes: [2, 2, 3, 3, 3, 4], good: [2, 8], best: [0.01, 0.015, 0.02], xp: 6, note: '6 závaží, čísla daleko od sebe' },
        medium: { id: 'medium', title: 'Střední', cards: 8, known: true, minRatio: 1.12, near: false, sizes: [2, 3, 3, 4, 4, 5], good: [2, 14], best: [0.01, 0.015], xp: 8, note: '8 závaží' },
        hard: { id: 'hard', title: 'Těžká', cards: 10, known: false, minRatio: 1.03, near: true, sizes: [3, 3, 4, 4, 5, 5], good: [2, 20], best: [0.01, 0.015], xp: 10, note: '10 závaží, méně známé, čísla blízko u sebe' },
        daily: { id: 'daily', title: 'Váhy dne', cards: 10, known: true, minRatio: 1.08, near: false, sizes: [2, 3, 3, 4, 4, 5], good: [2, 20], best: [0.01, 0.015], xp: 0, note: '10 závaží, stejné pro všechny' },
        // Váhy dne od 26. 12. 2026 (přání uživatele: opravdu známé věci): jen ručně vybrané položky (listed, vahy-zname.js), nikdy méně
        // známé, osm závaží a čísla dál od sebe
        zname: { id: 'zname', title: 'Váhy dne', cards: 8, known: true, listed: true, minRatio: 1.15, small: 0.25, near: false, sizes: [2, 2, 3, 3, 3, 4], good: [2, 12], best: [0.01, 0.015, 0.02], xp: 0, note: '8 závaží, stejné pro všechny' }
    };
    const LEVEL_IDS = ['easy', 'medium', 'hard'];
    // Kolik zadání (cíl a sada karet) se zkusí na jeden stupeň povolení, než se povolí další
    const ATTEMPTS = 160;

    // --- Čísla česky: mezera mezi tisíci (nedělitelná), desetinná čárka, bez koncových nul ---
    const NBSP = '\u00a0';
    const num = (value, digits = 0) => {
        const fixed = Math.abs(Number(value)).toFixed(digits);
        const [whole, part = ''] = fixed.split('.');
        const decimals = part.replace(/0+$/, '');
        const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
        const negative = Number(value) < 0 && Number(fixed) !== 0;
        return `${negative ? '−' : ''}${grouped}${decimals ? `,${decimals}` : ''}`;
    };
    // Tvar slova podle počtu (1 obyvatel, 2 obyvatelé, 5 obyvatel)
    const word = (n, one, few, many) => (n === 1 ? one : Number.isInteger(n) && n >= 2 && n <= 4 ? few : many);
    // Počty (obyvatelé, diváci, sportovci, díly): nad milion v milionech, nad miliardu v miliardách, jinak celé číslo
    const counted = (forms) => (value) => {
        if (value >= 1e9) return `${num(value / 1e9, 2)} mld. ${forms[2]}`;
        if (value >= 1e6) return `${num(value / 1e6, 1)} mil. ${forms[2]}`;
        const n = Math.round(value);
        return `${num(n)} ${word(n, ...forms)}`;
    };
    // Odchylka v procentech: pod 1 % na setiny (0,35 %), jinak na desetiny (12,5 %)
    const percentText = (dev) => {
        const value = Math.max(0, dev) * 100;
        return `${num(value, value < 1 ? 2 : 1)}${NBSP}%`;
    };
    // Přibližné hodnoty vlastních dat (vahy-zname.js): vždy s „asi“
    const about = (format) => (value) => `asi ${format(value)}`;
    const UNITS = {
        people: counted(['obyvatel', 'obyvatelé', 'obyvatel']),
        seats: counted(['divák', 'diváci', 'diváků']),
        athletes: counted(['sportovec', 'sportovci', 'sportovců']),
        episodes: counted(['díl', 'díly', 'dílů']),
        km2: (value) => `${num(value, value < 10 ? 2 : value < 100 ? 1 : 0)}${NBSP}km²`,
        km: (value) => `${num(value, value < 100 ? 1 : 0)}${NBSP}km`,
        // Metry (výšky hor a staveb, délky lodí a pravěkých tvorů): vždy v metrech
        m: (value) => `${num(value, value < 1 ? 2 : value < 100 ? 1 : 0)}${NBSP}m`,
        // Mosty a tunely: do kilometru v metrech, pak v kilometrech
        mkm: (value) => (value < 1000 ? `${num(value)}${NBSP}m` : `${num(value / 1000, 2)}${NBSP}km`),
        // Hmotnost: od tuny v tunách
        kg: (value) => (value >= 1000 ? `${num(value / 1000, 2)}${NBSP}t` : `${num(value, value < 10 ? 2 : value < 100 ? 1 : 0)}${NBSP}kg`),
        akg: about((value) => (value >= 1000 ? `${num(value / 1000, 2)}${NBSP}t` : value < 1 ? `${num(value * 1000)}${NBSP}g` : `${num(value, 1)}${NBSP}kg`)),
        adays: about(counted(['den', 'dny', 'dní'])),
        kcal: about((value) => `${num(value)}${NBSP}kcal`),
        // Relativní atomová hmotnost (u)
        u: (value) => `${num(value, value < 10 ? 3 : 2)}${NBSP}u`,
        mw: (value) => `${num(value)}${NBSP}MW`,
        // Trvání (1 rok, 2 roky, 421 let), vyrobené kusy a molární hmotnost látek
        years: counted(['rok', 'roky', 'let']),
        pieces: counted(['kus', 'kusy', 'kusů']),
        gmol: (value) => `${num(value, value < 10 ? 3 : 2)}${NBSP}g/mol`,
        // Plocha obrazů na tři platné číslice (0,0882 m², 0,424 m², 4,8 m², 67,3 m²)
        m2: (value) => `${num(value, Math.max(0, 2 - Math.floor(Math.log10(value))))}${NBSP}m²`,
        // Počet stran knih: medián vydání, proto přibližně (asi 310 stran)
        pages: (value) => `asi ${counted(['strana', 'strany', 'stran'])(value)}`,
        // Délka skladeb a alb: do hodiny v minutách a sekundách (4 min 50 s, 42 min 19 s), od hodiny v hodinách a minutách (1 h 21 min)
        duration: (value) => {
            const total = Math.round(value);
            if (total >= 3600) {
                const minutes = Math.round(total / 60);
                return [`${Math.floor(minutes / 60)}${NBSP}h`, minutes % 60 ? `${minutes % 60}${NBSP}min` : ''].filter(Boolean).join(' ');
            }
            return [total >= 60 ? `${Math.floor(total / 60)}${NBSP}min` : '', total % 60 || total < 60 ? `${total % 60}${NBSP}s` : ''].filter(Boolean).join(' ');
        }
    };

    // Krátké číslo na malé cedulce závaží: bez „asi“ a bez slova, které už říká otázka (obyvatel, diváků, stran); od milionu v milionech
    const WORD_UNITS = ['people', 'seats', 'athletes', 'episodes', 'years', 'pieces', 'pages', 'adays'];
    const shortValue = (unit, value) => {
        if (WORD_UNITS.includes(unit) || (unit === 'km2' && value >= 1e6)) {
            if (value >= 1e9) return `${num(value / 1e9, 2)}${NBSP}mld.`;
            return value >= 1e6 ? `${num(value / 1e6, 1)}${NBSP}mil.` : num(Math.round(value));
        }
        return UNITS[unit](value).replace(/^asi /, '');
    };

    // --- Vlastnosti ---
    const firstOf = (value) => (Array.isArray(value) ? value.slice(0, 2).join(', ') : value);
    // Krátký popisek pod názvem karty (země, město, rok), nikdy s hledaným číslem
    const detailOf = (...keys) => (item) => String(keys.map(key => firstOf((item.f || {})[key])).find(value => value !== undefined && value !== null && value !== '') || '');
    const countriesOf = (item, ctx) => (ctx && ctx.countries ? core.getCountryNames(item, ctx.countries).slice(0, 2).join(', ') : '');
    const yearsOf = (item) => {
        const from = (item.f || {}).y;
        const to = (item.f || {}).end;
        if (!Number.isFinite(from)) return '';
        if (!Number.isFinite(to)) return `od ${from}`;
        return to !== from ? `${from}–${to}` : String(from);
    };
    const has = (list) => (item) => list.includes(item.ty);
    // Rodiny položek, které jsou totéž nebo jedna obsahuje druhou (Starověký Řím a Římská říše, Baltské moře a Finský záliv,
    // Boeing 737 a 737 MAX): na jedné váze se nepotkají (cíl ani dvě karty z jedné rodiny). Klíč = název rodiny, hodnota = Q-id položek
    const familyOf = (groups) => {
        const byId = new Map(Object.entries(groups).flatMap(([family, ids]) => ids.map(id => [id, family])));
        return (item) => byId.get(item.q) || '';
    };
    // Položky s chybným číslem v datech (pro jednu vlastnost; jiné vlastnosti je dál berou)
    const except = (...ids) => (item) => !ids.includes(item.q);
    // Trvání státu v letech: roky v datech jsou astronomické (rok 0 = 1 př. n. l., bitva u Marathónu 490 př. n. l. je −489), takže
    // rozdíl „do − od“ je přesný počet let i přes přelom letopočtu (Římská říše −26 až 395 = 27 př. n. l. až 395 = 421 let)
    const lasted = (item) => (Number.isFinite(item.f.from) && Number.isFinite(item.f.to) ? item.f.to - item.f.from : null);
    // Národní parky na závaží zkráceně: „Národní park Šumava“ → „NP Šumava“, „Krkonošský národní park“ → „Krkonošský NP“
    const shortPark = (name) => name.replace(/^Národní park /, 'NP ').replace(/ (?:národní park|National Park)(?= \(|$)/, ' NP');
    // Dlouhé úřední názvy států běžnou zkratkou: ČSSR, ČSFR, NDR, Ruská SFSR
    const STATE_SHORT = [
        [/^Československá socialistická republika$/, 'ČSSR'], [/^Česká a Slovenská Federativní Republika$/, 'ČSFR'],
        [/^Německá demokratická republika$/, 'NDR'], [/ sovětská federativní socialistická republika$/, ' SFSR']
    ];
    const shortState = (name) => STATE_SHORT.reduce((text, [pattern, short]) => text.replace(pattern, short), name);
    // Plocha obrazu v m². Poslední večeře má v datech 700 × 880 cm (i se stěnou nad malbou), malba sama má 460 × 880 cm = 40,5 m²
    const paintingArea = (item) => (item.q === 'Q128910' ? 40.48 : item.f.m2);
    // Knihy s dvojím názvem na závaží zkráceně: „Hobit aneb Cesta tam a zase zpátky“ → „Hobit“
    const shortBook = (name) => name.replace(/ aneb .*$/, '');

    // id, téma, kategorie v datech, pole s číslem, jednotka (UNITS), krátký název, otázka (název cíle v 1. pádě: „jako Německo“),
    // base = vlastnost z numeric-questions.js SPECS se stejným výběrem spolehlivých položek, filter = vlastní výběr, detail = popisek,
    // value = odvozené číslo (jinak pole key), family = rodiny položek (familyOf), short = zkrácení názvu na závaží a v otázce,
    // target = které hodnoty smějí být cílem (u hudby alba od 50 minut).
    // Vynechané po kontrole dat (20. 12. 2026): hmotnost savců (míchané jednotky: slon indický 95, klokan obrovský 0,0008), ptáci pod
    // 1 kg (u pěvců asi desetina skutečné hmotnosti), mluvčí jazyků (míchaní rodilí a všichni mluvčí), cestující na letištích (různé
    // roky), průměry vesmírných těles (jen 41 položek, zadání se většinou nedá sestavit), olympijská zlata (malá celá čísla, moc
    // trefných kombinací), délka filmů (jen 40 až 250 minut: chybí malé i velké návnady a skoro každá dvojice je „dobrá“)
    // Vzdálenost vzduchem od středu Prahy v km (koule o poloměru 6 371 km), celé kilometry
    const fromPrague = (item) => {
        if (!Number.isFinite(item.la) || !Number.isFinite(item.lo) || item.q === 'Q1085') return null;
        const rad = (deg) => deg * Math.PI / 180;
        const [a, b] = [rad(50.088), rad(item.la)];
        const h = Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(rad(item.lo - 14.421) / 2) ** 2;
        return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)));
    };
    const czech = (item) => (item.co || []).includes('Q213');
    const lower = (name) => name.charAt(0).toLowerCase() + name.slice(1);
    const PROPS = [
        // Zeměpis
        { id: 'zemepis-stat-obyvatele', topic: 'zemepis', category: 'stat', key: 'pop', unit: 'people', base: 'zemepis-stat-obyvatele',
            title: 'Obyvatelé států', ask: (name) => `Které státy mají dohromady tolik obyvatel jako ${name}?` },
        { id: 'zemepis-stat-rozloha', topic: 'zemepis', category: 'stat', key: 'area', unit: 'km2', base: 'zemepis-stat-rozloha',
            title: 'Rozloha států', ask: (name) => `Které státy mají dohromady stejnou rozlohu jako ${name}?` },
        { id: 'zemepis-reka-delka', topic: 'zemepis', category: 'reka', key: 'len', unit: 'km', base: 'zemepis-reka-delka', detail: countriesOf,
            title: 'Délka řek', ask: (name) => `Které řeky jsou dohromady stejně dlouhé jako ${name}?` },
        { id: 'zemepis-ostrov-rozloha', topic: 'zemepis', category: 'ostrov', key: 'area', unit: 'km2', base: 'zemepis-ostrov-rozloha', detail: countriesOf,
            title: 'Rozloha ostrovů', ask: (name) => `Které ostrovy mají dohromady stejnou rozlohu jako ${name}?` },
        { id: 'zemepis-jezero-rozloha', topic: 'zemepis', category: 'jezero', key: 'area', unit: 'km2', base: 'zemepis-jezero-rozloha', detail: countriesOf,
            title: 'Rozloha jezer', ask: (name) => `Která jezera mají dohromady stejnou rozlohu jako ${name}?` },
        { id: 'zemepis-mesto-obyvatele', topic: 'zemepis', category: 'mesto', key: 'pop', unit: 'people', base: 'zemepis-mesto-obyvatele',
            title: 'Obyvatelé českých měst', ask: (name) => `Která česká města mají dohromady tolik obyvatel jako ${name}?` },
        { id: 'zemepis-hora-vyska', topic: 'zemepis', category: 'hora', key: 'elev', unit: 'm', base: 'zemepis-hora-vyska', detail: countriesOf,
            title: 'Výška hor', ask: (name) => `Které hory by postavené na sebe měřily tolik co ${name}?` },
        // Od 22. 12. 2026 (přání uživatele 20. 12. 2026: víc vlastností). Moře bez Kaspického moře (je to jezero), menší moře a zálivy
        // v rodině většího moře, jehož jsou součástí
        { id: 'zemepis-more-rozloha', topic: 'zemepis', category: 'jezero', key: 'area', unit: 'km2', detail: countriesOf,
            filter: (item) => has(['moře', 'okrajové moře', 'vnitřní moře', 'zátoka'])(item) && except('Q5484')(item),
            family: familyOf({
                stredozemni: ['Q4918', 'Q13924', 'Q34575', 'Q38882', 'Q748696', 'Q76925', 'Q201385'],
                baltske: ['Q545', 'Q14686', 'Q122574', 'Q174731', 'Q27698', 'Q5596', 'Q317006', 'Q312433'],
                severni: ['Q1693', 'Q26080', 'Q504571'], barentsovo: ['Q45823', 'Q217501'], arabske: ['Q58705', 'Q41837'],
                jihocinske: ['Q37660', 'Q131217', 'Q190128'], zlute: ['Q37960', 'Q181969'], rude: ['Q23406', 'Q81611'],
                tasmanovo: ['Q33254', 'Q54504'], mexicky: ['Q12630', 'Q1059534'], japonske: ['Q27092', 'Q494927'], mainsky: ['Q876470', 'Q181857']
            }),
            title: 'Rozloha moří a zálivů', ask: (name) => `Která moře a zálivy mají dohromady stejnou rozlohu jako ${name}?` },
        // Bez Severovýchodního Grónska (972 000 km², víc než všechny ostatní parky dohromady) a Ojcowského parku (v datech 2 146 km²,
        // ve skutečnosti 21,46 km²)
        { id: 'zemepis-np-rozloha', topic: 'zemepis', category: 'priroda', key: 'area', unit: 'km2', detail: countriesOf, short: shortPark,
            filter: (item) => has(['národní park'])(item) && except('Q309276', 'Q619007')(item),
            title: 'Rozloha národních parků', ask: (name) => `Které národní parky mají dohromady stejnou rozlohu jako ${name}?` },
        // Velká Británie 65,1 mil. jsou Anglie, Skotsko a Wales s menšími ostrovy (bez Severního Irska), od ostrova samotného asi o 1 %
        { id: 'zemepis-ostrov-obyvatele', topic: 'zemepis', category: 'ostrov', key: 'pop', unit: 'people', detail: countriesOf, filter: has(['ostrov']),
            title: 'Obyvatelé ostrovů', ask: (name) => `Které ostrovy mají dohromady tolik obyvatel jako ${name}?` },
        // Vlajky a znaky: regiony států (spolkové země, provincie, kraje). Rozloha bez Csongrád-Csanádu (v datech 426 174 km²,
        // ve skutečnosti 4 263 km²) a Ohňové země (987 168 km² i s nárokovanou Antarktidou)
        { id: 'vlajky-regiony-rozloha', topic: 'vlajky', category: 'regiony', key: 'area', unit: 'km2', detail: countriesOf, filter: except('Q193031', 'Q44832'),
            title: 'Rozloha regionů států', ask: (name) => `Které regiony mají dohromady stejnou rozlohu jako ${name}?` },
        { id: 'vlajky-regiony-obyvatele', topic: 'vlajky', category: 'regiony', key: 'pop', unit: 'people', detail: countriesOf,
            title: 'Obyvatelé regionů států', ask: (name) => `Které regiony mají dohromady tolik obyvatel jako ${name}?` },
        // Historie: trvání států minulosti (lasted), nejvýš 1 500 let a založené nejdřív roku 1000 př. n. l. (starší data jsou mlhavá:
        // Starověký Egypt, Ugarit, Asýrie; Perská říše −549 až 1979 je v datech až do konce monarchie), bez Aksumského království (počátek
        // se odhaduje od 4. století př. n. l. po 1. století n. l.). Rodiny: státy, které jsou totéž nebo jeden obsahuje druhý
        { id: 'historie-staty-trvani', topic: 'historie', category: 'rise', value: lasted, unit: 'years', detail: detailOf('cap'), short: shortState,
            filter: (item) => lasted(item) <= 1500 && item.f.from >= -1000 && except('Q139377')(item),
            family: familyOf({
                rim: ['Q1747689', 'Q201038', 'Q17167', 'Q2277', 'Q42834', 'Q12544'],
                ceskoslovensko: ['Q33946', 'Q140359', 'Q853348', 'Q1998866', 'Q1991965'],
                jugoslavie: ['Q36704', 'Q191077', 'Q15102440'], sssr: ['Q15180', 'Q2184', 'Q545205'],
                habsburkove: ['Q153136', 'Q131964', 'Q28513', 'Q699964'], nemecko: ['Q1206012', 'Q43287', 'Q41304', 'Q7318'],
                svata_rise: ['Q12548', 'Q175211'], prusko: ['Q38872', 'Q27306', 'Q153091', 'Q157367'], aragonie: ['Q204920', 'Q199442'],
                kastilie: ['Q217196', 'Q179293'], frankove: ['Q146246', 'Q31929'], sicilie: ['Q180393', 'Q173065', 'Q188586']
            }),
            title: 'Trvání států minulosti', ask: (name) => `Které státy minulosti trvaly dohromady tak dlouho jako ${name}?` },
        // Architektura
        { id: 'architektura-mrakodrapy-vyska', topic: 'architektura', category: 'mrakodrapy', key: 'h', unit: 'm', base: 'architektura-mrakodrapy-vyska', detail: detailOf('city'),
            short: (name) => name.replace('Rozhledna a televizní vysílač Praděd', 'Vysílač Praděd'),
            title: 'Výška mrakodrapů a věží', ask: (name) => `Které stavby by postavené na sebe měřily tolik co ${name}?` },
        { id: 'architektura-mosty-delka', topic: 'architektura', category: 'mosty', key: 'len', unit: 'mkm', base: 'architektura-mosty-delka', detail: detailOf('city'),
            title: 'Délka mostů a tunelů', ask: (name) => `Které mosty a tunely jsou dohromady stejně dlouhé jako ${name}?` },
        // Sport
        { id: 'sport-sportoviste-kapacita', topic: 'sport', category: 'sportoviste', key: 'capacity', unit: 'seats', base: 'sport-sportoviste-kapacita', detail: detailOf('loc', 'land'),
            title: 'Kapacita stadionů', ask: (name) => `Které stadiony a haly pojmou dohromady tolik diváků jako ${name}?` },
        { id: 'sport-olympiady-sportovci', topic: 'sport', category: 'olympiady', key: 'athletes', unit: 'athletes', detail: detailOf('host'),
            title: 'Sportovci na olympiádách', ask: (name) => `Které olympijské hry měly dohromady tolik sportovců jako ${name}?` },
        // Film
        { id: 'film-serialy-dily', topic: 'film', category: 'serialy', key: 'eps', unit: 'episodes', detail: yearsOf,
            title: 'Díly seriálů', ask: (name) => `Které seriály mají dohromady tolik dílů jako ${name}?` },
        // Umění: plocha obrazů (od 20. 12. 2026 z Wikidat, rozměry v cm i plocha), bez sérií obrazů (Výkřik, Slunečnice a Lekníny mají
        // víc verzí různé velikosti) a nad 100 m² (stropy a stěny kaplí). Popisek autor, u anonymních děl sbírka
        { id: 'umeni-obrazy-plocha', topic: 'umeni', category: 'obrazy', value: paintingArea, unit: 'm2', detail: detailOf('by', 'coll'),
            filter: (item) => item.ty !== 'série obrazů' && paintingArea(item) <= 100,
            title: 'Plocha obrazů', ask: (name) => `Které obrazy mají dohromady stejnou plochu jako ${name}?` },
        // Literatura: počet stran (medián vydání z Wikidat, proto „asi“), bez pohádek, básní a povídek. Vyřazené: Anna Kareninová (v datech
        // 390 stran, celý román má přes 800) a Don Quijote (509, oba díly mají přes 1 000). Rodina: Pán prstenů a jeho tři svazky
        { id: 'literatura-dila-strany', topic: 'literatura', category: 'dila', key: 'pages', unit: 'pages', detail: detailOf('by'), short: shortBook,
            filter: (item) => !has(['pohádka', 'báseň', 'povídka'])(item) && except('Q147787', 'Q480')(item),
            family: familyOf({ pan_prstenu: ['Q15228', 'Q208002', 'Q332388', 'Q332581'] }),
            title: 'Počet stran knih', ask: (name) => `Které knihy mají dohromady tolik stran jako ${name}?` },
        // Hudba: délka alb a písní (pevná nahrávka), jiné skladby jen s přesnou délkou nahrávky. Vážná hudba má v datech odhad zaokrouhlený
        // na půl minuty (Má vlast 80 min, Louskáček 90 min) a trvání záleží na provedení, proto ne (stejně jako opery). Vyřazené chybné
        // délky: Reputation (v datech 18 min, album má asi 56 min), Fallen a Breakaway (přes 73 min, alba mají asi 48 min), Help! (30 min
        // 45 s, album má asi 34 min) a 4′33″ (název je délka). Rodiny: album a jeho písně. Cíl jen od 50 minut: mezi písněmi (do 9 minut)
        // a alby (od 30 minut) nic není, takže kratší alba se z ostatních známých děl skoro nikdy složit nedají
        { id: 'hudba-dila-delka', topic: 'hudba', category: 'dila', key: 'sec', unit: 'duration', detail: detailOf('by'), target: (value) => value >= 3000,
            filter: (item) => (has(['album', 'píseň'])(item) || item.f.sec % 30 !== 0) && except('Q37814092', 'Q155612', 'Q1026394', 'Q201816', 'Q12030')(item),
            family: familyOf({
                thriller: ['Q44320', 'Q193319'], innuendo: ['Q210048', 'Q517591'], fame_monster: ['Q164621', 'Q153064'],
                yellow_submarine: ['Q206097', 'Q176098'], teenage_dream: ['Q186188', 'Q155586', 'Q163412', 'Q650326'],
                bollocks: ['Q457275', 'Q685575'], merry_christmas: ['Q913561', 'Q653991']
            }),
            title: 'Délka skladeb a alb', ask: (name) => `Které skladby a alba trvají dohromady tak dlouho jako ${name}?` },
        // Biologie
        { id: 'biologie-psi-hmotnost', topic: 'biologie', category: 'plemena', key: 'mass', unit: 'kg', filter: has(['psí plemeno']), detail: detailOf('land'),
            title: 'Hmotnost psů', ask: (name) => `Která psí plemena váží dohromady tolik co ${name}?` },
        { id: 'biologie-ptaci-hmotnost', topic: 'biologie', category: 'ptaci', key: 'mass', unit: 'kg', filter: (item) => item.f.mass >= 1, detail: detailOf('fam'),
            title: 'Hmotnost ptáků', ask: (name) => `Kteří ptáci váží dohromady tolik co ${name}?` },
        { id: 'biologie-pravek-delka', topic: 'biologie', category: 'pravek', key: 'len', unit: 'm',
            title: 'Délka pravěkých tvorů', ask: (name) => `Kteří pravěcí tvorové měří dohromady tolik co ${name}?` },
        { id: 'biologie-pravek-hmotnost', topic: 'biologie', category: 'pravek', key: 'mass', unit: 'kg',
            title: 'Hmotnost pravěkých tvorů', ask: (name) => `Kteří pravěcí tvorové váží dohromady tolik co ${name}?` },
        // Chemie
        { id: 'chemie-prvky-hmotnost', topic: 'chemie', category: 'prvky', key: 'ar', unit: 'u', detail: detailOf('sym'),
            title: 'Atomová hmotnost prvků', ask: (name) => `Které prvky mají dohromady stejnou atomovou hmotnost jako ${name}?` },
        // Látky do 1 000 g/mol (bez polymerů a velkých biomolekul), popisek vzorec. Hmotnosti v datech sedí se vzorci (kontrola 20. 12. 2026)
        { id: 'chemie-latky-hmotnost', topic: 'chemie', category: 'latky', key: 'molar', unit: 'gmol', detail: detailOf('formula'), filter: (item) => item.f.molar <= 1000,
            title: 'Molární hmotnost látek', ask: (name) => `Které látky mají dohromady stejnou molární hmotnost jako ${name}?` },
        // Technika
        { id: 'technika-lode-delka', topic: 'technika', category: 'lode', key: 'len', unit: 'm', base: 'technika-lode-delka', filter: (item) => item.f.len <= 500, detail: (item) => item.ty || '',
            title: 'Délka lodí', ask: (name) => `Které lodě jsou dohromady stejně dlouhé jako ${name}?` },
        { id: 'technika-elektrarny-vykon', topic: 'technika', category: 'stavby', key: 'mw', unit: 'mw', base: 'technika-elektrarny-vykon', detail: detailOf('land'),
            title: 'Výkon elektráren', ask: (name) => `Které elektrárny mají dohromady stejný výkon jako ${name}?` },
        // Vyrobené kusy, popisek rok prvního letu. Rodiny: typ a jeho verze, které se počítají do typu (737 a 737 MAX, C-130 a C-130J)
        { id: 'technika-letadla-kusy', topic: 'technika', category: 'letadla', key: 'built', unit: 'pieces', detail: detailOf('year'),
            family: familyOf({
                b737: ['Q6387', 'Q139289'], b747: ['Q179', 'Q8791'], a300: ['Q6437', 'Q6486'], a310: ['Q6471', 'Q6490'], a320: ['Q6475', 'Q6488'],
                a330: ['Q6478', 'Q21814460'], c130: ['Q182027', 'Q1187536', 'Q431231'], f15: ['Q29251', 'Q844500'], il76: ['Q142549', 'Q182617'],
                ah1: ['Q219629', 'Q2419137'], dc3: ['Q190211', 'Q714326'], dc9: ['Q221414', 'Q207400'], mig29: ['Q130681', 'Q220529'], su27: ['Q173680', 'Q459133']
            }),
            title: 'Vyrobená letadla', ask: (name) => `Kterých letadel se vyrobilo dohromady tolik kusů jako ${name}?` },
        // Od 26. 12. 2026 (přání uživatele: známé věci, které jde odhadnout). Vlastní data (own) jsou ve vahy-zname.js, z dat témat se
        // k nim nic nebere. Vzdálenosti se počítají ze souřadnic měst
        { id: 'biologie-zvirata-hmotnost', topic: 'biologie', category: 'zvirata', key: 'v', unit: 'akg', own: 'zvirata',
            title: 'Hmotnost zvířat', ask: (name) => `Která zvířata váží dohromady tolik co ${lower(name)}?` },
        { id: 'biologie-brezost-delka', topic: 'biologie', category: 'brezost', key: 'v', unit: 'adays', own: 'brezost',
            title: 'Jak dlouho se čeká mládě', ask: (name) => `Která zvířata čekají mládě dohromady tak dlouho jako ${lower(name)}?` },
        { id: 'jidlo-kalorie', topic: 'jidlo', category: 'jidlo', key: 'v', unit: 'kcal', own: 'jidlo',
            title: 'Kalorie ve 100 g', ask: (name) => `Které potraviny mají ve 100 g dohromady tolik kalorií jako ${lower(name)}?` },
        { id: 'zemepis-svet-od-prahy', topic: 'zemepis', category: 'mesto', value: fromPrague, unit: 'km', detail: countriesOf, filter: (item) => !czech(item),
            title: 'Světová města od Prahy', ask: (name) => `Která města jsou vzdušnou čarou od Prahy dohromady tak daleko jako ${name}?` },
        { id: 'zemepis-cesko-od-prahy', topic: 'zemepis', category: 'mesto', value: fromPrague, unit: 'km', filter: (item) => czech(item) && fromPrague(item) >= 15,
            title: 'Česká města od Prahy', ask: (name) => `Která města jsou vzdušnou čarou od Prahy dohromady tak daleko jako ${name}?` }
    ];
    const PROP_BY_ID = new Map(PROPS.map(prop => [prop.id, prop]));
    const TOPIC_IDS = [...new Set(PROPS.map(prop => prop.topic))];
    const propsFor = (topicId) => PROPS.filter(prop => prop.topic === topicId);
    const BASE_SPECS = Numeric && Numeric.SPECS ? new Map(Numeric.SPECS.map(spec => [spec.id, spec])) : new Map();

    // Číslo položky pro vlastnost (pole key, nebo odvozené value): jen konečné kladné číslo
    const valueOf = (prop, item) => {
        const value = item && item.f ? (prop.value ? prop.value(item) : item.f[prop.key]) : null;
        return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
    };
    const isEligible = (prop, item) => {
        if (!item || item.c !== prop.category || item.nq || valueOf(prop, item) === null) return false;
        const base = prop.base ? BASE_SPECS.get(prop.base) : null;
        if (prop.base && !(base && Numeric.isEligible(base, item))) return false;
        return !prop.filter || Boolean(prop.filter(item));
    };
    const formatValue = (prop, value) => UNITS[prop.unit](value);
    const deviation = (sum, target) => Math.abs(sum - target) / target;

    // --- Dny ---
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const dayNumber = (day) => { const [y, m, d] = String(day).split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
    const shiftDay = (day, count) => new Date((dayNumber(day) + count) * 86400000).toISOString().slice(0, 10);
    // Váhy dne: pevný seznam vlastností, den po dni dokola (den d hraje DAILY_SPECS[d mod 19]). Sousední vlastnosti jsou z různých
    // témat (i poslední a první), takže dva dny po sobě nejsou ze stejného tématu. Seznam NEMĚNIT: změnil by už hrané dny. Nové
    // vlastnosti jen jako nový seznam s dnem, od kterého platí (starší dny dál podle tohoto)
    const DAILY_SPECS = [
        'zemepis-stat-obyvatele', 'biologie-psi-hmotnost', 'architektura-mrakodrapy-vyska', 'zemepis-reka-delka', 'chemie-prvky-hmotnost', 'zemepis-ostrov-rozloha', 'sport-sportoviste-kapacita', 'biologie-pravek-delka', 'technika-lode-delka',
        'zemepis-mesto-obyvatele', 'film-serialy-dily', 'architektura-mosty-delka', 'zemepis-stat-rozloha', 'biologie-ptaci-hmotnost',
        'sport-olympiady-sportovci', 'zemepis-hora-vyska', 'technika-elektrarny-vykon', 'zemepis-jezero-rozloha', 'biologie-pravek-hmotnost'
    ];
    // Od 21. 12. 2026 (přání uživatele: okruhy co nejvíc obměňovat): každý den jiný okruh v pevném pořadí, v okruhu jeho vlastnosti
    // dokola. Okruh se tak zopakuje nejdřív po týdnu (u sedmi okruhů), dny před 21. 12. hrají dál DAILY_SPECS. Pořadí NEMĚNIT: nové
    // okruhy nebo vlastnosti jen jako nový plán s dnem, od kterého platí (dřívější dny dál podle tohoto). Platí jen 21. 12. 2026,
    // od 22. 12. další plán v DAILY_PLANS
    const DAILY_ROTATION = {
        from: '2026-12-21',
        topics: [
            ['zemepis-reka-delka', 'zemepis-stat-obyvatele', 'zemepis-ostrov-rozloha', 'zemepis-hora-vyska', 'zemepis-mesto-obyvatele', 'zemepis-jezero-rozloha', 'zemepis-stat-rozloha'],
            ['chemie-prvky-hmotnost'],
            ['biologie-psi-hmotnost', 'biologie-pravek-delka', 'biologie-ptaci-hmotnost', 'biologie-pravek-hmotnost'],
            ['architektura-mrakodrapy-vyska', 'architektura-mosty-delka'],
            ['film-serialy-dily'],
            ['sport-sportoviste-kapacita', 'sport-olympiady-sportovci'],
            ['technika-lode-delka', 'technika-elektrarny-vykon']
        ]
    };
    // Od 22. 12. 2026 (přání uživatele 20. 12. 2026: víc vlastností) dvanáct okruhů se všemi vlastnostmi včetně nových (historie,
    // vlajky, moře, národní parky, obyvatelé ostrovů, látky, letadla, obrazy, knihy, hudba). Stejný princip: každý den jiný okruh, okruh
    // se zopakuje nejdřív po dvanácti dnech, v okruhu vlastnosti dokola (u zeměpisu s deseti vlastnostmi se tak všechny vystřídají za
    // 120 dní). Okruhy kultury (umění, hudba, literatura, film, architektura) jsou ob den, mezi nimi přírodní vědy, technika, sport
    // a vlajky. Zeměpis je poslední, protože 21. 12. hraje zeměpis podle předchozího plánu. Pořadí NEMĚNIT. Nové okruhy nebo vlastnosti
    // = další plán na konci DAILY_PLANS s dnem, od kterého platí (dřívější dny dál podle dřívějšího plánu)
    const DAILY_PLANS = [DAILY_ROTATION, {
        from: '2026-12-22',
        topics: [
            ['historie-staty-trvani'],
            ['chemie-latky-hmotnost', 'chemie-prvky-hmotnost'],
            ['umeni-obrazy-plocha'],
            ['vlajky-regiony-obyvatele', 'vlajky-regiony-rozloha'],
            ['hudba-dila-delka'],
            ['biologie-pravek-delka', 'biologie-ptaci-hmotnost', 'biologie-psi-hmotnost', 'biologie-pravek-hmotnost'],
            ['literatura-dila-strany'],
            ['technika-letadla-kusy', 'technika-lode-delka', 'technika-elektrarny-vykon'],
            ['film-serialy-dily'],
            ['sport-sportoviste-kapacita', 'sport-olympiady-sportovci'],
            ['architektura-mosty-delka', 'architektura-mrakodrapy-vyska'],
            ['zemepis-ostrov-obyvatele', 'zemepis-stat-rozloha', 'zemepis-more-rozloha', 'zemepis-mesto-obyvatele', 'zemepis-np-rozloha',
                'zemepis-stat-obyvatele', 'zemepis-hora-vyska', 'zemepis-jezero-rozloha', 'zemepis-ostrov-rozloha', 'zemepis-reka-delka']
        ]
    }, {
        // Od 26. 12. 2026 (přání uživatele 25. 12. 2026: „měly by tam fakt známý věci“): jen vlastnosti, které jde odhadnout, a v nich
        // jen ručně vybrané položky (level zname). Vypadly regiony, látky, prvky, obrazy, hudba, státy minulosti, elektrárny, letadla,
        // moře, jezera, parky, obyvatelé ostrovů, stadiony a olympiády (zůstávají ve volné hře). Zeměpis je ob den, sousední dny jsou
        // vždy z jiného tématu. Cíl dne se bere z pevného pořadí (turn), takže se vrátí, až se vystřídají ostatní
        from: '2026-12-26', level: 'zname',
        topics: [
            ['biologie-zvirata-hmotnost'], ['zemepis-stat-obyvatele'], ['jidlo-kalorie'], ['zemepis-svet-od-prahy'], ['biologie-psi-hmotnost'],
            ['zemepis-reka-delka'], ['architektura-mrakodrapy-vyska', 'technika-lode-delka'], ['zemepis-stat-rozloha'], ['film-serialy-dily'], ['zemepis-cesko-od-prahy'],
            ['biologie-pravek-delka'], ['zemepis-hora-vyska'], ['literatura-dila-strany'], ['zemepis-mesto-obyvatele'], ['biologie-brezost-delka'],
            ['zemepis-ostrov-rozloha'], ['architektura-mosty-delka']
        ]
    }];
    // Plán platný v daný den (poslední, který už začal), null = dny před 21. 12. 2026 (DAILY_SPECS)
    const dailyPlan = (day) => DAILY_PLANS.filter(plan => dayNumber(plan.from) <= dayNumber(day)).pop() || null;
    // Vlastnost index-tého dne plánu: okruh index mod počet okruhů, v něm další vlastnost po každém kole okruhů
    const planSpec = (plan, index) => {
        const specs = plan.topics[index % plan.topics.length];
        return specs[Math.floor(index / plan.topics.length) % specs.length];
    };
    const dailySpecId = (day) => {
        const plan = dailyPlan(day);
        if (!plan) return DAILY_SPECS[(dayNumber(day) % DAILY_SPECS.length + DAILY_SPECS.length) % DAILY_SPECS.length];
        return planSpec(plan, dayNumber(day) - dayNumber(plan.from));
    };
    // Pořadí vlastností, které Váhy dne zkusí (první = vlastnost dne, další jen když by se zadání z dat nesestavilo). Do 21. 12. 2026
    // včetně dál DAILY_SPECS od vlastnosti dne, od dalšího plánu vlastnosti následujících dní plánu (každá jednou)
    const dailyOrder = (day) => {
        const plan = dailyPlan(day);
        if (!plan || plan === DAILY_ROTATION) {
            const start = DAILY_SPECS.indexOf(dailySpecId(day));
            return DAILY_SPECS.map((id, step) => DAILY_SPECS[(start + step) % DAILY_SPECS.length]);
        }
        const index = dayNumber(day) - dayNumber(plan.from);
        const period = plan.topics.length * Math.max(...plan.topics.map(specs => specs.length));
        return [...new Set(Array.from({ length: period }, (_, step) => planSpec(plan, index + step)))];
    };
    // Kolikátý den plánu hraje tuhle vlastnost (0 = poprvé): podle toho se od plánu 26. 12. 2026 střídají cíle
    const dailyTurn = (day, specId) => {
        const plan = dailyPlan(day);
        const index = plan ? dayNumber(day) - dayNumber(plan.from) : 0;
        const row = plan ? plan.topics.findIndex(specs => specs.includes(specId)) : 0;
        return plan ? Math.floor((index - row + plan.topics.length - 1) / plan.topics.length / plan.topics[row].length) : 0;
    };
    const dailySeed = (day, specId) => `vahy|${day}|${specId}`;

    // --- Rozbor sady karet: všechny podmnožiny (u 10 karet 1023) ---
    const popcount = (mask) => { let total = 0; for (let m = mask; m; m &= m - 1) total++; return total; };
    const picksOf = (mask, n) => { const picks = []; for (let i = 0; i < n; i++) if (mask & (1 << i)) picks.push(i); return picks; };
    // Nejlepší kombinace (nejmenší odchylka, při shodě méně karet) a počet dobrých kombinací (odchylka do 5 %)
    const analyze = (values, target) => {
        const n = values.length;
        const total = 1 << n;
        const sums = new Float64Array(total);
        let best = { mask: 0, dev: 1, size: 0 };
        let good = 0;
        for (let mask = 1; mask < total; mask++) {
            const low = mask & -mask;
            sums[mask] = sums[mask ^ low] + values[31 - Math.clz32(low)];
            const dev = deviation(sums[mask], target);
            if (dev <= GOOD_DEV) good++;
            const size = popcount(mask);
            if (dev < best.dev - 1e-12 || (Math.abs(dev - best.dev) <= 1e-12 && size < best.size)) best = { mask, dev, size };
        }
        return { best: { picks: picksOf(best.mask, n), sum: sums[best.mask], dev: best.dev }, good };
    };
    // Triviální postupy (kdyby hráč čísla znal a jen sčítal): od největší karty, dokud se vejde; od největší, když přidání přiblíží;
    // od nejmenší, dokud se vejde; všechny karty menší než cíl. Žádný nesmí dát trefu (jinak by šla nejlepší kombinace „uhodnout“)
    const greedyPicks = (values, target) => {
        const order = values.map((value, index) => index).sort((a, b) => values[b] - values[a] || a - b);
        const run = (indices, accept) => {
            let sum = 0;
            const picks = [];
            for (const index of indices) if (accept(sum, values[index])) { sum += values[index]; picks.push(index); }
            return picks.sort((a, b) => a - b);
        };
        return {
            fitFromLargest: run(order, (sum, value) => sum + value <= target),
            closerFromLargest: run(order, (sum, value) => Math.abs(sum + value - target) < Math.abs(sum - target)),
            fitFromSmallest: run([...order].reverse(), (sum, value) => sum + value <= target),
            allBelow: order.filter(index => values[index] < target).sort((a, b) => a - b)
        };
    };
    const sumOf = (values, picks) => picks.reduce((sum, index) => sum + values[index], 0);
    // Trefa ve stejných jednotkách jako server (desetiny promile): nejvýš o 20 horší než nejlepší kombinace
    const devUnits = (dev) => (Number.isFinite(dev) ? Math.min(RANK_DEV_CAP, Math.max(0, Math.round(dev * 10000))) : RANK_DEV_CAP);
    const isTrefa = (dev, bestDev) => devUnits(dev) <= devUnits(bestDev) + RANK_TREFA;

    // --- Generátor zadání ---
    const fitsRatio = (chosen, value, minRatio) => chosen.every(other => Math.max(other.v, value) >= Math.min(other.v, value) * minRatio);
    // Stejný název, nebo stejná rodina (fam, jen u vlastností s family) = na jedné váze nejvýš jednou
    const clash = (a, b) => a.key === b.key || (Boolean(a.fam) && a.fam === b.fam);
    const fitsCard = (chosen, candidate, minRatio) => !chosen.some(other => clash(other, candidate)) && fitsRatio(chosen, candidate.v, minRatio);
    // Index první položky s hodnotou aspoň value (pole seřazené vzestupně)
    const lowerBound = (sorted, value) => {
        let lo = 0;
        let hi = sorted.length;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (sorted[mid].v < value) lo = mid + 1; else hi = mid; }
        return lo;
    };
    const within = (sorted, min, max) => sorted.slice(lowerBound(sorted, min), lowerBound(sorted, max));
    const pickSize = (level, rng) => level.sizes[Math.floor(rng() * level.sizes.length)];

    // Připravená kombinace: size − 2 náhodných karet, poslední dvě se dohledají tak, aby součet byl do tol od cíle
    const solutionFor = (parts, t, size, tol, minRatio, rng) => {
        const chosen = [];
        let sum = 0;
        for (const candidate of shuffle(parts, rng)) {
            if (chosen.length >= size - 2) break;
            if (sum + candidate.v > t * 0.9 || !fitsCard(chosen, candidate, minRatio)) continue;
            chosen.push(candidate);
            sum += candidate.v;
        }
        if (chosen.length < size - 2) return null;
        const rest = t - sum;
        if (rest < t * 0.1) return null;
        const free = parts.filter(candidate => fitsCard(chosen, candidate, minRatio));
        const pairs = [];
        for (let i = 0; i < free.length && pairs.length < 40; i++) {
            const a = free[i];
            for (const b of within(free, Math.max(a.v, rest - a.v - tol * t), rest - a.v + tol * t + 1e-9)) {
                if (b === a || clash(a, b) || !fitsRatio([a], b.v, minRatio)) continue;
                pairs.push([a, b]);
                if (pairs.length >= 40) break;
            }
        }
        if (!pairs.length) return null;
        return [...chosen, ...pairs[Math.floor(rng() * pairs.length)]];
    };

    // Doplní karty ze seznamu (v náhodném pořadí) tak, aby byly různé a dost daleko od ostatních
    const fill = (cards, list, wanted, minRatio, rng) => {
        let added = 0;
        for (const candidate of shuffle(list, rng)) {
            if (added >= wanted) break;
            if (!fitsCard(cards, candidate, minRatio)) continue;
            cards.push(candidate);
            added++;
        }
        return added;
    };
    // Návnady: velká (sama přetíží), malé a střední (u Těžké s čísly blízko kartám připravené kombinace)
    const decoysFor = (cards, pool, t, level, rng) => {
        const need = level.cards - cards.length;
        const big = within(pool, t * 1.3, t * 4);
        const small = within(pool, t * 0.02, t * (level.small || 0.1));
        const mid = within(pool, t * 0.05, t * 0.72);
        let bigCount = big.length ? (level.cards >= 10 && rng() < 0.5 ? 2 : 1) : 0;
        let smallCount = level.cards >= 10 ? 2 : 1;
        if (bigCount + smallCount > need) { smallCount = Math.min(smallCount, need); bigCount = Math.max(0, need - smallCount); }
        fill(cards, big, bigCount, level.minRatio, rng);
        fill(cards, small, smallCount, level.minRatio, rng);
        if (level.near) {
            const solution = cards.slice();
            const nearness = (candidate) => Math.min(...solution.map(card => Math.abs(Math.log(candidate.v / card.v))));
            fill(cards, mid.filter(candidate => nearness(candidate) <= Math.log(1.35)), level.cards - cards.length, level.minRatio, rng);
        }
        fill(cards, mid, level.cards - cards.length, level.minRatio, rng);
        if (cards.length < level.cards) fill(cards, within(pool, t * 0.02, t * 4).filter(candidate => deviation(candidate.v, t) > SINGLE_DEV), level.cards - cards.length, level.minRatio, rng);
        return cards.length === level.cards;
    };

    // Záruky zadání: nejlepší kombinace do maxBest a z 2 až 5 karet, dobrých kombinací v rozmezí obtížnosti, žádná karta sama do 25 %
    // od cíle, triviální postupy nedají trefu a mezi kartami mimo nejlepší kombinaci je velká nebo malá návnada. null = nevyhovuje
    const checkSet = (values, t, level, maxBest) => {
        if (values.some(value => deviation(value, t) <= SINGLE_DEV)) return null;
        const result = analyze(values, t);
        const size = result.best.picks.length;
        if (result.best.dev > maxBest || size < 2 || size > 5) return null;
        if (result.good < level.good[0] || result.good > level.good[1]) return null;
        const greedy = greedyPicks(values, t);
        if (Object.values(greedy).some(picks => picks.join() === result.best.picks.join() || isTrefa(deviation(sumOf(values, picks), t), result.best.dev))) return null;
        const inBest = new Set(result.best.picks);
        if (!values.some((value, index) => !inBest.has(index) && (value > t * (1 + SINGLE_DEV) || value < t * 0.1))) return null;
        return result;
    };

    // Jedna sada karet pro vlastnost a obtížnost; null, když se z dat nesestaví
    // listed = ručně vybrané známé položky (vahy-zname.js). turn (Váhy dne od 26. 12. 2026) = kolikáté zadání vlastnosti to je: cíle jdou
    // v pevném pořadí vlastnosti po jednom a každý dostane víc pokusů, takže se stejný cíl vrátí, až se vystřídají ostatní
    const TURN_TRIES = 40;
    const isListed = (prop, item) => Boolean(prop.own) || !Zname.KNOWN[prop.id] || Zname.KNOWN[prop.id].has(item.q);
    // Kdyby cíl na řadě nevyšel, další se bere o půl seznamu dál (soused je na řadě příště, ať není dvakrát po sobě)
    const turnIndex = (turn, step, length) => (turn + step * Math.floor(length / 2) + Math.floor(step / 2)) % length;
    // Pořadí cílů Vah dne: seznam TARGETS (cíle, ke kterým se zadání opravdu dá sestavit, zamíchané), bez něj zamíchané všechny možné
    const turnTargets = (prop, targets) => {
        const byId = new Map(targets.map(entry => [entry.item.q, entry]));
        const list = (Zname.TARGETS[prop.id] || []).map(id => byId.get(id)).filter(Boolean);
        return list.length ? list : shuffle(targets, createSeededRandom(`vahy|cile|${prop.id}`));
    };
    const generate = (prop, items, level, rng, knownOnly, maxBest, turn = -1, only = '') => {
        const entries = items.filter(item => isEligible(prop, item)).map(item => ({ item, v: valueOf(prop, item), key: normalizeAnswer(item.n), fam: prop.family ? prop.family(item) : '' }));
        const cardPool = (knownOnly ? entries.filter(entry => entry.item.k === 1) : entries).sort((a, b) => a.v - b.v);
        const knownTargets = entries.filter(entry => entry.item.k === 1);
        // Cíl je vždy známá položka (když nějaké jsou), ať má hráč z čeho vycházet; musí pod sebou mít dost karet
        // Vlastnost může cíle omezit (target: u hudby alba od 50 minut, kratší se ze známých písní a alb skoro nikdy složit nedají)
        const targets = (knownTargets.length ? knownTargets : entries).filter(entry => (!prop.target || prop.target(entry.v)) && within(cardPool, entry.v * 0.05, entry.v * 0.72).length >= level.cards - 2);
        if (!targets.length) return null;
        // only = jen tenhle cíl (scripts/build-vahy-zname.js zkouší, ke kterým cílům se zadání sestaví)
        const order = only ? targets.filter(entry => entry.item.q === only) : turn >= 0 ? turnTargets(prop, targets) : shuffle(targets, rng);
        const limit = turn >= 0 ? order.length * TURN_TRIES : ATTEMPTS;
        for (let attempt = 0; attempt < limit; attempt++) {
            const target = order[turn >= 0 ? turnIndex(turn, Math.floor(attempt / TURN_TRIES), order.length) : attempt % order.length];
            const t = target.v;
            const pool = cardPool.filter(entry => entry.item.q !== target.item.q && !clash(entry, target));
            const parts = within(pool, t * 0.05, t * 0.72);
            const solution = solutionFor(parts, t, pickSize(level, rng), Math.min(0.01, maxBest), level.minRatio, rng);
            if (!solution) continue;
            const cards = solution.slice();
            if (!decoysFor(cards, pool, t, level, rng)) continue;
            const shown = shuffle(cards, rng);
            const result = checkSet(shown.map(card => card.v), t, level, maxBest);
            if (result) return { target, cards: shown, result };
        }
        return null;
    };

    // Zadání pro vlastnost a obtížnost (seed = semínko, stejné semínko a data = stejné zadání). Když se z dat nesestaví, postupně se
    // povolí: víc odchylky nejlepší kombinace, méně známé položky (eased). Vrátí kolo, nebo null
    // Položky, které do Vah nepatří, se dnem, od kterého platí (Váhy dne, které už někdo hrál, se tím nezmění): Stalinovy mrakodrapy
    // jsou sedm budov, jedna výška k nim nesedí
    // Dny před spuštěním Vah dne (20. 12. 2026) se hrají jen v archivu a nikdo je nehrál, takže vyřazené položky v nich chybí taky
    const LEFT_OUT = { Q521935: '2026-12-21' };
    const PLAYED_FROM = '2026-12-20';
    const leftOut = (item, day) => Boolean(item && LEFT_OUT[item.q]) && !(DAY.test(day) && day >= PLAYED_FROM && day < LEFT_OUT[item.q]);
    // Název na závaží: krátký obecný název (Minaret, Starý most, Národní stadion) dostane místo z plného názvu, třeba „Starý most
    // (Mostar)“. Upřesnění typu nebo čísla (řeka, ostrov, 1939, BB-63) se nepřidává, plyne z tématu; víc než tři slova jsou dost určitá.
    const nameOf = (item) => {
        const name = String(item.n || '');
        const full = /^(.*) \(([^()]+)\)$/.exec(String(item.t || ''));
        if (!full || full[1] !== name || name.split(/\s+/).length > 3) return name;
        return /^\p{Lu}/u.test(full[2]) && !/\d/.test(full[2]) ? `${name} (${full[2]})` : name;
    };
    const makeRound = ({ spec: specId, items: allItems, level: levelId = 'medium', seed = '', rng = null, ctx = null, mode = 'practice', day = '', turn = -1, only = '' }) => {
        const prop = PROP_BY_ID.get(specId);
        const level = LEVELS[levelId] || LEVELS.medium;
        if (!prop || !Array.isArray(allItems)) return null;
        const items = (prop.own ? Zname.OWN[prop.own] : allItems).filter(item => !leftOut(item, day));
        const usedSeed = seed || `vahy|${specId}|${level.id}`;
        const random = rng || createSeededRandom(usedSeed);
        const picked = level.listed && Zname.KNOWN[prop.id] ? items.filter(item => isListed(prop, item)) : null;
        const tries = (picked ? level.best.map(maxBest => ({ known: true, maxBest, from: picked })) : []);
        const fixed = tries.length;
        if (!fixed || level.id !== 'zname') tries.push(...level.best.map(maxBest => ({ known: level.known, maxBest })));
        if (level.known && level.id !== 'zname') tries.push(...level.best.map(maxBest => ({ known: false, maxBest })));
        // Název na závaží a v otázce (u národních parků a dlouhých úředních názvů států zkrácený, short)
        const nameFor = (item) => (prop.short ? prop.short(nameOf(item)) : nameOf(item));
        for (const [index, attempt] of tries.entries()) {
            const made = generate(prop, attempt.from || items, level, random, attempt.known, attempt.maxBest, turn, only);
            if (!made) continue;
            // Popisek, který jen opakuje název (Stadion Wembley, Wembley), se vynechá; krátké značky (S u Síry) zůstanou
            const detailFor = (item) => {
                const text = String((prop.detail ? prop.detail(item, ctx) : '') || '');
                return text && (text.length < 4 || !normalizeAnswer(nameFor(item)).includes(normalizeAnswer(text))) ? text : '';
            };
            const card = (entry) => ({ id: entry.item.q, name: nameFor(entry.item), detail: detailFor(entry.item), value: entry.v, label: formatValue(prop, entry.v), short: shortValue(prop.unit, entry.v), known: entry.item.k === 1 });
            const { best, good } = made.result;
            return {
                v: 1, mode, day, seed: usedSeed, level: level.id, topic: prop.topic, spec: prop.id, unit: prop.unit, eased: index > 0,
                title: prop.title, question: prop.ask(nameFor(made.target.item)),
                target: card(made.target), cards: made.cards.map(card),
                best: { picks: best.picks, sum: best.sum, dev: best.dev, label: formatValue(prop, best.sum) }, good,
                pan: [], weighings: [], ms: 0, done: false, result: null
            };
        }
        return null;
    };

    // Váhy dne: stejné pro všechny (semínko = den a vlastnost, karet podle plánu); položky tak, jak byly v ten den (core.itemsAsOf).
    // loadItems(téma) → { items, ctx } (v aplikaci z loadTopic). Když by se vlastnost dne z dat nesestavila, vezme se další z dailyOrder
    // Vlastní data (zvířata, březost, jídlo) žádné téma nestahují
    const itemsFor = (prop, loadItems) => (prop.own ? { items: [], ctx: null } : loadItems(prop.topic));
    const dailyLevel = (day) => LEVELS[(dailyPlan(day) || {}).level] || LEVELS.daily;
    const dailyRound = (day, loadItems) => {
        const order = dailyOrder(day);
        const plan = dailyPlan(day);
        const level = (plan && plan.level) || 'daily';
        return (async () => {
            for (const specId of order) {
                const prop = PROP_BY_ID.get(specId);
                if (!prop) continue;
                const { items, ctx } = await itemsFor(prop, loadItems);
                const dayItems = core.itemsAsOf ? core.itemsAsOf(items, day) : items;
                const round = makeRound({ spec: specId, items: dayItems, level, seed: dailySeed(day, specId), ctx, mode: 'daily', day, turn: level === 'zname' ? dailyTurn(day, specId) : -1 });
                if (round) return round;
            }
            return null;
        })();
    };
    // Vlastnost pro volnou hru: daná (spec), nebo náhodná z tématu. Všechna témata (topic 'mix'): nejdřív se losuje téma, všechna
    // mají stejnou šanci (zeměpis má dvanáct vlastností, film jednu). avoid = vlastnost minulého kola: téma (u jednoho tématu
    // vlastnost) se nezopakuje dvakrát po sobě, pokud je z čeho vybírat (přání uživatele 25. 12. 2026)
    const pickSpec = ({ topic = 'mix', spec = '', avoid = '' } = {}, rng = Math.random) => {
        if (PROP_BY_ID.has(spec)) return spec;
        const pick = (list, skip) => { const fresh = list.filter(one => one !== skip); const from = fresh.length ? fresh : list; return from[Math.floor(rng() * from.length)]; };
        const before = PROP_BY_ID.get(avoid);
        const from = topic && topic !== 'mix' && propsFor(topic).length ? topic : pick(TOPIC_IDS.filter(id => propsFor(id).length), before && before.topic);
        return pick(propsFor(from), before).id;
    };
    // Semínko volné hry (uloží se s rozehranou hrou: ze stejného semínka a dat vznikne stejné zadání)
    const practiceSeed = (rng = Math.random) => `vahy|volna|${Date.now().toString(36)}|${Math.floor(rng() * 1e9).toString(36)}`;
    const practiceRound = ({ topic = 'mix', spec = '', level = 'medium', seed = '', avoid = '', loadItems, day = '' }) => {
        const usedSeed = seed || practiceSeed();
        const specId = pickSpec({ topic, spec, avoid }, createSeededRandom(`${usedSeed}|vlastnost`));
        return (async () => {
            const { items, ctx } = await itemsFor(PROP_BY_ID.get(specId), loadItems);
            return makeRound({ spec: specId, items, level: LEVEL_IDS.includes(level) ? level : 'medium', seed: usedSeed, ctx, mode: 'practice', day });
        })();
    };

    // --- Hra: karty na misce, zvážení, potvrzení ---
    const panSum = (round, pan = round.pan) => pan.reduce((sum, index) => sum + round.cards[index].value, 0);
    const validIndex = (round, index) => Number.isInteger(index) && index >= 0 && index < round.cards.length;
    // Klepnutí na kartu: na misku, nebo z ní dolů (pořadí na misce = pořadí přidání)
    const toggleCard = (round, index) => {
        if (round.done || !validIndex(round, index)) return round;
        const pan = round.pan.includes(index) ? round.pan.filter(other => other !== index) : [...round.pan, index];
        return { ...round, pan };
    };
    const addCard = (round, index) => (round.pan.includes(index) ? round : toggleCard(round, index));
    const removeCard = (round, index) => (round.pan.includes(index) ? toggleCard(round, index) : round);
    const clearPan = (round) => (round.done ? round : { ...round, pan: [] });
    const weighingsLeft = (round) => Math.max(0, WEIGHINGS - round.weighings.length);
    const canWeigh = (round) => !round.done && weighingsLeft(round) > 0;
    const samePan = (a, b) => a.length === b.length && [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();
    // Stejná miska jako při posledním zvážení (UI může tlačítko Zvážit ztlumit, ať hráč zvážení nepromarní)
    const sameAsLastWeighing = (round) => round.weighings.length > 0 && samePan(round.pan, round.weighings[round.weighings.length - 1].pan);

    // Náklon pro součet na pravé misce a cíl na levé: angle ve stupních (kladný = karty těžší), tremble = skoro stejně (pod 2 %),
    // side = 'right' | 'left' | 'even'. Prázdná miska: plný náklon doleva
    const tilt = (sum, target) => {
        if (!(sum > 0)) return { angle: -MAX_ANGLE, tremble: false, side: 'left' };
        if (deviation(sum, target) < TREMBLE) return { angle: 0, tremble: true, side: 'even' };
        const x = Math.log(sum / target);
        const size = MIN_ANGLE + (MAX_ANGLE - MIN_ANGLE) * Math.tanh(Math.max(0, Math.abs(x) - Math.log(1 + TREMBLE)) / TILT_SCALE);
        return { angle: Math.round(Math.sign(x) * size * 100) / 100, tremble: false, side: x > 0 ? 'right' : 'left' };
    };
    // Zkušební zvážení toho, co je právě na misce (i prázdné); nejvýš třikrát. Vrátí { round, tilt }, nebo null (už nejde)
    const weigh = (round) => {
        if (!canWeigh(round)) return null;
        const result = tilt(panSum(round), round.target.value);
        const entry = { pan: [...round.pan], angle: result.angle, tremble: result.tremble };
        return { round: { ...round, weighings: [...round.weighings, entry] }, tilt: result };
    };

    // Hodnocení vůči nejlepší kombinaci: trefa = stejné karty, nebo nejvýš o 0,2 procentního bodu horší (v jednotkách skóre),
    // ostatní stupně podle toho, o kolik procentních bodů je výsledek horší
    const gradeOf = (dev, bestDev, sameAsBest = false) => {
        if (sameAsBest || isTrefa(dev, bestDev)) return GRADES[0];
        const gap = Math.max(0, dev - bestDev);
        return GRADES.slice(1).find(grade => gap <= grade.gap + 1e-12) || GRADES[GRADES.length - 1];
    };
    const GRADE_BY_ID = new Map(GRADES.map(grade => [grade.id, grade]));
    // Skóre pro pořadí dne (menší = lepší): odchylka hráče v desetinách promile se stropem × 10 + počet zvážení (0–3)
    const rankScore = (dev, weighings) => devUnits(dev) * 10 + Math.min(WEIGHINGS, Math.max(0, Math.floor(Number(weighings) || 0)));
    const decodeRankScore = (score) => ({ dev: Math.floor(score / 10) / 10000, weighings: score % 10 });
    // Hodnota pro server: skóre × 1000 + čas v sekundách (nejvýš 999)
    const rankValue = (score, ms) => {
        const seconds = Math.min(RANK_SECONDS_CAP, Math.max(0, Math.round((Number(ms) || 0) / 1000)));
        return Math.min(RANK_SCORE_MAX, Math.max(0, Math.floor(Number(score) || 0))) * 1000 + seconds;
    };
    const decodeRankValue = (value) => {
        const score = Math.floor(value / 1000);
        return { ...decodeRankScore(score), seconds: value % 1000 };
    };
    // Varianta pořadí: vlastnost a odchylka nejlepší kombinace v desetinách promile („zemepis-stat-obyvatele:37“)
    const rankVariant = (specId, bestDev) => `${specId}:${devUnits(bestDev)}`;

    // Potvrzení: miska je výsledek, ukážou se čísla. result: karty, součet, odchylka hráče a nejlepší kombinace, hodnocení, bonus,
    // zvážení, čas, skóre, hodnota a varianta pro pořadí
    const confirm = (round, ms = round.ms) => {
        if (round.done) return round;
        const picks = [...round.pan].sort((a, b) => a - b);
        const sum = panSum(round);
        const dev = sum > 0 ? deviation(sum, round.target.value) : 1;
        const bestDev = round.best.dev;
        const grade = gradeOf(dev, bestDev, picks.length > 0 && picks.join() === round.best.picks.join());
        const trefa = grade.id === 'trefa';
        const time = Math.max(0, Math.round(Number(ms) || 0));
        const score = rankScore(dev, round.weighings.length);
        const result = {
            picks, sum, label: formatValue(PROP_BY_ID.get(round.spec), sum), dev, bestDev, gap: Math.max(0, dev - bestDev),
            grade: grade.id, gradeTitle: grade.title, trefa, bonus: trefa || dev <= BONUS_DEV + 1e-12,
            weighings: round.weighings.length, ms: time, score, value: rankValue(score, time), variant: rankVariant(round.spec, bestDev)
        };
        return { ...round, ms: time, done: true, result };
    };
    // Čas hry v ms (UI počítá čas na obrazovce hry a přičítá ho i po obnovení rozehrané hry)
    const setTime = (round, ms) => ({ ...round, ms: Math.max(0, Math.round(Number(ms) || 0)) });

    // --- Uložený stav: dnešní XP volné hry, Váhy dne (historie 60 dní), rozehraná hra, počty a poslední výběr ---
    const count = (value, max = 1e7) => (Number.isFinite(value) && value > 0 ? Math.min(max, Math.floor(value)) : 0);
    const fraction = (value) => (Number.isFinite(value) && value >= 0 ? Math.min(100, Math.round(value * 1e6) / 1e6) : null);
    const indexList = (list, max = 10) => (Array.isArray(list) ? [...new Set(list.filter(index => Number.isInteger(index) && index >= 0 && index < max))] : []);
    const parsePlay = (play) => {
        if (!play || typeof play !== 'object' || !PROP_BY_ID.has(play.spec) || typeof play.seed !== 'string' || !play.seed) return null;
        if (!['daily', 'practice'].includes(play.mode) || (play.mode === 'daily' && !DAY.test(play.day))) return null;
        const weighings = Array.isArray(play.weighings) ? play.weighings.slice(0, WEIGHINGS).filter(entry => entry && typeof entry === 'object')
            .map(entry => ({ pan: indexList(entry.pan), angle: Number.isFinite(entry.angle) ? Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, entry.angle)) : 0, tremble: Boolean(entry.tremble) })) : [];
        return {
            mode: play.mode, day: DAY.test(play.day) ? play.day : '', seed: play.seed.slice(0, 120), spec: play.spec,
            level: LEVELS[play.level] ? play.level : 'medium', target: String(play.target || ''), cards: Array.isArray(play.cards) ? play.cards.slice(0, 10).map(String) : [],
            pan: indexList(play.pan), weighings, ms: count(play.ms, 864e5)
        };
    };
    const parse = (raw) => {
        const data = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
        const daily = {};
        for (const [day, entry] of Object.entries(data.daily && typeof data.daily === 'object' ? data.daily : {})) {
            if (!DAY.test(day) || !entry || typeof entry !== 'object' || fraction(entry.dev) === null) continue;
            const weighings = Math.min(WEIGHINGS, count(entry.weighings));
            daily[day] = {
                dev: fraction(entry.dev), bestDev: fraction(entry.bestDev) ?? 0, weighings, ms: count(entry.ms, 864e5),
                score: rankScore(fraction(entry.dev), weighings), grade: GRADE_BY_ID.has(entry.grade) ? entry.grade : 'priste', spec: PROP_BY_ID.has(entry.spec) ? entry.spec : '',
                picks: indexList(entry.picks).sort((a, b) => a - b)
            };
        }
        const last = data.last && typeof data.last === 'object' ? data.last : {};
        return {
            v: 1, day: typeof data.day === 'string' && DAY.test(data.day) ? data.day : '', xp: count(data.xp, 100000),
            games: count(data.games), trefy: count(data.trefy), daily, play: parsePlay(data.play),
            last: {
                topic: last.topic === 'mix' || TOPIC_IDS.includes(last.topic) ? last.topic : 'mix',
                // Vlastnost jen k vybranému tématu: do 25. 12. 2026 se sem ukládala i právě dohraná a Všechna témata pak hrála pořád totéž
                spec: PROP_BY_ID.has(last.spec) && PROP_BY_ID.get(last.spec).topic === last.topic ? last.spec : '',
                level: LEVEL_IDS.includes(last.level) ? last.level : 'medium'
            }
        };
    };
    const forDay = (state, day) => (state.day === day ? state : { ...state, day, xp: 0 });
    const xpLeftToday = (state, day) => Math.max(0, DAILY_XP_CAP - forDay(state, day).xp);
    const dailyDone = (state, day) => state.daily[day] || null;
    // Série Vah dne: dny v řadě končící dneškem (nebo včerejškem, když dnešní ještě nehrál)
    const dailyStreak = (state, day) => {
        let cursor = state.daily[day] ? day : shiftDay(day, -1);
        let streak = 0;
        while (state.daily[cursor] && streak < HISTORY_DAYS) { streak++; cursor = shiftDay(cursor, -1); }
        return streak;
    };
    // Rozehraná hra (odchod z obrazovky ani zavření aplikace ji nezahodí): semínko, karty a co je na misce, zvážení, čas
    const savePlay = (state, round) => (round.done ? { ...state, play: null } : {
        ...state,
        play: {
            mode: round.mode, day: round.day, seed: round.seed, spec: round.spec, level: round.level, target: round.target.id,
            cards: round.cards.map(card => card.id), pan: [...round.pan], weighings: round.weighings.map(entry => ({ ...entry, pan: [...entry.pan] })), ms: round.ms
        }
    });
    const clearPlay = (state) => ({ ...state, play: null });
    // Uložená rozehraná hra do kola: jen když sedí semínko, cíl a karty (zadání ze stejných dat); jinak vrátí kolo beze změny
    const playFits = (play, round) => Boolean(play && round) && play.seed === round.seed && play.spec === round.spec && play.mode === round.mode
        && play.target === round.target.id && play.cards.join('|') === round.cards.map(card => card.id).join('|');
    const restorePlay = (state, round) => {
        const play = state.play;
        if (!playFits(play, round)) return round;
        const n = round.cards.length;
        const pan = play.pan.filter(index => index < n);
        const weighings = play.weighings.map(entry => ({ ...entry, pan: entry.pan.filter(index => index < n) }));
        return { ...round, pan, weighings, ms: play.ms };
    };
    // Obnovení rozehrané hry po zavření: Váhy dne podle dne, volná hra ze semínka. null = nic k obnovení, jiný den, nebo se data změnila
    const resumeRound = (state, loadItems, today) => {
        const play = state.play;
        if (!play || (play.mode === 'daily' && play.day !== today)) return Promise.resolve(null);
        const made = play.mode === 'daily'
            ? dailyRound(today, loadItems)
            : (async () => {
                const { items, ctx } = await itemsFor(PROP_BY_ID.get(play.spec), loadItems);
                return makeRound({ spec: play.spec, items, level: play.level, seed: play.seed, ctx, mode: 'practice', day: play.day });
            })();
        return made.then(round => (playFits(play, round) ? restorePlay(state, round) : null));
    };

    // Hotové Váhy dne znovu (otevření po dohrání): stejné kolo (dailyRound) s kartami, které hráč dal na misku, a s výsledkem.
    // Zvážení se pamatují jen počtem. null = záznam k tomuto kolu nepatří (jiná vlastnost nebo karty mimo kolo)
    const doneRound = (entry, round) => {
        if (!entry || !round || entry.spec !== round.spec || entry.picks.some(index => index >= round.cards.length)) return null;
        const weighings = Array.from({ length: entry.weighings }, () => ({ pan: [], angle: 0, tremble: false }));
        return confirm({ ...round, pan: [...entry.picks], weighings }, entry.ms);
    };
    // Varianta pořadí z uloženého záznamu dne (vlastnost a odchylka nejlepší kombinace)
    const entryVariant = (entry) => rankVariant(entry.spec, entry.bestDev);

    const xpPart = (label, xp) => ({ label, xp });
    // Dohraná hra (po confirm): zapíše počty, Váhy dne a dnešní XP. Vrátí nový stav a XP s rozpisem ({ total, parts, note } jako Řazení)
    const finish = (stateInput, round, day) => {
        const state = forDay(parse(stateInput), day);
        const result = round.result;
        if (!round.done || !result) return { state, xp: { total: 0, parts: [], note: '' } };
        const base = { ...state, games: state.games + 1, trefy: state.trefy + (result.trefa ? 1 : 0), play: null };
        const bonusLabel = result.trefa ? 'za trefu' : 'za odchylku do 2 %';
        if (round.mode === 'daily') {
            if (state.daily[round.day]) return { state: { ...state, play: null }, xp: { total: 0, parts: [], note: '' } };
            const daily = {
                ...state.daily,
                [round.day]: { dev: fraction(result.dev), bestDev: fraction(result.bestDev), weighings: result.weighings, ms: result.ms, score: result.score, grade: result.grade, spec: round.spec, picks: [...result.picks] }
            };
            for (const key of Object.keys(daily)) if (dayNumber(key) < dayNumber(day) - HISTORY_DAYS) delete daily[key];
            const parts = [xpPart('za Váhy dne', DAILY_XP), ...(result.bonus ? [xpPart(bonusLabel, DAILY_BONUS_XP)] : [])];
            return { state: { ...base, daily }, xp: { total: parts.reduce((sum, part) => sum + part.xp, 0), parts, note: '' } };
        }
        const level = LEVELS[round.level] || LEVELS.medium;
        const room = Math.max(0, DAILY_XP_CAP - state.xp);
        const earnedParts = [xpPart(`za kolo (${level.title})`, level.xp), ...(result.bonus ? [xpPart(bonusLabel, PRACTICE_BONUS_XP)] : [])];
        const earned = earnedParts.reduce((sum, part) => sum + part.xp, 0);
        let left = room;
        const parts = [];
        for (const part of earnedParts) {
            const paid = Math.min(part.xp, left);
            if (paid > 0) parts.push(xpPart(paid < part.xp ? `${part.label} (dnešní strop ${DAILY_XP_CAP} XP)` : part.label, paid));
            left -= paid;
        }
        const paid = room - left;
        const note = earned > paid ? (paid > 0 ? `Dnešní strop ${DAILY_XP_CAP} XP za volné Váhy je naplněný.` : `Dnešní strop ${DAILY_XP_CAP} XP za volné Váhy je vyčerpaný, hrát můžeš dál pro radost.`) : '';
        return { state: { ...base, xp: state.xp + paid, last: { ...base.last, level: level.id } }, xp: { total: paid, parts, note } };
    };

    // Řádek Vah dne na záložce Dnes: new = ještě nehráno (vlastnost dne), progress = rozehráno, done = hotovo (hodnocení a odchylka)
    const homeView = (state, day) => {
        const prop = PROP_BY_ID.get(dailySpecId(day));
        const what = prop ? prop.title : 'Váhy dne';
        const done = dailyDone(state, day);
        const streak = dailyStreak(state, day);
        const series = streak > 1 ? `, série ${streak} dní` : '';
        if (done) {
            const grade = GRADE_BY_ID.get(done.grade) || GRADES[GRADES.length - 1];
            return { status: 'done', text: `${grade.title} · odchylka ${percentText(done.dev)}`, short: grade.title, cta: 'Ukázat', label: `Váhy dne: hotovo, ${grade.title}, odchylka ${percentText(done.dev)}${series}. Ukázat výsledek` };
        }
        const play = state.play && state.play.mode === 'daily' && state.play.day === day ? state.play : null;
        if (play) {
            const left = WEIGHINGS - play.weighings.length;
            return { status: 'progress', text: `Rozehráno · zbývá ${left} ${word(left, 'zvážení', 'zvážení', 'zvážení')}`, short: 'Rozehráno', cta: 'Hrát dál', label: `Váhy dne: rozehráno (${what}), zbývají ${left} zkušební zvážení. Hrát dál` };
        }
        return { status: 'new', text: what, short: `${dailyLevel(day).cards} závaží`, cta: 'Hrát', label: `Váhy dne: ${what}. Vyrovnej váhu závažími, stejné pro všechny${series}. Hrát` };
    };

    return {
        KEY, ART, HISTORY_DAYS, WEIGHINGS, MAX_ANGLE, MIN_ANGLE, TREMBLE, GOOD_DEV, SINGLE_DEV, TREFA_GAP, BONUS_DEV, GRADES, LEVELS, LEVEL_IDS,
        DAILY_XP, DAILY_BONUS_XP, PRACTICE_BONUS_XP, DAILY_XP_CAP, RANK_DEV_CAP, RANK_SECONDS_CAP, RANK_SCORE_MAX, RANK_VALUE_MAX, RANK_VARIANT_RE,
        DAILY_SPECS, DAILY_ROTATION, DAILY_PLANS, PROPS, PROP_BY_ID, TOPIC_IDS, UNITS,
        num, percentText, formatValue, shortValue, isListed, itemsOf: (prop, items) => (prop.own ? Zname.OWN[prop.own] : items), dailyLevel, dailyTurn, propsFor, valueOf, isEligible, nameOf, LEFT_OUT, deviation, analyze, greedyPicks, sumOf, isTrefa,
        dailySpecId, dailyPlan, dailyOrder, dailySeed, makeRound, dailyRound, pickSpec, practiceSeed, practiceRound,
        panSum, toggleCard, addCard, removeCard, clearPan, weighingsLeft, canWeigh, sameAsLastWeighing, tilt, weigh,
        gradeOf, rankScore, decodeRankScore, rankValue, decodeRankValue, rankVariant, confirm, setTime,
        parse, forDay, xpLeftToday, dailyDone, dailyStreak, savePlay, clearPlay, restorePlay, resumeRound, doneRound, entryVariant, finish, homeView
    };
});
