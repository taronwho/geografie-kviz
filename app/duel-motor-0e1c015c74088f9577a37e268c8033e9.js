// Karetní duel, balík pro server (motor). Vyrobil ho scripts/duel-motor.js ze souborů aplikace, needituje se.
// ===== quiz-core.js =====
(function (root) { root.MudrlantCore = { createSeededRandom: (seedText) => {
        let state = 2166136261;
        for (let i = 0; i < seedText.length; i++) state = Math.imul(state ^ seedText.charCodeAt(i), 16777619);
        state >>>= 0;
        return () => {
            state = (state + 0x6D2B79F5) >>> 0;
            let t = state;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    } }; })(typeof self !== 'undefined' ? self : this);
// ===== duel-katalog.js =====
// Karetní duel: katalog karet a pravidla v číslech (docs/sovicka/85-karetni-duel.md, oddíly 85.0, 85.2, 85.16, 85.18, 85.25 a 85.27).
// Čistá data bez DOMu a sítě, čte je engine (duel.js), stavění balíčku (duel-balicek.js), boti (duel-boti.js) a napojení na Hnízdo
// (duel-hnizdo.js). Síla se nikde neukládá, vždy se spočítá z druhu a dat tvora, takže čísla jde kdykoli vyladit (85.11).
// - SPECIES: všech 120 druhů z Hnízda (nest.js SPECIES): skupina g, vzácnost t (B běžný, V vzácný, S super vzácný, L legendární),
//   cena c (lucerny), útok a, výdrž h, vlastnosti kw a schopnost ab z talentu (název schopnosti = název talentu, Nest.TALENTS).
//   Čísla z ladění 22. 12. 2026 (85.25), doladěno skutečným enginem a botem (změny a výsledky v 85.25).
// - GROUPS a lov podle skupin (varianta B z 85.18), lov podle druhů (ab.hunt) a pověsti bájných (ab.preyTo).
// - OTHERS: Pomůcky, Prostředí a Lsti (85.16, ceny se doladí po prvním zkoušení uživatelem). EGGS: karty vajec (85.34).
// - BOTS: šest lesních soupeřů a tři roboti (85.23).
// - RULES: všechna čísla pravidel na jednom místě (balíček, lucerny, ruka, pole, výdrž hrdiny, výchova, rady, okruhy, body síly).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantDuelKatalog = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';

    // Verze katalogu: rozehraná hra si ji pamatuje (stav.kv), po změně čísel se stará hra nedohrává (85.12). 2 = balíček 18 karet,
    // 3 = karty vajec (85.34)
    const VERSION = 3;

    // --- Pravidla v číslech ---
    const RULES = {
        // Balíček 18 karet: 12 tvorů (každý druh nejvýš jednou) a 6 dalších karet, které si hráč vybere z nabídky (85.0 body 12 a 13).
        // Dřív 15 = 10 + 5, únava ale rozhodovala příliš často (rozhodnutí uživatele 22. 12. 2026, měření v 85.25)
        DECK: 18, CREATURES: 12, OTHERS: 6, OTHER_OFFER: 9,
        // Skladba nabídky dalších karet (součet = OTHER_OFFER): 6 z 9 dává o něco větší volbu než 6 z 8 (85.4, OTÁZKA v 85.27)
        OTHER_MIX: { pomucka: 5, prostredi: 1, lest: 3 },
        // Vejce (85.34): patří mezi další karty, v balíčku smí být nejvýš jedno. Vylíhne se na začátku příštího tahu po správné odpovědi,
        // nejpozději v EGG_WAIT. tahu po zahrání. Půjčit jde vejce vzácností EGG_BORROW, ostatní má jen ten, kdo má jeho kartu
        EGG_MAX: 1, EGG_WAIT: 2, EGG_BORROW: ['B', 'V'],
        // Hrdina: 24 + polovina Pouta parťáka dolů (Pouto 1: 24, 2 a 3: 25, 4 a 5: 26), Mudrlant bez parťáka 24 (85.0 bod 11, do 23. 12. 2026
        // to bylo 20, výš jen kvůli odkrytí a ztrátě výdrže za poražené tvory, 85.44)
        HERO_HP: 24,
        // Útok na hrdinu (85.44): kdo na něj zaútočí, je do svého dalšího tahu odkrytý (nebrání se a smí na něj i právě zahraný tvor).
        // clear = neodkryje se, když soupeř nemá na poli žádného tvora (rozhodl uživatel 24. 12. 2026, 85.46)
        // loss = kolik výdrže ztratí hrdina za svého poraženého tvora, atk = o kolik silnější útok mají po správné odpovědi do konce tahu
        // tvorové na poli. Hra si pravidlo pamatuje od začátku (stav.od), null = hra bez odkrytí (tak se hrálo do 23. 12. 2026)
        ODKRYTI: { loss: 2, atk: 1, clear: true },
        // Lucerny: v n-tém tahu n, nejvýš 6, správná odpověď +1 jen v tomto tahu (85.2)
        MANA_MAX: 6,
        // Ruka nejvýš 7 (osmá dobraná karta se odhodí), pole nejvýš 4 tvorové a vejce, nejvýš 2 různé Lsti naráz
        HAND_MAX: 7, BOARD_MAX: 4, SECRETS_MAX: 2,
        // Začínající hráč 3 karty, druhý 4 karty a Čtyřlístek (jednorázová lucerna navíc)
        START_HAND: [3, 4],
        // Výdrž navíc pro hrdinu začínajícího hráče (rozhodnuto 22. 12. 2026: bez ní vyhrával začínající jen 47,6 % her,
        // s odkrytím má s 1 48 až 52 %, se 2 by průměrní hráči byli nad 52 %, 85.44)
        FIRST_HP: 1,
        // Pojistka: po 30 tazích každého hráče vyhrává hrdina s vyšší výdrží, stejná výdrž je remíza
        TURN_CAP: 30,
        // Výchova z Hnízda (oddíl 136): tělo dospívajícího a dospělého tvora (na kartě vy: 'h2' výdrž, 'a2' útok, 'o2' obojí) a naučená schopnost
        // dospělého (na kartě sk: 'r' Rychlost, 'l' Lov, 's' Uspávání, 'p' Pomoc, 'b' Ochrana, 'c' Léčení; písmena podle nest-vychova.js).
        // a, h = vždy, vedeni a celé SKILLS jen při zahrání v tahu
        // se správnou odpovědí: rush = smí hned zaútočit, hit = zraní tvora soupeře s nejvyšším útokem, freeze = ten jeden tah neútočí,
        // team = výdrž ostatním tvým tvorům, shield = štít do začátku tvého dalšího tahu, v tahu soupeře jednou zachytí nejvýš tolik výdrží,
        // heal = výdrž zpět tvému hrdinovi, nejvýš do plného počtu, alone = výdrž jemu samotnému, když schopnost nemá co dělat (nikdo další
        // na poli, nikdo k uspání, plný hrdina). Mládě ve fázi 1 až 3, karta ze Sbírky a půjčená karta výchovu nemají
        // Od 29. 12. 2026 dává jídlo dva body. Bonus po správné odpovědi drží všechny tři volby mezi 48 a 52 % výher (měření v 136.3)
        BODY: { h2: { h: 2, vedeni: { hp: 2 } }, a2: { a: 2 }, o2: { a: 1, h: 1, vedeni: { heroHp: 1 } } },
        // Dřívější jeden bod: hra rozehraná před 29. 12. 2026 má na kartách tahle písmena a dohraje se s nimi beze změny. Nová karta je nedostane
        BODY_OLD: { h: { h: 1, vedeni: { hp: 1 } }, a: { a: 1 } },
        // Písmeno výchovy z Hnízda (Nest.duelVychova) → písmeno na kartě
        BODY_FROM_NEST: { h: 'h2', a: 'a2', V: 'o2' },
        SKILLS: { r: { rush: true }, l: { hit: 1 }, s: { freeze: true, alone: 1 }, p: { team: 1, alone: 1 }, b: { shield: 3 }, c: { heal: 2, alone: 1 } },
        // Druh, který by z naučené schopnosti nic neměl, protože to umí sám (vlastnost kw), dostane po správné odpovědi místo ní tohle
        SKILL_SWAP: { r: { kw: 'rychly', vedeni: { atk: 1 } } },
        // Dřívější síla vlastních tvorů, platí jen pro karty bez výchovy (hra rozehraná před oddílem 136, vlastní tvor bota bez těla):
        // vlastní dospívající a dospělý tvor +1 výdrž (85.0 bod 1) a hvězdičky talentu z Pouta (st 1 až 3)
        OWN_HP: 1,
        // Hvězdičky: rozhodnuto 22. 12. 2026: jednotné pravidlo
        // místo 130 vlastních textů schopností: ★★ „Vědění: +1 výdrž“, ★★★ „Vědění: +2 výdrže“ (platí jen při zahrání v tahu se
        // správnou odpovědí, takže hvězdičky zesílí vědění a náskok sběratele zůstane střední: změřeno v 85.19). Stálé +1 útok za ★★ by bylo asi 1,5 bodu. a, h = vždy (stálý bonus), vedeni = jen s Věděním. Druh může
        // mít vlastní hvězdičky (SPECIES[…].stars) se stejným tvarem.
        STARS: { 1: {}, 2: { vedeni: { hp: 1 } }, 3: { vedeni: { hp: 2 } } },
        // Rady parťáka za hru podle Moudrosti parťáka: 1 a 2 jedna, 3 a 4 dvě, 5 tři (85.0 bod 18). Hráč bez parťáka (hrdina Mudrlant)
        // má jednu radu, přesnou jako parťák s Moudrostí ADVICE_NO_PARTNER_M (OTÁZKA v 85.27)
        ADVICE: { 1: 1, 2: 1, 3: 2, 4: 2, 5: 3 }, ADVICE_NO_PARTNER: 1, ADVICE_NO_PARTNER_M: 1,
        // Časy (hlídá UI, engine je jen nese): výběr okruhu 10 s (pak první dlaždice), odpověď 25 s (pak špatně, do 25. 12. 2026 20 s), rada do 20. sekundy
        TOPIC_SECONDS: 10, ANSWER_SECONDS: 25, ADVICE_SECONDS: 20,
        // Okruhy: jen s aspoň 30 známými položkami, každý nejvýš dvakrát za hru (u každého hráče zvlášť), ne dva tahy po sobě
        OKRUH_MIN: 30, OKRUH_USES: 2,
        // Půjčují se běžné a vzácné druhy (85.0 bod 4), vzácné méně často (váha) a nejvýš DRAFT_RARE_MAX v jednom kole výběru. V jednom
        // kole si hráč nechá nejvýš DRAFT_PICK_MAX karet z nabídky o DRAFT_EXTRA větší (4 z 6, přání uživatele 22. 12. 2026), šest
        // karet se vejde na telefon ve dvou řadách. 12 chybějících jsou 3 kola po 4 z 6
        BORROW_TIERS: ['B', 'V'], BORROW_WEIGHT: { B: 2, V: 1 }, DRAFT_RARE_MAX: 3, DRAFT_PICK_MAX: 4, DRAFT_EXTRA: 2,
        // Křivka cen balíčku (85.29, změřeno 22. 12. 2026): levný tvor stojí 1 až 2 lucerny, drahý 5 a víc. Do 5 levných je balíček
        // vyrovnaný (47 až 53 % výher), se 6 má asi 46 %, se 7 43 %, s 8 40 % a s 12 29 % (24. 12. 2026, 85.46). Půjčených se proto losuje
        // nejvýš CHEAP_OK a v nabídce kola CHEAP_BEST. Vlastní levný tvor má výdrž navíc, takže těch se vyplatí až CHEAP_OWN: tolik jich
        // bere doporučená sestava a nad ně se ukáže upozornění. Drahých bere nejvýš HIGH_BEST, upozornění je nad HIGH_OK
        CHEAP_BEST: 4, CHEAP_OK: 5, CHEAP_OWN: 6, HIGH_BEST: 5, HIGH_OK: 7,
        // Vlastní levný tvor přidá asi 2,0 % výher, ostatní 2,5 %. Do bodů pro bota se počítá touto částí: celý poměr (0,8) by hráče se
        // silnými tvory srazil proti těžkým botům pod 42 % (85.46)
        CHEAP_POINTS: 0.6,
        // Vzácnost druhů v balíčku bota, když UI nepošle skladbu hráče (Balicek.tiersOf): jako průměrný nováček s půjčenými kartami
        BOT_TIERS: { B: 7, V: 5, S: 0, L: 0 },
        // Ekonomie aury (kalous, husa): true = +1 výdrž zůstane, i když tvor s aurou odejde (rozhodnuto 22. 12. 2026)
        AURA_STAYS: true,
        // Body síly pro skrytou úroveň (85.19, 1 bod je asi 3 % výhry, ověřeno enginem): vlastní dospívající či dospělý 1 bod,
        // tělo +1,5, naučená schopnost +0,5 (dospělý má tedy 3 body, oddíl 136), hrdina 1 bod za každé 2 výdrže nad
        // HERO_HP. stars platí jen pro karty bez výchovy
        POINTS: { own: 1, body: 1.5, skill: 0.5, stars: { 1: 0, 2: 0.5, 3: 1 }, hero2: 1 },
        // Výsledky do úrovně: (výhry − prohry z posledních 20 her proti lidem) / 10, nejvýš ±1 bod. Hry proti botům se nepočítají
        RESULTS: { games: 20, div: 10, max: 1 }
    };

    // --- Šest skupin a kdo na koho má (varianta B, 85.18). Lovec útočící na tvora skupiny, kterou loví, má +1 útok ---
    const GROUP_IDS = ['sova', 'ptak', 'plaz', 'bezob', 'baj', 'savec'];
    const GROUPS = {
        sova: { name: 'Sovy', prey: ['savec'], line: 'Sovy loví myši, hraboše a další malé savce.' },
        ptak: { name: 'Ptáci', prey: ['bezob'], line: 'Ptáci zobou hmyz, pavouky i šneky.' },
        plaz: { name: 'Plazi, obojživelníci a ryby', prey: ['savec'], line: 'Hadi a varani loví myši a v Austrálii i mláďata ptakopysků.' },
        bezob: { name: 'Bezobratlí', prey: ['ptak'], line: 'Obří sklípkan uloví i malého ptáčka.' },
        baj: { name: 'Bájní tvorové', prey: ['plaz'], line: 'V pověstech bazilišek zažene syčením všechny hady a obří pták Garuda je odvěký nepřítel hadů.' },
        savec: { name: 'Savci', prey: ['bezob'], line: 'Ptakopysk loví pod vodou larvy, krevetky a červy.' }
    };
    const TIERS = { B: 'běžný', V: 'vzácný', S: 'super vzácný', L: 'legendární' };

    // --- Vlastnosti (klíčová slova) a zvláštní schopnosti, které engine zná ---
    // name = pracovní jméno pro kód a dokumentaci. Co vlastnost dělá, píše hráči duel-texty.js (oddíl 85.31), jménem se mu ukazuje jen
    // Hlídka a Skrytý. Vlastnosti druhu popisují skutečnou přírodu a jsou stejné pro celý druh.
    const KEYWORDS = {
        hlidka: { name: 'Hlídka' },
        skryty: { name: 'Skrytý' },
        ocas: { name: 'Ocas' },
        jed: { name: 'Jed' },
        rychly: { name: 'Rychlý' },
        pancir: { name: 'Pancíř' },
        vypad: { name: 'Výpad' },
        feign: { name: 'Hraje mrtvého' },
        prelet: { name: 'Přelet' },
        jedptaci: { name: 'Hořká kapka' },
        restealth: { name: 'Mistr proměn' },
        restealthOnce: { name: 'Znovu skrytá' },
        first: { name: 'Střemhlavý skok' },
        vejir: { name: 'Vějíř' },
        nospell: { name: 'Otužilec' },
        noface: { name: 'Pomalý' },
        dvojity: { name: 'Dvě hlavy' },
        // Užovka stromová a ježura (22. 12. 2026, návrh 85.26)
        skrceni: { name: 'Škrcení' },
        svine: { name: 'Svine se' }
    };

    // --- 120 druhů (85.25, užovka, varan a ježura 85.26, čtyři sovy ze světa oddíl 91, osm běžných ptáků oddíl 92, havran, krkavec, kareta a chobotnice 85.25, čtyři dinosauři, kapr koi a krevetka oddíl 150). Texty pro hráče jsou v duel-texty.js, role = co druh v balíčku dělá ---
    // ab: vedeni (Vědění při zahrání v tahu se správnou odpovědí: atk, hp, draw, heroHp), hunt (lov druhu: +1 útok proti skupině),
    // preyTo (kdo má navíc +1 proti němu), play (při příchodu: dmg + dmgVs, dmgAll, teamAtk + teamG, reveal, token, buffOther,
    // healTeam, manaNow, entangle, bounce), aura (ostatní tvorové skupiny +hp), end (na konci tahu: healOther, grow, healFull, pingAll,
    // pingHero, healHero, chick), start (na začátku tahu: atkUp + max, mana), onKill (heal, draw, again), enrage, kick, ignoreArmor,
    // thorns, rebirth, krtnik (turn, dmg), freezeAttacker
    const SPECIES = {
        // Sovy
        sycek: { g: 'sova', t: 'B', c: 1, a: 1, h: 4, kw: [], ab: { vedeni: { atk: 1 }, hunt: ['bezob'] }, role: 'nejlevnější sova, rychlý začátek' },
        pustik: { g: 'sova', t: 'B', c: 2, a: 1, h: 4, kw: ['hlidka'], ab: { vedeni: { hp: 1 } }, role: 'levná Hlídka' },
        palena: { g: 'sova', t: 'B', c: 3, a: 2, h: 4, kw: [], ab: { play: { dmg: 1, dmgVs: 'savec' } }, role: 'odstřel malého tvora' },
        kalous: { g: 'sova', t: 'B', c: 3, a: 3, h: 4, kw: [], ab: { aura: { g: 'sova', hp: 1 } }, role: 'srdce sovího balíčku' },
        pustovka: { g: 'sova', t: 'B', c: 2, a: 2, h: 4, kw: ['vypad'], ab: {}, role: 'levná výměna hned v tahu příchodu' },
        vyrecek: { g: 'sova', t: 'B', c: 2, a: 2, h: 4, kw: ['skryty'], ab: { hunt: ['bezob'] }, role: 'levný skrytý útočník' },
        kulisek: { g: 'sova', t: 'B', c: 2, a: 2, h: 4, kw: [], ab: { play: { teamAtk: 1, teamG: 'sova' } }, role: 'posila sov pro útok' },
        kralici: { g: 'sova', t: 'B', c: 3, a: 2, h: 4, kw: [], ab: { play: { entangle: true }, hunt: ['bezob'] }, role: 'zaplaší útočníka' },
        virginsky: { g: 'sova', t: 'B', c: 5, a: 4, h: 4, kw: ['vypad'], ab: { ignoreArmor: true }, role: 'silný úder hned v tahu příchodu' },
        brylaty: { g: 'sova', t: 'B', c: 4, a: 3, h: 4, kw: [], ab: { kick: 2 }, role: 'poráží i větší tvory' },
        americky: { g: 'sova', t: 'B', c: 2, a: 2, h: 4, kw: [], ab: { play: { healTeam: 1 } }, role: 'levný léčitel' },
        rousny: { g: 'sova', t: 'V', c: 3, a: 3, h: 4, kw: [], ab: { end: { healOther: 1 } }, role: 'léčitel' },
        belavy: { g: 'sova', t: 'V', c: 4, a: 2, h: 5, kw: ['hlidka'], ab: { enrage: 1 }, role: 'odolná Hlídka, která vrací úder' },
        krahujova: { g: 'sova', t: 'V', c: 3, a: 3, h: 3, kw: ['rychly'], ab: { hunt: ['ptak'] }, role: 'lovkyně ptáků' },
        snezna: { g: 'sova', t: 'V', c: 4, a: 4, h: 3, kw: ['skryty', 'restealthOnce'], ab: {}, role: 'velký skrytý útočník' },
        bradaty: { g: 'sova', t: 'V', c: 3, a: 3, h: 4, kw: [], ab: { play: { reveal: true } }, role: 'proti lstem a skrytým' },
        vyr: { g: 'sova', t: 'V', c: 5, a: 3, h: 4, kw: [], ab: { play: { dmg: 2 } }, role: 'silný odstřel' },
        blakiston: { g: 'sova', t: 'V', c: 4, a: 3, h: 5, kw: [], ab: { onKill: { heal: 2 } }, role: 'vytrvalý bojovník' },
        trpaslici: { g: 'sova', t: 'V', c: 2, a: 1, h: 4, kw: ['feign'], ab: { hunt: ['bezob'] }, role: 'malý, který vydrží' },
        // Ptáci
        sykora: { g: 'ptak', t: 'B', c: 1, a: 2, h: 3, kw: [], ab: { vedeni: { draw: 1 } }, role: 'levné dobrání' },
        kos: { g: 'ptak', t: 'B', c: 2, a: 2, h: 3, kw: [], ab: { play: { buffOther: 1 } }, role: 'krmí ostatní' },
        vrabec: { g: 'ptak', t: 'B', c: 2, a: 1, h: 4, kw: [], ab: { play: { token: [1, 1] } }, role: 'dva tvorové za jednu kartu' },
        cap: { g: 'ptak', t: 'B', c: 3, a: 3, h: 4, kw: [], ab: { hunt: ['plaz'] }, role: 'lovec plazů' },
        vlastovka: { g: 'ptak', t: 'B', c: 2, a: 3, h: 1, kw: ['rychly'], ab: {}, role: 'nejlevnější rychlý útok' },
        kachna: { g: 'ptak', t: 'B', c: 3, a: 2, h: 4, kw: [], ab: { vedeni: { atk: 1, hp: 1 } }, role: 'odměna za vědění' },
        cervenka: { g: 'ptak', t: 'B', c: 2, a: 2, h: 3, kw: ['hlidka'], ab: {}, role: 'malá Hlídka, brání své území' },
        stehlik: { g: 'ptak', t: 'B', c: 1, a: 2, h: 3, kw: [], ab: { vedeni: { heroHp: 2 } }, role: 'levný tvor, léčí za vědění' },
        sojka: { g: 'ptak', t: 'B', c: 3, a: 3, h: 4, kw: [], ab: { play: { reveal: true } }, role: 'hlídač lesa, ohlásí každého' },
        strakapoud: { g: 'ptak', t: 'B', c: 4, a: 3, h: 5, kw: [], ab: { ignoreArmor: true }, role: 'vytesá i schované brouky' },
        straka: { g: 'ptak', t: 'B', c: 3, a: 3, h: 4, kw: [], ab: { vedeni: { draw: 1 } }, role: 'chytrá, dobírá za vědění' },
        holub: { g: 'ptak', t: 'B', c: 3, a: 2, h: 5, kw: [], ab: { end: { healOther: 1 } }, role: 'krmí ostatní holubím mlékem' },
        brhlik: { g: 'ptak', t: 'B', c: 2, a: 2, h: 3, kw: [], ab: { end: { grow: 1 } }, role: 'dělá si zásoby a sílí' },
        postolka: { g: 'ptak', t: 'B', c: 4, a: 4, h: 4, kw: ['prelet'], ab: { hunt: ['savec'] }, role: 'útok shora přes Hlídku' },
        havran: { g: 'ptak', t: 'B', c: 3, a: 2, h: 5, kw: [], ab: { vedeni: { draw: 1 } }, role: 'odolný, dobírá za vědění' },
        modrinka: { g: 'ptak', t: 'B', c: 2, a: 2, h: 3, kw: ['prelet'], ab: {}, role: 'hbitý zahradní letec, obchází Hlídku' },
        penkava: { g: 'ptak', t: 'B', c: 2, a: 2, h: 3, kw: [], ab: { vedeni: { atk: 1 } }, role: 'zpěvný pěvec, správná odpověď posílí útok' },
        parukarka: { g: 'ptak', t: 'B', c: 3, a: 3, h: 4, kw: ['hlidka'], ab: {}, role: 'ostražitá strážkyně jehličnatého lesa' },
        mlynarik: { g: 'ptak', t: 'B', c: 2, a: 2, h: 3, kw: ['prelet'], ab: {}, role: 'drobný neposedný letec s dlouhým ocáskem' },
        zvonek: { g: 'ptak', t: 'B', c: 2, a: 2, h: 3, kw: [], ab: { vedeni: { atk: 1 } }, role: 'zpěvný pěvec, za vědění posílí útok' },
        cizek: { g: 'ptak', t: 'B', c: 1, a: 2, h: 3, kw: [], ab: { vedeni: { heroHp: 2 } }, role: 'drobný lesní pěvec, léčí za vědění' },
        dlask: { g: 'ptak', t: 'B', c: 4, a: 3, h: 5, kw: [], ab: { ignoreArmor: true }, role: 'mohutným zobákem rozlouskne i tuhý krunýř' },
        krivka: { g: 'ptak', t: 'B', c: 2, a: 2, h: 3, kw: [], ab: { vedeni: { atk: 1 } }, role: 'zkříženým zobákem vyloupne i skrytou sílu' },
        brkoslav: { g: 'ptak', t: 'B', c: 3, a: 2, h: 4, kw: ['prelet'], ab: {}, role: 'zimní host s elegancí chocholky' },
        kralicek: { g: 'ptak', t: 'B', c: 1, a: 2, h: 3, kw: [], ab: { vedeni: { heroHp: 2 } }, role: 'nejmenší evropský pták, léčí za vědění' },
        kane: { g: 'ptak', t: 'V', c: 3, a: 3, h: 4, kw: ['prelet'], ab: { vedeni: { atk: 1 } }, role: 'krouží nad bojištěm a sílí za vědění' },
        orel: { g: 'ptak', t: 'V', c: 4, a: 4, h: 5, kw: ['prelet'], ab: {}, role: 'silný dravec s bílým ocasem' },
        leguan: { g: 'plaz', t: 'V', c: 2, a: 2, h: 4, kw: [], ab: { vedeni: { heroHp: 2 } }, role: 'odolný ještěr, léčí za vědění' },
        rosnicka: { g: 'plaz', t: 'V', c: 1, a: 2, h: 3, kw: [], ab: { vedeni: { heroHp: 2 } }, role: 'drobná žabka, léčí za vědění' },
        zluva: { g: 'ptak', t: 'B', c: 3, a: 3, h: 4, kw: [], ab: { vedeni: { atk: 1 } }, role: 'zlatý zpěvák z korun stromů, za vědění posílí útok' },
        spacek: { g: 'ptak', t: 'B', c: 2, a: 2, h: 3, kw: [], ab: { play: { buffOther: 1 } }, role: 'hejnový pták, posílí ostatní' },
        strizlik: { g: 'ptak', t: 'B', c: 1, a: 1, h: 3, kw: ['hlidka'], ab: {}, role: 'nejmenší Hlídka s velkým hlasem' },
        krkavec: { g: 'ptak', t: 'V', c: 5, a: 4, h: 5, kw: ['prelet'], ab: { vedeni: { draw: 1 } }, role: 'silný chytrý letec' },
        alkoun: { g: 'ptak', t: 'V', c: 4, a: 4, h: 4, kw: ['first'], ab: {}, role: 'rychlý potápěč z útesu' },
        tlustozoby: { g: 'ptak', t: 'V', c: 4, a: 3, h: 5, kw: ['hlidka'], ab: { vedeni: { hp: 1 } }, role: 'odolná Hlídka, sílí za vědění' },
        kvesal: { g: 'ptak', t: 'V', c: 4, a: 3, h: 4, kw: [], ab: { play: { healTeam: 1 }, vedeni: { draw: 1 } }, role: 'léčí a za vědění přidá kartu' },
        mandelik: { g: 'ptak', t: 'V', c: 3, a: 3, h: 4, kw: ['vypad'], ab: {}, role: 'lovec, který udeří hned při příchodu' },
        mandarinka: { g: 'ptak', t: 'V', c: 3, a: 2, h: 4, kw: [], ab: { play: { buffOther: 1 } }, role: 'věrný parťák, posílí ostatní' },
        drozd: { g: 'ptak', t: 'B', c: 2, a: 2, h: 4, kw: [], ab: { vedeni: { heroHp: 2 } }, role: 'léčí hrdinu za vědění' },
        cetie: { g: 'ptak', t: 'V', c: 2, a: 3, h: 2, kw: ['skryty'], ab: {}, role: 'skrytá v rákosí' },
        emu: { g: 'ptak', t: 'V', c: 5, a: 4, h: 5, kw: ['hlidka'], ab: {}, role: 'velká vytrvalá Hlídka' },
        tinama: { g: 'ptak', t: 'V', c: 3, a: 2, h: 6, kw: [], ab: { end: { healOther: 1 } }, role: 'nenápadný pralesní léčitel' },
        sokol: { g: 'ptak', t: 'V', c: 4, a: 5, h: 3, kw: ['rychly'], ab: { hunt: ['ptak'] }, role: 'nejrychlejší lovec ptáků' },
        kulik: { g: 'ptak', t: 'V', c: 3, a: 3, h: 4, kw: ['prelet'], ab: { vedeni: { atk: 1 } }, role: 'vytrvalý dálkový letec' },
        vlhovec: { g: 'ptak', t: 'V', c: 3, a: 3, h: 3, kw: ['hlidka'], ab: { vedeni: { draw: 1 } }, role: 'strážce mokřadů, dobírá' },
        dudek: { g: 'ptak', t: 'V', c: 3, a: 3, h: 4, kw: ['vypad'], ab: {}, role: 'hbitý lovec z luk a sadů, útočí hned na tvora' },
        vlha: { g: 'ptak', t: 'V', c: 3, a: 3, h: 3, kw: ['first'], ab: {}, role: 'obratný lovec v letu, udeří jako první' },
        lednacek: { g: 'ptak', t: 'V', c: 3, a: 2, h: 5, kw: ['first'], ab: {}, role: 'čistý odstřel útokem' },
        tukan: { g: 'ptak', t: 'V', c: 3, a: 3, h: 4, kw: ['prelet'], ab: {}, role: 'obchází Hlídku' },
        plamenak: { g: 'ptak', t: 'V', c: 3, a: 2, h: 4, kw: [], ab: { end: { grow: 1 } }, role: 'roste, když přežije' },
        papuchalk: { g: 'ptak', t: 'V', c: 3, a: 3, h: 4, kw: [], ab: { onKill: { draw: 1 } }, role: 'dobírá výměnami' },
        kivi: { g: 'ptak', t: 'V', c: 3, a: 3, h: 3, kw: ['skryty'], ab: { vedeni: { draw: 1 } }, role: 'skrytý a dobírá' },
        pav: { g: 'ptak', t: 'V', c: 4, a: 1, h: 4, kw: ['hlidka', 'vejir'], ab: {}, role: 'Hlídka, která odstraší' },
        kolibrik: { g: 'ptak', t: 'V', c: 2, a: 2, h: 3, kw: ['rychly'], ab: { play: { healTeam: 1 } }, role: 'rychlý a léčí' },
        husa: { g: 'ptak', t: 'B', c: 4, a: 3, h: 5, kw: [], ab: { aura: { g: 'ptak', hp: 1 } }, role: 'srdce ptačího balíčku' },
        labut: { g: 'ptak', t: 'B', c: 5, a: 3, h: 5, kw: ['hlidka'], ab: { end: { healHero: 1 } }, role: 'velká Hlídka' },
        pelikan: { g: 'ptak', t: 'V', c: 5, a: 5, h: 3, kw: [], ab: { vedeni: { draw: 2 } }, role: 'velké dobrání za vědění' },
        kakadu: { g: 'ptak', t: 'V', c: 3, a: 3, h: 4, kw: [], ab: { play: { teamAtk: 1 } }, role: 'posila všech pro útok' },
        ara: { g: 'ptak', t: 'V', c: 4, a: 4, h: 4, kw: [], ab: { ignoreArmor: true }, role: 'louská pancíře' },
        tucnak: { g: 'ptak', t: 'S', c: 3, a: 2, h: 4, kw: ['pancir', 'nospell'], ab: {}, role: 'odolný proti kouzlům' },
        albatros: { g: 'ptak', t: 'S', c: 4, a: 3, h: 4, kw: [], ab: { end: { pingHero: 1 } }, role: 'stálý tlak na hrdinu' },
        slepice: { g: 'ptak', t: 'S', c: 3, a: 2, h: 4, kw: [], ab: { end: { chick: 2 } }, role: 'plodí malé tvory' },
        pstros: { g: 'ptak', t: 'S', c: 5, a: 2, h: 5, kw: ['rychly'], ab: { kick: 2 }, role: 'rychlý ničitel tvorů' },
        hyl: { g: 'ptak', t: 'S', c: 3, a: 2, h: 5, kw: [], ab: { vedeni: { heroHp: 3 } }, role: 'léčí hrdinu za vědění' },
        // Plazi, obojživelníci a ryby (ryby jsou kapr koi a mořský koník, oddíl 150)
        chameleon: { g: 'plaz', t: 'V', c: 2, a: 2, h: 4, kw: ['skryty', 'restealth'], ab: { hunt: ['bezob'] }, role: 'opakovaně skrytý' },
        jesterka: { g: 'plaz', t: 'B', c: 2, a: 1, h: 1, kw: ['ocas'], ab: { start: { atkUp: 1, max: 4 }, hunt: ['bezob'] }, role: 'roste do síly' },
        uzovka: { g: 'plaz', t: 'V', c: 3, a: 2, h: 5, kw: ['prelet', 'skrceni'], ab: {}, role: 'zastaví útočníka i za Hlídkou' },
        varan: { g: 'plaz', t: 'V', c: 4, a: 4, h: 4, kw: [], ab: { hunt: ['ptak'] }, role: 'silný lovec ptáků' },
        gekon: { g: 'plaz', t: 'V', c: 3, a: 2, h: 3, kw: ['ocas'], ab: { hunt: ['bezob'] }, role: 'odhodí ocas a loví dál' },
        agama: { g: 'plaz', t: 'V', c: 4, a: 2, h: 5, kw: ['hlidka'], ab: { play: { entangle: true } }, role: 'Hlídka, která naježeným vousem zastaví útočníka' },
        kareta: { g: 'plaz', t: 'V', c: 6, a: 2, h: 6, kw: ['hlidka', 'pancir'], ab: {}, role: 'nejodolnější Hlídka' },
        zelvicka: { g: 'plaz', t: 'S', c: 3, a: 1, h: 4, kw: ['hlidka', 'pancir'], ab: { play: { manaNow: 1 } }, role: 'obrana, která nic nestojí' },
        raptor: { g: 'plaz', t: 'S', c: 4, a: 3, h: 4, kw: ['rychly'], ab: { onKill: { again: true } }, role: 'série útoků' },
        pterodaktyl: { g: 'plaz', t: 'S', c: 4, a: 3, h: 4, kw: ['prelet'], ab: { play: { dmg: 1 } }, role: 'shora na cokoli' },
        axolotl: { g: 'plaz', t: 'S', c: 3, a: 2, h: 4, kw: [], ab: { end: { healFull: true } }, role: 'nezdolný obránce' },
        konik: { g: 'plaz', t: 'V', c: 3, a: 2, h: 4, kw: ['pancir'], ab: { vedeni: { draw: 1 } }, role: 'obrněný koník, dobírá za vědění' },
        mlok: { g: 'plaz', t: 'V', c: 3, a: 2, h: 5, kw: [], ab: { thorns: 1 }, role: 'odolný mlok, trestá útok' },
        strasna: { g: 'plaz', t: 'V', c: 4, a: 2, h: 3, kw: ['jed', 'vypad'], ab: {}, role: 'bleskový jedovatý úder na tvora' },
        dvoubarva: { g: 'plaz', t: 'V', c: 3, a: 1, h: 2, kw: ['jed'], ab: { vedeni: { hp: 1 } }, role: 'jedovatá žabka, sílí za vědění' },
        barvirska: { g: 'plaz', t: 'V', c: 4, a: 2, h: 5, kw: ['hlidka'], ab: { thorns: 1 }, role: 'Hlídka s varovným jedem' },
        trojbarva: { g: 'plaz', t: 'V', c: 2, a: 2, h: 3, kw: ['rychly'], ab: { hunt: ['bezob'] }, role: 'rychlá žabka, loví hmyz' },
        rohatka: { g: 'plaz', t: 'V', c: 5, a: 4, h: 5, kw: ['vypad'], ab: { hunt: ['bezob'] }, role: 'velká žába z listí, útočí hned na tvora' },
        koi: { g: 'plaz', t: 'V', c: 3, a: 3, h: 4, kw: [], ab: { aura: { g: 'plaz', hp: 1 } }, role: 'srdce balíčku plazů, obojživelníků a ryb' },
        triceratops: { g: 'plaz', t: 'S', c: 5, a: 3, h: 6, kw: ['hlidka', 'vypad'], ab: {}, role: 'Hlídka, která hned vyrazí rohy napřed' },
        stegosaurus: { g: 'plaz', t: 'S', c: 4, a: 2, h: 6, kw: [], ab: { thorns: 2 }, role: 'ostny na ocase trestají útočníka' },
        brachiosaurus: { g: 'plaz', t: 'S', c: 6, a: 4, h: 7, kw: [], ab: { play: { reveal: true } }, role: 'obr s nejvyšší výdrží, z výšky vidí vše' },
        archaeopteryx: { g: 'plaz', t: 'S', c: 2, a: 2, h: 4, kw: ['prelet'], ab: { hunt: ['bezob'] }, role: 'nejlevnější útok přes Hlídku' },
        // Bezobratlí
        beruska: { g: 'bezob', t: 'V', c: 3, a: 3, h: 4, kw: ['jedptaci'], ab: {}, role: 'past na ptáky' },
        vazka: { g: 'bezob', t: 'V', c: 3, a: 3, h: 3, kw: ['rychly'], ab: { hunt: ['bezob'] }, role: 'rychlá lovkyně hmyzu' },
        svetluska: { g: 'bezob', t: 'V', c: 3, a: 3, h: 4, kw: [], ab: { start: { mana: 1 } }, role: 'víc luceren' },
        tarantule: { g: 'bezob', t: 'V', c: 4, a: 1, h: 3, kw: ['jed'], ab: { play: { entangle: true } }, role: 'zastaví útočníka' },
        rohac: { g: 'bezob', t: 'V', c: 5, a: 2, h: 5, kw: ['hlidka', 'pancir'], ab: {}, role: 'tvrdá Hlídka' },
        snek: { g: 'bezob', t: 'B', c: 3, a: 2, h: 3, kw: ['pancir', 'noface'], ab: { end: { grow: 1 } }, role: 'rostoucí zeď' },
        rumenice: { g: 'bezob', t: 'B', c: 3, a: 3, h: 4, kw: [], ab: { thorns: 1 }, role: 'trest za útok' },
        tesarik: { g: 'bezob', t: 'V', c: 3, a: 2, h: 3, kw: ['skryty'], ab: { vedeni: { atk: 2 } }, role: 'skrytý úder za vědění' },
        golias: { g: 'bezob', t: 'V', c: 6, a: 3, h: 5, kw: ['pancir'], ab: {}, role: 'největší silák' },
        chobotnice: { g: 'bezob', t: 'V', c: 4, a: 3, h: 4, kw: ['rychly'], ab: {}, role: 'bleskový výpad z útesu' },
        krevetka: { g: 'bezob', t: 'S', c: 2, a: 2, h: 3, kw: [], ab: { aura: { g: 'bezob', hp: 1 } }, role: 'levná posila všech bezobratlých' },
        // Bájní tvorové
        dracek: { g: 'baj', t: 'L', c: 6, a: 4, h: 4, kw: ['prelet'], ab: { play: { dmgAll: 1 } }, role: 'smete malé tvory a útočí shora' },
        fenix: { g: 'baj', t: 'L', c: 5, a: 3, h: 3, kw: [], ab: { rebirth: true }, role: 'dva životy' },
        robot: { g: 'baj', t: 'S', c: 4, a: 2, h: 5, kw: [], ab: { end: { healOther: 2 } }, role: 'velký léčitel' },
        noh: { g: 'baj', t: 'L', c: 6, a: 4, h: 5, kw: [], ab: { play: { bounce: 4 }, hunt: ['savec'] }, role: 'vyčistí pole' },
        hipogryf: { g: 'baj', t: 'L', c: 5, a: 3, h: 5, kw: ['rychly', 'prelet'], ab: {}, role: 'dorazí hrdinu' },
        krtnik: { g: 'baj', t: 'L', c: 5, a: 3, h: 6, kw: ['skryty'], ab: { krtnik: { turn: 4, dmg: 4 } }, role: 'odložený úder' },
        naga: { g: 'baj', t: 'L', c: 5, a: 2, h: 4, kw: ['hlidka', 'jed'], ab: { preyTo: ['ptak'] }, role: 'jedovatá Hlídka' },
        salamandra: { g: 'baj', t: 'L', c: 5, a: 3, h: 3, kw: [], ab: { end: { pingAll: 1 } }, role: 'stálý žár' },
        kokatrice: { g: 'baj', t: 'L', c: 5, a: 3, h: 5, kw: ['hlidka'], ab: { freezeAttacker: true, preyTo: ['ptak'] }, role: 'zkamení útočníka' },
        wyverna: { g: 'baj', t: 'L', c: 6, a: 5, h: 5, kw: ['jed', 'prelet'], ab: {}, role: 'jedovatý útok shora' },
        amfisbaena: { g: 'baj', t: 'L', c: 6, a: 4, h: 5, kw: ['dvojity'], ab: {}, role: 'dva útoky' },
        garuda: { g: 'baj', t: 'L', c: 6, a: 5, h: 4, kw: ['prelet'], ab: { play: { dmg: 2, dmgVs: 'plaz' } }, role: 'sluneční nálet, postrach hadů' },
        aruna: { g: 'baj', t: 'L', c: 4, a: 3, h: 4, kw: ['prelet'], ab: { start: { mana: 1 } }, role: 'úsvit přináší víc luceren' },
        cikavac: { g: 'baj', t: 'L', c: 5, a: 3, h: 5, kw: [], ab: { end: { healHero: 2 }, vedeni: { draw: 1 } }, role: 'léčí medem a rozumí řeči zvířat' },
        lochneska: { g: 'baj', t: 'L', c: 5, a: 4, h: 5, kw: ['skryty', 'restealthOnce'], ab: {}, role: 'vynoří se, udeří a zmizí v hlubině' },
        jednorozec: { g: 'baj', t: 'L', c: 5, a: 4, h: 5, kw: ['nospell'], ab: { play: { healTeam: 2 } }, role: 'léčí celé pole a Pomůcky mu neublíží' },
        yatagarasu: { g: 'baj', t: 'L', c: 5, a: 4, h: 5, kw: ['prelet'], ab: { play: { teamAtk: 1 } }, role: 'sluneční průvodce, posílí ostatní tvory' },
        hydra: { g: 'baj', t: 'L', c: 5, a: 3, h: 5, kw: [], ab: { end: { healFull: true } }, role: 'co ztratí, to jí doroste' },
        bazilisek: { g: 'baj', t: 'L', c: 5, a: 3, h: 4, kw: [], ab: { play: { dmg: 2 }, preyTo: ['savec'] }, role: 'pohled, který zraní, bojí se jen lasičky' },
        ohnivak: { g: 'baj', t: 'L', c: 5, a: 3, h: 5, kw: ['prelet'], ab: { vedeni: { draw: 1 } }, role: 'za vědění přinese kartu a útočí shora' },
        cinskydrak: { g: 'baj', t: 'L', c: 6, a: 4, h: 6, kw: [], ab: { end: { healOther: 2 } }, role: 'déšť, který vrací sílu ostatním' },
        bennu: { g: 'baj', t: 'L', c: 6, a: 3, h: 3, kw: ['prelet'], ab: { rebirth: true }, role: 'vrátí se jako slunce a útočí shora' },
        origami: { g: 'baj', t: 'L', c: 4, a: 3, h: 3, kw: ['prelet', 'feign'], ab: {}, role: 'zmačká se a zase se složí' },
        dodo: { g: 'ptak', t: 'L', c: 4, a: 2, h: 7, kw: ['hlidka', 'noface'], ab: {}, role: 'dobrácká Hlídka, která na hrdinu neútočí' },
        motyl: { g: 'baj', t: 'L', c: 5, a: 3, h: 5, kw: ['prelet'], ab: { thorns: 2 }, role: 'létá přes Hlídku a o hrany křídel se útočník pořeže' },
        // Savci
        ptakopysk: { g: 'savec', t: 'S', c: 3, a: 2, h: 3, kw: ['jed', 'skryty'], ab: {}, role: 'skrytý jedovatý' },
        jezura: { g: 'savec', t: 'S', c: 4, a: 3, h: 5, kw: ['svine'], ab: { thorns: 1 }, role: 'obrana, která bodá' }
    };
    const SPECIES_IDS = Object.keys(SPECIES);

    // Které tělo se k druhu hodí víc (změřeno v oddílu 136): 'a2' útok slabému útočníkovi s velkou výdrží, 'h2' výdrž silnému nebo
    // křehkému a každému, komu útok navíc málo pomůže (jed porazí i s malým) nebo kdo žije z toho, že zásah přežije. '' = vyjde nastejno.
    // Jen pro balíček bota a pořadí tvorů v doporučeném balíčku. Hráči se žádná rada neukazuje (přání uživatele 29. 12. 2026)
    const bodyHint = (id) => {
        const d = SPECIES[id];
        if (!d) return '';
        if (d.kw.includes('jed') || d.kw.includes('jedptaci') || d.ab.enrage || (d.ab.end || {}).healFull) return 'h2';
        const more = d.h - 2 * d.a;
        return more >= 0 ? 'a2' : more <= -2 ? 'h2' : '';
    };

    // --- Tvorové bez karty (přivolaní schopností nebo Lstí). Když se vrátí do ruky, jsou to karty za 1 lucernu ---
    const TOKENS = {
        vrabcik: { name: 'Vrabec z hejna', g: 'ptak', t: 'B', c: 1, a: 1, h: 1, kw: [], ab: {}, token: true },
        kure: { name: 'Kuřátko', g: 'ptak', t: 'B', c: 1, a: 1, h: 1, kw: [], ab: {}, token: true }
    };

    // --- Pomůcky, Prostředí a Lsti (85.16). Ceny se doladí po prvním zkoušení uživatelem (85.27) ---
    // Pomůcka: jednorázový účinek, target = 'enemy' (viditelný tvor soupeře), 'own' (tvůj tvor), '' (bez cíle). eff = účinek,
    // ved = účinek místo eff, když se karta zahraje v tahu se správnou odpovědí (Vědění).
    // Prostředí: jedna společná karta uprostřed, působí na obě strany, nové staré nahradí. env = trvalý účinek.
    // Lest: zahraje se rubem nahoru, spustí se sama v tahu soupeře (trig) a odhalí se.
    const WATER = ['kachna', 'labut', 'lednacek', 'axolotl', 'vazka', 'koi', 'krevetka', 'hydra'];
    const OTHERS = {
        rybicka: { k: 'pomucka', name: 'Rybička', c: 1, target: 'own', eff: { buff: { a: 2 } } },
        decka: { k: 'pomucka', name: 'Pletená dečka', c: 2, target: 'own', eff: { buff: { h: 3 } } },
        lekarnicka: { k: 'pomucka', name: 'Lékárnička', c: 2, target: '', eff: { healHero: 5 }, ved: { healHero: 5, healTeam: 2 } },
        lampicka: { k: 'pomucka', name: 'Lampička', c: 1, target: 'enemy', eff: { freeze: true } },
        vitaminy: { k: 'pomucka', name: 'Vitamíny', c: 1, target: 'own', eff: { buff: { a: 1, h: 1 } }, ved: { buff: { a: 1, h: 1 }, second: true } },
        paprika: { k: 'pomucka', name: 'Pálivá paprička', c: 1, target: 'own', eff: { temp: 2, rush: true } },
        sisky: { k: 'pomucka', name: 'Šišky', c: 1, target: 'enemy', eff: { dmg: 2 } },
        mapa: { k: 'pomucka', name: 'Mapa', c: 3, target: '', eff: { draw: 2 } },
        lupa: { k: 'pomucka', name: 'Lupa', c: 2, target: '', eff: { revealSecrets: true, draw: 1 } },
        encyklopedie: { k: 'pomucka', name: 'Encyklopedie', c: 3, target: '', eff: { draw: 1 }, ved: { draw: 3 } },
        vichrice: { k: 'pomucka', name: 'Vichřice', c: 4, target: '', eff: { dmgAll: 2 } },
        'teply-kamen': { k: 'pomucka', name: 'Teplý kámen', c: 0, target: '', eff: { manaNext: 1 } },
        louka: { k: 'prostredi', name: 'Rozkvetlá louka', c: 1, env: { hpG: 'bezob', hp: 1 } },
        jezirko: { k: 'prostredi', name: 'Lesní jezírko', c: 1, env: { atkIds: WATER, atk: 1 } },
        prales: { k: 'prostredi', name: 'Deštný prales', c: 1, env: { atkKw: 'skryty', atk: 1 } },
        zidka: { k: 'prostredi', name: 'Kamenná zídka', c: 1, env: { atkG: 'plaz', atk: 1 } },
        dub: { k: 'prostredi', name: 'Starý dub v Sovím lese', c: 1, env: { hpG: 'sova', hp: 1 } },
        skala: { k: 'prostredi', name: 'Pískovcová skála', c: 2, env: { guardShield: 1 } },
        kra: { k: 'prostredi', name: 'Ledová kra', c: 2, env: { atkAll: -1, except: ['tucnak', 'snezna'] } },
        sopka: { k: 'prostredi', name: 'Sopečná jeskyně', c: 2, env: { endDmgAll: 1 } },
        // Prostředí za vychovaného božského tvora (oddíl 180): divine = druh, kterého musí mít hráč doma v dospělosti. zvuk = čí zvuk Prostředí hraje. Nelosují se
        zrod: { k: 'prostredi', name: 'Zrod světa', c: 2, divine: 'pchanku', zvuk: 'skala', env: { hpAll: 1 } },
        svitani: { k: 'prostredi', name: 'První svítání', c: 2, divine: 'kejhal', zvuk: 'louka', env: { drawCorrect: 1 } },
        cesta: { k: 'prostredi', name: 'Cesta slunce', c: 2, divine: 'cheprer', zvuk: 'sopka', env: { endHeal: 1 } },
        ostruzini: { k: 'lest', name: 'Ostružiní', c: 2, trig: 'attack' },
        'mrtvy-brouk': { k: 'lest', name: 'Dělá mrtvého', c: 1, trig: 'death' },
        ukryt: { k: 'lest', name: 'Úkryt v listí', c: 1, trig: 'attackCreature' },
        'varovne-barvy': { k: 'lest', name: 'Varovné barvy', c: 1, trig: 'attack' },
        'kukacci-vejce': { k: 'lest', name: 'Kukaččí vejce', c: 1, trig: 'playCreature' },
        hejno: { k: 'lest', name: 'Hejno', c: 2, trig: 'attackHero' },
        ozvena: { k: 'lest', name: 'Ozvěna', c: 2, trig: 'playPomucka' },
        mlha: { k: 'lest', name: 'Ranní mlha', c: 1, trig: 'playCreature' }
    };
    // Karty, které má každý (losuje z nich hra i boti), a karty jen pro toho, kdo vychoval božského tvora
    const OTHER_IDS = Object.keys(OTHERS).filter(id => !OTHERS[id].divine);
    const DIVINE_IDS = Object.keys(OTHERS).filter(id => OTHERS[id].divine);
    const OTHER_KINDS = { pomucka: 'Pomůcka', prostredi: 'Prostředí', lest: 'Lest', vejce: 'Vejce' };

    // --- Vejce (85.34): jedna karta pro každou vzácnost, vlastní karta vejce z Hnízda mění jen vzhled ---
    // Leží na poli na jednom ze 4 míst, neútočí a soupeř ho smí útokem rozbít (h = výdrž). Není to tvor, takže na něj nepůsobí žádná
    // karta ani schopnost. Vylíhne se z něj náhodný druh stejné vzácnosti v základní síle, losuje se až při líhnutí (duel.js).
    const EGGS = {
        'vejce-bezne': { k: 'vejce', t: 'B', name: 'Běžné vejce', c: 2, a: 0, h: 4 },
        'vejce-vzacne': { k: 'vejce', t: 'V', name: 'Vzácné vejce', c: 3, a: 0, h: 5 },
        'vejce-super': { k: 'vejce', t: 'S', name: 'Super vzácné vejce', c: 4, a: 0, h: 6 },
        'vejce-legendarni': { k: 'vejce', t: 'L', name: 'Legendární vejce', c: 5, a: 0, h: 6 }
    };
    const EGG_IDS = Object.keys(EGGS);
    // Kdo se z vejce může vylíhnout: všechny druhy stejné vzácnosti, i ten, který v balíčku už je
    const eggPool = (id) => SPECIES_IDS.filter(sp => SPECIES[sp].t === EGGS[id].t);

    // --- Boti (85.23): lesní soupeři a roboti z Dobývání. acc = přesnost odpovědí, level = chytrost tahů (easy, medium, hard),
    // style = co rád hraje (výběr tvorů, dalších karet a styl útoku), topics = oblíbená témata pro výběr okruhu, xp = podíl XP v % ---
    const BOTS = {
        oriska: { name: 'Veverka Oříška', kind: 'les', acc: 0.5, level: 'easy', style: 'pomucky', topics: ['jidlo', 'biologie'], xp: 20 },
        usacek: { name: 'Zajíc Ušáček', kind: 'les', acc: 0.5, level: 'easy', style: 'rychlost', topics: ['sport', 'zemepis'], xp: 20 },
        lstivka: { name: 'Liška Lstivka', kind: 'les', acc: 0.7, level: 'medium', style: 'lsti', topics: ['historie', 'literatura'], xp: 50 },
        brumla: { name: 'Jezevec Brumla', kind: 'les', acc: 0.7, level: 'medium', style: 'hlidka', topics: ['geologie', 'technika'], xp: 50 },
        bystrozor: { name: 'Rys Bystrozor', kind: 'les', acc: 0.85, level: 'hard', style: 'bystrost', topics: ['zemepis', 'fyzika'], xp: 100 },
        mrakota: { name: 'Krkavec Mrákota', kind: 'les', acc: 0.88, level: 'hard', style: 'bajni', topics: ['mytologie', 'umeni'], xp: 100 },
        mudrlatko: { name: 'Mudrlátko', kind: 'robot', acc: 0.5, level: 'easy', style: '', topics: [], xp: 20 },
        mudrlant: { name: 'Mudrlant', kind: 'robot', acc: 0.7, level: 'medium', style: '', topics: [], xp: 50 },
        super: { name: 'Super Mudrlant', kind: 'robot', acc: 0.88, level: 'hard', style: '', topics: [], xp: 100 }
    };
    const BOT_IDS = Object.keys(BOTS);

    // Skupina druhu podle pravidla z 85.18 (pro nové druhy): bird Ptáci, reptile a fish Plazi, bug Bezobratlí, kind 'pohadka' Bájní, sova (běžná a vzácná
    // bez příznaků) Sovy, ostatní super vzácní podle tabulky. Test hlídá, že SPECIES[…].g s tímto pravidlem souhlasí.
    const SUPER_GROUPS = {
        axolotl: 'plaz', zelvicka: 'plaz', raptor: 'plaz', pterodaktyl: 'plaz', tucnak: 'ptak', albatros: 'ptak', slepice: 'ptak',
        pstros: 'ptak', hyl: 'ptak', ptakopysk: 'savec', jezura: 'savec', beruska: 'bezob', vazka: 'bezob', svetluska: 'bezob', tarantule: 'bezob',
        rohac: 'bezob', snek: 'bezob', rumenice: 'bezob', tesarik: 'bezob', golias: 'bezob',
        havran: 'ptak', krkavec: 'ptak', kareta: 'plaz', chobotnice: 'bezob',
        alkoun: 'ptak', tlustozoby: 'ptak', kvesal: 'ptak', mandelik: 'ptak', mandarinka: 'ptak', drozd: 'ptak', cetie: 'ptak', emu: 'ptak', tinama: 'ptak', sokol: 'ptak', kulik: 'ptak', vlhovec: 'ptak', dudek: 'ptak', vlha: 'ptak', modrinka: 'ptak', penkava: 'ptak', parukarka: 'ptak', mlynarik: 'ptak', zvonek: 'ptak', cizek: 'ptak', dlask: 'ptak', krivka: 'ptak', brkoslav: 'ptak', kralicek: 'ptak', kane: 'ptak', orel: 'ptak', leguan: 'plaz', rosnicka: 'plaz', zluva: 'ptak', spacek: 'ptak', strizlik: 'ptak',
        triceratops: 'plaz', stegosaurus: 'plaz', brachiosaurus: 'plaz', archaeopteryx: 'plaz', koi: 'plaz', krevetka: 'bezob', dodo: 'ptak'
    };
    const groupRule = (nestSpecies, id) => {
        const s = nestSpecies && nestSpecies[id];
        if (!s) return '';
        if (s.kind === 'pohadka') return 'baj';
        if (s.reptile || s.fish) return 'plaz';
        if (s.bird) return 'ptak';
        if (s.bug) return 'bezob';
        if (s.tier === 'bezne' || s.tier === 'vzacne') return 'sova';
        return SUPER_GROUPS[id] || '';
    };

    return { VERSION, RULES, GROUP_IDS, GROUPS, TIERS, KEYWORDS, SPECIES, SPECIES_IDS, bodyHint, TOKENS, WATER, OTHERS, OTHER_IDS, DIVINE_IDS, OTHER_KINDS, EGGS, EGG_IDS, eggPool, BOTS, BOT_IDS, SUPER_GROUPS, groupRule };
});
// ===== duel-okruhy.js =====
// Karetní duel: okruhy otázek, které se smí nabídnout v tahu (aspoň 30 známých položek, oddíl 85.20).
// Vygenerováno: node scripts/duel-okruhy.js (ručně neupravovat). Řádek = [téma, klíč kategorie, název, známých položek].
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantDuelOkruhy = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const OKRUHY = [
        ['zemepis', 'stat', 'Státy', 152],
        ['zemepis', 'mesto', 'Města', 488],
        ['zemepis', 'hora', 'Hory a sopky', 173],
        ['zemepis', 'reka', 'Řeky', 139],
        ['zemepis', 'jezero', 'Jezera a moře', 142],
        ['zemepis', 'ostrov', 'Ostrovy', 120],
        ['zemepis', 'priroda', 'Příroda a krajina', 181],
        ['zemepis', 'stavba', 'Stavby a památky', 249],
        ['zemepis', 'dedictvi', 'Památky UNESCO', 39],
        ['vlajky', 'vlajka', 'Vlajky států', 111],
        ['vlajky', 'cesko', 'Znaky krajů a měst', 132],
        ['vlajky', 'regiony', 'Regiony států', 198],
        ['vlajky', 'mesta', 'Města světa', 79],
        ['vlajky', 'historie', 'Zaniklé státy', 44],
        ['vlajky', 'meny', 'Měny a bankovky', 53],
        ['historie', 'panovnik', 'Panovníci', 318],
        ['historie', 'statnik', 'Prezidenti a státníci', 114],
        ['historie', 'osobnost', 'Osobnosti', 348],
        ['historie', 'bitva', 'Bitvy, války a revoluce', 220],
        ['historie', 'udalosti', 'Události', 78],
        ['historie', 'rise', 'Říše a státy minulosti', 150],
        ['historie', 'archeologie', 'Archeologie a starověk', 41],
        ['historie', 'organizace', 'Mezinárodní organizace', 30],
        ['historie', 'tradice', 'Lidové tradice, svátky a kroje', 36],
        ['mytologie', 'recka', 'Řecká a římská mytologie', 142],
        ['mytologie', 'bytosti', 'Bájné bytosti', 76],
        ['mytologie', 'nabozenstvi', 'Náboženství', 63],
        ['mytologie', 'svetci', 'Světci a světice', 32],
        ['biologie', 'savci', 'Savci', 235],
        ['biologie', 'ptaci', 'Ptáci', 217],
        ['biologie', 'plazi', 'Plazi a obojživelníci', 106],
        ['biologie', 'ryby', 'Ryby', 78],
        ['biologie', 'hmyz', 'Hmyz', 90],
        ['biologie', 'bezobratli', 'Další bezobratlí', 62],
        ['biologie', 'rostliny', 'Rostliny', 288],
        ['biologie', 'houby', 'Houby', 57],
        ['biologie', 'pravek', 'Pravěcí tvorové', 40],
        ['biologie', 'plemena', 'Plemena psů a koček', 95],
        ['biologie', 'telo', 'Lidské tělo', 108],
        ['biologie', 'nemoci', 'Nemoci', 131],
        ['biologie', 'lekarstvi', 'Lékařství', 82],
        ['biologie', 'lekari', 'Slavní lékaři', 36],
        ['biologie', 'psychologie', 'Psychologie', 79],
        ['geologie', 'nerosty', 'Nerosty', 65],
        ['geologie', 'horniny', 'Horniny', 30],
        ['geologie', 'utvary', 'Geologické útvary a jevy', 58],
        ['chemie', 'prvky', 'Chemické prvky', 59],
        ['chemie', 'latky', 'Sloučeniny a látky', 260],
        ['chemie', 'reakce', 'Reakce a procesy', 85],
        ['chemie', 'pojmy', 'Pojmy a metody', 101],
        ['chemie', 'chemici', 'Chemici', 100],
        ['chemie', 'materialy', 'Materiály a suroviny', 88],
        ['fyzika', 'veliciny', 'Fyzikální veličiny', 39],
        ['fyzika', 'jednotky', 'Jednotky', 42],
        ['fyzika', 'pojmy', 'Zákony a jevy', 76],
        ['fyzika', 'vesmir', 'Vesmír', 122],
        ['fyzika', 'mise', 'Mise a přístroje', 63],
        ['fyzika', 'vynalezy', 'Vynálezy a vynálezci', 48],
        ['fyzika', 'fyzici', 'Fyzici', 140],
        ['fyzika', 'astronomove', 'Astronomové a kosmonauti', 75],
        ['fyzika', 'astronomie', 'Astronomické jevy a pojmy', 58],
        ['umeni', 'obrazy', 'Obrazy', 103],
        ['umeni', 'sochy', 'Sochy', 43],
        ['umeni', 'umelci', 'Malíři a sochaři', 245],
        ['umeni', 'smery', 'Umělecké směry', 30],
        ['umeni', 'fotografove', 'Fotografové', 55],
        ['architektura', 'stavby', 'Stavby', 367],
        ['architektura', 'architekti', 'Architekti', 104],
        ['architektura', 'hrady', 'Hrady a zámky', 158],
        ['architektura', 'mosty', 'Mosty a tunely', 45],
        ['architektura', 'mrakodrapy', 'Mrakodrapy a rekordní stavby', 66],
        ['hudba', 'skladatele', 'Skladatelé', 97],
        ['hudba', 'hudebnici', 'Hudebníci a zpěváci', 278],
        ['hudba', 'kapely', 'Kapely', 115],
        ['hudba', 'dila', 'Slavná díla', 171],
        ['hudba', 'opery', 'Opery a muzikály', 96],
        ['hudba', 'tance', 'Balet a tance', 30],
        ['literatura', 'spisovatele', 'Spisovatelé a básníci', 398],
        ['literatura', 'dila', 'Literární díla', 354],
        ['literatura', 'postavy', 'Literární postavy', 66],
        ['literatura', 'hry', 'Divadelní hry', 39],
        ['literatura', 'jazyky', 'Jazyky a písma', 67],
        ['literatura', 'filozofove', 'Filozofové', 37],
        ['film', 'filmy', 'Filmy', 374],
        ['film', 'animovane', 'Animované filmy', 69],
        ['film', 'serialy', 'Seriály', 134],
        ['film', 'reziseri', 'Režiséři', 67],
        ['film', 'herci', 'Herci a herečky', 159],
        ['film', 'porady', 'Televizní pořady', 37],
        ['film', 'komiksy', 'Komiksy a anime', 47],
        ['sport', 'sportovci', 'Sportovci', 375],
        ['sport', 'olympiady', 'Olympijské hry', 36],
        ['sport', 'sporty', 'Sporty a disciplíny', 82],
        ['sport', 'kluby', 'Kluby a týmy', 123],
        ['sport', 'sportoviste', 'Stadiony, haly a okruhy', 123],
        ['sport', 'souteze', 'Soutěže a turnaje', 46],
        ['sport', 'videohry', 'Videohry', 58],
        ['technika', 'vynalezci', 'Vynálezci a průkopníci', 51],
        ['technika', 'vynalezy', 'Vynálezy a stroje', 40],
        ['technika', 'auta', 'Auta a automobilky', 99],
        ['technika', 'vlaky', 'Vlaky a tramvaje', 50],
        ['technika', 'letadla', 'Letadla a vzducholodě', 63],
        ['technika', 'lode', 'Lodě a ponorky', 56],
        ['technika', 'elektronika', 'Počítače a elektronika', 35],
        ['technika', 'software', 'Internet a software', 50],
        ['technika', 'stavby', 'Elektrárny, letiště a metra', 55],
        ['technika', 'firmy', 'Slavné firmy', 32],
        ['jidlo', 'pokrmy', 'Pokrmy', 101],
        ['jidlo', 'sladkosti', 'Pečivo a sladkosti', 73],
        ['jidlo', 'syry', 'Sýry', 35],
        ['jidlo', 'ovoce', 'Ovoce a ořechy', 58],
        ['jidlo', 'zelenina', 'Zelenina a luštěniny', 53],
        ['jidlo', 'koreni', 'Koření a bylinky', 40],
        ['jidlo', 'napoje', 'Káva, čaj a nealko', 45],
        ['jidlo', 'alkohol', 'Víno, pivo a destiláty', 70],
    ];
    return { OKRUHY };
});
// ===== duel.js =====
// Karetní duel: engine hry (docs/sovicka/85-karetni-duel.md, pravidla 85.0 a 85.2, API a stav 85.27). Čistá logika bez DOMu
// a bez sítě: UI i budoucí hra proti lidem staví nad stejnými funkcemi.
// - Stav je čisté JSON (žádné třídy, množiny ani funkce). Všechna náhoda je ze semínka a počítadla ve stavu (seed, rn), takže stejná
//   partie a stejné tahy dají vždy totéž a stav jde poslat po síti. Stav nese verzi katalogu (kv).
// - Každý krok je funkce stav → nový stav: apply(state, action) vrátí { state, events, error }. Neplatná akce vrátí chybu a stav
//   beze změny. Simulace a boti používají applyMut (mění stav na místě, bez kopie, kvůli rychlosti).
// - Správnost odpovědi engine nepočítá, věří tomu, kdo apply volá (proti lidem ji musí ověřit server, 85.6).
// - Přehrání pro UI (duel-kroky.js): apply(stav, akce, { trace: true }) vrátí i frames, stav hry hned po každé události (stejné
//   pořadí jako events). Události nesou příčinu: by = tvor, jehož schopnost to udělala, why = čím (vlastnost, aura, vedeni, end, umi-l …).
// - Vejce (85.34) leží na poli mezi tvory, ale tvor to není: útočit se na něj smí, žádná karta ani schopnost na něj nepůsobí. Kdo se
//   vylíhne, se losuje až ve chvíli líhnutí, takže to ve stavu předem není. Vylíhlý tvor má na poli příznak ht.
// - Odkrytí (85.44): tvor, který zaútočí na hrdinu, má do začátku dalšího tahu svého hráče příznak op (nebrání se a smí na něj i čerstvý
//   tvor). Pravidlo si nese stav hry (st.od z RULES.ODKRYTI), takže hra rozehraná bez něj se dohraje bez něj, i v nové verzi aplikace.
//   Na prázdném poli soupeře se neodkryje (st.od.clear, 85.46).
// - Co smí strana vidět: view(state, side) a eventsFor(events, side). Boti rozhodují jen podle toho (duel-boti.js).
// Fáze stavu: mulligan (obě strany jednou vrátí karty) → topic (výběr ze tří okruhů) → question (rada parťáka, odpověď) → main
// (hraní karet a útoky v libovolném pořadí, Konec tahu) → topic soupeře… → over.
// Katalog karet a čísla pravidel: duel-katalog.js. Okruhy otázek: duel-okruhy.js. Testy: tests/duel*.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./quiz-core.js') : root.MudrlantCore,
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-okruhy.js') : root.MudrlantDuelOkruhy
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuel = api;
})(typeof self !== 'undefined' ? self : this, (core, K, Okruhy) => {
    'use strict';
    const { createSeededRandom } = core;
    const R = K.RULES;
    // Verze tvaru stavu (při změně tvaru se stará rozehraná hra zahodí)
    const VERSION = 1;

    // --- Náhoda ze semínka: číslo z (semínko, klíč); ve stavu počítadlo rn, takže stav zůstává čisté JSON ---
    const rndKey = (seed, key) => createSeededRandom(`${seed}|${key}`)();
    const rnd = (st) => rndKey(st.seed, `r${st.rn++}`);
    const shuffleBy = (list, next) => {
        const a = [...list];
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        return a;
    };
    const clone = (x) => JSON.parse(JSON.stringify(x));

    // --- Karty ---
    const def = (id) => K.SPECIES[id] || K.TOKENS[id] || K.OTHERS[id] || K.EGGS[id] || null;
    const isCreatureId = (id) => Boolean(K.SPECIES[id] || K.TOKENS[id]);
    const isEgg = (c) => Boolean(c && K.EGGS[c.id]);
    const kindOf = (id) => (isCreatureId(id) ? 'tvor' : (K.OTHERS[id] || K.EGGS[id] || { k: '' }).k);
    const EGG_POOL = Object.fromEntries(K.EGG_IDS.map(id => [id, K.eggPool(id)]));
    // --- Výchova z Hnízda (oddíl 136): tělo (vy) a naučená schopnost (sk) vlastního tvora. Karta, která nese aspoň jedno, hvězdičky
    // talentu nepoužívá. Karta bez výchovy platí postaru (OWN_HP a STARS), takže hra rozehraná před výchovou se dohraje beze změny ---
    // Karta s jedním bodem z jídla (RULES.BODY_OLD) je ze hry rozehrané před 29. 12. 2026 a platí s ním dál
    const BODIES = { ...R.BODY_OLD, ...R.BODY };
    const BODY_IDS = Object.keys(BODIES);
    const SKILL_IDS = Object.keys(R.SKILLS);
    const raisable = (card) => Boolean(card && card.own && K.SPECIES[card.id]);
    const bodyOf = (card) => (raisable(card) && BODY_IDS.includes(card.vy) ? BODIES[card.vy] : null);
    const skillOf = (card) => (raisable(card) && SKILL_IDS.includes(card.sk) ? R.SKILLS[card.sk] : null);
    // Náhrada za schopnost, kterou druh umí sám ({ kw, vedeni } z RULES.SKILL_SWAP), jinak null
    const swapOf = (card) => {
        const swap = skillOf(card) && R.SKILL_SWAP[card.sk];
        return swap && K.SPECIES[card.id].kw.includes(swap.kw) ? swap : null;
    };
    // Síla z Hnízda podle dřívějších pravidel: hvězdičky, nebo jeden bod z jídla (odveta vezme dnešní, Hnizdo.renewDeck)
    const isDated = (card) => !isRaised(card) || Boolean(bodyOf(card) && !R.BODY[card.vy]);
    const isRaised = (card) => Boolean(bodyOf(card) || skillOf(card));
    const starsOf = (card) => ([1, 2, 3].includes(card && card.st) && !isRaised(card) ? card.st : 1);
    // Útok, výdrž a cena karty tvora v balíčku: základ druhu a tělo vlastního dospívajícího či dospělého tvora (card.own). Půjčená karta,
    // karta ze Sbírky a mládě mají own false a základní sílu.
    const creatureStats = (card) => {
        const d = K.SPECIES[card.id] || K.TOKENS[card.id];
        if (isEgg(card)) return { c: K.EGGS[card.id].c, a: K.EGGS[card.id].a, h: K.EGGS[card.id].h };
        if (!d) return null;
        const bonus = bodyOf(card) || starBonus(card);
        return { c: d.c, a: d.a + (bonus.a || 0), h: d.h + (bonus.h || 0) + (card.own && !bodyOf(card) ? R.OWN_HP : 0) };
    };
    // Bonus hvězdiček karty bez výchovy: { a, h, vedeni } z RULES.STARS nebo z vlastní tabulky druhu
    const starBonus = (card) => {
        const d = K.SPECIES[card.id];
        const st = starsOf(card);
        return (d && d.stars && d.stars[st]) || R.STARS[st] || {};
    };
    // Vědění karty tvora: schopnost druhu a k ní číselné bonusy těla, náhrady za naučenou schopnost, nebo hvězdiček staré karty (sečte se
    // útok, výdrž, dobrání a výdrž hrdiny). Naučená schopnost, která není číslo, tu není (skillOf)
    const vedeniOf = (card) => {
        const own = (K.SPECIES[card.id] && K.SPECIES[card.id].ab.vedeni) || null;
        const more = [own, (bodyOf(card) || starBonus(card)).vedeni, (swapOf(card) || {}).vedeni].filter(Boolean);
        if (!more.length) return null;
        const out = {};
        for (const v of more) for (const [k, n] of Object.entries(v)) out[k] = (out[k] || 0) + n;
        return out;
    };
    // Karta do hry: jen platné údaje o síle (výchovu má jen vlastní tvor)
    const cardIn = (card, u) => {
        const own = raisable(card);
        const out = { ...card, u, st: starsOf(card), own };
        if (!bodyOf(card)) delete out.vy;
        if (!skillOf(card)) delete out.sk;
        return out;
    };
    const costOf = (card) => (def(card.id) ? def(card.id).c : 99);
    const abOf = (c) => (def(c.id) && def(c.id).ab) || {};
    const has = (c, k) => Boolean(c && c.kw && c.kw.includes(k));
    const dropKw = (c, k) => { if (c.kw.includes(k)) c.kw = c.kw.filter(x => x !== k); };
    const addKw = (c, k) => { if (!c.kw.includes(k)) c.kw = [...c.kw, k]; };
    const visible = (c) => !has(c, 'skryty');

    // Platný balíček: RULES.DECK karet, CREATURES tvorů různých druhů a OTHERS dalších karet (každá jiná, z nich nejvýš jedno vejce).
    // Vrací '' nebo důvod.
    const validateDeck = (deck) => {
        if (!Array.isArray(deck) || deck.length !== R.DECK) return `Balíček musí mít ${R.DECK} karet.`;
        const creatures = deck.filter(card => card && K.SPECIES[card.id]);
        const others = deck.filter(card => card && (K.OTHERS[card.id] || K.EGGS[card.id]));
        if (creatures.length !== R.CREATURES || others.length !== R.OTHERS) return `Balíček má mít ${R.CREATURES} tvorů a ${R.OTHERS} dalších karet.`;
        if (new Set(creatures.map(card => card.id)).size !== creatures.length) return 'Každý druh smí být v balíčku jen jednou.';
        if (others.filter(isEgg).length > R.EGG_MAX) return 'V balíčku smí být jen jedno vejce.';
        if (new Set(others.map(card => card.id)).size !== others.length) return 'Každá další karta smí být v balíčku jen jednou.';
        return '';
    };

    // --- Okruhy otázek (85.20): jen s aspoň OKRUH_MIN známými položkami ---
    const OKRUHY = Okruhy.OKRUHY.filter(row => row[3] >= R.OKRUH_MIN).map(([t, k, n, known]) => ({ t, k, n, known, key: `${t}:${k}` }));
    const OKRUH_TOPICS = [...new Set(OKRUHY.map(o => o.t))];

    // --- Hrdina a strana ---
    // hero = { name, hp (start), m (Moudrost parťáka, 0 = Mudrlant bez parťáka, má jednu radu), ob: [{ t: téma, s: hvězdičky oboru }], fem, sp, look… }
    const heroHpOf = (pouto) => R.HERO_HP + Math.floor(Math.max(0, Math.min(5, pouto || 0)) / 2);
    const adviceOf = (m) => (m >= 1 ? R.ADVICE[Math.min(5, m)] || 0 : R.ADVICE_NO_PARTNER);
    const makeSide = (input, st) => {
        const hero = { name: '', hp: R.HERO_HP, m: 0, ob: [], ...(input.hero || {}) };
        hero.hp = Math.max(1, Math.round(hero.hp));
        const deck = input.deck.map(card => cardIn(card, ++st.uid));
        return {
            name: input.name || hero.name || '', hero, hp: hero.hp, max0: hero.hp,
            deck, hand: [], board: [], secrets: [], mana: 0, cap: 0, manaNext: 0, clover: false, fat: 0, mul: false,
            correct: false, adv: Number.isInteger(input.advice) ? input.advice : adviceOf(hero.m), used: {}, last: '',
            topics: Array.isArray(input.topics) ? input.topics.filter(t => OKRUH_TOPICS.includes(t)) : [],
            bot: input.bot || null, bs: input.bs || ''
        };
    };

    // Nová hra: { seed, sides: [A, B] } nebo { seed, me: A, opponent: B } (A, B = { name, hero, deck (RULES.DECK karet), bot?, topics?
    // (oblíbená témata pro okruhy, když chybí obory), advice? (počet rad, jinak podle Moudrosti hrdiny), bs? (semínko bota) }), first = kdo začíná
    // (jinak podle semínka). Vrací stav ve fázi mulligan s rozdanými kartami (začínající 3, druhý 4 a Čtyřlístek).
    const newGame = ({ seed, sides: list, me, opponent, first } = {}) => {
        const sides = list || (me && opponent ? [me, opponent] : null);
        if (!seed || !Array.isArray(sides) || sides.length !== 2) throw new Error('Nová hra potřebuje semínko a dvě strany.');
        for (const side of sides) { const why = validateDeck(side && side.deck); if (why) throw new Error(why); }
        const st = { v: VERSION, kv: K.VERSION, seed: String(seed), rn: 0, uid: 0, phase: 'mulligan', cur: 0, first: 0, turn: 0, n: [0, 0], ac: 0, p: [], env: null, q: null, win: null };
        if (R.ODKRYTI) st.od = { ...R.ODKRYTI };
        st.p = sides.map(side => makeSide(side, st));
        st.first = first === 0 || first === 1 ? first : (rnd(st) < 0.5 ? 0 : 1);
        st.cur = st.first;
        st.p[st.first].hp += R.FIRST_HP;
        st.p[st.first].max0 += R.FIRST_HP;
        const ev = [];
        st.p.forEach((side, i) => {
            side.deck = shuffleBy(side.deck, () => rnd(st));
            const count = i === st.first ? R.START_HAND[0] : R.START_HAND[1];
            for (let k = 0; k < count; k++) draw(st, i, ev);
        });
        st.p[1 - st.first].clover = true;
        return st;
    };

    // --- Lízání, únava ---
    const draw = (st, s, ev, by) => {
        const side = st.p[s];
        if (!side.deck.length) {
            side.fat += 1;
            side.hp -= side.fat;
            ev.push({ type: 'fatigue', side: s, n: side.fat });
            return;
        }
        const card = side.deck.shift();
        if (side.hand.length >= R.HAND_MAX) { ev.push({ type: 'burn', side: s, by, card: { u: card.u, id: card.id } }); return; }
        side.hand.push(card);
        ev.push({ type: 'draw', side: s, by, card: { u: card.u, id: card.id } });
    };

    // --- Prostředí: útok a výdrž podle společné karty uprostřed ---
    const envDef = (st) => (st.env ? K.OTHERS[st.env.id].env : null);
    const envAtk = (st, c) => {
        const e = envDef(st);
        if (!e) return 0;
        if (e.atkIds && e.atkIds.includes(c.id)) return e.atk;
        if (e.atkKw && (def(c.id).kw || []).includes(e.atkKw)) return e.atk;
        if (e.atkG && c.g === e.atkG) return e.atk;
        if (e.atkAll && !(e.except || []).includes(c.id)) return e.atkAll;
        return 0;
    };
    const envHpFor = (e, c) => (!e || isEgg(c) ? 0 : (e.hpG && c.g === e.hpG ? e.hp : 0) + (e.hpAll || 0));
    // Útok tvora teď: základ (s trvalými posilami), dočasná posila do konce tahu a Prostředí. Vejce nemá útok nikdy
    const atkOf = (st, c) => (isEgg(c) ? 0 : Math.max(0, c.a + (c.tmp || 0) + envAtk(st, c)));
    const setEnv = (st, id, side, ev) => {
        const old = envDef(st);
        const next = id ? K.OTHERS[id].env : null;
        for (const p of st.p) for (const c of p.board) {
            const before = envHpFor(old, c);
            const after = envHpFor(next, c);
            if (before) { c.m -= before; c.h = Math.min(c.h, c.m); }
            if (after) { c.m += after; c.h += after; }
        }
        const gone = st.env;
        st.env = id ? { id, side } : null;
        if (gone) ev.push({ type: 'env-off', id: gone.id });
        if (id) ev.push({ type: 'env', id, side });
    };

    // --- Kdo na koho má: +1 útok, když útočník loví skupinu obránce (skupina, lov druhu, pověst bájných) ---
    const lovOf = (a, d) => {
        if (isEgg(a) || isEgg(d)) return 0;
        const ab = abOf(a);
        const dab = abOf(d);
        return K.GROUPS[a.g].prey.includes(d.g) || (ab.hunt || []).includes(d.g) || (dab.preyTo || []).includes(a.g) ? 1 : 0;
    };

    // --- Tvorové na poli ---
    const sideOf = (st, u) => (st.p[0].board.some(c => c.u === u) ? 0 : st.p[1].board.some(c => c.u === u) ? 1 : -1);
    const findOnBoard = (st, u) => { const s = sideOf(st, u); return s < 0 ? null : st.p[s].board.find(c => c.u === u); };
    const unitOf = (card, u) => {
        const d = def(card.id);
        const stats = creatureStats(card);
        return {
            u, id: card.id, g: d.g || '', a: stats.a, h: stats.h, m: stats.h, kw: [...(d.kw || [])], fr: true, at: 0, frz: 0, na: false, tmp: 0, rt: false,
            enr: false, rb: Boolean(d.ab && d.ab.rebirth), tn: 0, ch: 0, hn: false, kd: false, au: [], card: stripCard(card)
        };
    };
    // Tvor přichází na místo i (nové, nebo místo vejce, ze kterého se vylíhl) a ohlásí ho událost say
    const enter = (st, s, c, i, say, ev) => {
        const side = st.p[s];
        // Aura (kalous, husa): ostatní tví tvorové skupiny +1 výdrž
        for (const o of side.board) {
            const oa = abOf(o).aura;
            if (oa && oa.g === c.g) { c.h += oa.hp; c.m += oa.hp; c.au.push([o.u, oa.hp]); }
        }
        const eh = envHpFor(envDef(st), c);
        if (eh) { c.h += eh; c.m += eh; }
        side.board[i] = c;
        ev.push(say);
        const aura = abOf(c).aura;
        if (aura) for (const o of side.board) if (o !== c && o.g === aura.g) { o.h += aura.hp; o.m += aura.hp; o.au.push([c.u, aura.hp]); ev.push({ type: 'buff', side: s, u: o.u, h: aura.hp, why: 'aura', by: c.u }); }
        return c;
    };
    const summon = (st, s, card, ev, token = false, by = undefined) => {
        const side = st.p[s];
        if (side.board.length >= R.BOARD_MAX) return null;
        const c = unitOf(card, card.u || ++st.uid);
        if (token) { c.card = null; c.tok = true; }
        if (isEgg(c)) c.eg = 0;
        return enter(st, s, c, side.board.length, { type: 'summon', side: s, u: c.u, id: c.id, token: token || undefined, by }, ev);
    };
    // Líhnutí (85.34): na začátku tahu po odpovědi, když jsou známé lucerny. Po správné odpovědi hned, jinak nejpozději v EGG_WAIT. tahu
    // po zahrání. Druh se losuje až teď, takže ho předem neprozradí stav ani view. Vylíhlý tvor má základní sílu a smí hned útočit
    // (na poli leží od minulého tahu). Nikdo ho nezahrál z ruky, takže účinky „když ho zahraješ“ ani Vědění nenastanou.
    const hatchEggs = (st, s, ev) => {
        const side = st.p[s];
        for (const egg of side.board.filter(isEgg)) {
            egg.eg += 1;
            if (!side.correct && egg.eg < R.EGG_WAIT) continue;
            const pool = EGG_POOL[egg.id];
            const id = pool[Math.floor(rnd(st) * pool.length)];
            const c = unitOf({ id, src: 'vejce', st: 1, own: false }, egg.u);
            c.fr = false;
            c.ht = true;
            enter(st, s, c, side.board.indexOf(egg), { type: 'hatch', side: s, u: c.u, id, egg: egg.id }, ev);
        }
    };
    // Karta tvora bez stavu na poli (pro návrat do ruky): jen údaje z balíčku
    const stripCard = (card) => { const out = { ...card }; delete out.u; return out; };

    // Zranění tvora. kind: 'boj' (útok tvora), 'schopnost' (schopnost tvora), 'pomucka', 'prostredi', 'lest'. why = kterou naučenou
    // schopností (jen Lov). Vrací udělené zranění.
    const hurt = (st, s, t, n, src, kind, ev, why = '') => {
        if (n <= 0 || t.h <= 0) return 0;
        // Vejce není tvor: rozbít ho jde jen útokem
        if (isEgg(t) && kind !== 'boj') return 0;
        if (has(t, 'nospell') && (kind === 'pomucka' || kind === 'prostredi')) return 0;
        const ignore = kind === 'boj' && src && abOf(src).ignoreArmor;
        const info = { type: 'hit', side: s, u: t.u, n: 0, base: n, kind, by: src ? src.u : undefined };
        if (why) info.why = why;
        // Ochrana (136.2): jen v tahu soupeře. Co zachytí celé, k tomu Ocas nemusí, větší ztrátu zastaví on a štít zůstane
        const shield = t.sh && s !== st.cur && !ignore ? t.sh : 0;
        if (has(t, 'ocas') && !ignore && n > shield) { dropKw(t, 'ocas'); ev.push({ ...info, ocas: true }); return 0; }
        let dmg = n;
        if (has(t, 'pancir') && !ignore) { dmg -= 1; info.pancir = 1; }
        if (has(t, 'svine') && !ignore) { dmg -= 2; info.svine = 2; }
        const e = envDef(st);
        if (e && e.guardShield && has(t, 'hlidka') && !ignore) { dmg -= e.guardShield; info.skala = e.guardShield; }
        if (dmg <= 0) { ev.push(info); return 0; }
        // Až po Pancíři: útok, který zastavil celý on, štít nespotřebuje. Štít zachytí až svůj počet výdrží a zmizí, zbytek (i s jedem) platí
        if (shield) {
            delete t.sh;
            info.ochrana = Math.min(shield, dmg);
            dmg -= info.ochrana;
            if (!dmg) { ev.push(info); return 0; }
        }
        const poison = kind === 'boj' && src && !isEgg(t) && (has(src, 'jed') || (has(src, 'jedptaci') && t.g === 'ptak'));
        // Jed rozhodl, jen když by tvorovi po ztrátě v boji ještě něco zbylo: left = kolik výdrže vzal navíc, ptaci = beruška a pták
        if (poison && t.h > dmg) { info.left = t.h - dmg; if (!has(src, 'jed')) info.ptaci = true; }
        t.h = poison ? 0 : t.h - dmg;
        info.n = dmg;
        if (poison) info.jed = true;
        ev.push(info);
        if (t.h <= 0) saveFromDeath(st, s, t, ev);
        // Až po záchraně: kdo díky Lsti zůstal s 1 výdrží, taky poprvé ztratil výdrž
        const enrage = abOf(t).enrage;
        if (enrage && !t.enr && t.h > 0) { t.enr = true; t.a += enrage; ev.push({ type: 'buff', side: s, u: t.u, a: enrage, why: 'enrage', by: t.u }); }
        // Škrcení (užovka): tvor, kterého zraní v boji, příští tah neútočí
        if (kind === 'boj' && src && has(src, 'skrceni') && t.h > 0 && !isEgg(t)) { t.frz = 1; ev.push({ type: 'freeze', side: s, u: t.u, by: src.u, why: 'skrceni' }); }
        return dmg;
    };
    // Hraje mrtvého (vlastnost) a Lest Dělá mrtvého (jen v tahu soupeře): tvor zůstane s 1 výdrží
    const saveFromDeath = (st, s, t, ev) => {
        if (isEgg(t)) return false;
        if (has(t, 'feign')) { dropKw(t, 'feign'); t.h = 1; ev.push({ type: 'feign', side: s, u: t.u }); return true; }
        // Fénix se poprvé vrátí sám a s plnou výdrží, Lest by mu jen uškodila, proto počká
        if (s !== st.cur && !t.rb && takeSecret(st, s, 'mrtvy-brouk', ev, { u: t.u })) { t.h = 1; ev.push({ type: 'feign', side: s, u: t.u }); return true; }
        return false;
    };
    const healCreature = (s, c, n, ev, by, kind = '') => {
        if (isEgg(c)) return;
        const before = c.h;
        c.h = Math.min(c.m, c.h + n);
        if (c.h > before) ev.push({ type: 'heal', side: s, u: c.u, n: c.h - before, by, ...(kind ? { kind } : {}) });
    };
    const healHero = (st, s, n, ev, by, why = '') => {
        const side = st.p[s];
        const next = Math.max(side.hp, Math.min(side.max0, side.hp + n));
        if (next > side.hp) { const more = next - side.hp; side.hp = next; ev.push({ type: 'heal', side: s, hero: true, n: more, by, ...(why ? { why } : {}) }); }
    };
    const heroHit = (st, s, n, ev, why, by) => {
        if (n <= 0) return;
        st.p[s].hp -= n;
        ev.push({ type: 'hit', side: s, hero: true, n, why, by });
    };
    // Lsti: takeSecret spustí a odstraní Lest strany s (jen v tahu soupeře), vrací true, když tam byla
    const takeSecret = (st, s, id, ev, extra = {}) => {
        if (s === st.cur) return false;
        const side = st.p[s];
        const i = side.secrets.findIndex(x => x.id === id);
        if (i < 0) return false;
        side.secrets.splice(i, 1);
        ev.push({ type: 'secret', side: s, id, ...extra });
        return true;
    };
    const hasSecret = (st, s, id) => s !== st.cur && st.p[s].secrets.some(x => x.id === id);

    // Za koho hrdina ztratí výdrž: za každého tvora kromě kuřátka a vrabce z hejna. Ti se nepočítají nikdy, ani když je někdo zahrál
    // z ruky (Lest Kukaččí vejce, návrat do ruky), aby stejná karta na poli neznamenala pokaždé něco jiného (85.46). Vejce tvor není
    const countsLoss = (c) => !isEgg(c) && !c.tok && !K.TOKENS[c.id];
    // Úklid po zásazích: tvorové s výdrží 0 se vracejí domů (fénix se jednou vrátí s plnou výdrží), konec hry podle hrdinů
    const cleanup = (st, ev) => {
        const lost = [0, 0];
        // Vždy nejdřív strana na tahu: telefon hráče na druhé straně počítá hru zrcadlově a pořadí událostí musí mít stejné jako server
        const order = [st.cur, 1 - st.cur];
        for (const s of order) {
            const side = st.p[s];
            const gone = [];
            for (const c of [...side.board]) {
                if (c.h > 0) continue;
                if (c.rb) { c.rb = false; c.h = c.m; c.fr = true; c.frz = 0; c.na = false; delete c.op; delete c.sh; ev.push({ type: 'rebirth', side: s, u: c.u }); continue; }
                side.board = side.board.filter(x => x !== c);
                gone.push(c.u);
                ev.push({ type: 'death', side: s, u: c.u, id: c.id });
                if (countsLoss(c)) lost[s] += 1;
            }
            if (gone.length && !R.AURA_STAYS) for (const c of side.board) {
                const less = c.au.filter(([u]) => gone.includes(u)).reduce((sum, [, hp]) => sum + hp, 0);
                if (less) { c.au = c.au.filter(([u]) => !gone.includes(u)); c.m -= less; c.h = Math.min(c.h, c.m); }
            }
        }
        // Za poražené tvory ztratí výdrž jejich hrdina: jeden zásah za všechny najednou (n = tvorů)
        if (st.od && st.od.loss) for (const s of order) heroHit(st, s, lost[s] * st.od.loss, ev, 'ztrata');
        checkWin(st, ev);
    };
    const checkWin = (st, ev) => {
        if (st.win) return;
        const dead = st.p.map(side => side.hp <= 0);
        if (!dead[0] && !dead[1]) return;
        finish(st, dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0, 'hero', ev);
    };
    const finish = (st, winner, why, ev) => {
        st.win = { side: winner, why };
        st.phase = 'over';
        st.q = null;
        ev.push({ type: 'win', side: winner, why });
    };

    // --- Okruhy v tahu: tři konkrétní okruhy (obor parťáka, obor tvorů v balíčku, náhodný), 85.20 ---
    const okruhOk = (side, o) => (side.used[o.key] || 0) < R.OKRUH_USES && side.last !== o.key;
    const pickOkruh = (st, side, topics, taken, avoidTopics = []) => {
        let pool = OKRUHY.filter(o => topics.includes(o.t) && okruhOk(side, o) && !taken.has(o.key));
        const fresh = pool.filter(o => !avoidTopics.includes(o.t));
        if (fresh.length) pool = fresh;
        if (!pool.length) return null;
        const ts = [...new Set(pool.map(o => o.t))];
        const t = ts[Math.floor(rnd(st) * ts.length)];
        const inTopic = pool.filter(o => o.t === t);
        return inTopic[Math.floor(rnd(st) * inTopic.length)];
    };
    // Obory tvorů v balíčku strany: { téma: [jména tvorů] } (vlastní tvorové s obory, karta nese ob a name)
    const deckObory = (side) => {
        const out = {};
        for (const card of [...side.deck, ...side.hand, ...side.board.map(c => c.card).filter(Boolean)]) {
            for (const t of (card && card.ob) || []) (out[t] = out[t] || []).push(card.name || (K.SPECIES[card.id] ? card.id : ''));
        }
        return out;
    };
    const questionOptions = (st, seen = []) => {
        const side = st.p[st.cur];
        const taken = new Set(seen);
        const opts = [];
        const add = (o, extra) => { if (!o) return; taken.add(o.key); opts.push({ t: o.t, k: o.k, n: o.n, key: o.key, ...extra }); };
        const heroTopics = side.hero.ob.map(o => o.t).filter(t => OKRUH_TOPICS.includes(t));
        const fallback = (src) => {
            const pref = pickOkruh(st, side, side.topics, taken, opts.map(o => o.t));
            if (pref) return add(pref, { src: 'oblibene' });
            add(pickOkruh(st, side, OKRUH_TOPICS, taken, opts.map(o => o.t)), { src });
        };
        const o1 = pickOkruh(st, side, heroTopics, taken);
        if (o1) add(o1, { src: 'partak', stars: (side.hero.ob.find(o => o.t === o1.t) || {}).s || 1 });
        else fallback('nahoda');
        const obory = deckObory(side);
        const o2 = pickOkruh(st, side, Object.keys(obory), taken, opts.map(o => o.t));
        if (o2) { const names = obory[o2.t]; add(o2, { src: 'tvor', who: names[Math.floor(rnd(st) * names.length)] }); }
        else fallback('nahoda');
        add(pickOkruh(st, side, OKRUH_TOPICS, taken, opts.map(o => o.t)), { src: 'nahoda' });
        // Pojistka: kdyby všechny okruhy došly (nemůže se stát, okruhů je přes sto), nabídne se cokoli
        while (opts.length < 3) { const o = OKRUHY.find(x => !taken.has(x.key)); add(o, { src: 'nahoda' }); }
        return opts;
    };
    const questionChoices = (state) => (state.phase === 'topic' && state.q ? state.q.opts.map(o => ({ ...o })) : []);
    // Jiné tři okruhy v tomtéž tahu: po pauze proti člověku (duel-server.js), ať si k nim hráč během ní nemůže hledat odpovědi
    const redrawTopics = (state) => {
        if (state.phase !== 'topic' || !state.q) return state;
        const st = clone(state);
        st.q = { ...st.q, opts: questionOptions(st, state.q.opts.map(o => o.key)) };
        return st;
    };
    // Téma vybraného okruhu pro generátor otázek v UI: { topic, categories, tier, key } (85.6)
    const questionTopic = (state) => {
        if (!state.q || state.q.pick < 0) return null;
        const o = state.q.opts[state.q.pick];
        return { topic: o.t, categories: [o.k], tier: 'known', key: o.key, name: o.n, src: o.src };
    };

    // --- Průběh tahu ---
    const beginTurn = (st, ev) => {
        st.n[st.cur] += 1;
        st.turn += 1;
        st.ac = 0;
        st.phase = 'topic';
        st.q = { opts: questionOptions(st), pick: -1, adv: false };
        ev.push({ type: 'turn', side: st.cur, n: st.n[st.cur] });
        ev.push({ type: 'question', side: st.cur, opts: st.q.opts.map(o => ({ ...o })) });
    };
    // Po odpovědi: lucerny, začátek tahu tvorů (Rychlý, uspání, ještěrka, světluška, chameleon, krtník), dobrání karty
    const startOfTurn = (st, ev) => {
        const s = st.cur;
        const side = st.p[s];
        side.cap = Math.min(R.MANA_MAX, st.n[s]);
        side.mana = side.cap + (side.correct ? 1 : 0) + side.manaNext;
        side.manaNext = 0;
        for (const c of side.board) {
            const ab = abOf(c);
            c.fr = false; c.at = 0; c.tn += 1;
            delete c.op;
            delete c.sh;
            c.na = c.frz > 0;
            if (c.frz > 0) c.frz -= 1;
            if (ab.start && ab.start.atkUp && c.a < ab.start.max) { c.a += ab.start.atkUp; ev.push({ type: 'buff', side: s, u: c.u, a: ab.start.atkUp, why: 'start', by: c.u }); }
            if (ab.start && ab.start.mana) { side.mana += ab.start.mana; ev.push({ type: 'mana-bonus', side: s, u: c.u, n: ab.start.mana, by: c.u }); }
            if (has(c, 'restealth') && !has(c, 'skryty')) { addKw(c, 'skryty'); ev.push({ type: 'stealth', side: s, u: c.u, by: c.u, why: 'restealth' }); }
            if (c.hn) { c.hn = false; addKw(c, 'skryty'); ev.push({ type: 'stealth', side: s, u: c.u, by: c.u, why: 'restealthOnce' }); }
            if (ab.krtnik && !c.kd && c.tn >= ab.krtnik.turn) {
                c.kd = true;
                dropKw(c, 'skryty');
                ev.push({ type: 'stealth-off', side: s, u: c.u, by: c.u });
                heroHit(st, 1 - s, ab.krtnik.dmg, ev, 'krtnik', c.u);
            }
        }
        ev.push({ type: 'mana', side: s, n: side.mana, cap: side.cap, bonus: side.correct ? 1 : 0 });
        cleanup(st, ev);
        if (st.win) return;
        hatchEggs(st, s, ev);
        // Správná odpověď posílí do konce tahu všechny tvory, kteří teď na poli jsou (i právě vylíhlé)
        if (side.correct && st.od && st.od.atk) for (const c of side.board) if (!isEgg(c)) { c.tmp += st.od.atk; ev.push({ type: 'buff', side: s, u: c.u, a: st.od.atk, temp: true, why: 'odpoved' }); }
        draw(st, s, ev);
        // První svítání: správná odpověď přidá kartu navíc. S prázdným balíčkem nic, ať za ni nikdo neztratí výdrž
        const env = envDef(st);
        if (side.correct && env && env.drawCorrect) for (let i = 0; i < env.drawCorrect && side.deck.length; i++) draw(st, s, ev);
        cleanup(st, ev);
        if (st.win) return;
        st.phase = 'main';
    };
    const endOfTurn = (st, ev) => {
        const s = st.cur;
        const side = st.p[s];
        const foe = st.p[1 - s];
        // Dočasné posily končí všem naráz a jako první, až potom schopnosti na konci tahu
        for (const c of side.board) if (c.tmp) { const more = c.tmp; c.tmp = 0; ev.push({ type: 'buff', side: s, u: c.u, a: -more, why: 'temp-end' }); }
        for (const c of [...side.board]) {
            if (c.h <= 0) continue;
            c.rt = false;
            const e = abOf(c).end;
            if (!e) continue;
            if (e.healOther) {
                const o = side.board.filter(x => x !== c && !isEgg(x) && x.h > 0 && x.h < x.m).sort((x, y) => (y.m - y.h) - (x.m - x.h) || x.u - y.u)[0];
                if (o) healCreature(s, o, e.healOther, ev, c.u);
            }
            if (e.grow) { c.h += e.grow; c.m += e.grow; ev.push({ type: 'buff', side: s, u: c.u, h: e.grow, why: 'end', by: c.u }); }
            if (e.healFull) healCreature(s, c, c.m, ev, c.u);
            if (e.pingAll) for (const t of [...foe.board]) hurt(st, 1 - s, t, e.pingAll, c, 'schopnost', ev);
            if (e.pingHero) heroHit(st, 1 - s, e.pingHero, ev, c.id, c.u);
            if (e.healHero) healHero(st, s, e.healHero, ev, c.u);
            if (e.chick && c.ch < e.chick && side.board.length < R.BOARD_MAX) { c.ch += 1; summon(st, s, { id: 'kure' }, ev, true, c.u); }
        }
        for (const c of side.board) { c.na = false; c.tmp = 0; c.rt = false; }
        cleanup(st, ev);
        const env = envDef(st);
        if (!st.win && env && env.endDmgAll) {
            for (let k = 0; k < 2; k++) for (const t of [...st.p[k].board]) hurt(st, k, t, env.endDmgAll, null, 'prostredi', ev);
            cleanup(st, ev);
        }
        // Cesta slunce: uzdraví zraněné tvory hráče, kterému tah právě končí
        if (!st.win && env && env.endHeal) for (const c of side.board) healCreature(s, c, env.endHeal, ev, undefined, 'prostredi');
    };
    const nextTurn = (st, ev) => {
        if (st.win) return;
        if (st.n[0] >= R.TURN_CAP && st.n[1] >= R.TURN_CAP) {
            const [a, b] = [st.p[0].hp, st.p[1].hp];
            finish(st, a === b ? -1 : a > b ? 0 : 1, 'cap', ev);
            return;
        }
        st.cur = 1 - st.cur;
        st.p[st.cur].correct = false;
        beginTurn(st, ev);
    };

    // --- Cíle ---
    // Na koho jde zaútočit (bez Hlídky): viditelní tvorové soupeře a jeho vejce. Karty vejce vybrat nesmí (playTargets)
    const enemyTargets = (st, s) => st.p[1 - s].board.filter(visible);
    // Druh cíle pro zahrání karty: 'enemy', 'bounce' (tvor soupeře do ceny N), 'own', 'ownOther' (jiný tvůj tvor) nebo ''
    const playTargetKind = (card) => {
        const d = def(card.id);
        if (!d) return '';
        if (isCreatureId(card.id)) {
            const p = d.ab.play || {};
            if (p.dmg || p.entangle) return 'enemy';
            if (p.bounce) return 'bounce';
            if (p.buffOther) return 'ownOther';
            return '';
        }
        return d.k === 'pomucka' ? d.target || '' : '';
    };
    const playTargets = (st, s, card) => {
        const kind = playTargetKind(card);
        if (kind === 'enemy') return enemyTargets(st, s).filter(c => !isEgg(c) && !(K.OTHERS[card.id] && has(c, 'nospell') && K.OTHERS[card.id].eff.dmg));
        if (kind === 'bounce') return enemyTargets(st, s).filter(c => !isEgg(c) && costOf(c.card || { id: c.id }) <= def(card.id).ab.play.bounce);
        if (kind === 'own' || kind === 'ownOther') return st.p[s].board.filter(c => !isEgg(c));
        return [];
    };
    const guardsOf = (st, s) => st.p[s].board.filter(c => has(c, 'hlidka') && visible(c));
    const maxAttacks = (c) => (has(c, 'dvojity') ? 2 : 1);
    // Koho na poli soupeře tvor dosáhne: Hlídka chrání ostatní před každým, jen Přelet ji obletí
    const inReach = (st, s, c) => { const guards = guardsOf(st, 1 - s); return guards.length && !has(c, 'prelet') ? guards : enemyTargets(st, s); };
    // Čerstvě zahraný tvor bez Rychlého a Výpadu smí v tomhle tahu jen na odkryté tvory
    const onlyOpen = (c) => c.fr && !has(c, 'rychly') && !c.rt && !has(c, 'vypad');
    const isOpen = (c) => Boolean(c && c.op);
    // Smí tvor teď útočit? (strana na tahu, fáze main, nezahraný v tomto tahu nebo Rychlý / Výpad nebo má před sebou odkrytého,
    // neuspaný, s útokem nad 0)
    const canAttack = (st, s, c) => st.phase === 'main' && s === st.cur && c.h > 0 && !c.na && c.at < maxAttacks(c) && atkOf(st, c) > 0
        && (!onlyOpen(c) || inReach(st, s, c).some(isOpen));
    const heroAttackable = (st, s, c) => !has(c, 'noface') && !(c.fr && !has(c, 'rychly') && !c.rt) && (!guardsOf(st, 1 - s).length || has(c, 'prelet'));
    const attackTargets = (st, s, c) => {
        if (!canAttack(st, s, c)) return [];
        const list = inReach(st, s, c);
        const out = (onlyOpen(c) ? list.filter(isOpen) : list).map(t => t.u);
        if (heroAttackable(st, s, c)) out.push('hero');
        return out;
    };

    // --- Zahrání karty ---
    const playCard = (st, s, action, ev) => {
        const side = st.p[s];
        const i = side.hand.findIndex(card => card.u === action.u);
        if (i < 0) return 'Tahle karta v ruce není.';
        const card = side.hand[i];
        const d = def(card.id);
        const kind = kindOf(card.id);
        if (d.c > side.mana) return 'Na tuhle kartu nemáš dost luceren.';
        if ((kind === 'tvor' || kind === 'vejce') && side.board.length >= R.BOARD_MAX) return 'Pole je plné.';
        if (kind === 'lest' && (side.secrets.length >= R.SECRETS_MAX || side.secrets.some(x => x.id === card.id))) return 'Víc Lstí teď nastražit nejde.';
        const targets = playTargets(st, s, card);
        let target = null;
        if (action.target !== undefined && action.target !== null) {
            target = targets.find(c => c.u === action.target);
            if (!target) return 'Na tohle mířit nejde.';
        } else if (targets.length) return 'Vyber cíl.';
        else if (kind === 'pomucka' && K.OTHERS[card.id].target) return 'Tahle Pomůcka teď nemá na koho působit.';
        side.mana -= d.c;
        side.hand.splice(i, 1);
        ev.push({ type: 'play', side: s, u: card.u, id: card.id, kind, target: target ? target.u : undefined });
        if (kind === 'tvor') playCreature(st, s, card, target, ev);
        else if (kind === 'vejce') summon(st, s, card, ev);
        else if (kind === 'pomucka') playPomucka(st, s, card, target, ev);
        else if (kind === 'prostredi') setEnv(st, card.id, s, ev);
        else if (kind === 'lest') { side.secrets.push({ u: card.u, id: card.id, open: false }); ev.push({ type: 'secret-set', side: s, u: card.u, id: card.id }); }
        cleanup(st, ev);
        return '';
    };
    const playCreature = (st, s, card, target, ev) => {
        const side = st.p[s];
        const c = summon(st, s, card, ev);
        const p = abOf(c).play || {};
        const foe = 1 - s;
        if (p.dmg && target) hurt(st, foe, target, p.dmg + (p.dmgVs && target.g === p.dmgVs ? 1 : 0), c, 'schopnost', ev);
        if (p.dmgAll) for (const t of [...st.p[foe].board]) hurt(st, foe, t, p.dmgAll, c, 'schopnost', ev);
        if (p.teamAtk) for (const o of side.board) if (o !== c && !isEgg(o) && (!p.teamG || o.g === p.teamG)) { o.tmp += p.teamAtk; ev.push({ type: 'buff', side: s, u: o.u, a: p.teamAtk, temp: true, by: c.u }); }
        if (p.reveal) reveal(st, foe, ev, true, c.u);
        if (p.token && side.board.length < R.BOARD_MAX) summon(st, s, { id: 'vrabcik' }, ev, true, c.u);
        if (p.buffOther && target) { target.h += p.buffOther; target.m += p.buffOther; ev.push({ type: 'buff', side: s, u: target.u, h: p.buffOther, by: c.u }); }
        if (p.healTeam) for (const o of side.board) healCreature(s, o, p.healTeam, ev, c.u);
        if (p.manaNow) { side.mana += p.manaNow; ev.push({ type: 'mana-bonus', side: s, u: c.u, n: p.manaNow, by: c.u }); }
        if (p.entangle && target) { target.frz = 1; ev.push({ type: 'freeze', side: foe, u: target.u, by: c.u }); }
        if (p.bounce && target) bounce(st, foe, target, ev, c.u);
        // Vědění: karta zahraná v tahu se správnou odpovědí
        const v = vedeniOf(c.card || { id: c.id });
        const skill = skillOf(c.card);
        if (v || skill) c.vd = side.correct ? 1 : 0; // bonus nastal / nenastal, řekne to detail karty na poli (duel-texty.js)
        if (v && side.correct) {
            ev.push({ type: 'knowledge', side: s, u: c.u, id: c.id });
            if (v.atk) c.a += v.atk;
            if (v.hp) { c.h += v.hp; c.m += v.hp; }
            if (v.atk || v.hp) ev.push({ type: 'buff', side: s, u: c.u, a: v.atk || 0, h: v.hp || 0, why: 'vedeni' });
            for (let k = 0; k < (v.draw || 0); k++) draw(st, s, ev);
            if (v.heroHp) { side.hp += v.heroHp; ev.push({ type: 'heal', side: s, hero: true, n: v.heroHp, over: true }); }
        }
        if (skill && side.correct && !swapOf(c.card)) useSkill(st, s, c, skill, ev);
        cleanup(st, ev);
        if (st.win || !side.board.includes(c)) return;
        // Lsti soupeře, které čekají na zahrání tvora
        if (takeSecret(st, foe, 'kukacci-vejce', ev)) {
            const fside = st.p[foe];
            const chick = { id: 'kure', src: 'lest', st: 1, own: false, u: ++st.uid };
            if (fside.hand.length < R.HAND_MAX) { fside.hand.push(chick); ev.push({ type: 'draw', side: foe, card: { u: chick.u, id: chick.id } }); }
            else ev.push({ type: 'burn', side: foe, card: { u: chick.u, id: chick.id } });
        }
        if (takeSecret(st, foe, 'mlha', ev, { u: c.u })) { c.frz = 1; ev.push({ type: 'freeze', side: s, u: c.u }); }
    };
    // Naučená schopnost z Hnízda (oddíl 136), jen při zahrání v tahu se správnou odpovědí. Události nesou by = kdo a why = 'umi-' a schopnost
    const useSkill = (st, s, c, skill, ev) => {
        const foe = 1 - s;
        // Kdo nemá komu pomoct, koho uspat ani komu vrátit výdrž, je sám o něco odolnější
        const helpSelf = (why) => { c.h += skill.alone; c.m += skill.alone; ev.push({ type: 'buff', side: s, u: c.u, h: skill.alone, by: c.u, why }); };
        if (skill.rush) { c.rt = true; ev.push({ type: 'rush', side: s, u: c.u, by: c.u, why: 'umi-r' }); }
        if (skill.hit) { const t = strongest(st, foe); if (t) hurt(st, foe, t, skill.hit, c, 'schopnost', ev, 'umi-l'); }
        if (skill.freeze) {
            const t = strongest(st, foe, true);
            if (t) { t.frz = 1; ev.push({ type: 'freeze', side: foe, u: t.u, by: c.u, why: 'umi-s' }); }
            else helpSelf('umi-s');
        }
        if (skill.team) {
            const others = st.p[s].board.filter(o => o !== c && !isEgg(o));
            for (const o of others) { o.h += skill.team; o.m += skill.team; ev.push({ type: 'buff', side: s, u: o.u, h: skill.team, by: c.u, why: 'umi-p' }); }
            if (!others.length) helpSelf('umi-p');
        }
        if (skill.shield) { c.sh = skill.shield; ev.push({ type: 'shield', side: s, u: c.u, by: c.u, why: 'umi-b' }); }
        // Hrdina, kterého právě porazila únava, už zachránit nejde
        if (skill.heal && st.p[s].hp > 0) {
            if (st.p[s].hp < st.p[s].max0) healHero(st, s, skill.heal, ev, c.u, 'umi-c');
            else helpSelf('umi-c');
        }
    };
    // Koho najde Lov a Uspávání mezi tvory strany s: nejvyšší útok, jak ho ukazuje karta, při shodě nižší výdrž, pak ten, kdo je na poli
    // nejdéle. Skrytého tvora ani vejce nenajdou. awake = jen ti, kdo ještě nespí (Uspávání neuspí dvakrát téhož)
    const strongest = (st, s, awake = false) => st.p[s].board.filter(c => visible(c) && !isEgg(c) && c.h > 0 && !(awake && c.frz))
        .reduce((best, c) => { const more = best ? atkOf(st, c) - atkOf(st, best) : 1; return more > 0 || (more === 0 && c.h < best.h) ? c : best; }, null);
    // Odhalení (puštík bradatý: Lsti i skryté tvory, Lupa: jen Lsti). Odhalená Lest zůstává a dál čeká na svou podmínku (rozhodnuto v 85.0)
    const reveal = (st, s, ev, creatures = true, by = undefined) => {
        const side = st.p[s];
        for (const x of side.secrets) if (!x.open) { x.open = true; ev.push({ type: 'secret-open', side: s, u: x.u, id: x.id, by }); }
        if (creatures) for (const c of side.board) if (has(c, 'skryty')) { dropKw(c, 'skryty'); ev.push({ type: 'stealth-off', side: s, u: c.u, by }); }
    };
    const bounce = (st, s, target, ev, by) => {
        const side = st.p[s];
        side.board = side.board.filter(c => c !== target);
        const card = target.card ? { ...target.card, u: target.u } : { id: target.id, src: 'token', st: 1, own: false, u: target.u };
        const room = side.hand.length < R.HAND_MAX;
        if (room) side.hand.push(card);
        ev.push({ type: 'return', side: s, u: target.u, id: target.id, by });
        if (!room) ev.push({ type: 'burn', side: s, by, card: { u: card.u, id: card.id } });
    };
    const playPomucka = (st, s, card, target, ev) => {
        const side = st.p[s];
        const foe = 1 - s;
        if (takeSecret(st, foe, 'ozvena', ev, { id2: card.id })) return;
        const d = K.OTHERS[card.id];
        const e = side.correct && d.ved ? d.ved : d.eff;
        if (side.correct && d.ved) ev.push({ type: 'knowledge', side: s, u: card.u, id: card.id });
        if (e.buff && target) {
            const buffOne = (c) => { c.a += e.buff.a || 0; c.h += e.buff.h || 0; c.m += e.buff.h || 0; ev.push({ type: 'buff', side: s, u: c.u, a: e.buff.a || 0, h: e.buff.h || 0 }); };
            buffOne(target);
            if (e.second) { const o = side.board.filter(c => c !== target && !isEgg(c)).sort((x, y) => (y.a + y.h) - (x.a + x.h) || x.u - y.u)[0]; if (o) buffOne(o); }
        }
        if (e.temp && target) { target.tmp += e.temp; ev.push({ type: 'buff', side: s, u: target.u, a: e.temp, temp: true }); }
        if (e.rush && target) target.rt = true;
        if (e.healHero) healHero(st, s, e.healHero, ev);
        if (e.healTeam) for (const c of side.board) healCreature(s, c, e.healTeam, ev);
        if (e.freeze && target) { target.frz = 1; ev.push({ type: 'freeze', side: foe, u: target.u }); }
        if (e.dmg && target) hurt(st, foe, target, e.dmg, null, 'pomucka', ev);
        if (e.dmgAll) for (const t of [...st.p[foe].board]) hurt(st, foe, t, e.dmgAll, null, 'pomucka', ev);
        if (e.revealSecrets) reveal(st, foe, ev, false);
        for (let k = 0; k < (e.draw || 0); k++) draw(st, s, ev);
        if (e.manaNext) { side.manaNext += e.manaNext; ev.push({ type: 'mana-next', side: s, n: e.manaNext }); }
    };

    // --- Útok ---
    const attack = (st, s, action, ev) => {
        const side = st.p[s];
        const foe = 1 - s;
        const a = side.board.find(c => c.u === action.u);
        if (!a) return 'Tenhle tvor na poli není.';
        if (isEgg(a)) return 'Vejce neútočí.';
        const targets = attackTargets(st, s, a);
        const want = action.target === 'hero' ? 'hero' : action.target;
        if (!targets.includes(want)) return canAttack(st, s, a) ? 'Na tohle teď útočit nejde.' : 'Tenhle tvor teď útočit nemůže.';
        let d = want === 'hero' ? null : st.p[foe].board.find(c => c.u === want);
        ev.push({ type: 'attack', side: s, u: a.u, target: want });
        a.at += 1;
        // Kdo zaútočí na hrdinu, odkryje se (platí, i když ho Lest pošle jinam). Na prázdném poli soupeře ne (st.od.clear), vejce tvor není
        if (!d && st.od && !(st.od.clear && st.p[foe].board.every(isEgg))) a.op = 1;
        // Útočník se tím odhalí (Skrytý), sovice sněžná se příští tah jednou znovu skryje
        if (has(a, 'skryty')) {
            dropKw(a, 'skryty');
            ev.push({ type: 'stealth-off', side: s, u: a.u });
        }
        // Rozhoduje první útok, i když ji předtím odhalil soupeř
        if (has(a, 'restealthOnce')) { dropKw(a, 'restealthOnce'); a.hn = true; }
        // Ježura se útokem rozvine a zásahy ji už zraňují naplno
        if (has(a, 'svine')) dropKw(a, 'svine');
        // Lsti soupeře na útok
        if (takeSecret(st, foe, 'ostruzini', ev, { u: a.u })) {
            const life = a.rb;
            hurt(st, s, a, 3, null, 'lest', ev);
            cleanup(st, ev);
            // Koho to porazilo, ten už nezaútočí, ani Fénix, který se hned vrátil
            if (st.win || !side.board.includes(a) || a.h <= 0 || life !== a.rb) return '';
        }
        if (d && !isEgg(d) && takeSecret(st, foe, 'ukryt', ev, { u: d.u })) { ev.push({ type: 'miss', side: s, u: a.u }); return ''; }
        if (!d && st.p[foe].board.length < R.BOARD_MAX && takeSecret(st, foe, 'hejno', ev)) {
            const first = summon(st, foe, { id: 'vrabcik' }, ev, true);
            summon(st, foe, { id: 'vrabcik' }, ev, true);
            d = first;
            ev.push({ type: 'redirect', side: s, u: a.u, target: first.u });
        }
        if (!d) {
            heroHit(st, foe, atkOf(st, a), ev, 'attack');
        } else {
            const lov = lovOf(a, d);
            const kick = isEgg(d) ? 0 : abOf(a).kick || 0;
            let out = atkOf(st, a) + lov + kick;
            const fan = has(d, 'vejir') && out > 0;
            if (fan) out = Math.max(0, out - 2);
            if (lov) ev.push({ type: 'lov', side: s, u: a.u, target: d.u, n: lov });
            const dealt = hurt(st, foe, d, out, a, 'boj', ev);
            // Vějíř vzal celý útok: ať je vidět, že páv výdrž neztratil
            if (fan && !out) ev.push({ type: 'hit', side: foe, u: d.u, n: 0, kind: 'boj', by: a.u, vejir: true });
            const dDown = d.h <= 0;
            let back = 0;
            // Odkrytý tvor se nebrání: útočníkovi se od něj nic nestane
            const calm = isOpen(d);
            if (!(has(a, 'first') && dDown) && !calm) {
                back = hurt(st, s, a, atkOf(st, d), d, 'boj', ev);
                const thorns = abOf(d).thorns;
                if (thorns) hurt(st, s, a, thorns, d, 'schopnost', ev);
            }
            // Hořká kapka: pták, který berušku zraní, se vrací domů
            if (!calm && has(d, 'jedptaci') && a.g === 'ptak' && dealt > 0 && a.h > 0) { a.h = 0; ev.push({ type: 'hit', side: s, u: a.u, n: 0, jed: true, kind: 'boj', why: 'jedptaci', by: d.u }); saveFromDeath(st, s, a, ev); }
            // Koho beruška sama zranila, toho už porazil její zásah. Kdo díky Lsti zůstal s 1 výdrží, tomu podruhé neublíží
            if (has(a, 'jedptaci') && d.g === 'ptak' && back > 0 && dealt <= 0 && d.h > 0) { d.h = 0; ev.push({ type: 'hit', side: foe, u: d.u, n: 0, jed: true, kind: 'boj', why: 'jedptaci', by: a.u }); saveFromDeath(st, foe, d, ev); }
            if (!calm && abOf(d).freezeAttacker && a.h > 0) { a.frz = 1; ev.push({ type: 'freeze', side: s, u: a.u, by: d.u }); }
            const killed = d.h <= 0 && !isEgg(d);
            // Útočník, který padl už v boji, po útoku nic ztratit nemůže, Lest proto počká na dalšího
            if (a.h > 0 && takeSecret(st, foe, 'varovne-barvy', ev, { u: a.u })) hurt(st, s, a, 2, null, 'lest', ev);
            cleanup(st, ev);
            if (killed && !st.win && side.board.includes(a) && a.h > 0) {
                const k = abOf(a).onKill;
                if (k && k.draw) draw(st, s, ev, a.u);
                if (k && k.heal) healCreature(s, a, k.heal, ev, a.u);
                if (k && k.again) { a.at -= 1; ev.push({ type: 'again', side: s, u: a.u, by: a.u }); }
                cleanup(st, ev);
            }
            return '';
        }
        // Hra končí ve chvíli, kdy hrdina přijde o poslední výdrž. Lest poraženého hrdiny už z výhry remízu neudělá
        checkWin(st, ev);
        if (st.win) return '';
        if (takeSecret(st, foe, 'varovne-barvy', ev, { u: a.u })) hurt(st, s, a, 2, null, 'lest', ev);
        cleanup(st, ev);
        return '';
    };

    // --- Akce: apply / applyMut ---
    // Akce: { type: 'mulligan', side, cards: [u] } | { type: 'topic', i } | { type: 'advice' } | { type: 'answer', correct }
    // | { type: 'play', u, target? } | { type: 'attack', u, target: u | 'hero' } | { type: 'clover' } | { type: 'end' }
    // | { type: 'concede', side }. Kromě mulliganu a vzdání hraje vždy strana na tahu (state.cur).
    const applyMut = (st, action, ev = []) => {
        if (!action || typeof action.type !== 'string') return 'Neznámá akce.';
        if (st.v !== VERSION || st.kv !== K.VERSION) return 'Tahle hra je ze starší verze, začni novou.';
        if (st.phase === 'over') return 'Hra už skončila.';
        const s = st.cur;
        const side = st.p[s];
        if (action.type === 'concede') {
            const who = action.side === 0 || action.side === 1 ? action.side : s;
            finish(st, 1 - who, 'concede', ev);
            return '';
        }
        if (st.phase === 'mulligan') {
            if (action.type !== 'mulligan' || (action.side !== 0 && action.side !== 1)) return 'Teď se vyměňují karty.';
            const me = st.p[action.side];
            if (me.mul) return 'Karty už jsou vyměněné.';
            const back = (Array.isArray(action.cards) ? action.cards : []).filter(u => me.hand.some(card => card.u === u));
            if (new Set(back).size !== back.length) return 'Každou kartu jde vrátit jen jednou.';
            const returned = me.hand.filter(card => back.includes(card.u));
            me.hand = me.hand.filter(card => !back.includes(card.u));
            me.deck = shuffleBy([...me.deck, ...returned], () => rnd(st));
            for (let k = 0; k < returned.length; k++) draw(st, action.side, ev);
            me.mul = true;
            ev.push({ type: 'mulligan', side: action.side, n: returned.length });
            if (st.p[0].mul && st.p[1].mul) beginTurn(st, ev);
            return '';
        }
        st.ac += 1;
        const error = applyTurn(st, action, ev, s, side);
        if (error) st.ac -= 1;
        return error;
    };
    // Akce ve fázích topic, question a main (chyba vrací se před jakoukoli změnou stavu)
    const applyTurn = (st, action, ev, s, side) => {
        if (st.phase === 'topic') {
            if (action.type !== 'topic') return 'Nejdřív vyber okruh.';
            const i = Number.isInteger(action.i) && action.i >= 0 && action.i < st.q.opts.length ? action.i : -1;
            if (i < 0) return 'Takový okruh v nabídce není.';
            st.q.pick = i;
            st.phase = 'question';
            ev.push({ type: 'topic', side: s, i, okruh: { ...st.q.opts[i] } });
            return '';
        }
        if (st.phase === 'question') {
            if (action.type === 'advice') {
                if (side.adv <= 0 || st.q.adv) return 'Hrdina teď poradit nemůže.';
                side.adv -= 1;
                st.q.adv = true;
                const o = st.q.opts[st.q.pick];
                ev.push({ type: 'advice', side: s, left: side.adv, inObor: side.hero.ob.some(x => x.t === o.t) });
                return '';
            }
            if (action.type !== 'answer') return 'Nejdřív odpověz.';
            const o = st.q.opts[st.q.pick];
            side.correct = action.correct === true;
            side.used[o.key] = (side.used[o.key] || 0) + 1;
            side.last = o.key;
            ev.push({ type: 'answer', side: s, correct: side.correct, key: o.key });
            startOfTurn(st, ev);
            return '';
        }
        // fáze main
        if (action.type === 'play') return playCard(st, s, action, ev);
        if (action.type === 'attack') return attack(st, s, action, ev);
        if (action.type === 'clover') {
            if (!side.clover) return 'Čtyřlístek už nemáš.';
            side.clover = false;
            side.mana += 1;
            ev.push({ type: 'clover', side: s });
            return '';
        }
        if (action.type === 'end') {
            ev.push({ type: 'end', side: s });
            endOfTurn(st, ev);
            nextTurn(st, ev);
            return '';
        }
        return 'Tohle teď nejde.';
    };
    const apply = (state, action, { trace = false } = {}) => {
        const st = clone(state);
        const events = [];
        const frames = [];
        // Snímek hned po každé události, ať UI umí akci přehrát po krocích a nemusí si pravidla počítat znovu
        const ev = trace ? { push: (e) => { events.push(e); frames.push(clone(st)); } } : events;
        const error = applyMut(st, action, ev);
        if (error) return { state, events: [], error, ...(trace ? { frames: [] } : {}) };
        return { state: st, events, error: '', ...(trace ? { frames } : {}) };
    };

    // --- Co jde teď udělat (pro UI, boty a testy) ---
    const legalActions = (st, side) => {
        if (st.phase === 'over') return [];
        const out = [{ type: 'concede', side }];
        if (st.phase === 'mulligan') return st.p[side].mul ? out : [{ type: 'mulligan', side, cards: [] }, ...out];
        if (side !== st.cur) return out;
        const me = st.p[side];
        if (st.phase === 'topic') return [...st.q.opts.map((o, i) => ({ type: 'topic', i })), ...out];
        if (st.phase === 'question') return [{ type: 'answer', correct: true }, { type: 'answer', correct: false }, ...(me.adv > 0 && !st.q.adv ? [{ type: 'advice' }] : []), ...out];
        for (const card of me.hand) {
            const d = def(card.id);
            const kind = kindOf(card.id);
            if (d.c > me.mana) continue;
            if ((kind === 'tvor' || kind === 'vejce') && me.board.length >= R.BOARD_MAX) continue;
            if (kind === 'lest' && (me.secrets.length >= R.SECRETS_MAX || me.secrets.some(x => x.id === card.id))) continue;
            const targets = playTargets(st, side, card);
            if (targets.length) for (const t of targets) out.push({ type: 'play', u: card.u, target: t.u });
            else if (!(kind === 'pomucka' && K.OTHERS[card.id].target)) out.push({ type: 'play', u: card.u });
        }
        for (const c of me.board) for (const t of attackTargets(st, side, c)) out.push({ type: 'attack', u: c.u, target: t });
        if (me.clover) out.push({ type: 'clover' });
        out.push({ type: 'end' });
        return out;
    };

    // --- Co smí strana vidět (skrytá informace, 85.14): ruku, balíček a Lsti soupeře ne, vlastní balíček jen počet ---
    const HIDDEN = { hidden: true };
    const view = (st, side) => {
        const v = clone(st);
        v.seed = '';
        v.p.forEach((p, i) => {
            p.deck = p.deck.map(() => ({ ...HIDDEN }));
            if (i !== side) {
                p.hand = p.hand.map(() => ({ ...HIDDEN }));
                p.secrets = p.secrets.map(x => (x.open ? x : { ...HIDDEN }));
                p.bs = '';
            }
        });
        return v;
    };
    // Události pro jednu stranu: líznutá karta soupeře bez karty, zahraná a nastražená Lest soupeře bez názvu
    const eventsFor = (events, side) => events.map(e => {
        if (e.side === side) return e;
        if (e.type === 'draw') return { type: e.type, side: e.side, by: e.by };
        if (e.type === 'play' && e.kind === 'lest') return { type: e.type, side: e.side, u: e.u, kind: e.kind };
        if (e.type === 'secret-set') return { type: e.type, side: e.side };
        return e;
    });

    // Zkratky akcí podle návrhu API (85.12), každá vrací { state, events, error } jako apply
    const mulligan = (state, side, cards) => apply(state, { type: 'mulligan', side, cards });
    const chooseTopic = (state, i) => apply(state, { type: 'topic', i });
    const advice = (state) => apply(state, { type: 'advice' });
    const answer = (state, correct) => apply(state, { type: 'answer', correct });

    // Postavení pozice (návod s řízenou hrou a testy): place dá tvora z karty rovnou na pole bez účinků při příchodu, ready = smí hned
    // útočit; giveCard dá kartu do ruky. Obojí vrací { state, u } a původní stav nemění.
    const place = (state, side, card, { ready = true } = {}) => {
        const st = clone(state);
        const c = summon(st, side, cardIn(card, ++st.uid), []);
        if (!c) return { state, u: 0 };
        if (ready) c.fr = false;
        return { state: st, u: c.u };
    };
    const giveCard = (state, side, card) => {
        const st = clone(state);
        const u = ++st.uid;
        st.p[side].hand.push(cardIn(card, u));
        return { state: st, u };
    };

    // Výsledek hry pro stranu: 'win', 'loss', 'draw' nebo '' (hra běží)
    const resultFor = (st, side) => (!st.win ? '' : st.win.side === -1 ? 'draw' : st.win.side === side ? 'win' : 'loss');

    // Pomocné výpočty pro boty a UI (nic nemění)
    const rules = { def, kindOf, isCreatureId, isEgg, creatureStats, costOf, abOf, has, visible, atkOf, envAtk, lovOf, guardsOf, canAttack, attackTargets, heroAttackable, playTargets, playTargetKind, enemyTargets, maxAttacks, hasSecret, isOpen, onlyOpen, countsLoss, strongest };

    return {
        VERSION, OKRUHY, OKRUH_TOPICS, rndKey, shuffleBy, clone, validateDeck, heroHpOf, adviceOf, creatureStats, vedeniOf, bodyOf, skillOf, swapOf, isRaised, isDated, newGame, apply, applyMut, legalActions,
        questionChoices, questionTopic, redrawTopics, view, eventsFor, resultFor, mulligan, chooseTopic, advice, answer, place, giveCard, rules
    };
});
// ===== nest-partak.js =====
// Hnízdo: chytrý parťák a jedna Moudrost, část logiky nest.js (docs/sovicka/47-schopnosti-k-necemu.md, rozhodnutí hráče 13. 12. 2026).
// Schopnost určuje, jak dobře tvor dělá svou práci. Moudrost parťáka:
// - Pomoc mimo obor (jen trénink a procvičování): nápověda parťáka (škrtne špatnou možnost) s Moudrostí 4 i v příbuzných tématech
//   (TOPIC_FAMILIES), s Moudrostí 5 v jakémkoli tématu; mimo obor jednou denně v tématu (jako ★). Kvíz dne beze změny (hintInfo jen
//   s { outside: true }, které app.js posílá jen z tréninku).
// - Přivolat parťáka (jen trénink a procvičování, SUMMON_PLACES = výčet POVOLENÝCH míst): asi každá 6.–8. otázka (SUMMON_GAP ze semínka),
//   nejvýš SUMMON_MAX× za trénink. Rada má druhy podle toho, jak si je parťák jistý (ADVICE_PLAN): jistě, myslím, jedna ze dvou,
//   vyřazení, tip naslepo a poctivé „nevím“. Celková šance, že rada pomůže, je přesně PARTAK_ACCURACY podle Moudrosti (+5 bodů ve
//   vlastním oboru, nejvýš 95 %); slova odpovídají skutečnosti („jistě“ ≥ 95 %, „myslím“ asi 70–85 %, „tipla bych“ skoro jako mince).
//   Otázka, ve které se spletl (nebo kterou nevěděl), se mu zapamatuje (c.pz, nejvýš PARTAK_MEMORY_MAX): příště ji ví jistě.
// - Jedna Moudrost místo dvou: učení dospělého v Sovím lese (oddíl 26, c.mw = počet správných odpovědí) přidává jiskry Moudrosti,
//   jednu za každé LEARN_PER_SPARK správné odpovědi (learnSparks, započítá nest.js sparkCounts). Dárky za učení zůstávají jako milníky
//   podle počtu odpovědí (WISDOM_XP a WISDOM_REWARDS z nest-les.js, klíč moud|tvor|n beze změny).
// - Nová dovednost: když Moudrost dosáhne 4 nebo 5, hnízdo to jednou oznámí (událost moudrost-up, c.mn = nejvyšší oznámená úroveň).
// nest.js volá create(ctx) za nápovědou parťáka; výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu a bez sítě.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestPartak = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { clone, fail, has, isAdult, isDay, isMasc, isObject, lookOf, phaseOf, rand, SPECIES } = ctx;

    // --- Přesnost parťáka podle Moudrosti (pírka 1–5) ---
    const PARTAK_ACCURACY = { 1: 0.55, 2: 0.65, 3: 0.75, 4: 0.85, 5: 0.92 };
    const PARTAK_OBOR_BONUS = 0.05;
    const PARTAK_ACCURACY_MAX = 0.95;
    const partakAccuracy = (m, inObor = false) => Math.min(PARTAK_ACCURACY_MAX, (PARTAK_ACCURACY[Math.max(1, Math.min(5, m || 1))]) + (inObor ? PARTAK_OBOR_BONUS : 0));

    // --- Druhy rady ---
    // S jistě (jedna možnost), L myslím (jedna), D jedna ze dvou (dvě možnosti), E vyřazení (jedna možnost to určitě není),
    // G tip naslepo (jedna, jen Moudrost 1–2), N poctivé „nevím“ (nic se neoznačí a bod se neubere, jen Moudrost 1–2).
    // ADVICE_PLAN[m][typ] = [podíl rad, cílová přesnost]: součet podíl × přesnost = PARTAK_ACCURACY[m] (±0,2 bodu). Rada se losuje ve dvou krocích:
    // nejdřív jestli pomůže (s přesností parťáka), pak druh podle vah pro „pomůže“ (podíl × přesnost) či „nepomůže“ (podíl × (1 − přesnost)).
    // Tak je celková šance přesně podle tabulky a každý druh má svou přesnost (jistě ≥ 95 %, vyřazení ≥ 95 %, myslím 70–85 %…).
    const ADVICE_TYPES = ['S', 'L', 'D', 'E', 'G', 'N'];
    const ADVICE_PLAN = {
        1: { S: [0.04, 0.97], L: [0.14, 0.72], D: [0.22, 0.56], E: [0.12, 0.96], G: [0.40, 0.43], N: [0.08, 0] },
        2: { S: [0.08, 0.97], L: [0.24, 0.70], D: [0.24, 0.65], E: [0.14, 0.96], G: [0.26, 0.44], N: [0.04, 0] },
        3: { S: [0.14, 0.97], L: [0.40, 0.70], D: [0.32, 0.62], E: [0.14, 0.96] },
        4: { S: [0.32, 0.97], L: [0.38, 0.77], D: [0.16, 0.70], E: [0.14, 0.96] },
        5: { S: [0.52, 0.98], L: [0.30, 0.82], D: [0.06, 0.80], E: [0.12, 0.97] }
    };
    const ADVICE_WEIGHTS = Object.fromEntries(Object.entries(ADVICE_PLAN).map(([m, plan]) => [m, {
        hit: Object.entries(plan).filter(([, [q, a]]) => q * a > 0).map(([t, [q, a]]) => [t, q * a]),
        miss: Object.entries(plan).filter(([, [q, a]]) => q * (1 - a) > 0).map(([t, [q, a]]) => [t, q * (1 - a)])
    }]));
    // Jistota v bublině (tečky 0–3) a vzhled označení: plné (jistě), čárkované (myslím, jedna ze dvou), tečkované (tip), přeškrtnuté (vyřazení)
    const ADVICE_CONF = { S: 3, L: 2, E: 2, D: 1, G: 1, N: 0 };
    const ADVICE_MARK = { S: 'sure', L: 'lean', D: 'lean', G: 'guess', E: 'out', N: '' };
    const pickWeighted = (list, r) => {
        const total = list.reduce((s, [, w]) => s + w, 0);
        let at = r * total;
        for (const [id, w] of list) { if (at < w) return id; at -= w; }
        return list[list.length - 1][0];
    };
    // Věty rady: {A} a {B} = názvy možností (v aplikaci nejsou písmena, možnosti mají jen text), f = tvor je ona
    const PHRASES = {
        S: [() => 'Tohle vím jistě: {A}.', () => 'Určitě {A}. To znám.', (f) => `{A}! Tím jsem si ${f ? 'jistá' : 'jistý'}.`, () => 'Jasně že {A}.'],
        L: [() => 'Myslím, že je to {A}.', (f) => `Asi {A}, ale ${f ? 'jistá' : 'jistý'} si nejsem.`, () => 'Nejspíš {A}.', (f) => `${f ? 'Řekla' : 'Řekl'} bych {A}.`],
        D: [() => 'Je to {A}, nebo {B}. Víc nevím.', () => 'Buď {A}, nebo {B}.', () => 'Jedno z těch dvou: {A}, nebo {B}.'],
        E: [() => 'Nevím, ale {A} to určitě není.', () => '{A} to nebude.', () => 'Vím jen, že {A} je špatně.'],
        G: [(f) => `Netuším, ${f ? 'tipla' : 'tipl'} bych {A}.`, () => 'Hádám {A}, ale jen naslepo.', (f) => `Nevím. ${f ? 'Zkusila' : 'Zkusil'} bych {A}.`],
        N: [() => 'Tohle opravdu nevím, promiň.', () => 'Tady ti neporadím, to neznám.', () => 'Na tohle si nevzpomenu. Promiň.']
    };
    // Šablona věty ({A}, {B}) a hotový text s názvy možností
    const adviceText = (type, v, labels = [], fem = true) => {
        const list = PHRASES[type] || PHRASES.N;
        const template = list[((v % list.length) + list.length) % list.length](fem);
        return { template, text: template.replace('{A}', labels[0] || '').replace('{B}', labels[1] || '') };
    };

    // Rada parťáka k otázce. info = advisorInfo, choices = možnosti otázky ({ label, correct }), removed = index možnosti škrtnuté
    // nápovědou parťáka (nepočítá se), seed a key = semínko hráče a otázky (stejná otázka týž den = stejná rada).
    // Vrací { type, hit, picks (označené možnosti), out (vyřazená, -1), conf, mark, v, template, text, cost (0 u „nevím“, jinak 1) }.
    const advise = (info, choices, { seed = 'semeno', key = '', removed = -1 } = {}) => {
        const list = Array.isArray(choices) ? choices : [];
        const shown = list.map((c, i) => i).filter(i => i !== removed && list[i]);
        const right = shown.filter(i => list[i].correct);
        const wrong = shown.filter(i => !list[i].correct);
        if (!info || right.length !== 1 || !wrong.length) return null;
        const r = (k) => rand(seed, `rada|${key}|${k}`);
        const pick = (pool, k) => pool[Math.floor(r(k) * pool.length) % pool.length];
        const sure = Boolean(info.remembered);
        const hit = sure || r('trefa') < info.accuracy;
        const weights = ADVICE_WEIGHTS[Math.max(1, Math.min(5, info.m || 1))];
        let type = sure ? 'S' : pickWeighted(hit ? weights.hit : weights.miss, r('druh'));
        // Jedna ze dvou potřebuje aspoň tři možnosti (jinak by označila všechno): místo ní „myslím“
        if (type === 'D' && shown.length < 3) type = 'L';
        const one = hit ? right[0] : pick(wrong, 'spatna');
        let picks = [];
        let out = -1;
        if (type === 'D') {
            const other = hit ? pick(wrong, 'druha') : pick(wrong.filter(i => i !== one), 'druha');
            picks = [one, other].sort((a, b) => (r('poradi') < 0.5 ? a - b : b - a));
        } else if (type === 'E') out = hit ? pick(wrong, 'pryc') : right[0];
        else if (type !== 'N') picks = [one];
        const v = Math.floor(r('veta') * PHRASES[type].length);
        const labels = (type === 'E' ? [out] : picks).map(i => String(list[i].label || ''));
        const { template, text } = adviceText(type, v, labels, info.fem);
        return { type, hit: type !== 'N' && hit, picks, out, conf: ADVICE_CONF[type], mark: ADVICE_MARK[type], v, template, text, labels, cost: type === 'N' ? 0 : 1, sure };
    };
    // Reakce po odpovědi: { mood: 'proud' | 'sorry' | 'meh', text }. advice.hit = rada byla dobrá, correct = hráč odpověděl správně
    const REACTIONS = {
        S: [(f) => `${f ? 'Věděla' : 'Věděl'} jsem to!`, (f) => `${f ? 'Říkala' : 'Říkal'} jsem to.`, () => 'Jasná věc!'],
        L: [(f) => `Hurá, ${f ? 'myslela' : 'myslel'} jsem správně!`, () => 'Bylo to ono!', () => 'Dobrý odhad, co?'],
        D: [() => 'Jedna z těch dvou to byla!', (f) => `Napůl jsem to ${f ? 'věděla' : 'věděl'}!`, (f) => `Aspoň jsem to ${f ? 'zúžila' : 'zúžil'}.`],
        E: [(f) => `${f ? 'Říkala' : 'Říkal'} jsem, že tohle ne.`, (f) => `Aspoň jednu jsem ${f ? 'vyřadila' : 'vyřadil'}.`, () => 'Tahle to opravdu nebyla.'],
        G: [() => 'Hurá, trefa naslepo!', () => 'To se mi povedlo!', () => 'Ha, tip vyšel!'],
        meh: [() => 'Škoda! Příště mi věř.', () => 'Nevadí, příště to dáme spolu.', () => 'Škoda, tentokrát to nevyšlo.'],
        miss: [(f) => `Promiň, ${f ? 'spletla' : 'spletl'} jsem se. Příště už to budu vědět.`, (f) => `Jejda, to jsem ${f ? 'netrefila' : 'netrefil'}. Zapamatuju si to.`, (f) => `Tak tohle jsem ${f ? 'nevěděla' : 'nevěděl'}. Už to vím.`],
        missSure: [(f) => `Jejda, a to jsem si ${f ? 'byla tak jistá' : 'byl tak jistý'}! Zapamatuju si to.`, (f) => `Promiň, ${f ? 'spletla' : 'spletl'} jsem se, i když jsem si ${f ? 'byla jistá' : 'byl jistý'}. Příště už to budu vědět.`, (f) => `To mě mrzí, tohle jsem ${f ? 'měla' : 'měl'} jinak v hlavě. Už to vím.`],
        N: [() => 'Aha, tak tohle! Zapamatuju si to.', () => 'Teď už to vím i já.', () => 'Příště už to budu vědět.']
    };
    const reactionOf = (advice, correct, fem = true, seed = 'semeno', key = '') => {
        if (!advice) return null;
        const group = advice.type === 'N' ? 'N' : !advice.hit ? (advice.type === 'S' ? 'missSure' : 'miss') : correct ? advice.type : 'meh';
        const list = REACTIONS[group];
        const text = list[Math.floor(rand(seed, `reakce|${key}|${group}`) * list.length) % list.length](fem);
        return { mood: advice.type === 'N' || !advice.hit ? 'sorry' : correct ? 'proud' : 'meh', text, group };
    };

    // --- Přivolat parťáka: kde a jak často ---
    // Jen trénink a procvičování: výčet POVOLENÝCH míst (whitelist) jako HINT_PLACES. Kvíz dne, Dnešní otázky, výzvy, turnaj, liga, Boss,
    // Bleskovka, Přežití, Půlnoční výzva, Tajemná otázka, Dobývání a každý budoucí režim ne, dokud ho sem někdo výslovně nepřidá.
    const SUMMON_PLACES = { practice: ['topic', 'mix', 'collection', 'obor', 'mistakes', 'review'] };
    const summonAllowed = (where = {}) => Boolean(where) && where.screen === 'round' && typeof where.mode === 'string' && has(SUMMON_PLACES, where.mode)
        && SUMMON_PLACES[where.mode].includes(where.pool) && !where.daily && !where.challenge && !where.quiz && !where.timed && !where.ranked;
    // Odstup mezi nabídkami: 6–8 otázek (k = kolikátá nabídka v tréninku), nejvýš SUMMON_MAX nabídek za trénink
    const SUMMON_GAP = [6, 8];
    const SUMMON_MAX = 3;
    const summonGap = (seed, k) => SUMMON_GAP[0] + Math.floor(rand(seed, `privolat|${k}`) * (SUMMON_GAP[1] - SUMMON_GAP[0] + 1));
    // Kolikáté otázky tréninku dostanou nabídku (1 = první otázka): pro přehled a testy, aplikace jde otázku po otázce (partak-rada-ui.js)
    const summonPlan = (seed, gap = 0) => { const out = []; let at = 0; for (let k = 0; k < SUMMON_MAX; k++) { at += gap || summonGap(seed, k); out.push(at); } return out; };

    // --- Pomoc mimo obor (Moudrost 4 a 5) ---
    // Příbuzná témata: stejné skupiny jako na úvodní obrazovce (Svět a dějiny, Příroda a věda), jen Kultura a sport je rozdělená
    // na umění a volný čas (sport s uměním nesouvisí)
    const TOPIC_FAMILIES = [
        ['zemepis', 'vlajky', 'historie', 'mytologie'],
        ['biologie', 'geologie', 'chemie', 'fyzika', 'technika'],
        ['umeni', 'architektura', 'hudba', 'literatura', 'film'],
        ['sport', 'jidlo']
    ];
    const relatedTopics = (topic) => { const family = TOPIC_FAMILIES.find(f => f.includes(topic)); return family ? family.filter(t => t !== topic) : []; };
    const REACH_FROM = { related: 4, any: 5 };
    // Kam parťák dosáhne mimo své obory: 'related' (Moudrost 4, téma příbuzné některému oboru), 'any' (Moudrost 5), '' nikam
    const hintReach = (state, c, id, topic, today) => {
        if (!c || !ctx.TOPIC_IDS.includes(topic)) return '';
        const m = (ctx.traitsOf(state, c, id, today) || { m: 1 }).m;
        if (m >= REACH_FROM.any) return 'any';
        if (m >= REACH_FROM.related && (c.ob || []).some(t => relatedTopics(t).includes(topic))) return 'related';
        return '';
    };

    // --- Paměť chyb (c.pz: klíč otázky téma:položka → den) ---
    const PARTAK_MEMORY_MAX = 60;
    const MEMORY_KEY = /^[a-z]{3,14}:[A-Za-z0-9_.|-]{1,80}$/;
    const keepNewest = (map) => Object.fromEntries(Object.entries(map).sort((a, b) => (a[1] === b[1] ? (a[0] < b[0] ? -1 : 1) : a[1] < b[1] ? 1 : -1)).slice(0, PARTAK_MEMORY_MAX));
    const cleanMemory = (raw) => {
        const out = {};
        if (isObject(raw)) for (const [key, day] of Object.entries(raw)) if (MEMORY_KEY.test(key) && isDay(day)) out[key] = day;
        return keepNewest(out);
    };
    const knows = (c, key) => Boolean(c && c.pz && MEMORY_KEY.test(key) && c.pz[key]);
    // Parťák se spletl (nebo nevěděl): otázku si zapamatuje, příště ji ví jistě
    const rememberMiss = (input, id, key, today) => {
        const c0 = input && input.c && input.c[id];
        if (!c0 || !c0.hatched || !MEMORY_KEY.test(key) || !isDay(today)) return fail(input, 'Tohle si zapamatovat nejde.');
        const state = clone(input);
        const c = state.c[id];
        c.pz = cleanMemory({ ...(c.pz || {}), [key]: today });
        return { state, ok: true };
    };

    // Kdo radí v otázce: parťák (Nest.partnerId), v Karetním duelu hrdina (who = id tvora), jeho Moudrost, jestli je téma jeho obor a jestli si otázku pamatuje.
    // null = parťák není (žádný dospělý parťák ani vylíhnutý tvor doma)
    const advisorInfo = (state, topic, key, today, who = '') => {
        const id = state ? who || ctx.partnerId(state) : '';
        const c = id ? state.c[id] : null;
        if (!c || !c.hatched) return null;
        const m = (ctx.traitsOf(state, c, id, today) || { m: 1 }).m;
        const inObor = (c.ob || []).includes(topic);
        const remembered = knows(c, key);
        return {
            id, name: c.name || SPECIES[c.sp].short, fem: !isMasc(c, state, id), m, inObor, remembered,
            accuracy: remembered ? 1 : partakAccuracy(m, inObor), look: lookOf(c), phase: phaseOf(c)
        };
    };

    // --- Jedna Moudrost: učení v lese přidává jiskry Moudrosti ---
    // Převod: c.mw (počet správných odpovědí při učení v lese, dřív body úrovně moudrosti) zůstává a dává floor(c.mw / 2) jisker Moudrosti.
    // Stará úroveň 10 (54 odpovědí) = 27 jisker = 4 pírka navíc, tedy zhruba plná Moudrost; nic se nebere (dárky za úrovně zůstaly
    // pod svými klíči, peříčka i předměty z nich hráč má).
    const LEARN_PER_SPARK = 2;
    const learnSparks = (c) => Math.floor(((c && c.mw) || 0) / LEARN_PER_SPARK);
    // Učí se v lese (Moudrost dospělého v lese roste učením, i bez role parťáka či strážce)
    const learnGrows = (c) => Boolean(c && c.w === 'forest' && isAdult(c));
    // Přehled učení pro profil sovy v lese: { count (správné odpovědi), m (pírka Moudrosti), prog (šestiny, null = Moudrost neroste),
    // left (odpovědí do dalšího pírka, null), gift ({ at, left, reward } další milník dárku, null = všechny dárky dané), day }
    const learnView = (state, id, today) => {
        const c = state && state.c && state.c[id];
        if (!c || !c.hatched || !isAdult(c)) return null;
        const count = c.mw || 0;
        const m = (ctx.traitsOf(state, c, id, today) || { m: 1 }).m;
        const progress = ctx.traitProgress(state, c, id, today);
        const prog = progress && learnGrows(c) ? progress.m : null;
        const left = prog === null ? null : (ctx.SPARK_COST - prog) * LEARN_PER_SPARK - (count % LEARN_PER_SPARK);
        const XP = ctx.WISDOM_XP;
        const at = XP.findIndex((x, i) => i > 0 && x > count);
        const gift = at > 0 ? { at: XP[at], left: XP[at] - count, reward: ctx.WISDOM_REWARDS[at + 1] || null } : null;
        return { count, m, prog, left, gift, day: c.mwd || '', top: m >= ctx.TRAIT_MAX };
    };

    // --- Nová dovednost: Moudrost 4 (příbuzná témata) a 5 (každé téma), jednou za tvora a úroveň (c.mn) ---
    const settleMoudrostUp = (state, today, events) => {
        for (const [id, c] of Object.entries(state.c)) {
            if (!c.hatched || c.w === 'memory' || phaseOf(c) < 4) continue;
            const m = (ctx.traitsOf(state, c, id, today) || { m: 1 }).m;
            if (m < REACH_FROM.related || m <= (c.mn || 3)) continue;
            c.mn = Math.min(5, m);
            events.push({ kind: 'moudrost-up', id, m: c.mn });
        }
    };
    const upLine = (name, m) => (m >= REACH_FROM.any ? `${name} teď jako parťák poradí v každém tématu!` : `${name} teď jako parťák poradí i v příbuzných tématech!`);
    // Text oznámení: nejvýš dva tvorové jménem, víc jednou větou (po nasazení může jednou přijít víc najednou)
    const moudrostUpText = (state, events) => {
        const list = (events || []).filter(e => e && e.kind === 'moudrost-up' && state.c[e.id]);
        if (!list.length) return '';
        const name = (e) => state.c[e.id].name || SPECIES[state.c[e.id].sp].short;
        if (list.length <= 2) return list.map(e => upLine(name(e), e.m)).join(' ');
        return `${list.length >= 5 ? `${list.length} tvorů` : `${list.length} tvorové`} s velkou Moudrostí teď jako parťáci poradí i mimo svůj obor!`;
    };
    // Věta k Moudrosti, která odemkla dovednost (okno učení v lese, kde se událost settle neukáže)
    const abilityLine = (name, m) => (m >= REACH_FROM.related ? upLine(name, m) : '');

    // Čištění a sloučení polí tvora: pz = paměť chyb parťáka (sjednocení, novější den, nejvýš PARTAK_MEMORY_MAX), mn = oznámená Moudrost
    const cleanPartak = (raw, out) => {
        if (!out.hatched) return;
        const pz = cleanMemory(raw.pz);
        if (Object.keys(pz).length) out.pz = pz;
        if (raw.mn === 4 || raw.mn === 5) out.mn = raw.mn;
    };
    const mergePartak = (x, y, out) => {
        if (!out.hatched) return;
        const pz = { ...((x && x.pz) || {}) };
        for (const [key, day] of Object.entries((y && y.pz) || {})) if (!pz[key] || day > pz[key]) pz[key] = day;
        const clean = cleanMemory(pz);
        if (Object.keys(clean).length) out.pz = clean;
        const mn = Math.max((x && x.mn) || 0, (y && y.mn) || 0);
        if (mn === 4 || mn === 5) out.mn = mn;
    };

    return {
        PARTAK_ACCURACY, PARTAK_OBOR_BONUS, PARTAK_ACCURACY_MAX, ADVICE_TYPES, ADVICE_PLAN, ADVICE_WEIGHTS, ADVICE_CONF, ADVICE_MARK, PHRASES, REACTIONS,
        SUMMON_PLACES, SUMMON_GAP, SUMMON_MAX, TOPIC_FAMILIES, REACH_FROM, PARTAK_MEMORY_MAX, LEARN_PER_SPARK,
        partakAccuracy, adviceText, advise, reactionOf, summonAllowed, summonGap, summonPlan, relatedTopics, hintReach, knows, rememberMiss,
        advisorInfo, learnSparks, learnGrows, learnView, settleMoudrostUp, moudrostUpText, abilityLine, cleanPartak, mergePartak, cleanMemory
    };
});
// ===== duel-server.js =====
// Karetní duel proti lidem: rozhodčí hry na serveru (docs/sovicka/98-duel-proti-lidem.md, oddíly 98.1, 98.3, 98.6, 98.15 a pauza 98.32).
// Čistá logika bez sítě, bez databáze a bez vlastního času: dovnitř jde hra, strana, akce a čas, ven nová hra a zpráva pro každého
// hráče. Edge Function kolem ní (supabase/functions/duel) jen načte a uloží řádek hry. Na server jde v balíku duel-motor-<otisk>.js
// (scripts/duel-motor.js, 98.20), v aplikaci zatím není (index.html ani sw.js ho neznají).
// - Pravidla karet počítá jen duel.js (Duel.apply). Tady jsou hodiny, prázdné tahy, otázka, co kdo smí vidět, a konec hry.
// - Hra: { sv, ver, kind, pamet (co si radící tvorové pamatují), st (celý tajný stav enginu), q (otázka se správnou možností), cl (hodiny), acted, idle, t, t0, over,
//   hv (verze, ve které se naposledy změnila hra, ne jen návrh pauzy), pz (pauza) }.
//   Je to čisté JSON a nikdy nesmí odejít do telefonu. Do telefonu jdou jen zprávy z pack().
// - Zpráva: { ver, hv, view, steps: [{ events, frames }], q, clock, ceka, pz, over }. Hráč je v ní vždy strana 0 a soupeř strana 1, druhému
//   hráči se proto všechno převrací na jediném místě (flipState, flipEvent). frames jsou rozdíly proti view, rozbalí je unpack().
// - Kdo zrovna neodpovídá, dostane q.ceka = true, jen text možností a správnou možnost až po odpovědi soupeře (98.8).
// - Náhoda: createSeededRandom má uvnitř jen 32 bitů, takže by šla ze semínka uhodnout podle vlastních karet. Server proto do každého
//   volání dává nové semínko (opts.seed z crypto) a karty před hrou zamíchá silnou náhodou (opts.random), viz 98.4.
// - Čas je v milisekundách a posílá ho volající. Zpráva nese jen zbývající čas, ať nezáleží na hodinách v telefonu.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./nest-partak.js') : root.MudrlantNestPartak
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelServer = api;
})(typeof self !== 'undefined' ? self : this, (Duel, K, Partak) => {
    'use strict';
    const R = K.RULES;
    // Verze tvaru uložené hry
    const VERSION = 1;
    const T = {
        MULLIGAN: 30000, // výměna karet, oba naráz
        TOPIC: R.TOPIC_SECONDS * 1000, // výběr okruhu
        LOAD: 8000, // než telefon pošle otázku k vybranému okruhu
        ANSWER: R.ANSWER_SECONDS * 1000,
        ADVICE: R.ADVICE_SECONDS * 1000, // do kdy jde požádat o radu
        ADVICE_PAUSE: 1500, // o kolik rada posune hodiny otázky
        MAIN: 60000, // karty a útoky (rozhodnuto 23. 12. 2026)
        MAIN_IDLE: 30000, // totéž, když se hráč v tomhle tahu ještě neozval
        WATCH: 8000, // nejdéle tak dlouho čekají hodiny na přehrání soupeřova tahu
        BACK: 15000, // výběr okruhu po prázdném tahu: do té doby se hráč musí ozvat
        NET: 3000, // rezerva na síť u každého termínu
        AWAY: 20000, // když se tak dlouho neozval nikdo, hodiny začnou znovu (výpadek serveru nebo oba pryč)
        DEAD: 600000, // když se tak dlouho neozval nikdo, hra se zruší
        // Pauza, na které se shodnou oba (98.32)
        PAUSE: 300000, // jak dlouho hra stojí
        PAUSE_ASK: 15000, // na odpověď od chvíle, kdy soupeř návrh uvidí
        PAUSE_SEE: 4000, // než návrh dorazí k soupeři, který čeká a ptá se po 3 s
        PAUSE_SEE_TURN: 16000, // totéž k soupeři na tahu, ten se ptá jednou za 15 s
        PAUSE_AGAIN: 60000, // za jak dlouho po odmítnutí nebo propadnutí smí tentýž hráč navrhnout znovu
        PAUSE_GO: 3000, // odpočet, když chtějí pokračovat oba
        PAUSE_MIN: 20000 // nejmíň tolik času má po pauze hráč na tahu, nikdy ale víc než plný čas téhle části tahu
    };
    const PAUSES = 2; // pauzy za hru dohromady
    const PAUSE_ASKS = 3; // návrhy za hru na hráče
    const IDLE_MAX = 2; // druhý prázdný tah za sebou je prohra
    const MIN_TURNS = 4; // kratší hra se nepočítá a nedá odměnu
    const XP = { win: 100, draw: 50, loss: 10 };
    const PLAY_TYPES = ['play', 'attack', 'clover', 'end'];
    const ACTS_MAX = 12; // nejvíc akcí v jednom volání
    const clone = (x) => JSON.parse(JSON.stringify(x));

    // --- Jména a otázka: co přišlo z telefonu, se ověří, než to uvidí soupeř ---
    // Jméno tvora stejně jako při přenosu na Burze (nest_carry_name ve schema.sql): nejvýš 16 znaků, bez <>&"`\{} a řídicích znaků
    const cleanName = (name) => {
        const text = typeof name === 'string' ? name.trim() : '';
        return text && [...text].length <= 16 && !/[<>&"`\\{}\u0000-\u001f\u007f-\u009f]/.test(text) ? text : '';
    };
    const cleanText = (text, max) => (typeof text === 'string' || typeof text === 'number' ? [...String(text).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim()].slice(0, max).join('') : '');
    const cleanFacts = (list) => (Array.isArray(list) ? list : []).slice(0, 6).map(f => ({ label: cleanText(f && f.label, 60), value: cleanText(f && f.value, 240) })).filter(f => f.label && f.value);
    // Obrázek jen z Wikimedia Commons nebo z naší aplikace, ať cizí telefon nemůže poslat odkaz jinam
    const IMAGE = /^(https:\/\/upload\.wikimedia\.org\/[^\s"'()<>\\]+|(?:data|icons|topics)\/(?!.*\.\.)[\w\-./%]+)$/;
    // Otázka z telefonu hráče: { topic, id, title, text, facts, clue, image, choices: [text nebo { label }] } a zvlášť číslo správné možnosti.
    // Vrací { data, ok } nebo null
    const cleanQuestion = (raw, correct, okruh) => {
        if (!raw || typeof raw !== 'object' || raw.topic !== okruh.t || !Array.isArray(raw.choices)) return null;
        const choices = raw.choices.map(c => cleanText(c && typeof c === 'object' ? c.label : c, 160));
        if (choices.length < 2 || choices.length > 6 || choices.some(c => !c) || new Set(choices).size !== choices.length) return null;
        if (!Number.isInteger(correct) || correct < 0 || correct >= choices.length) return null;
        const id = cleanText(raw.id, 80);
        const title = cleanText(raw.title, 240);
        if (!id || !title) return null;
        const url = raw.image && typeof raw.image.url === 'string' ? raw.image.url : '';
        if (url && (url.length > 600 || !IMAGE.test(url))) return null;
        return {
            ok: correct,
            data: {
                topic: okruh.t, id, title, text: cleanText(raw.text, 1200), image: url ? { url, label: cleanText(raw.image.label, 120) } : null,
                facts: cleanFacts(raw.facts), clue: cleanFacts(raw.clue), choices: choices.map(label => ({ label }))
            }
        };
    };

    // --- Rozdíly mezi snímky: celý snímek po každé události má asi 3 kB, změna mezi dvěma jen pár desítek bajtů ---
    // Uzel: undefined = beze změny, { r } = nová hodnota, { k: { klíč: uzel }, d: [smazané klíče] }
    const isObj = (x) => x !== null && typeof x === 'object';
    const diff = (a, b) => {
        if (a === b) return undefined;
        if (!isObj(a) || !isObj(b) || Array.isArray(a) !== Array.isArray(b) || (Array.isArray(a) && a.length !== b.length)) return { r: b };
        const k = {};
        for (const key of Object.keys(b)) {
            const node = key in a ? diff(a[key], b[key]) : { r: b[key] };
            if (node) k[key] = node;
        }
        const d = Object.keys(a).filter(key => !(key in b));
        if (!Object.keys(k).length && !d.length) return undefined;
        return { k, ...(d.length ? { d } : {}) };
    };
    const patch = (a, node) => {
        if (!node) return a;
        if ('r' in node) return node.r;
        const out = Array.isArray(a) ? [...a] : { ...a };
        for (const key of node.d || []) delete out[key];
        for (const key of Object.keys(node.k)) out[key] = patch(a ? a[key] : undefined, node.k[key]);
        return out;
    };
    // Snímky kroku jako rozdíly: první proti view zprávy, každý další proti předchozímu
    const packFrames = (view, frames) => { let prev = view; return frames.map(f => { const node = diff(prev, f) || 0; prev = f; return node; }); };
    // Pro aplikaci: zpráva zpátky s celými snímky
    const unpack = (msg) => ({ ...msg, steps: (msg.steps || []).map(s => { let prev = msg.view; return { events: s.events, frames: s.frames.map(n => { prev = patch(prev, n); return prev; }) }; }) });

    // --- Co smí strana vidět ---
    // Okruh pro soupeře: bez důvodu nabídky, jinak by jméno tvora (who) prozradilo kartu v balíčku
    const plainOpt = (o) => ({ t: o.t, k: o.k, n: o.n, key: o.key });
    const flipSide = (side) => (side === 0 || side === 1 ? 1 - side : side);
    // Karta soupeře na poli: bez odkazu do jeho Hnízda a bez oborů
    const foeCard = (card) => { if (!card) return card; const out = { ...card }; delete out.ref; delete out.ob; return out; };
    const foeHero = (hero) => { const out = { name: hero.name, hp: hero.hp }; for (const key of ['sp', 'look', 'phase', 'fem']) if (hero[key] !== undefined) out[key] = hero[key]; return out; };
    const hideFor = (st, side) => {
        const v = Duel.view(st, side);
        const foe = v.p[1 - side];
        v.rn = 0;
        foe.topics = [];
        foe.hero = foeHero(foe.hero);
        foe.board = foe.board.map(c => (c.card ? { ...c, card: foeCard(c.card) } : c));
        if (v.q && v.cur !== side) v.q = { ...v.q, opts: v.q.opts.map(plainOpt) };
        return v;
    };
    // Strana 1 vidí hru zrcadlově: sama je vždy strana 0
    const flipState = (v) => ({
        ...v, p: [v.p[1], v.p[0]], cur: 1 - v.cur, first: 1 - v.first, n: [v.n[1], v.n[0]],
        env: v.env ? { ...v.env, side: flipSide(v.env.side) } : v.env, win: v.win ? { ...v.win, side: flipSide(v.win.side) } : v.win
    });
    const flipEvent = (e) => ('side' in e ? { ...e, side: flipSide(e.side) } : e);
    const viewFor = (st, side) => { const v = hideFor(st, side); return side === 1 ? flipState(v) : v; };
    const eventsFor = (events, side) => {
        const list = Duel.eventsFor(events, side).map(e => (e.side === side ? e : e.type === 'question' ? { ...e, opts: e.opts.map(plainOpt) }
            : e.type === 'topic' ? { ...e, okruh: plainOpt(e.okruh) } : e));
        return side === 1 ? list.map(flipEvent) : list;
    };
    // Otázka v tahu pro jednu stranu. ceka = tenhle hráč jen čeká, odpovídá ten druhý (kdo). Správná možnost odejde až po odpovědi, a to
    // oběma stejně: i po návratu na jiném telefonu ji hráč na tahu nesmí najít ve zprávě
    const questionFor = (g, side) => {
        if (g.over || !['topic', 'question', 'main'].includes(g.st.phase)) return null;
        const who = g.st.cur;
        const out = { ceka: side !== who, kdo: g.st.p[who].name };
        if (g.st.phase === 'topic') return { ...out, stav: 'vybira' };
        const okruh = g.st.q && g.st.q.pick >= 0 ? plainOpt(g.st.q.opts[g.st.q.pick]) : null;
        const q = g.q;
        if (!q) return g.st.phase === 'question' ? { ...out, stav: 'nacita', okruh } : null;
        const done = q.pick !== null;
        return {
            ...out, stav: done ? 'hotovo' : 'odpovida', okruh, data: q.data,
            rada: q.adv ? (side === who ? { type: q.adv.type, text: q.adv.text, picks: q.adv.picks, out: q.adv.out, mark: q.adv.mark } : true) : null,
            ...(done ? { pick: q.pick, spravna: q.ok, ok: q.pick === q.ok } : {})
        };
    };
    const clockFor = (g, side, now) => {
        if (g.over || g.cl.phase === 'pauza') return null; // v pauze nikomu nic neběží, její čas nese pz
        const c = g.cl;
        const mine = c.phase === 'mulligan' ? !g.st.p[side].mul : g.st.cur === side;
        return { faze: c.phase, moje: mine, zbyva: Math.max(0, c.end - now), celkem: c.end - c.from, prehrava: c.watch === true };
    };
    const overFor = (g, side) => (!g.over ? null : {
        vysledek: g.over.side === null ? 'zrusena' : g.over.side === -1 ? 'draw' : g.over.side === side ? 'win' : 'loss',
        proc: g.over.why, pocita: g.over.rated, xp: g.over.xp[side], ...(g.over.poPauze ? { poPauze: true } : {})
    });
    // Pauza očima jedné strany. faze: '' (nic), navrh, ano (soupeř souhlasí, začne po odpovědi na otázku), pauza. moje = navrhl ji tenhle hráč.
    // Návrh, který počká, až soupeř odpoví na otázku, má u navrhovatele zbyva null a soupeř o něm zatím neví. odp = jak dopadl můj poslední
    // návrh ('ne', 'cas'), znovu = za kolik ms smím navrhnout, start = za kolik ms se po pauze hraje
    const pauseFor = (g, side, now) => {
        const { pz } = g;
        if (!pz || g.over) return null;
        const s = pz.stav;
        const out = { faze: '', pauz: PAUSES - pz.n, navrhu: PAUSE_ASKS - pz.navrhy[side], znovu: Math.max(0, pz.znovu[side] - now), odp: pz.odp[side], start: Math.max(0, pz.start - now) };
        if (!s || (s.faze === 'navrh' && s.kdo !== side && s.end === null)) return out;
        const more = s.faze === 'navrh' ? { zbyva: s.end === null ? null : Math.max(0, s.end - now) } : s.faze === 'pauza' ? { zbyva: Math.max(0, g.cl.end - now), celkem: T.PAUSE, chci: s.chce[side], souper: s.chce[1 - side] } : {};
        return { ...out, faze: s.faze, moje: s.kdo === side, ...more };
    };
    const pack = (g, side, now, steps = []) => {
        const view = viewFor(g.st, side);
        const c = clockFor(g, side, now);
        return {
            ver: g.ver, ...(g.hv === undefined ? {} : { hv: g.hv }), view, steps: steps.map(s => ({ events: eventsFor(s.events, side), frames: packFrames(view, s.frames.map(f => viewFor(f, side))) })),
            q: questionFor(g, side), clock: c, ceka: Boolean(c && !c.moje), ...(g.pz ? { pz: pauseFor(g, side, now) } : {}), over: overFor(g, side)
        };
    };

    // --- Rada parťáka: losuje server, trefu telefon nedostane ---
    // Stejná rada jako v tréninku a proti botům (Nest.advise v nest-partak.js, duel-otazka-ui.js adviceFor), jen bez celého Hnízda: co radící
    // tvor umí, nese hrdina (m, ob, fem) a otázky, ve kterých se dřív spletl, seznam pamet (klíče c.pz z Hnízda). rand = stejná náhoda jako
    // v nest.js. Shodu s Nest.advise a s oknem otázky hlídá tests/duel-server.test.js
    const hash = (text) => {
        let h = 2166136261;
        for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
        h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
        return h >>> 0;
    };
    const Rada = Partak.create({ rand: (seed, key) => hash(`${seed}|${key}`) / 4294967296, SPECIES: {} });
    const MEMORY_KEY = /^[a-z]{3,14}:[A-Za-z0-9_.|-]{1,80}$/;
    const cleanMemory = (list) => (Array.isArray(list) ? list : []).filter(key => typeof key === 'string' && MEMORY_KEY.test(key)).slice(0, Rada.PARTAK_MEMORY_MAX);
    // Bez parťáka radí Mudrlant jako parťák s Moudrostí ADVICE_NO_PARTNER_M (85.22)
    const adviserOf = (hero, topic, key, pamet) => {
        const m = hero.m >= 1 ? hero.m : R.ADVICE_NO_PARTNER_M;
        const remembered = pamet.includes(key);
        return { name: hero.name, fem: hero.fem === true, m, remembered, accuracy: remembered ? 1 : Rada.partakAccuracy(m, (hero.ob || []).some(o => o.t === topic)) };
    };
    const defaultAdvise = ({ hero, topic, question, ok, seed, pamet }) => {
        const key = `${topic}:${question.id}`;
        const rada = Rada.advise(adviserOf(hero, topic, key, pamet), question.choices.map((c, i) => ({ label: c.label, correct: i === ok })), { seed, key });
        return rada ? { type: rada.type, text: rada.text, picks: rada.picks, out: rada.out, mark: rada.mark, hit: rada.hit } : { type: 'N', text: 'Tohle nevím. Zkus si tipnout.', picks: [], out: -1, mark: '', hit: false };
    };

    const create = ({ advise = defaultAdvise } = {}) => {
        // --- Nová hra ---
        // { seed, random (silná náhoda 0 až 1), kind ('pritel' nebo 'nahodny'), sides: [{ name, hero, deck, topics, advice, pamet }], first, now }
        const newGame = ({ seed, random, kind = 'pritel', sides, first, now }) => {
            let i = 0;
            const next = random || (() => Duel.rndKey(seed, `poradi${i++}`));
            const ready = sides.map(side => ({
                name: cleanText(side.name, 40), topics: side.topics, ...(Number.isInteger(side.advice) ? { advice: side.advice } : {}),
                hero: { ...side.hero, name: cleanName(side.hero && side.hero.name) || 'Mudrlant' },
                // Pořadí karet určuje jejich čísla u. Bez zamíchání by z čísla nastražené Lsti šlo poznat, co to je
                deck: Duel.shuffleBy(side.deck, next).map(card => ({ ...card, ...(card.name !== undefined ? { name: cleanName(card.name) } : {}) }))
            }));
            const g = { sv: VERSION, ver: 1, hv: 1, kind, pamet: sides.map(side => cleanMemory(side.pamet)), st: Duel.newGame({ seed, sides: ready, first }), q: null, cl: null, acted: false, idle: [0, 0], t: now, t0: now, over: null };
            // n = kolik pauz už bylo, stav = návrh nebo pauza, která běží, prazdny = prázdný tah má hráč za to, že se z pauzy nevrátil
            g.pz = { n: 0, navrhy: [0, 0], znovu: [0, 0], odp: ['', ''], prazdny: [false, false], start: 0, stav: null };
            g.cl = { phase: 'mulligan', from: now, end: now + T.MULLIGAN };
            return { game: g, out: [pack(g, 0, now), pack(g, 1, now)] };
        };

        // --- Průběh hry (mění g na místě, steps sbírá kroky pro animace) ---
        const step = (g, steps, action, why) => {
            const r = Duel.apply(g.st, action, { trace: true });
            if (r.error) return r.error;
            g.st = r.state;
            let { events } = r;
            if (why && g.st.win) { g.st.win = { ...g.st.win, why }; events = events.map(e => (e.type === 'win' ? { ...e, why } : e)); for (const f of r.frames) if (f.win) f.win = { ...f.win, why }; }
            steps.push({ events, frames: r.frames });
            return '';
        };
        const changed = (g) => { if (g.hv !== undefined) g.hv = g.ver + 1; }; // změnila se hra, ne jen návrh pauzy (ver se zvedne na konci volání)
        const finish = (g) => {
            const { side, why } = g.st.win;
            const rated = g.st.n[0] >= MIN_TURNS && g.st.n[1] >= MIN_TURNS;
            const quit = why === 'concede' || why === 'idle';
            const xp = [0, 1].map(s => (!rated ? 0 : side === -1 ? XP.draw : side === s ? XP.win : quit ? 0 : XP.loss));
            g.over = { side, why, rated, xp, ...(why === 'idle' && g.pz && g.pz.prazdny[1 - side] ? { poPauze: true } : {}) };
            g.cl = null;
            g.q = null;
            if (g.pz) g.pz.stav = null;
        };
        const cancel = (g) => { g.over = { side: null, why: 'zrusena', rated: false, xp: [0, 0] }; g.cl = null; g.q = null; if (g.pz) g.pz.stav = null; };
        const lose = (g, steps, side, why) => { step(g, steps, { type: 'concede', side }, why); finish(g); };
        // Začátek tahu: hodiny výběru okruhu čekají na přehrání soupeřova tahu (watch), nejdéle WATCH
        const startTopic = (g, at) => {
            const ms = g.idle[g.st.cur] ? T.BACK : T.TOPIC;
            g.q = null;
            g.acted = false;
            g.cl = { phase: 'topic', from: at, end: at + ms + T.WATCH, watch: true, ms };
            checkPause(g, at);
        };
        const startMain = (g, at) => {
            if (g.st.win) { finish(g); return; }
            g.cl = { phase: 'main', from: at, end: at + (g.acted ? T.MAIN : T.MAIN_IDLE) };
            checkPause(g, at);
        };
        const openQuestion = (g, at) => { g.cl = { phase: 'question', from: at, end: at + T.LOAD, load: true }; };
        const setQuestion = (g, action, now) => {
            const q = cleanQuestion(action.data, action.correct, g.st.q.opts[g.st.q.pick]);
            if (!q) return 'Tuhle otázku nejde použít.';
            g.q = { side: g.st.cur, data: q.data, ok: q.ok, at: now, adv: null, pick: null };
            g.cl = { phase: 'question', from: now, end: now + T.ANSWER };
            return '';
        };
        // steps.answers = zodpovězené otázky pro záznam na serveru (duel_answers), do telefonu nejdou
        const giveAnswer = (g, steps, pick, at) => {
            const error = step(g, steps, { type: 'answer', correct: Boolean(g.q && pick === g.q.ok) });
            if (error) return error;
            if (g.q) {
                g.q.pick = pick;
                steps.answers.push({ side: g.q.side, tah: g.st.turn, data: g.q.data, pick, ok: g.q.ok, ms: Math.max(0, Math.min(at, g.cl.end) - g.q.at), rada: Boolean(g.q.adv) });
            }
            startMain(g, at);
            return '';
        };
        const endTurn = (g, steps, at) => {
            const side = g.st.cur;
            const error = step(g, steps, { type: 'end' });
            if (error) return error;
            g.idle[side] = g.acted ? 0 : g.idle[side] + 1;
            if (g.acted && g.pz) g.pz.prazdny[side] = false;
            if (g.st.win) finish(g);
            else startTopic(g, at);
            return '';
        };

        // --- Pauza (98.32) ---
        // Tah i jeho část zůstávají, jen hodiny místo tahu počítají pauzu (cl.phase pauza). Databáze tak má správný termín sama od sebe
        const startPause = (g, at) => {
            const c = g.cl;
            const full = c.phase === 'topic' ? c.ms : c.end - c.from; // výběr okruhu bez času na přehrání soupeřova tahu, ten už doběhl
            g.pz.n += 1;
            g.pz.stav = { faze: 'pauza', kdo: g.pz.stav.kdo, full, left: Math.min(full, Math.max(T.PAUSE_MIN, c.end - at)), chce: [false, false] };
            g.cl = { phase: 'pauza', from: at, end: at + T.PAUSE };
            changed(g);
        };
        // Hra jede dál. late = pauza doběhla sama: kdo na Chci pokračovat neklepl, je na tom jako po prázdném tahu, i když se v rozehraném tahu ozval
        const endPause = (g, at, late) => {
            const { left, full, chce } = g.pz.stav;
            const cur = g.st.cur;
            for (const side of late ? [0, 1] : []) {
                if (chce[side]) continue;
                if (g.idle[side] < IDLE_MAX - 1) { g.idle[side] = IDLE_MAX - 1; g.pz.prazdny[side] = true; }
                if (side === cur) g.acted = false;
            }
            g.pz.stav = null;
            if (g.st.phase === 'topic') {
                // Okruhy, které hráč před pauzou viděl, se vymění, jinak by si k nim mohl pět minut hledat odpovědi
                g.st = Duel.redrawTopics(g.st);
                const ms = g.idle[cur] ? T.BACK : T.TOPIC;
                g.cl = { phase: 'topic', from: at, end: at + ms, ms };
            } else g.cl = { phase: 'main', from: at + left - full, end: at + left };
            changed(g);
        };
        const refusePause = (g, at, why) => { const { kdo } = g.pz.stav; g.pz.stav = null; g.pz.odp[kdo] = why; g.pz.znovu[kdo] = at + T.PAUSE_AGAIN; };
        // Co se s návrhem stane po každé změně části tahu: soupeř, který vybírá okruh nebo odpovídá, ho uvidí až po odpovědi (lhůta začne potom),
        // a domluvená pauza nezačne uprostřed otázky
        const checkPause = (g, at) => {
            const s = g.pz && g.pz.stav;
            if (!s || g.over) return;
            if (s.faze === 'ano' && g.st.phase !== 'question') startPause(g, at);
            if (s.faze !== 'navrh') return;
            const foeTurn = g.st.cur !== s.kdo;
            if (foeTurn && g.st.phase !== 'main') s.end = null;
            else if (s.end === null) s.end = at + T.PAUSE_ASK + (foeTurn ? T.PAUSE_SEE_TURN : T.PAUSE_SEE);
        };
        const askPause = (g, side, now) => {
            const { pz } = g;
            if (pz.n >= PAUSES) return 'Obě pauzy už v téhle hře byly.';
            if (pz.navrhy[side] >= PAUSE_ASKS) return `Pauzu jde za hru navrhnout nejvýš ${PAUSE_ASKS}×.`;
            if (now < pz.znovu[side]) return `Pauzu můžeš znovu navrhnout za ${Math.ceil((pz.znovu[side] - now) / 1000)} s.`;
            pz.navrhy[side] += 1;
            pz.odp[side] = '';
            pz.stav = { faze: 'navrh', kdo: side, end: null };
            checkPause(g, now);
            return '';
        };
        // { type: 'pauza', co: 'navrh' | 'ano' | 'ne' | 'dal' }. ne s cas: true = soupeř návrh viděl a neodpověděl. Jako ozvání v tahu se nepočítá
        const pauseAct = (g, side, a, now) => {
            const s = g.pz && g.pz.stav;
            if (!g.pz) return 'Neznámá akce.';
            if (a.co === 'dal') {
                if (!s || s.faze !== 'pauza') return 'Hra už běží.';
                s.chce[side] = true;
                if (s.chce[1 - side]) { g.pz.start = now + T.PAUSE_GO; endPause(g, g.pz.start, false); }
                return '';
            }
            const his = Boolean(s && s.faze === 'navrh' && s.kdo !== side);
            if (a.co === 'navrh' && !his) return !s ? askPause(g, side, now) : s.faze === 'pauza' ? 'Hra už je pozastavená.' : s.faze === 'ano' ? 'Pauza začne hned po odpovědi na otázku.' : 'Návrh pauzy už čeká na odpověď.';
            if (!['navrh', 'ano', 'ne'].includes(a.co)) return 'Neznámá akce.';
            if (!his) return 'Návrh pauzy už neplatí.';
            // Navrhnou-li pauzu oba naráz, shodli se
            if (a.co === 'ne') refusePause(g, now, a.cas === true ? 'cas' : 'ne');
            else { s.faze = 'ano'; checkPause(g, now); }
            return '';
        };

        // --- Vypršelé termíny ---
        // heard = kdy se který hráč naposledy ozval před tímhle voláním (dotazy na databázi, duel_players). Dokud se aspoň jeden ptá, hodiny
        // platí. Když se neozval nikdo, byl to výpadek nebo odešli oba: hodiny začnou znovu, po DEAD se hra zruší.
        const expire = (g, steps, now, heard) => {
            const last = Math.max(g.t, ...heard.filter(Number.isFinite));
            const paused = () => g.cl.phase === 'pauza';
            // Konec pauzy dořeší do pár sekund každý telefon, který je u toho. Když se tak nestalo, nikdo tu nebyl, i kdyby se telefon po návratu
            // stihl databáze zeptat dřív, než zavolal sem (heard je pak čerstvé)
            if (now - last > T.DEAD || (paused() && now - g.cl.end > T.DEAD)) { changed(g); cancel(g); return true; }
            let any = false;
            const offer = () => { const s = g.pz && g.pz.stav; return s && s.faze === 'navrh' && s.end !== null ? s.end : Infinity; };
            while (!g.over && now > Math.min(g.cl.end, offer()) + T.NET) {
                if (offer() <= g.cl.end) { refusePause(g, offer() + T.NET, 'cas'); any = true; continue; }
                if (paused()) { const end = g.cl.end + T.NET; endPause(g, now - end > T.AWAY ? now : end, true); any = true; continue; }
                changed(g);
                if (now - last > T.AWAY) { g.cl.end = now + (g.cl.end - g.cl.from); g.cl.from = now; return true; }
                const at = g.cl.end + T.NET;
                any = true;
                const cur = g.st.cur;
                if (g.cl.phase === 'mulligan') {
                    for (const side of [0, 1]) if (!g.st.p[side].mul) step(g, steps, { type: 'mulligan', side, cards: [] });
                    startTopic(g, at);
                } else if (g.cl.phase === 'topic') {
                    if (g.idle[cur] >= IDLE_MAX - 1) { lose(g, steps, cur, 'idle'); break; }
                    step(g, steps, { type: 'topic', i: 0 });
                    openQuestion(g, at);
                } else if (g.cl.phase === 'question') giveAnswer(g, steps, -1, at);
                else endTurn(g, steps, at);
            }
            return any;
        };

        // --- Jedna akce hráče ---
        const one = (g, steps, side, a, now) => {
            if (!a || typeof a !== 'object' || typeof a.type !== 'string') return 'Neznámá akce.';
            if (a.type === 'concede') { lose(g, steps, side, 'concede'); return ''; }
            if (g.st.phase === 'mulligan') {
                if (a.type !== 'mulligan') return 'Teď se vyměňují karty.';
                const cards = Array.isArray(a.cards) ? a.cards.filter(Number.isInteger).slice(0, R.HAND_MAX) : [];
                const error = step(g, steps, { type: 'mulligan', side, cards });
                if (!error && g.st.phase === 'topic') startTopic(g, now);
                return error;
            }
            if (a.type === 'pauza') return pauseAct(g, side, a, now);
            if (g.cl.phase === 'pauza') return 'Hra je pozastavená.';
            if (side !== g.st.cur) return 'Teď hraje soupeř.';
            // Přehráno: soupeřův tah doběhl, hodiny se rozběhnou. Posílá ho aplikace sama, takže se nepočítá jako ozvání hráče
            if (a.type === 'ready') {
                if (!g.cl.watch) return 'Hodiny už běží.';
                g.cl = { phase: 'topic', from: now, end: Math.min(g.cl.end, now + g.cl.ms), ms: g.cl.ms };
                return '';
            }
            let error = '';
            if (a.type === 'topic') {
                error = step(g, steps, { type: 'topic', i: a.i });
                if (!error) { openQuestion(g, now); if (a.data) error = setQuestion(g, a, now); }
            } else if (a.type === 'question') error = g.st.phase === 'topic' ? 'Nejdřív vyber okruh.' : g.st.phase !== 'question' ? 'Čas na otázku už vypršel.' : g.q ? 'Otázka už běží.' : setQuestion(g, a, now);
            else if (a.type === 'advice') {
                if (!g.q || g.q.pick !== null) return 'Teď není na co radit.';
                if (now - g.q.at > T.ADVICE + T.NET) return 'Na radu už není čas.';
                const opt = g.st.q.opts[g.st.q.pick];
                error = step(g, steps, { type: 'advice' });
                if (!error) {
                    g.q.adv = advise({ hero: g.st.p[side].hero, topic: opt.t, question: g.q.data, ok: g.q.ok, seed: `${g.st.seed}|${g.st.turn}`, pamet: g.pamet[side] });
                    g.cl.end += T.ADVICE_PAUSE;
                }
            } else if (a.type === 'answer') {
                if (!g.q || g.q.pick !== null) return 'Teď není na co odpovídat.';
                if (!Number.isInteger(a.i) || a.i < 0 || a.i >= g.q.data.choices.length) return 'Taková možnost v otázce není.';
                g.acted = true;
                error = giveAnswer(g, steps, a.i, now);
            } else if (PLAY_TYPES.includes(a.type)) {
                if (g.st.phase !== 'main') return 'Nejdřív odpověz.';
                if (a.type === 'end') { g.acted = true; return endTurn(g, steps, now); }
                error = step(g, steps, { type: a.type, u: a.u, ...(a.target !== undefined ? { target: a.target } : {}) });
                if (!error && g.st.win) finish(g);
                // Kdo se ozval až při hraní karet, má zase celých 60 sekund
                else if (!error && !g.acted) g.cl.end = g.cl.from + T.MAIN;
            } else return 'Neznámá akce.';
            // Otázku posílá telefon sám, i když hráč odešel a nechal aplikaci otevřenou. Tah jí tedy prázdný být nepřestane (98.6)
            if (!error && a.type !== 'question') g.acted = true;
            return error;
        };

        // Volání od hráče. actions = jedna akce nebo seznam (provedou se popořadě, první chyba zbytek zastaví).
        // opts: heard = [ms, ms], seed = nové semínko z crypto. Vrací { game, changed, error, out: [zpráva pro stranu 0, pro stranu 1] }.
        // answers = otázky zodpovězené v tomhle volání. Bez změny vrací původní hru a zprávy null. Volající uloží game jen tehdy, když se ver v databázi mezitím nezměnila.
        const act = (game, side, actions, now, { heard = [], seed = '' } = {}) => {
            const list = Array.isArray(actions) ? actions : [actions];
            if (game.sv !== VERSION || game.st.kv !== K.VERSION) return { game, changed: false, error: 'Tahle hra je ze starší verze.', out: [null, null] };
            if (game.over) return { game, changed: false, error: list.length ? 'Hra už skončila.' : '', out: [null, null] };
            if ((side !== 0 && side !== 1) || list.length > ACTS_MAX) return { game, changed: false, error: 'Neznámá akce.', out: [null, null] };
            const g = clone(game);
            const steps = [];
            steps.answers = [];
            if (seed) { g.st.seed = String(seed); g.st.rn = 0; }
            let any = expire(g, steps, now, heard);
            let error = '';
            for (const a of list) {
                error = g.over ? 'Hra už skončila.' : one(g, steps, side, a, now);
                if (error) break;
                any = true;
                if (a.type !== 'pauza') changed(g);
            }
            if (!any) return { game, changed: false, error, out: [null, null] };
            g.t = now;
            g.ver = game.ver + 1;
            return { game: g, changed: true, error, out: [pack(g, 0, now, steps), pack(g, 1, now, steps)], answers: steps.answers };
        };
        // Jen dořešení vypršelých termínů (soupeř se ptá a na tahu nikdo není)
        const tick = (game, now, opts) => act(game, 0, [], now, opts);
        // Návrat do hry: hotový stav bez animací
        const look = (game, side, now) => pack(game, side, now);
        return { newGame, act, tick, look, advise };
    };

    return { VERSION, T, XP, MIN_TURNS, PAUSES, PAUSE_ASKS, ACTS_MAX, create, unpack, cleanName, cleanQuestion, diff, patch };
});
