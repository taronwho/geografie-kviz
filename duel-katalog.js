// Karetní duel: katalog karet a pravidla v číslech (docs/sovicka/85-karetni-duel.md, oddíly 85.0, 85.2, 85.16, 85.18, 85.25 a 85.27).
// Čistá data bez DOMu a sítě, čte je engine (duel.js), stavění balíčku (duel-balicek.js), boti (duel-boti.js) a napojení na Hnízdo
// (duel-hnizdo.js). Síla se nikde neukládá, vždy se spočítá z druhu a dat tvora, takže čísla jde kdykoli vyladit (85.11).
// - SPECIES: všech 80 druhů z Hnízda (nest.js SPECIES): skupina g, vzácnost t (B běžný, V vzácný, S super vzácný, L legendární),
//   cena c (lucerny), útok a, výdrž h, vlastnosti kw a schopnost ab z talentu (název schopnosti = název talentu, Nest.TALENTS).
//   Čísla z ladění 22. 12. 2026 (85.25), doladěno skutečným enginem a botem (změny a výsledky v 85.25).
// - GROUPS a lov podle skupin (varianta B z 85.18), lov podle druhů (ab.hunt) a pověsti bájných (ab.preyTo).
// - OTHERS: Pomůcky, Prostředí a Lsti (85.16, ceny se doladí po prvním zkoušení uživatelem).
// - BOTS: šest lesních soupeřů a tři roboti (85.23).
// - RULES: všechna čísla pravidel na jednom místě (balíček, lucerny, ruka, pole, výdrž hrdiny, hvězdičky, rady, okruhy, body síly).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantDuelKatalog = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';

    // Verze katalogu: rozehraná hra si ji pamatuje (stav.kv), po změně čísel se stará hra nedohrává (85.12). 2 = balíček 18 karet
    const VERSION = 2;

    // --- Pravidla v číslech ---
    const RULES = {
        // Balíček 18 karet: 12 tvorů (každý druh nejvýš jednou) a 6 dalších karet, které si hráč vybere z nabídky (85.0 body 12 a 13).
        // Dřív 15 = 10 + 5, únava ale rozhodovala příliš často (rozhodnutí uživatele 22. 12. 2026, měření v 85.25)
        DECK: 18, CREATURES: 12, OTHERS: 6, OTHER_OFFER: 9,
        // Skladba nabídky dalších karet (součet = OTHER_OFFER): 6 z 9 dává o něco větší volbu než 6 z 8 (85.4, OTÁZKA v 85.27)
        OTHER_MIX: { pomucka: 5, prostredi: 1, lest: 3 },
        // Hrdina: 20 + polovina Pouta parťáka dolů (Pouto 1: 20, 2 a 3: 21, 4 a 5: 22), Mudrlant bez parťáka 20 (85.0 bod 11)
        HERO_HP: 20,
        // Lucerny: v n-tém tahu n, nejvýš 6, správná odpověď +1 jen v tomto tahu (85.2)
        MANA_MAX: 6,
        // Ruka nejvýš 7 (osmá dobraná karta se odhodí), pole nejvýš 4 tvorové, nejvýš 2 různé Lsti naráz
        HAND_MAX: 7, BOARD_MAX: 4, SECRETS_MAX: 2,
        // Začínající hráč 3 karty, druhý 4 karty a Čtyřlístek (jednorázová lucerna navíc)
        START_HAND: [3, 4],
        // Výdrž navíc pro hrdinu začínajícího hráče (rozhodnuto 22. 12. 2026: bez ní vyhrával začínající jen 47,6 % her)
        FIRST_HP: 1,
        // Pojistka: po 30 tazích každého hráče vyhrává hrdina s vyšší výdrží, stejná výdrž je remíza
        TURN_CAP: 30,
        // Vlastní dospívající a dospělý tvor: +1 výdrž (85.0 bod 1). Mládě ve fázi 1 až 3, karta ze Sbírky a půjčená karta nic
        OWN_HP: 1,
        // Hvězdičky talentu z Pouta (Nest.talentStars: Pouto 1–2 ★, 3–4 ★★, 5 ★★★). Rozhodnuto 22. 12. 2026: jednotné pravidlo
        // místo 130 vlastních textů schopností: ★★ „Vědění: +1 výdrž“, ★★★ „Vědění: +2 výdrže“ (platí jen při zahrání v tahu se
        // správnou odpovědí, takže hvězdičky zesílí vědění a náskok sběratele zůstane střední: změřeno v 85.19). Stálé +1 útok za ★★ by bylo asi 1,5 bodu. a, h = vždy (stálý bonus), vedeni = jen s Věděním. Druh může
        // mít vlastní hvězdičky (SPECIES[…].stars) se stejným tvarem.
        STARS: { 1: {}, 2: { vedeni: { hp: 1 } }, 3: { vedeni: { hp: 2 } } },
        // Rady parťáka za hru podle Moudrosti parťáka: 1 a 2 jedna, 3 a 4 dvě, 5 tři (85.0 bod 18). Hráč bez parťáka (hrdina Mudrlant)
        // má jednu radu, přesnou jako parťák s Moudrostí ADVICE_NO_PARTNER_M (OTÁZKA v 85.27)
        ADVICE: { 1: 1, 2: 1, 3: 2, 4: 2, 5: 3 }, ADVICE_NO_PARTNER: 1, ADVICE_NO_PARTNER_M: 1,
        // Časy (hlídá UI, engine je jen nese): výběr okruhu 10 s (pak první dlaždice), odpověď 20 s (pak špatně), rada do 15. sekundy
        TOPIC_SECONDS: 10, ANSWER_SECONDS: 20, ADVICE_SECONDS: 15,
        // Okruhy: jen s aspoň 30 známými položkami, každý nejvýš dvakrát za hru (u každého hráče zvlášť), ne dva tahy po sobě
        OKRUH_MIN: 30, OKRUH_USES: 2,
        // Půjčují se běžné a vzácné druhy (85.0 bod 4), vzácné méně často (váha) a nejvýš DRAFT_RARE_MAX v jednom kole výběru. V jednom
        // kole si hráč nechá nejvýš DRAFT_PICK_MAX karet z nabídky o DRAFT_EXTRA větší (4 z 6, přání uživatele 22. 12. 2026), šest
        // karet se vejde na telefon ve dvou řadách. 12 chybějících jsou 3 kola po 4 z 6
        BORROW_TIERS: ['B', 'V'], BORROW_WEIGHT: { B: 2, V: 1 }, DRAFT_RARE_MAX: 3, DRAFT_PICK_MAX: 4, DRAFT_EXTRA: 2,
        // Křivka cen balíčku (85.29, změřeno 22. 12. 2026): levný tvor stojí 1 až 2 lucerny, drahý 5 a víc. Do 5 levných je balíček
        // vyrovnaný (47 až 53 % výher), se 6 klesá na 36 až 42 %, s 8 na 30 %, s 12 na 12 %. Doporučená sestava bere nejvýš CHEAP_BEST
        // levných a HIGH_BEST drahých, upozornění se ukáže nad CHEAP_OK a HIGH_OK
        CHEAP_BEST: 4, CHEAP_OK: 5, HIGH_BEST: 5, HIGH_OK: 7,
        // Výdrž navíc u levného vlastního tvora přidá jen asi 0,8 % výher, u ostatních 2,7 %: do bodů pro bota se počítá touto částí
        CHEAP_POINTS: 0.3,
        // Vzácnost druhů v balíčku bota, když UI nepošle skladbu hráče (Balicek.tiersOf): jako průměrný nováček s půjčenými kartami
        BOT_TIERS: { B: 7, V: 5, S: 0, L: 0 },
        // Ekonomie aury (kalous, husa): true = +1 výdrž zůstane, i když tvor s aurou odejde (rozhodnuto 22. 12. 2026)
        AURA_STAYS: true,
        // Body síly pro skrytou úroveň (85.19, 1 bod je asi 3 % výhry, ověřeno enginem): vlastní dospívající či dospělý 1 bod,
        // ★★ +0,5, ★★★ +1, hrdina 1 bod za každé 2 výdrže nad 20
        POINTS: { own: 1, stars: { 1: 0, 2: 0.5, 3: 1 }, hero2: 1 },
        // Výsledky do úrovně: (výhry − prohry z posledních 20 her proti lidem) / 10, nejvýš ±1 bod. Hry proti botům se nepočítají
        RESULTS: { games: 20, div: 10, max: 1 }
    };

    // --- Šest skupin a kdo na koho má (varianta B, 85.18). Lovec útočící na tvora skupiny, kterou loví, má +1 útok ---
    const GROUP_IDS = ['sova', 'ptak', 'plaz', 'bezob', 'baj', 'savec'];
    const GROUPS = {
        sova: { name: 'Sovy', prey: ['savec'], line: 'Sovy loví myši, hraboše a další malé savce.' },
        ptak: { name: 'Ptáci', prey: ['bezob'], line: 'Ptáci zobou hmyz, pavouky i šneky.' },
        plaz: { name: 'Plazi a obojživelníci', prey: ['savec'], line: 'Hadi a varani loví myši a v Austrálii i mláďata ptakopysků.' },
        bezob: { name: 'Bezobratlí', prey: ['ptak'], line: 'Obří sklípkan uloví i malého ptáčka.' },
        baj: { name: 'Bájní tvorové', prey: ['plaz'], line: 'V pověstech bazilišek zažene syčením všechny hady a obří pták Garuda je odvěký nepřítel hadů.' },
        savec: { name: 'Savci', prey: ['bezob'], line: 'Ptakopysk loví pod vodou larvy, krevetky a červy.' }
    };
    const TIERS = { B: 'běžný', V: 'vzácný', S: 'super vzácný', L: 'legendární' };

    // --- Vlastnosti (klíčová slova) a zvláštní schopnosti, které engine zná ---
    // name = jak se ukáže na kartě, text = vysvětlení. Vlastnosti druhu popisují skutečnou přírodu a jsou stejné pro celý druh.
    const KEYWORDS = {
        hlidka: { name: 'Hlídka', text: 'Dokud stojí na poli, útočí se jen na tvory s Hlídkou.' },
        skryty: { name: 'Skrytý', text: 'Nedá se na něj útočit ani mířit, dokud sám nezaútočí.' },
        ocas: { name: 'Ocas', text: 'První zásah ho nezraní.' },
        jed: { name: 'Jed', text: 'Tvor, kterého zraní, se vrací domů.' },
        rychly: { name: 'Rychlý', text: 'Útočí hned v tahu, kdy přišel.' },
        pancir: { name: 'Pancíř', text: 'Každý zásah je o 1 menší.' },
        vypad: { name: 'Výpad', text: 'Hned v tahu, kdy přišel, smí zaútočit na tvora.' },
        feign: { name: 'Hraje mrtvého', text: 'Jednou přežije zásah, který by ho poslal domů, s 1 výdrží.' },
        prelet: { name: 'Přelet', text: 'Smí útočit přes Hlídku.' },
        jedptaci: { name: 'Hořká kapka', text: 'Pták, který ji zraní nebo je jí zraněn, se vrací domů.' },
        restealth: { name: 'Mistr proměn', text: 'Na začátku tahu se znovu skryje.' },
        restealthOnce: { name: 'Znovu skrytá', text: 'Po prvním útoku se na začátku dalšího tahu ještě jednou skryje.' },
        first: { name: 'Střemhlavý skok', text: 'Když útočí a porazí tvora, sám zásah nedostane.' },
        vejir: { name: 'Vějíř', text: 'Kdo na něj zaútočí, má −2 útok.' },
        nospell: { name: 'Otužilec', text: 'Pomůcky a Prostředí ho nezraní.' },
        noface: { name: 'Pomalý', text: 'Na hrdinu neútočí.' },
        dvojity: { name: 'Dvě hlavy', text: 'Útočí dvakrát za tah.' },
        // Užovka stromová a ježura (22. 12. 2026, návrh 85.26)
        skrceni: { name: 'Škrcení', text: 'Tvor, kterého zraní, příští tah neútočí.' },
        svine: { name: 'Svine se', text: 'Dokud nezaútočí, každý zásah je o 2 menší.' }
    };

    // --- 80 druhů (85.25, užovka, varan a ježura 85.26, čtyři sovy ze světa oddíl 91, osm běžných ptáků oddíl 92). vl = řádek Vlastnost na kartě, text = účinek schopnosti (talentu), role = co druh v balíčku dělá ---
    // ab: vedeni (Vědění při zahrání v tahu se správnou odpovědí: atk, hp, draw, heroHp), hunt (lov druhu: +1 útok proti skupině),
    // preyTo (kdo má navíc +1 proti němu), play (při příchodu: dmg + dmgVs, dmgAll, teamAtk + teamG, reveal, token, buffOther,
    // healTeam, manaNow, entangle, bounce), aura (ostatní tvorové skupiny +hp), end (na konci tahu: healOther, grow, healFull, pingAll,
    // pingHero, healHero, chick), start (na začátku tahu: atkUp + max, mana), onKill (heal, draw, again), enrage, kick, ignoreArmor,
    // thorns, rebirth, krtnik (turn, dmg), freezeAttacker
    const SPECIES = {
        // Sovy
        sycek: { g: 'sova', t: 'B', c: 1, a: 1, h: 4, kw: [], ab: { vedeni: { atk: 1 }, hunt: ['bezob'] }, vl: 'Lovec hmyzu', text: 'Vědění: +1 útok', role: 'nejlevnější sova, rychlý začátek' },
        pustik: { g: 'sova', t: 'B', c: 2, a: 1, h: 4, kw: ['hlidka'], ab: { vedeni: { hp: 1 } }, vl: 'Hlídka', text: 'Vědění: +1 výdrž', role: 'levná Hlídka' },
        palena: { g: 'sova', t: 'B', c: 3, a: 2, h: 4, kw: [], ab: { play: { dmg: 1, dmgVs: 'savec' } }, vl: '', text: 'při příchodu 1 zranění tvorovi soupeře, savci 2', role: 'odstřel malého tvora' },
        kalous: { g: 'sova', t: 'B', c: 3, a: 3, h: 4, kw: [], ab: { aura: { g: 'sova', hp: 1 } }, vl: '', text: 'ostatní tvé sovy +1 výdrž', role: 'srdce sovího balíčku' },
        pustovka: { g: 'sova', t: 'B', c: 2, a: 2, h: 4, kw: ['vypad'], ab: {}, vl: 'Výpad', text: 'smí hned zaútočit na tvora', role: 'levná výměna hned v tahu příchodu' },
        vyrecek: { g: 'sova', t: 'B', c: 2, a: 2, h: 4, kw: ['skryty'], ab: { hunt: ['bezob'] }, vl: 'Skrytý', text: '+1 útok proti bezobratlým', role: 'levný skrytý útočník' },
        kulisek: { g: 'sova', t: 'B', c: 2, a: 2, h: 4, kw: [], ab: { play: { teamAtk: 1, teamG: 'sova' } }, vl: '', text: 'při příchodu ostatní tvé sovy +1 útok do konce tahu', role: 'posila sov pro útok' },
        kralici: { g: 'sova', t: 'B', c: 3, a: 2, h: 4, kw: [], ab: { play: { entangle: true }, hunt: ['bezob'] }, vl: 'Lovec hmyzu', text: 'při příchodu zasyčí jako chřestýš, tvor soupeře příští tah neútočí', role: 'zaplaší útočníka' },
        virginsky: { g: 'sova', t: 'B', c: 5, a: 4, h: 4, kw: ['vypad'], ab: { ignoreArmor: true }, vl: 'Výpad', text: 'smí hned zaútočit na tvora, útok ruší Pancíř a Ocas', role: 'silný úder hned v tahu příchodu' },
        brylaty: { g: 'sova', t: 'B', c: 4, a: 3, h: 4, kw: [], ab: { kick: 2 }, vl: '', text: 'při útoku na tvora +2 útok', role: 'poráží i větší tvory' },
        americky: { g: 'sova', t: 'B', c: 2, a: 2, h: 4, kw: [], ab: { play: { healTeam: 1 } }, vl: '', text: 'při příchodu vyléčí tvým tvorům 1', role: 'levný léčitel' },
        rousny: { g: 'sova', t: 'V', c: 3, a: 3, h: 4, kw: [], ab: { end: { healOther: 1 } }, vl: '', text: 'na konci tahu vyléčí 1 jinému tvému tvorovi', role: 'léčitel' },
        belavy: { g: 'sova', t: 'V', c: 4, a: 2, h: 4, kw: ['hlidka'], ab: { enrage: 1 }, vl: 'Hlídka', text: 'zraněný má +1 útok', role: 'odolná Hlídka, která vrací úder' },
        krahujova: { g: 'sova', t: 'V', c: 3, a: 3, h: 3, kw: ['rychly'], ab: { hunt: ['ptak'] }, vl: 'Rychlá', text: '+1 útok proti ptákům', role: 'lovkyně ptáků' },
        snezna: { g: 'sova', t: 'V', c: 4, a: 4, h: 4, kw: ['skryty', 'restealthOnce'], ab: {}, vl: 'Skrytá', text: 'i po útoku se jednou znovu skryje', role: 'velký skrytý útočník' },
        bradaty: { g: 'sova', t: 'V', c: 3, a: 3, h: 4, kw: [], ab: { play: { reveal: true } }, vl: '', text: 'při příchodu odhalí lsti a skryté tvory soupeře', role: 'proti lstem a skrytým' },
        vyr: { g: 'sova', t: 'V', c: 5, a: 3, h: 4, kw: [], ab: { play: { dmg: 2 } }, vl: '', text: 'při příchodu 2 zranění tvorovi soupeře', role: 'silný odstřel' },
        blakiston: { g: 'sova', t: 'V', c: 4, a: 3, h: 5, kw: [], ab: { onKill: { heal: 2 } }, vl: '', text: 'když porazí tvora, vyléčí si 2', role: 'vytrvalý bojovník' },
        trpaslici: { g: 'sova', t: 'V', c: 2, a: 1, h: 4, kw: ['feign'], ab: { hunt: ['bezob'] }, vl: 'Hraje mrtvého', text: '+1 útok proti bezobratlým', role: 'malý, který vydrží' },
        // Ptáci
        sykora: { g: 'ptak', t: 'B', c: 1, a: 2, h: 3, kw: [], ab: { vedeni: { draw: 1 } }, vl: '', text: 'Vědění: dober kartu', role: 'levné dobrání' },
        kos: { g: 'ptak', t: 'B', c: 2, a: 2, h: 3, kw: [], ab: { play: { buffOther: 1 } }, vl: '', text: 'při příchodu jinému tvému tvorovi +1 výdrž', role: 'krmí ostatní' },
        vrabec: { g: 'ptak', t: 'B', c: 2, a: 1, h: 4, kw: [], ab: { play: { token: [1, 1] } }, vl: 'Hejno', text: 'při příchodu přivolá druhého vrabce 1/1', role: 'dva tvorové za jednu kartu' },
        cap: { g: 'ptak', t: 'B', c: 3, a: 3, h: 4, kw: [], ab: { hunt: ['plaz'] }, vl: '', text: '+1 útok proti plazům', role: 'lovec plazů' },
        vlastovka: { g: 'ptak', t: 'B', c: 2, a: 3, h: 1, kw: ['rychly'], ab: {}, vl: 'Rychlá', text: '', role: 'nejlevnější rychlý útok' },
        kachna: { g: 'ptak', t: 'B', c: 3, a: 2, h: 4, kw: [], ab: { vedeni: { atk: 1, hp: 1 } }, vl: '', text: 'Vědění: +1 útok a +1 výdrž', role: 'odměna za vědění' },
        cervenka: { g: 'ptak', t: 'B', c: 2, a: 2, h: 3, kw: ['hlidka'], ab: {}, vl: 'Hlídka', text: '', role: 'malá Hlídka, brání své území' },
        stehlik: { g: 'ptak', t: 'B', c: 1, a: 2, h: 2, kw: [], ab: { vedeni: { heroHp: 2 } }, vl: '', text: 'Vědění: hrdina +2 výdrž', role: 'levný tvor, léčí za vědění' },
        sojka: { g: 'ptak', t: 'B', c: 3, a: 3, h: 4, kw: [], ab: { play: { reveal: true } }, vl: '', text: 'při příchodu odhalí lsti a skryté tvory soupeře', role: 'hlídač lesa, ohlásí každého' },
        strakapoud: { g: 'ptak', t: 'B', c: 4, a: 3, h: 5, kw: [], ab: { ignoreArmor: true, hunt: ['bezob'] }, vl: 'Lovec hmyzu', text: 'útok ruší Pancíř a Ocas, +1 útok proti bezobratlým', role: 'vytesá i schované brouky' },
        straka: { g: 'ptak', t: 'B', c: 3, a: 3, h: 4, kw: [], ab: { vedeni: { draw: 1 } }, vl: '', text: 'Vědění: dober kartu', role: 'chytrá, dobírá za vědění' },
        holub: { g: 'ptak', t: 'B', c: 3, a: 2, h: 5, kw: [], ab: { end: { healOther: 1 } }, vl: '', text: 'na konci tahu vyléčí 1 jinému tvému tvorovi', role: 'krmí ostatní holubím mlékem' },
        brhlik: { g: 'ptak', t: 'B', c: 2, a: 2, h: 2, kw: [], ab: { end: { grow: 1 } }, vl: '', text: 'na konci tahu +1 výdrž', role: 'dělá si zásoby a sílí' },
        postolka: { g: 'ptak', t: 'B', c: 4, a: 4, h: 3, kw: ['prelet'], ab: { hunt: ['savec'] }, vl: 'Přelet, lovkyně savců', text: '+1 útok proti savcům', role: 'útok shora přes Hlídku' },
        lednacek: { g: 'ptak', t: 'V', c: 3, a: 2, h: 5, kw: ['first'], ab: {}, vl: '', text: 'když útočí a porazí tvora, sám zásah nedostane', role: 'čistý odstřel útokem' },
        tukan: { g: 'ptak', t: 'V', c: 3, a: 3, h: 4, kw: ['prelet'], ab: {}, vl: '', text: 'smí útočit přes Hlídku', role: 'obchází Hlídku' },
        plamenak: { g: 'ptak', t: 'V', c: 3, a: 2, h: 4, kw: [], ab: { end: { grow: 1 } }, vl: '', text: 'na konci tahu +1 výdrž', role: 'roste, když přežije' },
        papuchalk: { g: 'ptak', t: 'V', c: 3, a: 3, h: 4, kw: [], ab: { onKill: { draw: 1 } }, vl: '', text: 'když porazí tvora, dober kartu', role: 'dobírá výměnami' },
        kivi: { g: 'ptak', t: 'V', c: 3, a: 3, h: 4, kw: ['skryty'], ab: { vedeni: { draw: 1 } }, vl: 'Skrytý', text: 'Vědění: dober kartu', role: 'skrytý a dobírá' },
        pav: { g: 'ptak', t: 'V', c: 4, a: 1, h: 3, kw: ['hlidka', 'vejir'], ab: {}, vl: 'Hlídka', text: 'kdo na něj zaútočí, má −2 útok', role: 'Hlídka, která odstraší' },
        kolibrik: { g: 'ptak', t: 'V', c: 2, a: 2, h: 2, kw: ['rychly'], ab: { play: { healTeam: 1 } }, vl: 'Rychlý', text: 'při příchodu vyléčí tvým tvorům 1', role: 'rychlý a léčí' },
        husa: { g: 'ptak', t: 'V', c: 4, a: 3, h: 5, kw: [], ab: { aura: { g: 'ptak', hp: 1 } }, vl: '', text: 'ostatní tví ptáci +1 výdrž', role: 'srdce ptačího balíčku' },
        labut: { g: 'ptak', t: 'V', c: 5, a: 3, h: 5, kw: ['hlidka'], ab: { end: { healHero: 1 } }, vl: 'Hlídka', text: 'na konci tahu vyléčí hrdinovi 1', role: 'velká Hlídka' },
        pelikan: { g: 'ptak', t: 'V', c: 5, a: 5, h: 4, kw: [], ab: { vedeni: { draw: 2 } }, vl: '', text: 'Vědění: dober 2 karty', role: 'velké dobrání za vědění' },
        kakadu: { g: 'ptak', t: 'V', c: 3, a: 3, h: 4, kw: [], ab: { play: { teamAtk: 1 } }, vl: '', text: 'při příchodu ostatní tví tvorové +1 útok do konce tahu', role: 'posila všech pro útok' },
        ara: { g: 'ptak', t: 'V', c: 4, a: 4, h: 4, kw: [], ab: { ignoreArmor: true }, vl: '', text: 'útok ruší Pancíř a Ocas', role: 'louská pancíře' },
        tucnak: { g: 'ptak', t: 'S', c: 3, a: 2, h: 4, kw: ['pancir', 'nospell'], ab: {}, vl: 'Pancíř', text: 'Pomůcky a Prostředí ho nezraní', role: 'odolný proti kouzlům' },
        albatros: { g: 'ptak', t: 'S', c: 4, a: 3, h: 4, kw: [], ab: { end: { pingHero: 1 } }, vl: '', text: 'na konci tahu 1 zranění hrdinovi soupeře', role: 'stálý tlak na hrdinu' },
        slepice: { g: 'ptak', t: 'S', c: 3, a: 2, h: 4, kw: [], ab: { end: { chick: 2 } }, vl: '', text: 'na konci tahu přivolá kuřátko 1/1, nejvýš 2', role: 'plodí malé tvory' },
        pstros: { g: 'ptak', t: 'S', c: 5, a: 2, h: 5, kw: ['rychly'], ab: { kick: 2 }, vl: 'Rychlý', text: 'při útoku na tvora +2 útok (kopnutí)', role: 'rychlý ničitel tvorů' },
        hyl: { g: 'ptak', t: 'S', c: 3, a: 2, h: 5, kw: [], ab: { vedeni: { heroHp: 3 } }, vl: '', text: 'Vědění: hrdina +3 výdrž', role: 'léčí hrdinu za vědění' },
        // Plazi a obojživelníci
        chameleon: { g: 'plaz', t: 'V', c: 2, a: 2, h: 4, kw: ['skryty', 'restealth'], ab: { hunt: ['bezob'] }, vl: 'Skrytý, lovec hmyzu', text: 'na začátku tahu se znovu skryje', role: 'opakovaně skrytý' },
        jesterka: { g: 'plaz', t: 'V', c: 2, a: 1, h: 1, kw: ['ocas'], ab: { start: { atkUp: 1, max: 4 }, hunt: ['bezob'] }, vl: 'Ocas, lovec hmyzu', text: 'na začátku tahu +1 útok (nejvýš 4)', role: 'roste do síly' },
        uzovka: { g: 'plaz', t: 'V', c: 3, a: 2, h: 5, kw: ['prelet', 'skrceni'], ab: {}, vl: 'Přelet, Škrcení', text: 'tvor, kterého zraní, příští tah neútočí', role: 'zastaví útočníka i za Hlídkou' },
        varan: { g: 'plaz', t: 'V', c: 4, a: 4, h: 4, kw: [], ab: { hunt: ['ptak'] }, vl: 'Lovec ptáků', text: '+1 útok proti ptákům', role: 'silný lovec ptáků' },
        zelvicka: { g: 'plaz', t: 'S', c: 3, a: 1, h: 4, kw: ['hlidka', 'pancir'], ab: { play: { manaNow: 1 } }, vl: 'Hlídka, Pancíř', text: 'při příchodu lucerna navíc', role: 'obrana, která nic nestojí' },
        raptor: { g: 'plaz', t: 'S', c: 4, a: 3, h: 4, kw: ['rychly'], ab: { onKill: { again: true } }, vl: 'Rychlý', text: 'když porazí tvora, smí útočit znovu', role: 'série útoků' },
        pterodaktyl: { g: 'plaz', t: 'S', c: 4, a: 3, h: 4, kw: ['prelet'], ab: { play: { dmg: 1 } }, vl: 'Přelet přes Hlídku', text: 'při příchodu 1 zranění tvorovi soupeře', role: 'shora na cokoli' },
        axolotl: { g: 'plaz', t: 'S', c: 3, a: 2, h: 4, kw: [], ab: { end: { healFull: true } }, vl: '', text: 'na konci tahu si vyléčí všechnu výdrž', role: 'nezdolný obránce' },
        // Bezobratlí
        beruska: { g: 'bezob', t: 'S', c: 3, a: 3, h: 4, kw: ['jedptaci'], ab: {}, vl: 'Hořká kapka', text: 'pták, který ji zraní nebo je jí zraněn, odchází', role: 'past na ptáky' },
        vazka: { g: 'bezob', t: 'S', c: 3, a: 3, h: 3, kw: ['rychly'], ab: { hunt: ['bezob'] }, vl: 'Rychlá', text: '+1 útok proti bezobratlým', role: 'rychlá lovkyně hmyzu' },
        svetluska: { g: 'bezob', t: 'S', c: 3, a: 3, h: 4, kw: [], ab: { start: { mana: 1 } }, vl: '', text: 'dokud je na poli, máš na začátku tahu lucernu navíc', role: 'víc luceren' },
        tarantule: { g: 'bezob', t: 'S', c: 4, a: 1, h: 4, kw: ['jed'], ab: { play: { entangle: true } }, vl: 'Jed', text: 'při příchodu zamotá tvora soupeře, příští tah neútočí', role: 'zastaví útočníka' },
        rohac: { g: 'bezob', t: 'S', c: 5, a: 2, h: 4, kw: ['hlidka', 'pancir'], ab: {}, vl: 'Hlídka, Pancíř', text: '', role: 'nejtvrdší Hlídka' },
        snek: { g: 'bezob', t: 'S', c: 3, a: 2, h: 3, kw: ['pancir', 'noface'], ab: { end: { grow: 1 } }, vl: 'Pancíř', text: 'na konci tahu +1 výdrž, na hrdinu neútočí', role: 'rostoucí zeď' },
        rumenice: { g: 'bezob', t: 'S', c: 3, a: 3, h: 4, kw: [], ab: { thorns: 1 }, vl: 'Varovné barvy', text: 'kdo na ni zaútočí, dostane 1 zranění', role: 'trest za útok' },
        tesarik: { g: 'bezob', t: 'S', c: 3, a: 2, h: 3, kw: ['skryty'], ab: { vedeni: { atk: 2 } }, vl: 'Skrytý', text: 'Vědění: +2 útok', role: 'skrytý úder za vědění' },
        golias: { g: 'bezob', t: 'S', c: 6, a: 3, h: 5, kw: ['pancir'], ab: {}, vl: 'Pancíř', text: '', role: 'největší silák' },
        // Bájní tvorové
        dracek: { g: 'baj', t: 'S', c: 4, a: 2, h: 4, kw: [], ab: { play: { dmgAll: 1 } }, vl: '', text: 'při příchodu 1 zranění všem tvorům soupeře', role: 'smete malé tvory' },
        fenix: { g: 'baj', t: 'S', c: 5, a: 3, h: 3, kw: [], ab: { rebirth: true }, vl: '', text: 'po odchodu se jednou vrátí s plnou výdrží', role: 'dva životy' },
        robot: { g: 'baj', t: 'S', c: 4, a: 2, h: 5, kw: [], ab: { end: { healOther: 2 } }, vl: '', text: 'na konci tahu vyléčí 2 jinému tvému tvorovi', role: 'velký léčitel' },
        noh: { g: 'baj', t: 'L', c: 6, a: 4, h: 5, kw: [], ab: { play: { bounce: 4 }, hunt: ['savec'] }, vl: 'Lovec slonů', text: 'při příchodu odnese tvora soupeře do ceny 4 zpět do ruky', role: 'vyčistí pole' },
        hipogryf: { g: 'baj', t: 'L', c: 5, a: 3, h: 5, kw: ['rychly', 'prelet'], ab: {}, vl: 'Rychlý, Přelet', text: '', role: 'dorazí hrdinu' },
        krtnik: { g: 'baj', t: 'L', c: 5, a: 4, h: 6, kw: ['skryty'], ab: { krtnik: { turn: 4, dmg: 4 } }, vl: 'Skrytý', text: 've 4. tahu na poli vyleze a dá 4 zranění hrdinovi soupeře', role: 'odložený úder' },
        naga: { g: 'baj', t: 'L', c: 5, a: 2, h: 4, kw: ['hlidka', 'jed'], ab: { preyTo: ['ptak'] }, vl: 'Hlídka, Jed', text: 'Garuda: ptáci na ni mají +1', role: 'jedovatá Hlídka' },
        salamandra: { g: 'baj', t: 'L', c: 5, a: 3, h: 3, kw: [], ab: { end: { pingAll: 1 } }, vl: '', text: 'na konci tahu 1 zranění všem tvorům soupeře', role: 'stálý žár' },
        kokatrice: { g: 'baj', t: 'L', c: 5, a: 3, h: 5, kw: ['hlidka'], ab: { freezeAttacker: true, preyTo: ['ptak'] }, vl: 'Hlídka', text: 'kdo na ni zaútočí, příští tah neútočí, ptáci na ni mají +1', role: 'zkamení útočníka' },
        wyverna: { g: 'baj', t: 'L', c: 6, a: 5, h: 5, kw: ['jed', 'prelet'], ab: {}, vl: 'Jed, Přelet', text: '', role: 'jedovatý útok shora' },
        amfisbaena: { g: 'baj', t: 'L', c: 6, a: 4, h: 5, kw: ['dvojity'], ab: {}, vl: '', text: 'útočí dvakrát za tah', role: 'dva útoky' },
        // Savci
        ptakopysk: { g: 'savec', t: 'S', c: 3, a: 2, h: 3, kw: ['jed', 'skryty'], ab: {}, vl: 'Jed, Skrytý', text: 'Skrytý pod vodou', role: 'skrytý jedovatý' },
        jezura: { g: 'savec', t: 'S', c: 4, a: 3, h: 5, kw: ['svine'], ab: { thorns: 1 }, vl: 'Svine se, Bodliny', text: 'kdo na ni zaútočí, dostane 1 zranění', role: 'obrana, která bodá' }
    };
    const SPECIES_IDS = Object.keys(SPECIES);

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
    const WATER = ['kachna', 'labut', 'lednacek', 'axolotl', 'vazka'];
    const OTHERS = {
        rybicka: { k: 'pomucka', name: 'Rybička', c: 1, target: 'own', eff: { buff: { a: 2 } }, text: 'Tvůj tvor +2 útok.' },
        decka: { k: 'pomucka', name: 'Pletená dečka', c: 2, target: 'own', eff: { buff: { h: 3 } }, text: 'Tvůj tvor +3 výdrž.' },
        lekarnicka: { k: 'pomucka', name: 'Lékárnička', c: 2, target: '', eff: { healHero: 5 }, ved: { healHero: 5, healTeam: 2 }, text: 'Vyléčí hrdinovi 5. Vědění: a tvým tvorům 2.' },
        lampicka: { k: 'pomucka', name: 'Lampička', c: 1, target: 'enemy', eff: { freeze: true }, text: 'Tvor soupeře usne a příští tah neútočí.' },
        vitaminy: { k: 'pomucka', name: 'Vitamíny', c: 1, target: 'own', eff: { buff: { a: 1, h: 1 } }, ved: { buff: { a: 1, h: 1 }, second: true }, text: 'Tvůj tvor +1 útok a +1 výdrž. Vědění: i druhý tvor.' },
        paprika: { k: 'pomucka', name: 'Pálivá paprička', c: 1, target: 'own', eff: { temp: 2, rush: true }, text: 'Tvůj tvor +2 útok a Rychlý do konce tahu.' },
        sisky: { k: 'pomucka', name: 'Šišky', c: 1, target: 'enemy', eff: { dmg: 2 }, text: '2 zranění tvorovi soupeře.' },
        mapa: { k: 'pomucka', name: 'Mapa', c: 3, target: '', eff: { draw: 2 }, text: 'Dober 2 karty.' },
        lupa: { k: 'pomucka', name: 'Lupa', c: 2, target: '', eff: { revealSecrets: true, draw: 1 }, text: 'Odhal Lsti soupeře a dober kartu.' },
        encyklopedie: { k: 'pomucka', name: 'Encyklopedie', c: 3, target: '', eff: { draw: 1 }, ved: { draw: 3 }, text: 'Dober kartu. Vědění: dober 3 karty.' },
        vichrice: { k: 'pomucka', name: 'Vichřice', c: 4, target: '', eff: { dmgAll: 2 }, text: '2 zranění všem tvorům soupeře.' },
        'teply-kamen': { k: 'pomucka', name: 'Teplý kámen', c: 0, target: '', eff: { manaNext: 1 }, text: 'Příští tah lucerna navíc.' },
        louka: { k: 'prostredi', name: 'Rozkvetlá louka', c: 1, env: { hpG: 'bezob', hp: 1 }, text: 'Bezobratlí +1 výdrž.' },
        jezirko: { k: 'prostredi', name: 'Lesní jezírko', c: 1, env: { atkIds: WATER, atk: 1 }, text: 'Tvorové u vody +1 útok (kachna, labuť, ledňáček, axolotl, vážka).' },
        prales: { k: 'prostredi', name: 'Deštný prales', c: 1, env: { atkKw: 'skryty', atk: 1 }, text: 'Tvorové s vlastností Skrytý +1 útok.' },
        zidka: { k: 'prostredi', name: 'Kamenná zídka', c: 1, env: { atkG: 'plaz', atk: 1 }, text: 'Plazi a obojživelníci +1 útok.' },
        dub: { k: 'prostredi', name: 'Starý dub v Sovím lese', c: 1, env: { hpG: 'sova', hp: 1 }, text: 'Sovy +1 výdrž.' },
        skala: { k: 'prostredi', name: 'Pískovcová skála', c: 2, env: { guardShield: 1 }, text: 'Tvorové s Hlídkou dostávají o 1 menší zásahy.' },
        kra: { k: 'prostredi', name: 'Ledová kra', c: 2, env: { atkAll: -1, except: ['tucnak', 'snezna'] }, text: 'Všichni tvorové −1 útok, kromě tučňáka a sovice sněžné.' },
        sopka: { k: 'prostredi', name: 'Sopečná jeskyně', c: 2, env: { endDmgAll: 1 }, text: 'Na konci každého tahu 1 zranění všem tvorům.' },
        ostruzini: { k: 'lest', name: 'Ostružiní', c: 2, trig: 'attack', text: 'První tvor soupeře, který zaútočí, dostane 3 zranění.' },
        'mrtvy-brouk': { k: 'lest', name: 'Dělá mrtvého', c: 1, trig: 'death', text: 'Tvůj tvor, který se má vrátit domů, zůstane s 1 výdrží.' },
        ukryt: { k: 'lest', name: 'Úkryt v listí', c: 1, trig: 'attackCreature', text: 'Útok soupeře na tvého tvora mine.' },
        'varovne-barvy': { k: 'lest', name: 'Varovné barvy', c: 1, trig: 'attack', text: 'Tvor soupeře, který zaútočí, si vezme 2 zranění zpět.' },
        'kukacci-vejce': { k: 'lest', name: 'Kukaččí vejce', c: 1, trig: 'playCreature', text: 'Když soupeř zahraje tvora, dostaneš do ruky kuřátko 1/1.' },
        hejno: { k: 'lest', name: 'Hejno', c: 2, trig: 'attackHero', text: 'Když soupeř zaútočí na hrdinu, přiletí 2 vrabci 1/1 a útok zachytí.' },
        ozvena: { k: 'lest', name: 'Ozvěna', c: 2, trig: 'playPomucka', text: 'Když soupeř zahraje Pomůcku, nestane se nic.' },
        mlha: { k: 'lest', name: 'Ranní mlha', c: 1, trig: 'playCreature', text: 'Když soupeř zahraje tvora, příští tah nesmí útočit.' }
    };
    const OTHER_IDS = Object.keys(OTHERS);
    const OTHER_KINDS = { pomucka: 'Pomůcka', prostredi: 'Prostředí', lest: 'Lest' };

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

    // Skupina druhu podle pravidla z 85.18 (pro nové druhy): bird Ptáci, reptile Plazi, kind 'pohadka' Bájní, sova (běžná a vzácná
    // bez příznaků) Sovy, ostatní super vzácní podle tabulky. Test hlídá, že SPECIES[…].g s tímto pravidlem souhlasí.
    const SUPER_GROUPS = {
        axolotl: 'plaz', zelvicka: 'plaz', raptor: 'plaz', pterodaktyl: 'plaz', tucnak: 'ptak', albatros: 'ptak', slepice: 'ptak',
        pstros: 'ptak', hyl: 'ptak', ptakopysk: 'savec', jezura: 'savec', beruska: 'bezob', vazka: 'bezob', svetluska: 'bezob', tarantule: 'bezob',
        rohac: 'bezob', snek: 'bezob', rumenice: 'bezob', tesarik: 'bezob', golias: 'bezob'
    };
    const groupRule = (nestSpecies, id) => {
        const s = nestSpecies && nestSpecies[id];
        if (!s) return '';
        if (s.kind === 'pohadka') return 'baj';
        if (s.reptile) return 'plaz';
        if (s.bird) return 'ptak';
        if (s.tier === 'bezne' || s.tier === 'vzacne') return 'sova';
        return SUPER_GROUPS[id] || '';
    };

    return { VERSION, RULES, GROUP_IDS, GROUPS, TIERS, KEYWORDS, SPECIES, SPECIES_IDS, TOKENS, WATER, OTHERS, OTHER_IDS, OTHER_KINDS, BOTS, BOT_IDS, SUPER_GROUPS, groupRule };
});
