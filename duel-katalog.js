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
